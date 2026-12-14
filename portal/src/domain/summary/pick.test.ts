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

describe('the run at a count: the last in pool order with a value (D91, Codex #1)', () => {
  it('a plain and a layout run at one count, the layout last: the layout run (D91 question 7; no fixture can order it so)', async () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('g4', 'RTX-PRO-6000', 4)])
    const x = await both(s, { metric: 'tps' })
    expect(x.now).toEqual(x.old)
    expect(x.now[0]?.rngd).toBe('r4-tp2')
  })
  it('the layout first: the plain run', async () => {
    const s = site([madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4)])
    const x = await both(s, { metric: 'tps' })
    expect(x.now).toEqual(x.old)
    expect(x.now[0]?.rngd).toBe('r4')
  })
  it('a later run with no value leaves the earlier one; both orders', async () => {
    const empty = madeFile([{ conc: 1, out: 100, isl: 128, osl: 128 }]) // nothing at 1024/1024
    for (const runs of [
      [madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4)],
      [madeRun('r4', 'RNGD', 4), madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('g4', 'RTX-PRO-6000', 4)],
    ]) {
      const s = site(runs, { r4: empty })
      const x = await both(s, { metric: 'tps' })
      expect(x.now).toEqual(x.old)
      expect(x.now[0]?.rngd).toBe('r4-tp2')
      expect(x.c.evaluated.map((e) => [e.run.id, e.value === null])).toEqual(runs.map((r) => [r.id, r.id === 'r4']))
    }
  })
  it('a later run with a value of zero replaces the earlier one (a result of zero is a result)', async () => {
    // TPS per kW at SLO 20: the plain run never reaches 20 tok/s per user, so its value is 0.
    const slow = madeFile([{ conc: 1, out: 10 }, { conc: 8, out: 40 }])
    const s = site([madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('r4', 'RNGD', 4), madeRun('g4', 'RTX-PRO-6000', 4)], { r4: slow })
    const x = await both(s)
    expect(x.now).toEqual(x.old)
    expect(x.now[0]?.rngd).toBe('r4')
    expect(x.c.sides.get('m')?.rngd?.value.v).toBe(0)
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
  it('Best per side keeps only the count: the run then compared is the last at it, not the one that scored best (D91)', async () => {
    // At ×4 the layout run scores best, but the plain run comes later in the pool and has a value.
    const files = { 'r4-tp2': two(900, 3000), r4: two(400, 1600), r8: two(500, 1700) }
    const s = site([madeRun('r4-tp2', 'RNGD', 4, { layout: 'tp2-dp2' }), madeRun('r4', 'RNGD', 4), madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2)], files)
    const x = await both(s, { dev: 'best' })
    expect(x.now).toEqual(x.old)
    expect(x.now[0]).toMatchObject({ rngd: 'r4', rn: 4 })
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
