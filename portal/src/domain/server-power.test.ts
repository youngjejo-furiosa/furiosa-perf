import { describe, expect, it } from 'vitest'
import { OLD } from './explorer-samples.testing'
import { oldViewer } from './old-viewer.testing'
import { FAMILY_NAME, POWER_FAMILIES, RACK_KW, SERVER_KW, powerCard, powerControl, powerFamilies, powerFigures, powerPatch, rackPatch, rackPower, serverPower, type PowerFamily } from './server-power'

const OLDV = oldViewer()
const HW = ['RNGD', 'RTX-PRO-6000', 'H100-80GB-HBM3', 'H200', 'MI300X', '']

describe('server power of an 8-card server (common.js:145-149)', () => {
  it('the defaults and names are the old ones', () => {
    expect(SERVER_KW).toEqual(OLDV.SERVER_KW)
    expect(FAMILY_NAME).toEqual(OLDV.FAMILY_NAME)
  })
  it('each sample link’s server power is the one the old page wrote', () => {
    for (const l of OLD.links) {
      const power = serverPower(l.settings)
      for (const [key, shown] of Object.entries(l.serverPower)) {
        const hw = { kw_rngd: 'RNGD', kw_rtx: 'RTX-PRO-6000', kw_h100: 'H100-80GB-HBM3', kw_h200: 'H200' }[key] as string
        expect(power(hw), `${l.name}: ${key}`).toBe(Number(shown))
      }
    }
  })
  it('a kw_ value above zero overrides; zero, below zero, text and empty keep the default', () => {
    for (const v of ['4', '0.5', ' 7 ', '0', '-1', 'abc', '', '1e1', 'Infinity']) {
      const settings = { kw_rngd: v, kw_rtx: v, kw_h100: v, kw_h200: v, kw_other: v }
      OLDV.setState(settings)
      for (const hw of HW) expect(serverPower(settings)(hw), `kw=${JSON.stringify(v)} ${hw}`).toBe(OLDV.serverKw(hw))
    }
  })
  it('hardware of no known family has no server power unless kw_other names one', () => {
    expect(serverPower({})('MI300X')).toBeUndefined()
    expect(serverPower({ kw_other: '9' })('MI300X')).toBe(9)
  })
})

describe('rack power (explorer.js:453, common.js:203; Codex 11)', () => {
  it('15 kW by default; a value above zero overrides; anything else is 15', () => {
    expect(RACK_KW).toBe(OLDV.RACK_KW)
    expect(rackPower({})).toBe(15)
    for (const l of OLD.links.filter((x) => x.rackShown !== null)) expect(rackPower(l.settings), l.name).toBe(Number(l.rackShown))
    expect(rackPower({ rack: '0' })).toBe(15)
    expect(rackPower({ rack: '12.5' })).toBe(12.5)
  })
})

describe('every figure in use (structure doc; Codex 11)', () => {
  it('one server figure per family, in the old order, with H100 and H200 the placeholder ones', () => {
    expect(POWER_FAMILIES).toEqual(['rngd', 'rtx', 'h100', 'h200'])
    const f = powerFigures({})
    expect(f.server).toEqual([
      { family: 'rngd', name: 'RNGD', kw: 3, placeholder: false },
      { family: 'rtx', name: 'RTX PRO 6000', kw: 6.5, placeholder: false },
      { family: 'h100', name: 'H100', kw: 10.2, placeholder: true },
      { family: 'h200', name: 'H200', kw: 10.2, placeholder: true },
    ])
    expect(f.rack).toBe(15)
  })
  it('the figures follow the address by the old rules: a value above zero overrides, anything else is the default', () => {
    const f = powerFigures({ kw_rngd: '4', kw_rtx: '-1', kw_h100: 'abc', kw_h200: '12.5', rack: '20' })
    expect(f.server.map((x) => x.kw)).toEqual([4, 6.5, 10.2, 12.5])
    expect(f.rack).toBe(20)
    for (const rack of ['0', '-5', 'abc', '']) expect(powerFigures({ rack }).rack, rack).toBe(15)
    for (const l of OLD.links.filter((x) => x.rackShown !== null)) expect(powerFigures(l.settings).rack, l.name).toBe(Number(l.rackShown))
  })
})

describe('what a server power field writes (common.js:466)', () => {
  it('a value above zero is written to kw_<family>', () => {
    expect(powerPatch({}, 'rngd', 4)).toEqual({ kw_rngd: 4 })
    expect(powerPatch({ kw_rtx: '7' }, 'rtx', 8.5)).toEqual({ kw_rtx: 8.5 })
  })
  it('an emptied field or a value not above zero removes the key, so the default shows', () => {
    for (const v of [null, 0, -2, Number.NaN]) expect(powerPatch({ kw_h100: '9' }, 'h100', v)).toEqual({ kw_h100: null })
  })
  it('the figure the address already holds writes nothing; the default, typed, is written', () => {
    // The default typed is a figure given (Codex on layout task 5): it is written, and so no longer the default.
    expect(powerPatch({}, 'rngd', 3)).toEqual({ kw_rngd: 3 })
    expect(powerPatch({ kw_rtx: 'x' }, 'rtx', 6.5)).toEqual({ kw_rtx: 6.5 })
    expect(powerPatch({ kw_rngd: '4' }, 'rngd', 4)).toBeUndefined()
    expect(powerPatch({}, 'rngd', null)).toBeUndefined()
  })
})

