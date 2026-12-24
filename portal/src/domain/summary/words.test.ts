// RNGD vs GPU's panel words (slice 5, plan task 5; D96 to D98, D100 (3), (7), (8); Codex #21): the title, the caption,
// "How this is calculated", the key and the empty lines, for every metric, each Devices rule, a changed server power and
// kw_other. Expected values: the old texts by hand (summary.js:130-144, common.js:419-438). Every reference link is in
// links.test.ts.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { rank } from './rank'
import { readSummary, resolveSummary } from './state'
import { loadedOf, madeFile, madeIndex, madeRun, type MadeSite } from './summary.testing'
import { chartNotes, panelWords, scenarioSentence } from './words'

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
    expect(w.caption).toBe(`Text, 1024 input and 1024 output tokens. 8-card server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW.${MATCH} ≥ = lower bound.`)
  })
  it('a changed server power and SLO', () => {
    const w = words(RTX, { kw_rngd: '4', kw_rtx: '7.5', slo: '15' })
    expect(w.title).toBe('Throughput per kW, every user at ≥ 15 tok/s')
    expect(w.caption).toBe(`Text, 1024 input and 1024 output tokens. 8-card server power, RNGD: 4 kW, RTX PRO 6000: 7.5 kW.${MATCH} ≥ = lower bound.`)
  })
  it('Users per rack names the rack power in its title', () => {
    expect(words(RTX, { metric: 'rack', rack: '13' }).title).toBe('Users per 13 kW rack, every user at ≥ 20 tok/s')
  })
  it('Best per side and a count say so', () => {
    expect(words(RTX, { metric: 'tps', dev: 'best' }).caption).toBe('Text, 1024 input and 1024 output tokens. Each side at its best device count by TPS per kW at 20 tok/s per user, the same for every metric.')
    const both = site([model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)])
    expect(words(both, { metric: 'tps', dev: '2' }).caption).toBe('Text, 1024 input and 1024 output tokens. ×2 on both sides.')
  })
  it('a metric without server power names none; one where lower is better says so at the end (D96, Codex #21)', () => {
    expect(words(RTX, { metric: 'users' }).caption).toBe(`Text, 1024 input and 1024 output tokens.${MATCH} ≥ = lower bound.`)
    expect(words(RTX, { metric: 'tpot' }).caption).toBe(`Text, 1024 input and 1024 output tokens.${MATCH} Lower is better.`)
    expect(words(RTX, { metric: 'tpu' }).caption).toBe(`Text, 1024 input and 1024 output tokens.${MATCH}`)
  })
  it('MI300X: no server power of its own, so only RNGD\'s; with kw_other, its own, by its name (D98, D100 (8))', () => {
    const mi = site([model('m', 'RNGD', 8), model('m', 'MI300X', 8)])
    expect(words(mi).caption).toBe(`Text, 1024 input and 1024 output tokens. 8-card server power, RNGD: 3 kW.${MATCH} ≥ = lower bound.`)
    expect(words(mi, { kw_other: '7' }).caption).toBe(`Text, 1024 input and 1024 output tokens. 8-card server power, RNGD: 3 kW, MI300X: 7 kW.${MATCH} ≥ = lower bound.`)
  })
  it('an H100: the hardware\'s own name, as the power panel has it (Codex on task 4, L2; the old page wrote its family\'s)', () => {
    const h = site([model('m', 'RNGD', 8), model('m', 'H100-80GB-HBM3', 8)])
    expect(words(h).caption).toBe(`Text, 1024 input and 1024 output tokens. 8-card server power, RNGD: 3 kW, H100 80GB HBM3: 10.2 kW.${MATCH} ≥ = lower bound.`)
  })
  it('an RTX card with no figure of its own: named in the caption, and the method says whose figure it takes, unless one was typed (Codex on task 4, L2)', () => {
    const r = site([model('m', 'RNGD', 8), model('m', 'RTX-4090', 8)])
    const line = 'RTX 4090 has no server power figure of its own, so it takes the one of RTX PRO 6000.'
    expect(words(r).caption).toContain(' 8-card server power, RNGD: 3 kW, RTX 4090: 6.5 kW.')
    expect(words(r).method).toContain(line)
    expect(words(r, { kw_rtx: '2' }).caption).toContain('RTX 4090: 2 kW.')
    // A figure given is the reader's own, the default's 6.5 included; one the page can't read is not a figure.
    expect(words(r, { kw_rtx: '6.5' }).caption).toContain('RTX 4090: 6.5 kW.')
    for (const kw_rtx of ['0', '-1', 'x', '']) expect(words(r, { kw_rtx }).method, kw_rtx).toContain(line)
    for (const w of [words(r, { kw_rtx: '2' }), words(r, { kw_rtx: '6.5' }), words(r, { kw_rtx: '6.50' }), words(r, { metric: 'tps' }), words(RTX), words(site([model('m', 'RNGD', 8), model('m', 'H100-80GB-HBM3', 8)]))]) expect(w.method.join(' ')).not.toContain('of its own')
  })
  it('Best per side where the GPU has no server power: which count that side is at, and why (Codex on task 4, L5)', () => {
    const mi = site([model('m', 'RNGD', 8), model('m', 'MI300X', 8), model('m', 'MI300X', 4)])
    const at = (settings: Record<string, string>) => words(mi, { metric: 'tps', dev: 'best', ...settings }).caption
    expect(at({})).toBe('Text, 1024 input and 1024 output tokens. RNGD at its best device count by TPS per kW at 20 tok/s per user; MI300X at its smallest measured count, since it has no server power figure. The same for every metric.')
    expect(at({ kw_other: '7' })).toBe('Text, 1024 input and 1024 output tokens. Each side at its best device count by TPS per kW at 20 tok/s per user, the same for every metric.')
    const s = resolveSummary(madeIndex(mi), {}, readSummary({ metric: 'tps', dev: 'best' }), {})
    expect(rank(s, loadedOf(mi))?.rows[0]?.gpu.n).toBe(4)
  })
  it('Embedding and Rerank: the shape in words, a full stop', () => {
    const at = { task: 'rerank', shapes: ['512/0#10'] }
    const rr = site([model('m', 'RNGD', 2, at), model('m', 'RTX-PRO-6000', 2, at)])
    const w = words(rr, { task: 'rerank' })
    expect(w.title).toBe('Documents scored per second')
    expect(w.caption).toBe(`Rerank, 512 input tokens, 10 documents per query.${MATCH}`)
  })
})

