// Embedding and Rerank's files (slice 8 task 6, D162), on hand-made runs: the file name, the picture's words, the CSV's
// rows and what it says of a mark or a failure, and when each can be written. The reference runs' values are held to the
// served files in source.test.ts.
import { describe, expect, it } from 'vitest'
import type { LoadedRun, RunSummary, SiteIndex } from '../../data/types'
import { toPoint } from '../../data/point'
import { poolFiles, poolFileName } from './export'
import { poolingView, readPooling, resolvePooling } from './state'

const run = (id: string, hw: string, n: number, ver: string, task: string, shapes: string[], over: Partial<RunSummary> = {}): RunSummary => ({
  id, kind: 'baseline', task, model: 'emb', model_id: 'org/emb', hw, n, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ver,
  date: '2026-11-03T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes, ...over,
})
// `text`: the tokens the server counted per text (the input length by default).
// `rate`: what the point's own command sets, its concurrency by default; 'none', a command without a rate; null, no command.
interface P { conc: number; isl?: number; batch?: number; text?: number; rps?: number; ok?: boolean; why?: string; rate?: number | 'none' | null }
const file = (...ps: P[]): LoadedRun => ({
  details: {
    commands: Object.fromEntries(
      ps.flatMap((p) => (p.rate === null ? [] : [[`${p.isl ?? 512}/0#${p.batch ?? 1}/${p.conc}`, `vllm bench serve --max-concurrency ${p.conc}${p.rate === 'none' ? '' : ` --request-rate ${p.rate ?? p.conc}`}`]])),
    ),
  },
  points: ps.map((p) => {
    const rps = p.rps ?? p.conc
    const seq = rps * (p.batch ?? 1)
    return toPoint({
      'Input Tokens': p.isl ?? 512, 'Output Tokens': 0, Concurrent: p.conc, 'Inputs per Request': p.batch ?? 1,
      'Total Throughput(tok/s)': seq * (p.text ?? p.isl ?? 512), 'Sequence Throughput(seq/s)': seq, 'Request Throughput(req/s)': rps,
      'Median E2EL(s)': p.conc / 300, 'P99 E2EL(s)': p.conc / 50, active_s: 30, completed: 100, ok: p.ok ?? true, ...(p.why ? { fail_reason: p.why } : {}),
    })
  }),
})
const GENERATED = '2026-12-14T03:00:00+00:00'
const files = (loaded: Record<string, LoadedRun>, settings: Record<string, string> = {}, state: { files?: 'loading' | 'ready' | 'failed'; refreshing?: boolean; model?: string } = {}) => {
  const task = settings.task ?? 'embedding'
  const shapes = [...new Set(Object.values(loaded).flatMap((f) => f.points.map((p) => `${p.isl}/0#${p.batch}`)))]
  const model = state.model ?? 'emb'
  const all = [
    run('r4', 'RNGD', 4, '2026.5.0', task, shapes, { model }),
    run('r8', 'RNGD', 8, '2026.5.0', task, shapes, { model, date: '2026-11-05T03:00:00+00:00' }),
    run('r2', 'RNGD', 2, '2026.4.0', task, shapes, { model }),
    run('rtx', 'RTX-PRO-6000', 1, '0.12.0', task, shapes, { model, date: '2026-11-10T03:00:00+00:00' }),
  ].filter((r) => loaded[r.id])
  const s = resolvePooling({ generated: GENERATED, runs: all } as SiteIndex, readPooling({ task, view: 'runs', on: all.map((r) => r.id).join('~'), ...settings }))
  if (!s) throw new Error('no view')
  const have = new Map(Object.entries(loaded))
  const v = poolingView(s, have)
  return { v, f: poolFiles(v, have, GENERATED, { files: state.files ?? 'ready', refreshing: state.refreshing ?? false }) }
}
const rows = (csv: string | undefined) => (csv ?? '').replace(/^\uFEFF/, '').split('\r\n')
const two = { r4: file({ conc: 1 }, { conc: 4 }), rtx: file({ conc: 1, rps: 0.9 }, { conc: 4, rps: 3.7 }) }

