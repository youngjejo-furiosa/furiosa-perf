// The lines Explorer's chart draws (D22-D24): one series per run, its identity (brand, pinned slot, shade), its name,
// and its curve; what the chart is told about the SLO; and the colour the kit gives each line, copied for the
// hand-made swatch until the kit draws its own key (K1). Pure: the chart panel only hands these to the kit.
import type { ParetoChartCallout, ParetoChartSeries } from '@furiosa-ai/ui-kit/components'
import type { Point, RunSummary } from '../../data/types'
import type { AxisId, MetricContext, MetricDef, Scale } from '../metrics'
import { backendLabel, family, hardwareLabel } from '../platforms'
import { ITEM_SEPARATOR } from '../separator'
import { curveOf, multipleText, valueAt, type CurvePoint, type Multiple } from '../slo'
import { formatNumber } from '../format'
import { cmpVer } from '../versions'
import type { TextOnly } from './image-text'
import type { ViewId, YScale } from './state'

// brand: Furiosa's line (red). slot: a pinned hue for any other hardware. shade 2: an older release of one system.
export interface SeriesIdentity {
  brand: boolean
  slot?: number
  shade: 1 | 2
}

export interface ExplorerSeries {
  run: RunSummary
  id: string
  name: string // "RNGD ×4, 2026.4.0", written on the line; "2026.4.0" when lines are named by version (D38)
  shortName: string // "RNGD ×4", in the read-out; told apart from the other lines as Batches' columns are (D47)
  identity: SeriesIdentity
  curve: CurvePoint[]
  // A text-only line (D69): the Image + text run it is drawn beside, by ID. Its `run` is the Text run it is drawn from.
  textOnly?: TextOnlyFacts
}

// What a text-only line is, for the chart's blob (D80): the image run it is drawn beside, its Text run, the shape it is
// drawn at (none when the Text run has none at the OSL), the ISL aimed at, and whether the shape is within 10 % of it.
export interface TextOnlyFacts {
  of: string
  textRun: string
  shape: string | undefined
  target: number
  exact: boolean
}

// Pinned slots by family (D23), so a run keeps its colour when others come and go (slice 3). The kit's first three
// hues are lilac, green and blue: the old viewer's hues for H100, RTX PRO 6000 and H200 (explorer.js:31).
const SLOTS: Readonly<Record<string, number>> = { h100: 1, rtx: 2, h200: 3 }
const OTHER_SLOT = 4
export function slotOf(hw: string): number {
  return SLOTS[family(hw)] ?? OTHER_SLOT
}

// Hardware named as written (D48): RNGD as "RNGD", RTX PRO 6000 as "RTX PRO 6000", any other hardware as the data has
// it, its dashes as spaces ("H100 80GB HBM3", "RTX 4090", "MI300X"). Until slice 3 any RTX card read "RTX PRO 6000".
// Server power keeps its family names (FAMILY_NAME), as the Server power rows do. Lifted to platforms.ts (slice 5 task 2),
// with the naming rule written there; still exported from here.
export { hardwareLabel }

// "RNGD ×4", "RNGD ×4 tp2-dp2": a run's hardware, device count and layout, as the old legend named it (explorer.js:430);
// the chart's short name, and the basis lines' name for the run (answer 6: a layout run is named with its layout).
export function runShortName(run: RunSummary): string {
  return `${hardwareLabel(run.hw)} ×${run.n}${run.layout ? ` ${run.layout}` : ''}`
}

