import { describe, expect, it } from 'vitest'
import type { RunSummary, SiteIndex } from '../../data/types'
import { CTX, P_LINKS, R_FEATURED, R_INDEX, picksLink, rrun, settingsOf } from '../explorer-picks.testing'
import { serverPower } from '../server-power'
import { compareOf } from './compare'
import { exactLink, goneTitle, goneWhy, listOrder, newestPatch, referenceNote, referencePatch, resolveRunPick, rowNames, tickedNames, tickPatch, variantShort, type RunPick } from './run-list'
import { readExplorer, resolveScenario } from './state'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { customMetric, readCustomY } from '../custom-y'

// Pick runs… (D40-D44): the list of runs, what is ticked, the run the multiple is read from and the one it is read
// against, the links to exact runs. Expected lists, ticks and leads are the old Explorer's own (task 1's facts).

const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)
const listedIds = (p: RunPick) => p.groups.flatMap((g) => g.runs.map((r) => r.run.id))
// The page's path for an address: the scenario, the default pair under Same count as the fallback (D41), the pick.
const pick = (settings: Record<string, string>, index: SiteIndex = R_INDEX) => {
  const asked = readExplorer(settings)
  const s = resolveScenario(index, R_FEATURED, asked)
  const same = compareOf(index, s, { counts: 'same' }, undefined, CTX)
  const runs = [same?.rngd, same?.rtx].filter((r): r is RunSummary => r !== undefined)
  return { s, asked, pick: resolveRunPick(index, s, asked, { runs, reference: same?.rtx }) }
}
const of = (link: string, extra: Record<string, string> = {}) => pick({ ...settingsOf(picksLink(link).new), ...extra })
// The links whose new page is Pick runs… (all but the default view of s3-odd-hardware).
const RUNS_LINKS = P_LINKS.filter((l) => resolveScenario(R_INDEX, R_FEATURED, readExplorer(settingsOf(l.new))).view === 'runs')

const S3 = (hw: string, ver: string, date: string, extra = '') => `${hw}_furiosa-llm_${ver}--baseline--text--s3-picks--${extra}${date}`
const RNGD4 = S3('RNGD_4', '2026.4.0', '202611240300')
const RNGD4_OLDER = S3('RNGD_4', '2026.4.0', '202611100300')
const RNGD4_LAYOUT = S3('RNGD_4-tp2-dp2', '2026.4.0', '202611240300')
const RNGD4_VARIANT = S3('RNGD_4-tp2-dp2', '2026.4.0', '202611240300', 'max-num-seqs-64--')
const RNGD2 = S3('RNGD_2', '2026.3.0', '202609150300')
const GPU = (hw: string) => `${hw}_vllm_0.12.0--baseline--text--s3-picks--202611250300`
const H100 = GPU('H100-80GB-HBM3_1')
const H200 = GPU('H200_1')
const RTX1 = GPU('RTX-PRO-6000_1')
const RTX2 = GPU('RTX-PRO-6000_2')
const PICKS = { model: 's3-picks', scen: '1024/1024' }
const on = (...xs: string[]) => ({ ...PICKS, view: 'runs', on: xs.join('~') })

