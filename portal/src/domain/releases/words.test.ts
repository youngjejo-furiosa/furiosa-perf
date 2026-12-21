// The Releases panel's words (slice 6, plan task 5; D144, D131, D142, D143). On every reference address, the title, the
// caption and "How this is calculated" are held to the source data and the rules in source.test.ts (titles, captions,
// notes; 21 Dec), which replaced the comparison with the old page's captured words here. What stays: each sentence a
// body adds, by name, and the words while run files load, still against the old page's capture.
import { describe, expect, it } from 'vitest'
import { releasePerBatch } from './batches'
import { releaseGrid } from './grid'
import { LINKS, loadedFor, SETS, type OldGrid, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases, type ReleasesScenario } from './state'
import { BOUNDS_COMPARED, releaseWords, type ReleaseWords } from './words'

function wordsOf(l: ReleasesLink, settings = l.settings): { s: ReleasesScenario; words: ReleaseWords } {
  const s = resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(settings), settings)
  const loaded = loadedFor(l.set, s.toLoad)
  const grid = releaseGrid(s, loaded)
  return { s, words: releaseWords(s, grid, releasePerBatch(s, grid, loaded)) }
}
const byName = (name: string) => LINKS.find((l) => l.name === name) as ReleasesLink
const DRAWN = LINKS.filter((l) => l.facts.words !== null)

describe('the sentences each body adds (D144)', () => {
  it('the bounds sentence only on a metric with an SLO', () => {
    expect(wordsOf(byName('default')).words.method[0]).toContain(BOUNDS_COMPARED)
    expect(wordsOf(byName('metric rack')).words.method[0]).toContain(BOUNDS_COMPARED)
    for (const l of DRAWN.filter((x) => x.facts.settings.point)) expect(wordsOf(l).words.method.join(' '), l.name).not.toContain(BOUNDS_COMPARED)
    expect(BOUNDS_COMPARED).toBe('A figure between two ≥ values compares the two lower bounds.')
  })
  it('the arrows: the dot, the head, the ticks, the scale, the strip and the order, said once', () => {
    expect(wordsOf(byName('six: arrows {arrows}')).words.method[1]).toBe(
      'Each arrow runs from a dot at 1×, the first release that measured the model, to its head at Total, the newest release over the first; ' +
        'a tick marks each release between, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
        'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is shared by the rows shown. ' +
        'The light strip is ±2% around 1×, a convention, not a measured noise level. ' +
        'Rows are ordered by Total, highest first, whatever Sort by says; Sort by orders the table.',
    )
  })
  it('per-batch: how tiles are ordered, and the figure on each, worded as RNGD vs GPU\'s method sentence with "both releases"', () => {
    expect(wordsOf(byName('metric tps')).words.method[1]).toBe(
      'Tiles follow Sort by; the figure on each tile is the newest release over the first, the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at the peak where there is no such batch.',
    )
    expect(wordsOf(byName('metric tpot')).words.method[1]).toContain('or at batch 1 where there is no such batch.')
  })
  it('per-batch, line two: the two releases each batch compares, in full, and "Lower is better." where it is', () => {
    expect(wordsOf(byName('six: tps, six series')).words.caption[1]).toBe("Each batch's multiple is 2026.5.0b5 over 2026.4.0.")
    expect(wordsOf(byName('six: tpot, six series')).words.caption[1]).toBe("Each batch's multiple is 2026.5.0b5 over 2026.4.0. Lower is better.")
  })
  it('the table\'s order in words, for its description (Codex #17): the sort the rows follow', () => {
    expect(wordsOf(byName('default')).words.order).toBe('Rows are ordered by Total, highest first.')
    expect(wordsOf(byName('sort latest')).words.order).toBe('Rows are ordered by the step on 4.0, highest first; rows with no step there come last.')
    // The arrows are always by Total (Codex #8), whatever Sort by asks.
    expect(wordsOf(byName('arrows, sort abs, show 10 {arrows}')).words.order).toBe('Rows are ordered by Total, highest first.')
  })
  it('the empty lines are the grid\'s (D143)', () => {
    const hidden = DRAWN.find((l) => (l.facts.grid as OldGrid).total > 0 && (l.facts.grid as OldGrid).shown === 0) as ReleasesLink
    expect(wordsOf(hidden).words.empty).toBe('No featured model was measured on two or more releases for this selection.')
    expect(wordsOf(byName('default')).words.empty).toBeUndefined()
  })
})

describe('no shape, and while run files load', () => {
  it('"No RNGD results.": no caption and no method, the line alone', () => {
    const s = resolveReleases({ generated: '', runs: [] }, {}, {}, {})
    const words = releaseWords(s, releaseGrid(s, new Map()), undefined)
    expect([words.caption, words.method, words.empty]).toEqual([[], [], 'No RNGD results.'])
  })
  it('loading: the title, line one and the method, which the scenario settles; no line two', () => {
    const l = byName('default')
    const s = resolveReleases(SETS.main.index, SETS.main.featured, readReleases(l.settings), l.settings)
    const words = releaseWords(s, undefined, undefined)
    expect(words.title).toBe((l.facts.words as { title: string }).title)
    expect(words.caption).toEqual([(l.facts.words as { caption: string }).caption])
    // The old sentence but for "at or above" (Releases task 11, code review #5).
    expect(words.method[0]).toBe(`${(l.facts.words as { how: string }).how.replace('≥: still above ', '≥: still at or above ')} ${BOUNDS_COMPARED}`)
    expect(words.empty).toBeUndefined()
  })
})
