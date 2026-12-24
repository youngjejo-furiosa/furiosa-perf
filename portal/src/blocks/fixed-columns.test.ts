import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { columnsFor, type ColumnRoom } from './fixed-columns'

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
  it('narrow, where two releases don\'t fit between: one column to a view, RNGD among them; Model and Total stay', () => {
    const c = at({ client: 277, total: 105 })
    expect(c.narrow).toBe(true)
    expect(c.count).toBe(c.release)
    expect(c.model).toBeGreaterThanOrEqual(88)
    expect(c.model + c.release + c.total).toBeGreaterThanOrEqual(277)
  })
  it('one marker for the stand-in', () => {
    const files = ['fixed-columns.ts', 'change-grid.tsx', 'change-grid.css']
    expect(files.map((f) => (readFileSync(new URL(`./${f}`, import.meta.url), 'utf8').match(/ui-kit-gap:[^.]*K62/g) ?? []).length)).toEqual([1, 0, 0])
  })
})
