// The per-batch body's rules (slice 6, plan task 5; D142; plan review Codex #10, #11). Expected values: on every
// reference link where the old page drew tiles and a chart, the tiles' order and the pick task 1's reader captured from
// it (releases.sample.json), which the list keeps; each row's figure and Total, the heading, the series and their runs, and every
// batch's readings, texts and multiple are held to the source data in source.test.ts (21 Dec). The made-up cases below
// are worked by hand.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun } from '../../data/types'
import { batchLine } from '../batch-chart'
import { madeFile, madeIndex, madeRun } from '../summary/summary.testing'
import { releaseGrid } from './grid'
import { releaseBatches, releaseList, releasePerBatch, type ReleasePerBatch } from './batches'
import { LINKS, loadedFor, mixedRows, SETS, type OldPerBatch, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases } from './state'


function bodyOf(l: ReleasesLink, settings = l.settings) {
  const s = resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(settings), settings)
  const loaded = loadedFor(l.set, s.toLoad)
  const grid = releaseGrid(s, loaded)
  return { s, grid, loaded, body: releasePerBatch(s, grid, loaded) }
}
const PER_BATCH = LINKS.filter((l) => l.facts.perBatch !== null)
const byName = (name: string) => LINKS.find((l) => l.name === name) as ReleasesLink

describe('every reference link where the old page drew tiles and a chart: the list\'s order and the pick equal its tiles\'', () => {
  it('covers both sets, every per-batch metric, and the cases D147 and Codex #7, #11 name', () => {
    expect(PER_BATCH.length).toBe(33)
    expect(new Set(PER_BATCH.map((l) => l.facts.settings.metric))).toEqual(new Set(['tps', 'total', 'out', 'tpw', 'tpu', 'tpot', 'ttft']))
    for (const n of ['six: tps, six series', 'six: tps, one batch', 'six: tps, batches', 'six: tpw, batches', 'six: tps, disjoint', 'pick five series', 'pick a multiple on one batch', 'pick nope', 'six: tps, two counts x8'])
      expect(PER_BATCH.map((l) => l.name)).toContain(n)
    // Where the old page drew no tiles, neither does the new one.
    for (const l of LINKS.filter((x) => x.facts.perBatch === null && x.facts.grid !== null && x.facts.settings.point)) expect(bodyOf(l).body, l.name).toBeUndefined()
  })
  for (const link of PER_BATCH) {
    it(`${link.set}: ${link.name}`, () => {
      const old = link.facts.perBatch as OldPerBatch
      const { body } = bodyOf(link)
      expect(body).toBeDefined()
      const b = body as ReleasePerBatch
      // The list's order and the pick, the old page's (each row's figure and Total, the series, every batch's
      // readings, texts and multiple, and the axis titles are held to the source data in source.test.ts, 21 Dec).
      // Rows of another layout, and the old tile that mixed layouts, are left out (grid.test.ts names them).
      const mixed = mixedRows(link)
      expect(b.rows.filter((t) => !t.count.includes(' ') && !mixed.has(t.id)).map((t) => t.id)).toEqual(old.tiles.map((t) => t.key).filter((k) => !mixed.has(k)))
      // The old pick where the address names it; else the first row, which can be one the old page didn't have.
      const asked = old.tiles.some((t) => t.key === link.settings.pick)
      expect(b.pick).toBe(asked ? old.pick : b.rows[0]?.id)
      // The series' points are the groups' readings, by the batch's label (what the kit is given).
      for (const [i, g] of b.bars.groups.entries()) for (const [j, x] of b.bars.series.entries()) expect(x.points[i]).toEqual([g.label, g.values[j]])
    })
  }
})

