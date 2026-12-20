// Data's sorting (feedback round 1 task 11; F22, F23; the round plan's Codex review, #21, #22, #23): the three keys in
// the address, what a choice and a head press write, and each order on made-up runs whose expected ids are written out
// by hand here (not computed by the rule under test), ties and missing values included; then the reference links: with
// no key every order is the old page's, and no sort value changes a file.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, RunFile } from '../../data/types'
import { asRun, idsOf, isSameAddressPair, LINKS, pairOf, REFERENCE_FILES, RUNS, settingsOf } from './data.testing'
import { runsFile, tileFile } from './csv'
import { filterPatch, filterRuns, readData, readTab, resolveData, sortRuns, tabPatch } from './filters'
import { modelTiles, platformTiles, runRows } from './page'
import {
  ariaSort, firstDescending, nextRunSort, readSorts, RUN_SORT_COLUMNS, runSortPatch, runSortText, sortRows, sortTiles, TILE_SORTS, tileSortPatch,
  type RunColumn, type RunSort, type TileSort,
} from './sort'

const run = (id: string, r: Partial<RunSummary> = {}) => asRun({ id, ...r })
const keysOf = (ts: readonly { key: string }[]) => ts.map((t) => t.key)
/** Deeply frozen, so a rule that sorts or edits what it is given throws (Codex #21). */
function frozen<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x)
    for (const v of Object.values(x as object)) frozen(v)
  }
  return x
}

// ---- the address (F22; Codex #22) ---------------------------------------------------------------------------------
describe('readSorts: the three keys, each on its own; no key is the default', () => {
  it('no key: each tab in its default order, no head sorted', () => {
    expect(readSorts({})).toEqual({ platform: 'default', model: 'default', run: undefined })
  })
  it('psort and msort read runs, points and newest; anything else (empty, other case, the default\'s own name) is the default', () => {
    for (const v of ['runs', 'points', 'newest'] as const) {
      expect(readSorts({ psort: v }).platform).toBe(v)
      expect(readSorts({ msort: v }).model).toBe(v)
    }
    for (const v of ['', 'default', 'hardware', 'name', 'Runs', 'POINTS', ' newest', 'newest ', '-runs', 'foo']) {
      expect(readSorts({ psort: v }).platform).toBe('default')
      expect(readSorts({ msort: v }).model).toBe('default')
    }
  })
  it('each key is read alone: psort never sorts the models, msort never the platforms', () => {
    expect(readSorts({ psort: 'runs' })).toEqual({ platform: 'runs', model: 'default', run: undefined })
    expect(readSorts({ msort: 'newest' })).toEqual({ platform: 'default', model: 'newest', run: undefined })
  })
  it('rsort: a column, "-" before it for descending; anything else is the default', () => {
    expect(readSorts({ rsort: 'points' }).run).toEqual({ column: 'points', descending: false })
    expect(readSorts({ rsort: '-points' }).run).toEqual({ column: 'points', descending: true })
    expect(readSorts({ rsort: 'model' }).run).toEqual({ column: 'model', descending: false })
    expect(readSorts({ rsort: '-measured' }).run).toEqual({ column: 'measured', descending: true })
    for (const v of ['', '-', '--points', '+points', 'Points', ' points', 'points ', 'flags', '-flags', 'server flags', 'id', 'date', 'foo']) expect(readSorts({ rsort: v }).run).toBeUndefined()
  })
  it('the nine sortable columns, in the table\'s order; Server flags and the links are not', () => {
    expect(RUN_SORT_COLUMNS).toEqual(['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', 'variant'])
  })
  it('the filters and the tab read nothing of the sort keys, and the sorts nothing of theirs', () => {
    const s = settingsOf('#data?psort=runs&msort=points&rsort=-points&kind=baseline&by=run')
    expect(readData(s)).toEqual({ kind: 'baseline', dtask: '', hw: '', q: '' })
    expect(readTab(s)).toBe('run')
    expect(readSorts(settingsOf('#data?kind=points&by=runs&q=-points&sort=runs&foo=newest'))).toEqual({ platform: 'default', model: 'default', run: undefined })
  })
  it('every reference link holds none of the three keys, so each opens in the default orders (old links keep their meaning)', () => {
    for (const link of LINKS) {
      const s = settingsOf(link.new)
      for (const k of ['psort', 'msort', 'rsort']) expect(Object.hasOwn(s, k)).toBe(false)
      expect(readSorts(s)).toEqual({ platform: 'default', model: 'default', run: undefined })
    }
  })
})

