// RNGD vs GPU's panel words (slice 5, plan task 5; D96 to D98, D100 (3), (7), (8); Codex #21): the title, the caption,
// "How this is calculated", the key and the empty lines, for every metric, each Devices rule, a changed server power and
// kw_other. Expected values: the old texts by hand (summary.js:130-144, common.js:419-438). Every reference link is in
// links.test.ts.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { rank } from './rank'
import { readSummary, resolveSummary } from './state'
import { loadedOf, madeFile, madeIndex, madeRun, type MadeSite } from './summary.testing'
import { panelWords } from './words'

const model = (name: string, hw: string, n: number, extra: Partial<RunSummary> = {}) => madeRun(`${hw}-${n}-${name}-${extra.ver ?? ''}`, hw, n, { model: name, ...extra })
const file = () => madeFile([{ conc: 1, out: 100 }, { conc: 8, out: 400 }])
function site(runs: RunSummary[]): MadeSite {
  return { runs, files: Object.fromEntries(runs.map((r) => [r.id, file()])) }
}
function words(s: MadeSite, settings: Record<string, string> = {}) {
  const x = resolveSummary(madeIndex(s), s.featured ?? {}, readSummary(settings), settings)
  return panelWords(x, rank(x, loadedOf(s)))
}
const RTX = site([model('m', 'RNGD', 8), model('m', 'RTX-PRO-6000', 2)])
const MATCH = " Both sides at RNGD's device count (the GPU at its nearest measured count where it lacks it, marked)."

describe('the title and caption (summary.js:131-138)', () => {
  it('the default: TPS per kW at SLO, with both server powers and the bound line', () => {
    const w = words(RTX)
    expect(w.title).toBe('Throughput per kW, every user at ≥ 20 tok/s')
    expect(w.caption).toBe(`Text, 1024/1024 ISL/OSL. 8-card server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.${MATCH} ≥ = lower bound.`)
  })
  it('a changed server power and SLO', () => {
    const w = words(RTX, { kw_rngd: '4', kw_rtx: '7.5', slo: '15' })
    expect(w.title).toBe('Throughput per kW, every user at ≥ 15 tok/s')
    expect(w.caption).toBe(`Text, 1024/1024 ISL/OSL. 8-card server power: RNGD 4 kW, RTX PRO 6000 7.5 kW.${MATCH} ≥ = lower bound.`)
  })
  it('Users per rack names the rack power in its title', () => {
    expect(words(RTX, { metric: 'rack', rack: '13' }).title).toBe('Users per 13 kW rack, every user at ≥ 20 tok/s')
  })
  it('Best per side and a count say so', () => {
    expect(words(RTX, { metric: 'tps', dev: 'best' }).caption).toBe('Text, 1024/1024 ISL/OSL. Each side at its best device count by TPS per kW at the SLO, the same for every metric.')
    const both = site([model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)])
    expect(words(both, { metric: 'tps', dev: '2' }).caption).toBe('Text, 1024/1024 ISL/OSL. ×2 on both sides.')
  })
  it('a metric without server power names none; one where lower is better says so at the end (D96, Codex #21)', () => {
    expect(words(RTX, { metric: 'users' }).caption).toBe(`Text, 1024/1024 ISL/OSL.${MATCH} ≥ = lower bound.`)
    expect(words(RTX, { metric: 'tpot' }).caption).toBe(`Text, 1024/1024 ISL/OSL.${MATCH} Lower is better.`)
    expect(words(RTX, { metric: 'tpu' }).caption).toBe(`Text, 1024/1024 ISL/OSL.${MATCH}`)
  })
  it('MI300X: no server power of its own, so only RNGD\'s; with kw_other, its own, by its name (D98, D100 (8))', () => {
    const mi = site([model('m', 'RNGD', 8), model('m', 'MI300X', 8)])
    expect(words(mi).caption).toBe(`Text, 1024/1024 ISL/OSL. 8-card server power: RNGD 3 kW.${MATCH} ≥ = lower bound.`)
    expect(words(mi, { kw_other: '7' }).caption).toBe(`Text, 1024/1024 ISL/OSL. 8-card server power: RNGD 3 kW, MI300X 7 kW.${MATCH} ≥ = lower bound.`)
  })
  it('an H100: its family\'s name, as the old page wrote it', () => {
    const h = site([model('m', 'RNGD', 8), model('m', 'H100-80GB-HBM3', 8)])
    expect(words(h).caption).toBe(`Text, 1024/1024 ISL/OSL. 8-card server power: RNGD 3 kW, H100 10.2 kW.${MATCH} ≥ = lower bound.`)
  })
  it('Embedding and Rerank: the shape in words, a full stop, no "ISL/OSL"', () => {
    const at = { task: 'rerank', shapes: ['512/0#10'] }
    const rr = site([model('m', 'RNGD', 2, at), model('m', 'RTX-PRO-6000', 2, at)])
    const w = words(rr, { task: 'rerank' })
    expect(w.title).toBe('Documents scored per second')
    expect(w.caption).toBe(`Rerank, ISL 512, 10 documents / query.${MATCH}`)
  })
})

