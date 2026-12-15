import { describe, expect, it } from 'vitest'
import { createDataSource } from './source'
import index from './samples/index.sample.json'
import text from './samples/run-text.sample.json'

const TEXT_ID = 'H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300'

type Reply = () => Response | Promise<Response>
interface Call {
  url: string
  init: RequestInit | undefined
}

// A fetch that answers from a table of paths and records every call. A path not in the table is a 404.
function fakeFetch(table: Record<string, Reply | undefined>) {
  const calls: Call[] = []
  const fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init })
    const reply = table[url]
    return reply ? reply() : new Response('Not found', { status: 404 })
  }) as typeof globalThis.fetch
  return { fetch, calls, count: (url: string) => calls.filter((c) => c.url === url).length }
}
const json = (body: unknown) => () => new Response(JSON.stringify(body), { status: 200 })

describe('index()', () => {
  it('reads data/index.json and keeps the generated stamp', async () => {
    const net = fakeFetch({ 'data/index.json': json(index) })
    const site = await createDataSource({ fetch: net.fetch }).index()
    expect(site.generated).toBe(index.generated)
    expect(site.runs.map((r) => r.id)).toContain(TEXT_ID)
  })

  it('fetches the index once, however many ask, at the same time or later', async () => {
    const net = fakeFetch({ 'data/index.json': json(index) })
    const source = createDataSource({ fetch: net.fetch })
    await Promise.all([source.index(), source.index(), source.index()])
    await source.index()
    expect(net.count('data/index.json')).toBe(1)
  })

  it('fails with the path and the HTTP status, as the old viewer words it (common.js:11)', async () => {
    const net = fakeFetch({})
    await expect(createDataSource({ fetch: net.fetch }).index()).rejects.toThrow('data/index.json: HTTP 404')
  })

  it('asks again after a failure', async () => {
    let ok = false
    const net = fakeFetch({
      'data/index.json': () => (ok ? json(index)() : new Response('', { status: 503 })),
    })
    const source = createDataSource({ fetch: net.fetch })
    await expect(source.index()).rejects.toThrow('HTTP 503')
    ok = true
    await expect(source.index()).resolves.toMatchObject({ generated: index.generated })
    expect(net.count('data/index.json')).toBe(2)
  })

  it('fails on a file that is not an index', async () => {
    const net = fakeFetch({ 'data/index.json': json({ generated: 'x' }) })
    await expect(createDataSource({ fetch: net.fetch }).index()).rejects.toThrow('data/index.json')
  })

  it('reads paths relative to base', async () => {
    const net = fakeFetch({ 'site/data/index.json': json(index) })
    await createDataSource({ base: 'site/', fetch: net.fetch }).index()
    expect(net.calls.map((c) => c.url)).toEqual(['site/data/index.json'])
  })
})

describe('run(id)', () => {
  const runPath = `data/runs/${TEXT_ID}.json`

  it('reads data/runs/<id>.json into points and details', async () => {
    const net = fakeFetch({ [runPath]: json(text) })
    const run = await createDataSource({ fetch: net.fetch }).run(TEXT_ID)
    expect(run.points).toHaveLength(8)
    expect(run.details.server_command).toContain('serve')
  })

  it('fetches a run once, however many ask', async () => {
    const net = fakeFetch({ [runPath]: json(text) })
    const source = createDataSource({ fetch: net.fetch })
    await Promise.all([source.run(TEXT_ID), source.run(TEXT_ID)])
    await source.run(TEXT_ID)
    expect(net.count(runPath)).toBe(1)
  })

  it('encodes the id as the old viewer does (common.js:44)', async () => {
    const net = fakeFetch({ 'data/runs/a%2Bb%2Fc.json': json(text) })
    await createDataSource({ fetch: net.fetch }).run('a+b/c')
    expect(net.calls[0]!.url).toBe('data/runs/a%2Bb%2Fc.json')
  })

  it('fails with the run id and the HTTP status (common.js:45), and asks again after', async () => {
    const net = fakeFetch({})
    const source = createDataSource({ fetch: net.fetch })
    await expect(source.run(TEXT_ID)).rejects.toThrow(`${TEXT_ID}: HTTP 404`)
    await expect(source.run(TEXT_ID)).rejects.toThrow('HTTP 404')
    expect(net.count(runPath)).toBe(2)
  })
})

