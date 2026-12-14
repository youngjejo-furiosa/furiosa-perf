import { describe, expect, it } from 'vitest'
import { featuredFor } from './featured'
import { oldViewer } from './old-viewer.testing'

// The featured models of an RNGD version (common.js:20), lifted from Explorer's state (slice 5 task 2) for RNGD vs GPU,
// which asks with the RNGD version shown; Explorer asks with none and reads the default list.
describe('featuredFor', () => {
  const featured = {
    default: ['a', 'b'],
    '2026.4.0': ['c'],
    '2026.3.0': [],
  }
  it('a version with a list of its own gets that list', () => {
    expect(featuredFor(featured, '2026.4.0')).toEqual(['c'])
  })
  it('an explicit empty list stays empty: it is not the default', () => {
    expect(featuredFor(featured, '2026.3.0')).toEqual([])
  })
  it('a version with no list, and no version at all (Explorer), get the default list', () => {
    expect(featuredFor(featured, '2026.2.0')).toEqual(['a', 'b'])
    expect(featuredFor(featured, null)).toEqual(['a', 'b'])
  })
  it('no default list: nothing featured', () => {
    expect(featuredFor({ '2026.4.0': ['c'] }, null)).toEqual([])
    expect(featuredFor({}, '2026.4.0')).toEqual([])
  })
  it('equals the old page’s rule on every case above', () => {
    const old = oldViewer()
    for (const [f, v] of [
      [featured, '2026.4.0'],
      [featured, '2026.3.0'],
      [featured, '2026.2.0'],
      [featured, null],
      [{ '2026.4.0': ['c'] }, null],
    ] as const) {
      old.setFeatured(f)
      expect(featuredFor(f, v)).toEqual(old.featuredFor(v ?? undefined))
    }
  })
})