describe('tileSortPatch: what the Sort by select writes', () => {
  it('writes its own key with the value; the default removes the key', () => {
    expect(tileSortPatch('platform', 'runs', 'default')).toEqual({ psort: 'runs' })
    expect(tileSortPatch('model', 'newest', 'points')).toEqual({ msort: 'newest' })
    expect(tileSortPatch('platform', 'default', 'points')).toEqual({ psort: null })
    expect(tileSortPatch('model', 'default', 'runs')).toEqual({ msort: null })
  })
  it('the order already shown writes nothing, so an unknown value stays until another is chosen', () => {
    for (const s of TILE_SORTS) {
      expect(tileSortPatch('platform', s, s)).toBeUndefined()
      expect(tileSortPatch('model', s, s)).toBeUndefined()
    }
  })
  it('four choices, the default first', () => {
    expect(TILE_SORTS).toEqual(['default', 'runs', 'points', 'newest'])
  })
})

describe('the heads: three presses, then the default (F22)', () => {
  it('text: A to Z, then Z to A, then the default; numbers and dates: largest first, then smallest, then the default', () => {
    const text: RunColumn[] = ['kind', 'task', 'model', 'hardware', 'backend', 'variant']
    const big: RunColumn[] = ['measured', 'points', 'failed']
    for (const c of text) {
      expect(firstDescending(c)).toBe(false)
      const one = nextRunSort(undefined, c)
      expect(one).toEqual({ column: c, descending: false })
      const two = nextRunSort(one, c)
      expect(two).toEqual({ column: c, descending: true })
      expect(nextRunSort(two, c)).toBeUndefined()
    }
    for (const c of big) {
      expect(firstDescending(c)).toBe(true)
      const one = nextRunSort(undefined, c)
      expect(one).toEqual({ column: c, descending: true })
      const two = nextRunSort(one, c)
      expect(two).toEqual({ column: c, descending: false })
      expect(nextRunSort(two, c)).toBeUndefined()
    }
  })
  it('a press on another head starts that head at its first press', () => {
    expect(nextRunSort({ column: 'points', descending: false }, 'model')).toEqual({ column: 'model', descending: false })
    expect(nextRunSort({ column: 'model', descending: true }, 'failed')).toEqual({ column: 'failed', descending: true })
  })
  it('the address: the column, "-" for descending; the default removes the key', () => {
    expect(runSortText({ column: 'points', descending: true })).toBe('-points')
    expect(runSortText({ column: 'points', descending: false })).toBe('points')
    expect(runSortText(undefined)).toBeNull()
    expect(runSortPatch({ column: 'model', descending: false })).toEqual({ rsort: 'model' })
    expect(runSortPatch(undefined)).toEqual({ rsort: null })
    for (const c of RUN_SORT_COLUMNS) for (const d of [false, true]) expect(readSorts({ rsort: runSortText({ column: c, descending: d }) as string }).run).toEqual({ column: c, descending: d })
  })
  it('aria-sort: on the sorted head only, its direction; none on the others or at the default', () => {
    expect(ariaSort({ column: 'points', descending: true }, 'points')).toBe('descending')
    expect(ariaSort({ column: 'points', descending: false }, 'points')).toBe('ascending')
    expect(ariaSort({ column: 'points', descending: true }, 'failed')).toBeUndefined()
    expect(ariaSort(undefined, 'points')).toBeUndefined()
  })
})

