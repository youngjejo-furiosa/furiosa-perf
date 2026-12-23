// Embedding and Rerank's chart (slice 8 task 3, D156-D158), on hand-made runs: the lines, the limit, the Y axis's end,
// the empty sentence and the overlap sentence. The values of the reference runs are held to the source in
// source.test.ts.
import { describe, expect, it } from 'vitest'
import type { LoadedRun, RunSummary, SiteIndex, Value } from '../../data/types'
import { toPoint } from '../../data/point'
import { colourNote, swatchColor } from '../explorer/series'
import { overlapNote, overlapRoom, poolChart, poolChartFacts, poolIdentities, poolLimit, poolLines } from './chart'
import { poolRates } from './rate'
import { poolingView, readPooling, resolvePooling, type PoolingView } from './state'

const run = (id: string, hw: string, n: number, ver: string, task = 'embedding'): RunSummary => ({
  id, kind: 'baseline', task, model: 'emb', model_id: 'org/emb', hw, n, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ver,
  date: '2026-11-03T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes: ['512/0#1', '512/0#10', '8192/0#1'],
})
interface P { conc: number; e2el?: number | null; rps?: number; ok?: boolean; why?: string; isl?: number; batch?: number }
const file = (...ps: P[]): LoadedRun => ({
  details: {},
  points: ps.map((p) =>
    toPoint({
      'Input Tokens': p.isl ?? 512, 'Output Tokens': 0, Concurrent: p.conc, 'Inputs per Request': p.batch ?? 1,
      'Total Throughput(tok/s)': (p.rps ?? p.conc) * 512, 'Sequence Throughput(seq/s)': p.rps ?? p.conc, 'Request Throughput(req/s)': p.rps ?? p.conc,
      'Median E2EL(s)': (p.e2el === undefined ? p.conc / 100 : p.e2el) as Value, 'P99 E2EL(s)': p.conc / 50, active_s: 30, completed: 100, ok: p.ok ?? true, ...(p.why ? { fail_reason: p.why } : {}),
    }),
  ),
})
const R4 = run('r4', 'RNGD', 4, '2026.5.0')
const R8 = run('r8', 'RNGD', 8, '2026.5.0')
const R4_OLD = run('r4old', 'RNGD', 4, '2026.4.0')
const RTX = run('rtx', 'RTX-PRO-6000', 1, '0.12.0')
const H100 = run('h100', 'H100-80GB-HBM3', 1, '0.12.0')
const view = (files: Record<string, LoadedRun>, settings: Record<string, string> = {}, runs = [R4, R8, R4_OLD, RTX, H100].filter((r) => files[r.id])) => {
  const loaded = new Map(Object.entries(files))
  const index = { generated: '', runs } as SiteIndex
  const s = resolvePooling(index, readPooling({ task: 'embedding', view: 'runs', on: runs.map((r) => r.id).join('~'), ...settings }))
  if (!s) throw new Error('no view')
  const v: PoolingView = poolingView(s, loaded)
  return { v, loaded, lines: poolLines(v, loaded) }
}

describe('poolLines', () => {
  it('a point is [concurrency, value, concurrency], in concurrency order; a failed one and one with no value are left out', () => {
    const { lines } = view({ r4: file({ conc: 4 }, { conc: 1 }, { conc: 2, ok: false }, { conc: 8, e2el: null }, { conc: 16 }) }, { y: 'e2el50' })
    expect(lines[0]?.points).toEqual([[1, 0.01, 1], [4, 0.04, 4], [16, 0.16, 16]])
  })
  it('a concurrency recorded twice is read at its first record, even where that one failed', () => {
    const { lines } = view({ r4: file({ conc: 1, e2el: 0.5 }, { conc: 1, e2el: 0.7 }, { conc: 2, ok: false }, { conc: 2 }) }, { y: 'e2el50' })
    expect(lines[0]?.points).toEqual([[1, 0.5, 1]])
  })
  it('a run whose file is not in has no line, and the lines drawn keep the colours they will have beside it', () => {
    const { v, loaded } = view({ r4: file({ conc: 1 }), r8: file({ conc: 1 }) })
    loaded.delete('r4')
    const lines = poolLines(v, loaded)
    expect(lines.map((l) => l.id)).toEqual(['r8'])
    expect(lines[0]?.identity).toEqual({ brand: true, shade: 2 })
    expect([...poolIdentities(v)].map(([id, i]) => [id, i.shade])).toEqual([['r4', 1], ['r8', 2]])
  })
})

