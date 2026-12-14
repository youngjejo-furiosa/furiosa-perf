import { describe, expect, it } from 'vitest'
import { formatNumber, joinUnits, NARROW_NBSP, paramText } from './format'

describe('formatNumber: the old fmt (common.js:258-267)', () => {
  it('nothing to show is a dash', () => {
    for (const v of [null, undefined, Number.NaN, Number.POSITIVE_INFINITY, 'x']) expect(formatNumber(v)).toBe('—')
  })
  it('zero is 0', () => {
    expect(formatNumber(0)).toBe('0')
  })
  it('1000 and over, and whole numbers, are rounded with thousands commas', () => {
    expect(formatNumber(1234.56)).toBe('1,235')
    expect(formatNumber(12)).toBe('12')
    expect(formatNumber(-2500.4)).toBe('-2,500')
  })
  it('fewer decimals the larger the number: 100+ none, 10+ one, 1+ two, else three', () => {
    expect(formatNumber(123.45)).toBe('123')
    expect(formatNumber(12.345)).toBe('12.3')
    expect(formatNumber(1.2345)).toBe('1.23')
    expect(formatNumber(0.12345)).toBe('0.123')
  })
})

describe('paramText: a parameter cell (run.js:66)', () => {
  it('a parameter the batch lacks is blank', () => {
    expect(paramText(undefined)).toBe('')
  })
  it('a number that is not whole goes through fmt', () => {
    expect(paramText(12.5)).toBe('12.5')
    expect(paramText(0.33333)).toBe('0.333')
  })
  it('a whole number is written as is, without fmt’s commas', () => {
    expect(paramText(1024)).toBe('1024')
  })
  it('anything else as String writes it, null and false included', () => {
    expect(paramText(null)).toBe('null')
    expect(paramText(false)).toBe('false')
    expect(paramText('inf')).toBe('inf')
    expect(paramText([1, 2])).toBe('1,2')
    expect(paramText({ a: 1 })).toBe('[object Object]')
  })
})

// The kit's guide (FieldValue): a unit goes after its number with a narrow no-break space, so a figure never breaks
// across two lines ("10.2" / "kW" in the closed Power and cost line, B2 task 5) and the gap is not a full space wide.
describe('joinUnits: a number and its unit kept together on the screen (B2 task 6)', () => {
  const N = NARROW_NBSP
  it('is U+202F', () => {
    expect(NARROW_NBSP).toBe('\u202F')
  })
  it('the plain space between a number and kW, W, s, ms, tok/s and TPS becomes a narrow no-break space', () => {
    expect(joinUnits('H100 10.2 kW · rack 15 kW')).toBe(`H100 10.2${N}kW · rack 15${N}kW`)
    expect(joinUnits('at 20 tok/s per user')).toBe(`at 20${N}tok/s per user`)
    expect(joinUnits('TTFT 1,234 ms, 2 s, 700 W')).toBe(`TTFT 1,234${N}ms, 2${N}s, 700${N}W`)
    expect(joinUnits('At 20 TPS per user; 3.1 TPS/kW; 0.004 TPS/W')).toBe(`At 20${N}TPS per user; 3.1${N}TPS/kW; 0.004${N}TPS/W`)
  })
  it('a wide no-break space or several spaces become one narrow one', () => {
    expect(joinUnits('6.5\u00A0kW and 3  kW')).toBe(`6.5${N}kW and 3${N}kW`)
  })
  it('leaves alone what is not a number and its unit', () => {
    for (const t of ['RNGD ×4 · furiosa-llm 2026.4.0', '8 servers', '4 Workers', 'rack power', 'kW', 'ISL 1024 / OSL 1024', 'RNGD ×4 s3-picks', 'Rack power · kW', '15kW', 'b32 · 2 sec', '3 kWh'])
      expect(joinUnits(t)).toBe(t)
  })
  it('is idempotent', () => {
    const once = joinUnits('RNGD 3 kW · rack 15 kW')
    expect(joinUnits(once)).toBe(once)
  })
})