describe('the list (D40): the old page’s runs, in its order (explorer.js:251-252, :271-276; Codex 9)', () => {
  it.each(P_LINKS.map((l) => [l.name, l]))('%s: with every version shown, the list is the old page’s, in its order', (_name, l) => {
    const { pick: p } = pick({ ...settingsOf(l.new), newest: 'off' })
    // A run measured again stays drawn from its ID (D43): the old list never had it. Otherwise the same runs in the same order.
    const listed = p.groups.flatMap((g) => g.runs).filter((r) => !r.olderMeasurement)
    expect(ids(listed.map((r) => r.run))).toEqual(l.candidates.map((c) => c.id))
  })
  it.each(RUNS_LINKS.map((l) => [l.name, l]))('%s: the runs the old page ticked are ticked', (_name, l) => {
    const { pick: p } = pick({ ...settingsOf(l.new), newest: 'off' })
    const ticked = new Map(p.groups.flatMap((g) => g.runs).map((r) => [r.run.id, r.ticked]))
    for (const c of l.candidates) expect([c.id, ticked.get(c.id)]).toEqual([c.id, c.ticked])
  })
  it('one group per hardware, in family order; RNGD and RTX PRO 6000 open, the others folded unless they hold a tick', () => {
    const { pick: p } = pick(on(RNGD4, RTX2))
    expect(p.groups.map((g) => g.hw)).toEqual(['RNGD', 'H100-80GB-HBM3', 'H200', 'RTX-PRO-6000'])
    expect(p.groups.map((g) => g.name)).toEqual(['RNGD', 'H100 80GB HBM3', 'H200', 'RTX PRO 6000'])
    expect(p.groups.map((g) => g.openAtFirst)).toEqual([true, false, false, true])
    expect(pick(on(RNGD4, H200)).pick.groups.map((g) => g.openAtFirst)).toEqual([true, false, true, true])
  })
  it('RTX 4090 is a group of its own, not among RTX PRO 6000’s runs (D48); a hardware of no family last', () => {
    const { pick: p } = of('RTX 4090 and MI300X ticked')
    expect(p.groups.map((g) => g.name)).toEqual(['RNGD', 'RTX 4090', 'RTX PRO 6000', 'MI300X'])
    expect(p.groups.map((g) => g.openAtFirst)).toEqual([true, true, true, true])
  })
  it('ties keep the old concatenated list: the pool first, then the runs with changed server options (Codex 9)', () => {
    // Same hardware, count and version: the pool's order (the layout run's ID sorts first there), then the variant,
    // though the variant's ID sorts before the plain ×4 run's in the index.
    const rngd = pick({ ...PICKS, view: 'runs', newest: 'off', on: '' }).pick.groups[0]
    expect(ids(rngd!.runs.map((r) => r.run))).toEqual([RNGD2, RNGD4_LAYOUT, RNGD4, RNGD4_VARIANT])
    const at = (id: string) => R_INDEX.runs.findIndex((r) => r.id === id)
    expect(at(RNGD4_VARIANT)).toBeLessThan(at(RNGD4))
  })
  it('listOrder: family, count, newest version first, then the old concatenated list', () => {
    const order = listOrder(R_INDEX)
    const runs = [RTX2, RNGD4_VARIANT, H100, RNGD4, RNGD2, RNGD4_LAYOUT, RTX1, H200].map(rrun)
    expect(ids([...runs].sort(order))).toEqual([RNGD2, RNGD4_LAYOUT, RNGD4, RNGD4_VARIANT, H100, H200, RTX1, RTX2])
    // A run measured again sorts after its newer measurement.
    expect(ids([rrun(RNGD4_OLDER), rrun(RNGD4)].sort(order))).toEqual([RNGD4, RNGD4_OLDER])
  })
  it('a run measured again keeps its place, just after its newer measurement: an exact link keeps its lead (slice 3 task 11, Codex #1)', () => {
    // The layout run and the changed-option run tie (RNGD ×4 · 2026.4.0); the pool's run leads. Measure the layout run
    // again: the pinned older measurement must still come before the changed-option run, or the same ticks would read
    // their multiple from another run.
    const ticks = on(RNGD4_LAYOUT, RNGD4_VARIANT, RTX2)
    const before = pick({ ...ticks, vs: RTX2 }).pick
    expect(before.lead?.id).toBe(RNGD4_LAYOUT)
    const layout = R_INDEX.runs.find((r) => r.id === RNGD4_LAYOUT)!
    const again = { ...layout, id: S3('RNGD_4-tp2-dp2', '2026.4.0', '202612010300'), date: '2026-12-01T03:00:00+00:00' }
    const rerun: SiteIndex = { ...R_INDEX, runs: [...R_INDEX.runs, again] }
    const after = pick({ ...ticks, vs: RTX2 }, rerun).pick
    expect(ids(after.ticked)).toEqual(ids(before.ticked))
    expect(after.lead?.id).toBe(RNGD4_LAYOUT)
    // And in the list, the older measurement sits right after the newer one.
    const order = listOrder(rerun)
    expect(ids([rrun(RNGD4_VARIANT), rrun(RNGD4_LAYOUT), again].sort(order))).toEqual([again.id, RNGD4_LAYOUT, RNGD4_VARIANT])
  })
  it('each row is named within its hardware: count, layout, version, and the changed server option', () => {
    const rngd = pick({ ...PICKS, view: 'runs', newest: 'off', on: '' }).pick.groups[0]!
    expect(rngd.runs.map((r) => r.label)).toEqual(['×2 · 2026.3.0', '×4 tp2-dp2 · 2026.4.0', '×4 · 2026.4.0', '×4 tp2-dp2 · 2026.4.0 · max-num-seqs=64'])
    const gpu = pick({ ...PICKS, view: 'runs', on: '' }).pick.groups[3]!
    expect(gpu.runs.map((r) => r.label)).toEqual(['×1 · 0.12.0', '×2 · 0.12.0'])
  })
  it('variantShort shortens a changed option as the old list did (explorer.js:34)', () => {
    expect(variantShort('mm-processor-kwargs={"image": {"max_soft_tokens": 1024}}')).toBe('max_soft_tokens=1024')
    expect(variantShort('max-num-seqs=64')).toBe('max-num-seqs=64')
  })
})