// Slice 7 task 7 (the plan's Codex review, #15): a request that fails before any answer (the network, an aborted
// fetch) rejects with the browser's own words, which name no file. A run file's failure names its run, as an HTTP
// failure does, so Data's toast can say which run's file could not be read; so does a file that is not JSON.
describe('run(id): every failure names the run', () => {
  it('a request that never got an answer: "<id>: <the browser\'s words>", and it is asked for again after', async () => {
    let calls = 0
    const fetch = (async () => {
      calls++
      throw new TypeError('Failed to fetch')
    }) as typeof globalThis.fetch
    const source = createDataSource({ fetch })
    await expect(source.run(TEXT_ID)).rejects.toThrow(`${TEXT_ID}: Failed to fetch`)
    await expect(source.run(TEXT_ID)).rejects.toThrow(`${TEXT_ID}: Failed to fetch`)
    expect(calls).toBe(2)
  })
  it('a file that is not JSON: "<id>: …"', async () => {
    const net = fakeFetch({ [`data/runs/${TEXT_ID}.json`]: () => new Response('{ "cols": [', { status: 200 }) })
    await expect(createDataSource({ fetch: net.fetch }).run(TEXT_ID)).rejects.toThrow(new RegExp(`^${TEXT_ID.replace(/[.]/g, '\\.')}: `))
  })
  it('in a set: the failing run named, whichever way it failed', async () => {
    const fetch = (async (input: RequestInfo | URL) => {
      if (String(input).includes('run-b')) throw new TypeError('Failed to fetch')
      return new Response(JSON.stringify(text), { status: 200 })
    }) as typeof globalThis.fetch
    await expect(createDataSource({ fetch }).runs(['run-a', 'run-b'])).rejects.toThrow('run-b: Failed to fetch')
  })
  it('the HTTP failure keeps its words, written once (common.js:45)', async () => {
    const net = fakeFetch({})
    await expect(createDataSource({ fetch: net.fetch }).run(TEXT_ID)).rejects.toThrow(new Error(`${TEXT_ID}: HTTP 404`))
  })
  // Slice 7 task 9, Codex code review #3: a file whose rows are not lists failed without the run's id (a null row), or
  // was read with empty cells (a number for a row). Both are "not a run file", named.
  it('rows that are not lists: not a run file, named', async () => {
    for (const rows of [[null], [42], ['x']]) {
      const net = fakeFetch({ [`data/runs/${TEXT_ID}.json`]: json({ cols: ['x'], rows }) })
      await expect(createDataSource({ fetch: net.fetch }).run(TEXT_ID)).rejects.toThrow(new Error(`${TEXT_ID}: not a run file`))
    }
  })
  it('not a run file: written once', async () => {
    const net = fakeFetch({ [`data/runs/${TEXT_ID}.json`]: json({ cols: 1 }) })
    await expect(createDataSource({ fetch: net.fetch }).run(TEXT_ID)).rejects.toThrow(new Error(`${TEXT_ID}: not a run file`))
  })
})

describe('featured()', () => {
  it('reads featured.json, asking the server to check it is fresh (common.js:15)', async () => {
    const net = fakeFetch({ 'featured.json': json({ default: ['gpt-oss-120b'] }) })
    await expect(createDataSource({ fetch: net.fetch }).featured()).resolves.toEqual({ default: ['gpt-oss-120b'] })
    expect(net.calls[0]!.init).toEqual({ cache: 'no-cache' })
  })

  it('is {} when the file is missing', async () => {
    const net = fakeFetch({})
    await expect(createDataSource({ fetch: net.fetch }).featured()).resolves.toEqual({})
  })

  it('is {} when the file cannot be read as JSON', async () => {
    const net = fakeFetch({ 'featured.json': () => new Response('{ "default": [', { status: 200 }) })
    await expect(createDataSource({ fetch: net.fetch }).featured()).resolves.toEqual({})
  })

  it('is {} when the request itself fails', async () => {
    const fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as typeof globalThis.fetch
    await expect(createDataSource({ fetch }).featured()).resolves.toEqual({})
  })

  it('is {} when the file holds something other than an object', async () => {
    for (const body of [null, ['gpt-oss-120b'], 'gpt-oss-120b']) {
      const net = fakeFetch({ 'featured.json': json(body) })
      await expect(createDataSource({ fetch: net.fetch }).featured()).resolves.toEqual({})
    }
  })

  it('is {} when a value is not a list of model names (Codex review, 11 Dec)', async () => {
    for (const body of [{ default: 'model-a' }, { default: ['model-a', 3] }, { default: ['model-a'], '2026.4.0': {} }]) {
      const net = fakeFetch({ 'featured.json': json(body) })
      await expect(createDataSource({ fetch: net.fetch }).featured()).resolves.toEqual({})
    }
  })

  it('is fetched once', async () => {
    const net = fakeFetch({ 'featured.json': json({ default: [] }) })
    const source = createDataSource({ fetch: net.fetch })
    await Promise.all([source.featured(), source.featured()])
    expect(net.count('featured.json')).toBe(1)
  })
})

