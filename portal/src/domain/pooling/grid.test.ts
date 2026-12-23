// Embedding and Rerank's grid (slice 8 task 4, D159, D160), on hand-made runs: which run a cell's multiple is over and
// which way it is turned, the marks and their 90 % edges, what a failed cell says, the row that failed whole, and one
// cell's figures. The reference runs are held to the served files in source.test.ts.
import { describe, expect, it } from 'vitest'
import type { LoadedRun, RunSummary, SiteIndex, Value } from '../../data/types'
import { toPoint } from '../../data/point'
import { cellTip, gridAgainst, gridLine, poolGrid, type GridCell } from './grid'
import { poolingPatch, poolingView, readPooling, resolvePooling } from './state'

const run = (id: string, hw: string, n: number, ver: string, task: string, shapes: string[]): RunSummary => ({
  id, kind: 'baseline', task, model: 'emb', model_id: 'org/emb', hw, n, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ver,
  date: '2026-11-03T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes,
})
// `text`: the tokens the server counted per text (the input length by default).
// `rate`: what the point's own command sets, its concurrency by default; 'none', a command without a rate; null, no command.
interface P { conc: number; isl?: number; batch?: number; text?: number; rps?: number; e2el?: number | null; ok?: boolean; why?: string; rate?: number | 'inf' | 'none' | null }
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
      'Median E2EL(s)': (p.e2el === undefined ? p.conc / 100 : p.e2el) as Value, 'P99 E2EL(s)': p.conc / 50, active_s: 30, completed: 100, ok: p.ok ?? true, ...(p.why ? { fail_reason: p.why } : {}),
    })
  }),
})
const grid = (files: Record<string, LoadedRun>, settings: Record<string, string> = {}, task = 'embedding', more: (shapes: string[]) => RunSummary[] = () => []) => {
  const shapes = [...new Set(Object.values(files).flatMap((f) => f.points.map((p) => `${p.isl}/0#${p.batch}`)))]
  const all = [
    run('r4', 'RNGD', 4, '2026.5.0', task, shapes),
    run('r8', 'RNGD', 8, '2026.5.0', task, shapes),
    run('h100', 'H100-80GB-HBM3', 1, '0.12.0', task, shapes),
    run('rtx', 'RTX-PRO-6000', 1, '0.12.0', task, shapes),
    ...more(shapes),
  ].filter((r) => files[r.id])
  const loaded = new Map(Object.entries(files))
  const s = resolvePooling({ generated: '', runs: all } as SiteIndex, readPooling({ task, view: 'runs', on: all.map((r) => r.id).join('~'), ...settings }))
  if (!s) throw new Error('no view')
  const v = poolingView(s, loaded)
  return { v, loaded, g: poolGrid(v, loaded) }
}
const cells = (g: ReturnType<typeof grid>['g'], row = 0): readonly GridCell[] => g?.rows[row]?.cells ?? []
const multiples = (g: ReturnType<typeof grid>['g'], row = 0) => cells(g, row).map((c) => (c.kind === 'value' ? c.multiple?.text : c.kind))

