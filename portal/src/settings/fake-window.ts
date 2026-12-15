// For tests only: a window with a session history of same-document hash entries, enough for the settings store.
// It follows the browser on the points the store relies on: pushState and replaceState fire no event; a navigation to
// another hash (a link, an address typed by hand) adds an entry and fires popstate, then hashchange; Back and Forward
// fire popstate, and hashchange when the hash differs. Each entry keeps the state it was pushed or replaced with, as
// history.state reads it, across a reload (a new store over the same window). history.back() is queued, as a
// browser's is: the step, and its events, happen on flush(), not during the call.

import type { StoreWindow } from './store'

type Listener = (event: Event) => void

export interface FakeWindow extends StoreWindow {
  /** The entries of the session history, as "#hash" or "?search#hash" text, and the current one. */
  readonly entries: readonly string[]
  readonly index: number
  /** Each entry's history state, in the same order as `entries`. */
  readonly states: readonly unknown[]
  /** Follow a link or an address typed by hand. */
  navigate(url: string): void
  /** The reader's Back and Forward: done at once. */
  back(): void
  forward(): void
  /** Run the steps history.back() queued. */
  flush(): void
  listenerCount(): number
}

function resolve(current: string, url: string): string {
  const hashAt = current.indexOf('#')
  const search = hashAt < 0 ? current : current.slice(0, hashAt)
  if (url.startsWith('#')) return search + (url === '#' ? '' : url)
  if (url.startsWith('?')) return url
  throw new Error(`fake window: only "#…" and "?…" addresses are supported, not ${url}`)
}

export function createFakeWindow(start = ''): FakeWindow {
  const entries = [resolve('', start || '#')]
  const states: unknown[] = [null]
  let index = 0
  const queued: (() => void)[] = []
  // A state goes through the browser's structured clone; JSON is enough for what the store writes.
  const clone = (state: unknown) => (state === undefined || state === null ? null : JSON.parse(JSON.stringify(state)))
  const listeners = new Map<string, Set<Listener>>()

  const current = () => entries[index] ?? ''
  const hashOf = (entry: string) => {
    const at = entry.indexOf('#')
    return at < 0 ? '' : entry.slice(at)
  }
  const fire = (type: string) => {
    for (const listener of [...(listeners.get(type) ?? [])]) listener(new Event(type))
  }
  const go = (to: number) => {
    if (to < 0 || to >= entries.length) return
    const before = hashOf(current())
    index = to
    fire('popstate')
    if (hashOf(current()) !== before) fire('hashchange')
  }

  const win = {
    get entries() {
      return entries.slice()
    },
    get index() {
      return index
    },
    get states() {
      return states.slice()
    },
    location: {
      get hash() {
        return hashOf(current())
      },
      get search() {
        const entry = current()
        const at = entry.indexOf('#')
        return at < 0 ? entry : entry.slice(0, at)
      },
    },
    history: {
      get length() {
        return entries.length
      },
      get state() {
        return states[index] ?? null
      },
      pushState(state: unknown, _unused: string, url: string) {
        entries.splice(index + 1, entries.length, resolve(current(), url))
        states.splice(index + 1, states.length, clone(state))
        index = entries.length - 1
      },
      // No url: the entry keeps its address, as a browser's does.
      replaceState(state: unknown, _unused: string, url?: string) {
        if (url !== undefined) entries[index] = resolve(current(), url)
        states[index] = clone(state)
      },
      back() {
        queued.push(() => go(index - 1))
      },
    },
    addEventListener(type: string, listener: Listener) {
      const set = listeners.get(type) ?? new Set<Listener>()
      set.add(listener)
      listeners.set(type, set)
    },
    removeEventListener(type: string, listener: Listener) {
      listeners.get(type)?.delete(listener)
    },
    navigate(url: string) {
      const next = resolve(current(), url)
      if (next === current()) return
      const before = hashOf(current())
      entries.splice(index + 1, entries.length, next)
      states.splice(index + 1, states.length, null)
      index = entries.length - 1
      fire('popstate')
      if (hashOf(next) !== before) fire('hashchange')
    },
    back() {
      go(index - 1)
    },
    forward() {
      go(index + 1)
    },
    flush() {
      while (queued.length) queued.shift()?.()
    },
    listenerCount() {
      let n = 0
      for (const set of listeners.values()) n += set.size
      return n
    },
  }
  return win as unknown as FakeWindow
}
