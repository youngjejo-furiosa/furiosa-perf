// RNGD vs GPU in the layout of 24 Dec (layout plan, task 4). Under the title one band holds what is compared, Scenario
// (Task, Shape) and Compare (furiosa-llm, GPU, vLLM, Devices), in place of the column. Under it one card: its bar (Metric,
// the SLO, server power, and "How this is calculated" at the end), then the model search, Featured or All and the count,
// then the result: the ranked bars for the three at-SLO metrics, or, for a per-batch metric, the list beside the picked
// model's chart. One footer says what was compared.
//
// Nothing moves when a setting changes. Each select has one width; a setting that does nothing here isn't drawn and its
// place is kept; the list and the chart take what the window has left, and the footer keeps its room.
//
// What is compared comes from the address and the index (state.ts), the ranking from the run files (rank.ts), the words
// from words.ts, the controls and what each writes from page.ts and setup.ts. Every change replaces the address (D84);
// arriving writes nothing (D82). A result is drawn only once every run file of the current scenario is in, so nothing
// worked out for other controls is ever shown (D101).
import { useMemo, useRef } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { BatchBarsChart } from '../../blocks/batch-bars'
import { HeldLine } from '../../blocks/held-line'
import { InlineNumber } from '../../blocks/inline-number'
import { LabelledSelect } from '../../blocks/labelled-select'
import { ModelPicker } from '../../blocks/model-picker'
import { focusBeside, focusList, ModelSearch, ModelSearchRoom } from '../../blocks/model-search'
import { PowerControl, PowerControlRoom } from '../../blocks/power-control'
import { RankedBars } from '../../blocks/ranked-bars'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { SetupBand } from '../../blocks/setup-band'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar } from '../../blocks/view-bar'
import { batchLine } from '../../domain/batch-chart'
import { numberPatch } from '../../domain/controls'
import { joinUnits, panelTitle } from '../../domain/format'
import { searchPatch } from '../../domain/model-list'
import { hardwareLabel } from '../../domain/platforms'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import {
  barPower,
  pageFacts,
  perBatchBody,
  pickerRows,
  pickPatch,
  POWER_ROOM,
  rankedBarRows,
  selectPatch,
  summaryControls,
  type PerBatchBody,
  type SelectKey,
} from '../../domain/summary/page'
import { PER_USER } from '../../domain/slo'
import { rank } from '../../domain/summary/rank'
import { readSummary, resolveSummary, type SummaryScenario } from '../../domain/summary/state'
import { pairRoom } from '../../domain/summary/sending'
import { panelWords } from '../../domain/summary/words'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { BandPage, MethodNote, MethodNoteRoom, OnePage, PageFailed, PageLoading, Panel, PanelCaption, useRowHold, useWide } from '../../shell'
import './summary-page.css'

export const TITLE = 'RNGD vs GPU'

