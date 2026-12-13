import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { INDEX, link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { findMetric, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { multipleAtSlo, type Multiple } from '../slo'
import { basisText, buildBasis, measuredDay, type Basis, type BasisInput } from './basis'

// The three basis lines over the chart (D25, plan task 8). Expected figures come from the samples and the old page's
// facts (Codex 8: the default pair reads 2.0×, derived from the runs, not the plan's example).

const metric = (id: string) => findMetric(id) as MetricDef
const ctxOf = (settings: Record<string, string> = {}): MetricContext => ({ serverPower: serverPower(settings), scale: 'measured' })
const multipleOf = (l: OldLink, y = metric(l.y), slo = l.slo, ctx = ctxOf(l.settings)): Multiple => {
  const [r, g] = l.shown as [string, string]
  return multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], y, slo, ctx)
}
// The basis of an old link's pair, read as the page reads it: the link's model, shape, Y, SLO and server power.
const inputOf = (l: OldLink, o: Partial<BasisInput> = {}): BasisInput => ({
  model: l.model,
  task: 'text',
  shape: l.shape,
  y: metric(l.y === 'custom' ? 'tps_kw' : l.y),
  slo: l.slo,
  runs: l.shown.map(run),
  absent: [],
  multiple: l.shown.length === 2 ? multipleOf(l) : undefined,
  generated: INDEX.generated,
  ctx: ctxOf(l.settings),
  ...o,
})
const text = (b: Basis) => basisText(b)
const PAIR = link('the default pair')

describe('buildBasis: line 1, what is shown', () => {
  it('model · task · shape, the shape as the Shape control names it', () => {
    expect(text(buildBasis(inputOf(PAIR)))[0]).toBe('gemma-4-31B-it-FP8-block · Text · 1024/1024')
    expect(text(buildBasis(inputOf(link('another shape asked'))))[0]).toBe('gemma-4-31B-it-FP8-block · Text · 2048/128')
  })
})

