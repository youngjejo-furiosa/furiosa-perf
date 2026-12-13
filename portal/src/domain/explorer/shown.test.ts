import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import { pointsAt } from '../../data/shapes'
import type { Featured, LoadedRun, RunFile, SiteIndex } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { link, run } from '../explorer-samples.testing'
import { findMetric, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { candidates, compareOf, resolveCompare } from './compare'
import { R_FEATURED, R_INDEX, R_LINKS, R_LOADED, releasesLink, resolveReleases, rrun, settingsOf, CTX as R_CTX } from '../explorer-releases.testing'
import { generationRuns } from '../versions'
import { releaseChanges } from './releases'
import { shownChanges, shownMultiple, resolveShown, shownPoints, viewPatch } from './shown'
import { P_LOADED, picksLink } from '../explorer-picks.testing'
import { readExplorer, resolveScenario } from './state'
import { I_INDEX, imageCtx, imageLink, imageLoaded, imageRun, imageScenario } from '../explorer-image.testing'
import { textOnlyToLoad } from './image-text'

// One resolver for the runs drawn, whatever the view (D33). Task 3 moves "vs RTX PRO 6000" onto it with no change in
// what that view shows: its runs, lead and run read against are Compare's pair, as slice 2 drew them.

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
const LOADED: ReadonlyMap<string, LoadedRun> = new Map(
  Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)]),
)
const resolve = (settings: Record<string, string>, loaded?: ReadonlyMap<string, LoadedRun>) => {
  const asked = readExplorer(settings)
  const s = resolveScenario(INDEX, FEATURED, asked)
  const compare = compareOf(INDEX, s, asked, loaded, CTX)
  return { s, compare, shown: resolveShown(INDEX, s, asked, compare) }
}
const metric = (id: string) => findMetric(id) as MetricDef
const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)

describe('resolveShown: "vs RTX PRO 6000" (D33)', () => {
  it('the default pair: RNGD first and as the lead, RTX PRO 6000 read against, the pair’s two files to load', () => {
    const { compare, shown } = resolve({})
    expect(shown.view).toBe('vs')
    expect(ids(shown.runs)).toEqual([compare!.rngd!.id, compare!.rtx!.id])
    expect(ids(shown.runs)).toEqual(link('the default pair').shown)
    expect(shown.lead?.id).toBe(compare!.rngd!.id)
    expect(shown.against?.id).toBe(compare!.rtx!.id)
    expect(shown.toLoad).toEqual(compare!.toLoad)
    expect(shown.pending).toBe(false)
  })
  it('a model with no RTX PRO 6000 run: RNGD alone, read against nothing', () => {
    const { shown } = resolve({ model: 'no-client-command' })
    expect(shown.runs.map((r) => r.hw)).toEqual(['RNGD'])
    expect(shown.lead?.hw).toBe('RNGD')
    expect(shown.against).toBeUndefined()
  })
  it('Best per side before its scores: nothing drawn, every candidate to load, pending; once scored, the winners', () => {
    const settings = { model: 'explorer-best-layout', counts: 'best' }
    const { compare, shown } = resolve(settings)
    expect(shown.pending).toBe(true)
    expect(shown.runs).toEqual([])
    expect([shown.lead, shown.against]).toEqual([undefined, undefined])
    expect(shown.toLoad).toEqual(compare!.toLoad)
    expect(shown.toLoad.length).toBeGreaterThan(2)
    const scored = resolve(settings, LOADED)
    expect(scored.shown.pending).toBe(false)
    expect(ids(scored.shown.runs)).toEqual([scored.compare!.rngd!.id, scored.compare!.rtx!.id])
    expect(scored.shown.runs[0]?.layout).toBe('tp2-dp2')
  })
  it('nothing to compare (no Compare model): nothing drawn and nothing to load', () => {
    const asked = readExplorer({})
    const s = resolveScenario(INDEX, FEATURED, asked)
    expect(resolveShown(INDEX, s, asked, undefined)).toEqual({ view: 'vs', runs: [], lead: undefined, against: undefined, reference: undefined, toLoad: [], textOnly: [], pending: false })
  })
  it('the reference "Pick runs…" starts with is the run read against, RTX PRO 6000 (D41, Codex 8)', () => {
    const { compare, shown } = resolve({})
    expect(shown.reference?.id).toBe(compare!.rtx!.id)
    const pending = resolve({ model: 'explorer-best-layout', counts: 'best' })
    expect(pending.shown.reference).toBeUndefined()
  })
})

