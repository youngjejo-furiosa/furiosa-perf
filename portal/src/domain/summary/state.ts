// What RNGD vs GPU compares, worked out from the address and the index alone (slice 5, plan task 4): the task, shape,
// RNGD and GPU platforms with both option lists, the default GPU (D89), Devices asked and applied (D90), the metric,
// featured and Show, SLO, rack and server power, and the runs to load, by the old page's rules (summary.js:5-60;
// D81, D88, D91). Pure: the page reads the store and the data hooks and passes them in. pick.ts then chooses, from the
// loaded files, each model's count per side and the run at it.
import { parseShape } from '../../data/shapes'
import type { Featured, RunSummary, SiteIndex } from '../../data/types'
import { textParam } from '../../settings/params'
import type { RawSettings } from '../../settings/types'
import { featuredFor } from '../featured'
import { family, famOrder, hardwareLabel, isRtxPro6000, platformKey, platformLabel } from '../platforms'
import { defaultRunMetric, findRunMetric, runMetricsFor, type RunMetric } from '../run-metrics'
import { TASKS, pickShape, shapeOptions, type TaskId } from '../scenario'
import { SERVER_KW, powerGiven, rackPower, serverPower, type PowerFamily, type ServerPower } from '../server-power'
import { showOf, type Show } from '../show'
import { sloOf } from '../slo'
import { cmpVer, generationRuns, poolingRuns } from '../versions'
import { selectRoom, type SelectRoom } from './setup'

// What the address asks of the page's own selects, as written (D82): each value is matched against the options the
// data offers when the page is worked out, so an unknown one falls back without a message. SLO, rack and server power
// are read from the address by their shared readers.
export interface SummaryAsked {
  task?: string
  scen?: string
  rngd?: string
  gpu?: string
  dev?: string
  metric?: string
  show?: string
  /** The model search, as typed (A10; layout plan, task 3). */
  q?: string
  pick?: string
}
const KEYS = ['task', 'scen', 'rngd', 'gpu', 'dev', 'metric', 'show', 'q', 'pick'] as const

export function readSummary(settings: RawSettings): SummaryAsked {
  const asked: SummaryAsked = {}
  for (const k of KEYS) {
    const v = Object.hasOwn(settings, k) ? textParam.read(settings[k]) : undefined
    if (v !== undefined) asked[k] = v
  }
  return asked
}

// Devices: RNGD's count on both sides, each side's best by TPS per kW at the SLO, or one count on both sides.
export type Dev = 'match' | 'best' | number
export type PoolSide = 'rngd' | 'gpu'
export interface SummaryChoice {
  value: string
  label: string
}
// A run of the pool the page compares from, and its side.
export interface PoolRun {
  run: RunSummary
  side: PoolSide
}

export interface SummaryScenario {
  /** The tasks with runs, in the fixed order. */
  tasks: readonly TaskId[]
  /** The task shown; undefined when no task has runs. */
  task: TaskId | undefined
  shapes: readonly string[]
  shape: string | undefined
  /** The RNGD platforms that measured the shape, newest first (summary.js:19). */
  rngdChoices: readonly SummaryChoice[]
  rngd: string | undefined
  /** "newest per model" per GPU hardware in family order, then every exact GPU platform (summary.js:20-26, D88). */
  gpuChoices: readonly SummaryChoice[]
  gpu: string | undefined
  /** The hardware of a "newest per model" choice; undefined for an exact platform. */
  gpuHw: string | undefined
  /** The compared GPU's hardware either way, for its server power. */
  gpuHardware: string | undefined
  /** Every device count of the task, on any hardware and shape, ascending (summary.js:33). */
  counts: readonly number[]
  devChoices: readonly SummaryChoice[]
  /** Devices: the address's value as written, the rule applied, and the control's value (D90). */
  dev: { asked: string | undefined; applied: Dev; shown: string }
  metrics: readonly RunMetric[]
  metric: RunMetric
  featured: readonly string[]
  show: Show
  /** The model search, as typed; '' with none. */
  q: string
  pick: string | undefined
  slo: number
  rackKw: number
  power: ServerPower
  /** Whether the compared GPU's server power was typed or came with the link. */
  gpuPowerGiven: boolean
  /** The server power fields shown: RNGD and the compared GPU's family where it has a figure (summary.js:49). */
  powerFamilies: readonly PowerFamily[]
  /** No RNGD platform at the shape (or no shape): "No RNGD results for this task." (summary.js:53). */
  noResults: boolean
  /** The runs compared from, in index order: the RNGD platform's and the GPU's (summary.js:55-59). */
  pool: readonly PoolRun[]
  /** Under "newest per model": each model's newest GPU version, and the newest of them (summary.js:56-58). */
  gpuNewest: ReadonlyMap<string, string>
  gpuNewestOverall: string | undefined
  /** Every label the site can put in each select, for its one width (setup.ts). */
  room: SelectRoom
  /** The run files to load before anything is compared: the pool's (summary.js:60). */
  toLoad: readonly string[]
}

