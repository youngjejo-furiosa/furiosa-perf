import type { ParetoChartProps } from '@furiosa-ai/ui-kit/components'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { basisText, buildBasis, type Basis } from '../../domain/explorer/basis'
import { changeText } from '../../domain/explorer/releases'
import { buildRack } from '../../domain/explorer/rack'
import { buildSeries, chartCallout, chartFacts, swatchColor, toParetoSeries } from '../../domain/explorer/series'
import { INDEX, link, points, run, type OldLink } from '../../domain/explorer-samples.testing'
import { CTX as R_CTX, R_INDEX, releasesLink, rpoints, rrun } from '../../domain/explorer-releases.testing'
import { findMetric, type AxisId, type MetricDef } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { multipleAtSlo, type Multiple } from '../../domain/slo'
import { ChartPanel } from './chart-panel'
import { I_INDEX, imageCtx, imageDrawn, imageLink, imageLoaded, imageScenario } from '../../domain/explorer-image.testing'
import { imageTokenMap, textOnlyRuns } from '../../domain/explorer/image-text'

// The chart (plan task 7): the kit's ParetoChart, given the series, the SLO callout and the words; every number it
// shows comes from domain/ (series.ts, slo.ts). Drawn on the server, where the kit lays the chart out at 1200 px.

const kit = vi.hoisted(() => ({ props: [] as ParetoChartProps[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    ParetoChart: (props: ParetoChartProps) => {
      kit.props.push(props)
      return createElement(real.ParetoChart, props)
    },
  }
})
beforeEach(() => {
  kit.props = []
})

const metric = (id: string) => findMetric(id) as MetricDef
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
const seriesOf = (l: OldLink, y = metric(l.y), x = l.x as AxisId) =>
  buildSeries(l.shown.map((id) => ({ run: run(id), points: points(id, l.shape) })), x, y, CTX)
const multipleOf = (l: OldLink, y = metric(l.y), slo = l.slo): Multiple => {
  const [r, g] = l.shown as [string, string]
  return multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], y, slo, CTX)
}
const PAIR = link('the default pair')
const draw = (o: { l?: OldLink; y?: string; x?: AxisId; slo?: number; multiple?: Multiple; loading?: boolean; basis?: Basis; note?: string; textOnlyNote?: string; yScale?: 'linear' | 'log'; rack?: boolean } = {}) => {
  const l = o.l ?? PAIR
  const y = metric(o.y ?? l.y)
  const x = o.x ?? (l.x as AxisId)
  const slo = o.slo ?? l.slo
  const series = seriesOf(l, y, x)
  const multiple = o.multiple ?? (l.shown.length === 2 ? multipleOf(l, y, slo) : { state: 'none' as const })
  const basis =
    o.basis ??
    buildBasis({ model: l.model, task: 'text', shape: l.shape, y, slo, runs: l.shown.map(run), compare: { view: 'vs', absent: [], multiple }, generated: INDEX.generated, ctx: CTX })
  const shown = { view: 'vs' as const, lead: l.shown[0], against: l.shown[1] }
  const runs = l.shown.map(run)
  const rack = o.rack
    ? buildRack({ view: 'vs', runs, lead: runs[0], against: runs[1], reference: runs[1], toLoad: [], textOnly: [], pending: false }, runs.map((r) => ({ run: r, points: points(r.id, l.shape) })), slo, 15, CTX)
    : undefined
  const html = renderToStaticMarkup(
    <ChartPanel basis={basis} runHref={HREF} series={series} shown={shown} x={x} y={y} slo={slo} multiple={multiple} loading={o.loading ?? false} note={o.note} textOnlyNote={o.textOnlyNote} yScale={o.yScale} rack={rack} />,
  )
  return { html, series, multiple, basis, shown, props: kit.props.at(-1) as ParetoChartProps }
}
const HREF = (id: string) => `#run?id=${encodeURIComponent(id)}&scen=1024%2F1024`
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string) => unescape(s.replace(/<[^>]+>/g, ''))
// The head: the level-2 heading (line 1) and the two lines under it, each as the reader sees it.
const head = (html: string) => {
  const h2 = /<h2\b[^>]*>(.*?)<\/h2>/.exec(html)?.[1] ?? ''
  const line = (n: number) => new RegExp(`<span data-basis="${n}"[^>]*>(.*?)</span></div>`).exec(html)?.[1] ?? ''
  return { title: plain(h2), two: plain(line(2)), three: plain(line(3)), twoHtml: line(2) }
}
const count = (html: string, cls: string) => html.match(new RegExp(`class="${cls}"`, 'g'))?.length ?? 0
const multipliers = (html: string) => [...html.matchAll(/class="ui-pareto-chart-multiplier"[^>]*>([^<]*)</g)].map((m) => m[1])
const factsOf = (html: string) => {
  const m = /data-facts="([^"]*)"/.exec(html)
  return m ? JSON.parse((m[1] ?? '').replace(/&quot;/g, '"').replace(/&amp;/g, '&')) : null
}

