// Explorer (slice 2): the page layout and the control column's four groups: Model and scenario (task 5), Compare,
// Chart, and Power and cost (task 6); in the main column the curve of the runs drawn (task 7) under its three basis
// lines (task 8), then Batches (task 9): its metric chips, the table, the selected batch and "copy all metrics". Which
// runs are drawn comes from one resolver, whatever the view (shown.ts, D33; slice 3 task 3). Pick runs… (slice 3 task
// 7) adds its run list under the chosen row and, above the chart, the warning for ticked runs that cannot be drawn.
// The run drawer (task 9) opens from a run's name in header line 2 or a Batches column head, and is in the address
// (`drawer`, with the selected batch `b`).
import { Stack } from '@furiosa-ai/ui-kit/components'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFeatured, useIndex, useRunsKeeping, type Loadable, type LoadedRun } from '../../data'
import type { Point, RunSummary } from '../../data/types'
import { buildBasis, type Basis } from '../../domain/explorer/basis'
import { compareOf, countPatch, shortcutPatch, swapPatch, swapsOf, withSwaps, type CompareModel, type Side, type Swaps } from '../../domain/explorer/compare'
import { buildBatches, copyRowText } from '../../domain/explorer/batches'
import type { ReleaseChanges } from '../../domain/explorer/releases'
import { buildSeries, colourNote, type ChangeFacts, type ExplorerSeries, type SeriesIdentity } from '../../domain/explorer/series'
import { exactLink, newestPatch, referencePatch, tickPatch, type RunPick } from '../../domain/explorer/run-list'
import { buildRunDrawer, drawerRunNames, type RunDrawerModel } from '../../domain/explorer/run-drawer'
import { resolveShown, shownChanges, shownMultiple, shownPoints, viewPatch, type ShownRuns } from '../../domain/explorer/shown'
import { readExplorer, resolveScenario, type ExplorerScenario, type ViewId } from '../../domain/explorer/state'
import { AXES, findMetric, type MetricContext, type MetricId } from '../../domain/metrics'
import type { Multiple } from '../../domain/slo'
import { TASKS, type TaskId } from '../../domain/scenario'
import { FAMILY_NAME, powerFigures, powerPatch, serverPower, type PowerFamily, type PowerFigures } from '../../domain/server-power'
import { useHrefFor, useHrefWith, useLeave, useRoute, useSetSettings, type HistoryMode, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, PageEmpty, PageFailed, PageHead, PageLoading, Panel, SidePage, useFoldOpen } from '../../shell'
import { BatchesPanel } from './batches-panel'
import { ChartGroup } from './chart-group'
import { ChartPanel } from './chart-panel'
import { CompareGroup } from './compare-group'
import { ModelScenarioGroup } from './model-scenario-group'
import { PowerCostGroup, PowerCostSummary } from './power-cost-group'
import { RunDrawer } from './run-drawer'
import { GoneRuns, RunList } from './run-list'
import { useSelectedBatch } from './use-selected-batch'

const TITLE = 'Explorer'
const taskLabel = (task: TaskId) => TASKS.find((t) => t.id === task)?.label ?? task
const taskBuilt = (task: TaskId) => TASKS.find((t) => t.id === task)?.built ?? false

const NO_SHAPE = 'No fixed-length generation results.'
const NO_MULTIPLE: Multiple = { state: 'none' }

// What the page draws now: the three views (Across releases from slice 3 task 5, Pick runs… from task 7) of a rebuilt
// task. A task not rebuilt says so (D13).
function notRebuilt(s: ExplorerScenario): string | undefined {
  if (s.task !== undefined && !taskBuilt(s.task)) return `${taskLabel(s.task)} is not rebuilt yet.`
  return undefined
}

// The run files the page loads (D29): the resolver's (shown.ts): for "vs RTX PRO 6000" the pair, or, for Best per
// side, every candidate of both sides until it is scored; under Across releases, Best per side's candidates for the
// count row (Codex, task 11). None where the task is not rebuilt.
export function runsToLoad(s: ExplorerScenario | undefined, shown: ShownRuns | undefined): string[] {
  if (s === undefined || shown === undefined) return []
  if (s.task !== undefined && !taskBuilt(s.task)) return []
  return [...shown.toLoad]
}

// The resolved facts as one blob, read by the comparison with the old page (as D30's data-facts will be). In Pick
// runs… it also carries the IDs drawn and the ticked IDs that cannot be (D51).
function facts(s: ExplorerScenario, shown: ShownRuns | undefined) {
  const pick = s.view === 'runs' ? shown?.pick : undefined
  return {
    ...(pick ? { drawn: pick.ticked.map((r) => r.id), gone: pick.gone.map((g) => g.id) } : {}),
    tasks: s.tasks,
    task: s.task,
    models: s.models.map((m) => m.value),
    model: s.model,
    shapes: s.shapes,
    shape: s.shape,
    view: s.view,
    x: s.x,
    y: s.y.id,
    table: s.tableMetric.id,
    tableFollows: s.tableFollows,
    slo: s.slo,
    scale: s.scale,
  }
}

