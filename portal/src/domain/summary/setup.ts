// RNGD vs GPU's setup, the selects of the band under the title (layout plan, task 4): Scenario (Task, Shape) and Compare
// (furiosa-llm, GPU, vLLM, Devices). Pure.
//
// The GPU compared is one key of the address (`gpu`: "hw:<hardware>" for each model's newest version, or one whole
// platform, "<hardware>|<backend>|<version>"), and two selects here (A12): the hardware, and its version. Both write the
// one key, so an old link and a new one read the same. Choosing another GPU keeps the version where that GPU has it, and
// goes to "Newest per model" where it doesn't.
//
// Each select has one width, that of the longest option the site's index can give it (finding 15), so none moves another
// as the shape or the GPU changes. Shape's is the longest of the task that is open (the orchestrator, 24 Dec): "ISL 512,
// 1 text / request" and "768/1024 with a 1024² image" would nearly double it on Text, and a task change redraws the page.
import type { SiteIndex } from '../../data/types'
import type { Patch } from '../../settings/types'
import type { Choice, SelectControl } from '../controls'
import { backendLabel, family, famOrder, hardwareLabel, platformKey } from '../platforms'
import { runMetricsFor } from '../run-metrics'
import { shapeChoices, shapeControlLabel } from '../run-method'
import { TASKS, shapeOptions, taskName } from '../scenario'
import { generationRuns, poolingRuns } from '../versions'
import type { SummaryScenario } from './state'

export type SetupKey = 'task' | 'scen' | 'rngd' | 'hw' | 'ver' | 'dev'

export interface SetupSelect extends SelectControl<SetupKey> {
  /** The spoken name, where it says more than the label drawn. */
  said?: string
  /** Every label the site's index can put in it, for Shape in the task that is open: its width is the longest's. */
  widest: readonly string[]
}
export interface SetupGroup {
  id: 'scenario' | 'compare'
  title: string
  /** What is chosen, in one line, for a narrow page, where the selects are in a sheet. */
  line: string
  controls: readonly SetupSelect[]
}

const NEWEST = 'Newest per model'
const FURIOSA = 'furiosa-llm'
const VLLM = 'vllm'
const DEV_LABEL = { match: 'Same as RNGD', best: 'Best per side' } as const
export const devLabel = (dev: string): string => (Object.hasOwn(DEV_LABEL, dev) ? DEV_LABEL[dev as keyof typeof DEV_LABEL] : `×${dev} both sides`)

const partsOf = (key: string) => {
  const [hw = '', backend = '', ver = ''] = key.split('|')
  return { hw, backend, ver }
}

// A platform in a select named for one backend (A13): its version; another backend's name before it; and the hardware
// after it where two of the platforms listed differ in nothing else.
export function versionLabel(key: string, own: string, listed: readonly string[]): string {
  const { hw, backend, ver } = partsOf(key)
  const twin = listed.some((k) => k !== key && partsOf(k).backend === backend && partsOf(k).ver === ver)
  return `${backend === own ? '' : `${backendLabel(backend)} `}${ver}${twin ? `, ${hw.replace(/-/g, ' ')}` : ''}`
}
// A hardware by its shared name; as the data writes it where two listed share that name.
export function gpuLabel(hw: string, listed: readonly string[]): string {
  const label = hardwareLabel(hw)
  return listed.some((h) => h !== hw && hardwareLabel(h) === label) ? hw : label
}

const exactOf = (s: Pick<SummaryScenario, 'gpuChoices'>, hw: string) => s.gpuChoices.map((c) => c.value).filter((v) => !v.startsWith('hw:') && partsOf(v).hw === hw)

export interface GpuChoice {
  hw: SelectControl<'hw'>
  version: SelectControl<'ver'>
}
export function gpuChoice(s: Pick<SummaryScenario, 'gpu' | 'gpuChoices' | 'gpuHardware'>): GpuChoice {
  const hws = s.gpuChoices.filter((c) => c.value.startsWith('hw:')).map((c) => c.value.slice(3))
  const hw = s.gpuHardware ?? ''
  const exact = exactOf(s, hw)
  return {
    hw: { key: 'hw', label: 'GPU', value: hw, options: hws.map((h) => ({ value: h, label: gpuLabel(h, hws) })) },
    version: {
      key: 'ver',
      label: 'vLLM',
      value: s.gpu ?? '',
      options: hw === '' ? [] : [{ value: `hw:${hw}`, label: NEWEST }, ...exact.map((k) => ({ value: k, label: versionLabel(k, VLLM, exact) }))],
    },
  }
}

// What either select writes: the one key, every time, the option shown included. Undefined for a value not offered.
export function gpuPatch(s: Pick<SummaryScenario, 'gpu' | 'gpuChoices' | 'gpuHardware'>, part: 'hw' | 'ver', value: string): Patch | undefined {
  const c = gpuChoice(s)
  if (part === 'ver') return c.version.options.some((o) => o.value === value) ? { gpu: value } : undefined
  if (!c.hw.options.some((o) => o.value === value)) return undefined
  if (value === s.gpuHardware) return { gpu: s.gpu as string }
  const now = partsOf(s.gpu ?? '')
  const same = exactOf(s, value).find((k) => partsOf(k).backend === now.backend && partsOf(k).ver === now.ver)
  return { gpu: same ?? `hw:${value}` }
}

