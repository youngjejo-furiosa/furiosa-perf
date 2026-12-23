import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { INDEX, link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { findMetric, scaleOf, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { multipleAtSlo, type Multiple } from '../slo'
import { CTX as R_CTX, oldValue, R_INDEX, R_LINKS, R_LOADED, releasesLink, resolveReleases, settingsOf, type ReleasesLink } from '../explorer-releases.testing'
import { basisText, buildBasis, measuredDay, type Basis, type BasisCompare, type BasisInput, type BasisPart } from './basis'
import { changeText } from './releases'
import { shownChanges, shownMultiple, shownPoints } from './shown'
import { P_LINKS, P_LOADED, picksLink } from '../explorer-picks.testing'
import { customMetric, parameterRows, readCustomY } from '../custom-y'
import { I_INDEX, IMAGE_LINKS, imageCtx, imageDrawn, imageLink, imageScenario, type ImageLink } from '../explorer-image.testing'
import { imageTokenMap } from './image-text'

// The three basis lines over the chart (D25, plan task 8). Expected figures come from the samples and the old page's
// facts (Codex 8: the default pair reads 2.0×, derived from the runs, not the plan's example).

const metric = (id: string) => findMetric(id) as MetricDef
// A link's Y as the page reads it: its custom formula on a custom link (slice 4, task 6).
const metricOf = (l: OldLink) => (l.y === 'custom' ? customMetric(readCustomY(l.settings)) : metric(l.y))
// The scale as the page reads it (D56): per 8-card server only on a total, and only when the address asks.
const ctxOf = (settings: Record<string, string> = {}): MetricContext => ({ serverPower: serverPower(settings), scale: scaleOf(settings.y ?? 'tps_kw', settings.scale) })
const multipleOf = (l: OldLink, y = metricOf(l), slo = l.slo, ctx = ctxOf(l.settings)): Multiple => {
  const [r, g] = l.shown as [string, string]
  return multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], y, slo, ctx)
}
// The basis of an old link's pair, read as the page reads it: the link's model, shape, Y, SLO and server power; the
// comparison as "vs RTX PRO 6000" hands it (D33): its multiple, the sides with no run, the counts swapped.
type VsCompare = Extract<BasisCompare, { view: 'vs' }>
type Over = Partial<Omit<BasisInput, 'compare'>> & Partial<Omit<VsCompare, 'view'>>
const inputOf = (l: OldLink, o: Over = {}): BasisInput => {
  const { absent = [], multiple, asked, ...rest } = o
  return {
    model: l.model,
    task: 'text',
    shape: l.shape,
    y: metricOf(l),
    slo: l.slo,
    runs: l.shown.map(run),
    compare: {
      view: 'vs',
      multiple: 'multiple' in o ? multiple : l.shown.length === 2 ? multipleOf(l) : undefined,
      absent,
      ...(asked === undefined ? {} : { asked }),
    },
    generated: INDEX.generated,
    ctx: ctxOf(l.settings),
    ...rest,
  }
}
const fake = (hw: string, n: number, ver: string, o: Partial<RunSummary> = {}): RunSummary =>
  ({ ...run(PAIR.shown[0] as string), id: `${hw}_${n}_${ver}_${o.date ?? ''}`, hw, n, ver, layout: '', variant: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ...o }) as RunSummary
const text = (b: Basis) => basisText(b)
const PAIR = link('the default pair')

describe('buildBasis: line 1, what is shown', () => {
  it('model, task, shape, the shape as the Shape control names it', () => {
    expect(text(buildBasis(inputOf(PAIR)))[0]).toBe('gemma-4-31B-it-FP8-block, Text, 1024/1024')
    expect(text(buildBasis(inputOf(link('another shape asked'))))[0]).toBe('gemma-4-31B-it-FP8-block, Text, 2048/128')
  })
})

