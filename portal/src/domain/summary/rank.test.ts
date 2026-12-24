// RNGD vs GPU's ranking and its rows (slice 5, plan task 5; D86, D92, D95, D97; Codex #4): the order, each row's
// multiple, bound, values, notes and bars, Show and the search. Expected values: the old rules by hand (summary.js:89-127),
// and the old page's own code on made-up sites (old-viewer.testing.ts). Every reference link is in links.test.ts.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { readSummary, resolveSummary } from './state'
import { barLengths, barScale, comparisonLine, orderRanked, rank, rowNotes, valueText, type Side } from './rank'
import { loadedOf, madeFile, madeIndex, madeRun, oldOn, type MadeSite } from './summary.testing'

describe('the order (summary.js:96): ratio highest first, no ratio last, then by name', () => {
  const x = (model: string, ratio: number | null) => ({ model, ratio })
  it('highest first; a row with no multiple last, whatever its name', () => {
    expect(orderRanked([x('b', 1.2), x('a', null), x('c', 3), x('d', 0.5)]).map((r) => r.model)).toEqual(['c', 'b', 'd', 'a'])
  })
  it('equal ratios and no ratios by name as localeCompare orders them, so "a" comes before "Z" (Codex #4)', () => {
    expect(orderRanked([x('s5-tie-Z', 2), x('s5-tie-a', 2), x('Z', null), x('a', null)]).map((r) => r.model)).toEqual(['s5-tie-a', 's5-tie-Z', 'a', 'Z'])
  })
  it('returns a new list', () => {
    const list = [x('a', 1), x('b', 2)]
    orderRanked(list)
    expect(list.map((r) => r.model)).toEqual(['a', 'b'])
  })
})

describe('the bar scale (summary.js:102-103, :115; K14 answer)', () => {
  it.each([
    [[2.64, 2.6, 1.91], 2.64, 85 / 2.64],
    [[0.5, 0.8], 1, 60], // the largest multiple is at least 1; 85 is kept to 60
    [[4, 1], 4, 25], // 85 / 4 = 21.25, kept to 25
    [[null, 2], 2, 42.5], // a row with no multiple counts as 0
    [[], 1, 60],
  ] as const)('ratios %j: largest %d, GPU bar %d %%', (ratios, max, gpuLen) => {
    expect(barScale(ratios)).toEqual({ maxRatio: max, gpuLen })
  })
  it('the RNGD bar is the GPU bar × the multiple, kept between 0.2 % and 88 %; a row with no multiple has none', () => {
    expect(barLengths(2, 30)).toEqual({ rngd: 60, gpu: 30 })
    expect(barLengths(0.001, 30)).toEqual({ rngd: 0.2, gpu: 30 })
    expect(barLengths(3.89, 25)).toEqual({ rngd: 88, gpu: 25 })
    expect(barLengths(null, 30)).toEqual({ rngd: 0, gpu: 0 })
  })
})

const run = (hw: string, n: number, ver = hw.includes('RNGD') ? '2026.4.0' : '0.12.0') => madeRun(`${hw}-${n}-${ver}`, hw, n, { ver })
const sideOf = (r: RunSummary, v: number | null, ge = false): Side => ({ run: r, n: r.n, v, ge })

describe('a value as text (summary.js:105; D100 (10): one space before the count)', () => {
  it.each([
    [{ v: 3150.619, ge: true, n: 8 }, '≥3,151 ×8'],
    [{ v: 1194.14, ge: false, n: 2 }, '1,194 ×2'],
    [{ v: 0, ge: false, n: 4 }, '0 ×4'],
    [{ v: 12.345, ge: false, n: 1 }, '12.3 ×1'],
    [{ v: null, ge: false, n: 8 }, '— ×8'],
  ] as const)('%j: %s', (x, text) => {
    expect(valueText({ ...x, run: run('RNGD', x.n) })).toBe(text)
  })
  it('a layout that isn\'t the default after the count', () => {
    expect(valueText({ v: 1912, ge: true, n: 4, run: { layout: 'tp2-dp2' } })).toBe('≥1,912 ×4 tp2-dp2')
  })
})

