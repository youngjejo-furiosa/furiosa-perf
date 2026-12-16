import { describe, expect, it } from 'vitest'
import { keepsTriggerFocus } from './select-focus'

// Feedback round 1, overlay and 720 report (ui-kit-gap, kit ask K74). Choosing a kit Select's option with the mouse
// let the press move focus off the trigger (to the region around it), and the kit then put focus back with a plain
// focus(), which scrolls: by 14 px when the trigger sat 2 px under a region's edge, inside its 16 px scroll padding (F7),
// more when it was partly under the edge. A primary press on an option keeps focus where it is (on the trigger), so the
// kit's focus() is a no-op and nothing scrolls.

// The tests run in Node with no DOM: an element is anything with `closest`.
const inside = (selector: string | null) => ({ closest: (s: string) => (selector !== null && s === selector ? {} : null) })
const OPTION = '[data-select-option]'

describe('keepsTriggerFocus: a press that must not move focus off a Select trigger', () => {
  it('a primary press on an option, or on anything inside one (its text, its tick)', () => {
    expect(keepsTriggerFocus({ button: 0, target: inside(OPTION) })).toBe(true)
  })
  it('not a press elsewhere: the list itself (its scroll bar), the trigger, the page', () => {
    expect(keepsTriggerFocus({ button: 0, target: inside(null) })).toBe(false)
  })
  it('not another button (a right or middle press is the browser’s)', () => {
    expect(keepsTriggerFocus({ button: 2, target: inside(OPTION) })).toBe(false)
    expect(keepsTriggerFocus({ button: 1, target: inside(OPTION) })).toBe(false)
  })
  it('not a target that is no element (the document, a text node without closest, nothing)', () => {
    expect(keepsTriggerFocus({ button: 0, target: null })).toBe(false)
    expect(keepsTriggerFocus({ button: 0, target: {} })).toBe(false)
  })
})
