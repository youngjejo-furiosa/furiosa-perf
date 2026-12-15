import { describe, expect, it } from 'vitest'
import { firstNewRow } from './use-focus-after-more'

// Focus after "more" (portal-orch's call for slice 5 task 8; lifted for Releases, slice 6 D146): once the last "more"
// step has taken its button away, focus goes to the first row or tile it showed: the first one, in drawing order, that
// was not shown before the press. From featured the rows are reordered, so it is not the one at the old count, and
// not the first row.

describe('firstNewRow', () => {
  it('the first row not shown before, in drawing order', () => {
    expect(firstNewRow(new Set(['a', 'b']), ['a', 'b', 'c', 'd'])).toBe(2)
  })
  it('rows reordered by the step: the first new one, wherever it sits, not the first row nor the one at the old count', () => {
    expect(firstNewRow(new Set(['c', 'd']), ['c', 'a', 'd', 'b'])).toBe(1)
    expect(firstNewRow(new Set(['x', 'y']), ['x', 'y', 'z'])).toBe(2)
    expect(firstNewRow(new Set(['b', 'c']), ['a', 'b', 'c'])).toBe(0)
  })
  it('keys are compared whole: a model and a count ("m|4") is not the model', () => {
    expect(firstNewRow(new Set(['m|4']), ['m|4', 'm|8'])).toBe(1)
    expect(firstNewRow(new Set(['m']), ['m|4'])).toBe(0)
  })
  it('none new: nothing to focus', () => {
    expect(firstNewRow(new Set(['a', 'b']), ['b', 'a'])).toBeUndefined()
    expect(firstNewRow(new Set(), [])).toBeUndefined()
  })
})
