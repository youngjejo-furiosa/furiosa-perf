// The Data page's "Download by" (feedback round 1, task 10; F20, F21): one raised panel under the totals, titled
// "Download by", holding the kit Tabs (underline) with Platform, Model and Run, Platform first (Q9). Platform and Model
// hold the tiles as built (DownloadTiles), Run the runs table with its caption (RunsTable): the same filtered runs,
// grouped by platform, by model, or one by one, each offering its file. The filter card and the totals stay above, so a
// filter's effect shows on every tab.
//
// The tab shown is the page's (the address's `by`, readTab); choosing one asks the page to write it (onTab). The tab
// list is named "Download by" (the round plan's Codex review, #20); the kit gives each tab its panel, the arrow keys,
// Home and End along the list (each moving the focus and choosing the tab), and one tab stop on the chosen tab. The kit
// keeps every panel in the document and hides the two not shown (`hidden`), so a tile's build keeps going while its tab
// is not shown, and a reader must read the shown panel only (#19).
//
// Pure drawing: the words come from domain/data; the page says which tab is shown and which tiles are busy.
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@furiosa-ai/ui-kit/components'
import { DATA_TABS, type DataTab } from '../../domain/data/filters'
import { DATA_WORDS, type RunRow, type Tile } from '../../domain/data/page'
import { Panel } from '../../shell'
import { DownloadTiles } from './download-tiles'
import { RunsTable } from './runs-table'

export interface DownloadPanelProps {
  tab: DataTab
  onTab(tab: DataTab): void
  platforms: readonly Tile[]
  models: readonly Tile[]
  rows: readonly RunRow[]
  // The tiles whose files are being built, by tileId.
  busy: ReadonlySet<string>
  onPick(tile: Tile): void
  runHref(id: string): string
}

const isTab = (v: string): v is DataTab => (DATA_TABS as readonly string[]).includes(v)

export function DownloadPanel({ tab, onTab, platforms, models, rows, busy, onPick, runHref }: DownloadPanelProps): React.JSX.Element {
  return (
    <Panel title={DATA_WORDS.downloadBy} raised>
      <Tabs value={tab} onValueChange={(v) => isTab(v) && onTab(v)} data-data-tabs="">
        <TabsList aria-label={DATA_WORDS.downloadBy}>
          {DATA_TABS.map((t) => (
            <TabsTrigger key={t} value={t} data-data-tab={t}>
              {DATA_WORDS.tabs[t]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="platform" data-data-tab-panel="platform">
          <DownloadTiles kind="platform" tiles={platforms} busy={busy} onPick={onPick} />
        </TabsContent>
        <TabsContent value="model" data-data-tab-panel="model">
          <DownloadTiles kind="model" tiles={models} busy={busy} onPick={onPick} />
        </TabsContent>
        <TabsContent value="run" data-data-tab-panel="run">
          <RunsTable rows={rows} runHref={runHref} />
        </TabsContent>
      </Tabs>
    </Panel>
  )
}
