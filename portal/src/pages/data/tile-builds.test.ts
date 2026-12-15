// A download tile's build (slice 7 task 7; D120, the plan's Codex review #2, #3, #17): the click marks the tile busy and
// says so, asks for the files of the tile's runs under the filters at the click, builds the file and saves it once, then
// frees the tile; a click on a busy tile does nothing; a failure saves nothing, hands the message on for the toast and
// frees the tile, and the next click starts again. Nothing here draws: the page passes in its loader, its saver, its
// toast and its redraw.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, RunFile, RunSummary } from '../../data/types'
import { tileFile, type DataFile } from '../../domain/data/csv'
import { asRun } from '../../domain/data/data.testing'
import type { DataFilters } from '../../domain/data/filters'
import { createTileBuilds, tileId, type TileBuildsView } from './tile-builds'

const ALL: DataFilters = { kind: '', dtask: '', hw: '', q: '' }
const RNGD: DataFilters = { ...ALL, hw: 'RNGD' }
const run = (id: string, r: Partial<RunSummary> = {}) => asRun({ id, ...r })
// z-a is first in the index, a-z second: the file walks the index's order, not the ids' (#5).
const INDEX = [run('z-a', { model: 'm', hw: 'H200', backend: 'vllm', ver: '0.11.0' }), run('a-z', { model: 'm' }), run('b', { model: 'other' })]
const fileOf = (id: string): RunFile => ({ cols: ['ttft', 'id_seen'], rows: [[1.5, id]] }) as unknown as RunFile
const decoded = (id: string): LoadedRun => decodeRunFile(fileOf(id))
const M = { kind: 'model' as const, key: 'm', name: 'm' }
const OTHER = { kind: 'model' as const, key: 'other', name: 'other' }

// A loader whose answers the test gives out one by one, a saver and a toast that record, and every view drawn.
function rig() {
  const asked: string[][] = []
  const pending: { ids: readonly string[]; answer(): void; refuse(message: string): void }[] = []
  const saved: DataFile[] = []
  const failed: string[] = []
  const views: TileBuildsView[] = []
  const builds = createTileBuilds({
    load: (ids) =>
      new Promise((done, fail) => {
        asked.push([...ids])
        if (ids.length === 0) return done(new Map())
        pending.push({ ids, answer: () => done(new Map([...ids].sort().map((id) => [id, decoded(id)]))), refuse: (m) => fail(new Error(m)) })
      }),
    save: (f) => void saved.push(f),
    failed: (m) => void failed.push(m),
    changed: (v) => void views.push(v),
  })
  return { builds, asked, pending, saved, failed, views, last: () => views.at(-1) }
}
const tick = () => new Promise((done) => setTimeout(done, 0))
const loadedFor = (ids: readonly string[]) => new Map(ids.map((id) => [id, decoded(id)]))