const pickOf = (settings: Record<string, string>) => resolveReleases(settings, P_LOADED)

describe('resolveShown: Pick runs… (D41-D43)', () => {
  const PICKS = { model: 's3-picks', scen: '1024/1024' }
  it('the runs ticked, in list order, the lead first; read against the reference; the ticked files to load', () => {
    const l = picksLink('six runs across four hardware')
    const { shown } = pickOf(settingsOf(l.new))
    expect(shown.view).toBe('runs')
    expect(ids(shown.runs)).toEqual(l.shown)
    expect(shown.lead?.id).toBe(l.lead)
    expect(shown.runs[0]?.id).toBe(l.lead)
    expect(shown.against?.id).toBe(l.against)
    expect(shown.reference?.id).toBe(l.against)
    expect(shown.toLoad).toEqual(l.shown)
    expect(shown.pending).toBe(false)
    expect(ids(shown.pick!.ticked)).toEqual(l.shown)
  })
  it('never waits for Best per side: its candidates are not loaded, and nothing is pending', () => {
    const l = picksLink('two ticks with vs')
    const { compare, shown } = resolveReleases({ ...settingsOf(l.new), counts: 'best' })
    expect(compare!.pending).toBe(true)
    expect([shown.pending, ids(shown.runs), shown.toLoad]).toEqual([false, l.shown, l.shown])
  })
  it('no on key: the pair "vs RTX PRO 6000" draws under Same count, its RTX PRO 6000 run as the reference, whatever the shortcut (D41)', () => {
    const want = picksLink('view=runs with no on').shown
    for (const extra of [{}, { counts: 'best' }, { counts: 'hand', rn: '2', gn: '1' }] as Record<string, string>[]) {
      const { shown } = resolveReleases({ model: 's3-picks', view: 'runs', ...extra })
      expect(ids(shown.runs)).toEqual(want)
      expect(shown.against?.id).toBe(want[1])
    }
  })
  it('an empty on: nothing drawn and nothing to load; the pick says so', () => {
    const { shown } = pickOf({ ...PICKS, view: 'runs', on: '' })
    expect([shown.runs, shown.lead, shown.against, shown.reference, shown.toLoad]).toEqual([[], undefined, undefined, undefined, []])
    expect(shown.pick?.ticked).toEqual([])
  })
  it('a missing ID is named in the pick and never replaced (D43)', () => {
    const { shown } = pickOf(settingsOf(picksLink('one stale ID').new))
    expect(shown.pick?.gone.map((g) => g.why)).toEqual(['not-on-site'])
    expect(shown.runs.length).toBe(2)
  })
  it('the multiple is the lead against the reference, when the reference is not the first rival (Codex 14)', () => {
    for (const name of ['three hardware; vs is the second GPU', 'the same three, vs the first GPU', 'six runs across four hardware', 'the fixtures: four hardware']) {
      const l = picksLink(name)
      const { s, shown } = pickOf(settingsOf(l.new))
      const m = shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), metric(l.y), 20, CTX)
      expect(m, name).toEqual({ state: 'value', value: l.multiple })
    }
    // The two GPUs differ at the SLO, so reading against the first rival would give another figure.
    const a = picksLink('three hardware; vs is the second GPU').multiple
    const b = picksLink('the same three, vs the first GPU').multiple
    expect(a).not.toBeCloseTo(b!, 2)
  })
  it('another RNGD run as the reference: the lead over it (D42; no old figure)', () => {
    const { s, shown } = pickOf(settingsOf(picksLink('vs names an RNGD run').new))
    expect([shown.lead?.n, shown.against?.n, shown.against?.hw]).toEqual([2, 4, 'RNGD'])
    const m = shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), metric('tps_kw'), 20, CTX)
    expect(m.state).toBe('value')
  })
  it('no reference, or a reference not ticked: no multiple (question 6)', () => {
    for (const name of ['ticks with no vs', 'vs names a run that is not ticked']) {
      const { s, shown } = pickOf(settingsOf(picksLink(name).new))
      expect(shown.against, name).toBeUndefined()
      expect(shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), metric('tps_kw'), 20, CTX), name).toEqual({ state: 'none' })
    }
  })
})

