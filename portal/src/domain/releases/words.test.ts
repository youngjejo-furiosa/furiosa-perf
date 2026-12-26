// The Releases panel's words (slice 6, plan task 5; D144, D131, D142, D143). On every reference address, the title, the
// caption and "How this is calculated" are held to the source data and the rules in source.test.ts (titles, captions,
// notes; 21 Dec), which replaced the comparison with the old page's captured words here. What stays: each sentence a
// body adds, by name, and the words while run files load, still against the old page's capture.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import { madeFile, madeIndex, madeRun } from '../summary/summary.testing'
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
      'Each arrow runs from a dot at 1×, the row\'s first release with a result, to its head at Total, its last over its first; ' +
        'a tick marks each release between that has a result, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
        'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is one scale for every row, those that Featured or a search leaves out too. ' +
        'The light strip is ±2% around 1×, a convention, not a measured noise level. ' +
        'A row is muted by its Total as written, to two decimals, from 0.98× to 1.02×, so a muted arrow may end just past the strip. ' +
        'Rows are ordered by Total, highest first.',
    )
  })
  it('the table: the change leads and the value is the small one, the flags have a line of their own, the limit is read on the figure as written, and no sentence names what is no longer drawn (Table A)', () => {
    const method = wordsOf(byName('default')).words.method
    expect(method).toHaveLength(2)
    expect(method[0]).toContain(' In each cell, the figure with × is the change over the previous release with a result in the row (higher is better), and the smaller one is the value on that release. ')
    expect(method[0]).toContain(' “Flags turned on” names the server flags a release turned on (e.g. overlap = --enable-overlap-scheduling).')
    expect(method[1]).toBe(
      'A change is read as written, to two decimals: within ±2% of 1× (0.98× to 1.02×) it is muted; past that it is marked ▲ (better) or ▼ (worse) and coloured. ' +
        'The 2% is a convention, not a measured noise level. The first row counts the ▲ and ▼ of each release over the rows shown.',
    )
    expect(method.join(' ')).not.toMatch(/small figure is the multiple|header marks|rule beside|Models better/)
  })
  it('per-batch: what each batch\'s multiple compares, and the figure on each row of the list, turned over where lower is better (Codex on the plan, #18)', () => {
    expect(wordsOf(byName('metric tps')).words.method[1]).toBe(
      "The multiple in each batch's label is the picked row's newest release over its oldest. The figure on each row of the list is the same over all batches: the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at the peak where there is no such batch.",
    )
    expect(wordsOf(byName('metric tpot')).words.method[1]).toMatch(/^The multiple in each batch's label is the picked row's oldest release over its newest\. /)
    expect(wordsOf(byName('metric tpot')).words.method[1]).toContain('or at batch 1 where there is no such batch.')
  })
  it('per-batch, line two: what each batch\'s multiple compares, true of the figure drawn whichever way is better (Codex on the plan, #18)', () => {
    for (const [name, line] of [
      ['six: tps, six series', "Each batch's multiple is the picked row's newest release over its oldest."],
      ['six: tpot, six series', "Each batch's multiple is the picked row's oldest release over its newest. Lower is better."],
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
    expect(wordsOf(hidden).words.empty).toBe('With these settings, no featured model has a result on two or more releases with the same device count at 20 tok/s per user.')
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
    // The old page's own metric sentence and its "≥" one ("at or above": Releases task 11, code review #5); the sentences
    // between are the table's (Table A; source.test.ts has them word for word).
    const [metric, bound] = (l.facts.words as { how: string }).how.replace('≥: still above ', '≥: still at or above ').split(/ Each cell is .*?--enable-overlap-scheduling\)\./)
    expect(metric).not.toBe('')
    expect(words.method[0]?.startsWith(`${metric} In each cell, `)).toBe(true)
    expect(words.method[0]?.endsWith(`${bound} ${BOUNDS_COMPARED}`)).toBe(true)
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
    expect(words.caption[1]).toMatch(/^Each arrow runs from the row's first release with a result to its last\. /)
    expect(words.method[0]).toContain(' Total = first result → latest.')
    const table = at(settings).words
    expect(table.caption[1]).toMatch(/^▲ better, ▼ worse than the previous release with a result in the row\. /)
    expect(table.method[0]).toContain('the change over the previous release with a result in the row (higher is better), ')
    expect(table.method[0]).toContain(' Total = first result → latest. ')
  })
  it('no sentence of any address says that a release measured the model', () => {
    for (const l of DRAWN) expect(JSON.stringify(wordsOf(l).words), l.name).not.toMatch(/release that measured|first measured/)
  })
})

// The user, 24 Dec: a model whose results on different releases use different layouts has no row, and the page says so in one sentence, the
// caption's last line, so nothing above it moves.
describe('a model left out because its results use different layouts', () => {
  const run = (id: string, model: string, ver: string, layout = '') => madeRun(id, 'RNGD', 4, { model, ver, layout })
  const file = madeFile([{ conc: 1, out: 100 }, { conc: 4, out: 300 }])
  const wordsAt = (runs: ReturnType<typeof run>[], settings: Record<string, string>) => {
    const asked = { show: 'all', scen: '1024/1024', ...settings }
    const s = resolveReleases(madeIndex({ runs, files: {} }), {}, readReleases(asked), asked)
    const loaded = new Map(s.toLoad.map((id) => [id, decodeRunFile(file)]))
    const grid = releaseGrid(s, loaded)
    return releaseWords(s, grid, releasePerBatch(s, grid, loaded))
  }
  const SAID = "1 model isn't listed because its results on different releases use different layouts."
  const changed = [run('a2', 'a', '2026.2.0'), run('a3', 'a', '2026.3.0', 'tp2-dp2')]
  const kept = [run('b2', 'b', '2026.2.0'), run('b3', 'b', '2026.3.0')]
  it('the last line of the caption in every body and over an empty result; no line at all where no model left', () => {
    for (const settings of [{}, { view: 'arrows' }, { metric: 'tps' }] as Record<string, string>[]) {
      const [withIt, without] = [wordsAt([...changed, ...kept], settings), wordsAt(kept, settings)]
      expect(withIt.caption).toEqual([...without.caption, SAID])
    }
    const none = wordsAt(changed, {})
    expect([none.caption.length, none.caption[1], none.empty?.includes('with the same device count and layout')]).toEqual([2, SAID, true])
  })
  it('"How this is calculated" says a row is one layout, where a layout plays a part', () => {
    const line = ' A row compares one layout with itself; one other than the default is named after the count.'
    for (const settings of [{}, { view: 'arrows' }, { metric: 'tps' }] as Record<string, string>[]) {
      const [withIt, without] = [wordsAt([...changed, ...kept], settings), wordsAt(kept, settings)]
      expect(withIt.method[0]).toContain(line)
      expect(withIt.method[0]?.replace(line, '')).toBe(without.method[0])
    }
  })
})
