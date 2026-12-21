// The band a step is read against (slice 6, D134): above 1.02 better, below 0.98 worse, else about the same, on the
// unrounded step, compared with 1.02 and 0.98 directly as the old page's text colours did (releases.js:104-106), not
// as |k - 1| > 0.02, which its tint used and which puts 102/100 and 98/100 outside (plan review Codex #1). How each class
// reads (D135): ▲ better and ▼ worse for every metric, nothing inside.
import { describe, expect, it } from 'vitest'
import { CHANGE_BAND, changeOf, glyphOf, wordOf } from './band'

describe('changeOf', () => {
  it('the band is ±2%, one constant', () => {
    expect(CHANGE_BAND).toBe(0.02)
  })
  it('1.02 and 0.98 exactly are inside, and so is the last digit around them (code review #2); a hair past either is not', () => {
    expect(changeOf(1.02)).toBe('inside')
    expect(changeOf(0.98)).toBe('inside')
    expect(changeOf(1.0200000000000002)).toBe('inside')
    expect(changeOf(0.9799999999999999)).toBe('inside')
    expect(changeOf(1.020000001)).toBe('up')
    expect(changeOf(0.979999999)).toBe('down')
    expect(changeOf(1)).toBe('inside')
    expect(changeOf(1.021)).toBe('up')
    expect(changeOf(0.979)).toBe('down')
    expect(changeOf(2.17)).toBe('up')
    expect(changeOf(0.49)).toBe('down')
  })
  it('Codex #1: 102/100 and 98/100 are inside, where the old tint coloured them (|k - 1| > 0.02 in floating point)', () => {
    for (const k of [102 / 100, 98 / 100]) {
      expect(Math.abs(k - 1) > 0.02).toBe(true)
      expect(changeOf(k)).toBe('inside')
    }
  })
  it('code review #2 (Releases task 11): a step equal to an edge in exact arithmetic is on it, whatever a shared scale does to the last digit', () => {
    // TPS per kW divides both releases by the same server power, so 98 over 100 at 3 kW reads 0.9799999999999999.
    expect((98 / 3) / (100 / 3)).not.toBe(0.98)
    expect(changeOf((98 / 3) / (100 / 3))).toBe('inside')
    expect(changeOf((102 / 1.5) / (100 / 1.5))).toBe('inside')
    expect(changeOf((97.9 / 3) / (100 / 3))).toBe('down')
    expect(changeOf((102.1 / 3) / (100 / 3))).toBe('up')
  })
  it('the band is an argument, for a later control', () => {
    expect(changeOf(1.03, 0.05)).toBe('inside')
    expect(changeOf(1.06, 0.05)).toBe('up')
    expect(changeOf(0.94, 0.05)).toBe('down')
  })
})

describe('how a class reads (D135)', () => {
  it('▲ better and ▼ worse; nothing inside the band', () => {
    expect([glyphOf('up'), glyphOf('down'), glyphOf('inside')]).toEqual(['▲', '▼', ''])
  })
  it('the words a screen reader says', () => {
    expect([wordOf('up'), wordOf('down'), wordOf('inside')]).toEqual(['better than', 'worse than', 'about the same as'])
  })
})
