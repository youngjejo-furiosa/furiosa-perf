import { describe, expect, it } from 'vitest'
import { toPoint } from '../data/point'
import type { Point, RunSummary } from '../data/types'
import { RACK_LINKS, rackDrawn, rackLink, rackPoints, rackRun } from './explorer-rack.testing'
import { oldViewer } from './old-viewer.testing'
import { serversPerRack, usersAtSlo, usersPerRack, usersPerServer } from './rack'
import { serverPower } from './server-power'

const OLDV = oldViewer()

// Points at the given batches, each with its TPS per user (out = TPS per user × batch); `false` marks a failed batch.
function pts(rows: readonly (readonly [conc: number, perUser: number, ok?: boolean])[]): Point[] {
  return rows.map(([conc, perUser, ok]) =>
    toPoint({ 'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: conc, 'Output Throughput(tok/s)': perUser * conc, ok: ok ?? true }),
  )
}
const run = (hw: string, n: number): RunSummary => ({ id: `${hw}_${n}`, hw, n }) as RunSummary
const DEFAULT_POWER = serverPower({})

describe('usersAtSlo: the most concurrent users still at or above the SLO (common.js:171-185)', () => {
  it('inside the measured range: read on the straight line between the two batches around it', () => {
    expect(usersAtSlo(pts([[1, 40], [2, 30], [4, 22], [8, 15]]), 20)).toEqual({ v: 4 + (2 / 7) * 4, ge: false })
  })
  it('at a measured batch: that batch', () => {
    expect(usersAtSlo(pts([[1, 40], [2, 30], [4, 20], [8, 15]]), 20)).toEqual({ v: 4, ge: false })
  })
  it('where speed per user crosses the SLO twice or more: the largest crossing', () => {
    // Crossings at 1.5, 3 and 5.33 users.
    const r = usersAtSlo(pts([[1, 25], [2, 15], [4, 25], [8, 10]]), 20)
    expect(r?.v).toBeCloseTo(16 / 3, 12)
    expect(r?.ge).toBe(false)
  })
  it('the largest batch still meets the SLO: that batch, as a lower bound', () => {
    expect(usersAtSlo(pts([[1, 40], [2, 30], [4, 25]]), 20)).toEqual({ v: 4, ge: true })
    expect(usersAtSlo(pts([[1, 40], [2, 30], [4, 20]]), 20)).toEqual({ v: 4, ge: true })
  })
  it('the largest batch failed and the one under it meets the SLO: still a lower bound, at that batch (Codex 9)', () => {
    expect(usersAtSlo(pts([[1, 40], [16, 30], [32, 21], [64, 10, false]]), 20)).toEqual({ v: 32, ge: true })
    // A failed batch between two others is not read.
    expect(usersAtSlo(pts([[1, 40], [2, 5, false], [4, 22], [8, 15]]), 20)).toEqual({ v: 4 + (2 / 7) * 4, ge: false })
  })
  it('no batch meets it: zero users, not a bound', () => {
    expect(usersAtSlo(pts([[1, 15], [2, 10]]), 20)).toEqual({ v: 0, ge: false })
  })
  it('one batch: that batch as a bound when it meets the SLO, else zero', () => {
    expect(usersAtSlo(pts([[16, 30]]), 20)).toEqual({ v: 16, ge: true })
    expect(usersAtSlo(pts([[16, 10]]), 20)).toEqual({ v: 0, ge: false })
  })
  it('no OK batch, or an SLO not above zero: no figure', () => {
    expect(usersAtSlo([], 20)).toBeNull()
    expect(usersAtSlo(pts([[1, 40, false]]), 20)).toBeNull()
    expect(usersAtSlo(pts([[1, 40]]), 0)).toBeNull()
    expect(usersAtSlo(pts([[1, 40]]), Number.NaN)).toBeNull()
  })
  it('equals the old function on every sample run at seven SLOs', () => {
    let n = 0
    for (const l of RACK_LINKS)
      for (const id of l.shown)
        for (const slo of [1, 5, 10, 20, 30, 50, 100]) {
          const p = rackPoints(id, l.shape)
          expect(usersAtSlo(p, slo), `${l.name}: ${id} at ${slo}`).toEqual(OLDV.usersAtSlo(p, slo))
          n++
        }
    expect(n).toBeGreaterThan(200)
  })
})

describe('usersPerServer: × 8 ÷ devices (common.js:204)', () => {
  it('scales the users at the SLO to an 8-card server, keeping the bound', () => {
    expect(usersPerServer(pts([[1, 40], [2, 30], [4, 25]]), run('RNGD', 4), 20)).toEqual({ v: 8, ge: true })
    expect(usersPerServer(pts([[1, 40], [2, 30], [4, 20], [8, 15]]), run('RTX-PRO-6000', 2), 20)).toEqual({ v: 16, ge: false })
    expect(usersPerServer([], run('RNGD', 4), 20)).toBeNull()
  })
})

describe('serversPerRack: whole servers only (common.js:208)', () => {
  it('rounds down', () => {
    expect(serversPerRack(15, 6.5)).toBe(2)
    expect(serversPerRack(13, 6.5)).toBe(2)
    expect(serversPerRack(12.9, 6.5)).toBe(1)
    expect(serversPerRack(15, 3)).toBe(5)
    expect(serversPerRack(2, 3)).toBe(0)
  })
  it('a quotient a hair under a whole number in floating point counts as that number (+ 1e-9, Codex 9)', () => {
    expect(0.3 / 0.1).toBeLessThan(3)
    expect(serversPerRack(0.3, 0.1)).toBe(3)
  })
})

describe('usersPerRack: whole servers × users per server (common.js:205-210)', () => {
  const fourBatches = pts([[1, 40], [2, 30], [4, 20], [8, 15]])
  it('RNGD ×4 at 15 kW: 5 servers of 3 kW', () => {
    expect(usersPerRack(fourBatches, run('RNGD', 4), 20, 15, DEFAULT_POWER)).toEqual({ v: 40, ge: false, servers: 5, perServer: 8, kw: 3 })
  })
  it('a hardware with no server power: no figure', () => {
    expect(usersPerRack(fourBatches, run('MI300X', 1), 20, 15, DEFAULT_POWER)).toBeNull()
  })
  it('a kw_ override is the server power used; kw_other gives hardware of no known family one (Codex 16)', () => {
    expect(usersPerRack(fourBatches, run('RNGD', 4), 20, 15, serverPower({ kw_rngd: '5' }))).toMatchObject({ servers: 3, kw: 5, v: 24 })
    expect(usersPerRack(fourBatches, run('MI300X', 1), 20, 15, serverPower({ kw_other: '4' }))).toEqual({
      v: 3 * 32,
      ge: false,
      servers: 3,
      perServer: 32,
      kw: 4,
    })
  })
  it('a rack too small for one server: zero servers and zero users, the users per server kept', () => {
    expect(usersPerRack(fourBatches, run('RTX-PRO-6000', 2), 20, 0.3, DEFAULT_POWER)).toEqual({ v: 0, ge: false, servers: 0, perServer: 16, kw: 6.5 })
  })
  it('no OK batch: no figure', () => {
    expect(usersPerRack([], run('RNGD', 4), 20, 15, DEFAULT_POWER)).toBeNull()
  })
  it('equals the old function on every sample run, at three SLOs, four rack powers and two server powers', () => {
    let n = 0
    for (const l of RACK_LINKS)
      for (const id of l.shown)
        for (const slo of [10, 20, 30])
          for (const rack of [15, 13, 12.9, 0.3])
            for (const settings of [{}, { kw_rngd: '0.1', kw_rtx: '4', kw_other: '4' }] as Record<string, string>[]) {
              OLDV.setState(settings)
              const p = rackPoints(id, l.shape)
              const r = rackRun(id)
              const old = OLDV.usersPerRack(p, r, slo, rack)
              const ours = usersPerRack(p, r, slo, rack, serverPower(settings))
              expect(ours, `${l.name}: ${id}, SLO ${slo}, ${rack} kW, ${JSON.stringify(settings)}`).toEqual(old)
              n++
            }
    OLDV.setState({})
    expect(n).toBeGreaterThan(1000)
  })
})

describe('usersPerRack on the rack links, against the old page (task 1 facts)', () => {
  it('every bar of every link: users, servers, users per server, bound and server power, unrounded', () => {
    let bars = 0
    for (const l of RACK_LINKS) {
      const power = serverPower(l.settings)
      const drawn = rackDrawn(l)
      expect(drawn.map((d) => d.run.id), l.name).toEqual(l.bars.map((b) => b.run))
      drawn.forEach((d, i) => {
        const old = l.bars[i]
        const ours = usersPerRack(d.points, d.run, l.slo, l.rackKw, power)
        const want = old?.none ? null : { v: old?.users, ge: old?.ge, servers: old?.servers, perServer: old?.perServer, kw: old?.kw }
        expect(ours, `${l.name}: ${d.run.id}`).toEqual(want)
        bars++
      })
    }
    expect(bars).toBe(RACK_LINKS.reduce((n, l) => n + l.bars.length, 0))
    expect(bars).toBeGreaterThan(35)
  })
  it('the named cases: a "≥" bar, zero users, both bounds, two crossings, one batch, 0.3 kW, MI300X', () => {
    const at = (part: string, hw: string) => {
      const l = rackLink(part)
      const d = rackDrawn(l).find((x) => x.run.hw.startsWith(hw))
      if (!d) throw new Error(`${hw} not drawn on ${part}`)
      return usersPerRack(d.points, d.run, l.slo, l.rackKw, serverPower(l.settings))
    }
    expect(at('a "≥" bar', 'RNGD')).toMatchObject({ v: 640, ge: true, servers: 5, perServer: 128 })
    expect(at('a "≥" bar', 'RTX')).toMatchObject({ v: 0, ge: false, servers: 2 })
    expect(at('both figures are bounds', 'RTX')).toMatchObject({ v: 256, ge: true, servers: 2, perServer: 128 })
    expect(at('crosses SLO 20 twice', 'RTX')).toMatchObject({ v: 48, ge: false, servers: 2, perServer: 24 })
    expect(at('one measured batch', 'H100')).toMatchObject({ v: 128, ge: true, servers: 1, perServer: 128 })
    expect(at('rack=0.3', 'RNGD')).toMatchObject({ servers: 3 })
    expect(at('rack=0.3', 'RTX')).toMatchObject({ servers: 0, v: 0 })
    expect(at('MI300X with kw_other=4', 'MI300X')).toMatchObject({ servers: 3, kw: 4 })
    expect(at('a hardware with no server power', 'MI300X')).toBeNull()
  })
})
