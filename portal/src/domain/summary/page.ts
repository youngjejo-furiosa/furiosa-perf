// RNGD vs GPU's page model (slice 5 task 6): the controls as the page draws them, what each one writes, the server
// power card, and the facts blob the page writes for parity and the checks (D105). Pure: SummaryPage reads the store
// and the data hooks, works out the scenario (state.ts) and the ranking (rank.ts), and draws from these.
//
// The controls are the old page's (summary.js:43-51) with the shared names and labels (D87). Drawn (layout plan, task 4):
// the band under the title holds Scenario and Compare, the GPU split into its hardware and version (setup.ts); the card's
// bar holds Metric, the SLO and server power; the model search and the Featured or All switch are over the result.
//
// A setting that does nothing isn't drawn. The SLO is used by the metrics read at it, and by "Best per side", which
// picks each side's count by TPS per kW at the SLO whatever the metric. Server power is drawn only where the metric
// divides by it: under "Best per side" it scales every count of a side alike, so it can't change which one is best
// (Codex on the plan, #3). Rack power sits in server power's panel, for the metric per rack.
import { batchLine } from '../batch-chart'
import type { NumberControl, SelectControl as SharedSelectControl } from '../controls'
import { formatNumber } from '../format'
import { listFacts, type ListFacts } from '../model-list'
import { shapeChoices, shapeControlLabel } from '../run-method'
import { showChoices } from '../show'
import { taskName } from '../scenario'
import { SLO_LABEL } from '../slo'
import { family, hardwareLabel } from '../platforms'
import { kwText, powerCard, powerControl, powerFigures, type PowerCard, type PowerControl } from '../server-power'
import type { Patch, RawSettings } from '../../settings/types'
import type { LoadedRun } from '../../data/types'
import { batchBars, modelTiles, type BatchBars, type BatchGroup, type ModelTile } from './batches'
import type { Ranking, RankedRow } from './rank'
import { pairSentence } from './sending'
import { gpuPatch, setupGroups, type SetupGroup, type SetupKey } from './setup'
import type { SummaryScenario } from './state'
import { chartNotes, type PanelWords } from './words'

export type SelectKey = SetupKey | 'gpu' | 'metric' | 'show'

// The shared select control (domain/controls.ts, slice 7 D122) over this page's keys. The value shown is '' where there
// is nothing to choose (no RNGD platform at the shape).
export type SelectControl = SharedSelectControl<SelectKey>
// SLO and Rack power: the shared number control (domain/controls.ts, slice 6 D146) over this page's two keys.
export type NumberKey = 'slo' | 'rack'
export interface SummaryControls {
  /** The three keys compared, as the address holds them. */
  compare: readonly [SelectControl, SelectControl, SelectControl]
  /** The band's selects, as drawn. */
  setup: readonly SetupGroup[]
  task: SelectControl
  shape: SelectControl
  slo: NumberControl<NumberKey> | undefined
  rack: NumberControl<NumberKey> | undefined
  /** Server power (D99), always open (feedback round 1, F11): the shared card (server-power.ts) over the families in use. */
  power: PowerCard | undefined
  metric: SelectControl
  /** The switch beside the search: Featured or All (layout plan, task 3); only with a featured list (A9). */
  show: SelectControl | undefined
}

export function summaryControls(s: SummaryScenario, settings: RawSettings): SummaryControls {
  const task = s.task ?? ''
  return {
    compare: [
      { key: 'rngd', label: 'RNGD', value: s.rngd ?? '', options: s.rngdChoices },
      { key: 'gpu', label: 'Compare with', value: s.gpu ?? '', options: s.gpuChoices },
      { key: 'dev', label: 'Devices', value: s.dev.shown, options: s.devChoices },
    ],
    setup: setupGroups(s),
    task: { key: 'task', label: 'Task', value: task, options: s.tasks.map((t) => ({ value: t, label: taskName(t) })) },
    // The shared shape picker's label, with the old select's kind of shape (summary.js:45, shapeSelect).
    shape: {
      key: 'scen',
      label: shapeControlLabel(task),
      value: s.shape ?? '',
      options: shapeChoices(s.shapes, task).map((c) => ({ value: c.key, label: c.label })),
    },
    slo: s.metric.uses.slo || s.dev.applied === 'best' ? { key: 'slo', label: SLO_LABEL, value: s.slo } : undefined,
    rack: s.metric.uses.rack ? { key: 'rack', label: 'Rack power', unit: 'kW', value: s.rackKw } : undefined,
    // The families in use as the scenario resolved them (state.ts): none, one or two (Codex #16 on the slice 6 plan).
    power: powerCard(s.powerFamilies, settings),
    metric: { key: 'metric', label: 'Metric', value: s.metric.id, options: s.metrics.map((m) => ({ value: m.id, label: m.label })) },
    show: s.featured.length ? { key: 'show', label: 'Models', value: s.show, options: showChoices(s.featured) } : undefined,
  }
}

