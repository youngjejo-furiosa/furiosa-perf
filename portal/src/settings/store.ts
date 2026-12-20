import { hashCodec, type AddressCodec } from './codec'
import { addressPageAfter, addressPageOf, readOldLink } from './old-links'
import type { Address, HistoryMode, PageId, Patch, RawSettings, Route } from './types'

// The route a page reads: what is shown, plus the page name the address keeps for later writes. They differ for
// "#embed" (shows Explorer, keeps writing "#embed") and an unknown page (shows Summary, writes "#summary"), as in the
// old router (common.js:301, 314; embed.js:170). The shell marks the current link by addressPage.
export interface CurrentRoute extends Route {
  readonly addressPage: string
}

export interface SettingsStore {
  getRoute(): CurrentRoute
  subscribe(listener: () => void): () => void
  /**
   * Change settings of the current page. The default replaces the address, so Back leaves the page in one step. On
   * an old #embed address, a change naming the task writes #explorer instead (old-links.ts addressPageAfter).
   */
  set(patch: Patch, options?: SetOptions): void
  /**
   * Leave the current entry. When the store pushed it with this mark, go back to the entry before, as Back does, so
   * no spare step is left and Forward brings it back; otherwise apply `otherwise` with a replace. Once per entry: a
   * repeat before that Back lands, or on the entry it reached, does nothing (Codex 17: the kit can report one close
   * twice).
   *
   * `keep` is what both routes end on (slice 3 task 9: closing the drawer keeps the batch last stepped to): written
   * with a replace on the entry the Back reached, once it lands, so the reader is told once, with it already written;
   * or with `otherwise`, in the same replace. The entry the Back reached keeps its own history state.
   */
  leave(mark: string, otherwise: Patch, keep?: Patch): void
  /** The current address with a patch applied: a link that keeps the page as it is. Writes nothing. */
  hrefWith(patch: Patch): string
  /** An address for a link to a page, with the carried keys of the current address added. */
  hrefFor(page: PageId, settings?: Patch): string
  /** Go to a page as following a link to hrefFor(page) does: a new entry, so Back returns. Nothing if already there. */
  open(page: PageId): void
  /**
   * The current history entry's identity (feedback round 1, F8; Codex #9): kept in the entry's history state beside
   * the mark, given the first time it is asked for on an entry, with a replace of the same address that tells nobody.
   * Two entries with the same address have two ids, and a reload finds the same one. The shell keys each region's
   * remembered scroll by it.
   */
  entry(): string
}

export interface SetOptions {
  history?: HistoryMode
  /**
   * Written into the pushed entry's history state, so leave() can tell later that the store made the entry. A
   * replace marks nothing: it keeps whatever state the entry has, mark included.
   */
  mark?: string
}

export type StoreWindow = Pick<Window, 'location' | 'history' | 'addEventListener' | 'removeEventListener'>

export interface StoreOptions {
  codec?: AddressCodec
  /** Keys that follow the reader from page to page. Default: server power, the keys starting "kw_". */
  carried?: (key: string) => boolean
  translate?: (page: string, settings: Record<string, string>) => Route
  window?: StoreWindow
}

const isServerPower = (key: string) => key.startsWith('kw_')
// The store's part of an entry's history state.
const markOf = (state: unknown): string | undefined =>
  state !== null && typeof state === 'object' && typeof (state as { mark?: unknown }).mark === 'string'
    ? (state as { mark: string }).mark
    : undefined
const entryOf = (state: unknown): string | undefined =>
  state !== null && typeof state === 'object' && typeof (state as { entry?: unknown }).entry === 'string'
    ? (state as { entry: string }).entry
    : undefined
// Ids unique within a session's history: a reload starts the counter again, but not the clock.
let entries = 0
const newEntryId = () => `${Date.now().toString(36)}.${(entries++).toString(36)}`
const EVENTS = ['popstate', 'hashchange'] as const

function applyPatch(settings: RawSettings, patch: Patch): Record<string, string> {
  const next: Record<string, string> = { ...settings }
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined) delete next[key]
    else next[key] = String(value)
  }
  return next
}

