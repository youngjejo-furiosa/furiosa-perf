// RNGD vs GPU's multiple as text, and its bound (D85, D86): written before the module, against the old multText
// (common.js:332-335) and the old bound rule (summary.js:119).
import { describe, expect, it } from 'vitest'
import { boundOf, comparisonMultipleText, type Bound } from './multiple'
import { oldViewer } from './old-viewer.testing'

const OLD = oldViewer()
// summary.js:119, as written: the mark from each side's bound flag.
const oldMark = (rngdGe: boolean, gpuGe: boolean) => (gpuGe && !rngdGe ? '≤' : rngdGe && !gpuGe ? '≥' : '')

describe('boundOf: which way the multiple is a bound (summary.js:119)', () => {
  it('RNGD alone a lower bound: at least; the GPU alone: at most; both or neither: no bound (D86)', () => {
    expect(boundOf(true, false)).toBe('at-least')
    expect(boundOf(false, true)).toBe('at-most')
    expect(boundOf(true, true)).toBeUndefined()
    expect(boundOf(false, false)).toBeUndefined()
  })
})

describe('comparisonMultipleText: two decimals, and "faster" or "slower" where lower is better (D85)', () => {
  it('higher is better: the figure and ×, two decimals', () => {
    expect(comparisonMultipleText(2.6431, true)).toBe('2.64×')
    expect(comparisonMultipleText(0.8, true)).toBe('0.80×')
  })
  it('lower is better: "faster" from 1× up, "slower" below it as the inverse', () => {
    expect(comparisonMultipleText(2.31, false)).toBe('2.31× faster')
    expect(comparisonMultipleText(0.8, false)).toBe('1.25× slower')
  })
  it('within 0.005 of 1, no word: a change that rounds away', () => {
    expect(comparisonMultipleText(1.004, false)).toBe('1.00×')
    expect(comparisonMultipleText(0.996, false)).toBe('1.00×')
    expect(comparisonMultipleText(1.006, false)).toBe('1.01× faster')
    expect(comparisonMultipleText(0.994, false)).toBe('1.01× slower')
  })
  it('the bound mark before the figure (D86)', () => {
    expect(comparisonMultipleText(2.98, true, 'at-least')).toBe('≥2.98×')
    expect(comparisonMultipleText(0.82, true, 'at-most')).toBe('≤0.82×')
    expect(comparisonMultipleText(1.91, true, undefined)).toBe('1.91×')
  })
  it('equals the old multText, with the old mark before it, on a list of ratios, both directions and the four flag pairs', () => {
    const RATIOS = [
      1, 1.004, 0.996, 1.0049, 0.9951, 1.005, 0.995, 1.006, 0.994, 1.0051, 0.9949, 2.6431, 2.645, 2.635, 0.5, 0.8, 0.333, 0.01, 0.001, 3.89,
      12.345, 123.456, 1e-6, 1e6,
    ]
    const FLAGS: [boolean, boolean][] = [
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ]
    let n = 0
    for (const k of RATIOS)
      for (const higher of [true, false])
        for (const [r, g] of FLAGS) {
          const bound: Bound = boundOf(r, g)
          expect(comparisonMultipleText(k, higher, bound), `${k} ${higher} ${r} ${g}`).toBe(oldMark(r, g) + OLD.multText(k, higher))
          n++
        }
    expect(n).toBe(RATIOS.length * 8)
  })
})
