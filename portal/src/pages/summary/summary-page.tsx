// RNGD vs GPU (slice 5 tasks 6 and 7), in layout B2 (decisions.md, 14-15 Dec; question 9 of the B2 plan): the control
// column holds what is compared, as raised cards, Compare (RNGD, Compare with, Devices) and Scenario (Task, Shape, SLO,
// Rack power), then server power folded in its own card for a metric that divides by it (Explorer's fold, one shared
// part: portal-orch's call for task 7); the result is one raised panel, its view controls (Metric, Show) on its bar,
// its head the metric's title and "How this is calculated", the caption under the result. The body: the ranked bars
// for the three at-SLO metrics (task 7); for a per-batch metric, the model tiles and the picked model's chart at every
// batch (task 8); with the "more" button under either while Show hides models. When the last "more" step takes its
// button away, focus goes to the first row or tile it showed (portal-orch's call for task 8).
//
// What is compared comes from the address and the index (state.ts), the ranking from the run files (rank.ts), the words
// from words.ts, the controls and what each writes from page.ts. Every change replaces the address (D84); arriving
// writes nothing (D82). A result is drawn only once every run file of the current scenario is in, so nothing worked out
// for other controls is ever shown (D101).
import { Button, SelectItem, Stack } from '@furiosa-ai/ui-kit/components'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { PowerLine } from '../../blocks/power-line'
import { BatchBarsChart } from '../../blocks/batch-bars'
import { ModelTiles } from '../../blocks/model-tiles'
import { RankedBars } from '../../blocks/ranked-bars'
import { ServerPowerFields } from '../../blocks/server-power-fields'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar, ViewBarSelect } from '../../blocks/view-bar'
import { joinUnits } from '../../domain/format'
import { hardwareLabel } from '../../domain/platforms'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import {
  batchLine,
  numberPatch,
  pageFacts,
  panelTitle,
  perBatchBody,
  pickPatch,
  rankedBarRows,
  selectPatch,
  summaryControls,
  type PerBatchBody,
  type SelectControl,
  type SelectKey,
} from '../../domain/summary/page'
import { rank } from '../../domain/summary/rank'
import { readSummary, resolveSummary, type SummaryScenario } from '../../domain/summary/state'
import { panelWords } from '../../domain/summary/words'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, MethodNote, PageFailed, PageHead, PageLoading, Panel, PanelCaption, SidePage } from '../../shell'
import { ControlSelect } from './control-select'
import { ScenarioGroup } from './scenario-group'
import './summary-page.css'

export const TITLE = 'RNGD vs GPU'

