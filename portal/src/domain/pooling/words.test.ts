// The words of Embedding and Rerank's column and chart head (slice 8, D153, D158; the designer, 22 Dec: lengths as
// "8192"). The "·" rule (reports/separator-audit.md): a comma between facts about one thing.
import { describe, expect, it } from 'vitest'
import type { SiteIndex } from '../../data/types'
import { poolChart, poolLimit, poolLines, type PoolLine } from './chart'
import { lengthOption, lengthWords, poolCaption, poolChartName, poolHead, poolMethod, requestOption } from './words'
import type { PoolRates } from './rate'
import { readPooling, resolvePooling, type PoolingScenario } from './state'

const run = (task: string, shapes: string[]) => ({ id: `${task}-r`, kind: 'baseline', task, model: 'bge-m3', model_id: 'BAAI/bge-m3', hw: 'RNGD', n: 4, layout: '', backend: 'furiosa-llm', ver: '2026.4.0', date: null, flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes })
const INDEX = { generated: '', runs: [run('embedding', ['512/0#1', '512/0#16', '8192/0#1']), { ...run('rerank', ['512/0#10', '4096/0#50']), id: 'rr' }] } as SiteIndex
const at = (settings: Record<string, string>) => resolvePooling(INDEX, readPooling(settings)) as PoolingScenario

describe('lengthWords and the options', () => {
  it('a length as its whole number, never "8K"', () => {
    expect([128, 512, 8192, 32768].map(lengthWords)).toEqual(['128', '512', '8192', '32768'])
    expect(lengthOption(8192)).toBe('8192')
  })
  it('a request in the old words (common.js:62-63)', () => {
    expect(requestOption('embedding', 1)).toBe('1 text / request')
    expect(requestOption('embedding', 16)).toBe('16 texts / request')
    expect(requestOption('rerank', 10)).toBe('10 documents / query')
  })
})

describe('poolHead: the chart card’s title and line (D158)', () => {
  it('the metric, then the model, task, length and request, a comma between', () => {
    expect(poolHead(at({ task: 'embedding' }))).toEqual({ title: 'E2EL p50 (s)', line: 'bge-m3, Embedding, ISL 512, 1 text / request' })
    expect(poolHead(at({ task: 'embedding', y: 'tok' }))).toEqual({ title: 'Total TPS', line: 'bge-m3, Embedding, ISL 512, 1 text / request' })
    expect(poolHead(at({ task: 'embedding', batch: '16' }))).toEqual({ title: 'Total TPS', line: 'bge-m3, Embedding, ISL 512, 16 texts / request' })
    expect(poolHead(at({ task: 'embedding', batch: '16', y: 'e2el50' }))).toEqual({ title: 'E2EL p50 (s)', line: 'bge-m3, Embedding, ISL 512, 16 texts / request' })
    expect(poolHead(at({ task: 'rerank', batch: '50' }))).toEqual({ title: 'Pairs / s', line: 'bge-m3, Rerank, ISL 4096, 50 documents / query' })
  })
})