describe('the notes after a name and the comparison line (summary.js:107-108, :123-124; D97)', () => {
  const r8 = run('RNGD', 8)
  const g2 = run('RTX-PRO-6000', 2)
  const g2old = run('RTX-PRO-6000', 2, '0.11.0')
  it('Same as RNGD with another count: "GPU ×8 not measured", and "(×8 not measured)" in the line', () => {
    expect(rowNotes(sideOf(r8, 1), sideOf(g2, 1), 'match', 'RTX-PRO-6000', '0.12.0')).toEqual([{ kind: 'nearest', text: 'GPU ×8 not measured' }])
    expect(comparisonLine(sideOf(r8, 1), sideOf(g2, 1), 'match', 'RTX-PRO-6000')).toBe('RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0')
  })
  it('Best per side with another count: no note, nothing in the line', () => {
    expect(rowNotes(sideOf(r8, 1), sideOf(g2, 1), 'best', 'RTX-PRO-6000', '0.12.0')).toEqual([])
    expect(comparisonLine(sideOf(r8, 1), sideOf(g2, 1), 'best', 'RTX-PRO-6000')).toBe('RNGD ×8 vs RTX PRO 6000 ×2, vLLM 0.12.0')
  })
  it('"newest per model" at an older version: "vLLM 0.11.0", before the count note', () => {
    expect(rowNotes(sideOf(r8, 1), sideOf(g2old, 1), 'match', 'RTX-PRO-6000', '0.12.0')).toEqual([
      { kind: 'older', text: 'vLLM 0.11.0' },
      { kind: 'nearest', text: 'GPU ×8 not measured' },
    ])
  })
  it('a layout that isn\'t the default is named after its count, on either side; the count the GPU lacks is a count alone', () => {
    const at = (r: RunSummary, layout: string) => sideOf({ ...r, layout }, 1)
    expect(comparisonLine(at(r8, 'tp2-dp4'), at(g2, 'tp2'), 'match', undefined)).toBe('RNGD ×8 tp2-dp4 vs RTX PRO 6000 ×2 tp2 (×8 not measured)')
    expect(rowNotes(at(r8, 'tp2-dp4'), at(g2, 'tp2'), 'match', undefined, undefined)).toEqual([{ kind: 'nearest', text: 'GPU ×8 not measured' }])
  })
  it('an exact platform: no version note, and no version in the line', () => {
    expect(rowNotes(sideOf(r8, 1), sideOf(g2old, 1), 'match', undefined, undefined)).toEqual([{ kind: 'nearest', text: 'GPU ×8 not measured' }])
    expect(comparisonLine(sideOf(r8, 1), sideOf(g2old, 1), 'match', undefined)).toBe('RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured)')
  })
})

// ---- made-up sites, against the old page's code ---------------------------------------------------------------------

// The old page's rows as it drew them (summary.js:125-127): name, bar widths, multiple, values.
function oldRows(html: string) {
  const re = /<div class="bar-row"><div class="name">(.*?)<\/div><div class="bar-track"><div class="bar r" style="width:([^%]+)%"><\/div><div class="bar g" style="width:([^%]+)%"><\/div>(?:<div class="ratio"[^>]*>(.*?)<\/div>)?<\/div><div class="bar-vals"><span>(.*?)<\/span><span class="muted">(.*?)<\/span><\/div><\/div>/g
  return [...html.matchAll(re)].map((m) => ({
    model: (m[1] as string).replace(/ <span.*$/, ''),
    bars: { rngd: Number(m[2]), gpu: Number(m[3]) },
    multiple: m[4] ?? null,
    values: [m[5], m[6]],
  }))
}
function newRows(site: MadeSite, settings: Record<string, string>) {
  const s = resolveSummary(madeIndex(site), site.featured ?? {}, readSummary(settings), settings)
  const r = rank(s, loadedOf(site))
  if (!r) throw new Error('nothing ranked')
  return r
}
// Both pages on a made-up site: the new rows, and the old rows with D100's two changes to the text applied (one space
// before the count; a dash for no multiple).
async function both(site: MadeSite, settings: Record<string, string> = {}) {
  const old = await oldOn(site, settings)
  const now = newRows(site, settings)
  const theirs = oldRows(old.html).map((x) => ({ ...x, multiple: x.multiple ?? '—', values: x.values.map((v) => (v as string).replace('  ×', ' ×')) }))
  const mine = now.rows.map((x) => ({ model: x.model, bars: x.bars, multiple: x.multiple, values: [x.values.rngd, x.values.gpu] }))
  return { old: theirs, now: mine, ranking: now, oldRanked: old.ranked ?? [] }
}

// Output tok/s at batch 1 and 8 at 1024/1024.
const two = (a: number, b: number) => madeFile([{ conc: 1, out: a }, { conc: 8, out: b }])
const model = (name: string, hw: string, n: number, extra: Partial<RunSummary> = {}) => madeRun(`${hw}-${n}-${name}`, hw, n, { model: name, ...extra })

