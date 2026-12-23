// Embedding and Rerank's address and selection (slice 8, D152-D155), on hand-made index entries. The rules are the old
// view's (embed.js:53-82) with the decisions' changes: lengths and requests from the index, ticks under `view=runs`
// looked up in the whole index, older measurements an exact link names listed and drawn.
import { describe, expect, it } from 'vitest'
import type { RunSummary, SiteIndex } from '../../data/types'
import { tickPatch } from '../explorer/run-list'
import { LIMIT_STEP, limitPatch, poolExactLink, poolingPatch, poolingView, readPooling, resolvePooling, type PoolingScenario } from './state'

let seq = 0
const run = (o: Partial<RunSummary> & Pick<RunSummary, 'hw' | 'n' | 'ver'>): RunSummary => {
  const r: RunSummary = {
    id: '',
    kind: 'baseline',
    task: 'embedding',
    model: 'emb',
    model_id: 'org/emb',
    layout: '',
    backend: o.hw.startsWith('RNGD') ? 'furiosa-llm' : 'vllm',
    date: `2026-11-${String(10 + (seq++ % 18)).padStart(2, '0')}T03:00:00+00:00`,
    flags: [],
    variant: '',
    source: '',
    num_points: 1,
    failed: 0,
    shapes: ['128/0#1', '512/0#1', '512/0#16', '8192/0#1'],
    ...o,
  }
  return { ...r, id: o.id ?? `${r.hw}_${r.n}_${r.backend}_${r.ver}--${r.kind}--${r.task}--${r.model}--${r.date?.slice(0, 10)}` }
}

const R4 = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', date: '2026-12-01T03:00:00+00:00' })
const R4_EARLIER = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', date: '2026-11-28T03:00:00+00:00' })
const R8 = run({ hw: 'RNGD', n: 8, ver: '2026.5.0b5', shapes: ['512/0#1'] })
const R4_OLD = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b4', shapes: ['512/0#1'] })
const RTX1 = run({ hw: 'RTX-PRO-6000', n: 1, ver: '0.12.0', shapes: ['128/0#1', '512/0#1', '2048/0#16'] })
const RTX1_OLD = run({ hw: 'RTX-PRO-6000', n: 1, ver: '0.11.0', shapes: ['512/0#1'] })
const H100 = run({ hw: 'H100-80GB-HBM3', n: 1, ver: '0.12.0', shapes: ['512/0#1'] })
const OTHER_MODEL = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', model: 'another', shapes: ['256/0#1', '1024/0#1'] })
const RR_RNGD = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', task: 'rerank', model: 'rr', shapes: ['256/0#10', '512/0#10', '512/0#50'] })
const RR_RTX = run({ hw: 'RTX-PRO-6000', n: 1, ver: '0.12.0', task: 'rerank', model: 'rr', shapes: ['512/0#10'] })
const TEXT = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', task: 'text', model: 'gen', shapes: ['1024/1024'] })
const VARIANT = run({ hw: 'RNGD', n: 4, ver: '2026.5.0b5', variant: 'max-num-seqs=8' })
// In index order as a site writes it (by ID): the order here is deliberately not the list's.
const INDEX: SiteIndex = { generated: '', runs: [H100, RTX1_OLD, R4_OLD, TEXT, RTX1, R4_EARLIER, R4, R8, VARIANT, OTHER_MODEL, RR_RTX, RR_RNGD] }
const ids = (rs: readonly { id: string }[]) => rs.map((r) => r.id)
const at = (settings: Record<string, string>) => resolvePooling(INDEX, readPooling(settings)) as PoolingScenario

describe('readPooling: the old keys with raw values (D152)', () => {
  it('reads each key as written; numbers as numbers; nothing for a value that is not one', () => {
    expect(readPooling({ task: 'rerank', model: 'm', batch: '16', len: '8192', view: 'runs', on: 'a~b', y: 'e2el50', eslo: '0.5', table: 'r', newest: 'off', drawer: 'd', b: '8' })).toEqual({
      task: 'rerank', model: 'm', batch: 16, len: 8192, view: 'runs', on: 'a~b', y: 'e2el50', eslo: 0.5, table: 'r', newest: 'off', drawer: 'd', b: 8,
    })
    expect(readPooling({ batch: 'x', len: '', eslo: '-1', newest: 'on', b: '08' })).toEqual({})
  })
  it('keeps `on` present and empty, and never reads `x`, `slo` or a power key', () => {
    expect(readPooling({ on: '', x: 'conc', slo: '30', kw_rngd: '4' })).toEqual({ on: '' })
  })
})

