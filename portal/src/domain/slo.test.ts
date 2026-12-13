import { describe, expect, it } from 'vitest'
import { toPoint } from '../data/point'
import type { RawPoint, RunSummary } from '../data/types'
import { link, OLD, points, run, type OldLink } from './explorer-samples.testing'
import { findMetric, scaleOf, type AxisId, type MetricContext, type MetricDef } from './metrics'
import { oldViewer } from './old-viewer.testing'
import { serverPower } from './server-power'
import { curveOf, multipleAtSlo, multipleText, sloOf, sloPlace, tpsPerKwAtSlo, valueAt, type CurvePoint } from './slo'

const OLDV = oldViewer()
const TPS_KW = findMetric('tps_kw') as MetricDef
const ctxOf = (l: OldLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) })
const metricOf = (l: OldLink) => findMetric(l.y) as MetricDef
const curve = (l: OldLink, runId: string, y = metricOf(l), x: AxisId = 'tps_user') =>
  curveOf(points(runId, l.shape), run(runId), x, y, ctxOf(l))
// The pair a link draws: its RNGD run and its other run.
const pair = (l: OldLink) => ({
  rngd: l.shown.find((id) => run(id).hw === 'RNGD') as string,
  other: l.shown.find((id) => run(id).hw !== 'RNGD') as string,
})
const PAIRS = OLD.links.filter((l) => l.shown.length === 2)

