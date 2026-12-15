// A download tile's build (slice 7 task 7; D120): a click marks the tile busy and says so, asks for the files of the
// tile's runs, builds the file and saves it, then frees the tile. The file belongs to the click: its runs are chosen by
// the filters the page passes at the click (tileRuns), and nothing that happens after (a filter changed, another tile
// clicked, the page left) changes or cancels it, as on the old page. A click on a busy tile does nothing, so one click
// saves one file (the plan's Codex review, #2); the guard is this object's own set, not the drawn state, so two clicks
// in one turn cannot both pass it. A failure saves nothing, hands its message on (the page's toast) and frees the tile;
// the next click asks again, and the source then fetches only the files still missing.
//
// What is heard (#17): the page draws `status` in a status line outside the tiles, so the build's start and end are
// announced wherever focus is, and the busy tile keeps focus (it is marked busy, never disabled).
//
// No drawing here: the page passes its loader (useLoadRuns), its saver, its toast and its redraw.
import type { LoadedRun, RunSummary } from '../../data/types'
import { tileFile, tileRuns, type DataFile, type TileRef } from '../../domain/data/csv'
import type { DataFilters } from '../../domain/data/filters'
import { buildFailed, preparingStatus, savedStatus } from '../../domain/data/page'

// One tile among both panels: its kind and raw key (a model and a platform may share a key).
export const tileId = (t: TileRef) => `${t.kind} ${t.key}`

export interface TileBuildsView {
  // The tiles whose files are being built, by tileId.
  busy: ReadonlySet<string>
  // The words of the page's status line: the last build started or saved; empty after a failure (the toast says it).
  status: string
}

export interface TileBuildsDeps {
  load(ids: readonly string[]): Promise<ReadonlyMap<string, LoadedRun>>
  save(file: DataFile): void
  // The failure's words, "Could not build the CSV: <the source's message>", for the toast.
  failed(message: string): void
  changed(view: TileBuildsView): void
}

export type TileBuildEnd = 'saved' | 'failed' | 'busy'

export interface TileBuilds {
  start(tile: TileRef & { name: string }, index: readonly RunSummary[], applied: DataFilters): Promise<TileBuildEnd>
  view(): TileBuildsView
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function createTileBuilds(deps: TileBuildsDeps): TileBuilds {
  let view: TileBuildsView = { busy: new Set(), status: '' }
  const show = (busy: ReadonlySet<string>, status: string) => {
    view = { busy, status }
    deps.changed(view)
  }
  const without = (id: string) => new Set([...view.busy].filter((x) => x !== id))
  return {
    view: () => view,
    async start(tile, index, applied) {
      const id = tileId(tile)
      if (view.busy.has(id)) return 'busy'
      // Busy in the click's own turn, before anything is awaited.
      show(new Set([...view.busy, id]), preparingStatus(tile.name))
      let file: DataFile
      // Choosing the runs, loading, building and saving all fail one way: the tile is freed and the toast says so (a
      // saver that threw left the tile busy for good; slice 7 task 9, Codex code review #12).
      try {
        // The click's runs, chosen now (#3): later filters play no part.
        const ids = tileRuns(index, applied, tile).map((r) => r.id)
        file = tileFile(index, applied, tile, await deps.load(ids))
        deps.save(file)
      } catch (e) {
        show(without(id), '')
        deps.failed(buildFailed(messageOf(e)))
        return 'failed'
      }
      show(without(id), savedStatus(file.name))
      return 'saved'
    },
  }
}