// ---- the tiles (F22): made-up runs, the expected keys written out by hand ------------------------------------------
describe('sortTiles: each order, ties in the default order, on made-up runs', () => {
  const R4 = 'RNGD|furiosa-llm|2026.4.0'
  const R3 = 'RNGD|furiosa-llm|2026.3.0'
  const H1 = 'H100-80GB-HBM3|vllm|0.12.0'
  const H2 = 'H200|vllm|0.12.0'
  const RT = 'RTX-PRO-6000|vllm|0.12.0'
  // Index order on purpose unlike every rule's order.
  const runs = frozen([
    run('t1', { hw: 'RTX-PRO-6000', backend: 'vllm', ver: '0.12.0', model: 'a-model', model_id: 'a-org/a-model', num_points: 20, date: '2026-11-06T03:00:00+00:00' }),
    run('t2', { hw: 'RNGD', ver: '2026.3.0', model: 'a-model', model_id: 'a-org/a-model', num_points: 30, date: '2026-11-05T03:00:00+00:00' }),
    run('t3', { hw: 'H100-80GB-HBM3', backend: 'vllm', ver: '0.12.0', model: 'b-model', model_id: 'z-org/b-model', num_points: 10, date: '2026-11-05T03:00:00+00:00' }),
    run('t4', { hw: 'RNGD', ver: '2026.4.0', model: 'b-model', model_id: 'a-org/b-model', num_points: 10, date: '2026-11-01T03:00:00+00:00' }),
    run('t5', { hw: 'H100-80GB-HBM3', backend: 'vllm', ver: '0.12.0', model: 'c-model', model_id: 'c-org/c-model', num_points: 10, date: null }),
    run('t6', { hw: 'H200', backend: 'vllm', ver: '0.12.0', model: 'd-model', model_id: 'd-org/d-model', num_points: 5, date: null }),
  ])
  const platforms = platformTiles(runs)
  const models = modelTiles(runs)
  it('the defaults are the tiles as built (family, hardware, newest version; models by name)', () => {
    expect(keysOf(platforms)).toEqual([R4, R3, H1, H2, RT])
    expect(keysOf(models)).toEqual(['a-model', 'b-model', 'c-model', 'd-model'])
    expect(keysOf(sortTiles(platforms, runs, 'default'))).toEqual([R4, R3, H1, H2, RT])
    expect(keysOf(sortTiles(models, runs, 'default'))).toEqual(['a-model', 'b-model', 'c-model', 'd-model'])
  })
  it('Most runs: H100 (2) first, the one-run tiles in the default order', () => {
    expect(keysOf(sortTiles(platforms, runs, 'runs'))).toEqual([H1, R4, R3, H2, RT])
    // a-model 2, b-model 2 (two organisations' b-model share a tile), c and d 1.
    expect(keysOf(sortTiles(models, runs, 'runs'))).toEqual(['a-model', 'b-model', 'c-model', 'd-model'])
  })
  it('Most points: 30, then the two 20s in the default order (H100 before RTX), then 10 and 5', () => {
    expect(keysOf(sortTiles(platforms, runs, 'points'))).toEqual([R3, H1, RT, R4, H2])
    // a-model 50, b-model 20, c-model 10, d-model 5.
    expect(keysOf(sortTiles(models, runs, 'points'))).toEqual(['a-model', 'b-model', 'c-model', 'd-model'])
  })
  it('Newest run: by each tile\'s newest date; equal dates in the default order; a tile with no date last', () => {
    // RT 11-06; R3 and H1 11-05 (H1's other run has none); R4 11-01; H2 none.
    expect(keysOf(sortTiles(platforms, runs, 'newest'))).toEqual([RT, R3, H1, R4, H2])
    // a-model 11-06; b-model 11-05; c-model and d-model none, in the default order.
    expect(keysOf(sortTiles(models, runs, 'newest'))).toEqual(['a-model', 'b-model', 'c-model', 'd-model'])
  })
  it('the models in an order unlike the name\'s', () => {
    const more = frozen([...runs, run('t7', { model: 'd-model', model_id: 'd-org/d-model', num_points: 100, date: '2026-12-01T03:00:00+00:00' }), run('t8', { model: 'd-model', model_id: 'e-org/d-model', num_points: 1, date: null })])
    const ms = modelTiles(more)
    // d-model 3 runs; a-model and b-model 2; c-model 1.
    expect(keysOf(sortTiles(ms, more, 'runs'))).toEqual(['d-model', 'a-model', 'b-model', 'c-model'])
    // d-model 106; a-model 50; b-model 20; c-model 10.
    expect(keysOf(sortTiles(ms, more, 'points'))).toEqual(['d-model', 'a-model', 'b-model', 'c-model'])
    // d-model 12-01; a-model 11-06; b-model 11-05; c-model none.
    expect(keysOf(sortTiles(ms, more, 'newest'))).toEqual(['d-model', 'a-model', 'b-model', 'c-model'])
  })
  it('the date is compared as written (ISO text): one day shown, the later time first; the day shown always agrees', () => {
    const day = frozen([
      run('d1', { hw: 'RNGD', ver: '2026.4.0', date: '2026-11-06T01:00:00+00:00' }),
      run('d2', { hw: 'H200', backend: 'vllm', ver: '0.12.0', date: '2026-11-06T09:00:00+00:00' }),
      // Earlier as an instant than d1, later as written: the day shown is 11-06 for d1 and 11-07 for d3, so d3 first.
      run('d3', { hw: 'MI300X', backend: 'vllm', ver: '0.12.0', date: '2026-11-07T01:00:00+09:00' }),
    ])
    expect(keysOf(sortTiles(platformTiles(day), day, 'newest'))).toEqual(['MI300X|vllm|0.12.0', 'H200|vllm|0.12.0', 'RNGD|furiosa-llm|2026.4.0'])
  })
  it('an empty date counts as none', () => {
    const e = frozen([run('e1', { hw: 'RNGD', date: '' }), run('e2', { hw: 'H200', backend: 'vllm', ver: '0.12.0', date: '2026-01-01T00:00:00+00:00' })])
    expect(keysOf(sortTiles(platformTiles(e), e, 'newest'))).toEqual(['H200|vllm|0.12.0', 'RNGD|furiosa-llm|2026.4.0'])
  })
  it('a tile keeps its own runs in index order: sorting moves tiles, never what is in them', () => {
    for (const s of TILE_SORTS) {
      for (const t of sortTiles(platforms, runs, s)) expect(t).toBe(platforms.find((p) => p.key === t.key))
      for (const t of sortTiles(models, runs, s)) expect(t).toBe(models.find((p) => p.key === t.key))
    }
  })
  it('the tiles given are not reordered: a new list each time (frozen input)', () => {
    const before = keysOf(platforms)
    for (const s of TILE_SORTS) expect(sortTiles(frozen([...platforms]), runs, s)).not.toBe(platforms)
    expect(keysOf(platforms)).toEqual(before)
  })
})

