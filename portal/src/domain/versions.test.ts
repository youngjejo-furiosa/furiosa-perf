import { describe, expect, it } from 'vitest'
import type { RunSummary, SiteIndex } from '../data/types'
import { INDEX, OLD, points, run } from './explorer-samples.testing'
import { oldViewer } from './old-viewer.testing'
import { serverPower } from './server-power'
import { tpsPerKwAtSlo } from './slo'
import { cmpVer, generationRuns, latestRuns, newestVersions, poolingRuns } from './versions'

const OLDV = oldViewer()
const VERSIONS = [
  '2026.4.0', '2026.4.0rc1', '2026.4.0a2', '2026.4.0b1', '2026.4.0rc10', '2026.4.0rc2', '2026.3.10', '2026.3.9',
  '0.12.0', '0.11.0', '0.12.0.dev3', '1.0', 'nightly', '', '2026.4.1', '10.0.0', '9.9.9',
]

function summary(over: Partial<RunSummary>): RunSummary {
  return {
    id: 'x', kind: 'baseline', task: 'text', model: 'm', model_id: 'o/m', hw: 'RNGD', n: 4, layout: '', backend: 'furiosa-llm',
    ver: '2026.4.0', date: '2026-11-03T03:00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0,
    shapes: ['1024/1024'], ...over,
  }
}

describe('cmpVer: version order (common.js:112-121)', () => {
  it('orders every pair as the old one does, pre-releases (a < b < rc < release) and odd strings included', () => {
    for (const a of VERSIONS) for (const b of VERSIONS) expect(Math.sign(cmpVer(a, b)), `${a} vs ${b}`).toBe(Math.sign(OLDV.cmpVer(a, b)))
  })
  it('a pre-release comes before its release, and rc10 after rc2', () => {
    expect(cmpVer('2026.4.0rc1', '2026.4.0')).toBeLessThan(0)
    expect(cmpVer('2026.4.0rc10', '2026.4.0rc2')).toBeGreaterThan(0)
    expect(cmpVer('2026.3.10', '2026.3.9')).toBeGreaterThan(0)
  })
})

describe('newestVersions: the newest version per hardware (common.js:136-140)', () => {
  it('equals the old one on the sample index', () => {
    expect(newestVersions(INDEX.runs)).toEqual(OLDV.newestVersions(INDEX.runs))
  })
  it('a release is newer than its release candidate', () => {
    const runs = [summary({ ver: '2026.5.0rc1' }), summary({ ver: '2026.4.0' }), summary({ ver: '2026.5.0' }), summary({ hw: 'H100', ver: '0.11.0' })]
    expect(newestVersions(runs)).toEqual({ RNGD: '2026.5.0', H100: '0.11.0' })
    expect(newestVersions(runs)).toEqual(OLDV.newestVersions(runs))
  })
})

describe('latestRuns: the newest run of each identical measurement (common.js:73-80)', () => {
  const a = summary({ id: 'a', date: '2026-11-01T03:00:00' })
  const b = summary({ id: 'b', date: '2026-11-03T03:00:00' })
  const tie = summary({ id: 'tie', date: '2026-11-03T03:00:00' })
  const noDate = summary({ id: 'no-date', date: null })
  const layout = summary({ id: 'layout', layout: 'tp2-dp2', date: '2026-11-01T03:00:00' })
  const variant = summary({ id: 'variant', variant: 'max-num-seqs=64' })
  const other = summary({ id: 'other', n: 8 })
  const cases: RunSummary[][] = [
    [a, b], [b, a], [b, tie], [tie, b], [noDate, a], [a, noDate], [a, layout, variant, other, b], [noDate, noDate],
  ]
  it('keeps the newest by date, the first of a tie, and one run per platform, layout, task, model and options', () => {
    for (const runs of cases)
      expect(latestRuns(runs).map((r) => r.id), runs.map((r) => r.id).join(',')).toEqual(OLDV.latestRuns(runs).map((r) => r.id))
    expect(latestRuns([a, layout, variant, other, b]).map((r) => r.id)).toEqual(['b', 'layout', 'variant', 'other'])
  })
})

describe('generationRuns: the runs Explorer compares (common.js:83-85)', () => {
  it('equals the old pool of each sample model, less the runs with changed server options it adds itself', async () => {
    OLDV.setIndex(INDEX.runs)
    expect(generationRuns(INDEX).map((r) => r.id)).toEqual((await OLDV.generationRuns()).map((r) => r.id))
    for (const [model, pool] of Object.entries(OLD.pools)) {
      const ours = generationRuns(INDEX).filter((r) => r.model === model && r.shapes.includes(pool.shape))
      const old = pool.ids.filter((id) => !run(id).variant).sort()
      expect(ours.map((r) => r.id).sort(), model).toEqual(old)
    }
  })
  it('leaves out runs with changed server options, other kinds and the pooling tasks', () => {
    const index: SiteIndex = {
      generated: '',
      runs: [
        summary({ id: 'ok' }), summary({ id: 'image', task: 'image-text' }), summary({ id: 'variant', variant: 'x' }),
        summary({ id: 'scenario', kind: 'scenario' }), summary({ id: 'embedding', task: 'embedding' }),
      ],
    }
    expect(generationRuns(index).map((r) => r.id)).toEqual(['ok', 'image'])
    expect(poolingRuns(index).map((r) => r.id)).toEqual(['embedding'])
  })
  it('keeps a layout run beside the plain run at the same count, so Best per side can score both (Codex 5)', () => {
    // explorer-best-layout: RNGD ×4 plain, ×4 tp2-dp2 and ×8, each scored alone by Summary's reader at SLO 20, as
    // summary.js:74-76 does before it picks a count. The layout run wins, so the count is ×4; scoring only the plain
    // run of each count would pick ×8.
    const rngd = generationRuns(INDEX).filter((r) => r.model === 'explorer-best-layout' && r.hw === 'RNGD')
    expect(rngd.map((r) => `${r.n}${r.layout}`).sort()).toEqual(['4', '4tp2-dp2', '8'])
    const ctx = { serverPower: serverPower({}), scale: 'measured' as const }
    const scored = rngd.map((r) => ({ run: r, v: tpsPerKwAtSlo(points(r.id, '1024/1024'), r, 20, ctx)?.v ?? -1 }))
    const best = scored.slice().sort((x, y) => y.v - x.v || x.run.n - y.run.n)[0]
    expect(best?.run.n).toBe(4)
    expect(best?.run.layout).toBe('tp2-dp2')
    const plainOnly = scored.filter((s) => !s.run.layout).sort((x, y) => y.v - x.v || x.run.n - y.run.n)[0]
    expect(plainOnly?.run.n).toBe(8)
  })
})
