import { describe, expect, it } from 'vitest'
import { floorAt, holdAfterChange, keptHeight } from './scroll-hold'

// F9 and F10 (feedback round 1, task 4), the pure rules. A region keeps the reader's place when its content gets
// shorter by keeping a floor under its content: the bottom of what the reader sees (floorAt), so the browser has no
// shorter end to clamp the scroll to. Whether it keeps holding after a change is holdAfterChange: only while what is on
// screen still has content (portal-orch's call on Codex #6 and #10); otherwise the floor goes and the browser shows the
// end of the new content. A card keeps the height it last had drawn in full while its view loads (keptHeight).

describe('floorAt: the floor is the bottom of the view, in the content’s coordinates', () => {
  it('the scroll plus the view’s height', () => {
    expect(floorAt(486, 944)).toBe(1430)
    expect(floorAt(0, 944)).toBe(944)
  })
  it('rounded up, so a fractional scroll is never left a fraction short (which would clamp it, and fire a scroll)', () => {
    expect(floorAt(486.4, 944)).toBe(1431)
    expect(floorAt(486, 943.5)).toBe(1430)
  })
})

describe('holdAfterChange: after the content changed under a region', () => {
  // The measured jump (task 1; re-measured on the app layout): Explorer's column at 486 of 506, its view 944, Power and
  // cost open; "Across releases" takes 195 px out of it, so it is 1,255 tall with its 32 px end padding.
  it('nothing to hold when the content still reaches the bottom of the view', () => {
    expect(holdAfterChange({ top: 100, client: 944, natural: 1450, contentEnd: 1418 })).toBe('none')
    expect(holdAfterChange({ top: 506, client: 944, natural: 1450, contentEnd: 1418 })).toBe('none')
  })
  it('the measured jump: holds, since most of the view still shows content', () => {
    expect(holdAfterChange({ top: 486, client: 944, natural: 1255, contentEnd: 1223 })).toBe('hold')
  })
  it('RNGD vs GPU at 1280x720, the column at its end (287), Server power gone: holds', () => {
    expect(holdAfterChange({ top: 287, client: 664, natural: 741, contentEnd: 709 })).toBe('hold')
  })
  it('a filter that empties Data with the reader deep in the list: the new content lies wholly above, so it lets go', () => {
    expect(holdAfterChange({ top: 3000, client: 944, natural: 900, contentEnd: 836 })).toBe('release')
  })
  it('lets go when what would be left on screen is only the end padding and a sliver: never only empty space', () => {
    // The content ends 100 px into a 944 px view: less than a quarter of it shows content.
    expect(holdAfterChange({ top: 1000, client: 944, natural: 1164, contentEnd: 1100 })).toBe('release')
    // Exactly a quarter still holds.
    expect(holdAfterChange({ top: 1000, client: 944, natural: 1300, contentEnd: 1236 })).toBe('hold')
  })
  it('the end padding is not content: a view showing only padding lets go', () => {
    expect(holdAfterChange({ top: 1000, client: 944, natural: 1064, contentEnd: 1000 })).toBe('release')
  })
  it('a region with no view (not yet drawn) holds nothing', () => {
    expect(holdAfterChange({ top: 0, client: 0, natural: 0, contentEnd: 0 })).toBe('none')
  })
})

describe('keptHeight: a card keeps its height while its view loads (F10)', () => {
  it('while busy, the height it had when last drawn in full', () => {
    expect(keptHeight(true, 563.5)).toBe(563.5)
  })
  it('on a first load there is nothing to keep', () => {
    expect(keptHeight(true, undefined)).toBeUndefined()
  })
  it('not busy (loaded, or failed: a failure lets go), nothing is kept', () => {
    expect(keptHeight(false, 563.5)).toBeUndefined()
  })
})