describe('buildBasis: line 2, the comparison', () => {
  it('the default pair: both runs with count and version, then the multiple read from the runs (2.0×, Codex 8)', () => {
    const b = buildBasis(inputOf(PAIR))
    expect(PAIR.multipleText).toBe('2.0×')
    expect(text(b)[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user',
    )
  })
  it('a swapped count is said with the run: "RNGD ×8 (×16 not measured)"; both sides when both were swapped (13 Dec)', () => {
    const [r, g] = PAIR.shown as [string, string]
    const one = buildBasis(inputOf(PAIR, { asked: { [r]: 8 } }))
    expect(text(one)[1]).toMatch(/^RNGD ×4 \(×8 not measured\), furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2, vLLM 0\.12\.0 → 2\.0×/)
    const two = buildBasis(inputOf(PAIR, { asked: { [r]: 8, [g]: 4 } }))
    expect(text(two)[1]).toMatch(/^RNGD ×4 \(×8 not measured\), furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2 \(×4 not measured\), vLLM 0\.12\.0 → /)
    // The run's link part carries it, so the copied text has it too.
    expect(two.lines[1].filter((p) => p.kind === 'run').map((p) => p.text)).toEqual([
      'RNGD ×4 (×8 not measured), furiosa-llm 2026.4.0',
      'RTX PRO 6000 ×2 (×4 not measured), vLLM 0.12.0',
    ])
    // Nothing asked: no note.
    expect(text(buildBasis(inputOf(PAIR, { asked: {} })))[1]).not.toContain('not measured)')
  })
  it('the run names are parts of their own, with the run id, so the screen can link them', () => {
    const parts = buildBasis(inputOf(PAIR)).lines[1]
    expect(parts.filter((p) => p.kind === 'run')).toEqual([
      { kind: 'run', runId: PAIR.shown[0], text: 'RNGD ×4, furiosa-llm 2026.4.0' },
      { kind: 'run', runId: PAIR.shown[1], text: 'RTX PRO 6000 ×2, vLLM 0.12.0' },
    ])
  })
  it('the multiple is one part, its unrounded value kept, written to one decimal (decision 2)', () => {
    const parts = buildBasis(inputOf(PAIR)).lines[1]
    const m = multipleOf(PAIR)
    expect(parts.filter((p) => p.kind === 'multiple')).toEqual([{ kind: 'multiple', text: '2.0×', value: m.state === 'value' ? m.value : NaN }])
  })
  it('every sample link with a multiple: the header’s figure is the old page’s', () => {
    let n = 0
    for (const l of OLD.links) {
      // Accepted difference (task 2, task 3): X as Concurrency keeps the header's multiple (decision 3). scale=8card is
      // read as the old page reads it (slice 4, task 2); custom Y by its formula (slice 4, task 6).
      if (l.x === 'conc' || l.shown.length !== 2) continue
      const parts = buildBasis(inputOf(l)).lines[1]
      const shown = parts.find((p) => p.kind === 'multiple')?.text ?? null
      expect(shown, l.name).toBe(l.multipleText)
      if (shown) n++
    }
    expect(n).toBeGreaterThan(15)
  })
  it('the old “× RNGD vs” metrics only: Output TPS and Output TPS / W have their own words; latency, Total TPS, Power none', () => {
    const out = link('Output TPS as measured, counts differ')
    expect(text(buildBasis(inputOf(out)))[1]).toContain('→ 1.8× the output tokens per second at 20 tok/s per user')
    for (const y of ['ttft50', 'tpot99', 'total', 'power']) {
      const line = text(buildBasis(inputOf(PAIR, { y: metric(y), multiple: multipleOf(PAIR, metric(y)) })))[1]
      expect(line, y).not.toMatch(/×(?! ?[0-9])|→|No multiple/)
    }
  })
  it('X as Concurrency keeps the header’s multiple, read on TPS / User (decision 3)', () => {
    const l = link('X as concurrency')
    expect(text(buildBasis(inputOf(l)))[1]).toContain('→ 2.0× the tokens per second per kW at 20 tok/s per user')
  })
  it('not measured at the SLO: says which run, the other run (RTX PRO 6000) named as the old page named it', () => {
    const l = link('RNGD has a batch exactly at the SLO')
    expect(l.notMeasured).toMatch(/: RTX-PRO-6000 ×2 .* was not measured at 20 TPS per user\.$/)
    expect(text(buildBasis(inputOf(l)))[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. No multiple: RTX PRO 6000 ×2 was not measured at 20 tok/s per user.',
    )
  })
  it('not measured: RNGD named when RNGD has no value, and when neither has (Codex 6)', () => {
    for (const part of ['Output TPS / W with no power column', 'SLO below every', 'SLO above every']) {
      const l = link(part)
      expect(l.notMeasured, part).toMatch(/multiplier: RNGD was not measured/)
      expect(text(buildBasis(inputOf(l)))[1], part).toMatch(new RegExp(`\\. No multiple: RNGD ×4 was not measured at ${l.slo} tok/s per user\\.$`))
    }
  })
  it('the other run’s value not above zero: no figure and no sentence, as the old page (explorer.js:400)', () => {
    const line = text(buildBasis(inputOf(PAIR, { multiple: { state: 'none' } })))[1]
    expect(line).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0')
  })
  it('while the run files load: the runs, no multiple yet', () => {
    expect(text(buildBasis(inputOf(PAIR, { multiple: undefined })))[1]).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0')
  })
  it('counts differ on a metric shown as measured (Output TPS, Total TPS, Power): said once, in words', () => {
    const out = link('Output TPS as measured, counts differ')
    expect(text(buildBasis(inputOf(out)))[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 1.8× the output tokens per second at 20 tok/s per user. Device counts differ; Output TPS is as measured, not scaled to one count.',
    )
    for (const [y, label] of [['total', 'Total TPS'], ['power', 'Power']] as const) {
      expect(text(buildBasis(inputOf(PAIR, { y: metric(y), multiple: multipleOf(PAIR, metric(y)) })))[1], y).toBe(
        `RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. Device counts differ; ${label} is as measured, not scaled to one count.`,
      )
    }
  })
  // Slice 4, task 2 (D56): per 8-card server, the multiple and the sentence after it.
  const SCALED = 'Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).'
  it('Output TPS measured and per 8-card server at unequal counts: the old page’s multiples (1.8× and 0.9×)', () => {
    const measured = link('Output TPS as measured, counts differ')
    const scaled = link('Output TPS per 8-card server')
    expect([measured.multipleText, scaled.multipleText]).toEqual(['1.8×', '0.9×'])
    expect(text(buildBasis(inputOf(scaled)))[1]).toBe(
      `RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 0.9× the output tokens per second per 8-card server at 20 tok/s per user. ${SCALED}`,
    )
    const m = multipleOf(scaled)
    expect(m.state === 'value' && Math.abs(m.value - (scaled.multiple as number))).toBeLessThan(1e-12)
  })
  it('per 8-card server: the scaling sentence in place of "Device counts differ", for each total', () => {
    const scaled = link('Output TPS per 8-card server')
    for (const y of ['total', 'power']) {
      const line = text(buildBasis(inputOf(scaled, { y: metric(y), multiple: multipleOf(scaled, metric(y)) })))[1]
      expect(line, y).toBe(`RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. ${SCALED}`)
    }
  })
  it('per 8-card server at equal counts: said all the same (D56)', () => {
    const same = link('same count ×4 vs ×4')
    const ctx: MetricContext = { serverPower: serverPower({}), scale: '8card' }
    const line = text(buildBasis(inputOf(same, { y: metric('out'), ctx, multiple: multipleOf(same, metric('out'), same.slo, ctx) })))[1]
    expect(line).toMatch(/ the output tokens per second per 8-card server at 20 tok\/s per user\. Output TPS, Total TPS and Power are scaled to an 8-card server \(× 8 ÷ devices\)\.$/)
    expect(line).not.toContain('Device counts differ')
  })
  it('scale=8card with Y as TPS per kW is not applied: no scaling sentence, the plain phrase', () => {
    const pair = { ...PAIR, settings: { ...PAIR.settings, scale: '8card' } }
    const line = text(buildBasis(inputOf(pair)))[1]
    expect(line).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user')
  })
  it('no counts note where the counts are the same, or the metric is not a total', () => {
    const same = link('same count ×4 vs ×4')
    expect(text(buildBasis(inputOf(same, { y: metric('out'), multiple: multipleOf(same, metric('out')) })))[1]).not.toContain('Device counts differ')
    expect(text(buildBasis(inputOf(PAIR)))[1]).not.toContain('Device counts differ')
    expect(text(buildBasis(inputOf(PAIR, { y: metric('ttft50'), multiple: { state: 'none' } })))[1]).not.toContain('Device counts differ')
  })
  it('no RTX PRO 6000 run for this model and shape', () => {
    const l = link('a model with no RTX PRO 6000 run')
    expect(text(buildBasis(inputOf(l, { absent: ['RTX PRO 6000'] })))[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0. No RTX PRO 6000 run for this model and shape.',
    )
  })
  it('no RNGD run, and no run at all', () => {
    const rtx = run(PAIR.shown[1] as string)
    expect(text(buildBasis(inputOf(PAIR, { runs: [rtx], absent: ['RNGD'], multiple: undefined })))[1]).toBe(
      'RTX PRO 6000 ×2, vLLM 0.12.0. No RNGD run for this model and shape.',
    )
    expect(text(buildBasis(inputOf(PAIR, { runs: [], absent: ['RNGD', 'RTX PRO 6000'], multiple: undefined })))[1]).toBe(
      'No RNGD or RTX PRO 6000 run for this model and shape.',
    )
  })
  it('a winning layout run is named with its layout (answer 6)', () => {
    const l = link('Best per side scores layout runs too')
    expect(text(buildBasis(inputOf(l)))[1]).toMatch(/^RNGD ×4 tp2-dp2, furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×1, vLLM 0\.12\.0 → 2\.4× /)
  })
  it('an RTX 4090 run is named as written, never RTX PRO 6000 (D48)', () => {
    const r4090 = fake('RTX-4090', 1, '0.11.0')
    expect(text(buildBasis(inputOf(PAIR, { runs: [run(PAIR.shown[0] as string), r4090], multiple: undefined })))[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX 4090 ×1, vLLM 0.11.0',
    )
  })
  it('the run not measured is named so another drawn run cannot be mistaken for it (D47)', () => {
    const a = fake('RNGD', 4, '2026.4.0')
    const b = fake('RNGD', 4, '2026.3.0')
    expect(text(buildBasis(inputOf(PAIR, { runs: [a, b], multiple: { state: 'not-measured', side: 'other' } })))[1]).toMatch(
      /\. No multiple: RNGD ×4, 2026\.3\.0, was not measured at 20 tok\/s per user\.$/,
    )
  })
  it('an SLO that is not a whole number is written as given', () => {
    expect(text(buildBasis(inputOf(link('SLO 81.4'))))[1]).toMatch(/→ 2\.2× the tokens per second per kW at 81\.4 tok\/s per user$/)
  })
})

describe('buildBasis: line 3, dates and server power', () => {
  it('the runs’ measured dates and the data’s date, in UTC; server power where the metric divides by it', () => {
    expect(text(buildBasis(inputOf(PAIR)))[2]).toBe(
      'Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.',
    )
  })
  it('the dates are the index’s, in run order', () => {
    const [r, g] = PAIR.shown.map(run) as [RunSummary, RunSummary]
    expect([r.date, g.date]).toEqual(['2026-11-03T03:00:00+00:00', '2026-11-10T03:00:00+00:00'])
    expect(INDEX.generated).toBe('2026-12-11T08:54:07+00:00')
  })
  it('both power figures follow a kw_ change', () => {
    const l = link('server power changed for both sides')
    expect(l.settings).toMatchObject({ kw_rngd: '4', kw_rtx: '7' })
    expect(text(buildBasis(inputOf(l)))[2]).toMatch(/\. Server power: RNGD 4 kW, RTX PRO 6000 7 kW\.$/)
    expect(text(buildBasis(inputOf(PAIR, { ctx: ctxOf({ kw_rngd: '2.5' }) })))[2]).toMatch(/Server power: RNGD 2\.5 kW, RTX PRO 6000 6\.5 kW\.$/)
  })
  it('no server power for a metric that does not divide by it', () => {
    for (const y of ['tpw', 'out', 'total', 'ttft50', 'tpot50', 'power']) {
      expect(text(buildBasis(inputOf(PAIR, { y: metric(y), multiple: undefined })))[2], y).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026.')
    }
  })
  it('one run; both on one day; across a year', () => {
    const r = run(PAIR.shown[0] as string)
    const same = { ...run(PAIR.shown[1] as string), date: '2026-11-03T22:10:00+00:00' }
    const lastYear = { ...r, date: '2025-12-30T03:00:00+00:00' }
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split('. ')[0]
    expect(line([r])).toBe('Run measured 3 Nov 2026')
    expect(line([r, same])).toBe('Runs measured 3 Nov 2026')
    expect(line([lastYear, r])).toBe('Runs measured 30 Dec 2025 and 3 Nov 2026')
  })
  it('a run with no date: the dated one, then which run has none', () => {
    const [r, g] = PAIR.shown.map(run) as [RunSummary, RunSummary]
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split(' Data as of')[0]
    expect(line([r, { ...g, date: null }])).toBe('Run measured 3 Nov 2026. No date recorded for RTX PRO 6000 ×2.')
    expect(line([{ ...r, date: '' }, g])).toBe('Run measured 10 Nov 2026. No date recorded for RNGD ×4.')
    expect(line([{ ...r, date: null }, { ...g, date: 'not a date' }])).toBe('No date recorded for RNGD ×4 or RTX PRO 6000 ×2.')
    expect(line([{ ...r, date: null }])).toBe('No date recorded for RNGD ×4.')
  })
  it('server power keeps its family names: an RTX 4090 run divides by RTX PRO 6000’s figure, named so once (D48)', () => {
    const r4090 = fake('RTX-4090', 1, '0.11.0')
    const pro = fake('RTX-PRO-6000', 2, '0.12.0')
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split('2026. ').at(-1)
    expect(line([run(PAIR.shown[0] as string), r4090])).toBe('Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
    expect(line([run(PAIR.shown[0] as string), r4090, pro])).toBe('Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
    // A hardware with no family figure has no server power to name.
    expect(line([run(PAIR.shown[0] as string), fake('MI300X', 1, '0.12.0')])).toBe('Server power: RNGD 3 kW.')
  })
  it('runs with no date that would read alike are told apart (D47, Codex 15)', () => {
    const a = fake('RNGD', 4, '2026.4.0', { date: null })
    const b = fake('RNGD', 4, '2026.3.0', { date: null })
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split(' Data as of')[0]
    expect(line([a, b])).toBe('No date recorded for RNGD ×4, 2026.4.0 or RNGD ×4, 2026.3.0.')
  })
  it('no “data as of” when the index has no readable stamp', () => {
    expect(text(buildBasis(inputOf(PAIR, { generated: '' })))[2]).toBe('Runs measured 3 Nov and 10 Nov 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
  })
})

describe('buildBasis: line 3 with the rack chart on (D70; Codex 16)', () => {
  const rack = { rackKw: 15 }
  const three = (o: Over) => text(buildBasis(inputOf(PAIR, { multiple: undefined, ...o })))[2]
  it('the server power the rack figure divides by, even when the metric does not, then the rack power', () => {
    expect(three({ y: metric('out'), rack })).toBe(
      'Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW. Rack power: 15 kW.',
    )
    expect(three({ y: metric('ttft50'), rack })).toMatch(/\. Server power: RNGD 3 kW, RTX PRO 6000 6\.5 kW. Rack power: 15 kW\.$/)
  })
  it('on TPS per kW the server power is said once', () => {
    expect(three({ rack })).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW. Rack power: 15 kW.')
  })
  it('the rack power and the server power as the address gives them, numbers as JavaScript writes them', () => {
    expect(three({ rack: { rackKw: 0.3 }, ctx: ctxOf({ kw_rngd: '0.1' }) })).toMatch(/\. Server power: RNGD 0\.1 kW, RTX PRO 6000 6\.5 kW. Rack power: 0\.3 kW\.$/)
  })
  it('a hardware of no known family with kw_other: its power named by its own name, as its bar uses it (Codex 16)', () => {
    const runs = [run(PAIR.shown[0] as string), fake('MI300X', 1, '0.12.0')]
    expect(three({ runs, rack, ctx: ctxOf({ kw_other: '4' }) })).toMatch(/\. Server power: RNGD 3 kW, MI300X 4 kW. Rack power: 15 kW\.$/)
    // With no kw_other it has no power and no bar: nothing to name.
    expect(three({ runs, rack })).toMatch(/\. Server power: RNGD 3 kW. Rack power: 15 kW\.$/)
    // Two hardware of no family share kw_other, each named.
    expect(three({ runs: [...runs, fake('Gaudi3', 8, '1.0')], rack, ctx: ctxOf({ kw_other: '4' }) })).toMatch(/Server power: RNGD 3 kW, MI300X 4 kW, Gaudi3 4 kW\. Rack power/)
  })
  it('with the rack chart off, no rack power, and server power only where the metric divides by it', () => {
    expect(three({ y: metric('out') })).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026.')
    expect(three({})).toMatch(/\. Server power: RNGD 3 kW, RTX PRO 6000 6\.5 kW\.$/)
  })
  it('a kw_other power is named on TPS per kW with the rack chart off too (slice 4 task 5, portal-orch: a listed difference from the old caption)', () => {
    const runs = [run(PAIR.shown[0] as string), fake('MI300X', 1, '0.12.0')]
    expect(three({ runs, ctx: ctxOf({ kw_other: '4' }) })).toMatch(/\. Server power: RNGD 3 kW, MI300X 4 kW\.$/)
    // Not on a metric that does not divide by it, with the rack chart off.
    expect(three({ runs, y: metric('out'), ctx: ctxOf({ kw_other: '4' }) })).not.toMatch(/server power/i)
  })
})

describe('buildBasis: line 3 of a file that carries the Batches table (the CSV; portal-orch, 14 Dec)', () => {
  const three = (o: Over) => text(buildBasis(inputOf(PAIR, { multiple: undefined, ...o })))[2]
  it('names the server power the table’s metric divides by, even when Y does not', () => {
    expect(three({ y: metric('out'), table: metric('tps_kw') })).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
    expect(three({ y: metric('ttft50'), table: metric('tps_kw'), ctx: ctxOf({ kw_rngd: '4', kw_rtx: '7' }) })).toMatch(/\. Server power: RNGD 4 kW, RTX PRO 6000 7 kW\.$/)
  })
  it('no server power for a table metric that does not divide by it (Output TPS / W reads the measured power)', () => {
    for (const id of ['out', 'tpw', 'power', 'ttft50']) expect(three({ y: metric('out'), table: metric(id) }), id).not.toMatch(/server power/i)
  })
  it('said once when Y divides by it too, or the rack chart reads it', () => {
    expect(three({ table: metric('tps_kw') }).match(/server power/gi)).toHaveLength(1)
    expect(three({ y: metric('out'), table: metric('tps_kw'), rack: { rackKw: 15 } })).toMatch(/\. Server power: RNGD 3 kW, RTX PRO 6000 6\.5 kW. Rack power: 15 kW\.$/)
  })
  it('lines 1 and 2 are the screen’s', () => {
    const screen = text(buildBasis(inputOf(PAIR, { y: metric('out') })))
    const file = text(buildBasis(inputOf(PAIR, { y: metric('out'), table: metric('tps_kw') })))
    expect(file.slice(0, 2)).toEqual(screen.slice(0, 2))
    expect(screen[2]).not.toMatch(/server power/i)
  })
})

describe('buildBasis: a custom Y (D64, D70; slice 4 task 6)', () => {
  const settings = { y: 'custom', fname: 'Tokens per dollar', fy: 'out * a', 'p.a.RNGD.4': '2', 'p.a.RTX-PRO-6000.2': '1' }
  const custom = readCustomY(settings)
  const y = customMetric(custom)
  const rows = parameterRows(PAIR.shown.map(run), custom)
  const lines = (o: Over) => text(buildBasis(inputOf(PAIR, { y, multiple: multipleOf(PAIR, y), ...o })))
  it('line 2: the multiple on the metric by its name, in quotes', () => {
    expect(lines({})[1]).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0 → 3.6× on “Tokens per dollar” at 20 tok/s per user')
  })
  it('line 3: the formula, then each parameter with every row’s value, numbers as the address holds them', () => {
    expect(lines({ custom: { custom, rows } })[2]).toBe(
      'Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Formula: y = out * a. Parameter a: RNGD ×4 2, RTX PRO 6000 ×2 1.',
    )
    const def = readCustomY({ 'p.a.RNGD.4': '3', 'p.a.RTX-PRO-6000.2': '6.5' })
    expect(lines({ y: customMetric(def), custom: { custom: def, rows: parameterRows(PAIR.shown.map(run), def) } })[2]).toMatch(
      /\. Formula: y = out \/ n \* 8 \/ a\. Parameter a: RNGD ×4 3, RTX PRO 6000 ×2 6\.5\.$/,
    )
  })
  it('an empty parameter says so; scientific notation is kept as written; two parameters each have their part', () => {
    const c = readCustomY({ fy: 'out * a / b', 'p.a.RNGD.4': '1e-3', 'p.b.RTX-PRO-6000.2': '1e3' })
    expect(lines({ y: customMetric(c), custom: { custom: c, rows: parameterRows(PAIR.shown.map(run), c) } })[2]).toMatch(
      /\. Formula: y = out \* a \/ b\. Parameter a: RNGD ×4 1e-3, RTX PRO 6000 ×2 empty\. Parameter b: RNGD ×4 empty, RTX PRO 6000 ×2 1e3\.$/,
    )
  })
  it('a formula with no parameter: the formula alone; a broken one: the formula and the old message', () => {
    const none = readCustomY({ fy: 'out * 2' })
    expect(lines({ y: customMetric(none), custom: { custom: none, rows: [] } })[2]).toMatch(/\. Formula: y = out \* 2\.$/)
    const broken = readCustomY({ fy: 'out / (n * 8' })
    expect(lines({ y: customMetric(broken), custom: { custom: broken, rows: [] } })[2]).toMatch(/\. Formula: y = out \/ \(n \* 8\. Not valid: expected \) at the end\.$/)
  })
  it('the formula comes before the server power and the rack power', () => {
    expect(lines({ custom: { custom, rows }, rack: { rackKw: 15 } })[2]).toMatch(
      /\. Formula: y = out \* a\. Parameter a: RNGD ×4 2, RTX PRO 6000 ×2 1\. Server power: RNGD 3 kW, RTX PRO 6000 6\.5 kW. Rack power: 15 kW\.$/,
    )
  })
  it('the custom metric divides by no server power: none named with the rack chart off', () => {
    expect(lines({ custom: { custom, rows } })[2]).not.toMatch(/server power/i)
  })
  // Task 13's polish (task 7's note): a run with no value on a custom Y was measured; line 2 says why it has none.
  it('line 2, a parameter empty for a run: the reason, not "was not measured"', () => {
    const c = readCustomY({ fy: 'out * a', 'p.a.RNGD.4': '2' })
    const cy = customMetric(c)
    const two = lines({ y: cy, multiple: multipleOf(PAIR, cy), custom: { custom: c, rows: parameterRows(PAIR.shown.map(run), c) } })[1]
    expect(two).toBe('RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. No multiple: RTX PRO 6000 ×2 has no value for parameter a.')
    const both = readCustomY({ fy: 'out * a / b', 'p.a.RNGD.4': '2' })
    const by = customMetric(both)
    expect(lines({ y: by, multiple: multipleOf(PAIR, by), custom: { custom: both, rows: parameterRows(PAIR.shown.map(run), both) } })[1]).toMatch(
      /\. No multiple: RNGD ×4 has no value for parameter b\.$/,
    )
  })
  it('line 2, a broken formula: the reason, not "was not measured"', () => {
    const broken = readCustomY({ fy: 'out / (n * 8' })
    const by = customMetric(broken)
    expect(lines({ y: by, multiple: multipleOf(PAIR, by), custom: { custom: broken, rows: [] } })[1]).toBe(
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0. No multiple: the formula is not valid.',
    )
  })
  it('a run that has its parameters and is not at the SLO is still "not measured"', () => {
    const c = readCustomY({ fy: 'out * a', 'p.a.RNGD.4': '2', 'p.a.RTX-PRO-6000.2': '1' })
    const cy = customMetric(c)
    const two = lines({ y: cy, multiple: { state: 'not-measured', side: 'other' }, custom: { custom: c, rows: parameterRows(PAIR.shown.map(run), c) } })[1]
    expect(two).toMatch(/\. No multiple: RTX PRO 6000 ×2 was not measured at 20 tok\/s per user\.$/)
  })
})

describe('measuredDay', () => {
  it('a date in UTC, whatever offset it was written with; a stamp with none is read as UTC (run-method.ts)', () => {
    expect(measuredDay('2026-11-03T03:00:00+00:00')).toEqual({ day: 3, month: 'Nov', year: 2026 })
    expect(measuredDay('2026-11-03T01:00:00+09:00')).toEqual({ day: 2, month: 'Nov', year: 2026 })
    expect(measuredDay('2026-11-03T23:30:00')).toEqual({ day: 3, month: 'Nov', year: 2026 })
    expect(measuredDay('2026-11-03')).toEqual({ day: 3, month: 'Nov', year: 2026 })
    for (const bad of [null, '', 'soon', undefined]) expect(measuredDay(bad)).toBeUndefined()
  })
})

describe('basisText', () => {
  it('the same parts as three plain strings, for an export (slice 4)', () => {
    const b = buildBasis(inputOf(PAIR))
    const t = basisText(b)
    expect(t).toHaveLength(3)
    b.lines.forEach((parts, i) => expect(t[i]).toBe(parts.map((p) => p.text).join('')))
  })
})

describe('buildBasis: Across releases (D37, questions 2 and 4)', () => {
  // The basis of an Across releases address, read as the page reads it: the resolver's runs, count and missing
  // releases, the change figures once every file is in.
  type ReleasesCompare = Extract<BasisCompare, { view: 'releases' }>
  const releasesInput = (settings: Record<string, string>, o: Partial<ReleasesCompare> = {}): BasisInput => {
    const { s, shown } = resolveReleases(settings, R_LOADED)
    const drawn = shownPoints(shown, R_LOADED, s.shape!)
    return {
      model: s.model,
      task: s.task,
      shape: s.shape,
      y: s.y,
      slo: s.slo,
      runs: shown.runs,
      compare: {
        view: 'releases',
        count: shown.releases?.count,
        changes: shownChanges(shown, drawn, s.y, s.slo, R_CTX),
        missing: shown.releases?.missing ?? [],
        absent: [],
        ...o,
      },
      generated: R_INDEX.generated,
      ctx: R_CTX,
    }
  }
  const lines = (settings: Record<string, string>, o?: Partial<ReleasesCompare>) => text(buildBasis(releasesInput(settings, o)))
  const at = (part: string) => settingsOf(releasesLink(part).new)
  // The figure for newer over older by the old Explorer's reader at TPS / User (Codex 6), written as the view writes it.
  const oldFigure = (l: ReleasesLink, newer: number, older: number) => {
    const reading = l.atSloTpsUser ?? l.atSlo
    return changeText(oldValue(reading, l.expected.runs[newer]!)! / oldValue(reading, l.expected.runs[older]!)!)
  }

  it('five releases: the span, both figures at two decimals, the old Releases page’s step and total (Codex 13: exact strings)', () => {
    const l = releasesLink('five releases')
    const [, two, three] = lines(at('five releases'))
    expect([oldFigure(l, 0, 1), oldFigure(l, 0, 4)]).toEqual(['1.01×', '1.28×'])
    expect([l.releases!.texts.steps[3], l.releases!.texts.total]).toEqual(['1.01×', '1.28×'])
    expect(two).toBe(
      'RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, 1.28× since 2026.2.0, in tokens per second per kW at 20 tok/s per user',
    )
    expect(three).toBe('Runs measured 14 Jul to 24 Nov 2026. Data as of 13 Dec 2026. Server power: RNGD 3 kW.')
  })
  it('a custom Y: the figures are "in" the metric by its name (D64)', () => {
    const y = customMetric(readCustomY({ fname: 'Tokens per dollar' }))
    const two = text(buildBasis({ ...releasesInput(at('five releases')), y }))[1]
    expect(two).toMatch(/, in “Tokens per dollar” at 20 tok\/s per user$/)
  })
  it('a custom Y with no figure: the parameter or the formula is why, not "was not measured" (task 13)', () => {
    const withY = (extra: Record<string, string>) => {
      const settings = { ...at('five releases'), y: 'custom', ...extra }
      const input = releasesInput(settings)
      const custom = readCustomY(settings)
      return text(buildBasis({ ...input, custom: { custom, rows: parameterRows(input.runs, custom) } }))[1]
    }
    expect(withY({ fy: 'out * a' })).toMatch(/2026\.2\.0 to 2026\.4\.0\. No change figure: RNGD ×4 has no value for parameter a\.$/)
    expect(withY({ fy: 'out * (' })).toMatch(/2026\.2\.0 to 2026\.4\.0\. No change figure: the formula is not valid\.$/)
  })
  it('each version named in line 2 is a link to its run; each figure is a multiple part with its unrounded value', () => {
    const l = releasesLink('five releases')
    const b = buildBasis(releasesInput(at('five releases')))
    const runs = b.lines[1].filter((p) => p.kind === 'run')
    const [newest, previous] = l.expected.runs as [string, string]
    const first = l.expected.runs[4] as string
    expect(runs.map((p) => [p.text, p.kind === 'run' ? p.runId : ''])).toEqual([
      ['2026.2.0', first],
      ['2026.4.0', newest],
      ['2026.3.0', previous],
      ['2026.2.0', first],
    ])
    const figures = b.lines[1].filter((p) => p.kind === 'multiple')
    expect(figures.map((p) => p.text)).toEqual(['1.01×', '1.28×'])
    expect(figures[0]?.kind === 'multiple' ? figures[0].value : 0).toBeCloseTo(l.releases!.cells[3]!.step!, 12)
    expect(figures[1]?.kind === 'multiple' ? figures[1].value : 0).toBeCloseTo(l.releases!.total!, 12)
  })
  it('the fixtures’ three releases (gemma): the plan’s own line 3, three days as a span and the two releases with no ×4 run', () => {
    const l = releasesLink('three releases (gemma')
    const [, two, three] = lines(at('three releases (gemma'))
    expect([l.releases!.texts.steps[2], l.releases!.texts.total]).toEqual(['1.29×', '1.88×'])
    expect(two).toBe(
      'RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.29× from 2026.3.0, 1.88× since 2026.2.0, in tokens per second per kW at 20 tok/s per user',
    )
    expect(three).toBe('Runs measured 10 Aug to 3 Nov 2026. Data as of 13 Dec 2026. No ×4 run of this model on 2026.3.0b3 and 2026.3.0b1. Server power: RNGD 3 kW.')
  })
  it('two releases: one figure, the two versions with "and", the two days', () => {
    const l = releasesLink('two releases, both measured')
    const [, two, three] = lines(at('two releases, both measured'))
    expect(oldFigure(l, 0, 1)).toBe(l.releases!.texts.steps[1])
    expect(two).toBe('RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0 → 1.07× from 2026.3.0, in tokens per second per kW at 20 tok/s per user')
    expect(three).toBe(
      'Runs measured 15 Sep and 24 Nov 2026. Data as of 13 Dec 2026. No ×4 run of this model on 2026.3.0b3, 2026.3.0b1 and 2026.2.0. Server power: RNGD 3 kW.',
    )
  })
  it('one release: said once, in line 2 ("the only release"); line 3 names no release with none (portal-orch, 13 Dec)', () => {
    for (const part of ['the count row picks ×8', 'Best per side picks ×8']) {
      const [, two, three] = lines(at(part))
      expect(two, part).toBe('RNGD ×8, furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.')
      expect(three, part).toBe('Run measured 24 Nov 2026. Data as of 13 Dec 2026. Server power: RNGD 3 kW.')
    }
    // Whatever the releases with none: line 2 already says there is no other.
    expect(lines(at('the count row picks ×8'), { missing: ['2026.5.0b0'] })[2]).toBe('Run measured 24 Nov 2026. Data as of 13 Dec 2026. Server power: RNGD 3 kW.')
    const b = buildBasis(releasesInput(at('the count row picks ×8')))
    expect(b.lines[1].filter((p) => p.kind === 'run').map((p) => (p.kind === 'run' ? p.runId : ''))).toEqual(releasesLink('the count row picks ×8').expected.runs)
  })
  it('more than three releases with none: three named, then "and N earlier releases" (question 4)', () => {
    const two = at('two releases, both measured')
    const missing = ['2026.5.0b0', '2026.3.0b3', '2026.3.0b1', '2026.2.0', '2026.1.0']
    expect(lines(two, { missing })[2]).toContain('No ×4 run of this model on 2026.5.0b0, 2026.3.0b3, 2026.3.0b1 and 2 earlier releases')
    expect(lines(two, { missing: missing.slice(0, 4) })[2]).toContain('No ×4 run of this model on 2026.5.0b0, 2026.3.0b3, 2026.3.0b1 and 1 earlier release')
    expect(lines(two, { missing: ['2026.5.0b0'] })[2]).toContain('. No ×4 run of this model on 2026.5.0b0. ')
  })
  it('the previous release not measured: since the first keeps its figure, and the previous is named; a layout run is named with its layout', () => {
    const l = releasesLink('only a layout run')
    const [, two, three] = lines(at('only a layout run'))
    expect(oldFigure(l, 0, 2)).toBe(l.releases!.texts.total)
    expect(two).toBe(
      'RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 (tp2-dp2) to 2026.4.0 → 1.38× since 2026.2.0 (tp2-dp2), in tokens per second per kW at 20 tok/s per user. No change from 2026.3.0: it was not measured at 20 tok/s per user.',
    )
    expect(three).toBe('Runs measured 14 Jul to 24 Nov 2026. Data as of 13 Dec 2026. No ×4 run of this model on 2026.3.0b3 and 2026.3.0b1. Server power: RNGD 3 kW.')
  })
  it('the newest not measured: no change figure, and the newest is named', () => {
    expect(lines(at('one OK batch'))[1]).toBe(
      'RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0. No change figure: 2026.4.0 was not measured at 20 tok/s per user.',
    )
  })
  it('a metric with no multiple (TTFT p50): the releases, no figure, no sentence, no server power', () => {
    const [, two, three] = lines(at('TTFT p50'))
    expect(two).toBe('RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0')
    expect(three).toBe('Runs measured 14 Jul to 24 Nov 2026. Data as of 13 Dec 2026.')
  })
  it('Output TPS: its own figures and phrase', () => {
    const l = releasesLink('Output TPS')
    expect(lines(at('Output TPS'))[1]).toBe(
      `RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → ${oldFigure(l, 0, 1)} from 2026.3.0, ${oldFigure(l, 0, 4)} since 2026.2.0, in output tokens per second at 20 tok/s per user`,
    )
  })
  it('X as Concurrency: the figures read at 20 tok/s per user, as with X as TPS / User (Codex 6)', () => {
    const l = releasesLink('X as Concurrency')
    const two = lines(at('X as Concurrency'))[1]
    expect(two).toBe(lines(at('five releases'))[1])
    expect(two).toContain(`→ ${oldFigure(l, 0, 1)} from 2026.3.0, ${oldFigure(l, 0, 4)} since 2026.2.0,`)
  })
  it('while a file is on its way: the releases, no figure and no sentence', () => {
    expect(lines(at('five releases'), { changes: undefined })[1]).toBe('RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0')
  })
  it('no RNGD run: said once; nothing named', () => {
    const input = releasesInput(at('five releases'), { count: undefined, changes: undefined, missing: [], absent: ['RNGD'] })
    const [one, two, three] = text(buildBasis({ ...input, runs: [] }))
    expect(one).toBe('s3-releases, Text, 1024/1024')
    expect(two).toBe('No RNGD run for this model and shape.')
    expect(three).toBe('Data as of 13 Dec 2026.')
  })
  it('per 8-card server (D56): the release figures in the scaled phrase, then the scaling sentence; one release too', () => {
    const scaledInput = (settings: Record<string, string>) => {
      const ctx: MetricContext = { serverPower: serverPower(settings), scale: scaleOf(settings.y ?? 'tps_kw', settings.scale) }
      const input = releasesInput(settings)
      const { s, shown } = resolveReleases(settings, R_LOADED)
      const changes = shownChanges(shown, shownPoints(shown, R_LOADED, s.shape!), s.y, s.slo, ctx)
      return text(buildBasis({ ...input, ctx, compare: { ...input.compare, ...(input.compare.view === 'releases' ? { changes } : {}) } as BasisCompare }))
    }
    const five = scaledInput({ ...at('five releases'), y: 'out', scale: '8card' })[1]
    expect(five).toMatch(/, in output tokens per second per 8-card server at 20 tok\/s per user\. Output TPS, Total TPS and Power are scaled to an 8-card server \(× 8 ÷ devices\)\.$/)
    const power = scaledInput({ ...at('five releases'), y: 'power', scale: '8card' })[1]
    expect(power).toMatch(/2026\.4\.0\. Output TPS, Total TPS and Power are scaled to an 8-card server \(× 8 ÷ devices\)\.$/)
    const one = scaledInput({ ...at('the count row picks ×8'), y: 'out', scale: '8card' })[1]
    expect(one).toMatch(/, the only release with a run at ×\d+ for this model and shape\. Output TPS, Total TPS and Power are scaled to an 8-card server \(× 8 ÷ devices\)\.$/)
    // Measured: no sentence on the scale (one count).
    expect(scaledInput({ ...at('five releases'), y: 'out' })[1]).not.toMatch(/scaled|Device counts/)
  })
  it('the RNGD vs GPU multiple keeps one decimal beside the releases’ two (question 2)', () => {
    expect(text(buildBasis(inputOf(PAIR)))[1]).toContain('→ 2.0× the tokens per second per kW')
  })
})

describe('buildBasis: Pick runs… (D42, the plan’s wording for task 6)', () => {
  // The basis of a Pick runs… address, read as the page reads it: the runs ticked, the lead and the reference, the
  // multiple once the files are in. The figures are the old page's (task 1's facts).
  const runsBasis = (settings: Record<string, string>, loaded = true) => {
    const { s, shown } = resolveReleases(settings, P_LOADED)
    const ctx = ctxOf(settings)
    const multiple = loaded ? shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), s.y, s.slo, ctx) : undefined
    const compare: BasisCompare = { view: 'runs', lead: shown.lead, against: shown.against, multiple }
    return text(buildBasis({ model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx }))
  }
  // The same runs as "vs RTX PRO 6000" draws them, for the line both views share.
  const vsBasis = (settings: Record<string, string>) => {
    const { s, shown } = resolveReleases(settings, P_LOADED)
    const ctx = ctxOf(settings)
    const multiple = shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), s.y, s.slo, ctx)
    const compare: BasisCompare = { view: 'vs', multiple, absent: [] }
    return text(buildBasis({ model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx }))
  }
  const of = (name: string, extra: Record<string, string> = {}) => ({ ...settingsOf(picksLink(name).new), ...extra })
  const RNGD = 'RNGD ×4, furiosa-llm 2026.4.0'
  const RTX = 'RTX PRO 6000 ×2, vLLM 0.12.0'
  const H100 = 'H100 80GB HBM3 ×1, vLLM 0.12.0'
  const PHRASE = 'the tokens per second per kW at 20 tok/s per user'

  it('per 8-card server (D56): the scaled phrase and the scaling sentence, in place of "Device counts differ"', () => {
    const scaled = runsBasis(of('two ticks with vs', { y: 'out', scale: '8card' }))[1]
    expect(scaled).toMatch(new RegExp(`^${RNGD} vs ${RTX} → \\d\\.\\d× the output tokens per second per 8-card server at 20 tok/s per user\\. Output TPS, Total TPS and Power are scaled to an 8-card server \\(× 8 ÷ devices\\)\\.$`))
    expect(runsBasis(of('two ticks with vs', { y: 'out' }))[1]).toContain('Device counts differ; Output TPS is as measured')
  })
  it('the lead and its reference only: line 2 is the default view’s, word for word', () => {
    const l = picksLink('two ticks with vs')
    expect(runsBasis(settingsOf(l.new))[1]).toBe(`${RNGD} vs ${RTX} → ${l.multipleText} ${PHRASE}`)
    for (const y of ['tps_kw', 'out', 'ttft50']) {
      expect(runsBasis(of('two ticks with vs', { y }))[1], y).toBe(vsBasis({ model: 's3-picks', y })[1])
    }
  })
  it('more runs: every run, then the lead against the reference and the multiple, as a sentence', () => {
    const l = picksLink('six runs across four hardware')
    expect(runsBasis(settingsOf(l.new))[1]).toBe(
      // In the old list's order: the layout run's ID sorts first in the pool.
      'RNGD ×2, furiosa-llm 2026.3.0; RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0; RNGD ×4, furiosa-llm 2026.4.0; ' +
        `${H100}; H200 ×1, vLLM 0.12.0; ${RTX}. RNGD ×2 against H200 ×1 → ${l.multipleText} ${PHRASE}.`,
    )
  })
  it('a reference that is not the first rival is named, with its own figure (Codex 14)', () => {
    const l = picksLink('three hardware; vs is the second GPU')
    expect(runsBasis(settingsOf(l.new))[1]).toBe(`${RNGD}; ${H100}; ${RTX}. RNGD ×4 against RTX PRO 6000 ×2 → ${l.multipleText} ${PHRASE}.`)
    const first = picksLink('the same three, vs the first GPU')
    expect(runsBasis(settingsOf(first.new))[1]).toBe(`${RNGD}; ${H100}; ${RTX}. RNGD ×4 against H100 80GB HBM3 ×1 → ${first.multipleText} ${PHRASE}.`)
  })
  it('another RNGD run as the reference (D42)', () => {
    const line = runsBasis(of('vs names an RNGD run'))[1]
    expect(line).toMatch(/^RNGD ×2, furiosa-llm 2026\.3\.0; RNGD ×4, furiosa-llm 2026\.4\.0; RTX PRO 6000 ×2, vLLM 0\.12\.0\. RNGD ×2 against RNGD ×4 → \d+\.\d× the tokens per second per kW at 20 tok\/s per user\.$/)
  })
  it('no reference: the runs alone (question 6); two runs, none the reference: a list, not "vs"', () => {
    expect(runsBasis(of('ticks with no vs'))[1]).toBe(`${RNGD}; ${H100}; ${RTX}`)
    expect(runsBasis(of('two ticks with vs', { vs: '' }))[1]).toBe(`${RNGD}; ${RTX}`)
    const one = { model: 's3-picks', view: 'runs', on: 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300' }
    expect(runsBasis(one)[1]).toBe(RNGD)
  })
  it('nothing ticked: "No run ticked."', () => {
    expect(runsBasis({ model: 's3-picks', view: 'runs', on: '' })[1]).toBe('No run ticked.')
  })
  it('the files on their way: the runs, and no figure yet', () => {
    expect(runsBasis(of('six runs across four hardware'), false)[1]).toMatch(/RTX PRO 6000 ×2, vLLM 0\.12\.0$/)
    expect(runsBasis(of('two ticks with vs'), false)[1]).toBe(`${RNGD} vs ${RTX}`)
  })
  it('not measured at the SLO: said, the lead named first', () => {
    expect(runsBasis(of('two ticks with vs', { slo: '50' }))[1]).toBe(`${RNGD} vs ${RTX}. No multiple: RNGD ×4 was not measured at 50 tok/s per user.`)
    expect(runsBasis(of('six runs across four hardware', { slo: '50' }))[1]).toMatch(/; RTX PRO 6000 ×2, vLLM 0\.12\.0\. No multiple: RNGD ×2 was not measured at 50 tok\/s per user\.$/)
  })
  it('two measurements of one run are told apart by their day, in the list and in the sentence (D47, Codex 15)', () => {
    const l = picksLink('the same measurement twice')
    expect(runsBasis(settingsOf(l.new))[1]).toBe(
      `${RNGD}, measured 24 Nov 2026; ${RNGD}, measured 10 Nov 2026; ${RTX}. RNGD ×4, measured 24 Nov 2026, against RTX PRO 6000 ×2 → ${l.multipleText} ${PHRASE}.`,
    )
  })
  it('line 3 names no release with no run, and lists the days in run order', () => {
    const line = runsBasis(of('six runs across four hardware'))[2]
    expect(line).toMatch(/^Runs measured 15 Sep, 24 Nov and 25 Nov 2026. Data as of 13 Dec 2026. Server power: /)
    expect(line).not.toMatch(/ run of this model on /)
  })
})

// Slice 4, task 8 (D67, D70; question 9): the image tokens of the runs drawn, in line 3, from task 1's old facts.
describe('line 3 on Image + text: the image tokens per request (D67)', () => {
  const imageLines = (part: string | ImageLink, o: Partial<BasisInput> = {}) => {
    const l = typeof part === 'string' ? imageLink(part) : part
    const drawn = imageDrawn(l)
    const s = imageScenario(l.settings)
    const input: BasisInput = {
      model: l.model,
      task: 'image-text',
      shape: l.shape,
      y: metric(l.y),
      slo: 20,
      runs: drawn.map((d) => d.run),
      compare: { view: 'runs', lead: drawn[0]?.run, against: undefined, multiple: undefined },
      generated: I_INDEX.generated,
      ctx: imageCtx(l.settings),
      imageTokens: imageTokenMap(s, drawn),
      ...o,
    }
    return basisText(buildBasis(input))
  }

  it('each run drawn with its figure, named as the line names runs, after "data as of" and before the server power', () => {
    expect(imageLines("s4-image's default")[2]).toBe(
      'Runs measured 24 Nov and 25 Nov 2026. Data as of 13 Dec 2026. Image tokens per request: RNGD ×4 280, RTX PRO 6000 ×4 276. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.',
    )
    expect(imageLines('the larger image (1024²)')[2]).toMatch(/\. Image tokens per request: RNGD ×4 1000, RTX PRO 6000 ×4 1101\. /)
  })

  it('two runs of one server told apart by their changed option (Codex 2); where a name carries one, a colon stands before each figure and ";" between two runs', () => {
    expect(imageLines("gemma's plain run and its max_soft_tokens=560 run")[2]).toMatch(
      /\. Image tokens per request: RNGD ×4: 280; RNGD ×4, max_soft_tokens=560: 560; RTX PRO 6000 ×1: 280\. /,
    )
    expect(imageLines('the changed image-token budget (max_soft_tokens=1120) ticked with its plain run: one Text run, two shapes (Codex 2)')[2]).toMatch(
      /\. Image tokens per request: RNGD ×4: 280; RNGD ×4, max_soft_tokens=1120: 1120; RTX PRO 6000 ×4: 276\. /,
    )
    // Where no name carries one: "name figure", commas between.
    expect(imageLines("s4-image's default")[2]).not.toMatch(/: \d/)
  })

  it('a run with no prompt-token counter is not named; with no figure at all, no part', () => {
    expect(imageLines('H100 ×1 recorded no prompt-token counter')[2]).toMatch(/\. Image tokens per request: RNGD ×4 280\. Server power/)
    expect(imageLines('H100 ×1 recorded no prompt-token counter', { imageTokens: new Map() })[2]).not.toMatch(/image tokens/i)
    expect(imageLines("s4-image's default", { imageTokens: undefined })[2]).not.toMatch(/image tokens/i)
  })

  it('every value the old page gave a run drawn, in every link; with "Hide" too (they describe the runs, not the lines)', () => {
    for (const l of IMAGE_LINKS) {
      const line = imageLines(l)[2]
      for (const id of l.shown) {
        const v = l.imageTokens.find((t) => t.run === id)?.value
        if (v === null || v === undefined) continue
        expect(line, l.name).toMatch(new RegExp(` ${v}[,;.]`))
      }
    }
    expect(imageLines('overlay=off')[2]).toMatch(/Image tokens per request: RNGD ×4 280, RTX PRO 6000 ×4 276/)
  })

  it('before a custom Y\'s formula and the rack power, as D70 orders them', () => {
    expect(imageLines("s4-image's default", { rack: { rackKw: 15 } })[2]).toMatch(/\. Image tokens per request: [^.]+\. Server power: .+\. Rack power: 15 kW\.$/)
    const custom = readCustomY({ y: 'custom', fy: 'out * 2' })
    expect(imageLines("s4-image's default", { y: customMetric(custom), custom: { custom, rows: [] } })[2]).toMatch(/\. Image tokens per request: [^.]+\. Formula: y = out \* 2\.$/)
  })
})

// B2 task 7 (plan L11): the caption under the chart. Line one is what was compared, written from line 2's own parts;
// line two is line 3 as written. It writes a figure exactly when the chart shows none (the plan's Codex review, #6): on
// "vs" and Pick runs… the chart's number stands for it, Across releases never has one on the chart, and neither has X
// as Concurrency. The expected words are the prototype's (reports/column-layout-b2.md, "The head's wording, state by
// state"), at the fixtures' dates; "The arrow compares" is reworded so it is true where the kit leaves a short arrow out.
describe('buildBasis: the caption under the chart (B2 L11)', () => {
  const caption = (b: Basis) => b.caption.map((parts) => parts.map((p) => p.text).join('')) as [string, string]
  const onChart = (i: BasisInput, figureOnChart: boolean) => buildBasis({ ...i, figureOnChart })
  type ReleasesCompare = Extract<BasisCompare, { view: 'releases' }>
  const releasesInput = (settings: Record<string, string>, o: Partial<ReleasesCompare> = {}): BasisInput => {
    const { s, shown } = resolveReleases(settings, R_LOADED)
    const drawn = shownPoints(shown, R_LOADED, s.shape!)
    const compare: ReleasesCompare = { view: 'releases', count: shown.releases?.count, changes: shownChanges(shown, drawn, s.y, s.slo, R_CTX), missing: shown.releases?.missing ?? [], absent: [], ...o }
    return { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare, generated: R_INDEX.generated, ctx: ctxOf(settings) }
  }
  const runsInput = (settings: Record<string, string>): BasisInput => {
    const { s, shown } = resolveReleases(settings, P_LOADED)
    const ctx = ctxOf(settings)
    const multiple = shownMultiple(shown, shownPoints(shown, P_LOADED, s.shape!), s.y, s.slo, ctx)
    return { model: s.model, task: s.task, shape: s.shape, y: s.y, slo: s.slo, runs: shown.runs, compare: { view: 'runs', lead: shown.lead, against: shown.against, multiple }, generated: R_INDEX.generated, ctx }
  }
  const RNGD = 'RNGD ×4, furiosa-llm 2026.4.0'
  const RTX = 'RTX PRO 6000 ×2, vLLM 0.12.0'
  const SIX = 'RNGD ×2, furiosa-llm 2026.3.0; RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0; RNGD ×4, furiosa-llm 2026.4.0; H100 80GB HBM3 ×1, vLLM 0.12.0; H200 ×1, vLLM 0.12.0; RTX PRO 6000 ×2, vLLM 0.12.0'

  it('the default pair: the runs, no multiple (the chart’s number says it); line two is line 3 as written', () => {
    const b = onChart(inputOf(PAIR), true)
    expect(caption(b)).toEqual([`${RNGD} vs ${RTX}`, text(b)[2]])
    expect(caption(b)[1]).toBe('Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')
    expect(b.caption[0].some((p) => p.kind === 'multiple')).toBe(false)
  })
  it('Across releases: the change figures stay, without the metric’s words the title says', () => {
    const b = onChart(releasesInput(settingsOf(releasesLink('three releases (gemma').new)), false)
    expect(caption(b)).toEqual([
      'RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.29× from 2026.3.0, 1.88× since 2026.2.0, at 20 tok/s per user',
      'Runs measured 10 Aug to 3 Nov 2026. Data as of 13 Dec 2026. No ×4 run of this model on 2026.3.0b3 and 2026.3.0b1. Server power: RNGD 3 kW.',
    ])
    expect(b.caption[0].filter((p) => p.kind === 'multiple').map((p) => p.text)).toEqual(['1.29×', '1.88×'])
    // The chart never shows a release figure, and a flag that says otherwise cannot take them away.
    expect(caption(onChart(releasesInput(settingsOf(releasesLink('three releases (gemma').new)), true))[0]).toBe(caption(b)[0])
    // Two releases, one figure; X as Concurrency (the figures read at TPS / User, Codex 6): the same words.
    expect(caption(onChart(releasesInput(settingsOf(releasesLink('two releases, both measured').new)), false))[0]).toBe(
      'RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0 → 1.07× from 2026.3.0, at 20 tok/s per user',
    )
  })
  it('one release: line 2 as written, said once', () => {
    const b = onChart(releasesInput(settingsOf(releasesLink('the count row picks ×8').new)), false)
    expect(caption(b)[0]).toBe('RNGD ×8, furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.')
  })
  it('no multiple: the runs and why there is none, word for word', () => {
    const b = onChart(inputOf(link('RNGD has a batch exactly at the SLO')), false)
    expect(caption(b)[0]).toBe(`${RNGD} vs ${RTX}. No multiple: RTX PRO 6000 ×2 was not measured at 20 tok/s per user.`)
    expect(caption(b)[0]).toBe(text(b)[1])
  })
  it('Pick runs… with six runs: every run, then which two the chart’s multiple compares, with no figure', () => {
    const b = onChart(runsInput(settingsOf(picksLink('six runs across four hardware').new)), true)
    expect(caption(b)[0]).toBe(`${SIX}. The multiple on the chart compares RNGD ×2 with H200 ×1.`)
    expect(caption(b)[1]).toMatch(/^Runs measured 15 Sep, 24 Nov and 25 Nov 2026. Data as of 13 Dec 2026. Server power: RNGD 3 kW, H100 10\.2 kW, H200 10\.2 kW, RTX PRO 6000 6\.5 kW\.$/)
    expect(caption(b)[0]).not.toMatch(/arrow|×\s|→/)
  })
  it('Pick runs… with the lead and its reference alone: as the default pair', () => {
    expect(caption(onChart(runsInput(settingsOf(picksLink('two ticks with vs').new)), true))[0]).toBe(`${RNGD} vs ${RTX}`)
  })
  it('Image + text: the runs; line two names the image tokens', () => {
    const l = imageLink("s4-image's default")
    const drawn = imageDrawn(l)
    const s = imageScenario(l.settings)
    const ctx = imageCtx(l.settings)
    const multiple = multipleAtSlo(drawn[0]!.points, drawn[1]!.points, [drawn[0]!.run, drawn[1]!.run], metric(l.y), 20, ctx)
    const b = onChart(
      { model: l.model, task: 'image-text', shape: l.shape, y: metric(l.y), slo: 20, runs: drawn.map((d) => d.run), compare: { view: 'vs', multiple, absent: [] }, generated: I_INDEX.generated, ctx, imageTokens: imageTokenMap(s, drawn) },
      true,
    )
    expect(caption(b)).toEqual([
      'RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×4, vLLM 0.12.0',
      'Runs measured 24 Nov and 25 Nov 2026. Data as of 13 Dec 2026. Image tokens per request: RNGD ×4 280, RTX PRO 6000 ×4 276. Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.',
    ])
  })
  it('a custom formula: the runs; line two the formula and its parameters; a parameter missing: why there is no multiple', () => {
    const settings = { y: 'custom', fname: 'Tokens per dollar', fy: 'out * a', 'p.a.RNGD.4': '2', 'p.a.RTX-PRO-6000.2': '1' }
    const custom = readCustomY(settings)
    const y = customMetric(custom)
    const b = onChart(inputOf(PAIR, { y, multiple: multipleOf(PAIR, y), custom: { custom, rows: parameterRows(PAIR.shown.map(run), custom) } }), true)
    expect(caption(b)).toEqual([`${RNGD} vs ${RTX}`, 'Runs measured 3 Nov and 10 Nov 2026. Data as of 11 Dec 2026. Formula: y = out * a. Parameter a: RNGD ×4 2, RTX PRO 6000 ×2 1.'])
    const gap = readCustomY({ fy: 'out * a', 'p.a.RNGD.4': '2' })
    const gy = customMetric(gap)
    const missing = onChart(inputOf(PAIR, { y: gy, multiple: multipleOf(PAIR, gy), custom: { custom: gap, rows: parameterRows(PAIR.shown.map(run), gap) } }), false)
    expect(caption(missing)[0]).toBe(`${RNGD} vs ${RTX}. No multiple: RTX PRO 6000 ×2 has no value for parameter a.`)
  })
  it('X as Concurrency: the chart shows no number, so the caption keeps line 2 as written, figure and all', () => {
    const b = onChart(inputOf(link('X as concurrency')), false)
    expect(caption(b)[0]).toBe(text(b)[1])
    expect(caption(b)[0]).toBe(`${RNGD} vs ${RTX} → 2.0× the tokens per second per kW at 20 tok/s per user`)
    expect(b.caption[0].filter((p) => p.kind === 'multiple').map((p) => p.text)).toEqual(['2.0×'])
  })
  it('Pick runs… with three runs on X as Concurrency: line 2 as written, never a sentence about the chart', () => {
    const settings = { ...settingsOf(picksLink('three hardware; vs is the second GPU').new), x: 'conc' }
    const b = onChart(runsInput(settings), false)
    expect(caption(b)[0]).toBe(text(b)[1])
    expect(caption(b)[0]).toMatch(/\. RNGD ×4 against RTX PRO 6000 ×2 → \d\.\d× the tokens per second per kW at 20 tok\/s per user\.$/)
    expect(caption(b)[0]).not.toMatch(/on the chart|arrow/)
  })
  it('the figure goes only with the chart’s number: the flag left out keeps it', () => {
    const i = inputOf(PAIR)
    expect(caption(buildBasis(i))[0]).toBe(text(buildBasis(i))[1])
    expect(caption(onChart(i, true))[0]).not.toContain('2.0×')
  })
  it('a swapped count is said with its run in the caption too', () => {
    const [r] = PAIR.shown as [string]
    expect(caption(onChart(inputOf(PAIR, { asked: { [r]: 8 } }), true))[0]).toBe(`RNGD ×4 (×8 not measured), furiosa-llm 2026.4.0 vs ${RTX}`)
  })
  it('no run ticked; a side with no run; the scaling sentence after the runs', () => {
    expect(caption(onChart(runsInput({ model: 's3-picks', view: 'runs', on: '' }), false))[0]).toBe('No run ticked.')
    expect(caption(onChart(inputOf(link('a model with no RTX PRO 6000 run'), { absent: ['RTX PRO 6000'] }), false))[0]).toBe(
      `${RNGD}. No RTX PRO 6000 run for this model and shape.`,
    )
    const scaled = link('Output TPS per 8-card server')
    const b = onChart(inputOf(scaled), true)
    expect(text(b)[1]).toMatch(/ → \d\.\d× the output tokens per second per 8-card server at 20 tok\/s per user\. Output TPS, Total TPS and Power are scaled/)
    expect(caption(b)[0]).toBe(`${RNGD} vs ${RTX}. Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).`)
  })
  it('every sample basis: the caption’s run parts are line 2’s, in order, and its line two is line 3, whether or not the chart shows the number', () => {
    const inputs: [string, BasisInput][] = [
      ...OLD.links.map((l): [string, BasisInput] => [l.name, inputOf(l)]),
      ...R_LINKS.map((l): [string, BasisInput] => [l.name, releasesInput(settingsOf(l.new))]),
      ...P_LINKS.map((l): [string, BasisInput] => [l.name, runsInput(settingsOf(l.new))]),
    ]
    expect(inputs.length).toBeGreaterThan(60)
    const runsOf = (parts: readonly BasisPart[]) => parts.flatMap((p) => (p.kind === 'run' ? [[p.runId, p.text]] : []))
    for (const [name, i] of inputs)
      for (const flag of [true, false]) {
        const b = onChart(i, flag)
        expect(runsOf(b.caption[0]), name).toEqual(runsOf(b.lines[1]))
        expect(b.caption[1], name).toEqual(b.lines[2])
        // No figure beside the chart's own; every figure where the chart shows none.
        const figures = b.caption[0].filter((p) => p.kind === 'multiple')
        if (!flag) expect(figures, name).toEqual(b.lines[1].filter((p) => p.kind === 'multiple'))
        else if (i.compare.view !== 'releases') expect(figures, name).toEqual([])
      }
  })
})
