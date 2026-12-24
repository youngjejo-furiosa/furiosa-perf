import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { CTX as R_CTX, releasesLink, rpoints, rrun } from '../explorer-releases.testing'
import { I_INDEX, IMAGE_LINKS, imageCtx, imageDrawn, imageLink, imageLoaded, imageScenario } from '../explorer-image.testing'
import { imageTokenMap, textOnlyRuns } from './image-text'
import { customMetric, readCustomY } from '../custom-y'
import { findMetric, scaleOf, type AxisId, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { formatNumber } from '../format'
import { multipleAtSlo, valueAt, type Multiple } from '../slo'
import {
  buildSeries,
  chartCallout,
  chartSaid,
  closed,
  chartFacts,
  colourNote,
  distinctNames,
  figureOnChart,
  hardwareLabel,
  lineNames,
  seriesIdentities,
  type SeriesIdentity,
  slotOf,
  swatchColor,
  toParetoSeries,
  subject,
  viewCallout,
  type ExplorerSeries,
} from './series'

const ctxOf = (l: OldLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) })
// A link's Y as the page reads it: the custom one from the link's formula (slice 4, task 7).
const metric = (id: string, settings: Record<string, string> = {}) => (id === 'custom' ? customMetric(readCustomY(settings)) : (findMetric(id) as MetricDef))
const shownOf = (l: OldLink, ids = l.shown) => ids.map((id) => ({ run: run(id), points: points(id, l.shape) }))
const seriesOf = (l: OldLink, y = metric(l.y, l.settings), x = l.x as AxisId) => buildSeries(shownOf(l), x, y, ctxOf(l))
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
  // Every (run, batch, x, y) plotted on every sample link: held by source.test.ts ("values") against the run files.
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
      'RNGD ×4, 2026.4.0, and RNGD ×8, 2026.4.0, are drawn in the same colour. The chart has two shades for each hardware. The read-out and Batches name each.',
    )
  })
  it('releases named by version (D38): the plan’s own sentence', () => {
    const s = seriesOfRuns(['2026.4.0', '2026.3.0', '2026.2.0'].map((v) => fake('RNGD', 4, v)), { names: 'version' })
    expect(colourNote(s)).toBe(
      '2026.3.0 and 2026.2.0 are drawn in the same colour. The chart has two shades for each hardware. The read-out and Batches name each.',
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
      'RNGD ×4, 2026.4.0, and RNGD ×8, 2026.4.0, are drawn in the same colour. So are H200 ×2, 0.12.0; H200 ×8, 0.12.0; and H200 ×4, 0.11.0. The chart has two shades for each hardware. The read-out and Batches name each.',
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
    expect([s?.name, s?.shortName]).toEqual(['RTX 4090 ×1, 0.11.0', 'RTX 4090 ×1'])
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
      'RNGD ×4, 2026.4.0',
      'RNGD ×4, 2026.3.0',
      'RNGD ×8',
    ])
  })
  it('two measurements of one run (s3-picks): the measured day, not the version they share', () => {
    const newer = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const older = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(names([newer, older])).toEqual(['RNGD ×4, measured 24 Nov 2026', 'RNGD ×4, measured 10 Nov 2026'])
    // With the version always written (the chart's line names).
    expect(names([newer, older], ['version'])).toEqual(['RNGD ×4, 2026.4.0, measured 24 Nov 2026', 'RNGD ×4, 2026.4.0, measured 10 Nov 2026'])
  })
  it('two measurements on one day: the time of day, in UTC', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T15:30:00+00:00' })
    expect(names([a, b])).toEqual(['RNGD ×4, measured 24 Nov 2026 03:00 UTC', 'RNGD ×4, measured 24 Nov 2026 15:30 UTC'])
  })
  it('a plain run and a changed-option run of one layout and version (s3-picks): the option, shortened as the old list did', () => {
    const plain = fake('RNGD', 4, '2026.4.0', 'tp2-dp2')
    const opt = fake('RNGD', 4, '2026.4.0', 'tp2-dp2', { variant: 'max-num-seqs=64' })
    expect(names([plain, opt])).toEqual(['RNGD ×4 tp2-dp2', 'RNGD ×4 tp2-dp2, max-num-seqs=64'])
    const img = fake('RNGD', 4, '2026.4.0', '', { variant: 'mm-processor-kwargs={"image": {"max_soft_tokens": 1024}}' })
    expect(names([fake('RNGD', 4, '2026.4.0'), img])[1]).toBe('RNGD ×4, max_soft_tokens=1024')
  })
  it('the same version on two backends: the backend, written with the version', () => {
    const a = fake('RTX-PRO-6000', 2, '0.12.0')
    const b = fake('RTX-PRO-6000', 2, '0.12.0', '', { backend: 'sglang' })
    expect(names([a, b])).toEqual(['RTX PRO 6000 ×2, vLLM', 'RTX PRO 6000 ×2, sglang'])
    expect(names([a, b], ['version'])).toEqual(['RTX PRO 6000 ×2, vLLM 0.12.0', 'RTX PRO 6000 ×2, sglang 0.12.0'])
  })
  it('a version, then a date, only within the runs still alike', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    const c = fake('RNGD', 4, '2026.3.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(names([a, b, c])).toEqual(['RNGD ×4, 2026.4.0, measured 24 Nov 2026', 'RNGD ×4, 2026.4.0, measured 10 Nov 2026', 'RNGD ×4, 2026.3.0'])
  })
  it('a run with no readable date beside one with a date: "no date recorded"', () => {
    const a = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const b = fake('RNGD', 4, '2026.4.0', '', { date: null })
    expect(names([a, b])).toEqual(['RNGD ×4, measured 24 Nov 2026', 'RNGD ×4, no date recorded'])
  })
  it('the chart’s line and read-out names use it: two measurements of one run are told apart on both', () => {
    const newer = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-24T03:00:00+00:00' })
    const older = fake('RNGD', 4, '2026.4.0', '', { date: '2026-11-10T03:00:00+00:00' })
    expect(seriesOfRuns([newer, older]).map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4, 2026.4.0, measured 24 Nov 2026', 'RNGD ×4, measured 24 Nov 2026'],
      ['RNGD ×4, 2026.4.0, measured 10 Nov 2026', 'RNGD ×4, measured 10 Nov 2026'],
    ])
  })
})

