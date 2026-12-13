// For tests only: the custom Y sample scripts/explorer-samples-s4-formula.mjs copied from the reference site, and the
// old Explorer's facts for its links (read by scripts/explorer-old.mjs, slice 4 task 1). Expected values come from here.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { Point, RunFile, RunSummary } from '../data/types'
import sample from '../data/samples/explorer-formula.sample.json'

const RUNS = sample.runs as unknown as RunSummary[]
const FILES = sample.files as unknown as Record<string, RunFile>

// The old formula panel as drawn (explorer.js:488-500), with the old parser's own result.
export interface OldFormulaPanel {
  name: string
  formula: string
  validity: string // "✓ valid" or the old message
  validityClass: 'ok' | 'fail'
  params: string[]
  pointValues: string[] // the point values, then the functions as one text
  rows: { label: string; fields: { key: string; value: string }[] }[]
  caption: string | null
  compiled: { params: string[]; error: string | null }
}

export interface FormulaLink {
  name: string
  old: string
  new: string
  settings: Record<string, string>
  shape: string
  x: string
  y: string
  // The runs the old page drew, in its order.
  shown: string[]
  // Per run with a curve: the points the old page plotted, [batch, x, y], unrounded. A run with no plotted point has
  // no entry.
  plotted: Record<string, [number, number, number][]>
  // The old Batches metric: its key, its tile's label and its heading.
  batchesMetric: { key: string; tile: string; heading: string }
  // The old Batches table on the custom metric, as written, a column per run shown; none on a link with Y not custom.
  batchesCustom: { batch: string; cells: string[] }[] | null
  formula: OldFormulaPanel | null
}

export const FORMULA_LINKS = sample.links as unknown as FormulaLink[]

export function formulaLink(part: string): FormulaLink {
  const found = FORMULA_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} custom Y links named like "${part}"`)
  return found[0] as FormulaLink
}

export function formulaRun(id: string): RunSummary {
  const r = RUNS.find((x) => x.id === id)
  if (!r) throw new Error(`no sample run ${id}`)
  return r
}

export function formulaPoints(id: string, shape: string): Point[] {
  const file = FILES[id]
  if (!file) throw new Error(`no sample run file ${id}`)
  return pointsAt(decodeRunFile(file).points, shape)
}

// The runs a link draws, in its order, each with its points at the link's shape.
export function formulaDrawn(l: FormulaLink): { run: RunSummary; points: Point[] }[] {
  return l.shown.map((id) => ({ run: formulaRun(id), points: formulaPoints(id, l.shape) }))
}
