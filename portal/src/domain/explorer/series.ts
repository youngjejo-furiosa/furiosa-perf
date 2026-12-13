// The lines Explorer's chart draws (D22-D24): one series per run, its identity (brand, pinned slot, shade), its name,
// and its curve; what the chart is told about the SLO; and the colour the kit gives each line, copied for the
// hand-made swatch until the kit draws its own key (K1). Pure: the chart panel only hands these to the kit.
import type { ParetoChartCallout, ParetoChartSeries } from '@furiosa-ai/ui-kit/components'
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import type { AxisId, MetricContext, MetricDef } from '../metrics'
import { family } from '../platforms'
import { FAMILY_NAME } from '../server-power'
import { curveOf, multipleAtSlo, type CurvePoint, type Multiple } from '../slo'
import { cmpVer } from '../versions'

// brand: Furiosa's line (red). slot: a pinned hue for any other hardware. shade 2: an older release of one system.
export interface SeriesIdentity {
  brand: boolean
  slot?: number
  shade: 1 | 2
}

export interface ExplorerSeries {
  run: RunSummary
  id: string
  name: string // "RNGD ×4 · 2026.4.0", written on the line
  shortName: string // "RNGD ×4", in the read-out
  identity: SeriesIdentity
  curve: CurvePoint[]
}

// Pinned slots by family (D23), so a run keeps its colour when others come and go (slice 3). The kit's first three
// hues are lilac, green and blue: the old viewer's hues for H100, RTX PRO 6000 and H200 (explorer.js:31).
const SLOTS: Readonly<Record<string, number>> = { h100: 1, rtx: 2, h200: 3 }
const OTHER_SLOT = 4
export function slotOf(hw: string): number {
  return SLOTS[family(hw)] ?? OTHER_SLOT
}

// "RNGD", "RTX PRO 6000"; hardware of no known family as written, its dashes as spaces (explorer.js:35).
export function hardwareLabel(hw: string): string {
  const f = family(hw)
  return f === 'other' ? hw.replace(/-/g, ' ') : FAMILY_NAME[f]
}

// "RNGD ×4", "RNGD ×4 tp2-dp2": a run's hardware, device count and layout, as the old legend named it (explorer.js:430);
// the chart's short name, and the basis lines' name for the run (answer 6: a layout run is named with its layout).
export function runShortName(run: RunSummary): string {
  return `${hardwareLabel(run.hw)} ×${run.n}${run.layout ? ` ${run.layout}` : ''}`
}

// The runs shown, as the chart's series: the brand's first (the kit measures from the first brand), then the others
// in the order given. Points are the measured ones with a finite x and y (explorer.js:346-355). In each family the
// newest release is drawn full and older ones in the second shade (K2; slice 3 shows several releases).
export function buildSeries(
  shown: readonly { run: RunSummary; points: readonly Point[] }[],
  x: AxisId,
  y: MetricDef,
  ctx: MetricContext,
): ExplorerSeries[] {
  const newest = new Map<string, string>()
  for (const { run } of shown) {
    const f = family(run.hw) === 'other' ? run.hw : family(run.hw)
    const cur = newest.get(f)
    if (cur === undefined || cmpVer(run.ver, cur) > 0) newest.set(f, run.ver)
  }
  const isBrand = (run: RunSummary) => family(run.hw) === 'rngd'
  const shade = (run: RunSummary): 1 | 2 => (newest.get(family(run.hw) === 'other' ? run.hw : family(run.hw)) === run.ver ? 1 : 2)
  const brands = shown.filter((s) => isBrand(s.run)).sort((a, b) => shade(a.run) - shade(b.run))
  const others = shown.filter((s) => !isBrand(s.run))
  return [...brands, ...others].map(({ run, points }) => {
    const shortName = runShortName(run)
    const identity: SeriesIdentity = isBrand(run) ? { brand: true, shade: shade(run) } : { brand: false, slot: slotOf(run.hw), shade: shade(run) }
    return { run, id: run.id, name: `${shortName} · ${run.ver}`, shortName, identity, curve: curveOf(points, run, x, y, ctx) }
  })
}

// What the kit's ParetoChart takes: each point as [x, y, batch].
export function toParetoSeries(series: readonly ExplorerSeries[]): ParetoChartSeries[] {
  return series.map((s) => ({
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    points: s.curve.map((p) => [p.x, p.y, p.conc] as const),
    brand: s.identity.brand,
    ...(s.identity.slot === undefined ? {} : { slot: s.identity.slot }),
    shade: s.identity.shade,
  }))
}