describe('the grid’s shape', () => {
  it('a row for each length of the request, a column for each concurrency any drawn run measured there; the chart’s length marked; a point the run lacks is none', () => {
    const { v, g } = grid({ r4: file({ conc: 1 }, { conc: 4 }, { conc: 2, isl: 8192 }), rtx: file({ conc: 3 }, { conc: 64, batch: 16 }) }, { y: 'tok' })
    expect(g?.heads).toEqual(['b1', 'b2', 'b3', 'b4'])
    expect(g?.rows.map((r) => [r.label, r.selected])).toEqual([['512', true], ['8192', false]])
    expect(cells(g).map((c) => c.kind)).toEqual(['value', 'none', 'none', 'value'])
    expect(gridLine(v)).toBe('Total TPS, 1 text / request')
  })
  it('the run follows `table`, else the first drawn; nothing before its file is in', () => {
    const files = { r4: file({ conc: 1 }), rtx: file({ conc: 1 }) }
    expect(grid(files).g?.run.id).toBe('r4')
    expect(grid(files, { table: 'rtx' }).g?.run.id).toBe('rtx')
    expect(grid(files, { table: 'gone' }).g?.run.id).toBe('r4')
    const { v } = grid(files)
    expect(poolGrid(v, new Map())).toBeUndefined()
  })
  it('choosing a run replaces `table`; the one shown, or one not drawn, writes nothing', () => {
    const { v } = grid({ r4: file({ conc: 1 }), rtx: file({ conc: 1 }) })
    expect(poolingPatch(v, 'table', 'rtx')).toEqual({ patch: { table: 'rtx' }, history: 'replace' })
    expect(poolingPatch(v, 'table', 'h100')).toBeUndefined()
    expect(poolingPatch(grid({ r4: file({ conc: 1 }), rtx: file({ conc: 1 }) }, { table: 'r4' }).v, 'table', 'r4')).toBeUndefined()
  })
  // A pick always wins (the user's rule, 23 Dec), the run already shown included.
  it('the run shown by default, picked, is written, so a run ticked before it in the list doesn’t take its place', () => {
    const files = { r4: file({ conc: 1 }), r8: file({ conc: 1 }), rtx: file({ conc: 1 }) }
    const on = { on: 'r8~rtx' }
    expect(grid(files, on).g?.run.id).toBe('r8')
    expect(poolingPatch(grid(files, on).v, 'table', 'r8')).toEqual({ patch: { table: 'r8' }, history: 'replace' })
    expect(grid(files).g?.run.id).toBe('r4')
    expect(grid(files, { table: 'r8' }).g?.run.id).toBe('r8')
  })
})

describe('the multiple', () => {
  const files = { r4: file({ conc: 4, rps: 4, e2el: 0.1 }), r8: file({ conc: 4, rps: 2, e2el: 0.4 }), h100: file({ conc: 4, rps: 3.8, e2el: 0.05 }), rtx: file({ conc: 4, rps: 1, e2el: 1 }) }
  it('is over the first drawn run of another hardware, never one of the same', () => {
    const against = ({ v, loaded }: ReturnType<typeof grid>) => gridAgainst(v, loaded)?.id
    expect(against(grid(files))).toBe('h100')
    expect(against(grid(files, { table: 'rtx' }))).toBe('r4')
    expect(against(grid({ r4: files.r4, r8: files.r8 }))).toBeUndefined()
  })
  it('is turned so that above 1 is better, and the sentence says so on a latency', () => {
    const tps = grid(files, { y: 'tok' })
    expect(cells(tps.g)[0]).toMatchObject({ multiple: { text: '1.05×', below: false } })
    expect(tps.g?.note).toBe('Each multiple is RNGD ×4 over H100 80GB HBM3 ×1.')
    const e2el = grid(files, { y: 'e2el50' })
    expect(cells(e2el.g)[0]).toMatchObject({ multiple: { k: 0.5, text: '0.50×', below: true } })
    expect(e2el.g?.note).toBe('Each multiple is RNGD ×4 over H100 80GB HBM3 ×1. It is turned so that above 1× is better.')
  })
  it('is there only where both points are measured and above zero', () => {
    const { g } = grid({
      r4: file({ conc: 1 }, { conc: 2, ok: false }, { conc: 4 }, { conc: 8, e2el: 0 }, { conc: 16, e2el: null }, { conc: 32 }),
      rtx: file({ conc: 1 }, { conc: 2 }, { conc: 4, ok: false }, { conc: 8 }, { conc: 16 }),
    }, { y: 'e2el50' })
    expect(multiples(g)).toEqual(['1.00×', 'failed', undefined, undefined, undefined, undefined])
  })
  it('"1.00×" is not muted, whichever side of 1 it was rounded from; with no other hardware there is none, and it is said', () => {
    expect(cells(grid({ r4: file({ conc: 1, rps: 0.998 }), rtx: file({ conc: 1, rps: 1 }) }, { y: 'tok' }).g)[0]).toMatchObject({ multiple: { text: '1.00×', below: false } })
    const one = grid({ r4: file({ conc: 1 }), r8: file({ conc: 1 }) }).g
    expect(multiples(one)).toEqual([undefined])
    expect(one?.note).toBe('No run of another hardware is drawn, so there is no multiple.')
  })
})

