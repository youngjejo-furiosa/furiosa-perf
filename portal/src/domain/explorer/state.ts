// What Explorer shows, worked out from the address and the index: the task, model, shape, view, axes, metric and
// SLO, by the old Explorer's rules (explorer.js:238-260, common.js:15-20, 73-108). Pure: the page reads the store and
// the data hooks and passes them in.
import type { Featured, RunSummary, SiteIndex } from '../../data/types'
import { enumParam, positiveIntParam, textParam, type Param } from '../../settings/params'
import type { RawSettings } from '../../settings/types'
import { customMetric, readCustomY, type CustomY } from '../custom-y'
import { featuredFor } from '../featured'
import {
  AXES,
  DEFAULT_AXIS,
  DEFAULT_METRIC,
  DEFAULT_SLO,
  METRICS,
  explorerMetrics,
  findMetric,
  scaleOf,
  type AxisId,
  type MetricDef,
  type MetricId,
  type Scale,
} from '../metrics'
import { TASKS, pickShape, shapeOptions, type TaskId } from '../scenario'
import { generationRuns, latestRuns, poolingRuns } from '../versions'

// The three views of Compare (D16): vs RTX PRO 6000, Across releases, Pick runs…
export type ViewId = 'vs' | 'releases' | 'runs'
export const VIEWS: readonly ViewId[] = ['vs', 'releases', 'runs']
// The count shortcuts: Same count, Best per side, and counts picked by hand (D16, D21).
export type Shortcut = 'same' | 'best' | 'hand'
export const SHORTCUTS: readonly Shortcut[] = ['same', 'best', 'hand']

// What the address asks for, each key read through its Param: a value that cannot be read is absent, so the page
// falls back to its default without a message. Old keys this slice does not use stay in the address (D16).
export interface ExplorerAsked {
  task?: string
  model?: string
  scen?: string
  view?: ViewId
  counts?: Shortcut
  rn?: number
  gn?: number
  x?: AxisId
  y?: MetricId
  slo?: number
  table?: MetricId
  on?: string
  // Slice 4 (D52): the chart options, with the old keys and values (explorer.js:255-259, :328, :506-510). Each is read
  // only as one of the old page's values; anything else is absent, so the default shows.
  scale?: Scale
  yscale?: YScale
  rackview?: RackView
  overlay?: OverlayMode
  // Slice 3 (D34). `vs`: the run the multiple is read against, the old "× RNGD vs" pick. `newest`: "off" when the run
  // list shows older versions too; absent means on. `drawer`: the run the drawer shows. `b`: the selected batch.
  vs?: string
  newest?: 'off'
  drawer?: string
  b?: number
}

// The selected batch, `b`, the key Run details uses. Run details compares it with String(concurrency) exactly
// (run.js:61), so only a batch written as its own number is read: "08" or "8.0" selects nothing on either page.
export const batchParam: Param<number> = {
  read(raw) {
    const value = positiveIntParam.read(raw)
    return value !== undefined && String(value) === raw ? value : undefined
  },
  write: (value) => String(value),
}

const view = enumParam(VIEWS)
const counts = enumParam(SHORTCUTS)
const axis = enumParam(Object.keys(AXES) as AxisId[])
const metric = enumParam(METRICS.map((m) => m.id))
const newest = enumParam(['off'] as const)

// The chart options' values, as the old selects wrote them (explorer.js:506-510). The first of each is the default.
export type YScale = 'linear' | 'log'
export type RackView = 'hide' | 'show'
// The text-only run of an Image + text run (explorer.js:328): at the same total length (text + image tokens), at the
// same text length, or none.
export type OverlayMode = 'total' | 'text' | 'off'
export const YSCALES: readonly YScale[] = ['linear', 'log']
export const RACKVIEWS: readonly RackView[] = ['hide', 'show']
export const SCALES: readonly Scale[] = ['measured', '8card']
export const OVERLAYS: readonly OverlayMode[] = ['total', 'text', 'off']
const yscaleParam = enumParam(YSCALES)
const rackviewParam = enumParam(RACKVIEWS)
const scaleParam = enumParam(SCALES)
const overlayParam = enumParam(OVERLAYS)

// The SLO as the old router reads it: any number above zero, Infinity included (common.js:303, explorer.js:260).
function sloParam(raw: string | undefined): number | undefined {
  const v = Number(raw)
  return raw !== undefined && v > 0 ? v : undefined
}

