// The ±2% limit (slice 6, D134), read on the figure people see (the user, 24 Dec; it replaces D134's "unrounded" and its
// 12 digits): 0.98× to 1.02× as written is about the same, and better and worse start at 1.03× and 0.97×. Where lower is
// better the words say which way ("1.02× slower"), and the figure before them is the one read. How each class reads
// (D135): ▲ better and ▼ worse for every metric, nothing inside.
import { describe, expect, it } from 'vitest'
import { comparisonMultipleText } from '../multiple'
import { CHANGE_BAND, changeOf, glyphOf, wordOf } from './band'

describe('changeOf', () => {
  it('the band is ±2%, one constant', () => {
    expect(CHANGE_BAND).toBe(0.02)
  })
  it('two steps that read 1.02× are the same class, though one is past 2% and the other isn\'t; and 0.98× down', () => {
    for (const [a, b] of [[245, 250], [214, 218]] as const) {
      expect(comparisonMultipleText(b / a, true)).toBe('1.02×')
      expect(changeOf(b / a, true), `${a} to ${b}`).toBe('inside')
      expect(comparisonMultipleText(a / b, true)).toBe('0.98×')
      expect(changeOf(a / b, true), `${b} to ${a}`).toBe('inside')
    }
    // 245 to 250 is 2.04% up: past the limit before it is rounded.
    expect(250 / 245).toBeGreaterThan(1.02)
  })
  it('the edges, as written: 1.02× and 0.98× are muted, 1.03× is better and 0.97× worse', () => {
    for (const [k, text, change] of [
      [1, '1.00×', 'inside'], [1.02, '1.02×', 'inside'], [1.0249, '1.02×', 'inside'], [1.0251, '1.03×', 'up'], [1.03, '1.03×', 'up'], [2.17, '2.17×', 'up'],
      [0.98, '0.98×', 'inside'], [0.9751, '0.98×', 'inside'], [0.9749, '0.97×', 'down'], [0.97, '0.97×', 'down'], [0.49, '0.49×', 'down'],
    ] as const) expect([comparisonMultipleText(k, true), changeOf(k, true)], String(k)).toEqual([text, change])
  })
  it('lower is better: the figure before "faster" or "slower" is the one read, so 1.02× slower is muted and 1.03× slower is worse', () => {
    for (const [older, newer, text, change] of [
      [100, 98, '1.02× faster', 'inside'], [100, 97, '1.03× faster', 'up'], [100, 102, '1.02× slower', 'inside'], [100, 103, '1.03× slower', 'down'],
      // 0.9747 is 0.97× where higher is better, and "1.03× slower" here; 0.9759 is 0.98× there and "1.02× slower" here.
      [100, 102.6, '1.03× slower', 'down'], [100, 102.47, '1.02× slower', 'inside'], [100, 100.3, '1.00×', 'inside'],
    ] as const) expect([comparisonMultipleText(older / newer, false), changeOf(older / newer, false)], `${older} to ${newer}`).toEqual([text, change])
  })
  it('the class and the text can\'t disagree: over a fine range either way, the class is that of the figure in the text', () => {
    for (const higher of [true, false])
      for (let i = 9000; i <= 11200; i++) {
        const k = i / 10000
        const [figure, word] = comparisonMultipleText(k, higher).split(' ')
        const n = Number(figure?.replace('×', ''))
        const want = word === 'slower' ? (n > 1.02 ? 'down' : 'inside') : n > 1.02 ? 'up' : n < 0.98 ? 'down' : 'inside'
        expect(changeOf(k, higher), `${k} ${higher}`).toBe(want)
      }
  })
  it('the band is an argument, for a later control', () => {
    expect(changeOf(1.03, true, 0.05)).toBe('inside')
    expect(changeOf(1.06, true, 0.05)).toBe('up')
    expect(changeOf(0.94, true, 0.05)).toBe('down')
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