describe('"How this is calculated" (summary.js:135-137; D97, D100 (7))', () => {
  it('the how-line, then for an SLO metric the bound line', () => {
    expect(words(RTX).method).toEqual([
      'Output tokens/s per kW of an 8-card server, read at the batch where each user still gets 20 tok/s. ≥: still at or above 20 tok/s per user at the largest batch measured.',
      '“GPU ×8 not measured” after a name: the GPU was not measured at RNGD\'s device count.',
    ])
  })
  // Task 6 (task 5's open item, portal-orch's call of 14 Dec): the old sentence "Ranked at batch 1" was wrong. A model
  // is ranked by the geometric mean of its per-batch multiples over the batches where both sides have a value above zero
  // (pairRatio), and only where there is no such batch by its single value at batch 1 or the peak. Task 10 (Codex code
  // review 4): "where they share none" was wrong where both sides measured a batch but one read no value above zero
  // (s5-no-pairs on TPS / W). The sentence says what is done (an accepted
  // difference from the old page, REASONS.method).
  it('a per-batch metric: how it is ranked; no note sentences, the tiles say it in their line', () => {
    expect(words(RTX, { metric: 'tpot' }).method).toEqual([
      'Median TPOT in ms, lower is better. Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at batch 1 where there is no such batch; pick a model to see every batch.',
    ])
    expect(words(RTX, { metric: 'tps' }).method).toEqual([
      "Output tokens/s as measured on the run's devices. Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at the peak where there is no such batch; pick a model to see every batch.",
    ])
  })
  it('the hover hints, once each, only for notes on the rows shown; the count note first', () => {
    const at = (ver: string) => ({ ver })
    const s = site([
      model('a', 'RNGD', 2), model('a', 'RTX-PRO-6000', 2, at('0.11.0')),
      model('b', 'RNGD', 8), model('b', 'RTX-PRO-6000', 2, at('0.12.0')),
      model('c', 'RNGD', 4), model('c', 'RTX-PRO-6000', 2, at('0.12.0')),
    ])
    // Ranked a (2.17×), c (1.08×), b (0.54×): the count notes in the rows' order.
    expect(words(s, { show: 'all' }).method.slice(1)).toEqual([
      '“GPU ×4 not measured”, “GPU ×8 not measured” after a name: the GPU was not measured at RNGD\'s device count.',
      '“vLLM 0.11.0” after a name: not measured on the newest version.',
    ])
    expect(words(s, { show: 'all', dev: '2' }).method.slice(1)).toEqual(['“vLLM 0.11.0” after a name: not measured on the newest version.'])
    expect(words(s, { show: 'all', gpu: 'RTX-PRO-6000|vllm|0.12.0', dev: '2' }).method.slice(1)).toEqual([])
  })
})

describe('the key and the empty lines (summary.js:53, :141-144)', () => {
  it('RNGD\'s platform, then the GPU: "newest version per model" or the exact platform', () => {
    expect(words(RTX).key).toEqual(['RNGD, furiosa-llm 2026.4.0', 'RTX PRO 6000, newest version per model'])
    expect(words(RTX, { gpu: 'RTX-PRO-6000|vllm|0.12.0' }).key).toEqual(['RNGD, furiosa-llm 2026.4.0', 'RTX PRO 6000, vLLM 0.12.0'])
  })
  it('a ranked page has none; nothing ranked: "No RNGD points for this task and ISL/OSL."', () => {
    expect(words(RTX).empty).toBeUndefined()
    expect(words(site([model('m', 'RNGD', 8), model('m', 'MI300X', 8)])).empty).toBe('No RNGD points for this task and ISL/OSL.')
  })
  it('featured with none of them ranked: said as that; a search that finds nothing says so in its own line', () => {
    const s = { ...RTX, featured: { default: ['other'] } }
    expect(words(s).empty).toBe('No featured model was measured on both sides for this selection.')
    expect(words(s, { show: 'all' }).empty).toBeUndefined()
    expect(words(s, { q: 'zzz' }).empty).toBeUndefined()
    expect(words(RTX, { q: 'zzz' }).empty).toBeUndefined()
  })
  it('no RNGD platform at the shape: "No RNGD results for this task."', () => {
    expect(words(site([model('m', 'RTX-PRO-6000', 2)])).empty).toBe('No RNGD results for this task.')
  })
})
