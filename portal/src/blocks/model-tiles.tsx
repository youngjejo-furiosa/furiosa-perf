// RNGD vs GPU's model tiles (D96; slice 5 task 8): pick a model to see both sides at every batch. A kit Grid of columns
// at least 210 px wide holding one kit Item button per ranked model shown, its name and its comparison line ("RNGD ×8 ·
// RTX PRO 6000 ×2 (×8 not measured) · vLLM 0.12.0 · 2.31×", rank.ts). The picked tile is the Item's `selected`, which a
// button row says as aria-pressed (Codex #23). Each tile is a plain tab stop, in reading order.
import { Grid, Item, ItemContent, ItemDescription, ItemTitle } from '@furiosa-ai/ui-kit/components'
import type { PerBatchTile } from '../domain/summary/page'
import './model-tiles.css'

export interface ModelTilesProps {
  tiles: readonly PerBatchTile[]
  // The group's name for assistive technology.
  label: string
  onPick(model: string): void
}

export function ModelTiles({ tiles, label, onPick }: ModelTilesProps): React.JSX.Element {
  return (
    <Grid role="group" aria-label={label} className="model-tiles" columns={{ minWidth: 210 }} gap="sm">
      {tiles.map((t) => (
        // data-shown-row: the page sends focus to the first tile a "more" step shows when the button goes.
        <Item key={t.model} as="button" variant="outline" className="model-tiles-tile" selected={t.pressed} data-shown-row={t.model} onClick={() => onPick(t.model)}>
          <ItemContent>
            <ItemTitle>{t.model}</ItemTitle>
            <ItemDescription className="model-tiles-line">{t.line}</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </Grid>
  )
}
