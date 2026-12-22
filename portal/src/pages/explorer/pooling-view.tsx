// Embedding and Rerank's view in Explorer (slice 8, D151-D163): the parts of Explorer's frame that differ from Text's.
// The frame itself (the column's cards, the chart card, the grid card, the drawer) is ExplorerView's, so a change of
// task between Text and Embedding keeps the column mounted and focus where it was; this file gives what goes in it.
// - poolRow: the column's Request and Input length (D153).
// - PoolingMain: the main column. Above the chart, the ticked runs that cannot be drawn (D154); the chart card
//   (pooling-chart.tsx); then the grid card (pooling-grid.tsx, D159).
// - poolingFacts: the resolved facts as one blob, for the checks, as Text's `data-resolved`.
import { LENGTH_LABEL, lengthOption, requestOption } from '../../domain/pooling/words'
import type { PoolingKey, PoolingView } from '../../domain/pooling/state'
import type { PoolRow } from './model-scenario-group'
import { PoolingChart, type PoolingChartProps } from './pooling-chart'
import { PoolingGrid, type PoolingGridProps } from './pooling-grid'
import { GoneRuns } from './run-list'

export function poolRow(s: PoolingView | Omit<PoolingView, 'concs'>, onChange: (key: 'batch' | 'len', value: string) => void): PoolRow {
  return {
    request: { key: 'batch', label: 'Request', value: s.batch === undefined ? '' : String(s.batch), options: s.batches.map((b) => ({ value: String(b), label: requestOption(s.task, b) })) },
    length: { key: 'len', label: LENGTH_LABEL, value: s.len === undefined ? '' : String(s.len), options: s.lens.map((l) => ({ value: String(l), label: lengthOption(l) })) },
    onChange,
  }
}

export interface PoolingMainProps extends PoolingChartProps, Pick<PoolingGridProps, 'csvReady' | 'onCsv'> {
  // The grid's run chosen (`table`).
  onGridRun(runId: string): void
}

export function PoolingMain({ onGridRun, csvReady, onCsv, ...props }: PoolingMainProps): React.JSX.Element {
  const s = props.view
  return (
    <>
      <GoneRuns asked={s.pick.ticked.length + s.pick.gone.length} gone={s.pick.gone} />
      <PoolingChart {...props} />
      <PoolingGrid view={s} runs={props.runs} onRun={onGridRun} runHref={props.runHref} onRunOpen={props.onRunOpen} csvReady={csvReady} onCsv={onCsv} />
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
