// RNGD vs GPU (slice 5 tasks 6 and 7), in layout B2 (decisions.md, 14-15 Dec; question 9 of the B2 plan): the control
// column holds what is compared, as raised cards, Compare (RNGD, Compare with, Devices) and Scenario (Task, Shape, SLO,
// Rack power), then Server power in its own card for a metric that divides by it, always open, each figure followed by
// "kW" (feedback round 1, F11; the shared rows of blocks/server-power-fields.tsx, as Explorer's); the result is one raised panel, its view controls (Metric, Models, Show) on its bar,
// its head the metric's title and "How this is calculated", the caption under the result. The body: the ranked bars
// for the three at-SLO metrics (task 7); for a per-batch metric, the model tiles and the picked model's chart at every
// batch (task 8); with the "more" button under either while Top N hides models. When the last "more" step takes its
// button away, focus goes to the first row or tile it showed (portal-orch's call for task 8). Feedback round 1 (F17,
// F18): Models (Featured, All) and Show (while Models is All) on the bar; no step under Featured, but "Show all
// models" on the line where Featured hides every ranked model; the Featured line as the panel's description.
//
// What is compared comes from the address and the index (state.ts), the ranking from the run files (rank.ts), the words
// from words.ts, the controls and what each writes from page.ts. Every change replaces the address (D84); arriving
// writes nothing (D82). A result is drawn only once every run file of the current scenario is in, so nothing worked out
// for other controls is ever shown (D101).
import { Button, Stack } from '@furiosa-ai/ui-kit/components'
import { useId, useMemo, useRef } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { BatchBarsChart } from '../../blocks/batch-bars'
import { ControlSelect } from '../../blocks/control-select'
import { HeldLine } from '../../blocks/held-line'
import { ModelTiles } from '../../blocks/model-tiles'
import { featuredLine, ModelsAndShow } from '../../blocks/models-show'
import { RankedBars } from '../../blocks/ranked-bars'
import { ScenarioGroup } from '../../blocks/scenario-group'
import { ServerPowerFields } from '../../blocks/server-power-fields'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar, ViewBarControl } from '../../blocks/view-bar'
import { batchLine } from '../../domain/batch-chart'
import { numberPatch } from '../../domain/controls'
import { joinUnits, panelTitle } from '../../domain/format'
import { hardwareLabel } from '../../domain/platforms'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import {
  pageFacts,
  perBatchBody,
  pickPatch,
  pickTiles,
  rankedBarRows,
  selectPatch,
  summaryControls,
  type PerBatchBody,
  type SelectKey,
} from '../../domain/summary/page'
import { rank } from '../../domain/summary/rank'
import { readSummary, resolveSummary, type SummaryScenario } from '../../domain/summary/state'
import { isPoolTask, pairRoom, pairSentence } from '../../domain/summary/sending'
import { panelWords } from '../../domain/summary/words'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, MethodNote, OnePage, PageFailed, PageLoading, Panel, PanelCaption, SidePage, useFocusAfterMore } from '../../shell'
import './summary-page.css'

export const TITLE = 'RNGD vs GPU'

