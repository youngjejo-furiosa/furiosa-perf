// Explorer (slice 2): the page layout and the control column's four groups: Model and scenario (task 5), Compare,
// Chart, and Power and cost (task 6); in the main column the curve of the pair Compare resolved (task 7) under its
// three basis lines (task 8), then Batches (task 9): its metric chips, the table, the selected batch and "copy all
// metrics".
import { Stack } from '@furiosa-ai/ui-kit/components'
import { useEffect, useMemo, useState } from 'react'
import { useFeatured, useIndex, useRuns, type Loadable, type LoadedRun } from '../../data'
import { buildBasis, type Basis } from '../../domain/explorer/basis'
import { compareOf, countPatch, shortcutPatch, swapPatch, swapsOf, withSwaps, type CompareModel, type Side, type Swaps } from '../../domain/explorer/compare'
import { buildBatches, copyRowText } from '../../domain/explorer/batches'
import { pairChart, pairShown } from '../../domain/explorer/series'
import { readExplorer, resolveScenario, type ExplorerScenario, type ViewId } from '../../domain/explorer/state'
import { AXES, findMetric, type MetricContext, type MetricId } from '../../domain/metrics'
import type { Multiple } from '../../domain/slo'
import { TASKS, type TaskId } from '../../domain/scenario'
import { FAMILY_NAME, powerFigures, powerPatch, serverPower, type PowerFamily, type PowerFigures } from '../../domain/server-power'
import { useHrefFor, useRoute, useSetSettings, type HistoryMode, type Patch, type RawSettings } from '../../settings'
import { ControlGroups, PageEmpty, PageFailed, PageHead, PageLoading, Panel, SidePage, useFoldOpen } from '../../shell'
import { BatchesPanel } from './batches-panel'
import { ChartGroup } from './chart-group'
import { ChartPanel } from './chart-panel'
import { CompareGroup, VIEW_ROWS } from './compare-group'
import { ModelScenarioGroup } from './model-scenario-group'
import { PowerCostGroup, PowerCostSummary } from './power-cost-group'
import { useSelectedBatch } from './use-selected-batch'

const TITLE = 'Explorer'
const taskLabel = (task: TaskId) => TASKS.find((t) => t.id === task)?.label ?? task
const taskBuilt = (task: TaskId) => TASKS.find((t) => t.id === task)?.built ?? false

const NO_SHAPE = 'No fixed-length generation results.'

// What the page draws now: the default view of a rebuilt task. Anything else says it is not rebuilt yet (D13).
function notRebuilt(s: ExplorerScenario): string | undefined {
  if (s.task !== undefined && !taskBuilt(s.task)) return `${taskLabel(s.task)} is not rebuilt yet.`
  if (s.view !== 'vs') return `${VIEW_ROWS[s.view].title} is not rebuilt yet.`
  return undefined
}

// The run files the page loads (D29): the pair Compare resolved, or, for Best per side, every candidate of both sides
// until it is scored; none where the view or task is not rebuilt. Across releases still shows the RNGD count row, so
// under Best per side its candidates load there too, or the row would have no count (Codex, task 11).
export function runsToLoad(s: ExplorerScenario | undefined, compare: CompareModel | undefined): string[] {
  if (s === undefined || compare === undefined) return []
  const releasesBest = s.view === 'releases' && compare.shortcut === 'best' && (s.task === undefined || taskBuilt(s.task))
  if (notRebuilt(s) !== undefined && !releasesBest) return []
  return [...compare.toLoad]
}

