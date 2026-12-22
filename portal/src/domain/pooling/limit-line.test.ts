// Where the E2EL limit's line and its words go (slice 8 task 4b, K12's stand-in), on hand-made drawings. The browser
// check (explorer-pooling.mjs `limit`) holds it against the kit's own drawing.
import { describe, expect, it } from 'vitest'
import { valueAt, wordsAt, type At, type Box } from './limit-line'

const plot: Box = { left: 84, top: 12, right: 884, bottom: 312 }
// The kit's ticks: a baseline 3.4 px under its value. 0 to 0.05 over 300 px.
const ticks = [0, 0.01, 0.02, 0.03, 0.04, 0.05].map((v) => ({ text: String(v), y: 312 - v * 6000 + 3.4 }))

describe('valueAt', () => {
  it('is on the scale the ticks give, zero on the axis line', () => {
    expect(valueAt({ plot, ticks }, 0.02)).toBeCloseTo(192, 9)
    expect(valueAt({ plot, ticks }, 0.0125)).toBeCloseTo(237, 9)
    expect(valueAt({ plot, ticks: [{ text: '0', y: 315.4 }, { text: '1,200', y: 75.4 }] }, 600)).toBeCloseTo(192, 9)
  })
  it('nothing where the ticks don’t say it exactly, or the value is off the plot', () => {
    expect(valueAt({ plot, ticks: ticks.slice(1) }, 0.02)).toBeUndefined()
    expect(valueAt({ plot, ticks: ticks.slice(0, 1) }, 0.02)).toBeUndefined()
    expect(valueAt({ plot, ticks: ticks.map((t, i) => (i === 2 ? { ...t, y: t.y + 1 } : t)) }, 0.02)).toBeUndefined()
    expect(valueAt({ plot, ticks: [...ticks, { text: 'x', y: 9 }] }, 0.02)).toBeUndefined()
    expect(valueAt({ plot, ticks }, 0.06)).toBeUndefined()
  })
})

describe('wordsAt', () => {
  const size = { width: 120, height: 16 }
  const at = (y: number, lines: readonly (readonly At[])[] = [], words: readonly Box[] = []) => wordsAt({ plot, lines, words }, y, size)
  const level = (y: number, from = 84, to = 884): At[] => Array.from({ length: (to - from) / 4 + 1 }, (_, i) => [from + i * 4, y] as const)
  it('at the plot’s end over the line; under it where a run’s line is over it, or the plot ends', () => {
    expect(at(192)).toEqual({ left: 756, top: 172 })
    expect(at(192, [level(180)])).toEqual({ left: 756, top: 196 })
    expect(at(26)).toEqual({ left: 756, top: 30 })
  })
  it('the next clear place to the left where a line crosses there or a word is in the way', () => {
    // Lines over and under it from 700 px on.
    const left = at(192, [level(180, 700), level(204, 700)])?.left ?? 0
    expect(left + size.width).toBeLessThanOrEqual(700 - 6)
    expect(left + size.width).toBeGreaterThan(700 - 6 - 8 - 1)
    expect(at(192, [level(204)], [{ left: 800, top: 170, right: 820, bottom: 186 }])?.left).toBeLessThanOrEqual(800 - 4 - size.width)
  })
  it('no words where no place is clear', () => {
    expect(at(192, [level(180), level(204)])).toBeUndefined()
    expect(wordsAt({ plot: { ...plot, right: 200 }, lines: [], words: [] }, 192, size)).toBeUndefined()
  })
})
