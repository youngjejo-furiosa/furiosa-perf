// RNGD vs GPU's ranking, bars and words on every reference link (slice 5, plan task 5; the slice's own gate): the order,
// Show, each side's run, the bars, notes, tiles, the pick and the key worked out by rank.ts, batches.ts and
// words.ts (the values, multiples, words and per-batch chart are held by source.test.ts against the source data since
// 21 Dec), against what the old page showed and worked out (task 1's reader,
// through summary-rank.sample.json). Numbers within 1e-9, text character for character after D87's renaming; the only
// differences allowed are D100's, each named by its reason.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { asksPoolingBest, compareRankFacts, newRankFacts, poolingBestApplied, REASONS, type RankDifference } from './rank-facts.testing'
import { RANK_LINKS } from './rank-sample.testing'
import { HARDWARE, INDEX, sampleFile } from './summary.testing'

const runs = new Map(INDEX.runs.map((r) => [r.id, r]))
const runOf = (id: string) => runs.get(id) as RunSummary
const LISTED: ReadonlySet<string> = new Set(Object.values(REASONS))
// The facts the source-data checks hold (source.test.ts, 21 Dec): compared there with what the index and the run files
// say, so no longer with the old page here. Kept here: the order, Show, the run each side reads, the bar
// scale and lengths, the notes after a name, the colour from 1×, the tiles, the pick, its heading, the legend, the key,
// the axis titles and the empty lines.
const HELD: readonly RegExp[] = [
  /^ranked .*: the per-batch, single-value and ranking ratios/, // values
  /^the ranked total$/, // counts
  /: both values with their "≥" and count$/, // precision
  /: the multiple with its mark$/, // precision
  /: the bound \(/, // precision
  /^the title$/, // titles
  /^the caption$/, // captions
  /^"How this is calculated"/, // notes
  /^the chart's series names$/, // axis ticks (the per-batch chart)
  /^the batches drawn$/, // axis ticks
  /^b\d+: /, // axis ticks
  /^"No measured batches\."$/, // axis ticks
]
const held = (fact: string) => HELD.some((h) => h.test(fact))
// The listed differences that were only ever about held facts: required there by the source-data checks' exact text.
const HELD_REASONS: ReadonlySet<string> = new Set([REASONS.space, REASONS.dash, REASONS.hints, REASONS.kwOther, REASONS.lower, REASONS.series, REASONS.label, REASONS.method, REASONS.scenario, REASONS.best, REASONS.servers, REASONS.noPower, REASONS.borrowed])
const unexpected = (found: readonly RankDifference[]) => found.filter((f) => !held(f.fact) && (!f.accepted || !LISTED.has(f.accepted)))
// D90, D100 (5), Codex #9: the old page at a dev=best address on Embedding or Rerank applied Best per side while its
// control read "Same as RNGD"; the new page applies Same as RNGD, and equals the old page at dev=match, the link's pair.
const pairOf = (name: string) => RANK_LINKS.find((l) => l.name === name.replace(' (same address)', ', against Same as RNGD'))
// Top 10, 20 and 50 are gone (layout plan, task 3): a link that asks for one opens on Featured, so it is held to the old
// page at the same address with no Show. On TPS that is the link whose pick Show hides, which draws the first tile.
const TOP_N: Readonly<Record<string, string>> = {
  'show=10 (two rows at 88 %)': 'default',
  'show=20': 'default',
  'show=50 (more than are ranked)': 'default',
  'show=010, a number written with a zero': 'default',
  'show=10 on tps': 'pick a model Show hides (the first tile)',
}
const oldOf = (link: (typeof RANK_LINKS)[number]) => (RANK_LINKS.find((l) => l.name === (TOP_N[link.name] ?? link.name)) as typeof link).old

describe('every reference link: the order, Show, the bars, notes, tiles and pick equal the old page\'s, but for D100\'s differences', () => {
  for (const link of RANK_LINKS) {
    it(link.name, () => {
      const now = newRankFacts(INDEX, link.featured, link.settings, sampleFile)
      const poolingBest = asksPoolingBest(link.settings, now) && poolingBestApplied(link.old)
      const against = poolingBest ? pairOf(link.name)?.old : oldOf(link)
      expect(against, `the old facts to compare ${link.name} with`).toBeDefined()
      const { facts, found } = compareRankFacts(against as typeof link.old, now, HARDWARE, runOf)
      expect(facts.filter((f) => !held(f.fact)).length).toBeGreaterThan(0)
      expect(unexpected(found)).toEqual([])
    })
  }
})

describe('Top N links (layout plan, task 3)', () => {
  it('are the ones paired above: every link the old page settled on a number for, and no other', () => {
    expect(RANK_LINKS.filter((l) => /^\d+$/.test(l.old.show ?? '')).map((l) => l.name).sort()).toEqual(Object.keys(TOP_N).sort())
  })
})

describe('A18: the scale over every model ranked is required, not only allowed', () => {
  it('on the default link (Featured without the largest multiple), the old scale and bars fail the comparison', () => {
    const link = RANK_LINKS.find((l) => l.name === 'default') as (typeof RANK_LINKS)[number]
    const now = newRankFacts(INDEX, link.featured, link.settings, sampleFile)
    expect(now.scale).not.toEqual(link.old.scale)
    const oldWay = { ...now, scale: link.old.scale, rows: now.rows.map((r, i) => ({ ...r, bars: link.old.rows[i]?.bars ?? r.bars })) }
    const wrong = unexpected(compareRankFacts(link.old, oldWay, HARDWARE, runOf).found).map((f) => f.fact)
    expect(wrong).toHaveLength(1 + link.old.rows.length)
    expect(wrong[0]).toMatch(/^the bar scale over every model ranked/)
  })
})

// Feedback round 1 task 12's two required-difference tests (D100 (10)'s one space, D100 (9)'s dash) went with the facts
// they were about: the values and the multiple as written are held by the source-data checks (source.test.ts,
// "precision"), which require the one space and the dash outright.

describe('the comparison covers the gate\'s cases', () => {
  const all = RANK_LINKS.map((l) => ({ link: l, ...compareRankFacts(oldOf(l), newRankFacts(INDEX, l.featured, l.settings, sampleFile), HARDWARE, runOf) }))
  it('compares a fixed number of facts (a skipped link or fact changes it)', () => {
    // 17084 before the source-data checks took the facts they hold (HELD). 9073 before layout plan task 3, which took away
    // the step button (one fact on each of the 123 links with results) and the 57 rows the five Top N links drew beyond
    // Featured's five (four facts a row).
    expect(all.reduce((n, x) => n + x.facts.filter((f) => !held(f.fact)).length, 0)).toBe(8722)
  })
  it('each listed difference is seen on some link, so none is listed for nothing', () => {
    const seen = new Set(all.flatMap((x) => x.found.filter((f) => !held(f.fact)).map((f) => f.accepted)))
    expect([...LISTED].filter((r) => !HELD_REASONS.has(r) && !seen.has(r))).toEqual([])
  })
  it('the cases: "≥", "≤", both bounds unmarked, no multiple, the 88 % cap, "faster", "slower", the fallback', () => {
    const rows = RANK_LINKS.flatMap((l) => l.old.rows)
    expect(rows.some((r) => r.bound === '≥')).toBe(true)
    expect(rows.some((r) => r.bound === '≤')).toBe(true)
    expect(rows.some((r) => r.bound === '' && r.values.every((v) => v.startsWith('≥')))).toBe(true)
    expect(rows.some((r) => r.multiple === null)).toBe(true)
    expect(rows.filter((r) => r.bars[0] === 88).length).toBeGreaterThanOrEqual(2)
    const multiples = JSON.stringify(RANK_LINKS.map((l) => [l.old.rows.map((r) => r.multiple), l.old.perBatch?.groups.map((g) => g.multiple)]))
    expect(multiples).toContain('faster')
    expect(multiples).toContain('slower')
    expect(RANK_LINKS.some((l) => l.old.context.point && l.old.ranked.some((x) => x.perBatch === null && x.single !== null))).toBe(true)
  })
})