// Pages never touch location or history; this store does, through one codec.
export function createSettingsStore(options: StoreOptions = {}): SettingsStore {
  const codec = options.codec ?? hashCodec
  const carried = options.carried ?? isServerPower
  const translate = options.translate ?? readOldLink
  const win = options.window ?? window
  const listeners = new Set<() => void>()

  let address: Address = { page: '', settings: {} }
  let route: CurrentRoute
  let seen = ''
  // The entry id the store last saw with `seen` (feedback round 1 task 13, Codex code review #2): two neighbouring
  // entries can hold the same address (the Data tab, then the Model tab, which replaces), and a step between them is a
  // change of entry even though the address is the same.
  let seenEntry: string | undefined
  const markSeen = () => {
    seen = where()
    seenEntry = entryOf(win.history.state)
  }
  // A Back that leave() asked for: the address it left from, and, once it has landed, the address it reached. While
  // either is current, leave() does nothing more. A replace written before the Back lands moves `from` with it; once it
  // has landed, any write by the store, or any other move, forgets it.
  let leaving: { from: string; to?: string; keep?: Patch } | undefined

  const where = () => win.location.search + win.location.hash
  const show = () => {
    route = { ...translate(address.page, { ...address.settings }), addressPage: address.page }
  }

  // Read the address. Carried keys of the previous address that the new one lacks are added to it with a replace;
  // a value the new address names wins (common.js:297-308).
  const read = (previous: RawSettings) => {
    const raw = codec.read({ hash: win.location.hash, search: win.location.search })
    const settings = { ...raw.settings }
    let added = false
    for (const [key, value] of Object.entries(previous)) {
      if (carried(key) && !Object.hasOwn(settings, key)) {
        settings[key] = value
        added = true
      }
    }
    address = { page: addressPageOf(raw.page), settings }
    // Every replace keeps the entry's history state, its mark included.
    if (added) win.history.replaceState(win.history.state, '', codec.write(address))
    markSeen()
    show()
  }

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }
  // popstate and hashchange both arrive for one step of Back; the second finds nothing new. A step to another entry with
  // the same address is new all the same.
  const sync = () => {
    if (where() === seen && entryOf(win.history.state) === seenEntry) return false
    read(address.settings)
    if (leaving?.to === undefined && leaving !== undefined) {
      // The Back leave() asked for has landed: write what it keeps on the entry reached, before anyone is told.
      if (leaving.keep !== undefined) {
        const url = codec.write(next(leaving.keep))
        if (url !== codec.write(address)) {
          address = next(leaving.keep)
          win.history.replaceState(win.history.state, '', url)
          markSeen()
          show()
        }
      }
      leaving = { from: leaving.from, to: seen }
    } else leaving = undefined
    return true
  }
  const onAddressChange = () => {
    if (sync()) notify()
  }

  read({})

  function hrefFor(page: PageId, settings: Patch = {}): string {
    const kept = Object.fromEntries(Object.entries(address.settings).filter(([key]) => carried(key)))
    return codec.write({ page, settings: applyPatch(kept, settings) })
  }

  const next = (patch: Patch): Address => ({
    page: addressPageAfter(address.page, patch),
    settings: applyPatch(address.settings, patch),
  })

  function set(patch: Patch, { history = 'replace', mark }: SetOptions = {}): void {
    const before = codec.write(address)
    const after = next(patch)
    const url = codec.write(after)
    if (url === before) return
    address = after
    if (history === 'push') win.history.pushState(mark === undefined ? null : { mark }, '', url)
    else win.history.replaceState(win.history.state, '', url)
    markSeen()
    leaving = leaving !== undefined && leaving.to === undefined && history !== 'push' ? { ...leaving, from: seen } : undefined
    show()
    notify()
  }

  return {
    getRoute: () => route,

    subscribe(listener) {
      if (listeners.size === 0) {
        for (const type of EVENTS) win.addEventListener(type, onAddressChange)
        // The address may have moved while nobody listened.
        sync()
      }
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) for (const type of EVENTS) win.removeEventListener(type, onAddressChange)
      }
    },

    set,

    leave(mark, otherwise, keep) {
      if (leaving !== undefined && where() === (leaving.to ?? leaving.from)) return
      leaving = undefined
      if (markOf(win.history.state) === mark) {
        leaving = { from: where(), ...(keep === undefined ? {} : { keep }) }
        win.history.back()
        return
      }
      set({ ...otherwise, ...keep }, { history: 'replace' })
    },

    hrefWith: (patch) => codec.write(next(patch)),

    hrefFor,

    entry() {
      const state: unknown = win.history.state
      const known = entryOf(state)
      if (known !== undefined) return known
      const id = newEntryId()
      const base = state !== null && typeof state === 'object' ? (state as Record<string, unknown>) : {}
      // No address given: the entry keeps its address exactly as it is written, encoding and all (arrival writes nothing).
      win.history.replaceState({ ...base, entry: id }, '')
      // Giving the id is no move: the entry the store last saw is this one, with its id now.
      if (where() === seen) seenEntry = id
      return id
    },

    open(page) {
      const url = hrefFor(page)
      if (url === codec.write(address)) return
      win.history.pushState(null, '', url)
      leaving = undefined
      read(address.settings)
      notify()
    },
  }
}
