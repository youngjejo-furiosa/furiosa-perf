// Embedding and Rerank, per point (slice 8, D155, D160): the readers RNGD vs GPU (run-metrics.ts) and Explorer's
// pooling view both read, so the two tabs give one point the same number. A recorded value is read as numbers.ts says.
import type { Point } from '../../data/types'
import { finite, measured, num } from '../numbers'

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
