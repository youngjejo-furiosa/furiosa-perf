// RNGD vs GPU's run-level metric list (slice 5, D93): written before the module, against the old page's own functions
// (common.js:166-247, 419-449) on every run of the reference site, and against the numbers the old page used on the links
// of tests/links/summary.txt (task 1's reader, through summary-metrics.testing.ts).
import { describe, expect, it } from 'vitest'
import { toPoint } from '../data/point'
import type { Point, RunSummary } from '../data/types'
import { findMetric, type MetricContext } from './metrics'
import {
  batchRatio,
  defaultRunMetric,
  findRunMetric,
  pairRatio,
  runMetricsFor,
  type RunMetric,
  type RunMetricContext,
  type RunValue,
} from './run-metrics'
import { serverPower } from './server-power'
import { EVALUATED, oldWithPoints, RANKED, runAt, RUNS, runPoints, SETTINGS, shapePoints } from './summary-metrics.testing'

// The old label after the writing rule (separator.ts): "Output TPS · per 8-card server" is "Output TPS per 8-card server".
const inWords = (old: string) => old.replace('Users at SLO · per 8-card server', 'Users per 8-card server at SLO').replace(' · per ', ' per ')

const { old: OLD, points: OLD_POINTS } = oldWithPoints()
const TASKS = ['text', 'image-text', 'embedding', 'rerank'] as const

const metric = (task: string, id: string): RunMetric => {
  const m = findRunMetric(task, id)
  if (!m) throw new Error(`no metric ${id} on ${task}`)
  return m
}
const ctx = (settings: Record<string, string> = {}, slo = 20, rackKw = 15): RunMetricContext => ({ slo, rackKw, power: serverPower(settings) })

// What the old M.f gave, as the page then used it: no object, or the value (a number, or nothing the page can count
// or write: null, undefined, NaN, text) and whether it is a bound (summary.js:85, `ge: !!m.ge`).
function oldValue(m: { v?: unknown; ge?: unknown } | null): RunValue | null {
  if (!m) return null
  const v = typeof m.v === 'number' && Number.isFinite(m.v) ? m.v : null
  return { v, ge: !!m.ge }
}
const oldReading = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
// The numbers the old page used were worked out in the browser, whose Math.log and Math.exp can differ from Node's in
// the last bit; the old functions run here give the same digits as the new ones. So: equal within 1e-9 (the plan's
// tolerance for numbers), relative to the figure.
const close = (a: number | null, b: number | null) => a === b || (a !== null && b !== null && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)))