// Codex 22: Explorer reads its run files as one set. Equal ids must give the same promise, so the hooks, which read
// a load's state by its promise, never show a fresh "loading" for files already in.
describe('runs(ids)', () => {
  const A = 'run-a'
  const B = 'run-b'
  const C = 'run-c'
  const path = (id: string) => `data/runs/${id}.json`
  const files = { [path(A)]: json(text), [path(B)]: json(text), [path(C)]: json(text) }

  it('reads every file, keyed by id', async () => {
    const net = fakeFetch(files)
    const runs = await createDataSource({ fetch: net.fetch }).runs([A, B])
    expect([...runs.keys()].sort()).toEqual([A, B])
    expect(runs.get(A)?.points.length).toBe(text.rows.length)
  })

  it('gives the same promise for the same ids, in any order and with repeats, while it is pending and after', async () => {
    const source = createDataSource({ fetch: fakeFetch(files).fetch })
    const first = source.runs([A, B])
    expect(source.runs([B, A])).toBe(first)
    expect(source.runs([A, B, A])).toBe(first)
    await first
    expect(source.runs([A, B])).toBe(first)
    expect(source.runs([A, C])).not.toBe(first)
  })

  it('fetches each file once across sets that share it', async () => {
    const net = fakeFetch(files)
    const source = createDataSource({ fetch: net.fetch })
    await Promise.all([source.runs([A, B]), source.runs([B, C]), source.runs([A])])
    await source.runs([C, A])
    for (const id of [A, B, C]) expect(net.count(path(id))).toBe(1)
  })

  it('is an empty map, at once, for no ids', async () => {
    const net = fakeFetch({})
    const source = createDataSource({ fetch: net.fetch })
    expect(source.runs([])).toBe(source.runs([]))
    expect((await source.runs([])).size).toBe(0)
    expect(net.calls).toEqual([])
  })

  it('fails when any file fails, with that file\'s message, and a later ask retries only that file', async () => {
    let bOk = false
    const net = fakeFetch({ ...files, [path(B)]: () => (bOk ? json(text)() : new Response('', { status: 503 })) })
    const source = createDataSource({ fetch: net.fetch })
    const failed = source.runs([A, B])
    await expect(failed).rejects.toThrow(`${B}: HTTP 503`)
    bOk = true
    const again = source.runs([A, B])
    expect(again).not.toBe(failed)
    expect((await again).size).toBe(2)
    expect(net.count(path(A))).toBe(1)
    expect(net.count(path(B))).toBe(2)
  })

  it('a late answer for one set settles only that set\'s promise', async () => {
    let release: () => void = () => undefined
    const held = new Promise<void>((done) => (release = done))
    const net = fakeFetch({ ...files, [path(A)]: async () => (await held, json(text)()) })
    const source = createDataSource({ fetch: net.fetch })
    const early = source.runs([A])
    const later = source.runs([B])
    const settled: string[] = []
    void early.then(() => settled.push('A'))
    await later.then(() => settled.push('B'))
    expect(settled).toEqual(['B'])
    release()
    await early
    expect(settled).toEqual(['B', 'A'])
    expect(source.runs([B])).toBe(later)
  })
})
