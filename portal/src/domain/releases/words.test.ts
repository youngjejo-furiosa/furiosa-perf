// The Releases panel's words (slice 6, plan task 5; D144, D131, D142, D143). Expected values: on every reference link
// the old page drew, its title, caption and "How this is calculated" as task 1's reader captured them, word for word,
// with each of the portal's additions checked after the old text and each difference said where it is (D149).
import { describe, expect, it } from 'vitest'
import { releasePerBatch } from './batches'
import { releaseGrid } from './grid'
import { LINKS, loadedFor, SETS, type OldGrid, type OldPerBatch, type ReleasesLink } from './releases.testing'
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

const TABLE_KEY =
  'A figure within ±2% of 1× is muted; past that it is marked ▲ (better) or ▼ (worse), and a worse one has a rule beside its cell. ' +
  'The 2% is a convention, not a measured noise level. ' +
  '“Models better ▲ / worse ▼ than the previous release” counts the ▲ and ▼ of each release over every row of this selection, including rows Show hides.'

// The per-batch method's one reworded phrase (plan §6): the multiple is in each batch's label (K13), not above it.
const OLD_MULTIPLE = 'the multiple above each batch is'
const NEW_MULTIPLE = "the multiple in each batch's label is"

describe('every reference link the old page drew: its words, then the portal\'s', () => {
  it('covers every link but the one where the old page failed, every metric, and the three bodies', () => {
    expect(DRAWN.length).toBe(LINKS.length - 1)
    expect(new Set(DRAWN.map((l) => l.facts.settings.metric)).size).toBe(10)
    const bodies = new Set(DRAWN.map((l) => (l.facts.settings.point ? 'per-batch' : wordsOf(l).s.view.applied)))
    expect(bodies).toEqual(new Set(['table', 'arrows', 'per-batch']))
  })
  for (const link of DRAWN) {
    it(`${link.set}: ${link.name}`, () => {
      const old = link.facts.words as NonNullable<ReleasesLink['facts']['words']>
      const { s, words } = wordsOf(link)
      // The title, word for word.
      expect(words.title).toBe(old.title)
      // Caption, line one: word for word, but for `dev=04`, which reads as ×4 (D131, D149 (7)).
      const one = link.settings.dev === '04' && !link.tags.fallback ? old.caption.replace('RNGD ×04.', 'RNGD ×4.') : old.caption
      expect(words.caption[0]).toBe(one)
      const slo = s.metric.uses.slo
      const bound = slo ? ` ${BOUNDS_COMPARED}` : ''
      const g = link.facts.grid as OldGrid
      const shown = g.shown > 0
      if (link.facts.settings.point) {
        // Per-batch: the old method word for word but for where the multiple is (portal-orch's call, 15 Dec; Releases
        // task 9): in each batch's label, not above it. Then how tiles are ordered and what their figure is (D142, D144).
        expect(old.how).toContain(OLD_MULTIPLE)
        expect(words.method[0]).toBe(old.how.replace(OLD_MULTIPLE, NEW_MULTIPLE))
        expect(words.method[0]).not.toContain('above each batch')
        expect(words.method[1]).toMatch(/^Tiles follow Sort by; the figure on each tile is the newest release over the first/)
        const p = link.facts.perBatch as OldPerBatch | null
        if (p) {
          const lower = p.legend?.includes('lower is better') ? ' Lower is better.' : ''
          const pair = p.series.length > 1 ? `Each batch's multiple is ${p.series[p.series.length - 1]?.version} over ${p.series[0]?.version}.` : ''
          expect(words.caption.slice(1)).toEqual([`${pair}${lower}`.trim()].filter((x) => x))
        } else expect(words.caption.length).toBe(1)
      } else if (s.view.applied === 'arrows') {
        // Arrows: the metric's sentence, Total and the bound's, then what the marks are.
        expect(words.method[0]).toBe(`${old.parts.metricHow} Total = first measured → latest.${old.parts.bound}${bound}`)
        expect(words.method[1]).toMatch(/^Each arrow runs from a dot at 1×/)
        expect(words.method[1]).toContain('±2%')
        if (shown) expect(words.caption[1]).toBe(`Each arrow runs from the first release that measured the model to the newest. furiosa-llm releases ${g.versions.join(', ')}.`)
      } else {
        // Table: the old method word for word, the bounds sentence for an SLO metric after its "≥" sentence, then the band
        // and the counts row.
        expect(words.method[0]).toBe(`${old.how}${bound}`)
        expect(words.method[1]).toBe(TABLE_KEY)
        // Line two: the glyphs, and every release in full (D138, D144).
        if (shown) expect(words.caption[1]).toBe(`▲ better, ▼ worse than the previous release that measured the model. furiosa-llm releases ${g.versions.join(', ')}.`)
      }
      if (!shown) expect(words.caption.length, 'no line two with no row shown').toBe(1)
      expect(words.method.length).toBe(2)
    })
  }
})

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
    expect(words.method[0]).toBe(`${(l.facts.words as { how: string }).how} ${BOUNDS_COMPARED}`)
    expect(words.empty).toBeUndefined()
  })
})
