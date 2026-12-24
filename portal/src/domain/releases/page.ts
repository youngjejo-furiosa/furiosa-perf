// The Releases page model (slice 6, plan task 5; D128-D130, D140, D145, D148): the controls as the page draws them, what
// each one writes, which body is drawn, and the facts blob the page writes for parity and the checks. Pure: the page
// (pages/releases/, task 6) reads the store and the data hooks, works out the scenario (state.ts), the grid (grid.ts),
// the arrows (arrows.ts), the per-batch body (batches.ts) and the words (words.ts), and draws from these.
//
// The controls are the old page's (releases.js:34-37) with the shared names and labels (D149 (11)). Drawn (layout plan,
// task 5): the band under the title holds Scenario and Compare (setup.ts); the card's bar holds Metric, the SLO, the view
// switch and server power, with rack power in its panel; the model search, the Featured or All switch, the count and what
// the rows are ranked by are over the result. A setting that does nothing isn't drawn: the SLO and the view switch are for
// the metrics with one value per run, server power for those that divide by it, and the ranking is no choice in the
// arrows view, which is always by Total (Codex #8 on the slice 6 plan).
import type { NumberControl, SelectControl } from '../controls'
import { listFacts, type ListFacts } from '../model-list'
import { batchLine } from '../batch-chart'
import { SLO_LABEL } from '../slo'
import { kwText, powerCard, powerControl, powerFigures, type PowerCard, type PowerControl } from '../server-power'
import { showChoices } from '../show'
import type { Patch, RawSettings } from '../../settings/types'
import type { Arrows } from './arrows'
import type { ReleasePerBatch, ReleaseListRow } from './batches'
import type { ReleaseGrid, ReleaseHead } from './grid'
import { releaseSetup, type ReleaseSetupGroup, type ReleaseSetupKey } from './setup'
import { RELEASE_SORTS, type ReleaseSort, type ReleasesScenario, type ReleaseView } from './state'
import type { ReleaseWords } from './words'

export type ReleasesKey = ReleaseSetupKey | 'metric' | 'sort' | 'show' | 'view'

export interface ReleasesControls {
  /** The band's selects: Scenario (Task, Shape) and Compare (Devices). */
  setup: readonly ReleaseSetupGroup[]
  slo: NumberControl<'slo'> | undefined
  rack: NumberControl<'rack'> | undefined
  power: PowerCard | undefined
  metric: SelectControl<'metric'>
  /** What the rows are ranked by; none in the arrows view, always ranked by Total, where the asked one stays in the address. */
  sort: SelectControl<'sort'> | undefined
  /** The switch beside the search: Featured or All (layout plan, task 3); only with a featured list (A9). */
  show: SelectControl<'show'> | undefined
  /** The view switch, for the metrics with one value per run (D140). */
  view: SelectControl<'view'> | undefined
}

export const VIEWS: readonly { value: ReleaseView; label: string }[] = [
  { value: 'table', label: 'Table' },
  { value: 'arrows', label: 'Arrows' },
]
/** What stands in place of the ranking's menu in the arrows view, which has one order. */
export const ARROWS_ORDER = 'Ranked by Total'

export function releasesControls(s: ReleasesScenario, settings: RawSettings): ReleasesControls {
  return {
    setup: releaseSetup(s),
    slo: s.metric.uses.slo ? { key: 'slo', label: SLO_LABEL, value: s.slo } : undefined,
    rack: s.metric.uses.rack ? { key: 'rack', label: 'Rack power', unit: 'kW', value: s.rackKw } : undefined,
    power: powerCard(s.powerFamilies, settings),
    metric: { key: 'metric', label: 'Metric', value: s.metric.id, options: s.metrics.map((m) => ({ value: m.id, label: m.label })) },
    sort: s.sort.fixed ? undefined : { key: 'sort', label: 'Ranked by', value: s.sort.shown, options: RELEASE_SORTS },
    show: s.featured.length ? { key: 'show', label: 'Models', value: s.show, options: showChoices(s.featured) } : undefined,
    view: s.view.offered ? { key: 'view', label: 'View', value: s.view.applied as ReleaseView, options: VIEWS } : undefined,
  }
}

