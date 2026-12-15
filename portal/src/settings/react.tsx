import { createContext, useCallback, useContext, useSyncExternalStore, type ReactNode } from 'react'
import type { Param } from './params'
import type { CurrentRoute, SetOptions, SettingsStore } from './store'
import type { HistoryMode, PageId, Patch } from './types'

const StoreContext = createContext<SettingsStore | null>(null)

export function SettingsProvider({ store, children }: { store: SettingsStore; children: ReactNode }): React.JSX.Element {
  return <StoreContext value={store}>{children}</StoreContext>
}

function useStore(): SettingsStore {
  const store = useContext(StoreContext)
  if (!store) throw new Error('The settings hooks need a SettingsProvider above them.')
  return store
}

export function useRoute(): CurrentRoute {
  const store = useStore()
  return useSyncExternalStore(store.subscribe, store.getRoute, store.getRoute)
}

// The route as the store holds it when the function is called: for an event handler that must act on the address of
// the moment (Data's "Download CSV" after a search committed by leaving its field; slice 7 task 5), not the one drawn.
export function useRouteNow(): () => CurrentRoute {
  return useStore().getRoute
}

// One setting of the current page, read through its Param. Setting undefined removes the key from the address.
export function useSetting<T>(
  key: string,
  param: Param<T>,
  options?: { history?: HistoryMode },
): [T | undefined, (value: T | undefined) => void] {
  const store = useStore()
  const { settings } = useRoute()
  const value = param.read(Object.hasOwn(settings, key) ? settings[key] : undefined)
  const history = options?.history
  const setValue = useCallback(
    (next: T | undefined) => store.set({ [key]: next === undefined ? null : param.write(next) }, { history }),
    [store, key, param, history],
  )
  return [value, setValue]
}

// Several settings of the current page changed in one step (one address, one history entry at most). A push can carry
// a mark, for useLeave to find (SettingsStore.set).
export function useSetSettings(): (patch: Patch, options?: SetOptions) => void {
  const store = useStore()
  return useCallback((patch: Patch, options?: SetOptions) => store.set(patch, options), [store])
}

// Links follow the route, so a component using this redraws when the carried keys change.
export function useHrefFor(): SettingsStore['hrefFor'] {
  const store = useStore()
  useRoute()
  return store.hrefFor
}

// The current address with a patch applied (SettingsStore.hrefWith): follows the route, as useHrefFor does.
export function useHrefWith(): SettingsStore['hrefWith'] {
  const store = useStore()
  useRoute()
  return store.hrefWith
}

// Leave an entry pushed with a mark as Back does, else replace (SettingsStore.leave).
export function useLeave(): SettingsStore['leave'] {
  return useStore().leave
}

// Go to a page as a link to it would (SettingsStore.open): a new history entry, carried keys kept.
export function useOpenPage(): (page: PageId) => void {
  return useStore().open
}

// The current history entry's id and the store's change notice (SettingsStore.entry, subscribe): for the shell's
// region memory (feedback round 1, F8), which keys each region's scroll by the entry and watches it change. null with no
// SettingsProvider (a part drawn on its own, as in a test): a region there remembers nothing.
export function useHistoryEntry(): Pick<SettingsStore, 'entry' | 'subscribe'> | null {
  const store = useContext(StoreContext)
  return store === null ? null : { entry: store.entry, subscribe: store.subscribe }
}