describe('a link to exact runs, after the site changed (D43, Codex 2)', () => {
  const two = (ver: string, date: string) => `RNGD_4_furiosa-llm_${ver}--baseline--text--s3-releases-two--${date}`
  const X = two('2026.4.0', '202611240300')
  const Y = two('2026.3.0', '202609150300')
  const RTX = 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-releases-two--202611250300'
  const exact = { task: 'text', model: 's3-releases-two', scen: '1024/1024', view: 'runs', on: X, x: 'tps_user', y: 'tps_kw', slo: '20' }
  const resolveIn = (index: SiteIndex, settings: Record<string, string>) => {
    const asked = readExplorer(settings)
    const s = resolveScenario(index, R_FEATURED, asked)
    return { s, shown: resolveShown(index, s, asked, compareOf(index, s, asked, undefined, R_CTX)) }
  }
  it('a pinned run measured again since at another shape only: the same shape, the same run, its own points', () => {
    // Every run of the model is measured again later at 2048/2048 only, so the live view has no 1024/1024; the pinned
    // run also lists 2048/2048, where it has no points: the link must not move to it.
    const again = (id: string) => ({ ...rrun(id), id: `${id}-again`, date: '2026-12-01T03:00:00+00:00', shapes: ['2048/2048'] })
    const index = {
      ...R_INDEX,
      runs: [...R_INDEX.runs.map((r) => ([X, Y, RTX].includes(r.id) ? { ...r, shapes: ['1024/1024', '2048/2048'] } : r)), again(X), again(Y), again(RTX)],
    }
    expect(resolveIn(index, { model: 's3-releases-two' }).s.shapes).toEqual(['2048/2048'])
    const { s, shown } = resolveIn(index, exact)
    expect([s.model, s.shape]).toEqual(['s3-releases-two', '1024/1024'])
    expect(ids(shown.runs)).toEqual([X])
    expect(shown.pick?.gone).toEqual([])
    expect(shown.pick?.groups[0]?.runs.map((r) => [r.run.id, r.olderMeasurement])).toEqual([[X, true]])
    const drawn = shownPoints(shown, R_LOADED, s.shape!)
    expect(drawn[0]?.points.length).toBe(7)
    expect(drawn[0]?.points).toEqual(pointsAt(R_LOADED.get(X)!.points, '1024/1024'))
  })
  it('a model removed from the site: its IDs are named as not on the site, and no run of another model is drawn', () => {
    const index = { ...R_INDEX, runs: R_INDEX.runs.filter((r) => r.model !== 's3-releases-two') }
    const { s, shown } = resolveIn(index, { ...exact, on: `${X}~${Y}` })
    expect(s.model).not.toBe('s3-releases-two')
    expect(s.view).toBe('runs')
    expect(shown.runs).toEqual([])
    expect(shown.toLoad).toEqual([])
    expect(shown.pick?.gone).toEqual([
      { id: X, why: 'not-on-site' },
      { id: Y, why: 'not-on-site' },
    ])
  })
})

