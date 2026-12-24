// Releases in the layout of 24 Dec (layout plan, task 5), RNGD vs GPU's frame. Under the title one band holds what is
// compared, Scenario (Task, Shape) and Compare (Devices), in place of the column. Under it one card: its bar (Metric, the
// SLO, Table or Arrows, server power, and "How this is calculated" at the end), then the model search, Featured or All,
// the count and what the rows are ranked by, then the result: the table or the arrows for a metric with one value per run
// (D140), or, for a per-batch metric, the list beside the picked row's chart. One footer says what was compared.
//
// Nothing moves when a setting changes. Each select has one width; a setting that does nothing here isn't drawn and its
// place is kept; the table and the arrows start at one height; the list and the chart take what the window has left.
//
// What is compared comes from the address and the index (state.ts), the rows from the run files (grid.ts), the words
// from words.ts, the controls, what each writes, the body and the facts blob from page.ts and setup.ts. Every change
// replaces the address (D130); arriving writes nothing (D129). A result is drawn only once every run file of the current
// selection is in, so nothing worked out for other controls is ever shown (D145). Whatever body is drawn carries
// data-releases-result (`table`, `arrows`, `per-batch`, `empty`, `none`), so a check finds a drawn result by what it is.
import { useMemo, useRef } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { ArrowRows } from '../../blocks/arrow-rows'
import { BatchBarsChart } from '../../blocks/batch-bars'
import { ChangeGrid } from '../../blocks/change-grid'
import type { TablePlace } from '../../blocks/fixed-columns'
import { withGlyphs } from '../../blocks/change-mark'
import { InlineNumber } from '../../blocks/inline-number'
import { LabelledSelect } from '../../blocks/labelled-select'
import { ModelPicker } from '../../blocks/model-picker'
import { focusBeside, focusList, ModelSearch, ModelSearchRoom } from '../../blocks/model-search'
import { OptionSwitch, OptionSwitchRoom } from '../../blocks/option-switch'
import { OrderMenu } from '../../blocks/order-menu'
import { PowerControl, PowerControlRoom } from '../../blocks/power-control'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { SetupBand } from '../../blocks/setup-band'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar } from '../../blocks/view-bar'
import { batchLine } from '../../domain/batch-chart'
import { numberPatch } from '../../domain/controls'
import { joinUnits, panelTitle } from '../../domain/format'
import { searchPatch } from '../../domain/model-list'
import { arrowRows } from '../../domain/releases/arrows'
import { releasePerBatch, type ReleasePerBatch } from '../../domain/releases/batches'
import { releaseGrid } from '../../domain/releases/grid'
import { ARROWS_ORDER, barPower, pageFacts, pickPatch, POWER_ROOM, releaseBody, releasesControls, selectPatch, VIEWS, type ReleasesKey } from '../../domain/releases/page'
import { readReleases, resolveReleases, type ReleasesScenario } from '../../domain/releases/state'
import { releaseWords } from '../../domain/releases/words'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import { PER_USER } from '../../domain/slo'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { BandPage, MethodNote, MethodNoteRoom, OnePage, PageFailed, PageLoading, Panel, PanelCaption, useRowHold, useWide } from '../../shell'
import './releases-page.css'

export const TITLE = 'Releases'
// The table's and the arrows' scroll boxes, named while wider than the panel (a tab stop then).
export const TABLE_SCROLL = 'Release table'
export const ARROWS_SCROLL = 'Release arrows'

export interface ReleasesViewProps {
  // What is compared, once the index and the featured list are in.
  state: Loadable<ReleasesScenario>
  // The run files of the selection at the shape (toLoad, D132).
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  settings: RawSettings
  onSelect?(key: ReleasesKey, value: string): void
  // The model search, at every letter.
  onSearch?(q: string): void
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField).
  onNumber?(key: 'slo' | 'rack', value: number | null, typedAt?: string): void
  onPower?(family: PowerFamily, kw: number | null, typedAt?: string): void
  // A row of the list: the body it was picked from, and its id (`model|n`).
  onPick?(body: ReleasePerBatch, id: string): void
  // The address the page is drawn on (the store's, written out).
  at?: string
}

