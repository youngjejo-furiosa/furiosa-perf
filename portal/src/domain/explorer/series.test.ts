import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { CTX as R_CTX, releasesLink, rpoints, rrun } from '../explorer-releases.testing'
import { findMetric, scaleOf, type AxisId, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { multipleAtSlo, type Multiple } from '../slo'
import {
  buildSeries,
  chartCallout,
  chartFacts,
  colourNote,
  distinctNames,
  hardwareLabel,
  slotOf,
  swatchColor,
  toParetoSeries,
  type ExplorerSeries,
} from './series'

const ctxOf = (l: OldLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) })
const metric = (id: string) => findMetric(id) as MetricDef
const shownOf = (l: OldLink, ids = l.shown) => ids.map((id) => ({ run: run(id), points: points(id, l.shape) }))
const seriesOf = (l: OldLink, y = metric(l.y), x = l.x as AxisId) => buildSeries(shownOf(l), x, y, ctxOf(l))
const fake = (hw: string, n: number, ver: string, layout = '', o: Partial<RunSummary> = {}): RunSummary =>
  ({
    id: `${hw}_${n}${layout ? `-${layout}` : ''}_${ver}${o.variant ? `--${o.variant}` : ''}${o.date ? `--${o.date}` : ''}`,
    hw,
    n,
    ver,
    layout,
    backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm',
    variant: '',
    date: '2026-11-24T03:00:00+00:00',
    ...o,
  }) as RunSummary
const noPoints = (runs: RunSummary[]) => runs.map((r) => ({ run: r, points: [] }))
const seriesOfRuns = (runs: RunSummary[], options?: Parameters<typeof buildSeries>[4]) =>
  buildSeries(noPoints(runs), 'tps_user', metric('tps_kw'), ctxOf(link('the default pair')), options)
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
  it('keeps the order given, brand or not: the resolver orders the runs (D33)', () => {
    const l = link('the default pair')
    const reversed = buildSeries(shownOf(l, [...l.shown].reverse()), 'tps_user', metric('tps_kw'), ctxOf(l))
    expect(reversed.map((s) => s.run.hw)).toEqual(['RTX-PRO-6000', 'RNGD'])
    expect(reversed.map((s) => s.identity)).toEqual([{ brand: false, slot: 2, shade: 1 }, { brand: true, shade: 1 }])
  })
  it('each family a pinned slot: H100 1, RTX PRO 6000 2, H200 3, any other 4 (D23)', () => {
    expect(['H100', 'RTX-PRO-6000', 'H200', 'L40S', 'B200'].map(slotOf)).toEqual([1, 2, 3, 4, 4])
    expect(slotOf('NVIDIA-H100-80GB-HBM3')).toBe(1)
    const s = seriesOfRuns([fake('H200', 8, '0.12.0'), fake('RNGD', 4, '2026.4.0'), fake('H100', 8, '0.12.0'), fake('RTX-PRO-6000', 2, '0.12.0')])
    expect(s.map((x) => [x.run.hw, x.identity])).toEqual([
      ['H200', { brand: false, slot: 3, shade: 1 }],
      ['RNGD', { brand: true, shade: 1 }],
      ['H100', { brand: false, slot: 1, shade: 1 }],
      ['RTX-PRO-6000', { brand: false, slot: 2, shade: 1 }],
    ])
  })
})