describe('resolvePooling: the task, model, request and length (D152, D153)', () => {
  it('is for a pooling task only: Text resolves nothing here', () => {
    expect(resolvePooling(INDEX, readPooling({ task: 'text' }))).toBeUndefined()
    expect(resolvePooling({ generated: '', runs: [TEXT] }, readPooling({ task: 'embedding' }))).toBeUndefined()
  })
  it('the tasks with runs, in order; the models by name, the first by default (embed.js:53-54)', () => {
    const s = at({ task: 'embedding' })
    expect(s.tasks).toEqual(['text', 'embedding', 'rerank'])
    expect(s.models.map((m) => m.value)).toEqual(['another', 'emb'])
    expect(s.model).toBe('another')
    expect(at({ task: 'embedding', model: 'emb' }).model).toBe('emb')
    expect(at({ task: 'embedding', model: 'nope' }).model).toBe('another')
  })
  it('the requests the model measured, the smallest by default; a request it lacks falls back', () => {
    expect(at({ task: 'embedding', model: 'emb' }).batches).toEqual([1, 16])
    expect(at({ task: 'embedding', model: 'emb' }).batch).toBe(1)
    expect(at({ task: 'embedding', model: 'emb', batch: '16' }).batch).toBe(16)
    expect(at({ task: 'embedding', model: 'emb', batch: '4' }).batch).toBe(1)
    expect(at({ task: 'rerank' }).batches).toEqual([10, 50])
  })
  it('the lengths at that request; 512 by default where measured, else the first (embed.js:63)', () => {
    const s = at({ task: 'embedding', model: 'emb' })
    expect(s.lens).toEqual([128, 512, 8192])
    expect(s.len).toBe(512)
    expect(at({ task: 'embedding', model: 'emb', batch: '16' }).lens).toEqual([512, 2048])
    expect(at({ task: 'embedding', model: 'emb', len: '8192' }).len).toBe(8192)
    expect(at({ task: 'embedding', model: 'emb', len: '777' }).len).toBe(512)
    expect(at({ task: 'embedding', model: 'another' }).len).toBe(256)
  })
  // At one text a request the points are sent at a set rate, so every server that keeps up draws the same Total TPS.
  it('the metric by default: E2EL p50 on Embedding at one text a request, Total TPS at any other size, Pairs / s on Rerank', () => {
    expect(at({ task: 'embedding', model: 'emb' }).metric.id).toBe('e2el50')
    expect(at({ task: 'embedding', model: 'emb', batch: '1' }).metric.id).toBe('e2el50')
    expect(at({ task: 'embedding', model: 'emb', batch: '16' }).metric.id).toBe('tok')
    expect(at({ task: 'rerank' }).metric.id).toBe('seq')
    // The size shown, not the one asked: this model has no request of 4 texts, and opens on its smallest.
    expect(at({ task: 'embedding', model: 'emb', batch: '4' })).toMatchObject({ batch: 1, metric: { id: 'e2el50' } })
    // A model measured only in larger requests.
    const large = { generated: '', runs: [run({ hw: 'RNGD', n: 4, ver: '2026.5.0', model: 'large', shapes: ['512/0#16'] })] } as SiteIndex
    expect(resolvePooling(large, readPooling({ task: 'embedding' }))).toMatchObject({ batch: 16, metric: { id: 'tok' } })
    const one = { generated: '', runs: [run({ hw: 'RNGD', n: 4, ver: '2026.5.0', task: 'rerank', shapes: ['512/0#1'] })] } as SiteIndex
    expect(resolvePooling(one, readPooling({ task: 'rerank' }))).toMatchObject({ batch: 1, metric: { id: 'seq' } })
  })
  it('a metric the address names wins at every request size; one this task lacks falls back to the size’s own', () => {
    for (const y of ['tok', 'reqps', 'e2el50', 'e2el99', 'duration']) {
      for (const batch of ['1', '16']) expect(at({ task: 'embedding', model: 'emb', batch, y }).metric.id, `${y} at ${batch}`).toBe(y)
    }
    expect(at({ task: 'rerank', y: 'duration' }).metric.id).toBe('duration')
    for (const y of ['seq', 'tps_kw', '']) {
      expect(at({ task: 'embedding', model: 'emb', y }).metric.id, y).toBe('e2el50')
      expect(at({ task: 'embedding', model: 'emb', batch: '16', y }).metric.id, y).toBe('tok')
    }
  })
  it('the limit as asked, applying to the three lower-is-better metrics only', () => {
    expect(at({ task: 'embedding', eslo: '0.02', y: 'tok' }).limit).toEqual({ asked: 0.02, applies: false })
    // With no metric in the address it follows the request, and so does whether the limit applies; it is kept meanwhile.
    expect(at({ task: 'embedding', model: 'emb', eslo: '0.02' }).limit).toEqual({ asked: 0.02, applies: true })
    expect(at({ task: 'embedding', model: 'emb', batch: '16', eslo: '0.02' }).limit).toEqual({ asked: 0.02, applies: false })
    expect(at({ task: 'embedding', eslo: '0.02', y: 'e2el99' }).limit).toEqual({ asked: 0.02, applies: true })
    expect(at({ task: 'embedding', y: 'duration' }).limit).toEqual({ asked: null, applies: true })
  })
})