// ---- the table (F22; Codex #23): made-up runs, the expected ids written out by hand ---------------------------------
describe('sortRows: each head, both directions, ties in the default order, empty values last', () => {
  // Two organisations' "llama" (a, b) and "qwen" twice (c, e); equal days at different times (a, b); equal instants (a,
  // c); no date (d); no variant (a, c, e); RTX PRO 6000 ×2 and ×16 (numbers, not text, order the count).
  const runs = frozen([
    run('a', { kind: 'baseline', task: 'text', model: 'llama', model_id: 'z-org/llama', hw: 'RNGD', n: 4, backend: 'furiosa-llm', ver: '2026.4.0', date: '2026-11-05T03:00:00+00:00', num_points: 20, failed: 0, variant: '' }),
    run('b', { kind: 'scenario', task: 'chat', model: 'llama', model_id: 'a-org/llama', hw: 'RNGD', n: 4, backend: 'furiosa-llm', ver: '2026.4.0', date: '2026-11-05T09:00:00+00:00', num_points: 20, failed: 2, variant: 'max-num-seqs=32' }),
    run('c', { kind: 'baseline', task: 'text', model: 'qwen', model_id: 'a-org/qwen', hw: 'H100-80GB-HBM3', n: 1, backend: 'vllm', ver: '0.12.0', date: '2026-11-05T03:00:00+00:00', num_points: 5, failed: 0, variant: '' }),
    run('d', { kind: 'baseline', task: 'embedding', model: 'bge', model_id: 'BAAI/bge', hw: 'RTX-PRO-6000', n: 16, backend: 'vllm', ver: '0.9.0', date: null, num_points: 56, failed: 14, variant: 'no-enable-prefix-caching' }),
    run('e', { kind: 'scenario', task: 'text', model: 'qwen', model_id: 'a-org/qwen', hw: 'RTX-PRO-6000', n: 2, backend: 'vllm', ver: '0.12.0', date: '2026-11-06T03:00:00+00:00', num_points: 5, failed: 0, variant: '' }),
  ])
  const base = frozen(sortRuns(runs))
  const by = (s: RunSort) => idsOf(sortRows(base, s))
  it('the default (no key): the old six-key order', () => {
    expect(idsOf(base)).toEqual(['b', 'a', 'c', 'e', 'd'])
    expect(by(undefined)).toEqual(['b', 'a', 'c', 'e', 'd'])
  })
  // [column, first press, second press]
  const WANT: [RunColumn, string[], string[]][] = [
    // baseline a, c, d; scenario b, e; each group in the default order, in both directions.
    ['kind', ['a', 'c', 'd', 'b', 'e'], ['b', 'e', 'a', 'c', 'd']],
    // The name shown: chat, Embedding, Text (a, c, e).
    ['task', ['b', 'd', 'a', 'c', 'e'], ['a', 'c', 'e', 'd', 'b']],
    // The model id shown, not the short name: a-org/llama, a-org/qwen (c, e), BAAI/bge, z-org/llama.
    ['model', ['b', 'c', 'e', 'd', 'a'], ['a', 'd', 'c', 'e', 'b']],
    // The name shown, then the count as a number, then the layout: H100 ×1; RNGD ×4 (b, a); RTX PRO 6000 ×2, ×16.
    ['hardware', ['c', 'b', 'a', 'e', 'd'], ['d', 'e', 'b', 'a', 'c']],
    // The backend's name shown, then its version as a version: furiosa-llm (b, a); vLLM 0.9.0; vLLM 0.12.0 (c, e).
    ['backend', ['b', 'a', 'd', 'c', 'e'], ['c', 'e', 'd', 'b', 'a']],
    // Newest first: e 11-06; b 11-05 09:00; a and c 11-05 03:00; d none, last both ways.
    ['measured', ['e', 'b', 'a', 'c', 'd'], ['a', 'c', 'b', 'e', 'd']],
    // Largest first: d 56; b and a 20; c and e 5.
    ['points', ['d', 'b', 'a', 'c', 'e'], ['c', 'e', 'b', 'a', 'd']],
    // Largest first: d 14; b 2; a, c, e 0.
    ['failed', ['d', 'b', 'a', 'c', 'e'], ['a', 'c', 'e', 'b', 'd']],
    // max-num-seqs=32 (b), no-enable-prefix-caching (d); no variant (a, c, e) last both ways.
    ['variant', ['b', 'd', 'a', 'c', 'e'], ['d', 'b', 'a', 'c', 'e']],
  ]
  for (const [column, first, second] of WANT) {
    it(`${column}: three presses (Codex #23)`, () => {
      const one = nextRunSort(undefined, column)
      const two = nextRunSort(one, column)
      const three = nextRunSort(two, column)
      expect(by(one)).toEqual(first)
      expect(by(two)).toEqual(second)
      expect(three).toBeUndefined()
      expect(by(three)).toEqual(['b', 'a', 'c', 'e', 'd'])
    })
  }
  it('every column is held above', () => {
    expect(WANT.map((w) => w[0])).toEqual([...RUN_SORT_COLUMNS])
  })
  it('the rows given are not reordered (frozen), and the result is a new list', () => {
    for (const c of RUN_SORT_COLUMNS) for (const d of [false, true]) expect(sortRows(base, { column: c, descending: d })).not.toBe(base)
    expect(sortRows(base, undefined)).not.toBe(base)
  })
  it('an empty kind, task, model or hardware goes last in both directions', () => {
    const odd = frozen(sortRuns([run('x', { kind: '', task: '', model_id: '', hw: '' }), run('y', { kind: 'k', task: 't', model_id: 'o/m', hw: 'RNGD' })]))
    for (const c of ['kind', 'task', 'model', 'hardware'] as const) for (const d of [false, true]) expect(idsOf(sortRows(odd, { column: c, descending: d }))[1]).toBe('x')
  })
})

