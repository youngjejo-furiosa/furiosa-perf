import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DataProvider, useLoadRuns } from './react'
import text from './samples/run-text.sample.json'
import { createDataSource, type DataSource } from './source'

// useLoadRuns (slice 7 D122): a page loads a set of run files when the reader asks (Data's download tiles), not when it
// draws, through the same source as every other hook, so a file already in for this visit is not fetched again.

const A = 'run-a'
const B = 'run-b'
const path = (id: string) => `data/runs/${id}.json`

function fakeFetch(fail: Set<string>) {
  const calls: string[] = []
  const fetch = (async (input: RequestInfo | URL) => {
    const url = String(input)
    calls.push(url)
    if ([...fail].some((id) => url === path(id))) return new Response('', { status: 503 })
    return new Response(JSON.stringify(text), { status: 200 })
  }) as typeof globalThis.fetch
  return { fetch, calls }
}

// The function the hook gives, taken from one draw of a page under the provider.
function loaderOf(source: DataSource) {
  let load: ReturnType<typeof useLoadRuns> | undefined
  function Page() {
    load = useLoadRuns()
    return <p>drawn</p>
  }
  expect(
    renderToStaticMarkup(
      <DataProvider source={source}>
        <Page />
      </DataProvider>,
    ),
  ).toBe('<p>drawn</p>')
  return load as ReturnType<typeof useLoadRuns>
}

describe('useLoadRuns', () => {
  it('drawing asks for no file', () => {
    const net = fakeFetch(new Set())
    loaderOf(createDataSource({ fetch: net.fetch }))
    expect(net.calls).toEqual([])
  })
  it('a call loads the files of the ids given, keyed by id', async () => {
    const net = fakeFetch(new Set())
    const load = loaderOf(createDataSource({ fetch: net.fetch }))
    const runs = await load([B, A])
    expect([...runs.keys()].sort()).toEqual([A, B])
    expect(runs.get(A)?.points.length).toBe(text.rows.length)
    expect(net.calls.sort()).toEqual([path(A), path(B)])
  })
  it('through the source\'s cache for the visit: a file already in is not fetched again', async () => {
    const net = fakeFetch(new Set())
    const source = createDataSource({ fetch: net.fetch })
    await source.run(A)
    const load = loaderOf(source)
    await load([A])
    await load([A, B])
    expect(net.calls.sort()).toEqual([path(A), path(B)])
  })
  it('fails with the source\'s message when a file fails; the next call asks only for what is missing', async () => {
    const fail = new Set([B])
    const net = fakeFetch(fail)
    const load = loaderOf(createDataSource({ fetch: net.fetch }))
    await expect(load([A, B])).rejects.toThrow(`${B}: HTTP 503`)
    fail.clear()
    expect((await load([A, B])).size).toBe(2)
    expect(net.calls.filter((c) => c === path(A))).toHaveLength(1)
    expect(net.calls.filter((c) => c === path(B))).toHaveLength(2)
  })
  it('needs a DataProvider, as the other hooks do', () => {
    function Page() {
      useLoadRuns()
      return null
    }
    expect(() => renderToStaticMarkup(<Page />)).toThrow('The data hooks need a DataProvider above them.')
  })
})