export interface SummaryViewProps {
  // What is compared, once the index and the featured list are in.
  state: Loadable<SummaryScenario>
  // The run files of the scenario's pool (toLoad).
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  settings: RawSettings
  onSelect?(key: SelectKey, value: string): void
  // A tile: the model picked, and the body it was picked from (pickPatch).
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
  onPick = NOTHING,
  onNumber = NOTHING,
  onPower = NOTHING,
  at = '',
}: SummaryViewProps): React.JSX.Element {
  // Names the server power fields: the card's title.
  const powerTitleId = `${useId()}-power`
  const panel = useRef<HTMLDivElement>(null)
  // The ranking once every run file is in; none while they load, when one failed, or with no RNGD platform.
  const ranking = state.state === 'ready' && !state.value.noResults && runs.state === 'ready' ? rank(state.value, runs.value) : undefined
  // "more" pressed with these rows or tiles shown: once the step is drawn and its button gone, focus goes to the first
  // row or tile it showed, the first one not shown before (portal-orch's call for task 8; the shared hook). While the
  // button stays, it keeps focus. Rows and tiles are keyed by model.
  const morePressed = useFocusAfterMore(panel, ranking?.rows.length, !!ranking?.more)
  if (state.state !== 'ready') {
    return (
      <OnePage title={TITLE}>{state.state === 'loading' ? <PageLoading /> : <PageFailed message={state.message} />}</OnePage>
    )
  }
  const s = state.value
  const words = panelWords(s, ranking)
  const controls = summaryControls(s, settings)
  // The tiles and the picked model's chart, for a metric with a per-batch reading (D96): one object for the page and
  // the blob, so the blob says what the chart is given (Codex #7).
  const perBatch = perBatchBody(s, ranking, runs.state === 'ready' ? runs.value : undefined)
  // How the picked model's two runs were sent, where they were sent differently, in its own line under the caption. Both
  // lines keep the room of the longest any model, metric or shape brings (sending.ts), where one of them brings such a pair.
  const picked = perBatch && ranking?.rows.find((r) => r.model === perBatch.pick)
  const sent = picked?.mix && pairSentence(picked, picked.mix, s.metric.higher)
  const sentRoom = perBatch && ranking && runs.state === 'ready' ? pairRoom(s, runs.value, ranking.rows) : undefined
  const facts = pageFacts(s, settings, { state: runs.state, ranking, words, perBatch })
  const power = controls.power

  const column = (
    <ControlGroups
      label="Controls"
      groups={[
        {
          id: 'compare',
          title: 'Compare',
          children: controls.compare.map((c) => <ControlSelect key={c.key} control={c} onChange={onSelect} />),
        },
        {
          id: 'scenario',
          title: 'Scenario',
          children: <ScenarioGroup controls={controls} tasks={s.tasks} task={s.task} onSelect={onSelect} onNumber={onNumber} at={at} />,
        },
        // Server power, for a metric that divides by it (D99): its own card, always open (F11), its fields named by the
        // card's title, each figure followed by "kW".
        ...(power
          ? [
              {
                id: 'power',
                title: power.title,
                headingId: powerTitleId,
                children: <ServerPowerFields figures={power.fields} at={at} labelledBy={powerTitleId} onChange={onPower} />,
              },
            ]
          : []),
      ]}
    />
  )
  // The view controls, on the result panel's bar (chart controls placement, option A): Metric, then Models and Show
  // (D94; F17).
  const bar = (
    <ViewBar label="View controls">
      <ViewBarControl control={controls.metric} onChange={onSelect} />
      <ModelsAndShow models={controls.models} show={controls.show} onChange={onSelect} />
    </ViewBar>
  )
  // "Show top 20 · 14 more" while Top N hides ranked models, or "Show all models" where Featured hides every one (F17):
  // it writes the next Show (D94), replacing the address.
  const more = ranking?.more && (
    <Button
      className="summary-more"
      variant="outline"
      onClick={() => {
        morePressed(ranking.rows.map((r) => r.model))
        onSelect('show', (ranking.more as { value: string }).value)
      }}
    >
      {ranking.more.text}
    </Button>
  )
  const empty = s.noResults || (runs.state === 'ready' && words.empty !== undefined)
  // The panel keeps its height while the runs load (F10): whenever the body below is the loading line.
  const busy = !empty && runs.state !== 'failed' && (runs.state === 'loading' || !((!s.metric.perBatch && ranking) || perBatch))
  const body =
    empty ? (
      // D101: no RNGD platform at the shape (summary.js:53; the column stays, and the bar keeps Metric, as the old column
      // did), or nothing ranked (summary.js:144), with "more" under it where Show hides every ranked model.
      <Stack align="start" gap="lg">
        <p className="summary-line" data-summary-empty="">
          {words.empty}
        </p>
        {more}
      </Stack>
    ) : runs.state === 'loading' ? (
      <PageLoading />
    ) : runs.state === 'failed' ? (
      <PageFailed message={runs.message} />
    ) : !s.metric.perBatch && ranking ? (
      <Stack align="start" gap="lg">
        <RankedBars
          rows={rankedBarRows(ranking.rows, s.gpuHardware === undefined ? 'GPU' : hardwareLabel(s.gpuHardware))}
          label={words.title}
          scrollLabel="Ranked models"
          keyLabels={words.key}
        />
        {more}
      </Stack>
    ) : perBatch ? (
      // The tiles, the picked model's chart, then "more" (summary.js:110-112, :146: the old page's order).
      <Stack align="stretch" gap="xl">
        {/* A tile's id is its model (pickTiles), so the id picked is the model. */}
        <ModelTiles tiles={pickTiles(perBatch.tiles)} label="Models" figureRoom={isPoolTask(s.task)} onPick={(id) => onPick(perBatch, id)} />
        <BatchBarsChart bars={perBatch.bars} line={batchLine(perBatch.bars.groups)} />
        {more && <div>{more}</div>}
      </Stack>
    ) : (
      <PageLoading />
    )
  return (
    <div data-summary="" data-facts={JSON.stringify(facts)} ref={panel}>
      <SidePage title={TITLE} controls={column}>
        <Panel
          title={panelTitle(words.title)}
          // F18: what Featured holds, as a count, while Models is Featured.
          description={featuredLine(facts.featured, busy && controls.models?.value === 'featured')}
          bar={bar}
          note={
            // Nothing is compared with no RNGD platform at the shape: no method and no caption, only the line.
            s.noResults ? undefined : (
              <MethodNote>
                {words.method.map((line, i) => (
                  <span key={i}>{joinUnits(line)}</span>
                ))}
              </MethodNote>
            )
          }
          raised
          busy={busy}
        >
          {body}
          {!s.noResults && words.caption !== '' && (
            <PanelCaption data-summary-caption="">
              {[
                sentRoom === undefined ? (
                  joinUnits(words.caption)
                ) : (
                  <HeldLine key="caption" room={joinUnits(words.captionRoom ?? words.caption)} roomHere={joinUnits(words.caption)}>
                    {joinUnits(words.caption)}
                  </HeldLine>
                ),
                ...(sentRoom === undefined
                  ? []
                  : [
                      <HeldLine key="sent" note="sent" room={sentRoom} roomHere={sent ?? ''}>
                        {sent}
                      </HeldLine>,
                    ]),
              ]}
            </PanelCaption>
          )}
        </Panel>
      </SidePage>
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