describe('ChartPanel', () => {
  it('gives the kit the series, coloured, with markers, batches written where they fit, and the old number format', () => {
    const { props, series } = draw()
    expect(props.series).toEqual(toParetoSeries(series))
    expect(props.palette).toBe('coloured')
    expect(props.markers).toBe(true)
    expect(props.setting?.title).toBe('Batch')
    expect(props.setting?.labels).toBe('all')
    expect(props.setting?.format?.(32)).toBe('b32')
    expect([1234.5, 54.274, 2.5, 0.1234].map((v) => props.formatValue?.(v))).toEqual(['1,235', '54.3', '2.50', '0.123'])
    expect(props.better).toBe('higher')
    expect(props.loading).toBe(false)
  })
  it('the words: axis titles, the read-out’s heading and unit, and the multiples’ heading', () => {
    const { props } = draw()
    expect(props.x?.title).toBe('TPS per user (interactivity)')
    expect(props.y?.title).toBe('Tokens per second (TPS) per kW')
    expect(props.y?.keepCase).toEqual(['kW'])
    expect(props.labels?.readout?.(19.87)).toBe('At 19.9 TPS per user')
    expect(props.labels?.unit).toBe('TPS/kW')
    expect(props.labels?.ratio).toBe('TPS per kW')
    const conc = draw({ x: 'conc', y: 'ttft50' }).props
    expect(conc.labels?.readout?.(48)).toBe('At concurrency 48')
    expect(conc.labels?.unit).toBe('s')
    expect(conc.x?.title).toBe('Concurrency')
  })
  it('hands the kit the portal’s multiple: a sentinel figure is the one written at the arrow (Codex 3)', () => {
    const { html, props } = draw({ multiple: { state: 'value', value: 7.77 } })
    expect(props.callout?.ratio).toEqual({ 20: 7.77 })
    expect(multipliers(html)).toEqual(['7.8×'])
    expect(count(html, 'ui-pareto-chart-arrow')).toBe(1)
    // Unforced, the figure is task 2's multiple of the pair, 2.0×.
    expect(multipliers(draw().html)).toEqual(['2.0×'])
    // An SLO that is not a whole number keys the ratio as well (plan question 12).
    const odd = draw({ l: link('SLO 81.4'), multiple: { state: 'value', value: 7.77 } })
    expect(odd.props.callout?.ratio).toEqual({ 81.4: 7.77 })
    expect(multipliers(odd.html)).toEqual(['7.8×'])
  })
  it('a side not measured at the SLO: the guide only; a latency metric and X as Concurrency: no guide, arrow or figure (Codex 18)', () => {
    const not = draw({ l: link('Output TPS / W with no power column') }).html
    expect([count(not, 'ui-pareto-chart-guide'), count(not, 'ui-pareto-chart-arrow'), multipliers(not)]).toEqual([1, 0, []])
    for (const html of [draw({ y: 'ttft50' }).html, draw({ x: 'conc' }).html]) {
      expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), multipliers(html)]).toEqual([0, 0, []])
    }
    expect(draw({ x: 'conc' }).props.hideRatio).toBe(true)
    expect(draw({ y: 'ttft50' }).props.hideRatio).toBe(true)
    expect(draw().props.hideRatio).toBe(false)
  })
  it('each line’s stroke is swatchColor of its series (D24)', () => {
    const { html, series } = draw()
    // The kit draws the brand first in its list and paints the list in reverse, so the brand is on top.
    const strokes = [...html.matchAll(/class="ui-pareto-chart-curve"[^>]*style="stroke:([^"]*)"/g)].map((m) => m[1])
    expect(strokes).toEqual([...series].reverse().map((s) => swatchColor(s.identity)))
    // The names, on the lines or, where they clash, in the kit's legend above the plot (here, laid out at 1200 px
    // with estimated text widths: the legend), each in its line's colour.
    const names = [...html.matchAll(/class="[^"]*(?:ui-pareto-chart-name|legend-name)[^"]*"[^>]*style="fill:([^"]*)"[^>]*>([^<]*)</g)].map((m) => [m[2], m[1]])
    expect(names).toEqual(series.map((s) => [s.name, swatchColor(s.identity)]))
  })
  it('writes what it gave the chart as one blob, tied to the props (D30)', () => {
    const { html, props, series, multiple, shown } = draw()
    const facts = factsOf(html)
    expect(facts).toEqual(
      JSON.parse(JSON.stringify(chartFacts(series, multiple, chartCallout(series, 'tps_user', metric('tps_kw'), 20, multiple, { against: shown.against }), shown))),
    )
    expect([facts.view, facts.lead, facts.against]).toEqual(['vs', ...PAIR.shown])
    expect(facts.series.map((s: { run: string; points: number[][] }) => [s.run, s.points.map(([b, x, y]) => [x, y, b])])).toEqual(
      props.series.map((s) => [s.id, s.points]),
    )
    expect(facts.callout).toEqual(props.callout)
    expect(facts.hideRatio).toBe(props.hideRatio)
  })
  it('the arrow is against the run read against that it is handed (D33)', () => {
    const { props } = draw()
    expect(props.callout?.against).toBe(PAIR.shown[1])
  })
  it('the line under the chart when lines share a colour (D39): drawn only when there is one', () => {
    const note = 'A and B are drawn in the same colour; the chart has two shades for each hardware. The read-out and Batches name each.'
    const html = draw({ note }).html
    const under = /<p [^>]*data-chart-note="colour"[^>]*>([^<]*)<\/p>/.exec(html)
    expect(under?.[1]).toBe(note)
    // Under the chart: after the kit's figure.
    expect(html.indexOf('data-chart-note')).toBeGreaterThan(html.indexOf('ui-pareto-chart-curve'))
    expect(draw().html).not.toContain('data-chart-note')
  })
  // Slice 4 task 9 (D69, D72): on Image + text the line about the paler lines, then the colour line, each a line of its
  // own under the chart.
  it('the text-only line under the chart, before the colour line, each its own paragraph; neither when none is given', () => {
    const textOnlyNote = 'Paler lines: the same server serving text only at the same total input length.'
    const note = 'A and B are drawn in the same colour; the chart has two shades for each hardware.'
    const html = draw({ note, textOnlyNote }).html
    const under = [...html.matchAll(/<p [^>]*data-chart-note="([^"]*)"[^>]*>([^<]*)<\/p>/g)].map((m) => [m[1], m[2]])
    expect(under).toEqual([['text-only', textOnlyNote], ['colour', note]])
    expect(html.indexOf('data-chart-note')).toBeGreaterThan(html.indexOf('ui-pareto-chart-curve'))
    expect([...draw({ textOnlyNote }).html.matchAll(/data-chart-note="([^"]*)"/g)].map((m) => m[1])).toEqual(['text-only'])
  })
  it('the kit’s placeholder while the files arrive', () => {
    const { html, props } = draw({ loading: true })
    expect(props.loading).toBe(true)
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('aria-label="Loading chart"')
  })

  it('the head: line 1 as the level-2 heading, lines 2 and 3 under it, as basisText writes them (D25)', () => {
    const { html, basis } = draw()
    const [one, two, three] = basisText(basis)
    expect(head(html)).toMatchObject({ title: one, two, three })
    expect(one).toBe('gemma-4-31B-it-FP8-block · Text · 1024/1024')
    expect(two).toMatch(/→ 2\.0× the tokens per second per kW at 20 tok\/s per user$/)
    // The heading sits in the kit's CardTitle (a div), so the page outline has it at level 2.
    expect(html).toMatch(/data-slot="card-title"[^>]*><h2\b/)
  })
  it('the run names are links to how each run was measured, through runHref', () => {
    const { twoHtml } = head(draw().html)
    const links = [...twoHtml.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [unescape(m[1] ?? ''), m[2]])
    expect(links).toEqual(PAIR.shown.map((id, i) => [HREF(id), ['RNGD ×4 · furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2 · vLLM 0.12.0'][i]]))
  })
  it('the header’s multiple is the arrow’s number (Codex 23)', () => {
    for (const o of [{}, { multiple: { state: 'value' as const, value: 7.77 } }, { l: link('SLO 81.4') }, { l: link('same count ×4 vs ×4') }]) {
      const { html } = draw(o)
      const inHead = /data-basis-multiple[^>]*>([^<]*)</.exec(head(html).twoHtml)?.[1]
      expect(inHead).toBeDefined()
      expect([inHead]).toEqual(multipliers(html))
    }
  })
  it('the multiple in the text colour at 1× and above as written, quieter below (decision, option 4)', () => {
    const tone = (value: number) => /data-basis-multiple="([^"]*)"/.exec(head(draw({ multiple: { state: 'value', value } }).html).twoHtml)?.[1]
    expect([2.04, 1, 0.96, 0.94, 0.5].map(tone)).toEqual(['up', 'up', 'up', 'down', 'down'])
  })
  it('a release change at two decimals takes its colour from the figure as written, too (slice 3 task 11, Codex #7)', () => {
    // "0.97×" is a fall as written, though it rounds to 1.0 at one decimal; "1.00×" is not.
    const tone = (value: number) => {
      const basis: Basis = { lines: [[{ kind: 'text', text: 'm' }], [{ kind: 'multiple', text: changeText(value), value }], [{ kind: 'text', text: 'd' }]] }
      return /data-basis-multiple="([^"]*)"/.exec(head(draw({ basis }).html).twoHtml)?.[1]
    }
    expect([1.0089, 0.996, 0.97, 0.951].map(tone)).toEqual(['up', 'up', 'down', 'down'])
  })
})