// ---- the reference links (F23; Codex #21) --------------------------------------------------------------------------
const loadedOf = (ids: readonly string[]): ReadonlyMap<string, LoadedRun> => new Map([...new Set(ids)].sort().map((id) => [id, decodeRunFile(REFERENCE_FILES[id] as RunFile)]))
const sortsOf = (): { platform: TileSort; model: TileSort; run: RunSort }[] => [
  ...TILE_SORTS.map((s) => ({ platform: s, model: s, run: undefined })),
  ...RUN_SORT_COLUMNS.flatMap((c) => [false, true].map((d) => ({ platform: 'default' as const, model: 'default' as const, run: { column: c, descending: d } }))),
]

describe('every reference link: with no key, every order is the old page\'s; each order holds the same tiles and rows', () => {
  for (const link of LINKS) {
    it(link.name, () => {
      const index = frozen([...RUNS])
      const { applied } = resolveData(index, readData(settingsOf(link.new)))
      const filtered = filterRuns(index, applied)
      const sorts = readSorts(settingsOf(link.new))
      // An unknown value (D110): the old page's at the fallback address.
      const ref = isSameAddressPair(link.name) ? pairOf(link.name) : link
      expect(idsOf(sortRows(sortRuns(filtered), sorts.run))).toEqual(ref.sorted)
      const ps = platformTiles(filtered)
      const ms = modelTiles(filtered)
      const oldKeys = (kind: 'platform' | 'model') => ref.panels.find((p) => p.kind === kind)?.tiles.map((t) => t[0]) ?? []
      expect(keysOf(sortTiles(ps, filtered, sorts.platform))).toEqual(oldKeys('platform'))
      expect(keysOf(sortTiles(ms, filtered, sorts.model))).toEqual(oldKeys('model'))
      for (const s of sortsOf()) {
        expect([...keysOf(sortTiles(ps, filtered, s.platform))].sort()).toEqual([...oldKeys('platform')].sort())
        expect([...keysOf(sortTiles(ms, filtered, s.model))].sort()).toEqual([...oldKeys('model')].sort())
        const rows = runRows(sortRows(sortRuns(filtered), s.run))
        expect(rows.map((r) => r.id).sort()).toEqual([...ref.sorted].sort())
      }
    })
  }
})