// A Text point at 1024/1024 as recorded; `ok: false` marks a failed batch.
function pt(conc: number, fields: Record<string, number | null> = {}, ok = true): Point {
  return toPoint({ 'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: conc, ok, ...fieldsOf(fields) })
}
const NAMES: Record<string, string> = {
  out: 'Output Throughput(tok/s)',
  total: 'Total Throughput(tok/s)',
  power: 'mean_power',
  tpot50: 'Median TPOT(ms)',
  ttft50: 'Median TTFT(s)',
}
const fieldsOf = (f: Record<string, number | null>) => Object.fromEntries(Object.entries(f).map(([k, v]) => [NAMES[k] ?? k, v]))
const run = (hw: string, n: number, id = `${hw}_${n}`): RunSummary => ({ id, hw, n }) as RunSummary

describe('the list: the old page\'s 15 metrics, per task (common.js:215-247)', () => {
  it('Text and Image + text: the ten generation metrics in the old order, with their labels and directions', () => {
    for (const task of ['text', 'image-text'])
      expect(runMetricsFor(task).map((m) => [m.id, m.label, m.higher])).toEqual([
        ['tpkw', 'TPS per kW at SLO', true],
        ['rack', 'Users per rack at SLO', true],
        ['users', 'Users per 8-card server at SLO', true],
        ['tps', 'Output TPS', true],
        ['total', 'Total TPS', true],
        ['out', 'Output TPS per 8-card server', true],
        ['tpw', 'Output TPS / W', true],
        ['tpu', 'TPS / User', true],
        ['tpot', 'TPOT p50 (ms)', false],
        ['ttft', 'TTFT p50 (s)', false],
      ])
  })
  it('Embedding: four pooling metrics; Rerank adds Pairs / s', () => {
    expect(runMetricsFor('embedding').map((m) => m.id)).toEqual(['etps', 'erps', 'e2el', 'e2el99'])
    expect(runMetricsFor('rerank').map((m) => m.id)).toEqual(['etps', 'epairs', 'erps', 'e2el', 'e2el99'])
  })
  it('equals the old metricsFor on every task, a task the page does not know included: ids, labels, directions, flags, per-batch label and reading', () => {
    for (const task of [...TASKS, 'nope']) {
      const old = OLD.metricsFor(task)
      expect(
        runMetricsFor(task).map((m) => ({
          id: m.id,
          label: m.label,
          higher: m.higher,
          slo: m.uses.slo,
          rack: m.uses.rack,
          kw: m.uses.serverPower,
          point: m.perBatch ? { label: m.perBatch.label, read: m.perBatch.read } : null,
        })),
        task,
      ).toEqual(
        Object.entries(old).map(([id, M]) => ({
          id,
          label: inWords(M.label),
          higher: M.higher,
          slo: !!M.slo,
          rack: !!M.rack,
          kw: !!M.kw,
          point: M.point ? { label: inWords(M.point.label), read: OLD.pointRead(id) } : null,
        })),
      )
    }
  })
  it('the default per task: TPS per kW; Total TPS on Embedding; Pairs / s on Rerank (summary.js:38)', () => {
    expect(TASKS.map(defaultRunMetric)).toEqual(['tpkw', 'tpkw', 'etps', 'epairs'])
  })
  it('a metric is found only on a task that lists it; a name inherited by every object is none', () => {
    expect(findRunMetric('text', 'tps')?.id).toBe('tps')
    expect(findRunMetric('embedding', 'tps')).toBeUndefined()
    expect(findRunMetric('embedding', 'epairs')).toBeUndefined()
    expect(findRunMetric('rerank', 'epairs')?.id).toBe('epairs')
    expect(findRunMetric('text', 'etps')).toBeUndefined()
    for (const id of ['constructor', 'toString', '__proto__', 'hasOwnProperty', '', undefined])
      expect(findRunMetric('text', id), String(id)).toBeUndefined()
  })
})

describe('one value per run (common.js:166-247)', () => {
  const r = run('RNGD', 4)
  it('the throughputs read the peak by output (Output TPS, Total TPS, per 8-card server, TPS / W)', () => {
    const p = [pt(1, { out: 100, total: 300, power: 50 }), pt(8, { out: 400, total: 900, power: 200 }), pt(16, { out: 380, total: 1200, power: 100 })]
    expect(metric('text', 'tps').value(p, r, ctx())).toEqual({ v: 400, ge: false })
    expect(metric('text', 'total').value(p, r, ctx())).toEqual({ v: 900, ge: false })
    expect(metric('text', 'out').value(p, r, ctx())).toEqual({ v: 800, ge: false })
    expect(metric('text', 'tpw').value(p, r, ctx())).toEqual({ v: 2, ge: false })
  })
  it('a failed batch is never the peak', () => {
    const p = [pt(1, { out: 100 }), pt(8, { out: 900 }, false)]
    expect(metric('text', 'tps').value(p, r, ctx())).toEqual({ v: 100, ge: false })
  })
  it('Total TPS and TPS / W: none where the peak has no total or no power above zero', () => {
    const p = [pt(1, { out: 100, total: 300, power: 50 }), pt(8, { out: 400, total: null, power: 0 })]
    expect(metric('text', 'total').value(p, r, ctx())).toBeNull()
    expect(metric('text', 'tpw').value(p, r, ctx())).toBeNull()
  })
  it('the per-user readings read the OK batch 1, not the peak; none without one', () => {
    const p = [pt(1, { out: 40, tpot50: 25, ttft50: 0.2 }), pt(8, { out: 240, tpot50: 33, ttft50: 0.9 })]
    expect(metric('text', 'tpu').value(p, r, ctx())).toEqual({ v: 40, ge: false })
    expect(metric('text', 'tpot').value(p, r, ctx())).toEqual({ v: 25, ge: false })
    expect(metric('text', 'ttft').value(p, r, ctx())).toEqual({ v: 0.2, ge: false })
    expect(metric('text', 'tpot').value([pt(1, { out: 40, tpot50: 25 }, false), pt(8, { out: 240 })], r, ctx())).toBeNull()
  })
  it('batch 1 recorded with no TPOT: a value object with no number, so the model is kept and its ratio comes from the batches', () => {
    expect(metric('text', 'tpot').value([pt(1, { out: 40 })], r, ctx())).toEqual({ v: null, ge: false })
  })
  it('the SLO metrics carry their bound: TPS per kW faster than the SLO at every batch, users while the last batch meets it', () => {
    const fast = [pt(1, { out: 40 }), pt(2, { out: 70 })] // 40 and 35 tok/s per user
    expect(metric('text', 'tpkw').value(fast, r, ctx())).toEqual({ v: ((70 / 4) * 8) / 3, ge: true })
    expect(metric('text', 'users').value(fast, r, ctx())).toEqual({ v: 4, ge: true })
    expect(metric('text', 'rack').value(fast, r, ctx())).toEqual({ v: 20, ge: true })
    const slow = [pt(1, { out: 15 })]
    expect(metric('text', 'tpkw').value(slow, r, ctx())).toEqual({ v: 0, ge: false })
    expect(metric('text', 'users').value(slow, r, ctx())).toEqual({ v: 0, ge: false })
  })
  it('server power and rack power come from the context; none for hardware with no server power', () => {
    const fast = [pt(1, { out: 40 })]
    expect(metric('text', 'tpkw').value(fast, r, ctx({ kw_rngd: '4' }))?.v).toBe(((40 / 4) * 8) / 4)
    expect(metric('text', 'rack').value(fast, r, ctx({}, 20, 13))).toEqual({ v: 8, ge: true }) // 4 servers × 2 users
    expect(metric('text', 'tpkw').value(fast, run('MI300X', 1), ctx())).toBeNull()
    expect(metric('text', 'tpkw').value(fast, run('MI300X', 1), ctx({ kw_other: '7' }))?.v).toBe((40 * 8) / 7)
  })
})

// Every run of the reference site, at each of its shapes, with each metric of its task: the new value against the old
// M.f, at two SLOs, two rack powers and two server powers (the defaults, and kw_ keys for RNGD, RTX and other).
describe('equal to the old functions on every fixture run of every task', () => {
  const POWERS: Record<string, string>[] = [{}, { kw_rngd: '4', kw_rtx: '8', kw_h100: '9', kw_other: '7' }]
  it('all 15 values with their bound flag', () => {
    const diffs: string[] = []
    let n = 0
    const bounds = new Set<string>()
    for (const r of RUNS)
      for (const shape of r.shapes)
        for (const m of runMetricsFor(r.task))
          for (const slo of [20, 5])
            for (const rackKw of [15, 13])
              for (const kw of POWERS) {
                OLD.setState(kw)
                const want = oldValue(OLD.metricsFor(r.task)[m.id].f(OLD.pointsAt(r, shape), r, slo, rackKw))
                const got = m.value(shapePoints(r.id, shape), r, ctx(kw, slo, rackKw))
                if (JSON.stringify(got) !== JSON.stringify(want))
                  diffs.push(`${r.id} ${shape} ${m.id} slo ${slo} rack ${rackKw} ${JSON.stringify(kw)}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`)
                if (want?.ge) bounds.add(m.id)
                n++
              }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(n).toBeGreaterThan(20_000)
    // Every metric that can be a bound was one somewhere, so the bound flags were compared, not only their absence.
    expect([...bounds].sort()).toEqual(['rack', 'tpkw', 'users'])
  })
  it('every per-batch reading, on every OK point (the only points the old chart and ratio read)', () => {
    const diffs: string[] = []
    let n = 0
    for (const r of RUNS) {
      const mine = runPoints(r.id)
      const theirs = OLD_POINTS[r.id] ?? []
      expect(mine.length, r.id).toBe(theirs.length)
      for (const m of runMetricsFor(r.task)) {
        const read = m.perBatch
        if (!read) continue
        const M = OLD.metricsFor(r.task)[m.id]
        mine.forEach((p, i) => {
          if (!p.ok) return
          const want = oldReading(M.point.f(theirs[i], r))
          const got = read.value(p, r)
          if (got !== want) diffs.push(`${r.id} #${i} ${m.id}: ${got} vs ${want}`)
          n++
        })
      }
    }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(n).toBeGreaterThan(10_000)
  })
  it('the values the old page used on the links: every run it evaluated at its count (task 1 reader)', () => {
    const diffs: string[] = []
    for (const [at, i, value] of EVALUATED) {
      const s = SETTINGS[at]
      if (!s) throw new Error(`no setting ${at}`)
      const r = runAt(i)
      const got = metric(s.task, s.metric).value(shapePoints(r.id, s.shape), r, ctx(s.kw, s.slo, s.rackKw))
      if (JSON.stringify(got) !== JSON.stringify(oldValue(value))) diffs.push(`${s.link}: ${r.id} ${JSON.stringify(got)} vs ${JSON.stringify(value)}`)
    }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(EVALUATED.length).toBeGreaterThan(2000)
  })
})

describe('batchRatio: the geometric mean over the batches both sides measured (common.js:442-447; Codex 4)', () => {
  const g = run('RTX-PRO-6000', 2)
  const r = run('RNGD', 8)
  const tps = () => metric('text', 'tps')
  it('b1 and b8 with ratios 2 and 8 give 4; above 1 means RNGD is better', () => {
    expect(batchRatio(tps(), [pt(1, { out: 10 }), pt(8, { out: 40 })], g, [pt(1, { out: 20 }), pt(8, { out: 320 })], r)).toBeCloseTo(4, 12)
  })
  it('a lower-is-better metric is turned round: the GPU over RNGD', () => {
    const tpot = metric('text', 'tpot')
    expect(batchRatio(tpot, [pt(1, { out: 10, tpot50: 30 })], g, [pt(1, { out: 10, tpot50: 10 })], r)).toBeCloseTo(3, 12)
  })
  it('a batch recorded twice is read at its last OK record (the chart reads the first, Codex 4)', () => {
    expect(batchRatio(tps(), [pt(8, { out: 100 })], g, [pt(8, { out: 100 }), pt(8, { out: 200 })], r)).toBeCloseTo(2, 12)
    expect(batchRatio(tps(), [pt(8, { out: 100 })], g, [pt(8, { out: 100 }), pt(8, { out: 200 }, false)], r)).toBeCloseTo(1, 12)
  })
  it('only batches where both readings are above zero: a zero or missing reading leaves the pair out', () => {
    const tpw = metric('text', 'tpw')
    const gp = [pt(1, { out: 10, power: 0 }), pt(2, { out: 20, power: null }), pt(4, { out: 40, power: 10 })]
    const rp = [pt(1, { out: 20, power: 10 }), pt(2, { out: 30, power: 10 }), pt(4, { out: 80, power: 10 })]
    expect(batchRatio(tpw, gp, g, rp, r)).toBeCloseTo(2, 12)
    // A reading of exactly zero on either side (TPOT recorded as 0) is left out too, not read as an infinite multiple.
    const tpot = metric('text', 'tpot')
    const gz = [pt(1, { out: 10, tpot50: 0 }), pt(2, { out: 20, tpot50: 30 }), pt(4, { out: 40, tpot50: 12 })]
    const rz = [pt(1, { out: 10, tpot50: 10 }), pt(2, { out: 20, tpot50: 10 }), pt(4, { out: 40, tpot50: 0 })]
    expect(batchRatio(tpot, gz, g, rz, r)).toBeCloseTo(3, 12)
  })
  it('none when no batch gives a usable pair, or the metric has no per-batch reading', () => {
    expect(batchRatio(tps(), [pt(1, { out: 10 })], g, [pt(2, { out: 20 })], r)).toBeNull()
    const tpw = metric('text', 'tpw')
    expect(batchRatio(tpw, [pt(1, { out: 10, power: 0 })], g, [pt(1, { out: 20, power: 5 })], r)).toBeNull()
    expect(batchRatio(metric('text', 'tpkw'), [pt(1, { out: 10 })], g, [pt(1, { out: 20 })], r)).toBeNull()
  })
})

describe('pairRatio: the per-batch ratio, else the single-value one (summary.js:92-93; Codex 4)', () => {
  const g = run('RTX-PRO-6000', 2)
  const r = run('RNGD', 8)
  const side = (points: Point[], who: RunSummary, v: number | null, ge = false) => ({ points, run: who, value: { v, ge } })
  it('a per-batch metric with a usable pair takes the per-batch ratio', () => {
    const x = pairRatio(metric('text', 'tps'), side([pt(1, { out: 20 })], r, 20), side([pt(1, { out: 10 })], g, 10))
    expect(x).toEqual({ perBatch: 2, single: 2, ratio: 2 })
  })
  it('no usable pair: falls back to the single values', () => {
    const x = pairRatio(metric('text', 'tps'), side([pt(2, { out: 50 })], r, 50), side([pt(1, { out: 10 })], g, 10))
    expect(x).toEqual({ perBatch: null, single: 5, ratio: 5 })
  })
  it('a run-level metric: the single values, oriented by direction; none where a value is not above zero', () => {
    expect(pairRatio(metric('text', 'tpkw'), side([], r, 300, true), side([], g, 100)).ratio).toBe(3)
    expect(pairRatio(metric('text', 'tpot'), side([], r, 10), side([], g, 30)).single).toBe(3)
    expect(pairRatio(metric('text', 'tpkw'), side([], r, 300), side([], g, 0)).ratio).toBeNull()
    expect(pairRatio(metric('text', 'tpkw'), side([], r, 0), side([], g, 100)).ratio).toBeNull()
    expect(pairRatio(metric('text', 'tpot'), side([pt(2, { out: 1, tpot50: 5 })], r, null), side([], g, 30)).ratio).toBeNull()
  })
  it('equals the old batchRatio, and the per-batch, single and sorting ratios the old page used, on every pair it ranked', () => {
    const diffs: string[] = []
    let perBatch = 0
    let fellBack = 0
    for (const x of RANKED) {
      const s = SETTINGS[x.at]
      if (!s) throw new Error(`no setting ${x.at}`)
      const m = metric(s.task, s.metric)
      const rr = runAt(x.rngd.run)
      const gr = runAt(x.gpu.run)
      const rp = shapePoints(rr.id, s.shape)
      const gp = shapePoints(gr.id, s.shape)
      const got = pairRatio(m, { points: rp, run: rr, value: { v: x.rngd.v, ge: x.rngd.ge } }, { points: gp, run: gr, value: { v: x.gpu.v, ge: x.gpu.ge } })
      const want = { perBatch: x.perBatch, single: x.single, ratio: x.ratio }
      if (!close(got.perBatch, want.perBatch) || !close(got.single, want.single) || !close(got.ratio, want.ratio))
        diffs.push(`${s.link} ${x.model}: ${JSON.stringify(got)} vs ${JSON.stringify(want)}`)
      if (m.perBatch) {
        const old = OLD.batchRatio(OLD.metricsFor(s.task)[m.id], s.shape, gr, rr)
        if (batchRatio(m, gp, gr, rp, rr) !== old) diffs.push(`${s.link} ${x.model}: batchRatio vs the old function ${old}`)
        perBatch++
        if (x.perBatch === null && x.ratio !== null) fellBack++
      }
    }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(RANKED.length).toBeGreaterThan(800)
    expect(perBatch).toBeGreaterThan(250)
    // The fixtures s5-no-shared-batch and s5-no-pairs reach the fallback.
    expect(fellBack).toBeGreaterThan(0)
  })
  it('equals the old batchRatio on every RNGD and GPU run pair of a model, at every shape both measured, for every per-batch metric', () => {
    const diffs: string[] = []
    let n = 0
    for (const rr of RUNS.filter((x) => x.hw === 'RNGD'))
      for (const gr of RUNS.filter((x) => x.hw !== 'RNGD' && x.model === rr.model && x.task === rr.task))
        for (const shape of rr.shapes.filter((x) => gr.shapes.includes(x)))
          for (const m of runMetricsFor(rr.task)) {
            if (!m.perBatch) continue
            const old = OLD.batchRatio(OLD.metricsFor(rr.task)[m.id], shape, gr, rr)
            const got = batchRatio(m, shapePoints(gr.id, shape), gr, shapePoints(rr.id, shape), rr)
            if (got !== old) diffs.push(`${rr.id} vs ${gr.id} ${shape} ${m.id}: ${got} vs ${old}`)
            n++
          }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(n).toBeGreaterThan(1000)
  })
})

describe('words: the title and how-line in plain words (common.js:419-438)', () => {
  it('Text\'s default, as the old page heads it', () => {
    expect(metric('text', 'tpkw').words(20, 15)).toEqual({
      title: 'Throughput per kW, every user at ≥ 20 tok/s',
      how: 'Output tokens/s per kW of an 8-card server, read at the batch where each user still gets 20 tok/s.',
    })
    expect(metric('text', 'rack').words(20, 13).title).toBe('Users per 13 kW rack, every user at ≥ 20 tok/s')
  })
  it('equals the old metricText for every metric at two SLOs and two rack powers', () => {
    for (const task of TASKS)
      for (const m of runMetricsFor(task))
        for (const slo of [20, 2.5])
          for (const rackKw of [15, 13.5]) {
            const [title, how] = OLD.metricText(m.id, OLD.metricsFor(task)[m.id], slo, rackKw)
            expect(m.words(slo, rackKw), `${task} ${m.id} ${slo} ${rackKw}`).toEqual({ title, how })
          }
  })
})

// D93: where both lists read the same quantity per point, they give the same number on every fixture point, so the two
// lists cannot drift apart unseen on those six.
describe("twin with Explorer's metric list (D93)", () => {
  const TWINS: [run: string, explorer: string, scale: MetricContext['scale']][] = [
    ['tps', 'out', 'measured'],
    ['total', 'total', 'measured'],
    ['out', 'out', '8card'],
    ['tpw', 'tpw', 'measured'],
    ['tpot', 'tpot50', 'measured'],
    ['ttft', 'ttft50', 'measured'],
  ]
  it('Output TPS, Total TPS, per 8-card server, TPS / W, TPOT p50 and TTFT p50 agree on every point of every Text and Image + text run', () => {
    const diffs: string[] = []
    let n = 0
    for (const r of RUNS.filter((x) => x.task === 'text' || x.task === 'image-text'))
      for (const p of runPoints(r.id))
        for (const [id, ex, scale] of TWINS) {
          const mine = metric(r.task, id).perBatch?.value(p, r)
          const theirs = findMetric(ex)?.value(p, r, { serverPower: serverPower({}), scale })
          if (mine !== theirs) diffs.push(`${r.id} ${id}/${ex}: ${mine} vs ${theirs}`)
          n++
        }
    expect(diffs.slice(0, 10)).toEqual([])
    expect(n).toBeGreaterThan(15_000)
  })
})