export function readExplorer(settings: RawSettings): ExplorerAsked {
  const at = (key: string) => (Object.hasOwn(settings, key) ? settings[key] : undefined)
  const asked: ExplorerAsked = {
    task: textParam.read(at('task')),
    model: textParam.read(at('model')),
    scen: textParam.read(at('scen')),
    view: view.read(at('view')),
    counts: counts.read(at('counts')),
    rn: positiveIntParam.read(at('rn')),
    gn: positiveIntParam.read(at('gn')),
    x: axis.read(at('x')),
    y: metric.read(at('y')),
    slo: sloParam(at('slo')),
    table: metric.read(at('table')),
    on: textParam.read(at('on')),
    scale: scaleParam.read(at('scale')),
    yscale: yscaleParam.read(at('yscale')),
    rackview: rackviewParam.read(at('rackview')),
    overlay: overlayParam.read(at('overlay')),
    vs: textParam.read(at('vs')),
    newest: newest.read(at('newest')),
    drawer: textParam.read(at('drawer')),
    b: batchParam.read(at('b')),
  }
  return Object.fromEntries(Object.entries(asked).filter(([, v]) => v !== undefined)) as ExplorerAsked
}

export interface ModelChoice {
  value: string
  label: string
  featured: boolean
}

// A model's family: the leading letters of its name (gemma, Qwen, Llama…), compared without case.
const familyOf = (model: string) => (/^[A-Za-z]*/.exec(model)?.[0] ?? '').toLowerCase()
const byName = (a: string, b: string) => a.localeCompare(b)

// The model list (D28): the featured models first, in the featured list's order; then the rest family by family,
// families and models in name order. No headings until the kit has them (K9).
export function modelOrder(models: readonly string[], featured: readonly string[]): ModelChoice[] {
  const present = new Set(models)
  const first = [...new Set(featured)].filter((m) => present.has(m))
  const picked = new Set(first)
  const rest = models
    .filter((m) => !picked.has(m))
    .sort((a, b) => byName(familyOf(a), familyOf(b)) || byName(a, b))
  return [
    ...first.map((value) => ({ value, label: value, featured: true })),
    ...rest.map((value) => ({ value, label: value, featured: false })),
  ]
}

// The featured models of an RNGD version: featured.ts's featuredFor (lifted there in slice 5 task 2). Explorer asks
// with no version (explorer.js:248), so it reads the "default" list.

export interface ExplorerScenario {
  /** The tasks that have runs, in the fixed order; empty when the site has none (Codex 13). */
  tasks: readonly TaskId[]
  /** The task shown; undefined when no task has runs (the old page: "No fixed-length generation results."). */
  task: TaskId | undefined
  models: readonly ModelChoice[]
  model: string | undefined
  shapes: readonly string[]
  shape: string | undefined
  view: ViewId
  x: AxisId
  y: MetricDef
  tableMetric: MetricDef
  /** The Batches metric follows Y: no metric picked for it. */
  tableFollows: boolean
  slo: number
  /**
   * The scale every metric is read at (D56): per 8-card server only when the address asks for it and Y is Output TPS,
   * Total TPS or Power (scaleOf, explorer.js:257-258); as measured otherwise.
   */
  scale: Scale
  /** The Y axis: log when the address asks for it (D57). */
  yScale: YScale
  /** The rack capacity chart is on (rackview=show, explorer.js:259). */
  rack: boolean
  /** The text-only run drawn beside each Image + text run (D68); 'off' for any other task. */
  overlay: OverlayMode
  /**
   * What the address asks of each chart option, applied or not (Codex 7): an option that does not apply still shows
   * its value, and works again once it applies. The defaults where the address asks nothing.
   */
  asked: { yscale: YScale; scale: Scale; rackview: RackView; overlay: OverlayMode }
  /**
   * Whether the address names the model and the shape shown. One it does not name is the page's default, so it may
   * change with another choice; picking it writes it (the user's rule, 23 Dec: a reader's pick always wins).
   */
  named: { model: boolean; shape: boolean }
  /**
   * Custom Y (D63-D65; slice 4 task 7): the formula, its name and its parameters, while Y is custom; then `y` is its
   * metric (customMetric). Undefined for any other Y.
   */
  custom: CustomY | undefined
  /**
   * The metrics the page lists where it lists them all (Codex 6): Batches' chips and "More", "copy all metrics" and the
   * drawer's numbers. The custom metric is last, under its name, only while Y is custom (explorerMetrics).
   */
  metrics: readonly MetricDef[]
  /** This model's runs in the default comparison pool: baseline, no server option changed, newest of each (D19). */
  runs: readonly RunSummary[]
  /** This model's runs with server options changed: in the shape list and the old ticks, never drawn by default. */
  variants: readonly RunSummary[]
}

const GENERATION: ReadonlySet<TaskId> = new Set(['text', 'image-text'])

// The tasks Explorer offers: those with runs in either pool, in the fixed order (explorer.js:238-242; embed.js:27-28).
// Embedding and Rerank's view resolves its task from the same list (pooling/state.ts).
export function explorerTasks(index: SiteIndex): TaskId[] {
  const gen = generationRuns(index)
  const pool = poolingRuns(index)
  return TASKS.map((t) => t.id).filter((t) => gen.some((r) => r.task === t) || pool.some((r) => r.task === t))
}
export const isPoolingTask = (task: TaskId | undefined): task is 'embedding' | 'rerank' => task === 'embedding' || task === 'rerank'