describe('createTileBuilds', () => {
  it('a click: busy and said so at once, the tile\'s runs asked for in index order, one file saved, then free and said so', async () => {
    const r = rig()
    const done = r.builds.start(M, INDEX, ALL)
    expect(r.last()).toEqual({ busy: new Set([tileId(M)]), status: 'Preparing the CSV of m…' })
    expect(r.builds.view()).toEqual(r.last())
    expect(r.asked).toEqual([['z-a', 'a-z']])
    r.pending[0]!.answer()
    await expect(done).resolves.toBe('saved')
    const want = tileFile(INDEX, ALL, M, loadedFor(['z-a', 'a-z']))
    expect(r.saved).toEqual([want])
    expect(want.name).toBe('furiosa-perf_m.csv')
    expect(want.text.split('\n').slice(1, 3).map((l) => l.split(',').at(-1))).toEqual(['z-a', 'a-z'])
    expect(r.last()).toEqual({ busy: new Set(), status: 'Saved furiosa-perf_m.csv.' })
    expect(r.failed).toEqual([])
    // Nothing more is saved later (#2).
    await new Promise((done) => setTimeout(done, 200))
    expect(r.saved).toHaveLength(1)
  })

  it('a click on a busy tile does nothing: nothing asked for, nothing more saved (exactly once, #2)', async () => {
    const r = rig()
    const first = r.builds.start(M, INDEX, ALL)
    const views = r.views.length
    await expect(r.builds.start(M, INDEX, ALL)).resolves.toBe('busy')
    await expect(r.builds.start(M, INDEX, RNGD)).resolves.toBe('busy')
    expect(r.asked).toHaveLength(1)
    expect(r.views).toHaveLength(views)
    r.pending[0]!.answer()
    await first
    expect(r.saved).toHaveLength(1)
  })

  it('the file is the click\'s: filters changed after it, and another tile\'s build meanwhile, change nothing in it (#3)', async () => {
    const r = rig()
    const first = r.builds.start(M, INDEX, ALL)
    const second = r.builds.start(OTHER, INDEX, RNGD)
    expect(r.last()?.busy).toEqual(new Set([tileId(M), tileId(OTHER)]))
    expect(r.asked).toEqual([['z-a', 'a-z'], ['b']])
    // The second answers first: two files, each its own, in the order they were ready.
    r.pending[1]!.answer()
    await expect(second).resolves.toBe('saved')
    expect(r.last()?.busy).toEqual(new Set([tileId(M)]))
    r.pending[0]!.answer()
    await expect(first).resolves.toBe('saved')
    expect(r.saved).toEqual([tileFile(INDEX, RNGD, OTHER, loadedFor(['b'])), tileFile(INDEX, ALL, M, loadedFor(['z-a', 'a-z']))])
    expect(r.last()).toEqual({ busy: new Set(), status: 'Saved furiosa-perf_m.csv.' })
  })

  it('the filters at the click choose the runs: under hw=RNGD only that hardware\'s run of the model', async () => {
    const r = rig()
    const done = r.builds.start(M, INDEX, RNGD)
    expect(r.asked).toEqual([['a-z']])
    r.pending[0]!.answer()
    await done
    expect(r.saved).toEqual([tileFile(INDEX, RNGD, M, loadedFor(['a-z']))])
  })

  it('a failed file: nothing saved, the message handed on once for the toast, the tile free; the next click starts again', async () => {
    const r = rig()
    const first = r.builds.start(M, INDEX, ALL)
    r.pending[0]!.refuse('a-z: HTTP 503')
    await expect(first).resolves.toBe('failed')
    expect(r.saved).toEqual([])
    expect(r.failed).toEqual(['Could not build the CSV: a-z: HTTP 503'])
    expect(r.last()).toEqual({ busy: new Set(), status: '' })
    const again = r.builds.start(M, INDEX, ALL)
    expect(r.last()?.busy).toEqual(new Set([tileId(M)]))
    r.pending[1]!.answer()
    await expect(again).resolves.toBe('saved')
    expect(r.saved).toHaveLength(1)
    expect(r.failed).toHaveLength(1)
  })

  it('a build that cannot be made (a run file missing from what came back) fails the same way, and saves nothing', async () => {
    const builds = createTileBuilds({ load: async () => new Map(), save: () => expect.fail('saved'), failed: (m) => void seen.push(m), changed: () => {} })
    const seen: string[] = []
    await expect(builds.start(M, INDEX, ALL)).resolves.toBe('failed')
    expect(seen).toEqual(['Could not build the CSV: z-a: run file not loaded'])
  })

  it('a tile whose filters leave no run asks for nothing and saves the head line alone, as the old page would', async () => {
    const r = rig()
    await expect(r.builds.start(M, INDEX, { ...ALL, q: 'zzz' })).resolves.toBe('saved')
    expect(r.asked).toEqual([[]])
    expect(r.saved[0]!.text.split('\n')).toHaveLength(2)
  })

  // Slice 7 task 9, Codex code review #12: a saver that throws (the browser's save refused) left the tile busy for good.
  it('a save that throws fails the same way: the tile is freed and the toast says so; the next click starts again', async () => {
    const seen: string[] = []
    let views: TileBuildsView[] = []
    let refuse = true
    const builds = createTileBuilds({
      load: async (ids) => loadedFor(ids),
      save: () => {
        if (refuse) throw new Error('the save was refused')
      },
      failed: (m) => void seen.push(m),
      changed: (v) => void (views = [...views, v]),
    })
    await expect(builds.start(M, INDEX, ALL)).resolves.toBe('failed')
    expect(seen).toEqual(['Could not build the CSV: the save was refused'])
    expect(builds.view()).toEqual({ busy: new Set(), status: '' })
    refuse = false
    await expect(builds.start(M, INDEX, ALL)).resolves.toBe('saved')
  })

  it('tile ids: kind and raw key, so a model and a platform of one key never share one', () => {
    expect(tileId({ kind: 'model', key: 'x' })).not.toBe(tileId({ kind: 'platform', key: 'x' }))
    expect(tileId({ kind: 'platform', key: 'RNGD|furiosa-llm|2026.4.0' })).toBe('platform RNGD|furiosa-llm|2026.4.0')
  })

  it('awaits nothing before it is busy: the view is drawn in the click\'s own turn', async () => {
    const r = rig()
    void r.builds.start(M, INDEX, ALL)
    expect(r.views).toHaveLength(1)
    await tick()
    expect(r.views).toHaveLength(1)
  })
})
