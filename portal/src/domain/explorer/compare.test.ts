import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { Featured, LoadedRun, RunFile, RunSummary, SiteIndex } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { hashCodec } from '../../settings/codec'
import { readOldLink } from '../../settings/old-links'
import { serverPower } from '../server-power'
import { generationRuns } from '../versions'
import {
  bestCount,
  bestRun,
  candidates,
  closestCount,
  compareOf,
  countPatch,
  defaultCount,
  resolveCompare,
  runAtCount,
  shortcutPatch,
  swapPatch,
  swapsOf,
  tpsPerKwScore,
  withSwaps,
  type Candidates,
  type CompareModel,
} from './compare'
import { readExplorer, resolveScenario, type ExplorerAsked } from './state'

// The whole reference index, and for every link of tests/links/explorer.txt the pair the new view must draw, worked
// out on the old page from the index and the designer's answers 1 and 6 (explorer-old.page.js `expected`, Codex 2),
// with Summary's own scores (common.js:189-199) where the link asks for Best per side.
interface Expected {
  shortcut: string
  rngd: string | null
  rtx: string | null
  rngdVersion: string | null
  rngdCounts: number[]
  rtxVersion: string | null
  rtxCounts: number[]
  scores?: Record<string, number | null>
}
const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const LINKS = sample.links as unknown as { name: string; new: string; expected?: Expected }[]
const TEXT = generationRuns(INDEX).filter((r) => r.task === 'text')
const FILES = runsSample as unknown as Record<string, RunFile>
const LOADED: ReadonlyMap<string, LoadedRun> = new Map(Object.entries(FILES).map(([id, f]) => [id, decodeRunFile(f)]))
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }

const id = (model: string, platform: string, date: string) => `${platform}--baseline--text--${model}--${date}`
const GEMMA = 'gemma-4-31B-it-FP8-block'
const G = {
  r4: id(GEMMA, 'RNGD_4_furiosa-llm_2026.4.0', '202611030300'),
  r4tp: id(GEMMA, 'RNGD_4-tp2-dp2_furiosa-llm_2026.4.0', '202611030300'),
  r8: id(GEMMA, 'RNGD_8_furiosa-llm_2026.4.0', '202611030300'),
  g1: id(GEMMA, 'RTX-PRO-6000_1_vllm_0.12.0', '202611100300'),
  g2: id(GEMMA, 'RTX-PRO-6000_2_vllm_0.12.0', '202611100300'),
}
const BL = 'explorer-best-layout'
const B = {
  r4: id(BL, 'RNGD_4_furiosa-llm_2026.4.0', '202611240300'),
  r4tp: id(BL, 'RNGD_4-tp2-dp2_furiosa-llm_2026.4.0', '202611240300'),
  r8: id(BL, 'RNGD_8_furiosa-llm_2026.4.0', '202611240300'),
  g1: id(BL, 'RTX-PRO-6000_1_vllm_0.12.0', '202611250300'),
  g2: id(BL, 'RTX-PRO-6000_2_vllm_0.12.0', '202611250300'),
}
// Summary's reader on the old page, at SLO 20 (task 1's facts): the layout run scores highest; RTX ×1 and ×2 tie.
const BL_SCORES = (LINKS.find((l) => l.expected?.scores)?.expected?.scores ?? {}) as Record<string, number | null>

const ids = (runs: readonly RunSummary[]) => runs.map((r) => r.id).sort()
const of = (model: string, shape = '1024/1024') => candidates(TEXT, model, shape)
const picked = (m: CompareModel) => [m.rows[0].picked, m.rows[1].picked]
const scoreFrom = (scores: Record<string, number | null>) => (r: RunSummary) => scores[r.id] ?? null