// ---- widths ----------------------------------------------------------------------------------------------------------

/** Every label the index can put in each select, the metric's on the card's bar included; Shape's by task. And how many
 *  characters its longest layout has, for the width of the values' column (blocks/ranked-bars.tsx). */
export type SelectRoom = Readonly<Record<Exclude<SetupKey, 'scen'> | 'metric', readonly string[]> & { scen: Readonly<Record<string, readonly string[]>>; layout: number }>
const rooms = new WeakMap<SiteIndex, SelectRoom>()
export function selectRoom(index: SiteIndex): SelectRoom {
  const had = rooms.get(index)
  if (had) return had
  const all = [...generationRuns(index), ...poolingRuns(index)]
  const tasks = TASKS.map((t) => t.id).filter((t) => all.some((r) => r.task === t))
  const plats = [...new Set(all.map(platformKey))]
  const [rngd, gpus] = [plats.filter((k) => family(partsOf(k).hw) === 'rngd'), plats.filter((k) => family(partsOf(k).hw) !== 'rngd')]
  const hws = [...new Set(gpus.map((k) => partsOf(k).hw))]
  const uniq = (xs: readonly string[]) => [...new Set(xs)]
  const room: SelectRoom = {
    layout: Math.max(0, ...all.map((r) => (r.layout || '').length)),
    task: tasks.map(taskName),
    scen: Object.fromEntries(tasks.map((t) => [t, shapeChoices(shapeOptions(all.filter((r) => r.task === t)), t).map((c) => c.label)])),
    rngd: uniq(rngd.map((k) => versionLabel(k, FURIOSA, rngd))),
    hw: uniq(hws.sort((a, b) => famOrder(a) - famOrder(b)).map((h) => gpuLabel(h, hws))),
    ver: uniq([NEWEST, ...gpus.map((k) => versionLabel(k, VLLM, gpus.filter((x) => partsOf(x).hw === partsOf(k).hw)))]),
    dev: ['match', 'best', ...uniq(all.map((r) => String(r.n)))].map(devLabel),
    metric: uniq(tasks.flatMap((t) => runMetricsFor(t).map((m) => m.label))),
  }
  rooms.set(index, room)
  return room
}

// ---- the band --------------------------------------------------------------------------------------------------------

const labelOf = (c: { value: string; options: readonly Choice[] }) => c.options.find((o) => o.value === c.value)?.label

// The Devices choice inside a line: "devices same as RNGD", "devices best per side", "×2 both sides".
const devLine = (label: string | undefined) => (label === undefined ? '' : label.startsWith('×') ? label : `devices ${label[0]?.toLowerCase()}${label.slice(1)}`)

export function setupGroups(s: SummaryScenario): SetupGroup[] {
  const task = s.task ?? ''
  const rngd = s.rngdChoices.map((c) => c.value)
  const { hw, version } = gpuChoice(s)
  const taskOf: SetupSelect = { key: 'task', label: 'Task', value: task, options: s.tasks.map((t) => ({ value: t, label: taskName(t) })), widest: s.room.task }
  const shape: SetupSelect = {
    key: 'scen',
    label: 'Shape',
    said: shapeControlLabel(task),
    value: s.shape ?? '',
    options: shapeChoices(s.shapes, task).map((c) => ({ value: c.key, label: c.label })),
    widest: s.room.scen[task] ?? [],
  }
  const furiosa: SetupSelect = { key: 'rngd', label: FURIOSA, value: s.rngd ?? '', options: rngd.map((k) => ({ value: k, label: versionLabel(k, FURIOSA, rngd) })), widest: s.room.rngd }
  const gpu: SetupSelect = { ...hw, widest: s.room.hw }
  const ver: SetupSelect = { ...version, widest: s.room.ver }
  const dev: SetupSelect = { key: 'dev', label: 'Devices', value: s.dev.shown, options: s.devChoices, widest: s.room.dev }
  const [f, g, v] = [labelOf(furiosa), labelOf(gpu), labelOf(ver)]
  const said = (own: string, x: string) => (x === NEWEST ? 'newest version per model' : /^\d/.test(x) ? `${own} ${x}` : x)
  const sides = [f === undefined ? undefined : `RNGD, ${said(FURIOSA, f)}`, g === undefined ? undefined : `${g}${v === undefined ? '' : `, ${said('vLLM', v)}`}`].filter((x) => x !== undefined)
  return [
    { id: 'scenario', title: 'Scenario', line: [labelOf(taskOf), labelOf(shape)].filter((x) => x !== undefined).join(', '), controls: [taskOf, shape] },
    { id: 'compare', title: 'Compare', line: `${sides.join(' vs ')}${sides.length ? '; ' : ''}${devLine(labelOf(dev))}`, controls: [furiosa, gpu, ver, dev] },
  ]
}
