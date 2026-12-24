// What the Releases page compares, worked out from the address and the index alone (slice 6, plan task 3): the task,
// Devices asked and applied, the shape, the metric, the ranking, featured and Show, SLO, rack and server power, the view,
// the pick, the runs selected and the runs to load, by the old page's rules (releases.js:16-41) and D129-D132, D140.
// Pure: the page reads the store and the data hooks and passes them in. grid.ts then works out the rows from the
// loaded files.
import type { Featured, RunSummary, SiteIndex } from '../../data/types'
import { textParam } from '../../settings/params'
import type { RawSettings } from '../../settings/types'
import { featuredFor } from '../featured'
import { defaultRunMetric, findRunMetric, runMetricsFor, type RunMetric } from '../run-metrics'
import { pickShape, shapeOptions, type TaskId } from '../scenario'
import { rackPower, serverPower, type PowerFamily, type ServerPower } from '../server-power'
import { showOf, type Show } from '../show'
import { sloOf } from '../slo'
import { cmpVer } from '../versions'
import { releaseRoom, releaseRuns, releaseTasks, type ReleaseRoom } from './setup'

// What the address asks of the page's own controls, as written (D129): each value is matched against what the data
// offers when the page is worked out, so an unknown one falls back without a message and stays in the address. SLO,
// rack and server power are read from the address by their shared readers.
export interface ReleasesAsked {
  task?: string
  dev?: string
  scen?: string
  metric?: string
  sort?: string
  show?: string
  /** The model search, as typed (A10; layout plan, task 3). */
  q?: string
  pick?: string
  view?: string
}
const KEYS = ['task', 'dev', 'scen', 'metric', 'sort', 'show', 'q', 'pick', 'view'] as const

export function readReleases(settings: RawSettings): ReleasesAsked {
  const asked: ReleasesAsked = {}
  for (const k of KEYS) {
    const v = Object.hasOwn(settings, k) ? textParam.read(settings[k]) : undefined
    if (v !== undefined) asked[k] = v
  }
  return asked
}

// What the rows are ranked by (releases.js:31-33), chosen in the menu under the count: Total (first measured release to the newest, the default), the newest release's step,
// or the size of Total either way.
export type ReleaseSort = 'total' | 'latest' | 'abs'
export const RELEASE_SORTS: readonly { value: ReleaseSort; label: string }[] = [
  { value: 'total', label: 'Total' },
  { value: 'latest', label: 'Latest release' },
  { value: 'abs', label: 'Biggest change (±)' },
]

// The grid's two views (D129, D140): the table, and one arrow per row from the first measured release to the newest.
export type ReleaseView = 'table' | 'arrows'

export interface ReleasesScenario {
  /** The generation tasks with an RNGD run, Text first (releases.js:17). */
  tasks: readonly TaskId[]
  /** The task shown; undefined when no task has an RNGD run. */
  task: TaskId | undefined
  /** The counts of the task's RNGD runs, on any shape, ascending (releases.js:20). */
  devs: readonly number[]
  /**
   * Devices: the address's value as written, the count applied (read as a number, so "04" is ×4, D131) or every
   * count, and the value the control shows.
   */
  dev: { asked: string | undefined; applied: 'all' | number; shown: string }
  /** The shapes of the runs at the count (releases.js:23), and the one shown; undefined when there is none. */
  shapes: readonly string[]
  shape: string | undefined
  metrics: readonly RunMetric[]
  metric: RunMetric
  /**
   * The ranking: the address's value as written; what the control shows (the asked sort by its own name, else Total);
   * the order applied, which is Total in the arrows view (portal-orch's call on plan review Codex #8); and whether the
   * view fixes it there.
   */
  sort: { asked: string | undefined; shown: ReleaseSort; applied: ReleaseSort; fixed: boolean }
  /** The task's newest RNGD version, on any count and shape: the one whose featured list is used (releases.js:28). */
  newest: string | undefined
  featured: readonly string[]
  show: Show
  /** The model search, as typed; '' with none. */
  q: string
  slo: number
  rackKw: number
  power: ServerPower
  /** The server power panel's fields: RNGD's alone, for a metric that divides by server power (releases.js:36). */
  powerFamilies: readonly PowerFamily[]
  /**
   * The view: the address's value as written (it is never written back, D129); the one applied, undefined where the
   * switch is not offered; offered for the metrics with one value per run, not the per-batch ones (D140).
   */
  view: { asked: string | undefined; applied: ReleaseView | undefined; offered: boolean }
  /** The row asked for, as written ("model|n"); the rows shown settle it (batches.ts). */
  pick: string | undefined
  /** No shape at the count: "No RNGD results." (releases.js:39). */
  noResults: boolean
  /** The selection: the task's RNGD generation runs at the count, on every shape, in index order (releases.js:22). */
  runs: readonly RunSummary[]
  /** Every label the site can put in each select, for its one width (setup.ts). */
  room: ReleaseRoom
  /** The run files to load: those of the selection whose index entry lists the shape (D132). */
  toLoad: readonly string[]
}

export function resolveReleases(index: SiteIndex, featured: Featured, asked: ReleasesAsked, settings: RawSettings = {}): ReleasesScenario {
  const gen = releaseRuns(index)
  const tasks = releaseTasks(gen)
  const task = tasks.find((t) => t === asked.task) ?? tasks[0]
  const all = gen.filter((r) => r.task === task)

  // Devices (releases.js:20-22). The count is read as a number, as the old filter read it (`r.n === +dev`), so "04"
  // is ×4; unlike the old page, the control shows ×4 too (D131).
  const devs = [...new Set(all.map((r) => r.n))].sort((a, b) => a - b)
  const asNumber = Number(asked.dev)
  const applied: 'all' | number = asked.dev && devs.includes(asNumber) ? asNumber : 'all'
  const runs = all.filter((r) => applied === 'all' || r.n === applied)
  const shapes = shapeOptions(runs)
  const shape = pickShape(asked.scen, shapes)

  const metric = findRunMetric(task ?? '', asked.metric) ?? (findRunMetric(task ?? '', defaultRunMetric(task ?? '')) as RunMetric)
  // The newest RNGD version of the task, whatever the count and shape (releases.js:28).
  const newest = all.reduce<string | undefined>((a, r) => (a === undefined || cmpVer(r.ver, a) > 0 ? r.ver : a), undefined)
  const list = featuredFor(featured, newest ?? null)

  const offered = metric.perBatch === undefined
  const view: ReleaseView | undefined = !offered ? undefined : asked.view === 'arrows' ? 'arrows' : 'table'
  const shown = RELEASE_SORTS.find((x) => x.value === asked.sort)?.value ?? 'total'
  const fixed = view === 'arrows'

  return {
    tasks,
    task,
    devs,
    dev: { asked: asked.dev, applied, shown: String(applied) },
    shapes,
    shape,
    metrics: runMetricsFor(task ?? ''),
    metric,
    sort: { asked: asked.sort, shown, applied: fixed ? 'total' : shown, fixed },
    newest,
    featured: list,
    show: showOf(asked.show, list),
    q: asked.q ?? '',
    slo: sloOf(settings.slo),
    rackKw: rackPower(settings),
    power: serverPower(settings),
    powerFamilies: metric.uses.serverPower ? ['rngd'] : [],
    view: { asked: asked.view, applied: view, offered },
    pick: asked.pick,
    noResults: shape === undefined,
    runs: shape === undefined ? [] : runs,
    room: releaseRoom(index),
    toLoad: shape === undefined ? [] : runs.filter((r) => (r.shapes || []).includes(shape)).map((r) => r.id),
  }
}
