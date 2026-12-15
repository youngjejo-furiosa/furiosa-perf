// RNGD vs GPU's page model (slice 5 task 6): the controls as the page draws them, what each one writes, the server
// power fold, and the facts blob the page writes for parity and the checks (D105). Pure: SummaryPage reads the store
// and the data hooks, works out the scenario (state.ts) and the ranking (rank.ts), and draws from these.
//
// The controls are the old page's (summary.js:43-51) with the shared names and labels (D87): Compare (RNGD, Compare
// with, Devices) and Scenario (Task, Shape, SLO, Rack power, server power) in the column; Metric on the result panel's
// bar (chart controls placement, option A; layout B2), and Show beside it (task 7).
import type { SelectControl as SharedSelectControl } from '../controls'
import { formatNumber, joinUnits } from '../format'
import { shapeChoices } from '../run-method'
import { showChoices } from '../show'
import { taskName } from '../scenario'
import { FAMILY_NAME, powerFigures, SERVER_KW, type PowerFamily } from '../server-power'
import type { Patch, RawSettings } from '../../settings/types'
import type { LoadedRun } from '../../data/types'
import { batchBars, modelTiles, type BatchBars, type BatchGroup, type ModelTile } from './batches'
import type { Ranking, RankedRow } from './rank'
import type { SummaryScenario } from './state'
import type { PanelWords } from './words'

export type SelectKey = 'rngd' | 'gpu' | 'dev' | 'task' | 'scen' | 'metric' | 'show'

// The shared select control (domain/controls.ts, slice 7 D122) over this page's keys. The value shown is '' where there
// is nothing to choose (no RNGD platform at the shape).
export type SelectControl = SharedSelectControl<SelectKey>
export interface NumberControl {
  key: 'slo' | 'rack'
  label: string
  value: number
}
export interface PowerField {
  family: PowerFamily
  name: string
  kw: number
  /** H100 and H200: placeholder figures (common.js:144). */
  placeholder: boolean
  /** Differs from its default (the old familyKw !== SERVER_KW). */
  changed: boolean
}
export interface PowerFold {
  title: string
  /** Closed, one line of the figures, each with its unit as Explorer's Power and cost line writes them: "RNGD 3 kW ·
   *  RTX PRO 6000 6.5 kW" (D99; summary.js:49, common.js:159; portal-orch's call for task 7). */
  line: string
  fields: readonly PowerField[]
  /** A figure differs from its default: the fold opens by itself (common.js:156). */
  changed: boolean
}
export interface SummaryControls {
  compare: readonly [SelectControl, SelectControl, SelectControl]
  task: SelectControl
  shape: SelectControl
  slo: NumberControl | undefined
  rack: NumberControl | undefined
  power: PowerFold | undefined
  metric: SelectControl
  /** Show, beside Metric on the result panel's bar (D94; task 7). */
  show: SelectControl
}

// The server power fold, for a metric that divides by server power: the families in use (RNGD, and the compared GPU's
// where it has a default figure; summary.js:49), each with the figure the page computes with.
export function powerFold(s: SummaryScenario, settings: RawSettings): PowerFold | undefined {
  if (!s.powerFamilies.length) return undefined
  const figures = powerFigures(settings).server
  const fields = s.powerFamilies.map((f): PowerField => {
    const fig = figures.find((x) => x.family === f)
    const kw = fig?.kw ?? SERVER_KW[f]
    return { family: f, name: FAMILY_NAME[f], kw, placeholder: fig?.placeholder ?? false, changed: kw !== SERVER_KW[f] }
  })
  return {
    // portal-orch's call for task 8: no "· kW" in the title, since the closed line says kW on each figure.
    title: 'Server power',
    line: fields.map((f) => `${f.name} ${f.kw} kW`).join(' · '),
    fields,
    changed: fields.some((f) => f.changed),
  }
}

export function summaryControls(s: SummaryScenario, settings: RawSettings): SummaryControls {
  const task = s.task ?? ''
  const pooling = s.task === 'embedding' || s.task === 'rerank'
  return {
    compare: [
      { key: 'rngd', label: 'RNGD', value: s.rngd ?? '', options: s.rngdChoices },
      { key: 'gpu', label: 'Compare with', value: s.gpu ?? '', options: s.gpuChoices },
      { key: 'dev', label: 'Devices', value: s.dev.shown, options: s.devChoices },
    ],
    task: { key: 'task', label: 'Task', value: task, options: s.tasks.map((t) => ({ value: t, label: taskName(t) })) },
    // The shared shape picker's label, with the old select's kind of shape (summary.js:45, shapeSelect).
    shape: {
      key: 'scen',
      label: `Shape · ${pooling ? 'ISL · request' : 'ISL / OSL'}`,
      value: s.shape ?? '',
      options: shapeChoices(s.shapes, task).map((c) => ({ value: c.key, label: c.label })),
    },
    slo: s.metric.uses.slo ? { key: 'slo', label: 'SLO · tok/s per user', value: s.slo } : undefined,
    rack: s.metric.uses.rack ? { key: 'rack', label: 'Rack power · kW', value: s.rackKw } : undefined,
    power: powerFold(s, settings),
    metric: { key: 'metric', label: 'Metric', value: s.metric.id, options: s.metrics.map((m) => ({ value: m.id, label: m.label })) },
    show: { key: 'show', label: 'Show', value: String(s.show), options: showChoices(s.featured) },
  }
}