describe('what the rack power field writes (D62; common.js:464-467)', () => {
  it('a value above zero is written to rack', () => {
    expect(rackPatch({}, 20)).toEqual({ rack: 20 })
    expect(rackPatch({ rack: '13' }, 0.3)).toEqual({ rack: 0.3 })
  })
  it('an emptied field or a value not above zero removes the key, so 15 shows', () => {
    for (const v of [null, 0, -5, Number.NaN]) expect(rackPatch({ rack: '20' }, v)).toEqual({ rack: null })
    // A key the old rule already reads as 15 (not a number) goes too.
    expect(rackPatch({ rack: 'abc' }, null)).toEqual({ rack: null })
  })
  it('the figure the address already holds writes nothing; the default, typed, is written', () => {
    expect(rackPatch({}, 15)).toEqual({ rack: 15 })
    expect(rackPatch({ rack: '20' }, 20)).toBeUndefined()
    expect(rackPatch({}, null)).toBeUndefined()
  })
})

// The "Server power" card (lifted from RNGD vs GPU's page.ts for Releases, slice 6 D146; Codex #16 on its plan), always
// open (feedback round 1, F11): the caller names the families in use, as it resolved them: none, one or two. RNGD vs
// GPU passes RNGD and the compared GPU's family where that has a default figure; Releases passes RNGD alone. Nothing
// folds, so there is no closed line and nothing opens by itself.
describe('powerCard: the server power card over the families the caller names', () => {
  it('no family: no card (a metric that does not divide by server power)', () => {
    expect(powerCard([], {})).toBeUndefined()
    expect(powerCard([], { kw_rngd: '5' })).toBeUndefined()
  })
  it('one family: one field, and only that one, whatever else the address names', () => {
    const settings = { kw_rngd: '5', kw_rtx: '8', kw_h100: '9', kw_other: '7' }
    expect(powerCard(['rngd'], settings)).toEqual({ title: 'Server power', fields: [{ family: 'rngd', name: 'RNGD', kw: 5, placeholder: false }] })
  })
  it('two families, in the order given, each with its figure and placeholder flag; no closed line, no open state', () => {
    const f = powerCard(['rngd', 'h100'], { kw_h100: '10.2' })
    expect(f?.fields.map((x) => [x.family, x.name, x.kw, x.placeholder])).toEqual([
      ['rngd', 'RNGD', 3, false],
      ['h100', 'H100', 10.2, true],
    ])
    expect(Object.keys(f ?? {})).toEqual(['title', 'fields'])
    expect(Object.keys(f?.fields[0] ?? {})).toEqual(['family', 'name', 'kw', 'placeholder'])
    expect(powerCard(['rtx', 'rngd'], {})?.fields.map((x) => x.family)).toEqual(['rtx', 'rngd'])
  })
  it('each figure is the one the page computes with (powerFigures): zero, text or below zero keep the default', () => {
    for (const v of ['0', '-1', 'abc', '']) expect(powerCard(['rngd'], { kw_rngd: v })?.fields[0]?.kw).toBe(3)
    expect(powerCard(['rngd'], { kw_rngd: '4.25' })?.fields[0]?.kw).toBe(4.25)
  })
})

// Explorer's Server power control on the chart bar (layout plan, task 1): what its trigger says, what its popover holds.
describe('powerControl', () => {
  const N = '\u202F'
  const control = (families: PowerFamily[], rack: boolean, settings: Record<string, string> = {}) => powerControl(families, rack, powerFigures(settings))
  it('the face: each family listed with its figure, a ":" between, since a name can end in a number (Codex on task 4, L7), in the old order, then the rack while the rack chart uses it', () => {
    expect(control(['rtx', 'rngd'], false)?.face).toBe(`RNGD: 3${N}kW, RTX PRO 6000: 6.5${N}kW`)
    expect(control(['rngd', 'rtx'], true, { kw_rngd: '4.25', rack: '20' })?.face).toBe(`RNGD: 4.25${N}kW, RTX PRO 6000: 6.5${N}kW, rack: 20${N}kW`)
    expect(control([], true)?.face).toBe(`rack: 15${N}kW`)
  })
  it('the widest face, which the trigger keeps room for: with the rack, whether or not it is used', () => {
    for (const rack of [false, true]) expect(control(['rngd'], rack)?.widest).toBe(`RNGD: 3${N}kW, rack: 15${N}kW`)
  })
  it('spoken: its name, then the face', () => {
    expect(control(['rngd'], false)?.said).toBe(`Server power, RNGD: 3${N}kW`)
  })
  it('the popover: a field per family listed, and rack power only while it is used', () => {
    const c = control(['rngd', 'h100'], true, { kw_h100: '9', rack: '12' })
    expect(c?.fields.map((f) => [f.family, f.name, f.kw])).toEqual([['rngd', 'RNGD', 3], ['h100', 'H100', 9]])
    expect(c?.rack).toBe(12)
    expect(control(['rngd'], false, { rack: '12' })?.rack).toBeUndefined()
  })
  it('the placeholder note only where H100 or H200 is listed', () => {
    const note = `H100 and H200 are placeholder figures (10.2${N}kW, an HGX server) until there is an official one.`
    expect(control(['rngd', 'rtx'], true)?.note).toBeUndefined()
    for (const f of ['h100', 'h200'] as const) expect(control(['rngd', f], false)?.note).toBe(note)
  })
  it('nothing to list: no control', () => {
    expect(control([], false)).toBeUndefined()
  })
})

describe('powerFamilies: the families of the hardware drawn', () => {
  it('each once, in the old order; hardware of no known family has no figure to set', () => {
    expect(powerFamilies(['RTX-PRO-6000', 'RNGD', 'RNGD', 'H200', 'MI300X'])).toEqual(['rngd', 'rtx', 'h200'])
    expect(powerFamilies([])).toEqual([])
  })
})
