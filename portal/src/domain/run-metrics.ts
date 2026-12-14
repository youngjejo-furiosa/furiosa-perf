// RNGD vs GPU's metrics (D93): one value per run and shape, as the old page ranks models by, and, for the metrics with
// no single value, a reading at every batch. The old page's 15 run-level metrics, rule for rule (common.js:166-247), with
// their plain-word title and how-line (common.js:419-438). Releases (slice 6) and Explorer's Embedding and Rerank (slice
// 8) read this list too.
//
// It sits beside Explorer's list (metrics.ts), not in it: Explorer's is per point, keyed by ids that are address values
// on its page (`y=tps_kw`). Where both read the same quantity per point (Output TPS, Total TPS, per 8-card server,
// TPS / W, TPOT p50, TTFT p50) a test holds them to the same number on every fixture point.
//
// A recorded value is read as numbers.ts says: arithmetic and comparisons as the old JavaScript does them (`num`), and a
// value shown as recorded only when it is a number (`measured`). Where the old code kept a value the page cannot count
// or write (null, NaN, text), the value here is null: the old ratio's `v > 0` and the old `fmt` treat both alike.
import type { Point, RunSummary } from '../data/types'
import { finite, measured, num } from './numbers'
import { usersPerRack, usersPerServer } from './rack'
import type { ServerPower } from './server-power'
import { tpsPerKwAtSlo } from './slo'

export type RunMetricId =
  | 'tpkw'
  | 'rack'
  | 'users'
  | 'tps'
  | 'total'
  | 'out'
  | 'tpw'
  | 'tpu'
  | 'tpot'
  | 'ttft'
  | 'etps'
  | 'epairs'
  | 'erps'
  | 'e2el'
  | 'e2el99'

// What a value is read against: the SLO in tokens per second per user, the rack's power in kW and each hardware's
// server power.
export interface RunMetricContext {
  slo: number
  rackKw: number
  power: ServerPower
}

// One run's value at one shape, and whether it is a lower bound (the sweep's largest batch still met the SLO). `v` is
// null where the run gives a value the page cannot count: the model stays, with no figure (summary.js:85, :105).
export interface RunValue {
  v: number | null
  ge: boolean
}

// A metric read at every batch (the old `point`): its axis label, where the single value is read ("batch 1" for the
// per-user readings, else "the peak", common.js:449), and the reading of one point; null where the point has none.
export interface PerBatch {
  label: string
  read: 'batch 1' | 'the peak'
  value(p: Point, run: RunSummary): number | null
}

export interface RunMetric {
  id: RunMetricId
  label: string // the Metric select's option
  higher: boolean // higher is better
  // What the value depends on, and so which controls the page shows with it (summary.js:48-49).
  uses: { slo: boolean; rack: boolean; serverPower: boolean }
  // The one value per run at a shape: the run's points at that shape in batch order (pointsAt). None where the run
  // has nothing to read (no OK point, no batch 1, no server power), and the model then drops (summary.js:85, :89).
  value(points: readonly Point[], run: RunSummary, ctx: RunMetricContext): RunValue | null
  perBatch?: PerBatch
  // The panel's title and how-line (common.js:419-438).
  words(slo: number, rackKw: number): { title: string; how: string }
}

const ok = (points: readonly Point[]) => points.filter((p) => p.ok)

// The OK point with the most output; the first on a tie (common.js:166).
function peakPoint(points: readonly Point[]): Point | null {
  let best: Point | null = null
  for (const p of ok(points)) if (!best || num(p.out) > num(best.out)) best = p
  return best
}

// The OK point at concurrency 1, recorded as the number 1 (common.js:167).
function batchOne(points: readonly Point[]): Point | undefined {
  return ok(points).find((p) => p.conc === 1)
}

// The OK point with the largest reading above zero; the first on a tie (common.js:236).
function peakBy(points: readonly Point[], read: (p: Point) => number | null): Point | null {
  let best: Point | null = null
  for (const p of ok(points)) if (Number(read(p)) > 0 && (!best || Number(read(p)) > Number(read(best)))) best = p
  return best
}

