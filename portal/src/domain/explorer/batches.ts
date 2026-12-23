// Batches (plan task 9, D26): one table of raw values under the chart, a row per batch any shown run measured and a
// column per run (explorer.js:408-420); "failed" where a batch failed, with the reasons listed under the table, since
// a tooltip may not be the only copy; and the SLO in words (decision 5; designer, 12 Dec: text only, no rule in the
// table): one line naming the pair each run's value at the SLO was read between. Pure: the panel only draws what this
// returns.
import type { Point, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { explorerMetrics, METRICS, metricLabel, type MetricContext, type MetricDef, type NameContext } from '../metrics'
import { num } from '../numbers'
import { PER_USER, curveOf, sloPlace, type SloPlace } from '../slo'
import { basisText, type Basis } from './basis'
import { ITEM_SEPARATOR } from '../separator'
import { buildSeries, closed, nameFacts, nameParts, NAME_SEPARATOR, runName, runShortName, type NamePart, type SeriesIdentity } from './series'

// value: a measured batch, its metric formatted as the old table wrote it ('—' where the metric has no value, a null
// cell for one); failed: the batch failed (explorer.js:417), its recorded reason if any; none: the run has no such batch.
export type BatchCell = { kind: 'value'; text: string; value: number | null } | { kind: 'failed'; reason: string | undefined } | { kind: 'none' }

export interface BatchesColumn {
  runId: string
  title: string // "RNGD ×4", as the chart and the basis lines name the run
  sub: string // "furiosa-llm 2026.4.0", then what else tells the run apart: ", max-num-seqs=64", ", measured 10 Nov 2026"
  // The run's name in the sentences under the table: the title, with the fewest parts that tell it from the other
  // columns (D47; Codex 15). "RNGD ×4" where it is unique; "RNGD ×4, 2026.3.0" beside another RNGD ×4.
  name: string
  identity: SeriesIdentity // the chart line's, for the swatch (D24)
}

// A column's title, the line under it, its name in sentences, and its head in "copy all metrics": the title is the run's
// short name; the line under it and the copied head always give the backend and version, then any part the name needs
// to tell the run apart (the changed option as the old head wrote it, explorer.js:409-410; the measured day).
function columnNames(runs: readonly RunSummary[]): { title: string; sub: string; name: string; full: string }[] {
  const parts = nameParts(runs)
  return runs.map((run, i) => {
    const needs = parts[i] as Set<NamePart>
    // The head's second line: backend and version, and any changed server option, as the old head (explorer.js:409-410).
    const all = new Set<NamePart>([...needs, 'backend', 'version', 'variant'])
    return { title: runShortName(run), sub: nameFacts(run, all).join(ITEM_SEPARATOR), name: runName(run, needs), full: runName(run, all) }
  })
}

export interface BatchesMark {
  runId: string
  // Where the run's curve was read at the SLO: the pair valueAt reads between, its neighbours in x order (Codex 7).
  place: SloPlace
}

export interface BatchesModel {
  metric: MetricDef
  // The metric as the table's head names it: " per 8-card server" on a total read so (D56).
  label: string
  // The scale the table reads its metric at, so its chips name each metric the same way (D56).
  scale: MetricContext['scale']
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

// The table for the runs shown, in the chart's order (the order given, the lead first: D33), the metric read as the
// chart reads it.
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
  const names = columnNames(series.map((s) => s.run))
  const columns = series.map((s, i) => {
    const n = names[i] as (typeof names)[number]
    return { runId: s.id, title: n.title, sub: n.sub, name: n.name, identity: s.identity }
  })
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
  return { metric, label: metricLabel(metric, ctx), scale: ctx.scale, follows, slo, columns, rows, marks, failures }
}

// 'b1', 'b1 and b2', 'b1, b2 and b4'.
function batchList(concs: readonly number[]): string {
  const bs = concs.map((c) => `b${c}`)
  return bs.length < 2 ? (bs[0] ?? '') : `${bs.slice(0, -1).join(', ')} and ${bs[bs.length - 1]}`
}

// The line under the table (decision 5): the SLO, then each run's pair in words, in column order, each run by its
// column's name (D47). "SLO 20 tok/s per user: RNGD ×4 between b64 and b128; RTX PRO 6000 ×2 between b32 and b64"
export function batchesSloText(model: BatchesModel): string {
  const words = model.marks.map((m, i) => {
    const title = closed(model.columns[i]?.name ?? '')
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
  return `SLO ${model.slo} ${PER_USER}: ${words.join(NAME_SEPARATOR)}`
}

// The failed batches in words, one sentence per run and reason, the batches in order, each run by its column's name
// (D47); undefined when none failed.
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
    .map((g) => `${closed(model.columns.find((c) => c.runId === g.runId)?.name ?? g.runId)} failed at ${batchList(g.concs)}: ${g.reason ?? 'no reason recorded'}.`)
    .join(' ')
}

// The metric chips (D15): the list's five chip metrics up front, the other built ones in "more". `pressed` is the
// chip of the table's metric, '' when it is a "more" one, which then names itself on the menu's button.
// `label` names each chip and menu item as the page reads it (D56: a total per 8-card server says so). `metrics` is the
// page's list (explorerMetrics: the custom metric, by its name, only while Y is custom; Codex 6).
export function batchesChips(
  metric: MetricDef,
  ctx: NameContext = MEASURED,
  metrics: readonly MetricDef[] = explorerMetrics(),
): { chips: MetricDef[]; more: MetricDef[]; pressed: string; moreActive: MetricDef | undefined; label(m: MetricDef): string } {
  const built = metrics.filter((m) => m.built)
  const chips = built.filter((m) => m.chip)
  const more = built.filter((m) => !m.chip)
  const isChip = chips.some((m) => m.id === metric.id)
  return { chips, more, pressed: isChip ? metric.id : '', moreActive: isChip ? undefined : more.find((m) => m.id === metric.id), label: (m) => metricLabel(m, ctx) }
}
const MEASURED: NameContext = { scale: 'measured' }

// The line under the chips while the table follows the chart's Y (explorer.js:411-414); none once a metric is picked.
export function batchesFollowText(model: Pick<BatchesModel, 'follows'>): string | undefined {
  return model.follows ? 'Follows the chart’s Y axis until you pick a metric.' : undefined
}

// A metric's name in a pasted table, and in the run drawer's numbers: with its unit where the name has none (latency in
// s or ms, power in W).
// Per 8-card server, a total says so before its unit: "Power per 8-card server (W)" (explorer.js:19).
export function copyName(m: MetricDef, ctx: NameContext = MEASURED): string {
  const named = m.group === 'Latency' || m.group === 'Power' ? `${m.label} (${m.unit})` : m.label
  return metricLabel({ ...m, label: named }, ctx)
}

// "Copy all metrics" of one batch (decision 7): tab-separated, so a paste lands in cells. The three basis lines, a
// header row (the batch, then one column per run, in the chart's order, each by its full name), then one row per
// built metric with each run's raw value at that batch, unrounded: "failed" for a failed batch, empty where the run
// lacks the batch or the metric has no value. `metrics` is the page's list (explorerMetrics; Codex 6).
// A text cell of the copied rows (task 13; the slice's code review, finding 6): a tab or a line break is a space, so a
// name cannot split the row, and a cell a spreadsheet would read as a formula (=, +, -, @ first) gets an apostrophe
// first, as the CSV's cells do. A value is a number and is written as it is.
function pasted(text: string): string {
  const one = text.replace(/[\t\r\n]/g, ' ')
  return /^[=+\-@]/.test(one) ? `'${one}` : one
}

export function copyRowText(
  basis: Basis,
  shown: readonly { run: RunSummary; points: readonly Point[] }[],
  conc: number,
  ctx: MetricContext,
  metrics: readonly MetricDef[] = explorerMetrics(),
): string {
  const series = buildSeries(shown, 'tps_user', METRICS[0] as MetricDef, ctx)
  const pointsOf = new Map(shown.map((s) => [s.run.id, s.points]))
  const at = series.map((s) => (pointsOf.get(s.id) ?? []).find((p) => num(p.conc) === conc))
  const header = [`Metric at b${conc}`, ...columnNames(series.map((s) => s.run)).map((n) => pasted(n.full))]
  const rows = metrics.filter((m) => m.built).map((m) => [
    pasted(copyName(m, ctx)),
    ...series.map((s, i) => {
      const p = at[i]
      if (!p) return ''
      if (!p.ok) return 'failed'
      const v = m.value(p, s.run, ctx)
      return v === null ? '' : String(v)
    }),
  ])
  return [...basisText(basis).map(pasted), ...[header, ...rows].map((r) => r.join('\t'))].join('\n')
}