describe('Newest only (D40, D34)', () => {
  const gemma = { model: 'gemma-4-31B-it-FP8-block', scen: '1024/1024', view: 'runs' }
  it('on by default: for each hardware, count and layout, the newest version only; the trigger says how many', () => {
    const { pick: p } = pick({ ...gemma, on: '' })
    expect(p.newestOnly).toBe(true)
    const rngd = p.groups[0]!
    expect(rngd.runs.map((r) => r.label)).toEqual(['×4 tp2-dp2 · 2026.4.0', '×4 · 2026.4.0', '×8 · 2026.4.0'])
    expect([rngd.runs.length, rngd.total]).toEqual([3, 5])
    expect(rngd.label).toBe('RNGD · 3 of 5 runs shown')
    const h200 = p.groups.find((g) => g.hw === 'H200')!
    expect(h200.runs.map((r) => r.label)).toEqual(['×1 · 0.12.0'])
    expect(h200.label).toBe('H200 · 1 of 2 runs shown')
    // A group that hides nothing says its count alone.
    expect(p.groups.find((g) => g.hw === 'RTX-PRO-6000')!.label).toBe('RTX PRO 6000 · 2 runs')
  })
  it('a ticked older run is never hidden, and its group starts open', () => {
    const old = 'H200_1_vllm_0.11.0--baseline--text--gemma-4-31B-it-FP8-block--202610010300'
    const { pick: p } = pick({ ...gemma, on: old })
    const h200 = p.groups.find((g) => g.hw === 'H200')!
    expect(h200.runs.map((r) => [r.label, r.ticked])).toEqual([['×1 · 0.12.0', false], ['×1 · 0.11.0', true]])
    expect(h200.openAtFirst).toBe(true)
    expect(h200.label).toBe('H200 · 2 runs')
  })
  it('newest=off shows every version (the old list’s; an accepted difference while on)', () => {
    const { pick: p } = pick({ ...gemma, on: '', newest: 'off' })
    expect(p.newestOnly).toBe(false)
    expect(p.groups[0]!.runs.length).toBe(5)
    expect(p.groups[0]!.label).toBe('RNGD · 5 runs')
  })
  it('newestPatch writes newest=off, or removes it; the state already shown writes nothing', () => {
    const { pick: p } = pick({ ...gemma, on: '' })
    expect(newestPatch(p, false)).toEqual({ newest: 'off' })
    expect(newestPatch(p, true)).toBeUndefined()
    const off = pick({ ...gemma, on: '', newest: 'off' }).pick
    expect(newestPatch(off, true)).toEqual({ newest: null })
  })
})

describe('what is ticked (D41, D43, D44)', () => {
  it('no on key: the pair "vs RTX PRO 6000" draws under Same count, RTX PRO 6000 the reference (D41)', () => {
    for (const counts of [undefined, 'best']) {
      const { pick: p } = pick({ model: 's3-picks', view: 'runs', ...(counts ? { counts } : {}) })
      expect(ids(p.ticked)).toEqual(picksLink('view=runs with no on').shown)
      expect(p.reference?.id).toBe(RTX2)
      expect(p.lead?.id).toBe(RNGD4)
      expect(p.gone).toEqual([])
    }
  })
  it('an on key present and empty: nothing ticked, nothing gone, no lead and no reference', () => {
    const { pick: p } = pick(on())
    expect([p.ticked, p.gone, p.lead, p.reference, p.referenceChoices]).toEqual([[], [], undefined, undefined, []])
    expect(p.groups.every((g) => g.runs.every((r) => !r.ticked))).toBe(true)
  })
  it('an ID not on the site is never replaced: it is named, and the rest drawn (D43)', () => {
    const { pick: p } = of('one stale ID among good ones')
    expect(ids(p.ticked)).toEqual([RNGD4, RTX2])
    expect(p.gone).toEqual([{ id: S3('RNGD_4', '2026.1.0', '202601010300'), why: 'not-on-site' }])
  })
  it('an ID of another model, and of another task, are named as not this model, task and shape', () => {
    const other = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-odd-hardware--202611240300'
    const chat = 'RNGD_4_furiosa-llm_2026.4.0--scenario--chat--Qwen3.6-27B-FP8--202611030300'
    const { pick: p } = pick(on(RNGD4, other, chat))
    expect(ids(p.ticked)).toEqual([RNGD4])
    expect(p.gone).toEqual([
      { id: other, why: 'not-this-model-task-shape' },
      { id: chat, why: 'not-this-model-task-shape' },
    ])
  })
  it('an ID with no results at this shape is named; at its own shape it is drawn again (D41: a shape keeps the ticks)', () => {
    const rtx4 = 'RTX-PRO-6000_4_vllm_0.12.0--baseline--text--explorer-older-count--202611250300'
    const rngd = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--explorer-older-count--202611240300'
    const at1024 = pick({ model: 'explorer-older-count', scen: '1024/1024', view: 'runs', on: `${rngd}~${rtx4}` }).pick
    expect(ids(at1024.ticked)).toEqual([rngd])
    expect(at1024.gone).toEqual([{ id: rtx4, why: 'not-this-model-task-shape' }])
    const at2048 = pick({ model: 'explorer-older-count', scen: '2048/128', view: 'runs', on: `${rngd}~${rtx4}` }).pick
    expect(ids(at2048.ticked)).toEqual([rtx4])
    expect(at2048.gone).toEqual([{ id: rngd, why: 'not-this-model-task-shape' }])
  })
  it('an older measurement still in the index is drawn from its ID, listed with its measured date (D43)', () => {
    const { pick: p } = of('the same measurement twice')
    expect(ids(p.ticked)).toEqual([RNGD4, RNGD4_OLDER, RTX2])
    const rngd = p.groups[0]!.runs
    const older = rngd.find((r) => r.run.id === RNGD4_OLDER)!
    expect(older.olderMeasurement).toBe(true)
    expect(rngd.find((r) => r.run.id === RNGD4)!.olderMeasurement).toBe(false)
    expect(older.label).toBe('×4 · 2026.4.0 · measured 10 Nov 2026')
    expect(rngd.find((r) => r.run.id === RNGD4)!.label).toBe('×4 · 2026.4.0 · measured 24 Nov 2026')
    // Ticked alone, it is still named with its date.
    const alone = of('only the older measurement').pick
    expect(alone.groups[0]!.runs.find((r) => r.run.id === RNGD4_OLDER)!.label).toBe('×4 · 2026.4.0 · measured 10 Nov 2026')
    // Unticked, it leaves the list: the old list never had it.
    expect(listedIds(pick(on(RNGD4)).pick)).not.toContain(RNGD4_OLDER)
  })
  it('an ID twice in on is ticked once', () => {
    expect(ids(pick(on(RNGD4, RNGD4, RTX2)).pick.ticked)).toEqual([RNGD4, RTX2])
  })
  it('the runs drawn are in list order, whatever the order of on', () => {
    expect(ids(pick(on(RTX2, H100, RNGD2, RNGD4)).pick.ticked)).toEqual([RNGD2, RNGD4, H100, RTX2])
  })
})

