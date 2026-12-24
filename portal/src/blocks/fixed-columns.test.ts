import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { columnsFor, leftOf, onAt, type ColumnRoom, type Columns } from './fixed-columns'

// The widths of Releases' table (layout plan, task 6; kit ask K62). What moves with the scroll and what stays is checked in
// the browser (releases-checks `fixed`); this holds the widths themselves.
const ROOM: ColumnRoom = { client: 1342, rem: 16, releases: 6, model: 250, count: 53, total: 121, release: 88 }
const at = (r: Partial<ColumnRoom>) => columnsFor({ ...ROOM, ...r })
const sum = (c: ReturnType<typeof at>, n: number) => c.model + c.count + n * c.release + c.total

describe('columnsFor', () => {
  it('six releases at 1440 and 1280: all in view, filling the box to the px, each at least 104 px', () => {
    for (const client of [1342, 1182]) {
      const c = at({ client })
      expect([c.narrow, sum(c, 6)]).toEqual([false, client])
      expect(c.release).toBeGreaterThanOrEqual(104)
      expect(c.model).toBeGreaterThanOrEqual(250)
    }
  })
  it('Model holds its longest name up to 22rem, and never takes a release below its 104 px; at least 13rem', () => {
    expect(at({ model: 340 }).model).toBeGreaterThanOrEqual(340)
    expect(at({ model: 900 }).model).toBeLessThan(352 + 6)
    expect(at({ model: 900, client: 1060 }).release).toBe(104)
    expect(at({ model: 40 }).model).toBeGreaterThanOrEqual(208)
  })
  it('more releases than fit: a whole number of them in view, each at least 88 px', () => {
    for (const client of [1342, 1182, 900, 700]) {
      const c = at({ client, releases: 14 })
      const seen = (client - c.model - c.count - c.total) / c.release
      expect(Number.isInteger(seen), String(client)).toBe(true)
      expect(c.release).toBeGreaterThanOrEqual(88)
    }
  })
  it('a figure a little longer on another metric moves nothing; one that needs more room gets it', () => {
    expect(at({ release: 101 })).toEqual(at({ release: 104 }))
    expect(at({ release: 88 })).toEqual(at({ release: 60 }))
    expect(at({ release: 150, releases: 14 }).release).toBeGreaterThanOrEqual(150)
  })
  it('narrow, where two releases don\'t fit between: one release to a view; RNGD leaves the table, and Model and Total stay', () => {
    const c = at({ client: 277, total: 105 })
    expect(c.narrow).toBe(true)
    expect(c.count).toBe(0)
    expect(c.release).toBeGreaterThanOrEqual(88)
    expect(c.model + c.release + c.total).toBe(277)
  })
  it('phones of 375 and wider: Model 88 px or more, one release and Total whole beside it, as they were', () => {
    // The two sets' own needs, read in the browser: six releases and four.
    expect(at({ client: 277, total: 103, release: 86 })).toEqual({ narrow: true, totalMoves: false, model: 88, count: 0, release: 86, total: 103 })
    expect(at({ client: 277, total: 96, release: 80 })).toMatchObject({ totalMoves: false, model: 93, release: 88 })
    expect(at({ client: 382, total: 103, release: 86 })).toMatchObject({ totalMoves: false, model: 112, release: 167 })
  })
  it('360: Model gives way, so a release is whole and Total stays; a figure a little longer on another metric moves nothing', () => {
    for (const release of [80, 86, 88]) expect(at({ client: 262, total: 103, release })).toMatchObject({ totalMoves: false, model: 71, release: 88 })
  })
  it('where even that has no room, Total scrolls with the releases: one column to a view, each whole, with room for › beside it', () => {
    for (const client of [247, 222]) for (const need of [{ total: 103, release: 86 }, { total: 147, release: 98 }]) {
      const c = at({ client, ...need })
      expect(c.totalMoves, JSON.stringify({ client, ...need })).toBe(true)
      expect([c.count, c.total]).toEqual([0, c.release])
      expect(c.model).toBeGreaterThanOrEqual(71)
      expect(c.model + c.release).toBe(client)
      expect(c.release).toBeGreaterThanOrEqual(Math.max(need.total, need.release + 24))
    }
    expect(at({ client: 222, total: 103, release: 80 })).toEqual(at({ client: 222, total: 103, release: 88 }))
  })
  it('text at 20 px in a window of 321 (measured needs): the column gives up the room for › before it is wider than the opening', () => {
    // Model's least, 4.4rem, is 88 px of the box's 199.
    expect(at({ client: 199, rem: 20, total: 120, release: 100 })).toEqual({ narrow: true, totalMoves: true, model: 88, count: 0, release: 111, total: 111 })
    // At 16 px in a window of 320, releases over two calendar years are named in full: Total's range goes on two lines.
    expect(at({ client: 222, total: 161, release: 100 })).toEqual({ narrow: true, totalMoves: true, model: 70, count: 0, release: 152, total: 152 })
    // Never less than a release's name needs. Model can't give any more, so there the column is wider than the opening.
    expect(at({ client: 199, rem: 20, total: 201, release: 125 }).release).toBe(125)
  })
  it('a release is never wider than what the fixed columns leave, at every phone width and need', () => {
    for (let client = 222; client <= 560; client++) for (const total of [96, 103, 125, 147]) for (const release of [80, 86, 98, 110]) {
      const c = at({ client, total, release })
      if (!c.narrow) continue
      expect(c.release <= client - c.model - (c.totalMoves ? 0 : c.total) && c.release >= release && c.model >= 71, JSON.stringify({ client, total, release, c })).toBe(true)
    }
  })
  it('one marker for the stand-in', () => {
    const files = ['fixed-columns.ts', 'change-grid.tsx', 'change-grid.css']
    expect(files.map((f) => (readFileSync(new URL(`./${f}`, import.meta.url), 'utf8').match(/ui-kit-gap:[^.]*K62/g) ?? []).length)).toEqual([1, 0, 0])
  })
})

