// Export: what the files say (D72, D74, D76; slice 4 task 10). The file names, as the old page's (explorer.js:447-449,
// :485-486); the CSV, the Batches table as shown under the three basis lines; the words of the picture; and when each
// file can be written. Pure: the page's export (task 11) draws the picture from these and saves the files.
import { parseShape } from '../../data/shapes'
import { basisText, type Basis } from './basis'
import { batchesFailureText, batchesSloText, copyName, type BatchesModel } from './batches'
import type { RackModel } from './rack'
import type { ExplorerScenario } from './state'

type Named = Pick<ExplorerScenario, 'model' | 'shape' | 'x' | 'y' | 'slo' | 'tableMetric'>

// Every run of characters other than letters, digits, ".", "_" and "-" turned into one "-", as the old names
// (explorer.js:449).
const safe = (name: string) => name.replace(/[^\w.-]+/g, '-')

// "<model>_<ISL>-<OSL>[-<image>]": the old fileBase (explorer.js:447), the image kept in every name, the combined one's
// too (Codex 15).
export function fileBase(s: Pick<Named, 'model' | 'shape'>): string {
  const { isl, osl, img } = parseShape(s.shape ?? '')
  return safe([s.model ?? '', `${isl}-${osl}${img ? `-${img}` : ''}`].join('_'))
}

// The picture's file: the curve's, "<base>_<Y key>_vs_<X key>"; with the rack chart on, the one file of both (question
// 3), "<base>_<Y key>_and_rack_slo<SLO>_<rack kW>kW". Numbers as JavaScript writes them, as the old names did.
export function pictureName(s: Named, rack: Pick<RackModel, 'rackKw'> | undefined, kind: 'png' | 'svg'): string {
  const tail = rack === undefined ? `${s.y.id}_vs_${s.x}` : `${s.y.id}_and_rack_slo${s.slo}_${rack.rackKw}kW`
  return `${safe(`${fileBase(s)}_${tail}`)}.${kind}`
}

// The CSV's file: "<base>_<Batches metric key>_batches.csv".
export function csvName(s: Named): string {
  return `${safe(`${fileBase(s)}_${s.tableMetric.id}_batches`)}.csv`
}