describe('the lead and the reference (D42; questions 6 and 7; Codex 14)', () => {
  it.each(RUNS_LINKS.filter((l) => l.lead !== null).map((l) => [l.name, l]))('%s: the lead is the old page’s', (_name, l) => {
    expect(pick(settingsOf(l.new)).pick.lead?.id).toBe(l.lead)
  })
  it.each(RUNS_LINKS.filter((l) => l.against !== null).map((l) => [l.name, l]))('%s: the reference is the old page’s run read against', (_name, l) => {
    expect(pick(settingsOf(l.new)).pick.reference?.id).toBe(l.against)
  })
  it('the lead is the first RNGD run in list order: an older release at a smaller count, not the newest version', () => {
    const { pick: p } = of('the RNGD lead is an older release')
    expect(p.lead?.id).toBe(RNGD2)
    expect(p.lead?.ver).toBe('2026.3.0')
  })
  it('only the older measurement ticked: it is the lead, where the old page drew no RNGD run (an accepted difference)', () => {
    const l = picksLink('only the older measurement')
    expect(l.lead).toBeNull()
    expect(pick(settingsOf(l.new)).pick.lead?.id).toBe(RNGD4_OLDER)
  })
  it('a GPU reference that is not the first rival: RTX PRO 6000 ×2 after H100 ×1 (Codex 14)', () => {
    const { pick: p } = of('three hardware; vs is the second GPU')
    expect(ids(p.ticked)).toEqual([RNGD4, H100, RTX2])
    expect(p.reference?.id).toBe(RTX2)
  })
  it('another RNGD run can be the reference (D42; the old page did not allow it)', () => {
    const { pick: p } = of('vs names an RNGD run')
    expect(p.lead?.id).toBe(RNGD2)
    expect(p.reference?.id).toBe(RNGD4)
  })
  it('the lead itself as vs is ignored; a run not ticked as vs is ignored; no vs, no reference (question 6)', () => {
    expect(pick({ ...on(RNGD4, RTX2), vs: RNGD4 }).pick.reference).toBeUndefined()
    expect(of('vs names a run that is not ticked').pick.reference).toBeUndefined()
    expect(of('ticks with no vs').pick.reference).toBeUndefined()
  })
  it('the choices are every ticked run but the lead; with no RNGD run ticked there is no lead, no choice and no reference', () => {
    const { pick: p } = of('three hardware; vs is the second GPU')
    expect(ids(p.referenceChoices)).toEqual([H100, RTX2])
    const gpus = pick({ ...on(H100, RTX2), vs: RTX2 }).pick
    expect([gpus.lead, gpus.reference, gpus.referenceChoices]).toEqual([undefined, undefined, []])
  })
  it('the reference row says so', () => {
    const { pick: p } = of('three hardware; vs is the second GPU')
    const rows = p.groups.flatMap((g) => g.runs)
    expect(rows.filter((r) => r.reference).map((r) => r.run.id)).toEqual([RTX2])
  })
})