describe('candidates (D19, D20)', () => {
  it('offers every count measured for the task on RNGD or RTX PRO 6000, in order', () => {
    expect(of(GEMMA).counts).toEqual([1, 2, 4, 8])
    // The same list for every model, so a reader sees at a glance which counts both sides have.
    expect(of('explorer-closest').counts).toEqual([1, 2, 4, 8])
  })

  it('takes the RTX PRO 6000 side from RTX PRO 6000 hardware only, not another RTX product (Codex, task 11)', () => {
    // An RTX 4090 run of the same model and shape at a newer vLLM: the old page kept the newest version per exact
    // hardware (common.js:136-139), so it never stood in for RTX PRO 6000. Its count is not offered either (D20).
    const g2 = TEXT.find((r) => r.id === G.g2) as RunSummary
    const other = { ...g2, hw: 'RTX-4090', n: 16, ver: '0.13.0', id: g2.id.replace('RTX-PRO-6000_2', 'RTX-4090_16') }
    const c = candidates([...TEXT, other], GEMMA, '1024/1024')
    expect(ids(c.rtx)).toEqual([G.g1, G.g2].sort())
    expect(c.rtx.every((r) => r.ver === '0.12.0')).toBe(true)
    expect(c.counts).toEqual([1, 2, 4, 8])
    expect(resolveCompare(c, {}).rtx?.id).toBe(G.g2)
  })

  it('takes each side at its newest version for this model and shape, plain and layout runs alike', () => {
    const c = of(GEMMA)
    expect(ids(c.rngd)).toEqual([G.r4tp, G.r4, G.r8].sort())
    expect(ids(c.rtx)).toEqual([G.g1, G.g2].sort())
    // Older RNGD releases (2026.2.0, 2026.3.0) and other GPUs are not candidates.
    expect(c.rngd.every((r) => r.ver === '2026.4.0')).toBe(true)
  })

  it('leaves out a count only an older release has, and says which', () => {
    const c = of('explorer-older-count')
    expect(c.rngd.map((r) => r.n)).toEqual([4])
    expect(c.older).toEqual({ rngd: [8], rtx: [] })
    // RTX ×4 was measured only at 2048/128: not a candidate at 1024/1024.
    expect(c.rtx.map((r) => r.n)).toEqual([2])
  })

  it('reads the shape from the index, so a model measured elsewhere has no candidates here', () => {
    expect(of('explorer-short-shapes').rngd).toEqual([])
    expect(of('explorer-short-shapes', '128/128').rngd.map((r) => r.n)).toEqual([4])
  })

  it('has an empty side where the model has no run on that hardware', () => {
    const c = of('no-client-command')
    expect(c.rngd.map((r) => r.n)).toEqual([4])
    expect(c.rtx).toEqual([])
  })
})

describe('defaultCount and closestCount (question 1: the old Explorer, explorer.js:291-300)', () => {
  it('starts RNGD at the smallest count of its newest release', () => {
    expect(defaultCount(of(GEMMA).rngd)).toBe(4)
    expect(defaultCount([])).toBeUndefined()
  })

  it('takes the nearest count by difference, ties to the smaller', () => {
    expect(closestCount(4, [1, 2])).toBe(2)
    expect(closestCount(4, [4, 8])).toBe(4)
    expect(closestCount(3, [2, 4])).toBe(2)
    expect(closestCount(6, [4, 8])).toBe(4)
    expect(closestCount(4, [])).toBeUndefined()
  })

  it('is not the nearest by ratio (RNGD vs GPU’s rule)', () => {
    // By ratio ×8 is nearer to ×4 than ×1 is (2× against 4×); by difference ×1 is (3 against 4).
    expect(closestCount(4, [1, 8])).toBe(1)
    // explorer-closest: ×2 and ×8 are equally far from ×4 by ratio, and the ratio rule then takes the larger.
    expect(closestCount(4, [2, 8])).toBe(2)
  })
})

describe('runAtCount (question 6: the plain run is drawn)', () => {
  it('draws the plain run where a count has a plain and a layout run', () => {
    expect(runAtCount(of(GEMMA).rngd, 4)?.id).toBe(G.r4)
  })

  it('draws the first layout by name where a count has only layout runs', () => {
    const r4tp = of(GEMMA).rngd.find((r) => r.id === G.r4tp) as RunSummary
    const other = { ...r4tp, id: 'zz', layout: 'tp1-dp4' }
    expect(runAtCount([r4tp, other], 4)?.id).toBe('zz')
    expect(runAtCount([other, r4tp], 4)?.layout).toBe('tp1-dp4')
  })

  it('has nothing at a count the side lacks', () => {
    expect(runAtCount(of(GEMMA).rngd, 2)).toBeUndefined()
  })
})

describe('bestCount and bestRun (Summary’s rule, summary.js:73-77)', () => {
  it('takes the highest value', () => {
    expect(bestCount([{ n: 4, value: 82.3 }, { n: 8, value: 100.8 }])).toBe(8)
  })

  it('breaks a tie to the smaller count', () => {
    expect(bestCount([{ n: 2, value: 50.18 }, { n: 1, value: 50.18 }])).toBe(1)
    expect(bestCount([{ n: 1, value: 50.18 }, { n: 2, value: 50.18 }])).toBe(1)
  })

  it('puts a run with no value last, below a value of zero', () => {
    expect(bestCount([{ n: 1, value: null }, { n: 2, value: 0 }])).toBe(2)
    expect(bestCount([{ n: 8, value: null }, { n: 4, value: null }])).toBe(4)
    expect(bestCount([])).toBeUndefined()
  })

  it('takes one entry per run, so a layout run can win its count (Codex 5)', () => {
    // ×4 plain 82.3, ×4 tp2-dp2 122.3, ×8 100.8: ×4 by its layout run. Scoring one run per count would give ×8.
    expect(bestCount([{ n: 4, value: 82.3 }, { n: 4, value: 122.3 }, { n: 8, value: 100.8 }])).toBe(4)
    const runs = of(BL).rngd
    const won = bestRun(runs.map((run) => ({ run, value: BL_SCORES[run.id] ?? null })))
    expect(won?.run.id).toBe(B.r4tp)
  })

  it('prefers the plain run where a plain and a layout run tie at one count', () => {
    const runs = of(GEMMA).rngd
    const won = bestRun(runs.map((run) => ({ run, value: run.n === 4 ? 10 : 5 })))
    expect(won?.run.id).toBe(G.r4)
  })
})

