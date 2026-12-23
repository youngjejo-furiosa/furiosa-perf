// Embedding and Rerank's run drawer (slice 8 task 5, D161), on hand-made runs: which run, length and concurrency it shows,
// its rows, a failed point's words, its commands and its Run details link. The reference runs are held to the served files
// in source.test.ts.
import { describe, expect, it } from 'vitest'
import type { LoadedRun, RunSummary, SiteIndex, Value } from '../../data/types'
import { toPoint } from '../../data/point'
import { poolDrawer } from './drawer'
import { poolingView, readPooling, resolvePooling } from './state'

const run = (id: string, hw: string, task: string, shapes: string[], over: Partial<RunSummary> = {}): RunSummary => ({
  id, kind: 'baseline', task, model: 'emb', model_id: 'org/emb', hw, n: 4, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ver: '2026.5.0',
  date: '2026-11-03T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes, ...over,
})
interface P { conc: number; isl?: number; batch?: number; text?: number; rps?: Value; seq?: number; ok?: boolean; why?: string; total?: null }
const file = (points: P[], details: LoadedRun['details'] = {}): LoadedRun => ({
  details,
  points: points.map((p) => {
    const seq = p.seq ?? (typeof p.rps === 'number' ? p.rps : p.conc) * (p.batch ?? 1)
    return toPoint({
      'Input Tokens': p.isl ?? 512, 'Output Tokens': 0, Concurrent: p.conc, 'Inputs per Request': p.batch ?? 1,
      'Total Throughput(tok/s)': p.total === null ? null : seq * (p.text ?? p.isl ?? 512), 'Sequence Throughput(seq/s)': seq, 'Request Throughput(req/s)': p.rps === undefined ? p.conc : p.rps,
      'Median E2EL(s)': p.conc / 100, 'P99 E2EL(s)': p.conc / 50, active_s: 30, completed: 100, ok: p.ok ?? true, ...(p.why ? { fail_reason: p.why } : {}),
    })
  }),
})
const cmd = (conc: number, rate: string | number = '') => `vllm bench serve --model emb --max-concurrency ${conc}${rate === '' ? '' : ` --request-rate ${rate}`}`
// The commands of queries at 512, each sent at the rate given.
const sentAt = (rates: Record<number, string | number>, shape = '512/0#1'): LoadedRun['details'] => ({ commands: Object.fromEntries(Object.entries(rates).map(([conc, rate]) => [`${shape}/${conc}`, cmd(Number(conc), rate)])) })
const SHAPES = { embedding: ['512/0#1', '512/0#16', '8192/0#1'], rerank: ['512/0#10'] }
const open = (loaded: LoadedRun, settings: Record<string, string> = {}, task: 'embedding' | 'rerank' = 'embedding', other?: { run?: Partial<RunSummary>; file?: LoadedRun }) => {
  const runs = [run('r4', 'RNGD', task, SHAPES[task]), ...(other ? [run('rtx', 'RTX-PRO-6000', task, SHAPES[task], { n: 1, ver: '0.12.0', ...other.run })] : [])]
  const s = resolvePooling({ generated: '', runs } as SiteIndex, readPooling({ task, drawer: 'r4', ...settings }))
  if (!s) throw new Error('no view')
  const files = new Map([['r4', loaded], ...(other?.file ? [['rtx', other.file] as const] : [])])
  return poolDrawer(poolingView(s, files), files, readPooling({ task, drawer: 'r4', ...settings }))
}
const rows = (d: ReturnType<typeof open>) => d?.numbers?.rows.map((r) => `${r.label}: ${r.text}`)

describe('poolDrawer: which run and point it shows (D161)', () => {
  const two = file([{ conc: 1 }, { conc: 32 }, { conc: 64 }, { conc: 2, isl: 8192 }, { conc: 4, batch: 16 }])
  it('the run asked for, at the chart’s length and request, at the concurrency asked for', () => {
    const d = open(two, { b: '32' })
    expect([d?.run.id, d?.method.shape, d?.batches, d?.batch, d?.previous, d?.next]).toEqual(['r4', '512/0#1', [1, 32, 64], 32, 1, 64])
    expect(open(two, { len: '8192' })?.batches).toEqual([2])
    expect(open(two, { batch: '16' })?.batches).toEqual([4])
  })
  it('nothing for no run, a run not drawn, or one whose file is on its way', () => {
    expect(open(two, { drawer: '' })).toBeUndefined()
    expect(open(two, { drawer: 'nope' })).toBeUndefined()
    expect(open(two, { drawer: 'rtx' }, 'embedding', {})).toBeUndefined()
  })
  it('no concurrency asked for: the first with a recorded command, else the first', () => {
    expect(open(two)?.batch).toBe(1)
    expect(open(file([{ conc: 1 }, { conc: 2 }], { commands: { '512/0#1/2': cmd(2) } }))?.batch).toBe(2)
  })
  it('one the run lacks is said, as on Text', () => {
    const d = open(two, { b: '16' })
    expect([d?.batch, d?.note]).toEqual([1, 'This run has no b16; b1 is shown.'])
  })
  it('of two records of one concurrency, the first, and one step', () => {
    const d = open(file([{ conc: 1, rps: 1 }, { conc: 8, rps: 7.5 }, { conc: 8, rps: 5 }], sentAt({ 8: 8 })), { b: '8' })
    expect(d?.batches).toEqual([1, 8])
    expect(rows(d)).toContain('RPS: 7.50 of 8 sent')
    expect(d?.lines[1]).toContain('2 concurrencies with none failed')
  })
  it('a run with nothing at the length: no point, no command of another length, and a link to the run alone', () => {
    const other = file([{ conc: 1, isl: 8192 }], { commands: { '8192/0#1/1': cmd(1) }, server_command: 'vllm serve emb' })
    const d = open(two, { drawer: 'rtx' }, 'embedding', { run: { shapes: ['8192/0#1'] }, file: other })
    expect([d?.batches, d?.batch, d?.numbers, d?.command, d?.method.hasCommands]).toEqual([[], undefined, undefined, null, false])
    expect(d?.lines[1]).toBe('baseline, measured 3 Nov 2026 03:00 UTC')
    expect(d?.details).toEqual({ id: 'rtx' })
  })
})

