import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { findMetric, scaleOf, type AxisId, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { multipleAtSlo, type Multiple } from '../slo'
import { buildSeries, chartCallout, chartFacts, pairChart, slotOf, swatchColor, toParetoSeries, type ExplorerSeries } from './series'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, RunFile } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'

const ctxOf = (l: OldLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) })
const metric = (id: string) => findMetric(id) as MetricDef
const shownOf = (l: OldLink, ids = l.shown) => ids.map((id) => ({ run: run(id), points: points(id, l.shape) }))
const seriesOf = (l: OldLink, y = metric(l.y), x = l.x as AxisId) => buildSeries(shownOf(l), x, y, ctxOf(l))
const fake = (hw: string, n: number, ver: string, layout = ''): RunSummary =>
  ({ id: `${hw}_${n}${layout ? `-${layout}` : ''}_${ver}`, hw, n, ver, layout, backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm' }) as RunSummary
const ids = (s: readonly ExplorerSeries[]) => s.map((x) => x.id)

describe('buildSeries (D23)', () => {
  it('plots every (run, batch, x, y) the old chart plotted, unrounded, on every sample link (Codex 1)', () => {
    let n = 0
    for (const l of OLD.links) {
      // y=custom is drawn as TPS per kW until slice 4 (D13): the old page's custom points are not the new page's.
      if (l.y === 'custom') continue
      const series = toParetoSeries(seriesOf(l))
      for (const id of l.shown) {
        const old = l.curves.find((c) => c.run === id)?.points ?? []
        const ours = series.find((s) => s.id === id)?.points.map(([x, y, batch]) => [batch, x, y])
        expect(ours, `${l.name}: ${id}`).toEqual(old)
        n += old.length
      }
    }
    expect(n).toBeGreaterThan(400)
  })
  it('the brand first, then the others in the order given', () => {
    const l = link('the default pair')
    const reversed = buildSeries(shownOf(l, [...l.shown].reverse()), 'tps_user', metric('tps_kw'), ctxOf(l))
    expect(reversed.map((s) => s.run.hw)).toEqual(['RNGD', 'RTX-PRO-6000'])
    expect(reversed[0]?.identity).toEqual({ brand: true, shade: 1 })
  })
  it('each family a pinned slot: H100 1, RTX PRO 6000 2, H200 3, any other 4 (D23)', () => {
    expect(['H100', 'RTX-PRO-6000', 'H200', 'L40S', 'B200'].map(slotOf)).toEqual([1, 2, 3, 4, 4])
    expect(slotOf('NVIDIA-H100-80GB-HBM3')).toBe(1)
    const s = buildSeries([fake('H200', 8, '0.12.0'), fake('RNGD', 4, '2026.4.0'), fake('H100', 8, '0.12.0'), fake('RTX-PRO-6000', 2, '0.12.0')].map((r) => ({ run: r, points: [] })), 'tps_user', metric('tps_kw'), ctxOf(link('the default pair')))
    expect(s.map((x) => [x.run.hw, x.identity])).toEqual([
      ['RNGD', { brand: true, shade: 1 }],
      ['H200', { brand: false, slot: 3, shade: 1 }],
      ['H100', { brand: false, slot: 1, shade: 1 }],
      ['RTX-PRO-6000', { brand: false, slot: 2, shade: 1 }],
    ])
  })
  it('the newest release of a family full colour, older releases its second shade (K2)', () => {
    const s = buildSeries([fake('RNGD', 4, '2026.3.0'), fake('RNGD', 4, '2026.4.0'), fake('RTX-PRO-6000', 2, '0.11.0'), fake('RTX-PRO-6000', 2, '0.12.0')].map((r) => ({ run: r, points: [] })), 'tps_user', metric('tps_kw'), ctxOf(link('the default pair')))
    expect(s.map((x) => [x.run.ver, x.identity.shade])).toEqual([
      ['2026.4.0', 1],
      ['2026.3.0', 2],
      ['0.11.0', 2],
      ['0.12.0', 1],
    ])
  })
  it('names: "RNGD ×4 · 2026.4.0" on the line, "RNGD ×4" short; a layout run names its layout', () => {
    const s = seriesOf(link('the default pair'))
    expect(s.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 · 2026.4.0', 'RNGD ×4'],
      ['RTX PRO 6000 ×2 · 0.12.0', 'RTX PRO 6000 ×2'],
    ])
    const tp = buildSeries([{ run: fake('RNGD', 4, '2026.4.0', 'tp2-dp2'), points: [] }, { run: fake('L40S', 8, '0.12.0'), points: [] }], 'tps_user', metric('tps_kw'), ctxOf(link('the default pair')))
    expect(tp.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 tp2-dp2 · 2026.4.0', 'RNGD ×4 tp2-dp2'],
      ['L40S ×8 · 0.12.0', 'L40S ×8'],
    ])
  })
  it('a failed batch, a null cell and no power column plot nothing (Codex 10)', () => {
    const total = toParetoSeries(seriesOf(link('Total TPS on the chart')))
    expect(total[1]?.points.map((p) => p[2])).toEqual([1, 2, 4, 16, 32])
    const tpw = seriesOf(link('Output TPS / W with no power column'))
    expect(tpw[0]?.curve).toEqual([])
  })
})

