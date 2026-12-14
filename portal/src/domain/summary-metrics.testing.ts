// For tests only: every run of the reference site with its points, and what the old RNGD vs GPU page itself worked out
// on the links of tests/links/summary.txt (scripts/summary-samples-s5-metrics.mjs wrote the sample from task 1's reader,
// slice 5 task 3). The metric list's tests compare the new functions with the old ones on every run here, and with the
// numbers the old page used on the links.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { Point, RunFile, RunSummary } from '../data/types'
import sample from '../data/samples/summary-metrics.sample.json'
import { oldViewer, type OldViewer } from './old-viewer.testing'

export const RUNS = sample.runs as unknown as RunSummary[]
const FILES = sample.files as unknown as Record<string, RunFile>

// A setting of the old page that changes a number: the task, shape, metric, SLO, rack power and the kw_ keys a link
// asked for (the first link that had it is named).
export interface OldSetting {
  link: string
  task: string
  shape: string
  metric: string
  slo: number
  rackKw: number
  kw: Record<string, string>
}
export interface OldSide {
  run: number
  n: number
  v: number | null
  ge: boolean
}
// A model the old page ranked (summary.js:89-96), unrounded.
export interface OldRanked {
  at: number
  model: string
  rngd: OldSide
  gpu: OldSide
  perBatch: number | null
  single: number | null
  ratio: number | null
}

export const SETTINGS = sample.settings as unknown as OldSetting[]
export const RANKED = sample.ranked as unknown as OldRanked[]
// [setting, run, the old M.f's value or null] for every run the old page evaluated at its count (summary.js:84).
export const EVALUATED = sample.evaluated as unknown as [number, number, { v: number | null; ge: boolean } | null][]

export function runAt(i: number): RunSummary {
  const r = RUNS[i]
  if (!r) throw new Error(`no sample run ${i}`)
  return r
}

const decoded = new Map<string, Point[]>()
// A run's points, decoded as the portal loads them.
export function runPoints(id: string): Point[] {
  let p = decoded.get(id)
  if (!p) {
    const file = FILES[id]
    if (!file) throw new Error(`no sample run file ${id}`)
    p = decodeRunFile(file).points
    decoded.set(id, p)
  }
  return p
}

// A run's points at a shape, as pointsAt gives them to the page.
export function shapePoints(id: string, shape: string): Point[] {
  return pointsAt(runPoints(id), shape)
}

// The old viewer with every sample run's points set, each made by the old toPoint from the recorded row, and those old
// points by run, in the file's row order.
export function oldWithPoints(): { old: OldViewer; points: Record<string, object[]> } {
  const old = oldViewer()
  const points: Record<string, object[]> = {}
  for (const [id, file] of Object.entries(FILES))
    points[id] = file.rows.map((row) => old.toPoint(Object.fromEntries(file.cols.map((c, i) => [c, row[i]]))))
  old.setPoints(points)
  return { old, points }
}
