import {
  detailsKey,
  oldDetailsKey,
  parseShape,
  pointsAt,
  shapeLabel,
  type LoadedRun,
  type RunSummary,
  type Value,
} from '../data'
import { portable, serverOf, splitOptions, type ServerCommand } from './commands'
import { backendLabel, hwName } from './platforms'

// How one run was measured: the rules of Run details, kept apart from the drawing so tests and the comparison with
// the old viewer check them. Every rule follows run.js:39-86.

// '<hardware> ×n[ layout], <backend> <version>, <kind>, <task>[, variant], measured <YYYY-MM-DD HH:MM> UTC'
// (run.js:84-85). A run with no date reads 'measured  UTC', as in the old viewer.
export function runLine(run: RunSummary): string {
  return (
    `${hwName(run.hw)} ×${run.n}` +
    (run.layout ? ` ${run.layout}` : '') +
    `, ${backendLabel(run.backend)} ${run.ver}, ${run.kind}, ${run.task}` +
    (run.variant ? `, ${run.variant}` : '') +
    `, measured ${(run.date || '').replace('T', ' ').slice(0, 16)} UTC`
  )
}

// The shape shown: the asked one if the run has it, else 1024/1024, else the first; none when the run has no shape
// (run.js:44).
export function runShape(run: RunSummary, asked: string | undefined): string | undefined {
  const shapes = run.shapes || []
  if (asked !== undefined && shapes.includes(asked)) return asked
  return shapes.includes('1024/1024') ? '1024/1024' : shapes[0]
}

// The settings of the Explorer the back link opens: the run's model and task, and the shape shown, if any (run.js:81).
// On Embedding and Rerank the shape goes as its request and its input length, which is all that view reads (the old
// page's link carried `scen` there too, and opened the default request and length).
export function explorerLink(run: RunSummary, asked: string | undefined): Record<string, string> {
  const scen = runShape(run, asked)
  const at = { model: run.model, task: run.task }
  if (!scen) return at
  if (run.task !== 'embedding' && run.task !== 'rerank') return { ...at, scen }
  const { isl, batch } = parseShape(scen)
  return { ...at, batch: String(batch || 1), len: String(isl) }
}

// One shape a reader can pick, as the old tiles name it (run.js:70): its label, and a second line saying what the
// numbers are.
export interface ShapeChoice {
  key: string
  label: string
  kind: ShapeKind
}
export type ShapeKind = 'ISL / OSL' | 'ISL, texts per request' | 'ISL, documents per query'
export const shapeKind = (task: string): ShapeKind => (task === 'rerank' ? 'ISL, documents per query' : task === 'embedding' ? 'ISL, texts per request' : 'ISL / OSL')
// The label of a shape select: "Shape (ISL / OSL)".
export const shapeControlLabel = (task: string): string => `Shape (${shapeKind(task)})`

// Shapes as a reader picks them, in the order given: Run details lists a run's shapes, Explorer a model's.
export function shapeChoices(keys: readonly string[], task: string): ShapeChoice[] {
  return keys.map((key) => ({
    key,
    label: shapeLabel(key, task),
    kind: parseShape(key).batch ? shapeKind(task) : 'ISL / OSL',
  }))
}

// One batch of the shape shown: a row of the batch table.
export interface BatchRow {
  // The concurrency as text, String(concurrency): what the row shows after 'b', and what `b` in the address is
  // compared with, exactly (run.js:61).
  conc: string
  ok: boolean
  // Portable, on one line; null when the batch recorded none.
  command: string | null
  // The options of this batch's command that not every recorded command of the shape has.
  ownOptions: string[]
  params: Record<string, unknown>
  // The batch whose full command is shown above the table.
  picked: boolean
}

export interface RunMethodModel {
  shapes: ShapeChoice[]
  shape: string | undefined
  server: ServerCommand | null
  // The client that measured: the run's own name for it, else 'vllm bench serve' when the first command says so.
  client: string
  hasCommands: boolean
  // Batches of the shape with no command.
  missingCommands: number
  picked: { conc: string; command: string } | null
  batches: BatchRow[]
  paramColumns: string[]
  environment: [key: string, value: unknown][]
}

// What a run recorded of how each concurrency of one shape was measured: its client command, portable, and what the client
// recorded about it. The one reader of both, for Run details and for the rate a point was sent at (pooling/rate.ts).
//
// Commands and parameters are keyed by shape and concurrency (site.py _point_key). Data written before that keyed them by
// ISL, OSL and concurrency only; it is read that way when this shape is the run's only one at its ISL and OSL, since
// otherwise the entry may be another shape's.
export interface ShapeRecord {
  commandOf(conc: Value | undefined): string | null
  paramsOf(conc: Value | undefined): Record<string, unknown> | undefined
}
export function shapeRecord(run: RunSummary, loaded: LoadedRun, shape: string): ShapeRecord {
  const details = loaded.details || {}
  const commands = details.commands || {}
  const params = details.params || {}
  const { isl, osl } = parseShape(shape)
  const alone = (run.shapes || []).filter((s) => parseShape(s).isl === isl && parseShape(s).osl === osl).length === 1
  const entry = <T>(table: Record<string, T>, conc: Value | undefined): T | undefined => {
    const own = table[detailsKey(shape, conc)]
    return own !== undefined || !alone ? own : table[oldDetailsKey(shape, conc)]
  }
  return {
    commandOf: (conc) => {
      const recorded = entry(commands, conc)
      return recorded ? portable(recorded) || null : null
    },
    paramsOf: (conc) => entry(params, conc),
  }
}