describe('toParetoSeries', () => {
  it('hands the kit the identity as brand, slot and shade, and each point as [x, y, batch]', () => {
    const [r, g] = toParetoSeries(seriesOf(link('the default pair')))
    expect(r).toMatchObject({ brand: true, shade: 1, name: 'RNGD ×4 · 2026.4.0', shortName: 'RNGD ×4' })
    expect(r?.slot).toBeUndefined()
    expect(g).toMatchObject({ brand: false, slot: 2, shade: 1 })
    expect(r?.points[0]).toEqual([81.411, 54.274, 1])
  })
})

describe('swatchColor: the kit’s colour rule at 0.1.0, copied (K1, D24)', () => {
  // Written out, not derived: changing a slot or a shade in swatchColor turns this red, as must a change of the kit's
  // order (the browser check compares the chart's strokes with these).
  it('the brand red and its second shade; each hue slot and its second shade; past the fifth, a grey', () => {
    expect(swatchColor({ brand: true, shade: 1 })).toBe('var(--ui-color-chart-brand)')
    expect(swatchColor({ brand: true, shade: 2 })).toBe('var(--ui-color-chart-brand-second)')
    expect([1, 2, 3, 4, 5].map((slot) => swatchColor({ brand: false, slot, shade: 1 }))).toEqual([
      'var(--ui-color-chart-1)',
      'var(--ui-color-chart-2)',
      'var(--ui-color-chart-3)',
      'var(--ui-color-chart-4)',
      'var(--ui-color-chart-5)',
    ])
    expect([1, 2, 3, 4, 5].map((slot) => swatchColor({ brand: false, slot, shade: 2 }))).toEqual([
      'var(--ui-color-chart-1-second)',
      'var(--ui-color-chart-2-second)',
      'var(--ui-color-chart-3-second)',
      'var(--ui-color-chart-4-second)',
      'var(--ui-color-chart-5-second)',
    ])
    expect(swatchColor({ brand: false, slot: 6, shade: 1 })).toBe('var(--ui-color-chart-grey-2)')
    expect(swatchColor({ brand: false, slot: 6, shade: 2 })).toBe('var(--ui-color-chart-grey-2)')
  })
  it('RTX PRO 6000 is green, H100 lilac, H200 blue: the old viewer’s hues for those families', () => {
    expect(['H100', 'RTX-PRO-6000', 'H200'].map((hw) => swatchColor({ brand: false, slot: slotOf(hw), shade: 1 }))).toEqual([
      'var(--ui-color-chart-1)',
      'var(--ui-color-chart-2)',
      'var(--ui-color-chart-3)',
    ])
  })
})

