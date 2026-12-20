// The Data page (slice 7), ported as built in layout B2 (D106, D107): the head "Data"; one raised card of filters under
// it (FilterBar); the four totals, each a kit Stat on its own raised card (D113); then "Download by" (DownloadPanel;
// feedback round 1 task 10, F20), one raised panel with three tabs: Platform and Model hold the download tiles
// (DownloadTiles, D115), Run the runs table with the old caption (RunsTable, D116). Task 5 drew the head, the filters,
// the totals and the states (D121); task 6 the table; task 7 the tiles and their builds (D120). The tab shown is the
// address's (`by`, readTab, F21); choosing one replaces the address, and the tab already shown writes nothing. Each tab
// is drawn in its order (round 1 task 11, F22: `psort`, `msort`, `rsort`, readSorts); a Sort by choice or a head press
// replaces the address with that key alone. The files are built from the index and the filters only (F23).
//
// What is asked comes from the address (readData), what is applied and offered from the index (resolveData: an unknown
// value reads as All, D110), the rows from filterRuns, the totals from totals(), the words from DATA_WORDS. Every
// change replaces the address (D109); arriving writes nothing. Only the index is loaded: run files wait for a tile's
// click (D120).
//
// "Download CSV" saves the filtered runs (runsFile, D119), built on the click from the address at that moment: a search
// committed by leaving its field just before the click is in it (the plan's Codex review, #10).
//
// A tile's file (D119, D120) is built the same way, from the address at the click: the tile is busy while the files of
// its runs load (useLoadRuns: asked for only on the click, each once per visit), then the file is saved once; a failed
// file says so in a toast (the kit's, in the shell) naming the run, saves nothing, and frees the tile (tile-builds.ts).
// A status line, read by assistive technology only, says when a build starts and when its file is saved (#17).
import { Card, CardContent, Grid, Stat, useToast } from '@furiosa-ai/ui-kit/components'
import { useMemo, useRef, useState } from 'react'
import { useIndex, useLoadRuns, type Loadable, type SiteIndex } from '../../data'
import { runsFile } from '../../domain/data/csv'
import { filterPatch, filterRuns, readData, readTab, resolveData, searchPatch, sortRuns, tabPatch, type DataTab, type FilterKey } from '../../domain/data/filters'
import { DATA_WORDS, modelTiles, platformTiles, runRows, totals, type DataTotals, type Tile } from '../../domain/data/page'
import { nextRunSort, readSorts, runSortPatch, sortRows, sortTiles, tileSortPatch, type RunColumn, type TileSort } from '../../domain/data/sort'
import { save } from '../../export/files'
import { hashCodec, useHrefFor, useHrefWith, useRoute, useRouteNow, useSetSettings, type RawSettings } from '../../settings'
import { OnePage, PageFailed, PageLoading } from '../../shell'
import { DownloadPanel } from './download-panel'
import { FilterBar } from './filter-bar'
import { createTileBuilds, type TileBuilds, type TileBuildsDeps, type TileBuildsView } from './tile-builds'
import '../../blocks/hidden-text.css'
import './data-page.css'

export interface DataViewProps {
  index: Loadable<SiteIndex>
  settings: RawSettings
  // The address the page is drawn on (the store's, written out).
  at: string
  onFilter?(key: FilterKey, value: string): void
  onSearch?(value: string, typedAt: string | undefined): void
  onDownload?(): void
  // A tab of "Download by" chosen (F21).
  onTab?(tab: DataTab): void
  // A tile tab's Sort by chosen, and a press on a head of the runs table (F22).
  onTileSort?(kind: 'platform' | 'model', sort: TileSort): void
  onRunSort?(column: RunColumn): void
  // A tile clicked: the page builds and saves its file (D120).
  onTile?(tile: Tile): void
  // The tiles whose files are being built (tileId), and the status line's words.
  busy?: ReadonlySet<string>
  status?: string
  // A run's page (D117): the page passes hrefFor('run', { id }), which carries kw_*. Drawn alone, the bare address.
  runHref?(id: string): string
}

const NOTHING = () => {}
const NONE: ReadonlySet<string> = new Set()
const RUN_PAGE = (id: string) => hashCodec.write({ page: 'run', settings: { id } })

