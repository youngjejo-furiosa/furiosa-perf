// The arrows view's rules (slice 6, plan task 5; D141, plan review Codex #8, #9, #18). Expected places: for made-up
// rows, worked out by hand in each test; on every reference link whose old page ranks by Total, the places the
// independent oracle (arrow-oracle.testing.ts) works out from the source data's values (source.testing.ts; until 21 Dec
// the old page's values as task 1's reader captured them), in the old page's order, never from what arrowRows gives the
// renderer (Codex #9).
import { describe, expect, it } from 'vitest'
import { comparisonMultipleText } from '../multiple'
import { changeOf, glyphOf } from './band'
import { arrowPairs, arrowRows, trackPlace, type Arrows } from './arrows'
import { oraclePlaces, type OraclePlaces, type OracleRow } from './arrow-oracle.testing'
import type { ReleaseCell, ReleaseHead, ReleaseRow } from './grid'
import { releaseGrid } from './grid'
import { LINKS, loadedFor, mixedRows, SETS, type OldGrid, type ReleasesLink, withoutTopN } from './releases.testing'
import { sourceOf, type Expected } from './source.testing'
import { readReleases, resolveReleases } from './state'

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
const short = (v: string) => v.replace(/^\d{4}\./, '')

// A row as the grid gives it, from its values by release, oldest first; higher is better unless said.
function rowOf(key: string, values: readonly [string, number][], higher = true): ReleaseRow {
  const cells = new Map<string, ReleaseCell>(values.map(([version, v]) => [version, { version, run: `${key}@${version}`, v, ge: false, text: String(v), said: String(v) }]))
  const first = values[0] as [string, number]
  const last = values[values.length - 1] as [string, number]
  const k = higher ? last[1] / first[1] : first[1] / last[1]
  return {
    key,
    model: key.split('|')[0] as string,
    n: 4,
    layout: '',
    count: '×4',
    said: `${key}, RNGD ×4`,
    measured: values.map(([v]) => v),
    cells,
    total: { k, change: changeOf(k, higher), glyph: glyphOf(changeOf(k, higher)), text: comparisonMultipleText(k, higher), said: '', first: first[0], last: last[0], span: `${short(first[0])} to ${short(last[0])}` },
  }
}
const headsOf = (versions: readonly string[]): ReleaseHead[] => versions.map((v) => ({ version: v, short: short(v), month: '', when: '', added: [] }))
const V = ['2026.2.0', '2026.3.0', '2026.4.0', '2026.5.0']
const draw = (rows: ReleaseRow[], higher = true): Arrows => arrowRows({ rows, ranked: rows, heads: headsOf(V) }, higher)

