import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { keptRuns, type KeptRuns } from './kept-runs'
import { findRun, runState, type RunLoadable } from './run-state'
import { useRoute } from '../settings'
import type { DataSource } from './source'
import type { Featured, Loadable, LoadedRun, SiteIndex } from './types'

const SourceContext = createContext<DataSource | null>(null)

export function DataProvider({ source, children }: { source: DataSource; children: ReactNode }): React.JSX.Element {
  return <SourceContext value={source}>{children}</SourceContext>
}

function useSource(): DataSource {
  const source = useContext(SourceContext)
  if (!source) throw new Error('The data hooks need a DataProvider above them.')
  return source
}

const LOADING: Loadable<never> = { state: 'loading' }
const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

// How each promise the hooks were given ended, so a load that is already in shows at once, with no loading flash.
const settled = new WeakMap<Promise<unknown>, Loadable<unknown>>()
function track<T>(promise: Promise<T>): Promise<unknown> {
  if (!settled.has(promise)) {
    settled.set(promise, LOADING)
    return promise.then(
      (value) => settled.set(promise, { state: 'ready', value }),
      (e: unknown) => settled.set(promise, { state: 'failed', message: messageOf(e) }),
    )
  }
  return promise.then(
    () => undefined,
    () => undefined,
  )
}

// The state of one promise. The state is read by promise, so a late answer to an earlier promise (an earlier run)
// can never stand in for the current one, as the old viewer's render ticket ensures (common.js:318-325).
function useSettled<T>(promise: Promise<T> | null): Loadable<T> | null {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  useEffect(() => {
    if (!promise) return
    let live = true
    void track(promise).then(() => {
      if (live) redraw()
    })
    return () => {
      live = false
    }
  }, [promise])
  if (!promise) return null
  return (settled.get(promise) as Loadable<T> | undefined) ?? LOADING
}

// data/index.json. The source fetches it once per visit and forgets a failed load; the memo asks it again when the
// address changes, so a failure is shown, not asked for on every draw, and the next page or pick tries once more,
// as the old viewer's loadIndex did on each render (common.js:8-17). A kept load is the same promise, so nothing
// reloads (Codex review, 11 Dec).
export function useIndex(): Loadable<SiteIndex> {
  const source = useSource()
  const route = useRoute()
  const promise = useMemo(() => (void route, source.index()), [source, route])
  return useSettled(promise) ?? LOADING
}

// The run an id names, with its points and details; ready null when the site has no such run. A failed run file is
// asked for again on the next address, as the index is.
export function useRun(id: string | undefined): RunLoadable {
  const source = useSource()
  const route = useRoute()
  const index = useIndex()
  const run = index.state === 'ready' ? findRun(index.value, id) : undefined
  const promise = useMemo(() => (void route, run ? source.run(run.id) : null), [source, run, route])
  return runState(index, id, useSettled(promise))
}

// featured.json; {} when it is missing or cannot be read, so it never fails.
export function useFeatured(): Loadable<Featured> {
  const source = useSource()
  const promise = useMemo(() => source.featured(), [source])
  return useSettled(promise) ?? LOADING
}

// The run files of a set of ids, each fetched once per visit; failed when any one fails. The source gives one promise
// per set while it is pending or kept, so a new address that keeps the same ids shows them at once (Codex 22), and a
// late answer for an earlier set never stands for the current one (the state is read by promise). A failed file is
// asked for again on the next address, as the index is.
export function useRuns(ids: readonly string[]): Loadable<ReadonlyMap<string, LoadedRun>> {
  const source = useSource()
  const route = useRoute()
  const key = [...new Set(ids)].sort().join('\n')
  const promise = useMemo(() => (void route, source.runs(key === '' ? [] : key.split('\n'))), [source, key, route])
  return useSettled(promise) ?? LOADING
}

// A function that loads a set of run files when the reader asks (Data's download tiles, slice 7 D120, D122), not when
// the page draws: the source's runs(ids), so each file is fetched once per visit and shared with every other hook, a
// failed set rejects with the failing file's message, and the next call asks only for the files still missing. The
// map is keyed by id; its order is not the runs' order, so a caller walks its own list of runs. The promise is the
// caller's to keep: nothing here is drawn or cancelled when the page changes or goes.
export function useLoadRuns(): (ids: readonly string[]) => Promise<ReadonlyMap<string, LoadedRun>> {
  const source = useSource()
  return useCallback((ids: readonly string[]) => source.runs(ids), [source])
}

// useRuns, but while a new set loads, the files of the set shown before that it keeps stay shown (keptRuns), when
// `keep` says so: in Pick runs…, a tick keeps the curves already drawn on screen while the new file loads (slice 3
// task 7). The last set that came in is remembered once it is on screen.
export function useRunsKeeping(ids: readonly string[], keep: boolean): KeptRuns {
  const now = useRuns(ids)
  const last = useRef<ReadonlyMap<string, LoadedRun> | undefined>(undefined)
  useEffect(() => {
    if (now.state === 'ready') last.current = now.value
  }, [now])
  return keep ? keptRuns(now, last.current, ids) : { runs: now, refreshing: false }
}