describe('buildSeries: names', () => {
  // The writing rule (separator.ts): a name is its facts with commas, on every page.
  it('a name is its facts with commas, and the shared-colour sentence one sentence for each colour', () => {
    const runs = [fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0'), fake('RNGD', 8, '2026.3.0'), fake('RNGD', 2, '2026.4.0')]
    const names = lineNames(runs, 'run')
    expect(names).toEqual(['RNGD ×4, 2026.4.0', 'RNGD ×8, 2026.4.0', 'RNGD ×8, 2026.3.0', 'RNGD ×2, 2026.4.0'])
    expect(distinctNames(runs, [])).toEqual(['RNGD ×4', 'RNGD ×8, 2026.4.0', 'RNGD ×8, 2026.3.0', 'RNGD ×2'])
    const identities = seriesIdentities(runs)
    expect(colourNote(runs.map((_, i) => ({ name: names[i] as string, identity: identities[i] as SeriesIdentity })), 'no-batches')).toBe(
      'RNGD ×8, 2026.4.0; RNGD ×8, 2026.3.0; and RNGD ×2, 2026.4.0, are drawn in the same colour. The chart has two shades for each hardware. The read-out names each line.',
    )
  })
  it('names: "RNGD ×4, 2026.4.0" on the line, "RNGD ×4" short; a layout run names its layout', () => {
    const s = seriesOf(link('the default pair'))
    expect(s.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4, 2026.4.0', 'RNGD ×4'],
      ['RTX PRO 6000 ×2, 0.12.0', 'RTX PRO 6000 ×2'],
    ])
    const tp = seriesOfRuns([fake('RNGD', 4, '2026.4.0', 'tp2-dp2'), fake('L40S', 8, '0.12.0')])
    expect(tp.map((x) => [x.name, x.shortName])).toEqual([
      ['RNGD ×4 tp2-dp2, 2026.4.0', 'RNGD ×4 tp2-dp2'],
      ['L40S ×8, 0.12.0', 'L40S ×8'],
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
    expect(r).toMatchObject({ brand: true, shade: 1, name: 'RNGD ×4, 2026.4.0', shortName: 'RNGD ×4' })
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

describe('names in sentences (the writing rule, separator.ts)', () => {
  it('closed: a name that holds a comma is closed by one', () => {
    expect([closed('RNGD ×4'), closed('RNGD ×4, 2026.4.0')]).toEqual(['RNGD ×4', 'RNGD ×4, 2026.4.0,'])
  })
  it('subject: two names each closed; of three, the last alone, and a plain list of three not at all', () => {
    expect(subject(['RNGD ×4', 'H200 ×1'])).toBe('RNGD ×4 and H200 ×1')
    expect(subject(['RNGD ×4, 2026.4.0', 'H200 ×1'])).toBe('RNGD ×4, 2026.4.0, and H200 ×1')
    expect(subject(['RNGD ×2', 'RNGD ×4', 'RNGD ×8'])).toBe('RNGD ×2, RNGD ×4 and RNGD ×8')
    expect(subject(['RNGD ×2, 2026.4.0', 'RNGD ×4', 'RNGD ×8, 2026.4.0'])).toBe('RNGD ×2, 2026.4.0; RNGD ×4; and RNGD ×8, 2026.4.0,')
  })
})

describe('chartSaid: the chart’s name for a screen reader, where the kit would run names together', () => {
  const o = { x: 'TPS / User', y: 'TPS per kW', slo: 20, yScale: 'linear' as const, onChart: false }
  const none = { callout: { at: 20 }, hideRatio: true, better: 'higher' as const }
  it('names that hold commas: ";" between two lines, then the batches; on a log scale, said', () => {
    const s = seriesOfRuns([fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0')]).map((x) => ({ ...x, curve: [{ x: 1, y: 2, conc: 1 }, { x: 2, y: 1, conc: 64 }] }))
    expect(chartSaid(s, none, o)).toBe('TPS per kW by TPS / User. Lines: RNGD ×4, 2026.4.0; RNGD ×8, 2026.4.0. Points are Batch b1 to b64.')
    expect(chartSaid(s, none, { ...o, yScale: 'log' })).toContain('TPS per kW is on a log scale. Lines: ')
    // The multiple the chart shows, by the short names.
    const other = { ...s[1]!, identity: { brand: false, shade: 1 } as (typeof s)[number]['identity'], shortName: 'H200 ×1, 0.12.0' }
    expect(chartSaid([s[0]!, other], { ...none, callout: { at: 20, against: other.id, ratio: { 20: 2.04 } }, hideRatio: false }, { ...o, onChart: true })).toMatch(
      / RNGD ×4 over H200 ×1, 0\.12\.0: 2\.0×\.$/,
    )
  })
  // The kit writes "RNGD ×4 2,708, RTX PRO 6000 ×2 1,376": a name's count runs into its value.
  it('at the SLO, each line’s value after ":"; with a multiple on the chart, its two lines; with the guide alone, every line', () => {
    const l = link('the default pair')
    const s = seriesOf(l)
    const at = (k: number) => formatNumber(valueAt(s[k]!.curve, 20) as number)
    const pair = chartSaid(s, { ...none, callout: { at: 20, against: s[1]!.id, ratio: { 20: 2.04 } }, hideRatio: false }, { ...o, onChart: true })
    expect(pair).toBe(
      `TPS per kW by TPS / User. Lines: RNGD ×4, 2026.4.0; RTX PRO 6000 ×2, 0.12.0. Points are Batch b1 to b256. At 20 TPS per user: RNGD ×4: ${at(0)}; RTX PRO 6000 ×2: ${at(1)}. RNGD ×4 over RTX PRO 6000 ×2: 2.0×.`,
    )
    const short = { ...s[1]!, curve: s[1]!.curve.filter((p) => p.x > 20) }
    expect(chartSaid([s[0]!, short], none, o)).toMatch(new RegExp(` At 20 TPS per user: RNGD ×4: ${at(0)}; RTX PRO 6000 ×2: not measured\\.$`))
    // No guide on the chart, or none a curve reaches: nothing at the SLO.
    expect(chartSaid(s, { ...none, callout: undefined }, o)).toMatch(/ to b256\.$/)
    expect(chartSaid(s, { ...none, callout: { at: 500 } }, { ...o, slo: 500 })).toMatch(/ to b256\.$/)
  })
  it('undefined with nothing drawn: the kit then names no line, and says why', () => {
    const s = seriesOf(link('the default pair'))
    expect(chartSaid([], none, o)).toBeUndefined()
    expect(chartSaid(s.map((x) => ({ ...x, curve: [] })), none, o)).toBeUndefined()
    expect(chartSaid(s.map((x) => ({ ...x, curve: x.curve.map((p) => ({ ...p, y: 0 })) })), none, { ...o, yScale: 'log' })).toBeUndefined()
  })
  // 4 − n is zero for RNGD ×4: on a log scale its curve is not drawn, on a linear one it is.
  it('only the lines drawn, and the batches of the points drawn: a log scale leaves out zero and less', () => {
    const at = (y: number, conc: number) => ({ x: conc, y, conc })
    const [a, b, c] = seriesOfRuns([fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0'), fake('H200', 1, '0.12.0')]) as [ExplorerSeries, ExplorerSeries, ExplorerSeries]
    const s = [{ ...a, curve: [at(0, 1), at(0, 512)] }, { ...b, curve: [at(-1, 2), at(3, 4), at(2, 64)] }, { ...c, curve: [at(3, 8), at(Infinity, 256)] }]
    const log = { ...o, yScale: 'log' as const }
    const none = { callout: undefined, hideRatio: true, better: 'higher' as const }
    expect(chartSaid(s, none, log)).toBe('TPS per kW by TPS / User. TPS per kW is on a log scale. Lines: RNGD ×8, 2026.4.0; H200 ×1, 0.12.0. Points are Batch b4 to b64. 4 points not shown: not a finite number, or zero or less on a log axis.')
    expect(chartSaid(s, none, o)).toBe('TPS per kW by TPS / User. Lines: RNGD ×4, 2026.4.0; RNGD ×8, 2026.4.0; H200 ×1, 0.12.0. Points are Batch b1 to b512. 1 point not shown: not a finite number.')
    // One line left, and none: the kit's words would name every run.
    expect(chartSaid(s.slice(0, 2), none, log)).toBe('TPS per kW by TPS / User. TPS per kW is on a log scale. Line: RNGD ×8, 2026.4.0. Points are Batch b4 to b64. 3 points not shown: not a finite number, or zero or less on a log axis.')
  })
})

describe('chartCallout: the SLO guide, the arrow and its number, and the read-out’s multiples (D22, Codex 18, 19)', () => {
  const at = (l: OldLink, y = metric(l.y, l.settings), x = l.x as AxisId, slo = l.slo) => {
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

describe('chartCallout: the SLO guide while the rack chart is on (D59; Codex 8)', () => {
  // The old page drew the SLO on TPS / User whenever the rack chart was on, also where no multiple read it
  // (explorer.js:361-362, :376). The kit draws a guide only where a curve reaches the SLO; where none does, there is no
  // guide, and the rack column's heading names the SLO (an accepted difference, Codex 8).
  const l = link('the default pair')
  it('a metric with no multiple, on TPS / User: the guide alone, the read-out’s multiples still hidden', () => {
    for (const y of ['ttft50', 'total', 'power']) {
      const series = seriesOf(l, metric(y))
      expect(chartCallout(series, 'tps_user', metric(y), 20, { state: 'none' }, { against: series[1]?.id, rack: true }), y).toEqual({
        callout: { at: 20 },
        hideRatio: true,
        better: y === 'total' ? 'higher' : 'lower',
      })
    }
  })
  it('no run read against (Pick runs… with no reference), or one run: the guide alone', () => {
    const series = seriesOf(l)
    expect(chartCallout(series, 'tps_user', metric('tps_kw'), 20, { state: 'none' }, { hideRatioAlone: true, rack: true })).toEqual({ callout: { at: 20 }, hideRatio: true, better: 'higher' })
    expect(chartCallout(series.slice(0, 1), 'tps_user', metric('tps_kw'), 20, { state: 'none' }, { rack: true }).callout).toEqual({ at: 20 })
  })
  it('Across releases on a metric with no figure: the guide', () => {
    const series = seriesOf(l, metric('ttft50'))
    expect(chartCallout(series, 'tps_user', metric('ttft50'), 20, { state: 'none' }, { guideOnly: true, rack: true }).callout).toEqual({ at: 20 })
  })
  it('a multiple: the arrow and its number as without the rack chart', () => {
    const series = seriesOf(l)
    const value: Multiple = { state: 'value', value: 1.5 }
    const opts = { against: series[1]?.id } as const
    expect(chartCallout(series, 'tps_user', metric('tps_kw'), 20, value, { ...opts, rack: true })).toEqual(chartCallout(series, 'tps_user', metric('tps_kw'), 20, value, opts))
  })
  it('X as Concurrency, or nothing drawn: no guide (the SLO is a speed per user)', () => {
    const series = seriesOf(l, metric('tps_kw'), 'conc')
    expect(chartCallout(series, 'conc', metric('tps_kw'), 20, { state: 'none' }, { against: series[1]?.id, rack: true }).callout).toBeUndefined()
    expect(chartCallout([], 'tps_user', metric('tps_kw'), 20, { state: 'none' }, { rack: true }).callout).toBeUndefined()
  })
  it('the rack chart off: as before, no guide on a latency', () => {
    const series = seriesOf(l, metric('ttft50'))
    expect(chartCallout(series, 'tps_user', metric('ttft50'), 20, { state: 'none' }, { against: series[1]?.id }).callout).toBeUndefined()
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
  it('the Y scale and the scale the chart is drawn at (D80); linear and as measured where none is given', () => {
    const series = seriesOf(link('the default pair'))
    const c = { callout: undefined, hideRatio: true, better: 'higher' as const }
    const shown = { view: 'vs' as const, lead: undefined, against: undefined }
    expect(chartFacts(series, { state: 'none' }, c, shown, undefined, { yScale: 'log', scale: '8card' })).toMatchObject({ yScale: 'log', scale: '8card' })
    expect(chartFacts(series, { state: 'none' }, c, shown)).toMatchObject({ yScale: 'linear', scale: 'measured' })
    // The points are the same on either axis (D57).
    expect(chartFacts(series, { state: 'none' }, c, shown, undefined, { yScale: 'log', scale: 'measured' }).series).toEqual(chartFacts(series, { state: 'none' }, c, shown).series)
  })
  it('Across releases: the two change figures, unrounded, null where there is none (D51)', () => {
    const series = seriesOf(link('the default pair'))
    const c = { callout: { at: 20 }, hideRatio: true, better: 'higher' as const }
    const shown = { view: 'releases' as const, lead: series[0]?.id, against: undefined }
    expect(chartFacts(series, { state: 'none' }, c, shown, { fromPrevious: 1.0089, sinceFirst: null }).changes).toEqual({ fromPrevious: 1.0089, sinceFirst: null })
  })
})

// Slice 4, task 8 (D69): the text-only lines on Image + text, from task 1's old facts (explorer-image.sample.json).
describe('buildSeries with the text-only lines (D69)', () => {
  const imageSeries = (part: string, names: 'run' | 'version' = 'run') => {
    const l = imageLink(part)
    const s = imageScenario(l.settings)
    const drawn = imageDrawn(l)
    const textOnly = textOnlyRuns(I_INDEX, s, drawn, imageLoaded())
    return { l, textOnly, series: buildSeries(drawn, 'tps_user', metric(l.y), imageCtx(l.settings), { names, textOnly }) }
  }

  it('one more line per text-only run, after every run drawn, in its run\'s order, keyed by the run it belongs to', () => {
    const { l, series } = imageSeries("s4-image's default")
    expect(ids(series)).toEqual([...l.shown, ...l.shown.map((id) => `text-only:${id}`)])
    expect(series.slice(2).map((x) => x.textOnly?.of)).toEqual(l.shown)
    expect(series.slice(0, 2).every((x) => x.textOnly === undefined)).toBe(true)
    // The line is drawn from the Text run's file: its run is the Text run.
    expect(series.slice(2).map((x) => x.run.id)).toEqual(l.textOnly.map((t) => t.textRun))
  })

  it('in the second shade of its run\'s colour (the kit has no dash: K2), never the first brand line the kit measures from', () => {
    const { series } = imageSeries("s4-image's default")
    expect(series.map((x) => x.identity)).toEqual([
      { brand: true, shade: 1 },
      { brand: false, slot: 2, shade: 1 },
      { brand: true, shade: 2 },
      { brand: false, slot: 2, shade: 2 },
    ])
    for (const part of ["s4-image's default", 'every release ticked', 'max_soft_tokens=1120', "gemma's plain run and its max_soft_tokens=560 run"]) {
      const { l, series: s } = imageSeries(part)
      // The kit puts brand series first and reads the arrow from its first one (Codex 2): that is the lead's run.
      const firstBrand = toParetoSeries(s).find((x) => x.brand)
      expect(firstBrand?.id, part).toBe(l.lead)
      expect(s.filter((x) => x.textOnly).every((x) => x.identity.shade === 2), part).toBe(true)
    }
  })

  it('named after its run: "RNGD ×4, 2026.4.0, text only 1024/1024 ≈ 768 text + 280 image"; ", text only" in the read-out', () => {
    const { series } = imageSeries("s4-image's default")
    expect(series.map((x) => x.name)).toEqual([
      'RNGD ×4, 2026.4.0',
      'RTX PRO 6000 ×4, 0.12.0',
      'RNGD ×4, 2026.4.0, text only 1024/1024 ≈ 768 text + 280 image',
      'RTX PRO 6000 ×4, 0.12.0, text only 1024/1024 ≈ 768 text + 276 image',
    ])
    expect(series.map((x) => x.shortName)).toEqual(['RNGD ×4', 'RTX PRO 6000 ×4', 'RNGD ×4, text only', 'RTX PRO 6000 ×4, text only'])
    // Across releases names lines by version (D38), the text-only lines too.
    expect(imageSeries('every release ticked', 'version').series.map((x) => x.name).slice(3)).toEqual([
      '2026.4.0, text only 1024/1024 ≈ 768 text + 280 image',
      '2026.3.0, text only 1024/1024 ≈ 768 text + 280 image',
      '2026.2.0, text only 1024/1024 ≈ 768 text + 280 image',
    ])
  })

  it('two image runs that share one Text run: two lines, two IDs, each named after its own run (Codex 2)', () => {
    for (const part of ["gemma's plain run and its max_soft_tokens=560 run", 'max_soft_tokens=1120']) {
      const { l, series } = imageSeries(part)
      expect(new Set(ids(series)).size, part).toBe(series.length)
      const lines = series.filter((x) => x.textOnly)
      expect(lines.map((x) => x.textOnly?.of)).toEqual(l.textOnly.map((t) => t.of))
      expect(lines[0]?.run.id).toBe(lines[1]?.run.id)
      expect(lines[0]?.name).not.toBe(lines[1]?.name)
    }
    expect(imageSeries('max_soft_tokens=1120').series.filter((x) => x.textOnly).map((x) => x.name)).toEqual([
      'RNGD ×4, 2026.4.0, text only 1024/1024 ≈ 768 text + 280 image',
      'RNGD ×4, 2026.4.0, max_soft_tokens=1120, text only 2048/1024 ≈ 768 text + 1120 image',
      'RTX PRO 6000 ×4, 0.12.0, text only 1024/1024 ≈ 768 text + 276 image',
    ])
  })

  it('each text-only line plots the old chart\'s points; the runs\' own lines are as without them', () => {
    const { l, series } = imageSeries('the larger image (1024²)')
    for (const t of l.textOnly) {
      const line = series.find((x) => x.textOnly?.of === t.of)
      expect(line?.curve.map((p) => [t.textRun, p.conc, p.x, p.y])).toEqual(t.points)
    }
    const plain = buildSeries(imageDrawn(l), 'tps_user', metric(l.y), imageCtx(l.settings))
    expect(series.slice(0, plain.length)).toEqual(plain)
  })

  it('a text-only line whose run is not drawn is not drawn', () => {
    const l = imageLink("s4-image's default")
    const textOnly = textOnlyRuns(I_INDEX, imageScenario(l.settings), imageDrawn(l), imageLoaded())
    const onlyRtx = imageDrawn(l).slice(1)
    expect(ids(buildSeries(onlyRtx, 'tps_user', metric(l.y), imageCtx(l.settings), { textOnly }))).toEqual([l.shown[1], `text-only:${l.shown[1]}`])
  })

  it('the arrow and its number: read from the lead against the run read against, with the text-only lines drawn', () => {
    const { l, series } = imageSeries("s4-image's default")
    const c = chartCallout(series, 'tps_user', metric(l.y), 20, { state: 'value', value: 1.9 }, { against: l.against ?? undefined })
    expect(c.callout).toEqual({ at: 20, against: l.against, ratio: { 20: 1.9 } })
  })

  // D80 (slice 4 task 9): the chart's blob carries each text-only line (its run, its Text run, the shape, whether the
  // match is exact) and each run's image tokens, against task 1's old facts on every Image + text link.
  it('chartFacts: each text-only line\'s run, Text run, shape, target and "exact"; each run\'s image tokens (D80)', () => {
    let lines = 0
    for (const l of IMAGE_LINKS) {
      const s = imageScenario(l.settings)
      const drawn = imageDrawn(l)
      const textOnly = textOnlyRuns(I_INDEX, s, drawn, imageLoaded())
      const series = buildSeries(drawn, 'tps_user', metric(l.y), imageCtx(l.settings), { textOnly })
      const c = { callout: undefined, hideRatio: true, better: 'higher' as const }
      const facts = chartFacts(series, { state: 'none' }, c, { view: 'vs', lead: undefined, against: undefined }, undefined, {
        yScale: 'linear', scale: 'measured', imageTokens: imageTokenMap(s, drawn),
      })
      const marked = facts.series.filter((x) => x.textOnly)
      expect(marked.map((x) => x.textOnly), l.name).toEqual(
        l.textOnly.filter((t) => t.points.length).map((t) => ({ of: t.of, textRun: t.textRun, shape: t.shape, target: t.target, exact: t.exact })),
      )
      expect(marked.map((x) => x.run), l.name).toEqual(marked.map((x) => `text-only:${x.textOnly?.of}`))
      expect(facts.series.filter((x) => !x.textOnly).map((x) => x.run), l.name).toEqual(drawn.map((d) => d.run.id))
      const want = Object.fromEntries(l.imageTokens.filter((t) => t.value !== null && l.shown.includes(t.run)).map((t) => [t.run, t.value]))
      expect(facts.imageTokens, l.name).toEqual(want)
      lines += marked.length
    }
    expect(lines).toBeGreaterThan(10)
    // On Text there is no text-only line and no image token: neither key.
    const text = chartFacts(seriesOf(link('the default pair')), { state: 'none' }, { callout: undefined, hideRatio: true, better: 'higher' }, { view: 'vs', lead: undefined, against: undefined })
    expect(text.series.every((x) => !('textOnly' in x))).toBe(true)
    expect(text).not.toHaveProperty('imageTokens')
  })

  it('colourNote names a text-only line that shares a colour; Batches names the runs only', () => {
    // Every release ticked: the older two releases and all three text-only lines are RNGD's second shade.
    const { series } = imageSeries('every release ticked', 'version')
    expect(colourNote(series)).toBe(
      '2026.3.0; 2026.2.0; 2026.4.0, text only 1024/1024 ≈ 768 text + 280 image; 2026.3.0, text only 1024/1024 ≈ 768 text + 280 image; and 2026.2.0, text only 1024/1024 ≈ 768 text + 280 image, are drawn in the same colour. The chart has two shades for each hardware. The read-out names each line, and Batches each run.',
    )
    // The default pair with its two text-only lines: four colours, none shared.
    expect(colourNote(imageSeries("s4-image's default").series)).toBeUndefined()
  })
  // Task 13's polish (task 11's note): an exported file holds neither the read-out nor Batches, so its sentence stops
  // at the shades.
  it('in a file: the same sentence without what the page names each by', () => {
    const { series } = imageSeries('every release ticked', 'version')
    const file = colourNote(series, 'file')
    expect(file).toBe((colourNote(series) as string).replace(' The read-out names each line, and Batches each run.', ''))
    expect(file).toMatch(/\. The chart has two shades for each hardware\.$/)
    const runs = seriesOfRuns([fake('RNGD', 2, '2026.4.0'), fake('RNGD', 4, '2026.4.0'), fake('RNGD', 8, '2026.4.0')])
    expect(colourNote(runs, 'file')).toBe('RNGD ×4, 2026.4.0, and RNGD ×8, 2026.4.0, are drawn in the same colour. The chart has two shades for each hardware.')
    expect(colourNote(seriesOf(link('the default pair')), 'file')).toBeUndefined()
  })
})

// B2 task 7 (L11; the plan's Codex review #6): the caption writes the multiple's figure exactly when the chart shows no
// number. The chart's callout for a view is the one function ChartPanel and the page both read, and the number shows
// wherever the kit is handed a run to read against with the portal's ratio and the ratio is not hidden. Whether the kit
// draws the arrow does not count: at SLO 76 and 81.4 it leaves the arrow out and keeps the number
// (chart-panel.test.tsx checks this rule against the kit's own drawing).
describe('viewCallout and figureOnChart: whether the chart shows the multiple’s number (B2 L11)', () => {
  // The callout, the SLO and what is drawn (the series and the Y scale), as figureOnChart takes them.
  const shownAt = (l: OldLink, view: 'vs' | 'runs' | 'releases', o: { x?: AxisId; y?: string; settings?: Record<string, string>; yScale?: 'linear' | 'log'; slo?: number; rack?: boolean; against?: string | null } = {}) => {
    const x = o.x ?? (l.x as AxisId)
    const y = metric(o.y ?? l.y, o.settings ?? l.settings)
    const slo = o.slo ?? l.slo
    const series = buildSeries(shownOf(l), x, y, ctxOf(l))
    const [r, g] = l.shown
    const multiple: Multiple = r && g ? multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], y, slo, ctxOf(l)) : { state: 'none' }
    const against = o.against === null ? undefined : (o.against ?? g)
    return [viewCallout(series, x, y, slo, multiple, { view, against }, o.rack ?? false), slo, { series, yScale: o.yScale ?? 'linear' }] as const
  }
  it('the view’s callout is chartCallout with the view’s options: guide only on Across releases, no ratio alone on Pick runs…', () => {
    const l = link('the default pair')
    const series = seriesOf(l)
    const m: Multiple = { state: 'value', value: 2 }
    const g = l.shown[1]
    expect(viewCallout(series, 'tps_user', metric('tps_kw'), 20, m, { view: 'vs', against: g }, false)).toEqual(chartCallout(series, 'tps_user', metric('tps_kw'), 20, m, { against: g, guideOnly: false, hideRatioAlone: false, rack: false }))
    expect(viewCallout(series, 'tps_user', metric('tps_kw'), 20, m, { view: 'releases', against: undefined }, false)).toEqual(chartCallout(series, 'tps_user', metric('tps_kw'), 20, m, { guideOnly: true, hideRatioAlone: false, rack: false }))
    expect(viewCallout(series, 'tps_user', metric('tps_kw'), 20, m, { view: 'runs', against: undefined }, true)).toEqual(chartCallout(series, 'tps_user', metric('tps_kw'), 20, m, { guideOnly: false, hideRatioAlone: true, rack: true }))
  })
  it('the number shows on the default pair, at SLO 76 and 81.4 (no arrow there, the number kept), with the rack chart on, and on Pick runs… with a reference', () => {
    const l = link('the default pair')
    for (const o of [{}, { slo: 76 }, { rack: true }]) expect(figureOnChart(...shownAt(l, 'vs', o)), JSON.stringify(o)).toBe(true)
    expect(figureOnChart(...shownAt(link('SLO 81.4'), 'vs'))).toBe(true)
    expect(figureOnChart(...shownAt(l, 'runs'))).toBe(true)
  })
  it('no number: X as Concurrency, a latency metric, a side not measured, Across releases, Pick runs… with no reference, one run', () => {
    const l = link('the default pair')
    expect(figureOnChart(...shownAt(l, 'vs', { x: 'conc' }))).toBe(false)
    expect(figureOnChart(...shownAt(link('X as concurrency'), 'vs'))).toBe(false)
    expect(figureOnChart(...shownAt(l, 'vs', { y: 'ttft50' }))).toBe(false)
    expect(figureOnChart(...shownAt(link('exactly at the SLO'), 'vs'))).toBe(false)
    expect(figureOnChart(...shownAt(l, 'releases', { against: null }))).toBe(false)
    expect(figureOnChart(...shownAt(l, 'runs', { against: null }))).toBe(false)
    expect(figureOnChart(...shownAt(link('a model with no RTX PRO 6000 run'), 'vs'))).toBe(false)
    expect(figureOnChart(...shownAt(l, 'vs', { slo: 500 }))).toBe(false)
  })
  it('a hidden ratio, or a callout with no ratio, shows no number', () => {
    const [, , drawn] = shownAt(link('the default pair'), 'vs')
    const b = link('the default pair').shown[1] as string
    expect(figureOnChart({ callout: { at: 20, against: b, ratio: { 20: 2 } }, hideRatio: true, better: 'higher' }, 20, drawn)).toBe(false)
    expect(figureOnChart({ callout: { at: 20, against: b }, hideRatio: false, better: 'higher' }, 20, drawn)).toBe(false)
    expect(figureOnChart({ callout: { at: 20 }, hideRatio: false, better: 'higher' }, 20, drawn)).toBe(false)
    expect(figureOnChart({ callout: undefined, hideRatio: false, better: 'higher' }, 20, drawn)).toBe(false)
    expect(figureOnChart({ callout: { at: 20, against: b, ratio: { 20: 2 } }, hideRatio: false, better: 'higher' }, 20, drawn)).toBe(true)
  })
  // B2 task 9 (Codex code review #1): on a log axis the kit leaves off every value of zero or less, and draws the
  // number only where the brand curve and the one it is read against still reach the SLO. A custom Y of 4 − n is 0
  // for RNGD ×4: the portal has a ratio (0.0×) to hand, the kit draws no number, so the caption must keep it.
  it('no number on a log axis where a curve keeps no value above zero at the SLO; the same Y on a linear axis shows it', () => {
    const l = link('the default pair')
    const zero = { y: 'custom', settings: { y: 'custom', fy: '4-n' } }
    expect(figureOnChart(...shownAt(l, 'vs', { ...zero, yScale: 'log' }))).toBe(false)
    expect(figureOnChart(...shownAt(l, 'vs', zero))).toBe(true)
    // Every value above zero: the log axis keeps the number.
    expect(figureOnChart(...shownAt(l, 'vs', { y: 'custom', settings: { y: 'custom', fy: '5-n' }, yScale: 'log' }))).toBe(true)
    expect(figureOnChart(...shownAt(l, 'vs', { yScale: 'log' }))).toBe(true)
  })
})