describe('poolMethod: "How this is calculated" (D158)', () => {
  // How the drawn runs were sent: at one request per user, unless said otherwise.
  const RATED: PoolRates = { rated: ['a'], without: [], unknown: [], mixed: false, perUser: true }
  const lines = (settings: Record<string, string>, rates: Partial<PoolRates> = {}) => poolMethod(at(settings), { ...RATED, ...rates })
  it('queries sent at a rate: the axis is also the RPS sent, a latency holds the wait, a server that falls behind takes longer', () => {
    expect(lines({ task: 'embedding', y: 'tok' })).toEqual([
      'Concurrency: requests in flight at once. It is also the RPS sent: each user sends one request per second.',
      'Total TPS: input tokens embedded per second. There are no output tokens.',
      'Each request is one text of 512 tokens. When a server cannot keep up, the RPS achieved falls below the RPS sent, and the run takes longer.',
    ])
    expect(lines({ task: 'embedding', y: 'reqps' })[1]).toBe('RPS: requests completed per second. A request is one text.')
    expect(lines({ task: 'embedding', y: 'e2el50' })[1]).toBe('E2EL p50 (s): the median time from sending a request to its full response, any wait in the server included.')
    expect(lines({ task: 'embedding', y: 'e2el99' })[1]).toBe('E2EL p99 (s): the 99th percentile time from sending a request to its full response, any wait in the server included.')
    expect(lines({ task: 'embedding', y: 'duration' })[1]).toBe('Run duration (s): how long the point ran. Requests are sent at a set rate, so a server that falls behind takes longer.')
  })
  it('queries at a rate that is not one per user: the rate is said, but not to be the concurrency', () => {
    const [axis, , request] = lines({ task: 'embedding' }, { perUser: false })
    expect(axis).toBe('Concurrency: requests in flight at once.')
    expect(request).toContain('falls below the RPS sent')
  })
  it('queries every run of which was sent without a rate: what the other requests say, and no rate', () => {
    expect(lines({ task: 'embedding', y: 'duration' }, { rated: [], without: ['b'], perUser: false })).toEqual([
      'Concurrency: requests in flight at once.',
      'Run duration (s): how long the point ran.',
      'Each request is one text of 512 tokens. The next request is sent as soon as one returns.',
    ])
  })
  it('queries that mix runs sent at a rate and without one, with a run whose rate is not recorded, or with no run: neither', () => {
    for (const rates of [{ without: ['b'], mixed: true, perUser: false }, { unknown: ['c'], perUser: false }, { rated: [], without: ['b'], unknown: ['c'], perUser: false }, { rated: [], unknown: ['c'], perUser: false }, { rated: [], perUser: false }]) {
      expect(lines({ task: 'embedding', y: 'duration' }, rates)).toEqual(['Concurrency: requests in flight at once.', 'Run duration (s): how long the point ran.', 'Each request is one text of 512 tokens.'])
    }
  })
  it('batches of texts: sent one after another, so none of that', () => {
    const CLOSED = { rated: [], without: ['a'], perUser: false }
    expect(lines({ task: 'embedding', batch: '16', y: 'reqps' }, CLOSED)).toEqual([
      'Concurrency: requests in flight at once.',
      'RPS: requests completed per second. A request is a batch of 16 texts.',
      'Each request is 16 texts of 512 tokens, as when indexing documents. The next request is sent as soon as one returns.',
    ])
    expect(lines({ task: 'embedding', batch: '16', y: 'duration' })[1]).toBe('Run duration (s): how long the point ran.')
  })
  // Slice 8 task 8 (review finding 4): a finite rate recorded by any run of the chart, and the sentence would be untrue of it.
  it('batches and Rerank: the next request is said to follow at once unless a run of the chart was sent at a rate', () => {
    const next = 'The next request is sent as soon as one returns.'
    for (const at of [{ task: 'embedding', batch: '16' }, { task: 'rerank' }] as Record<string, string>[]) {
      const last = (rates: Partial<PoolRates>) => lines(at, { rated: [], perUser: false, ...rates })[2]
      for (const rates of [{}, { without: ['b'] }, { unknown: ['c'] }]) expect(last(rates), JSON.stringify([at, rates])).toMatch(new RegExp(`${next}$`))
      for (const rates of [{ rated: ['a'] }, { rated: ['a'], without: ['b'], mixed: true }, { rated: ['a'], unknown: ['c'] }]) {
        expect(last(rates), JSON.stringify([at, rates])).not.toContain('sent as soon as')
        expect(last(rates)?.endsWith('.'), JSON.stringify([at, rates])).toBe(true)
      }
    }
  })
  it('Rerank: pairs, the total from the pair length, and never the RPS sent (the old page said it: a fault)', () => {
    expect(lines({ task: 'rerank' }, { rated: [], without: ['a'], perUser: false })).toEqual([
      'Concurrency: requests in flight at once.',
      'Pairs / s: pairs of a query and a document scored per second.',
      'Each request is one query with 10 documents, each pair 512 tokens long. The next request is sent as soon as one returns.',
    ])
    expect(lines({ task: 'rerank', y: 'tok' })[1]).toBe('Total TPS: input tokens scored per second. The server reports no token count for Rerank, so this is pairs per second × input length.')
    expect(lines({ task: 'rerank', y: 'reqps' })[1]).toBe('RPS: requests completed per second. A request is one query with its documents.')
    for (const y of ['tok', 'seq', 'reqps', 'e2el50', 'e2el99', 'duration']) expect(lines({ task: 'rerank', y }).join(' ')).not.toMatch(/quer(y|ies) rows|RPS sent|wait in the server|falls behind/)
  })
})

describe('poolCaption (D158)', () => {
  it('the runs, that failed points are left off, the dates; no sentence that does not apply', () => {
    const two = { generated: '2026-12-14T03:00:00+00:00', runs: [{ ...run('embedding', ['512/0#1']), date: '2026-11-03T03:00:00+00:00' }, { ...run('embedding', ['512/0#1']), id: 'g', hw: 'RTX-PRO-6000', n: 1, backend: 'vllm', ver: '0.12.0' }] } as SiteIndex
    const s = resolvePooling(two, readPooling({ task: 'embedding' })) as PoolingScenario
    const c = poolCaption(s, poolLines(s, new Map()), new Map(), two.generated)
    expect(c).toEqual({
      runs: [{ id: 'embedding-r', text: 'RNGD ×4, furiosa-llm 2026.4.0' }, { id: 'g', text: 'RTX PRO 6000 ×1, vLLM 0.12.0' }],
      failed: 'Failed points are left off the lines.',
      dates: 'Run measured 3 Nov 2026. No date recorded for RTX PRO 6000 ×1, vLLM 0.12.0. Data as of 14 Dec 2026.',
      colour: undefined, overlap: undefined, room: undefined,
    })
  })
})

describe('poolChartName', () => {
  it('the metric, the lines told apart by ";", the concurrencies, and the limit once, last; the empty sentence where nothing is drawn', () => {
    const line = (name: string, ...concs: number[]) => ({ name, points: concs.map((c) => [c, 1, c]) }) as unknown as PoolLine
    const lines = [line('RNGD ×4, 2026.4.0', 1, 8), line('H100 80GB HBM3 ×1, 0.12.0', 2, 64)]
    const s = at({ task: 'embedding', y: 'e2el50', eslo: '0.02' })
    const chart = { ...poolChart(s, [], new Map()), empty: undefined, limit: poolLimit(s, lines) }
    expect(poolChartName(s, lines, chart)).toBe('E2EL p50 (s) by Concurrency. Lines: RNGD ×4, 2026.4.0; H100 80GB HBM3 ×1, 0.12.0. Points are Concurrency b1 to b64. E2EL limit 0.02 s.')
    expect(poolChartName(s, lines, { ...chart, limit: undefined })).not.toContain('limit')
    expect(poolChartName(s, [], poolChart(s, [], new Map()))).toBe('E2EL p50 (s) by Concurrency. No ticked run was measured at this input length.')
  })
})
