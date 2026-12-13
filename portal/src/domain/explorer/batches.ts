// Batches (plan task 9, D26): one table of raw values under the chart, a row per batch any shown run measured and a
// column per run (explorer.js:408-420); "failed" where a batch failed, with the reasons listed under the table, since
// a tooltip may not be the only copy; and the SLO in words (decision 5; designer, 12 Dec: text only, no rule in the
// table): one line naming the pair each run's value at the SLO was read between. Pure: the panel only draws what this
// returns.
import type { Point, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { METRICS, type MetricContext, type MetricDef } from '../metrics'
import { num } from '../numbers'
import { backendLabel } from '../platforms'
import { curveOf, sloPlace, type SloPlace } from '../slo'
import { basisText, PER_USER, type Basis } from './basis'
import { buildSeries, type SeriesIdentity } from './series'

// value: a measured batch, its metric formatted as the old table wrote it ('—' where the metric has no value, a null
// cell for one); failed: the batch failed (explorer.js:417), its recorded reason if any; none: the run has no such batch.
export type BatchCell = { kind: 'value'; text: string; value: number | null } | { kind: 'failed'; reason: string | undefined } | { kind: 'none' }

export interface BatchesColumn {
  runId: string
  title: string // "RNGD ×4", as the chart and the basis lines name the run
  sub: string // "furiosa-llm 2026.4.0"
  identity: SeriesIdentity // the chart line's, for the swatch (D24)
}

export interface BatchesMark {
  runId: string
  // Where the run's curve was read at the SLO: the pair valueAt reads between, its neighbours in x order (Codex 7).
  place: SloPlace
}

export interface BatchesModel {
  metric: MetricDef
  follows: boolean // the table follows the chart's Y until a metric is picked (explorer.js:411-414)
  slo: number
  columns: readonly BatchesColumn[]
  rows: readonly { conc: number; cells: readonly BatchCell[] }[]
  marks: readonly BatchesMark[] // one per column, in column order
  failures: readonly { conc: number; runId: string; reason: string | undefined }[]
}

// The reason a failed batch recorded; none when it recorded nothing (the old title then said 'failed').
function reasonOf(p: Point): string | undefined {
  const r = p.raw['fail_reason']
  return r === undefined || r === null || r === '' || r === false ? undefined : String(r)
}

// The table for the runs shown, in the chart's order (the brand's first), the metric read as the chart reads it.
export function buildBatches(
  shown: readonly { run: RunSummary; points: readonly Point[] }[],
  metric: MetricDef,
  follows: boolean,
  slo: number,
  ctx: MetricContext,
): BatchesModel {
  // The SLO is a speed per user: each run's place is read on TPS / User whatever the chart's X, on the curve of the
  // table's metric (a batch with no value for it is not on it), as sloPlace reads it.
  const series = buildSeries(shown, 'tps_user', metric, ctx)
  const pointsOf = new Map(shown.map((s) => [s.run.id, s.points]))
  const columns = series.map((s) => ({
    runId: s.id,
    title: s.shortName,
    sub: `${backendLabel(s.run.backend)} ${s.run.ver}`,
    identity: s.identity,
  }))
  const concs = [...new Set(shown.flatMap((s) => s.points.map((p) => num(p.conc))))].filter(Number.isFinite).sort((a, b) => a - b)
  const failures: { conc: number; runId: string; reason: string | undefined }[] = []
  const rows = concs.map((conc) => ({
    conc,
    cells: series.map((s): BatchCell => {
      const p = (pointsOf.get(s.id) ?? []).find((q) => num(q.conc) === conc)
      if (!p) return { kind: 'none' }
      if (!p.ok) {
        const reason = reasonOf(p)
        failures.push({ conc, runId: s.id, reason })
        return { kind: 'failed', reason }
      }
      const value = metric.value(p, s.run, ctx)
      return { kind: 'value', text: formatNumber(value), value }
    }),
  }))
  const marks = series.map((s) => {
    const curve = curveOf(pointsOf.get(s.id) ?? [], s.run, 'tps_user', metric, ctx)
    return { runId: s.id, place: sloPlace(curve, slo) }
  })
  failures.sort((a, b) => columns.findIndex((c) => c.runId === a.runId) - columns.findIndex((c) => c.runId === b.runId) || a.conc - b.conc)
  return { metric, follows, slo, columns, rows, marks, failures }
}

// 'b1', 'b1 and b2', 'b1, b2 and b4'.
function batchList(concs: readonly number[]): string {
  const bs = concs.map((c) => `b${c}`)
  return bs.length < 2 ? (bs[0] ?? '') : `${bs.slice(0, -1).join(', ')} and ${bs[bs.length - 1]}`
}

// The line under the table (decision 5): the SLO, then each run's pair in words, in column order.
// "SLO 20 tok/s per user: RNGD ×4 between b64 and b128 · RTX PRO 6000 ×2 between b32 and b64"
export function batchesSloText(model: BatchesModel): string {
  const words = model.marks.map((m, i) => {
    const title = model.columns[i]?.title ?? ''
    const p = m.place
    if (p.state === 'between') return p.exact !== undefined ? `${title} at b${p.exact}` : `${title} between b${p.lower} and b${p.upper}`
    if (p.state === 'above-all') return `${title} above it at every batch`
    if (p.state === 'below-all') return `${title} below it at every batch`
    // Nothing read: no batch with a value, or one only (valueAt reads no curve of one point; Codex 6).
    const n = model.rows.filter((r) => {
      const c = r.cells[i]
      return c?.kind === 'value' && c.value !== null
    }).length
    return n === 1 ? `${title} has one batch only` : `${title} has no value`
  })
  return `SLO ${model.slo} ${PER_USER}: ${words.join(' · ')}`
}

// The failed batches in words, one sentence per run and reason, the batches in order; undefined when none failed.
// "RTX PRO 6000 ×4 failed at b64: more than 5% of requests failed."
export function batchesFailureText(model: BatchesModel): string | undefined {
  const groups = new Map<string, { runId: string; reason: string | undefined; concs: number[] }>()
  for (const f of model.failures) {
    const key = `${f.runId}\u0000${f.reason ?? ''}`
    const g = groups.get(key) ?? { runId: f.runId, reason: f.reason, concs: [] }
    g.concs.push(f.conc)
    groups.set(key, g)
  }
  if (!groups.size) return undefined
  return [...groups.values()]
    .map((g) => `${model.columns.find((c) => c.runId === g.runId)?.title ?? g.runId} failed at ${batchList(g.concs)}: ${g.reason ?? 'no reason recorded'}.`)
    .join(' ')
}

// The metric chips (D15): the list's five chip metrics up front, the other built ones in "more". `pressed` is the
// chip of the table's metric, '' when it is a "more" one, which then names itself on the menu's button.
export function batchesChips(metric: MetricDef): { chips: MetricDef[]; more: MetricDef[]; pressed: string; moreActive: MetricDef | undefined } {
  const built = METRICS.filter((m) => m.built)
  const chips = built.filter((m) => m.chip)
  const more = built.filter((m) => !m.chip)
  const isChip = chips.some((m) => m.id === metric.id)
  return { chips, more, pressed: isChip ? metric.id : '', moreActive: isChip ? undefined : more.find((m) => m.id === metric.id) }
}

// The line under the chips while the table follows the chart's Y (explorer.js:411-414); none once a metric is picked.
export function batchesFollowText(model: BatchesModel): string | undefined {
  return model.follows ? 'Follows the chart’s Y axis until you pick a metric.' : undefined
}

// A metric's name in a pasted table: with its unit where the name has none (latency in s or ms, power in W).
function copyName(m: MetricDef): string {
  return m.group === 'Latency' || m.group === 'Power' ? `${m.label} (${m.unit})` : m.label
}

// "Copy all metrics" of one batch (decision 7): tab-separated, so a paste lands in cells. The three basis lines, a
// header row (the batch, then one column per run, in the chart's order), then one row per built metric with each
// run's raw value at that batch, unrounded: "failed" for a failed batch, empty where the run lacks the batch or the
// metric has no value.
export function copyRowText(basis: Basis, shown: readonly { run: RunSummary; points: readonly Point[] }[], conc: number, ctx: MetricContext): string {
  const series = buildSeries(shown, 'tps_user', METRICS[0] as MetricDef, ctx)
  const pointsOf = new Map(shown.map((s) => [s.run.id, s.points]))
  const at = series.map((s) => (pointsOf.get(s.id) ?? []).find((p) => num(p.conc) === conc))
  const header = [`Metric at b${conc}`, ...series.map((s) => `${s.shortName} · ${backendLabel(s.run.backend)} ${s.run.ver}`)]
  const rows = METRICS.filter((m) => m.built).map((m) => [
    copyName(m),
    ...series.map((s, i) => {
      const p = at[i]
      if (!p) return ''
      if (!p.ok) return 'failed'
      const v = m.value(p, s.run, ctx)
      return v === null ? '' : String(v)
    }),
  ])
  return [...basisText(basis), ...[header, ...rows].map((r) => r.join('\t'))].join('\n')
}
