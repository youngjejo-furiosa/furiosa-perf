// Explorer (slice 2): the page layout and the control column's two groups, Model and scenario (task 5) and Compare; in
// the main column the chart bar (chart-bar.tsx), which holds Server power where it is used (layout plan, task 1), then
// the curve of the runs drawn (task 7) under its three basis lines (task 8), then Batches (task 9): its metric chips, the table, the selected batch and "copy all metrics". Which
// runs are drawn comes from one resolver, whatever the view (shown.ts, D33; slice 3 task 3). Pick runs… (slice 3 task
// 7) adds its run list under the chosen row and, above the chart, the warning for ticked runs that cannot be drawn.
// The run drawer (task 9) opens from a run's name in header line 2 or a Batches column head, and is in the address
// (`drawer`, with the selected batch `b`). Embedding and Rerank (slice 8, D151) are drawn in the same frame: the page
// resolves their view (pooling/state.ts) and Resolved puts its parts in place of Text's (pooling-view.tsx), so the
// column stays mounted across a change of task.
import { useToast } from '@furiosa-ai/ui-kit/components'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { keptRuns, useFeatured, useIndex, useRunsKeeping, type KeptRuns, type Loadable, type LoadedRun } from '../../data'
import type { Point, RunSummary, SiteIndex } from '../../data/types'
import { PowerControl } from '../../blocks/power-control'
import { typedHere } from '../../blocks/typed-number-field'
import { buildBasis, type Basis } from '../../domain/explorer/basis'
import { compareOf, countPatch, shortcutPatch, swapPatch, swapsOf, withSwaps, type CompareModel, type Side, type Swaps } from '../../domain/explorer/compare'
import { buildBatches, copyRowText, type BatchesModel } from '../../domain/explorer/batches'
import { batchesCsv, csvName, curveDrawn, exportReady, exportWhy, pictureName, pictureText } from '../../domain/explorer/export'
import type { ReleaseChanges } from '../../domain/explorer/releases'
import { buildRack, type RackModel } from '../../domain/explorer/rack'
import { buildSeries, colourNote, figureOnChart, viewCallout, type ChangeFacts, type ExplorerSeries, type SeriesIdentity } from '../../domain/explorer/series'
import { imageTokenMap, textOnlyNote, textOnlyRuns } from '../../domain/explorer/image-text'
import { metricBar, metricPatch } from '../../domain/explorer/metric-bar'
import { exactLink, newestPatch, referencePatch, tickPatch, type RunPick } from '../../domain/explorer/run-list'
import { buildRunDrawer, drawerRunNames, type RunDrawerModel } from '../../domain/explorer/run-drawer'
import { resolveShown, shownChanges, shownMultiple, shownPoints, viewPatch, type ShownRuns } from '../../domain/explorer/shown'
import { optionPatch, type OptionKey } from '../../domain/explorer/options'
import { settingUse } from '../../domain/explorer/setting-use'
import { readExplorer, resolveScenario, type ExplorerAsked, type ExplorerScenario, type ViewId } from '../../domain/explorer/state'
import { poolIdentities } from '../../domain/pooling/chart'
import { everUndrawn, NOT_DRAWN, poolMix, undrawnRuns } from '../../domain/pooling/mix'
import { poolDrawer } from '../../domain/pooling/drawer'
import { poolFileName, poolFiles } from '../../domain/pooling/export'
import { limitPatch, poolExactLink, poolingPatch, poolingView, readPooling, resolvePooling, type PoolingKey, type PoolingView } from '../../domain/pooling/state'
import { AXES, type MetricContext, type MetricDef, type MetricId } from '../../domain/metrics'
import { customEmpty, formulaPatch, paramPatch, parameterRows, type ParameterRow } from '../../domain/custom-y'
import type { Multiple } from '../../domain/slo'
import { taskName, TASKS, type TaskId } from '../../domain/scenario'
import { FAMILY_NAME, powerControl, powerFamilies, powerFigures, powerPatch, rackPatch, serverPower, type PowerFamily, type PowerFigures } from '../../domain/server-power'
import { useHrefFor, useHrefWith, useLeave, useRoute, useSetSettings, type HistoryMode, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, OnePage, PageEmpty, PageFailed, PageLoading, Panel, SidePage } from '../../shell'
import { BatchesPanel } from './batches-panel'
import { ChartBar } from './chart-bar'
import { ChartPanel, type ChartPanelProps } from './chart-panel'
type ChartPanelStage = ChartPanelProps['stage']
import { ExportMenu } from './export-menu'
import { useExport, type Notice } from './use-export'
import { FormulaPanel } from './formula-panel'
import { CompareGroup } from './compare-group'
import { ModelScenarioGroup } from './model-scenario-group'
import { RunDrawer } from './run-drawer'
import { TextOnlyRun, textOnlyRow } from './text-only-run'
import { GoneRuns, RunList } from './run-list'
import { PoolingMain, poolingFacts, poolRow } from './pooling-view'
import { useSelectedBatch } from './use-selected-batch'

const TITLE = 'Explorer'
const taskBuilt = (task: TaskId) => TASKS.find((t) => t.id === task)?.built ?? false

const NO_SHAPE = 'No fixed-length generation results.'
const NO_MULTIPLE: Multiple = { state: 'none' }

// What the page draws now: the three views (Across releases from slice 3 task 5, Pick runs… from task 7) of a rebuilt
// task. A task not rebuilt says so (D13).
function notRebuilt(s: ExplorerScenario): string | undefined {
  if (s.task !== undefined && !taskBuilt(s.task)) return `${taskName(s.task)} is not rebuilt yet.`
  return undefined
}

// The run files the page loads (D29): the resolver's (shown.ts): for "vs RTX PRO 6000" the pair, or, for Best per
// side, every candidate of both sides until it is scored; under Across releases, Best per side's candidates for the
// count row (Codex, task 11). None where the task is not rebuilt.
export function runsToLoad(s: ExplorerScenario | undefined, shown: ShownRuns | undefined, built: (task: TaskId) => boolean = taskBuilt): string[] {
  if (s === undefined || shown === undefined) return []
  if (s.task !== undefined && !built(s.task)) return []
  return [...shown.toLoad]
}

