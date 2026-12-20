import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The hook itself (feedback round 1 task 13; Codex code review #1 and #7): F8's Back and Forward, run on a stand-in
// region in Node. React's layout effect runs at once, the store's history entry is driven by the test, and a
// ResizeObserver stand-in lets the test say when the region's content changed size.

const h = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const history = {
    at: 'start',
    entry: () => history.at,
    subscribe(l: () => void) {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    go(id: string) {
      history.at = id
      for (const l of [...listeners]) l()
    },
  }
  const cleanups: (() => void)[] = []
  return { history, cleanups }
})

vi.mock('react', async (actual) => ({
  ...(await actual<typeof import('react')>()),
  useLayoutEffect: (fn: () => void | (() => void)) => {
    const c = fn()
    if (c) h.cleanups.push(c)
  },
}))
vi.mock('../settings', () => ({ useHistoryEntry: () => ({ entry: h.history.entry, subscribe: h.history.subscribe }) }))

const { useRegionMemory } = await import('./use-region-memory')
const { REGION_READER_MOVE } = await import('./region-memory')

const observers: (() => void)[] = []
class FakeResizeObserver {
  constructor(private cb: () => void) {
    observers.push(() => this.cb())
  }
  observe() {}
  disconnect() {}
}

function fakeRegion(scrollHeight = 3000, clientHeight = 800) {
  const listeners = new Map<string, Set<() => void>>()
  let top = 0
  const el = {
    scrollHeight,
    clientHeight,
    children: [],
    get scrollTop() {
      return top
    },
    set scrollTop(v: number) {
      top = Math.max(0, Math.min(v, el.scrollHeight - el.clientHeight))
    },
    addEventListener(type: string, f: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)?.add(f)
    },
    removeEventListener(type: string, f: () => void) {
      listeners.get(type)?.delete(f)
    },
    dispatchEvent(e: { type: string }) {
      for (const f of [...(listeners.get(e.type) ?? [])]) f()
      return true
    },
    // The reader scrolls: the browser moves the region, then fires its scroll event.
    scrollBy(to: number) {
      el.scrollTop = to
      el.dispatchEvent({ type: 'scroll' })
    },
  }
  return el
}
const resized = () => {
  for (const o of observers) o()
}

let n = 0
const id = (name: string) => `${name}-${n}`

beforeEach(() => {
  n++
  vi.useFakeTimers()
  vi.stubGlobal('ResizeObserver', FakeResizeObserver)
  observers.length = 0
})
afterEach(() => {
  for (const c of h.cleanups.splice(0)) c()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useRegionMemory', () => {
  it('Back to an entry left at the top puts the region back at the top (Codex #1)', () => {
    const el = fakeRegion()
    h.history.at = id('top')
    useRegionMemory('main', { current: el as unknown as HTMLElement })
    // A view change on the same page: a new entry, the region kept.
    h.history.go(id('view'))
    vi.runAllTimers()
    el.scrollBy(350)
    h.history.go(id('top'))
    vi.advanceTimersByTime(50)
    expect(el.scrollTop).toBe(0)
  })

  it('Back to an entry left part way down still puts it back there', () => {
    const el = fakeRegion()
    h.history.at = id('a')
    useRegionMemory('main', { current: el as unknown as HTMLElement })
    el.scrollBy(420)
    h.history.go(id('b'))
    vi.runAllTimers()
    el.scrollBy(0)
    h.history.go(id('a'))
    expect(el.scrollTop).toBe(420)
  })

  it('a reader move the shell makes (a page key) ends a restore, and is remembered (Codex #7)', () => {
    const el = fakeRegion()
    h.history.at = id('a')
    useRegionMemory('main', { current: el as unknown as HTMLElement })
    el.scrollBy(320)
    h.history.go(id('b'))
    vi.runAllTimers()
    el.scrollBy(0)
    h.history.go(id('a'))
    expect(el.scrollTop).toBe(320)
    // While it is held (settling), a page key from the body moves the main area.
    el.dispatchEvent({ type: REGION_READER_MOVE })
    el.scrollBy(850)
    resized()
    expect(el.scrollTop).toBe(850)
    h.history.go(id('b'))
    vi.runAllTimers()
    h.history.go(id('a'))
    expect(el.scrollTop).toBe(850)
  })

  it('the hook drawn again on the same entry at the top leaves a scroll the page makes alone (task 13 regression)', () => {
    // explorer-batches "still 1440": the region's effect runs again on the same entry (a new viewport), and the page
    // then brings a row into view (scrollIntoView: no reader event). Only an entry change puts a region back at 0.
    const el = fakeRegion()
    h.history.at = id('a')
    useRegionMemory('main', { current: el as unknown as HTMLElement })
    for (const c of h.cleanups.splice(0)) c()
    useRegionMemory('main', { current: el as unknown as HTMLElement })
    el.scrollBy(508)
    resized()
    vi.advanceTimersByTime(50)
    resized()
    expect(el.scrollTop).toBe(508)
  })
})
