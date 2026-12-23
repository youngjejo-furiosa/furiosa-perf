// Embedding and Rerank's chart card (slice 8 task 3, D156-D158, D163): the kit's ParetoChart with the props Text's chart
// panel gives it, the metric against concurrency, and the caption under it. A sibling of chart-panel.tsx, not that panel:
// Text's takes the SLO, its multiple and the three basis lines, none of which these tasks have. Every number and
// word comes from domain/pooling (chart.ts, words.ts). What waits for kit 0.3.0 is in kit-stand-ins.ts, and the E2EL
// limit's line, which waits for K12, in limit-line.tsx.
import { ParetoChart, type ParetoChartLabels } from '@furiosa-ai/ui-kit/components'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { HeldLine } from '../../blocks/held-line'
import { RunLink } from '../../blocks/run-link'
import type { Loadable, LoadedRun } from '../../data'
import { formatNumber, joinUnits } from '../../domain/format'
import { poolChart, poolChartFacts, poolLines } from '../../domain/pooling/chart'
import { POOL_SETTING, POOL_X } from '../../domain/pooling/kit-stand-ins'
import { drawnRates, poolMix } from '../../domain/pooling/mix'
import { poolRates } from '../../domain/pooling/rate'
import type { PoolingView } from '../../domain/pooling/state'
import { poolCaption, poolChartName, poolHead, poolMethod } from '../../domain/pooling/words'
import { MethodNote, PageEmpty, PageFailed, Panel, PanelCaption } from '../../shell'
import { LimitLine } from './limit-line'
import { ExportStage } from './use-export'
import './pooling-chart.css'

// What the chart's place shows (D163): the files on their way, nothing ticked, or the runs.
export type PoolChartState = 'loading' | 'none' | 'ready'
export function poolChartState(s: PoolingView, runs: Loadable<ReadonlyMap<string, LoadedRun>>['state']): PoolChartState {
  if (!s.drawn.length) return 'none'
  return runs === 'ready' ? 'ready' : 'loading'
}

export const NO_RUN_TICKED = 'No run ticked.'
const NOTHING: ReadonlyMap<string, LoadedRun> = new Map()

// The chart's whole height, read from the room the style sheet keeps for it (.pooling-chart-room). The kit's own height
// grows by a row of names whenever the legend needs one more, and pushes the grid down; given
// a height, it takes that row from the plot instead (D168). undefined before the first layout, and on a narrow page,
// where the room is none and the kit's own height is used: there the names would leave the plot too little.
function useRoom(room: RefObject<HTMLElement | null>, mounted: boolean): number | undefined {
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = room.current
    if (!mounted || !el) return
    const read = () => setHeight(Math.round(el.clientHeight))
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [room, mounted])
  return height || undefined
}

// A caption's line as it is, or over its room where another metric, request or length makes it longer.
const held = (key: string, room: string | undefined, line: React.JSX.Element) =>
  room === undefined ? (
    line
  ) : (
    <HeldLine key={key} room={room} roomHere={room}>
      {line}
    </HeldLine>
  )

export interface PoolingChartProps {
  view: PoolingView
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  // data/index.json's `generated` stamp.
  generated: string
  // The chart bar (ChartBar on metricBar): the metric, and the E2EL limit while it takes one.
  bar: ReactNode
  // Some files are still on their way and the lines already in are drawn.
  refreshing: boolean
  // A drawn run's name in the caption, and "Open this run" on the grid's bar: this view with the drawer on that run
  // (D161). A plain click is handed to onRunOpen, which opens it in the page.
  runHref(runId: string): string
  onRunOpen?(runId: string, event: React.MouseEvent<HTMLAnchorElement>): void
  // While a picture is being made: where the chart is drawn once more, off the screen (use-export.tsx).
  stage?: RefObject<HTMLDivElement | null>
}

