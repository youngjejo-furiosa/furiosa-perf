import { describe, expect, it } from 'vitest'
import { positiveNumberParam, textParam } from './params'

describe('textParam', () => {
  it('reads the raw text, unchanged', () => {
    expect(textParam.read('08')).toBe('08')
    expect(textParam.read('1024/0#10')).toBe('1024/0#10')
    expect(textParam.read('')).toBe('')
    expect(textParam.read(undefined)).toBeUndefined()
  })

  it('writes the text as it is', () => {
    expect(textParam.write('08')).toBe('08')
  })
})

describe('positiveNumberParam', () => {
  it('reads a number above zero', () => {
    expect(positiveNumberParam.read('15')).toBe(15)
    expect(positiveNumberParam.read('1.5')).toBe(1.5)
  })

  it('reads anything else as absent', () => {
    for (const raw of [undefined, '', '0', '-1', 'abc', 'Infinity', 'NaN']) {
      expect(positiveNumberParam.read(raw)).toBeUndefined()
    }
  })

  it('writes the number as text', () => {
    expect(positiveNumberParam.write(15)).toBe('15')
    expect(positiveNumberParam.write(1.5)).toBe('1.5')
  })
})
