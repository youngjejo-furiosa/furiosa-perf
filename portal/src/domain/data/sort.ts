// Data's sorting (feedback round 1 task 11; F22, F23; the round plan's Codex review, #21, #22, #23). Each tab of
// "Download by" has its own order, in the address under its own key:
//   psort  the Platform tiles: no key, Hardware (as built: family, hardware, newest version); `runs` Most runs;
//          `points` Most points; `newest` Newest run.
//   msort  the Model tiles: no key, Name (as built: English order of the short name); the same three others.
//   rsort  the Run table: a column, with "-" before it for descending (`points` smallest first, `-points` largest
//          first); no key, the old six-key order with no head marked.
// Any other value of a key (empty, another case, a column that does not sort) reads as its default and is not rewritten,
// as `by` (F21). No page of the old viewer or of the portal wrote these keys, so every address a site made opens in the
// default orders, the old page's; the one change is that a hand-written `psort`, `msort` or `rsort` with a value named
// here, which used to be ignored, now sorts.
//
// A head's presses (F22): the first sorts text A to Z and numbers and dates largest first, the second reverses, the third
// returns to the default. The visible order is fully specified (Codex #23):
//   - Each column compares what its cell shows: Kind and Variant as written; Task by its name ("Image + text"); Model by
//     the model id shown (organisation first), not the short name; Hardware by the shared name, then the device count
//     as a number (×2 before ×16), then the layout; Backend by its name ("vLLM"), then the version as a version (0.9.0
//     before 0.12.0); Measured by the date as written (ISO text, so the day shown always agrees with the order); Points
//     and Failed as numbers. Text in English order (byName), as the page's other lists.
//   - An empty cell (no variant, no date) goes last in both directions.
//   - Rows equal on the column keep the default order in both directions: the reverse is the comparison turned round
//     under a stable sort, never the list reversed.
// Tiles: Most runs and Most points compare the tile's counts (the numbers its line shows), Newest run its runs' newest
// date as written; a tile with no dated run goes last; ties keep the default order.
//
// F23: sorting changes only what is drawn. These take what the page already built and give a new list; they never sort
// what they are given, and the files (csv.ts) are built from the index and the filters alone, so no order reaches a file.
import type { RunSummary } from '../../data/types'
import type { Patch, RawSettings } from '../../settings/types'
import { backendLabel, hardwareLabel } from '../platforms'
import { taskName } from '../scenario'
import { cmpVer } from '../versions'
import { byName } from './filters'
import type { Tile } from './page'

export type TileSort = 'default' | 'runs' | 'points' | 'newest'
export const TILE_SORTS: readonly TileSort[] = ['default', 'runs', 'points', 'newest']
export const RUN_SORT_COLUMNS = ['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', 'variant'] as const
export type RunColumn = (typeof RUN_SORT_COLUMNS)[number]
export type RunSort = { column: RunColumn; descending: boolean } | undefined

export interface DataSorts {
  platform: TileSort
  model: TileSort
  run: RunSort
}

// Each tile tab's key in the address.
const TILE_KEY = { platform: 'psort', model: 'msort' } as const

const raw = (settings: RawSettings, key: string) => (Object.hasOwn(settings, key) ? settings[key] : undefined)
const tileSortOf = (v: string | undefined): TileSort => (v === 'runs' || v === 'points' || v === 'newest' ? v : 'default')
const isColumn = (v: string): v is RunColumn => (RUN_SORT_COLUMNS as readonly string[]).includes(v)

export function readSorts(settings: RawSettings): DataSorts {
  const r = raw(settings, 'rsort') ?? ''
  const descending = r.startsWith('-')
  const column = descending ? r.slice(1) : r
  return {
    platform: tileSortOf(raw(settings, TILE_KEY.platform)),
    model: tileSortOf(raw(settings, TILE_KEY.model)),
    run: isColumn(column) ? { column, descending } : undefined,
  }
}

// A tile tab's Sort by: its own key with the value; the default removes it; the order already shown writes nothing, so
// an unknown value stays until another order is chosen.
export function tileSortPatch(kind: 'platform' | 'model', sort: TileSort, shown: TileSort): Patch | undefined {
  if (sort === shown) return undefined
  return { [TILE_KEY[kind]]: sort === 'default' ? null : sort }
}

// Measured, Points and Failed start largest first; the text columns A to Z.
export const firstDescending = (column: RunColumn) => column === 'measured' || column === 'points' || column === 'failed'