// A select or the Task chips (D83): the key and the value every time, the default included, so a link says what was
// chosen (common.js:464-467). A value that is not among the control's options writes nothing.
export function selectPatch(s: SummaryScenario, key: SelectKey, value: string): Patch | undefined {
  const c = summaryControls(s, {})
  const control = key === 'task' ? c.task : key === 'scen' ? c.shape : key === 'metric' ? c.metric : key === 'show' ? c.show : c.compare.find((x) => x.key === key)
  return control?.options.some((o) => o.value === value) ? { [key]: value } : undefined
}

// A number field (D83; common.js:466): a value above zero, else the key goes and the default shows.
export function numberPatch(key: 'slo' | 'rack', value: number | null): Patch {
  return { [key]: value !== null && value > 0 ? value : null }
}

// The panel's title as drawn: numbers joined to their units (joinUnits), and the bound, its figure and its unit held
// together, so "≥ 20 tok/s" never breaks after "≥" (portal-orch's call for task 7: it did at 375 px). A no-break space
// after the mark; the figure and the unit are already joined by joinUnits' narrow one.
export function panelTitle(title: string): string {
  return joinUnits(title).replace(/([≥≤]) (?=\d)/g, '$1\u00A0')
}

// A ranked-bars row as the table draws it (D95), with what a screen reader says for the two cells whose marks and
// layout carry meaning (Codex #22): the multiple's mark in words ("at least 2.98×"), and each value with its side and
// count ("RNGD ×4: at least 1,912"), since both values sit in one cell under a key of colours.
export interface RankedBarRow {
  model: string
  notes: readonly string[]
  multiple: { shown: string; said: string }
  /** Below 1×: the muted colour (D95). */
  dimmed: boolean
  values: readonly [{ shown: string; said: string }, { shown: string; said: string }]
  bars: { rngd: number; gpu: number }
}

const MARK_SAID: Readonly<Record<string, string>> = { '≥': 'at least ', '≤': 'at most ' }

function valueSaid(name: string, x: { n: number; v: number | null; ge: boolean }): string {
  return `${name} ×${x.n}: ${x.v === null ? 'no value' : `${x.ge ? 'at least ' : ''}${formatNumber(x.v)}`}`
}

// The rows of the ranked bars, from the rows Show keeps; `gpuName` is the compared hardware's shared name.
export function rankedBarRows(rows: readonly RankedRow[], gpuName: string): RankedBarRow[] {
  return rows.map((r) => ({
    model: r.model,
    notes: r.notes.map((n) => n.text),
    multiple: {
      shown: r.multiple,
      said: r.ratio === null ? 'no multiple' : r.multiple.replace(/^[≥≤]/, (m) => MARK_SAID[m] ?? m),
    },
    dimmed: r.dimmed,
    values: [
      { shown: r.values.rngd, said: valueSaid('RNGD', r.rngd) },
      { shown: r.values.gpu, said: valueSaid(gpuName, r.gpu) },
    ],
    bars: r.bars,
  }))
}

// ---- the per-batch body (D96; slice 5 task 8) ------------------------------------------------------------------------

export interface PerBatchTile extends ModelTile {
  /** The picked tile: drawn selected, and said pressed (aria-pressed; Codex #23). */
  pressed: boolean
}
// The body for a metric with a per-batch reading: a tile per row Show keeps, the picked model, and its chart. One object,
// so the chart and the facts blob are given the same groups (Codex #7).
export interface PerBatchBody {
  tiles: readonly PerBatchTile[]
  pick: string
  bars: BatchBars
}

// None for an at-SLO metric, while the ranking is not worked out, or with no row shown.
export function perBatchBody(s: SummaryScenario, ranking: Ranking | undefined, loaded: ReadonlyMap<string, LoadedRun> | undefined): PerBatchBody | undefined {
  if (!s.metric.perBatch || !ranking || !loaded) return undefined
  const { items, pick } = modelTiles(ranking.rows, s.pick)
  const row = ranking.rows.find((r) => r.model === pick)
  if (pick === undefined || !row) return undefined
  return { tiles: items.map((t) => ({ ...t, pressed: t.model === pick })), pick, bars: batchBars(s, row, loaded) }
}