describe('tpsPerKwScore', () => {
  it('scores each run as Summary’s reader does on the old page', () => {
    const score = tpsPerKwScore(LOADED, '1024/1024', 20, CTX)
    for (const r of [...of(BL).rngd, ...of(BL).rtx]) expect(score(r)).toBe(BL_SCORES[r.id])
  })

  it('has no score for a run whose file is not loaded', () => {
    expect(tpsPerKwScore(new Map(), '1024/1024', 20, CTX)(of(BL).rngd[0] as RunSummary)).toBeNull()
  })
})

describe('resolveCompare: Same count (the default; question 1)', () => {
  it('draws RNGD at its smallest count and RTX PRO 6000 at the closest, and says so', () => {
    const m = resolveCompare(of(GEMMA), {})
    expect(m.shortcut).toBe('same')
    expect([m.rngd?.id, m.rtx?.id]).toEqual([G.r4, G.g2])
    expect(m.toLoad).toEqual([G.r4, G.g2])
    expect(m.pending).toBe(false)
    const [r, g] = m.rows
    expect(r).toMatchObject({ side: 'rngd', label: 'RNGD', version: '2026.4.0', picked: 4, layout: undefined, note: undefined })
    expect(g).toMatchObject({ side: 'rtx', label: 'RTX PRO 6000', version: '0.12.0', picked: 2 })
    // The reason line already says there is no run at ×4, so the note does not say it again (task 11 polish).
    expect(g.reason).toBe('No run at ×4 or ×8 for this model and shape')
    expect(g.note).toBe('The closest to ×4 is ×2')
  })

  it('lists every count on both rows, the ones a side lacks disabled with one reason', () => {
    const [r, g] = resolveCompare(of(GEMMA), {}).rows
    expect(r.chips).toEqual([
      { n: 1, available: false }, { n: 2, available: false }, { n: 4, available: true }, { n: 8, available: true },
    ])
    expect(r.reason).toBe('No run at ×1 or ×2 for this model and shape')
    expect(g.chips.filter((c) => c.available).map((c) => c.n)).toEqual([1, 2])
    expect(g.reason).toBe('No run at ×4 or ×8 for this model and shape')
  })

  it('takes the same count when it exists, with no note', () => {
    const m = resolveCompare(of('explorer-same-count'), {})
    expect(picked(m)).toEqual([4, 4])
    expect(m.rows[1].note).toBeUndefined()
  })

  it('names a count only an older release has', () => {
    const [r] = resolveCompare(of('explorer-older-count'), {}).rows
    expect(r.chips.find((c) => c.n === 8)?.available).toBe(false)
    expect(r.reason).toBe('No run at ×1, ×2 or ×8 for this model and shape; ×8 only in an older release')
  })

  it('draws one side alone where the other has no run', () => {
    const m = resolveCompare(of('no-client-command'), {})
    expect(m.rngd?.n).toBe(4)
    expect(m.rtx).toBeUndefined()
    expect(m.rows[1]).toMatchObject({ picked: undefined, version: undefined, note: undefined })
    expect(m.rows[1].reason).toBe('No RTX PRO 6000 run for this model and shape')
    expect(m.rows[1].chips.every((c) => !c.available)).toBe(true)
    expect(m.toLoad).toEqual([m.rngd?.id])
  })

  it('takes the smallest RTX PRO 6000 count where RNGD has no run (explorer.js:297)', () => {
    const c = of(GEMMA)
    const m = resolveCompare({ ...c, rngd: [] }, {})
    expect(m.rngd).toBeUndefined()
    expect(m.rows[0].reason).toBe('No RNGD run for this model and shape')
    expect(m.rtx?.id).toBe(G.g1)
    expect(m.rows[1].note).toBeUndefined()
  })

  it('draws nothing where neither side has a run', () => {
    const m = resolveCompare({ counts: [1, 2], rngd: [], rtx: [], older: { rngd: [], rtx: [] } }, {})
    expect([m.rngd, m.rtx, m.toLoad.length]).toEqual([undefined, undefined, 0])
  })

  it('ignores counts in the address when no counts were picked by hand (D16)', () => {
    expect(picked(resolveCompare(of(GEMMA), { rn: 8, gn: 1 }))).toEqual([4, 2])
    expect(picked(resolveCompare(of(GEMMA), { counts: 'same', rn: 8, gn: 1 }))).toEqual([4, 2])
  })
})

