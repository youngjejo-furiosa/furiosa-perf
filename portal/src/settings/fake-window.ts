// For tests only: a window with a session history of same-document hash entries, enough for the settings store.
// It follows the browser on the points the store relies on: pushState and replaceState fire no event; a navigation to
// another hash (a link, an address typed by hand) adds an entry and fires popstate, then hashchange; Back and Forward
// fire popstate, and hashchange when the hash differs.

import type { StoreWindow } from './store'

type Listener = (event: Event) => void

export interface FakeWindow extends StoreWindow {
  /** The entries of the session history, as "#hash" or "?search#hash" text, and the current one. */
  readonly entries: readonly string[]
  readonly index: number
  /** Follow a link or an address typed by hand. */
  navigate(url: string): void
  back(): void
  forward(): void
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
  let index = 0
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
      state: null,
      pushState(_state: unknown, _unused: string, url: string) {
        entries.splice(index + 1, entries.length, resolve(current(), url))
        index = entries.length - 1
      },
      replaceState(_state: unknown, _unused: string, url: string) {
        entries[index] = resolve(current(), url)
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
    listenerCount() {
      let n = 0
      for (const set of listeners.values()) n += set.size
      return n
    },
  }
  return win as unknown as FakeWindow
}
