// The port offset (tooling task 1; process speed plan, change 4's first part): a second port set for a second run.
import { describe, expect, it } from 'vitest'
import { NOT_OURS, PORTS, portOffset, shifted } from './ports.mjs'

describe('portOffset: PORTAL_PORT_OFFSET read and refused', () => {
  it('none, or empty, is 0: the fixed ports as today', () => {
    expect(portOffset({})).toBe(0)
    expect(portOffset({ PORTAL_PORT_OFFSET: '' })).toBe(0)
    expect(portOffset({ PORTAL_PORT_OFFSET: '0' })).toBe(0)
  })
  it('a whole number that moves the whole set clear of the fixed set and of the ports that are not ours', () => {
    expect(portOffset({ PORTAL_PORT_OFFSET: '100' })).toBe(100)
    expect(portOffset({ PORTAL_PORT_OFFSET: '20' })).toBe(20)
  })
  it('refuses what is not a whole number, or is negative or too large', () => {
    for (const v of ['abc', '1.5', '-100', '1e2', ' 100', '100 ', '2001']) expect(() => portOffset({ PORTAL_PORT_OFFSET: v }), v).toThrow(/PORTAL_PORT_OFFSET/)
  })
  it('refuses an offset whose ports overlap the fixed set (a run on each set at once would collide)', () => {
    for (const v of ['1', '2', '4', '6']) expect(() => portOffset({ PORTAL_PORT_OFFSET: v }), v).toThrow(/overlap/)
  })
  it('refuses an offset that lands on a port that is not ours (5186, 5188, 5190)', () => {
    // 5183 + 7 = 5190; 5181 + 7 = 5188; 5187 + 9 = 5196 is fine but 5181 + 9 = 5190.
    for (const v of ['7', '9']) expect(() => portOffset({ PORTAL_PORT_OFFSET: v }), v).toThrow(/not ours/)
  })
})

describe('shifted', () => {
  it('adds the offset to every fixed port', () => {
    const env = { PORTAL_PORT_OFFSET: '100' }
    expect(Object.values(PORTS).map((p) => shifted(p, env))).toEqual(Object.values(PORTS).map((p) => p + 100))
    expect(shifted(PORTS.checks, {})).toBe(5187)
  })
  it('the fixed set is the five of the brief plus Vite preview, and none is a port that is not ours', () => {
    expect(PORTS).toEqual({ dev: 5181, preview: 5182, old: 5183, new: 5184, noData: 5185, checks: 5187 })
    expect(Object.values(PORTS).filter((p) => NOT_OURS.includes(p))).toEqual([])
  })
})

describe('gatesPorts: the sets one gates run takes (tooling task 1b, Codex #10; tooling task 2, parity in lanes)', () => {
  it('the checks on the offset, the exports 100 above it, the three parity lanes 200, 400 and 600 above it, all apart', async () => {
    const { gatesPorts } = await import('./ports.mjs')
    expect(gatesPorts({})).toEqual({ main: 0, exports: 100, lanes: [200, 400, 600] })
    expect(gatesPorts({ PORTAL_PORT_OFFSET: '800' })).toEqual({ main: 800, exports: 900, lanes: [1000, 1200, 1400] })
    for (const o of ['0', '800']) {
      const s = gatesPorts({ PORTAL_PORT_OFFSET: o })
      const sets = [s.main, s.exports, ...s.lanes].map((x) => Object.values(PORTS).map((p) => p + x))
      sets.forEach((a, i) => sets.slice(i + 1).forEach((b) => expect(a.filter((p) => b.includes(p)), o).toEqual([])))
    }
  })
  it('refuses an offset that is not a multiple of the block (800), so two gates runs never share a port', async () => {
    const { gatesPorts } = await import('./ports.mjs')
    for (const o of ['100', '20', '200', '400', '600']) expect(() => gatesPorts({ PORTAL_PORT_OFFSET: o }), o).toThrow(/multiple of 800/)
  })
  it('refuses a block whose last lane would leave the allowed range', async () => {
    const { gatesPorts } = await import('./ports.mjs')
    expect(() => gatesPorts({ PORTAL_PORT_OFFSET: '1600' })).toThrow(/PORTAL_PORT_OFFSET/)
  })
})