describe('tickPatch (D35, D41; Codex 3)', () => {
  it('a tick writes the runs drawn with it, in list order, and view=runs, keeping the reference', () => {
    const { pick: p } = pick({ ...on(RNGD4, RTX2), vs: RTX2 })
    expect(tickPatch(p, H100, true)).toEqual({ view: 'runs', on: [RNGD4, H100, RTX2].join('~'), vs: RTX2 })
  })
  it('an untick writes the rest; unticking the reference drops vs', () => {
    const { pick: p } = pick({ ...on(RNGD4, H100, RTX2), vs: RTX2 })
    expect(tickPatch(p, H100, false)).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: RTX2 })
    expect(tickPatch(p, RTX2, false)).toEqual({ view: 'runs', on: [RNGD4, H100].join('~'), vs: null })
  })
  it('a run that becomes the lead stops being the reference', () => {
    // RNGD ×2 leads, read against RNGD ×4. Unticking ×2 makes ×4 the lead, so it can no longer be the reference.
    const { pick: p } = pick({ ...on(RNGD2, RNGD4, RTX2), vs: RNGD4 })
    expect(p.reference?.id).toBe(RNGD4)
    expect(tickPatch(p, RNGD2, false)).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: null })
  })
  it('a vs that names no ticked run is dropped on the first edit, so the address says what is drawn', () => {
    const { pick: p } = of('vs names a run that is not ticked')
    expect(tickPatch(p, H200, true)).toEqual({ view: 'runs', on: [RNGD4, H100, H200].join('~'), vs: null })
  })
  it('the last untick writes on= and view=runs together: "No run ticked", not the defaults (Codex 3)', () => {
    // An old link opens Pick runs… by inference; without view=runs the empty on would bring the default pair back.
    const old = pick({ ...PICKS, on: RNGD4 })
    expect(old.s.view).toBe('runs')
    expect(old.asked.view).toBeUndefined()
    const patch = tickPatch(old.pick, RNGD4, false)
    expect(patch).toEqual({ view: 'runs', on: '', vs: null })
    const after = pick({ ...PICKS, on: RNGD4, ...(patch as Record<string, string>) })
    expect(after.s.view).toBe('runs')
    expect(after.pick.ticked).toEqual([])
  })
  it('IDs that cannot be drawn stay in on, so the warning keeps naming them and a shape change can bring them back', () => {
    const { pick: p } = of('one stale ID among good ones')
    const stale = S3('RNGD_4', '2026.1.0', '202601010300')
    expect(tickPatch(p, H100, true)).toEqual({ view: 'runs', on: [RNGD4, H100, RTX2, stale].join('~'), vs: RTX2 })
  })
  it('with no on key, the first tick writes the default pair with it, and its reference', () => {
    const { pick: p } = pick({ model: 's3-picks', view: 'runs' })
    expect(tickPatch(p, H200, true)).toEqual({ view: 'runs', on: [RNGD4, H200, RTX2].join('~'), vs: RTX2 })
  })
  it('an older measurement can be unticked; a tick already there, or a run not in the list, writes nothing', () => {
    const { pick: p } = of('the same measurement twice')
    expect(tickPatch(p, RNGD4_OLDER, false)).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: RTX2 })
    expect(tickPatch(p, RNGD4, true)).toBeUndefined()
    expect(tickPatch(p, H100, false)).toBeUndefined()
    expect(tickPatch(p, 'no-such-run', true)).toBeUndefined()
  })
})

describe('referencePatch (D42)', () => {
  const three = () => pick({ ...on(RNGD2, RNGD4, H100, RTX2), vs: H100 }).pick
  it('a GPU or another RNGD run becomes the reference', () => {
    expect(referencePatch(three(), RTX2)).toEqual({ view: 'runs', on: [RNGD2, RNGD4, H100, RTX2].join('~'), vs: RTX2 })
    expect(referencePatch(three(), RNGD4)).toEqual({ view: 'runs', on: [RNGD2, RNGD4, H100, RTX2].join('~'), vs: RNGD4 })
  })
  it('"" is None: vs is removed', () => {
    expect(referencePatch(three(), '')).toEqual({ view: 'runs', on: [RNGD2, RNGD4, H100, RTX2].join('~'), vs: null })
  })
  // A reader's pick always wins (the user's rule): the reference shown, picked, is written until the address names it.
  it('the reference shown is a pick: with no on key it writes the default pair and it; once the address names it, nothing', () => {
    const { pick: p } = pick({ model: 's3-picks', view: 'runs' })
    expect(p.reference?.id).toBe(RTX2)
    expect(p.referenceNamed).toBe(false)
    const patch = referencePatch(p, RTX2)
    expect(patch).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: RTX2 })
    const after = pick({ model: 's3-picks', ...(patch as Record<string, string>) }).pick
    expect([after.reference?.id, after.referenceNamed]).toEqual([RTX2, true])
    expect(referencePatch(after, RTX2)).toBeUndefined()
  })
  it('None shown because `vs` names a run that is not ticked: picked, it clears that `vs`', () => {
    const { pick: p } = pick({ ...on(RNGD4, RTX2), vs: H100 })
    expect([p.reference, p.referenceNamed]).toEqual([undefined, false])
    expect(referencePatch(p, '')).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: null })
  })
  it('the lead, a run not ticked, the reference the address names, or None with none asked write nothing', () => {
    expect(referencePatch(three(), RNGD2)).toBeUndefined()
    expect(referencePatch(three(), H200)).toBeUndefined()
    expect(referencePatch(three(), H100)).toBeUndefined()
    expect(referencePatch(pick(on(RNGD4, RTX2)).pick, '')).toBeUndefined()
  })
  it('with no on key, choosing None writes the default pair, so the default reference does not come back', () => {
    const { pick: p } = pick({ model: 's3-picks', view: 'runs' })
    const patch = referencePatch(p, '')
    expect(patch).toEqual({ view: 'runs', on: [RNGD4, RTX2].join('~'), vs: null })
    expect(pick({ model: 's3-picks', view: 'runs', ...(patch as Record<string, string>) }).pick.reference).toBeUndefined()
  })
})