export interface SummaryViewProps {
  // What is compared, once the index and the featured list are in.
  state: Loadable<SummaryScenario>
  // The run files of the scenario's pool (toLoad).
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  settings: RawSettings
  onSelect?(key: SelectKey, value: string): void
  // The model search, at every letter.
  onSearch?(q: string): void
  // A row of the list: the model picked, and the body it was picked from (pickPatch).
  onPick?(body: PerBatchBody, model: string): void
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField).
  onNumber?(key: 'slo' | 'rack', value: number | null, typedAt?: string): void
  onPower?(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The address the page is drawn on (the store's, written out).
  at?: string
}

const NOTHING = () => {}

export function SummaryView({
  state,
  runs,
  settings,
  onSelect = NOTHING,
  onSearch = NOTHING,
  onPick = NOTHING,
  onNumber = NOTHING,
  onPower = NOTHING,
  at = '',
}: SummaryViewProps): React.JSX.Element {
  const panel = useRef<HTMLDivElement>(null)
  // A narrow page scrolls, so its chart keeps its own height.
  const wide = useWide()
  // The ranking once every run file is in; none while they load, when one failed, or with no RNGD platform.
  const ranking = state.state === 'ready' && !state.value.noResults && runs.state === 'ready' ? rank(state.value, runs.value) : undefined
  // What is under the search row keeps the page from sliding when a letter or Featured shortens it.
  const { ref: listed, hold } = useRowHold<HTMLDivElement>()
  if (state.state !== 'ready') {
    return (
      <OnePage title={TITLE}>{state.state === 'loading' ? <PageLoading /> : <PageFailed message={state.message} />}</OnePage>
    )
  }
  const s = state.value
  const words = panelWords(s, ranking)
  const controls = summaryControls(s, settings)
  // The list and the picked model's chart, for a metric with a per-batch reading (D96): one object for the page and the
  // blob, so the blob says what the chart is given (Codex #7).
  const perBatch = perBatchBody(s, ranking, runs.state === 'ready' ? runs.value : undefined)
  // Embedding and Rerank: the footer keeps the room of the longest sentence any model, metric or shape brings on two runs
  // sent differently (sending.ts), where one of them brings such a pair.
  const sentRoom = perBatch && ranking && runs.state === 'ready' ? pairRoom(s, runs.value, ranking.ranked) : undefined
  const facts = pageFacts(s, settings, { state: runs.state, ranking, words, perBatch })
  const power = barPower(s, settings)
  // Nothing is ranked here whatever is searched: no search and no switch, once that is known.
  const unranked = s.noResults || ranking?.list.empty === 'none-ranked'
  const empty = s.noResults || (runs.state === 'ready' && words.empty !== undefined)
  // The search finds nothing: the line under it says so, and no result is drawn.
  const none = !empty && ranking !== undefined && !ranking.rows.length
  // The card keeps its height while the runs load (F10): whenever the result is the loading line.
  const busy = !empty && runs.state !== 'failed' && !none && (runs.state === 'loading' || !((!s.metric.perBatch && ranking) || perBatch))
  const chart = s.metric.perBatch !== undefined

  const bar = (
    <ViewBar
      label="View controls"
      centred
      end={
        // Nothing is compared with no RNGD platform at the shape: no method and no footer, only the line.
        s.noResults ? (
          <MethodNoteRoom />
        ) : (
          <MethodNote align="end">
            {words.method.map((line, i) => (
              <span key={i}>{joinUnits(line)}</span>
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
      {power ? <PowerControl control={power} at={at} onPower={onPower} onRack={(kw, typedAt) => onNumber('rack', kw, typedAt)} /> : <PowerControlRoom widest={POWER_ROOM} />}
    </ViewBar>
  )
  // The search and the switch (layout plan, task 3), at one place in the page's tree whatever is under them, so typing
  // never moves them or takes their focus.
  const first = perBatch?.tiles[0]
  const search = unranked ? (
    <ModelSearchRoom order />
  ) : (
    <ModelSearch
      q={s.q}
      show={controls.show}
      view={ranking?.list}
      // Not said where no row shown has a multiple (Codex on layout task 4, L4), or where a run file failed and nothing is
      // ranked; its line keeps its place.
      order={runs.state === 'failed' || (ranking && !ranking.rows.some((r) => r.ratio !== null)) ? '' : "Ranked by RNGD's multiple"}
      onSearch={(q) => {
        hold()
        onSearch(q)
      }}
      onShow={(value) => {
        hold()
        onSelect('show', value)
      }}
      onFirst={perBatch && first && (() => onPick(perBatch, first.model))}
      onEnterList={() => focusList(panel.current)}
      onFocusLost={() => focusBeside(panel.current)}
    />
  )
  const foot = !s.noResults && words.caption !== '' && (
    <div className="summary-foot">
      <PanelCaption data-summary-caption="">
        {[
          words.noFit !== undefined && joinUnits(words.noFit),
          perBatch?.notes.missing,
          sentRoom !== undefined && (
            <HeldLine key="sent" note="sent" room={sentRoom} roomHere={perBatch?.notes.sent ?? ''}>
              {perBatch?.notes.sent}
            </HeldLine>
          ),
          perBatch?.notes.none,
          sentRoom === undefined ? (
            joinUnits(words.caption)
          ) : (
            <HeldLine key="caption" room={joinUnits(words.captionRoom ?? words.caption)} roomHere={joinUnits(words.caption)}>
              {joinUnits(words.caption)}
            </HeldLine>
          ),
        ].filter((line) => line !== undefined && line !== false)}
      </PanelCaption>
    </div>
  )
  const result = empty ? (
    // D101: no RNGD platform at the shape (summary.js:53), nothing ranked (summary.js:144), or no featured model among
    // those ranked.
    <div className="summary-say">
      <p className="summary-line" data-summary-empty="">
        {words.empty !== undefined && joinUnits(words.empty)}
      </p>
      {foot}
    </div>
  ) : runs.state === 'failed' ? (
    <div className="summary-say">
      <PageFailed message={runs.message} />
      {foot}
    </div>
  ) : busy || none ? (
    <div className="summary-say">
      {busy && <PageLoading />}
      {foot}
    </div>
  ) : perBatch ? (
    <>
      {/* A row's id is its model (pickerRows), so the id picked is the model. */}
      <ModelPicker rows={pickerRows(perBatch.tiles)} picked={perBatch.pick} label="Ranked models" onPick={(id) => onPick(perBatch, id)} />
      <div className="summary-chart" data-summary-chart="">
        <BatchBarsChart fill={wide} comparison={false} bars={perBatch.bars} line={batchLine(perBatch.bars.groups)} foot={foot} />
      </div>
    </>
  ) : (
    <>
      <RankedBars
        layoutRoom={s.room.layout}
        rows={rankedBarRows(ranking?.rows ?? [], s.gpuHardware === undefined ? 'GPU' : hardwareLabel(s.gpuHardware))}
        label={words.title}
        scrollLabel="Ranked models"
        keyLabels={words.key}
      />
      {foot}
    </>
  )
  return (
    <div data-summary="" data-facts={JSON.stringify(facts)} ref={panel}>
      <BandPage title={TITLE} band={<SetupBand groups={controls.setup} onSelect={onSelect} />}>
        <Panel title={panelTitle(words.title)} titleHidden bar={bar} raised fill={chart} busy={busy}>
          <div className="summary-result" data-view={chart ? 'chart' : 'table'}>
            {search}
            <div className="summary-under" ref={listed}>
              {result}
            </div>
          </div>
        </Panel>
      </BandPage>
    </div>
  )
}

export function SummaryPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefWith = useHrefWith()
  const state = useMemo<Loadable<SummaryScenario>>(() => {
    if (index.state !== 'ready') return index
    if (featured.state !== 'ready') return featured
    return { state: 'ready', value: resolveSummary(index.value, featured.value, readSummary(route.settings), route.settings) }
  }, [index, featured, route.settings])
  const runs = useRuns(state.state === 'ready' ? state.value.toLoad : [])
  const here = hrefWith({})
  // Every change replaces the address (D84): the store's default.
  const write = (patch: Patch | undefined) => {
    if (patch !== undefined) setSettings(patch)
  }
  return (
    <SummaryView
      state={state}
      runs={runs}
      settings={route.settings}
      onSelect={(key, value) => state.state === 'ready' && write(selectPatch(state.value, key, value))}
      onSearch={(q) => write(searchPatch(q))}
      onPick={(body, model) => write(pickPatch(body, model))}
      // A typed figure is written on the address it was typed on, and nowhere else (TypedNumberField); a step is written.
      onNumber={(key, value, typedAt) => {
        if (!typedHere(typedAt, here)) return
        write(key === 'rack' ? rackPatch(route.settings, value) : numberPatch(key, value))
      }}
      onPower={(family, kw, typedAt) => typedHere(typedAt, here) && write(powerPatch(route.settings, family, kw))}
      at={here}
    />
  )
}
