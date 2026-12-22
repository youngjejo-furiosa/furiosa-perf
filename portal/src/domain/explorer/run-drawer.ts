// The run drawer (D46; Codex 7): one run on the chart, at Explorer's shape. Its head, the stepper over its batches,
// the batch shown and that batch's numbers, how the run was measured (slice 1's Run method, at the batch shown), the
// command recorded under that batch's own shape and batch key, and the settings of the Run details link. Pure: the
// drawer only draws what this returns.
import { pointsAt, shapeLabel } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { AXES, explorerMetrics, type MetricContext, type MetricDef } from '../metrics'
import { num } from '../numbers'
import { batchCommand, buildRunMethod, type DrawerStep, type RunMethodModel } from '../run-method'
import { taskName } from '../scenario'
import { SEPARATOR, type Separator } from '../separator'
import { copyName } from './batches'
import { nameParts, runName, runShortName } from './series'

// The batch shown's numbers: failed (with its recorded reason, if any), or one row per figure as Batches writes its
// cells.
export interface DrawerNumbers {
  conc: number
  failed: { reason: string | undefined } | undefined
  rows: readonly { label: string; text: string }[]
  // Embedding and Rerank (pooling/drawer.ts): what a failed point still says, a sentence each.
  notes?: readonly string[]
}

export interface RunDrawerModel {
  run: RunSummary
  step: DrawerStep // what one measured point is called: "batch", or "concurrency" on Embedding and Rerank
  title: string // "RNGD ×4 · furiosa-llm 2026.4.0"
  lines: readonly [string, string] // model · task · shape; kind · measured … UTC · 8 batches, none failed
  batches: readonly number[] // this run's batches at the shape, in order, failed ones included
  batch: number | undefined // the batch shown
  note: string | undefined // "This run has no b256; b1 is shown."
  previous: number | undefined
  next: number | undefined
  numbers: DrawerNumbers | undefined
  method: RunMethodModel // slice 1's, at Explorer's shape and the batch shown
  // The batch shown's own command, stored under its exact shape and batch key; null when it recorded none. Never
  // another batch's: Run details falls back to the first batch with a command (method.picked); the drawer does not.
  command: { conc: string; command: string } | null
  details: Record<string, string> // id, scen, b: the settings of the Run details link
}

// The reason a failed batch recorded; none when it recorded nothing (as Batches reads it).
function reasonOf(p: Point): string | undefined {
  const r = p.raw['fail_reason']
  return r === undefined || r === null || r === '' || r === false ? undefined : String(r)
}

// One batch's numbers: TPS / User as the chart's X reads it, then every built metric of the shared list in its order,
// each formatted as Batches formats its cell and named as "copy all metrics" names it (a latency or power with its
// unit). A failed batch has no values, as its Batches cells read "failed".
function numbersOf(p: Point, run: RunSummary, ctx: MetricContext, metrics: readonly MetricDef[]): DrawerNumbers {
  const conc = num(p.conc)
  if (!p.ok) return { conc, failed: { reason: reasonOf(p) }, rows: [] }
  return {
    conc,
    failed: undefined,
    rows: [
      { label: AXES.tps_user.label, text: formatNumber(AXES.tps_user.value(p)) },
      ...metrics.filter((m) => m.built).map((m) => ({ label: copyName(m, ctx), text: formatNumber(m.value(p, run, ctx)) })),
    ],
  }
}

// "measured 24 Nov 2026 03:00 UTC", or "no date recorded": the run's name with its date and time, less the name.
export function measuredText(run: RunSummary, separator: Separator = 'dot'): string {
  return runName(run, new Set(['date', 'time']), 'run', separator).slice(runShortName(run).length + SEPARATOR[separator].length)
}

// "8 batches, none failed", "7 batches, 1 failed", "1 batch, none failed".
function batchCount(points: readonly Point[]): string {
  const failed = points.filter((p) => !p.ok).length
  return `${points.length} ${points.length === 1 ? 'batch' : 'batches'}, ${failed ? `${failed} failed` : 'none failed'}`
}

// The drawer for one run at Explorer's shape, with the batch selected on the page (`b`), if any.
//
// The batch shown: the selected batch when this run measured it, whether or not it recorded a command (Codex 7);
// otherwise the batch Run details would show, the first with a recorded command (run.js:61); and when no batch of the
// run at this shape recorded one, its first batch. A selected batch the run lacks is said in `note`. The stepper
// starts at the batch shown. `metrics` is the page's list (explorerMetrics: the custom metric only while Y is custom;
// Codex 6).
export function buildRunDrawer(
  run: RunSummary,
  loaded: LoadedRun,
  shape: string,
  selected: number | undefined,
  ctx: MetricContext,
  metrics: readonly MetricDef[] = explorerMetrics(),
): RunDrawerModel {
  const points = pointsAt(loaded.points, shape)
  const batches = points.map((p) => num(p.conc))
  const has = selected !== undefined && batches.includes(selected)
  // Run details' pick when it is asked for no batch: the first with a recorded command.
  const firstWithCommand = buildRunMethod(run, loaded, { shape }).picked
  const batch = has ? selected : firstWithCommand ? num(firstWithCommand.conc) : batches[0]
  const at = batch === undefined ? -1 : batches.indexOf(batch)
  const method = buildRunMethod(run, loaded, { shape, batch: batch === undefined ? undefined : String(batch) })
  const task = taskName(run.task)
  return {
    run,
    step: 'batch',
    title: runName(run, new Set(['backend', 'version', 'variant'])),
    lines: [[run.model, task, shapeLabel(shape, run.task)].join(' · '), [run.kind, measuredText(run), batchCount(points)].join(' · ')],
    batches,
    batch,
    note: selected !== undefined && !has && batch !== undefined ? `This run has no b${selected}; b${batch} is shown.` : undefined,
    previous: at > 0 ? batches[at - 1] : undefined,
    next: at >= 0 && at < batches.length - 1 ? batches[at + 1] : undefined,
    numbers: at >= 0 ? numbersOf(points[at] as Point, run, ctx, metrics) : undefined,
    method,
    command: batch === undefined ? null : batchCommand(method, String(batch)),
    details: { id: run.id, scen: shape, ...(batch === undefined ? {} : { b: String(batch) }) },
  }
}

// The run switcher's names (D46 item 2; slice 3 task 9): each run on the chart as the drawer's title names it (backend,
// version and any changed option), plus the fewest parts that tell it from the other runs (the measured day or time),
// as Batches' column heads do.
export function drawerRunNames(runs: readonly RunSummary[], separator: Separator = 'dot'): string[] {
  const parts = nameParts(runs, ['backend', 'version', 'variant'])
  return runs.map((run, i) => runName(run, parts[i] ?? new Set(), 'run', separator))
}
