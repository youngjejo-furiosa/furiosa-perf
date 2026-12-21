// Embedding and Rerank, per point (slice 8, D155, D160): the five readers RNGD vs GPU and Explorer's pooling view both
// read. Hand-made points; the old rule is common.js:235 (the total where the server reports one above zero, else
// pairs/s × the pair length) and the recorded value as it is for the other four.
import { describe, expect, it } from 'vitest'
import type { Point } from '../../data/types'
import { poolE2el50, poolE2el99, poolPairs, poolRps, poolTps } from './points'

const pt = (fields: Partial<Point>): Point =>
  ({ isl: 512, osl: 0, conc: 1, out: null, total: null, image: '', batch: 1, seq: null, tokText: null, reqps: null, e2el50: null, e2el99: null, duration: null, ttft50: null, ttft99: null, tpot50: null, tpot99: null, power: null, ok: true, raw: {}, ...fields }) as Point

describe('poolTps', () => {
  it('the server’s total where it reports one above zero, even with pairs/s recorded', () => {
    expect(poolTps(pt({ total: 1234.5 }))).toBe(1234.5)
    expect(poolTps(pt({ total: 1234.5, seq: 10, isl: 512 }))).toBe(1234.5)
  })
  it('pairs/s × the pair length where the total is missing, zero or not a number (Rerank)', () => {
    expect(poolTps(pt({ total: null, seq: 10, isl: 512 }))).toBe(5120)
    expect(poolTps(pt({ total: 0, seq: 2.5, isl: 1024 }))).toBe(2560)
    expect(poolTps(pt({ total: undefined, seq: 3, isl: 100 }))).toBe(300)
  })
  it('no value where neither is above zero, or the product is not finite', () => {
    expect(poolTps(pt({}))).toBeNull()
    expect(poolTps(pt({ total: 0, seq: 0 }))).toBeNull()
    expect(poolTps(pt({ total: -1, seq: -1 }))).toBeNull()
    expect(poolTps(pt({ seq: 2, isl: 'x' }))).toBeNull()
  })
})

describe('the four recorded readers', () => {
  it('each reads its own column as recorded: a number only, else no value', () => {
    const p = pt({ seq: 11, reqps: 22, e2el50: 0.33, e2el99: 0.44 })
    expect([poolPairs(p), poolRps(p), poolE2el50(p), poolE2el99(p)]).toEqual([11, 22, 0.33, 0.44])
    const q = pt({ seq: null, reqps: undefined, e2el50: 'n/a', e2el99: Number.NaN })
    expect([poolPairs(q), poolRps(q), poolE2el50(q), poolE2el99(q)]).toEqual([null, null, null, null])
  })
})
