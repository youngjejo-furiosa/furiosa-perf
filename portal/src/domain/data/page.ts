// What the Data page shows from its filtered runs (slice 7; D113, D115, D116): the four totals, the platform and model
// tiles and the table's rows, and the page's fixed words, by the old page's rules (data.js:41-72) with the shared names
// (D111, D112). Pure: the page passes in the runs filters.ts kept.
import type { RunSummary } from '../../data/types'
import { backendLabel, hardwareLabel, platformKey, platformLabel } from '../platforms'
import { taskName } from '../scenario'
import { cmpVer } from '../versions'
import { byName, compareHardware, sortRuns } from './filters'

// The old page's words, word for word (data.js:57-72), and the two this page adds (D116). One change (feedback round 1
// task 11; portal-orch's call, 17 Dec; a listed difference, 'Run tab wording'): the tile tabs' lines said the runs were
// "shown below"; since task 10 they are on the Run tab, so the lines say so.
export const DATA_WORDS = {
  title: 'Data',
  search: { label: 'Model or version', placeholder: 'e.g. Qwen3 or 2026.4' },
  button: 'Download CSV',
  totals: ['Runs', 'Points', 'Models', 'Failed points'],
  panels: {
    platform: {
      title: 'Download by platform',
      line: 'One CSV per device and serving framework version: every point of its runs on the Run tab (all models and device counts), the run it came from first',
    },
    model: { title: 'Download by model', line: 'One CSV per model: every point of its runs on the Run tab, the run it came from first' },
  },
  heads: ['Kind', 'Task', 'Model', 'Hardware', 'Backend', 'Measured', 'Points', 'Failed', 'Server flags', 'Variant', ''],
  caption:
    'A failed point is one the run judged invalid (client error, failure rate over 5%, no output) or, for results from before the presets, one with no output. ' +
    "JSON has every recorded value of a run's points; the CSV lists the runs shown here.",
  // The table's panel title (the old panel had none; the kit Panel needs one, and it names the table) and the line
  // under the head when no run is left (the old page showed a bare head).
  runs: 'Runs',
  noRows: 'No run matches these filters.',
  // A tile's line while its file is being built (D120); the old page showed nothing.
  preparing: 'Preparing…',
  // The filter bar's name, for assistive technology only (D107: the card has no visible title).
  filters: 'Filters',
  // Each row's two links, as the old page wrote them; heard with the row's run id (the plan's Codex review, #16).
  links: { details: 'Details', json: 'JSON' },
  // Feedback round 1, task 10 (F20, Q9): the one panel the tiles and the table sit in, its title also the tab list's
  // name, and its three tabs, Platform first. The old panels' titles above still name the tile groups.
  downloadBy: 'Download by',
  tabs: { platform: 'Platform', model: 'Model', run: 'Run' },
  // Feedback round 1 task 11 (F22): each tile tab's "Sort by", its bar's name for assistive technology, and its four
  // orders, the default first.
  sortBy: 'Sort by',
  sortBars: { platform: 'Platform order', model: 'Model order' },
  tileSorts: {
    platform: { default: 'Hardware', runs: 'Most runs', points: 'Most points', newest: 'Newest run' },
    model: { default: 'Name', runs: 'Most runs', points: 'Most points', newest: 'Newest run' },
  },
} as const
// A row link's accessible name: its words, then the run id, so two rows' links are told apart (#16).
export const runLinkName = (words: string, id: string) => `${words}, ${id}`

// A tile's build (D120; the plan's Codex review, #17). What a screen reader hears from the page's status line, which
// sits outside the busy tile, so it is heard wherever focus is: the build starting, then the file saved. A failure is
// the toast's, in the old page's way of putting a failure ("Could not load the data: …") with the source's message,
// which names the run whose file could not be read.
export const preparingStatus = (name: string) => `Preparing the CSV of ${name}…`
export const savedStatus = (fileName: string) => `Saved ${fileName}.`
export const buildFailed = (message: string) => `Could not build the CSV: ${message}`

// Every count the page writes, as the old page wrote Runs, Points and Failed points: "3,232" (D113).
export const countText = (n: number) => n.toLocaleString('en-US')

export interface DataTotals {
  runs: string
  points: string
  models: string
  failed: string
}
const sum = (rows: readonly RunSummary[], pick: (r: RunSummary) => number) => rows.reduce((s, r) => s + pick(r), 0)

