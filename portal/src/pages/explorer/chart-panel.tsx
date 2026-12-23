// Explorer's curve (plan task 7): the kit's ParetoChart, one line per run, names on the lines, batches written where
// they fit (decision of 10 Dec), the SLO guide with its arrow and the portal's multiple (D22). Layout B2 (L10, L11): its
// head is the Y metric, as the chart's axis names it, over basis line 1 (the model, task and shape); under the chart, after
// the notes, a quiet caption: what was compared, then line 3, the run names as links that open the run drawer
// (runHref, onRunOpen; slice 3 task 9). The caption writes the multiple only where the chart shows no number (basis.ts).
// Every number here comes from domain/: the lines and the caption from basis.ts, the series and callout from
// series.ts, the multiple from slo.ts, the value format from format.ts. What the chart was given is written as one blob
// (D30), and beside it the three basis lines as parts (`data-basis-lines`, B2 plan L13): what every export repeats, for
// parity and the checks.
import { ParetoChart, type ParetoChartLabels, type ParetoChartSetting } from '@furiosa-ai/ui-kit/components'
import { RunLink } from '../../blocks/run-link'
import { useMemo, type ReactNode, type RefObject } from 'react'
import { type Basis, type BasisPart, type ShownLine } from '../../domain/explorer/basis'
import { chartFacts, chartSaid, figureOnChart, toParetoSeries, viewCallout, type ChangeFacts, type ExplorerSeries } from '../../domain/explorer/series'
import { formatNumber, joinUnits } from '../../domain/format'
import { AXES, metricAxisTitle, metricLabel, type AxisId, type MetricDef, type Scale } from '../../domain/metrics'
import type { RackModel } from '../../domain/explorer/rack'
import { ITEM_SEPARATOR } from '../../domain/separator'
import type { ViewId, YScale } from '../../domain/explorer/state'
import type { Multiple } from '../../domain/slo'
import { MethodNote, Panel, PanelCaption } from '../../shell'
import { ChartFigure } from './chart-figure'
import { RackBars, RackColumn } from './rack-column'
import { ExportStage } from './use-export'
import './chart-panel.css'

export interface ChartPanelProps {
  // The three basis lines and the caption (basis.ts).
  basis: Basis
  // Where a run's name in the caption goes: this view with the drawer on that run (D45). A plain click is handed to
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
    // The figure and its unit joined (B2 task 6), as every number the page writes with one.
    readout: (v) => (x === 'tps_user' ? joinUnits(`At ${formatNumber(v)} TPS per user`) : `At concurrency ${formatNumber(v)}`),
    unit: y.unit,
    ratio: metricLabel(y, { scale }),
    empty,
    loading: 'Loading chart',
    logScale: LOG_SCALE,
  }
}

// A line's parts as the reader sees them: a run's name as a RunLink (B2 L14), the multiple in its colour (option 4: by the
// figure as written, so "1.0×" never reads as below 1×; a release change is written at two decimals, so "0.97×" reads
// as a fall), the rest as text, each number and its unit joined (B2 task 6; the blob keeps the plain spaces).
// Line 1 under the title (L10), "model, task, shape": it breaks only between its items, so "with a 512² image" or
// "Image + text" never splits at 375 px (B2 task 7's finding). Each item after the model is kept whole; the model's
// name, the one item of free length, may still break. The items come from basis.ts
// (ShownLine), since one can hold a comma of its own; the words are line 1's, unchanged.
function wholeItems({ items }: ShownLine): ReactNode[] {
  const [model = '', ...rest] = items
  return [
    model,
    ...rest.flatMap((item, i) => [
      ITEM_SEPARATOR,
      <span key={i} className="chart-panel-whole">
        {item}
      </span>,
    ]),
  ]
}

function drawParts(parts: readonly BasisPart[], runHref: (runId: string) => string, onRunOpen?: ChartPanelProps['onRunOpen']): ReactNode[] {
  return parts.map((p, i) =>
    p.kind === 'run' ? (
      <RunLink key={i} href={runHref(p.runId)} onClick={onRunOpen && ((e) => onRunOpen(p.runId, e))}>
        {p.text}
      </RunLink>
    ) : p.kind === 'multiple' ? (
      <span key={i} className="chart-panel-multiple" data-basis-multiple={Number.parseFloat(p.text) >= 1 ? 'up' : 'down'}>
        {p.text}
      </span>
    ) : (
      joinUnits(p.text)
    ),
  )
}