// Server power on the bar: "RNGD 3 kW", with "rack 15 kW" on the rack metric, as on RNGD vs GPU's; one width for the rack
// and for any ordinary figure typed, which its place keeps where the metric doesn't use it.
export const POWER_ROOM = `RNGD ${kwText(3.25)}, rack ${kwText(13.5)}`
export function barPower(s: ReleasesScenario, settings: RawSettings): PowerControl | undefined {
  const full = powerControl(s.powerFamilies, s.metric.uses.rack, powerFigures(settings))
  if (!full) return undefined
  const face = [...full.fields.map((f) => `${f.name} ${kwText(f.kw)}`), ...(full.rack === undefined ? [] : [`rack ${kwText(full.rack)}`])].join(', ')
  return { ...full, face, widest: POWER_ROOM }
}

// A select, the ranking or a switch (D130): the key and the raw value every time, the one shown included, so a link says
// what was chosen. A value not among the control's options writes nothing, nor does a control that isn't drawn.
export function selectPatch(s: ReleasesScenario, key: ReleasesKey, value: string): Patch | undefined {
  const c = releasesControls(s, {})
  const control = key === 'task' || key === 'scen' || key === 'dev' ? c.setup.flatMap((g) => g.controls).find((x) => x.key === key) : c[key]
  return control?.options.some((o) => o.value === value) ? { [key]: value } : undefined
}

// A row of the list (D130): `pick` and the row's id, its key, every time; an id not among them writes nothing.
export function pickPatch(body: ReleasePerBatch | undefined, id: string): Patch | undefined {
  return body?.rows.some((t) => t.id === id) ? { pick: id } : undefined
}

/** Which body the panel draws: the table or the arrows for a metric with one value per run, else the list and its chart. */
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
  /** The first release to the last, and each flag with the releases that turned it on. */
  span: string
  flags: ReleaseGrid['flags']
  /** The order the rows follow, and the keys before and after Show and the search; null column where no column is sorted. */
  order: { sort: ReleaseSort; column: 'total' | null; before: readonly string[]; after: readonly string[] } | null
  /** Every row ranked, before Show and the search; null until the grid is worked out. */
  total: number | null
  /** The search and the line under it (model-list.ts); null until the grid is worked out. */
  list: ListFacts | null
  /** The models at a count that have no row, their layout having changed between releases, whatever is listed. */
  leftOut: ReleaseGrid['leftOut']
  /** Over the rows listed, and over every row (`all`). */
  counts: readonly { version: string; up: number; down: number; compared: number; tip: string; all: { up: number; down: number; compared: number } }[]
  /** The rows listed: per release the run, the unrounded value, its bound and text, and the step with the release it
   *  is against, its class, glyph, text and words; Total with its first and last release. */
  rows: readonly {
    key: string
    model: string
    n: number
    layout: string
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
  /** The per-batch body: each row of the list with its id and Total, the pick, the heading, the series with their runs, every
   *  batch's values, texts and multiple, the axis titles and the per-batch line; null for the table or the arrows. */
  perBatch: {
    rows: readonly ReleaseListRow[]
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
    span: grid?.span ?? '',
    flags: grid?.flags ?? [],
    order: grid ? { sort: grid.order.sort, column: grid.order.column ?? null, before: grid.ranked.map((r) => r.key), after: grid.rows.map((r) => r.key) } : null,
    total: grid ? grid.ranked.length : null,
    list: grid ? listFacts(s.q, grid.list) : null,
    leftOut: grid?.leftOut ?? [],
    counts: (grid?.counts ?? []).map(({ version, up, down, compared, tip, all }) => ({ version, up, down, compared, tip, all })),
    rows: (grid?.rows ?? []).map((r) => ({
      key: r.key,
      model: r.model,
      n: r.n,
      layout: r.layout,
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
    rows: p.rows,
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