describe('F23: no sort value changes a file (the writers take the index and the filters, never a sorted list)', () => {
  it('on every reference link, every file is the old page\'s, after every sort has run on the same frozen index', () => {
    const index = frozen([...RUNS])
    let files = 0
    const loaded = loadedOf(RUNS.map((r) => r.id))
    for (const link of LINKS) {
      const { applied } = resolveData(index, readData(settingsOf(link.new)))
      const filtered = filterRuns(index, applied)
      // Every sort run first, on the very lists the files are then built from: none may have reordered them.
      for (const s of sortsOf()) {
        sortTiles(platformTiles(filtered), filtered, s.platform)
        sortTiles(modelTiles(filtered), filtered, s.model)
        sortRows(sortRuns(filtered), s.run)
      }
      for (const c of (isSameAddressPair(link.name) ? pairOf(link.name) : link).csvs) {
        const f = c.kind === 'runs' ? runsFile(index, applied) : tileFile(index, applied, { kind: c.kind, key: c.key }, loaded)
        expect(f.name).toBe(c.file.name)
        expect(createHash('sha256').update(f.text, 'utf8').digest('hex')).toBe(c.file.sha256)
        files++
      }
    }
    expect(files).toBeGreaterThan(100)
  })
  it('a multi-run tile whose runs record disjoint point keys: its file is the same under every order', () => {
    // Two runs of one model whose points name different columns; the file's columns are first seen in index order.
    const index = frozen([run('p1', { model: 'mm', model_id: 'o1/mm', num_points: 1, date: '2026-01-01T00:00:00+00:00' }), run('p2', { model: 'mm', model_id: 'o2/mm', num_points: 9, date: '2026-12-01T00:00:00+00:00' })])
    const loaded: ReadonlyMap<string, LoadedRun> = new Map([
      ['p1', { points: [{ raw: { alpha: 1 } }] } as unknown as LoadedRun],
      ['p2', { points: [{ raw: { beta: 2 } }] } as unknown as LoadedRun],
    ])
    const all = { kind: '', dtask: '', hw: '', q: '' }
    const want = tileFile(index, all, { kind: 'model', key: 'mm' }, loaded).text
    expect(want.split('\n')[0]?.endsWith(',alpha,beta')).toBe(true)
    for (const s of sortsOf()) {
      sortTiles(modelTiles(index), index, s.model)
      sortRows(sortRuns(index), s.run)
      expect(tileFile(index, all, { kind: 'model', key: 'mm' }, loaded).text).toBe(want)
      expect(runsFile(index, all).text.split('\n')[1]?.startsWith('baseline,text,o1/mm')).toBe(true)
    }
  })
})

