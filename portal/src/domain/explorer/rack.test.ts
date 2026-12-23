import { describe, expect, it } from 'vitest'
import { toPoint } from '../../data/point'
import type { Point, RunSummary } from '../../data/types'
import { RACK_LINKS, rackDrawn, rackLink, rackRun, type RackLink } from '../explorer-rack.testing'
import type { MetricContext } from '../metrics'
import { serverPower } from '../server-power'
import { buildRack, rackFacts, rackMultipleText, toBarSeries, type RackModel } from './rack'
import { seriesIdentities } from './series'
import type { ShownRuns } from './shown'
import type { ViewId } from './state'

// The rack chart's model (D58-D61, plan task 4). Expected figures come from the old page's rack facts (task 1).

const ctxOf = (settings: Record<string, string> = {}): MetricContext => ({ serverPower: serverPower(settings), scale: 'measured' })
const shownOf = (runs: readonly RunSummary[], view: ViewId, lead?: RunSummary, against?: RunSummary): ShownRuns => ({
  view,
  runs,
  lead,
  against,
  reference: against,
  toLoad: runs.map((r) => r.id),
  textOnly: [],
  pending: false,
})
// A link as the page draws it: its runs in its order, the lead and the run read against as the header has them.
function rackOf(l: RackLink, o: { view?: ViewId; against?: string | null; rackKw?: number; slo?: number } = {}): RackModel {
  const drawn = rackDrawn(l)
  const runs = drawn.map((d) => d.run)
  const against = o.against === undefined ? l.against : o.against
  const view = o.view ?? (runs.length === 2 ? 'vs' : 'runs')
  const shown = shownOf(runs, view, l.lead ? rackRun(l.lead) : undefined, against ? rackRun(against) : undefined)
  return buildRack(shown, drawn, o.slo ?? l.slo, o.rackKw ?? l.rackKw, ctxOf(l.settings))
}