// 'mm-processor-kwargs={"image": {"max_soft_tokens": 1024}}' -> 'max_soft_tokens=1024': a changed server option, as
// the old list wrote it (explorer.js:34).
export function variantShort(v: string): string {
  return String(v)
    .replace(/^mm-processor-kwargs=/, '')
    .replace(/[{}"]/g, '')
    .replace(/^\w+: /, '')
    .replace(/: /g, '=')
    .replace(/, /g, ' ')
}

// What may be added to a run's short name to tell it from another drawn run (D47; Codex 15): its version, then its
// backend, its changed server option, the day it was measured, and the time of day.
export type NamePart = 'version' | 'backend' | 'variant' | 'date' | 'time'
const NAME_PARTS: readonly NamePart[] = ['version', 'backend', 'variant', 'date', 'time']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

// The UTC moment of an index stamp ('2026-11-03T03:00:00+00:00'; no offset is UTC, as basis.ts measuredDay reads it).
function measuredAt(stamp: string | null | undefined): Date | undefined {
  if (!stamp || !/^\d{4}-\d{2}-\d{2}/.test(stamp)) return undefined
  const s = /^\d{4}-\d{2}-\d{2}$/.test(stamp) ? `${stamp}T00:00:00Z` : /T[^Z+-]*$/.test(stamp) ? `${stamp}Z` : stamp
  const t = Date.parse(s)
  return Number.isNaN(t) ? undefined : new Date(t)
}
const dayText = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
const timeText = (d: Date) => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`

function partValue(run: RunSummary, part: NamePart): string {
  const at = measuredAt(run.date)
  switch (part) {
    case 'version':
      return run.ver
    case 'backend':
      return run.backend
    case 'variant':
      return run.variant || ''
    case 'date':
      return at ? dayText(at) : ''
    case 'time':
      return at ? timeText(at) : ''
  }
}

// A run's name with the parts given, always in one order: "RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0, max-num-seqs=64,
// measured 24 Nov 2026 03:00 UTC". `base` 'version' starts from the version alone (D38), so the version is not added.
export function runName(run: RunSummary, parts: ReadonlySet<NamePart>, base: 'run' | 'version' = 'run'): string {
  return [base === 'version' ? run.ver : runShortName(run), ...nameFacts(run, parts, base)].join(ITEM_SEPARATOR)
}

// What the parts given add after a run's short name, in runName's order, each fact by itself: a column's second line
// and a drawer's line write them without the name.
export function nameFacts(run: RunSummary, parts: ReadonlySet<NamePart>, base: 'run' | 'version' = 'run'): string[] {
  const out: string[] = []
  const platform = [parts.has('backend') ? backendLabel(run.backend) : '', base === 'run' && parts.has('version') ? run.ver : '']
    .filter((x) => x !== '')
    .join(' ')
  if (platform) out.push(platform)
  if (parts.has('variant') && run.variant) out.push(variantShort(run.variant))
  if (parts.has('date') || parts.has('time')) {
    const at = measuredAt(run.date)
    out.push(at ? `measured ${dayText(at)}${parts.has('time') ? ` ${timeText(at)}` : ''}` : 'no date recorded')
  }
  return out
}

// The parts each run's name needs (Codex 15): starting from `always`, each part in NAME_PARTS order is added to the runs
// whose names are still alike, and only where it differs among them, so a name gains the fewest parts that tell it
// apart. Runs no part tells apart (one ID measured twice in a minute: Codex 12) keep alike names.
export function nameParts(runs: readonly RunSummary[], always: readonly NamePart[] = [], base: 'run' | 'version' = 'run'): Set<NamePart>[] {
  const parts = runs.map(() => new Set<NamePart>(always))
  for (const part of NAME_PARTS) {
    if (base === 'version' && part === 'version') continue
    const alike = new Map<string, number[]>()
    runs.forEach((r, i) => {
      const name = runName(r, parts[i] as Set<NamePart>, base)
      alike.set(name, [...(alike.get(name) ?? []), i])
    })
    for (const group of alike.values()) {
      if (group.length < 2) continue
      const values = new Set(group.map((i) => partValue(runs[i] as RunSummary, part)))
      if (values.size > 1) for (const i of group) parts[i]?.add(part)
    }
  }
  return parts
}

// Each run's name, told apart from the others (D47): the short name, with what it needs added.
export function distinctNames(runs: readonly RunSummary[], always: readonly NamePart[] = []): string[] {
  const parts = nameParts(runs, always)
  return runs.map((r, i) => runName(r, parts[i] as Set<NamePart>))
}

// The hardware colours a chart has (D39): RNGD's red, or a family's pinned hue. Runs in one take its two shades.
function colourOf(run: RunSummary): string {
  return family(run.hw) === 'rngd' ? 'brand' : `slot ${slotOf(run.hw)}`
}

// The shades (D39; Codex 10, portal-orch's call): within each hardware colour, one run takes the full colour and every
// other run the second shade. The full colour goes to a run of its hardware's newest version there (the newest release
// in full red, as the designer's answer on K2 has it), the first such run in chart order. Versions are compared within
// one hardware only: an RTX 4090's vLLM version says nothing about an RTX PRO 6000's. So the colour never follows the
// run a multiple is read from, and two runs of one version never share a colour. With three or more in one colour,
// the second shade is shared: colourNote says so.
function shadesOf(runs: readonly RunSummary[]): (1 | 2)[] {
  const newest = new Map<string, string>()
  for (const r of runs) {
    const cur = newest.get(r.hw)
    if (cur === undefined || cmpVer(r.ver, cur) > 0) newest.set(r.hw, r.ver)
  }
  const full = new Map<string, number>()
  runs.forEach((r, i) => {
    const c = colourOf(r)
    if (!full.has(c) && cmpVer(r.ver, newest.get(r.hw) as string) === 0) full.set(c, i)
  })
  return runs.map((r, i) => (full.get(colourOf(r)) === i ? 1 : 2))
}

// Each run's identity on the chart (D23, D39), in the order given: RNGD's red or its hardware's pinned slot, in the full
// colour or the second shade. One function, so the rack bars take their colour from the same rule as the lines
// (slice 4, Codex 10).
export function seriesIdentities(runs: readonly RunSummary[]): SeriesIdentity[] {
  const shades = shadesOf(runs)
  return runs.map((run, i) => {
    const shade = shades[i] ?? 1
    return family(run.hw) === 'rngd' ? { brand: true, shade } : { brand: false, slot: slotOf(run.hw), shade }
  })
}

// Each run's name on its line (D47): "RNGD ×4, 2026.4.0", always with the version, and a changed server option, as
// the old legend wrote it (explorer.js:273): a run measured with an option changed is another measurement, not only a
// name to tell apart (task 7, parity). 'version' names a line by its version alone (D38).
export function lineNames(runs: readonly RunSummary[], base: 'run' | 'version' = 'run'): string[] {
  const byVersion = base === 'version'
  const parts = nameParts(runs, byVersion ? [] : ['version', 'variant'], base)
  return runs.map((run, i) => runName(run, parts[i] as Set<NamePart>, base))
}

export interface SeriesOptions {
  // 'run': "RNGD ×4, 2026.4.0" on the line (the default). 'version': "2026.4.0" on the line and in the read-out, where
  // the header already names the hardware and count (Across releases, D38).
  names?: 'run' | 'version'
  // Image + text (D69): the text-only lines of the runs given (image-text.ts textOnlyRuns), each drawn after every run.
  textOnly?: readonly TextOnly[]
}

// The runs shown, as the chart's series, in the order given: the resolver's chart order, the lead first (D33; the kit
// measures from its first brand series). Points are the measured ones with a finite x and y (explorer.js:346-355).
// Shades by D39; names told apart by D47. Then, on Image + text, one text-only line per run that has one (D69), in the
// runs' order, after every run: the kit puts brand series first and reads the arrow from its first one, which stays the
// lead's run. A text-only line takes its run's colour in the second shade (the kit has no dash on this chart: K2), its
// run's name with "text only" and the shape, and an ID of its own keyed by its run (Codex 2: two image runs can share
// one Text run, and the kit refuses two series of one ID). Its curve is read from the Text run's points.
// ui-kit-gap: a dash for a line (K2). The pinned kit's ParetoChart has no dash or other style for a line that is a variant of
// another, so a text-only line is told from its run by the second shade alone.
export function buildSeries(
  shown: readonly { run: RunSummary; points: readonly Point[] }[],
  x: AxisId,
  y: MetricDef,
  ctx: MetricContext,
  options: SeriesOptions = {},
): ExplorerSeries[] {
  const runs = shown.map((s) => s.run)
  const identities = seriesIdentities(runs)
  const byVersion = options.names === 'version'
  const names = lineNames(runs, byVersion ? 'version' : 'run')
  const short = byVersion ? undefined : distinctNames(runs)
  const lines = shown.map(({ run, points }, i): ExplorerSeries => {
    const identity = identities[i] as SeriesIdentity
    const name = names[i] as string
    return { run, id: run.id, name, shortName: short?.[i] ?? name, identity, curve: curveOf(points, run, x, y, ctx) }
  })
  const textOnly = lines.flatMap((of): ExplorerSeries[] => {
    const t = options.textOnly?.find((o) => o.of.id === of.id)
    if (!t) return []
    return [
      {
        run: t.run,
        id: t.id,
        name: `${of.name}, ${t.name}`,
        shortName: `${of.shortName}, text only`,
        identity: { ...of.identity, shade: 2 },
        curve: curveOf(t.points, t.run, x, y, ctx),
        textOnly: { of: of.id, textRun: t.run.id, shape: t.shape, target: t.target, exact: t.exact },
      },
    ]
  })
  return [...lines, ...textOnly]
}

// 'a', 'a and b', 'a, b and c', for runs' names, which can hold commas of their own: three or more are then told apart by
// ";", "RNGD ×4, 2026.5.0; RNGD ×8, 2026.5.0; and H100 80GB HBM3 ×1, 0.12.0".
export function nameList(names: readonly string[], word: 'and' | 'or' = 'and'): string {
  if (names.length < 3) return names.join(` ${word} `)
  const last = names[names.length - 1]
  return names.some((n) => n.includes(','))
    ? `${names.slice(0, -1).join('; ')}; ${word} ${last}`
    : `${names.slice(0, -1).join(', ')} ${word} ${last}`
}

// A run's name as a sentence's subject: one that holds a comma is closed by one ("RNGD ×4, measured 1 Dec 2026, was not
// measured here"). `subject`: several names as one.
export const closed = (name: string): string => (name.includes(',') ? `${name},` : name)
export function subject(names: readonly string[]): string {
  if (names.length < 3) return names.map(closed).join(' and ')
  // Three or more: the list parts the names itself, so only its last name is closed. The commas of a plain list ("a, b
  // and c") close nothing.
  return `${nameList(names)}${(names[names.length - 1] as string).includes(',') ? ',' : ''}`
}

// Names in a row, with nothing more said of them: "RNGD ×4; H200 ×1", ";" since a name can hold commas.
export const NAME_SEPARATOR = '; '

// The line under the chart when two or more lines end up in one colour (D39): the pinned kit has two shades for each
// hardware (K2). Each colour shared is named by the lines' own names, in chart order; undefined when none is. A
// text-only line (D69) is not in Batches, so where one shares a colour the last sentence says Batches names the runs.
// In an exported file (task 13) the last sentence is left out: the file holds neither the read-out nor Batches. On
// Embedding and Rerank (slice 8, D157: 'no-batches') the page has no Batches, so the read-out alone is named. The names
// hold commas, so each colour has a sentence of its own.
export function colourNote(series: readonly Pick<ExplorerSeries, 'name' | 'identity' | 'textOnly'>[], where: 'page' | 'file' | 'no-batches' = 'page'): string | undefined {
  const same = new Map<string, Pick<ExplorerSeries, 'name' | 'identity' | 'textOnly'>[]>()
  for (const s of series) {
    const key = swatchColor(s.identity)
    same.set(key, [...(same.get(key) ?? []), s])
  }
  const groups = [...same.values()].filter((g) => g.length > 1)
  if (!groups.length) return undefined
  const [first, ...rest] = groups.map((g) => g.map((s) => s.name))
  const named =
    where === 'no-batches'
      ? 'The read-out names each line.'
      : groups.some((g) => g.some((s) => s.textOnly))
        ? 'The read-out names each line, and Batches each run.'
        : 'The read-out and Batches name each.'
  const shades = `${subject(first ?? [])} are drawn in the same colour.${rest.map((x) => ` So are ${nameList(x)}.`).join('')} The chart has two shades for each hardware.`
  return where === 'file' ? shades : `${shades} ${named}`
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
// 0.1.0 and unchanged in 0.1.2 (utils/chart/colour.js shadeColor): the brand red or its second shade; a hue slot 1-5 or its second shade;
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
//   :376). Latency, Total TPS and Power drew none, unless the rack chart was on (see `rack` below).
// - arrow and its number: only with a multiple, against the run read against (`against`, from the resolver: Codex 14),
//   the number being the portal's own figure, so the arrow and the header cannot disagree (explorer.js:397-404). With a
//   side not measured, the guide alone. No run read against, or one not drawn: no guide either.
// - read-out multiples: on TPS / User for a metric that has a multiple; hidden on Concurrency (answer 4) and on the
//   metrics the old page gave no multiple for (decision 3).
// - guideOnly (Across releases): the guide where the multiple would be read, nothing else.
// - hideRatioAlone (Pick runs…): with no run read against (no reference), the read-out shows no multiples either, as
//   there is no multiple (D42, question 6); the kit would give one for every other line against the first RNGD line.
// - rack (slice 4, D59): with the rack chart on and X as TPS / User, the guide is drawn whatever the metric and whether or
//   not a multiple reads it, as the old page drew the SLO for the rack chart (explorer.js:361-362, :376). The kit draws
//   a guide only where a curve reaches the SLO; the old page widened X to the SLO and drew it there too. Where no curve
//   reaches it there is no guide, and the rack column's heading names the SLO (Codex 8, an accepted difference).
export function chartCallout(
  series: readonly ExplorerSeries[],
  x: AxisId,
  y: MetricDef,
  slo: number,
  multiple: Multiple,
  options: { against?: string; guideOnly?: boolean; hideRatioAlone?: boolean; rack?: boolean } = {},
): ChartCallout {
  const better = y.higherIsBetter ? 'higher' : 'lower'
  const multiples = x === 'tps_user' && y.hasMultiple && y.built
  const rackGuide = options.rack === true && x === 'tps_user' && series.length > 0
  // Across releases (D38, Codex 13): the SLO as a guide only, wherever the other views would read a multiple there; no
  // run read against, no arrow, no number, and no multiples in the read-out: the header carries the change figures.
  // The kit draws the guide only where a curve reaches the SLO.
  if (options.guideOnly) return { callout: (multiples && series.length) || rackGuide ? { at: slo } : undefined, hideRatio: true, better }
  const brand = series.find((s) => s.identity.brand)
  const other = options.against === undefined ? undefined : series.find((s) => s.id === options.against && s !== brand)
  if (!multiples || !brand || !other) {
    return { callout: rackGuide ? { at: slo } : undefined, hideRatio: !multiples || (options.hideRatioAlone === true && !other), better }
  }
  const callout: ParetoChartCallout =
    multiple.state === 'value' ? { at: slo, against: other.id, ratio: { [slo]: multiple.value } } : { at: slo }
  return { callout, hideRatio: false, better }
}

// The chart's callout for a view, as ChartPanel hands it to the kit and the page reads it for the caption (B2 task 7):
// Across releases the guide alone (D38); Pick runs… with no reference no multiples in the read-out either (D42).
export function viewCallout(
  series: readonly ExplorerSeries[],
  x: AxisId,
  y: MetricDef,
  slo: number,
  multiple: Multiple,
  shown: { view: ViewId; against: string | undefined },
  rack: boolean,
): ChartCallout {
  const { view, against } = shown
  return chartCallout(series, x, y, slo, multiple, { ...(against === undefined ? {} : { against }), guideOnly: view === 'releases', hideRatioAlone: view === 'runs', rack })
}

// The points of a curve the chart draws: the pinned kit leaves out any that is not a finite number and, on a log axis,
// every value of zero or less (utils/pareto-chart-layout.js). A curve with none has no line.
export function drawnPoints(curve: readonly CurvePoint[], yScale: YScale): CurvePoint[] {
  return curve.filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && (yScale !== 'log' || p.y > 0))
}

// Whether the chart shows the multiple's number (B2 L11; the plan's Codex review #6): the kit writes it wherever it is
// handed a run to read against with the portal's ratio and the ratio is not hidden, and both curves still reach the
// SLO as the kit draws them. It leaves a short arrow out and keeps the number (SLO 76 and 81.4), so the arrow does not
// decide it. But on a log axis the kit leaves off every value of zero or less, and where that leaves the brand curve
// (the kit's baseline: the first brand series) or the one read against without a value on each side of the SLO, it
// draws no number (B2 task 9, Codex code review #1: a custom Y of 4 − n). This follows the pinned kit
// (utils/pareto-chart-layout.js: the points kept, then a callout only where both curves have a value at its x). The
// caption writes the figure exactly when this is false; the browser checks compare it with the drawn chart on every link.
export function figureOnChart(c: ChartCallout, slo: number, drawn: { series: readonly ExplorerSeries[]; yScale: YScale }): boolean {
  const against = c.callout?.against
  const ratio = against === undefined ? undefined : c.callout?.ratio?.[slo]
  if (c.hideRatio || ratio === undefined) return false
  const reaches = (s: ExplorerSeries | undefined): boolean => {
    const xs = drawnPoints(s?.curve ?? [], drawn.yScale).map((p) => p.x)
    return xs.length > 0 && Math.min(...xs) <= slo && slo <= Math.max(...xs)
  }
  return reaches(drawn.series.find((s) => s.identity.brand)) && reaches(drawn.series.find((s) => s.id === against))
}

// The chart's name for a screen reader. The kit's own runs names together: a comma stands between two, and a name can hold
// commas ("RNGD ×4, 2026.4.0"); a space stands between a name and its value, and a name can end in a number ("RNGD ×4
// 2,708"). So the portal says the same facts, a ":" before each value and ";" between two lines: the axes, the lines
// drawn, the batches of the points drawn, how many points are not (in the words the kit writes on the chart), and, where
// the chart marks the SLO, the values there: of the two lines the multiple on the chart compares, then the multiple, or
// of every line. Undefined with nothing drawn: the kit then names no line, and says why. `onChart`: whether the chart
// shows the multiple's number (figureOnChart).
// ui-kit-gap: the words ParetoChart says (K109). Its keyboard read-out still joins names and values its own way.
export function chartSaid(
  series: readonly ExplorerSeries[],
  c: ChartCallout,
  o: { x: string; y: string; slo: number; yScale: YScale; onChart: boolean },
): string | undefined {
  const lines = series.map((s) => ({ ...s, curve: drawnPoints(s.curve, o.yScale) })).filter((s) => s.curve.length > 0)
  if (!lines.length) return undefined
  const batches = lines.flatMap((s) => s.curve.map((p) => p.conc))
  const left = series.reduce((n, s) => n + s.curve.length, 0) - batches.length
  const brand = lines.find((s) => s.identity.brand)
  const other = lines.find((s) => s.id === c.callout?.against)
  const ratio = c.callout?.ratio?.[o.slo]
  const pair = o.onChart && brand && other && ratio !== undefined ? { lines: [brand, other], ratio } : undefined
  const guideAlone = c.callout !== undefined && c.callout.against === undefined
  const atSlo = (pair?.lines ?? (guideAlone ? lines : [])).map((s) => ({ name: s.shortName, v: valueAt(s.curve, o.slo) }))
  return [
    `${o.y} by ${o.x}.`,
    ...(o.yScale === 'log' ? [`${o.y} is on a log scale.`] : []),
    `${lines.length > 1 ? 'Lines' : 'Line'}: ${lines.map((s) => s.name).join(NAME_SEPARATOR)}.`,
    `Points are Batch b${Math.min(...batches)} to b${Math.max(...batches)}.`,
    ...(left ? [`${left} ${left === 1 ? 'point' : 'points'} not shown: not a finite number${o.yScale === 'log' ? ', or zero or less on a log axis' : ''}.`] : []),
    ...(pair || atSlo.some((x) => x.v !== null)
      ? [`At ${formatNumber(o.slo)} TPS per user: ${atSlo.map((x) => `${x.name}: ${x.v === null ? 'not measured' : formatNumber(x.v)}`).join(NAME_SEPARATOR)}.`]
      : []),
    ...(pair ? [`${pair.lines.map((s) => s.shortName).join(' over ')}: ${multipleText(pair.ratio)}.`] : []),
  ].join(' ')
}

export interface ChartFacts {
  // The view, and the runs the resolver says a figure is read from and against (D51).
  view: ViewId
  lead: string | undefined
  against: string | undefined
  // color: swatchColor of the series' identity, for the browser check of swatch against line; brand: the kit puts
  // brand series first, so the check can tell which painted curve is whose (Codex 16).
  // A text-only line (D80) also says what it is; the swatch checks leave it out, as it has no swatch.
  series: { run: string; name: string; color: string; brand: boolean; points: [batch: number, x: number, y: number][]; textOnly?: TextOnlyFacts }[]
  multiple: number | null
  callout: ParetoChartCallout | undefined
  hideRatio: boolean
  // Across releases: the header's two change figures, unrounded (D51); null where there is none.
  changes?: ChangeFacts
  // How the Y axis is drawn and the scale its totals are read at (D80, slice 4): the points above are the same on a
  // linear and a log axis (D57).
  yScale: YScale
  scale: Scale
  // Image + text (D67, D80): each run drawn that recorded the prompt-token counter, its image tokens per request.
  imageTokens?: Record<string, number>
}

export interface ChangeFacts {
  fromPrevious: number | null
  sinceFirst: number | null
}

// The chart's input as one blob (D30, D51): the view, its lead and the run read against; the run of each series, its
// name, brand and swatch colour, and its points as [batch, x, y], unrounded; the unrounded multiple; what the chart was
// told about the SLO; in Across releases the two change figures; the Y scale and the scale (D80); on Image + text each
// text-only line marked with what it is, and each run's image tokens (D80). Read by the
// comparison with the old page and the swatch check.
export function chartFacts(
  series: readonly ExplorerSeries[],
  multiple: Multiple,
  c: ChartCallout,
  shown: { view: ViewId; lead: string | undefined; against: string | undefined },
  changes?: ChangeFacts,
  read: { yScale: YScale; scale: Scale; imageTokens?: ReadonlyMap<string, number> } = { yScale: 'linear', scale: 'measured' },
): ChartFacts {
  return {
    ...(changes === undefined ? {} : { changes }),
    ...(read.imageTokens === undefined ? {} : { imageTokens: Object.fromEntries(read.imageTokens) }),
    yScale: read.yScale,
    scale: read.scale,
    view: shown.view,
    lead: shown.lead,
    against: shown.against,
    series: series.map((s) => ({
      run: s.id,
      name: s.name,
      color: swatchColor(s.identity),
      brand: s.identity.brand,
      points: s.curve.map((p) => [p.conc, p.x, p.y]),
      ...(s.textOnly ? { textOnly: s.textOnly } : {}),
    })),
    multiple: multiple.state === 'value' ? multiple.value : null,
    callout: c.callout,
    hideRatio: c.hideRatio,
  }
}