// `settings` is the address as read (the store's route): the custom formula, its name and its parameters are read from
// it while Y is custom (D63). An address with none gives the old defaults.
export function resolveScenario(index: SiteIndex, featured: Featured, asked: ExplorerAsked, settings: RawSettings = {}): ExplorerScenario {
  const gen = generationRuns(index)
  const pool = poolingRuns(index)
  const tasks = explorerTasks(index)
  const task = tasks.find((t) => t === asked.task) ?? tasks[0]

  let models: ModelChoice[] = []
  let model: string | undefined
  let runs: RunSummary[] = []
  let variants: RunSummary[] = []
  let shapes: string[] = []
  let shape: string | undefined
  if (task !== undefined && GENERATION.has(task)) {
    // A link to exact runs (Codex 2): Pick runs… asked for by name, with its ticks. The runs it pins are looked up in
    // the whole index (D43), and they decide the model and shape before the live view's defaults do: a model whose
    // runs have all left the pool stays the model when a pinned run is of it, and a shape only a pinned run measured
    // (since measured again without it) stays offered. Old links (no view) and the named views keep the live rules.
    const ids = asked.view === 'runs' && asked.on ? new Set(asked.on.split('~')) : new Set<string>()
    const pinned = index.runs.filter((r) => ids.has(r.id) && r.kind === 'baseline' && r.task === task)
    const live = gen.filter((r) => r.task === task).map((r) => r.model)
    const kept = pinned.some((r) => r.model === asked.model) ? [asked.model as string] : []
    const names = [...new Set([...live, ...kept])].sort(byName)
    // The first featured model measured, else the first by name (explorer.js:248).
    const choice = featuredFor(featured, null)
    model = names.includes(asked.model ?? '') ? asked.model : (choice.find((m) => names.includes(m)) ?? names[0])
    models = modelOrder(names, choice)
    runs = gen.filter((r) => r.task === task && r.model === model)
    // The old page lists this model's runs with server options changed too, so their shapes are offered and their
    // ticks count (explorer.js:249-253); the default view never draws them (D19, Codex 12).
    variants = latestRuns(
      index.runs.filter((r) => r.kind === 'baseline' && r.variant && r.task === task && r.model === model),
    )
    shapes = shapeOptions([...runs, ...variants, ...pinned.filter((r) => r.model === model)])
    shape = pickShape(asked.scen, shapes)
  } else if (task !== undefined) {
    // Embedding and Rerank (embed.js:53-54): the models by name, the first by default, no featured list. Their
    // request and length are read from the run files; slice 8 resolves them.
    const names = [...new Set(pool.filter((r) => r.task === task).map((r) => r.model))].sort(byName)
    model = names.includes(asked.model ?? '') ? asked.model : names[0]
    models = modelOrder(names, [])
    runs = pool.filter((r) => r.task === task && r.model === model)
  }

  // D18 with Codex 12: an old link's ticks open "Pick runs…" when one names a run the old page lists for this model
  // at this shape, the same check the old page makes before it applies ticks (explorer.js:301-302). A tick of a
  // stale id, another model or another shape leaves the default view, as the old page then drew its defaults.
  const listed = shape === undefined ? [] : [...runs, ...variants].filter((r) => (r.shapes || []).includes(shape))
  const ticks = (asked.on ?? '').split('~')
  const ticked = listed.some((r) => ticks.includes(r.id))

  // Y and the Batches metric come from the page's list of metrics (Codex 6): while Y is custom, the custom metric of the
  // address's formula is in it, last, under its name (slice 4 task 7); a table=custom left in the address while Y is
  // another metric is in no list, so the table follows Y, as the old page's tiles did (explorer.js:413-414).
  const custom = asked.y === 'custom' ? readCustomY(settings) : undefined
  const metrics = explorerMetrics(custom && customMetric(custom))
  const y = metrics.find((m) => m.id === asked.y) ?? (findMetric(DEFAULT_METRIC) as MetricDef)
  const picked = metrics.find((m) => m.id === asked.table)
  return {
    tasks,
    task,
    models,
    model,
    shapes,
    shape,
    view: asked.view ?? (ticked ? 'runs' : 'vs'),
    x: asked.x ?? DEFAULT_AXIS,
    y,
    // The Batches metric follows Y until one is picked (explorer.js:411-414).
    tableMetric: picked ?? y,
    tableFollows: picked === undefined,
    slo: asked.slo ?? DEFAULT_SLO,
    scale: scaleOf(y.id, asked.scale),
    yScale: asked.yscale ?? 'linear',
    rack: asked.rackview === 'show',
    overlay: task === 'image-text' ? (asked.overlay ?? 'total') : 'off',
    asked: { yscale: asked.yscale ?? 'linear', scale: asked.scale ?? 'measured', rackview: asked.rackview ?? 'hide', overlay: asked.overlay ?? 'total' },
    named: { model: model !== undefined && model === asked.model, shape: shape !== undefined && shape === asked.scen },
    custom,
    metrics,
    runs,
    variants,
  }
}