export function DataView({ index, settings, at, onFilter = NOTHING, onSearch = NOTHING, onDownload = NOTHING, onTab = NOTHING, onTileSort = NOTHING, onRunSort = NOTHING, onTile = NOTHING, busy = NONE, status = '', runHref = RUN_PAGE }: DataViewProps): React.JSX.Element {
  const shown = useMemo(() => {
    if (index.state !== 'ready') return undefined
    const asked = readData(settings)
    const { applied, controls } = resolveData(index.value.runs, asked)
    const filtered = filterRuns(index.value.runs, applied)
    // F22, F23: each tab drawn in the order the address asks; the files never see it (csv.ts takes the index).
    const sorts = readSorts(settings)
    return {
      asked,
      tab: readTab(settings),
      sorts,
      controls,
      totals: totals(filtered),
      platforms: sortTiles(platformTiles(filtered), filtered, sorts.platform),
      models: sortTiles(modelTiles(filtered), filtered, sorts.model),
      rows: runRows(sortRows(sortRuns(filtered), sorts.run)),
    }
  }, [index, settings])
  if (shown === undefined) {
    return (
      <OnePage title={DATA_WORDS.title}>{index.state === 'failed' ? <PageFailed message={index.message} /> : <PageLoading />}</OnePage>
    )
  }
  return (
    <OnePage title={DATA_WORDS.title}>
      <FilterBar controls={shown.controls} search={shown.asked.q} at={at} onFilter={onFilter} onSearch={onSearch} onDownload={onDownload} />
      <Totals totals={shown.totals} />
      <DownloadPanel tab={shown.tab} onTab={onTab} platforms={shown.platforms} models={shown.models} rows={shown.rows} busy={busy} onPick={onTile} runHref={runHref} sorts={shown.sorts} onTileSort={onTileSort} onRunSort={onRunSort} />
      {/* What the tiles' builds are doing, for assistive technology (#17): outside the tiles, so it is heard wherever
          focus is, and drawn from the start, so a change to it is announced. */}
      <span role="status" className="hidden-text" data-data-status="">
        {status}
      </span>
    </OnePage>
  )
}

const TOTALS: readonly (keyof DataTotals)[] = ['runs', 'points', 'models', 'failed']

// Runs, Points, Models and Failed points (D113): four kit Stats, each on its own raised card as the old page's four
// boxes, at least 200 px each and four across at most, 32 px apart (layout B2). Failed points has no colour (D114).
function Totals({ totals: t }: { totals: DataTotals }): React.JSX.Element {
  return (
    <Grid columns={{ minWidth: 200, max: 4 }} data-data-totals="" gap="xl">
      {TOTALS.map((key, i) => (
        <Card key={key}>
          <CardContent>
            <Stat data-total={key} label={DATA_WORDS.totals[i]} value={t[key]} />
          </CardContent>
        </Card>
      ))}
    </Grid>
  )
}

// The tiles' builds, kept for the page's life: the deps are read when used, so the loader, the toast and the redraw
// are always the current ones; a build that ends after the page has gone still saves its file, as on the old page.
function useTileBuilds(deps: Omit<TileBuildsDeps, 'changed'>): { builds: TileBuilds; view: TileBuildsView } {
  const [view, setView] = useState<TileBuildsView>({ busy: NONE, status: '' })
  const current = useRef(deps)
  current.current = deps
  const builds = useRef<TileBuilds | null>(null)
  builds.current ??= createTileBuilds({
    load: (ids) => current.current.load(ids),
    save: (file) => current.current.save(file),
    failed: (message) => current.current.failed(message),
    changed: setView,
  })
  return { builds: builds.current, view }
}

const csvBlob = (text: string) => new Blob([text], { type: 'text/csv' })

export function DataPage(): React.JSX.Element {
  const route = useRoute()
  const routeNow = useRouteNow()
  const index = useIndex()
  const setSettings = useSetSettings()
  const hrefWith = useHrefWith()
  const hrefFor = useHrefFor()
  const loadRuns = useLoadRuns()
  const { toast } = useToast()
  const { builds, view } = useTileBuilds({
    load: loadRuns,
    save: (file) => save(file.name, csvBlob(file.text)),
    failed: (message) => void toast({ title: message, variant: 'error' }),
  })
  return (
    <DataView
      index={index}
      busy={view.busy}
      status={view.status}
      settings={route.settings}
      at={hrefWith({})}
      runHref={(id) => hrefFor('run', { id })}
      // Every change replaces the address (D109): the store's default.
      onFilter={(key, value) => setSettings(filterPatch(key, value))}
      // Written on the address it was typed on, read at the commit (hrefWith reads the store when called).
      onSearch={(value, typedAt) => {
        const patch = searchPatch(value, readData(routeNow().settings).q, typedAt, hrefWith({}))
        if (patch !== undefined) setSettings(patch)
      }}
      onDownload={() => {
        if (index.state !== 'ready') return
        const runs = index.value.runs
        const file = runsFile(runs, resolveData(runs, readData(routeNow().settings)).applied)
        save(file.name, csvBlob(file.text))
      }}
      // F21: only `by`, replacing the address; the tab already shown writes nothing, so an unknown value stays.
      onTab={(tab) => {
        const patch = tabPatch(tab, readTab(routeNow().settings))
        if (patch !== undefined) setSettings(patch)
      }}
      // F22: a tile tab's order, only its own key, replacing the address; the order already shown writes nothing, so an
      // unknown value stays (as `by`).
      onTileSort={(kind, sort) => {
        const patch = tileSortPatch(kind, sort, readSorts(routeNow().settings)[kind])
        if (patch !== undefined) setSettings(patch)
      }}
      // F22: a head pressed: the next order from the address's now, replacing it.
      onRunSort={(column) => setSettings(runSortPatch(nextRunSort(readSorts(routeNow().settings).run, column)))}
      // The tile's file, from the filters at the click (#3); a click on a busy tile does nothing (#2).
      onTile={(tile) => {
        if (index.state !== 'ready') return
        const runs = index.value.runs
        void builds.start(tile, runs, resolveData(runs, readData(routeNow().settings)).applied)
      }}
    />
  )
}