// Server power on the bar: "RNGD 3 kW, GPU 6.5 kW, rack 15 kW". The GPU is named on the band beside it, so the button
// says "GPU"; its spoken name and its panel's field give the hardware's name, by the data's own word for it and not its
// power family's (Codex on the plan, #17: an RTX 4090 takes the RTX PRO 6000's figure). One width, for the rack and for any
// ordinary figure a reader types, as wide as these are (Codex on layout task 4, U4), which the button keeps where it isn't
// drawn (U1). Longer ones end in an ellipsis: any wider, and the bar takes a second row in a window of 1280 whose scroll
// bar takes 15 px.
export const POWER_ROOM = [['RNGD', 3.25], ['GPU', 10.25], ['rack', 13.5]].map(([name, kw]) => `${name} ${kwText(Number(kw))}`).join(', ')
export function barPower(s: SummaryScenario, settings: RawSettings): PowerControl | undefined {
  const figures = powerFigures(settings)
  const own = family(s.gpuHardware ?? '')
  const named = (name: string) => ({ ...figures, server: figures.server.map((f) => (f.family === own ? { ...f, name } : f)) })
  const full = powerControl(s.powerFamilies, s.metric.uses.rack, named(hardwareLabel(s.gpuHardware ?? '')))
  if (!full) return undefined
  const short = full.fields.map((f) => `${f.family === 'rngd' ? 'RNGD' : 'GPU'} ${kwText(f.kw)}`)
  return { ...full, face: [...short, ...(full.rack === undefined ? [] : [`rack ${kwText(full.rack)}`])].join(', '), widest: POWER_ROOM }
}

// A select or the Task chips (D83): the key and the value every time, the default included, so a link says what was
// chosen (common.js:464-467). A value that is not among the control's options writes nothing.
export function selectPatch(s: SummaryScenario, key: SelectKey, value: string): Patch | undefined {
  if (key === 'hw' || key === 'ver') return gpuPatch(s, key, value)
  const c = summaryControls(s, {})
  const options = (key === 'task' ? c.task : key === 'scen' ? c.shape : key === 'metric' ? c.metric : key === 'show' ? c.show : c.compare.find((x) => x.key === key))?.options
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

// The rows of the ranked bars, from the rows listed; `gpuName` is the compared hardware's shared name.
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
// A row of the list beside the chart, as it is drawn.
export interface PickerRow {
  id: string
  model: string
  figure: { shown: string; dimmed: boolean } | undefined
  said: string
}
// The body for a metric with a per-batch reading: a tile per row listed, the picked model, and its chart. One object,
// so the chart and the facts blob are given the same groups (Codex #7).
export interface PerBatchBody {
  tiles: readonly PerBatchTile[]
  pick: string
  bars: BatchBars
  /** The lines over the scenario sentence: the count the GPU lacks, how two runs were sent differently, and why there is no
   *  multiple where that doesn't say it; each only where it applies. */
  notes: { missing: string | undefined; sent: string | undefined; none: string | undefined }
}

// None for an at-SLO metric, while the ranking is not worked out, or with no row shown.
export function perBatchBody(s: SummaryScenario, ranking: Ranking | undefined, loaded: ReadonlyMap<string, LoadedRun> | undefined): PerBatchBody | undefined {
  if (!s.metric.perBatch || !ranking || !loaded) return undefined
  const { items, pick } = modelTiles(ranking.rows, s.pick)
  const row = ranking.rows.find((r) => r.model === pick)
  if (pick === undefined || !row) return undefined
  const sent = row.mix && pairSentence(row, row.mix, s.metric.higher)
  return { tiles: items.map((t) => ({ ...t, pressed: t.model === pick })), pick, bars: batchBars(s, row, loaded), notes: { ...chartNotes(s, row, sent), sent } }
}

// A tile (D83): `pick` and the model every time, the picked one included; a model not among the tiles writes nothing.
export function pickPatch(body: PerBatchBody | undefined, model: string): Patch | undefined {
  return body?.tiles.some((t) => t.model === model) ? { pick: model } : undefined
}

// The rows of the list beside the chart (blocks/model-picker.tsx): the model is the id too. A row's spoken name parts the
// model from its multiple, and says where there is none.
export function pickerRows(tiles: readonly PerBatchTile[]): PickerRow[] {
  return tiles.map((t) => ({
    id: t.model,
    model: t.model,
    figure: t.figure === undefined ? undefined : { shown: t.figure, dimmed: t.dimmed },
    said: `${t.model}: ${t.figure ?? 'no multiple'}`,
  }))
}

// ---- the facts blob (D105) ------------------------------------------------------------------------------------------

export interface PageFacts {
  /** What the panel shows: run files on their way, one failed, no RNGD platform at the shape, or the result. */
  state: 'loading' | 'failed' | 'no-results' | 'ready'
  controls: SummaryControls
  words: Pick<PanelWords, 'title' | 'caption' | 'method' | 'empty'> | undefined
  /** Every model with a value on both sides, before Show and the search; null until the ranking is worked out. */
  total: number | null
  /** The search and the line under it (model-list.ts): the text asked, the count, the button that goes to All, and why
   *  nothing is listed; null until the ranking is worked out. */
  list: ListFacts | null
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
    notes: PerBatchBody['notes']
  } | null
  /** The rows listed: each side's run, count and unrounded value with its bound, the unrounded ratio, the bound,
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
    list: ranking ? listFacts(s.q, ranking.list) : null,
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
    notes: body.notes,
  }
}