// One CSV cell (RFC 4180): quoted when it holds a comma, a quote or a line break, the quote doubled. A text cell a
// spreadsheet would read as a formula (=, +, -, @ first) gets an apostrophe first; a number is written as it is.
function cell(v: string | number): string {
  const s = typeof v === 'number' ? String(v) : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// The table as shown (D74, question 4): one row per basis line, then "Batches: <metric>", the metric named as the
// table's head names it, with its unit where the name has none (as "copy all metrics" names it); an empty row; the head
// ("Batch", then each run's full name, in the table's order); one row per batch, the batch a plain number, each value
// unrounded, "failed" for a failed batch, empty where a run has no such batch or no value; then, after an empty row, the
// lines under the table: where the SLO falls, and the failed batches' reasons. UTF-8 with a byte-order mark, so a
// spreadsheet reads "×" and "·"; rows end in CRLF.
export function batchesCsv(basis: Basis, batches: BatchesModel): string {
  const rows: (string | number)[][] = [
    ...basisText(basis).map((l) => [l]),
    [`Batches: ${copyName(batches.metric, { scale: batches.scale })}`],
    [''],
    ['Batch', ...batches.columns.map((c) => (c.sub ? `${c.title} · ${c.sub}` : c.title))],
    ...batches.rows.map((r) => [
      r.conc,
      ...r.cells.map((c) => (c.kind === 'failed' ? 'failed' : c.kind === 'value' && c.value !== null ? c.value : '')),
    ]),
    [''],
    [batchesSloText(batches)],
  ]
  const failed = batchesFailureText(batches)
  if (failed !== undefined) rows.push([failed])
  return `\uFEFF${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`
}

// A piece of a basis line, for wrapping: a run's name and the multiple are kept whole where a break elsewhere fits.
export interface TextPart {
  text: string
  whole: boolean
}

// The picture's words (D72): the three basis lines, as text and as parts; with the rack chart on, its column's heading,
// lines, the sentence in place of the bars when there are none, and its note; then the lines under the chart, in the
// page's order (the text-only line, the shared-colour line).
export interface PictureText {
  lines: readonly [string, string, string]
  parts: readonly [readonly TextPart[], readonly TextPart[], readonly TextPart[]]
  rack: { heading: string; lines: readonly string[]; empty: string | undefined; note: string } | undefined
  notes: readonly string[]
}

export function pictureText(basis: Basis, rack: RackModel | undefined, notes: readonly (string | undefined)[]): PictureText {
  const [a, b, c] = basis.lines.map((parts) => parts.map((p) => ({ text: p.text, whole: p.kind !== 'text' })))
  return {
    lines: basisText(basis),
    parts: [a ?? [], b ?? [], c ?? []],
    rack: rack && { heading: rack.heading, lines: rack.lines, empty: rack.empty, note: rack.note },
    notes: notes.filter((n): n is string => n !== undefined && n !== ''),
  }
}

// What decides whether a file can be written (D71; Codex 13, 14).
export interface ExportInput {
  // The run files' state as the page holds them.
  files: 'loading' | 'ready' | 'failed'
  // Some file the address asks for is still on its way while others are shown (a Pick runs… tick, a text-only line's
  // Text file): a file written now would hold fewer runs than the address names (Codex 14).
  refreshing: boolean
  // Nothing is drawn yet: the resolver, or Best per side's scores, not in.
  waiting: boolean
  // The chart's lines and the rack chart's bars as drawn.
  series: readonly { curve: readonly unknown[] }[]
  rackBars: number
  // The chart's Y scale: on a log axis the kit leaves a point at zero or below off (D57), so only a point above zero
  // is drawn there (slice 4 task 12: a custom Y below zero everywhere offered a picture the kit had not drawn).
  yScale?: 'linear' | 'log'
  // Batches as shown; undefined while it is not.
  batches: { columns: readonly unknown[]; rows: readonly unknown[] } | undefined
}

// The picture once every file is in and something is drawn: a point on the curve or a bar; the CSV once every file is
// in and the table has a row, whatever the chart draws (Codex 13: a custom Y with a parameter empty draws nothing,
// while Batches on another metric has its readings).
// A point the kit draws: any on a linear axis, one whose y is above zero on a log axis.
function drawnOn(yScale: ExportInput['yScale'], p: unknown): boolean {
  if (yScale !== 'log') return true
  const y = (p as { y?: unknown } | null)?.y
  return typeof y === 'number' && y > 0
}

// Whether the kit draws a curve at all: one point it draws (task 13; the slice's code review, finding 3). The page hands
// it to the picture's copy, which asks the kit's drawing for a curve only then, so a rack chart beside a curve the kit
// leaves off a log axis is still pictured.
export function curveDrawn(series: ExportInput['series'], yScale: ExportInput['yScale']): boolean {
  return series.some((s) => s.curve.some((p) => drawnOn(yScale, p)))
}

export function exportReady(i: ExportInput): { picture: boolean; csv: boolean } {
  const settled = i.files === 'ready' && !i.refreshing && !i.waiting
  return {
    picture: settled && (curveDrawn(i.series, i.yScale) || i.rackBars > 0),
    csv: settled && i.batches !== undefined && i.batches.columns.length > 0 && i.batches.rows.length > 0,
  }
}

// The one line the Export menu shows while an item it holds cannot run (D71; Codex 14; task 11): why, in the page's
// words. A wait first, whatever is drawn, since what is drawn may change once the files are in; then a failure; then
// what is missing. None when every file can be written.
export function exportWhy(i: ExportInput): string | undefined {
  if (i.files === 'failed') return 'The run files could not be loaded.'
  if (i.files === 'loading' || i.refreshing || i.waiting) return 'Waiting for the run files.'
  const { picture, csv } = exportReady(i)
  if (picture && csv) return undefined
  if (!picture && !csv) return 'No run is drawn.'
  return picture ? 'Batches has no row.' : 'No measured point to draw.'
}
