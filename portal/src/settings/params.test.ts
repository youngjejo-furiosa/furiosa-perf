import { describe, expect, it } from 'vitest'
import { enumParam, positiveIntParam, positiveNumberParam, textParam } from './params'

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

describe('enumParam', () => {
  const view = enumParam(['vs', 'releases', 'runs'] as const)

  it('reads one of its values', () => {
    expect(view.read('vs')).toBe('vs')
    expect(view.read('runs')).toBe('runs')
  })

  it('reads anything else as absent, so the page falls back without a message', () => {
    for (const raw of [undefined, '', 'VS', ' vs', 'other', 'toString', '__proto__']) expect(view.read(raw)).toBeUndefined()
  })

  it('writes the value as it is', () => {
    expect(view.write('releases')).toBe('releases')
  })
})

describe('positiveIntParam', () => {
  it('reads a whole number above zero', () => {
    expect(positiveIntParam.read('4')).toBe(4)
    expect(positiveIntParam.read('8')).toBe(8)
    expect(positiveIntParam.read('4.0')).toBe(4)
  })

  it('reads anything else as absent', () => {
    for (const raw of [undefined, '', ' ', '0', '-2', '2.5', 'abc', 'Infinity', 'NaN', '1e400']) {
      expect(positiveIntParam.read(raw)).toBeUndefined()
    }
  })

  it('writes the number as text', () => {
    expect(positiveIntParam.write(4)).toBe('4')
  })
})