export function PoolingChart({ view: s, runs, generated, bar, refreshing, runHref, onRunOpen, stage }: PoolingChartProps): React.JSX.Element {
  const head = poolHead(s)
  const room = useRef<HTMLSpanElement>(null)
  const height = useRoom(room, runs.state !== 'failed')
  const loaded = runs.state === 'ready' ? runs.value : NOTHING
  const lines = useMemo(() => poolLines(s, loaded), [s, loaded])
  const chart = useMemo(() => poolChart(s, lines, loaded), [s, lines, loaded])
  // Nothing to draw yet and a file still on its way: loading, since what the empty chart says is of every run ticked.
  const settled = poolChartState(s, runs.state)
  const state = settled === 'ready' && refreshing && chart.empty !== undefined ? 'loading' : settled
  const rates = useMemo(() => poolRates(s, loaded), [s, loaded])
  const mix = useMemo(() => poolMix(s, loaded), [s, loaded])
  const facts = useMemo(() => JSON.stringify(poolChartFacts(s, lines, chart, rates, mix)), [s, lines, chart, rates, mix])
  const name = useMemo(() => poolChartName(s, lines, chart), [s, lines, chart])
  const method = useMemo(() => poolMethod(s, drawnRates(s, loaded, mix)), [s, loaded, mix])
  const caption = useMemo(() => poolCaption(s, lines, loaded, generated), [s, lines, loaded, generated])
  const yAxis = useMemo(() => ({ title: s.metric.label, ...(chart.yMax === undefined ? {} : { max: chart.yMax }) }), [s.metric, chart.yMax])
  const labels = useMemo<ParetoChartLabels>(
    () => ({ readout: (v) => `At concurrency ${Number(v.toFixed(1))}`, unit: s.metric.unit, ratio: s.metric.label, empty: chart.empty, loading: 'Loading chart' }),
    [s.metric, chart.empty],
  )
  if (runs.state === 'failed' && s.drawn.length > 0) {
    return (
      <Panel title={head.title} description={head.line} bar={bar} raised>
        <PageFailed message={runs.message} />
      </Panel>
    )
  }
  // The limit's line and the kit's chart over it, as given: in the card at the height of its room, and while a picture is
  // made, off the screen at the kit's own height for that width, however many rows of names it has (D73).
  const drawing = (height: number | undefined) => (
    <>
      {chart.limit && <LimitLine limit={chart.limit} />}
      <ParetoChart
        aria-label={state === 'loading' ? undefined : name}
        series={chart.series}
        x={POOL_X}
        y={yAxis}
        palette="coloured"
        markers
        setting={POOL_SETTING}
        better={chart.better}
        // ui-kit-gap: K106. The kit hides every multiple or none, in its card, its strip and what it says aloud: with two
        // lines that can't be compared on the chart, all go (mix.ts). K106 would hide those between the two kinds alone.
        hideRatio={mix !== undefined && (!s.metric.higher || mix.unknown.length > 0)}
        formatValue={formatNumber}
        height={height}
        labels={labels}
        loading={state === 'loading'}
      />
    </>
  )
  // `data-pool-facts`, not Text's `data-facts`: the checks take a chart with that one to be Text's, with its basis lines.
  return (
    <Panel
      title={head.title}
      description={<span data-basis="1">{head.line}</span>}
      bar={bar}
      raised
      busy={state === 'loading'}
      note={
        method.length > 0 ? (
          <MethodNote>
            {method.map((line, i) => (
              <span key={i}>{joinUnits(line)}</span>
            ))}
          </MethodNote>
        ) : undefined
      }
    >
      <div className="pooling-chart-figure">
        <div className="pooling-chart" data-pool-chart={state} aria-busy={refreshing || undefined} {...(state === 'ready' ? { 'data-pool-facts': facts } : {})}>
          <span ref={room} className="pooling-chart-room" aria-hidden="true" />
          {state === 'none' ? (
            <PageEmpty title={NO_RUN_TICKED} />
          ) : (
            drawing(height)
          )}
        </div>
      </div>
      {/* No run ticked: the two lines one run's caption has, empty, so unticking the last run moves nothing under the chart. */}
      {state === 'none' ? (
        <div className="pooling-chart-no-caption" aria-hidden="true">
          <PanelCaption>{['\u00a0', '\u00a0']}</PanelCaption>
        </div>
      ) : (
        <PanelCaption data-chart-caption="">
          {[
            held('runs', caption.runsRoom, <span key="runs" data-caption="runs">
              {caption.runs.map((r, i) => (
                <span key={r.id}>
                  {i > 0 && '; '}
                  <span data-pool-run={r.id}>
                    <RunLink href={runHref(r.id)} onClick={onRunOpen && ((e) => onRunOpen(r.id, e))}>
                      {r.text}
                    </RunLink>
                  </span>
                </span>
              ))}
              . {caption.failed}
            </span>),
            ...(caption.sentRoom === undefined
              ? []
              : [
                  <HeldLine key="sent" note="sent" room={caption.sentRoom} roomHere={caption.sentRoomHere ?? ''}>
                    {caption.sent}
                  </HeldLine>,
                ]),
            <span key="dates" data-caption="dates">
              {caption.dates}
            </span>,
            ...(caption.colourRoom === undefined && caption.colour === undefined
              ? []
              : [held('colour', caption.colourRoom, <span key="colour" data-chart-note="colour">{caption.colour}</span>)]),
            // Last, its place kept at every request, length and metric while any brings it (D158, D168): nothing under it moves.
            ...(caption.room === undefined
              ? []
              : [
                  <HeldLine key="overlap" note="overlap" room={caption.room} roomHere={caption.roomHere ?? ''}>
                    {caption.overlap}
                  </HeldLine>,
                ]),
          ]}
        </PanelCaption>
      )}
      {stage && state === 'ready' && <ExportStage stage={stage} curve={<div className="pooling-chart-copy">{drawing(undefined)}</div>} />}
    </Panel>
  )
}
