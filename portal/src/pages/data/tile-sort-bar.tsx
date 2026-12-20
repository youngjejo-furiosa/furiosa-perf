// A tile tab's "Sort by" (feedback round 1 task 11; F22): the view bar's select on a bar of its own, above the tab's
// line, named for the tab's order ("Platform order", "Model order"). Four orders, the default first: Hardware (Platform)
// or Name (Model), Most runs, Most points, Newest run. The order shown is the page's (the address's `psort` or `msort`,
// readSorts); a choice asks the page to write it. Q11: the tile tabs choose from a list, the Run tab sorts by its heads.
//
// Pure drawing: the words come from domain/data.
import { SelectItem } from '@furiosa-ai/ui-kit/components'
import { ViewBar, ViewBarSelect } from '../../blocks/view-bar'
import { DATA_WORDS } from '../../domain/data/page'
import { TILE_SORTS, type TileSort } from '../../domain/data/sort'

export interface TileSortBarProps {
  kind: 'platform' | 'model'
  sort: TileSort
  onSort(sort: TileSort): void
}

const isTileSort = (v: string): v is TileSort => (TILE_SORTS as readonly string[]).includes(v)

export function TileSortBar({ kind, sort, onSort }: TileSortBarProps): React.JSX.Element {
  const words = DATA_WORDS.tileSorts[kind]
  return (
    <div data-data-sort={kind}>
      <ViewBar label={DATA_WORDS.sortBars[kind]}>
        <ViewBarSelect label={DATA_WORDS.sortBy} value={sort} onValueChange={(v) => isTileSort(v) && onSort(v)}>
          {TILE_SORTS.map((s) => (
            <SelectItem key={s} value={s}>
              {words[s]}
            </SelectItem>
          ))}
        </ViewBarSelect>
      </ViewBar>
    </div>
  )
}
