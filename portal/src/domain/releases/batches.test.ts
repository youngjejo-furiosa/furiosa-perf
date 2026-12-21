// The per-batch body's rules (slice 6, plan task 5; D142; plan review Codex #10, #11). Expected values: on every
// reference link where the old page drew tiles and a chart, what task 1's reader captured from it (releases.sample.json):
// each tile's key, name, line and the Total the old page worked out and never showed; the pick; the heading; the
// series and their runs; every batch's values, their texts by the old fmt, the newest over the oldest and its text.
// The portal's differences (D149 (9), (10)) are each said where they are checked.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun } from '../../data/types'
import { batchLine } from '../batch-chart'
import { madeFile, madeIndex, madeRun } from '../summary/summary.testing'
import { releaseGrid } from './grid'
import { releaseBatches, releasePerBatch, releaseTiles, type ReleasePerBatch } from './batches'
import { LINKS, loadedFor, SETS, type OldPerBatch, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases } from './state'

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

function bodyOf(l: ReleasesLink, settings = l.settings) {
  const s = resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(settings), settings)
  const loaded = loadedFor(l.set, s.toLoad)
  const grid = releaseGrid(s, loaded)
  return { s, grid, loaded, body: releasePerBatch(s, grid, loaded) }
}
const PER_BATCH = LINKS.filter((l) => l.facts.perBatch !== null)
const byName = (name: string) => LINKS.find((l) => l.name === name) as ReleasesLink

describe('every reference link with tiles and a chart: the body equals the old page\'s', () => {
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
      const { body, s } = bodyOf(link)
      expect(body).toBeDefined()
      const b = body as ReleasePerBatch
      // Tiles: id `model|n`, title the model, the old line, and Total as the old multText writes it as the tile's figure
      // (D142, D149 (9); Releases task 9): line and figure joined by " · " are the old line followed by the old Total.
      expect(b.tiles.map((t) => [t.id, t.title, t.line, t.figure?.shown])).toEqual(old.tiles.map((t) => [t.key, t.model, t.line, t.totalText]))
      expect(b.tiles.map((t) => `${t.line} · ${t.figure?.shown}`)).toEqual(old.tiles.map((t) => `${t.line} · ${t.totalText}`))
      expect(b.tiles.filter((t) => t.pressed).map((t) => t.id)).toEqual([old.pick])
      expect(b.pick).toBe(old.pick)
      for (const [i, t] of old.tiles.entries()) expect(near(b.tiles[i]?.total as number, t.total), t.key).toBe(true)
      // The heading: the model and the old sub, the releases with a value.
      expect([b.bars.heading.model, b.bars.heading.comparison]).toEqual([old.heading?.name, old.heading?.sub])
      // Series: the old ones newest first (D142, D149 (10)); each its run; the newest the brand series and no other.
      const want = [...old.series].reverse()
      expect(b.bars.versions).toEqual(want.map((x) => x.version))
      expect(b.bars.runs).toEqual(want.map((x) => x.run))
      expect(b.bars.series.map((x) => [x.id, x.name, x.shortName, x.brand === true])).toEqual(want.map((x, i) => [x.version, x.version, x.name, i === 0]))
      // Every batch: its values (newest first), their texts by the old fmt, the newest over the oldest and its text.
      expect(b.bars.groups.map((g) => g.conc)).toEqual(old.groups.map((g) => g.conc))
      for (const [i, g] of old.groups.entries()) {
        const n = b.bars.groups[i]
        const values = [...g.values].reverse()
        expect(n?.values.length).toBe(values.length)
        for (const [j, v] of values.entries()) expect(v === null ? n?.values[j] === null : near(n?.values[j] as number, v), `b${g.conc} ${j}`).toBe(true)
        expect(n?.texts).toEqual([...g.texts].reverse())
        expect(g.ratio === null ? n?.ratio === null : near(n?.ratio as number, g.ratio), `b${g.conc} ratio`).toBe(true)
        expect(n?.multiple ?? null).toBe(g.multiple)
        expect(n?.label).toBe(`b${g.conc}${g.multiple ? ` · ${g.multiple}` : ''}`)
        // The series' points are the values, by the batch's label.
        for (const [j, x] of b.bars.series.entries()) expect(x.points[i]).toEqual([n?.label, n?.values[j]])
      }
      // The axis titles, which the kit writes in capitals.
      expect([b.bars.valueTitle.toUpperCase(), b.bars.categoryTitle.toUpperCase()]).toEqual(old.axis)
      expect(b.bars.empty ?? null).toBe(old.empty)
      // The old legend's "× = 5.0b5 vs 4.0": the newest and the oldest, now named in full in the caption (words.ts).
      const pair = old.legend?.find((x) => x.startsWith('× = '))
      if (pair) expect(`× = ${b.bars.series[0]?.shortName} vs ${b.bars.series[b.bars.series.length - 1]?.shortName}`).toBe(pair)
      expect([b.bars.newest, b.bars.oldest]).toEqual([want[0]?.version, want[want.length - 1]?.version])
      expect(s.metric.higher).toBe(!old.legend?.includes('lower is better'))
    })
  }
})