// The release the reader was on is kept by its name, since every width and the releases themselves may change.
describe('the place kept', () => {
  const SIX = ['2026.4.0', '2026.5.0b0', '2026.5.0b1', '2026.5.0b3', '2026.5.0b4', '2026.5.0b5']
  const phone: Columns = { narrow: true, totalMoves: false, model: 88, count: 0, release: 86, total: 103 }
  const wider: Columns = { ...phone, model: 112, release: 167 }
  const desk: Columns = { narrow: false, totalMoves: false, model: 250, count: 53, release: 95, total: 121 }
  it('the first release in view, wherever the columns are now', () => {
    expect(onAt(3 * 86, phone, SIX)).toBe('2026.5.0b3')
    expect(leftOf('2026.5.0b3', wider, SIX)).toBe(3 * 167)
    expect(leftOf('2026.5.0b3', desk, SIX)).toBe(3 * 95)
    expect(onAt(3 * 95, desk, SIX)).toBe('2026.5.0b3')
  })
  it('the left end is the first release, at every width', () => {
    for (const c of [phone, wider, desk]) expect([onAt(0, c, SIX), leftOf('2026.4.0', c, SIX)]).toEqual(['2026.4.0', 0])
  })
  it('the right end stays the right end', () => {
    for (const c of [phone, wider, desk]) expect(leftOf(undefined, c, SIX)).toBe(Infinity)
  })
  it('a release that is gone: the nearest later one, else the right end', () => {
    const fewer = ['2026.3.0', '2026.4.0', '2026.5.0b1', '2026.5.0b5']
    expect(leftOf('2026.5.0b0', phone, fewer)).toBe(2 * 86)
    expect(leftOf('2026.5.0b3', phone, fewer)).toBe(3 * 86)
    expect(leftOf('2026.5.0', phone, fewer)).toBe(Infinity)
    expect(leftOf('2026.3.0b3', phone, ['2026.2.0', '2026.3.0'])).toBe(86)
  })
})
