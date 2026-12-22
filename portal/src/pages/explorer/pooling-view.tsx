// Embedding and Rerank's view in Explorer (slice 8, D151-D163): the parts of Explorer's frame that differ from Text's.
// The frame itself (the column's cards, the chart card, the grid card, the drawer) is ExplorerView's, so a change of
// task between Text and Embedding keeps the column mounted and focus where it was; this file gives what goes in it.
// - poolRow: the column's Request and Input length (D153).
// - PoolingMain: the main column. Above the chart, the ticked runs that cannot be drawn (D154); the chart card with its
//   bar (the metric) and its head (D158); then the grid card (D159). Task 2 leaves a plain box of the chart's final
//   height where the chart goes, and a line where the grid goes: the chart is task 3, the grid task 4.
// - poolingFacts: the resolved facts as one blob, for the checks, as Text's `data-resolved`.
import type { Loadable, LoadedRun } from '../../data'
import { LENGTH_LABEL, lengthOption, poolHead, requestOption } from '../../domain/pooling/words'
import type { PoolingKey, PoolingView } from '../../domain/pooling/state'
import { PageEmpty, PageFailed, PageLoading, Panel } from '../../shell'
import type { PoolRow } from './model-scenario-group'
import { GoneRuns } from './run-list'
import './pooling-view.css'

export function poolRow(s: PoolingView | Omit<PoolingView, 'concs'>, onChange: (key: 'batch' | 'len', value: string) => void): PoolRow {
  return {
    request: { key: 'batch', label: 'Request', value: s.batch === undefined ? '' : String(s.batch), options: s.batches.map((b) => ({ value: String(b), label: requestOption(s.task, b) })) },
    length: { key: 'len', label: LENGTH_LABEL, value: s.len === undefined ? '' : String(s.len), options: s.lens.map((l) => ({ value: String(l), label: lengthOption(l) })) },
    onChange,
  }
}

// What the chart's place shows (D163): the files on their way, nothing ticked, or the runs (task 3 draws them).
export type PoolChartState = 'loading' | 'none' | 'ready'
export function poolChartState(s: PoolingView, runs: Loadable<ReadonlyMap<string, LoadedRun>>['state']): PoolChartState {
  if (!s.drawn.length) return 'none'
  return runs === 'ready' ? 'ready' : 'loading'
}

export const NO_RUN_TICKED = 'No run ticked.'
const GRID_TITLE = 'Every length × concurrency'
const GRID_STAND_IN = 'The grid comes here.'

export interface PoolingMainProps {
  view: PoolingView
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  // The chart bar (ChartBar on metricBar): the metric.
  bar: React.ReactNode
  refreshing?: boolean
}

export function PoolingMain({ view: s, runs, bar, refreshing = false }: PoolingMainProps): React.JSX.Element {
  const head = poolHead(s)
  const state = poolChartState(s, runs.state)
  return (
    <>
      <GoneRuns asked={s.pick.ticked.length + s.pick.gone.length} gone={s.pick.gone} />
      {runs.state === 'failed' && s.drawn.length > 0 ? (
        <Panel title={head.title} description={head.line} bar={bar} raised>
          <PageFailed message={runs.message} />
        </Panel>
      ) : (
        <Panel title={head.title} description={<span data-basis="1">{head.line}</span>} bar={bar} raised busy={state === 'loading'}>
          {/* ui-kit-gap: a stand-in for the chart (slice 8 task 2; the chart is task 3). A plain box of the chart's
              final height, so nothing under it moves when the chart comes in (pooling-view.css). */}
          <div className="pooling-chart-figure">
            <div className="pooling-chart-stand-in" data-pool-chart={state} aria-busy={refreshing || undefined}>
              {state === 'loading' ? <PageLoading /> : state === 'none' ? <PageEmpty title={NO_RUN_TICKED} /> : <div className="pooling-chart-box" />}
            </div>
          </div>
        </Panel>
      )}
      <Panel title={GRID_TITLE} raised>
        {/* ui-kit-gap: a stand-in for the grid (slice 8 task 4). */}
        <p className="pooling-grid-stand-in" data-pool-grid="">
          {s.gridRun === undefined ? NO_RUN_TICKED : GRID_STAND_IN}
        </p>
      </Panel>
    </>
  )
}

// The resolved facts as one blob (data-resolved), for the checks, as Text's.
export function poolingFacts(s: PoolingView) {
  return {
    tasks: s.tasks,
    task: s.task,
    models: s.models.map((m) => m.value),
    model: s.model,
    batches: s.batches,
    batch: s.batch,
    lens: s.lens,
    len: s.len,
    view: 'runs',
    y: s.metric.id,
    metrics: s.metrics.map((m) => m.id),
    limit: s.limit,
    listed: s.pick.listed.map((r) => r.id),
    drawn: s.drawn.map((r) => r.id),
    gone: s.pick.gone.map((g) => g.id),
    gridRun: s.gridRun?.id,
    newestOnly: s.pick.newestOnly,
    toLoad: s.toLoad,
    concs: s.concs,
  }
}

export type { PoolingKey }