// ---- through the store (Codex #22): arrival, filter edits, tab changes, sorting, reload and Back --------------------
describe('the keys through the store: replace, keep every other key, survive a reload; unknown values stay', () => {
  it('a sort choice replaces the address and keeps the filters, the tab and unknown keys', () => {
    const win = createFakeWindow('#data?by=model&kind=baseline&kw_rngd=5&foo=bar')
    const store = createSettingsStore({ window: win })
    const entries = win.entries.length
    store.set(tileSortPatch('model', 'points', readSorts(store.getRoute().settings).model) ?? {})
    store.set(runSortPatch(nextRunSort(readSorts(store.getRoute().settings).run, 'points')))
    expect(win.entries.length).toBe(entries)
    const reloaded = createSettingsStore({ window: win }).getRoute().settings
    expect(reloaded).toEqual({ by: 'model', kind: 'baseline', kw_rngd: '5', foo: 'bar', msort: 'points', rsort: '-points' })
    expect(readSorts(reloaded)).toEqual({ platform: 'default', model: 'points', run: { column: 'points', descending: true } })
  })
  it('a filter change and a tab change keep the sorts, unknown ones included', () => {
    const win = createFakeWindow('#data?psort=foo&msort=runs&rsort=-bogus')
    const store = createSettingsStore({ window: win })
    store.set(filterPatch('hw', 'RNGD'))
    store.set(tabPatch('run', readTab(store.getRoute().settings)) ?? {})
    expect(createSettingsStore({ window: win }).getRoute().settings).toEqual({ psort: 'foo', msort: 'runs', rsort: '-bogus', hw: 'RNGD', by: 'run' })
  })
  it('an unknown value reads as the default and stays when the default is chosen; another choice replaces it', () => {
    const win = createFakeWindow('#data?psort=Runs&rsort=flags')
    const store = createSettingsStore({ window: win })
    const s = readSorts(store.getRoute().settings)
    expect(s).toEqual({ platform: 'default', model: 'default', run: undefined })
    expect(tileSortPatch('platform', 'default', s.platform)).toBeUndefined()
    store.set(tileSortPatch('platform', 'newest', s.platform) ?? {})
    // A head press starts at its first press from the default the unknown value reads as.
    store.set(runSortPatch(nextRunSort(s.run, 'model')))
    expect(createSettingsStore({ window: win }).getRoute().settings).toEqual({ psort: 'newest', rsort: 'model' })
  })
  it('the third press removes rsort; the default choice removes psort', () => {
    const win = createFakeWindow('#data?rsort=points&psort=runs')
    const store = createSettingsStore({ window: win })
    store.set(runSortPatch(nextRunSort(readSorts(store.getRoute().settings).run, 'points')))
    store.set(tileSortPatch('platform', 'default', readSorts(store.getRoute().settings).platform) ?? {})
    expect(createSettingsStore({ window: win }).getRoute().settings).toEqual({})
  })
})