describe('the track (D141): a log scale symmetric in multiples, 1× in the middle', () => {
  it('0.8× is as far from 1× as 1.25×; 1× is at 50; the furthest mark either way sets the reach', () => {
    const a = draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 125]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 80]])])
    expect(a.axis.reach).toBeCloseTo(1.25, 12)
    expect(trackPlace(1, a.axis.reach)).toBe(50)
    const up = a.rows.find((r) => r.key === 'a|4')
    const down = a.rows.find((r) => r.key === 'b|4')
    expect(up?.head).toBeCloseTo(100, 9)
    expect(down?.head).toBeCloseTo(0, 9)
    expect((up?.head ?? 0) - 50).toBeCloseTo(50 - (down?.head ?? 0), 9)
  })
  it('a log scale, not a linear one: 2× sits as far from 1× as 0.5×, and 1.5× is not halfway to 2×', () => {
    const a = draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 150], ['2026.4.0', 200]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 50]])])
    expect(a.axis.reach).toBeCloseTo(2, 12)
    expect(a.rows[0]?.ticks[0]?.at).toBeCloseTo(50 + (50 * Math.log(1.5)) / Math.log(2), 9)
    expect(a.rows[0]?.ticks[0]?.at).not.toBeCloseTo(75, 1)
  })
  it('the least range is 0.9× to 1/0.9× (1.11×), whatever the rows', () => {
    const a = draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 101]])])
    expect(a.axis.reach).toBeCloseTo(1 / 0.9, 12)
    expect(trackPlace(0.9, a.axis.reach)).toBeCloseTo(0, 9)
    expect(trackPlace(1 / 0.9, a.axis.reach)).toBeCloseTo(100, 9)
  })
  it('the strip runs from 0.98× to 1.02× (the band\'s edges)', () => {
    const a = draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 150]])])
    expect(a.axis.band.from).toBeCloseTo(trackPlace(0.98, 1.5), 12)
    expect(a.axis.band.to).toBeCloseTo(trackPlace(1.02, 1.5), 12)
    expect(a.axis.band.from).toBeLessThan(50)
    expect(a.axis.band.to).toBeGreaterThan(50)
  })
  it('the axis ticks: 1× always, and the largest round multiple within reach either way, labelled', () => {
    expect(draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 101]])]).axis.ticks.map((t) => t.label)).toEqual(['0.91×', '1×', '1.1×'])
    expect(draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 130]])]).axis.ticks.map((t) => t.label)).toEqual(['0.8×', '1×', '1.25×'])
    const wide = draw([rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 217]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 49]])])
    expect(wide.axis.ticks.map((t) => [t.label, Number(t.at.toFixed(6))])).toEqual([
      ['0.5×', Number(trackPlace(0.5, wide.axis.reach).toFixed(6))],
      ['1×', 50],
      ['2×', Number(trackPlace(2, wide.axis.reach).toFixed(6))],
    ])
    for (const t of wide.axis.ticks) expect(t.at).toBeGreaterThanOrEqual(0)
    const huge = draw([rowOf('a|4', [['2026.2.0', 1], ['2026.3.0', 30]])])
    expect(huge.axis.ticks.map((t) => t.label)).toEqual(['0.05×', '1×', '20×'])
  })
})