// ui-kit-gap: series key (K1). The colour ParetoChart gives a line under palette="coloured", copied from the kit at
// 0.1.0 (utils/chart/colour.js shadeColor): the brand red or its second shade; a hue slot 1-5 or its second shade;
// past the fifth, a grey. A browser check compares these with the chart's strokes, so a change in the kit shows.
export function swatchColor(identity: SeriesIdentity): string {
  if (identity.brand) return identity.shade === 2 ? 'var(--ui-color-chart-brand-second)' : 'var(--ui-color-chart-brand)'
  const slot = identity.slot ?? 1
  if (slot > 5) return 'var(--ui-color-chart-grey-2)'
  return identity.shade === 2 ? `var(--ui-color-chart-${slot}-second)` : `var(--ui-color-chart-${slot})`
}

export interface ChartCallout {
  callout: ParetoChartCallout | undefined
  hideRatio: boolean
  better: 'higher' | 'lower'
}

// What the chart is told about the SLO and the multiples (D22; decisions 3 and 4; Codex 18, 19). The guide, the
// arrow and the read-out's multiples each follow the old page where it had them:
// - guide: X is TPS / User, the metric has a multiple, and an RNGD and another curve are shown (explorer.js:356-362,
//   :376). Latency, Total TPS and Power drew none (the rack chart, which also used it, is slice 4's).
// - arrow and its number: only with a multiple, against the other run, the number being the portal's own figure, so
//   the arrow and the header cannot disagree (explorer.js:397-404). With a side not measured, the guide alone.
// - read-out multiples: on TPS / User for a metric that has a multiple; hidden on Concurrency (answer 4) and on the
//   metrics the old page gave no multiple for (decision 3).
export function chartCallout(series: readonly ExplorerSeries[], x: AxisId, y: MetricDef, slo: number, multiple: Multiple): ChartCallout {
  const better = y.higherIsBetter ? 'higher' : 'lower'
  const multiples = x === 'tps_user' && y.hasMultiple && y.built
  const brand = series.find((s) => s.identity.brand)
  const other = series.find((s) => !s.identity.brand)
  if (!multiples || !brand || !other) return { callout: undefined, hideRatio: !multiples, better }
  const callout: ParetoChartCallout =
    multiple.state === 'value' ? { at: slo, against: other.id, ratio: { [slo]: multiple.value } } : { at: slo }
  return { callout, hideRatio: false, better }
}

export interface ChartFacts {
  // color: swatchColor of the series' identity, for the browser check of swatch against line.
  series: { run: string; name: string; color: string; points: [batch: number, x: number, y: number][] }[]
  multiple: number | null
  callout: ParetoChartCallout | undefined
  hideRatio: boolean
}

// The chart's input as one blob (D30): the run of each series, its name and swatch colour, and its points as
// [batch, x, y], unrounded; the unrounded multiple; what the chart was told about the SLO. Read by the comparison
// with the old page and the swatch check.
export function chartFacts(series: readonly ExplorerSeries[], multiple: Multiple, c: ChartCallout): ChartFacts {
  return {
    series: series.map((s) => ({ run: s.id, name: s.name, color: swatchColor(s.identity), points: s.curve.map((p) => [p.conc, p.x, p.y]) })),
    multiple: multiple.state === 'value' ? multiple.value : null,
    callout: c.callout,
    hideRatio: c.hideRatio,
  }
}

// The runs of the pair Compare resolved whose files are loaded, each with its points at the shape: what the chart and
// Batches draw.
export function pairShown(
  pair: { rngd: RunSummary | undefined; rtx: RunSummary | undefined },
  loaded: ReadonlyMap<string, LoadedRun>,
  shape: string,
): { run: RunSummary; points: Point[] }[] {
  return [pair.rngd, pair.rtx].flatMap((run) => {
    const file = run && loaded.get(run.id)
    return run && file ? [{ run, points: pointsAt(file.points, shape) }] : []
  })
}

// The chart of the pair Compare resolved: its series (a run whose file is not loaded is left out) and the multiple at
// the SLO, read by task 2's rule when both runs are drawn.
export function pairChart(
  pair: { rngd: RunSummary | undefined; rtx: RunSummary | undefined },
  loaded: ReadonlyMap<string, LoadedRun>,
  shape: string,
  x: AxisId,
  y: MetricDef,
  slo: number,
  ctx: MetricContext,
): { series: ExplorerSeries[]; multiple: Multiple } {
  const shown = pairShown(pair, loaded, shape)
  const [r, g] = shown
  const multiple: Multiple =
    r && g && pair.rngd && pair.rtx ? multipleAtSlo(r.points, g.points, [r.run, g.run], y, slo, ctx) : { state: 'none' }
  return { series: buildSeries(shown, x, y, ctx), multiple }
}
