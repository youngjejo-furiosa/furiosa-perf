// Releases' setup, the selects of the band under the title (layout plan, task 5): Scenario (Task, Shape) and Compare
// (Devices). Pure. Each select has one width, that of the longest option the site's index can give it; Shape's is the
// longest of the task that is open, as on RNGD vs GPU (summary/setup.ts).
import type { SiteIndex } from '../../data/types'
import type { Choice, SelectControl } from '../controls'
import { byLayout, countLabel } from '../layout'
import { family } from '../platforms'
import { runMetricsFor } from '../run-metrics'
import { shapeChoices, shapeControlLabel } from '../run-method'
import { TASKS, shapeOptions, taskName, type TaskId } from '../scenario'
import { generationRuns } from '../versions'
import type { ReleasesScenario } from './state'

export type ReleaseSetupKey = 'task' | 'scen' | 'dev'
export interface ReleaseSetupSelect extends SelectControl<ReleaseSetupKey> {
  /** The spoken name, where it says more than the label drawn. */
  said?: string
  /** Every label the site's index can put in it, for Shape in the task that is open: its width is the longest's. */
  widest: readonly string[]
}
export interface ReleaseSetupGroup {
  id: 'scenario' | 'compare'
  title: string
  /** What is chosen, in one line, for a narrow page, where the selects are in a sheet. */
  line: string
  controls: readonly ReleaseSetupSelect[]
}

/** Devices: every count, or one. */
export const devChoices = (counts: readonly number[]): Choice[] => [{ value: 'all', label: 'All device counts' }, ...counts.map((n) => ({ value: String(n), label: `RNGD ×${n}` }))]

/** The runs the page compares from: RNGD's, on the tasks that generate text. */
export const releaseRuns = (index: SiteIndex) => generationRuns(index).filter((r) => family(r.hw) === 'rngd')
const GENERATION: readonly TaskId[] = ['text', 'image-text']
export const releaseTasks = (runs: ReturnType<typeof releaseRuns>): TaskId[] => TASKS.map((t) => t.id).filter((t) => GENERATION.includes(t) && runs.some((r) => r.task === t))

/** Every label the index can put in each select, the metric's on the card's bar included; Shape's by task; and every model and
 *  count, layouts included, it can put in the table, for its columns' widths (blocks/change-grid.tsx). */
export type ReleaseRoom = Readonly<Record<'task' | 'dev' | 'metric', readonly string[]> & { scen: Readonly<Record<string, readonly string[]>>; models: readonly string[]; counts: readonly string[] }>
const rooms = new WeakMap<SiteIndex, ReleaseRoom>()
export function releaseRoom(index: SiteIndex): ReleaseRoom {
  const had = rooms.get(index)
  if (had) return had
  const runs = releaseRuns(index)
  const tasks = releaseTasks(runs)
  const counts = [...new Set(runs.map((r) => r.n))].sort((a, b) => a - b)
  const room: ReleaseRoom = {
    models: [...new Set(runs.map((r) => r.model))],
    counts: [...new Set([...runs].sort((a, b) => a.n - b.n || byLayout(a.layout, b.layout)).map((r) => countLabel(r.n, r.layout)))],
    task: tasks.map(taskName),
    scen: Object.fromEntries(tasks.map((t) => [t, shapeChoices(shapeOptions(runs.filter((r) => r.task === t)), t).map((c) => c.label)])),
    dev: devChoices(counts).map((c) => c.label),
    metric: [...new Set(tasks.flatMap((t) => runMetricsFor(t).map((m) => m.label)))],
  }
  rooms.set(index, room)
  return room
}

const labelOf = (c: { value: string; options: readonly Choice[] }) => c.options.find((o) => o.value === c.value)?.label

export function releaseSetup(s: ReleasesScenario): ReleaseSetupGroup[] {
  const task = s.task ?? ''
  const taskOf: ReleaseSetupSelect = { key: 'task', label: 'Task', value: task, options: s.tasks.map((t) => ({ value: t, label: taskName(t) })), widest: s.room.task }
  const shape: ReleaseSetupSelect = {
    key: 'scen',
    label: 'Shape',
    said: shapeControlLabel(task),
    value: s.shape ?? '',
    options: shapeChoices(s.shapes, task).map((c) => ({ value: c.key, label: c.label })),
    widest: s.room.scen[task] ?? [],
  }
  const dev: ReleaseSetupSelect = { key: 'dev', label: 'Devices', value: s.dev.shown, options: devChoices(s.devs), widest: s.room.dev }
  return [
    { id: 'scenario', title: 'Scenario', line: [labelOf(taskOf), labelOf(shape)].filter((x) => x !== undefined).join(', '), controls: [taskOf, shape] },
    { id: 'compare', title: 'Compare', line: labelOf(dev) ?? '', controls: [dev] },
  ]
}