describe('the runs listed and ticked (D152, D154)', () => {
  const emb = { task: 'embedding', model: 'emb' }
  it('lists the model’s runs, newest measurement of each, by family, count, then newest version first', () => {
    const s = at(emb)
    expect(ids(s.pick.listed)).toEqual(ids([R4, R4_OLD, R8, H100, RTX1, RTX1_OLD]))
    expect(s.pick.groups.map((g) => g.hw)).toEqual(['RNGD', 'H100-80GB-HBM3', 'RTX-PRO-6000'])
  })
  it('ticks every run at the newest version measured on its own hardware, all counts, by default', () => {
    expect(ids(at(emb).drawn)).toEqual(ids([R4, R8, H100, RTX1]))
    expect(ids(at({ ...emb, on: '' }).drawn)).toEqual(ids([R4, R8, H100, RTX1]))
    expect(ids(at({ ...emb, view: 'runs' }).drawn)).toEqual(ids([R4, R8, H100, RTX1]))
  })
  it('an old link (no view) applies `on` when it names a run of this model, else the defaults (embed.js:81)', () => {
    expect(ids(at({ ...emb, on: `${R4_OLD.id}~nope` }).drawn)).toEqual([R4_OLD.id])
    expect(at({ ...emb, on: `${R4_OLD.id}~nope` }).pick.gone).toEqual([])
    expect(ids(at({ ...emb, on: OTHER_MODEL.id }).drawn)).toEqual(ids([R4, R8, H100, RTX1]))
    expect(ids(at({ ...emb, on: R4_EARLIER.id }).drawn)).toEqual(ids([R4, R8, H100, RTX1]))
  })
  it('under view=runs: the IDs named, looked up in the whole index; an empty `on` is none', () => {
    const none = at({ ...emb, view: 'runs', on: '' })
    expect(none.drawn).toEqual([])
    expect(none.toLoad).toEqual([])
    const s = at({ ...emb, view: 'runs', on: `${RTX1_OLD.id}~nope~${OTHER_MODEL.id}~${TEXT.id}` })
    expect(ids(s.drawn)).toEqual([RTX1_OLD.id])
    expect(s.pick.gone).toEqual([
      { id: 'nope', why: 'not-on-site' },
      { id: OTHER_MODEL.id, why: 'not-this-model-task' },
      { id: TEXT.id, why: 'not-this-model-task' },
    ])
  })
  it('an exact link still draws a run after a newer measurement of it is listed (D43)', () => {
    const s = at({ ...emb, view: 'runs', on: `${R4_EARLIER.id}~${R8.id}` })
    expect(ids(s.drawn)).toEqual([R4_EARLIER.id, R8.id])
    expect(ids(s.pick.listed)).toEqual(ids([R4, R4_EARLIER, R4_OLD, R8, H100, RTX1, RTX1_OLD]))
    expect(s.toLoad).toEqual([R4_EARLIER.id, R8.id])
    const row = s.pick.groups[0]?.runs.find((r) => r.run.id === R4_EARLIER.id)
    expect(row?.olderMeasurement).toBe(true)
  })
  it('"Newest only" hides an older version of a hardware, count, layout and backend unless ticked', () => {
    const rngd = at(emb).pick.groups[0]
    expect(ids((rngd?.runs ?? []).map((r) => r.run))).toEqual(ids([R4, R8]))
    expect(rngd?.label).toBe('RNGD, 2 of 3 runs shown')
    expect(ids((at({ ...emb, newest: 'off' }).pick.groups[0]?.runs ?? []).map((r) => r.run))).toEqual(ids([R4, R4_OLD, R8]))
  })
  it('no lead and no reference: Embedding and Rerank have no Reference run', () => {
    const s = at(emb)
    expect([s.pick.lead, s.pick.reference, s.pick.referenceChoices]).toEqual([undefined, undefined, []])
  })
  it('the grid’s run: `table` when it names a drawn run, else the first drawn run', () => {
    expect(at(emb).gridRun?.id).toBe(R4.id)
    expect(at({ ...emb, table: H100.id }).gridRun?.id).toBe(H100.id)
    expect(at({ ...emb, table: 'tps_kw' }).gridRun?.id).toBe(R4.id)
    expect(at({ ...emb, table: R4_OLD.id }).gridRun?.id).toBe(R4.id)
    expect(at({ ...emb, view: 'runs', on: '' }).gridRun).toBeUndefined()
  })
  it('loads the files of the runs drawn', () => {
    expect(at(emb).toLoad).toEqual(ids([R4, R8, H100, RTX1]))
  })
})

