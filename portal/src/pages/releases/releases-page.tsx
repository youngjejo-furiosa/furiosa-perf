// Releases (slice 6 task 6), in layout B2 (D128; decisions.md, 14-15 Dec): the control column holds what is compared,
// as raised cards, RNGD (Devices) and Scenario (Task, Shape, SLO or Rack power where the metric uses them), then the
// Server power card, RNGD's field alone, for a metric that divides by it, always open, its figure followed by "kW"
// (feedback round 1, F11). The result is one raised panel: its bar holds
// Metric, Sort by and Show, and the view switch (Table, Arrows) at its end for the at-SLO metrics (D140); its head the
// metric's title and "How this is calculated"; the caption under the body. In the arrows view Sort by is fixed on Total,
// drawn disabled with its reason (portal-orch's call on plan review Codex #8).
//
// What is compared comes from the address and the index (state.ts), the rows from the run files (grid.ts), the words
// from words.ts, the controls, what each writes, the body and the facts blob from page.ts. Every change replaces the
// address (D130); arriving writes nothing (D129). A result is drawn only once every run file of the current selection
// is in, so nothing worked out for other controls is ever shown (D145). The table view draws ChangeGrid (Releases task
// 7), the arrows view ArrowRows (task 8), a per-batch metric the tiles and the picked row's chart (task 9: ModelTiles and
// BatchBarsChart, shared with RNGD vs GPU). "more" goes under the body while Show hides rows. Whatever body is drawn
// carries data-releases-result (`table`, `arrows`, `per-batch`, `empty`), so a check finds a drawn result by what it
// is.
import { Button, Stack } from '@furiosa-ai/ui-kit/components'
import { ArrowRows } from '../../blocks/arrow-rows'
import { BatchBarsChart } from '../../blocks/batch-bars'
import { ChangeGrid } from '../../blocks/change-grid'
import { withGlyphs } from '../../blocks/change-mark'
import { ModelTiles } from '../../blocks/model-tiles'
import { useId, useMemo, useRef } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { ControlSelect } from '../../blocks/control-select'
import { featuredLine, ModelsAndShow } from '../../blocks/models-show'
import { ScenarioGroup } from '../../blocks/scenario-group'
import { ServerPowerFields } from '../../blocks/server-power-fields'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar, ViewBarChips, ViewBarControl } from '../../blocks/view-bar'
import { batchLine } from '../../domain/batch-chart'
import { numberPatch } from '../../domain/controls'
import { joinUnits, panelTitle } from '../../domain/format'
import { arrowRows } from '../../domain/releases/arrows'
import { releasePerBatch, type ReleasePerBatch } from '../../domain/releases/batches'
import { releaseGrid } from '../../domain/releases/grid'
import { pageFacts, pickPatch, releaseBody, releasesControls, selectPatch, type ReleasesKey } from '../../domain/releases/page'
import { readReleases, resolveReleases, type ReleasesScenario } from '../../domain/releases/state'
import { releaseWords } from '../../domain/releases/words'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, MethodNote, OnePage, PageFailed, PageLoading, Panel, PanelCaption, SidePage, useFocusAfterMore } from '../../shell'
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
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField).
  onNumber?(key: 'slo' | 'rack', value: number | null, typedAt?: string): void
  onPower?(family: PowerFamily, kw: number | null, typedAt?: string): void
  // A tile pressed: the body it was drawn in, and its id (`model|n`).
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
  onNumber = NOTHING,
  onPower = NOTHING,
  onPick = NOTHING,
  at = '',
}: ReleasesViewProps): React.JSX.Element {
  // Names the server power field: the card's title (the shared rows, as RNGD vs GPU's).
  const powerTitleId = `${useId()}-power`
  const panel = useRef<HTMLDivElement>(null)
  const s = state.state === 'ready' ? state.value : undefined
  const loaded = runs.state === 'ready' ? runs.value : undefined
  // The rows once every run file is in; none while they load or when one failed (D145).
  const grid = s && loaded ? releaseGrid(s, loaded) : undefined
  // "more" pressed with these rows shown: once the step is drawn and its button gone, focus goes to the first row it
  // showed (the shared hook; rows are keyed `model|n` by data-shown-row, on the table's row headers).
  const morePressed = useFocusAfterMore(panel, grid?.rows.length, !!grid?.more)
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
  const power = controls.power

  const column = (
    <ControlGroups
      label="Controls"
      groups={[
        // What is compared (D128): the RNGD card holds Devices alone, as RNGD vs GPU's Compare holds what it compares.
        { id: 'rngd', title: 'RNGD', children: <ControlSelect control={controls.dev} onChange={onSelect} /> },
        {
          id: 'scenario',
          title: 'Scenario',
          children: <ScenarioGroup controls={controls} tasks={s.tasks} task={s.task} onSelect={onSelect} onNumber={onNumber} at={at} />,
        },
        // Server power, for a metric that divides by it: its own card, always open (F11), RNGD's field inside, named
        // by the card's title, its figure followed by "kW".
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
  // The view controls on the panel's bar (D128): Metric, Sort by, Models and Show (F17: Show only while Models is All);
  // the view switch at the end (D140), so the others do not move when it comes and goes.
  const view = controls.view
  const bar = (
    <ViewBar
      label="View controls"
      end={view && <ViewBarChips label={view.label} options={view.options} value={view.value} onChange={(v) => onSelect('view', v)} />}
    >
      <ViewBarControl control={controls.metric} onChange={onSelect} />
      <ViewBarControl control={controls.sort} fixed={controls.sort.fixed} onChange={onSelect} />
      <ModelsAndShow models={controls.models} show={controls.show} onChange={onSelect} />
    </ViewBar>
  )
  // "Show all 13 · 8 more" while Top N hides ranked rows, or "Show all models" where Featured hides every one (F17): it
  // writes the next Show, replacing the address.
  const more = grid?.more && (
    <Button
      className="releases-more"
      variant="outline"
      onClick={() => {
        morePressed(grid.rows.map((r) => r.key))
        onSelect('show', (grid.more as { value: string }).value)
      }}
    >
      {grid.more.text}
    </Button>
  )
  const empty = s.noResults || (grid && words.empty !== undefined)
  // The panel keeps its height while the runs load (F10): whenever the result below is the loading line.
  const busy = !empty && runs.state !== 'failed' && !grid
  const result =
    empty ? (
      // No shape at the count, or nothing ranked, or featured hiding every ranked row with "Show all models" under it
      // (D143; F17).
      <Stack align="start" gap="lg" data-releases-result="empty">
        <p className="releases-line" data-releases-empty="">
          {words.empty}
        </p>
        {more}
      </Stack>
    ) : runs.state === 'failed' ? (
      <PageFailed message={runs.message} />
    ) : grid && body === 'table' ? (
      <Stack align="start" gap="lg" data-releases-result="table">
        <ChangeGrid grid={grid} label={words.title} scrollLabel={TABLE_SCROLL} />
        {more}
      </Stack>
    ) : grid && arrows ? (
      // The arrows, always ranked by Total (Codex #8), the step under them while Show hides rows (Releases task 8).
      <Stack align="start" gap="lg" data-releases-result="arrows">
        <ArrowRows grid={grid} arrows={arrows} label={words.title} scrollLabel={ARROWS_SCROLL} />
        {more}
      </Stack>
    ) : grid && perBatch ? (
      // The tiles, the picked row's chart, then "more" (releases.js:120-132; RNGD vs GPU's order, Releases task 9). A
      // tile's id is its row's key, `model|n`: the pick, and the key focus after "more" finds it by.
      <Stack align="stretch" gap="xl" data-releases-result="per-batch">
        <ModelTiles tiles={perBatch.tiles} label="Models" onPick={(id) => onPick(perBatch, id)} />
        <BatchBarsChart bars={perBatch.bars} line={batchLine(perBatch.bars.groups)} readings={perBatch.bars.groups.map((g) => g.said)} />
        {more && <div>{more}</div>}
      </Stack>
    ) : (
      <PageLoading />
    )
  return (
    <div data-releases="" data-facts={JSON.stringify(facts)} ref={panel}>
      <SidePage title={TITLE} controls={column}>
        <Panel
          title={panelTitle(words.title)}
          // F18: what Featured holds, as a count of rows (a model at each device count), while Models is Featured.
          description={featuredLine(facts.featured, busy && controls.models?.value === 'featured')}
          bar={bar}
          note={
            // Nothing is compared with no shape at the count: no method and no caption, only the line.
            s.noResults ? undefined : (
              <MethodNote>
                {words.method.map((line, i) => (
                  <span key={i}>{withGlyphs(joinUnits(line))}</span>
                ))}
              </MethodNote>
            )
          }
          raised
          busy={busy}
        >
          <div data-view={body}>{result}</div>
          {!s.noResults && words.caption.length > 0 && <PanelCaption data-releases-caption="">{words.caption.map((line) => withGlyphs(joinUnits(line)))}</PanelCaption>}
        </Panel>
      </SidePage>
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
      // A typed figure is written on the address it was typed on, and nowhere else (TypedNumberField; slice 6 task 2,
      // plan review Codex #13); a step is written.
      onNumber={(key, value, typedAt) => {
        if (!typedHere(typedAt, here)) return
        write(key === 'rack' ? rackPatch(route.settings, value) : numberPatch(key, value))
      }}
      onPower={(family, kw, typedAt) => typedHere(typedAt, here) && write(powerPatch(route.settings, family, kw))}
      // A tile writes `pick` with its id, replacing the address (D130).
      onPick={(body, id) => write(pickPatch(body, id))}
      at={here}
    />
  )
}