describe('the E2EL limit (D157; a reference line since 22 Dec)', () => {
  const files = { r4: file({ conc: 1 }, { conc: 16 }), rtx: file({ conc: 2 }, { conc: 64 }) }
  it('its value and its name, and no series: the kit is handed the runs alone', () => {
    const { v, lines, loaded } = view(files, { y: 'e2el50', eslo: '0.02' })
    const c = poolChart(v, lines, loaded)
    expect(c.limit).toEqual({ value: 0.02, name: 'E2EL limit 0.02 s' })
    expect(c.series.map((s) => s.id)).toEqual(['r4', 'rtx'])
  })
  it('on the three lower-is-better metrics, Run duration included, and on no other; none without a limit', () => {
    for (const y of ['e2el50', 'e2el99', 'duration']) {
      const { v, lines } = view(files, { y, eslo: '0.02' })
      expect(poolLimit(v, lines)?.name, y).toBe('E2EL limit 0.02 s')
    }
    for (const y of ['tok', 'reqps']) {
      const { v, lines } = view(files, { y, eslo: '0.02' })
      expect(poolLimit(v, lines), y).toBeUndefined()
    }
    const { v, lines } = view(files, { y: 'e2el50' })
    expect(poolLimit(v, lines)).toBeUndefined()
  })
  it('never alone: left out when no run has a value', () => {
    const { v, lines, loaded } = view({ r4: file({ conc: 1, ok: false }) }, { y: 'e2el50', eslo: '0.02' })
    expect(poolLimit(v, lines)).toBeUndefined()
    expect(poolChart(v, lines, loaded).empty).toBeDefined()
  })
  it('the Y axis’s end is given only where the limit is above every value, and is above the limit', () => {
    const high = view(files, { y: 'e2el50', eslo: '2' })
    expect(poolChart(high.v, high.lines, high.loaded).yMax).toBeCloseTo(2.1, 12)
    // 0.64 is the highest value: at it or below, the kit's own axis.
    for (const eslo of ['0.02', '0.64']) {
      const low = view(files, { y: 'e2el50', eslo })
      expect(poolChart(low.v, low.lines, low.loaded).yMax, eslo).toBeUndefined()
    }
    const none = view(files, { y: 'tok', eslo: '1e9' })
    expect(poolChart(none.v, none.lines, none.loaded).yMax).toBeUndefined()
  })
})

