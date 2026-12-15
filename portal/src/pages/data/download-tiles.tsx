// The Data page's download tiles (slice 7 task 7; D115, D120): one raised panel per kind, "Download by platform" or
// "Download by model", with the old title and the old line as its description, word for word, drawn only when it has a
// tile. In it, a kit Grid of columns at least 210 px wide, named by the panel's title, holding one kit Item button
// (outline) per tile: its name and its line ("81 runs · 999 points · CSV"), marked with its raw key. A click asks the
// page to build and save the tile's file.
//
// A tile whose file is being built is busy (D120): aria-busy, its line "Preparing…". It is never disabled, so it keeps
// focus while the reader waits (the plan's Codex review, #17), and aria-disabled says a click does nothing; the page's
// build ignores it (tile-builds.ts). What a screen reader hears is the page's status line, outside the tiles.
//
// Pure drawing: the tiles and the words come from domain/data; the page says which tiles are busy.
import { Grid, Item, ItemContent, ItemDescription, ItemTitle } from '@furiosa-ai/ui-kit/components'
import { DATA_WORDS, type Tile } from '../../domain/data/page'
import { Panel } from '../../shell'
import { tileId } from './tile-builds'

export interface DownloadTilesProps {
  kind: Tile['kind']
  tiles: readonly Tile[]
  // The tiles whose files are being built, by tileId.
  busy: ReadonlySet<string>
  onPick(tile: Tile): void
}

export function DownloadTiles({ kind, tiles, busy, onPick }: DownloadTilesProps): React.JSX.Element | null {
  if (tiles.length === 0) return null
  const words = DATA_WORDS.panels[kind]
  return (
    <Panel title={words.title} description={words.line} raised>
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
    </Panel>
  )
}
