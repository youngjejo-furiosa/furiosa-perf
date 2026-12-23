import type { ParetoChartProps } from '@furiosa-ai/ui-kit/components'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { basisText, buildBasis, type Basis } from '../../domain/explorer/basis'
import { joinUnits } from '../../domain/format'
import { changeText } from '../../domain/explorer/releases'
import { buildRack } from '../../domain/explorer/rack'
import { buildSeries, chartCallout, chartFacts, figureOnChart, swatchColor, toParetoSeries, viewCallout } from '../../domain/explorer/series'
import { INDEX, link, points, run, type OldLink } from '../../domain/explorer-samples.testing'
import { CTX as R_CTX, R_INDEX, releasesLink, rpoints, rrun } from '../../domain/explorer-releases.testing'
import { findMetric, metricAxisTitle, type AxisId, type MetricDef, type Scale } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { multipleAtSlo, type Multiple } from '../../domain/slo'
import { ChartPanel } from './chart-panel'
import type { RunSummary } from '../../data/types'
import { I_INDEX, imageCtx, imageDrawn, imageLink, imageLoaded, imageScenario } from '../../domain/explorer-image.testing'
import { imageTokenMap, textOnlyRuns } from '../../domain/explorer/image-text'
import { customMetric, readCustomY } from '../../domain/custom-y'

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
const draw = (o: { l?: OldLink; y?: string | MetricDef; x?: AxisId; slo?: number; multiple?: Multiple; loading?: boolean; basis?: Basis; note?: string; textOnlyNote?: string; yScale?: 'linear' | 'log'; rack?: boolean; scale?: Scale } = {}) => {
  const l = o.l ?? PAIR
  const y = typeof o.y === 'object' ? o.y : metric(o.y ?? l.y)
  const x = o.x ?? (l.x as AxisId)
  const slo = o.slo ?? l.slo
  const series = seriesOf(l, y, x)
  const multiple = o.multiple ?? (l.shown.length === 2 ? multipleOf(l, y, slo) : { state: 'none' as const })
  const shown = { view: 'vs' as const, lead: l.shown[0], against: l.shown[1] }
  // As the page writes it (explorer-page.tsx): the caption leaves the figure to the chart where its callout shows one.
  const onChart = figureOnChart(viewCallout(series, x, y, slo, multiple, { view: 'vs', against: shown.against }, o.rack ?? false), slo, { series, yScale: o.yScale ?? 'linear' })
  const ctx = { ...CTX, scale: o.scale ?? CTX.scale }
  const basis =
    o.basis ??
    buildBasis({ model: l.model, task: 'text', shape: l.shape, y, slo, runs: l.shown.map(run), compare: { view: 'vs', absent: [], multiple }, generated: INDEX.generated, ctx, figureOnChart: onChart })
  const runs = l.shown.map(run)
  const rack = o.rack
    ? buildRack({ view: 'vs', runs, lead: runs[0], against: runs[1], reference: runs[1], toLoad: [], textOnly: [], pending: false }, runs.map((r) => ({ run: r, points: points(r.id, l.shape) })), slo, 15, CTX)
    : undefined
  const html = renderToStaticMarkup(
    <ChartPanel basis={basis} runHref={HREF} series={series} shown={shown} x={x} y={y} scale={o.scale} slo={slo} multiple={multiple} loading={o.loading ?? false} note={o.note} textOnlyNote={o.textOnlyNote} yScale={o.yScale} rack={rack} />,
  )
  return { html, series, multiple, basis, shown, onChart, props: kit.props.at(-1) as ParetoChartProps }
}
const HREF = (id: string) => `#run?id=${encodeURIComponent(id)}&scen=1024%2F1024`
const unescape = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const plain = (s: string) => unescape(s.replace(/<[^>]+>/g, ''))
// The head (B2 L10): the level-2 heading and the card's head as a whole; the caption under the chart (L11): what was
// compared and line 3, each as the reader sees it.
const head = (html: string) => {
  const h2 = /<h2\b[^>]*>(.*?)<\/h2>/.exec(html)?.[1] ?? ''
  const all = /<div data-slot="card-header"[^>]*>(.*?)<\/div><div data-slot="card-content"/.exec(html)?.[1] ?? ''
  // The sub-line's items are spans of their own (B2 task 8), so it ends where its description ends.
  const sub = /<span data-basis="1">(.*?)<\/span><\/div>/.exec(all)?.[1] ?? ''
  const caption = /<div class="panel-caption" data-chart-caption="">(.*?)<\/div>/.exec(html)?.[1] ?? ''
  const compared = /<span data-caption="compared">(.*?)<\/span><\/p>/.exec(caption)?.[1] ?? ''
  const three = /<span data-basis="3">(.*?)<\/span><\/p>/.exec(caption)?.[1] ?? ''
  return { title: plain(h2), headHtml: all, sub: plain(sub), compared: plain(compared), three: plain(three), comparedHtml: compared, captionHtml: caption }
}
const linksIn = (fragment: string) => [...fragment.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)].map((m) => [unescape(m[1] ?? ''), unescape(m[2] ?? '')])
const figuresIn = (fragment: string) => [...fragment.matchAll(/data-basis-multiple="[^"]*"[^>]*>([^<]*)</g)].map((m) => unescape(m[1] ?? ''))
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
    // The figure and its unit joined (B2 task 6).
    expect(props.labels?.readout?.(19.87)).toBe('At 19.9\u202FTPS per user')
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

  it('the head (B2 L10): the Y metric as the chart’s axis names it, a level-2 heading, then line 1 alone', () => {
    const { html, basis, props } = draw()
    const h = head(html)
    expect(h.title).toBe('Tokens per second (TPS) per kW')
    expect(h.title).toBe(props.y?.title)
    expect(h.sub).toBe(basisText(basis)[0])
    expect(h.sub).toBe('gemma-4-31B-it-FP8-block, Text, 1024/1024')
    // The heading sits in the kit's CardTitle (a div), so the page outline has it at level 2.
    expect(html).toMatch(/data-slot="card-title"[^>]*><h2\b/)
    // No multiple, no run name, no date in the head; no line 2 or 3 there. Under line 1, the method note alone
    // (feedback round 1 task 6, F14), which names the runs drawn inside its panel.
    const [before, note = ''] = h.headHtml.split('<div class="method-note">')
    expect(plain(before ?? '')).toBe(`${h.title}${h.sub}`)
    expect(before).not.toMatch(/<a |data-basis-multiple|data-basis="[23]"|×\d|\d×| 20\d\d/)
    expect(note).not.toMatch(/<a |data-basis-multiple|data-basis="[23]"/)
  })
  it('the method note under line 1 (F14): "How this is calculated", its panel holding basis.method one line each', () => {
    const { html, basis } = draw()
    const h = head(html)
    expect(h.headHtml).toMatch(/<span data-basis="1">.*<\/div><div class="method-note">/)
    expect(h.headHtml).toMatch(/data-method-note=""[^>]*>.*How this is calculated/)
    const body = /<div class="method-note-body">(.*?)<\/div>/.exec(h.headHtml)?.[1] ?? ''
    const lines = [...body.matchAll(/<span>(.*?)<\/span>/g)].map((m) => plain(m[1] ?? '').replace(/\u202F/g, ' '))
    expect(lines).toEqual(basis.method)
    expect(lines[0]).toBe('gemma-4-31B-it-FP8-block, 1024/1024 ISL/OSL.')
    // Each number joined to its unit, as every number the page writes with one.
    expect(body).toContain('3\u202FkW')
    // The lines the page's facts hold, for the checks (data-method-facts beside the basis blob).
    expect(html).toContain(`data-method-facts="${JSON.stringify(basis.method).replace(/"/g, '&quot;')}"`)
  })
  it('no note while nothing is resolved (no model or shape): basis.method empty', () => {
    const { basis } = draw()
    expect(draw({ basis: { ...basis, method: [] } }).html).not.toContain('data-method-note')
  })
  it('the title follows the scale (“· per 8-card server”) and a custom Y’s name, as the axis does', () => {
    const scaled = draw({ y: 'out', scale: '8card' })
    expect(head(scaled.html).title).toBe(metricAxisTitle(metric('out'), { scale: '8card' }))
    expect(head(scaled.html).title).toMatch(/ per 8-card server$/)
    expect(head(scaled.html).title).toBe(scaled.props.y?.title)
    const custom = draw({ y: customMetric(readCustomY({ y: 'custom', fname: 'Tokens per dollar', fy: 'out * 2' })) })
    expect(head(custom.html).title).toBe('Tokens per dollar')
  })
  it('the caption under the chart (L11): after the notes, what was compared and then line 3, as basis.ts writes the caption', () => {
    const note = 'A and B are drawn in the same colour; the chart has two shades for each hardware.'
    const { html, basis } = draw({ note })
    const h = head(html)
    const [compared, facts] = basis.caption.map((parts) => parts.map((p) => p.text).join(''))
    // As drawn, each number and its unit joined (B2 task 6).
    expect([h.compared, h.three]).toEqual([joinUnits(compared ?? ''), joinUnits(facts ?? '')])
    expect(h.compared).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0')
    expect(facts).toBe(basisText(basis)[2])
    expect(html.indexOf('data-chart-caption')).toBeGreaterThan(html.indexOf('data-chart-note'))
    expect(html.indexOf('data-chart-caption')).toBeGreaterThan(html.indexOf('ui-pareto-chart-curve'))
    expect(h.captionHtml.match(/<p>/g)).toHaveLength(2)
  })
  it('the run names in the caption are run links, through runHref, in line 2’s order', () => {
    const { html, basis } = draw()
    const h = head(html)
    expect(linksIn(h.comparedHtml)).toEqual(PAIR.shown.map((id, i) => [HREF(id), ['RNGD ×4, furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2, vLLM 0.12.0'][i]]))
    expect(linksIn(h.comparedHtml)).toEqual(basis.lines[1].flatMap((p) => (p.kind === 'run' ? [[HREF(p.runId), p.text]] : [])))
    expect(h.comparedHtml.match(/data-run-link=""/g)).toHaveLength(2)
  })
  // The plan's Codex review #6: the caption writes a figure exactly when the chart shows no number, read here from the
  // kit's own drawing. SLO 76 and 81.4: the kit leaves the arrow out and keeps the number.
  it('the caption writes line 2’s figure exactly where the chart shows no number: SLO 76, 81.4, X as Concurrency, a latency', () => {
    const cases = [
      { name: 'default', o: {}, number: true, arrows: 1 },
      { name: 'SLO 76', o: { slo: 76 }, number: true, arrows: 0 },
      { name: 'SLO 81.4', o: { l: link('SLO 81.4') }, number: true, arrows: 0 },
      { name: 'rack chart on', o: { rack: true }, number: true, arrows: 1 },
      { name: 'X as Concurrency', o: { x: 'conc' as const }, number: false, arrows: 0 },
      { name: 'X as Concurrency, its own link', o: { l: link('X as concurrency') }, number: false, arrows: 0 },
      { name: 'Output TPS / W, a side not measured', o: { l: link('Output TPS / W with no power column') }, number: false, arrows: 0 },
      { name: 'a latency', o: { y: 'ttft50' }, number: false, arrows: 0 },
      // B2 task 9 (Codex code review #1): RNGD's 4 − n is 0, which a log axis leaves off; the kit draws no number.
      { name: 'a custom Y at zero on a log axis', o: { y: customMetric(readCustomY({ y: 'custom', fy: '4-n' })), yScale: 'log' as const }, number: false, arrows: 0 },
    ]
    for (const c of cases) {
      const { html, basis, onChart } = draw(c.o)
      const drawn = multipliers(html)
      expect([drawn.length > 0, count(html, 'ui-pareto-chart-arrow')], c.name).toEqual([c.number, c.arrows])
      expect(onChart, c.name).toBe(drawn.length > 0)
      const lineFigures = basis.lines[1].flatMap((p) => (p.kind === 'multiple' ? [p.text] : []))
      const inCaption = figuresIn(head(html).comparedHtml)
      expect(inCaption, c.name).toEqual(drawn.length > 0 ? [] : lineFigures)
      // Where both have a number they are the same one.
      if (drawn.length) expect(drawn, c.name).toEqual(lineFigures)
    }
    // On Concurrency the caption keeps line 2 word for word.
    const conc = draw({ x: 'conc' })
    expect(head(conc.html).compared).toBe(joinUnits(basisText(conc.basis)[1] ?? ''))
    expect(head(conc.html).compared).toMatch(/ → 2\.0× the tokens per second per kW at 20\u202Ftok\/s per user$/)
  })
  it('the arrow’s number is line 2’s (the blob’s) figure (Codex 23)', () => {
    for (const o of [{}, { multiple: { state: 'value' as const, value: 7.77 } }, { l: link('SLO 81.4') }, { l: link('same count ×4 vs ×4') }]) {
      const { html, basis } = draw(o)
      expect(basis.lines[1].flatMap((p) => (p.kind === 'multiple' ? [p.text] : []))).toEqual(multipliers(html))
    }
  })
  it('a figure the caption writes is in the text colour at 1× and above as written, quieter below (decision, option 4)', () => {
    const tone = (value: number) => /data-basis-multiple="([^"]*)"/.exec(head(draw({ x: 'conc', multiple: { state: 'value', value } }).html).comparedHtml)?.[1]
    expect([2.04, 1, 0.96, 0.94, 0.5].map(tone)).toEqual(['up', 'up', 'up', 'down', 'down'])
  })
  it('a release change at two decimals takes its colour from the figure as written, too (slice 3 task 11, Codex #7)', () => {
    // "0.97×" is a fall as written, though it rounds to 1.0 at one decimal; "1.00×" is not.
    const tone = (value: number) => {
      const two = [{ kind: 'multiple' as const, text: changeText(value), value }]
      const basis: Basis = { shown: { items: ['m'] }, lines: [[{ kind: 'text', text: 'm' }], two, [{ kind: 'text', text: 'd' }]], caption: [two, [{ kind: 'text', text: 'd' }]], method: [] }
      return /data-basis-multiple="([^"]*)"/.exec(head(draw({ basis }).html).comparedHtml)?.[1]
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
    expect(on).toMatch(/<h3\b[^>]*>Users per rack at 20\u202Ftok\/s per user<\/h3>/)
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
      // B2 task 8 (task 7's "512²" / "image" at 375): the sub-line under the title breaks only between its items. Each
      // item after the model is a span kept whole (chart-panel.css), the shape's image size among them; the words are
      // line 1's. The model's name, the one item of free length, may still break.
      const sub = /<span data-basis="1">(.*?)<\/span><\/div>/.exec(html)?.[1] ?? ''
      expect(plain(sub)).toBe(basisText(basis)[0])
      const whole = [...sub.matchAll(/<span class="chart-panel-whole">([^<]*)<\/span>/g)].map((m) => unescape(m[1] ?? ''))
      expect(whole).toEqual((basisText(basis)[0] ?? '').split(', ').slice(1))
      expect(whole.at(-1)).toMatch(/ with a \S+ image$/)
      expect(whole).toContain('Image + text')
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

// B2 plan L13: the three basis lines as parts on the chart's host, beside its blob, so parity and the checks read every
// export's lines; task 7: the screen draws line 1 under the title and the caption under the chart, and both are the
// basis's own, word for word, figure for figure and link for link (task 2's test of the old head, replaced).
describe('the basis lines’ blob, and the head and caption drawn from the same basis (B2 tasks 2 and 7)', () => {
  const blobOf = (html: string) => JSON.parse(unescape(/data-basis-lines="([^"]*)"/.exec(html)?.[1] ?? 'null')) as Basis['lines'] | null
  // One basis per view, drawn one after another as a visit moves between them: "vs", a side not measured, Across
  // releases with both change figures and a release named twice, Pick runs… on Image + text, and a scaled line.
  const cases = (): { name: string; basis: Basis; html: string }[] => {
    const out: { name: string; basis: Basis; html: string }[] = []
    const vs = draw()
    out.push({ name: 'vs', basis: vs.basis, html: vs.html })
    const edge = draw({ l: link('SLO 81.4') })
    out.push({ name: 'vs at SLO 81.4', basis: edge.basis, html: edge.html })
    const l = releasesLink('five releases')
    const runs = l.expected.runs.map(rrun)
    const y = metric('tps_kw')
    const released: Basis = buildBasis({
      model: runs[0]?.model, task: 'text', shape: '1024/1024', y, slo: 20, runs,
      compare: { view: 'releases', count: l.expected.count, changes: { newest: runs[0] as RunSummary, previous: runs[1], first: runs.at(-1), fromPrevious: { state: 'value', value: 1.0089 }, sinceFirst: { state: 'value', value: 1.28 } }, missing: [], absent: [] },
      generated: R_INDEX.generated, ctx: R_CTX, figureOnChart: false,
    })
    const series = buildSeries(runs.map((r) => ({ run: r, points: rpoints(r.id, '1024/1024') })), 'tps_user', y, R_CTX, { names: 'version' })
    out.push({
      name: 'releases',
      basis: released,
      html: renderToStaticMarkup(<ChartPanel basis={released} runHref={HREF} series={series} shown={{ view: 'releases', lead: runs[0]?.id, against: undefined }} x="tps_user" y={y} slo={20} multiple={{ state: 'none' }} loading={false} />),
    })
    const il = imageLink("gemma's plain run and its max_soft_tokens=560 run")
    const drawn = imageDrawn(il)
    const ictx = imageCtx(il.settings)
    const iy = metric(il.y)
    const lead = drawn.find((d) => d.run.id === il.lead)
    const against = drawn.find((d) => d.run.id === il.against)
    const multiple = lead && against ? multipleAtSlo(lead.points, against.points, [lead.run, against.run], iy, 20, ictx) : ({ state: 'none' } as const)
    const pseries = buildSeries(drawn, 'tps_user', iy, ictx)
    const onChart = figureOnChart(viewCallout(pseries, 'tps_user', iy, 20, multiple, { view: 'runs', against: il.against ?? undefined }, false), 20, { series: pseries, yScale: 'linear' })
    const picked = buildBasis({ model: il.model, task: 'image-text', shape: il.shape, y: iy, slo: 20, runs: drawn.map((d) => d.run), compare: { view: 'runs', lead: lead?.run, against: against?.run, multiple }, generated: I_INDEX.generated, ctx: ictx, imageTokens: imageTokenMap(imageScenario(il.settings), drawn), figureOnChart: onChart })
    out.push({
      name: 'runs',
      basis: picked,
      html: renderToStaticMarkup(<ChartPanel basis={picked} runHref={HREF} series={pseries} shown={{ view: 'runs', lead: il.lead ?? undefined, against: il.against ?? undefined }} x="tps_user" y={iy} slo={20} multiple={multiple} loading={false} />),
    })
    const scaled = draw({ y: 'out' })
    out.push({ name: 'vs, Output TPS', basis: scaled.basis, html: scaled.html })
    const conc = draw({ x: 'conc' })
    out.push({ name: 'vs, X as Concurrency', basis: conc.basis, html: conc.html })
    return out
  }

  it('on the chart’s host, beside its blob: the lines as parts, exactly the basis drawn', () => {
    for (const c of cases()) {
      expect(/data-facts="[^"]*" data-basis-lines=|data-basis-lines="[^"]*" data-facts=/.test(c.html), c.name).toBe(true)
      expect(blobOf(c.html), c.name).toEqual(c.basis.lines)
    }
  })
  it('the sub-line is line 1; the caption is the basis’s caption: what was compared word for word, its figures and run links; then line 3', () => {
    for (const c of cases()) {
      const h = head(c.html)
      const [one, , three] = basisText(c.basis)
      const compared = c.basis.caption[0]
      expect(h.sub, c.name).toBe(one)
      // Drawn with each number and its unit joined (B2 task 6); the blob keeps the plain spaces.
      expect([h.compared, h.three], c.name).toEqual([joinUnits(compared.map((p) => p.text).join('')), joinUnits(three ?? '')])
      expect(figuresIn(h.comparedHtml), c.name).toEqual(compared.flatMap((p) => (p.kind === 'multiple' ? [p.text] : [])))
      expect(linksIn(h.comparedHtml), c.name).toEqual(c.basis.lines[1].flatMap((p) => (p.kind === 'run' ? [[HREF(p.runId), p.text]] : [])))
      // The head draws neither line 2 nor line 3.
      expect(h.headHtml, c.name).not.toMatch(/<a |data-basis-multiple|data-basis="[23]"/)
    }
  })
  it('Across releases: both change figures and every release named stay in the caption, without the metric’s words', () => {
    const c = cases().find((x) => x.name === 'releases')!
    const h = head(c.html)
    expect(figuresIn(h.comparedHtml)).toEqual(['1.01×', '1.28×'])
    expect(h.compared).toMatch(/ → 1\.01× from 2026\.3\.0, 1\.28× since 2026\.2\.0, at 20\u202Ftok\/s per user$/)
    expect(linksIn(h.comparedHtml).map(([, t]) => t)).toEqual(['2026.2.0', '2026.4.0', '2026.3.0', '2026.2.0'])
  })
  it('each view’s blob is its own: the cases differ, so a blob from another view would not pass', () => {
    const all = cases()
    expect(all.find((c) => c.name === 'releases')?.basis.lines[1].filter((p) => p.kind === 'multiple')).toHaveLength(2)
    expect(all.find((c) => c.name === 'runs')?.basis.lines[1].some((p) => p.kind === 'run')).toBe(true)
    // "vs" on Concurrency shares its lines with "vs", and only its caption differs (the figure kept).
    expect(new Set(all.map((c) => JSON.stringify(c.basis.lines))).size).toBe(all.length - 1)
    expect(new Set(all.map((c) => JSON.stringify(c.basis))).size).toBe(all.length)
  })
})