describe('poolingView: the concurrencies once the files are in', () => {
  it('every concurrency the drawn runs measured at the request and length, in order', () => {
    const s = at({ task: 'embedding', model: 'emb' })
    const pt = (conc: number, isl = 512, batch = 1) => ({ isl, conc, batch }) as never
    const loaded = new Map([
      [R4.id, { points: [pt(4), pt(1), pt(64, 8192), pt(2, 512, 16)], details: {} }],
      [H100.id, { points: [pt(8), pt(1)], details: {} }],
    ])
    expect(poolingView(s, loaded).concs).toEqual([1, 4, 8])
  })
})

describe('poolingPatch: what each control writes (D152)', () => {
  const s = at({ task: 'embedding', model: 'emb' })
  it('Model, request and length add a Back step; the model removes the ticks and leaves view', () => {
    expect(poolingPatch(s, 'model', 'another')).toEqual({ patch: { model: 'another', on: null, vs: null }, history: 'push' })
    expect(poolingPatch(s, 'batch', 16)).toEqual({ patch: { batch: 16 }, history: 'push' })
    expect(poolingPatch(s, 'len', 8192)).toEqual({ patch: { len: 8192 }, history: 'push' })
  })
  it('Task and the metric replace; the task removes the ticks and leaves view', () => {
    expect(poolingPatch(s, 'task', 'rerank')).toEqual({ patch: { task: 'rerank', on: null, vs: null }, history: 'replace' })
    expect(poolingPatch(s, 'y', 'e2el99')).toEqual({ patch: { y: 'e2el99' }, history: 'replace' })
  })
  it('what is already shown, or a value the control does not offer, writes nothing', () => {
    const named = at({ task: 'embedding', model: 'emb', batch: '1', len: '512' })
    expect(poolingPatch(named, 'model', 'emb')).toBeUndefined()
    expect(poolingPatch(s, 'model', 'nope')).toBeUndefined()
    expect(poolingPatch(named, 'batch', 1)).toBeUndefined()
    expect(poolingPatch(s, 'batch', 4)).toBeUndefined()
    expect(poolingPatch(named, 'len', 512)).toBeUndefined()
    expect(poolingPatch(s, 'len', 777)).toBeUndefined()
    expect(poolingPatch(s, 'task', 'embedding')).toBeUndefined()
    expect(poolingPatch(s, 'task', 'chat')).toBeUndefined()
    expect(poolingPatch(s, 'y', 'seq')).toBeUndefined()
  })
  it('a request writes the request alone, never a metric; Total TPS picked at one text is written, being no longer the default', () => {
    expect(poolingPatch(at({ task: 'embedding', model: 'emb', y: 'reqps' }), 'batch', 16)).toEqual({ patch: { batch: 16 }, history: 'push' })
    expect(poolingPatch(s, 'batch', 16)).toEqual({ patch: { batch: 16 }, history: 'push' })
    expect(poolingPatch(s, 'y', 'tok')).toEqual({ patch: { y: 'tok' }, history: 'replace' })
  })
  // The user's rule: a picked metric always wins, the one already shown included.
  it('E2EL p50 picked while it shows is written, so it stays at 16 texts a request', () => {
    const open = { task: 'embedding', model: 'emb' }
    expect(at(open).metric.id).toBe('e2el50')
    const picked = poolingPatch(at(open), 'y', 'e2el50')
    expect(picked).toEqual({ patch: { y: 'e2el50' }, history: 'replace' })
    expect(at({ ...open, y: String(picked?.patch.y), batch: '16' })).toMatchObject({ batch: 16, metric: { id: 'e2el50' } })
  })
  // The same of every other picker whose default another choice moves. Each replaces: nothing on the page changes.
  const INDEX_2: SiteIndex = { generated: '', runs: [
    run({ hw: 'RNGD', n: 4, ver: '1', model: 'a', shapes: ['1024/0#1', '1024/0#16', '512/0#16'] }),
    run({ hw: 'RNGD', n: 4, ver: '1', model: 'b', shapes: ['512/0#16', '512/0#32'] }),
    run({ hw: 'RNGD', n: 4, ver: '1', model: 'a', task: 'rerank', shapes: ['512/0#10'] }),
    run({ hw: 'RNGD', n: 4, ver: '1', model: 'b', task: 'rerank', shapes: ['512/0#10'] }),
    run({ hw: 'RNGD', n: 4, ver: '1', model: '0', task: 'rerank', shapes: ['512/0#10'] }),
  ] }
  const at2 = (settings: Record<string, string>) => resolvePooling(INDEX_2, readPooling(settings)) as PoolingScenario
  it('the input length picked while it shows is written, so it stays when the request changes', () => {
    const open = { task: 'embedding', model: 'a' }
    expect(at2(open).len).toBe(1024)
    expect(at2({ ...open, batch: '16' }).len).toBe(512)
    expect(poolingPatch(at2(open), 'len', 1024)).toEqual({ patch: { len: 1024 }, history: 'replace' })
    expect(at2({ ...open, len: '1024', batch: '16' }).len).toBe(1024)
  })
  it('a length the address names that the request lacks: the one shown instead, picked, is written', () => {
    const lost = at2({ task: 'embedding', model: 'a', batch: '1', len: '512' })
    expect(lost.len).toBe(1024)
    expect(poolingPatch(lost, 'len', 1024)).toEqual({ patch: { len: 1024 }, history: 'replace' })
  })
  it('the request picked while it shows is written, so it stays when the model changes', () => {
    const open = { task: 'embedding', model: 'b' }
    expect([at2(open).batch, at2({ ...open, model: 'a' }).batch]).toEqual([16, 1])
    expect(poolingPatch(at2(open), 'batch', 16)).toEqual({ patch: { batch: 16 }, history: 'replace' })
    expect(at2({ ...open, model: 'a', batch: '16' }).batch).toBe(16)
  })
  it('the model picked while it shows is written, so it stays when the task changes; the ticks stay', () => {
    expect([at2({ task: 'embedding' }).model, at2({ task: 'rerank' }).model]).toEqual(['a', '0'])
    expect(poolingPatch(at2({ task: 'embedding' }), 'model', 'a')).toEqual({ patch: { model: 'a' }, history: 'replace' })
    expect(at2({ task: 'rerank', model: 'a' }).model).toBe('a')
  })
  it('a pick the address already names writes nothing; one it names wrongly is written', () => {
    expect(poolingPatch(at({ task: 'embedding', model: 'emb', y: 'e2el50' }), 'y', 'e2el50')).toBeUndefined()
    expect(poolingPatch(at({ task: 'embedding', model: 'emb', y: 'seq' }), 'y', 'e2el50')).toEqual({ patch: { y: 'e2el50' }, history: 'replace' })
  })
  it('a tick writes view=runs with every tick, in one Back step (Text’s rule, run-list.ts)', () => {
    expect(tickPatch(s.pick, R4_OLD.id, true)).toEqual({ view: 'runs', on: ids([R4, R4_OLD, R8, H100, RTX1]).join('~'), vs: null })
    expect(tickPatch(at({ task: 'embedding', model: 'emb', view: 'runs', on: R8.id }).pick, R8.id, false)).toEqual({ view: 'runs', on: '', vs: null })
  })
})

