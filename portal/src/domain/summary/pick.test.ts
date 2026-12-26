// Which runs RNGD vs GPU compares (slice 5, plan task 4; D90, D91; Codex #1, #8): each model's count per side, and the
// run at that count. Expected values: for every reference link, the old page's own (task 1's reader, through
// summary-pick.sample.json); for made-up indexes, the old page's code run on them (old-viewer.testing.ts).
import { describe, expect, it } from 'vitest'
import { compareRuns, nearestByRatio, pickCounts } from './pick'
import { asksPoolingBest, comparePickFacts, newPickFacts, poolingBestAccepted, type PickFacts } from './pick-facts.testing'
import { readSummary, resolveSummary } from './state'
import { HARDWARE, INDEX, LINKS, loadedOf, oldOnReference, madeFile, madeIndex, madeRun, oldOn, sampleFile, type MadeSite } from './summary.testing'

describe('nearestByRatio: the GPU count nearest RNGD\'s by ratio, ties to the larger (summary.js:71)', () => {
  it.each([
    [4, [2, 8], 8],
    [4, [8, 2], 8],
    [8, [2, 16], 16],
    [4, [1, 2, 8], 8],
    [3, [2, 4], 4], // by difference a tie, and the smaller (Explorer's rule)
    [6, [4, 8], 8],
    [8, [1, 2], 2],
    [8, [8, 16], 8],
    [4, [], undefined],
  ] as const)('want ×%d of %j: ×%s', (want, have, n) => {
    expect(nearestByRatio(want, have)).toBe(n)
  })
  it('with no RNGD count, the largest (the old sort with no distance)', () => {
    expect(nearestByRatio(undefined, [2, 8, 4])).toBe(8)
  })
})

const ONLY_RUNS = (found: { fact: string }[]) => found.filter((f) => !/^settings|^option labels|No RNGD results|runs loaded/.test(f.fact))
const MIXED_LINKS = ['dev=best on tpot', 'dev=best on tps', 'dev=best show=all']
const pair = (name: string) => LINKS.find((l) => l.name === name.replace(' (same address)', ', against Same as RNGD'))

describe('every reference link: each model\'s count per side, the runs evaluated, and the two runs compared', () => {
  for (const link of LINKS) {
    it(link.name, () => {
      const now = newPickFacts(INDEX, link.featured, link.settings, sampleFile)
      const found = ONLY_RUNS(comparePickFacts(link.old, now, HARDWARE).found)
      if (asksPoolingBest(link.settings, now) && link.old.settings.dev === 'best') {
        // D90, D100 (5), Codex #9: the old page at this address applied Best per side; the new page's runs are the old
        // page's at dev=match, its "against Same as RNGD" link. Where the two old results differ, so does the new one.
        expect(poolingBestAccepted(link.old, now)).toBe(true)
        const match = pair(link.name)
        expect(match, `the pair of ${link.name}`).toBeDefined()
        expect(ONLY_RUNS(comparePickFacts((match as { old: PickFacts }).old, now, HARDWARE).found)).toEqual([])
      } else if (MIXED_LINKS.includes(link.name)) {
        // The old pages mix layouts: at ×4 tp2-dp2 scored best and the default was drawn. Now only the default scores
        // there, and ×8 is better, so this model's counts, the runs evaluated and the run compared differ, and no more.
        expect(link.old.counts['explorer-best-layout']?.[0]).toBe(4)
        expect(now.counts['explorer-best-layout']?.[0]).toBe(8)
        const without = (x: PickFacts): PickFacts => ({ ...x, counts: { ...x.counts, 'explorer-best-layout': [0, 0] }, evaluated: x.evaluated.filter((e) => !e.run.includes('--explorer-best-layout--')), ranked: x.ranked.filter(([m]) => m !== 'explorer-best-layout') })
        expect(ONLY_RUNS(comparePickFacts(without(link.old), without(now), HARDWARE).found)).toEqual([])
      } else expect(found).toEqual([])
    })
  }
  it('the dev=best pooling links keep a difference in evidence: e2el and Rerank compare other counts than Same as RNGD', () => {
    const differs = LINKS.filter((l) => / \(same address\)$/.test(l.name) && ONLY_RUNS(comparePickFacts(l.old, (pair(l.name) as { old: PickFacts }).old, HARDWARE).found).length)
    expect(differs.map((l) => l.name)).toEqual(['dev=best on Embedding e2el (same address)', 'dev=best on Rerank (same address)'])
  })
})

