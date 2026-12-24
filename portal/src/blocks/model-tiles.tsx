// The model tiles (D96; slice 5 task 8; lifted for Releases, slice 6 D146): pick a tile to see its chart at every batch.
// A kit Grid of columns at least 210 px wide holding one kit Item button per tile, its title, its line ("RNGD ×8 vs
// RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0" on RNGD vs GPU) and, where it has one, its figure ("2.31×") as its
// last line in the shared row figure, 16 px mono, in the rows' colour rule (F29). A tile is keyed, marked and reported by its
// id, apart from its title: RNGD vs GPU's id is the model, Releases' a model and a count, so one model can have two
// tiles. The picked tile is the Item's `selected`, which a button row says as aria-pressed (Codex #23). Each tile is a
// plain tab stop, in reading order.
import { Grid, Item, ItemContent, ItemDescription, ItemTitle } from '@furiosa-ai/ui-kit/components'
import type { PickTile } from '../domain/tiles'
import './model-tiles.css'
import './row-figure.css'

export interface ModelTilesProps {
  tiles: readonly PickTile[]
  // The group's name for assistive technology.
  label: string
  // A tile with no figure keeps its row, so gaining or losing one moves nothing under the tiles (Embedding and Rerank).
  figureRoom?: boolean
  // The id of the tile picked.
  onPick(id: string): void
}

export function ModelTiles({ tiles, label, figureRoom = false, onPick }: ModelTilesProps): React.JSX.Element {
  return (
    <Grid role="group" aria-label={label} className="model-tiles" columns={{ minWidth: 210 }} gap="sm">
      {tiles.map((t) => (
        // data-shown-row: the page sends focus to the first tile a "more" step shows when the button goes.
        // Read aloud, the figure follows the line at once, and the line can end in a release or a version ("releases 3.0,
        // 4.0" then "1.18×"): the name parts them.
        <Item
          key={t.id}
          as="button"
          variant="outline"
          aria-label={t.figure && `${t.title} ${t.line}: ${t.figure.shown}`}
          className="model-tiles-tile"
          selected={t.pressed}
          data-shown-row={t.id}
          onClick={() => onPick(t.id)}
        >
          <ItemContent>
            <ItemTitle>{t.title}</ItemTitle>
            <ItemDescription className="model-tiles-line">{t.line}</ItemDescription>
            {t.figure && <div className={t.figure.dimmed ? 'model-tiles-figure row-figure model-tiles-figure-dimmed' : 'model-tiles-figure row-figure'}>{t.figure.shown}</div>}
            {!t.figure && figureRoom && <div className="model-tiles-figure-room row-figure" aria-hidden="true" />}
          </ItemContent>
        </Item>
      ))}
    </Grid>
  )
}