describe('rank on made-up sites: the same rows as the old page\'s code', () => {
  it('both sides bounds: the multiple unmarked, both values "≥" (D86, question 1)', async () => {
    // Both faster than 20 tok/s per user at every batch: TPS per kW at SLO is a lower bound on both sides.
    const site: MadeSite = { runs: [model('m', 'RNGD', 8), model('m', 'RTX-PRO-6000', 2)], files: { 'RNGD-8-m': two(100, 400), 'RTX-PRO-6000-2-m': two(100, 400) } }
    const x = await both(site)
    expect(x.now).toEqual(x.old)
    const row = x.ranking.rows[0]
    expect(row?.bound).toBeUndefined()
    expect(row?.multiple).toBe('0.54×')
    expect([row?.values.rngd, row?.values.gpu]).toEqual(['≥133 ×8', '≥246 ×2'])
  })
  it('one side a bound: "≥" when it is RNGD\'s, "≤" when it is the GPU\'s', async () => {
    const crossing = madeFile([{ conc: 1, out: 100 }, { conc: 8, out: 80 }]) // 10 tok/s per user at batch 8: not a bound
    const site: MadeSite = {
      runs: [model('up', 'RNGD', 2), model('up', 'RTX-PRO-6000', 2), model('down', 'RNGD', 2), model('down', 'RTX-PRO-6000', 2)],
      files: { 'RNGD-2-up': two(100, 400), 'RTX-PRO-6000-2-up': crossing, 'RNGD-2-down': crossing, 'RTX-PRO-6000-2-down': two(100, 400) },
    }
    const x = await both(site)
    expect(x.now).toEqual(x.old)
    expect(x.ranking.rows.map((r) => [r.model, r.bound, r.multiple.slice(0, 1)])).toEqual([
      ['up', 'at-least', '≥'],
      ['down', 'at-most', '≤'],
    ])
  })
  it('no multiple: a dash, both bars at zero, the values still shown, and the row last (D100 (9))', async () => {
    // TPS per kW at SLO 20 of a run never at 20 tok/s per user is 0, so no ratio can be formed.
    const slow = madeFile([{ conc: 1, out: 10 }, { conc: 8, out: 40 }])
    const site: MadeSite = {
      runs: [model('a-none', 'RNGD', 2), model('a-none', 'RTX-PRO-6000', 2), model('z', 'RNGD', 2), model('z', 'RTX-PRO-6000', 2)],
      files: { 'RNGD-2-a-none': slow, 'RTX-PRO-6000-2-a-none': two(100, 400), 'RNGD-2-z': two(100, 400), 'RTX-PRO-6000-2-z': two(100, 400) },
    }
    const x = await both(site)
    expect(x.now).toEqual(x.old)
    expect(x.ranking.rows.map((r) => r.model)).toEqual(['z', 'a-none'])
    expect(x.ranking.rows[1]).toMatchObject({ ratio: null, multiple: '—', bars: { rngd: 0, gpu: 0 }, values: { rngd: '0 ×2' } })
  })
  it('a per-batch metric with no batch in common falls back to the single values\' ratio (D92, Codex #4)', async () => {
    const site: MadeSite = {
      runs: [model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)],
      files: { 'RNGD-2-m': madeFile([{ conc: 1, out: 300 }, { conc: 4, out: 900 }]), 'RTX-PRO-6000-2-m': madeFile([{ conc: 2, out: 200 }, { conc: 8, out: 600 }]) },
    }
    const x = await both(site, { metric: 'tps', show: 'all' })
    const r = x.ranking.ranked[0]
    expect(r).toMatchObject({ perBatch: null, single: 1.5, ratio: 1.5 })
    expect(x.oldRanked.map((o) => o.ratio)).toEqual([1.5])
  })
  it('a per-batch metric ranks by the geometric mean over the shared batches, read at each batch\'s last record (Codex #4)', async () => {
    const site: MadeSite = {
      runs: [model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)],
      files: {
        'RNGD-2-m': madeFile([{ conc: 1, out: 200 }, { conc: 8, out: 100 }, { conc: 8, out: 800 }]),
        'RTX-PRO-6000-2-m': madeFile([{ conc: 1, out: 100 }, { conc: 8, out: 100 }]),
      },
    }
    const x = await both(site, { metric: 'tps', show: 'all' })
    expect(x.ranking.ranked[0]?.ratio).toBeCloseTo(4, 12) // √(2 × 8)
    expect(x.oldRanked[0]?.ratio).toBeCloseTo(4, 12)
  })
  // One batch, faster than 20 tok/s per user: TPS per kW at SLO is that batch's figure on both sides, a lower bound each,
  // so the multiple is unmarked. At ×2: RNGD out × 4 ÷ 3 kW, the GPU out × 4 ÷ 6.5 kW.
  const one = (out: number) => madeFile([{ conc: 1, out }])
  it('equal multiples by name; the scale over every row ranked, whatever Show or the search leaves out (D95; A18)', async () => {
    // Twelve models: m01 to m11 at 3.25×, "big" at 13×.
    const names = ['big', ...Array.from({ length: 11 }, (_, i) => `m${String(i + 1).padStart(2, '0')}`)]
    const runs = names.flatMap((m) => [model(m, 'RNGD', 2), model(m, 'RTX-PRO-6000', 2)])
    const files = Object.fromEntries(names.flatMap((m) => [[`RNGD-2-${m}`, one(m === 'big' ? 600 : 150)], [`RTX-PRO-6000-2-${m}`, one(100)]]))
    const site: MadeSite = { runs, files }
    const all = await both(site, { show: 'all' })
    expect(all.now).toEqual(all.old)
    expect(all.ranking.rows.map((r) => r.model)).toEqual(names)
    expect(all.ranking.scale.maxRatio).toBeCloseTo(13, 12)
    expect(all.ranking.scale.gpuLen).toBe(25)
    expect(all.ranking.rows[0]?.bars).toEqual({ rngd: 88, gpu: 25 })
    // "big" left out by the featured list, or by the search: every row that stays keeps its bars.
    const barsOf = (r: typeof all.ranking) => Object.fromEntries(r.rows.map((x) => [x.model, x.bars]))
    const kept = (models: string[]) => Object.fromEntries(models.map((m) => [m, barsOf(all.ranking)[m]]))
    const watched = newRows({ ...site, featured: { default: ['m03', 'm02'] } }, {})
    expect(barsOf(watched)).toEqual(kept(['m02', 'm03']))
    expect(barsOf(newRows(site, { q: 'M1' }))).toEqual(kept(['m10', 'm11']))
    expect([watched.scale, watched.total]).toEqual([all.ranking.scale, 12])
    // Without it in the ranking, the scale is the others' own.
    const tail = await both({ runs: runs.slice(2), files }, { show: 'all' })
    expect(tail.now).toEqual(tail.old)
    expect(tail.ranking.scale.maxRatio).toBeCloseTo(3.25, 12)
    expect(tail.ranking.scale.gpuLen).toBeCloseTo(85 / 3.25, 12)
  })
  it('a model with no multiple is listed, found and said to be unranked, and does not touch the scale (Codex #7)', () => {
    const slow = madeFile([{ conc: 1, out: 10 }, { conc: 8, out: 40 }])
    const pair = (m: string) => [model(m, 'RNGD', 2), model(m, 'RTX-PRO-6000', 2)]
    const files = { 'RNGD-2-a-none': slow, 'RTX-PRO-6000-2-a-none': two(100, 400), 'RNGD-2-z': two(100, 400), 'RTX-PRO-6000-2-z': two(100, 400) }
    const site: MadeSite = { runs: [...pair('a-none'), ...pair('z')], files }
    expect(newRows(site, {}).list.count).toBe('2 models, 1 unranked')
    const found = newRows(site, { q: 'none' })
    expect(found.rows.map((r) => [r.model, r.multiple])).toEqual([['a-none', '—']])
    expect(found.list).toEqual({ count: '1 model matches, unranked', inAll: undefined, empty: undefined })
    expect(found.scale).toEqual(newRows(site, {}).scale)
    // A result of nothing else.
    const alone = newRows({ runs: pair('a-none'), files }, {})
    expect([alone.rows.length, alone.list.count, alone.list.empty]).toEqual([1, '1 model, unranked', undefined])
  })
  it('the multiple below 1× is dimmed; at 1× and above it is not (D95; the old page\'s accent from 1×)', async () => {
    const pairs: [string, number, number][] = [['up', 100, 100], ['even', 30, 65], ['down', 29.88, 65]]
    const site: MadeSite = {
      runs: pairs.flatMap(([m]) => [model(m, 'RNGD', 2), model(m, 'RTX-PRO-6000', 2)]),
      files: Object.fromEntries(pairs.flatMap(([m, r, g]) => [[`RNGD-2-${m}`, one(r)], [`RTX-PRO-6000-2-${m}`, one(g)]])),
    }
    const x = await both(site, { show: 'all' })
    expect(x.now).toEqual(x.old)
    expect(x.ranking.rows.map((r) => [r.model, r.multiple, r.dimmed])).toEqual([
      ['up', '2.17×', false],
      ['even', '1.00×', false],
      ['down', '1.00×', true], // 0.996 reads 1.00× and is still below 1×, as the old page's colour was
    ])
  })
  it('nothing until every run file is loaded', () => {
    const site: MadeSite = { runs: [model('m', 'RNGD', 2), model('m', 'RTX-PRO-6000', 2)], files: {} }
    const s = resolveSummary(madeIndex(site), {}, readSummary({}), {})
    expect(rank(s, new Map())).toBeUndefined()
  })
})