describe('resolveCompare: counts picked by hand (D21)', () => {
  it('draws the two counts asked', () => {
    const m = resolveCompare(of(GEMMA), { counts: 'hand', rn: 8, gn: 1 })
    expect(m.shortcut).toBe('hand')
    expect([m.rngd?.id, m.rtx?.id]).toEqual([G.r8, G.g1])
    expect(m.rows.map((r) => r.note)).toEqual([undefined, undefined])
  })

  it('draws the nearest measured count where the model lacks the one asked, ties to the smaller, and says so (13 Dec)', () => {
    // The old Explorer's rule (explorer.js:295-299): nearest by difference, ties to the smaller count.
    // explorer-older-count: ×8 is only in 2026.3.0; the newest release has ×4.
    const m = resolveCompare(of('explorer-older-count'), { counts: 'hand', rn: 8, gn: 2 })
    expect(picked(m)).toEqual([4, 2])
    // A hand pick's swap has one wording, whether or not the reason line names the count too (13 Dec).
    expect(m.rows[0].note).toBe('No run at ×8; ×4 is shown')
    expect(m.rows[0].asked).toBe(8)
    // gemma RNGD has ×4 and ×8: ×16 is nearest ×8, not the side's default ×4 (Codex 2).
    const far = resolveCompare(of(GEMMA), { counts: 'hand', rn: 16, gn: 2 })
    expect(picked(far)).toEqual([8, 2])
    expect(far.rows[0].note).toBe('No run at ×16; ×8 is shown')
    // A tie (×6 is 2 from ×4 and from ×8) goes to the smaller.
    expect(picked(resolveCompare(of(GEMMA), { counts: 'hand', rn: 6, gn: 2 }))).toEqual([4, 2])
    // A count the task never measured is in no reason line: the note says it has no run.
    const odd = resolveCompare(of(GEMMA), { counts: 'hand', rn: 3, gn: 2 })
    expect(picked(odd)).toEqual([4, 2])
    expect(odd.rows[0].note).toBe('No run at ×3; ×4 is shown')
    // RTX PRO 6000 too: ×4 is nearest ×2 on gemma (it has ×1 and ×2); ×8 by hand on RNGD stays.
    const both = resolveCompare(of(GEMMA), { counts: 'hand', rn: 16, gn: 4 })
    expect(picked(both)).toEqual([8, 2])
    expect(both.rows.map((r) => r.asked)).toEqual([16, 4])
    // A count not in the address at all is the default, and no swap. RTX PRO 6000 drawn at the closest to RNGD's: the line
    // Same count has there, whether the address names both counts, one or neither.
    for (const asked of [{ rn: 8 }, { rn: 8, gn: 2 }]) {
      const m = resolveCompare(of(GEMMA), { counts: 'hand', ...asked })
      expect(picked(m)).toEqual([8, 2])
      expect([m.rows[1].note, m.rows[1].asked]).toEqual(['The closest to ×8 is ×2', undefined])
    }
    for (const asked of [{}, { gn: 2 }]) expect(resolveCompare(of(GEMMA), { counts: 'hand', ...asked }).rows[1].note).toBe('The closest to ×4 is ×2')
    expect(resolveCompare(of(GEMMA), { counts: 'hand', rn: 8, gn: 1 }).rows[1].note).toBeUndefined()
    // Under Same count nothing was asked by hand: the closest RTX count is the shortcut's rule, not a swap.
    expect(resolveCompare(of(GEMMA), {}).rows.map((r) => r.asked)).toEqual([undefined, undefined])
  })

  it('the swaps, the address that says what is drawn, and the note kept after that rewrite (13 Dec)', () => {
    const both = resolveCompare(of(GEMMA), { counts: 'hand', rn: 16, gn: 4 })
    expect(swapsOf(both)).toEqual({ rngd: 16, rtx: 4 })
    // Only the swapped side is rewritten, to the count drawn.
    expect(swapPatch(both)).toEqual({ rn: 8, gn: 2 })
    expect(swapPatch(resolveCompare(of(GEMMA), { counts: 'hand', rn: 16, gn: 2 }))).toEqual({ rn: 8 })
    // Nothing to rewrite where nothing was swapped, or nothing was picked by hand.
    expect(swapPatch(resolveCompare(of(GEMMA), { counts: 'hand', rn: 8, gn: 1 }))).toBeUndefined()
    expect(swapPatch(resolveCompare(of(GEMMA), {}))).toBeUndefined()
    expect(swapsOf(resolveCompare(of(GEMMA), {}))).toEqual({})
    // After the rewrite the address asks for what is drawn, so the model has no swap of its own; the page hands back
    // the swap it remembers, and the row's note says it again.
    const after = resolveCompare(of(GEMMA), { counts: 'hand', rn: 8, gn: 2 })
    const kept = withSwaps(after, { rngd: 16, rtx: 4 })
    expect(kept.rows.map((r) => r.note)).toEqual(['No run at ×16; ×8 is shown', 'No run at ×4; ×2 is shown'])
    expect(kept.rows.map((r) => r.asked)).toEqual([16, 4])
    expect(withSwaps(after, {})).toBe(after)
  })

  it('says every hand-pick swap one way on both sides, before and after the rewrite: "No run at ×N; ×M is shown" (13 Dec)', () => {
    // #explorer?model=gemma-4-31B-it-FP8-block&counts=hand&rn=16&gn=4: RNGD ×16 is in no reason line, RTX PRO 6000
    // ×4 is (its reason says "No run at ×4 or ×8 …"); the two notes still read the same way.
    const both = resolveCompare(of(GEMMA), { counts: 'hand', rn: 16, gn: 4 })
    expect(both.rows[1].reason).toBe('No run at ×4 or ×8 for this model and shape')
    expect(both.rows.map((r) => r.note)).toEqual(['No run at ×16; ×8 is shown', 'No run at ×4; ×2 is shown'])
    const kept = withSwaps(resolveCompare(of(GEMMA), { counts: 'hand', rn: 8, gn: 2 }), { rngd: 16, rtx: 4 })
    expect(kept.rows.map((r) => r.note)).toEqual(['No run at ×16; ×8 is shown', 'No run at ×4; ×2 is shown'])
    // A count only an older release has, named in the reason line too.
    expect(resolveCompare(of('explorer-older-count'), { counts: 'hand', rn: 8, gn: 2 }).rows[0].note).toBe('No run at ×8; ×4 is shown')
  })

  it('draws the plain run of a hand-picked count', () => {
    expect(resolveCompare(of(GEMMA), { counts: 'hand', rn: 4, gn: 2 }).rngd?.id).toBe(G.r4)
  })
})