describe('curveOf: the points a curve plots (explorer.js:346-355)', () => {
  it('equals every (batch, x, y) the old chart plotted, unrounded, on every sample link and run', () => {
    let n = 0
    for (const l of OLD.links)
      for (const id of l.shown) {
        const old = l.curves.find((c) => c.run === id)?.points ?? []
        const ours = curve(l, id, metricOf(l), l.x as AxisId).map((c) => [c.conc, c.x, c.y])
        expect(ours, `${l.name}: ${id}`).toEqual(old)
        n += ours.length
      }
    expect(n).toBeGreaterThan(400)
  })
  it('a failed batch, an OK batch with a null cell and a run with no power column plot nothing (Codex 10)', () => {
    const same = link('Total TPS on the chart')
    const rtx2 = curve(same, 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--explorer-same-count--202611250300')
    expect(rtx2.map((c) => c.conc)).toEqual([1, 2, 4, 16, 32])
    const tpw = link('Output TPS / W with no power column')
    expect(curve(tpw, pair(tpw).rngd)).toEqual([])
  })
})

describe('valueAt: a curve’s value at an x (explorer.js:109-113)', () => {
  it('equals the old yAtX at, between, below and above every plotted point of every sample curve', () => {
    for (const l of OLD.links)
      for (const c of l.curves) {
        const vals = c.points.map(([, x, y]) => ({ x, y }))
        const ours: CurvePoint[] = c.points.map(([conc, x, y]) => ({ conc, x, y }))
        const xs = vals.map((v) => v.x).sort((a, b) => a - b)
        const probes = [...xs, ...xs.slice(1).map((x, i) => (x + (xs[i] as number)) / 2), (xs[0] as number) - 1, (xs.at(-1) as number) + 1, l.slo]
        for (const x of probes) expect(valueAt(ours, x), `${l.name} ${c.run} at ${x}`).toBe(OLDV.yAtX(vals, x))
      }
  })
  it('reads in x order where speed per user does not fall steadily with the batch (Codex 7)', () => {
    // gemma on RNGD ×8: b2, b4, b8 at 82.78, 81.25 and 81.58 TPS per user; SLO 81.4 falls between b4 and b8.
    const l = link('SLO 81.4')
    const rngd8 = curve(l, pair(l).rngd)
    expect(rngd8.slice(1, 4).map((c) => c.conc)).toEqual([2, 4, 8])
    expect(valueAt(rngd8, 81.4)).toBe(l.tpsPerKwAtSlo[pair(l).rngd]?.v)
  })
  it('two points at the same x, one point, no point (explorer.js:111)', () => {
    const cases: CurvePoint[][] = [
      [{ conc: 1, x: 10, y: 1 }, { conc: 2, x: 20, y: 2 }, { conc: 4, x: 20, y: 5 }, { conc: 8, x: 30, y: 9 }],
      [{ conc: 1, x: 20, y: 7 }, { conc: 2, x: 20, y: 3 }],
      [{ conc: 1, x: 20, y: 7 }],
      [],
    ]
    for (const c of cases)
      for (const x of [5, 10, 15, 20, 25, 30, 35]) expect(valueAt(c, x), `${JSON.stringify(c)} at ${x}`).toBe(OLDV.yAtX(c, x))
    expect(valueAt([{ conc: 1, x: 20, y: 7 }], 20)).toBeNull()
  })
})

describe('multipleAtSlo: RNGD over the other run at the SLO (explorer.js:397-404)', () => {
  it('equals the old multiple, or names the side the old sentence names, on every sample pair', () => {
    for (const l of PAIRS) {
      const { rngd, other } = pair(l)
      const ours = multipleAtSlo(points(rngd, l.shape), points(other, l.shape), [run(rngd), run(other)], metricOf(l), l.slo, ctxOf(l))
      if (l.x === 'conc') {
        // Decided (question 3): the header keeps the multiple on Concurrency; the old page gave none off TPS / User.
        expect(ours, l.name).toEqual({ state: 'value', value: link('the default pair').multiple })
      } else if (l.multiple !== null) {
        expect(ours, l.name).toEqual({ state: 'value', value: l.multiple })
        expect(multipleText(l.multiple), l.name).toBe(l.multipleText)
      } else if (l.notMeasured !== null) {
        expect(ours, l.name).toEqual({ state: 'not-measured', side: /: RNGD was not/.test(l.notMeasured) ? 'rngd' : 'other' })
      } else {
        expect(ours, l.name).toEqual({ state: 'none' })
      }
    }
  })
  it('the cases the samples hold: a multiple per metric that has one, none for the others', () => {
    const states = (part: string) => {
      const l = link(part)
      const { rngd, other } = pair(l)
      return multipleAtSlo(points(rngd, l.shape), points(other, l.shape), [run(rngd), run(other)], metricOf(l), l.slo, ctxOf(l))
    }
    expect(states('the default pair').state).toBe('value')
    expect(states('Output TPS as measured')).toEqual({ state: 'value', value: link('Output TPS as measured').multiple })
    expect(states('scale=8card')).toEqual({ state: 'value', value: link('scale=8card').multiple }) // Codex 9: 0.9×
    expect(states('Output TPS / W with no power column')).toEqual({ state: 'not-measured', side: 'rngd' })
    expect(states('a latency metric')).toEqual({ state: 'none' })
    expect(states('Total TPS on the chart')).toEqual({ state: 'none' })
  })
  it('when both curves miss the SLO, RNGD is named (explorer.js:399; Codex 6)', () => {
    expect(link('SLO below every').notMeasured).toMatch(/: RNGD was not measured at 1 /)
    expect(link('SLO above every').notMeasured).toMatch(/: RNGD was not measured at 500 /)
  })
  it('a point exactly at the SLO: read on a curve through it, not on a curve of that one point (Codex 6)', () => {
    const l = link('exactly at the SLO')
    const { rngd, other } = pair(l)
    const at20 = l.curves.find((c) => c.run === rngd)?.points.find(([, x]) => x === 20)
    expect(at20?.[0]).toBe(8)
    // Read on the line from its x-order neighbour to b8, so it equals b8's value to the last digit or so; the old
    // page's own reading at 20 is the exact expectation.
    expect(valueAt(curve(l, rngd), 20)).toBe(l.tpsPerKwAtSlo[rngd]?.v)
    expect(valueAt(curve(l, rngd), 20)).toBeCloseTo(at20?.[2] as number, 9)
    expect(curve(l, other).length).toBe(1)
    expect(multipleAtSlo(points(rngd, l.shape), points(other, l.shape), [run(rngd), run(other)], TPS_KW, 20, ctxOf(l))).toEqual({
      state: 'not-measured',
      side: 'other',
    })
    // Summary's reader gives that one point's value: the two readers differ here, and both are kept.
    expect(tpsPerKwAtSlo(points(other, l.shape), run(other), 20, ctxOf(l))).toEqual(l.tpsPerKwAtSlo[other])
    expect(l.tpsPerKwAtSlo[other]?.v).toBeGreaterThan(0)
  })
  it('no multiple when the other run’s value at the SLO is not above zero (explorer.js:400; Codex 6)', () => {
    // Task 1's link "GPU y = 0" (a custom Y of out × a, a = 0 for RTX PRO 6000) showed no arrow and no sentence.
    const l = link('the default pair')
    const { rngd, other } = pair(l)
    const zeroForGpu: MetricDef = { ...TPS_KW, value: (p, r, ctx) => (r.hw === 'RNGD' ? TPS_KW.value(p, r, ctx) : 0) }
    expect(multipleAtSlo(points(rngd, l.shape), points(other, l.shape), [run(rngd), run(other)], zeroForGpu, 20, ctxOf(l))).toEqual({
      state: 'none',
    })
  })
  it('one decimal and ×, everywhere (decision 2)', () => {
    expect(multipleText(1.9675694266185395)).toBe('2.0×')
    expect(multipleText(0.9081089661316336)).toBe('0.9×')
    expect(multipleText(2.04)).toBe('2.0×')
  })
})

describe('sloPlace: where a curve was read at the SLO (decision 5; Codex 7)', () => {
  it('between: the x-order neighbours the value was read between, not the batch-order ones', () => {
    const l = link('SLO 81.4')
    expect(sloPlace(curve(l, pair(l).rngd, TPS_KW), 81.4)).toEqual({ state: 'between', lower: 4, upper: 8 })
  })
  it('exactly at a batch: that batch, and the pair the value was read on', () => {
    const l = link('exactly at the SLO')
    const c = curve(l, pair(l).rngd, TPS_KW)
    const sorted = c.slice().sort((a, b) => a.x - b.x)
    const k = sorted.findIndex((p) => p.x === 20)
    const read = [sorted[k - 1]?.conc as number, sorted[k]?.conc as number]
    expect(sloPlace(c, 20)).toEqual({ state: 'between', lower: Math.min(...read), upper: Math.max(...read), exact: 8 })
  })
  it('two batches exactly at the SLO: the one whose value valueAt reads, the first in x order (Codex, task 11)', () => {
    // b1 and b2 both at 20 TPS / user: valueAt reads b1's 20 (explorer.js:109-112 takes the span as 1), so the line
    // under Batches must name b1, not b2.
    const c = [
      { conc: 1, x: 20, y: 20 },
      { conc: 2, x: 20, y: 40 },
    ]
    expect(valueAt(c, 20)).toBe(20)
    expect(sloPlace(c, 20)).toEqual({ state: 'between', lower: 1, upper: 2, exact: 1 })
  })
  it('above all: faster than the SLO at every batch; below all: never reaches it', () => {
    for (const id of link('SLO below every').shown) expect(sloPlace(curve(link('SLO below every'), id, TPS_KW), 1)).toEqual({ state: 'above-all' })
    for (const id of link('SLO above every').shown) expect(sloPlace(curve(link('SLO above every'), id, TPS_KW), 500)).toEqual({ state: 'below-all' })
  })
  it('none: no point, or one point exactly at the SLO, where valueAt has no value either', () => {
    const l = link('exactly at the SLO')
    expect(sloPlace(curve(l, pair(l).other, TPS_KW), 20)).toEqual({ state: 'none' })
    expect(sloPlace([], 20)).toEqual({ state: 'none' })
  })
  it('names a pair exactly where valueAt reads one', () => {
    for (const l of OLD.links)
      for (const id of l.shown) {
        const c = curve(l, id, TPS_KW)
        for (const x of [l.slo, ...c.map((p) => p.x)]) expect(sloPlace(c, x).state === 'between', `${l.name} ${id} ${x}`).toBe(valueAt(c, x) !== null)
      }
  })
})

describe('tpsPerKwAtSlo: Summary’s reader, for Best per side (common.js:189-199)', () => {
  it('equals the old value and bound on every sample run', () => {
    for (const l of OLD.links)
      for (const [id, old] of Object.entries(l.tpsPerKwAtSlo))
        expect(tpsPerKwAtSlo(points(id, l.shape), run(id), l.slo, ctxOf(l)), `${l.name}: ${id}`).toEqual(old)
  })
  const raw = (conc: number, out: number | null, ok = true): RawPoint => ({ Concurrent: conc, 'Output Tokens': 1024, 'Output Throughput(tok/s)': out, ok })
  const RUNS = [{ hw: 'RNGD', n: 4 }, { hw: 'MI300X', n: 8 }] as RunSummary[]
  const SETS: RawPoint[][] = [
    [], [raw(8, 160)], [raw(8, 160), raw(16, 320, false)], [raw(1, 80), raw(2, 160), raw(4, 200)], [raw(1, 30), raw(2, 40), raw(4, 80)],
    [raw(1, 20), raw(2, 40), raw(4, 100)], [raw(1, 80), raw(2, 40), raw(4, 120), raw(8, 160)],
  ]
  it('equals the old function on odd cases: empty, one point, failed points, no server power, any SLO', () => {
    for (const set of SETS)
      for (const r of RUNS)
        for (const slo of [0, -1, Number.NaN, 5, 10, 20, 40, 80, 100]) {
          OLDV.setState({})
          const old = OLDV.tpsPerKwAtSlo(set.map((x) => OLDV.toPoint(x)), r, slo)
          const ours = tpsPerKwAtSlo(set.map(toPoint), r, slo, { serverPower: serverPower({}), scale: 'measured' })
          expect(ours, `${JSON.stringify(set)} ${r.hw} slo ${slo}`).toEqual(old)
        }
  })
})

describe('sloOf: the SLO the page reads at (explorer.js:260, common.js:303)', () => {
  it('the asked number when above zero, else 20', () => {
    const asked = ['20', '81.4', ' 5 ', '1e1', '0', '-3', 'abc', '', undefined]
    for (const a of asked) {
      const st = a === undefined ? undefined : +a
      expect(sloOf(a), String(a)).toBe((st as number) > 0 ? st : 20)
    }
  })
})
