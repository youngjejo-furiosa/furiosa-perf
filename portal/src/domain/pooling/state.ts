// Embedding and Rerank's view in Explorer (slice 8, D152-D155): what the address asks, and what is shown, worked out
// from the address and the index by the old view's rules (embed.js:53-82) with the decisions' changes. Pure: the page
// reads the store and the data hooks and passes them in.
//
// - The keys are the old ones with raw values, read per task (D152): `task`, `model`, `batch`, `len`, `on`, `view`, `y`,
//   `eslo`, `table`, and Explorer's `newest`, `drawer`, `b`. `x`, `slo` and the power keys are never read or written
//   here: their values stay in the address for Text.
// - The requests and lengths come from the index (each run's shapes, `<isl>/0#<request>`, which name every point the
//   run recorded), so the column is drawn before any run file is in. The old view read the same from the points.
// - The run list (D154): the model's runs (poolingRuns), plus an older measurement an exact link names; ticked by
//   default every run at the newest version measured on its own hardware, all counts (embed.js:71, 82).
import type { LoadedRun, RunSummary, SiteIndex } from '../../data/types'
import { parseShape } from '../../data/shapes'
import { enumParam, positiveNumberParam, textParam } from '../../settings/params'
import type { HistoryMode, Patch, RawSettings } from '../../settings/types'
import { listedOf, listGroups, listOrder, type GoneRun, type RunPick } from '../explorer/run-list'
import { batchParam, explorerTasks, isPoolingTask, modelOrder, VIEWS, type ModelChoice, type ViewId } from '../explorer/state'
import type { TaskId } from '../scenario'
import { POOL_SEPARATOR } from '../separator'
import { newestVersions, poolingRuns } from '../versions'
import { poolMetrics, type PoolMetric } from './points'

export type PoolTaskId = 'embedding' | 'rerank'

export interface PoolingAsked {
  task?: string
  model?: string
  batch?: number
  len?: number
  view?: ViewId
  on?: string
  y?: string
  eslo?: number
  table?: string
  newest?: 'off'
  drawer?: string
  b?: number
}

// A request or a length as the old view read it (`+st.batch`): any number; nothing for an empty or unreadable value.
const numberParam = {
  read(raw: string | undefined): number | undefined {
    if (raw === undefined || raw.trim() === '') return undefined
    const v = Number(raw)
    return Number.isFinite(v) ? v : undefined
  },
}
const view = enumParam(VIEWS)
const newest = enumParam(['off'] as const)

export function readPooling(settings: RawSettings): PoolingAsked {
  const at = (key: string) => (Object.hasOwn(settings, key) ? settings[key] : undefined)
  const asked: PoolingAsked = {
    task: textParam.read(at('task')),
    model: textParam.read(at('model')),
    batch: numberParam.read(at('batch')),
    len: numberParam.read(at('len')),
    view: view.read(at('view')),
    on: textParam.read(at('on')),
    y: textParam.read(at('y')),
    // The limit is a number above zero (embed.js:65: `st.eslo > 0`); anything else is no limit.
    eslo: positiveNumberParam.read(at('eslo')),
    table: textParam.read(at('table')),
    newest: newest.read(at('newest')),
    drawer: textParam.read(at('drawer')),
    b: batchParam.read(at('b')),
  }
  return Object.fromEntries(Object.entries(asked).filter(([, v]) => v !== undefined)) as PoolingAsked
}

export interface PoolingScenario {
  kind: 'pooling'
  task: PoolTaskId
  tasks: readonly TaskId[]
  models: readonly ModelChoice[]
  model: string | undefined
  // Whether the address names the model, request, length and grid's run shown (metricAsked says it of the metric): until it
  // does, a pick of what is shown is still to be written, or a later choice could move the page off it.
  asked: { model: boolean; batch: boolean; len: boolean; table: boolean }
  // The model's runs in list order: poolingRuns, plus an older measurement an exact link names (D43).
  runs: readonly RunSummary[]
  // The requests the runs measured, in order, and the one shown; the lengths at that request, and the one shown.
  batches: readonly number[]
  batch: number | undefined
  lens: readonly number[]
  len: number | undefined
  metrics: readonly PoolMetric[]
  metric: PoolMetric
  // Whether the address names the metric shown.
  metricAsked: boolean
  // The E2EL limit (D157): as asked (null: none), and whether the metric takes one (lower is better).
  limit: { asked: number | null; applies: boolean }
  // The run list as Text's Pick runs… draws it (run-list.ts), with no lead and no reference.
  pick: RunPick
  // The runs drawn: the ticked ones, in list order.
  drawn: readonly RunSummary[]
  // The grid's run (D159): `table` when it names a drawn run, else the first drawn run.
  gridRun: RunSummary | undefined
  // The run files the view needs: the runs drawn.
  toLoad: readonly string[]
}

// Whether what a shared part draws is Embedding and Rerank's view, not Text's (metricBar, settingUse).
export function isPooling(v: object): v is PoolingScenario {
  return (v as { kind?: unknown }).kind === 'pooling'
}