describe('ChartPanel: Across releases (D38, Codex 13)', () => {
  // The five releases at ×4, as the page hands them: every line RNGD, named by version, the newest first.
  const releases = (o: { part?: string; x?: AxisId; y?: string } = {}) => {
    const l = releasesLink(o.part ?? 'five releases')
    const x = o.x ?? 'tps_user'
    const y = metric(o.y ?? 'tps_kw')
    const runs = l.expected.runs.map(rrun)
    const series = buildSeries(runs.map((r) => ({ run: r, points: rpoints(r.id, '1024/1024') })), x, y, R_CTX, { names: 'version' })
    const basis = buildBasis({
      model: runs[0]?.model, task: 'text', shape: '1024/1024', y, slo: 20, runs,
      compare: { view: 'releases', count: l.expected.count, changes: undefined, missing: [], absent: [] }, generated: R_INDEX.generated, ctx: R_CTX,
    })
    const shown = { view: 'releases' as const, lead: runs[0]?.id, against: undefined }
    const changes = { fromPrevious: 1.0089, sinceFirst: null }
    const html = renderToStaticMarkup(
      <ChartPanel basis={basis} runHref={HREF} series={series} shown={shown} x={x} y={y} slo={20} multiple={{ state: 'none' }} loading={false} changes={changes} />,
    )
    return { html, series, props: kit.props.at(-1) as ParetoChartProps }
  }
  it('every line RNGD, named by version, newest first; the SLO as a guide: drawn, with no arrow and no number; no multiples in the read-out', () => {
    const { html, props } = releases()
    expect(props.series.map((s) => [s.name, s.brand])).toEqual(['2026.4.0', '2026.3.0', '2026.3.0b3', '2026.3.0b1', '2026.2.0'].map((v) => [v, true]))
    expect(props.series.map((s) => s.id)).toEqual(releasesLink('five releases').expected.runs)
    expect(props.callout).toEqual({ at: 20 })
    expect(props.hideRatio).toBe(true)
    expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), multipliers(html)]).toEqual([1, 0, []])
  })
  it('the guide where at least one curve reaches the SLO: two releases, the newest not measured at it, one release', () => {
    for (const part of ['two releases, both measured', 'one OK batch', 'the count row picks ×8']) {
      const { html } = releases({ part })
      expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), multipliers(html)], part).toEqual([1, 0, []])
    }
  })
  it('X as Concurrency, or a latency metric: no guide, no arrow, no number', () => {
    for (const o of [{ x: 'conc' as const }, { y: 'ttft50' }]) {
      const { html, props } = releases(o)
      expect(props.callout, JSON.stringify(o)).toBeUndefined()
      expect([count(html, 'ui-pareto-chart-guide'), count(html, 'ui-pareto-chart-arrow'), multipliers(html)], JSON.stringify(o)).toEqual([0, 0, []])
    }
  })
  it('the blob carries the view, the lead, no run read against, and the two change figures unrounded (D51)', () => {
    const f = factsOf(releases().html)
    expect([f.view, f.lead, f.against]).toEqual(['releases', releasesLink('five releases').expected.runs[0], undefined])
    expect(f.changes).toEqual({ fromPrevious: 1.0089, sinceFirst: null })
    expect(f.callout).toEqual({ at: 20 })
  })
})