describe('the old page\'s code in Node (the made-up indexes\' reference) reproduces the page on every link', () => {
  for (const link of LINKS) {
    it(link.name, async () => {
      // The old address: the link's own, except the "against Same as RNGD" pairs, read at dev=match.
      const settings = / against Same as RNGD$/.test(link.name) ? { ...link.settings, dev: 'match' } : link.settings
      const old = await oldOnReference(settings, link.featured)
      expect(old.loaded ?? []).toEqual(link.old.loaded)
      const ranked = (old.ranked ?? []).map((x) => [x.model, x.rngd.run, x.gpu.run]).sort((a, b) => (a[0]! < b[0]! ? -1 : 1))
      expect(ranked).toEqual(link.old.ranked)
    })
  }
})

// ---- made-up indexes -------------------------------------------------------------------------------------------------
const two = (a: number, b: number) => madeFile([{ conc: 1, out: a }, { conc: 8, out: b }])
function site(runs: ReturnType<typeof madeRun>[], files: Record<string, ReturnType<typeof madeFile>> = {}): MadeSite {
  return { runs, files: Object.fromEntries(runs.map((r) => [r.id, files[r.id] ?? two(100, 400)])) }
}
function newOn(s: MadeSite, settings: Record<string, string> = {}) {
  const x = resolveSummary(madeIndex(s), s.featured ?? {}, readSummary(settings), settings)
  const c = compareRuns(x, loadedOf(s))
  if (!c) throw new Error('nothing compared')
  return { scenario: x, ...c }
}
// The two runs of each model with both sides, as the old page's ranked list (before Show) and as the new modules give.
async function both(s: MadeSite, settings: Record<string, string> = {}) {
  const old = await oldOn(s, settings)
  const now = newOn(s, settings)
  const mine = [...now.sides].filter(([, x]) => x.rngd && x.gpu).map(([model, x]) => ({ model, rngd: x.rngd?.run.id, rn: x.rngd?.n, gpu: x.gpu?.run.id, gn: x.gpu?.n }))
  const theirs = (old.ranked ?? []).map((x) => ({ model: x.model, rngd: x.rngd.run, rn: x.rngd.n, gpu: x.gpu.run, gn: x.gpu.n }))
  const order = (a: { model: string }, b: { model: string }) => (a.model < b.model ? -1 : 1)
  return { old: theirs.sort(order), now: mine.sort(order), loaded: [old.loaded, now.scenario.toLoad], c: now }
}

// The user, 24 Dec: the default setup is shown, and any other named. The old page drew the last run in the index's order
// ("the old pages mix layouts"), which was the default only where its id sorts last.
describe('the run at a count: the default layout wherever it has a value (the user, 24 Dec)', () => {
  const TP = { layout: 'tp2-dp2' }
  const orders = <T,>(a: T, b: T): T[][] => [[a, b], [b, a]]
  const g4 = madeRun('g4', 'RTX-PRO-6000', 4)
  it('the default is drawn whichever run is last in the index; the old page drew the last', async () => {
    for (const pair of orders(madeRun('r4', 'RNGD', 4), madeRun('r4-tp2', 'RNGD', 4, TP))) {
      const x = await both(site([...pair, g4]), { metric: 'tps' })
      expect(x.now[0]?.rngd).toBe('r4')
      expect(x.old[0]?.rngd).toBe(pair[1]?.id)
    }
  })
  it('the same on the GPU\'s side', () => {
    for (const pair of orders(g4, madeRun('g4-tp4', 'RTX-PRO-6000', 4, { layout: 'tp4' }))) expect(newOn(site([madeRun('r4', 'RNGD', 4), ...pair]), { metric: 'tps' }).sides.get('m')?.gpu?.run.id).toBe('g4')
  })
  it('a default run with no value leaves the layout; both orders', () => {
    const empty = madeFile([{ conc: 1, out: 100, isl: 128, osl: 128 }]) // nothing at 1024/1024
    for (const pair of orders(madeRun('r4-tp2', 'RNGD', 4, TP), madeRun('r4', 'RNGD', 4))) {
      const c = newOn(site([...pair, g4], { r4: empty }), { metric: 'tps' })
      expect(c.sides.get('m')?.rngd?.run.id).toBe('r4-tp2')
      expect(c.evaluated.filter((e) => e.side === 'rngd').map((e) => [e.run.id, e.value === null])).toEqual(pair.map((r) => [r.id, r.id === 'r4']))
    }
  })
  it('a default run whose result holds no value leaves it too: TPOT not recorded at batch 1', () => {
    const noTpot = madeFile([{ conc: 1, out: 100, tpot: NaN }, { conc: 8, out: 400 }])
    for (const pair of orders(madeRun('r4-tp2', 'RNGD', 4, TP), madeRun('r4', 'RNGD', 4))) {
      const c = newOn(site([...pair, g4], { r4: noTpot }), { metric: 'tpot' })
      const result = c.evaluated.find((e) => e.run.id === 'r4')?.value
      expect(result === null || result?.v === null).toBe(true)
      expect(c.sides.get('m')?.rngd?.run.id).toBe('r4-tp2')
    }
  })
  it('a value of zero is a value (D91): the default stays', () => {
    // TPS per kW at SLO 20: the default run never reaches 20 tok/s per user, so its value is 0.
    const slow = madeFile([{ conc: 1, out: 10 }, { conc: 8, out: 40 }])
    for (const pair of orders(madeRun('r4-tp2', 'RNGD', 4, TP), madeRun('r4', 'RNGD', 4))) {
      const c = newOn(site([...pair, g4], { r4: slow }))
      expect([c.sides.get('m')?.rngd?.run.id, c.sides.get('m')?.rngd?.value.v]).toEqual(['r4', 0])
    }
  })
  it('two other layouts and no default: the first by name, as Explorer picks', () => {
    for (const pair of orders(madeRun('a', 'RNGD', 4, { layout: 'tp4' }), madeRun('b', 'RNGD', 4, TP))) expect(newOn(site([...pair, g4]), { metric: 'tps' }).sides.get('m')?.rngd?.run.id).toBe('b')
  })
  // The index can hold two runs of one layout at one count and version: two GPU backends whose versions have the same
  // number. Under "newest per model" both are in the pool. Anything nearer is one measurement (versions.ts latestRuns).
  it('two runs of one layout, by two backends of one version: the last in pool order, as the old page did', async () => {
    for (const pair of orders(g4, madeRun('g4-other', 'RTX-PRO-6000', 4, { backend: 'sglang' }))) {
      const x = await both(site([madeRun('r4', 'RNGD', 4), ...pair]), { metric: 'tps' })
      expect(x.c.evaluated.filter((e) => e.side === 'gpu').map((e) => e.run.id)).toEqual(pair.map((r) => r.id))
      expect(x.now[0]?.gpu).toBe(pair[1]?.id)
      expect(x.now).toEqual(x.old)
    }
  })
})