export interface PoolingView extends PoolingScenario {
  // Every concurrency the drawn runs measured at the request and length, in order (embed.js:61).
  concs: readonly number[]
}

const byName = (a: string, b: string) => a.localeCompare(b)
const DEFAULT_LEN = 512
// The metric shown until the address names one. Embedding's follows the request size: at one text a request the points are
// sent at a set rate, so every server that keeps up has the same Total TPS, and the latency tells them apart; larger
// requests are sent as fast as they are answered, so Total TPS does.
const defaultMetric = (task: PoolTaskId, batch: number | undefined): string => (task === 'rerank' ? 'seq' : batch === 1 ? 'e2el50' : 'tok')

// A run's requests and lengths, from its shapes: `<isl>/0#<request>`; a shape naming no request is one text (the old
// point's `batch` is 1 where the run recorded none).
function measuredAt(r: RunSummary): { isl: number; batch: number }[] {
  return (r.shapes || []).map((k) => {
    const s = parseShape(k)
    return { isl: s.isl, batch: s.batch || 1 }
  })
}
const sortedSet = (xs: readonly number[]) => [...new Set(xs)].filter((x) => Number.isFinite(x)).sort((a, b) => a - b)

// Undefined unless the task the address resolves to is Embedding or Rerank: Text and Image + text are resolveScenario's.
export function resolvePooling(index: SiteIndex, asked: PoolingAsked): PoolingScenario | undefined {
  const tasks = explorerTasks(index)
  const task = tasks.find((t) => t === asked.task) ?? tasks[0]
  if (!isPoolingTask(task)) return undefined
  const pool = poolingRuns(index).filter((r) => r.task === task)
  const exact = asked.view === 'runs' && asked.on !== undefined
  const wanted = exact ? [...new Set((asked.on ?? '').split('~').filter((x) => x !== ''))] : []
  const byId = new Map(index.runs.map((r) => [r.id, r]))
  // The models by name, the first by default (embed.js:53-54).
  const names = [...new Set(pool.map((r) => r.model))].sort(byName)
  const model = names.includes(asked.model ?? '') ? asked.model : names[0]
  const base = pool.filter((r) => r.model === model)
  const inBase = new Set(base.map((r) => r.id))

  // What is ticked (D152). Under view=runs: the IDs named, each looked up in the whole index and never replaced; an
  // empty `on` is none. Otherwise (an old link) `on` applies when it names a run of the list, else the defaults: every
  // run at the newest version measured on its own hardware (embed.js:81-82).
  const tickedIds = new Set<string>()
  const gone: GoneRun[] = []
  const extra: RunSummary[] = []
  if (exact) {
    for (const id of wanted) {
      const r = byId.get(id)
      if (!r) gone.push({ id, why: 'not-on-site' })
      else if (r.kind !== 'baseline' || r.task !== task || r.model !== model) gone.push({ id, why: 'not-this-model-task' })
      else {
        tickedIds.add(id)
        if (!inBase.has(id)) extra.push(r)
      }
    }
  } else {
    const old = (asked.on ?? '').split('~')
    const named = base.filter((r) => old.includes(r.id))
    const newest = newestVersions(base)
    for (const r of named.length ? named : base.filter((x) => x.ver === newest[x.hw])) tickedIds.add(r.id)
  }
  const listed = listedOf([...base, ...extra].sort(listOrder(index, poolingRuns(index))))
  const ticked = listed.filter((r) => tickedIds.has(r.id))
  const newestOnly = asked.newest !== 'off'
  const pick: RunPick = {
    groups: listGroups(listed, tickedIds, inBase, newestOnly, undefined, POOL_SEPARATOR),
    listed,
    ticked,
    gone,
    lead: undefined,
    reference: undefined,
    referenceNamed: false,
    referenceChoices: [],
    newestOnly,
  }

  // The request: the smallest by default; the length at it: 512 where measured, else the first (embed.js:57-63).
  const shapes = listed.flatMap(measuredAt)
  const batches = sortedSet(shapes.map((s) => s.batch))
  const batch = batches.includes(asked.batch ?? Number.NaN) ? asked.batch : batches[0]
  const lens = sortedSet(shapes.filter((s) => s.batch === batch).map((s) => s.isl))
  const len = lens.includes(asked.len ?? Number.NaN) ? asked.len : lens.includes(DEFAULT_LEN) ? DEFAULT_LEN : lens[0]

  const metrics = poolMetrics(task)
  const named = metrics.find((m) => m.id === asked.y)
  const metric = named ?? (metrics.find((m) => m.id === defaultMetric(task, batch)) as PoolMetric)
  const gridRun = ticked.find((r) => r.id === asked.table) ?? ticked[0]
  return {
    kind: 'pooling',
    task,
    tasks,
    models: modelOrder(names, []),
    model,
    asked: { model: asked.model !== undefined && model === asked.model, batch: asked.batch !== undefined && batch === asked.batch, len: asked.len !== undefined && len === asked.len, table: asked.table !== undefined && gridRun?.id === asked.table },
    runs: listed,
    batches,
    batch,
    lens,
    len,
    metrics,
    metric,
    metricAsked: named !== undefined,
    limit: { asked: asked.eslo ?? null, applies: !metric.higher },
    pick,
    drawn: ticked,
    gridRun,
    toLoad: ticked.map((r) => r.id),
  }
}