describe('a row (D141): the dot at 1×, the head at Total, a tick per release between at its value over the first', () => {
  it('the head\'s place is Total\'s; each tick is placed by its value over the first, not by rounded steps', () => {
    // 100 → 153 → 110: the steps read 1.53× and 0.72×, whose product (1.1016) is not 1.10.
    const a = draw([rowOf('x|4', [['2026.2.0', 100], ['2026.3.0', 153], ['2026.4.0', 110]])])
    const r = a.rows[0]
    expect(r?.one).toBe(50)
    expect(r?.head).toBeCloseTo(trackPlace(1.1, a.axis.reach), 12)
    expect(r?.ticks.map((t) => [t.version, t.k])).toEqual([['2026.3.0', 1.53]])
    expect(r?.ticks[0]?.at).toBeCloseTo(trackPlace(1.53, a.axis.reach), 12)
  })
  it('a tick may sit past the head (Codex #9: a dip or a rise that recovered is never pulled onto the shaft)', () => {
    const a = draw([rowOf('x|4', [['2026.2.0', 100], ['2026.3.0', 150], ['2026.4.0', 110]])])
    const r = a.rows[0]
    expect(r?.ticks[0]?.at).toBeGreaterThan(r?.head ?? Infinity)
    expect(r?.ticks[0]?.at).toBeCloseTo(100, 9)
  })
  it('the head points the way Total moved: right above 1×, left below, none at exactly 1× (equal endpoints)', () => {
    const a = draw([
      rowOf('up|4', [['2026.2.0', 100], ['2026.3.0', 200]]),
      rowOf('down|4', [['2026.2.0', 100], ['2026.3.0', 50]]),
      rowOf('trip|4', [['2026.2.0', 100], ['2026.3.0', 77], ['2026.4.0', 100]]),
    ])
    expect(a.rows.map((r) => [r.key, r.direction])).toEqual([['up|4', 'right'], ['down|4', 'left'], ['trip|4', 'none']])
    expect(a.rows[2]?.head).toBe(50)
    expect(a.rows[2]?.ticks[0]?.at).toBeLessThan(50)
  })
  it('coincident ticks: two releases measured alike sit at one place, each kept with its release', () => {
    const a = draw([rowOf('same|4', [['2026.2.0', 100], ['2026.3.0', 120], ['2026.4.0', 120], ['2026.5.0', 130]])])
    const t = a.rows[0]?.ticks ?? []
    expect(t.map((x) => x.version)).toEqual(['2026.3.0', '2026.4.0'])
    expect(t[0]?.at).toBe(t[1]?.at)
  })
  it('the colour: Total\'s class, the text colour past the band and muted inside it', () => {
    const a = draw([
      rowOf('in|4', [['2026.2.0', 100], ['2026.3.0', 102]]),
      rowOf('up|4', [['2026.2.0', 100], ['2026.3.0', 103]]),
      rowOf('down|4', [['2026.2.0', 100], ['2026.3.0', 97]]),
    ])
    expect(a.rows.map((r) => r.change)).toEqual(['inside', 'up', 'down'])
  })
  it('the class is the row\'s own Total\'s, read on the figure as written: 1.0204× reads 1.02×, muted, though its head is just past the strip', () => {
    const a = draw([rowOf('edge|4', [['2026.2.0', 245], ['2026.3.0', 250]]), rowOf('past|4', [['2026.2.0', 100], ['2026.3.0', 103]])])
    expect(a.rows.map((r) => r.change)).toEqual(['inside', 'up'])
    expect(a.rows[0]?.head).toBeGreaterThan(a.axis.band.to)
    const slower = draw([rowOf('slow|4', [['2026.2.0', 100], ['2026.3.0', 102.4]], false)], false)
    expect(slower.rows[0]?.change).toBe('inside')
    expect(slower.rows[0]?.head).toBeLessThan(slower.axis.band.from)
  })
  it('the rows keep the order given (the grid\'s, by Total in this view; Codex #8)', () => {
    const rows = [rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 90]]), rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 200]])]
    expect(draw(rows).rows.map((r) => r.key)).toEqual(['b|4', 'a|4'])
  })
  it('the scale is every ranked row\'s, not the listed ones\': a row keeps its places when Featured or a search leaves the others out', () => {
    const rows = [rowOf('up|4', [['2026.2.0', 100], ['2026.3.0', 400]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 110], ['2026.4.0', 120]])]
    const every = draw(rows)
    const one = arrowRows({ rows: rows.slice(1), ranked: rows, heads: headsOf(V) }, true)
    expect(one.axis).toEqual(every.axis)
    expect(one.axis.reach).toBe(4)
    expect(one.rows).toEqual([every.rows[1]])
  })
  it('lower is better: multiples are turned over, so a falling latency points right', () => {
    const a = draw([rowOf('lat|4', [['2026.2.0', 12], ['2026.3.0', 15], ['2026.4.0', 10]], false)], false)
    const r = a.rows[0]
    expect(r?.direction).toBe('right')
    expect(r?.ticks[0]?.k).toBeCloseTo(12 / 15, 12)
    expect(r?.ticks[0]?.text).toBe('1.25× slower')
    expect(r?.head).toBeCloseTo(trackPlace(1.2, a.axis.reach), 12)
  })
})

