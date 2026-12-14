// The old viewer's helpers as the tests load them (old-viewer.testing.ts). Slice 5 (plan task 1; its Codex review,
// #3): the old batchRatio reads each run's points from DATA.points (common.js:67-69, 442-447), so a test that takes it
// as the reference must be able to set them. Checked here on a known geometric mean before any comparison relies on it.
import { describe, expect, it } from 'vitest'
import { oldViewer } from './old-viewer.testing'

/** A Text point as the old page holds it after toPoint (common.js:23-40), at 1024/1024. */
const point = (conc: number, out: number) => ({ isl: 1024, osl: 1024, conc, out, image: '', batch: 1, ok: true })

describe('the old viewer helper: DATA.points', () => {
  it('sets the points batchRatio reads: two shared batches with ratios 2 and 8 give 4', () => {
    const old = oldViewer()
    const gpu = { id: 'gpu' }
    const rngd = { id: 'rngd' }
    old.setPoints({ gpu: [point(1, 10), point(8, 40)], rngd: [point(1, 20), point(8, 320)] })
    const M = old.METRICS.tps
    expect(old.pointsAt(rngd, '1024/1024')).toHaveLength(2)
    expect(old.batchRatio(M, '1024/1024', gpu, rngd)).toBeCloseTo(4, 12)
  })

  it('reads the last ok point of a batch measured twice, as the old ranking does (Codex 4)', () => {
    const old = oldViewer()
    old.setPoints({ gpu: [point(8, 100)], rngd: [point(8, 100), point(8, 200)] })
    expect(old.batchRatio(old.METRICS.tps, '1024/1024', { id: 'gpu' }, { id: 'rngd' })).toBeCloseTo(2, 12)
  })

  it('gives null with no points set, as before the setter existed', () => {
    const old = oldViewer()
    expect(old.batchRatio(old.METRICS.tps, '1024/1024', { id: 'gpu' }, { id: 'rngd' })).toBeNull()
  })

  it('sets the featured lists featuredFor reads: an explicit empty list stays empty (Codex 17)', () => {
    const old = oldViewer()
    old.setFeatured({ default: ['a', 'b'], '2026.4.0': [], '2026.3.0': ['c'] })
    expect(old.featuredFor('2026.4.0')).toEqual([])
    expect(old.featuredFor('2026.3.0')).toEqual(['c'])
    expect(old.featuredFor('2026.2.0')).toEqual(['a', 'b'])
  })
})

describe('the old viewer helper: the router on a stand-in location and history (slice 5 task 3, Codex 18)', () => {
  it('reads location.hash into STATE as the page does on arrival, the SLO as a number (common.js:297-303)', () => {
    const old = oldViewer()
    old.setHash('#summary?scen=512%2F0%2310&gpu=hw%3ARTX-PRO-6000&slo=15&show=010')
    old.readHash()
    expect(old.getState()).toEqual({ scen: '512/0#10', gpu: 'hw:RTX-PRO-6000', slo: 15, show: '010' })
    expect(old.written()).toEqual([])
  })

  it("writes a control's change with replaceState, as URLSearchParams encodes it (common.js:310-316)", () => {
    const old = oldViewer()
    old.setHash('#summary')
    old.readHash()
    old.writeState({ rngd: 'RNGD|furiosa-llm|2026.4.0' })
    old.writeState({ dev: '4', rngd: undefined })
    expect(old.written()).toEqual(['#summary?rngd=RNGD%7Cfuriosa-llm%7C2026.4.0', '#summary?dev=4'])
  })

  it('carries kw_ keys from the address before, with a replace (common.js:300-308)', () => {
    const old = oldViewer()
    old.setHash('#explorer?kw_rngd=4')
    old.readHash()
    old.setHash('#summary?sentinel=1')
    old.readHash()
    expect(old.getState()).toEqual({ sentinel: '1', kw_rngd: '4' })
    expect(old.written()).toEqual(['#summary?sentinel=1&kw_rngd=4'])
  })
})

// Slice 5 task 4: the old RNGD vs GPU page itself (summary.js), run on a made-up index, so the rules of which runs are
// compared can be checked against the old code on cases no reference link reaches (D91, D104).
describe('the old viewer helper: the RNGD vs GPU page', () => {
  const run = (id: string, hw: string, n: number, extra: Record<string, unknown> = {}) => ({
    id, kind: 'baseline', task: 'text', model: 'm', hw, n, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm',
    ver: hw === 'RNGD' ? '2026.4.0' : '0.12.0', date: '2026-11-20', variant: '', shapes: ['1024/1024'], ...extra,
  })
  it('captures the runs it loads and the ranked list before Show, each side with its run, count and value', async () => {
    const old = oldViewer()
    old.setIndex([run('r8', 'RNGD', 8), run('g2', 'RTX-PRO-6000', 2)])
    old.setFeatured({})
    old.setPoints({ r8: [point(1, 300)], g2: [point(1, 100)] })
    const got = await old.summary({ metric: 'tps' })
    expect(got.loaded).toEqual(['r8', 'g2'])
    expect(got.ranked).toEqual([{ model: 'm', ratio: expect.closeTo(3, 12), rngd: { run: 'r8', n: 8, v: 300, ge: false }, gpu: { run: 'g2', n: 2, v: 100, ge: false } }])
    expect(got.selects.gpu).toEqual({ value: 'hw:RTX-PRO-6000', options: ['hw:RTX-PRO-6000', 'RTX-PRO-6000|vllm|0.12.0'] })
  })
  it('restores the helpers it wraps', async () => {
    const old = oldViewer()
    old.setIndex([run('r8', 'RNGD', 8)])
    old.setFeatured({})
    old.setPoints({ r8: [point(1, 300)] })
    await old.summary({})
    const again = await old.summary({})
    expect(again.loaded).toEqual(['r8'])
  })
})