describe('poolExactLink: the link to these exact runs (D152, C-61)', () => {
  it('writes task, model, request, length, view, ticks, metric and the grid’s run, defaults included; drops the drawer', () => {
    const settings = { task: 'embedding', model: 'emb', drawer: 'x', b: '4', slo: '30', x: 'conc', vs: 'v' }
    const out = poolExactLink(settings, at(settings))
    expect(out).toEqual({
      task: 'embedding', model: 'emb', batch: '1', len: '512', view: 'runs', on: ids([R4, R8, H100, RTX1]).join('~'), y: 'e2el50', table: R4.id,
      b: '4', slo: '30', x: 'conc', vs: 'v',
    })
  })
  it('names the metric shown at either request size, so the link opens on it whatever the default is then', () => {
    for (const [batch, y] of [['1', 'e2el50'], ['16', 'tok']] as const) {
      const settings = { task: 'embedding', model: 'emb', batch }
      const out = poolExactLink(settings, at(settings))
      expect(out).toMatchObject({ batch, y })
      // Opened, and the request then changed: the link's metric stays.
      expect(resolvePooling(INDEX, readPooling({ ...out, batch: batch === '1' ? '16' : '1' }))?.metric.id).toBe(y)
    }
  })
  it('writes the limit when one is asked, and none otherwise', () => {
    expect(poolExactLink({ task: 'embedding', eslo: '0.5' }, at({ task: 'embedding', eslo: '0.5' })).eslo).toBe('0.5')
    expect(poolExactLink({ task: 'embedding', eslo: 'x' }, at({ task: 'embedding', eslo: 'x' })).eslo).toBeUndefined()
  })
})