describe('the releases between, as text (Codex #18): a description per row, every release named with its multiple', () => {
  it('names each release that measured the row, oldest first, with its multiple over the first; a release the row lacks is not named', () => {
    const a = draw([rowOf('gap|4', [['2026.2.0', 100], ['2026.4.0', 150], ['2026.5.0', 120]])])
    expect(a.rows[0]?.said).toBe('Each release over 2.0: 4.0 is 1.50×, 5.0 is 1.20×.')
    expect(a.rows[0]?.said).not.toContain('3.0')
  })
  it('a dip that recovered: Total says 1.00×, the description says the dip', () => {
    const a = draw([rowOf('trip|4', [['2026.2.0', 100], ['2026.3.0', 50], ['2026.4.0', 100]])])
    expect(a.rows[0]?.said).toBe('Each release over 2.0: 3.0 is 0.50×, 4.0 is 1.00×.')
  })
  it('repeated values are each named', () => {
    const a = draw([rowOf('same|4', [['2026.2.0', 100], ['2026.3.0', 120], ['2026.4.0', 120]])])
    expect(a.rows[0]?.said).toBe('Each release over 2.0: 3.0 is 1.20×, 4.0 is 1.20×.')
    expect(a.rows[0]?.ticks.map((t) => t.text)).toEqual(['1.20×'])
  })
  it('names follow the heads: in full where the columns span two years', () => {
    const rows = [rowOf('y|4', [['2026.4.0', 100], ['2027.1.0', 120]])]
    const a = arrowRows({ rows, ranked: rows, heads: [{ version: '2026.4.0', short: '2026.4.0', month: '', when: '', added: [] }, { version: '2027.1.0', short: '2027.1.0', month: '', when: '', added: [] }] }, true)
    expect(a.rows[0]?.said).toBe('Each release over 2026.4.0: 2027.1.0 is 1.20×.')
  })
})

// ---- the rows joined by key (Releases task 8; plan review Codex #14) ----------------------------------------------------
// An arrow row holds places and the releases' description; the model, the count and Total are on the grid's row. The
// block draws the pairs; a key without its pair is a fault, never a row drawn half.
describe('the arrows joined to the grid\'s rows by key (Codex #14)', () => {
  const rows = [rowOf('a|4', [['2026.2.0', 100], ['2026.3.0', 120]]), rowOf('a|8', [['2026.2.0', 100], ['2026.3.0', 90]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 150]])]
  const arrows = draw(rows).rows
  it('pairs each row with the arrow of its key, in the rows\' order, whatever the arrows\' order', () => {
    const pairs = arrowPairs(rows, [...arrows].reverse())
    expect(pairs.map((p) => [p.row.key, p.arrow.key])).toEqual([['a|4', 'a|4'], ['a|8', 'a|8'], ['b|4', 'b|4']])
    expect(pairs[1]?.row.said).toBe('a|8, RNGD ×4')
    expect(pairs[1]?.arrow.direction).toBe('left')
  })
  it('throws on a row without its arrow, and on an arrow without its row', () => {
    expect(() => arrowPairs(rows, arrows.slice(1))).toThrow(/a\|4/)
    expect(() => arrowPairs(rows.slice(0, 2), arrows)).toThrow(/b\|4/)
  })
  it('no rows, no pairs', () => {
    expect(arrowPairs([], [])).toEqual([])
  })
})

describe('no rows: no marks, the least range', () => {
  it('gives the least axis and no rows', () => {
    const a = draw([])
    expect([a.axis.reach, a.rows]).toEqual([1 / 0.9, []])
  })
})

// ---- every reference link against the oracle (Codex #9) --------------------------------------------------------------
// The links whose old page ranks by Total and draws a table: there, the rows the arrows view shows are the old page's rows
// after Show, in its order. The {arrows} links are among them (their old address has no `sort`, D140 and #8).
const arrowLinks = LINKS.filter((l) => {
  const g = withoutTopN(l).facts.grid
  return g !== null && !l.facts.settings.point && l.facts.settings.sort === 'total' && g.order.after.length > 0
})
// Each row shown, in the old page's order, with the values the source data gives it (source.testing.ts; 21 Dec: the
// values no longer come from the old page's capture, only the order does).
const oracleRowsOf = (g: OldGrid, x: Expected, keys: readonly string[] = g.order.after): OracleRow[] =>
  keys.map((key) => {
    const r = x.rows.get(key)
    if (!r) throw new Error(`no row ${key} in the source data`)
    return { key, measured: r.measured, values: Object.fromEntries(r.measured.map((v) => [v, r.cells.get(v)?.v as number])) }
  })
