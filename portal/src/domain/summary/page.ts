// RNGD vs GPU's page model (slice 5 task 6): the controls as the page draws them, what each one writes, the server
// power card, and the facts blob the page writes for parity and the checks (D105). Pure: SummaryPage reads the store
// and the data hooks, works out the scenario (state.ts) and the ranking (rank.ts), and draws from these.
//
// The controls are the old page's (summary.js:43-51) with the shared names and labels (D87): Compare (RNGD, Compare
// with, Devices) and Scenario (Task, Shape, SLO, Rack power, server power) in the column; Metric on the result panel's
// bar (chart controls placement, option A; layout B2), and Show beside it (task 7).
import { batchLine } from '../batch-chart'
import type { NumberControl, SelectControl as SharedSelectControl } from '../controls'
import { formatNumber } from '../format'
import { shapeChoices } from '../run-method'
import { featuredLine, listChoices, listOf, rowChoices, showChoices } from '../show'
import { taskName } from '../scenario'
import { powerCard, type PowerCard } from '../server-power'
import type { PickTile } from '../tiles'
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
// SLO and Rack power: the shared number control (domain/controls.ts, slice 6 D146) over this page's two keys.
export type NumberKey = 'slo' | 'rack'
export interface SummaryControls {
  compare: readonly [SelectControl, SelectControl, SelectControl]
  task: SelectControl
  shape: SelectControl
  slo: NumberControl<NumberKey> | undefined
  rack: NumberControl<NumberKey> | undefined
  /** Server power (D99), always open (feedback round 1, F11): the shared card (server-power.ts) over the families in use. */
  power: PowerCard | undefined
  metric: SelectControl
  /** Models (F17), after Metric on the bar: Featured or All, as chips; only with a featured list. Writes `show`. */
  models: SelectControl | undefined
  /** Show (D94; F17), after Models: Top 10, 20, 50 or All models; drawn while Models is All, or alone with no featured
   *  list (showDrawn). Its value is the address's Show, `featured` included while it is not drawn. */
  show: SelectControl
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
    // The families in use as the scenario resolved them (state.ts): none, one or two (Codex #16 on the slice 6 plan).
    power: powerCard(s.powerFamilies, settings),
    metric: { key: 'metric', label: 'Metric', value: s.metric.id, options: s.metrics.map((m) => ({ value: m.id, label: m.label })) },
    models: s.featured.length ? { key: 'show', label: 'Models', value: listOf(s.show), options: listChoices() } : undefined,
    show: { key: 'show', label: 'Show', value: String(s.show), options: rowChoices() },
  }
}

// Whether the Show select is drawn (F17): not while Models is Featured.
export function showDrawn(c: Pick<SummaryControls, 'models'>): boolean {
  return c.models?.value !== 'featured'
}

// The panel's description while Models is Featured (F18): the featured models shown of every model ranked; none under
// Top N and All, before the ranking is worked out, and with nothing ranked.
export function featuredCount(s: SummaryScenario, ranking: Pick<Ranking, 'rows' | 'total'> | undefined): string | undefined {
  if (s.show !== 'featured' || !ranking || !ranking.total) return undefined
  return featuredLine(ranking.rows.length, ranking.total)
}

// A select or the Task chips (D83): the key and the value every time, the default included, so a link says what was
// chosen (common.js:464-467). A value that is not among the control's options writes nothing.
export function selectPatch(s: SummaryScenario, key: SelectKey, value: string): Patch | undefined {
  const c = summaryControls(s, {})
  // Show: the values Models and Show write together, the old select's (F17).
  const options = key === 'show' ? showChoices(s.featured) : (key === 'task' ? c.task : key === 'scen' ? c.shape : key === 'metric' ? c.metric : c.compare.find((x) => x.key === key))?.options
  return options?.some((o) => o.value === value) ? { [key]: value } : undefined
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
    // F28: drawn without the leading "·" each note's text starts with (rank.ts keeps it, word for word).
    notes: r.notes.map((n) => n.text.replace(/^· /, '')),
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

// The tiles as the shared ModelTiles draws them (slice 6 D146): the model is both the id a tile is picked and found by,
// and its title. Only the drawing takes this shape; the body, pickPatch and the facts blob keep the model (Codex #15 on
// the slice 6 plan: RNGD vs GPU's saved record stays as it is). F29: the line is the comparison and the multiple its own
// figure, with the row's dimmed flag (Codex #1); the body and the blob keep the whole line.
export function pickTiles(tiles: readonly PerBatchTile[]): PickTile[] {
  return tiles.map((t) => ({
    id: t.model,
    title: t.model,
    line: t.comparison,
    figure: t.figure === undefined ? undefined : { shown: t.figure, dimmed: t.dimmed },
    pressed: t.pressed,
  }))
}

// ---- the facts blob (D105) ------------------------------------------------------------------------------------------

export interface PageFacts {
  /** What the panel shows: run files on their way, one failed, no RNGD platform at the shape, or the result. */
  state: 'loading' | 'failed' | 'no-results' | 'ready'
  controls: SummaryControls
  words: Pick<PanelWords, 'title' | 'caption' | 'method' | 'empty'> | undefined
  /** Every model ranked, before Show; null until the ranking is worked out. */
  total: number | null
  /** The step button: "more" while Top N hides rows, or "Show all models" where Featured hides every ranked model (D94;
   *  F17): what it says and the Show it writes. */
  more: { value: string; text: string } | null
  /** The Featured line (F18), the panel's description while Models is Featured; null otherwise. */
  featured: string | null
  /** The per-batch body as the page draws it (task 8): the tiles, the picked model, its heading, the chart's series with
   *  their runs and every group it is given, and the per-batch line; null for an at-SLO metric or nothing to draw. */
  perBatch: {
    /** Each tile's model, whole line and pressed, as before F29 (Codex #1: the blob keeps its shape). */
    tiles: readonly { model: string; line: string; pressed: boolean }[]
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
    featured: featuredCount(s, ranking) ?? null,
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
    tiles: body.tiles.map((t) => ({ model: t.model, line: t.line, pressed: t.pressed })),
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
