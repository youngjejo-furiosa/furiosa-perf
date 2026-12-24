// The per-batch chart (D96; slice 5 task 8; lifted for Releases, slice 6 D146): the picked model at every batch, one
// series per side or release, as the input gives them (domain/batch-chart.ts).
//   - A level-3 heading with the model, and its comparison line under it (Codex #21: the old heading's whole line).
//   - The kit BarChart with the series given, one group per batch in numeric order; a batch a series did not measure
//     is a null point, left empty. On RNGD vs GPU: RNGD the brand series (red), the GPU the second (the first grey).
//     Each group's label carries its multiple ("b64 (2.47× faster)", question 10) until K13. The chart's own legend
//     is the body's key (question 11).
//     Values are written in the old page's format (formatNumber, common.js:258; Codex #7), not the kit's default.
//   - The per-batch line ("Per batch: b1 (2.47× faster); b4; …"), under the chart only when the chart does not draw
//     every label in full: the kit thins the labels at a narrow width and cuts a long one short (Codex #5, #6;
//     portal-orch: desktop first, the multiples move to a sentence there). Up to kit 0.1.2 a chart of one batch named
//     its bars by series, so the line named the batch; 0.1.3 draws it grouped, the batch under its bars.
//   - The readings as lines (Releases task 9; plan review Codex #10; portal-orch's Q3), only where the page gives them:
//     where the kit draws no bar at all (more bars than the width holds, as six series at 375: it says "Too many bars
//     for this width", and there is nothing to hover or read by key), each batch's sentence as a plain line under the
//     chart, in the caption's type. They say each batch with its multiple, so the per-batch line is not drawn beside
//     them. Where bars are drawn, the kit's read-out gives every reading. RNGD vs GPU gives none and draws as before.
//   - One series drawn alone where the page compares two (keepLegend; RNGD vs GPU, where the GPU was tested differently):
//     the kit draws no legend for it, so its name goes where the legend would be, and the chart is that row shorter: the
//     plot keeps its place and the bars their name.
//   - "No measured batches." in place of the chart when no batch has a reading.
import { BarChart, Heading, type BarChartReading } from '@furiosa-ai/ui-kit/components'
import { Fragment, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { formatNumber } from '../domain/format'
import { swatchColor } from '../domain/explorer/series'
import { batchesSaid, labelsInFull, type BatchChartGroup, type BatchChartInput } from '../domain/batch-chart'
import './batch-bars.css'

export interface BatchBarsChartProps {
  bars: BatchChartInput
  // The per-batch line (batchLine), drawn when the chart does not show every label in full.
  line: string
  // Each batch as a sentence, drawn as lines under the chart where it draws no bar (Releases; none on RNGD vs GPU).
  readings?: readonly string[]
  // The chart takes the height its box is given, not the kit's own for its width (RNGD vs GPU; layout plan, task 4).
  fill?: boolean
  // The line under the model's name that says what is compared. False: only where there is no chart, whose legend names
  // both sides with their counts and versions.
  comparison?: boolean
  // The lines under the chart, after the per-batch line where that is needed; in a chart that fills its box they share
  // one kept room, so the chart is as tall with a line as without.
  foot?: ReactNode
}

export function BatchBarsChart({ bars, line, readings, fill = false, comparison = true, foot }: BatchBarsChartProps): React.JSX.Element {
  const id = useId()
  const host = useRef<HTMLDivElement>(null)
  const labels = bars.groups.map((g) => g.label)
  const key = labels.join('\n')
  const alone = bars.keepLegend && bars.series.length === 1 ? bars.series[0] : undefined
  const said = useMemo(() => batchesSaid(bars, formatNumber), [bars])
  const room = useRef<HTMLSpanElement>(null)
  const [height, setHeight] = useState<number>()
  useLayoutEffect(() => {
    const el = fill ? host.current : room.current
    if (!el) return setHeight(undefined)
    const read = () => setHeight(Math.round(el.clientHeight) || undefined)
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [alone === undefined, fill, bars.empty === undefined])
  // Until the chart is seen, its labels are taken to be drawn in full (the desktop case).
  const [inFull, setInFull] = useState(true)
  // Until the chart is seen, its bars are taken to be drawn (the desktop case).
  const [barsDrawn, setBarsDrawn] = useState(true)
  useLayoutEffect(() => {
    const box = host.current
    if (!box) return
    const want = key === '' ? [] : key.split('\n')
    // ui-kit-gap: the kit's BarChart does not say which category names it drew in full, thinned or cut (K13, the
    // per-group note); the page reads its label lines, each with its x (a band's lines share it).
    const read = () => {
      setInFull(
        labelsInFull(
          [...box.querySelectorAll('svg text[class~="ui-bar-chart-label"]')].map((t) => ({ x: t.getAttribute('x') ?? '', text: t.textContent ?? '' })),
          want,
        ),
      )
      // ui-kit-gap: K85. The kit does not say that it drew no bar for want of width (it draws all or none); the page
      // counts the bars it drew.
      setBarsDrawn(box.querySelectorAll('svg rect[class~="ui-bar-chart-bar"]').length > 0)
    }
    read()
    const watch = new MutationObserver(read)
    watch.observe(box, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['x'] })
    return () => watch.disconnect()
  }, [key])
  const under =
    readings !== undefined && readings.length > 0 && !barsDrawn ? <BatchReadings lines={readings} /> : !inFull && line !== '' && <BatchLine groups={bars.groups} />
  return (
    <section className={fill ? 'batch-bars batch-bars-fill' : 'batch-bars'} aria-labelledby={id} data-batch-bars="">
      <div className="batch-bars-head">
        <Heading level={3} size="subhead" id={id}>
          {bars.heading.model}
        </Heading>
        {(comparison || bars.empty !== undefined) && <p className="batch-bars-comparison">{bars.heading.comparison}</p>}
      </div>
      {bars.empty !== undefined ? (
        <p className="batch-bars-empty" data-batch-empty="">
          {bars.empty}
        </p>
      ) : (
        <>
          {/* ui-kit-gap: a legend for one series. The kit names a series alone nowhere and gives the legend's 39 px to the plot;
              this is its legend's row, and the height it would then have. */}
          {alone && (
            <div className="batch-bars-legend" data-legend="">
              <span aria-hidden="true" className="batch-bars-legend-key" style={{ backgroundColor: swatchColor({ brand: alone.brand === true, shade: 1 }) }} />
              {alone.name}
              <span aria-hidden="true" className="batch-bars-legend-room" ref={room} />
            </div>
          )}
          <div className={fill ? 'batch-bars-host' : undefined} ref={host}>
            {/* ui-kit-gap: a note per group (K13): each batch's multiple is written into its category label ("b64
                (2.47× faster)", question 10), until the kit can put a figure over a group. */}
            <BarChart
              series={bars.series}
              category={{ title: bars.categoryTitle, order: labels }}
              value={{ title: bars.valueTitle }}
              formatValue={formatNumber}
              aria-label={said.chart}
              labels={{ announce: (r: BarChartReading) => said.reading(String(r.x), r.rows) }}
              height={fill || alone ? height : undefined}
            />
          </div>
          {!foot && under}
        </>
      )}
      {foot && (
        <div className="batch-bars-foot">
          {bars.empty === undefined && under}
          {foot}
        </div>
      )}
    </section>
  )
}

// The per-batch line as drawn: batchLine's text, each batch's label kept whole, so it wraps only between batches.
export function BatchLine({ groups }: { groups: readonly BatchChartGroup[] }): React.JSX.Element {
  return (
    <p className="batch-bars-batches" data-batch-line="">
      Per batch:{' '}
      {groups.map((g, i) => (
        <Fragment key={g.conc}>
          {i > 0 && '; '}
          <span className="batch-bars-item">{g.label}</span>
        </Fragment>
      ))}
      .
    </p>
  )
}

// The readings as lines (Releases task 9): each batch's sentence, one plain line each, in the caption's type.
// ui-kit-gap: K85, a BarChart that offers its readings as visible text when it has too many bars to draw any.
export function BatchReadings({ lines }: { lines: readonly string[] }): React.JSX.Element {
  return (
    <div className="batch-bars-readings" data-batch-readings="">
      {lines.map((l, i) => (
        <p key={i} className="batch-bars-reading">
          {l}
        </p>
      ))}
    </div>
  )
}