export interface SummaryViewProps {
  // What is compared, once the index and the featured list are in.
  state: Loadable<SummaryScenario>
  // The run files of the scenario's pool (toLoad).
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  settings: RawSettings
  // The reader's own choice on the server power fold this visit; none: open exactly when a figure is changed (D99).
  powerChoice?: boolean | undefined
  onPowerOpenChange?(open: boolean): void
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
  powerChoice,
  onPowerOpenChange = NOTHING,
  onSelect = NOTHING,
  onPick = NOTHING,
  onNumber = NOTHING,
  onPower = NOTHING,
  at = '',
}: SummaryViewProps): React.JSX.Element {
  // Names the server power fields: the fold's trigger (one shared part with Explorer's fold).
  const powerTriggerId = `${useId()}-power`
  // "more" pressed with these rows or tiles shown: once the step is drawn and its button gone, focus goes to the first
  // row or tile it showed, the first one not shown before (portal-orch's call for task 8; from featured, the rows are
  // reordered, so it is not the one at the old count). While the button stays, it keeps focus.
  const moreFrom = useRef<ReadonlySet<string> | undefined>(undefined)
  const panel = useRef<HTMLDivElement>(null)
  // The ranking once every run file is in; none while they load, when one failed, or with no RNGD platform.
  const ranking = state.state === 'ready' && !state.value.noResults && runs.state === 'ready' ? rank(state.value, runs.value) : undefined
  const shownNow = ranking?.rows.length
  const moreNow = !!ranking?.more
  useEffect(() => {
    const before = moreFrom.current
    if (before === undefined || shownNow === undefined || shownNow <= before.size) return
    moreFrom.current = undefined
    if (moreNow) return
    const rows = [...(panel.current?.querySelectorAll<HTMLElement>('[data-shown-row]') ?? [])]
    rows.find((r) => !before.has(r.dataset.shownRow ?? ''))?.focus()
  })
  if (state.state !== 'ready') {
    return (
      <Stack gap="xl">
        <PageHead title={TITLE} />
        {state.state === 'loading' ? <PageLoading /> : <PageFailed message={state.message} />}
      </Stack>
    )
  }
  const s = state.value
  const words = panelWords(s, ranking)
  const controls = summaryControls(s, settings)
  // The tiles and the picked model's chart, for a metric with a per-batch reading (D96): one object for the page and
  // the blob, so the blob says what the chart is given (Codex #7).
  const perBatch = perBatchBody(s, ranking, runs.state === 'ready' ? runs.value : undefined)
  const facts = pageFacts(s, settings, { state: runs.state, ranking, words, perBatch })
  const power = controls.power
  const powerOpen = powerChoice ?? power?.changed ?? false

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
      ]}
      // Server power, for a metric that divides by it (D99): Explorer's folded card, its trigger the title row, closed to
      // one line of the figures ("RNGD 3 kW · RTX PRO 6000 6.5 kW"), open by itself when a figure differs from its
      // default; the shared fields inside, named by the trigger.
      folded={
        power && {
          id: 'power',
          title: power.title,
          triggerId: powerTriggerId,
          summary: <PowerLine line={joinUnits(power.line)} />,
          children: (
            <ServerPowerFields
              figures={power.fields.map((f) => ({ family: f.family, name: f.name, kw: f.kw, placeholder: f.placeholder }))}
              at={at}
              labelledBy={powerTriggerId}
              onChange={onPower}
            />
          ),
        }
      }
      open={powerOpen}
      onOpenChange={onPowerOpenChange}
    />
  )
  // The view controls, on the result panel's bar (chart controls placement, option A): Metric, then Show (D94).
  const bar = (
    <ViewBar label="View controls">
      <BarSelect control={controls.metric} onSelect={onSelect} />
      <BarSelect control={controls.show} onSelect={onSelect} />
    </ViewBar>
  )
  // "Show top 20 · 14 more" while Show hides ranked models: it writes the next Show (D94), replacing the address.
  const more = ranking?.more && (
    <Button
      className="summary-more"
      variant="outline"
      onClick={() => {
        moreFrom.current = new Set(ranking.rows.map((r) => r.model))
        onSelect('show', (ranking.more as { value: string }).value)
      }}
    >
      {ranking.more.text}
    </Button>
  )
  const body =
    s.noResults || (runs.state === 'ready' && words.empty !== undefined) ? (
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
        <ModelTiles tiles={perBatch.tiles} label="Models" onPick={(model) => onPick(perBatch, model)} />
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
          bar={bar}
          note={
            // Nothing is compared with no RNGD platform at the shape: no method and no caption, only the line.
            s.noResults ? undefined : (
              <MethodNote id="summary">
                {words.method.map((line, i) => (
                  <span key={i}>{joinUnits(line)}</span>
                ))}
              </MethodNote>
            )
          }
          raised
        >
          {body}
          {!s.noResults && words.caption !== '' && <PanelCaption data-summary-caption="">{joinUnits(words.caption)}</PanelCaption>}
        </Panel>
      </SidePage>
    </div>
  )
}

// A select on the panel's bar: Metric or Show.
function BarSelect({ control, onSelect }: { control: SelectControl; onSelect(key: SelectKey, value: string): void }) {
  return (
    <ViewBarSelect label={control.label} value={control.value} onValueChange={(v) => onSelect(control.key, v)}>
      {control.options.map((o) => (
        <SelectItem key={o.value} value={o.value}>
          {o.label}
        </SelectItem>
      ))}
    </ViewBarSelect>
  )
}

// The reader's choice on the server power fold, kept for the visit and not in the address (as the old NOTES_OPEN.kw,
// common.js:156): none until the reader opens or closes it.
let powerChoiceThisVisit: boolean | undefined

export function SummaryPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefWith = useHrefWith()
  const [powerChoice, setPowerChoice] = useState<boolean | undefined>(() => powerChoiceThisVisit)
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
      powerChoice={powerChoice}
      onPowerOpenChange={(open) => {
        powerChoiceThisVisit = open
        setPowerChoice(open)
      }}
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
