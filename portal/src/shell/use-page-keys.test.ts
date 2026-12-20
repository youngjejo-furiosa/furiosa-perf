import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The shell's page-key listener itself (feedback round 1 task 13; Codex code review #7 and #8), run in Node on stand-ins
// for the window, the document and the main region. React's effect runs at once.

const cleanups = vi.hoisted(() => [] as (() => void)[])
vi.mock('react', async (actual) => ({
  ...(await actual<typeof import('react')>()),
  useEffect: (fn: () => void | (() => void)) => {
    const c = fn()
    if (c) cleanups.push(c)
  },
}))

const { usePageKeys } = await import('./use-page-keys')
const { REGION_READER_MOVE } = await import('./region-memory')

class FakeElement {
  isConnected = true
  constructor(private region: FakeElement | null = null) {}
  closest(sel: string) {
    return sel === '[data-region]' ? this.region : null
  }
}

function setUp() {
  const on = new Map<string, (e: unknown) => void>()
  const events: string[] = []
  const main = {
    scrollTop: 0,
    scrollHeight: 4000,
    clientHeight: 800,
    dispatchEvent(e: { type: string }) {
      events.push(`${e.type} at ${main.scrollTop}`)
      return true
    },
  }
  const body = {}
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('Event', class {
    constructor(public type: string) {}
  })
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: true }),
    addEventListener: (t: string, f: (e: unknown) => void) => on.set(`window ${t}`, f),
    removeEventListener: () => {},
  })
  vi.stubGlobal('document', {
    body,
    documentElement: {},
    querySelector: () => main,
    addEventListener: (t: string, f: (e: unknown) => void) => on.set(`document ${t}`, f),
    removeEventListener: () => {},
  })
  usePageKeys()
  const key = (k: string, target: unknown = body) => {
    const e = { key: k, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, target, defaultPrevented: false, preventDefault: () => (e.defaultPrevented = true) }
    on.get('window keydown')?.(e)
    return e
  }
  const press = (target: unknown) => on.get('document pointerdown')?.({ target })
  return { main, events, key, press }
}

beforeEach(() => vi.unstubAllGlobals())
afterEach(() => {
  for (const c of cleanups.splice(0)) c()
  vi.unstubAllGlobals()
})

describe('usePageKeys', () => {
  it('Page Down from the body scrolls the main area, telling the region a reader moved it first (Codex #7)', () => {
    const s = setUp()
    const e = s.key('PageDown')
    expect(e.defaultPrevented).toBe(true)
    expect(s.main.scrollTop).toBe(700)
    expect(s.events).toEqual([`${REGION_READER_MOVE} at 0`])
  })

  it('after a press in a region, the keys are left to the browser while that press\'s target is on the page', () => {
    const s = setUp()
    const region = new FakeElement()
    s.press(new FakeElement(region))
    const e = s.key('PageDown')
    expect(e.defaultPrevented).toBe(false)
    expect(s.main.scrollTop).toBe(0)
  })

  it('once what was pressed has left the page (another page drawn), the keys from the body scroll the main area again (Codex #8)', () => {
    const s = setUp()
    const region = new FakeElement()
    const pressed = new FakeElement(region)
    s.press(pressed)
    pressed.isConnected = false
    const e = s.key('PageDown')
    expect(e.defaultPrevented).toBe(true)
    expect(s.main.scrollTop).toBe(700)
  })
})