// The Y scale (D57; slice 4 task 3): log is the kit's own. The points, the callout and the multiple handed to the
// chart are the same on either axis; the kit places values by their logarithm and writes its words after the title.
// Codex 11: the drawing itself is read, not only the props, so a chart left linear goes red here.
describe('ChartPanel: the Y scale (D57)', () => {
  // The y ticks the kit drew: their value and the baseline they sit at.
  const yTicks = (html: string) =>
    [...html.matchAll(/<text class="[^"]*ui-pareto-chart-tick" x="[^"]*" y="([^"]*)" text-anchor="end">([^<]*)</g)].map((m) => ({
      at: Number(m[1]),
      value: Number((m[2] ?? '').replace(/,/g, '')),
    }))
  // How far the ticks' places are from a straight line in the value (linear) or in its logarithm (log), in px.
  const misfit = (ticks: { at: number; value: number }[], f: (v: number) => number) => {
    const [a, b] = [ticks[0]!, ticks.at(-1)!]
    const per = (b.at - a.at) / (f(b.value) - f(a.value))
    return Math.max(...ticks.map((t) => Math.abs(a.at + (f(t.value) - f(a.value)) * per - t.at)))
  }
  it('log: the kit is told scale "log" and the words after the title; linear: neither scale nor a log title', () => {
    const log = draw({ yScale: 'log' })
    expect(log.props.y).toMatchObject({ scale: 'log' })
    expect(log.props.labels?.logScale).toBe('log scale')
    expect(log.html).toMatch(/class="[^"]*ui-pareto-chart-axis-title"[^>]*>[^<]*, LOG SCALE</)
    const linear = draw()
    expect(linear.props.y?.scale).toBeUndefined()
    expect(linear.html).not.toMatch(/LOG SCALE/)
  })
  it('log: the y ticks are placed by their logarithm (1, 10, 100 an equal step apart), not by their value; linear the other way round', () => {
    const log = yTicks(draw({ yScale: 'log' }).html)
    expect(log.length).toBeGreaterThan(2)
    expect(log.every((t) => t.value > 0)).toBe(true)
    expect(misfit(log, Math.log10)).toBeLessThan(1)
    expect(misfit(log, (v) => v)).toBeGreaterThan(10)
    const linear = yTicks(draw().html)
    expect(misfit(linear, (v) => v)).toBeLessThan(1)
    expect(linear.some((t) => t.value === 0)).toBe(true)
  })
  it('the series, the callout, the read-out’s words and the multiple handed to the kit do not change on log; the blob says log and keeps the points', () => {
    const [linear, log] = [draw(), draw({ yScale: 'log' })]
    expect(log.props.series).toEqual(linear.props.series)
    expect(log.props.callout).toEqual(linear.props.callout)
    expect([log.props.hideRatio, log.props.better]).toEqual([linear.props.hideRatio, linear.props.better])
    expect(multipliers(log.html)).toEqual(multipliers(linear.html))
    expect(head(log.html)).toEqual(head(linear.html))
    const [a, b] = [factsOf(linear.html), factsOf(log.html)]
    expect([a.yScale, b.yScale]).toEqual(['linear', 'log'])
    expect(b.series).toEqual(a.series)
    expect(b.multiple).toBe(a.multiple)
  })
})