describe('the list beside the chart (layout plan, task 5; the old page\'s tiles, D142)', () => {
  it('two counts of one model: two rows told apart by id, count and spoken name; a pick names one of them, never matched by model alone', () => {
    const { body } = bodyOf(byName('six: tps, two counts x8'))
    const two = (body?.rows ?? []).filter((t) => t.model === 's6-two-counts')
    expect(two.map((t) => [t.id, t.count])).toEqual([['s6-two-counts|4', '×4'], ['s6-two-counts|8', '×8']])
    for (const t of two) expect(t.said).toBe(`s6-two-counts, RNGD ${t.count}: ${t.figure.shown}`)
    expect(body?.pick).toBe('s6-two-counts|8')
  })
  it('F29: a row\'s figure is Total as multText writes it, muted inside ±2% and in the text colour past it either way, no glyph', () => {
    const { body, grid } = bodyOf(byName('six: tps, six series'))
    const rows = body?.rows ?? []
    expect(rows.length).toBeGreaterThan(0)
    const seen = new Set<string>()
    for (const t of rows) {
      const row = grid.rows.find((r) => r.key === t.id)
      expect(t.figure).toEqual({ shown: row?.total.text, dimmed: row?.total.change === 'inside' })
      expect(t.figure.shown).not.toMatch(/[▲▼]/)
      seen.add(row?.total.change as string)
    }
    // The six set holds a row inside the band and one past it (Q1: the class sets the colour, not the direction).
    expect(seen.has('inside')).toBe(true)
    expect(seen.has('up') || seen.has('down')).toBe(true)
  })
  it('a pick not among the rows shown gives the first; no rows, no pick', () => {
    const { grid } = bodyOf(byName('six: tps, pick nope'))
    expect(releaseList(grid.rows, 'nope').pick).toBe(grid.rows[0]?.key)
    expect(releaseList(grid.rows, 's6-up').pick).toBe(grid.rows[0]?.key)
    expect(releaseList([], 's6-up|8')).toEqual({ items: [], pick: undefined })
  })
  it('the figure on a row is Total, not the newest release\'s step', () => {
    const { body, grid } = bodyOf(byName('six: tps, six series'))
    const row = grid.rows.find((r) => r.key === 's6-six|8')
    expect(row?.cells.get(row.total.last)?.step?.text).not.toBe(row?.total.text)
    expect(body?.rows.find((t) => t.id === 's6-six|8')?.figure.shown).toBe(row?.total.text)
  })
})

describe('the picked row\'s releases across a year boundary (D138, D149)', () => {
  it('are named in full', () => {
    const at = (id: string, ver: string) => madeRun(id, 'RNGD', 4, { model: 'y', ver, date: `${ver.slice(0, 4)}-11-20T03:00:00+00:00` })
    const runs = [at('y1', '2026.4.0'), at('y2', '2027.1.0')]
    const files = { y1: madeFile([{ conc: 1, out: 100 }, { conc: 4, out: 300 }]), y2: madeFile([{ conc: 1, out: 120 }, { conc: 4, out: 330 }]) }
    const settings = { metric: 'tps', show: 'all', scen: '1024/1024' }
    const s = resolveReleases(madeIndex({ runs, files }), {}, readReleases(settings), settings)
    const loaded = new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id as keyof typeof files])]))
    const bars = releasePerBatch(s, releaseGrid(s, loaded), loaded)?.bars
    expect(bars?.heading.comparison).toBe('RNGD ×4, releases 2026.4.0, 2027.1.0')
    expect(bars?.series.map((x) => [x.name, x.shortName])).toEqual([['RNGD ×4, 2027.1.0', '2027.1.0'], ['2026.4.0', '2026.4.0']])
  })
})

describe('the chart (D142; Codex #10, #11)', () => {
  it('six series: the newest red, every older one grey, newest first; each batch\'s multiple is the newest over the oldest, not over the release before', () => {
    const { body } = bodyOf(byName('six: tps, six series'))
    const bars = body?.bars
    expect(bars?.series.map((x) => x.brand === true)).toEqual([true, false, false, false, false, false])
    expect(bars?.series.map((x) => x.shortName)).toEqual(['5.0b5', '5.0b4', '5.0b3', '5.0b1', '5.0b0', '4.0'])
    const g = bars?.groups.find((x) => x.conc === 64)
    expect(g?.ratio).toBeCloseTo((g?.values[0] as number) / (g?.values[5] as number), 12)
    expect(g?.ratio).not.toBeCloseTo((g?.values[0] as number) / (g?.values[1] as number), 3)
  })
  it('one batch (Codex #11): the batch and its multiple are in the per-batch line, and each release is named in full on its series, the newest with the device count of them all', () => {
    const { body } = bodyOf(byName('six: tps, one batch'))
    expect(body?.bars.groups.map((g) => g.label)).toEqual(['b1 (1.05×)'])
    expect(batchLine(body?.bars.groups ?? [])).toBe('Per batch: b1 (1.05×).')
    expect(body?.bars.series.map((x) => x.name)).toEqual([`RNGD ×${body?.pick?.split('|')[1]}, 2026.5.0b5`, '2026.5.0b4'])
  })
  it('every batch as text (Codex #10): each release\'s value, then the multiple, for a narrow chart that drops its readings', () => {
    const { body } = bodyOf(byName('pick a multiple on one batch'))
    expect(body?.bars.groups.map((g) => g.said)).toEqual([
      'b1: 4.0: no value; 3.0: 45.',
      'b2: 4.0: no value; 3.0: 89.',
      'b4: 4.0: no value; 3.0: 162.',
      'b8: 4.0: 160; 3.0: 230. 4.0 over 3.0: 0.70×.',
      'b16: 4.0: no value; 3.0: 325.',
      'b32: 4.0: no value; 3.0: 460.',
      'b64: 4.0: no value; 3.0: 650.',
    ])
  })
  it('a lower-is-better metric: "faster" in the multiple, the value axis named by the metric', () => {
    const { body } = bodyOf(byName('metric tpot'))
    expect(body?.bars.groups[0]?.multiple).toBe('1.22× faster')
    expect(body?.bars.valueTitle).toBe('TPOT p50 (ms)')
  })
  it('a row with no reading at any batch: "No measured batches."', () => {
    const { s, grid, loaded } = bodyOf(byName('six: tps'))
    const row = grid.rows[0]
    if (!row) throw new Error('no row')
    const none = new Map([...loaded].map(([id, f]) => [id, { ...f, points: f.points.map((p) => ({ ...p, ok: false })) }]))
    const bars = releaseBatches(s, row, none, grid.heads)
    expect([bars.groups, bars.empty]).toEqual([[], 'No measured batches.'])
  })
})