describe('buildBasis: line 2, the comparison', () => {
  it('the default pair: both runs with count and version, then the multiple read from the runs (2.0×, Codex 8)', () => {
    const b = buildBasis(inputOf(PAIR))
    expect(PAIR.multipleText).toBe('2.0×')
    expect(text(b)[1]).toBe(
      'RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user',
    )
  })
  it('a swapped count is said with the run: "RNGD ×8 (×16 not measured)"; both sides when both were swapped (13 Dec)', () => {
    const [r, g] = PAIR.shown as [string, string]
    const one = buildBasis(inputOf(PAIR, { asked: { [r]: 8 } }))
    expect(text(one)[1]).toMatch(/^RNGD ×4 \(×8 not measured\) · furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2 · vLLM 0\.12\.0 → 2\.0×/)
    const two = buildBasis(inputOf(PAIR, { asked: { [r]: 8, [g]: 4 } }))
    expect(text(two)[1]).toMatch(/^RNGD ×4 \(×8 not measured\) · furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×2 \(×4 not measured\) · vLLM 0\.12\.0 → /)
    // The run's link part carries it, so the copied text has it too.
    expect(two.lines[1].filter((p) => p.kind === 'run').map((p) => p.text)).toEqual([
      'RNGD ×4 (×8 not measured) · furiosa-llm 2026.4.0',
      'RTX PRO 6000 ×2 (×4 not measured) · vLLM 0.12.0',
    ])
    // Nothing asked: no note.
    expect(text(buildBasis(inputOf(PAIR, { asked: {} })))[1]).not.toContain('not measured)')
  })
  it('the run names are parts of their own, with the run id, so the screen can link them', () => {
    const parts = buildBasis(inputOf(PAIR)).lines[1]
    expect(parts.filter((p) => p.kind === 'run')).toEqual([
      { kind: 'run', runId: PAIR.shown[0], text: 'RNGD ×4 · furiosa-llm 2026.4.0' },
      { kind: 'run', runId: PAIR.shown[1], text: 'RTX PRO 6000 ×2 · vLLM 0.12.0' },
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
      // Accepted differences (task 2, task 3): custom Y is drawn as TPS per kW, 8card as measured, X as Concurrency
      // keeps the header's multiple (decision 3).
      if (l.y === 'custom' || l.settings.scale === '8card' || l.x === 'conc' || l.shown.length !== 2) continue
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
      'RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0. No multiple: RTX PRO 6000 ×2 was not measured at 20 tok/s per user.',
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
    expect(line).toBe('RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0')
  })
  it('while the run files load: the runs, no multiple yet', () => {
    expect(text(buildBasis(inputOf(PAIR, { multiple: undefined })))[1]).toBe('RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0')
  })
  it('counts differ on a metric shown as measured (Output TPS, Total TPS, Power): said once, in words', () => {
    const out = link('Output TPS as measured, counts differ')
    expect(text(buildBasis(inputOf(out)))[1]).toBe(
      'RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0 → 1.8× the output tokens per second at 20 tok/s per user. Device counts differ; Output TPS is as measured, not scaled to one count.',
    )
    for (const [y, label] of [['total', 'Total TPS'], ['power', 'Power']] as const) {
      expect(text(buildBasis(inputOf(PAIR, { y: metric(y), multiple: multipleOf(PAIR, metric(y)) })))[1], y).toBe(
        `RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0. Device counts differ; ${label} is as measured, not scaled to one count.`,
      )
    }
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
      'RNGD ×4 · furiosa-llm 2026.4.0. No RTX PRO 6000 run for this model and shape.',
    )
  })
  it('no RNGD run, and no run at all', () => {
    const rtx = run(PAIR.shown[1] as string)
    expect(text(buildBasis(inputOf(PAIR, { runs: [rtx], absent: ['RNGD'], multiple: undefined })))[1]).toBe(
      'RTX PRO 6000 ×2 · vLLM 0.12.0. No RNGD run for this model and shape.',
    )
    expect(text(buildBasis(inputOf(PAIR, { runs: [], absent: ['RNGD', 'RTX PRO 6000'], multiple: undefined })))[1]).toBe(
      'No RNGD or RTX PRO 6000 run for this model and shape.',
    )
  })
  it('a winning layout run is named with its layout (answer 6)', () => {
    const l = link('Best per side scores layout runs too')
    expect(text(buildBasis(inputOf(l)))[1]).toMatch(/^RNGD ×4 tp2-dp2 · furiosa-llm 2026\.4\.0 vs RTX PRO 6000 ×1 · vLLM 0\.12\.0 → 2\.4× /)
  })
  it('an SLO that is not a whole number is written as given', () => {
    expect(text(buildBasis(inputOf(link('SLO 81.4'))))[1]).toMatch(/→ 2\.2× the tokens per second per kW at 81\.4 tok\/s per user$/)
  })
})

describe('buildBasis: line 3, dates and server power', () => {
  it('the runs’ measured dates and the data’s date, in UTC; server power where the metric divides by it', () => {
    expect(text(buildBasis(inputOf(PAIR)))[2]).toBe(
      'Runs measured 3 Nov and 10 Nov 2026 · data as of 11 Dec 2026 · server power: RNGD 3 kW, RTX PRO 6000 6.5 kW',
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
    expect(text(buildBasis(inputOf(l)))[2]).toMatch(/ · server power: RNGD 4 kW, RTX PRO 6000 7 kW$/)
    expect(text(buildBasis(inputOf(PAIR, { ctx: ctxOf({ kw_rngd: '2.5' }) })))[2]).toMatch(/server power: RNGD 2\.5 kW, RTX PRO 6000 6\.5 kW$/)
  })
  it('no server power for a metric that does not divide by it', () => {
    for (const y of ['tpw', 'out', 'total', 'ttft50', 'tpot50', 'power']) {
      expect(text(buildBasis(inputOf(PAIR, { y: metric(y), multiple: undefined })))[2], y).toBe('Runs measured 3 Nov and 10 Nov 2026 · data as of 11 Dec 2026')
    }
  })
  it('one run; both on one day; across a year', () => {
    const r = run(PAIR.shown[0] as string)
    const same = { ...run(PAIR.shown[1] as string), date: '2026-11-03T22:10:00+00:00' }
    const lastYear = { ...r, date: '2025-12-30T03:00:00+00:00' }
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split(' · ')[0]
    expect(line([r])).toBe('Run measured 3 Nov 2026')
    expect(line([r, same])).toBe('Runs measured 3 Nov 2026')
    expect(line([lastYear, r])).toBe('Runs measured 30 Dec 2025 and 3 Nov 2026')
  })
  it('a run with no date: the dated one, then which run has none', () => {
    const [r, g] = PAIR.shown.map(run) as [RunSummary, RunSummary]
    const line = (runs: RunSummary[]) => text(buildBasis(inputOf(PAIR, { runs, multiple: undefined })))[2].split(' · ')[0]
    expect(line([r, { ...g, date: null }])).toBe('Run measured 3 Nov 2026; no date recorded for RTX PRO 6000 ×2')
    expect(line([{ ...r, date: '' }, g])).toBe('Run measured 10 Nov 2026; no date recorded for RNGD ×4')
    expect(line([{ ...r, date: null }, { ...g, date: 'not a date' }])).toBe('No date recorded for RNGD ×4 or RTX PRO 6000 ×2')
    expect(line([{ ...r, date: null }])).toBe('No date recorded for RNGD ×4')
  })
  it('no “data as of” when the index has no readable stamp', () => {
    expect(text(buildBasis(inputOf(PAIR, { generated: '' })))[2]).toBe('Runs measured 3 Nov and 10 Nov 2026 · server power: RNGD 3 kW, RTX PRO 6000 6.5 kW')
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