describe('the marks (D160)', () => {
  it('truncated under 90 % of the input length, not at it; the rounded count is the cell’s own', () => {
    const { g } = grid({ r4: file({ conc: 1, isl: 1000, text: 900 }, { conc: 2, isl: 1000, text: 899 }, { conc: 4, isl: 1000, text: 491.6 }) })
    expect(cells(g).map((c) => (c.kind === 'value' ? c.truncated?.text : c.kind))).toEqual([undefined, '↓899 tok', '↓492 tok'])
  })
  it('missed load under 90 % of the rate sent, not at it; on Embedding at one text alone', () => {
    const ps: P[] = [{ conc: 10, rps: 9 }, { conc: 20, rps: 17.9 }, { conc: 30, rps: 0 }]
    expect(cells(grid({ r4: file(...ps) }).g).map((c) => (c.kind === 'none' ? '' : c.missed?.text))).toEqual([undefined, '17.9 RPS', undefined])
    expect(cells(grid({ r4: file(...ps.map((p) => ({ ...p, batch: 16 }))) }).g).every((c) => c.kind !== 'none' && !c.missed)).toBe(true)
    expect(cells(grid({ r4: file(...ps) }, {}, 'rerank').g).every((c) => c.kind !== 'none' && !c.missed)).toBe(true)
  })
  it('exactly 90 % of the rate sent is not missed, whatever the fraction does to it in binary; just under it is', () => {
    // 13 × 0.9 is 11.700000000000001 here, and 11.7 / 13 is 0.8999999999999999.
    const { g } = grid({ r4: file({ conc: 1, rate: 13, rps: 11.7 }, { conc: 2, rate: 13, rps: 11.699 }, { conc: 4, rate: 0.7, rps: 0.63 }, { conc: 8, rate: 0.7, rps: 0.6299 }) })
    expect(cells(g).map((c) => (c.kind === 'none' ? '' : c.missed?.achieved))).toEqual([undefined, 11.699, undefined, 0.6299])
  })
  it('missed load is read against the rate the point was sent at, never its concurrency; none where it was sent without one, or none is recorded', () => {
    const { g } = grid({ r4: file({ conc: 4, rate: 20, rps: 12 }, { conc: 16, rate: 10, rps: 10 }, { conc: 32, rate: 'inf', rps: 5 }, { conc: 64, rate: 'none', rps: 5 }, { conc: 128, rate: null, rps: 5 }) }, { y: 'tok' })
    expect(cells(g).map((c) => (c.kind === 'none' ? '' : c.missed))).toEqual([{ achieved: 12, sent: 20, text: '12 RPS' }, undefined, undefined, undefined, undefined])
    expect(cells(g)[0]).toHaveProperty('said', '6,144, 12 of 20 RPS answered')
  })
  it('are read on a failed point too, which gives its reason, or none, and no value', () => {
    const { g } = grid({ r4: file({ conc: 1 }, { conc: 20, rps: 5, isl: 512, text: 100, ok: false, why: 'Timed out.' }, { conc: 30, ok: false }) })
    expect(cells(g)[1]).toMatchObject({ kind: 'failed', reason: 'Timed out.', truncated: { to: 100 }, missed: { achieved: 5, sent: 20 } })
    expect(cells(g)[1]).toHaveProperty('said', 'failed: Timed out, 5 of 20 RPS answered, each text cut to 100 tokens')
    expect(cells(g)[2]).toMatchObject({ kind: 'failed', reason: undefined, said: 'failed' })
  })
})

describe('a run with no point at the request (slice 8 task 8)', () => {
  const files = { r4: file({ conc: 1 }, { conc: 4, batch: 16 }), r8: file({ conc: 1 }) }
  const none = (settings: Record<string, string>, of: Record<string, LoadedRun> = files, task?: string) => grid(of, settings, task).g
  it('has a sentence and no table, whether or not another drawn run was measured there', () => {
    for (const settings of [{ batch: '16', table: 'r8' }, { batch: '16', on: 'r8' }] as Record<string, string>[]) {
      const g = none(settings)
      expect(g?.run.id).toBe('r8')
      expect(g?.unmeasured).toBe("This run wasn't measured at 16 texts / request.")
      expect([g?.heads, g?.rows]).toEqual([[], []])
    }
    expect(none({ batch: '50', table: 'r8' }, { r4: file({ conc: 1, batch: 50 }), r8: file({ conc: 1, batch: 10 }) }, 'rerank')?.unmeasured).toBe("This run wasn't measured at 50 documents / query.")
  })
  it('a run measured there has its table and no such sentence', () => {
    expect(none({ batch: '16' })?.unmeasured).toBeUndefined()
    expect(none({ batch: '16' })?.rows).toHaveLength(1)
  })
})