// Embedding and rerank: input tokens per second; the server reports no usage for rerank, so pairs/s × pair length
// (common.js:235).
function poolTps(p: Point): number | null {
  if (num(p.total) > 0) return num(p.total)
  return num(p.seq) > 0 ? finite(num(p.seq) * num(p.isl)) : null
}

// A total per 8-card server: × 8 ÷ the devices measured; a missing cell stays missing (as Explorer's `scaled`).
function perServer(v: Point['out'], run: RunSummary): number | null {
  return v === null || v === undefined ? null : finite((num(v) * 8) / run.n)
}

const value = (v: number | null): RunValue => ({ v, ge: false })
const at = (p: Point | null | undefined, read: (p: Point) => number | null): RunValue | null => (p ? value(read(p)) : null)

const SLO_ONLY = { slo: true, rack: false, serverPower: false }
const NONE = { slo: false, rack: false, serverPower: false }

// What the old page called "every user at ≥ 20 tok/s" (common.js:420).
const atSlo = (slo: number) => `every user at ≥ ${slo} tok/s`

// Generation (Text, Image + text), in the old order (common.js:215-232).
const GENERATION: readonly RunMetric[] = [
  {
    id: 'tpkw',
    label: 'TPS per kW at SLO',
    higher: true,
    uses: { slo: true, rack: false, serverPower: true },
    value(points, run, ctx) {
      const x = tpsPerKwAtSlo(points, run, ctx.slo, { serverPower: ctx.power, scale: 'measured' })
      return x ? { v: finite(x.v), ge: !!x.ge } : null
    },
    words: (slo) => ({
      title: `Throughput per kW, ${atSlo(slo)}`,
      how: `Output tokens/s per kW of an 8-card server, read at the batch where each user still gets ${slo} tok/s.`,
    }),
  },
  {
    id: 'rack',
    label: 'Users per rack at SLO',
    higher: true,
    uses: { slo: true, rack: true, serverPower: true },
    value(points, run, ctx) {
      const x = usersPerRack(points, run, ctx.slo, ctx.rackKw, ctx.power)
      return x ? { v: finite(x.v), ge: x.ge } : null
    },
    words: (slo, rackKw) => ({
      title: `Users per ${rackKw} kW rack, ${atSlo(slo)}`,
      how: 'Whole 8-card servers that fit in the rack × users per server at the SLO (servers rounded down).',
    }),
  },
  {
    id: 'users',
    label: 'Users at SLO · per 8-card server',
    higher: true,
    uses: SLO_ONLY,
    value(points, run, ctx) {
      const x = usersPerServer(points, run, ctx.slo)
      return x ? { v: finite(x.v), ge: x.ge } : null
    },
    words: (slo) => ({
      title: `Users per 8-card server, ${atSlo(slo)}`,
      how: `Most concurrent users still at ≥ ${slo} tok/s, scaled to 8 cards (× 8 ÷ devices measured).`,
    }),
  },
  {
    id: 'tps',
    label: 'Output TPS',
    higher: true,
    uses: NONE,
    value: (points) => at(peakPoint(points), (p) => measured(p.out)),
    perBatch: { label: 'Output TPS', read: 'the peak', value: (p) => measured(p.out) }, // as measured on the run's devices
    words: () => ({ title: 'Output throughput', how: "Output tokens/s as measured on the run's devices." }),
  },
  {
    id: 'total',
    label: 'Total TPS',
    higher: true,
    uses: NONE,
    // None where the peak recorded no total, or a total of zero (common.js:223).
    value(points) {
      const p = peakPoint(points)
      return p && p.total ? value(measured(p.total)) : null
    },
    perBatch: { label: 'Total TPS (input + output)', read: 'the peak', value: (p) => measured(p.total) },
    words: () => ({ title: 'Total throughput (input + output)', how: 'Input + output tokens/s as measured.' }),
  },
  {
    id: 'out',
    label: 'Output TPS · per 8-card server',
    higher: true,
    uses: NONE,
    value: (points, run) => at(peakPoint(points), (p) => finite((num(p.out) * 8) / run.n)),
    perBatch: { label: 'Output TPS · per 8-card server', read: 'the peak', value: (p, run) => perServer(p.out, run) },
    words: () => ({ title: 'Output throughput per 8-card server', how: 'Output tokens/s × 8 ÷ devices measured.' }),
  },
  {
    id: 'tpw',
    label: 'Output TPS / W',
    higher: true,
    uses: NONE,
    // Only where the peak recorded card power above zero (common.js:227).
    value(points) {
      const p = peakPoint(points)
      return p && num(p.power) > 0 ? value(finite(num(p.out) / num(p.power))) : null
    },
    perBatch: {
      label: 'Output TPS / W',
      read: 'the peak',
      value: (p) => (num(p.power) > 0 ? finite(num(p.out) / num(p.power)) : null),
    },
    words: () => ({ title: 'Output tokens per watt', how: 'Output tokens/s ÷ card power measured during the run.' }),
  },
  {
    id: 'tpu',
    label: 'TPS / User',
    higher: true,
    uses: NONE,
    value: (points) => at(batchOne(points), (p) => measured(p.out)),
    perBatch: { label: 'TPS / User', read: 'batch 1', value: (p) => finite(num(p.out) / num(p.conc)) },
    words: () => ({ title: 'Speed each user sees', how: 'Output tokens/s per request (output ÷ batch).' }),
  },
  {
    id: 'tpot',
    label: 'TPOT p50 (ms)',
    higher: false,
    uses: NONE,
    value: (points) => at(batchOne(points), (p) => measured(p.tpot50)),
    perBatch: { label: 'TPOT p50 (ms)', read: 'batch 1', value: (p) => measured(p.tpot50) },
    words: () => ({ title: 'Time per output token', how: 'Median TPOT in ms, lower is better.' }),
  },
  {
    id: 'ttft',
    label: 'TTFT p50 (s)',
    higher: false,
    uses: NONE,
    value: (points) => at(batchOne(points), (p) => measured(p.ttft50)),
    perBatch: { label: 'TTFT p50 (s)', read: 'batch 1', value: (p) => measured(p.ttft50) },
    words: () => ({ title: 'Time to first token', how: 'Median TTFT in s, lower is better.' }),
  },
]