// The four groups of the control column, always, in this order (structure doc). The first three are always open;
// Power and cost is the one that folds (designer, 12 Dec), closed at first, showing its values while closed.
export const GROUPS = [
  { id: 'model', title: 'Model and scenario' },
  { id: 'compare', title: 'Compare' },
  { id: 'chart', title: 'Chart' },
] as const
export const POWER = { id: 'power', title: 'Power and cost' } as const

// What each control writes to the address (D17): a view, Model, Shape, a count and a count shortcut add a history
// entry, so Back undoes them; Task, SLO, both axes, the Batches metric and server power replace the address. Choosing what is already
// shown writes nothing. An SLO that is not above zero, or an emptied field, removes the key, so the default shows
// (explorer.js:260); server power likewise (common.js:466). Clicking the active count shortcut changes nothing and
// the shortcut stays on (decision 8, Codex 17).
export interface Change {
  patch: Patch
  history: HistoryMode
  // Written into a pushed entry's history state, so the store can leave it as Back does (the drawer, D45).
  mark?: string
}
export const CHANGES = {
  // Slice 3 (D41): a change of task or model removes the ticks and the reference (on, vs). In Pick runs… it also writes
  // view=runs, so a view opened by inference from an old link's ticks stays Pick runs… (Codex 3).
  task: (task: TaskId, s: ExplorerScenario): Change => ({ patch: { task, on: null, vs: null, ...keepRuns(s) }, history: 'replace' }),
  model: (model: string, s: ExplorerScenario): Change | undefined =>
    model === s.model ? undefined : { patch: { model, on: null, vs: null, ...keepRuns(s) }, history: 'push' },
  // A shape keeps the ticks (D41); a ticked run with no results at the new shape is named by the warning (D43).
  shape: (scen: string, s: ExplorerScenario): Change | undefined =>
    scen === s.shape ? undefined : { patch: { scen, ...keepRuns(s) }, history: 'push' },
  slo: (slo: number | null, _s: ExplorerScenario): Change => ({
    patch: { slo: slo !== null && slo > 0 ? slo : null },
    history: 'replace',
  }),
  // Picking a view always writes `view`, even where the address had none (D18). "Pick runs…" starts from the runs on
  // screen; any other view removes on and vs (D41, shown.ts viewPatch).
  view: (view: ViewId, shown: ShownRuns): Change | undefined => pushed(viewPatch(view, shown)),
  // Pick runs… (D35): a tick or untick and the reference add an entry, so Back undoes each; "Newest only" replaces.
  tick: (pick: RunPick, runId: string, ticked: boolean): Change | undefined => pushed(tickPatch(pick, runId, ticked)),
  reference: (pick: RunPick, runId: string): Change | undefined => pushed(referencePatch(pick, runId)),
  newest: (pick: RunPick, on: boolean): Change | undefined => {
    const patch = newestPatch(pick, on)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  shortcut: (clicked: string, c: CompareModel): Change | undefined => pushed(shortcutPatch(c.shortcut, clicked)),
  count: (side: Side, clicked: string, c: CompareModel): Change | undefined => pushed(countPatch(c, side, clicked)),
  y: (y: string, s: ExplorerScenario): Change | undefined =>
    y === s.y.id || !findMetric(y)?.built ? undefined : { patch: { y }, history: 'replace' },
  x: (x: string, s: ExplorerScenario): Change | undefined =>
    x === s.x || !Object.hasOwn(AXES, x) ? undefined : { patch: { x }, history: 'replace' },
  // The Batches metric, as the old `table` key (explorer.js:411-414). Picking the chart's own metric while the table
  // follows it pins it, as the old pick did (common.js:453); the metric already picked writes nothing.
  table: (table: string, s: ExplorerScenario): Change | undefined =>
    !findMetric(table)?.built || (table === s.tableMetric.id && !s.tableFollows) ? undefined : { patch: { table }, history: 'replace' },
  power: (family: PowerFamily, kw: number | null, settings: RawSettings): Change | undefined => {
    const patch = powerPatch(settings, family, kw)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
}
const keepRuns = (s: ExplorerScenario): Patch => (s.view === 'runs' ? { view: 'runs' } : {})

// The run drawer in the address (D34, D35, D45). Opening it adds an entry carrying the mark, so Back closes it and
// Forward opens it again; switching run and stepping the batch replace the address. Closing it (its button, Esc, a
// click outside) leaves the entry: when the store pushed it, as Back does, so no spare step is left; otherwise (a
// pasted or reloaded link the store did not push) by removing `drawer` with a replace. Both routes end on the batch the
// reader last stepped to (portal-orch's call on Codex 4): `keep` is written on the entry the Back reaches. A close
// notice with no drawer in the address is a notice of a close already made (Back, or the kit's second notice): it
// does nothing (Codex 17).
export const DRAWER_MARK = 'drawer'
export const DRAWER = {
  open: (runId: string): Change => ({ patch: { drawer: runId }, history: 'push', mark: DRAWER_MARK }),
  run: (runId: string, settings: RawSettings): Change | undefined =>
    settings.drawer === runId ? undefined : { patch: { drawer: runId }, history: 'replace' },
  batch: (conc: number, settings: RawSettings): Change | undefined =>
    settings.b === String(conc) ? undefined : { patch: { b: conc }, history: 'replace' },
  close: (settings: RawSettings): { mark: string; otherwise: Patch; keep: Patch } | undefined =>
    settings.drawer === undefined ? undefined : { mark: DRAWER_MARK, otherwise: { drawer: null }, keep: { b: settings.b ?? null } },
}

// A click that follows the link in this page: the main button, no modifier. Any other (a new tab or window, Q13) is
// left to the browser, which opens the link's address: this view with the drawer.
export function isPlainClick(e: Pick<MouseEvent, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'defaultPrevented'>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.defaultPrevented
}

// The run the drawer shows (D45): a run on the chart whose file is in, at the shape shown and the selected batch
// (buildRunDrawer). A `drawer` key naming any other run opens nothing.
export function drawerOf(
  shown: ShownRuns | undefined,
  loaded: ReadonlyMap<string, LoadedRun> | undefined,
  runId: string | undefined,
  shape: string | undefined,
  selected: number | undefined,
  ctx: MetricContext,
): RunDrawerModel | undefined {
  if (runId === undefined || shape === undefined || shown === undefined || shown.pending) return undefined
  const run = shown.runs.find((r) => r.id === runId)
  const file = run && loaded?.get(run.id)
  return run && file ? buildRunDrawer(run, file, shape, selected, ctx) : undefined
}
function pushed(patch: Patch | undefined): Change | undefined {
  return patch === undefined ? undefined : { patch, history: 'push' }
}

export interface ExplorerViewProps {
  state: Loadable<ExplorerScenario>
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  // Compare's pair and count rows (compareOf); undefined where there is nothing to compare.
  compare: CompareModel | undefined
  // The runs drawn, whatever the view (resolveShown, D33): the chart, the basis lines, Batches and "copy all metrics"
  // all read them.
  shown: ShownRuns | undefined
  power: PowerFigures
  // How the metrics read: server power and scale.
  ctx: MetricContext
  // data/index.json's `generated` stamp, for "data as of" in the basis lines.
  generated?: string
  // Where a run's name in the basis lines and the Batches heads goes: this view with the drawer on that run (slice 3).
  runHref?(runId: string, shape: string | undefined): string
  // A click on a run's name (D45): the page opens the drawer on a plain click (isPlainClick); any other click follows
  // the link's address.
  onRunOpen?(runId: string, event: React.MouseEvent<HTMLAnchorElement>): void
  // The run drawer (D45, D46): the run the address names, if any; the Run details link of the batch shown; the
  // switcher, the stepper and a close notice; and once it has closed, where focus goes.
  drawer?: string
  detailsHref?(details: Record<string, string>): string
  onDrawerRun?(runId: string): void
  onDrawerBatch?(conc: number): void
  onDrawerClose?(): void
  onDrawerClosed?(runId: string): void
  // Whether Power and cost is open; closed by default.
  powerOpen?: boolean
  onPowerOpenChange?(open: boolean): void
  onTask(task: TaskId): void
  onModel(model: string): void
  onShape(shape: string): void
  onSlo(slo: number | null): void
  onView(view: ViewId): void
  onShortcut(clicked: string): void
  onCount(side: Side, clicked: string): void
  onY(metric: string): void
  onX(axis: string): void
  onPower(family: PowerFamily, kw: number | null): void
  onTable(metric: MetricId): void
  // The hand-picked counts swapped for the nearest measured one that the page keeps saying after it rewrote the
  // address to the counts drawn (useSwapNote; designer, 13 Dec).
  swapped?: Swaps
  // The selected batch (useSelectedBatch), held by the page for Batches and, once the kit's chart takes one, the
  // curve (K4).
  selected?: number
  onSelect(conc: number | undefined): void
  // Pick runs… (D40-D43): a tick or untick, the reference ('' for None), "Newest only", and the address "Copy link to
  // these exact runs" copies.
  onTick?(runId: string, ticked: boolean): void
  onReference?(runId: string): void
  onNewestOnly?(on: boolean): void
  exactHref?: string
  // Some of the run files are still on their way and the ones already in are drawn (useRunsKeeping): the chart is
  // marked busy, not replaced by its placeholder.
  refreshing?: boolean
}
const NOTHING_TO_DO = () => {}

export function ExplorerView({ state, ...rest }: ExplorerViewProps): React.JSX.Element {
  if (state.state !== 'ready' || state.value.task === undefined) {
    return (
      <Stack gap="xl">
        <PageHead title={TITLE} />
        {state.state === 'loading' ? (
          <PageLoading />
        ) : state.state === 'failed' ? (
          <PageFailed message={state.message} />
        ) : (
          // explorer.js:261: the old page's words when the site has nothing Explorer can draw.
          <PageEmpty title={NO_SHAPE} />
        )}
      </Stack>
    )
  }
  return <Resolved scenario={state.value} {...rest} />
}

function Resolved({
  scenario: s,
  runs,
  compare: asResolved,
  shown,
  swapped,
  power,
  ctx,
  generated = '',
  runHref = defaultRunHref,
  onRunOpen,
  drawer,
  detailsHref = defaultDetailsHref,
  onDrawerRun = NOTHING_TO_DO,
  onDrawerBatch = NOTHING_TO_DO,
  onDrawerClose = NOTHING_TO_DO,
  onDrawerClosed,
  powerOpen = false,
  onPowerOpenChange = () => {},
  onTask,
  onModel,
  onShape,
  onSlo,
  onView,
  onShortcut,
  onCount,
  onY,
  onX,
  onPower,
  onTable,
  selected,
  onSelect,
  onTick = NOTHING_TO_DO,
  onReference = NOTHING_TO_DO,
  onNewestOnly = NOTHING_TO_DO,
  exactHref = '',
  refreshing = false,
}: { scenario: ExplorerScenario } & Omit<ExplorerViewProps, 'state'>) {
  // A model of a rebuilt task with no fixed-length shape draws nothing: the old page's words (explorer.js:261), so the
  // main column does not wait for a pair that cannot come (Codex, task 11).
  const line = notRebuilt(s) ?? (s.shape === undefined ? NO_SHAPE : undefined)
  // The swaps the page keeps after rewriting the address go back on the rows: the column, the basis lines and
  // "copy all metrics" all read them there.
  const compare = asResolved && swapped ? withSwaps(asResolved, swapped) : asResolved
  const loaded = runs.state === 'ready' ? runs.value : undefined
  // The chart's series, read by the chart and, for each ticked run's swatch, the run list (D24: the line's own colour).
  const chart = useShownChart(s, shown, compare, loaded, ctx)
  const identities = useMemo(() => new Map<string, SeriesIdentity>(chart.series.map((x) => [x.id, x.identity])), [chart])
  const pick = s.view === 'runs' && line === undefined ? shown?.pick : undefined
  const drawerModel = line === undefined && runs.state === 'ready' && !waitingFor(shown, compare) ? drawerOf(shown, loaded, drawer, s.shape, selected, ctx) : undefined
  const drawerRuns = useMemo(() => {
    // Only runs whose file is in (D45: the drawer shows a run on the chart). A ticked run still on its way is not drawn
    // yet; choosing it would leave the drawer with nothing to show, and the sheet would close (Codex #4, task 11).
    const on = (shown?.runs ?? []).filter((r) => loaded?.has(r.id))
    const names = drawerRunNames(on)
    return on.map((r, i) => ({ id: r.id, label: names[i] ?? r.id, identity: identities.get(r.id) }))
  }, [shown, loaded, identities])
  const runList = pick && (
    <RunList pick={pick} identities={identities} exactHref={exactHref} onTick={onTick} onReference={onReference} onNewestOnly={onNewestOnly} />
  )
  const controls = (
    <ControlGroups
      label="Controls"
      open={powerOpen}
      onOpenChange={onPowerOpenChange}
      groups={GROUPS.map((g) => ({
        ...g,
        children: {
          model: <ModelScenarioGroup scenario={s} onTask={onTask} onModel={onModel} onShape={onShape} onSlo={onSlo} />,
          compare: <CompareGroup view={s.view} compare={compare} onView={onView} onShortcut={onShortcut} onCount={onCount} runList={runList} />,
          chart: <ChartGroup y={s.y} x={s.x} onY={onY} onX={onX} />,
        }[g.id],
      }))}
      folded={{ ...POWER, summary: <PowerCostSummary power={power} />, children: <PowerCostGroup power={power} onPower={onPower} /> }}
    />
  )
  return (
    <div data-resolved={JSON.stringify(facts(s, shown))}>
      <SidePage title={TITLE} controls={controls}>
        {line !== undefined ? (
          <PageEmpty title={line} />
        ) : (
          <>
            {pick && <GoneRuns asked={pick.ticked.length + pick.gone.length} gone={pick.gone} />}
            {runs.state === 'failed' ? (
              <Panel title="Chart">
                <PageFailed message={runs.message} />
              </Panel>
            ) : (
              <ShownChart
                scenario={s}
                shown={shown}
                compare={compare}
                chart={chart}
                waiting={loaded === undefined || waitingFor(shown, compare)}
                refreshing={refreshing}
                ctx={ctx}
                generated={generated}
                runHref={runHref}
                onRunOpen={onRunOpen}
              />
            )}
            {runs.state === 'failed' ? (
              <Panel title="Batches">{null}</Panel>
            ) : (
              <ShownBatches
                scenario={s}
                shown={shown}
                compare={compare}
                loaded={loaded}
                ctx={ctx}
                generated={generated}
                runHref={runHref}
                onRunOpen={onRunOpen}
                selected={selected}
                onSelect={onSelect}
                onTable={onTable}
              />
            )}
          </>
        )}
      </SidePage>
      <RunDrawer
        model={drawerModel}
        runs={drawerRuns}
        detailsHref={drawerModel ? detailsHref(drawerModel.details) : ''}
        onRun={onDrawerRun}
        onBatch={onDrawerBatch}
        onClose={onDrawerClose}
        onClosed={onDrawerClosed}
      />
    </div>
  )
}

// Run details on the shape shown, written as the old legend's link was (explorer.js:430). The page passes its own: this
// view with the drawer (D45).
function defaultRunHref(runId: string, shape: string | undefined): string {
  return `#run?${new URLSearchParams({ id: runId, ...(shape === undefined ? {} : { scen: shape }) })}`
}
function defaultDetailsHref(details: Record<string, string>): string {
  return `#run?${new URLSearchParams(details)}`
}

// Nothing is drawn yet: no Compare model, or Best per side waiting for its scores. No run is named then, and no side
// is said to be missing.
function waitingFor(shown: ShownRuns | undefined, compare: CompareModel | undefined): boolean {
  return shown === undefined || compare === undefined || shown.pending
}

// The figures the header reads from the files once they are in: the multiple ("vs RTX PRO 6000"), or the change
// figures (Across releases).
interface Figures {
  multiple: Multiple
  changes: ReleaseChanges | undefined
}

function figuresOf(s: ExplorerScenario, shown: ShownRuns, drawn: readonly { run: RunSummary; points: readonly Point[] }[], ctx: MetricContext): Figures {
  return { multiple: shownMultiple(shown, drawn, s.y, s.slo, ctx), changes: shownChanges(shown, drawn, s.y, s.slo, ctx) }
}

// The change figures as the chart's blob holds them (D51): unrounded, null where there is none.
function changeFacts(changes: ReleaseChanges | undefined): ChangeFacts | undefined {
  if (changes === undefined) return undefined
  const value = (c: ReleaseChanges['fromPrevious']) => (c.state === 'value' ? c.value : null)
  return { fromPrevious: value(changes.fromPrevious), sinceFirst: value(changes.sinceFirst) }
}

// The three basis lines of the runs drawn (D25): the chart's head, and the first three lines "copy all metrics" writes.
// "vs RTX PRO 6000" compares the lead with the run read against; a side with no run is named, and a count swapped for
// the nearest is said with its run (designer, 13 Dec), from Compare's rows. Across releases names its releases, their
// change figures once every file is in, and the releases with no run at the count (task 4).
function shownBasis(
  s: ExplorerScenario,
  shown: ShownRuns | undefined,
  compare: CompareModel | undefined,
  figures: Figures | undefined,
  generated: string,
  ctx: MetricContext,
): Basis {
  const drawn = waitingFor(shown, compare) ? undefined : shown
  const base = { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: drawn?.runs ?? [], generated, ctx }
  if (s.view === 'releases') {
    return buildBasis({
      ...base,
      compare: {
        view: 'releases',
        count: drawn?.releases?.count,
        changes: figures?.changes,
        missing: drawn?.releases?.missing ?? [],
        // No RNGD run is said only once nothing is waited for (task 4's note).
        absent: drawn && !drawn.lead ? [FAMILY_NAME.rngd] : [],
      },
    })
  }
  if (s.view === 'runs') {
    // Pick runs… (task 6's line 2): the ticked runs, and the lead against the reference.
    return buildBasis({ ...base, compare: { view: 'runs', lead: drawn?.lead, against: drawn?.against, multiple: figures?.multiple } })
  }
  const asked: Record<string, number> = {}
  if (drawn && compare)
    compare.rows.forEach((row, i) => {
      const run = i === 0 ? drawn.lead : drawn.against
      if (run && row.asked !== undefined) asked[run.id] = row.asked
    })
  const absent = drawn ? [drawn.lead ? undefined : FAMILY_NAME.rngd, drawn.against ? undefined : FAMILY_NAME.rtx].filter((n) => n !== undefined) : []
  return buildBasis({ ...base, compare: { view: 'vs', multiple: figures?.multiple, absent, asked } })
}

// What "copy all metrics" writes for a batch of the runs drawn (decision 7): copyRowText under the same basis lines the
// chart shows, the multiple read as the chart reads it.
export function shownCopyText(
  s: ExplorerScenario,
  shown: ShownRuns,
  compare: CompareModel | undefined,
  loaded: ReadonlyMap<string, LoadedRun>,
  generated: string,
  ctx: MetricContext,
): (conc: number) => string {
  return (conc) => {
    if (s.shape === undefined) return ''
    // Only the runs whose file is in: while a Pick runs… tick loads, the copy has no column for it, so its head lines
    // don't name it either (Codex #3, task 11). With every file in, this is `shown` itself.
    const have = (r: RunSummary | undefined) => (r && loaded.has(r.id) ? r : undefined)
    const inHand = shown.runs.every((r) => loaded.has(r.id))
      ? shown
      : { ...shown, runs: shown.runs.filter((r) => loaded.has(r.id)), lead: have(shown.lead), against: have(shown.against) }
    const drawn = shownPoints(inHand, loaded, s.shape)
    return copyRowText(shownBasis(s, inHand, compare, figuresOf(s, inHand, drawn, ctx), generated, ctx), drawn, conc, ctx)
  }
}

// The chart's series and the figures read from them, once the files are in (none while they, or Best per side's
// scores, are on their way): the files already in are drawn while the rest of a Pick runs… tick loads. Across releases
// names its lines by version alone, as the header names the hardware and count (D38).
interface ShownChartData {
  series: ExplorerSeries[]
  figures: Figures | undefined
}
function useShownChart(
  s: ExplorerScenario,
  shown: ShownRuns | undefined,
  compare: CompareModel | undefined,
  loaded: ReadonlyMap<string, LoadedRun> | undefined,
  ctx: MetricContext,
): ShownChartData {
  const waiting = loaded === undefined || waitingFor(shown, compare)
  return useMemo(() => {
    if (waiting || s.shape === undefined || shown === undefined) return { series: [], figures: undefined }
    const drawn = shownPoints(shown, loaded, s.shape)
    const names = s.view === 'releases' ? 'version' : 'run'
    return { series: buildSeries(drawn, s.x, s.y, ctx, { names }), figures: figuresOf(s, shown, drawn, ctx) }
  }, [waiting, s, shown, loaded, ctx])
}

// The curve of the runs drawn under its basis lines, or the kit's placeholder while their files (or Best per side's)
// are on their way. The lines name the runs from the index as soon as the resolver has them; the multiple once the
// files are in. While Best per side waits for its scores no run is named, and no side is said to be missing. When
// lines share a colour, the line under the chart says so (D39).
function ShownChart({
  scenario: s,
  shown,
  compare,
  chart,
  waiting,
  refreshing,
  ctx,
  generated,
  runHref,
  onRunOpen,
}: {
  scenario: ExplorerScenario
  shown: ShownRuns | undefined
  compare: CompareModel | undefined
  chart: ShownChartData
  waiting: boolean
  refreshing: boolean
  ctx: MetricContext
  generated: string
  runHref(runId: string, shape: string | undefined): string
  onRunOpen?: ExplorerViewProps['onRunOpen']
}) {
  const basis = useMemo(() => shownBasis(s, shown, compare, chart.figures, generated, ctx), [s, shown, compare, chart, generated, ctx])
  const changes = useMemo(() => changeFacts(chart.figures?.changes), [chart])
  const href = useMemo(() => (runId: string) => runHref(runId, s.shape), [runHref, s.shape])
  const ids = useMemo(() => ({ view: s.view, lead: shown?.lead?.id, against: shown?.against?.id }), [s.view, shown])
  return (
    <ChartPanel
      basis={basis}
      runHref={href}
      onRunOpen={onRunOpen}
      series={chart.series}
      shown={ids}
      x={s.x}
      y={s.y}
      slo={s.slo}
      multiple={chart.figures?.multiple ?? NO_MULTIPLE}
      loading={waiting}
      refreshing={refreshing}
      note={colourNote(chart.series)}
      changes={changes}
    />
  )
}

// Batches of the runs drawn (task 9, D26): the table metric's raw values, the SLO in words and the failed batches, the
// chips that pick its metric, the selected row and "copy all metrics", once the files are in; the page's loading state
// until then.
function ShownBatches({
  scenario: s,
  shown,
  compare,
  loaded,
  ctx,
  generated,
  runHref,
  onRunOpen,
  selected,
  onSelect,
  onTable,
}: {
  scenario: ExplorerScenario
  shown: ShownRuns | undefined
  compare: CompareModel | undefined
  loaded: ReadonlyMap<string, LoadedRun> | undefined
  ctx: MetricContext
  generated: string
  runHref(runId: string, shape: string | undefined): string
  onRunOpen?: ExplorerViewProps['onRunOpen']
  selected: number | undefined
  onSelect(conc: number | undefined): void
  onTable(metric: MetricId): void
}) {
  const waiting = loaded === undefined || waitingFor(shown, compare)
  const model = useMemo(
    () =>
      waiting || s.shape === undefined || shown === undefined
        ? undefined
        : buildBatches(shownPoints(shown, loaded, s.shape), s.tableMetric, s.tableFollows, s.slo, ctx),
    [waiting, s, shown, loaded, ctx],
  )
  const href = useMemo(() => (runId: string) => runHref(runId, s.shape), [runHref, s.shape])
  const copyText = useMemo(
    () => (shown === undefined || loaded === undefined ? () => '' : shownCopyText(s, shown, compare, loaded, generated, ctx)),
    [s, shown, compare, loaded, generated, ctx],
  )
  if (model === undefined)
    return (
      <Panel title="Batches">
        <PageLoading />
      </Panel>
    )
  return <BatchesPanel model={model} runHref={href} onRunOpen={onRunOpen} selected={selected} onSelect={onSelect} onMetric={onTable} copyText={copyText} />
}

// Bound to the address and the data. On an old #embed link a Task choice also leaves the alias, so it survives a
// reload (Codex 15, settings/old-links.ts). Whether Power and cost is open is kept for the visit, not in the address
// (D27).
export function ExplorerPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefFor = useHrefFor()
  const hrefWith = useHrefWith()
  const leave = useLeave()
  const [powerOpen, setPowerOpen] = useFoldOpen('explorer')
  const [selected, setSelected] = useSelectedBatch()
  const state = useMemo<Loadable<ExplorerScenario>>(() => {
    if (index.state !== 'ready') return index
    if (featured.state !== 'ready') return featured
    return { state: 'ready', value: resolveScenario(index.value, featured.value, readExplorer(route.settings)) }
  }, [index, featured, route.settings])
  const asked = useMemo(() => readExplorer(route.settings), [route.settings])
  const ctx = useMemo<MetricContext>(() => ({ serverPower: serverPower(route.settings), scale: 'measured' }), [route.settings])
  const power = useMemo(() => powerFigures(route.settings), [route.settings])
  // Compare's rows need no run file, except Best per side, which scores every candidate: only then are those files
  // asked for; otherwise the pair's two.
  const ready = state.state === 'ready' && index.state === 'ready' ? { s: state.value, index: index.value } : undefined
  const first = ready ? compareOf(ready.index, ready.s, asked, undefined, ctx) : undefined
  const ids = runsToLoad(ready?.s, ready ? resolveShown(ready.index, ready.s, asked, first) : undefined)
  // In Pick runs… a tick keeps the curves already drawn while the new file loads (task 7).
  const kept = useRunsKeeping(ids, ready?.s.view === 'runs')
  const runs = kept.runs
  const compare = ready && first?.pending && runs.state === 'ready' ? compareOf(ready.index, ready.s, asked, runs.value, ctx) : first
  // The runs drawn (D33), from Compare's model once Best per side is scored.
  const shown = ready ? resolveShown(ready.index, ready.s, asked, compare) : undefined
  const swapped = useSwapNote(route.settings, compare, setSettings)
  const pick = ready?.s.view === 'runs' ? shown?.pick : undefined
  // "Copy link to these exact runs" (D43): every key that decides what is drawn written out; any key exactLink leaves
  // out (the drawer, a reference that is not drawn) removed.
  const exactHref = useMemo(() => {
    if (!ready || !pick) return ''
    const exact = exactLink(route.settings, ready.s, pick)
    return hrefWith({ ...Object.fromEntries(Object.keys(route.settings).map((k) => [k, null])), ...exact })
  }, [ready?.s, pick, route.settings, hrefWith])
  const apply = (change: Change | undefined) => {
    if (change !== undefined) setSettings(change.patch, { history: change.history, ...(change.mark === undefined ? {} : { mark: change.mark }) })
  }
  // The drawer (D45). The name that opened it gets focus back when it closes; a drawer that came from a pasted or
  // reloaded link has no such name, so focus goes to the run's Batches head (Codex 17).
  const opener = useRef<HTMLElement | null>(null)
  const settingsNow = useRef(route.settings)
  settingsNow.current = route.settings
  const onDrawerClosed = useCallback((runId: string) => {
    const target = opener.current?.isConnected ? opener.current : drawerFocusTarget(runId)
    opener.current = null
    target?.focus()
  }, [])
  const onDrawerClose = useCallback(() => {
    const close = DRAWER.close(settingsNow.current)
    if (close) leave(close.mark, close.otherwise, close.keep)
  }, [leave])
  const on = <T,>(rule: (value: T, s: ExplorerScenario) => Change | undefined) => (value: T) => {
    if (state.state === 'ready') apply(rule(value, state.value))
  }
  return (
    <ExplorerView
      state={state}
      runs={runs}
      compare={compare}
      shown={shown}
      power={power}
      ctx={ctx}
      generated={index.state === 'ready' ? index.value.generated : ''}
      runHref={(id) => hrefWith({ drawer: id })}
      onRunOpen={(id, e) => {
        if (!isPlainClick(e)) return
        e.preventDefault()
        opener.current = e.currentTarget
        apply(DRAWER.open(id))
      }}
      drawer={route.settings.drawer}
      detailsHref={(details) => hrefFor('run', details)}
      onDrawerRun={(id) => apply(DRAWER.run(id, route.settings))}
      onDrawerBatch={(conc) => apply(DRAWER.batch(conc, route.settings))}
      onDrawerClose={onDrawerClose}
      onDrawerClosed={onDrawerClosed}
      swapped={swapped}
      powerOpen={powerOpen}
      onPowerOpenChange={setPowerOpen}
      onTask={on(CHANGES.task)}
      onModel={on(CHANGES.model)}
      onShape={on(CHANGES.shape)}
      onSlo={on(CHANGES.slo)}
      onView={(view) => shown && apply(CHANGES.view(view, shown))}
      onShortcut={(clicked) => compare && apply(CHANGES.shortcut(clicked, compare))}
      onCount={(side, clicked) => compare && apply(CHANGES.count(side, clicked, compare))}
      onY={on(CHANGES.y)}
      onX={on(CHANGES.x)}
      onTable={on(CHANGES.table)}
      selected={selected}
      onSelect={setSelected}
      onPower={(family, kw) => apply(CHANGES.power(family, kw, route.settings))}
      onTick={(runId, ticked) => pick && apply(CHANGES.tick(pick, runId, ticked))}
      onReference={(runId) => pick && apply(CHANGES.reference(pick, runId))}
      onNewestOnly={(newest) => pick && apply(CHANGES.newest(pick, newest))}
      exactHref={exactHref}
      refreshing={kept.refreshing}
    />
  )
}

// Where focus goes when a drawer with no opener closes (a pasted or reloaded link; Codex 17): the run's name in its
// Batches column head, where the drawer opens from; else the page's title.
function drawerFocusTarget(runId: string): HTMLElement | null {
  const head = [...document.querySelectorAll<HTMLElement>('th[data-run]')].find((th) => th.dataset.run === runId)
  return head?.querySelector<HTMLElement>('a') ?? document.querySelector<HTMLElement>('main h1')
}

// A hand-picked count the model lacks is drawn as the nearest one it has (compare.ts). The address is then rewritten
// to the count drawn, with a replace, so Back gains no step and a link copied at any moment says what is on screen
// (designer, 13 Dec). The swap is still said, in the column and over the chart, until the address next changes: the
// swaps are kept with the rewritten address, and dropped once the address is another. A reload of the rewritten link
// swaps nothing, so it says nothing.
//
// The selected batch (`b`) and the open drawer (`drawer`) are in the address too (slice 3), but neither changes what
// is compared, so the key that decides "another address" leaves them out: selecting a row keeps the note.
const NOT_FOR_SWAP_NOTE: ReadonlySet<string> = new Set(['b', 'drawer'])
export function swapNoteKey(settings: RawSettings): string {
  return JSON.stringify(
    Object.entries(settings)
      .filter(([k]) => !NOT_FOR_SWAP_NOTE.has(k))
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}

function useSwapNote(
  settings: RawSettings,
  compare: CompareModel | undefined,
  set: (patch: Patch, options?: { history?: HistoryMode }) => void,
): Swaps | undefined {
  const key = swapNoteKey(settings)
  const patch = compare ? swapPatch(compare) : undefined
  const swaps = compare ? swapsOf(compare) : {}
  const [kept, setKept] = useState<{ swaps: Swaps; key?: string }>()
  const want = patch === undefined ? '' : JSON.stringify([patch, swaps])
  useEffect(() => {
    if (want) {
      const [p, s] = JSON.parse(want) as [Patch, Swaps]
      setKept({ swaps: s })
      set(p, { history: 'replace' })
      return
    }
    // The first address after the rewrite is the one the swaps belong to; any other drops them.
    setKept((k) => (k === undefined ? k : k.key === undefined ? { ...k, key } : k.key === key ? k : undefined))
  }, [want, key, set])
  return kept && (kept.key === undefined || kept.key === key) ? kept.swaps : undefined
}