describe('viewPatch (D41, Codex 8)', () => {
  it('to Pick runs… from "vs RTX PRO 6000": the view, the runs on screen as on, the run read against as vs, in one patch', () => {
    const { shown } = resolve({})
    expect(viewPatch('runs', shown)).toEqual({ view: 'runs', on: ids(shown.runs).join('~'), vs: shown.against!.id })
  })
  it('to Pick runs… from Across releases: every release drawn, the previous release as the reference', () => {
    const l = releasesLink('five releases')
    const { shown } = resolveReleases(settingsOf(l.new))
    expect(viewPatch('runs', shown)).toEqual({ view: 'runs', on: l.expected.runs.join('~'), vs: l.expected.runs[1] })
    const one = resolveReleases(settingsOf(releasesLink('the count row picks ×8').new)).shown
    expect(viewPatch('runs', one)).toEqual({ view: 'runs', on: one.runs[0]!.id, vs: null })
  })
  it('the click changes nothing on the chart: the patched address draws the same runs, read against the same run', () => {
    for (const settings of [{}, { model: 's3-picks' }, settingsOf(releasesLink('five releases').new)]) {
      const before = resolveReleases(settings, P_LOADED).shown
      const after = resolveReleases({ ...settings, ...(viewPatch('runs', before) as Record<string, string>) }, P_LOADED).shown
      expect(after.view).toBe('runs')
      expect(ids(after.runs)).toEqual(ids(before.runs))
      expect(after.lead?.id).toBe(before.lead?.id)
      expect(after.against?.id).toBe(before.view === 'releases' ? before.reference?.id : before.against?.id)
    }
  })
  it('while Best per side waits for its scores: the view alone, carrying nothing (task 4’s note)', () => {
    for (const settings of [{ model: 'explorer-best-layout', counts: 'best' }, { ...settingsOf(releasesLink('Best per side picks ×8').new), on: 'stale' }] as Record<string, string>[]) {
      const { shown } = resolveReleases(settings)
      expect(shown.pending).toBe(true)
      expect(viewPatch('runs', shown)).toEqual({ view: 'runs', on: null, vs: null })
    }
  })
  it('from Pick runs… to another view: on and vs removed; the view shown writes nothing', () => {
    const { shown } = pickOf(settingsOf(picksLink('two ticks with vs').new))
    expect(viewPatch('vs', shown)).toEqual({ view: 'vs', on: null, vs: null })
    expect(viewPatch('releases', shown)).toEqual({ view: 'releases', on: null, vs: null })
    expect(viewPatch('runs', shown)).toBeUndefined()
    const vs = resolve({}).shown
    expect(viewPatch('vs', vs)).toBeUndefined()
    expect(viewPatch('releases', vs)).toEqual({ view: 'releases', on: null, vs: null })
  })
})

describe('shownPoints: the runs drawn whose files are loaded, in chart order, at the shape', () => {
  it('each run with its points at the shape, in the order resolved', () => {
    const { s, shown } = resolve({})
    const drawn = shownPoints(shown, LOADED, s.shape!)
    expect(drawn.map((d) => d.run.id)).toEqual(ids(shown.runs))
    for (const d of drawn) expect(d.points).toEqual(pointsAt(LOADED.get(d.run.id)!.points, s.shape!))
  })
  it('a run whose file is not loaded is left out', () => {
    const { s, shown } = resolve({})
    const only = new Map([[shown.runs[1]!.id, LOADED.get(shown.runs[1]!.id)!]])
    expect(shownPoints(shown, only, s.shape!).map((d) => d.run.id)).toEqual([shown.runs[1]!.id])
    expect(shownPoints(shown, new Map(), s.shape!)).toEqual([])
  })
})

describe('shownMultiple: the lead against the run read against, at the SLO', () => {
  it('the default pair: task 2’s multiple, the old page’s figure', () => {
    const { s, shown } = resolve({})
    const m = shownMultiple(shown, shownPoints(shown, LOADED, s.shape!), metric('tps_kw'), 20, CTX)
    expect(m).toEqual({ state: 'value', value: link('the default pair').multiple })
  })
  it('read from the lead against `against`, wherever they sit in the list (D42)', () => {
    const { s, shown } = resolve({})
    const swapped = { ...shown, runs: [...shown.runs].reverse() }
    const drawn = shownPoints(swapped, LOADED, s.shape!)
    expect(shownMultiple(swapped, drawn, metric('tps_kw'), 20, CTX)).toEqual({ state: 'value', value: link('the default pair').multiple })
  })
  it('one side only, or a file not loaded: no multiple', () => {
    const one = resolve({ model: 'no-client-command' })
    expect(shownMultiple(one.shown, shownPoints(one.shown, LOADED, one.s.shape!), metric('tps_kw'), 20, CTX)).toEqual({ state: 'none' })
    const { s, shown } = resolve({})
    const half = new Map([[shown.runs[0]!.id, LOADED.get(shown.runs[0]!.id)!]])
    expect(shownMultiple(shown, shownPoints(shown, half, s.shape!), metric('tps_kw'), 20, CTX)).toEqual({ state: 'none' })
  })
  it('a side not measured at the SLO says which: the lead as "rngd", the run read against as "other"', () => {
    const l = link('SLO above every')
    const { s, shown } = resolve(l.settings)
    expect(ids(shown.runs)).toEqual(l.shown)
    const m = shownMultiple(shown, shownPoints(shown, LOADED, s.shape!), metric(l.y), l.slo, { serverPower: serverPower(l.settings), scale: 'measured' })
    expect(m).toEqual({ state: 'not-measured', side: 'rngd' })
    expect(run(l.shown[0]!).hw).toBe('RNGD')
  })
})