const POOLING: ReadonlySet<string> = new Set(['embedding', 'rerank'])

// The platforms that measured a shape, each once: RNGD's newest first, then the GPUs in family order, newest first
// (summary.js:16-21).
function platformsAt(tRuns: readonly RunSummary[], shape: string | undefined) {
  const plats = new Map<string, RunSummary>()
  for (const r of tRuns) if (shape !== undefined && (r.shapes || []).includes(shape)) plats.set(platformKey(r), r)
  const plat = (k: string) => plats.get(k) as RunSummary
  const keys = [...plats.keys()]
  const rngdKeys = keys.filter((k) => family(plat(k).hw) === 'rngd').sort((a, b) => cmpVer(plat(b).ver, plat(a).ver))
  const gpuKeys = keys
    .filter((k) => family(plat(k).hw) !== 'rngd')
    .sort((a, b) => famOrder(plat(a).hw) - famOrder(plat(b).hw) || cmpVer(plat(b).ver, plat(a).ver))
  const gpuHws = [...new Set(gpuKeys.map((k) => plat(k).hw))]
  // D89: RTX PRO 6000 when it measured the shape; else the old rule, the first RTX card, else the first GPU (summary.js:28).
  const defaultHw = gpuHws.find(isRtxPro6000) ?? gpuHws.find((h) => family(h) === 'rtx') ?? gpuHws[0]
  const gpuValues = [...gpuHws.map((h) => `hw:${h}`), ...gpuKeys]
  return { plats, plat, rngdKeys, gpuValues, defaultHw }
}

// The shape a task opens on while the address names none (the user, 23 Dec). At one text a request Embedding's queries
// are sent at a set rate, so two servers that keep up read 1.00× on Total TPS: it opens at 16 texts, else the smallest
// request above one text, at the input length it opened on before where that request has it, else the shortest. Only
// shapes the default platforms share a model at count, so the page doesn't open empty; with none, or where the address
// names a platform that only the old shape has, it opens as before. The other tasks always do.
const OPEN_TEXTS = 16
function openShape(task: string | undefined, tRuns: readonly RunSummary[], shapes: readonly string[], asked: SummaryAsked): string | undefined {
  const before = pickShape(undefined, shapes)
  if (task !== 'embedding' || before === undefined) return before
  const shared = shapes.filter((k) => {
    if (parseShape(k).batch <= 1) return false
    const { rngdKeys, defaultHw } = platformsAt(tRuns, k)
    const at = tRuns.filter((r) => (r.shapes || []).includes(k))
    const gpu = new Set(at.filter((r) => r.hw === defaultHw).map((r) => r.model))
    return at.some((r) => platformKey(r) === rngdKeys[0] && gpu.has(r.model))
  })
  const texts = shared.map((k) => parseShape(k).batch)
  const request = texts.includes(OPEN_TEXTS) ? OPEN_TEXTS : Math.min(...texts)
  const lengths = shared.filter((k) => parseShape(k).batch === request).sort((a, b) => parseShape(a).isl - parseShape(b).isl)
  const open = lengths.find((k) => parseShape(k).isl === parseShape(before).isl) ?? lengths[0]
  if (open === undefined) return before
  const [then, now] = [platformsAt(tRuns, before), platformsAt(tRuns, open)]
  const lost = (value: string | undefined, had: readonly string[], has: readonly string[]) => value !== undefined && had.includes(value) && !has.includes(value)
  return lost(asked.rngd, then.rngdKeys, now.rngdKeys) || lost(asked.gpu, then.gpuValues, now.gpuValues) ? before : open
}

