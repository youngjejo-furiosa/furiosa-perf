// Releases (slice 6 task 6), in layout B2 (D128; decisions.md, 14-15 Dec): the control column holds what is compared,
// as raised cards, RNGD (Devices) and Scenario (Task, Shape, SLO or Rack power where the metric uses them), then the
// server power fold, RNGD's field alone, for a metric that divides by it. The result is one raised panel: its bar holds
// Metric, Sort by and Show, and the view switch (Table, Arrows) at its end for the at-SLO metrics (D140); its head the
// metric's title and "How this is calculated"; the caption under the body. In the arrows view Sort by is fixed on Total,
// drawn disabled with its reason (portal-orch's call on plan review Codex #8).
//
// What is compared comes from the address and the index (state.ts), the rows from the run files (grid.ts), the words
// from words.ts, the controls, what each writes, the body and the facts blob from page.ts. Every change replaces the
// address (D130); arriving writes nothing (D129). A result is drawn only once every run file of the current selection
// is in, so nothing worked out for other controls is ever shown (D145). Until tasks 7 to 9 the body is one line, the
// rows ranked, with "more" under it while Show hides rows.
import { Button, Stack } from '@furiosa-ai/ui-kit/components'
import { useId, useMemo, useRef, useState } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { ControlSelect } from '../../blocks/control-select'
import { PowerLine } from '../../blocks/power-line'
import { ScenarioGroup } from '../../blocks/scenario-group'
import { ServerPowerFields } from '../../blocks/server-power-fields'
import { typedHere } from '../../blocks/typed-number-field'
import { ViewBar, ViewBarChips, ViewBarControl } from '../../blocks/view-bar'
import { numberPatch } from '../../domain/controls'
import { joinUnits, panelTitle } from '../../domain/format'
import { arrowRows } from '../../domain/releases/arrows'
import { releasePerBatch } from '../../domain/releases/batches'
import { releaseGrid } from '../../domain/releases/grid'
import { pageFacts, releaseBody, releasesControls, rowsLine, selectPatch, type ReleasesKey } from '../../domain/releases/page'
import { readReleases, resolveReleases, type ReleasesScenario } from '../../domain/releases/state'
import { releaseWords } from '../../domain/releases/words'
import { powerPatch, rackPatch, type PowerFamily } from '../../domain/server-power'
import { useHrefWith, useRoute, useSetSettings, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, MethodNote, PageFailed, PageHead, PageLoading, Panel, PanelCaption, SidePage, useFocusAfterMore } from '../../shell'
import './releases-page.css'

export const TITLE = 'Releases'

