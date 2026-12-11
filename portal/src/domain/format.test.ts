import { describe, expect, it } from 'vitest'
import { formatNumber, paramText } from './format'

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
