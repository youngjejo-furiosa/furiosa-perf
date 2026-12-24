// Show (D94; layout plan, task 3): the featured list or every model, from the address, against the old showOf
// (common.js:400-403) and the featured lists the old featuredFor gives (common.js:20; Codex 17). Top 10, 20 and 50 are
// gone: a link that asks for one opens on the featured list, or on every model where there is none.
import { describe, expect, it } from 'vitest'
import { featuredFor } from './featured'
import { oldViewer } from './old-viewer.testing'
import { showChoices, showOf } from './show'

const OLD = oldViewer()
const FEATURED = ['m003', 'm001', 'm040', 'not-ranked']

describe('showOf: what Show asks for', () => {
  it('"all" gives every model; anything else the featured list', () => {
    expect(showOf('all', FEATURED)).toBe('all')
    for (const asked of [undefined, '', 'featured', 'All', '30', 'top10']) expect(showOf(asked, FEATURED), String(asked)).toBe('featured')
  })
  it('with no featured list, every model, whatever is asked', () => {
    for (const asked of [undefined, 'featured', 'all', '10', '50', 'nope']) expect(showOf(asked, []), String(asked)).toBe('all')
  })
  it('an old Top N link, however its number is written, is the featured list, or every model without one', () => {
    for (const asked of ['10', '20', '50', '010', '10.0', ' 10', '1e1', '0x0a', '+10']) {
      expect(showOf(asked, FEATURED), asked).toBe('featured')
      expect(showOf(asked, []), asked).toBe('all')
    }
  })
  it('an explicit empty featured list for the RNGD version overrides the default: every model (Codex 17)', () => {
    const lists = { default: ['a', 'b'], '2026.4.0': [] as string[] }
    expect(showOf(undefined, featuredFor(lists, '2026.4.0'))).toBe('all')
    expect(showOf(undefined, featuredFor(lists, '2026.3.0'))).toBe('featured')
  })
  it('equals the old showOf on every value the address can hold, but where the old one read a number', () => {
    const ASKED = [undefined, '', 'featured', 'all', 'All', '10', '20', '50', '5', '100', '010', '10.0', ' 10', '1e1', '0x14', '+50', '-10', 'NaN', 'top10']
    const LISTS: Record<string, string[]>[] = [{}, { default: ['a'] }, { default: ['a'], '2026.4.0': [] }, { '2026.4.0': ['b'] }]
    let numbers = 0
    for (const lists of LISTS)
      for (const asked of ASKED) {
        OLD.setFeatured(lists)
        const featured = featuredFor(lists, '2026.4.0')
        expect(featured).toEqual(OLD.featuredFor('2026.4.0'))
        const old = OLD.showOf({ show: asked }, OLD.featuredFor('2026.4.0'))
        if (typeof old === 'number') numbers++
        expect(showOf(asked, featured), `${JSON.stringify(lists)} ${asked}`).toBe(typeof old === 'number' ? (featured.length ? 'featured' : 'all') : old)
      }
    // 10, 20, 50, 010, 10.0, " 10", 1e1, 0x14 and +50, under each of the four lists.
    expect(numbers).toBe(9 * 4)
  })
})

describe('showChoices: the switch', () => {
  it('Featured, then All, with the address\'s own values; nothing to choose without a featured list', () => {
    expect(showChoices(FEATURED)).toEqual([
      { value: 'featured', label: 'Featured' },
      { value: 'all', label: 'All' },
    ])
    expect(showChoices([])).toEqual([])
  })
})
