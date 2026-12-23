// Embedding and Rerank, per point (slice 8, D155, D160): the readers RNGD vs GPU (run-metrics.ts) and Explorer's
// pooling view both read, so the two tabs give one point the same number. A recorded value is read as numbers.ts says.
import type { Point } from '../../data/types'
import { finite, measured, num } from '../numbers'
import type { TaskId } from '../scenario'
import type { RateSent } from './rate'

// Total TPS: input tokens per second. The server's total where it reports one above zero; Rerank reports none, so
// pairs/s × the pair length (common.js:235).
export function poolTps(p: Point): number | null {
  if (num(p.total) > 0) return num(p.total)
  return num(p.seq) > 0 ? finite(num(p.seq) * num(p.isl)) : null
}

// Pairs / s (Rerank), RPS, E2EL p50 and p99 (s): each as recorded.
export const poolPairs = (p: Point): number | null => measured(p.seq)
export const poolRps = (p: Point): number | null => measured(p.reqps)
export const poolE2el50 = (p: Point): number | null => measured(p.e2el50)
export const poolE2el99 = (p: Point): number | null => measured(p.e2el99)

// The chart's metrics (D155): the old view's Y list and `y` values (embed.js:14-22). Pairs / s is Rerank's alone; Run
// duration, the old Explorer's alone, reads the point's active seconds. `higher`: whether a higher value is better.
export type PoolMetricId = 'tok' | 'seq' | 'reqps' | 'e2el50' | 'e2el99' | 'duration'
export interface PoolMetric {
  id: PoolMetricId
  label: string
  unit: string
  higher: boolean
  only?: 'rerank'
  value(p: Point): number | null
}
const POOL_METRICS: readonly PoolMetric[] = [
  { id: 'tok', label: 'Total TPS', unit: 'tok/s', higher: true, value: poolTps },
  { id: 'seq', label: 'Pairs / s', unit: 'pairs/s', higher: true, only: 'rerank', value: poolPairs },
  { id: 'reqps', label: 'RPS', unit: 'req/s', higher: true, value: poolRps },
  { id: 'e2el50', label: 'E2EL p50 (s)', unit: 's', higher: false, value: poolE2el50 },
  { id: 'e2el99', label: 'E2EL p99 (s)', unit: 's', higher: false, value: poolE2el99 },
  { id: 'duration', label: 'Run duration (s)', unit: 's', higher: false, value: (p) => measured(p.duration) },
]

// A pooling task's metrics in the select's order; none for any other task.
export function poolMetrics(task: TaskId): readonly PoolMetric[] {
  if (task !== 'embedding' && task !== 'rerank') return []
  return POOL_METRICS.filter((m) => m.only === undefined || m.only === task)
}

// Why a failed point failed, in the run's own words; undefined where it recorded none (D160).
export function failReason(p: Point): string | undefined {
  const v = p.raw.fail_reason
  return v === undefined || v === null || v === '' ? undefined : String(v)
}

// The server cut the text (D160; embed.js:111): it counted tokens, and fewer than 90 % of the input length. The rounded
// count; undefined where it did not, or where it reports none (Rerank). Read on a failed point too.
export const TRUNCATED_UNDER = 0.9
export function truncatedTo(p: Point): number | undefined {
  const counted = num(p.tokText)
  return counted > 0 && counted < num(p.isl) * TRUNCATED_UNDER ? Math.round(counted) : undefined
}

// The server fell behind the rate sent (D160; embed.js:134): only on Embedding at one text per request, and only where the
// point was sent at a rate (rate.ts; the old page took the concurrency for it), when it answered some and under 90 % of
// that rate. Read on a failed point too. Exactly 90 % is not under it, though in binary 13 × 0.9 is a hair over 11.7: a
// billionth of the rate is allowed for that.
export const MISSED_UNDER = 0.9
const BINARY_SLACK = 1e-9
export function missedLoad(p: Point, task: TaskId, sent: RateSent): { achieved: number; sent: number } | undefined {
  if (task !== 'embedding' || num(p.batch) !== 1 || typeof sent !== 'number') return undefined
  const achieved = num(p.reqps)
  return achieved > 0 && achieved < sent * (MISSED_UNDER - BINARY_SLACK) ? { achieved, sent } : undefined
}

// The point at one length, request and concurrency: of two records of one, the first is read (D160).
export function pointAt(points: readonly Point[], at: { len: number; batch: number; conc: number }): Point | undefined {
  return points.find((p) => Number(p.isl) === at.len && Number(p.batch) === at.batch && Number(p.conc) === at.conc)
}

// The points of one length and request, one for each concurrency, in order of concurrency.
export function pointsOf(points: readonly Point[], at: { len: number | undefined; batch: number | undefined }): Point[] {
  const { len, batch } = at
  if (len === undefined || batch === undefined) return []
  const concs = [...new Set(points.filter((p) => Number(p.isl) === len && Number(p.batch) === batch).map((p) => Number(p.conc)))]
  return concs
    .filter((c) => Number.isFinite(c))
    .sort((a, b) => a - b)
    .map((conc) => pointAt(points, { len, batch, conc }) as Point)
}