describe('ChartPanel with the rack chart on (slice 4 task 5, D59)', () => {
  it('the rack column beside the curve, in the one figure; none while the rack chart is off', () => {
    const on = draw({ rack: true }).html
    expect(on).toMatch(/class="chart-figure-grid" data-rack-on=""/)
    const figure = on.indexOf('chart-figure-grid')
    expect(on.indexOf('data-facts=')).toBeGreaterThan(figure)
    expect(on.indexOf('data-rack=')).toBeGreaterThan(on.indexOf('data-facts='))
    expect(on).toMatch(/<h3\b[^>]*>Users per rack at 20 tok\/s per user<\/h3>/)
    const off = draw().html
    expect(off).not.toMatch(/data-rack-on|data-rack=/)
  })
  it('on TPS / User the guide is drawn whatever the metric, as chartCallout gives it with the rack (explorer.js:361-362)', () => {
    for (const y of ['ttft50', 'total', 'tps_kw']) {
      const { props, series, multiple } = draw({ y, rack: true })
      const want = chartCallout(series, 'tps_user', metric(y), 20, multiple, { against: PAIR.shown[1], guideOnly: false, hideRatioAlone: false, rack: true })
      expect(props.callout, y).toEqual(want.callout)
      expect(props.callout?.at, y).toBe(20)
    }
    // Off, a latency has no guide (Codex 18); on Concurrency the rack chart draws none either.
    expect(draw({ y: 'ttft50' }).props.callout).toBeUndefined()
    expect(draw({ y: 'ttft50', x: 'conc', rack: true }).props.callout).toBeUndefined()
  })
  it('the kit\'s placeholder in the rack column too while the files arrive', () => {
    const { html } = draw({ rack: true, loading: true })
    expect(html).not.toMatch(/data-rack-empty/)
    expect(html.match(/class="ui-bar-chart-loading"|data-slot="bar-chart"[^>]*aria-busy="true"/g)?.length ?? 0).toBeGreaterThan(0)
  })
})

