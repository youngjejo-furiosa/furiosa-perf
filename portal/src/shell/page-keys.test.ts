import { describe, expect, it } from 'vitest'
import { pageKeyAction, pageKeyTop, type KeyFrom } from './page-keys'

// F7 (feedback round 1; Codex #12): at 60rem and wider the document cannot scroll, so the page keys reach the main
// area through a shell listener, but only where Chrome sends them nowhere (task 1, question 1: focus on the body before
// any click in a region, and focus in the bar). In the bar a key that the focused control uses is left to it: Space
// presses a button, Home and End move along the kit's tabs.

const key = (k: string, mods: Partial<{ shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean }> = {}) => ({
  key: k,
  shiftKey: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...mods,
})

describe('pageKeyAction', () => {
  it('from the body: Page Down, Space, End, Page Up, Shift+Space and Home', () => {
    expect(pageKeyAction(key('PageDown'), 'body')).toBe('down')
    expect(pageKeyAction(key(' '), 'body')).toBe('down')
    expect(pageKeyAction(key('End'), 'body')).toBe('end')
    expect(pageKeyAction(key('PageUp'), 'body')).toBe('up')
    expect(pageKeyAction(key(' ', { shiftKey: true }), 'body')).toBe('up')
    expect(pageKeyAction(key('Home'), 'body')).toBe('start')
  })

  it('no other key, and no key with Ctrl, Cmd or Alt', () => {
    for (const k of ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'a', 'Escape']) expect(pageKeyAction(key(k), 'body')).toBeNull()
    for (const mod of ['ctrlKey', 'metaKey', 'altKey'] as const) {
      expect(pageKeyAction(key('PageDown', { [mod]: true }), 'body')).toBeNull()
      expect(pageKeyAction(key(' ', { [mod]: true }), 'body')).toBeNull()
      expect(pageKeyAction(key('End', { [mod]: true }), 'body')).toBeNull()
    }
  })

  it('Shift with Home or End is a selection, not a page key', () => {
    expect(pageKeyAction(key('Home', { shiftKey: true }), 'body')).toBeNull()
    expect(pageKeyAction(key('End', { shiftKey: true }), 'body')).toBeNull()
  })

  it('from a control in the bar (a page tab, a button): Page Up and Page Down only', () => {
    const from: KeyFrom = 'bar-control'
    expect(pageKeyAction(key('PageDown'), from)).toBe('down')
    expect(pageKeyAction(key('PageUp'), from)).toBe('up')
    for (const k of [' ', 'Home', 'End']) expect(pageKeyAction(key(k), from)).toBeNull()
    expect(pageKeyAction(key(' ', { shiftKey: true }), from)).toBeNull()
  })

  it('from a link in the bar (the logo): every page key, as a link uses none of them', () => {
    expect(pageKeyAction(key(' '), 'bar-link')).toBe('down')
    expect(pageKeyAction(key('End'), 'bar-link')).toBe('end')
    expect(pageKeyAction(key('Home'), 'bar-link')).toBe('start')
  })

  it('from anywhere else (inside a region, a field, a dialog): nothing; the browser or the control has it', () => {
    for (const k of ['PageDown', ' ', 'End', 'Home', 'PageUp']) expect(pageKeyAction(key(k), 'elsewhere')).toBeNull()
  })
})

describe('pageKeyTop', () => {
  // A page step is seven eighths of the area's visible height, as Chrome steps a page.
  it('steps a page down and up, within 0 and the end', () => {
    expect(pageKeyTop('down', 0, 800, 3000)).toBe(700)
    expect(pageKeyTop('down', 2500, 800, 3000)).toBe(3000)
    expect(pageKeyTop('up', 1000, 800, 3000)).toBe(300)
    expect(pageKeyTop('up', 300, 800, 3000)).toBe(0)
  })

  it('goes to the start and the end', () => {
    expect(pageKeyTop('start', 1234, 800, 3000)).toBe(0)
    expect(pageKeyTop('end', 12, 800, 3000)).toBe(3000)
  })
})