describe('the direction and the empty sentence (D163)', () => {
  it('better follows the metric', () => {
    const f = { r4: file({ conc: 1 }) }
    const a = view(f, { y: 'tok' })
    const b = view(f, { y: 'duration' })
    expect(poolChart(a.v, a.lines, a.loaded).better).toBe('higher')
    expect(poolChart(b.v, b.lines, b.loaded).better).toBe('lower')
  })
  const empty = (files: Record<string, LoadedRun>, settings: Record<string, string> = {}) => {
    const { v, lines, loaded } = view(files, settings)
    return poolChart(v, lines, loaded).empty
  }
  it('every point failed: the sentence, and the reason only when every failed point gives the same one', () => {
    const why = "The input is longer than the model's limit."
    expect(empty({ r4: file({ conc: 1, ok: false, why }, { conc: 2, ok: false, why }) })).toBe(`Every run failed at this input length: ${why}`)
    expect(empty({ r4: file({ conc: 1, ok: false, why: 'timed out' }) })).toBe('Every run failed at this input length: timed out.')
    expect(empty({ r4: file({ conc: 1, ok: false, why }, { conc: 2, ok: false }) })).toBe('Every run failed at this input length.')
    expect(empty({ r4: file({ conc: 1, ok: false, why }), rtx: file({ conc: 1, ok: false, why: 'Timed out.' }) })).toBe('Every run failed at this input length.')
  })
  it('a dated name is closed by its comma before the sentence goes on', () => {
    const twice = [R4, { ...R4, id: 'r4b', date: '2026-12-01T03:00:00+00:00' }]
    const bad = file({ conc: 1, ok: false })
    const { v, lines, loaded } = view({ r4: bad, r4b: file({ conc: 1, isl: 8192 }) }, { len: '512' }, twice)
    expect(poolChart(v, lines, loaded).empty).toBe('Only RNGD ×4, measured 3 Nov 2026, was measured at this input length, and it failed.')
    const both = view({ r4: bad, r4b: bad, rtx: file({ conc: 1, isl: 8192 }) }, { len: '512' }, [...twice, RTX])
    expect(poolChart(both.v, both.lines, both.loaded).empty).toBe('Only RNGD ×4, measured 1 Dec 2026, and RNGD ×4, measured 3 Nov 2026, were measured at this input length, and both failed.')
  })
  it('a run never measured there did not fail: what failed is named, or counted past two, and the rest said not to be measured, in one sentence', () => {
    const why = "The input is longer than the model's limit."
    const failed = (reason?: string) => file({ conc: 1, ok: false, ...(reason ? { why: reason } : {}) }, { conc: 2, ok: false, ...(reason ? { why: reason } : {}) })
    const elsewhere = file({ conc: 1, isl: 8192 })
    const at = 'at this input length'
    expect(empty({ r4: failed(why), rtx: elsewhere, h100: elsewhere })).toBe(`Only RNGD ×4 was measured ${at}, and it failed: ${why}`)
    expect(empty({ r4: failed(), rtx: elsewhere })).toBe(`Only RNGD ×4 was measured ${at}, and it failed.`)
    expect(empty({ r4: failed(why), r8: elsewhere, h100: failed(why) })).toBe(`Only RNGD ×4 and H100 80GB HBM3 ×1 were measured ${at}, and both failed: ${why}`)
    expect(empty({ r4: failed(why), r8: elsewhere, h100: failed('Timed out.') })).toBe(`Only RNGD ×4 and H100 80GB HBM3 ×1 were measured ${at}, and both failed.`)
    expect(empty({ r4: failed(why), r8: failed(why), rtx: failed(why), h100: elsewhere })).toBe(`Only 3 of the 4 ticked runs were measured ${at}, and all 3 failed: ${why}`)
    expect(empty({ r4: failed(why), rtx: failed(why) })).toBe(`Every run failed ${at}: ${why}`)
  })
  it('one that has this length on another request: the sentence is of the request too', () => {
    const other = file({ conc: 1, batch: 16 })
    expect(empty({ r4: file({ conc: 1, ok: false }), rtx: other })).toBe('Only RNGD ×4 was measured at this input length and request, and it failed.')
    expect(empty({ r4: file({ conc: 1, batch: 16, isl: 8192 }), rtx: other, h100: file({ conc: 1, isl: 8192 }) }, { batch: '1', len: '512' })).toBe('No ticked run was measured at this input length and request.')
  })
  it('no point there at all is not a failure', () => {
    expect(empty({ r4: file({ conc: 1, isl: 8192 }) })).toBe('No ticked run was measured at this input length.')
  })
  it('none where a line is drawn', () => expect(empty({ r4: file({ conc: 1 }) })).toBeUndefined())
})

