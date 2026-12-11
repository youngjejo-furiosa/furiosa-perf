import { describe, expect, it } from 'vitest'
import { DEFAULT_PAGE, OLD_LINKS, addressPageOf, readOldLink } from './old-links'

describe('readOldLink', () => {
  it('keeps every key of a run link, not only id, scen and b (common.js:297-309)', () => {
    const settings = { id: 'r1', scen: '1024/1024', b: '08', kw_rngd: '20', zzz: 'kept' }
    expect(readOldLink('run', settings)).toEqual({ page: 'run', settings })
  })

  it('opens Explorer for embed with every setting kept and only task overridden (embed.js:170)', () => {
    expect(readOldLink('embed', { model: 'm', scen: '512/0#16', kw_rngd: '9' })).toEqual({
      page: 'explorer',
      settings: { model: 'm', scen: '512/0#16', kw_rngd: '9', task: 'embedding' },
    })
    expect(readOldLink('embed', { task: 'rerank' }).settings.task).toBe('rerank')
    expect(readOldLink('embed', { task: 'embedding' }).settings.task).toBe('embedding')
    expect(readOldLink('embed', { task: 'text-generation' }).settings.task).toBe('embedding')
  })

  it('opens Summary for an empty or unknown page, settings kept (common.js:301)', () => {
    expect(readOldLink('', { a: '1' })).toEqual({ page: 'summary', settings: { a: '1' } })
    expect(readOldLink('nowhere', { a: '1' })).toEqual({ page: 'summary', settings: { a: '1' } })
    expect(readOldLink('__proto__', {})).toEqual({ page: 'summary', settings: {} })
    expect(readOldLink('constructor', {})).toEqual({ page: 'summary', settings: {} })
    expect(DEFAULT_PAGE).toBe('summary')
  })

  it('passes the other pages through unchanged', () => {
    for (const page of ['summary', 'explorer', 'releases', 'variants', 'data'] as const) {
      expect(readOldLink(page, { x: '1' })).toEqual({ page, settings: { x: '1' } })
    }
  })

  it('gives the same result when run twice', () => {
    const cases: [string, Record<string, string>][] = [
      ['run', { id: 'r', b: '08' }],
      ['embed', { model: 'm' }],
      ['embed', { task: 'rerank' }],
      ['nowhere', { a: '1' }],
      ['', {}],
      ['explorer', { task: 'text-generation' }],
    ]
    for (const [page, settings] of cases) {
      const once = readOldLink(page, settings)
      expect(readOldLink(once.page, once.settings)).toEqual(once)
    }
  })

  it('does not change the settings it is given', () => {
    const settings = { model: 'm' }
    readOldLink('embed', settings)
    expect(settings).toEqual({ model: 'm' })
  })

  it('has one entry per old page name and the alias embed', () => {
    expect(Object.keys(OLD_LINKS).sort()).toEqual(['data', 'embed', 'explorer', 'releases', 'run', 'summary', 'variants'])
  })
})

describe('addressPageOf', () => {
  it('keeps an old page name, embed included, for the writes that follow (common.js:301, 314)', () => {
    expect(addressPageOf('run')).toBe('run')
    expect(addressPageOf('embed')).toBe('embed')
  })

  it('names Summary for an empty or unknown page', () => {
    expect(addressPageOf('')).toBe('summary')
    expect(addressPageOf('nowhere')).toBe('summary')
    expect(addressPageOf('toString')).toBe('summary')
  })
})