describe('a row that failed whole', () => {
  const whole = (...ps: P[]) => grid({ r4: file(...ps), rtx: file({ conc: 1 }, { conc: 2 }) }).g?.rows[0]?.failedWhole
  it('says so once when every concurrency failed for one reason, or for none given', () => {
    expect(whole({ conc: 1, ok: false, why: 'too long.' }, { conc: 2, ok: false, why: 'too long.' })).toBe('Failed at every concurrency: too long.')
    expect(whole({ conc: 1, ok: false }, { conc: 2, ok: false })).toBe('Failed at every concurrency.')
  })
  it('says "measured" where another run adds a concurrency this run never measured (slice 8 task 8)', () => {
    expect(whole({ conc: 1, ok: false, why: 'too long.' })).toBe('Failed at every concurrency measured: too long.')
    expect(whole({ conc: 2, ok: false })).toBe('Failed at every concurrency measured.')
  })
  it('keeps its cells where one was measured, none was, the reasons differ, or a cell has a mark', () => {
    expect(whole({ conc: 1, ok: false }, { conc: 2 })).toBeUndefined()
    expect(whole({ conc: 1, isl: 8192 })).toBeUndefined()
    expect(whole({ conc: 1, ok: false, text: 100 })).toBeUndefined()
    expect(whole({ conc: 1, ok: false, why: 'a' }, { conc: 2, ok: false })).toBeUndefined()
    expect(whole({ conc: 1, ok: false }, { conc: 2, ok: false, text: 100 })).toBeUndefined()
  })
})

describe('runs sent differently (the user’s rule, 23 Dec)', () => {
  // r4 at a rate; h100 without one; rtx at a rate at 512 and without one at 8192.
  const files = {
    r4: file({ conc: 1 }, { conc: 4 }, { conc: 1, isl: 8192, rate: 'none' }),
    h100: file({ conc: 1, rate: 'none' }, { conc: 4, rate: 'none' }, { conc: 1, isl: 8192, rate: 'none' }),
    rtx: file({ conc: 1 }, { conc: 4 }, { conc: 1, isl: 8192 }),
  }
  it('the multiple is over the run sent the same way, though another is before it in the list', () => {
    for (const y of ['tok', 'e2el50']) {
      const { g } = grid(files, { y })
      expect(g?.against?.id).toBe('rtx')
      expect(multiples(g)).toEqual(['1.00×', '1.00×'])
    }
  })
  it('each length by itself: none where the two were sent differently, which the sentence says', () => {
    const { g } = grid(files, { y: 'tok' })
    expect(multiples(g, 1)).toEqual([undefined, 'none'])
    expect(g?.note).toBe('Each multiple is RNGD ×4 over RTX PRO 6000 ×1. There is none where the two were tested differently.')
    const other = grid(files, { y: 'tok', len: '8192' }).g
    expect(other?.against?.id).toBe('h100')
    expect([multiples(other, 0), multiples(other, 1)]).toEqual([[undefined, undefined], ['1.00×', 'none']])
  })
  it('no run sent the same way: no multiple, and the sentence says why', () => {
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }) }, { y: 'e2el50' })
    expect([g?.against, multiples(g), g?.note]).toEqual([undefined, [undefined], 'No ticked run of another hardware was tested the same way, so there is no multiple.'])
  })
  it('a run throughput leaves undrawn still opens in the grid, over a run sent as it was, without a swatch', () => {
    const { g, v, loaded } = grid({ ...files, r8: file({ conc: 1, rate: 'none' }) }, { y: 'tok', table: 'h100' })
    expect([g?.run.id, g?.against?.id, multiples(g)]).toEqual(['h100', 'r8', ['1.00×', undefined]])
    expect(cellTip(v, loaded, { len: 512, conc: 1 })?.runs.map((r) => [r.name, r.identity !== undefined])).toEqual([['H100 80GB HBM3 ×1', false], ['RNGD ×8', false]])
  })
  it('a cell’s tooltip leaves the compared run out where the two were sent differently', () => {
    const { v, loaded } = grid(files, { y: 'tok' })
    expect(cellTip(v, loaded, { len: 512, conc: 1 })?.runs.map((r) => r.name)).toEqual(['RNGD ×4', 'RTX PRO 6000 ×1'])
    expect(cellTip(v, loaded, { len: 8192, conc: 1 })?.runs.map((r) => r.name)).toEqual(['RNGD ×4'])
  })
  it('a run whose rate isn’t recorded: a multiple where nothing is mixed, none on a mixed chart', () => {
    expect(multiples(grid({ r4: file({ conc: 1 }), rtx: file({ conc: 1, rate: null }) }, { y: 'tok' }).g)).toEqual(['1.00×'])
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 1, rate: null }) }, { y: 'tok' })
    expect([g?.against, multiples(g)]).toEqual([undefined, [undefined]])
  })
})