// Embedding and Rerank (common.js:237-243): input tokens per second, documents scored per second (Rerank only),
// requests per second, and the whole-request latency at concurrency 1.
const POOLING: readonly (RunMetric & { only?: 'rerank' })[] = [
  {
    id: 'etps',
    label: 'Total TPS',
    higher: true,
    uses: NONE,
    value: (points) => at(peakBy(points, poolTps), poolTps),
    perBatch: { label: 'Total TPS', read: 'the peak', value: poolTps },
    words: () => ({ title: 'Input throughput', how: 'Input tokens/s at the best concurrency; there are no output tokens.' }),
  },
  {
    id: 'epairs',
    label: 'Pairs / s',
    higher: true,
    only: 'rerank',
    uses: NONE,
    value: (points) => at(peakBy(points, (p) => measured(p.seq)), (p) => measured(p.seq)),
    perBatch: { label: 'Pairs / s', read: 'the peak', value: (p) => measured(p.seq) },
    words: () => ({ title: 'Documents scored per second', how: 'Query-document pairs/s at the best concurrency.' }),
  },
  {
    id: 'erps',
    label: 'RPS',
    higher: true,
    uses: NONE,
    value: (points) => at(peakBy(points, (p) => measured(p.reqps)), (p) => measured(p.reqps)),
    perBatch: { label: 'RPS', read: 'the peak', value: (p) => measured(p.reqps) },
    words: () => ({ title: 'Requests per second', how: 'Requests completed per second at the best concurrency.' }),
  },
  {
    id: 'e2el',
    label: 'E2EL p50 (s)',
    higher: false,
    uses: NONE,
    value: (points) => at(batchOne(points), (p) => measured(p.e2el50)),
    perBatch: { label: 'E2EL p50 (s)', read: 'batch 1', value: (p) => measured(p.e2el50) },
    words: () => ({
      title: 'Request latency',
      how: 'Median time from request to full response at concurrency 1, lower is better.',
    }),
  },
  {
    id: 'e2el99',
    label: 'E2EL p99 (s)',
    higher: false,
    uses: NONE,
    value: (points) => at(batchOne(points), (p) => measured(p.e2el99)),
    perBatch: { label: 'E2EL p99 (s)', read: 'batch 1', value: (p) => measured(p.e2el99) },
    words: () => ({
      title: 'Request latency, p99',
      how: '99th-percentile time from request to full response at concurrency 1, lower is better.',
    }),
  },
]