function arrowsOf(l: ReleasesLink): { arrows: Arrows; applied: string | undefined; sort: string; x: Expected } {
  const settings = l.tags.arrows ? l.settings : { ...l.settings, view: 'arrows' }
  const s = resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(settings), settings)
  const grid = releaseGrid(s, loadedFor(l.set, s.toLoad))
  return { arrows: arrowRows(grid, s.metric.higher), applied: s.view.applied, sort: s.sort.applied, x: sourceOf(l.set, settings) }
}

describe('every reference link ranked by Total: the arrows equal the oracle\'s places from the source data\'s values', () => {
  it('covers both sets, every {arrows} link on a grid metric, and the geometry cases Codex #9 names', () => {
    expect(arrowLinks.filter((l) => l.set === 'six').length).toBeGreaterThan(5)
    const arrowsTagged = LINKS.filter((l) => l.tags.arrows && !l.facts.settings.point)
    expect(arrowsTagged.length).toBe(10)
    for (const l of arrowsTagged) expect(arrowLinks).toContain(l)
    const keys = new Set(arrowLinks.flatMap((l) => (withoutTopN(l).facts.grid as OldGrid).order.after))
    for (const k of ['s6-excursion|8', 's6-round-trip|8', 's6-same-ticks|8', 's6-down|8', 's6-up|8', 's6-six|8']) expect(keys.has(k), k).toBe(true)
  })
  for (const link of arrowLinks) {
    it(`${link.set}: ${link.name}`, () => {
      const g = withoutTopN(link).facts.grid as OldGrid
      const { arrows, applied, sort, x } = arrowsOf(link)
      expect([applied, sort]).toEqual(['arrows', 'total'])
      // The scale is over every row the source ranks, whatever Featured leaves out.
      const o = oraclePlaces(oracleRowsOf(g, x, arrows.rows.map((r) => r.key)), x.m.higher, 0.02, oracleRowsOf(g, x, [...x.rows.keys()]))
      // The order (Codex #8: by Total, as the old page at the address without `sort`).
      // A row of another layout is new, and a row that mixed layouts isn't the old one, so neither has a place in the old order.
      const mixed = mixedRows(withoutTopN(link))
      const own = (key: string) => x.rows.get(key)?.count.includes(' ') || mixed.has(key)
      expect(arrows.rows.map((r) => r.key).filter((k) => !own(k))).toEqual(g.order.after.filter((k) => !mixed.has(k)))
      expect(near(Math.log10(arrows.axis.reach), o.extent), 'reach').toBe(true)
      expect(near(arrows.axis.band.from, o.strip.from) && near(arrows.axis.band.to, o.strip.to), 'strip').toBe(true)
      for (const [i, r] of arrows.rows.entries()) {
        const p = o.rows[i] as OraclePlaces['rows'][number]
        expect(near(r.one, p.dot), `${r.key} dot`).toBe(true)
        expect(near(r.head, p.head), `${r.key} head: ${r.head} against ${p.head}`).toBe(true)
        expect(r.ticks.map((t) => t.version)).toEqual(p.between.map((b) => b.version))
        for (const [j, t] of r.ticks.entries()) {
          const b = p.between[j] as { k: number; at: number }
          expect(near(t.k, b.k) && near(t.at, b.at), `${r.key} ${t.version}: ${t.k} at ${t.at}, against ${b.k} at ${b.at}`).toBe(true)
        }
        // The head is at Total as the source data gives it.
        expect(near(r.head, trackPlace(x.rows.get(r.key)?.total.k ?? NaN, arrows.axis.reach))).toBe(true)
      }
    })
  }
})