const NOTHING = () => {}

export function ReleasesView({
  state,
  runs,
  settings,
  onSelect = NOTHING,
  onSearch = NOTHING,
  onNumber = NOTHING,
  onPower = NOTHING,
  onPick = NOTHING,
  at = '',
}: ReleasesViewProps): React.JSX.Element {
  const panel = useRef<HTMLDivElement>(null)
  // Where the reader left the table's releases, kept while a search, a metric or loading takes the table away.
  const place = useRef<TablePlace>({ left: undefined })
  // A narrow page scrolls, so its chart keeps its own height.
  const wide = useWide()
  const s = state.state === 'ready' ? state.value : undefined
  const loaded = runs.state === 'ready' ? runs.value : undefined
  // The rows once every run file is in; none while they load or when one failed (D145).
  const grid = s && loaded ? releaseGrid(s, loaded) : undefined
  // What is under the search row keeps the page from sliding when a letter or Featured shortens it.
  const { ref: listed, hold } = useRowHold<HTMLDivElement>()
  if (!s) {
    return (
      <OnePage title={TITLE}>{state.state === 'failed' ? <PageFailed message={state.message} /> : <PageLoading />}</OnePage>
    )
  }
  const body = releaseBody(s)
  const perBatch = grid && loaded && body === 'per-batch' ? releasePerBatch(s, grid, loaded) : undefined
  const arrows = grid && body === 'arrows' ? arrowRows(grid, s.metric.higher) : undefined
  const words = releaseWords(s, grid, perBatch)
  const controls = releasesControls(s, settings)
  const facts = pageFacts(s, settings, { state: runs.state, grid, arrows, perBatch, words })
  const power = barPower(s, settings)
  // Nothing is ranked here whatever is searched: no search and no switch, once that is known.
  const unranked = s.noResults || grid?.list.empty === 'none-ranked'
  const empty = s.noResults || (grid !== undefined && words.empty !== undefined)
  // The card keeps its height while the runs load (F10): whenever the result is the loading line.
  const busy = !empty && runs.state !== 'failed' && !grid
  const chart = body === 'per-batch'

  const bar = (
    <ViewBar
      label="View controls"
      centred
      end={
        // Nothing is compared with no shape at the count: no method and no footer, only the line.
        s.noResults ? (
          <MethodNoteRoom />
        ) : (
          <MethodNote align="end">
            {words.method.map((line, i) => (
              <span key={i}>{withGlyphs(joinUnits(line))}</span>
            ))}
          </MethodNote>
        )
      }
    >
      <LabelledSelect control={controls.metric} widest={s.room.metric} onChange={onSelect} />
      <InlineNumber
        label="SLO"
        unit={PER_USER}
        name="slo"
        min={0}
        step={1}
        formatOptions={EVERY_DIGIT}
        value={controls.slo?.value}
        at={at}
        onValueChange={(v, typedAt) => onNumber('slo', v, typedAt)}
      />
      {controls.view ? <OptionSwitch control={controls.view} onChange={(v) => onSelect('view', v)} /> : <OptionSwitchRoom name="view" labels={VIEWS.map((v) => v.label)} />}
      {power ? <PowerControl control={power} at={at} onPower={onPower} onRack={(kw, typedAt) => onNumber('rack', kw, typedAt)} /> : <PowerControlRoom widest={POWER_ROOM} />}
    </ViewBar>
  )
  // The search and the switch (layout plan, task 3), at one place in the page's tree whatever is under them, so typing
  // never moves them or takes their focus. What the rows are ranked by is said while there are rows, or while they load.
  const first = perBatch?.rows[0]
  const search = unranked ? (
    <ModelSearchRoom order />
  ) : (
    <ModelSearch
      q={s.q}
      show={controls.show}
      view={grid?.list}
      order={runs.state === 'failed' || (grid && !grid.rows.length) ? '' : controls.sort ? <OrderMenu control={controls.sort} onChange={(v) => onSelect('sort', v)} onFocusLost={() => focusBeside(panel.current)} /> : ARROWS_ORDER}
      onSearch={(q) => {
        hold()
        onSearch(q)
      }}
      onShow={(value) => {
        hold()
        onSelect('show', value)
      }}
      onFirst={perBatch && first && (() => onPick(perBatch, first.id))}
      onEnterList={() => focusList(panel.current)}
      onFocusLost={() => focusBeside(panel.current)}
    />
  )
  const foot = !s.noResults && words.caption.length > 0 && (
    <div className="releases-foot">
      <PanelCaption data-releases-caption="">{words.caption.map((line) => withGlyphs(joinUnits(line)))}</PanelCaption>
    </div>
  )
  const result = empty ? (
    // No shape at the count, nothing ranked, or no featured model among those ranked (D143).
    <div className="releases-say" data-releases-result="empty">
      <p className="releases-line" data-releases-empty="">
        {words.empty !== undefined && joinUnits(words.empty)}
      </p>
      {foot}
    </div>
  ) : runs.state === 'failed' ? (
    <div className="releases-say">
      <PageFailed message={runs.message} />
      {foot}
    </div>
  ) : !grid ? (
    <div className="releases-say">
      <PageLoading />
      {foot}
    </div>
  ) : !grid.rows.length ? (
    // The search finds nothing: the line under it says so, and no body is drawn.
    <div className="releases-say" data-releases-result="none">
      {foot}
    </div>
  ) : perBatch ? (
    <>
      {/* A row's id is its key, `model|n`: the pick. */}
      <ModelPicker rows={perBatch.rows} picked={perBatch.pick} label="Ranked models" onPick={(id) => onPick(perBatch, id)} />
      <div className="releases-chart" data-releases-result="per-batch">
        <BatchBarsChart
          fill={wide}
          comparison={false}
          bars={perBatch.bars}
          line={batchLine(perBatch.bars.groups)}
          readings={perBatch.bars.groups.map((g) => g.said)}
          foot={foot}
        />
      </div>
    </>
  ) : (
    <div data-releases-result={body}>
      {arrows ? <ArrowRows grid={grid} arrows={arrows} label={words.title} scrollLabel={ARROWS_SCROLL} /> : <ChangeGrid grid={grid} room={s.room} place={place} label={words.title} scrollLabel={TABLE_SCROLL} />}
      {foot}
    </div>
  )
  return (
    <div data-releases="" data-facts={JSON.stringify(facts)} ref={panel}>
      <BandPage title={TITLE} band={<SetupBand groups={controls.setup} onSelect={onSelect} />}>
        <Panel title={panelTitle(words.title)} titleHidden bar={bar} raised fill={chart} busy={busy}>
          <div className="releases-result" data-view={body}>
            {search}
            <div className="releases-under" ref={listed}>
              {result}
            </div>
          </div>
        </Panel>
      </BandPage>
    </div>
  )
}