describe('which run the grid compares with, and what it says where there is none', () => {
  const NONE = 'No ticked run of another hardware was tested the same way, so there is no multiple.'
  const NO_POINT = 'No ticked run of another hardware has a point to compare, so there is no multiple.'
  it('on a length that mixes, not the first run where it has no point to compare and another has', () => {
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 4, rate: 'none' }), rtx: file({ conc: 1 }) }, { y: 'tok' })
    expect([g?.against?.id, multiples(g)]).toEqual(['rtx', ['1.00×', 'none']])
  })
  it('on a length that mixes, the first run still where it shares no point and no other has one to compare', () => {
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 4, rate: 'none' }), rtx: file({ conc: 1, rate: 'none' }) }, { y: 'tok' })
    expect([g?.against?.id, multiples(g)]).toEqual(['h100', [undefined, 'none']])
  })
  it('on a length that doesn’t mix, the first run of another hardware, as ever', () => {
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 4 }), rtx: file({ conc: 1 }) }, { y: 'tok' })
    expect([g?.against?.id, multiples(g)]).toEqual(['h100', [undefined, 'none']])
  })
  it('"tested the same way" is said only where the records show none was', () => {
    // RTX was sent requests the same way, at another concurrency.
    const { g } = grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 4 }) }, { y: 'tok' })
    expect([g?.against, g?.note]).toEqual([undefined, NO_POINT])
    // The same way, at a point that failed.
    expect(grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 1, ok: false }) }, { y: 'tok' }).g?.note).toBe(NO_POINT)
    // How the grid's own run, or another, was sent isn't recorded.
    expect(grid({ r4: file({ conc: 1, rate: null }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 1 }) }, { y: 'tok' }).g?.note).toBe(NO_POINT)
    expect(grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 1, rate: null }) }, { y: 'tok' }).g?.note).toBe(NO_POINT)
    expect(grid({ r4: file({ conc: 1 }), h100: file({ conc: 1, rate: 'none' }), rtx: file({ conc: 4, rate: 'none' }) }, { y: 'tok' }).g?.note).toBe(NONE)
  })
  it('the same of the lengths with no multiple: tested differently, or not recorded', () => {
    const note = (h100: P[], rtx: P[]) => grid({ r4: file({ conc: 1 }, { conc: 1, isl: 8192 }), h100: file(...h100), rtx: file(...rtx) }, { y: 'tok', len: '512' }).g?.note
    const over = 'Each multiple is RNGD ×4 over RTX PRO 6000 ×1.'
    const h100: P[] = [{ conc: 1, rate: 'none' }, { conc: 1, isl: 8192, rate: 'none' }]
    expect(note(h100, [{ conc: 1 }, { conc: 1, isl: 8192, rate: 'none' }])).toBe(`${over} There is none where the two were tested differently.`)
    expect(note(h100, [{ conc: 1 }, { conc: 1, isl: 8192, rate: null }])).toBe(`${over} There is none where how one was tested isn't recorded.`)
    expect(note([...h100, { conc: 4, rate: 'none' }], [{ conc: 1 }, { conc: 1, isl: 8192, rate: null }, { conc: 4, isl: 8192, rate: 'none' }])).toBe(`${over} There is none where how one was tested isn't recorded.`)
  })
})

