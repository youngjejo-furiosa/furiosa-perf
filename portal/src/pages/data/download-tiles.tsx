// The Data page's download tiles (slice 7 task 7; D115, D120), since feedback round 1 task 10 the body of the Platform
// or the Model tab of "Download by" (F20; DownloadPanel), where they were a raised panel each, "Download by platform"
// and "Download by model". The old panel's line first, word for word; then a kit Grid of columns at least 210 px wide,
// named by the old panel's title, holding one kit Item button (outline) per tile: its name and its line ("81 runs ·
// 999 points · CSV"), marked with its raw key. A click asks the page to build and save the tile's file. With no tile,
// the line for no rows in place of the grid, as the Run tab says it under the table's head.
//
// `bar` is the tab's own row of controls, above the line: its "Sort by" (round 1 task 11, TileSortBar). The tiles come
// in the order asked (sortTiles); this draws them as given.
//
// A tile whose file is being built is busy (D120): aria-busy, its line "Preparing…". It is never disabled, so it keeps
// focus while the reader waits (the plan's Codex review, #17), and aria-disabled says a click does nothing; the page's
// build ignores it (tile-builds.ts). What a screen reader hears is the page's status line, outside the tiles.
//
// Pure drawing: the tiles and the words come from domain/data; the page says which tiles are busy.
import { Grid, Item, ItemContent, ItemDescription, ItemTitle } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { DATA_WORDS, type Tile } from '../../domain/data/page'
import { tileId } from './tile-builds'

export interface DownloadTilesProps {
  kind: Tile['kind']
  tiles: readonly Tile[]
  // The tiles whose files are being built, by tileId.
  busy: ReadonlySet<string>
  onPick(tile: Tile): void
  // The tab's controls, above its line (task 11's Sort by).
  bar?: ReactNode
}

export function DownloadTiles({ kind, tiles, busy, onPick, bar }: DownloadTilesProps): React.JSX.Element {
  const words = DATA_WORDS.panels[kind]
  return (
    <div className="data-tab-body">
      {bar}
      <p className="data-tab-line">{words.line}</p>
      {tiles.length === 0 ? (
        <p className="data-tab-line" data-data-no-rows="">
          {DATA_WORDS.noRows}
        </p>
      ) : (
        <Grid role="group" aria-label={words.title} className="data-tiles" columns={{ minWidth: 210 }} gap="sm" data-data-tiles={kind}>
          {tiles.map((t) => {
            const isBusy = busy.has(tileId(t))
            return (
              <Item key={t.key} as="button" variant="outline" className="data-tile" data-tile={t.key} aria-busy={isBusy || undefined} aria-disabled={isBusy || undefined} onClick={() => onPick(t)}>
                <ItemContent>
                  <ItemTitle>{t.name}</ItemTitle>
                  <ItemDescription className="data-tile-line">{isBusy ? DATA_WORDS.preparing : t.line}</ItemDescription>
                </ItemContent>
              </Item>
            )
          })}
        </Grid>
      )}
    </div>
  )
}