describe('poolDrawer: a point’s figures (D161)', () => {
  it('a query: every metric of the task once, RPS beside the rate sent', () => {
    expect(rows(open(file([{ conc: 32, rps: 22.4 }], sentAt({ 32: 32 }))))).toEqual(['Total TPS: 11,469', 'RPS: 22.4 of 32 sent', 'E2EL p50 (s): 0.320', 'E2EL p99 (s): 0.640', 'Run duration (s): 30'])
  })
  it('the rate is the point’s own command’s, or an older result’s; none is said where it was sent without one, or none is recorded', () => {
    const rps = (details: LoadedRun['details']) => rows(open(file([{ conc: 32, rps: 22.4 }], details)))?.[1]
    expect(rps(sentAt({ 32: 24 }))).toBe('RPS: 22.4 of 24 sent')
    expect(rps(sentAt({ 32: 0.5 }))).toBe('RPS: 22.4 of 0.5 sent')
    expect(rps({ params: { '512/0#1/32': { request_rate: 32 } } })).toBe('RPS: 22.4 of 32 sent')
    for (const none of [sentAt({ 32: 'inf' }), sentAt({ 32: '' }), sentAt({ 16: 16 }), {}]) expect(rps(none), JSON.stringify(none)).toBe('RPS: 22.4')
  })
  it('texts in batches, and Rerank: RPS alone, since no rate was set; Pairs / s on Rerank', () => {
    expect(rows(open(file([{ conc: 4, batch: 16, rps: 3 }]), { batch: '16' }))?.[1]).toBe('RPS: 3')
    expect(rows(open(file([{ conc: 4, batch: 10, rps: 3, total: null }]), {}, 'rerank'))).toEqual(['Total TPS: 15,360', 'Pairs / s: 30', 'RPS: 3', 'E2EL p50 (s): 0.040', 'E2EL p99 (s): 0.080', 'Run duration (s): 30'])
  })
  it('an RPS that was not recorded is a dash alone', () => {
    expect(rows(open(file([{ conc: 4, rps: null, seq: 4 }], sentAt({ 4: 4 }))))?.[1]).toBe('RPS: —')
  })
  it('the length the server cut each text to, only where it did', () => {
    expect(rows(open(file([{ conc: 1, isl: 8192, text: 4915.2 }]), { len: '8192' }))?.at(-1)).toBe('Texts cut to: 4915 tokens')
    expect(rows(open(file([{ conc: 1, isl: 8192, text: 8000 }]), { len: '8192' }))?.join()).not.toContain('cut')
  })
  it('a failed point: its reason, no figures, and in words what it still says of the load and the cut', () => {
    const d = open(file([{ conc: 32, ok: false, why: 'out of memory', rps: 10, text: 256 }], sentAt({ 32: 32 })))
    expect(d?.numbers).toEqual({ conc: 32, failed: { reason: 'out of memory' }, rows: [], notes: ['The server answered 10 of the 32 requests sent each second.', 'The server cut each text to 256 tokens.'] })
    expect(d?.lines[1]).toContain('1 concurrency with 1 failed')
    expect(open(file([{ conc: 32, ok: false, rps: 10 }], sentAt({ 32: 'inf' })))?.numbers?.notes).toEqual([])
    expect(open(file([{ conc: 1, ok: false }]))?.numbers).toEqual({ conc: 1, failed: { reason: undefined }, rows: [], notes: [] })
  })
})

describe('poolDrawer: its words, its command and its link', () => {
  const d = open(file([{ conc: 1 }, { conc: 2 }], { commands: { '512/0#1/2': cmd(2) } }), { b: '2' }, 'embedding', { file: file([{ conc: 1 }]) })
  it('named as its link is, the chart’s own line, then the run’s kind, date and points; commas between', () => {
    expect(d?.title).toBe('RNGD ×4, furiosa-llm 2026.5.0')
    expect(d?.lines).toEqual(['emb, Embedding, ISL 512, 1 text / request', 'baseline, measured 3 Nov 2026 03:00 UTC, 2 concurrencies with none failed'])
    expect(d?.step).toBe('concurrency')
  })
  it('the point’s own command, never another’s; Run details on the run, length, request and concurrency shown', () => {
    expect(d?.command).toEqual({ conc: '2', command: cmd(2) })
    expect(d?.details).toEqual({ id: 'r4', scen: '512/0#1', b: '2' })
    expect(open(file([{ conc: 1 }, { conc: 2 }], { commands: { '512/0#1/2': cmd(2) } }), { b: '1' })?.command).toBeNull()
  })
})