export interface ReleasesViewProps {
  // What is compared, once the index and the featured list are in.
  state: Loadable<ReleasesScenario>
  // The run files of the selection at the shape (toLoad, D132).
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  settings: RawSettings
  // The reader's own choice on the server power fold this visit; none: open exactly when the figure is changed (D128).
  powerChoice?: boolean | undefined
  onPowerOpenChange?(open: boolean): void
  onSelect?(key: ReleasesKey, value: string): void
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField).
  onNumber?(key: 'slo' | 'rack', value: number | null, typedAt?: string): void
  onPower?(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The address the page is drawn on (the store's, written out).
  at?: string
}

const NOTHING = () => {}

export function ReleasesView({
  state,
  runs,
  settings,
  powerChoice,
  onPowerOpenChange = NOTHING,
  onSelect = NOTHING,
  onNumber = NOTHING,
  onPower = NOTHING,
  at = '',
}: ReleasesViewProps): React.JSX.Element {
  // Names the server power field: the fold's trigger (one shared part with Explorer's and RNGD vs GPU's folds).
  const powerTriggerId = `${useId()}-power`
  const panel = useRef<HTMLDivElement>(null)
  const s = state.state === 'ready' ? state.value : undefined
  const loaded = runs.state === 'ready' ? runs.value : undefined
  // The rows once every run file is in; none while they load or when one failed (D145).
  const grid = s && loaded ? releaseGrid(s, loaded) : undefined
  // "more" pressed with these rows shown: once the step is drawn and its button gone, focus goes to the first row it
  // showed (the shared hook; rows are keyed `model|n` by data-shown-row, drawn from task 7).
  const morePressed = useFocusAfterMore(panel, grid?.rows.length, !!grid?.more)
  if (!s) {
    return (
      <Stack gap="xl">
        <PageHead title={TITLE} />
        {state.state === 'failed' ? <PageFailed message={state.message} /> : <PageLoading />}
      </Stack>
    )
  }
  const body = releaseBody(s)
  const perBatch = grid && loaded && body === 'per-batch' ? releasePerBatch(s, grid, loaded) : undefined
  const arrows = grid && body === 'arrows' ? arrowRows(grid, s.metric.higher) : undefined
  const words = releaseWords(s, grid, perBatch)
  const controls = releasesControls(s, settings)
  const facts = pageFacts(s, settings, { state: runs.state, grid, arrows, perBatch, words })
  const power = controls.power
  const powerOpen = powerChoice ?? power?.changed ?? false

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
      ]}
      // Server power, for a metric that divides by it: the shared folded card, closed to one line ("RNGD 3 kW"), open by
      // itself when the figure differs from its default; RNGD's field inside, named by the trigger.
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
  // The view controls on the panel's bar (D128): Metric, Sort by, Show; the view switch at the end (D140), so the three
  // do not move when it comes and goes.
  const view = controls.view
  const bar = (
    <ViewBar
      label="View controls"
      end={view && <ViewBarChips label={view.label} options={view.options} value={view.value} onChange={(v) => onSelect('view', v)} />}
    >
      <ViewBarControl control={controls.metric} onChange={onSelect} />
      <ViewBarControl control={controls.sort} fixed={controls.sort.fixed} onChange={onSelect} />
      <ViewBarControl control={controls.show} onChange={onSelect} />
    </ViewBar>
  )
  // "Show all 13 · 8 more" while Show hides ranked rows: it writes the next Show, replacing the address.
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
  const result =
    s.noResults || (grid && words.empty !== undefined) ? (
      // No shape at the count, or nothing ranked, or featured hiding every ranked row with "more" under it (D143).
      <Stack align="start" gap="lg">
        <p className="releases-line" data-releases-empty="">
          {words.empty}
        </p>
        {more}
      </Stack>
    ) : runs.state === 'failed' ? (
      <PageFailed message={runs.message} />
    ) : grid ? (
      <Stack align="start" gap="lg">
        <p className="releases-line" data-releases-body="">
          {rowsLine(grid)}
        </p>
        {more}
      </Stack>
    ) : (
      <PageLoading />
    )
  return (
    <div data-releases="" data-facts={JSON.stringify(facts)} ref={panel}>
      <SidePage title={TITLE} controls={column}>
        <Panel
          title={panelTitle(words.title)}
          bar={bar}
          note={
            // Nothing is compared with no shape at the count: no method and no caption, only the line.
            s.noResults ? undefined : (
              <MethodNote id="releases">
                {words.method.map((line, i) => (
                  <span key={i}>{joinUnits(line)}</span>
                ))}
              </MethodNote>
            )
          }
          raised
        >
          <div data-view={body}>{result}</div>
          {!s.noResults && words.caption.length > 0 && <PanelCaption data-releases-caption="">{words.caption.map((line) => joinUnits(line))}</PanelCaption>}
        </Panel>
      </SidePage>
    </div>
  )
}

// The reader's choice on the server power fold, kept for the visit and not in the address (as RNGD vs GPU's): none
// until the reader opens or closes it.
let powerChoiceThisVisit: boolean | undefined

export function ReleasesPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefWith = useHrefWith()
  const [powerChoice, setPowerChoice] = useState<boolean | undefined>(() => powerChoiceThisVisit)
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
      powerChoice={powerChoice}
      onPowerOpenChange={(open) => {
        powerChoiceThisVisit = open
        setPowerChoice(open)
      }}
      onSelect={(key, value) => state.state === 'ready' && write(selectPatch(state.value, key, value))}
      // A typed figure is written on the address it was typed on, and nowhere else (TypedNumberField; slice 6 task 2,
      // plan review Codex #13); a step is written.
      onNumber={(key, value, typedAt) => {
        if (!typedHere(typedAt, here)) return
        write(key === 'rack' ? rackPatch(route.settings, value) : numberPatch(key, value))
      }}
      onPower={(family, kw, typedAt) => typedHere(typedAt, here) && write(powerPatch(route.settings, family, kw))}
      at={here}
    />
  )
}