describe('resolveCompare: Best per side (D21, question 6, Codex 5)', () => {
  it('asks for every candidate run of both sides before it can pick', () => {
    const m = resolveCompare(of(BL), { counts: 'best' })
    expect(m.pending).toBe(true)
    expect([m.rngd, m.rtx]).toEqual([undefined, undefined])
    expect(picked(m)).toEqual([undefined, undefined])
    expect([...m.toLoad].sort()).toEqual([B.r4, B.r4tp, B.r8, B.g1, B.g2].sort())
  })

  it('scores every run, layouts included, and draws the winner with its layout', () => {
    const m = resolveCompare(of(BL), { counts: 'best' }, scoreFrom(BL_SCORES))
    expect(m.pending).toBe(false)
    expect(m.rngd?.id).toBe(B.r4tp)
    expect(m.rows[0]).toMatchObject({ picked: 4, layout: 'tp2-dp2' })
    // RTX ×1 and ×2 tie exactly: the smaller count.
    expect(m.rtx?.id).toBe(B.g1)
    expect(m.rows[1]).toMatchObject({ picked: 1, layout: undefined })
    expect([...m.toLoad].sort()).toEqual([B.r4, B.r4tp, B.r8, B.g1, B.g2].sort())
  })

  it('puts a run with no value last', () => {
    const m = resolveCompare(of(BL), { counts: 'best' }, scoreFrom({ ...BL_SCORES, [B.r4tp]: null, [B.g1]: null }))
    expect([m.rngd?.id, m.rtx?.id]).toEqual([B.r8, B.g2])
  })

  it('still picks where no run has a value: the smallest count, as Summary does', () => {
    const m = resolveCompare(of(BL), { counts: 'best' }, () => null)
    expect([m.rngd?.id, m.rtx?.id]).toEqual([B.r4, B.g1])
  })

  it('ignores hand-picked counts in the address', () => {
    expect(picked(resolveCompare(of(BL), { counts: 'best', rn: 8, gn: 2 }, scoreFrom(BL_SCORES)))).toEqual([4, 1])
  })
})