// The resolved facts as one blob, read by the comparison with the old page (as D30's data-facts will be).
function facts(s: ExplorerScenario) {
  return {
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
}
export const CHANGES = {
  task: (task: TaskId, _s: ExplorerScenario): Change => ({ patch: { task }, history: 'replace' }),
  model: (model: string, s: ExplorerScenario): Change | undefined =>
    model === s.model ? undefined : { patch: { model }, history: 'push' },
  shape: (scen: string, s: ExplorerScenario): Change | undefined =>
    scen === s.shape ? undefined : { patch: { scen }, history: 'push' },
  slo: (slo: number | null, _s: ExplorerScenario): Change => ({
    patch: { slo: slo !== null && slo > 0 ? slo : null },
    history: 'replace',
  }),
  // Picking a view always writes `view`, even where the address had none (D18).
  view: (view: ViewId, s: ExplorerScenario): Change | undefined =>
    view === s.view ? undefined : { patch: { view }, history: 'push' },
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
function pushed(patch: Patch | undefined): Change | undefined {
  return patch === undefined ? undefined : { patch, history: 'push' }
}

export interface ExplorerViewProps {
  state: Loadable<ExplorerScenario>
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  // Compare's pair and count rows (compareOf); undefined where there is nothing to compare.
  compare: CompareModel | undefined
  power: PowerFigures
  // How the metrics read: server power and scale.
  ctx: MetricContext
  // data/index.json's `generated` stamp, for "data as of" in the basis lines.
  generated?: string
  // Where a run's name in the basis lines goes (Run details on the shape shown, until the drawer in slice 3).
  runHref?(runId: string, shape: string | undefined): string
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
}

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
  swapped,
  power,
  ctx,
  generated = '',
  runHref = defaultRunHref,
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
}: { scenario: ExplorerScenario } & Omit<ExplorerViewProps, 'state'>) {
  // A model of a rebuilt task with no fixed-length shape draws nothing: the old page's words (explorer.js:261), so the
  // main column does not wait for a pair that cannot come (Codex, task 11).
  const line = notRebuilt(s) ?? (s.shape === undefined ? NO_SHAPE : undefined)
  // The swaps the page keeps after rewriting the address go back on the rows: the column, the basis lines and
  // "copy all metrics" all read them there.
  const compare = asResolved && swapped ? withSwaps(asResolved, swapped) : asResolved
  const controls = (
    <ControlGroups
      label="Controls"
      open={powerOpen}
      onOpenChange={onPowerOpenChange}
      groups={GROUPS.map((g) => ({
        ...g,
        children: {
          model: <ModelScenarioGroup scenario={s} onTask={onTask} onModel={onModel} onShape={onShape} onSlo={onSlo} />,
          compare: <CompareGroup view={s.view} compare={compare} onView={onView} onShortcut={onShortcut} onCount={onCount} />,
          chart: <ChartGroup y={s.y} x={s.x} onY={onY} onX={onX} />,
        }[g.id],
      }))}
      folded={{ ...POWER, summary: <PowerCostSummary power={power} />, children: <PowerCostGroup power={power} onPower={onPower} /> }}
    />
  )
  return (
    <div data-resolved={JSON.stringify(facts(s))}>
      <SidePage title={TITLE} controls={controls}>
        {line !== undefined ? (
          <PageEmpty title={line} />
        ) : (
          <>
            {runs.state === 'failed' ? (
              <Panel title="Chart">
                <PageFailed message={runs.message} />
              </Panel>
            ) : (
              <PairChart
                scenario={s}
                compare={compare}
                loaded={runs.state === 'ready' ? runs.value : undefined}
                ctx={ctx}
                generated={generated}
                runHref={runHref}
              />
            )}
            {runs.state === 'failed' ? (
              <Panel title="Batches">{null}</Panel>
            ) : (
              <PairBatches
                scenario={s}
                compare={compare}
                loaded={runs.state === 'ready' ? runs.value : undefined}
                ctx={ctx}
                generated={generated}
                runHref={runHref}
                selected={selected}
                onSelect={onSelect}
                onTable={onTable}
              />
            )}
          </>
        )}
      </SidePage>
    </div>
  )
}

// Run details on the shape shown, written as the old legend's link was (explorer.js:430).
function defaultRunHref(runId: string, shape: string | undefined): string {
  return `#run?${new URLSearchParams({ id: runId, ...(shape === undefined ? {} : { scen: shape }) })}`
}

// The three basis lines of the pair (D25): the chart's head, and the first three lines "copy all metrics" writes.
function pairBasis(s: ExplorerScenario, compare: CompareModel | undefined, multiple: Multiple | undefined, generated: string, ctx: MetricContext): Basis {
  const pending = compare === undefined || compare.pending
  const pair = pending ? [] : [compare.rngd, compare.rtx]
  // A run drawn for a count picked by hand that is not measured: said with the run (designer, 13 Dec).
  const asked: Record<string, number> = {}
  if (!pending)
    compare.rows.forEach((row, i) => {
      const run = i === 0 ? compare.rngd : compare.rtx
      if (run && row.asked !== undefined) asked[run.id] = row.asked
    })
  return buildBasis({
    model: s.model,
    task: s.task,
    shape: s.shape,
    y: s.y,
    slo: s.slo,
    runs: pair.filter((r) => r !== undefined),
    absent: pending ? [] : [compare.rngd ? undefined : FAMILY_NAME.rngd, compare.rtx ? undefined : FAMILY_NAME.rtx].filter((n) => n !== undefined),
    multiple,
    generated,
    ctx,
    asked,
  })
}

// What "copy all metrics" writes for a batch of the pair (decision 7): copyRowText under the same basis lines the
// chart shows, the multiple read as the chart reads it.
export function pairCopyText(
  s: ExplorerScenario,
  compare: CompareModel,
  loaded: ReadonlyMap<string, LoadedRun>,
  generated: string,
  ctx: MetricContext,
): (conc: number) => string {
  return (conc) => {
    if (s.shape === undefined) return ''
    const { multiple } = pairChart(compare, loaded, s.shape, s.x, s.y, s.slo, ctx)
    return copyRowText(pairBasis(s, compare, multiple, generated, ctx), pairShown(compare, loaded, s.shape), conc, ctx)
  }
}

