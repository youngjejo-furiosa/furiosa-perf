// The words of Embedding and Rerank's column and chart head (slice 8, D153, D158; the designer, 22 Dec: lengths as
// "8192"). The "·" rule (reports/separator-audit.md): a comma between facts about one thing.
import { describe, expect, it } from 'vitest'
import type { SiteIndex } from '../../data/types'
import { lengthOption, lengthWords, poolHead, requestOption } from './words'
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
    expect(poolHead(at({ task: 'embedding' }))).toEqual({ title: 'Total TPS', line: 'bge-m3, Embedding, ISL 512, 1 text / request' })
    expect(poolHead(at({ task: 'embedding', batch: '16', y: 'e2el50' }))).toEqual({ title: 'E2EL p50 (s)', line: 'bge-m3, Embedding, ISL 512, 16 texts / request' })
    expect(poolHead(at({ task: 'rerank', batch: '50' }))).toEqual({ title: 'Pairs / s', line: 'bge-m3, Rerank, ISL 4096, 50 documents / query' })
  })
})
