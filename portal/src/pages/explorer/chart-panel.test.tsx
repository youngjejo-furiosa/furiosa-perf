import type { ParetoChartProps } from '@furiosa-ai/ui-kit/components'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { basisText, buildBasis, type Basis } from '../../domain/explorer/basis'
import { buildSeries, chartCallout, chartFacts, swatchColor, toParetoSeries } from '../../domain/explorer/series'
import { INDEX, link, points, run, type OldLink } from '../../domain/explorer-samples.testing'
import { findMetric, type AxisId, type MetricDef } from '../../domain/metrics'
import { serverPower } from '../../domain/server-power'
import { multipleAtSlo, type Multiple } from '../../domain/slo'
import { ChartPanel } from './chart-panel'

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
const draw = (o: { l?: OldLink; y?: string; x?: AxisId; slo?: number; multiple?: Multiple; loading?: boolean; basis?: Basis } = {}) => {
  const l = o.l ?? PAIR
  const y = metric(o.y ?? l.y)
  const x = o.x ?? (l.x as AxisId)
  const slo = o.slo ?? l.slo
  const series = seriesOf(l, y, x)
  const multiple = o.multiple ?? (l.shown.length === 2 ? multipleOf(l, y, slo) : { state: 'none' as const })
  const basis =
    o.basis ??
    buildBasis({ model: l.model, task: 'text', shape: l.shape, y, slo, runs: l.shown.map(run), absent: [], multiple, generated: INDEX.generated, ctx: CTX })
  const html = renderToStaticMarkup(
    <ChartPanel basis={basis} runHref={HREF} series={series} x={x} y={y} slo={slo} multiple={multiple} loading={o.loading ?? false} />,
  )
  return { html, series, multiple, basis, props: kit.props.at(-1) as ParetoChartProps }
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
    const { html, props, series, multiple } = draw()
    const facts = factsOf(html)
    expect(facts).toEqual(JSON.parse(JSON.stringify(chartFacts(series, multiple, chartCallout(series, 'tps_user', metric('tps_kw'), 20, multiple)))))
    expect(facts.series.map((s: { run: string; points: number[][] }) => [s.run, s.points.map(([b, x, y]) => [x, y, b])])).toEqual(
      props.series.map((s) => [s.id, s.points]),
    )
    expect(facts.callout).toEqual(props.callout)
    expect(facts.hideRatio).toBe(props.hideRatio)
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
})