// The curve of the pair under its basis lines, or the kit's placeholder while its files (or Best per side's) are on
// their way. The lines name the pair from the index as soon as Compare has it; the multiple once the files are in.
// While Best per side waits for its scores no pair is named, and no side is said to be missing.
function PairChart({
  scenario: s,
  compare,
  loaded,
  ctx,
  generated,
  runHref,
}: {
  scenario: ExplorerScenario
  compare: CompareModel | undefined
  loaded: ReadonlyMap<string, LoadedRun> | undefined
  ctx: MetricContext
  generated: string
  runHref(runId: string, shape: string | undefined): string
}) {
  const waiting = loaded === undefined || !!compare?.pending
  const chart = useMemo(
    () =>
      waiting || s.shape === undefined || compare === undefined
        ? { series: [], multiple: { state: 'none' as const } }
        : pairChart(compare, loaded, s.shape, s.x, s.y, s.slo, ctx),
    [waiting, s, compare, loaded, ctx],
  )
  const basis = useMemo(() => pairBasis(s, compare, waiting ? undefined : chart.multiple, generated, ctx), [s, compare, waiting, chart, generated, ctx])
  const href = useMemo(() => (runId: string) => runHref(runId, s.shape), [runHref, s.shape])
  return <ChartPanel basis={basis} runHref={href} series={chart.series} x={s.x} y={s.y} slo={s.slo} multiple={chart.multiple} loading={waiting} />
}

// Batches of the pair (task 9, D26): the table metric's raw values, the SLO in words and the failed batches, the
// chips that pick its metric, the selected row and "copy all metrics", once the pair's files are in; the page's
// loading state until then.
function PairBatches({
  scenario: s,
  compare,
  loaded,
  ctx,
  generated,
  runHref,
  selected,
  onSelect,
  onTable,
}: {
  scenario: ExplorerScenario
  compare: CompareModel | undefined
  loaded: ReadonlyMap<string, LoadedRun> | undefined
  ctx: MetricContext
  generated: string
  runHref(runId: string, shape: string | undefined): string
  selected: number | undefined
  onSelect(conc: number | undefined): void
  onTable(metric: MetricId): void
}) {
  const waiting = loaded === undefined || !!compare?.pending
  const model = useMemo(
    () =>
      waiting || s.shape === undefined || compare === undefined
        ? undefined
        : buildBatches(pairShown(compare, loaded, s.shape), s.tableMetric, s.tableFollows, s.slo, ctx),
    [waiting, s, compare, loaded, ctx],
  )
  const href = useMemo(() => (runId: string) => runHref(runId, s.shape), [runHref, s.shape])
  const copyText = useMemo(
    () => (compare === undefined || loaded === undefined ? () => '' : pairCopyText(s, compare, loaded, generated, ctx)),
    [s, compare, loaded, generated, ctx],
  )
  if (model === undefined)
    return (
      <Panel title="Batches">
        <PageLoading />
      </Panel>
    )
  return <BatchesPanel model={model} runHref={href} selected={selected} onSelect={onSelect} onMetric={onTable} copyText={copyText} />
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
  const ids = runsToLoad(ready?.s, first)
  const runs = useRuns(ids)
  const compare = ready && first?.pending && runs.state === 'ready' ? compareOf(ready.index, ready.s, asked, runs.value, ctx) : first
  const swapped = useSwapNote(route.settings, compare, setSettings)
  const apply = (change: Change | undefined) => {
    if (change !== undefined) setSettings(change.patch, { history: change.history })
  }
  const on = <T,>(rule: (value: T, s: ExplorerScenario) => Change | undefined) => (value: T) => {
    if (state.state === 'ready') apply(rule(value, state.value))
  }
  return (
    <ExplorerView
      state={state}
      runs={runs}
      compare={compare}
      power={power}
      ctx={ctx}
      generated={index.state === 'ready' ? index.value.generated : ''}
      runHref={(id, shape) => hrefFor('run', { id, ...(shape === undefined ? {} : { scen: shape }) })}
      swapped={swapped}
      powerOpen={powerOpen}
      onPowerOpenChange={setPowerOpen}
      onTask={on(CHANGES.task)}
      onModel={on(CHANGES.model)}
      onShape={on(CHANGES.shape)}
      onSlo={on(CHANGES.slo)}
      onView={on(CHANGES.view)}
      onShortcut={(clicked) => compare && apply(CHANGES.shortcut(clicked, compare))}
      onCount={(side, clicked) => compare && apply(CHANGES.count(side, clicked, compare))}
      onY={on(CHANGES.y)}
      onX={on(CHANGES.x)}
      onTable={on(CHANGES.table)}
      selected={selected}
      onSelect={setSelected}
      onPower={(family, kw) => apply(CHANGES.power(family, kw, route.settings))}
    />
  )
}

// A hand-picked count the model lacks is drawn as the nearest one it has (compare.ts). The address is then rewritten
// to the count drawn, with a replace, so Back gains no step and a link copied at any moment says what is on screen
// (designer, 13 Dec). The swap is still said, in the column and over the chart, until the address next changes: the
// swaps are kept with the rewritten address, and dropped once the address is another. A reload of the rewritten link
// swaps nothing, so it says nothing.
function useSwapNote(
  settings: RawSettings,
  compare: CompareModel | undefined,
  set: (patch: Patch, options?: { history?: HistoryMode }) => void,
): Swaps | undefined {
  const key = JSON.stringify(Object.entries(settings).sort(([a], [b]) => a.localeCompare(b)))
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
