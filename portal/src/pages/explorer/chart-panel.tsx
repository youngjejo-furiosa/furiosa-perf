// Explorer's curve (plan task 7): the kit's ParetoChart, one line per run, names on the lines, batches written where
// they fit (decision of 10 Dec), the SLO guide with its arrow and the portal's multiple (D22). Its head is the three
// basis lines (task 8, D25): line 1 the panel's level-2 heading, lines 2 and 3 under it, the run names as links that
// open the run drawer (runHref, onRunOpen; slice 3 task 9). Every number here comes from domain/: the
// lines from basis.ts, the series and callout from series.ts, the multiple from slo.ts, the value format from
// format.ts. What the chart was given is written as one blob (D30).
import { Link, ParetoChart, type ParetoChartLabels, type ParetoChartSetting } from '@furiosa-ai/ui-kit/components'
import { useMemo, type ReactNode, type RefObject } from 'react'
import { basisText, type Basis, type BasisPart } from '../../domain/explorer/basis'
import { chartCallout, chartFacts, toParetoSeries, type ChangeFacts, type ExplorerSeries } from '../../domain/explorer/series'
import { formatNumber } from '../../domain/format'
import { AXES, metricAxisTitle, metricLabel, type AxisId, type MetricDef, type Scale } from '../../domain/metrics'
import type { RackModel } from '../../domain/explorer/rack'
import type { ViewId, YScale } from '../../domain/explorer/state'
import type { Multiple } from '../../domain/slo'
import { Panel } from '../../shell'
import { ChartFigure } from './chart-figure'
import { RackBars, RackColumn } from './rack-column'
import { ExportStage } from './use-export'
import './chart-panel.css'

export interface ChartPanelProps {
  // The three basis lines (basis.ts).
  basis: Basis
  // Where a run's name in line 2 goes: this view with the drawer on that run (D45). A plain click is handed to
  // onRunOpen, which opens the drawer in the page; the address stays the link's, to copy or open in a new tab.
  runHref(runId: string): string
  onRunOpen?(runId: string, event: React.MouseEvent<HTMLAnchorElement>): void
  series: readonly ExplorerSeries[]
  // The view, and the run IDs the resolver says a figure is read from and against (ShownRuns, D33): the arrow is drawn
  // against `against`, and all three are written in the blob (D51).
  shown: { view: ViewId; lead: string | undefined; against: string | undefined }
  x: AxisId
  y: MetricDef
  // The scale the metric is read at (D56): a total per 8-card server says so in its axis title and the read-out.
  scale?: Scale
  // How the Y axis places values (D57): log is the kit's own, for every metric. The points, the callout and the
  // multiple handed to the kit are the same on either axis.
  yScale?: YScale
  slo: number
  multiple: Multiple
  // The run files are on their way: the kit's placeholder.
  loading: boolean
  // Some files are still on their way and the lines already in are drawn (Pick runs…, a tick): the chart is marked
  // busy, and keeps its lines.
  refreshing?: boolean
  // The line under the chart when lines share a colour (series.ts colourNote, D39).
  note?: string
  // Image + text (D69): the line about the paler text-only lines (image-text.ts textOnlyNote), drawn first under the
  // chart, before the colour line (D72's order).
  textOnlyNote?: string
  // Image + text (D67, D80): each run drawn that recorded the prompt-token counter, its image tokens, for the blob.
  imageTokens?: ReadonlyMap<string, number>
  // Across releases: the header's two change figures, unrounded, for the blob (D51).
  changes?: ChangeFacts
  // The rack capacity chart, while it is on (D58-D61): the rack column beside the curve, and the SLO guide on the curve
  // on TPS / User whether or not a multiple reads it (D59).
  rack?: RackModel
  // What the chart says when it draws nothing, in place of the kit's usual words: on a custom Y, a broken formula or a
  // parameter missing (custom-y.ts customEmpty; slice 4 task 7).
  empty?: string
  // The chart bar (ChartBar), above the title, the Export menu at its end (D71; chart controls placement, option A).
  bar?: ReactNode
  // While a picture is being made (use-export.tsx): the box off the screen where the kit's curve, and the rack bars
  // while the rack chart draws some, are drawn once more at the file's width (D73).
  stage?: RefObject<HTMLDivElement | null>
}

// Batch is what the curves sweep: "b32" beside a point where it fits, the rest named by the read-out.
const SETTING: ParetoChartSetting = { title: 'Batch', format: (n) => `b${n}`, labels: 'all' }
// The old axis titles keep "kW" as written (explorer.js:369).
const KEEP_CASE = ['kW']
// The words after a log axis's title (D57, D70: nothing else says the axis is log). The kit's own words, passed through
// `labels` so the portal holds every word it shows.
const LOG_SCALE = 'log scale'