// Everything Run details shows below its head, for the shape and batch the address asks for (run.js:43-79).
// `asked.batch` is the raw text of `b`.
export function buildRunMethod(run: RunSummary, loaded: LoadedRun, asked: { shape?: string; batch?: string }): RunMethodModel {
  const details = loaded.details || {}
  const shape = runShape(run, asked.shape)
  // A run with no shape reads as 0/0, which no point has (run.js:46).
  const points = pointsAt(loaded.points, shape || '0/0')
  const { commandOf, paramsOf } = shapeRecord(run, loaded, shape || '0/0')

  const rowCommands = points.map((p) => commandOf(p.conc))
  const recorded = rowCommands.filter((c): c is string => c !== null)
  const lists = recorded.map(splitOptions)
  // The options of the first command that every other command also has (run.js:58).
  const shared = lists.length ? lists[0]!.filter((o) => lists.every((l) => l.includes(o))) : []
  // In the order first seen (run.js:59).
  const paramColumns = [...new Set(points.flatMap((p) => Object.keys(paramsOf(p.conc) || {})))]

  // The batch asked for if it has a command, else the first that has one (run.js:61).
  const withCommand = points.map((_, i) => i).filter((i) => rowCommands[i] !== null)
  const pickedIndex = withCommand.find((i) => String(points[i]!.conc) === asked.batch) ?? withCommand[0]

  const batches: BatchRow[] = points.map((p, i) => {
    const command = rowCommands[i]!
    return {
      conc: String(p.conc),
      ok: p.ok,
      command,
      ownOptions: command ? splitOptions(command).filter((o) => !shared.includes(o)) : [],
      params: paramsOf(p.conc) || {},
      picked: i === pickedIndex,
    }
  })
  const pickedRow = pickedIndex === undefined ? undefined : batches[pickedIndex]

  return {
    shapes: shapeChoices(run.shapes || [], run.task),
    shape,
    server: serverOf(details),
    // run.js:69 tests the first recorded command of the shape only.
    client: run.client || (recorded.length && /bench serve/.test(recorded[0]!) ? 'vllm bench serve' : ''),
    hasCommands: recorded.length > 0,
    missingCommands: points.length - recorded.length,
    picked: pickedRow ? { conc: pickedRow.conc, command: pickedRow.command! } : null,
    batches,
    paramColumns,
    environment: Object.entries(details.environment || {}),
  }
}

// The muted line above the picked batch's command (run.js:71). The shape is written as the address has it.
export function pickedCaption(model: RunMethodModel): string | null {
  return model.picked ? `Full command of b${model.picked.conc} for ${model.shape}. Click a batch below to switch.` : null
}

// The warnings of the Benchmark panel, worded as built (run.js:72-73).
export function benchmarkNotes(model: RunMethodModel): string[] {
  const notes: string[] = []
  if (!model.picked)
    notes.push('This run did not record its client command; the table shows what the client recorded about each batch instead.')
  if (model.missingCommands > 0 && model.hasCommands)
    notes.push(`${model.missingCommands} of ${model.batches.length} batches have no recorded command.`)
  return notes
}

// One batch's own command, stored under its exact shape and batch key, as the batch table holds it; null when that
// batch recorded none or the shape has no such batch. Never another batch's: the full page falls back to the first
// batch with a command (`picked`, run.js:61); the drawer, which shows a batch's numbers beside its command, does not
// (Codex 7). `conc` is the concurrency as text (BatchRow.conc).
export function batchCommand(model: RunMethodModel, conc: string): { conc: string; command: string } | null {
  const row = model.batches.find((b) => b.conc === conc)
  return row?.command ? { conc: row.conc, command: row.command } : null
}

// The run drawer's Benchmark section for the batch shown (D46): that batch's command with its caption, or the line
// that it recorded none; then slice 1's two notes, the first without its words on the batch table, which the drawer
// does not have. `conc` undefined: no batch is shown.
//
// `step`: what the drawer calls one measured point (slice 8 task 5). On Embedding and Rerank it is a concurrency, since a
// batch there is the texts of one request; the caption then leaves out the shape, which the drawer's head says.
export type DrawerStep = 'batch' | 'concurrency'
const STEPS: Readonly<Record<DrawerStep, string>> = { batch: 'batches', concurrency: 'concurrencies' }
export interface BatchMethod {
  command: { conc: string; command: string } | null
  caption: string | null // "Full command of b32 for 1024/1024"
  missing: string | null // "No command was recorded for b64."
  notes: string[]
}

export function batchMethod(model: RunMethodModel, conc: string | undefined, step: DrawerStep = 'batch'): BatchMethod {
  const command = conc === undefined ? null : batchCommand(model, conc)
  const notes: string[] = []
  if (!model.hasCommands && model.batches.length) notes.push(`This run did not record its client command for any ${step}.`)
  if (model.missingCommands > 0 && model.hasCommands)
    notes.push(`${model.missingCommands} of ${model.batches.length} ${STEPS[step]} have no recorded command.`)
  return {
    command,
    caption: command ? `Full command of b${command.conc}${step === 'batch' ? ` for ${model.shape}` : ''}` : null,
    missing: conc !== undefined && !command ? `No command was recorded for b${conc}.` : null,
    notes,
  }
}