describe('cellTip', () => {
  const files = {
    r4: file({ conc: 20, rps: 10, text: 100 }, { conc: 40, ok: false, why: 'Timed out.' }, { conc: 60 }),
    rtx: file({ conc: 20, rps: 20 }, { conc: 40 }, { conc: 1 }),
  }
  const { v, loaded } = grid(files, { y: 'tok' })
  it('heads the point, then this run and the compared one, every metric of the task in order, the chart’s strong', () => {
    const t = cellTip(v, loaded, { len: 512, conc: 20 })
    expect(t?.head).toBe('ISL 512, b20, 1 text / request')
    expect(t?.runs.map((r) => r.name)).toEqual(['RNGD ×4', 'RTX PRO 6000 ×1'])
    expect(t?.rows.map((r) => [r.label, ...r.values])).toEqual([
      ['Total TPS', '1,000', '10,240'],
      ['RPS', '10', '20'],
      ['E2EL p50 (s)', '0.200', '0.200'],
      ['E2EL p99 (s)', '0.400', '0.400'],
      ['Run duration (s)', '30', '30'],
    ])
    expect(t?.rows.filter((r) => r.strong).map((r) => r.id)).toEqual(['tok'])
    expect(t?.notes).toEqual(['The server answered 10 of the 20 requests sent each second.', 'The server cut each text to 100 tokens.'])
  })
  it('a failed point has dashes and its reason; the other run’s sentences name it', () => {
    const t = cellTip(v, loaded, { len: 512, conc: 40 })
    expect(t?.rows.map((r) => r.values[0])).toEqual(['—', '—', '—', '—', '—'])
    expect(t?.notes).toEqual(['Failed: Timed out.'])
    const other = grid(files, { table: 'rtx' })
    expect(cellTip(other.v, other.loaded, { len: 512, conc: 40 })?.notes).toEqual(['RNGD ×4 failed: Timed out.'])
    expect(cellTip(v, loaded, { len: 512, conc: 60 })?.notes).toEqual(['RTX PRO 6000 ×1 was not measured here.'])
  })
  it('each run’s missed load is against its own rate: the compared run’s sentence is there only where that run had one', () => {
    const own = (rtx: P, r4: P['rate'] = 'none') => {
      const t = grid({ r4: file({ conc: 20, rps: 20, rate: r4 }), rtx: file(rtx) })
      return cellTip(t.v, t.loaded, { len: 512, conc: 20 })?.notes
    }
    expect(own({ conc: 20, rps: 10 }, 20)).toEqual(['On RTX PRO 6000 ×1, the server answered 10 of the 20 requests sent each second.'])
    expect(own({ conc: 20, rps: 10 }, null)).toEqual(['On RTX PRO 6000 ×1, the server answered 10 of the 20 requests sent each second.'])
    expect(own({ conc: 20, rps: 10, rate: 'none' })).toEqual([])
    expect(own({ conc: 20, rps: 10, rate: null })).toEqual([])
  })
  it('says the same run by run; nothing where this run has no point', () => {
    expect(cellTip(v, loaded, { len: 512, conc: 40 })?.said).toBe(
      'ISL 512, b40, 1 text / request. RNGD ×4 failed: Timed out. RTX PRO 6000 ×1: Total TPS 20,480, RPS 40, E2EL p50 (s) 0.400, E2EL p99 (s) 0.800, Run duration (s) 30.',
    )
    expect(cellTip(v, loaded, { len: 512, conc: 1 })).toBeUndefined()
  })
})

describe('a dated name in the tooltip (the writing rule, separator.ts)', () => {
  it('is closed by its comma before "was not measured here" and "failed"', () => {
    const again = (shapes: string[]) => [{ ...run('rtxb', 'RTX-PRO-6000', 1, '0.12.0', 'embedding', shapes), date: '2026-12-01T03:00:00+00:00' }]
    const notes = (b: LoadedRun, conc: number) => {
      const t = grid({ r4: file({ conc: 1 }, { conc: 2 }), rtx: file({ conc: 1 }), rtxb: b }, {}, 'embedding', again)
      return cellTip(t.v, t.loaded, { len: 512, conc })?.notes
    }
    expect(notes(file({ conc: 1 }), 2)).toEqual(['RTX PRO 6000 ×1, measured 1 Dec 2026, was not measured here.'])
    expect(notes(file({ conc: 1 }, { conc: 2, ok: false, why: 'timed out' }), 2)).toEqual(['RTX PRO 6000 ×1, measured 1 Dec 2026, failed: timed out.'])
  })
})