// Runs, Points and Failed points summed over the rows from the index; Models counts distinct short model names, as
// built, with the thousands separator from 1,000 (the old page wrote it bare; D125). With no rows, all four are 0.
export function totals(rows: readonly RunSummary[]): DataTotals {
  return {
    runs: countText(rows.length),
    points: countText(sum(rows, (r) => r.num_points)),
    models: countText(new Set(rows.map((r) => r.model)).size),
    failed: countText(sum(rows, (r) => r.failed)),
  }
}

export interface Tile {
  kind: 'platform' | 'model'
  /** The raw key the tile's file is built from: platformKey for a platform, the short model for a model. */
  key: string
  name: string
  /** "81 runs · 999 points · CSV"; one run reads "1 run" and one point "1 point" (D115, D125 (5); the old page said "1 runs", "1 points"). */
  line: string
  /** The tile's runs among those given, in index order: the points CSV's order. */
  runIds: readonly string[]
}
// A count and its noun, singular for one (portal-orch's call after tasks 3-4: correct plurals in every count).
const counted = (n: number, one: string, many: string) => `${countText(n)} ${n === 1 ? one : many}`
export function tileLine(runs: readonly RunSummary[]): string {
  return `${counted(runs.length, 'run', 'runs')} · ${counted(sum(runs, (r) => r.num_points), 'point', 'points')} · CSV`
}

// One tile per key, the keys first met in the table's order, then sorted (a stable sort, so ties keep that order).
function tiles(filtered: readonly RunSummary[], kind: Tile['kind'], keyOf: (r: RunSummary) => string, order: (a: RunSummary, b: RunSummary) => number, nameOf: (key: string) => string): Tile[] {
  const first = new Map<string, RunSummary>()
  for (const r of sortRuns(filtered)) if (!first.has(keyOf(r))) first.set(keyOf(r), r)
  return [...first.values()].sort(order).map((rep) => {
    const key = keyOf(rep)
    const runs = filtered.filter((r) => keyOf(r) === key)
    return { kind, key, name: nameOf(key), line: tileLine(runs), runIds: runs.map((r) => r.id) }
  })
}

// Platform tiles (data.js:46-47): one per hardware, backend and version, named with the shared hardware name (D111), in
// family order, then hardware, then newest version. The backend is not sorted on: two backends at one hardware and
// version keep the table's order.
export function platformTiles(filtered: readonly RunSummary[]): Tile[] {
  return tiles(filtered, 'platform', platformKey, (a, b) => compareHardware(a.hw, b.hw) || cmpVer(b.ver, a.ver), platformLabel)
}

// Model tiles (data.js:48-50): one per short model name, so two organisations' models of one name share a tile.
export function modelTiles(filtered: readonly RunSummary[]): Tile[] {
  return tiles(filtered, 'model', (r) => r.model, (a, b) => byName(a.model, b.model), (m) => m)
}

// One row of the table, each cell's text (data.js:51-56): Kind raw; Task named (D112); Model the model id; Hardware
// "RNGD ×4 tp2-dp2" with the shared name (D111); Backend "vLLM 0.12.0"; Measured the date's first ten characters, empty
// for none; Points and Failed as the index has them; Server flags joined by spaces; Variant raw. `failedAbove0` marks
// the Failed cell drawn in the text colour (D114). `json` is the run's file where the site keeps it; the Details
// address is the page's, from the id (hrefFor carries kw_*, D117).
export interface RunRow {
  id: string
  kind: string
  task: string
  model: string
  hardware: string
  backend: string
  measured: string
  points: string
  failed: string
  failedAbove0: boolean
  flags: string
  variant: string
  json: string
}
export function runRows(sorted: readonly RunSummary[]): RunRow[] {
  return sorted.map((r) => ({
    id: r.id,
    kind: r.kind,
    task: taskName(r.task),
    model: r.model_id,
    hardware: `${hardwareLabel(r.hw)} ×${r.n}${r.layout ? ` ${r.layout}` : ''}`,
    backend: `${backendLabel(r.backend)} ${r.ver}`,
    measured: r.date ? r.date.slice(0, 10) : '',
    points: String(r.num_points),
    failed: String(r.failed),
    failedAbove0: r.failed > 0,
    flags: (r.flags || []).join(' '),
    variant: r.variant || '',
    json: `data/runs/${encodeURIComponent(r.id)}.json`,
  }))
}