export interface ExplorerLoads {
  // Compare's model and the runs drawn: from the first files once Best per side has scored them, else the first result.
  compare: CompareModel | undefined
  shown: ShownRuns
  // The first step's files: the runs drawn, or every candidate while Best per side waits (runsToLoad).
  runs: string[]
  // The second step's: the Text files of the text-only lines of the runs drawn (D68; shown.ts ShownRuns.textOnly).
  textOnly: string[]
}

// The run files the page asks for, in two steps (D29; Codex 1, slice 4 task 8). First the runs Compare's first,
// unscored result needs. Then the Text files of the runs drawn, read from the result once the first files are in: under
// Best per side the first result draws nothing, so the winners' Text files are known only once they are scored. With
// no Best per side to wait for, both are known at once. `loaded`: the first step's files, once in. `built`: whether a
// task is rebuilt (the task list's; task 9 marks Image + text built).
export function explorerLoads(
  index: SiteIndex,
  s: ExplorerScenario,
  asked: ExplorerAsked,
  ctx: MetricContext,
  loaded: ReadonlyMap<string, LoadedRun> | undefined,
  built: (task: TaskId) => boolean = taskBuilt,
): ExplorerLoads {
  const first = compareOf(index, s, asked, undefined, ctx)
  const firstShown = resolveShown(index, s, asked, first)
  const compare = first?.pending && loaded ? compareOf(index, s, asked, loaded, ctx) : first
  const shown = compare === first ? firstShown : resolveShown(index, s, asked, compare)
  const rebuilt = s.task === undefined || built(s.task)
  return { compare, shown, runs: runsToLoad(s, firstShown, built), textOnly: rebuilt ? [...shown.textOnly] : [] }
}

// The files the page draws from (D29): the first step's (useRunsKeeping), and, while the text-only lines need Text files,
// those too. With none asked for, the first step's as they are. Otherwise loading until both are in, so the chart is
// never drawn without the lines it has (Codex 1); failed when either fails. Files kept from the set before while a new
// tick loads (Pick runs…) are kept in both. `last` (Pick runs… only): the files last on screen. While a Text file
// that none of those was loads (a tick of a run that has one beside runs that have none), the ones the new set still
// holds stay shown, marked refreshing, rather than the chart going back to its placeholder (task 9).
export function withTextOnly(runs: KeptRuns, text: KeptRuns, textIds: readonly string[], last?: ReadonlyMap<string, LoadedRun>): KeptRuns {
  if (!textIds.length || runs.runs.state !== 'ready') return runs
  if (text.runs.state === 'failed') return { runs: text.runs, refreshing: false }
  if (text.runs.state === 'loading') {
    const loading: KeptRuns['runs'] = { state: 'loading' }
    return keptRuns(loading, last, [...runs.runs.value.keys(), ...textIds])
  }
  return { runs: { state: 'ready', value: new Map([...runs.runs.value, ...text.runs.value]) }, refreshing: runs.refreshing || text.refreshing }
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
    // Slice 4 (D52; Codex 7): what the address asks of each chart option, applied or not.
    options: s.asked,
  }
}

// The two groups of the control column, always, in this order (structure doc; the Chart group became the chart bar,
// chart controls placement, option A, 14 Dec; Power and cost became Server power on that bar, layout plan, task 1).
// Both are always open: nothing folds (feedback round 1, F11).
export const GROUPS = [
  { id: 'model', title: 'Model and scenario' },
  { id: 'compare', title: 'Compare' },
] as const

// The hardware the page draws, for Server power's rows: the runs drawn, or while Best per side waits for its scores the
// runs it chooses from.
function hardwareDrawn(s: ExplorerScenario, shown: ShownRuns | undefined): string[] {
  if (shown === undefined) return []
  const runs = shown.pending ? s.runs.filter((r) => shown.toLoad.includes(r.id)) : shown.runs
  return runs.map((r) => r.hw)
}