// Across releases (D38) is told the SLO as a guide alone: no arrow, no number, no multiples in the read-out; its
// header carries the change figures. Pick runs… with no reference has no multiple, so none in the read-out either.
export function ChartPanel({ basis, runHref, onRunOpen, series, shown, x, y, scale = 'measured', yScale = 'linear', slo, multiple, loading, refreshing = false, note, textOnlyNote, imageTokens, changes, rack, empty = EMPTY, bar, stage }: ChartPanelProps): React.JSX.Element {
  const { view, lead, against } = shown
  const given = useMemo(() => toParetoSeries(series), [series])
  const rackOn = rack !== undefined
  // The view's callout (series.ts viewCallout), the one the page reads for the caption's figure (figureOnChart).
  const told = useMemo(() => viewCallout(series, x, y, slo, multiple, { view, against }, rackOn), [series, x, y, slo, multiple, view, against, rackOn])
  const facts = useMemo(
    () => JSON.stringify(chartFacts(series, multiple, told, { view, lead, against }, changes, { yScale, scale, ...(imageTokens ? { imageTokens } : {}) })),
    [series, multiple, told, view, lead, against, changes, yScale, scale, imageTokens],
  )
  const lines = useMemo(() => JSON.stringify(basis.lines), [basis])
  const method = useMemo(() => JSON.stringify(basis.method), [basis])
  const xAxis = useMemo(() => ({ title: AXES[x].axisTitle }), [x])
  const yAxis = useMemo(
    () => ({ title: metricAxisTitle(y, { scale }), keepCase: KEEP_CASE, ...(yScale === 'log' ? { scale: 'log' as const } : {}) }),
    [y, scale, yScale],
  )
  const labels = useMemo(() => labelsOf(x, y, scale, empty), [x, y, scale, empty])
  const said = useMemo(
    () => chartSaid(series, told, { x: AXES[x].axisTitle, y: metricAxisTitle(y, { scale }), slo, yScale, onChart: figureOnChart(told, slo, { series, yScale }) }),
    [series, told, x, y, scale, slo, yScale],
  )
  // The kit's curve, as given: drawn in the panel and, while a picture is made, off the screen (D73).
  const curve = (
    <ParetoChart
      aria-label={loading ? undefined : said}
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
  // The caption's two lines, each drawn when it has words: what was compared, and line 3 (L11).
  const caption = (
    [
      ['compared', basis.caption[0]],
      ['3', basis.caption[1]],
    ] as const
  ).flatMap(([which, parts]) =>
    parts.some((p) => p.text !== '')
      ? [
          <span key={which} {...(which === 'compared' ? { 'data-caption': 'compared' } : { 'data-basis': '3' })}>
            {drawParts(parts, runHref, onRunOpen)}
          </span>,
        ]
      : [],
  )
  return (
    // While the view's files load the card keeps its height (F10): the plot drawn with no series is 39 px shorter.
    <Panel
      title={metricAxisTitle(y, { scale })}
      bar={bar}
      raised
      busy={loading}
      description={basis.shown.items.length === 0 ? undefined : <span data-basis="1">{wholeItems(basis.shown)}</span>}
      // "How this is calculated" under line 1 (feedback round 1 task 6, F14): the old page's folded description, one
      // sentence a line, each number joined to its unit. Not in any export.
      note={
        basis.method.length > 0 ? (
          <MethodNote>
            {basis.method.map((line, i) => (
              <span key={i}>{joinUnits(line)}</span>
            ))}
          </MethodNote>
        ) : undefined
      }
    >
      <ChartFigure rack={rack && <RackColumn rack={rack} loading={loading} refreshing={refreshing} />}>
        <div aria-busy={refreshing || undefined} data-facts={facts} data-basis-lines={lines} data-method-facts={method}>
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
      <PanelCaption data-chart-caption="">{caption}</PanelCaption>
      {stage && <ExportStage stage={stage} curve={curve} bars={rack && rack.bars.length > 0 ? <RackBars rack={rack} /> : undefined} />}
    </Panel>
  )
}