describe('the file name (D162): <model>_<task>_isl<length>_b<request>_<metric>_vs_conc', () => {
  it('carries the length, which the old name left out, and the request; the one name for all three kinds', () => {
    const { v } = files(two, { y: 'e2el50' })
    expect(poolFileName(v, 'svg')).toBe('emb_embedding_isl512_b1_e2el50_vs_conc.svg')
    expect(poolFileName(v, 'png')).toBe('emb_embedding_isl512_b1_e2el50_vs_conc.png')
    expect(poolFileName(v, 'csv')).toBe('emb_embedding_isl512_b1_e2el50_vs_conc.csv')
    const other = files({ r4: file({ conc: 1, isl: 8192, batch: 50 }) }, { task: 'rerank' }, { model: 'BAAI/bge m3' })
    expect(poolFileName(other.v, 'svg')).toBe('BAAI-bge-m3_rerank_isl8192_b50_seq_vs_conc.svg')
  })
})

describe('the picture’s words: the head, the conditions, the lines under the chart', () => {
  it('the metric; the model, task, length and request; the runs, their dates and the data’s', () => {
    const { f } = files(two, { y: 'tok' })
    expect(f.picture.text.lines).toEqual([
      'Total TPS',
      'emb, Embedding, ISL 512, 1 text / request',
      'RNGD ×4, furiosa-llm 2026.5.0; RTX PRO 6000 ×1, vLLM 0.12.0. Failed points are left off the lines. Runs measured 3 Nov and 10 Nov 2026. Data as of 14 Dec 2026.',
    ])
    expect(f.picture.text.rack).toBeUndefined()
    expect(f.picture.text.notes).toEqual([])
    // A run's name breaks last, where a line of the picture wraps.
    expect(f.picture.text.parts[2].filter((p) => p.whole).map((p) => p.text)).toEqual(['RNGD ×4, furiosa-llm 2026.5.0', 'RTX PRO 6000 ×1, vLLM 0.12.0'])
    expect(f.picture.text.parts.map((ps) => ps.map((p) => p.text).join(''))).toEqual([...f.picture.text.lines])
  })
  it('the E2EL limit in the conditions wherever its line is drawn, since the line’s own words may find no clear place', () => {
    const on = files(two, { y: 'e2el50', eslo: '0.02' }).f
    expect(on.picture.limit?.name).toBe('E2EL limit 0.02 s')
    expect(on.picture.text.lines[2]).toMatch(/ E2EL limit 0\.02 s\.$/)
    for (const settings of [{ y: 'tok', eslo: '0.02' }, { y: 'e2el50' }] as Record<string, string>[]) {
      const off = files(two, settings).f
      expect(off.picture.limit).toBeUndefined()
      expect(off.picture.text.lines[2]).not.toContain('limit')
    }
  })
  it('the shared-colour sentence without the read-out a file does not have; the overlap sentence as on the page', () => {
    const { f } = files({ r4: file({ conc: 1 }, { conc: 4 }), r8: file({ conc: 1 }, { conc: 4 }), r2: file({ conc: 1 }, { conc: 4 }) })
    expect(f.picture.text.notes).toEqual([
      'RNGD ×2, 2026.4.0, and RNGD ×8, 2026.5.0, are drawn in the same colour. The chart has two shades for each hardware.',
      'RNGD ×2, RNGD ×4 and RNGD ×8 have the same values here, so their lines overlap.',
    ])
  })
})

