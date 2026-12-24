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
      'Each arrow runs from a dot at 1×, the model\'s first release with a result, to its head at Total, its last over its first; ' +
        'a tick marks each release between that has a result, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
        'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is one scale for every row, those that Featured or a search leaves out too. ' +
        'The light strip is ±2% around 1×, a convention, not a measured noise level. ' +
        'Rows are ordered by Total, highest first.',
    )
  })
  it('per-batch: what each batch\'s multiple compares, and the figure on each row of the list, turned over where lower is better (Codex on the plan, #18)', () => {
    expect(wordsOf(byName('metric tps')).words.method[1]).toBe(
      "The multiple in each batch's label is the model's newest release over its oldest. The figure on each row of the list is the same over all batches: the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at the peak where there is no such batch.",
    )
    expect(wordsOf(byName('metric tpot')).words.method[1]).toMatch(/^The multiple in each batch's label is the model's oldest release over its newest\. /)
    expect(wordsOf(byName('metric tpot')).words.method[1]).toContain('or at batch 1 where there is no such batch.')
  })
  it('per-batch, line two: what each batch\'s multiple compares, true of the figure drawn whichever way is better (Codex on the plan, #18)', () => {
    for (const [name, line] of [
      ['six: tps, six series', "Each batch's multiple is the model's newest release over its oldest."],
      ['six: tpot, six series', "Each batch's multiple is the model's oldest release over its newest. Lower is better."],
    ] as const) {
      const l = byName(name)
      expect(wordsOf(l).words.caption[1]).toBe(line)
      const s = wordsOf(l).s
      const loaded = loadedFor(l.set, s.toLoad)
      const g = releasePerBatch(s, releaseGrid(s, loaded), loaded)?.bars.groups.find((x) => x.ratio !== null && x.values[0] !== x.values.at(-1))
      const [newest, oldest] = [g?.values[0] as number, g?.values.at(-1) as number]
      // The two ends differ, or either way round would read 1.
      expect(newest).not.toBe(oldest)
      expect(g?.ratio).toBeCloseTo(/newest release over/.test(line) ? newest / oldest : oldest / newest, 12)
    }
  })
  it('no word of the page says "Sort by" or "tile": the order is in the menu under the count', () => {
    for (const l of DRAWN) expect(JSON.stringify(wordsOf(l).words), l.name).not.toMatch(/Sort by|[Tt]ile/)
  })
  it('the table\'s order in words, for its description (Codex #17): the sort the rows follow', () => {
    expect(wordsOf(byName('default')).words.order).toBe('Rows are ordered by Total, highest first.')
    expect(wordsOf(byName('sort latest')).words.order).toBe('Rows are ordered by the step on 4.0, highest first; rows with no step there come last.')
    // The arrows are always by Total (Codex #8), whatever Sort by asks.
    expect(wordsOf(byName('arrows, sort abs, show 10 {arrows}')).words.order).toBe('Rows are ordered by Total, highest first.')
  })
  it('the empty lines are the grid\'s (D143)', () => {
    const hidden = DRAWN.find((l) => (l.facts.grid as OldGrid).total > 0 && (l.facts.grid as OldGrid).shown === 0) as ReleasesLink
    expect(wordsOf(hidden).words.empty).toBe('With these settings, no featured model has a result on two or more releases at 20 tok/s per user.')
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
    // The old sentence but for "at or above" (Releases task 11, code review #5) and "with a result" (Codex on layout task 5).
    const how = (l.facts.words as { how: string }).how
      .replace('≥: still above ', '≥: still at or above ')
      .replace('the previous release that measured the model (', 'the previous release with a result for the model (')
      .replace('Total = first measured → latest.', 'Total = first result → latest.')
    expect(words.method[0]).toBe(`${how} ${BOUNDS_COMPARED}`)
    expect(words.empty).toBeUndefined()
  })
})

// Codex on layout task 5: at an SLO a release can measure a model and have no result, so no sentence may say that the
// first or the previous release is the one that measured it.
describe('the release a row starts at, or is read against, is one with a result', () => {
  const at = (settings: Record<string, string>) => {
    const s = resolveReleases(SETS.main.index, SETS.main.featured, readReleases(settings), settings)
    const loaded = loadedFor('main', s.toLoad)
    const grid = releaseGrid(s, loaded)
    return { s, loaded, grid, words: releaseWords(s, grid, undefined) }
  }
  it('slo=60: solar is measured on 2.0, with no result there; its row starts at 3.0, and both views say "with a result"', () => {
    const settings = { slo: '60', q: 'solar' }
    const { s, loaded, grid, words } = at({ ...settings, view: 'arrows' })
    const row = grid.rows[0]
    expect([grid.rows.length, row?.total.first, row?.total.last]).toEqual([1, '2026.3.0', '2026.4.0'])
    const older = s.runs.filter((r) => r.model === row?.model && r.n === row.n && r.ver === '2026.2.0')
    expect(older.some((r) => (loaded.get(r.id)?.points ?? []).some((p) => p.ok))).toBe(true)
    expect(words.caption[1]).toMatch(/^Each arrow runs from the model's first release with a result to its last\. /)
    expect(words.method[0]).toContain(' Total = first result → latest.')
    const table = at(settings).words
    expect(table.caption[1]).toMatch(/^▲ better, ▼ worse than the previous release with a result for the model\. /)
    expect(table.method[0]).toContain('the multiple over the previous release with a result for the model (higher is better). Total = first result → latest.')
  })
  it('no sentence of any address says that a release measured the model', () => {
    for (const l of DRAWN) expect(JSON.stringify(wordsOf(l).words), l.name).not.toMatch(/release that measured|first measured/)
  })
})