type OraclePlacesRow = OraclePlaces['rows'][number]
describe('the six set\'s geometry cases, by name (Codex #9)', () => {
  const link = LINKS.find((l) => l.name === 'six: arrows, show all {arrows}') as ReleasesLink
  const { arrows, x } = arrowsOf(link)
  const row = (key: string) => arrows.rows.find((r) => r.key === key)
  const o = oraclePlaces(oracleRowsOf(link.facts.grid as OldGrid, x), true)
  const orow = (key: string) => o.rows.find((r) => r.key === key) as OraclePlacesRow
  it('the excursion\'s 1.53× tick lies past its head (1.10×), where the oracle puts it', () => {
    const r = row('s6-excursion|8')
    const first = r?.ticks[0]
    expect(first?.k).toBeGreaterThan(1.5)
    expect(first?.at).toBeGreaterThan(r?.head ?? Infinity)
    expect(near(first?.at ?? NaN, orow('s6-excursion|8').between[0]?.at ?? NaN)).toBe(true)
  })
  it('the round trip: equal endpoints, the head at 1×, no direction, the dip drawn and said', () => {
    const r = row('s6-round-trip|8')
    expect([r?.head, r?.direction]).toEqual([50, 'none'])
    expect(r?.ticks.some((t) => t.k < 0.8)).toBe(true)
    expect(r?.said).toMatch(/0\.77×/)
  })
  it('the same ticks: two releases at one place; the opposing 2× and 0.5× rows mirror each other', () => {
    const t = row('s6-same-ticks|8')?.ticks ?? []
    expect(t.some((a, i) => t.some((b, j) => i !== j && a.at === b.at))).toBe(true)
    expect((row('s6-up|8')?.head ?? 0) - 50).toBeCloseTo(50 - (row('s6-down|8')?.head ?? 0), 9)
    expect([row('s6-up|8')?.direction, row('s6-down|8')?.direction]).toEqual(['right', 'left'])
  })
})

describe('the oracle itself, on cases worked by hand (it is what task 8 checks the drawing against)', () => {
  it('1× in the middle, the furthest mark at an end, a tick past the head, lower is better turned over, the least range', () => {
    const o = oraclePlaces([{ key: 'a', measured: ['x', 'y', 'z'], values: { x: 100, y: 125, z: 80 } }], true)
    expect(o.extent).toBeCloseTo(Math.log10(1.25), 12)
    expect([o.rows[0]?.dot, o.rows[0]?.between.map((b) => [b.version, b.k])]).toEqual([50, [['y', 1.25]]])
    expect(o.rows[0]?.head).toBeCloseTo(0, 9)
    expect(o.rows[0]?.between[0]?.at).toBeCloseTo(100, 9)
    expect(o.strip.from).toBeCloseTo(((Math.log10(0.98) + Math.log10(1.25)) / (2 * Math.log10(1.25))) * 100, 12)
    expect(oraclePlaces([{ key: 'b', measured: ['x', 'y'], values: { x: 100, y: 80 } }], false).rows[0]?.head).toBeCloseTo(100, 9)
    expect(oraclePlaces([{ key: 'c', measured: ['x', 'y'], values: { x: 100, y: 101 } }], true).extent).toBeCloseTo(Math.log10(1 / 0.9), 12)
  })
})

// Releases task 11, Codex code review #6: a multiple too large for a number (1e100 over 1e-300) made the axis reach
// Infinity, and the list of round multiples grew without end. The axis stays finite, and the rows are drawn.
describe('code review #6: a multiple past what a number holds', () => {
  it('ends, with a finite axis', () => {
    const a = draw([rowOf('a|4', [['2026.2.0', 1e-300], ['2026.3.0', 1e100]]), rowOf('b|4', [['2026.2.0', 100], ['2026.3.0', 125]])])
    expect(Number.isFinite(a.axis.reach)).toBe(true)
    for (const t of a.axis.ticks) expect(Number.isFinite(t.at)).toBe(true)
    expect(a.rows.length).toBe(2)
  })
})