describe('where there is no body', () => {
  it('none for a metric with one value per run, or with no row shown', () => {
    expect(bodyOf(byName('default')).body).toBeUndefined()
    const hidden = LINKS.find((l) => l.facts.settings.point && l.facts.grid !== null && l.facts.grid.shown === 0)
    expect(hidden).toBeDefined()
    expect(bodyOf(hidden as ReleasesLink).body).toBeUndefined()
  })
})

// The user, 24 Dec: one row per model, count and layout. The list, the heading and the series name a layout that isn't the
// default after its count.
describe('a row with a layout in the list and the chart', () => {
  const settings = { metric: 'tps', show: 'all', scen: '1024/1024' }
  const run = (id: string, ver: string, layout: string) => madeRun(id, 'RNGD', 4, { model: 'y', ver, layout })
  const runs = [run('t2', '2026.2.0', 'tp2-dp2'), run('p2', '2026.2.0', ''), run('t3', '2026.3.0', 'tp2-dp2'), run('p3', '2026.3.0', '')]
  const file = (a: number, b: number) => madeFile([{ conc: 1, out: a }, { conc: 4, out: b }])
  // One layout goes up 1.50×, the other 1.10×: the one named leads the list.
  const filesOf = (lead: 'tp2-dp2' | 'default') => ({ t2: file(100, 300), p2: file(100, 300), t3: lead === 'tp2-dp2' ? file(150, 450) : file(110, 330), p3: lead === 'default' ? file(150, 450) : file(110, 330) })
  const at = (pick?: string, lead: 'tp2-dp2' | 'default' = 'tp2-dp2') => {
    const files = filesOf(lead)
    const asked = { ...settings, ...(pick === undefined ? {} : { pick }) }
    const s = resolveReleases(madeIndex({ runs, files }), {}, readReleases(asked), asked)
    const loaded = new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id as keyof typeof files])]))
    return releasePerBatch(s, releaseGrid(s, loaded), loaded) as ReleasePerBatch
  }
  it('the list tells the two apart by id, count and spoken name', () => {
    expect(at().rows.map((r) => [r.id, r.model, r.count, r.said])).toEqual([
      ['y|4|tp2-dp2', 'y', '×4 tp2-dp2', 'y, RNGD ×4 tp2-dp2: 1.50×'],
      ['y|4', 'y', '×4', 'y, RNGD ×4: 1.10×'],
    ])
  })
  it('the heading and the newest series name the layout, and every series is that layout\'s run', () => {
    // Second in the list, so a pick that is ignored would draw the default row.
    const { rows, pick, bars } = at('y|4|tp2-dp2', 'default')
    expect(rows.map((r) => r.id)).toEqual(['y|4', 'y|4|tp2-dp2'])
    expect([pick, bars.heading.comparison, bars.series[0]?.name, bars.runs]).toEqual(['y|4|tp2-dp2', 'RNGD ×4 tp2-dp2, releases 2.0, 3.0', 'RNGD ×4 tp2-dp2, 2026.3.0', ['t3', 't2']])
  })
  it('an old link with pick=model|4 still picks the default row', () => {
    const { pick, bars } = at('y|4')
    expect([pick, bars.heading.comparison, bars.runs]).toEqual(['y|4', 'RNGD ×4, releases 2.0, 3.0', ['p3', 'p2']])
  })
})
