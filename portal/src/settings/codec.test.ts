import { describe, expect, it } from 'vitest'
import { hashCodec } from './codec'

const read = (hash: string, search = '') => hashCodec.read({ hash, search })

describe('hashCodec.read', () => {
  it('reads the page and every key of "#page?key=value"', () => {
    expect(read('#run?id=r1&scen=1024%2F1024&b=16')).toEqual({
      page: 'run',
      settings: { id: 'r1', scen: '1024/1024', b: '16' },
    })
  })

  it('reads an empty address as no page and no settings', () => {
    expect(read('')).toEqual({ page: '', settings: {} })
    expect(read('#')).toEqual({ page: '', settings: {} })
    expect(read('#explorer')).toEqual({ page: 'explorer', settings: {} })
    expect(read('#?a=1')).toEqual({ page: '', settings: { a: '1' } })
  })

  it('reads %2B as a plus, the way the old viewer writes an id (encodeURIComponent, explorer.js:430)', () => {
    expect(read('#run?id=H100_vllm--a%2Bb--text').settings.id).toBe('H100_vllm--a+b--text')
  })

  it('reads a bare + as a space, as URLSearchParams does', () => {
    expect(read('#run?id=a+b').settings.id).toBe('a b')
  })

  it('reads shapes holding "/", "@" and "#" from old links', () => {
    expect(read('#run?id=r&scen=768%2F1024%40512x512').settings.scen).toBe('768/1024@512x512')
    expect(read('#run?id=r&scen=1024%2F0%2310').settings.scen).toBe('1024/0#10')
  })

  it('keeps every key of the query, known or not', () => {
    expect(read('#run?id=r&kw_rngd=20&zzz=1&b=08').settings).toEqual({ id: 'r', kw_rngd: '20', zzz: '1', b: '08' })
  })

  it('keeps a value as raw text: "08" stays "08"', () => {
    expect(read('#run?id=r&b=08').settings.b).toBe('08')
  })

  it('takes the last of a repeated key, as Object.fromEntries does in the old router', () => {
    expect(read('#run?b=1&b=2').settings).toEqual({ b: '2' })
  })

  it('ignores the "?" part before the "#", as the old router reads location.hash only', () => {
    expect(read('#run?id=a', '?id=b').settings).toEqual({ id: 'a' })
  })

  it('stops at a second "?", as the old router\'s split("?") does', () => {
    expect(read('#run?id=a?b=1').settings).toEqual({ id: 'a' })
  })

  it('reads __proto__ as an ordinary key', () => {
    const settings = read('#run?__proto__=x').settings
    expect(Object.getPrototypeOf(settings)).toBe(Object.prototype)
    expect(Object.hasOwn(settings, '__proto__')).toBe(true)
  })
})

describe('hashCodec.write', () => {
  it('writes "#page?key=value" with URLSearchParams encoding', () => {
    expect(hashCodec.write({ page: 'run', settings: { id: 'r1', scen: '1024/1024', b: '16' } })).toBe(
      '#run?id=r1&scen=1024%2F1024&b=16',
    )
  })

  it('writes no "?" when there are no settings', () => {
    expect(hashCodec.write({ page: 'summary', settings: {} })).toBe('#summary')
  })

  it('encodes "+", "/", "@", "#" and spaces so they read back unchanged', () => {
    const settings = { id: 'a+b c', scen: '768/1024@512x512', other: '1024/0#10' }
    const written = hashCodec.write({ page: 'run', settings })
    expect(written).toBe('#run?id=a%2Bb+c&scen=768%2F1024%40512x512&other=1024%2F0%2310')
    expect(read(written)).toEqual({ page: 'run', settings })
  })

  it('reads back what it writes for an old link made with encodeURIComponent', () => {
    const old = '#run?id=' + encodeURIComponent('x+y') + '&scen=' + encodeURIComponent('768/1024@512x512')
    const once = read(old)
    expect(hashCodec.write(once)).toBe(old)
  })
})
