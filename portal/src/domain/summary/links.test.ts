// RNGD vs GPU's ranking, bars and words on every reference link (slice 5, plan task 5; the slice's own gate): the order,
// each multiple with its mark, each value with its bound, the bars, notes, tiles, per-batch chart and the panel's words
// worked out by rank.ts, batches.ts and words.ts, against what the old page showed and worked out (task 1's reader,
// through summary-rank.sample.json). Numbers within 1e-9, text character for character after D87's renaming; the only
// differences allowed are D100's, each named by its reason.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { asksPoolingBest, compareRankFacts, newRankFacts, poolingBestApplied, REASONS, STEP_FACT, type RankDifference } from './rank-facts.testing'
import { RANK_LINKS } from './rank-sample.testing'
import { HARDWARE, INDEX, sampleFile } from './summary.testing'

const runs = new Map(INDEX.runs.map((r) => [r.id, r]))
const runOf = (id: string) => runs.get(id) as RunSummary
const LISTED: ReadonlySet<string> = new Set(Object.values(REASONS))
const unexpected = (found: readonly RankDifference[]) => found.filter((f) => !f.accepted || !LISTED.has(f.accepted))
// D90, D100 (5), Codex #9: the old page at a dev=best address on Embedding or Rerank applied Best per side while its
// control read "Same as RNGD"; the new page applies Same as RNGD, and equals the old page at dev=match, the link's pair.
const pairOf = (name: string) => RANK_LINKS.find((l) => l.name === name.replace(' (same address)', ', against Same as RNGD'))

describe('every reference link: the ranking, the bars and the words equal the old page\'s, but for D100\'s differences', () => {
  for (const link of RANK_LINKS) {
    it(link.name, () => {
      const now = newRankFacts(INDEX, link.featured, link.settings, sampleFile)
      const poolingBest = asksPoolingBest(link.settings, now) && poolingBestApplied(link.old)
      const against = poolingBest ? pairOf(link.name)?.old : link.old
      expect(against, `the old facts to compare ${link.name} with`).toBeDefined()
      const { counted, found } = compareRankFacts(against as typeof link.old, now, HARDWARE, runOf)
      expect(counted).toBeGreaterThan(0)
      expect(unexpected(found)).toEqual([])
    })
  }
})

describe('F17: no step under Featured is required, not only allowed (feedback round 1 task 8)', () => {
  it('on the default link (Featured hiding most models), the old step fails the comparison', () => {
    const link = RANK_LINKS.find((l) => l.name === 'default')
    expect(link?.old.show).toBe('featured')
    expect(link?.old.more).not.toBeNull()
    const now = newRankFacts(INDEX, link?.featured as never, link?.settings ?? {}, sampleFile)
    expect(unexpected(compareRankFacts(link?.old as never, now, HARDWARE, runOf).found)).toEqual([])
    const oldWay = { ...now, more: link?.old.more ?? null }
    expect(unexpected(compareRankFacts(link?.old as never, oldWay, HARDWARE, runOf).found).map((f) => f.fact)).toEqual([STEP_FACT])
  })
})

// Feedback round 1 task 12 (the `required` flag left to it by task 8): every listed difference is required, not only
// the round's. Where one applies, the old page's way is a difference too. Two of the older ones, by putting the old
// page's way back into what the new page worked out: D100 (10)'s one space and D100 (9)'s dash.
describe('every listed difference is required, the older ones too (feedback round 1 task 12)', () => {
  const compare = (link: (typeof RANK_LINKS)[number], f: (now: ReturnType<typeof newRankFacts>) => ReturnType<typeof newRankFacts>) => {
    const now = newRankFacts(INDEX, link.featured, link.settings, sampleFile)
    return { now: unexpected(compareRankFacts(link.old, now, HARDWARE, runOf).found), oldWay: unexpected(compareRankFacts(link.old, f(now), HARDWARE, runOf).found).map((d) => d.fact) }
  }
  it('D100 (10): the old two spaces before a count fail', () => {
    const link = RANK_LINKS.find((l) => !asksPoolingBest(l.settings, newRankFacts(INDEX, l.featured, l.settings, sampleFile)) && l.old.rows.some((r) => r.values.some((v) => v.includes('  ×'))))
    expect(link).toBeDefined()
    const i = (link as (typeof RANK_LINKS)[number]).old.rows.findIndex((r) => r.values.some((v) => v.includes('  ×')))
    const r = compare(link as (typeof RANK_LINKS)[number], (now) => ({ ...now, rows: now.rows.map((x, j) => (j === i ? { ...x, values: (link as (typeof RANK_LINKS)[number]).old.rows[i]!.values } : x)) }))
    expect(r.now).toEqual([])
    expect(r.oldWay).toEqual([`row ${i + 1} (${(link as (typeof RANK_LINKS)[number]).old.rows[i]!.model}): both values with their "≥" and count`])
  })
  it('D100 (9): no dash where a row has no multiple fails', () => {
    const link = RANK_LINKS.find((l) => !asksPoolingBest(l.settings, newRankFacts(INDEX, l.featured, l.settings, sampleFile)) && l.old.rows.some((r) => r.multiple === null))
    expect(link).toBeDefined()
    const i = (link as (typeof RANK_LINKS)[number]).old.rows.findIndex((r) => r.multiple === null)
    const r = compare(link as (typeof RANK_LINKS)[number], (now) => ({ ...now, rows: now.rows.map((x, j) => (j === i ? { ...x, multiple: null } : x)) }))
    expect(r.now).toEqual([])
    expect(r.oldWay).toEqual([`row ${i + 1} (${(link as (typeof RANK_LINKS)[number]).old.rows[i]!.model}): the multiple with its mark`])
  })
})

describe('the comparison covers the gate\'s cases', () => {
  const all = RANK_LINKS.map((l) => ({ link: l, ...compareRankFacts(l.old, newRankFacts(INDEX, l.featured, l.settings, sampleFile), HARDWARE, runOf) }))
  it('compares a fixed number of facts (a skipped link or fact changes it)', () => {
    expect(all.reduce((n, x) => n + x.counted, 0)).toBe(17084)
  })
  it('each listed difference is seen on some link, so none is listed for nothing', () => {
    const seen = new Set(all.flatMap((x) => x.found.map((f) => f.accepted)))
    expect([...LISTED].filter((r) => !seen.has(r))).toEqual([])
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