describe('exactLink (D43, D77; Codex 11, 12; slice 3 Codex #2, slice 4 Codex #7)', () => {
  // Written out, defaults included, on every exact link: server power (portal-orch on slice 3's Codex #2: a tab with
  // another power then still draws the sender's figures), the rack power and the chart options (D77).
  const PINNED = { kw_rngd: '3', kw_rtx: '6.5', kw_h100: '10.2', kw_h200: '10.2', rack: '15', yscale: 'linear', scale: 'measured', rackview: 'hide' }
  it('writes every key that decides what is drawn, defaults included, and no drawer', () => {
    const settings = { model: 's3-picks', on: `${RNGD4}~${H100}~${RTX2}`, vs: RTX2, drawer: RNGD4, b: '32' }
    const { s, pick: p } = pick(settings)
    expect(exactLink(settings, s, p)).toEqual({
      task: 'text',
      model: 's3-picks',
      scen: '1024/1024',
      view: 'runs',
      on: [RNGD4, H100, RTX2].join('~'),
      vs: RTX2,
      x: 'tps_user',
      y: 'tps_kw',
      slo: '20',
      b: '32',
      ...PINNED,
    })
  })
  it('keeps the axes, the SLO and server power overrides; no reference, no vs; only the runs drawn', () => {
    const stale = S3('RNGD_4', '2026.1.0', '202601010300')
    const settings = { ...on(RNGD4, stale, H100), vs: 'not-ticked', x: 'conc', y: 'out', slo: '12.5', kw_rngd: '4.5', table: 'tpot99' }
    const { s, pick: p } = pick(settings)
    const link = exactLink(settings, s, p)
    expect(link).toEqual({ task: 'text', model: 's3-picks', scen: '1024/1024', view: 'runs', on: [RNGD4, H100].join('~'), x: 'conc', y: 'out', slo: '12.5', table: 'tpot99', ...PINNED, kw_rngd: '4.5' })
    expect(Object.hasOwn(link, 'vs')).toBe(false)
  })
  it('read back, it draws the same runs against the same reference with the same server power', () => {
    const settings = { model: 's3-picks', on: `${RNGD2}~${RNGD4}~${H200}`, vs: H200, kw_rngd: '2.5', slo: '15', y: 'tpw' }
    const first = pick(settings)
    const link = exactLink(settings, first.s, first.pick)
    const again = pick(link)
    expect(ids(again.pick.ticked)).toEqual(ids(first.pick.ticked))
    expect(again.pick.reference?.id).toBe(H200)
    expect([again.s.model, again.s.shape, again.s.x, again.s.y.id, again.s.slo]).toEqual(['s3-picks', '1024/1024', 'tps_user', 'tpw', 15])
    expect(serverPower(link)('RNGD')).toBe(2.5)
    expect(exactLink(link, again.s, again.pick)).toEqual(link)
  })
  it('pins every server power in use, defaults included, so a tab that carries another power draws the sender’s (slice 3 Codex #2)', () => {
    const settings = { model: 's3-picks', on: `${RNGD4}~${RTX2}`, vs: RTX2 }
    const { s, pick: p } = pick(settings)
    const link = exactLink(settings, s, p)
    expect([link.kw_rngd, link.kw_rtx, link.kw_h100, link.kw_h200]).toEqual(['3', '6.5', '10.2', '10.2'])
    // Opened in a tab whose address carries another power (the store adds a carried key only where the link has none).
    const opened = (written: Record<string, string>) => {
      const win = createFakeWindow('#explorer?kw_rngd=5&kw_rtx=9')
      const tab = createSettingsStore({ window: win })
      const stop = tab.subscribe(() => {})
      win.navigate(`#explorer?${new URLSearchParams(written)}`)
      stop()
      return serverPower(tab.getRoute().settings)
    }
    expect([opened(link)('RNGD'), opened(link)('RTX-PRO-6000')]).toEqual([3, 6.5])
    // Without the pinned figures, that tab would draw its own (the fault slice 3's Codex #2 names).
    const unpinned = Object.fromEntries(Object.entries(link).filter(([k]) => !k.startsWith('kw_')))
    expect([opened(unpinned)('RNGD'), opened(unpinned)('RTX-PRO-6000')]).toEqual([5, 9])
  })
  it('an unknown hardware drawn with no power of its own: kw_other is pinned empty, so a carried one is not taken', () => {
    const ODD = ['RNGD_4_furiosa-llm_2026.4.0', 'RTX-PRO-6000_2_vllm_0.12.0', 'MI300X_1_vllm_0.12.0'].map((x) => `${x}--baseline--text--s3-odd-hardware--${x.startsWith('RNGD') ? '202611240300' : '202611250300'}`)
    const settings = { model: 's3-odd-hardware', scen: '1024/1024', on: ODD.join('~'), view: 'runs' }
    const { s, pick: p } = pick(settings)
    expect(p.ticked.some((r) => r.hw === 'MI300X')).toBe(true)
    expect(exactLink(settings, s, p).kw_other).toBe('')
    expect(exactLink({ ...settings, kw_other: '4' }, s, p).kw_other).toBe('4')
    // No unknown hardware drawn: no kw_other written.
    const plain = pick({ model: 's3-picks', on: `${RNGD4}~${RTX2}` })
    expect(Object.hasOwn(exactLink({ model: 's3-picks', on: `${RNGD4}~${RTX2}` }, plain.s, plain.pick), 'kw_other')).toBe(false)
  })
  it('writes the chart options asked, also one that does not apply, so it works again once it does (Codex 7)', () => {
    const settings = { model: 's3-picks', on: `${RNGD4}~${RTX2}`, scale: '8card', yscale: 'log', rackview: 'show', rack: '20', overlay: 'text' }
    const { s, pick: p } = pick(settings)
    expect(s.scale).toBe('measured') // TPS per kW: not applied
    const link = exactLink(settings, s, p)
    expect(link).toMatchObject({ scale: '8card', yscale: 'log', rackview: 'show', rack: '20', overlay: 'text' })
    const again = pick({ ...link, y: 'out' })
    expect(again.s.scale).toBe('8card')
    // An unknown value is written as what it reads as.
    const odd = { model: 's3-picks', on: `${RNGD4}~${RTX2}`, scale: 'x', yscale: 'x', rackview: 'x', rack: 'abc' }
    const o = pick(odd)
    expect(exactLink(odd, o.s, o.pick)).toMatchObject({ scale: 'measured', yscale: 'linear', rackview: 'hide', rack: '15' })
  })
  it('a custom Y: the formula and its name are written, defaults included; the parameters stay as the address has them (D77)', () => {
    // Y is custom as task 7's resolver will hand it: the scenario's Y is the custom metric.
    const custom = (settings: Record<string, string>) => {
      const p = pick(settings)
      return { s: { ...p.s, y: customMetric(readCustomY(settings)) }, pick: p.pick }
    }
    const plain = { model: 's3-picks', on: `${RNGD4}~${RTX2}`, y: 'custom', 'p.a.RNGD.4': '3', 'p.a.RTX-PRO-6000.2': '1e3' }
    const a = custom(plain)
    expect(exactLink(plain, a.s, a.pick)).toMatchObject({ y: 'custom', fy: 'out / n * 8 / a', fname: 'Custom', 'p.a.RNGD.4': '3', 'p.a.RTX-PRO-6000.2': '1e3' })
    const named = { ...plain, fy: 'out * a', fname: 'Tokens per dollar' }
    const b = custom(named)
    expect(exactLink(named, b.s, b.pick)).toMatchObject({ fy: 'out * a', fname: 'Tokens per dollar' })
    // A broken formula is written as it is, so the link opens on the same message.
    const broken = { ...plain, fy: 'out / (n * 8' }
    const c = custom(broken)
    expect(exactLink(broken, c.s, c.pick).fy).toBe('out / (n * 8')
    // Y not custom: no fy or fname written; any in the address stay as they are.
    const other = { model: 's3-picks', on: `${RNGD4}~${RTX2}`, y: 'out' }
    const o = pick(other)
    expect(Object.hasOwn(exactLink(other, o.s, o.pick), 'fy')).toBe(false)
    expect(Object.hasOwn(exactLink(other, o.s, o.pick), 'fname')).toBe(false)
    expect(exactLink({ ...other, fy: 'out * a' }, o.s, o.pick).fy).toBe('out * a')
  })
  it('Image + text: the text-only mode is written too, defaults included (D77)', () => {
    const run = R_INDEX.runs.find((r) => r.task === 'image-text' && r.kind === 'baseline' && !r.variant)
    if (!run) throw new Error('no Image + text run in the sample')
    const settings = { task: 'image-text', model: run.model, on: run.id }
    const { s, pick: p } = pick(settings)
    expect(s.task).toBe('image-text')
    expect(exactLink(settings, s, p).overlay).toBe('total')
    expect(Object.hasOwn(exactLink({ model: 's3-picks', on: RNGD4 }, pick({ model: 's3-picks', on: RNGD4 }).s, pick({ model: 's3-picks', on: RNGD4 }).pick), 'overlay')).toBe(false)
  })
})