describe('counts follow the model, shape, SLO and server power under a shortcut', () => {
  const best = (model: string, slo: number, kw: Record<string, string> = {}, shape = '1024/1024') =>
    resolveCompare(of(model, shape), { counts: 'best' }, tpsPerKwScore(LOADED, shape, slo, { ...CTX, serverPower: serverPower(kw) }))

  it('follows the model and the shape', () => {
    expect(picked(resolveCompare(of(GEMMA), {}))).toEqual([4, 2])
    expect(picked(resolveCompare(of('explorer-same-count'), {}))).toEqual([4, 4])
    expect(of('explorer-short-shapes').rngd).toEqual([])
    expect(picked(resolveCompare(of('explorer-short-shapes', '128/128'), {}))).toEqual([4, 2])
  })

  it('follows the SLO', () => {
    // explorer-same-count's RTX PRO 6000: ×4 scores 154.2 against ×2's 144.2 at SLO 20, and 171.9 against 191.9 at 15.
    expect(picked(best('explorer-same-count', 20))).toEqual([4, 4])
    expect(picked(best('explorer-same-count', 15))).toEqual([4, 2])
    expect(best(BL, 20).rngd?.id).toBe(B.r4tp)
  })

  it('follows server power: the scores change with it, and the pick with the scores', () => {
    const at = (kw: Record<string, string>) => tpsPerKwScore(LOADED, '1024/1024', 20, { ...CTX, serverPower: serverPower(kw) })
    const r4tp = of(BL).rngd.find((r) => r.id === B.r4tp) as RunSummary
    expect(at({ kw_rngd: '6' })(r4tp)).toBeCloseTo((BL_SCORES[B.r4tp] as number) / 2, 9)
    // One power per side divides every run of that side alike, so the side's best count stays.
    expect(picked(best(BL, 20, { kw_rngd: '6', kw_rtx: '1' }))).toEqual([4, 1])
  })
})

describe('resolveCompare against the pair worked out for every link (Codex 2)', () => {
  const parse = (hash: string) => hashCodec.read({ hash, search: '' })
  const asked = (hash: string): ExplorerAsked => {
    const { page, settings } = parse(hash)
    return readExplorer(readOldLink(page, settings).settings)
  }

  it('draws the same two runs on every Text link', () => {
    let checked = 0
    for (const l of LINKS) {
      const want = l.expected
      if (!want) continue
      const a = asked(l.new)
      const s = resolveScenario(INDEX, FEATURED, a)
      if (s.task !== 'text' || !s.model || !s.shape) continue
      const c = candidates(TEXT, s.model, s.shape)
      const m = resolveCompare(c, a, want.scores ? scoreFrom(want.scores) : undefined)
      expect([l.name, m.shortcut, m.rngd?.id ?? null, m.rtx?.id ?? null]).toEqual([l.name, want.shortcut, want.rngd, want.rtx])
      expect([l.name, m.rows[0].version ?? null, m.rows[1].version ?? null]).toEqual([l.name, want.rngdVersion, want.rtxVersion])
      const avail = (row: CompareModel['rows'][number]) => row.chips.filter((x) => x.available).map((x) => x.n)
      expect([l.name, avail(m.rows[0]), avail(m.rows[1])]).toEqual([l.name, want.rngdCounts, want.rtxCounts])
      checked++
    }
    // 37 links: Image + text and #embed (Embedding) draw no Text pair.
    expect(checked).toBe(35)
  })
})

describe('the shortcut chips (decision 8, Codex 17)', () => {
  it('does nothing when the active shortcut is clicked: the chip row sends "" and the shortcut stays on', () => {
    expect(shortcutPatch('same', '')).toBeUndefined()
    expect(shortcutPatch('best', '')).toBeUndefined()
    expect(shortcutPatch('same', 'same')).toBeUndefined()
    expect(shortcutPatch('best', 'best')).toBeUndefined()
  })

  it('switches shortcut and drops the hand-picked counts', () => {
    expect(shortcutPatch('same', 'best')).toEqual({ counts: 'best', rn: null, gn: null })
    expect(shortcutPatch('hand', 'same')).toEqual({ counts: 'same', rn: null, gn: null })
    expect(shortcutPatch('hand', 'best')).toEqual({ counts: 'best', rn: null, gn: null })
  })

  it('has no chip for "hand", and ignores anything else', () => {
    expect(shortcutPatch('same', 'hand')).toBeUndefined()
    expect(shortcutPatch('same', 'all')).toBeUndefined()
  })
})

