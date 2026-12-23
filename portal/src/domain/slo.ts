// Reading curves at the SLO. There are two old readers and both are kept as they are (Codex 6): Explorer's
// (valueAt: the header's multiple, the SLO mark in Batches) and Summary's (tpsPerKwAtSlo: Best per side). They agree
// inside the measured range and differ at its ends; merging them would change one page's numbers.
import type { Point, RunSummary } from '../data/types'
import { AXES, DEFAULT_SLO, type AxisId, type MetricContext, type MetricDef } from './metrics'
import { num } from './numbers'

// The SLO's unit, after every figure read at it. Its field names it in the label on every page, in brackets as Shape's:
// after the field it does not fit Explorer's half-width one (25 px were left for the figure, and the row grew by 18).
export const PER_USER = 'tok/s per user'
export const SLO_LABEL = `SLO (${PER_USER})`

// One plotted point: x and y as the chart takes them, and the batch (concurrency) it was measured at.
export interface CurvePoint {
  x: number
  y: number
  conc: number
}

// The points a run's curve plots: its OK points with a value on both axes, in the order given (pointsAt's batch
// order). A failed batch, and a batch whose metric has no value (a null cell, an absent column, power of zero),
// plot nothing (explorer.js:346-355).
export function curveOf(points: readonly Point[], run: RunSummary, x: AxisId, y: MetricDef, ctx: MetricContext): CurvePoint[] {
  const out: CurvePoint[] = []
  for (const p of points) {
    if (!p.ok) continue
    const vx = AXES[x].value(p)
    const vy = y.value(p, run, ctx)
    if (vx === null || vy === null) continue
    out.push({ x: vx, y: vy, conc: num(p.conc) })
  }
  return out
}

// The two points Explorer reads between at x: in x order (not batch order, Codex 7), the first pair whose span holds
// x, ends included; none outside the measured range or on a curve of one point (explorer.js:109-112).
function pairAt(curve: readonly CurvePoint[], x: number): [CurvePoint, CurvePoint] | undefined {
  const s = curve.slice().sort((a, b) => a.x - b.x)
  for (let i = 0; i < s.length - 1; i++) {
    const a = s[i] as CurvePoint
    const b = s[i + 1] as CurvePoint
    if (a.x <= x && x <= b.x) return [a, b]
  }
  return undefined
}

// A curve's value at x: on the straight line between the pair at x; null outside the measured range, and on a curve
// of one point even exactly at x (explorer.js:109-113). Two points at one x read as the first (the span is taken as 1).
export function valueAt(curve: readonly CurvePoint[], x: number): number | null {
  const pair = pairAt(curve, x)
  if (!pair) return null
  const [a, b] = pair
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x || 1)
}

export type Multiple =
  | { state: 'value'; value: number }
  | { state: 'not-measured'; side: 'rngd' | 'other' }
  | { state: 'none' } // the metric has no multiple, or the other run's value at the SLO is not above zero

// RNGD's value at the SLO over the other run's, both read on TPS / User whatever the chart's X (decision 3), for the
// metrics that have a multiple (explorer.js:26, :397-404). A side with no value at the SLO is named, RNGD first when
// both have none (:399). The other run's value must be above zero (:400). The caller passes two runs.
export function multipleAtSlo(
  rngd: readonly Point[],
  other: readonly Point[],
  runs: readonly [RunSummary, RunSummary],
  y: MetricDef,
  slo: number,
  ctx: MetricContext,
): Multiple {
  if (!y.hasMultiple || !y.built) return { state: 'none' }
  const yr = valueAt(curveOf(rngd, runs[0], 'tps_user', y, ctx), slo)
  const yg = valueAt(curveOf(other, runs[1], 'tps_user', y, ctx), slo)
  if (yr === null) return { state: 'not-measured', side: 'rngd' }
  if (yg === null) return { state: 'not-measured', side: 'other' }
  if (!(yg > 0)) return { state: 'none' }
  return { state: 'value', value: yr / yg }
}

// "2.0×": one decimal everywhere, as the old arrow wrote it (explorer.js:403; decision 2).
export function multipleText(value: number): string {
  return `${value.toFixed(1)}×`
}

export type SloPlace =
  // The two batches the value was read between (x-order neighbours, smaller batch first); `exact` names the batch
  // measured exactly at the SLO, when one was.
  | { state: 'between'; lower: number; upper: number; exact?: number }
  | { state: 'above-all' } // still faster than the SLO at its largest batch
  | { state: 'below-all' } // never reaches the SLO
  | { state: 'none' } // no point, or one point exactly at the SLO: valueAt has no value there either

// Where a curve on TPS / User was read at the SLO, by the same pair valueAt reads (decision 5, Codex 7). It takes
// the curve rather than the points, so that the pair is the one of the metric shown: a batch with no value for that
// metric is not on its curve.
export function sloPlace(curve: readonly CurvePoint[], slo: number): SloPlace {
  const pair = pairAt(curve, slo)
  if (pair) {
    const [a, b] = pair
    // The batch whose value valueAt takes: the pair's first point when it sits exactly at the SLO (both may, and the
    // span is then taken as 1), else the second (Codex, task 11).
    const exact = a.x === slo ? a.conc : b.x === slo ? b.conc : undefined
    const place = { state: 'between' as const, lower: Math.min(a.conc, b.conc), upper: Math.max(a.conc, b.conc) }
    return exact === undefined ? place : { ...place, exact }
  }
  if (curve.length && curve.every((p) => p.x > slo)) return { state: 'above-all' }
  if (curve.length && curve.every((p) => p.x < slo)) return { state: 'below-all' }
  return { state: 'none' }
}

// Tokens per second per kW of an 8-card server where TPS per user meets the SLO, by Summary's rule, for Best per
// side (common.js:189-199). Faster than the SLO at every batch: the first value in x order, as a lower bound (ge).
// Never reaching it: 0. One point exactly at the SLO: its value (where valueAt has none). Null with no OK point, no
// server power or no SLO above zero.
export function tpsPerKwAtSlo(
  points: readonly Point[],
  run: RunSummary,
  slo: number,
  ctx: MetricContext,
): { v: number; ge?: boolean } | null {
  const kw = ctx.serverPower(run.hw)
  if (!kw || !(slo > 0)) return null
  const c = points
    .filter((p) => p.ok)
    .map((p) => ({ x: num(p.out) / num(p.conc), y: ((num(p.out) / run.n) * 8) / kw }))
    .sort((a, b) => a.x - b.x)
  const first = c[0]
  const last = c[c.length - 1]
  if (!first || !last) return null
  if (slo > last.x) return { v: 0 }
  if (slo < first.x) return { v: first.y, ge: true }
  for (let i = 0; i < c.length - 1; i++) {
    const a = c[i] as { x: number; y: number }
    const b = c[i + 1] as { x: number; y: number }
    if (a.x <= slo && slo <= b.x) return { v: a.y + ((b.y - a.y) * (slo - a.x)) / (b.x - a.x || 1) }
  }
  return { v: last.y }
}

// The SLO, in tokens per second per user: the asked number when above zero, else 20 (explorer.js:260,
// common.js:303).
export function sloOf(asked: string | undefined): number {
  const v = Number(asked)
  return v > 0 ? v : DEFAULT_SLO
}