describe('the count per model and side', () => {
  it('Same as RNGD: RNGD\'s largest count the GPU also measured, the GPU at it', async () => {
    const s = site([madeRun('r2', 'RNGD', 2), madeRun('r8', 'RNGD', 8), madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4), madeRun('g2', 'RTX-PRO-6000', 2)])
    const x = await both(s, { metric: 'tps' })
    expect(x.now).toEqual(x.old)
    expect(x.c.counts.get('m')).toEqual({ rngd: 4, gpu: 4 })
  })
  it('else RNGD\'s largest, the GPU at its count nearest by ratio, ties to the larger', async () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('g8', 'RTX-PRO-6000', 8)])
    const x = await both(s, { metric: 'tps' })
    expect(x.now).toEqual(x.old)
    expect(x.c.counts.get('m')).toEqual({ rngd: 4, gpu: 8 })
  })
  it('a count taken from an RNGD run at another shape drops the model (D91, s5-other-shape)', async () => {
    // No count in common: RNGD's largest, ×8, which measured only 128/128; the GPU at ×2. Against the exact platform,
    // whose ×4 run also measured only 128/128, ×4 is in common and the GPU side is the one that drops.
    const s = site([madeRun('r8-other', 'RNGD', 8, { shapes: ['128/128'] }), madeRun('r4', 'RNGD', 4), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('g4', 'RTX-PRO-6000', 4, { shapes: ['128/128'] })],
      { 'r8-other': madeFile([{ conc: 1, out: 100, isl: 128, osl: 128 }]), g4: madeFile([{ conc: 1, out: 100, isl: 128, osl: 128 }]) })
    const x = await both(s, { metric: 'tps' })
    expect(x.now).toEqual(x.old)
    expect(x.now).toEqual([])
    expect(x.c.counts.get('m')).toEqual({ rngd: 8, gpu: 2 })
    expect(x.c.sides.get('m')).toEqual({ gpu: expect.objectContaining({ n: 2 }) })
    const y = await both(s, { metric: 'tps', gpu: 'RTX-PRO-6000|vllm|0.12.0' })
    expect(y.now).toEqual(y.old)
    expect(y.c.counts.get('m')).toEqual({ rngd: 4, gpu: 4 })
    expect(y.now).toEqual([])
    expect(y.c.sides.get('m')).toEqual({ rngd: expect.objectContaining({ n: 4 }) })
  })
  it('a count asked: that count on both sides', async () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('r8', 'RNGD', 8), madeRun('g4', 'RTX-PRO-6000', 4), madeRun('g8', 'RTX-PRO-6000', 8)])
    const x = await both(s, { metric: 'tps', dev: '04' })
    expect(x.now).toEqual(x.old)
    expect(x.c.counts.get('m')).toEqual({ rngd: 4, gpu: 4 })
  })
  it('Best per side: each side\'s count by TPS per kW at the SLO, ties to the smaller; whatever metric is shown', async () => {
    const files = { r4: two(400, 1600), r8: two(500, 1700), g2: two(200, 900), g4: two(200, 900) }
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('g4', 'RTX-PRO-6000', 4)], files)
    for (const metric of ['tpkw', 'tps', 'tpot']) {
      const x = await both(s, { metric, dev: 'best' })
      expect(x.now).toEqual(x.old)
      expect(x.c.counts.get('m')).toEqual({ rngd: 4, gpu: 2 })
    }
  })
  it('Best per side: at a count with a default value only that run scores, so a faster layout never picks the count (the user, 24 Dec)', async () => {
    // tp2-dp2 at ×4 scores highest of all, but ×4's own default scores less per kW than ×8's.
    const files = { 'r4-tp2': two(900, 3000), r4: two(200, 700), r8: two(500, 1700), g2: two(200, 900) }
    for (const pair of [['r4-tp2', 'r4'], ['r4', 'r4-tp2']]) {
      const s = site([...pair.map((id) => madeRun(id, 'RNGD', 4, id === 'r4' ? {} : { layout: 'tp2-dp2' })), madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2)], files)
      const x = await both(s, { dev: 'best' })
      expect(x.now[0]).toMatchObject({ rngd: 'r8', rn: 8 })
      // The old page's count came from the layout and its figure, here, from whichever ran last.
      expect(x.old[0]?.rn).toBe(4)
    }
  })
  it('Best per side: a layout scores a count where the default has no value there, and is the run drawn', () => {
    const files = { 'r4-tp2': two(900, 3000), r8: two(500, 1700), g2: two(200, 900), r4: madeFile([{ conc: 1, out: 100, isl: 128, osl: 128 }]) }
    const runs = [madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2)]
    for (const with4 of [runs, [madeRun('r4', 'RNGD', 4), ...runs], [...runs, madeRun('r4', 'RNGD', 4)]]) {
      const c = newOn(site(with4, files), { dev: 'best' })
      expect([c.counts.get('m')?.rngd, c.sides.get('m')?.rngd?.run.id]).toEqual([4, 'r4-tp2'])
    }
  })
  it('dev=best on Rerank compares at Same as RNGD (D90): the old page scored by the shown metric', async () => {
    const at = { task: 'rerank', shapes: ['512/0#10'] }
    const file = (seq: number) => ({ cols: ['Input Tokens', 'Output Tokens', 'Concurrent', 'Sequence Throughput(seq/s)', 'Inputs per Request'], rows: [[512, 0, 1, seq, 10]] })
    const s: MadeSite = {
      runs: [madeRun('r2', 'RNGD', 2, at), madeRun('r4', 'RNGD', 4, at), madeRun('g2', 'RTX-PRO-6000', 2, at)],
      files: { r2: file(100), r4: file(300), g2: file(100) },
    }
    const best = await both(s, { task: 'rerank', dev: 'best' })
    expect(best.old).toEqual([{ model: 'm', rngd: 'r4', rn: 4, gpu: 'g2', gn: 2 }])
    expect(best.now).toEqual([{ model: 'm', rngd: 'r2', rn: 2, gpu: 'g2', gn: 2 }])
    expect(best.now).toEqual((await both(s, { task: 'rerank', dev: 'match' })).old)
  })
})

describe('while run files load', () => {
  it('nothing is compared until every run asked for is loaded', () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4)])
    const x = resolveSummary(madeIndex(s), {}, readSummary({ dev: 'best' }), { dev: 'best' })
    const some = new Map([...loadedOf(s)].filter(([id]) => id === 'r4'))
    expect(compareRuns(x, some)).toBeUndefined()
    expect(pickCounts(x, some)).toBeUndefined()
    expect(compareRuns(x, loadedOf(s))).toBeDefined()
  })
  it('Same as RNGD and a count need no file to pick counts', () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4)])
    const x = resolveSummary(madeIndex(s), {}, readSummary({}), {})
    expect(pickCounts(x, new Map())?.get('m')).toEqual({ rngd: 4, gpu: 4 })
  })
})