describe('resolveShown: Across releases (D36, questions 3 and 4)', () => {
  it('every Across releases link: the runs drawn are the old facts’ runs, newest first, the newest as the lead, read against nothing', () => {
    for (const l of R_LINKS) {
      const { shown } = resolveReleases(settingsOf(l.new), R_LOADED)
      expect(shown.view, l.name).toBe('releases')
      expect(shown.pending, l.name).toBe(false)
      expect(ids(shown.runs), l.name).toEqual(l.expected.runs)
      expect(shown.lead?.id, l.name).toBe(l.expected.runs[0])
      expect(shown.against, l.name).toBeUndefined()
      expect(shown.releases, l.name).toEqual({ count: l.expected.count, missing: l.expected.missing })
    }
  })
  it('the count comes from the count row, whatever its shortcut: Same count ×4, by hand ×8, Best per side ×8', () => {
    expect(resolveReleases({ model: 's3-releases', view: 'releases' }).shown.releases?.count).toBe(4)
    expect(resolveReleases(settingsOf(releasesLink('the count row picks ×8').new)).shown.releases?.count).toBe(8)
    const best = settingsOf(releasesLink('Best per side picks ×8').new)
    expect(resolveReleases(best, R_LOADED).shown.releases?.count).toBe(8)
    // Same count would give ×4 for this model: the count follows the shortcut.
    expect(resolveReleases({ ...best, counts: 'same' }, R_LOADED).shown.releases?.count).toBe(4)
  })
  it('a count picked by hand that the newest release lacks: the nearest it has, as the count row draws it (question 3)', () => {
    const { compare, shown } = resolveReleases({ model: 's3-releases', view: 'releases', counts: 'hand', rn: '2' })
    expect(compare!.rows[0].picked).toBe(4)
    expect(shown.releases?.count).toBe(4)
  })
  it('Same count and by hand: the release runs are the files to load', () => {
    for (const settings of [{ model: 's3-releases', view: 'releases' }, settingsOf(releasesLink('the count row picks ×8').new)]) {
      const { shown } = resolveReleases(settings)
      expect(shown.toLoad).toEqual(ids(shown.runs))
    }
  })
  it('the reference "Pick runs…" starts with is the previous release drawn (D41, Codex 8); none with one release', () => {
    const l = releasesLink('five releases')
    expect(resolveReleases(settingsOf(l.new)).shown.reference?.id).toBe(l.expected.runs[1])
    expect(resolveReleases(settingsOf(releasesLink('the count row picks ×8').new)).shown.reference).toBeUndefined()
  })
  it('Best per side before its scores (Codex 8, made explicit): pending, nothing drawn, no reference to carry; every candidate and every release run at each count the newest release has is loaded, so the runs are in when the scores are', () => {
    const settings = settingsOf(releasesLink('Best per side picks ×8').new)
    const { compare, shown } = resolveReleases(settings)
    expect(compare!.pending).toBe(true)
    expect(shown.pending).toBe(true)
    expect([shown.runs, shown.lead, shown.against, shown.reference, shown.releases]).toEqual([[], undefined, undefined, undefined, undefined])
    for (const id of compare!.toLoad) expect(shown.toLoad).toContain(id)
    // Both counts the newest release has: ×4's five releases and ×8's one.
    for (const l of [releasesLink('five releases'), releasesLink('Best per side picks ×8')]) for (const id of l.expected.runs) expect(shown.toLoad).toContain(id)
    expect(new Set(shown.toLoad).size).toBe(shown.toLoad.length)
    // Once scored: the winner's count, and the candidates still load (the count row keeps its count).
    const scored = resolveReleases(settings, R_LOADED)
    expect(scored.shown.pending).toBe(false)
    for (const id of [...scored.compare!.toLoad, ...ids(scored.shown.runs)]) expect(scored.shown.toLoad).toContain(id)
  })
  it('Best per side (portal-orch, 13 Dec): the newest release draws the run that won, a layout run included, so the newest line is the winner; older releases draw their plain run at its count, a layout-only release its layout run', () => {
    // s3-releases-layout at ×4: 2026.4.0 plain; 2026.3.0 plain and tp2-dp2; 2026.2.0 tp2-dp2 only. Added: a tp2-dp2
    // run of 2026.4.0, which Best per side is made to pick (a score per run, as Compare's scores are).
    const l = releasesLink('only a layout run')
    const [plain4, plain3, layout2] = l.expected.runs.map(rrun) as [ReturnType<typeof rrun>, ReturnType<typeof rrun>, ReturnType<typeof rrun>]
    expect([plain4.layout, plain3.layout, layout2.layout]).toEqual(['', '', 'tp2-dp2'])
    const winner = { ...plain4, id: plain4.id.replace('RNGD_4_', 'RNGD_4-tp2-dp2_'), layout: 'tp2-dp2', source: plain4.source.replace('RNGD_4_', 'RNGD_4-tp2-dp2_') }
    const index = { ...R_INDEX, runs: [...R_INDEX.runs, winner] }
    const settings = { model: 's3-releases-layout', view: 'releases', counts: 'best' }
    const asked = readExplorer(settings)
    const s = resolveScenario(index, R_FEATURED, asked)
    const c = candidates(generationRuns(index).filter((r) => r.task === 'text'), 's3-releases-layout', s.shape!)
    const scoredFor = (top: string) => resolveCompare(c, asked, (r) => (r.id === top ? 1000 : 1))
    const won = scoredFor(winner.id)
    expect(won.rngd?.id).toBe(winner.id)
    const shown = resolveShown(index, s, asked, won)
    expect(ids(shown.runs)).toEqual([winner.id, plain3.id, layout2.id])
    expect([shown.lead?.id, shown.reference?.id, shown.releases?.count]).toEqual([winner.id, plain3.id, 4])
    expect(shown.toLoad).toContain(winner.id)
    // A plain winner: the plain run, as before; Same count never draws the layout run.
    expect(ids(resolveShown(index, s, asked, scoredFor(plain4.id)).runs)).toEqual(l.expected.runs)
    const same = readExplorer({ ...settings, counts: 'same' })
    expect(ids(resolveShown(index, s, same, compareOf(index, s, same, undefined, R_CTX)).runs)).toEqual(l.expected.runs)
  })
  it('a model with no RNGD run: nothing drawn, no count, no release named', () => {
    const index = { ...R_INDEX, runs: R_INDEX.runs.filter((r) => !(r.model === 's3-releases' && r.hw === 'RNGD')) }
    const asked = readExplorer({ model: 's3-releases', view: 'releases' })
    const s = resolveScenario(index, R_FEATURED, asked)
    expect(s.model).toBe('s3-releases')
    const shown = resolveShown(index, s, asked, compareOf(index, s, asked, undefined, R_CTX))
    expect([shown.runs, shown.lead, shown.reference, shown.toLoad]).toEqual([[], undefined, undefined, []])
    expect(shown.releases).toEqual({ count: undefined, missing: [] })
  })
})