const EMPTY = 'No measured point to draw'

function labelsOf(x: AxisId, y: MetricDef, scale: Scale, empty: string): ParetoChartLabels {
  return {
    readout: (v) => (x === 'tps_user' ? `At ${formatNumber(v)} TPS per user` : `At concurrency ${formatNumber(v)}`),
    unit: y.unit,
    ratio: metricLabel(y, { scale }),
    empty,
    loading: 'Loading chart',
    logScale: LOG_SCALE,
  }
}

// A line's parts as the reader sees them: a run's name as a link in prose, the multiple in its colour (option 4: by the
// figure as written, so "1.0×" never reads as below 1×; a release change is written at two decimals, so "0.97×" reads
// as a fall), the rest as text.
function drawParts(parts: readonly BasisPart[], runHref: (runId: string) => string, onRunOpen?: ChartPanelProps['onRunOpen']): ReactNode[] {
  return parts.map((p, i) =>
    p.kind === 'run' ? (
      <Link key={i} variant="inline" href={runHref(p.runId)} onClick={onRunOpen && ((e) => onRunOpen(p.runId, e))}>
        {p.text}
      </Link>
    ) : p.kind === 'multiple' ? (
      <span key={i} className="chart-panel-multiple" data-basis-multiple={Number.parseFloat(p.text) >= 1 ? 'up' : 'down'}>
        {p.text}
      </span>
    ) : (
      p.text
    ),
  )
}

// Across releases (D38) is told the SLO as a guide alone: no arrow, no number, no multiples in the read-out; its
// header carries the change figures. Pick runs… with no reference has no multiple, so none in the read-out either.
export function ChartPanel({ basis, runHref, onRunOpen, series, shown, x, y, scale = 'measured', yScale = 'linear', slo, multiple, loading, refreshing = false, note, textOnlyNote, imageTokens, changes, rack, empty = EMPTY, bar, stage }: ChartPanelProps): React.JSX.Element {
  const { view, lead, against } = shown
  const given = useMemo(() => toParetoSeries(series), [series])
  const guideOnly = view === 'releases'
  const hideRatioAlone = view === 'runs'
  const rackOn = rack !== undefined
  const told = useMemo(
    () => chartCallout(series, x, y, slo, multiple, { against, guideOnly, hideRatioAlone, rack: rackOn }),
    [series, x, y, slo, multiple, against, guideOnly, hideRatioAlone, rackOn],
  )
  const facts = useMemo(
    () => JSON.stringify(chartFacts(series, multiple, told, { view, lead, against }, changes, { yScale, scale, ...(imageTokens ? { imageTokens } : {}) })),
    [series, multiple, told, view, lead, against, changes, yScale, scale, imageTokens],
  )
  const xAxis = useMemo(() => ({ title: AXES[x].axisTitle }), [x])
  const yAxis = useMemo(
    () => ({ title: metricAxisTitle(y, { scale }), keepCase: KEEP_CASE, ...(yScale === 'log' ? { scale: 'log' as const } : {}) }),
    [y, scale, yScale],
  )
  const labels = useMemo(() => labelsOf(x, y, scale, empty), [x, y, scale, empty])
  // The kit's curve, as given: drawn in the panel and, while a picture is made, off the screen (D73).
  const curve = (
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
  )
  const [title] = basisText(basis)
  const [, two, three] = basis.lines
  return (
    <Panel
      title={title}
      bar={bar}
      description={[two, three].flatMap((parts, i) =>
        parts.some((p) => p.text !== '')
          ? [
              <span key={i} data-basis={i + 2}>
                {drawParts(parts, runHref, onRunOpen)}
              </span>,
            ]
          : [],
      )}
    >
      <ChartFigure rack={rack && <RackColumn rack={rack} loading={loading} refreshing={refreshing} />}>
        <div aria-busy={refreshing || undefined} data-facts={facts}>
          {curve}
        </div>
      </ChartFigure>
      {textOnlyNote !== undefined && (
        <p className="chart-panel-note" data-chart-note="text-only">
          {textOnlyNote}
        </p>
      )}
      {note !== undefined && (
        <p className="chart-panel-note" data-chart-note="colour">
          {note}
        </p>
      )}
      {stage && <ExportStage stage={stage} curve={curve} bars={rack && rack.bars.length > 0 ? <RackBars rack={rack} /> : undefined} />}
    </Panel>
  )
}