describe('overlapNote (D156)', () => {
  const same = file({ conc: 1 }, { conc: 2 })
  it('names the runs with equal values at every concurrency, by their short names', () => {
    const { lines } = view({ r4: same, rtx: same, h100: same }, { y: 'reqps' })
    expect(overlapNote(lines)).toBe('RNGD ×4, H100 80GB HBM3 ×1 and RTX PRO 6000 ×1 have the same values here, so their lines overlap.')
  })
  it('one point apart, or one concurrency fewer: no sentence', () => {
    expect(overlapNote(view({ r4: same, rtx: file({ conc: 1 }, { conc: 2, rps: 1.9 }) }, { y: 'reqps' }).lines)).toBeUndefined()
    expect(overlapNote(view({ r4: same, rtx: file({ conc: 1 }) }, { y: 'reqps' }).lines)).toBeUndefined()
  })
  it('three names that hold commas are told apart by ";"', () => {
    const { lines } = view({ r4: same, r4old: same, rtx: same }, { y: 'reqps' })
    expect(overlapNote(lines)).toBe('RNGD ×4, 2026.5.0; RNGD ×4, 2026.4.0; and RTX PRO 6000 ×1 have the same values here, so their lines overlap.')
  })
  it('a name that holds a comma is closed by one before the sentence goes on; a plain list of three is not', () => {
    expect(overlapNote(view({ r4: same, r4old: same }, { y: 'reqps' }).lines)).toBe('RNGD ×4, 2026.5.0, and RNGD ×4, 2026.4.0, have the same values here, so their lines overlap.')
    expect(overlapNote(view({ r4: same, rtx: same, h100: same }, { y: 'reqps' }).lines)).not.toContain(', have')
  })
  it('dated names, each closed by its comma', () => {
    const twice = [R4, { ...R4, id: 'r4b', date: '2026-12-01T03:00:00+00:00' }]
    expect(overlapNote(view({ r4: same, r4b: same }, { y: 'reqps' }, twice).lines)).toBe(
      'RNGD ×4, measured 1 Dec 2026, and RNGD ×4, measured 3 Nov 2026, have the same values here, so their lines overlap.',
    )
  })
  it('two groups, a sentence each; runs with nothing drawn overlap nothing', () => {
    const other = file({ conc: 1, rps: 9 })
    expect(overlapNote(view({ r4: same, r8: other, rtx: same, h100: other }, { y: 'reqps' }).lines)).toBe(
      'RNGD ×4 and RTX PRO 6000 ×1 have the same values here, so their lines overlap. So do RNGD ×8 and H100 80GB HBM3 ×1.',
    )
    const failed = file({ conc: 1, ok: false })
    expect(overlapNote(view({ r4: failed, rtx: failed }).lines)).toBeUndefined()
  })
  it('its room is the longest sentence any metric of the task brings, so a metric change moves nothing under it', () => {
    const { v, loaded } = view({ r4: file({ conc: 1, e2el: 0.1 }), rtx: file({ conc: 1, e2el: 0.2 }) }, { y: 'e2el50' })
    expect(overlapNote(poolLines(v, loaded))).toBeUndefined()
    expect(overlapRoom(v, loaded)).toBe('RNGD ×4 and RTX PRO 6000 ×1 have the same values here, so their lines overlap.')
  })
  it('its room is there at every length and request of the runs drawn, so choosing one moves nothing either (slice 8 task 8)', () => {
    const files = { r4: file({ conc: 1 }, { conc: 1, isl: 8192, ok: false }), rtx: file({ conc: 1 }, { conc: 1, isl: 8192, ok: false }) }
    const at = view(files, { len: '512' })
    const failed = view(files, { len: '8192' })
    expect(overlapNote(failed.lines)).toBeUndefined()
    expect(overlapRoom(failed.v, failed.loaded)).toBe(overlapRoom(at.v, at.loaded))
    expect(overlapRoom(at.v, at.loaded)).toBeDefined()
    // A narrow page keeps only the room of the length shown.
    expect([overlapRoom(at.v, at.loaded, true) === undefined, overlapRoom(failed.v, failed.loaded, true)]).toEqual([false, undefined])
  })
})

describe('the shared-colour sentence with no Batches on the page', () => {
  it('names exactly the runs that share a shade, and the read-out alone', () => {
    const f = file({ conc: 1 })
    const { lines } = view({ r4: f, r8: f, r4old: f, rtx: f })
    expect(colourNote(lines, 'no-batches')).toBe(
      'RNGD ×4, 2026.4.0, and RNGD ×8, 2026.5.0, are drawn in the same colour. The chart has two shades for each hardware. The read-out names each line.',
    )
    expect(colourNote(view({ r4: f, rtx: f }).lines, 'no-batches')).toBeUndefined()
  })
})

describe('poolChartFacts', () => {
  it('each run with its colour and its points as [concurrency, x, y]; the limit apart from the runs', () => {
    const { v, lines, loaded } = view({ r4: file({ conc: 1 }, { conc: 2 }) }, { y: 'e2el50', eslo: '5' })
    const facts = poolChartFacts(v, lines, poolChart(v, lines, loaded), poolRates(v, loaded))
    expect(facts.rates).toEqual({ rated: [], without: [], unknown: ['r4'], mixed: false, perUser: false })
    expect(facts.series).toEqual([{ run: 'r4', name: 'RNGD ×4, 2026.5.0', color: swatchColor({ brand: true, shade: 1 }), brand: true, points: [[1, 1, 0.01], [2, 2, 0.02]] }])
    expect(facts).toMatchObject({ task: 'embedding', model: 'emb', len: 512, batch: 1, y: 'e2el50', better: 'lower', limit: { name: 'E2EL limit 5 s', value: 5 } })
    expect(facts.yMax).toBeCloseTo(5.25, 12)
  })
})