// Points at the given batches, each with its TPS per user (out = TPS per user × batch).
function pts(rows: readonly (readonly [conc: number, perUser: number])[]): Point[] {
  return rows.map(([conc, perUser]) => toPoint({ 'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: conc, 'Output Throughput(tok/s)': perUser * conc }))
}
const fake = (hw: string, n: number, ver: string): RunSummary =>
  ({ id: `${hw}_${n}_${ver}`, hw, n, ver, layout: '', variant: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', date: '2026-11-24T03:00:00+00:00' }) as RunSummary
// Meets SLO 20 at its largest batch, 8: a bound. Crosses 20 at 4 users. Never meets it.
const BOUND = pts([[1, 40], [4, 30], [8, 25]])
const CROSS = pts([[1, 40], [2, 30], [4, 20], [8, 15]])
const BELOW = pts([[1, 15], [2, 10]])

describe('buildRack: the bars (D58)', () => {
  it('on every rack link: one bar per run drawn that has a server power and a result, in chart order, with the old figures', () => {
    let n = 0
    for (const l of RACK_LINKS) {
      const rack = rackOf(l)
      const want = l.bars.filter((b) => !b.none)
      expect(rack.bars.map((b) => b.run.id), l.name).toEqual(want.map((b) => b.run))
      rack.bars.forEach((b, i) => {
        const o = want[i]
        expect({ users: b.users, ge: b.ge, servers: b.servers, perServer: b.perServer, kw: b.kw }, `${l.name}: ${b.run.id}`).toEqual({
          users: o?.users,
          ge: o?.ge,
          servers: o?.servers,
          perServer: o?.perServer,
          kw: o?.kw,
        })
        n++
      })
    }
    expect(n).toBeGreaterThan(35)
  })
  it('a hardware with no server power gets no bar; with kw_other=4 it gets one from 4 kW (Codex 16)', () => {
    expect(rackOf(rackLink('a hardware with no server power')).bars.map((b) => b.run.hw)).toEqual(['RNGD', 'RTX-4090', 'RTX-PRO-6000'])
    const other = rackOf(rackLink('MI300X with kw_other=4')).bars.find((b) => b.run.hw === 'MI300X')
    expect(other).toMatchObject({ kw: 4, servers: 3 })
  })
  it('the rack power and the SLO are the ones given: 15, 13 and 12.9 kW at 6.5 kW are 2, 2 and 1 servers', () => {
    const l = rackLink('the default pair')
    const rtx = (rackKw: number) => rackOf(l, { rackKw }).bars.find((b) => b.run.hw === 'RTX-PRO-6000')?.servers
    expect([rtx(15), rtx(13), rtx(12.9)]).toEqual([2, 2, 1])
    expect(rackOf(l, { rackKw: 13 }).rackKw).toBe(13)
    expect(rackOf(l, { slo: 30 }).bars.map((b) => b.users)).toEqual(rackLink('SLO 30').bars.map((b) => b.users))
  })
  it('no bar for a text-only run: a run drawn that the resolver does not show is not read', () => {
    const l = rackLink('the default pair')
    const drawn = rackDrawn(l)
    const textOnly = { run: { ...(drawn[0]?.run as RunSummary), id: 'RNGD-text-only', task: 'text' }, points: drawn[0]?.points ?? [], textOnly: true }
    const shown = shownOf(drawn.map((d) => d.run), 'vs', drawn[0]?.run, drawn[1]?.run)
    const rack = buildRack(shown, [...drawn, textOnly], l.slo, l.rackKw, ctxOf())
    expect(rack.bars.map((b) => b.run.id)).toEqual(drawn.map((d) => d.run.id))
  })
  it('a run whose file is not in yet has no bar; the order is the chart order, not the order the files came in', () => {
    const l = rackLink('three hardware ticked')
    const drawn = rackDrawn(l)
    const shown = shownOf(drawn.map((d) => d.run), 'runs', drawn[0]?.run, rackRun(l.against as string))
    const late = buildRack(shown, [drawn[2], drawn[0]].filter((d) => d !== undefined), l.slo, l.rackKw, ctxOf())
    expect(late.bars.map((b) => b.run.id)).toEqual([drawn[0]?.run.id, drawn[2]?.run.id])
  })
  it('each bar is named by its line, then its servers and users per server in brackets, kept on one line, "≥" before a bound', () => {
    expect(rackOf(rackLink('a "≥" bar')).bars.map((b) => [b.name, b.label])).toEqual([
      ['RNGD ×4, 2026.4.0', 'RNGD ×4, 2026.4.0 (5\u00A0servers\u00A0×\u00A0≥\u00A0128\u00A0users)'],
      ['RTX PRO 6000 ×2, 0.12.0', 'RTX PRO 6000 ×2, 0.12.0 (2\u00A0servers\u00A0×\u00A00\u00A0users)'],
    ])
    expect(rackOf(rackLink('the default pair')).bars.map((b) => b.label)).toEqual([
      'RNGD ×4, 2026.4.0 (5\u00A0servers\u00A0×\u00A0435\u00A0users)',
      'RTX PRO 6000 ×2, 0.12.0 (2\u00A0servers\u00A0×\u00A0467\u00A0users)',
    ])
    // One server; no server at all.
    expect(rackOf(rackLink('one measured batch')).bars.find((b) => b.run.hw.startsWith('H100'))?.label).toBe(
      'H100 80GB HBM3 ×1, 0.12.0 (1\u00A0server\u00A0×\u00A0≥\u00A0128\u00A0users)',
    )
    expect(rackOf(rackLink('rack=0.3')).bars.map((b) => b.label)).toEqual([
      'RNGD ×4, 2026.4.0 (3\u00A0servers\u00A0×\u00A0435\u00A0users)',
      'RTX PRO 6000 ×2, 0.12.0 (0\u00A0servers\u00A0×\u00A0467\u00A0users)',
    ])
  })
  it('five releases of one hardware are told apart by their versions, as their lines are', () => {
    expect(rackOf(rackLink('every release ticked'), { view: 'releases', against: null }).bars.map((b) => b.name)).toEqual([
      'RNGD ×4, 2026.4.0',
      'RNGD ×4, 2026.3.0',
      'RNGD ×4, 2026.3.0b3',
      'RNGD ×4, 2026.3.0b1',
      'RNGD ×4, 2026.2.0',
    ])
  })
})

describe('buildRack: the colours follow the lines (D60; Codex 10, portal-orch: the newest-release rule)', () => {
  it('the run whose line is in full red is the brand bar; every other RNGD bar takes the last slot, orange', () => {
    const rack = rackOf(rackLink('every release ticked'), { view: 'releases', against: null })
    expect(rack.bars.map((b) => b.identity)).toEqual([{ brand: true }, { brand: false, slot: 5 }, { brand: false, slot: 5 }, { brand: false, slot: 5 }, { brand: false, slot: 5 }])
  })
  it('an older RNGD run listed first: the newer run is the brand bar, as its line is full red, not the first in list order', () => {
    const older = fake('RNGD', 2, '2026.3.0')
    const newer = fake('RNGD', 4, '2026.4.0')
    const gpu = fake('RTX-PRO-6000', 2, '0.12.0')
    const runs = [older, newer, gpu]
    const rack = buildRack(shownOf(runs, 'runs', older, gpu), runs.map((run) => ({ run, points: CROSS })), 20, 15, ctxOf())
    expect(rack.bars.map((b) => [b.run.id, b.identity])).toEqual([
      [older.id, { brand: false, slot: 5 }],
      [newer.id, { brand: true }],
      [gpu.id, { brand: false, slot: 2 }],
    ])
    // The same run as the lines' rule picks.
    const full = seriesIdentities(runs).findIndex((x) => x.brand && x.shade === 1)
    expect(runs[full]?.id).toBe(newer.id)
  })
  it('every other hardware takes its line’s pinned slot; two releases of one GPU share a fill (the bars have one shade, K2)', () => {
    const odd = rackOf(rackLink('MI300X with kw_other=4'))
    expect(odd.bars.map((b) => [b.run.hw, b.identity])).toEqual([
      ['RNGD', { brand: true }],
      ['RTX-4090', { brand: false, slot: 2 }],
      ['RTX-PRO-6000', { brand: false, slot: 2 }],
      ['MI300X', { brand: false, slot: 4 }],
    ])
    expect(rackOf(rackLink('three hardware ticked')).bars.map((b) => b.identity)).toEqual([
      { brand: true },
      { brand: false, slot: 1 },
      { brand: false, slot: 2 },
    ])
  })
  it('the full-red run with no bar: no brand bar, and the other RNGD runs stay orange', () => {
    const older = fake('RNGD', 4, '2026.3.0')
    const newer = fake('RNGD', 4, '2026.4.0')
    const runs = [newer, older]
    const rack = buildRack(shownOf(runs, 'releases', newer), [{ run: newer, points: [] }, { run: older, points: CROSS }], 20, 15, ctxOf())
    expect(rack.bars.map((b) => [b.run.id, b.identity])).toEqual([[older.id, { brand: false, slot: 5 }]])
  })
})

describe('buildRack: the multiple (D61; questions 10 and 11)', () => {
  it('the header’s two runs, unrounded; equal to the old rack line where the old page read the same pair', () => {
    for (const part of ['the default pair', 'SLO 30', 'rack=20', 'rack=13', 'not a number', 'Concurrency', 'three hardware ticked', 'crosses SLO 20 twice']) {
      const l = rackLink(part)
      const m = rackOf(l).multiple
      expect(l.multiple?.over, part).toBe(l.against)
      expect(m, part).toEqual({ state: 'value', value: l.multiple?.value, bound: undefined })
    }
  })
  it('read against the reference where the old page took the best GPU (an accepted difference)', () => {
    // The old line read RNGD ×4 against H100 ×1, the best GPU, as "≤ 1.58×"; the header reads it against RTX PRO 6000 ×4.
    const l = rackLink('one measured batch')
    expect(l.multiple).toMatchObject({ overBound: true, text: '≤ 1.58×' })
    const rtx4 = rackOf(l).bars.find((b) => b.run.hw === 'RTX-PRO-6000')
    const rngd = rackOf(l).bars.find((b) => b.run.hw === 'RNGD')
    expect(rackOf(l).multiple).toEqual({ state: 'value', value: (rngd?.users as number) / (rtx4?.users as number), bound: undefined })
    // With H100 ×1 as the reference, the old figure, now "at most".
    const h100 = l.shown.find((id) => id.startsWith('H100')) as string
    expect(rackOf(l, { against: h100 }).multiple).toEqual({ state: 'value', value: l.multiple?.value, bound: 'at-most' })
  })
  it('"at least" when only the lead’s figure is a bound, "at most" when only the other’s is', () => {
    const r = fake('RNGD', 4, '2026.4.0')
    const g = fake('RTX-PRO-6000', 2, '0.12.0')
    const of = (rp: Point[], gp: Point[]) => buildRack(shownOf([r, g], 'vs', r, g), [{ run: r, points: rp }, { run: g, points: gp }], 20, 15, ctxOf()).multiple
    // RNGD: 5 servers × 8 × 8 ÷ 4 = 80, a bound. RTX PRO 6000: 2 servers × 4 × 8 ÷ 2 = 32.
    expect(of(BOUND, CROSS)).toEqual({ state: 'value', value: 80 / 32, bound: 'at-least' })
    // RNGD: 5 × 4 × 2 = 40. RTX PRO 6000: 2 × 8 × 4 = 64, a bound.
    expect(of(CROSS, BOUND)).toEqual({ state: 'value', value: 40 / 64, bound: 'at-most' })
  })
  it('both figures bounds: no multiple (the old page printed "≤ 2.50×")', () => {
    const l = rackLink('both figures are bounds')
    expect(l.multiple?.text).toBe('≤ 2.50×')
    expect(rackOf(l).multiple).toEqual({ state: 'both-bounds' })
  })
  it('the other run holds no user at the SLO: no multiple, and who holds none', () => {
    expect(rackOf(rackLink('a "≥" bar')).multiple).toEqual({ state: 'none', reason: 'no-users', who: 'against' })
    expect(rackOf(rackLink('rack=0.3')).multiple).toEqual({ state: 'none', reason: 'no-users', who: 'against' })
    // Every run below SLO 100 (Codex 8): neither holds one.
    expect(rackOf(rackLink('every run below SLO 100')).multiple).toEqual({ state: 'none', reason: 'no-users', who: 'both' })
  })
  it('no pair: Across releases, Pick runs… with no reference, or a run of the pair with no bar', () => {
    expect(rackOf(rackLink('every release ticked'), { view: 'releases', against: null }).multiple).toEqual({ state: 'none', reason: 'no-pair' })
    expect(rackOf(rackLink('three hardware ticked'), { against: null }).multiple).toEqual({ state: 'none', reason: 'no-pair' })
    const l = rackLink('a hardware with no server power')
    const mi = l.shown.find((id) => id.startsWith('MI300X')) as string
    expect(rackOf(l, { against: mi }).multiple).toEqual({ state: 'none', reason: 'no-pair' })
  })
  it('rackMultipleText: two decimals', () => {
    expect(rackMultipleText(2.3275706084193395)).toBe('2.33×')
    expect(rackMultipleText(2.5)).toBe('2.50×')
    expect(rackMultipleText(0.625)).toBe('0.63×')
  })
})

describe('buildRack: the words (the plan’s proposed wording, task 4)', () => {
  it('the heading, the rack line and the multiple in words', () => {
    const rack = rackOf(rackLink('the default pair'))
    expect(rack.heading).toBe('Users per rack at 20 tok/s per user')
    expect(rack.lines).toEqual(['15 kW rack, filled with whole 8-card servers', 'RNGD ×4 holds 2.33× the users of RTX PRO 6000 ×2.'])
    expect(rack.empty).toBeUndefined()
    expect(rackOf(rackLink('rack=0.3')).lines[0]).toBe('0.3 kW rack, filled with whole 8-card servers')
    expect(rackOf(rackLink('SLO 30')).heading).toBe('Users per rack at 30 tok/s per user')
  })
  it('a bound, both bounds, no user, no pair', () => {
    const r = fake('RNGD', 4, '2026.4.0')
    const g = fake('RTX-PRO-6000', 2, '0.12.0')
    const line = (rp: Point[], gp: Point[]) =>
      buildRack(shownOf([r, g], 'vs', r, g), [{ run: r, points: rp }, { run: g, points: gp }], 20, 15, ctxOf()).lines[1]
    expect(line(BOUND, CROSS)).toBe('RNGD ×4 holds at least 2.50× the users of RTX PRO 6000 ×2: RNGD ×4 still met the SLO at the largest batch it completed.')
    expect(line(CROSS, BOUND)).toBe('RNGD ×4 holds at most 0.63× the users of RTX PRO 6000 ×2: RTX PRO 6000 ×2 still met the SLO at the largest batch it completed.')
    expect(line(BOUND, BOUND)).toBe('No multiple: both runs still met the SLO at the largest batch they completed.')
    expect(line(CROSS, BELOW)).toBe('No multiple: RTX PRO 6000 ×2 holds no user at 20 tok/s per user.')
    expect(line(BELOW, BELOW)).toBe('No multiple: neither run holds a user at 20 tok/s per user.')
    expect(rackOf(rackLink('every release ticked'), { view: 'releases', against: null }).lines).toEqual(['15 kW rack, filled with whole 8-card servers'])
  })
  it('runs that read alike are told apart in the sentence (D47)', () => {
    const a = fake('RNGD', 4, '2026.4.0')
    const b = fake('RNGD', 4, '2026.3.0')
    const rack = buildRack(shownOf([a, b], 'runs', a, b), [{ run: a, points: CROSS }, { run: b, points: BOUND }], 20, 15, ctxOf())
    expect(rack.lines[1]).toBe('RNGD ×4, 2026.4.0, holds at most 0.50× the users of RNGD ×4, 2026.3.0: RNGD ×4, 2026.3.0, still met the SLO at the largest batch it completed.')
  })
  it('nothing to draw: the sentence in place of the bars', () => {
    const r = fake('MI300X', 1, '0.12.0')
    const rack = buildRack(shownOf([r], 'runs', undefined, undefined), [{ run: r, points: CROSS }], 20, 15, ctxOf())
    expect(rack.bars).toEqual([])
    expect(rack.empty).toBe('No run here has both a server power and a result at 20 tok/s per user.')
    expect(buildRack(shownOf([], 'runs'), [], 20, 15, ctxOf()).empty).toBe('No run here has both a server power and a result at 20 tok/s per user.')
  })
  it('the note on how the figure is worked out (explorer.js:483-484)', () => {
    expect(rackOf(rackLink('the default pair')).note).toBe(
      'Servers per rack: rack power ÷ 8-card server power, rounded down to whole servers. Users per server: the most concurrent users still at or above 20 tok/s per user, read between measured batches, × 8 ÷ devices measured. ≥: the largest batch completed still met the SLO, so the figure is a lower bound.',
    )
  })
})

describe('toBarSeries: what the kit’s BarChart takes (D60; K13, K2)', () => {
  it('one category, one series per bar, named by the bar’s label; the brand first, as the kit draws it; coloured slots', () => {
    const rack = rackOf(rackLink('MI300X with kw_other=4'))
    const bars = toBarSeries(rack)
    expect(bars.palette).toBe('coloured')
    expect(bars.series.map((s) => [s.name, s.points, s.brand ?? false, s.slot])).toEqual(
      rack.bars.map((b) => [b.label, [['Users per rack', b.users]], b.identity.brand, b.identity.slot]),
    )
    const older = fake('RNGD', 2, '2026.3.0')
    const newer = fake('RNGD', 4, '2026.4.0')
    const late = toBarSeries(buildRack(shownOf([older, newer], 'runs', older), [older, newer].map((run) => ({ run, points: CROSS })), 20, 15, ctxOf()))
    expect(late.series.map((s) => s.id)).toEqual([newer.id, older.id])
  })
  it('the value at a bar’s end: "≥ " before a bound, found by its value', () => {
    const bars = toBarSeries(rackOf(rackLink('a "≥" bar')))
    expect(bars.hideValues).toBe(false)
    expect(bars.formatValue(640)).toBe('≥ 640')
    expect(bars.formatValue(0)).toBe('0')
    const plain = toBarSeries(rackOf(rackLink('the default pair')))
    expect(plain.series.map((s) => plain.formatValue(s.points[0]?.[1] as number))).toEqual(['2,176', '935'])
  })
  it('a bound and a plain figure of one value: the values are hidden and each name carries its rack figure', () => {
    const r = fake('RNGD', 4, '2026.4.0')
    const g = fake('RTX-PRO-6000', 2, '0.12.0')
    // RNGD: 5 servers × ≥ 16 users = ≥ 80. RTX PRO 6000 at 4 users per 2 devices: 2 servers × 40 = 80, not a bound.
    const gp = pts([[1, 40], [10, 20], [16, 10]])
    const rack = buildRack(shownOf([r, g], 'vs', r, g), [{ run: r, points: BOUND }, { run: g, points: gp }], 20, 15, ctxOf())
    expect(rack.bars.map((b) => [b.users, b.ge])).toEqual([[80, true], [80, false]])
    const bars = toBarSeries(rack)
    expect(bars.hideValues).toBe(true)
    expect(bars.series.map((s) => s.name)).toEqual([
      'RNGD ×4, 2026.4.0 (5\u00A0servers\u00A0×\u00A0≥\u00A016\u00A0users) = ≥ 80',
      'RTX PRO 6000 ×2, 0.12.0 (2\u00A0servers\u00A0×\u00A040\u00A0users) = 80',
    ])
    expect(bars.formatValue(80)).toBe('80')
  })
  it('one bar alone: the kit writes no name for a lone series in one category, so the bar’s label is the category (slice 4 task 5)', () => {
    const r = fake('RNGD', 4, '2026.4.0')
    const rack = buildRack(shownOf([r], 'releases', r), [{ run: r, points: CROSS }], 20, 15, ctxOf())
    const bars = toBarSeries(rack)
    expect(bars.series).toHaveLength(1)
    expect(bars.series[0]?.points).toEqual([[rack.bars[0]?.label, rack.bars[0]?.users]])
    // Two bars or more: the one category, and each series named by its bar.
    const g = fake('RTX-PRO-6000', 2, '0.12.0')
    const two = toBarSeries(buildRack(shownOf([r, g], 'vs', r, g), [r, g].map((run) => ({ run, points: CROSS })), 20, 15, ctxOf()))
    expect(two.series.map((x) => x.points[0]?.[0])).toEqual(['Users per rack', 'Users per rack'])
  })
})

describe('rackFacts: the rack column\'s blob (D80)', () => {
  it('every bar unrounded in chart order, the order the kit draws them, the header\'s pair and the multiple unrounded', () => {
    const l = rackLink('the default pair')
    const rack = rackOf(l)
    const f = rackFacts(rack)
    expect(f.slo).toBe(l.slo)
    expect(f.rackKw).toBe(l.rackKw)
    expect(f.bars).toEqual(
      rack.bars.map((b) => ({ run: b.run.id, users: b.users, ge: b.ge, servers: b.servers, perServer: b.perServer, kw: b.kw, brand: b.identity.brand, slot: b.identity.slot ?? null })),
    )
    expect(f.drawn).toEqual(toBarSeries(rack).series.map((x) => x.id))
    expect(f.lead).toBe(rack.lead?.id ?? null)
    expect(f.against).toBe(rack.against?.id ?? null)
    expect(f.multiple).toEqual(rack.multiple.state === 'value' ? { state: 'value', value: rack.multiple.value, bound: rack.multiple.bound ?? null } : rack.multiple)
  })
  it('an older RNGD run listed first: the drawn order puts the brand bar first; no bar: no facts of bars', () => {
    const older = fake('RNGD', 2, '2026.3.0')
    const newer = fake('RNGD', 4, '2026.4.0')
    const f = rackFacts(buildRack(shownOf([older, newer], 'runs', older), [older, newer].map((run) => ({ run, points: CROSS })), 20, 15, ctxOf()))
    expect(f.bars.map((b) => b.run)).toEqual([older.id, newer.id])
    expect(f.drawn).toEqual([newer.id, older.id])
    const none = rackFacts(buildRack(shownOf([older], 'runs'), [{ run: older, points: [] }], 20, 15, ctxOf()))
    expect(none.bars).toEqual([])
    expect(none.empty).toMatch(/^No run here has both/)
    expect(none.multiple).toEqual({ state: 'none', reason: 'no-pair' })
  })
})
