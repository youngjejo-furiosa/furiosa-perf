// Explorer's curve (plan task 7): the kit's ParetoChart, one line per run, names on the lines, batches written where
// they fit (decision of 10 Dec), the SLO guide with its arrow and the portal's multiple (D22). Its head is the three
// basis lines (task 8, D25): line 1 the panel's level-2 heading, lines 2 and 3 under it, the run names as links to how
// each run was measured (runHref; the run drawer replaces it in slice 3). Every number here comes from domain/: the
// lines from basis.ts, the series and callout from series.ts, the multiple from slo.ts, the value format from
// format.ts. What the chart was given is written as one blob (D30).
import { Link, ParetoChart, type ParetoChartLabels, type ParetoChartSetting } from '@furiosa-ai/ui-kit/components'
import { useMemo, type ReactNode } from 'react'
import { basisText, type Basis, type BasisPart } from '../../domain/explorer/basis'
import { chartCallout, chartFacts, toParetoSeries, type ExplorerSeries } from '../../domain/explorer/series'
import { formatNumber } from '../../domain/format'
import { AXES, type AxisId, type MetricDef } from '../../domain/metrics'
import type { Multiple } from '../../domain/slo'
import { Panel } from '../../shell'
import './chart-panel.css'

export interface ChartPanelProps {
  // The three basis lines (basis.ts).
  basis: Basis
  // Where a run's name in line 2 goes: Run details on the shape shown, until the drawer (slice 3).
  runHref(runId: string): string
  series: readonly ExplorerSeries[]
  x: AxisId
  y: MetricDef
  slo: number
  multiple: Multiple
  // The run files are on their way: the kit's placeholder.
  loading: boolean
}

// Batch is what the curves sweep: "b32" beside a point where it fits, the rest named by the read-out.
const SETTING: ParetoChartSetting = { title: 'Batch', format: (n) => `b${n}`, labels: 'all' }
// The old axis titles keep "kW" as written (explorer.js:369).
const KEEP_CASE = ['kW']

function labelsOf(x: AxisId, y: MetricDef): ParetoChartLabels {
  return {
    readout: (v) => (x === 'tps_user' ? `At ${formatNumber(v)} TPS per user` : `At concurrency ${formatNumber(v)}`),
    unit: y.unit,
    ratio: y.label,
    empty: 'No measured point to draw',
    loading: 'Loading chart',
  }
}

// A line's parts as the reader sees them: a run's name as a link in prose, the multiple in its colour (option 4: by the
// figure as written, so "1.0×" never reads as below 1×), the rest as text.
function drawParts(parts: readonly BasisPart[], runHref: (runId: string) => string): ReactNode[] {
  return parts.map((p, i) =>
    p.kind === 'run' ? (
      <Link key={i} variant="inline" href={runHref(p.runId)}>
        {p.text}
      </Link>
    ) : p.kind === 'multiple' ? (
      <span key={i} className="chart-panel-multiple" data-basis-multiple={Number(p.value.toFixed(1)) >= 1 ? 'up' : 'down'}>
        {p.text}
      </span>
    ) : (
      p.text
    ),
  )
}

export function ChartPanel({ basis, runHref, series, x, y, slo, multiple, loading }: ChartPanelProps): React.JSX.Element {
  const given = useMemo(() => toParetoSeries(series), [series])
  const told = useMemo(() => chartCallout(series, x, y, slo, multiple), [series, x, y, slo, multiple])
  const facts = useMemo(() => JSON.stringify(chartFacts(series, multiple, told)), [series, multiple, told])
  const xAxis = useMemo(() => ({ title: AXES[x].axisTitle }), [x])
  const yAxis = useMemo(() => ({ title: y.axisTitle, keepCase: KEEP_CASE }), [y])
  const labels = useMemo(() => labelsOf(x, y), [x, y])
  const [title] = basisText(basis)
  const [, two, three] = basis.lines
  return (
    <Panel
      title={title}
      description={[two, three].flatMap((parts, i) =>
        parts.some((p) => p.text !== '')
          ? [
              <span key={i} data-basis={i + 2}>
                {drawParts(parts, runHref)}
              </span>,
            ]
          : [],
      )}
    >
      <div data-facts={facts}>
        <ParetoChart
          series={given}
          x={xAxis}
          y={yAxis}
          palette="coloured"
          markers
          setting={SETTING}
          callout={told.callout}
          better={told.better}
          hideRatio={told.hideRatio}
          formatValue={formatNumber}
          labels={labels}
          loading={loading}
        />
      </div>
    </Panel>
  )
}
