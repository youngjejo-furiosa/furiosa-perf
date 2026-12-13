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
  set(patch: Patch, options?: { history?: HistoryMode }): void
  /** An address for a link to a page, with the carried keys of the current address added. */
  hrefFor(page: PageId, settings?: Patch): string
  /** Go to a page as following a link to hrefFor(page) does: a new entry, so Back returns. Nothing if already there. */
  open(page: PageId): void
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
    if (added) win.history.replaceState(null, '', codec.write(address))
    seen = where()
    show()
  }

  const notify = () => {
    for (const listener of [...listeners]) listener()
  }
  // popstate and hashchange both arrive for one step of Back; the second finds nothing new.
  const sync = () => {
    if (where() === seen) return false
    read(address.settings)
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

    set(patch, { history = 'replace' } = {}) {
      const before = codec.write(address)
      const next: Address = { page: addressPageAfter(address.page, patch), settings: applyPatch(address.settings, patch) }
      const url = codec.write(next)
      if (url === before) return
      address = next
      if (history === 'push') win.history.pushState(null, '', url)
      else win.history.replaceState(null, '', url)
      seen = where()
      show()
      notify()
    },

    hrefFor,

    open(page) {
      const url = hrefFor(page)
      if (url === codec.write(address)) return
      win.history.pushState(null, '', url)
      read(address.settings)
      notify()
    },
  }
}