describe('the tiles (D142)', () => {
  it('two counts of one model: two tiles told apart by id and line; a pick names one of them, never matched by model alone', () => {
    const l = byName('six: tps, two counts x8')
    const { body } = bodyOf(l)
    const two = (body?.tiles ?? []).filter((t) => t.title === 's6-two-counts')
    expect(two.map((t) => t.id)).toEqual(['s6-two-counts|4', 's6-two-counts|8'])
    expect(two[0]?.line).not.toBe(two[1]?.line)
    expect(body?.pick).toBe('s6-two-counts|8')
    expect(two.map((t) => t.pressed)).toEqual([false, true])
  })
  it('F29, Releases task 9: a tile\'s figure is Total as multText writes it, muted inside ±2% and in the text colour past it either way, no glyph; the line ends with the releases', () => {
    const { body, grid } = bodyOf(byName('six: tps, six series'))
    const tiles = body?.tiles ?? []
    expect(tiles.length).toBeGreaterThan(0)
    const seen = new Set<string>()
    for (const t of tiles) {
      const row = grid.rows.find((r) => r.key === t.id)
      // "RNGD ×8 · 2.0, 3.0, 4.0": the count and the releases, no Total.
      expect(t.line).toBe(`RNGD ×${row?.n} · ${row?.measured.map((v) => grid.heads.find((h) => h.version === v)?.short).join(', ')}`)
      expect(t.figure).toEqual({ shown: row?.total.text, dimmed: row?.total.change === 'inside' })
      expect(t.figure?.shown).not.toMatch(/[▲▼]/)
      seen.add(row?.total.change as string)
    }
    // The six set holds a tile inside the band and one past it (Q1: the class sets the colour, not the direction).
    expect(seen.has('inside')).toBe(true)
    expect(seen.has('up') || seen.has('down')).toBe(true)
  })
  it('a tile whose releases cross a year boundary writes full release names in its line (D138, D149)', () => {
    const at = (id: string, ver: string) => madeRun(id, 'RNGD', 4, { model: 'y', ver, date: `${ver.slice(0, 4)}-11-20T03:00:00+00:00` })
    const runs = [at('y1', '2026.4.0'), at('y2', '2027.1.0')]
    const files = { y1: madeFile([{ conc: 1, out: 100 }, { conc: 4, out: 300 }]), y2: madeFile([{ conc: 1, out: 120 }, { conc: 4, out: 330 }]) }
    const settings = { metric: 'tps', show: 'all', scen: '1024/1024' }
    const s = resolveReleases(madeIndex({ runs, files }), {}, readReleases(settings), settings)
    const loaded = new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id as keyof typeof files])]))
    const grid = releaseGrid(s, loaded)
    const tiles = releasePerBatch(s, grid, loaded)?.tiles ?? []
    expect(tiles.map((t) => [t.id, t.line])).toEqual([['y|4', 'RNGD ×4 · 2026.4.0, 2027.1.0']])
    expect(tiles[0]?.figure?.shown).toBe(grid.rows[0]?.total.text)
  })
  it('a pick not among the tiles shown gives the first; no tiles, no pick', () => {
    const { grid } = bodyOf(byName('six: tps, pick nope'))
    expect(releaseTiles(grid.rows, grid.heads, 'nope').pick).toBe(grid.rows[0]?.key)
    expect(releaseTiles(grid.rows, grid.heads, 's6-up').pick).toBe(grid.rows[0]?.key)
    expect(releaseTiles([], grid.heads, 's6-up|8')).toEqual({ items: [], pick: undefined })
  })
  it('the figure on a tile is Total, the order\'s key, not the newest release\'s step', () => {
    const { body, grid } = bodyOf(byName('six: tps, six series'))
    const row = grid.rows.find((r) => r.key === 's6-six|8')
    const newest = row?.cells.get(row.total.last)?.step
    expect(newest?.text).not.toBe(row?.total.text)
    const tile = body?.tiles.find((t) => t.id === 's6-six|8')
    expect([tile?.line, tile?.figure?.shown]).toEqual(['RNGD ×8 · 4.0, 5.0b0, 5.0b1, 5.0b3, 5.0b4, 5.0b5', row?.total.text])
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
  it('one batch (Codex #11): the batch and its multiple are in the per-batch line, and each release is named in full on its series', () => {
    const { body } = bodyOf(byName('six: tps, one batch'))
    expect(body?.bars.groups.map((g) => g.label)).toEqual(['b1 · 1.05×'])
    expect(batchLine(body?.bars.groups ?? [])).toBe('Per batch: b1 · 1.05×.')
    expect(body?.bars.series.map((x) => x.name)).toEqual(['2026.5.0b5', '2026.5.0b4'])
  })
  it('every batch as text (Codex #10): each release\'s value, then the multiple, for a narrow chart that drops its readings', () => {
    const { body } = bodyOf(byName('pick a multiple on one batch'))
    expect(body?.bars.groups.map((g) => g.said)).toEqual([
      'b1: 4.0 no value, 3.0 45.',
      'b2: 4.0 no value, 3.0 89.',
      'b4: 4.0 no value, 3.0 162.',
      'b8: 4.0 160, 3.0 230; 4.0 over 3.0 0.70×.',
      'b16: 4.0 no value, 3.0 325.',
      'b32: 4.0 no value, 3.0 460.',
      'b64: 4.0 no value, 3.0 650.',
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