// With the run files in: every concurrency the drawn runs measured at the request and length.
export function poolingView(s: PoolingScenario, loaded: ReadonlyMap<string, LoadedRun>): PoolingView {
  const concs = s.drawn.flatMap((r) =>
    (loaded.get(r.id)?.points ?? []).filter((p) => Number(p.isl) === s.len && Number(p.batch) === s.batch).map((p) => Number(p.conc)),
  )
  return { ...s, concs: sortedSet(concs) }
}

// A pick of what is already shown.
const shownPick = (asked: boolean, patch: Patch): { patch: Patch; history: HistoryMode } | undefined => (asked ? undefined : { patch, history: 'replace' })

export type PoolingKey = 'task' | 'model' | 'batch' | 'len' | 'y' | 'table'

// What a control writes (D152): Model, the request and the length add a Back step; Task, the metric and the grid's run
// (`table`) replace. A change of task or model removes the ticks (`on`, and Text's reference `vs` with them: D41) and
// leaves `view`. What is already shown, or a value the control does not offer, writes nothing; but the model, request,
// length, metric or grid's run shown, picked, is written until the address names it, so it stays when another choice
// would change the default (the user's rule, 23 Dec). That replaces: nothing on the page changes, so it is no Back step,
// and no tick is removed. The task's default is the site's first, which nothing here changes. A tick and "Newest only"
// are Text's (run-list.ts tickPatch, newestPatch).
export function poolingPatch(s: PoolingScenario, key: PoolingKey, value: string | number): { patch: Patch; history: HistoryMode } | undefined {
  switch (key) {
    case 'task':
      return value === s.task || !s.tasks.some((t) => t === value) ? undefined : { patch: { task: String(value), on: null, vs: null }, history: 'replace' }
    case 'model':
      if (value === s.model) return shownPick(s.asked.model, { model: String(value) })
      return !s.models.some((m) => m.value === value) ? undefined : { patch: { model: String(value), on: null, vs: null }, history: 'push' }
    case 'batch':
      if (Number(value) === s.batch) return shownPick(s.asked.batch, { batch: s.batch })
      return !s.batches.includes(Number(value)) ? undefined : { patch: { batch: Number(value) }, history: 'push' }
    case 'len':
      if (Number(value) === s.len) return shownPick(s.asked.len, { len: s.len })
      return !s.lens.includes(Number(value)) ? undefined : { patch: { len: Number(value) }, history: 'push' }
    case 'y':
      return (s.metricAsked && value === s.metric.id) || !s.metrics.some((m) => m.id === value) ? undefined : { patch: { y: String(value) }, history: 'replace' }
    case 'table':
      return (s.asked.table && value === s.gridRun?.id) || !s.drawn.some((r) => r.id === value) ? undefined : { patch: { table: String(value) }, history: 'replace' }
  }
}

// What the E2EL limit field writes (D152, D157): a limit above zero, else the key goes. It replaces the entry; the limit
// already shown writes nothing. A step from the empty field lands on the field's lowest value, zero, which is no limit,
// so it starts at one step instead (`typed`: whether the figure was typed).
export const LIMIT_STEP = 0.01
export function limitPatch(s: PoolingScenario, value: number | null, typed: boolean): { patch: Patch; history: HistoryMode } | undefined {
  const next = value === 0 && !typed && s.limit.asked === null ? LIMIT_STEP : value
  const valid = next !== null && next > 0 ? next : null
  return valid === s.limit.asked ? undefined : { patch: { eslo: valid }, history: 'replace' }
}

// "Copy link to these exact runs" (D152; C-61): the address with every key that decides what is drawn written out,
// defaults included: task, model, request, length, view=runs, the runs drawn, the metric and the grid's run; the limit
// when one is asked. Every other key stays as it is (Text's among them); the drawer does not.
export function poolExactLink(settings: RawSettings, s: PoolingScenario): Record<string, string> {
  const out: Record<string, string> = { ...settings }
  delete out.drawer
  out.task = s.task
  if (s.model !== undefined) out.model = s.model
  if (s.batch !== undefined) out.batch = String(s.batch)
  if (s.len !== undefined) out.len = String(s.len)
  out.view = 'runs'
  out.on = s.drawn.map((r) => r.id).join('~')
  out.y = s.metric.id
  if (s.gridRun !== undefined) out.table = s.gridRun.id
  else delete out.table
  if (s.limit.asked !== null) out.eslo = String(s.limit.asked)
  else delete out.eslo
  return out
}