// What each control writes to the address (D17): a view, Model, Shape, a count and a count shortcut add a history
// entry, so Back undoes them; Task, SLO, both axes, the Batches metric and server power replace the address. The model,
// shape, reference or count already shown, picked, is written with a replace until the address names it (shownPick);
// any other choice already shown writes nothing. An SLO that is not above zero, or an emptied field, removes the key, so the default shows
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
    model === s.model ? shownPick(s.named.model, { model }) : { patch: { model, on: null, vs: null, ...keepRuns(s) }, history: 'push' },
  // A shape keeps the ticks (D41); a ticked run with no results at the new shape is named by the warning (D43).
  shape: (scen: string, s: ExplorerScenario): Change | undefined =>
    scen === s.shape ? shownPick(s.named.shape, { scen }) : { patch: { scen, ...keepRuns(s) }, history: 'push' },
  slo: (slo: number | null, _s: ExplorerScenario): Change => ({
    patch: { slo: slo !== null && slo > 0 ? slo : null },
    history: 'replace',
  }),
  // Picking a view always writes `view`, even where the address had none (D18). "Pick runs…" starts from the runs on
  // screen; any other view removes on and vs (D41, shown.ts viewPatch).
  view: (view: ViewId, shown: ShownRuns): Change | undefined => pushed(viewPatch(view, shown)),
  // Pick runs… (D35): a tick or untick and the reference add an entry, so Back undoes each; "Newest only" replaces.
  tick: (pick: RunPick, runId: string, ticked: boolean): Change | undefined => pushed(tickPatch(pick, runId, ticked)),
  reference: (pick: RunPick, runId: string): Change | undefined => {
    const patch = referencePatch(pick, runId)
    return patch === undefined ? undefined : { patch, history: runId === (pick.reference?.id ?? '') ? 'replace' : 'push' }
  },
  newest: (pick: RunPick, on: boolean): Change | undefined => {
    const patch = newestPatch(pick, on)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  shortcut: (clicked: string, c: CompareModel): Change | undefined => pushed(shortcutPatch(c.shortcut, clicked)),
  count: (side: Side, clicked: string, c: CompareModel): Change | undefined => {
    const patch = countPatch(c, side, clicked)
    const shown = c.rows.find((r) => r.side === side)?.picked
    return patch === undefined ? undefined : { patch, history: Number(clicked) === shown ? 'replace' : 'push' }
  },
  // "Cost (TCO) or custom…" is a Y as any other (slice 4 task 7): it draws the address's formula and opens its panel.
  // An entry of the metric list: a metric, or a total per 8-card server (metric-bar.ts).
  y: (choice: string, s: ExplorerScenario): Change | undefined => {
    const patch = metricPatch(s, choice)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  x: (x: string, s: ExplorerScenario): Change | undefined =>
    x === s.x || !Object.hasOwn(AXES, x) ? undefined : { patch: { x }, history: 'replace' },
  // The Batches metric, as the old `table` key (explorer.js:411-414). Picking the chart's own metric while the table
  // follows it pins it, as the old pick did (common.js:453); the metric already picked writes nothing.
  // Only a metric of the page's list (Codex 6): the custom one only while Y is custom.
  table: (table: string, s: ExplorerScenario): Change | undefined =>
    !s.metrics.some((m) => m.id === table) || (table === s.tableMetric.id && !s.tableFollows) ? undefined : { patch: { table }, history: 'replace' },
  power: (family: PowerFamily, kw: number | null, settings: RawSettings): Change | undefined => {
    const patch = powerPatch(settings, family, kw)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  // Rack power (D53, D62): as server power, a replace; zero or less, or an emptied field, removes the key.
  rack: (kw: number | null, settings: RawSettings): Change | undefined => {
    const patch = rackPatch(settings, kw)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  // The formula panel (D53, D65): its Name and Formula fields write the text as typed, the default or an empty field
  // removing the key; a parameter its number, an emptied field removing the key (custom-y.ts). Each replaces.
  formula: (field: 'fy' | 'fname', text: string, settings: RawSettings): Change | undefined => {
    const patch = formulaPatch(settings, field, text)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  param: (key: string, value: number | null, settings: RawSettings): Change | undefined => {
    const patch = paramPatch(settings, key, value)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
  // A chart option (D53): it replaces the address; its default removes the key (options.ts optionPatch).
  option: (key: OptionKey, value: string, s: ExplorerScenario): Change | undefined => {
    const patch = optionPatch(s, key, value)
    return patch === undefined ? undefined : { patch, history: 'replace' }
  },
}

// How every number on the page reads (D56): server power from the address, and the scenario's scale, per 8-card server
// only on a total the address scales. As measured while the scenario is not resolved.
export function metricContext(settings: RawSettings, s: ExplorerScenario | undefined): MetricContext {
  return { serverPower: serverPower(settings), scale: s?.scale ?? 'measured' }
}
// What is shown, picked: written until the address names it, so it stays when another choice would change the default (the
// user's rule, 23 Dec: a reader's pick always wins; Embedding and Rerank's rule is poolingPatch). It replaces: nothing
// on the page changes, so it is no Back step, and no tick is removed.
const shownPick = (named: boolean, patch: Patch): Change | undefined => (named ? undefined : { patch, history: 'replace' })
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
  metrics?: ExplorerScenario['metrics'],
): RunDrawerModel | undefined {
  if (runId === undefined || shape === undefined || shown === undefined || shown.pending) return undefined
  const run = shown.runs.find((r) => r.id === runId)
  const file = run && loaded?.get(run.id)
  // The page's metrics (Codex 6): the custom one too while Y is custom.
  return run && file ? buildRunDrawer(run, file, shape, selected, ctx, metrics) : undefined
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
  // The site's index (Image + text, D68): where each run drawn finds its text-only run. Without it, none is drawn.
  index?: SiteIndex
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
  // A chart option, on the chart bar or (the text-only run) in Compare (D53: it replaces the address).
  onOption?(key: OptionKey, value: string): void
  onTask(task: TaskId): void
  onModel(model: string): void
  onShape(shape: string): void
  // With a typed figure, the address it was typed on (TypedNumberField; follow-up, 14 Dec).
  onSlo(slo: number | null, typedAt?: string): void
  onView(view: ViewId): void
  onShortcut(clicked: string): void
  onCount(side: Side, clicked: string): void
  onY(metric: string): void
  onX(axis: string): void
  onPower(family: PowerFamily, kw: number | null, typedAt?: string): void
  // Rack power (D62); null: the field was emptied.
  onRack?(kw: number | null, typedAt?: string): void
  // The formula panel (D65), while Y is custom: the address it is drawn on (a field's draft belongs to it, Codex 18), and
  // what its fields write, each with the address the text was typed on.
  at?: string
  onFormula?(field: 'fy' | 'fname', text: string, at: string): void
  onParam?(key: string, value: number | null, at: string): void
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
  // Export (D71-D76): the address "Copy link" copies (the page's own; in Pick runs… the link to these exact runs, D75),
  // and where a toast goes (the kit's ToastProvider in the shell).
  link?: string
  onNotice?(notice: Notice): void
  // Embedding and Rerank (slice 8, D151): their view, resolved by the page (pooling/state.ts), drawn in this frame in
  // place of Text's parts; and what their Request and Input length report. Task, Model, the metric, a tick and "Newest
  // only" come through Text's own handlers, which the page points at the pooling rules.
  pooling?: PoolingView
  onPool?(key: 'batch' | 'len', value: string): void
  // Their E2EL limit (D157), on the chart bar; null: the field was emptied. With a typed figure, the address it was
  // typed on.
  onLimit?(limit: number | null, typedAt?: string): void
  // Embedding and Rerank's grid: the run chosen (slice 8 task 4).
  onGridRun?(runId: string): void
}
const NOTHING_TO_DO = () => {}
// Text's parts draw nothing while Embedding or Rerank is shown (Resolved's `line`).
const POOLING_SHOWN = ''
const NO_FILES: ReadonlyMap<string, LoadedRun> = new Map()

export function ExplorerView({ state, ...rest }: ExplorerViewProps): React.JSX.Element {
  if (state.state !== 'ready' || state.value.task === undefined) {
    return (
      <OnePage title={TITLE}>
        {state.state === 'loading' ? (
          <PageLoading />
        ) : state.state === 'failed' ? (
          <PageFailed message={state.message} />
        ) : (
          // explorer.js:261: the old page's words when the site has nothing Explorer can draw.
          <PageEmpty title={NO_SHAPE} />
        )}
      </OnePage>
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
  index,
  generated = '',
  runHref = defaultRunHref,
  onRunOpen,
  drawer,
  detailsHref = defaultDetailsHref,
  onDrawerRun = NOTHING_TO_DO,
  onDrawerBatch = NOTHING_TO_DO,
  onDrawerClose = NOTHING_TO_DO,
  onDrawerClosed,
  onOption = NOTHING_TO_DO,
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
  onRack = NOTHING_TO_DO,
  at = '',
  onFormula = NOTHING_TO_DO,
  onParam = NOTHING_TO_DO,
  onTable,
  selected,
  onSelect,
  onTick = NOTHING_TO_DO,
  onReference = NOTHING_TO_DO,
  onNewestOnly = NOTHING_TO_DO,
  exactHref = '',
  refreshing = false,
  link = '',
  onNotice = NOTHING_TO_DO,
  pooling,
  onPool = NOTHING_TO_DO,
  onLimit = NOTHING_TO_DO,
  onGridRun = NOTHING_TO_DO,
}: { scenario: ExplorerScenario } & Omit<ExplorerViewProps, 'state'>) {
  // A model of a rebuilt task with no fixed-length shape draws nothing: the old page's words (explorer.js:261), so the
  // main column does not wait for a pair that cannot come (Codex, task 11). On Embedding and Rerank, Text's parts are
  // given nothing to draw, as for a task not rebuilt, and theirs are drawn instead.
  const line = pooling !== undefined ? POOLING_SHOWN : (notRebuilt(s) ?? (s.shape === undefined ? NO_SHAPE : undefined))
  // The swaps the page keeps after rewriting the address go back on the rows: the column, the basis lines and
  // "copy all metrics" all read them there.
  const compare = asResolved && swapped ? withSwaps(asResolved, swapped) : asResolved
  const loaded = runs.state === 'ready' ? runs.value : undefined
  // The chart's series, read by the chart and, for each ticked run's swatch, the run list (D24: the line's own colour).
  // The rack power the rack chart reads, while it is on (D58): line 3 then names it (D70).
  const rackKw = s.rack ? power.rack : undefined
  // Custom Y (D63-D65): one parameter row per hardware and count drawn, read by the panel, the basis lines and the
  // chart's words when it draws nothing.
  const params = useMemo(() => (s.custom && line === undefined ? parameterRows(waitingFor(shown, compare) ? [] : (shown?.runs ?? []), s.custom) : []), [s.custom, line, shown, compare])
  const chart = useShownChart(s, shown, compare, loaded, ctx, rackKw, index)
  const identities = useMemo(() => (pooling ? poolIdentities(pooling) : new Map<string, SeriesIdentity>(chart.series.map((x) => [x.id, x.identity]))), [chart, pooling])
  const undrawn = useMemo(
    () => pooling && loaded && { reason: NOT_DRAWN, now: undrawnRuns(pooling, poolMix(pooling, loaded)), ever: everUndrawn(pooling, loaded) },
    [pooling, loaded],
  )
  const pick = s.view === 'runs' && line === undefined ? shown?.pick : undefined
  const textDrawer = line === undefined && runs.state === 'ready' && !waitingFor(shown, compare) ? drawerOf(shown, loaded, drawer, s.shape, selected, ctx, s.metrics) : undefined
  // Embedding and Rerank's own, at the chart's length and request (D161).
  const drawerModel = pooling ? loaded && poolDrawer(pooling, loaded, { drawer, b: selected }) : textDrawer
  const drawerRuns = useMemo(() => {
    // Only runs whose file is in (D45: the drawer shows a run on the chart). A ticked run still on its way is not drawn
    // yet; choosing it would leave the drawer with nothing to show, and the sheet would close (Codex #4, task 11).
    const on = (pooling ? pooling.drawn : (shown?.runs ?? [])).filter((r) => loaded?.has(r.id))
    const names = drawerRunNames(on)
    return on.map((r, i) => ({ id: r.id, label: names[i] ?? r.id, identity: identities.get(r.id) }))
  }, [shown, pooling, loaded, identities])
  // The three basis lines and Batches as shown, read by the chart's head, the table and the files (D74).
  const waiting = loaded === undefined || waitingFor(shown, compare)
  // Whether the chart shows the multiple's number (B2 L11, Codex review #6): from the same callout the chart is handed
  // (ShownChart), so the caption leaves the figure to the chart exactly there.
  const onChart = useMemo(
    () =>
      figureOnChart(viewCallout(chart.series, s.x, s.y, s.slo, chart.figures?.multiple ?? NO_MULTIPLE, { view: s.view, against: shown?.against?.id }, chart.rack !== undefined), s.slo, {
        series: chart.series,
        yScale: s.yScale,
      }),
    [chart, s.x, s.y, s.slo, s.view, s.yScale, shown],
  )
  const basis = useMemo(
    () => (line === undefined ? shownBasis(s, shown, compare, chart.figures, generated, ctx, rackKw, params, chart.imageTokens, undefined, onChart) : undefined),
    [line, s, shown, compare, chart, generated, ctx, rackKw, params, onChart],
  )
  // The CSV's: line 3 also names the server power the table's metric divides by (portal-orch, 14 Dec).
  const csvBasis = useMemo(
    () => (line === undefined ? shownBasis(s, shown, compare, chart.figures, generated, ctx, rackKw, params, chart.imageTokens, s.tableMetric) : undefined),
    [line, s, shown, compare, chart, generated, ctx, rackKw, params],
  )
  const batches = useMemo<BatchesModel | undefined>(
    () =>
      line !== undefined || waiting || s.shape === undefined || shown === undefined
        ? undefined
        : buildBatches(shownPoints(shown, loaded, s.shape), s.tableMetric, s.tableFollows, s.slo, ctx),
    [line, waiting, s, shown, loaded, ctx],
  )
  // Export (D71): each file once every file the address asks for is in (Codex 14), the picture once something is
  // drawn, the CSV once Batches has a row (Codex 13); the menu says why an item cannot run.
  // The lines under the chart as the file has them: the colour line names no read-out or Batches (task 13).
  const notes = [chart.textOnlyNote, colourNote(chart.series, 'file')]
  const exportIn = { files: runs.state, refreshing, waiting, series: chart.series, rackBars: chart.rack?.bars.length ?? 0, batches, yScale: s.yScale }
  // Embedding and Rerank's own files, by the same rules (slice 8 task 6, D162).
  const poolExport = useMemo(() => pooling && poolFiles(pooling, loaded ?? NO_FILES, generated, { files: runs.state, refreshing }), [pooling, loaded, generated, runs.state, refreshing])
  const ready = poolExport?.ready ?? (basis === undefined ? { picture: false, csv: false } : exportReady(exportIn))
  const why = poolExport ? poolExport.why : exportWhy(exportIn)
  const exporting = useExport({
    ...(pooling && poolExport
      ? {
          picture: { fileName: (kind) => poolFileName(pooling, kind), text: poolExport.picture.text, curveDrawn: poolExport.picture.curveDrawn, limit: poolExport.picture.limit !== undefined },
          csv: { fileName: poolFileName(pooling, 'csv'), text: poolExport.csv.text },
        }
      : {
          picture: basis && {
            fileName: (kind) => pictureName(s, chart.rack, kind),
            text: pictureText(basis, chart.rack, notes),
            curveDrawn: curveDrawn(chart.series, s.yScale),
            bars: (chart.rack?.bars.length ?? 0) > 0,
            drawnWith: s.yScale,
          },
          csv: csvBasis && batches && { fileName: csvName(s), text: () => batchesCsv(csvBasis, batches) },
        }),
    ready,
    link,
    onNotice,
  })
  const menu = (
    <ExportMenu
      ready={ready}
      why={why}
      onPicture={(kind) => void exporting.picture(kind)}
      onCsv={exporting.csv}
      onCopyLink={() => void exporting.copyLink()}
    />
  )
  // The chart bar (chart controls placement, option A; designer, 14 Dec): on the chart card, above its title; Server
  // power on it where the page uses it (layout plan, task 1); the Export menu at its end (D71). A figure not drawn keeps
  // its value in the address.
  const use = settingUse(pooling ?? s)
  const powerModel = use.serverPower ? powerControl(powerFamilies(hardwareDrawn(s, shown)), use.rackPower, power) : undefined
  const powerButton = powerModel && <PowerControl control={powerModel} at={at} onPower={onPower} onRack={onRack} />
  const chartBar = (end?: React.ReactNode) => (
    <ChartBar bar={metricBar(pooling ?? s)} onMetric={onY} onX={onX} onOption={onOption} onLimit={onLimit} at={at} power={powerButton} end={end} />
  )
  const textOnly = pooling === undefined ? textOnlyRow(s) : undefined
  const runList = pick && (
    <RunList pick={pick} identities={identities} exactHref={exactHref} onTick={onTick} onReference={onReference} onNewestOnly={onNewestOnly} />
  )
  // Embedding and Rerank (D153, D154): Request and Input length in Shape's place; Compare holds the run list alone,
  // with no view switch and no Reference run; each ticked run's swatch is its line's colour, by the chart's own rule.
  const modelGroup =
    pooling === undefined ? (
      <ModelScenarioGroup scenario={s} use={use} onTask={onTask} onModel={onModel} onShape={onShape} onSlo={onSlo} at={at} />
    ) : (
      <ModelScenarioGroup
        scenario={{ ...s, tasks: pooling.tasks, task: pooling.task, models: pooling.models, model: pooling.model }}
        pool={poolRow(pooling, onPool)}
        use={use}
        onTask={onTask}
        onModel={onModel}
        onShape={onShape}
        onSlo={onSlo}
        at={at}
      />
    )
  const controls = (
    <ControlGroups
      label="Controls"
      groups={GROUPS.map((g) => ({
        ...g,
        children: {
          model: modelGroup,
          compare: pooling ? (
            <RunList pick={pooling.pick} identities={identities} undrawn={undrawn} exactHref={exactHref} onTick={onTick} onNewestOnly={onNewestOnly} />
          ) : (
            <CompareGroup
              view={s.view}
              compare={compare}
              onView={onView}
              onShortcut={onShortcut}
              onCount={onCount}
              runList={runList}
              after={textOnly && <TextOnlyRun row={textOnly} onOption={onOption} />}
            />
          ),
        }[g.id],
      }))}
    />
  )
  return (
    <div data-resolved={JSON.stringify(pooling ? poolingFacts(pooling) : facts(s, shown))}>
      <SidePage title={TITLE} controls={controls}>
        {pooling !== undefined ? (
          // Export and "Export CSV" go where a run file failed, as Text's do.
          <PoolingMain
            view={pooling}
            runs={runs}
            generated={generated}
            bar={chartBar(runs.state === 'failed' ? undefined : menu)}
            refreshing={refreshing}
            runHref={(id) => runHref(id, undefined)}
            onRunOpen={onRunOpen}
            onGridRun={onGridRun}
            stage={exporting.stage}
            csvReady={ready.csv}
            {...(runs.state === 'failed' ? {} : { onCsv: exporting.csv })}
          />
        ) : line !== undefined ? (
          <PageEmpty title={line} />
        ) : (
          <>
            {pick && <GoneRuns asked={pick.ticked.length + pick.gone.length} gone={pick.gone} />}
            {runs.state === 'failed' ? (
              <Panel title="Chart" bar={chartBar()} raised>
                <PageFailed message={runs.message} />
              </Panel>
            ) : (
              <ShownChart
                scenario={s}
                shown={shown}
                basis={basis as Basis}
                chart={chart}
                waiting={waiting}
                refreshing={refreshing}
                params={params}
                runHref={runHref}
                onRunOpen={onRunOpen}
                bar={chartBar(menu)}
                stage={exporting.stage}
              />
            )}
            {/* Between the chart and Batches while Y is custom, as the old page placed it (explorer.js:488-500, D65). */}
            {s.custom && <FormulaPanel custom={s.custom} rows={params} at={at} onFormula={onFormula} onParam={onParam} />}
            {/* One card through loading, failure and the table (B2 task 9, Codex code review #2): on a failed file the bar
                stays, as the chart's failed card keeps its own, with no "Export CSV", as the chart's drops Export
                (Codex #20 on the B2 plan). */}
            <ShownBatches
              failed={runs.state === 'failed'}
              scenario={s}
              shown={shown}
              compare={compare}
              loaded={loaded}
              model={batches}
              ctx={ctx}
              rackKw={rackKw}
              generated={generated}
              runHref={runHref}
              onRunOpen={onRunOpen}
              selected={selected}
              onSelect={onSelect}
              onTable={onTable}
              csvReady={ready.csv}
              onCsv={exporting.csv}
            />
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
  rackKw?: number,
  params: readonly ParameterRow[] = [],
  imageTokens?: ReadonlyMap<string, number>,
  // For the CSV: the table's metric (basis.ts BasisInput.table).
  table?: MetricDef,
  // The chart shows the multiple's number: the caption leaves it out (basis.ts BasisInput.figureOnChart).
  figureOnChart?: boolean,
): Basis {
  const drawn = waitingFor(shown, compare) ? undefined : shown
  const base = {
    model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: drawn?.runs ?? [], generated, ctx,
    ...(rackKw === undefined ? {} : { rack: { rackKw } }),
    // Image + text (D67, D70): the image tokens of the runs drawn, in line 3, once their files are in.
    ...(imageTokens === undefined ? {} : { imageTokens }),
    // A custom Y (D64, D70): the formula and the parameters of the runs drawn, in line 3.
    ...(s.custom === undefined ? {} : { custom: { custom: s.custom, rows: params } }),
    ...(table === undefined ? {} : { table }),
    ...(figureOnChart === undefined ? {} : { figureOnChart }),
  }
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
  rackKw?: number,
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
    // A custom Y's parameters, of the runs in hand (D70).
    const rows = s.custom ? parameterRows(inHand.runs, s.custom) : []
    return copyRowText(shownBasis(s, inHand, compare, figuresOf(s, inHand, drawn, ctx), generated, ctx, rackKw, rows, imageTokenMap(s, drawn)), drawn, conc, ctx, s.metrics)
  }
}

// The chart's series and the figures read from them, once the files are in (none while they, or Best per side's
// scores, are on their way): the files already in are drawn while the rest of a Pick runs… tick loads. Across releases
// names its lines by version alone, as the header names the hardware and count (D38).
interface ShownChartData {
  series: ExplorerSeries[]
  figures: Figures | undefined
  // The rack chart, while it is on (D58-D61): its bars for the runs whose files are in; none drawn while they, or Best
  // per side's scores, are on their way (the heading and the rack line already show).
  rack: RackModel | undefined
  // Image + text (D67, D69): the line about the text-only lines under the chart, and each drawn run's image tokens.
  textOnlyNote: string | undefined
  imageTokens: ReadonlyMap<string, number> | undefined
}
// While nothing is resolved: no run, no pair.
const NO_RUNS: ShownRuns = { view: 'vs', runs: [], lead: undefined, against: undefined, reference: undefined, toLoad: [], textOnly: [], pending: false }
function useShownChart(
  s: ExplorerScenario,
  shown: ShownRuns | undefined,
  compare: CompareModel | undefined,
  loaded: ReadonlyMap<string, LoadedRun> | undefined,
  ctx: MetricContext,
  rackKw: number | undefined,
  index: SiteIndex | undefined,
): ShownChartData {
  const waiting = loaded === undefined || waitingFor(shown, compare)
  return useMemo(() => {
    const rackOf = (drawn: readonly { run: RunSummary; points: readonly Point[] }[]) =>
      rackKw === undefined ? undefined : buildRack(shown && !waiting ? shown : NO_RUNS, drawn, s.slo, rackKw, ctx)
    if (waiting || s.shape === undefined || shown === undefined) return { series: [], figures: undefined, rack: rackOf([]), textOnlyNote: undefined, imageTokens: undefined }
    const drawn = shownPoints(shown, loaded, s.shape)
    const names = s.view === 'releases' ? 'version' : 'run'
    // Image + text (D68, D69): one text-only line per run drawn whose Text run's file is in. Not in the multiple, the
    // rack bars, Batches or the drawer, which read `shown` and `drawn` alone.
    const textOnly = index && s.task === 'image-text' ? textOnlyRuns(index, s, drawn, loaded) : []
    return {
      series: buildSeries(drawn, s.x, s.y, ctx, { names, textOnly }),
      figures: figuresOf(s, shown, drawn, ctx),
      rack: rackOf(drawn),
      textOnlyNote: textOnlyNote(textOnly, s, drawn.length),
      imageTokens: s.task === 'image-text' ? imageTokenMap(s, drawn) : undefined,
    }
  }, [waiting, s, shown, loaded, ctx, rackKw, index])
}

// The curve of the runs drawn under its basis lines, or the kit's placeholder while their files (or Best per side's)
// are on their way. The lines name the runs from the index as soon as the resolver has them; the multiple once the
// files are in. While Best per side waits for its scores no run is named, and no side is said to be missing. When
// lines share a colour, the line under the chart says so (D39).
function ShownChart({
  scenario: s,
  shown,
  basis,
  chart,
  waiting,
  refreshing,
  params,
  runHref,
  onRunOpen,
  bar,
  stage,
}: {
  scenario: ExplorerScenario
  shown: ShownRuns | undefined
  // The three basis lines (shownBasis).
  basis: Basis
  params: readonly ParameterRow[]
  chart: ShownChartData
  waiting: boolean
  refreshing: boolean
  runHref(runId: string, shape: string | undefined): string
  onRunOpen?: ExplorerViewProps['onRunOpen']
  // The chart bar with the Export menu at its end, and while a picture is made the box off the screen (use-export.tsx).
  bar: React.ReactNode
  stage: ChartPanelStage
}) {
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
      scale={s.scale}
      yScale={s.yScale}
      slo={s.slo}
      multiple={chart.figures?.multiple ?? NO_MULTIPLE}
      loading={waiting}
      refreshing={refreshing}
      note={colourNote(chart.series)}
      textOnlyNote={chart.textOnlyNote}
      imageTokens={chart.imageTokens}
      changes={changes}
      rack={chart.rack}
      empty={s.custom && customEmpty(s.custom, params)}
      bar={bar}
      stage={stage}
    />
  )
}

// Batches of the runs drawn (task 9, D26): the table metric's raw values, the SLO in words and the failed batches, the
// chips that pick its metric, the selected row and "copy all metrics", once the files are in; the page's loading state
// until then.
function ShownBatches({
  failed,
  scenario: s,
  shown,
  compare,
  loaded,
  model,
  ctx,
  rackKw,
  generated,
  runHref,
  onRunOpen,
  selected,
  onSelect,
  onTable,
  csvReady,
  onCsv,
}: {
  // A run file failed: the card keeps its bar, with no "Export CSV" and nothing under it.
  failed: boolean
  scenario: ExplorerScenario
  shown: ShownRuns | undefined
  compare: CompareModel | undefined
  loaded: ReadonlyMap<string, LoadedRun> | undefined
  // Batches as shown (buildBatches), undefined while the files, or Best per side's scores, are on their way.
  model: BatchesModel | undefined
  // "Export CSV" (D71): whether the CSV can be written now, and the code "Table as CSV" runs.
  csvReady: boolean
  onCsv(): void
  ctx: MetricContext
  rackKw: number | undefined
  generated: string
  runHref(runId: string, shape: string | undefined): string
  onRunOpen?: ExplorerViewProps['onRunOpen']
  selected: number | undefined
  onSelect(conc: number | undefined): void
  onTable(metric: MetricId): void
}) {
  const href = useMemo(() => (runId: string) => runHref(runId, s.shape), [runHref, s.shape])
  const copyText = useMemo(
    () => (shown === undefined || loaded === undefined ? () => '' : shownCopyText(s, shown, compare, loaded, generated, ctx, rackKw)),
    [s, shown, compare, loaded, generated, ctx, rackKw],
  )
  // The files on their way (the first load, or a change that needs more): the card and its bar as they will be, from
  // the scenario the model is built from (buildBatches: s.tableMetric, s.tableFollows, ctx.scale); "Export CSV" waits
  // (Codex #20 on the B2 plan).
  // Always BatchesPanel, so the card and its bar stay mounted from the stand-in to the table (Codex code review #2).
  const waiting = failed || model === undefined ? { metric: s.tableMetric, scale: ctx.scale, follows: s.tableFollows, children: failed ? null : <PageLoading /> } : undefined
  return (
    <BatchesPanel
      {...(waiting === undefined ? { model: model as BatchesModel } : { model: undefined, waiting })}
      metrics={s.metrics}
      runHref={href}
      onRunOpen={onRunOpen}
      selected={selected}
      onSelect={onSelect}
      onMetric={onTable}
      copyText={copyText}
      csvReady={csvReady}
      {...(failed ? {} : { onCsv })}
    />
  )
}

// Bound to the address and the data. On an old #embed link a Task choice also leaves the alias, so it survives a
// reload (Codex 15, settings/old-links.ts).
export function ExplorerPage(): React.JSX.Element {
  const route = useRoute()
  const index = useIndex()
  const featured = useFeatured()
  const setSettings = useSetSettings()
  const hrefFor = useHrefFor()
  const hrefWith = useHrefWith()
  const leave = useLeave()
  const { toast } = useToast()
  const [selected, setSelected] = useSelectedBatch()
  const state = useMemo<Loadable<ExplorerScenario>>(() => {
    if (index.state !== 'ready') return index
    if (featured.state !== 'ready') return featured
    return { state: 'ready', value: resolveScenario(index.value, featured.value, readExplorer(route.settings), route.settings) }
  }, [index, featured, route.settings])
  const asked = useMemo(() => readExplorer(route.settings), [route.settings])
  // Embedding and Rerank (slice 8, D151): resolved from the address and the index alone; undefined on Text and Image +
  // text. Text's resolver and loads are then not used: no Compare model, no swap written, none of Text's files.
  const pooled = useMemo(() => (index.state === 'ready' ? resolvePooling(index.value, readPooling(route.settings)) : undefined), [index, route.settings])
  const ctx = useMemo<MetricContext>(() => metricContext(route.settings, state.state === 'ready' ? state.value : undefined), [route.settings, state])
  const power = useMemo(() => powerFigures(route.settings), [route.settings])
  // Compare's rows need no run file, except Best per side, which scores every candidate: only then are those files
  // asked for; otherwise the pair's two.
  const ready = state.state === 'ready' && index.state === 'ready' ? { s: state.value, index: index.value } : undefined
  const first = ready && pooled === undefined ? explorerLoads(ready.index, ready.s, asked, ctx, undefined) : undefined
  // In Pick runs… a tick keeps the curves already drawn while the new file loads (task 7); Embedding and Rerank's run
  // list likewise.
  const keep = pooled !== undefined || ready?.s.view === 'runs'
  const kept = useRunsKeeping(pooled ? [...pooled.toLoad] : (first?.runs ?? []), keep)
  // Compare's model and the runs drawn (D33), from the first files once Best per side has scored them.
  const loads = ready && first?.compare?.pending && kept.runs.state === 'ready' ? explorerLoads(ready.index, ready.s, asked, ctx, kept.runs.value) : first
  const compare = loads?.compare
  const shown = loads?.shown
  // The Text files of the text-only lines of the runs drawn (D68), asked for from that result (Codex 1).
  const textIds = loads?.textOnly ?? []
  const keptText = useRunsKeeping(textIds, keep)
  const textKey = textIds.join('\n')
  // In Pick runs… the files last on screen, kept while a tick's Text file loads (withTextOnly).
  const onScreen = useRef<ReadonlyMap<string, LoadedRun> | undefined>(undefined)
  const files = useMemo(
    () => withTextOnly({ runs: kept.runs, refreshing: kept.refreshing }, { runs: keptText.runs, refreshing: keptText.refreshing }, textKey === '' ? [] : textKey.split('\n'), keep ? onScreen.current : undefined),
    [kept.runs, kept.refreshing, keptText.runs, keptText.refreshing, textKey, keep],
  )
  useEffect(() => {
    if (files.runs.state === 'ready') onScreen.current = files.runs.value
  }, [files])
  const runs = files.runs
  const pooling = useMemo(() => (pooled ? poolingView(pooled, runs.state === 'ready' ? runs.value : new Map()) : undefined), [pooled, runs])
  const swapped = useSwapNote(route.settings, compare, setSettings)
  const pick = pooled ? pooled.pick : ready?.s.view === 'runs' ? shown?.pick : undefined
  // "Copy link to these exact runs" (D43): every key that decides what is drawn written out; any key exactLink leaves
  // out (the drawer, a reference that is not drawn) removed.
  const exactHref = useMemo(() => {
    if (!ready || !pick) return ''
    const exact = pooled ? poolExactLink(route.settings, pooled) : exactLink(route.settings, ready.s, pick)
    return hrefWith({ ...Object.fromEntries(Object.keys(route.settings).map((k) => [k, null])), ...exact })
  }, [ready?.s, pooled, pick, route.settings, hrefWith])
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
  // Embedding and Rerank: Task, Model, the metric, Request and Input length by their own rules (poolingPatch).
  const pool = (key: PoolingKey) => (value: string) => {
    if (pooled) apply(poolingPatch(pooled, key, value))
  }
  const either = <T extends string>(key: PoolingKey, rule: (value: T, s: ExplorerScenario) => Change | undefined) => (value: T) =>
    pooled ? pool(key)(value) : on(rule)(value)
  return (
    <ExplorerView
      state={state}
      runs={runs}
      compare={compare}
      shown={shown}
      power={power}
      ctx={ctx}
      index={index.state === 'ready' ? index.value : undefined}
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
      onOption={(key, value) => {
        if (state.state === 'ready') apply(CHANGES.option(key, value, state.value))
      }}
      onTask={either('task', CHANGES.task)}
      onModel={either('model', CHANGES.model)}
      onShape={on(CHANGES.shape)}
      // A typed SLO, server power or rack power is written on the address it was typed on, and nowhere else (task 13,
      // follow-up 14 Dec): after a Back, a late blur of a figure typed before it writes nothing. A step is written.
      onSlo={(slo, typedAt) => typedHere(typedAt, hrefWith({})) && on(CHANGES.slo)(slo)}
      onView={(view) => shown && apply(CHANGES.view(view, shown))}
      onShortcut={(clicked) => compare && apply(CHANGES.shortcut(clicked, compare))}
      onCount={(side, clicked) => compare && apply(CHANGES.count(side, clicked, compare))}
      onY={either('y', CHANGES.y)}
      onX={on(CHANGES.x)}
      onTable={on(CHANGES.table)}
      selected={selected}
      onSelect={setSelected}
      onPower={(family, kw, typedAt) => typedHere(typedAt, hrefWith({})) && apply(CHANGES.power(family, kw, route.settings))}
      onRack={(kw, typedAt) => typedHere(typedAt, hrefWith({})) && apply(CHANGES.rack(kw, route.settings))}
      at={hrefWith({})}
      // A field's text is written on the address it was typed on, and nowhere else (Codex 18): after Back, Forward or any
      // other move, a late blur of a draft typed before it writes nothing.
      onFormula={(field, text, at) => at === hrefWith({}) && apply(CHANGES.formula(field, text, settingsNow.current))}
      onParam={(key, value, at) => at === hrefWith({}) && apply(CHANGES.param(key, value, settingsNow.current))}
      onTick={(runId, ticked) => pick && apply(CHANGES.tick(pick, runId, ticked))}
      onReference={(runId) => pick && apply(CHANGES.reference(pick, runId))}
      onNewestOnly={(newest) => pick && apply(CHANGES.newest(pick, newest))}
      exactHref={exactHref}
      refreshing={files.refreshing}
      // "Copy link" (D75): the address as it stands; in Pick runs… the link to these exact runs.
      link={(pooled !== undefined || ready?.s.view === 'runs') && exactHref !== '' ? exactHref : hrefWith({})}
      onNotice={toast}
      pooling={pooling}
      onPool={(key, value) => pool(key)(value)}
      onGridRun={pool('table')}
      onLimit={(limit, typedAt) => pooled && typedHere(typedAt, hrefWith({})) && apply(limitPatch(pooled, limit, typedAt !== undefined))}
    />
  )
}

// Where focus goes when a drawer with no opener closes (a pasted or reloaded link; Codex 17): the run's name in its
// Batches column head, or on Embedding and Rerank in the chart's caption (task 5), where the drawer opens from; else the
// page's title, in the title's strip inside the shell's main (F30 A; Codex #5 of the addendum's review). The order is
// named in a test (explorer-page.test.tsx).
export function drawerFocusTarget(runId: string, root: ParentNode = document): HTMLElement | null {
  const names = [...root.querySelectorAll<HTMLElement>('th[data-run], [data-pool-run]')]
  const name = names.find((e) => (e.dataset.run ?? e.dataset.poolRun) === runId)
  return name?.querySelector<HTMLElement>('a') ?? root.querySelector<HTMLElement>('main h1')
}

// A hand-picked count the model lacks is drawn as the nearest one it has (compare.ts). The address is then rewritten
// to the count drawn, with a replace, so Back gains no step and a link copied at any moment says what is on screen
// (designer, 13 Dec). The swap is still said, in the column and over the chart, until the address next changes: the
// swaps are kept with the rewritten address, and dropped once the address is another. A reload of the rewritten link
// swaps nothing, so it says nothing.
//
// The selected batch (`b`) and the open drawer (`drawer`) are in the address too (slice 3), but neither changes what
// is compared, so the key that decides "another address" leaves them out: selecting a row keeps the note. A count the
// address leaves out is read as the one drawn, so pressing the count shown, which writes it, keeps the note too. The
// count of a side with no run draws nothing and the press takes it out of the address, so it is left out as well.
const NOT_FOR_SWAP_NOTE: ReadonlySet<string> = new Set(['b', 'drawer'])
export function swapNoteKey(settings: RawSettings, compare?: CompareModel): string {
  const [rn, gn] = compare?.shortcut === 'hand' ? compare.rows.map((r) => r.picked) : []
  const drawn = { ...(rn === undefined ? {} : { rn: String(rn) }), ...(gn === undefined ? {} : { gn: String(gn) }) }
  const noRun = new Set(compare?.shortcut === 'hand' ? ['rn', 'gn'].filter((k) => !(k in drawn)) : [])
  return JSON.stringify(
    Object.entries({ ...drawn, ...settings })
      .filter(([k]) => !NOT_FOR_SWAP_NOTE.has(k) && !noRun.has(k))
      .sort(([a], [b]) => a.localeCompare(b)),
  )
}

function useSwapNote(
  settings: RawSettings,
  compare: CompareModel | undefined,
  set: (patch: Patch, options?: { history?: HistoryMode }) => void,
): Swaps | undefined {
  const key = swapNoteKey(settings, compare)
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