describe('buildSeries: shades when runs share a hardware colour (D39; Codex 10, portal-orch’s call)', () => {
  const shades = (s: readonly ExplorerSeries[]) => s.map((x) => [x.id, x.identity.shade])
  it('two RNGD runs of one version never share a colour: the first in chart order full, the other the second shade', () => {
    const a = fake('RNGD', 4, '2026.4.0')
    const b = fake('RNGD', 8, '2026.4.0')
    expect(shades(seriesOfRuns([a, b]))).toEqual([[a.id, 1], [b.id, 2]])
    expect(shades(seriesOfRuns([b, a]))).toEqual([[b.id, 1], [a.id, 2]])
  })
  it('three RNGD runs of one version: one full, two in the second shade, which share a colour', () => {
    const runs = [fake('RNGD', 2, '2026.4.0'), fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0')]
    expect(seriesOfRuns(runs).map((x) => x.identity)).toEqual([
      { brand: true, shade: 1 },
      { brand: true, shade: 2 },
      { brand: true, shade: 2 },
    ])
  })
  it('the newest release takes the full colour wherever it sits in chart order: not the run the multiple is read from', () => {
    // Pick runs… puts the lead first: here an older release at a smaller count (s3-picks). The newest is still full red.
    const older = fake('RNGD', 2, '2026.3.0')
    const newest = fake('RNGD', 4, '2026.4.0')
    const pre = fake('RNGD', 4, '2026.5.0b1')
    expect(shades(seriesOfRuns([older, newest]))).toEqual([[older.id, 2], [newest.id, 1]])
    // Pre-releases sort before their release, by version order, not text (common.js:112-121).
    expect(shades(seriesOfRuns([older, pre, newest]))).toEqual([[older.id, 2], [pre.id, 1], [newest.id, 2]])
    const releases = ['2026.4.0', '2026.3.0', '2026.3.0b3', '2026.3.0b1', '2026.2.0'].map((v) => fake('RNGD', 4, v))
    expect(seriesOfRuns(releases).map((x) => x.identity.shade)).toEqual([1, 2, 2, 2, 2])
  })
  it('within each hardware colour on its own: RNGD, H100, RTX, H200 and any other each have one full line', () => {
    const runs = [
      fake('RNGD', 4, '2026.4.0'),
      fake('RTX-PRO-6000', 1, '0.12.0'),
      fake('RTX-PRO-6000', 2, '0.12.0'),
      fake('H100-80GB-HBM3', 1, '0.12.0'),
      fake('H200', 1, '0.12.0'),
      fake('H200', 1, '0.11.0'),
    ]
    expect(seriesOfRuns(runs).map((x) => [x.run.hw, x.identity.shade])).toEqual([
      ['RNGD', 1],
      ['RTX-PRO-6000', 1],
      ['RTX-PRO-6000', 2],
      ['H100-80GB-HBM3', 1],
      ['H200', 1],
      ['H200', 2],
    ])
  })
  it('RTX 4090 shares RTX PRO 6000’s colour: versions are compared within one hardware only, then chart order decides', () => {
    const pro = fake('RTX-PRO-6000', 2, '0.12.0')
    const r4090 = fake('RTX-4090', 1, '0.11.0')
    const mi = fake('MI300X', 1, '0.12.0')
    const gaudi = fake('Gaudi3', 1, '1.20.0')
    const rngd = fake('RNGD', 4, '2026.4.0')
    expect(seriesOfRuns([rngd, pro, r4090, mi, gaudi]).map((x) => [x.run.hw, x.identity])).toEqual([
      ['RNGD', { brand: true, shade: 1 }],
      ['RTX-PRO-6000', { brand: false, slot: 2, shade: 1 }],
      ['RTX-4090', { brand: false, slot: 2, shade: 2 }],
      ['MI300X', { brand: false, slot: 4, shade: 1 }],
      ['Gaudi3', { brand: false, slot: 4, shade: 2 }],
    ])
    // Another hardware's version number says nothing about this one's: the first in chart order takes the full colour.
    expect(seriesOfRuns([rngd, r4090, pro, gaudi, mi]).map((x) => [x.run.hw, x.identity.shade])).toEqual([
      ['RNGD', 1],
      ['RTX-4090', 1],
      ['RTX-PRO-6000', 2],
      ['Gaudi3', 1],
      ['MI300X', 2],
    ])
    // An older version of a hardware never takes the full colour from its newest.
    const older = fake('RTX-PRO-6000', 1, '0.11.0')
    expect(seriesOfRuns([older, r4090, pro]).map((x) => [x.id, x.identity.shade])).toEqual([
      [older.id, 2],
      [r4090.id, 1],
      [pro.id, 2],
    ])
  })
  it('the default pair: one run per hardware, both full, as slice 2 drew them', () => {
    expect(seriesOf(link('the default pair')).map((x) => x.identity)).toEqual([
      { brand: true, shade: 1 },
      { brand: false, slot: 2, shade: 1 },
    ])
  })
})

describe('colourNote: the line under the chart when lines share a colour (D39)', () => {
  it('none when every line has a colour of its own', () => {
    expect(colourNote(seriesOf(link('the default pair')))).toBeUndefined()
    expect(colourNote(seriesOfRuns([fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0')]))).toBeUndefined()
  })
  it('three RNGD runs of one version: names the two that share, as the chart names them', () => {
    const s = seriesOfRuns([fake('RNGD', 2, '2026.4.0'), fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0')])
    expect(colourNote(s)).toBe(
      'RNGD ×4 · 2026.4.0 and RNGD ×8 · 2026.4.0 are drawn in the same colour; the chart has two shades for each hardware. The read-out and Batches name each.',
    )
  })
  it('releases named by version (D38): the plan’s own sentence', () => {
    const s = seriesOfRuns(['2026.4.0', '2026.3.0', '2026.2.0'].map((v) => fake('RNGD', 4, v)), { names: 'version' })
    expect(colourNote(s)).toBe(
      '2026.3.0 and 2026.2.0 are drawn in the same colour; the chart has two shades for each hardware. The read-out and Batches name each.',
    )
  })
  it('two colours shared: each group named, the explanation once', () => {
    const s = seriesOfRuns([
      fake('RNGD', 2, '2026.4.0'),
      fake('RNGD', 4, '2026.4.0'),
      fake('RNGD', 8, '2026.4.0'),
      fake('H200', 1, '0.12.0'),
      fake('H200', 2, '0.12.0'),
      fake('H200', 8, '0.12.0'),
      fake('H200', 4, '0.11.0'),
    ])
    expect(colourNote(s)).toBe(
      'RNGD ×4 · 2026.4.0 and RNGD ×8 · 2026.4.0 are drawn in the same colour, as are H200 ×2 · 0.12.0, H200 ×8 · 0.12.0 and H200 ×4 · 0.11.0; the chart has two shades for each hardware. The read-out and Batches name each.',
    )
  })
})

describe('hardwareLabel: hardware named as written (D48)', () => {
  it('RNGD and RTX PRO 6000 as ever; any other hardware as the data has it, dashes as spaces', () => {
    expect(['RNGD', 'RTX-PRO-6000', 'RTX-4090', 'H100-80GB-HBM3', 'H200', 'MI300X'].map(hardwareLabel)).toEqual([
      'RNGD',
      'RTX PRO 6000',
      'RTX 4090',
      'H100 80GB HBM3',
      'H200',
      'MI300X',
    ])
  })
  it('an RTX 4090 is never called RTX PRO 6000, on the line, in the read-out or anywhere a run is named', () => {
    const [s] = seriesOfRuns([fake('RTX-4090', 1, '0.11.0')])
    expect([s?.name, s?.shortName]).toEqual(['RTX 4090 ×1 · 0.11.0', 'RTX 4090 ×1'])
  })
})

describe('distinctNames: the fewest parts that tell runs apart (D47, Codex 15)', () => {
  const names = (runs: RunSummary[], always?: Parameters<typeof distinctNames>[1]) => distinctNames(runs, always)
  it('runs of different hardware, count or layout: the short name alone', () => {
    expect(names([fake('RNGD', 4, '2026.4.0'), fake('RTX-PRO-6000', 2, '0.12.0'), fake('RNGD', 4, '2026.4.0', 'tp2-dp2')])).toEqual([
      'RNGD ×4',
      'RTX PRO 6000 ×2',
      'RNGD ×4 tp2-dp2',
    ])
  })
  it('the same hardware, count and layout on two versions: both gain the version, others do not (D47)', () => {
    expect(names([fake('RNGD', 4, '2026.4.0'), fake('RNGD', 4, '2026.3.0'), fake('RNGD', 8, '2026.4.0')])).toEqual([
      'RNGD ×4 · 2026.4.0',
      'RNGD ×4 · 2026.3.0',
      'RNGD ×8',
    ])
  })
  it('two measurements of one run (s3-picks): the measured day, not the version they share', () => {
    const newer = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const older = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(names([newer, older])).toEqual(['RNGD ×4 · measured 24 Nov 2026', 'RNGD ×4 · measured 10 Nov 2026'])
    // With the version always written (the chart's line names).
    expect(names([newer, older], ['version'])).toEqual(['RNGD ×4 · 2026.4.0 · measured 24 Nov 2026', 'RNGD ×4 · 2026.4.0 · measured 10 Nov 2026'])
  })
  it('two measurements on one day: the time of day, in UTC', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T15:30:00+00:00' })
    expect(names([a, b])).toEqual(['RNGD ×4 · measured 24 Nov 2026 03:00 UTC', 'RNGD ×4 · measured 24 Nov 2026 15:30 UTC'])
  })
  it('a plain run and a changed-option run of one layout and version (s3-picks): the option, shortened as the old list did', () => {
    const plain = fake('RNGD', 4, '2026.4.0', 'tp2-dp2')
    const opt = fake('RNGD', 4, '2026.4.0', 'tp2-dp2', { variant: 'max-num-seqs=64' })
    expect(names([plain, opt])).toEqual(['RNGD ×4 tp2-dp2', 'RNGD ×4 tp2-dp2 · max-num-seqs=64'])
    const img = fake('RNGD', 4, '2026.4.0', '', { variant: 'mm-processor-kwargs={"image": {"max_soft_tokens": 1024}}' })
    expect(names([fake('RNGD', 4, '2026.4.0'), img])[1]).toBe('RNGD ×4 · max_soft_tokens=1024')
  })
  it('the same version on two backends: the backend, written with the version', () => {
    const a = fake('RTX-PRO-6000', 2, '0.12.0')
    const b = fake('RTX-PRO-6000', 2, '0.12.0', '', { backend: 'sglang' })
    expect(names([a, b])).toEqual(['RTX PRO 6000 ×2 · vLLM', 'RTX PRO 6000 ×2 · sglang'])
    expect(names([a, b], ['version'])).toEqual(['RTX PRO 6000 ×2 · vLLM 0.12.0', 'RTX PRO 6000 ×2 · sglang 0.12.0'])
  })
  it('a version, then a date, only within the runs still alike', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    const c = fake('RNGD', 4, '2026.3.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(names([a, b, c])).toEqual(['RNGD ×4 · 2026.4.0 · measured 24 Nov 2026', 'RNGD ×4 · 2026.4.0 · measured 10 Nov 2026', 'RNGD ×4 · 2026.3.0'])
  })
  it('a run with no readable date beside one with a date: "no date recorded"', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: null })
    expect(names([a, b])).toEqual(['RNGD ×4 · measured 24 Nov 2026', 'RNGD ×4 · no date recorded'])
  })
  it('the chart’s line and read-out names use it: two measurements of one run are told apart on both', () => {
    const newer = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const older = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(seriesOfRuns([newer, older]).map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 · 2026.4.0 · measured 24 Nov 2026', 'RNGD ×4 · measured 24 Nov 2026'],
      ['RNGD ×4 · 2026.4.0 · measured 10 Nov 2026', 'RNGD ×4 · measured 10 Nov 2026'],
    ])
  })
})

describe('buildSeries: names', () => {
  it('names: "RNGD ×4 · 2026.4.0" on the line, "RNGD ×4" short; a layout run names its layout', () => {
    const s = seriesOf(link('the default pair'))
    expect(s.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 · 2026.4.0', 'RNGD ×4'],
      ['RTX PRO 6000 ×2 · 0.12.0', 'RTX PRO 6000 ×2'],
    ])
    const tp = seriesOfRuns([fake('RNGD', 4, '2026.4.0', 'tp2-dp2'), fake('L40S', 8, '0.12.0')])
    expect(tp.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 tp2-dp2 · 2026.4.0', 'RNGD ×4 tp2-dp2'],
      ['L40S ×8 · 0.12.0', 'L40S ×8'],
    ])
  })
  it('names: "version" names each line and its read-out by version alone (D38)', () => {
    const s = seriesOfRuns([fake('RNGD', 4, '2026.4.0'), fake('RNGD', 4, '2026.3.0b1')], { names: 'version' })
    expect(s.map((x) => [x.name, x.shortName])).toEqual([
      ['2026.4.0', '2026.4.0'],
      ['2026.3.0b1', '2026.3.0b1'],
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
    return { series, multiple, out: chartCallout(series, x, y, slo, multiple, { against: g }) }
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
  it('the arrow is drawn against the run named, not the first other line (D33; Codex 14)', () => {
    // RNGD and two GPUs, the run read against given second.
    const l = link('the default pair')
    const series = seriesOfRuns([fake('RNGD', 4, '2026.4.0'), fake('H100', 1, '0.12.0'), fake('RTX-PRO-6000', 2, '0.12.0')])
    const value: Multiple = { state: 'value', value: 1.5 }
    const out = chartCallout(series, 'tps_user', metric('tps_kw'), l.slo, value, { against: series[2]?.id })
    expect(out.callout).toEqual({ at: l.slo, against: series[2]?.id, ratio: { [l.slo]: 1.5 } })
  })
  it('no run read against, or one not drawn: no guide, no arrow, no number', () => {
    const l = link('the default pair')
    const series = seriesOf(l)
    const value: Multiple = { state: 'value', value: 1.5 }
    expect(chartCallout(series, 'tps_user', metric('tps_kw'), 20, value).callout).toBeUndefined()
    expect(chartCallout(series, 'tps_user', metric('tps_kw'), 20, value, { against: 'not-drawn' }).callout).toBeUndefined()
    expect(chartCallout(series, 'tps_user', metric('tps_kw'), 20, value, { against: series[0]?.id }).callout).toBeUndefined()
  })
})

describe('chartCallout: Across releases, the guide alone (D38, Codex 13)', () => {
  // The five releases at ×4 (2026.3.0b3 never reaches 20 tok/s per user), every line RNGD, named by version.
  const releases = (part: string, x: AxisId = 'tps_user') => {
    const l = releasesLink(part)
    return buildSeries(l.expected.runs.map((id) => ({ run: rrun(id), points: rpoints(id, '1024/1024') })), x, metric('tps_kw'), R_CTX, { names: 'version' })
  }
  it('X as TPS / User and a metric with a figure: the SLO as a guide, no run read against, no ratio anywhere', () => {
    for (const part of ['five releases', 'two releases, both measured', 'the count row picks ×8', 'one OK batch']) {
      const series = releases(part)
      for (const y of ['tps_kw', 'out', 'tpw'])
        expect(chartCallout(series, 'tps_user', metric(y), 20, { state: 'none' }, { guideOnly: true }), `${part} ${y}`).toEqual({ callout: { at: 20 }, hideRatio: true, better: 'higher' })
    }
  })
  it('a multiple handed in is never drawn: no `against`, no ratio, the read-out’s multiples hidden', () => {
    const series = releases('five releases')
    const out = chartCallout(series, 'tps_user', metric('tps_kw'), 20, { state: 'value', value: 1.5 }, { guideOnly: true, against: series[1]?.id })
    expect(out).toEqual({ callout: { at: 20 }, hideRatio: true, better: 'higher' })
  })
  it('X as Concurrency, a latency metric, Total TPS, or nothing drawn: no guide', () => {
    expect(chartCallout(releases('five releases', 'conc'), 'conc', metric('tps_kw'), 20, { state: 'none' }, { guideOnly: true }).callout).toBeUndefined()
    for (const y of ['ttft50', 'total']) expect(chartCallout(releases('five releases'), 'tps_user', metric(y), 20, { state: 'none' }, { guideOnly: true }).callout, y).toBeUndefined()
    expect(chartCallout([], 'tps_user', metric('tps_kw'), 20, { state: 'none' }, { guideOnly: true }).callout).toBeUndefined()
    for (const [x, y] of [['conc', 'tps_kw'], ['tps_user', 'ttft50']] as const)
      expect(chartCallout(releases('five releases', x), x, metric(y), 20, { state: 'none' }, { guideOnly: true }).hideRatio, `${x} ${y}`).toBe(true)
  })
})

describe('chartCallout: Pick runs… with no reference, no multiple anywhere (D42, question 6; task 7)', () => {
  // Three RNGD runs ticked (D42 lets the reference be an RNGD run), no reference: no guide, no arrow, and the read-out
  // shows no multiples either; the kit would otherwise give one for every other line against the first RNGD line.
  const three = (x: AxisId = 'tps_user') => {
    const l = releasesLink('five releases')
    return buildSeries(l.expected.runs.slice(0, 3).map((id) => ({ run: rrun(id), points: rpoints(id, '1024/1024') })), x, metric('tps_kw'), R_CTX)
  }
  it('no run read against: no callout, and the read-out’s multiples hidden', () => {
    expect(chartCallout(three(), 'tps_user', metric('tps_kw'), 20, { state: 'none' }, { hideRatioAlone: true })).toEqual({ callout: undefined, hideRatio: true, better: 'higher' })
  })
  it('with a run read against, as "vs RTX PRO 6000": the arrow against it and the read-out’s multiples', () => {
    const series = three()
    const out = chartCallout(series, 'tps_user', metric('tps_kw'), 20, { state: 'value', value: 1.5 }, { hideRatioAlone: true, against: series[2]?.id })
    expect(out).toEqual({ callout: { at: 20, against: series[2]?.id, ratio: { 20: 1.5 } }, hideRatio: false, better: 'higher' })
  })
})

describe('chartFacts: what the chart was given, for the comparison with the old page (D30, D51)', () => {
  it('each series’ run, brand and points as [batch, x, y], unrounded; the unrounded multiple; the view, lead and run read against', () => {
    const l = link('the default pair')
    const series = seriesOf(l)
    const shown = { view: 'vs' as const, lead: l.shown[0], against: l.shown[1] }
    const facts = chartFacts(series, { state: 'value', value: 1.5 }, chartCallout(series, 'tps_user', metric('tps_kw'), 20, { state: 'value', value: 1.5 }, { against: l.shown[1] }), shown)
    expect(facts.series.map((s) => s.run)).toEqual(l.shown)
    expect(facts.series.map((s) => [s.name, s.color, s.brand])).toEqual(series.map((s) => [s.name, swatchColor(s.identity), s.identity.brand]))
    expect(facts.series.map((s) => s.points)).toEqual(l.shown.map((id) => l.curves.find((c) => c.run === id)?.points))
    expect(facts.multiple).toBe(1.5)
    expect(facts.callout).toEqual({ at: 20, against: l.shown[1], ratio: { 20: 1.5 } })
    expect([facts.view, facts.lead, facts.against]).toEqual(['vs', l.shown[0], l.shown[1]])
    expect(chartFacts(series, { state: 'none' }, { callout: undefined, hideRatio: true, better: 'lower' }, { view: 'vs', lead: undefined, against: undefined }).multiple).toBeNull()
    expect(facts).not.toHaveProperty('changes')
  })
  it('Across releases: the two change figures, unrounded, null where there is none (D51)', () => {
    const series = seriesOf(link('the default pair'))
    const c = { callout: { at: 20 }, hideRatio: true, better: 'higher' as const }
    const shown = { view: 'releases' as const, lead: series[0]?.id, against: undefined }
    expect(chartFacts(series, { state: 'none' }, c, shown, { fromPrevious: 1.0089, sinceFirst: null }).changes).toEqual({ fromPrevious: 1.0089, sinceFirst: null })
  })
})