export function resolveSummary(index: SiteIndex, featured: Featured, asked: SummaryAsked, settings: RawSettings = {}): SummaryScenario {
  // Baseline runs with no server option changed, the newest of each measurement (common.js:73-91), Text and Image + text
  // first, then Embedding and Rerank (summary.js:5).
  const all = [...generationRuns(index), ...poolingRuns(index)]
  const tasks = TASKS.map((t) => t.id).filter((t) => all.some((r) => r.task === t))
  const task = tasks.find((t) => t === asked.task) ?? tasks[0]
  const pooling = task !== undefined && POOLING.has(task)
  const tRuns = all.filter((r) => r.task === task)
  const metrics = runMetricsFor(task ?? '')
  const shapes = shapeOptions(tRuns)
  const shape = asked.scen !== undefined && shapes.includes(asked.scen) ? asked.scen : openShape(task, tRuns, shapes, asked)

  const { plats, plat, rngdKeys, gpuValues, defaultHw } = platformsAt(tRuns, shape)
  // An RNGD version that did not measure the shape falls back to the newest, with no message (D91).
  const rngd = rngdKeys.find((k) => k === asked.rngd) ?? rngdKeys[0]

  // The GPU: a hardware ("hw:<hw>", each model at the newest version that measured it) or one exact platform.
  const gpu = gpuValues.find((k) => k === asked.gpu) ?? (defaultHw === undefined ? undefined : `hw:${defaultHw}`)
  const gpuHw = gpu?.startsWith('hw:') ? gpu.slice(3) : undefined
  const gpuHardware = gpuHw ?? (gpu === undefined ? undefined : plats.get(gpu)?.hw)

  // Devices (summary.js:33-34, :46). The count is read as a number, so "04" is ×4 (Codex #18). Best per side is not
  // offered on Embedding and Rerank; asked there it applies Same as RNGD, the option the control shows, and stays in the
  // address (D90).
  const counts = [...new Set(tRuns.map((r) => r.n))].sort((a, b) => a - b)
  const asNumber = Number(asked.dev)
  const applied: Dev = counts.includes(asNumber) ? asNumber : asked.dev === 'best' && !pooling ? 'best' : 'match'
  const devChoices: SummaryChoice[] = [
    { value: 'match', label: 'Same as RNGD' },
    ...(pooling ? [] : [{ value: 'best', label: 'Best per side' }]),
    ...counts.map((n) => ({ value: String(n), label: `×${n} both sides` })),
  ]

  // The featured list names generation models: the RNGD version's own, else the default (summary.js:36).
  const list = pooling ? [] : featuredFor(featured, rngd === undefined ? null : plat(rngd).ver)
  const metric = findRunMetric(task ?? '', asked.metric) ?? (findRunMetric(task ?? '', defaultRunMetric(task ?? '')) as RunMetric)
  const powerFamilies = metric.uses.serverPower
    ? (['rngd', family(gpuHardware ?? '')].filter((f) => Object.hasOwn(SERVER_KW, f)) as PowerFamily[])
    : []

  // The runs compared (summary.js:55-59), kept in index order. The RNGD platform's runs and an exact GPU platform's are
  // not filtered by shape (D91): a count measured only at another shape can be picked, and the model then drops. Under
  // "newest per model" each model's GPU runs are those at its newest version at the shape, chosen before a count asked
  // by hand is applied (Codex #8).
  const noResults = rngd === undefined || shape === undefined
  const onGpu = (r: RunSummary) =>
    gpuHw !== undefined
      ? r.hw === gpuHw && family(r.hw) !== 'rngd' && (r.shapes || []).includes(shape as string)
      : gpu !== undefined && platformKey(r) === gpu
  const gpuNewest = new Map<string, string>()
  let gpuNewestOverall: string | undefined
  let pool: PoolRun[] = []
  if (!noResults) {
    for (const r of tRuns.filter(onGpu)) {
      const cur = gpuNewest.get(r.model)
      if (cur === undefined || cmpVer(r.ver, cur) > 0) gpuNewest.set(r.model, r.ver)
    }
    for (const v of gpuNewest.values()) if (gpuNewestOverall === undefined || cmpVer(v, gpuNewestOverall) > 0) gpuNewestOverall = v
    pool = tRuns
      .filter((r) => (platformKey(r) === rngd || (onGpu(r) && r.ver === gpuNewest.get(r.model))) && (typeof applied !== 'number' || r.n === applied))
      .map((run) => ({ run, side: platformKey(run) === rngd ? 'rngd' : 'gpu' }))
  }

  return {
    tasks,
    task,
    shapes,
    shape,
    rngdChoices: rngdKeys.map((k) => ({ value: k, label: platformLabel(k) })),
    rngd,
    gpuChoices: gpuValues.map((k) => ({ value: k, label: k.startsWith('hw:') ? `${hardwareLabel(k.slice(3))}, newest per model` : platformLabel(k) })),
    gpu,
    gpuHw,
    gpuHardware,
    counts,
    devChoices,
    dev: { asked: asked.dev, applied, shown: String(applied) },
    metrics,
    metric,
    featured: list,
    show: showOf(asked.show, list),
    q: asked.q ?? '',
    pick: asked.pick,
    slo: sloOf(settings.slo),
    rackKw: rackPower(settings),
    power: serverPower(settings),
    gpuPowerGiven: gpuHardware !== undefined && powerGiven(settings, gpuHardware),
    powerFamilies,
    noResults,
    pool,
    gpuNewest,
    gpuNewestOverall,
    room: selectRoom(index),
    toLoad: pool.map((p) => p.run.id),
  }
}