describe('the words the list, the select and the warning use (task 7; D47, Codex 15)', () => {
  it('every row is named apart from every other row of the list, its hardware first, on every link and with Newest only off', () => {
    for (const l of P_LINKS)
      for (const newest of [{}, { newest: 'off' }] as Record<string, string>[]) {
        const { pick: p } = pick({ ...settingsOf(l.new), ...newest })
        const names = rowNames(p)
        const all = p.groups.flatMap((g) => g.runs.map((r) => names.get(r.run.id)))
        expect(all.every((n) => n !== undefined), l.name).toBe(true)
        expect(new Set(all).size, l.name).toBe(all.length)
        for (const g of p.groups) for (const r of g.runs) expect(names.get(r.run.id), l.name).toBe(`${g.name} ${r.label}`)
      }
  })
  it('a row’s name: the trigger’s hardware, then the row’s own words', () => {
    const { pick: p } = pick({ ...on(RNGD4, RNGD4_OLDER, RNGD4_LAYOUT, RNGD4_VARIANT, H100, RTX2), newest: 'off' })
    const names = rowNames(p)
    expect([RNGD4, RNGD4_OLDER, RNGD4_LAYOUT, RNGD4_VARIANT, H100, RTX2].map((id) => names.get(id))).toEqual([
      'RNGD ×4 · 2026.4.0 · measured 24 Nov 2026',
      'RNGD ×4 · 2026.4.0 · measured 10 Nov 2026',
      'RNGD ×4 tp2-dp2 · 2026.4.0',
      'RNGD ×4 tp2-dp2 · 2026.4.0 · max-num-seqs=64',
      'H100 80GB HBM3 ×1 · 0.12.0',
      'RTX PRO 6000 ×2 · 0.12.0',
    ])
  })
  it('the ticked runs as the select names them: told apart, the version always, as the chart’s lines', () => {
    const { pick: p } = pick(on(RNGD4, RNGD4_OLDER, RNGD4_LAYOUT, RNGD4_VARIANT, H100, RTX2))
    const names = tickedNames(p)
    expect([RNGD4, RNGD4_OLDER, RNGD4_LAYOUT, RNGD4_VARIANT, H100, RTX2].map((id) => names.get(id))).toEqual([
      'RNGD ×4 · 2026.4.0 · measured 24 Nov 2026',
      'RNGD ×4 · 2026.4.0 · measured 10 Nov 2026',
      'RNGD ×4 tp2-dp2 · 2026.4.0',
      'RNGD ×4 tp2-dp2 · 2026.4.0 · max-num-seqs=64',
      'H100 80GB HBM3 ×1 · 0.12.0',
      'RTX PRO 6000 ×2 · 0.12.0',
    ])
    expect(new Set(names.values()).size).toBe(6)
  })
  it('the line under the select: the run the multiple is read from; why the select is off with no RNGD run, or nothing to choose', () => {
    const named = (settings: Record<string, string>) => {
      const { pick: p } = pick(settings)
      return referenceNote(p, tickedNames(p))
    }
    expect(named(on(RNGD4, RTX2))).toEqual({ disabled: false, text: 'The multiple is read from RNGD ×4 · 2026.4.0.' })
    expect(named({ ...on(RNGD4, H100, RTX2), vs: RTX2 })).toEqual({ disabled: false, text: 'The multiple is read from RNGD ×4 · 2026.4.0.' })
    expect(named(on(H100, RTX2))).toEqual({ disabled: true, text: 'No RNGD run is ticked, so there is no multiple.' })
    expect(named(on())).toEqual({ disabled: true, text: 'No RNGD run is ticked, so there is no multiple.' })
    expect(named(on(RNGD4))).toEqual({ disabled: true, text: 'Tick another run to read RNGD ×4 · 2026.4.0 against it.' })
  })
  it('the warning: how many of the ticked runs are not drawn, and why each', () => {
    expect(goneTitle(3, 1)).toBe('1 of 3 ticked runs is not drawn')
    expect(goneTitle(4, 2)).toBe('2 of 4 ticked runs are not drawn')
    expect(goneTitle(1, 1)).toBe('The ticked run is not drawn')
    expect(goneWhy('not-on-site')).toBe('not on this site')
    expect(goneWhy('not-this-model-task-shape')).toBe('not a run of this model, task and shape')
  })
})