describe('limitPatch: the E2EL limit field (D152, D157)', () => {
  it('a limit above zero is written, zero, below or an emptied field removes it; each replaces; no change writes nothing', () => {
    const none = at({ task: 'embedding', y: 'e2el50' })
    const set = at({ task: 'embedding', y: 'e2el50', eslo: '0.02' })
    expect(limitPatch(none, 0.02, true)).toEqual({ patch: { eslo: 0.02 }, history: 'replace' })
    expect(limitPatch(set, 0.05, true)).toEqual({ patch: { eslo: 0.05 }, history: 'replace' })
    for (const v of [null, 0, -1]) expect(limitPatch(set, v, true)).toEqual({ patch: { eslo: null }, history: 'replace' })
    expect(limitPatch(set, 0.02, true)).toBeUndefined()
    for (const v of [null, 0]) expect(limitPatch(none, v, true)).toBeUndefined()
  })
  it('a press of + in the empty field starts at one step, not at zero, which is no limit', () => {
    expect(limitPatch(at({ task: 'embedding', y: 'e2el50' }), 0, false)).toEqual({ patch: { eslo: LIMIT_STEP }, history: 'replace' })
    expect(limitPatch(at({ task: 'embedding', y: 'e2el50', eslo: '0.01' }), 0, false)).toEqual({ patch: { eslo: null }, history: 'replace' })
  })
})
