// The Data page's three kinds of CSV (slice 7; D118, D119): the runs list, and one file of every point per platform
// and per model, each built on the click from the filters the page shows then, in the data form (no BOM, LF, a final
// LF: the old page's bytes) through the portal's one cell rule. Pure: the page loads the run files and saves.
import type { LoadedRun, RunSummary } from '../../data/types'
import { csvText, DATA_CSV, type CsvValue } from '../../export/csv'
import { platformKey } from '../platforms'
import { filterRuns, type DataFilters } from './filters'

// The runs CSV's columns (data.js:5), and the run columns that start each row of a points CSV, in their own order,
// `id` written as run_id (data.js:19, :24).
export const RUN_COLUMNS = ['kind', 'task', 'model_id', 'hw', 'n', 'layout', 'backend', 'ver', 'date', 'num_points', 'failed', 'flags', 'variant', 'id'] as const
export const POINT_RUN_COLUMNS = ['model_id', 'task', 'kind', 'hw', 'n', 'layout', 'backend', 'ver', 'date', 'variant', 'flags', 'id'] as const
type RunColumn = (typeof RUN_COLUMNS)[number] | (typeof POINT_RUN_COLUMNS)[number]
const cellOf = (r: RunSummary, c: RunColumn): CsvValue => r[c]
// Every Data file is written in the data form: no BOM, LF, a final LF (D118).
const dataText = (rows: readonly (readonly CsvValue[])[]) => csvText(rows, DATA_CSV)

// The runs CSV is always named so, whatever the filters (data.js:78).
export const RUNS_CSV_NAME = 'furiosa-perf-runs.csv'
// A model's file: runs of characters other than letters, digits, _, . and - become one "-" (data.js:81); a platform's
// (hw|backend|ver) the same with "_" (data.js:85). `\w` is ASCII only, as in the old page: other letters are replaced.
export const modelCsvName = (model: string) => `furiosa-perf_${model.replace(/[^\w.-]+/g, '-')}.csv`
export const platformCsvName = (key: string) => `furiosa-perf_${key.replace(/[^\w.-]+/g, '_')}.csv`

// The head line, then one row per run in the order given; the date in full; flags joined by spaces (data.js:13-15).
export function runsCsv(runs: readonly RunSummary[]): string {
  return dataText([RUN_COLUMNS, ...runs.map((r) => RUN_COLUMNS.map((c) => cellOf(r, c)))])
}

// Every point of the runs given, one row each, the run it came from first (data.js:20-27). The columns after the run
// columns are every raw key of every point, first seen: the runs in the order given, each run's points in its file's
// order, each point's keys as the old page enumerated them (Object.keys of the point rebuilt from the row, so a key
// that reads as a whole number comes first, as in a JavaScript object). The loaded map's own order plays no part (its
// order is the sorted ids). Empty where a point lacks a key or holds null. A run whose file is not loaded fails, so no
// file is ever built from part of its runs.
export function pointsCsv(runs: readonly RunSummary[], loaded: ReadonlyMap<string, LoadedRun>): string {
  const pointsOf = (r: RunSummary) => {
    const file = loaded.get(r.id)
    if (!file) throw new Error(`${r.id}: run file not loaded`)
    return file.points
  }
  const cols: string[] = []
  const seen = new Set<string>()
  for (const r of runs) {
    for (const p of pointsOf(r)) {
      for (const c of Object.keys(p.raw)) {
        if (seen.has(c)) continue
        seen.add(c)
        cols.push(c)
      }
    }
  }
  // A column a run lacks is empty in its rows (D119): read as the point's own, never through the prototype, so a column
  // named constructor or toString is empty there too (slice 7 task 9, Codex code review #1).
  const head = [...POINT_RUN_COLUMNS.map((c) => (c === 'id' ? 'run_id' : c)), ...cols]
  const rows = runs.flatMap((r) => pointsOf(r).map((p) => [...POINT_RUN_COLUMNS.map((c) => cellOf(r, c)), ...cols.map((c) => (Object.hasOwn(p.raw, c) ? p.raw[c] : undefined))]))
  return dataText([head, ...rows])
}

// A file to save: its name and text.
export interface DataFile {
  name: string
  text: string
}
// A tile's file is asked for by its kind and raw key (D115).
export interface TileRef {
  kind: 'platform' | 'model'
  key: string
}

// The runs CSV for the filters applied: every filtered run in index order, not the table's order (data.js:78).
export function runsFile(index: readonly RunSummary[], applied: DataFilters): DataFile {
  return { name: RUNS_CSV_NAME, text: runsCsv(filterRuns(index, applied)) }
}

// The runs a tile's file holds: the filtered runs with that model (every organisation's) or platform (every model and
// device count), in index order (data.js:80, :84). The page loads these runs' files, then calls tileFile.
export function tileRuns(index: readonly RunSummary[], applied: DataFilters, tile: TileRef): RunSummary[] {
  const match = tile.kind === 'model' ? (r: RunSummary) => r.model === tile.key : (r: RunSummary) => platformKey(r) === tile.key
  return filterRuns(index, applied).filter(match)
}
export function tileFile(index: readonly RunSummary[], applied: DataFilters, tile: TileRef, loaded: ReadonlyMap<string, LoadedRun>): DataFile {
  return {
    name: tile.kind === 'model' ? modelCsvName(tile.key) : platformCsvName(tile.key),
    text: pointsCsv(tileRuns(index, applied, tile), loaded),
  }
}