describe('shownChanges: the change figures once every release’s file is in', () => {
  it('equal releaseChanges on the runs drawn; undefined while a file is on its way, so no figure reads a partial list', () => {
    const l = releasesLink('five releases')
    const { s, shown } = resolveReleases(settingsOf(l.new))
    const y = metric('tps_kw')
    const all = shownChanges(shown, shownPoints(shown, R_LOADED, s.shape!), y, 20, R_CTX)
    expect(all).toEqual(releaseChanges(shownPoints(shown, R_LOADED, s.shape!), y, 20, R_CTX))
    expect(all?.previous?.ver).toBe('2026.3.0')
    const partial = new Map([...R_LOADED].filter(([id]) => id !== l.expected.runs[1]))
    expect(shownChanges(shown, shownPoints(shown, partial, s.shape!), y, 20, R_CTX)).toBeUndefined()
  })
  it('not Across releases: none', () => {
    const { s, shown } = resolve({})
    expect(shownChanges(shown, shownPoints(shown, LOADED, s.shape!), metric('tps_kw'), 20, CTX)).toBeUndefined()
  })
})

// Slice 4, task 8 (D68, D29; Codex 1): the Text files the text-only lines need follow the runs drawn, so under Best
// per side they are known once the winners are, never from the unscored first result, which draws nothing.
describe('resolveShown: the text-only lines\' Text files (D68)', () => {
  const imageResolve = (settings: Record<string, string>, loaded?: ReadonlyMap<string, LoadedRun>) => {
    const asked = readExplorer(settings)
    const s = imageScenario(settings)
    const compare = compareOf(I_INDEX, s, asked, loaded, imageCtx(settings))
    return { s, compare, shown: resolveShown(I_INDEX, s, asked, compare) }
  }
  const BASE = { task: 'image-text', model: 's4-image', scen: '768/1024@512x512' }
  const textOf = (runs: readonly { id: string }[]) => textOnlyToLoad(I_INDEX, { overlay: 'total' }, runs.map((r) => imageRun(r.id)))

  it('"vs RTX PRO 6000" under Same count: the pair\'s two Text runs; none with "Hide" or on Text', () => {
    const { shown } = imageResolve(BASE)
    expect(shown.runs.map((r) => r.hw)).toEqual(['RNGD', 'RTX-PRO-6000'])
    expect(shown.textOnly).toEqual(textOf(shown.runs))
    expect(shown.textOnly).toHaveLength(2)
    expect(shown.textOnly.every((id) => imageRun(id).task === 'text')).toBe(true)
    expect(shown.toLoad).toEqual(ids(shown.runs))
    expect(imageResolve({ ...BASE, overlay: 'off' }).shown.textOnly).toEqual([])
    expect(resolve({}).shown.textOnly).toEqual([])
  })

  it('Best per side: none while the scores are out (nothing drawn yet); the winners\' Text runs once scored', () => {
    const settings = { ...BASE, counts: 'best' }
    const cold = imageResolve(settings)
    expect(cold.shown.pending).toBe(true)
    expect(cold.shown.textOnly).toEqual([])
    const scored = imageResolve(settings, imageLoaded())
    expect(scored.shown.pending).toBe(false)
    expect(scored.shown.runs.length).toBe(2)
    expect(scored.shown.textOnly).toEqual(textOf(scored.shown.runs))
    expect(scored.shown.textOnly.length).toBeGreaterThan(0)
  })

  it('Across releases, with Best per side too: none while waiting; each release drawn\'s Text run once known', () => {
    const releases = imageResolve({ ...BASE, view: 'releases' })
    expect(releases.shown.runs.map((r) => r.ver)).toEqual(['2026.4.0', '2026.3.0', '2026.2.0'])
    expect(releases.shown.textOnly).toEqual(textOf(releases.shown.runs))
    expect(releases.shown.textOnly).toHaveLength(3)
    const cold = imageResolve({ ...BASE, view: 'releases', counts: 'best' })
    expect([cold.shown.pending, cold.shown.textOnly]).toEqual([true, []])
    const scored = imageResolve({ ...BASE, view: 'releases', counts: 'best' }, imageLoaded())
    expect(scored.shown.pending).toBe(false)
    expect(scored.shown.textOnly).toEqual(textOf(scored.shown.runs))
  })

  it('Pick runs…: the ticked runs\' Text runs, once each where two image runs share one (Codex 2)', () => {
    const l = imageLink("gemma's plain run and its max_soft_tokens=560 run")
    const { shown } = imageResolve(l.settings)
    expect(ids(shown.runs)).toEqual(l.shown)
    expect(shown.textOnly).toEqual([...new Set(l.textOnly.map((t) => t.textRun))])
  })
})