describe('the scenario sentence and the lines over it (layout plan, task 4)', () => {
  it('says what the numbers are, for each task', () => {
    expect(scenarioSentence('text', '128/2048')).toBe('Text, 128 input and 2048 output tokens.')
    expect(scenarioSentence('image-text', '768/1024@512x512')).toBe('Image + text, 768 input and 1024 output tokens, with a 512×512 image.')
    expect(scenarioSentence('embedding', '512/0#1')).toBe('Embedding, 512 input tokens, 1 text per request.')
    expect(scenarioSentence('embedding', '512/0#16')).toBe('Embedding, 512 input tokens, 16 texts per request.')
    expect(scenarioSentence('rerank', '256/0#10')).toBe('Rerank, 256 input tokens, 10 documents per query.')
  })
  it('Best per side on a metric read at no SLO still names the SLO, and no server power (Codex on the plan, #3)', () => {
    const caption = words(RTX, { metric: 'tps', dev: 'best', slo: '35' }).caption
    expect(caption).toContain('at 35 tok/s per user')
    expect(caption).not.toContain('kW:')
    expect(caption).not.toContain('server power')
  })
  const notes = (s: MadeSite, settings: Record<string, string>) => {
    const x = resolveSummary(madeIndex(s), {}, readSummary(settings), settings)
    const row = rank(x, loadedOf(s))?.rows[0]
    return row && chartNotes(x, row, undefined)
  }
  it('a count the GPU lacks is said under "Same as RNGD" alone; the GPU by its own name', () => {
    expect(notes(RTX, { metric: 'tps' })).toEqual({ missing: 'RTX PRO 6000 has no ×8 run for this model with these settings; ×2 is shown.', none: undefined })
    expect(notes(RTX, { metric: 'tps', dev: 'best' })?.missing).toBeUndefined()
    expect(notes(site([model('m', 'RNGD', 8), model('m', 'RTX-4090', 4)]), { metric: 'tps' })?.missing).toBe('RTX 4090 has no ×8 run for this model with these settings; ×4 is shown.')
  })
  it('a model with no multiple: why, once', () => {
    const s = { runs: [model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)], files: { 'RNGD-2-m-': madeFile([{ conc: 1, out: 100, tpot: 0 }]), 'RTX-PRO-6000-2-m-': madeFile([{ conc: 1, out: 100 }]) } }
    expect(notes(s, { metric: 'tpot' })).toEqual({ missing: undefined, none: 'No batch has a value above zero on both sides, so there is no multiple.' })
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
  // RNGD can have every run of the selection and still have nothing to rank against, so the line says what no model has
  // and under what: the counts where one count is set for both sides, and the SLO where the metric reads at it (Codex on
  // task 3, #6). "With these settings": another version or shape may have one.
  it('a ranked page has none; nothing ranked: which two sides no model has a result for, and at what count and SLO', () => {
    expect(words(RTX).empty).toBeUndefined()
    const apart = site([model('a', 'RNGD', 8), model('b', 'RTX-PRO-6000', 8), model('b', 'RNGD', 4)])
    expect(words(apart, { dev: '8' }).empty).toBe('With these settings, no model has a result for both RNGD and RTX PRO 6000 at ×8 and 20 tok/s per user.')
    expect(words(apart, { dev: '8', metric: 'tps' }).empty).toBe('With these settings, no model has a result for both RNGD and RTX PRO 6000 at ×8.')
    const never = site([model('a', 'RNGD', 8), model('b', 'RTX-PRO-6000', 8)])
    expect(words(never).empty).toBe('With these settings, no model has a result for both RNGD and RTX PRO 6000 at 20 tok/s per user.')
    expect(words(never, { metric: 'tps' }).empty).toBe('With these settings, no model has a result for both RNGD and RTX PRO 6000.')
    expect(words(site([model('m', 'RNGD', 8)])).empty).toBe('No GPU has results for this task and shape.')
  })
  it('featured with none of them ranked: said as that; a search that finds nothing says so in its own line', () => {
    const s = { ...RTX, featured: { default: ['other'] } }
    expect(words(s).empty).toBe('With these settings, no featured model has a result for both RNGD and RTX PRO 6000 at 20 tok/s per user.')
    expect(words(s, { show: 'all' }).empty).toBeUndefined()
    expect(words(s, { q: 'zzz' }).empty).toBeUndefined()
    expect(words(RTX, { q: 'zzz' }).empty).toBeUndefined()
  })
  it('no RNGD platform at the shape: "No RNGD results for this task and shape.", since another shape may have some', () => {
    expect(words(site([model('m', 'RTX-PRO-6000', 2)])).empty).toBe('No RNGD results for this task and shape.')
  })
})

// Codex on layout task 5: a side whose server draws more than the rack has reads 0 users on every row, and no model has a
// multiple. The page says which side doesn't fit, and why.
describe('a rack too small for one server', () => {
  const at = (settings: Record<string, string>, s = RTX) => words(s, { metric: 'rack', ...settings }).noFit
  it('names the side that does not fit, or both, with the figures; nothing where both fit, or on another metric', () => {
    expect(at({ rack: '5' })).toBe('No RTX PRO 6000 server fits in the rack: an 8-card server draws 6.5 kW and the rack has 5 kW.')
    expect(at({ rack: '7', kw_rngd: '8' })).toBe('No RNGD server fits in the rack: an 8-card server draws 8 kW and the rack has 7 kW.')
    expect(at({ rack: '2' })).toBe('No server fits in the rack: an 8-card RNGD server draws 3 kW, an 8-card RTX PRO 6000 server 6.5 kW, and the rack has 2 kW.')
    expect(at({ rack: '6.5' })).toBeUndefined()
    expect(at({ rack: '2', metric: 'users' })).toBeUndefined()
  })
  it('a GPU with no server power figure is not said not to fit', () => {
    const mi = site([model('m', 'RNGD', 8), model('m', 'MI300X', 8)])
    expect(at({ rack: '5' }, mi)).toBeUndefined()
    expect(at({ rack: '2' }, mi)).toBe('No RNGD server fits in the rack: an 8-card server draws 3 kW and the rack has 2 kW.')
  })
  it('the users of a side that does not fit are 0, not "at least 0"', () => {
    const settings = { metric: 'rack', rack: '5' }
    const x = resolveSummary(madeIndex(RTX), {}, readSummary(settings), settings)
    expect(rank(x, loadedOf(RTX))?.rows.map((r) => [r.rngd.ge, r.gpu.v, r.gpu.ge, r.values.gpu, r.multiple])).toEqual([[true, 0, false, '0 ×2', '—']])
  })
})