describe('the CSV: the grid’s run at every length and concurrency', () => {
  it('what it is, then the head, then a row for each length: unrounded values, "failed" for a failed point, empty where there is none', () => {
    const { f } = files({ r4: file({ conc: 1, rps: 1 / 3 }, { conc: 4, ok: false, why: 'Out of memory.' }, { conc: 2, isl: 8192, rps: 1.7 }), rtx: file({ conc: 8 }) }, { y: 'tok' })
    expect(rows(f.csv.text())).toEqual([
      '"emb, Embedding, 1 text / request"',
      '"RNGD ×4, furiosa-llm 2026.5.0"',
      'Run measured 3 Nov 2026. Data as of 14 Dec 2026.',
      'Every length × concurrency: Total TPS',
      '',
      'Input length,b1,b2,b4,b8',
      `512,${(1 / 3) * 512},,failed,`,
      `8192,,${1.7 * 8192},,`,
      '',
      'ISL 512 at b1. The server answered 0.333 of the 1 requests sent each second.',
      'ISL 512 at b4. Failed: Out of memory.',
      'ISL 8192 at b2. The server answered 1.70 of the 2 requests sent each second.',
      '',
    ])
  })
  it('a missed load is said against the rate the point was sent at, and only where it was sent at one', () => {
    const { f } = files({ r4: file({ conc: 8, rps: 12, rate: 20 }, { conc: 16, rps: 10, rate: 10 }, { conc: 32, rps: 5, rate: 'none' }, { conc: 64, rps: 5, rate: null }) })
    expect(rows(f.csv.text()).slice(7)).toEqual(['', 'ISL 512 at b8. The server answered 12 of the 20 requests sent each second.', ''])
  })
  it('its run is the grid’s, with that run’s date alone', () => {
    const { f } = files(two, { table: 'rtx' })
    expect(rows(f.csv.text()).slice(1, 3)).toEqual(['"RTX PRO 6000 ×1, vLLM 0.12.0"', 'Run measured 10 Nov 2026. Data as of 14 Dec 2026.'])
  })
  it('each mark once for the concurrencies that share it; a row that failed whole says so once; no mark, no line', () => {
    const cut = [1, 2, 4].map((conc) => ({ conc, isl: 8192, text: conc === 1 ? 4916 : 4915 }))
    const whole = [1, 2, 4].map((conc) => ({ conc, isl: 16384, ok: false, why: 'too long' }))
    const { f } = files({ r4: file({ conc: 1 }, ...cut, ...whole) })
    expect(rows(f.csv.text()).slice(9)).toEqual([
      '',
      'ISL 8192 at b1. The server cut each text to 4916 tokens.',
      'ISL 8192 at b2 and b4. The server cut each text to 4915 tokens.',
      'ISL 16384 at every concurrency. Failed: too long.',
      '',
    ])
    expect(rows(files({ r4: file({ conc: 1 }) }, { y: 'tok' }).f.csv.text()).slice(5)).toEqual(['Input length,b1', '512,512', ''])
  })
})

describe('when each can be written, and why not', () => {
  it('both once the files are in; neither while any is on its way, or one failed', () => {
    expect(files(two).f).toMatchObject({ ready: { picture: true, csv: true }, why: undefined })
    expect(files(two, {}, { refreshing: true }).f).toMatchObject({ ready: { picture: false, csv: false }, why: 'Waiting for the run files.' })
    expect(files(two, {}, { files: 'failed' }).f).toMatchObject({ ready: { picture: false, csv: false }, why: 'The run files could not be loaded.' })
  })
  it('no run ticked: neither', () => {
    expect(files(two, { on: '' }).f).toMatchObject({ ready: { picture: false, csv: false }, why: 'No run is drawn.' })
  })
  it('the grid’s run has no point at the request: no CSV, and the menu says why; nothing measured at all: neither', () => {
    const some = { r4: file({ conc: 1 }, { conc: 4, batch: 16 }), r8: file({ conc: 1 }) }
    const f = files(some, { batch: '16', table: 'r8' }).f
    expect(f).toMatchObject({ ready: { picture: true, csv: false }, why: "The table's run wasn't measured at 16 texts / request." })
    expect(f.csv.text()).toBe('')
    expect(files(some, { batch: '16', on: 'r8' }).f).toMatchObject({ ready: { picture: false, csv: false }, why: 'No measured point to draw.' })
    expect(files(some, { batch: '16' }).f).toMatchObject({ ready: { picture: true, csv: true }, why: undefined })
  })
  it('every point failed at this length: the table alone', () => {
    expect(files({ r4: file({ conc: 1, ok: false }) }).f).toMatchObject({ ready: { picture: false, csv: true }, why: 'No measured point to draw.' })
  })
})

it('no "·" in anything a file says or is called', () => {
  for (const y of ['tok', 'e2el50']) {
    const { v, f } = files({ ...two, r8: file({ conc: 1 }), r2: file({ conc: 1 }) }, { y, eslo: '0.02' })
    expect([...f.picture.text.lines, ...f.picture.text.notes, f.csv.text(), poolFileName(v, 'svg')].join('\n')).not.toContain('·')
  }
})
