import { decodeRunFile } from './point'
import type { Featured, LoadedRun, RunFile, SiteIndex } from './types'

export interface DataSource {
  /** data/index.json, fetched once. */
  index(): Promise<SiteIndex>
  /** featured.json, fetched once; {} when it is missing or cannot be read. */
  featured(): Promise<Featured>
  /** data/runs/<id>.json, fetched once per id. */
  run(id: string): Promise<LoadedRun>
}

export interface DataSourceOptions {
  /** Where the site's files are, relative to the page. Default '': next to it, as the old viewer reads them. */
  base?: string
  fetch?: typeof globalThis.fetch
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

// Loads the site's data by paths relative to the page, as the old viewer does (common.js:8-17, 42-50). A load in
// flight is shared, a loaded file is kept for the visit, and a failed one is asked for again next time.
export function createDataSource(options: DataSourceOptions = {}): DataSource {
  const base = options.base ?? ''
  const get = options.fetch ?? ((input, init) => globalThis.fetch(input, init))

  // Keep a promise while it is pending or kept; forget it when it fails, so the next ask fetches again.
  function once<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
    let promise = cache.get(key)
    if (!promise) {
      promise = load()
      cache.set(key, promise)
      promise.catch(() => {
        if (cache.get(key) === promise) cache.delete(key)
      })
    }
    return promise
  }
  const indexes = new Map<string, Promise<SiteIndex>>()
  const runs = new Map<string, Promise<LoadedRun>>()
  const featureds = new Map<string, Promise<Featured>>()

  return {
    index: () =>
      once(indexes, '', async () => {
        const path = 'data/index.json'
        const r = await get(base + path)
        if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`)
        const body: unknown = await r.json()
        if (!isObject(body) || !Array.isArray(body['runs'])) throw new Error(`${path}: no list of runs`)
        return body as unknown as SiteIndex
      }),

    run: (id) =>
      once(runs, id, async () => {
        const r = await get(`${base}data/runs/${encodeURIComponent(id)}.json`)
        if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`)
        const body: unknown = await r.json()
        if (!isObject(body) || !Array.isArray(body['cols']) || !Array.isArray(body['rows'])) {
          throw new Error(`${id}: not a run file`)
        }
        return decodeRunFile(body as unknown as RunFile)
      }),

    // { "default": [model, …], "<RNGD version>": [model, …] }. Optional: without it every list shows all models.
    featured: () =>
      once(featureds, '', async () => {
        try {
          const r = await get(`${base}featured.json`, { cache: 'no-cache' })
          const body: unknown = r.ok ? await r.json() : {}
          // A file that is not { name: [model, …], … } throughout cannot be read, so it falls back as a missing one.
          const lists = (v: unknown) => Array.isArray(v) && v.every((m) => typeof m === 'string')
          return isObject(body) && Object.values(body).every(lists) ? (body as Featured) : {}
        } catch {
          return {}
        }
      }),
  }
}