describe('a count picked by hand', () => {
  const same = resolveCompare(of(GEMMA), {})

  it('writes both counts and leaves the shortcut', () => {
    expect(countPatch(same, 'rngd', '8')).toEqual({ counts: 'hand', rn: 8, gn: 2 })
    expect(countPatch(same, 'rtx', '1')).toEqual({ counts: 'hand', rn: 4, gn: 1 })
  })

  // A reader's pick always wins (the user's rule, 23 Dec; device counts ruled in on 24 Dec): the count shown, pressed, is
  // written until the address says it, so it stays when another choice would change the default.
  it('the count already drawn is a pick: hand, with both counts as drawn, until the address says exactly that', () => {
    expect(countPatch(same, 'rngd', '4')).toEqual({ counts: 'hand', rn: 4, gn: 2 })
    expect(countPatch(same, 'rtx', '2')).toEqual({ counts: 'hand', rn: 4, gn: 2 })
    const picked = resolveCompare(of(GEMMA), { counts: 'hand', rn: 4, gn: 2 })
    expect(countPatch(picked, 'rngd', '4')).toBeUndefined()
    expect(countPatch(picked, 'rtx', '2')).toBeUndefined()
    // By hand with a count left out, or one the side lacks: the address does not say what is drawn yet.
    expect(countPatch(resolveCompare(of(GEMMA), { counts: 'hand', rn: 4 }), 'rngd', '4')).toEqual({ counts: 'hand', rn: 4, gn: 2 })
    expect(countPatch(resolveCompare(of(GEMMA), { counts: 'hand', rn: 4, gn: 8 }), 'rngd', '4')).toEqual({ counts: 'hand', rn: 4, gn: resolveCompare(of(GEMMA), { counts: 'hand', rn: 4, gn: 8 }).rows[1].picked })
  })
  it('the count drawn by Best per side, pressed once it is scored, is a pick too', () => {
    const best = resolveCompare(of(GEMMA), { counts: 'best' }, () => 1)
    expect(best.pending).toBe(false)
    const [r, g] = best.rows
    expect(countPatch(best, 'rngd', String(r.picked))).toEqual({ counts: 'hand', rn: r.picked, gn: g.picked })
  })
  // Every way the address can ask for counts it has, with every pair of counts, on both sides.
  it('pressing the count shown changes nothing drawn, on either side: the same pair, and the same lines under the rows', () => {
    let [written, nothing] = [0, 0]
    for (const model of [GEMMA, BL, 'explorer-closest', 'explorer-same-count', 'explorer-older-count', 'no-client-command']) {
      const c = of(model)
      const has = (runs: readonly RunSummary[]) => [undefined, ...new Set(runs.map((r) => r.n))]
      const asks: ExplorerAsked[] = [{}, { counts: 'best' }, ...has(c.rngd).flatMap((rn) => has(c.rtx).map((gn) => ({ counts: 'hand' as const, rn, gn })))]
      const scores = [scoreFrom(BL_SCORES), () => 1, (r: RunSummary) => r.n, (r: RunSummary) => -r.n]
      for (const asked of asks)
        for (const score of asked.counts === 'best' ? scores : [undefined]) {
          const before = resolveCompare(c, asked, score)
          for (const row of before.rows) {
            if (row.picked === undefined) continue
            const patch = countPatch(before, row.side, String(row.picked)) as { rn?: number; gn?: number } | undefined
            const after = patch ? resolveCompare(c, { ...(asked.counts === 'hand' ? asked : {}), counts: 'hand', ...patch }) : before
            const at = JSON.stringify([model, asked, row.side])
            expect([after.rngd?.id, after.rtx?.id], at).toEqual([before.rngd?.id, before.rtx?.id])
            expect(after.rows, at).toEqual(before.rows)
            if (patch) written++
            else nothing++
          }
        }
    }
    expect(written).toBeGreaterThan(40)
    expect(nothing).toBeGreaterThan(20)
  })
  it('Best per side drawing a run with its own layout: the count shown, pressed, writes nothing, as the plain run at that count would be drawn', () => {
    const best = resolveCompare(of(BL), { counts: 'best' }, scoreFrom(BL_SCORES))
    expect([best.rngd?.id, best.rtx?.id]).toEqual([B.r4tp, B.g1])
    // Either row: both counts are written, so RTX PRO 6000's would change the RNGD run too.
    expect(countPatch(best, 'rngd', '4')).toBeUndefined()
    expect(countPatch(best, 'rtx', '1')).toBeUndefined()
    // Another count is a pick as ever.
    expect(countPatch(best, 'rngd', '8')).toEqual({ counts: 'hand', rn: 8, gn: 1 })
    // Where the plain run wins, so is the count shown.
    const plain = resolveCompare(of(BL), { counts: 'best' }, scoreFrom({ ...BL_SCORES, [B.r4tp]: 0 }))
    expect(plain.rngd?.layout).toBeFalsy()
    expect(countPatch(plain, 'rngd', String(plain.rngd?.n))).toEqual({ counts: 'hand', rn: plain.rngd?.n, gn: 1 })
  })
  it('it stays when the model changes: explorer-closest at ×2, then explorer-same-count still at ×2, not its own default', () => {
    const closest = resolveCompare(of('explorer-closest'), {})
    expect(closest.rows[1].picked).toBe(2)
    const patch = countPatch(closest, 'rtx', '2') as { rn: number; gn: number }
    expect(resolveCompare(of('explorer-same-count'), {}).rows[1].picked).not.toBe(2)
    expect(resolveCompare(of('explorer-same-count'), { counts: 'hand', rn: patch.rn, gn: patch.gn }).rows[1].picked).toBe(2)
  })

  it('does nothing for a count the side lacks, for "", or while Best per side waits for its scores', () => {
    // While Best per side waits for its scores neither count is known: a click then would write one count and drop
    // the other (counts=hand&rn=8, no gn), so it does nothing until the pair is drawn (Codex, task 11).
    const waiting = resolveCompare(of(GEMMA), { counts: 'best' })
    expect(waiting.pending).toBe(true)
    expect(countPatch(waiting, 'rngd', '8')).toBeUndefined()
    expect(countPatch(waiting, 'rtx', '1')).toBeUndefined()
    expect(countPatch(same, 'rngd', '2')).toBeUndefined()
    expect(countPatch(same, 'rtx', '8')).toBeUndefined()
    expect(countPatch(same, 'rngd', '')).toBeUndefined()
    expect(countPatch(same, 'rngd', 'x')).toBeUndefined()
  })

  it('writes the other side as drawn, even when it was a fallback', () => {
    const fell = resolveCompare(of('explorer-older-count'), { counts: 'hand', rn: 8, gn: 2 })
    expect(countPatch(fell, 'rtx', '2')).toEqual({ counts: 'hand', rn: 4, gn: 2 })
    const c: Candidates = of(GEMMA)
    const hand = resolveCompare(c, { counts: 'hand', rn: 8, gn: 4 })
    expect(countPatch(hand, 'rngd', '4')).toEqual({ counts: 'hand', rn: 4, gn: 2 })
  })

  it('leaves the other side as the address has it where it has no run', () => {
    const alone = resolveCompare(of('no-client-command'), {})
    expect(countPatch(alone, 'rngd', '4')).toEqual({ counts: 'hand', rn: 4 })
    // Its count in the address isn't touched, so the next model takes it (Codex on task 3, #1).
    const linked = resolveCompare(of('no-client-command'), { counts: 'hand', rn: 4, gn: 1 })
    expect(countPatch(linked, 'rngd', '4')).not.toHaveProperty('gn')
    expect(resolveCompare(of(GEMMA), { counts: 'hand', rn: 4, gn: 1 }).rows[1].picked).toBe(1)
    const m = resolveCompare({ ...of(GEMMA), rtx: [] }, {})
    expect(countPatch(m, 'rngd', '8')).toEqual({ counts: 'hand', rn: 8 })
  })
})