// A press on a head: the head sorted now goes on to its next press; any other head starts at its first.
export function nextRunSort(now: RunSort, column: RunColumn): RunSort {
  const first = firstDescending(column)
  if (now?.column !== column) return { column, descending: first }
  return now.descending === first ? { column, descending: !first } : undefined
}
export const runSortText = (sort: RunSort): string | null => (sort ? `${sort.descending ? '-' : ''}${sort.column}` : null)
// A press always changes the order, so it always writes: the next order, or none (the key removed).
export const runSortPatch = (next: RunSort): Patch => ({ rsort: runSortText(next) })
// What the head says to assistive technology: the sorted head its direction; no other head anything.
export const ariaSort = (sort: RunSort, column: RunColumn): 'ascending' | 'descending' | undefined =>
  sort?.column === column ? (sort.descending ? 'descending' : 'ascending') : undefined

// ---- the comparisons ---------------------------------------------------------------------------------------------
const dateOf = (d: string | null | undefined) => (d ? d : undefined)
// Code-unit order of the ISO text: chronological for one writer's clock, and always the order of the day shown.
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

interface Key<T> {
  empty(x: T): boolean
  // Ascending: A to Z, smallest or oldest first.
  up(a: T, b: T): number
}
const RUN_KEYS: Readonly<Record<RunColumn, Key<RunSummary>>> = {
  kind: { empty: (r) => !r.kind, up: (a, b) => byName(a.kind, b.kind) },
  task: { empty: (r) => !r.task, up: (a, b) => byName(taskName(a.task), taskName(b.task)) },
  model: { empty: (r) => !r.model_id, up: (a, b) => byName(a.model_id, b.model_id) },
  hardware: { empty: (r) => !r.hw, up: (a, b) => byName(hardwareLabel(a.hw), hardwareLabel(b.hw)) || a.n - b.n || byName(a.layout || '', b.layout || '') },
  backend: { empty: (r) => !r.backend, up: (a, b) => byName(backendLabel(a.backend), backendLabel(b.backend)) || cmpVer(a.ver, b.ver) },
  measured: { empty: (r) => dateOf(r.date) === undefined, up: (a, b) => byText(a.date as string, b.date as string) },
  points: { empty: () => false, up: (a, b) => a.num_points - b.num_points },
  failed: { empty: () => false, up: (a, b) => a.failed - b.failed },
  variant: { empty: (r) => !r.variant, up: (a, b) => byName(a.variant, b.variant) },
}

// Empty last whichever the direction; the rest by the key, turned round for descending; a stable sort keeps the order
// given on a tie.
function ordered<T>(list: readonly T[], key: Key<T>, descending: boolean): T[] {
  return [...list].sort((a, b) => {
    const ea = key.empty(a)
    const eb = key.empty(b)
    if (ea || eb) return ea === eb ? 0 : ea ? 1 : -1
    const d = key.up(a, b)
    return descending ? -d : d
  })
}

// The table's rows: given in the default order (sortRuns), returned in the order asked.
export function sortRows(sorted: readonly RunSummary[], sort: RunSort): RunSummary[] {
  if (!sort) return [...sorted]
  return ordered(sorted, RUN_KEYS[sort.column], sort.descending)
}

// The tiles: given in their default order (platformTiles, modelTiles), with the runs they were built from.
export function sortTiles(tiles: readonly Tile[], runs: readonly RunSummary[], sort: TileSort): Tile[] {
  if (sort === 'default') return [...tiles]
  const byId = new Map(runs.map((r) => [r.id, r]))
  const runsOf = (t: Tile) => t.runIds.map((id) => byId.get(id)).filter((r): r is RunSummary => r !== undefined)
  const facts = new Map(
    tiles.map((t) => {
      const rs = runsOf(t)
      const dates = rs.map((r) => dateOf(r.date)).filter((d): d is string => d !== undefined)
      return [t, { runs: rs.length, points: rs.reduce((s, r) => s + r.num_points, 0), newest: dates.length ? dates.reduce((m, d) => (d > m ? d : m)) : undefined }] as const
    }),
  )
  const f = (t: Tile) => facts.get(t) as { runs: number; points: number; newest: string | undefined }
  const key: Key<Tile> =
    sort === 'runs'
      ? { empty: () => false, up: (a, b) => f(a).runs - f(b).runs }
      : sort === 'points'
        ? { empty: () => false, up: (a, b) => f(a).points - f(b).points }
        : { empty: (t) => f(t).newest === undefined, up: (a, b) => byText(f(a).newest as string, f(b).newest as string) }
  return ordered(tiles, key, true)
}
