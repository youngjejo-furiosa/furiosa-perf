import { describe, expect, it } from 'vitest'
import type { Value } from '../data/types'
import { finite, measured, num } from './numbers'

// Every kind of value a recorded cell can hold (types.ts), and a column the run lacks.
const CELLS: (Value | undefined)[] = [12.5, 0, -3, '7', '1.25', '', 'abc', ' 5 ', true, false, null, undefined]

describe('num: a recorded value as the old arithmetic reads it (D14)', () => {
  it('is what JavaScript’s division makes of the value, for every kind of cell', () => {
    for (const v of CELLS) {
      // The old code divides the recorded value as it is: `p.out / p.conc` (explorer.js:9).
      const old = (v as unknown as number) / 1
      expect(Object.is(num(v), old), `num(${JSON.stringify(v)})`).toBe(true)
    }
  })
  it('a null cell counts as 0 and an absent column is not a number', () => {
    expect(num(null)).toBe(0)
    expect(num(undefined)).toBeNaN()
  })
  it('compares as the old `> 0` does', () => {
    for (const v of CELLS) expect(num(v) > 0, `${JSON.stringify(v)} > 0`).toBe((v as unknown as number) > 0)
  })
})

describe('measured: a value shown as recorded, no arithmetic (Codex 10)', () => {
  it('a recorded number is itself', () => {
    expect(measured(12.5)).toBe(12.5)
    expect(measured(0)).toBe(0)
  })
  it('anything else is no value: a dash in the table and no point on the chart', () => {
    for (const v of ['1.25', '', 'abc', true, false, null, undefined] as const) expect(measured(v)).toBeNull()
  })
})

describe('finite: the result of arithmetic, or no value', () => {
  it('keeps a finite number and drops NaN and the infinities', () => {
    expect(finite(2)).toBe(2)
    expect(finite(0)).toBe(0)
    expect(finite(Number.NaN)).toBeNull()
    expect(finite(1 / 0)).toBeNull()
    expect(finite(-1 / 0)).toBeNull()
  })
})