describe('compareOf: the Compare group of a resolved scenario', () => {
  const scen = (settings: Record<string, string>) => {
    const a = readExplorer(settings)
    return [resolveScenario(INDEX, FEATURED, a), a] as const
  }

  it('is resolveCompare on the task’s candidates for the model and shape shown', () => {
    const [s, a] = scen({})
    const m = compareOf(INDEX, s, a, undefined, CTX)
    expect(m).toEqual(resolveCompare(of(GEMMA), a))
    expect([m?.rngd?.id, m?.rtx?.id]).toEqual([G.r4, G.g2])
  })

  it('takes the task’s pool, so the chips are every count measured for that task (D20)', () => {
    const [s, a] = scen({ task: 'image-text' })
    const m = compareOf(INDEX, s, a, undefined, CTX)
    const pool = generationRuns(INDEX).filter((r) => r.task === 'image-text' && ['RNGD', 'RTX-PRO-6000'].some((h) => r.hw.startsWith(h)))
    expect(m?.rows[0].chips.map((c) => c.n)).toEqual([...new Set(pool.map((r) => r.n))].sort((x, y) => x - y))
  })

  it('is undefined where there is no model or shape (Embedding and Rerank until slice 8)', () => {
    const [s, a] = scen({ task: 'embedding' })
    expect(compareOf(INDEX, s, a, undefined, CTX)).toBeUndefined()
  })

  it('Best per side stays pending until every candidate file is loaded, then picks by the loaded scores', () => {
    const [s, a] = scen({ model: 'explorer-best-layout', counts: 'best' })
    const waiting = compareOf(INDEX, s, a, undefined, CTX)
    expect(waiting?.pending).toBe(true)
    expect(waiting?.rows.map((r) => r.picked)).toEqual([undefined, undefined])
    const some = new Map([...LOADED].filter(([k]) => k !== waiting?.toLoad[0]))
    expect(compareOf(INDEX, s, a, some, CTX)?.pending).toBe(true)
    const done = compareOf(INDEX, s, a, LOADED, CTX)
    expect(done?.pending).toBe(false)
    expect([done?.rngd?.id, done?.rtx?.id]).toEqual([B.r4tp, B.g1])
    expect(done?.toLoad).toEqual(waiting?.toLoad)
  })

  it('Best per side scores with the server power given', () => {
    const [s, a] = scen({ model: 'explorer-best-layout', counts: 'best' })
    const seen: number[] = []
    const ctx = { ...CTX, serverPower: (hw: string) => (seen.push(1), CTX.serverPower(hw)) }
    compareOf(INDEX, s, a, LOADED, ctx)
    expect(seen.length).toBeGreaterThan(0)
  })
})