// A tile (D83): `pick` and the model every time, the picked one included; a model not among the tiles writes nothing.
export function pickPatch(body: PerBatchBody | undefined, model: string): Patch | undefined {
  return body?.tiles.some((t) => t.model === model) ? { pick: model } : undefined
}

// The per-batch line (Codex #5, #6; portal-orch's call: desktop first): every batch drawn, as its label reads, in a
// sentence under the chart, shown when the chart does not draw every label in full (thinned or cut short at a narrow
// width, or a chart of one batch, where the kit names the bars by their series).
export function batchLine(groups: readonly BatchGroup[]): string {
  return groups.length ? `Per batch: ${groups.map((g) => g.label).join('; ')}.` : ''
}

// Whether the chart drew every label in full: the label lines it drew, each with its x (a band's lines share it), joined
// band by band, are the labels in order. Read from the drawing, since the kit does not say which names it thinned or
// cut (ui-kit-gap, K13).
export function labelsInFull(drawn: readonly { x: string; text: string }[], labels: readonly string[]): boolean {
  const bands: string[][] = []
  let at: string | undefined
  for (const d of drawn) {
    if (d.x !== at || !bands.length) bands.push([])
    at = d.x
    bands[bands.length - 1]?.push(d.text)
  }
  const joined = bands.map((b) => b.join(' '))
  return joined.length === labels.length && joined.every((t, i) => t === labels[i])
}

// ---- the facts blob (D105) ------------------------------------------------------------------------------------------

export interface PageFacts {
  /** What the panel shows: run files on their way, one failed, no RNGD platform at the shape, or the result. */
  state: 'loading' | 'failed' | 'no-results' | 'ready'
  controls: SummaryControls
  words: Pick<PanelWords, 'title' | 'caption' | 'method' | 'empty'> | undefined
  /** Every model ranked, before Show; null until the ranking is worked out. */
  total: number | null
  /** The "more" button while Show hides rows: what it says and the Show it writes (D94). */
  more: { value: string; text: string } | null
  /** The per-batch body as the page draws it (task 8): the tiles, the picked model, its heading, the chart's series with
   *  their runs and every group it is given, and the per-batch line; null for an at-SLO metric or nothing to draw. */
  perBatch: {
    tiles: readonly PerBatchTile[]
    pick: string
    heading: BatchBars['heading']
    series: readonly { id: string; name: string; run: string }[]
    groups: readonly BatchGroup[]
    valueTitle: string
    categoryTitle: string
    empty: string | null
    line: string
  } | null
  /** The rows Show keeps: each side's run, count and unrounded value with its bound, the unrounded ratio, the bound,
   *  the multiple's text and both bar lengths. */
  rows: readonly {
    model: string
    rngd: { run: string; n: number; v: number | null; ge: boolean }
    gpu: { run: string; n: number; v: number | null; ge: boolean }
    ratio: number | null
    bound: string | null
    multiple: string
    /** Below 1×: drawn in the muted colour (D95). */
    dimmed: boolean
    bars: { rngd: number; gpu: number }
  }[]
}

export function pageFacts(
  s: SummaryScenario,
  settings: RawSettings,
  at: { state: 'loading' | 'failed' | 'ready'; ranking: Ranking | undefined; words: PanelWords | undefined; perBatch?: PerBatchBody | undefined },
): PageFacts {
  const state = s.noResults ? 'no-results' : at.state
  const ranking = state === 'ready' ? at.ranking : undefined
  const side = (x: { run: { id: string }; n: number; v: number | null; ge: boolean }) => ({ run: x.run.id, n: x.n, v: x.v, ge: x.ge })
  return {
    state,
    controls: summaryControls(s, settings),
    words: at.words && { title: at.words.title, caption: at.words.caption, method: at.words.method, empty: at.words.empty },
    total: ranking?.total ?? null,
    more: ranking?.more ?? null,
    perBatch: state === 'ready' && at.perBatch ? perBatchFacts(at.perBatch) : null,
    rows: (ranking?.rows ?? []).map((r) => ({
      model: r.model,
      rngd: side(r.rngd),
      gpu: side(r.gpu),
      ratio: r.ratio,
      bound: r.bound ?? null,
      multiple: r.multiple,
      dimmed: r.dimmed,
      bars: r.bars,
    })),
  }
}

function perBatchFacts(body: PerBatchBody): NonNullable<PageFacts['perBatch']> {
  const b = body.bars
  return {
    tiles: body.tiles,
    pick: body.pick,
    heading: b.heading,
    series: b.series.map((x) => ({ id: x.id, name: x.name, run: x.id === 'rngd' ? b.runs.rngd : b.runs.gpu })),
    groups: b.groups,
    valueTitle: b.valueTitle,
    categoryTitle: b.categoryTitle,
    empty: b.empty ?? null,
    line: batchLine(b.groups),
  }
}
