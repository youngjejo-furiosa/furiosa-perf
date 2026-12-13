import { describe, expect, it } from 'vitest'
import { wrapLines } from './wrap'

// Wrapping a basis line for the picture (D72, D73; plan task 10), with a fake measure: one unit per character, so the
// expected rows can be read off by eye. Rows are returned with the space they broke at still on their end, so the rows
// joined give the line back, character for character (the SVG then holds the line as the screen does).

const chars = (s: string) => [...s].length
const width = (row: string) => chars(row.replace(/ $/, ''))

describe('wrapLines', () => {
  it('a line that fits is one row, as it is', () => {
    expect(wrapLines('RNGD ×4 vs RTX PRO 6000 ×2', 40, chars)).toEqual(['RNGD ×4 vs RTX PRO 6000 ×2'])
    expect(wrapLines('', 40, chars)).toEqual([''])
  })

  it('a long line 2 breaks between words, each row as full as it can be, no row wider than the width', () => {
    const line = 'RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user'
    const rows = wrapLines(line, 40, chars)
    expect(rows.join('')).toBe(line)
    for (const r of rows) expect(width(r)).toBeLessThanOrEqual(40)
    // Greedy: the next word would not have fitted on any row but the last.
    rows.slice(0, -1).forEach((r, i) => {
      const next = (rows[i + 1] as string).split(' ')[0] as string
      expect(width(r) + 1 + chars(next)).toBeGreaterThan(40)
    })
    // Every row but the last ends with the space it broke at; none starts with one.
    for (const r of rows.slice(0, -1)) expect(r.endsWith(' ')).toBe(true)
    for (const r of rows) expect(r.startsWith(' ')).toBe(false)
  })

  it("never inside a run's name where a break elsewhere fits", () => {
    const parts = [
      { text: 'Runs: ' },
      { text: 'RNGD ×4 · furiosa-llm 2026.4.0', whole: true },
      { text: ' vs ' },
      { text: 'RTX PRO 6000 ×2 · vLLM 0.12.0', whole: true },
      { text: ' → 2.0× the tokens per second per kW' },
    ]
    const line = parts.map((p) => p.text).join('')
    // At 30, plain words would put "RNGD ×4 · furiosa-llm" on the first row and break the name.
    const plain = wrapLines(line, 30, chars)
    expect(plain.some((r) => r.includes('RNGD ×4 · furiosa-llm 2026.4.0'))).toBe(false)
    const rows = wrapLines(parts, 30, chars)
    expect(rows.join('')).toBe(line)
    expect(rows.some((r) => r.includes('RNGD ×4 · furiosa-llm 2026.4.0'))).toBe(true)
    expect(rows.some((r) => r.includes('RTX PRO 6000 ×2 · vLLM 0.12.0'))).toBe(true)
    for (const r of rows) expect(width(r)).toBeLessThanOrEqual(30)
  })

  it('a name glued to the text around it moves with it: "(RNGD ×4)." stays one piece', () => {
    const parts = [{ text: 'No multiple: (' }, { text: 'RNGD ×4 · 2026.4.0', whole: true }, { text: ') was not measured.' }]
    const rows = wrapLines(parts, 24, chars)
    expect(rows.join('')).toBe('No multiple: (RNGD ×4 · 2026.4.0) was not measured.')
    expect(rows.some((r) => r.includes('(RNGD ×4 · 2026.4.0)'))).toBe(true)
  })

  it('a name wider than the width alone breaks inside, at its own spaces; a word wider than the width by characters', () => {
    const parts = [{ text: 'a ' }, { text: 'RNGD ×4 · furiosa-llm 2026.4.0', whole: true }, { text: ' b' }]
    const rows = wrapLines(parts, 12, chars)
    expect(rows.join('')).toBe('a RNGD ×4 · furiosa-llm 2026.4.0 b')
    for (const r of rows) expect(width(r)).toBeLessThanOrEqual(12)
    const long = wrapLines('see max_soft_tokens=1120-and-more here', 10, chars)
    expect(long.join('')).toBe('see max_soft_tokens=1120-and-more here')
    for (const r of long) expect(width(r)).toBeLessThanOrEqual(10)
  })

  it('measures with the measure given, not by characters', () => {
    // A wide "W": 3 units each.
    const wide = (s: string) => [...s].reduce((n, c) => n + (c === 'W' ? 3 : 1), 0)
    expect(wrapLines('WWW aaa', 9, wide)).toEqual(['WWW ', 'aaa'])
    expect(wrapLines('aaa bbb', 9, wide)).toEqual(['aaa bbb'])
  })
})