const isPooling = (task: string) => task === 'embedding' || task === 'rerank'

// The metrics of a task, in the Metric select's order: the generation list for Text, Image + text and any task that is
// not a pooling one; for Embedding and Rerank their own, Pairs / s on Rerank only (common.js:244-247).
export function runMetricsFor(task: string): readonly RunMetric[] {
  if (!isPooling(task)) return GENERATION
  return POOLING.filter((m) => !m.only || m.only === task)
}

// The metric a task opens on: TPS per kW at SLO; Total TPS on Embedding; Pairs / s on Rerank (summary.js:38).
export function defaultRunMetric(task: string): RunMetricId {
  return !isPooling(task) ? 'tpkw' : task === 'rerank' ? 'epairs' : 'etps'
}

// A metric of a task by its id; none for an id the task does not list. The old lookup (`METRICS[st.metric]`) also took a
// name every object has, such as "constructor", and the page then failed to draw; here that name is no metric, so the
// page falls back to its default.
export function findRunMetric(task: string, id: string | undefined): RunMetric | undefined {
  return runMetricsFor(task).find((m) => m.id === id)
}

// How much better RNGD is than the GPU on a per-batch metric: the geometric mean, over the batches both measured with a
// reading above zero, of RNGD's reading over the GPU's (the GPU's over RNGD's where lower is better), so above 1 is
// always RNGD better (common.js:442-447). Only OK points are read, and a batch recorded twice is read at its last OK
// record; the per-batch chart reads the first (Codex 4). Each side's points are its points at the shape in batch order
// (pointsAt). Null for a metric with no per-batch reading, and when no batch gives a pair of readings above zero.
export function batchRatio(
  m: RunMetric,
  gpu: readonly Point[],
  gpuRun: RunSummary,
  rngd: readonly Point[],
  rngdRun: RunSummary,
): number | null {
  const read = m.perBatch
  if (!read) return null
  // By batch, as the old Object.fromEntries keyed them, so the batches are taken in the same order and the mean is
  // summed in the same order, to the last digit.
  const byBatch = (points: readonly Point[], run: RunSummary) => {
    const out: Record<string, number | null> = Object.create(null)
    for (const p of points) if (p.ok) out[String(p.conc)] = read.value(p, run)
    return out
  }
  const g = byBatch(gpu, gpuRun)
  const r = byBatch(rngd, rngdRun)
  const logs: number[] = []
  for (const c of Object.keys(g)) {
    const x = g[c] ?? null
    const y = r[c] ?? null
    if (x !== null && y !== null && x > 0 && y > 0) logs.push(Math.log(m.higher ? y / x : x / y))
  }
  return logs.length ? Math.exp(logs.reduce((s, v) => s + v, 0) / logs.length) : null
}

// One side of a comparison: the run, its points at the shape and its value.
export interface RatioSide {
  points: readonly Point[]
  run: RunSummary
  value: RunValue
}

// The ratio a model is ranked by (summary.js:92-93): on a per-batch metric the per-batch ratio, and where that has no
// usable pair, the single values' ratio (Codex 4); on the others the single values' ratio. Oriented so above 1 is RNGD
// better; none where a single value is not above zero. All three are given, for the page's facts.
export function pairRatio(
  m: RunMetric,
  rngd: RatioSide,
  gpu: RatioSide,
): { perBatch: number | null; single: number | null; ratio: number | null } {
  const perBatch = m.perBatch ? batchRatio(m, gpu.points, gpu.run, rngd.points, rngd.run) : null
  const r = rngd.value.v
  const g = gpu.value.v
  const single = r !== null && g !== null && r > 0 && g > 0 ? (m.higher ? r / g : g / r) : null
  return { perBatch, single, ratio: perBatch ?? single }
}