// Slice 4, task 8 (Codex 2): two Image + text runs that share one Text run each get a text-only line of their own ID,
// so the kit, which refuses two series of one ID, draws the chart. Task 1's two sharing fixtures.
describe('the chart with text-only lines (D69; Codex 2)', () => {
  for (const part of ["gemma's plain run and its max_soft_tokens=560 run", 'max_soft_tokens=1120']) {
    it(`draws ${part}: every line handed to the kit, each of its own ID, the arrow read from the lead`, () => {
      const l = imageLink(part)
      const s = imageScenario(l.settings)
      const drawn = imageDrawn(l)
      const textOnly = textOnlyRuns(I_INDEX, s, drawn, imageLoaded())
      const ctx = imageCtx(l.settings)
      const y = metric(l.y)
      const series = buildSeries(drawn, 'tps_user', y, ctx, { textOnly })
      const runs = drawn.map((d) => d.run)
      const lead = drawn.find((d) => d.run.id === l.lead)
      const against = drawn.find((d) => d.run.id === l.against)
      const multiple = lead && against ? multipleAtSlo(lead.points, against.points, [lead.run, against.run], y, 20, ctx) : ({ state: 'none' } as const)
      const basis = buildBasis({ model: l.model, task: 'image-text', shape: l.shape, y, slo: 20, runs, compare: { view: 'runs', lead: lead?.run, against: against?.run, multiple }, generated: I_INDEX.generated, ctx })
      const shown = { view: 'runs' as const, lead: l.lead ?? undefined, against: l.against ?? undefined }
      const tokens = imageTokenMap(s, drawn)
      const html = renderToStaticMarkup(
        <ChartPanel basis={basis} runHref={HREF} series={series} shown={shown} x="tps_user" y={y} slo={20} multiple={multiple} loading={false} imageTokens={tokens} />,
      )
      const props = kit.props.at(-1) as ParetoChartProps
      // D80: the blob carries each run's image tokens, and each text-only line marked with what it is.
      const blob = JSON.parse(unescape(/data-facts="([^"]*)"/.exec(html)?.[1] ?? '{}'))
      expect(blob.imageTokens).toEqual(Object.fromEntries(tokens))
      expect(Object.keys(blob.imageTokens).length).toBeGreaterThan(1)
      expect(blob.series.filter((x: { textOnly?: unknown }) => x.textOnly).length).toBe(l.textOnly.length)
      expect(props.series).toHaveLength(l.shown.length + l.textOnly.length)
      expect(new Set(props.series.map((x) => x.id)).size).toBe(props.series.length)
      expect(props.series.filter((x) => x.brand)[0]?.id).toBe(l.lead)
      expect(props.callout?.against).toBe(multiple.state === 'value' ? l.against : undefined)
      expect(count(html, 'ui-pareto-chart-arrow')).toBe(multiple.state === 'value' ? 1 : 0)
      // The two RNGD text-only lines share a Text run, yet each is its own line.
      const rngdLines = series.filter((x) => x.textOnly && x.identity.brand)
      expect(rngdLines).toHaveLength(2)
      expect(rngdLines[0]?.run.id).toBe(rngdLines[1]?.run.id)
    })
  }
})
