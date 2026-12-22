// The rate a point's requests were sent at (slice 8 task 6b), on hand-made runs: read from the point's own command, else
// from what an older result recorded, never from its concurrency; "sent without one" and "not known" kept apart; and
// which of a chart's runs had one. The reference runs are held to the served files in source.test.ts.
import { describe, expect, it } from 'vitest'
import { toPoint } from '../../data/point'
import type { LoadedRun, RunDetails, RunSummary } from '../../data/types'
import { poolRates, rateOf, rateSent } from './rate'

const command = (more = '') => `vllm bench serve --model emb --max-concurrency 32${more}`

describe('rateOf: the three answers', () => {
  it('a rate: the number after --request-rate, with a space or "=", whole or not', () => {
    expect(rateOf(command(' --request-rate 32'), undefined)).toBe(32)
    expect(rateOf(command(' --request-rate=32 --seed 0'), undefined)).toBe(32)
    expect(rateOf(command(' --request-rate 0.5'), undefined)).toBe(0.5)
    expect(rateOf(command(' --request-rate 8'), undefined)).toBe(8)
  })
  it('sent without one: "inf", or a command that has no such option', () => {
    for (const inf of ['inf', 'INF', '+inf', 'Infinity']) expect(rateOf(command(` --request-rate ${inf}`), undefined)).toBe('none')
    expect(rateOf(command(' --request-rate=inf'), undefined)).toBe('none')
    expect(rateOf(command(), undefined)).toBe('none')
    expect(rateOf(command(), { max_concurrency: 32 })).toBe('none')
  })
  it('not known: no command and nothing recorded, or a value that is no rate; never "sent without one"', () => {
    expect(rateOf(null, undefined)).toBe('unknown')
    expect(rateOf(null, { max_concurrency: 32, request_rate: null })).toBe('unknown')
    for (const v of ['max-concurrency', '0', '-4', '']) expect(rateOf(command(` --request-rate ${v}`), undefined), v).toBe('unknown')
  })
  it('an older result’s request_rate where the command gives none; where both give one, the command’s', () => {
    expect(rateOf(null, { request_rate: 16 })).toBe(16)
    expect(rateOf(null, { request_rate: '16' })).toBe(16)
    expect(rateOf(null, { request_rate: 'inf' })).toBe('none')
    expect(rateOf(command(), { request_rate: 16 })).toBe(16)
    expect(rateOf(command(' --request-rate 32'), { request_rate: 16 })).toBe(32)
    expect(rateOf(command(' --request-rate inf'), { request_rate: 16 })).toBe('none')
    expect(rateOf(command(' --request-rate 32'), { request_rate: 'inf' })).toBe(32)
  })
})

const run = (id: string, shapes: string[]): RunSummary => ({
  id, kind: 'baseline', task: 'embedding', model: 'emb', model_id: 'org/emb', hw: 'RNGD', n: 4, layout: '', backend: 'furiosa-llm', ver: '2026.5.0',
  date: null, flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes,
})
const at = (conc: number, len = 512, batch = 1) => toPoint({ 'Input Tokens': len, 'Output Tokens': 0, Concurrent: conc, 'Inputs per Request': batch, 'Total Throughput(tok/s)': 1, 'Sequence Throughput(seq/s)': 1, ok: true })
const loadedRun = (points: ReturnType<typeof at>[], details: RunDetails): LoadedRun => ({ points, details })

describe('rateSent: the point’s own record, found as Run details finds it', () => {
  it('by length, request and concurrency, never another point’s', () => {
    const r = run('a', ['512/0#1', '512/0#16'])
    const f = loadedRun([at(4), at(8), at(4, 512, 16)], { commands: { '512/0#1/4': command(' --request-rate 4'), '512/0#16/4': command() } })
    expect(f.points.map((p) => rateSent(r, f, p))).toEqual([4, 'unknown', 'none'])
  })
  it('by the older key where the length has one request alone', () => {
    const f = loadedRun([at(4)], { commands: { '512/0/4': command(' --request-rate 4') }, params: { '512/0/4': { request_rate: 9 } } })
    expect(rateSent(run('a', ['512/0#1']), f, f.points[0]!)).toBe(4)
    expect(rateSent(run('a', ['512/0#1', '512/0#16']), f, f.points[0]!)).toBe('unknown')
    const old = loadedRun([at(4)], { params: { '512/0/4': { request_rate: 9 } } })
    expect(rateSent(run('a', ['512/0#1']), old, old.points[0]!)).toBe(9)
  })
})

describe('poolRates: which of the drawn runs had a rate, and whether the chart mixes the two', () => {
  const rates = (sent: Record<string, (number | 'inf' | 'no option' | 'no command')[]>, more: string[] = []) => {
    const concs = [1, 4]
    const drawn = [...Object.keys(sent), ...more].map((id) => run(id, ['512/0#1']))
    const loaded = new Map(
      Object.entries(sent).map(([id, own]) => [
        id,
        loadedRun(own.map((_, i) => at(concs[i]!)), {
          commands: Object.fromEntries(own.flatMap((v, i) => (v === 'no command' ? [] : [[`512/0#1/${concs[i]}`, command(v === 'no option' ? '' : ` --request-rate ${v}`)]]))),
        }),
      ]),
    )
    return poolRates({ drawn, len: 512, batch: 1 }, loaded)
  }
  it('every run at one request per user', () => {
    expect(rates({ a: [1, 4], b: [1, 4] })).toEqual({ rated: ['a', 'b'], without: [], unknown: [], mixed: false, perUser: true })
  })
  it('a rate that is not the concurrency is a rate, but not one per user', () => {
    expect(rates({ a: [1, 8] })).toEqual({ rated: ['a'], without: [], unknown: [], mixed: false, perUser: false })
  })
  it('one run at a rate beside one without: mixed', () => {
    expect(rates({ a: [1, 4], b: ['no option', 'no option'], c: ['inf', 'inf'] })).toEqual({ rated: ['a'], without: ['b', 'c'], unknown: [], mixed: true, perUser: false })
  })
  it('one run whose own points differ is in both lists: mixed', () => {
    expect(rates({ a: [1, 'inf'] })).toEqual({ rated: ['a'], without: ['a'], unknown: [], mixed: true, perUser: false })
  })
  it('a run not known is its own answer, and mixes with neither', () => {
    expect(rates({ a: [1, 4], b: ['no command', 'no command'] })).toEqual({ rated: ['a'], without: [], unknown: ['b'], mixed: false, perUser: false })
    expect(rates({ a: ['no option', 'no option'], b: ['no command', 'no command'] })).toMatchObject({ rated: [], without: ['a'], unknown: ['b'], mixed: false })
  })
  it('a run with no point there, or whose file is on its way, is in no list; nothing drawn, nothing said', () => {
    expect(rates({ a: [1, 4], b: [] }, ['c'])).toEqual({ rated: ['a'], without: [], unknown: [], mixed: false, perUser: true })
    expect(rates({})).toEqual({ rated: [], without: [], unknown: [], mixed: false, perUser: false })
  })
})
