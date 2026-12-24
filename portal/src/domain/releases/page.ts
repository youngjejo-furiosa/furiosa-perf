// The Releases page model (slice 6, plan task 5; D128-D130, D140, D145, D148): the controls as the page draws them, what
// each one writes, which body is drawn, and the facts blob the page writes for parity and the checks. Pure: the page
// (pages/releases/, task 6) reads the store and the data hooks, works out the scenario (state.ts), the grid (grid.ts),
// the arrows (arrows.ts), the per-batch body (batches.ts) and the words (words.ts), and draws from these.
//
// The controls are the old page's (releases.js:34-37) with the shared names and labels (D149 (11)): RNGD (Devices) and
// Scenario (Task, Shape, SLO, Rack power, the server power card) in the column; Metric and Sort by on the result panel's
// bar, and the view switch at its end (D128, D140); the model search and the Featured or All switch above the result
// (layout plan, task 3).
import type { NumberControl, SelectControl } from '../controls'
import { listFacts, type ListFacts } from '../model-list'
import { batchLine } from '../batch-chart'
import { shapeChoices, shapeControlLabel } from '../run-method'
import { taskName } from '../scenario'
import { SLO_LABEL } from '../slo'
import { powerCard, type PowerCard } from '../server-power'
import { showChoices } from '../show'
import type { Patch, RawSettings } from '../../settings/types'
import type { Arrows } from './arrows'
import type { ReleasePerBatch, ReleaseTile } from './batches'
import type { ReleaseGrid, ReleaseHead } from './grid'
import { RELEASE_SORTS, type ReleaseSort, type ReleasesScenario, type ReleaseView } from './state'
import type { ReleaseWords } from './words'

export type ReleasesKey = 'dev' | 'task' | 'scen' | 'metric' | 'sort' | 'show' | 'view'

export interface ReleasesControls {
  /** The RNGD card: Devices alone (D128). */
  dev: SelectControl<'dev'>
  /** Scenario: Task (chips), Shape, SLO and Rack power where the metric uses them, and the server power card (always open, F11). */
  task: SelectControl<'task'>
  shape: SelectControl<'scen'>
  slo: NumberControl<'slo'> | undefined
  rack: NumberControl<'rack'> | undefined
  power: PowerCard | undefined
  /** The bar: Metric, Sort by, Models (with a featured list), Show (while Models is All; F17). */
  metric: SelectControl<'metric'>
  /** Fixed to Total in the arrows view, with the reason (plan review Codex #8); the asked sort stays in the address. */
  sort: SelectControl<'sort'> & { fixed: string | undefined }
  /** The switch beside the search: Featured or All (layout plan, task 3); only with a featured list (A9). */
  show: SelectControl<'show'> | undefined
  /** The view switch at the bar's end, for the metrics with one value per run (D140). */
  view: SelectControl<'view'> | undefined
}

const VIEWS: readonly { value: ReleaseView; label: string }[] = [
  { value: 'table', label: 'Table' },
  { value: 'arrows', label: 'Arrows' },
]
export const SORT_FIXED = 'The arrows are always ordered by Total.'

export function releasesControls(s: ReleasesScenario, settings: RawSettings): ReleasesControls {
  const task = s.task ?? ''
  return {
    dev: {
      key: 'dev',
      label: 'Devices',
      value: s.dev.shown,
      options: [{ value: 'all', label: 'All device counts' }, ...s.devs.map((n) => ({ value: String(n), label: `RNGD ×${n}` }))],
    },
    task: { key: 'task', label: 'Task', value: task, options: s.tasks.map((t) => ({ value: t, label: taskName(t) })) },
    // The shared shape picker's label (D149 (11)); a generation task's shapes are always ISL / OSL.
    shape: { key: 'scen', label: shapeControlLabel(task), value: s.shape ?? '', options: shapeChoices(s.shapes, task).map((c) => ({ value: c.key, label: c.label })) },
    slo: s.metric.uses.slo ? { key: 'slo', label: SLO_LABEL, value: s.slo } : undefined,
    rack: s.metric.uses.rack ? { key: 'rack', label: 'Rack power', unit: 'kW', value: s.rackKw } : undefined,
    power: powerCard(s.powerFamilies, settings),
    metric: { key: 'metric', label: 'Metric', value: s.metric.id, options: s.metrics.map((m) => ({ value: m.id, label: m.label })) },
    sort: { key: 'sort', label: 'Sort by', value: s.sort.fixed ? s.sort.applied : s.sort.shown, options: RELEASE_SORTS, fixed: s.sort.fixed ? SORT_FIXED : undefined },
    show: s.featured.length ? { key: 'show', label: 'Models', value: s.show, options: showChoices(s.featured) } : undefined,
    view: s.view.offered ? { key: 'view', label: 'View', value: s.view.applied as ReleaseView, options: VIEWS } : undefined,
  }
}

// A select, the Task chips or the view switch (D130): the key and the raw value every time, the default included, so
// a link says what was chosen. A value not among the control's options writes nothing; nor does Sort by while the
// arrows view fixes it, nor a switch that is not offered.
export function selectPatch(s: ReleasesScenario, key: ReleasesKey, value: string): Patch | undefined {
  const c = releasesControls(s, {})
  const options = (key === 'scen' ? c.shape : c[key])?.options
  if (!options || (key === 'sort' && c.sort.fixed)) return undefined
  return options.some((o) => o.value === value) ? { [key]: value } : undefined
}

// A tile (D130): `pick` and the tile's id, `model|n`, every time; an id not among the tiles writes nothing.
export function pickPatch(body: ReleasePerBatch | undefined, id: string): Patch | undefined {
  return body?.tiles.some((t) => t.id === id) ? { pick: id } : undefined
}