export function ReleasesPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefWith = useHrefWith()
  const state = useMemo<Loadable<ReleasesScenario>>(() => {
    if (index.state !== 'ready') return index
    if (featured.state !== 'ready') return featured
    return { state: 'ready', value: resolveReleases(index.value, featured.value, readReleases(route.settings), route.settings) }
  }, [index, featured, route.settings])
  const runs = useRuns(state.state === 'ready' ? state.value.toLoad : [])
  const here = hrefWith({})
  // Every change replaces the address (D130): the store's default.
  const write = (patch: Patch | undefined) => {
    if (patch !== undefined) setSettings(patch)
  }
  return (
    <ReleasesView
      state={state}
      runs={runs}
      settings={route.settings}
      onSelect={(key, value) => state.state === 'ready' && write(selectPatch(state.value, key, value))}
      onSearch={(q) => write(searchPatch(q))}
      // A typed figure is written on the address it was typed on, and nowhere else (TypedNumberField; slice 6 task 2,
      // plan review Codex #13); a step is written.
      onNumber={(key, value, typedAt) => {
        if (!typedHere(typedAt, here)) return
        write(key === 'rack' ? rackPatch(route.settings, value) : numberPatch(key, value))
      }}
      onPower={(family, kw, typedAt) => typedHere(typedAt, here) && write(powerPatch(route.settings, family, kw))}
      // A row writes `pick` with its id, replacing the address (D130).
      onPick={(body, id) => write(pickPatch(body, id))}
      at={here}
    />
  )
}