describe('chartCallout: the SLO guide, the arrow and its number, and the read-out’s multiples (D22, Codex 18, 19)', () => {
  const at = (l: OldLink, y = metric(l.y), x = l.x as AxisId, slo = l.slo) => {
    const series = buildSeries(shownOf(l), x, y, ctxOf(l))
    const [r, g] = l.shown
    const multiple: Multiple =
      r && g ? multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], y, slo, ctxOf(l)) : { state: 'none' }
    return { series, multiple, out: chartCallout(series, x, y, slo, multiple) }
  }
  it('a multiple: the guide, an arrow against the other run, and the portal’s own figure as the ratio', () => {
    const { series, multiple, out } = at(link('the default pair'))
    expect(multiple).toEqual({ state: 'value', value: link('the default pair').multiple })
    expect(out.callout).toEqual({ at: 20, against: ids(series)[1], ratio: { 20: link('the default pair').multiple } })
    expect(out.hideRatio).toBe(false)
    expect(out.better).toBe('higher')
  })
  it('an SLO that is not a whole number keys the ratio by itself (plan question 12)', () => {
    const l = link('SLO 81.4')
    expect(at(l).out.callout?.ratio).toEqual({ 81.4: l.multiple })
  })
  it('the arrow’s number is task 2’s multiple on every sample link that has one, and no arrow where the old page had none', () => {
    let arrows = 0
    for (const l of OLD.links) {
      if (l.y === 'custom') continue
      const { multiple, out } = at(l)
      const ratio = out.callout?.ratio?.[l.slo]
      if (l.multiple === null) expect(out.callout?.against, l.name).toBeUndefined()
      else {
        expect(multiple, l.name).toEqual({ state: 'value', value: l.multiple })
        expect(ratio, l.name).toBe(l.multiple)
        arrows++
      }
    }
    expect(arrows).toBeGreaterThan(15)
  })
  it('a side not measured at the SLO: the guide alone, no arrow, as the old page (explorer.js:362, :397-399)', () => {
    for (const name of ['Output TPS / W with no power column', 'exactly at the SLO', 'SLO below every', 'SLO above every']) {
      const { multiple, out } = at(link(name))
      expect(multiple.state, name).toBe('not-measured')
      expect(out.callout, name).toEqual({ at: link(name).slo })
    }
  })
  it('a latency, Total TPS or Power: no guide, no arrow, no multiple in the read-out (explorer.js:26, :356-362)', () => {
    for (const y of ['ttft50', 'ttft99', 'tpot50', 'tpot99', 'total', 'power']) {
      const { out } = at(link('a latency metric'), metric(y))
      expect(out, y).toEqual({ callout: undefined, hideRatio: true, better: y === 'total' ? 'higher' : 'lower' })
    }
  })
  it('X as Concurrency: no guide and no arrow (the SLO is a speed per user); the read-out hides its multiples (answer 4)', () => {
    const { multiple, out } = at(link('X as concurrency'))
    // The header keeps its multiple (decision 3, task 8): it is read on TPS / User whatever X is.
    expect(multiple.state).toBe('value')
    expect(out).toEqual({ callout: undefined, hideRatio: true, better: 'higher' })
  })
  it('one run shown: no guide (nothing to compare, as the old page with no GPU curve)', () => {
    const { out } = at(link('a model with no RTX PRO 6000 run'))
    expect(out.callout).toBeUndefined()
  })
  it('the read-out shows multiples on TPS / User for each metric that has one (answer 4)', () => {
    for (const y of ['tps_kw', 'out', 'tpw']) expect(at(link('the default pair'), metric(y)).out.hideRatio, y).toBe(false)
  })
})

describe('chartFacts: what the chart was given, for the comparison with the old page (D30)', () => {
  it('each series’ run and its points as [batch, x, y], unrounded, and the unrounded multiple', () => {
    const l = link('the default pair')
    const series = seriesOf(l)
    const facts = chartFacts(series, { state: 'value', value: 1.5 }, chartCallout(series, 'tps_user', metric('tps_kw'), 20, { state: 'value', value: 1.5 }))
    expect(facts.series.map((s) => s.run)).toEqual(l.shown)
    expect(facts.series.map((s) => [s.name, s.color])).toEqual(series.map((s) => [s.name, swatchColor(s.identity)]))
    expect(facts.series.map((s) => s.points)).toEqual(l.shown.map((id) => l.curves.find((c) => c.run === id)?.points))
    expect(facts.multiple).toBe(1.5)
    expect(facts.callout).toEqual({ at: 20, against: l.shown[1], ratio: { 20: 1.5 } })
    expect(chartFacts(series, { state: 'none' }, { callout: undefined, hideRatio: true, better: 'lower' }).multiple).toBeNull()
  })
})

describe('pairChart: the series and the multiple of the pair Compare resolved', () => {
  const LOADED: ReadonlyMap<string, LoadedRun> = new Map(
    Object.entries(runsSample as unknown as Record<string, RunFile>).map(([id, f]) => [id, decodeRunFile(f)]),
  )
  it('the pair’s two series, RNGD first, and task 2’s multiple at the SLO', () => {
    const l = link('the default pair')
    const [r, g] = l.shown.map(run)
    const out = pairChart({ rngd: r, rtx: g }, LOADED, l.shape, 'tps_user', metric('tps_kw'), 20, ctxOf(l))
    expect(ids(out.series)).toEqual(l.shown)
    expect(out.multiple).toEqual({ state: 'value', value: l.multiple })
  })
  it('one side only: its series, and no multiple', () => {
    const l = link('a model with no RTX PRO 6000 run')
    const out = pairChart({ rngd: run(l.shown[0] as string), rtx: undefined }, LOADED, l.shape, 'tps_user', metric('tps_kw'), 20, ctxOf(l))
    expect(ids(out.series)).toEqual(l.shown)
    expect(out.multiple).toEqual({ state: 'none' })
  })
  it('a run whose file is not loaded is not drawn', () => {
    const l = link('the default pair')
    const out = pairChart({ rngd: run(l.shown[0] as string), rtx: run(l.shown[1] as string) }, new Map(), l.shape, 'tps_user', metric('tps_kw'), 20, ctxOf(l))
    expect(out).toEqual({ series: [], multiple: { state: 'none' } })
  })
})