/** Which body the panel draws: the table or the arrows for a metric with one value per run, else the tiles and chart. */
export function releaseBody(s: ReleasesScenario): 'table' | 'arrows' | 'per-batch' {
  return s.metric.perBatch ? 'per-batch' : (s.view.applied ?? 'table')
}

// ---- the facts blob (D148) ------------------------------------------------------------------------------------------

export interface ReleasesFacts {
  /** What the panel shows: run files on their way, one failed, no shape at the count, or the result (D145). */
  state: 'loading' | 'failed' | 'no-results' | 'ready'
  body: 'table' | 'arrows' | 'per-batch'
  view: ReleasesScenario['view']
  controls: ReleasesControls
  words: ReleaseWords | undefined
  heads: readonly ReleaseHead[]
  /** The order the rows follow, and the keys before and after Show and the search; null column where no column is sorted. */
  order: { sort: ReleaseSort; column: 'total' | null; before: readonly string[]; after: readonly string[] } | null
  /** Every row ranked, before Show and the search; null until the grid is worked out. */
  total: number | null
  /** The search and the line under it (model-list.ts); null until the grid is worked out. */
  list: ListFacts | null
  /** Over the rows listed, and over every row (`all`). */
  counts: readonly { version: string; up: number; down: number; compared: number; all: { up: number; down: number; compared: number } }[]
  /** The rows listed: per release the run, the unrounded value, its bound and text, and the step with the release it
   *  is against, its class, glyph, text and words; Total with its first and last release. */
  rows: readonly {
    key: string
    model: string
    n: number
    said: string
    cells: readonly {
      version: string
      run: string
      v: number
      ge: boolean
      text: string
      step: { k: number; previous: string; change: string; glyph: string; text: string; said: string } | null
    }[]
    total: { k: number; change: string; glyph: string; text: string; said: string; first: string; last: string; span: string }
  }[]
  /** The arrows view's places (arrows.ts), as given to the renderer; null in any other view. */
  arrows: { axis: Arrows['axis']; rows: Arrows['rows'] } | null
  /** The per-batch body: each tile with its id and Total, the pick, the heading, the series with their runs, every
   *  batch's values, texts and multiple, the axis titles and the per-batch line; null for the table or the arrows. */
  perBatch: {
    tiles: readonly ReleaseTile[]
    pick: string
    heading: { model: string; comparison: string }
    series: readonly { id: string; name: string; shortName: string; brand: boolean; run: string }[]
    groups: readonly { conc: number; label: string; values: readonly (number | null)[]; texts: readonly (string | null)[]; ratio: number | null; multiple: string | null; said: string }[]
    valueTitle: string
    categoryTitle: string
    empty: string | null
    line: string
  } | null
}

export function pageFacts(
  s: ReleasesScenario,
  settings: RawSettings,
  at: { state: 'loading' | 'failed' | 'ready'; grid?: ReleaseGrid; arrows?: Arrows; perBatch?: ReleasePerBatch; words?: ReleaseWords },
): ReleasesFacts {
  const state = s.noResults ? 'no-results' : at.state
  const body = releaseBody(s)
  // A result is never drawn under controls it was not worked out for: only a ready page carries one (D145).
  const grid = state === 'ready' ? at.grid : undefined
  return {
    state,
    body,
    view: s.view,
    controls: releasesControls(s, settings),
    words: at.words,
    heads: grid?.heads ?? [],
    order: grid ? { sort: grid.order.sort, column: grid.order.column ?? null, before: grid.ranked.map((r) => r.key), after: grid.rows.map((r) => r.key) } : null,
    total: grid ? grid.ranked.length : null,
    list: grid ? listFacts(s.q, grid.list) : null,
    counts: (grid?.counts ?? []).map(({ version, up, down, compared, all }) => ({ version, up, down, compared, all })),
    rows: (grid?.rows ?? []).map((r) => ({
      key: r.key,
      model: r.model,
      n: r.n,
      said: r.said,
      cells: [...r.cells.values()].map((c) => ({
        version: c.version,
        run: c.run,
        v: c.v,
        ge: c.ge,
        text: c.text,
        step: c.step ? { k: c.step.k, previous: c.step.previous, change: c.step.change, glyph: c.step.glyph, text: c.step.text, said: c.step.said } : null,
      })),
      total: { k: r.total.k, change: r.total.change, glyph: r.total.glyph, text: r.total.text, said: r.total.said, first: r.total.first, last: r.total.last, span: r.total.span },
    })),
    arrows: grid && body === 'arrows' && at.arrows ? { axis: at.arrows.axis, rows: at.arrows.rows } : null,
    perBatch: grid && body === 'per-batch' && at.perBatch ? perBatchFacts(at.perBatch) : null,
  }
}

function perBatchFacts(p: ReleasePerBatch): NonNullable<ReleasesFacts['perBatch']> {
  const b = p.bars
  return {
    tiles: p.tiles,
    pick: p.pick,
    heading: b.heading,
    series: b.series.map((x, i) => ({ id: x.id, name: x.name, shortName: x.shortName ?? x.name, brand: x.brand === true, run: b.runs[i] as string })),
    groups: b.groups.map((g) => ({ conc: g.conc, label: g.label, values: g.values, texts: g.texts, ratio: g.ratio, multiple: g.multiple ?? null, said: g.said })),
    valueTitle: b.valueTitle,
    categoryTitle: b.categoryTitle,
    empty: b.empty ?? null,
    line: batchLine(b.groups),
  }
}
