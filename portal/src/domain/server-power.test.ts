import { describe, expect, it } from 'vitest'
import { OLD } from './explorer-samples.testing'
import { oldViewer } from './old-viewer.testing'
import { FAMILY_NAME, POWER_FAMILIES, RACK_KW, SERVER_KW, powerFigures, powerFold, powerLine, powerPatch, rackPatch, rackPower, serverPower } from './server-power'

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

describe('the Power and cost figures (structure doc; Codex 11)', () => {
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

// The closed Power and cost's one line (layout B2, L6; question 6; Codex #14 on the B2 plan): the server power of the
// hardware on the chart, by the name Power and cost gives it, then rack power. Numbers as the old page wrote them,
// JavaScript's own (common.js:159).
describe('powerLine: the closed group’s one line', () => {
  const at = (settings: Record<string, string>) => serverPower(settings)
  it('the default pair: RNGD and RTX PRO 6000, then rack power', () => {
    expect(powerLine(['RNGD', 'RTX-PRO-6000'], at({}), 15)).toBe('RNGD 3 kW · RTX PRO 6000 6.5 kW · rack 15 kW')
  })
  it('names only the hardware drawn: no H100 or H200 unless drawn', () => {
    expect(powerLine(['RNGD'], at({}), 15)).toBe('RNGD 3 kW · rack 15 kW')
    expect(powerLine(['RNGD', 'H100-80GB-HBM3', 'RTX-PRO-6000'], at({}), 15)).toBe('RNGD 3 kW · RTX PRO 6000 6.5 kW · H100 10.2 kW · rack 15 kW')
  })
  it('the figures follow the address, as the fields do, and the rack power given', () => {
    expect(powerLine(['RNGD', 'RTX-PRO-6000'], at({ kw_rngd: '4.5', kw_rtx: '-1' }), 20)).toBe('RNGD 4.5 kW · RTX PRO 6000 6.5 kW · rack 20 kW')
  })
  it('one entry per power family, in the fields’ order, whatever the chart’s order and however many runs share it', () => {
    // Five RNGD releases (Across releases); an RTX 4090 takes the RTX PRO 6000's server (FAMILY_NAME, D48).
    expect(powerLine(['RNGD', 'RNGD', 'RNGD', 'RNGD', 'RNGD'], at({}), 15)).toBe('RNGD 3 kW · rack 15 kW')
    expect(powerLine(['H200', 'RTX-4090', 'RNGD', 'RTX-PRO-6000'], at({}), 15)).toBe('RNGD 3 kW · RTX PRO 6000 6.5 kW · H200 10.2 kW · rack 15 kW')
  })
  it('hardware outside the four families: named by its own name with kw_other, after them; left out with no power (as line 3)', () => {
    const odd = ['RNGD', 'RTX-PRO-6000', 'RTX-4090', 'MI300X']
    expect(powerLine(odd, at({ kw_other: '4' }), 15)).toBe('RNGD 3 kW · RTX PRO 6000 6.5 kW · MI300X 4 kW · rack 15 kW')
    expect(powerLine(odd, at({}), 15)).toBe('RNGD 3 kW · RTX PRO 6000 6.5 kW · rack 15 kW')
    expect(powerLine(['MI300X', 'Gaudi-3', 'MI300X'], at({ kw_other: '2' }), 15)).toBe('MI300X 2 kW · Gaudi 3 2 kW · rack 15 kW')
  })
  it('nothing on the chart (no run ticked, or the runs still resolving): rack power alone', () => {
    expect(powerLine([], at({}), 15)).toBe('Rack 15 kW')
    expect(powerLine(['MI300X'], at({}), 12)).toBe('Rack 12 kW')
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
  it('the figure already shown writes nothing', () => {
    expect(powerPatch({}, 'rngd', 3)).toBeUndefined()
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
  it('the figure already shown writes nothing', () => {
    expect(rackPatch({}, 15)).toBeUndefined()
    expect(rackPatch({ rack: '20' }, 20)).toBeUndefined()
    expect(rackPatch({}, null)).toBeUndefined()
  })
})

// The folded "Server power" card (lifted from RNGD vs GPU's page.ts for Releases, slice 6 D146; Codex #16 on its plan):
// the caller names the families in use, as it resolved them: none, one or two. RNGD vs GPU passes RNGD and the
// compared GPU's family where that has a default figure; Releases passes RNGD alone.
describe('powerFold: the server power fold over the families the caller names', () => {
  it('no family: no fold (a metric that does not divide by server power)', () => {
    expect(powerFold([], {})).toBeUndefined()
    expect(powerFold([], { kw_rngd: '5' })).toBeUndefined()
  })
  it('one family: one field, and only that one, whatever else the address names', () => {
    const settings = { kw_rngd: '5', kw_rtx: '8', kw_h100: '9', kw_other: '7' }
    const f = powerFold(['rngd'], settings)
    expect(f?.fields).toEqual([{ family: 'rngd', name: 'RNGD', kw: 5, placeholder: false, changed: true }])
    expect(f?.line).toBe('RNGD 5 kW')
    expect(f?.title).toBe('Server power')
    expect(f?.changed).toBe(true)
  })
  it('two families, in the order given, each with its figure, placeholder and change', () => {
    const f = powerFold(['rngd', 'h100'], { kw_h100: '10.2' })
    expect(f?.fields.map((x) => [x.family, x.name, x.kw, x.placeholder, x.changed])).toEqual([
      ['rngd', 'RNGD', 3, false, false],
      ['h100', 'H100', 10.2, true, false],
    ])
    expect(f?.line).toBe('RNGD 3 kW · H100 10.2 kW')
    expect(f?.changed).toBe(false)
    expect(powerFold(['rtx', 'rngd'], {})?.fields.map((x) => x.family)).toEqual(['rtx', 'rngd'])
  })
  it('a figure that differs from its default opens the fold; one typed as the default does not (the old familyKw !== SERVER_KW)', () => {
    expect(powerFold(['rngd', 'rtx'], { kw_rtx: '8' })?.changed).toBe(true)
    expect(powerFold(['rngd', 'rtx'], { kw_rngd: '3' })?.changed).toBe(false)
    expect(powerFold(['rngd'], { kw_rtx: '8' })?.changed).toBe(false)
  })
  it('each figure is the one the page computes with (powerFigures): zero, text or below zero keep the default', () => {
    for (const v of ['0', '-1', 'abc', '']) expect(powerFold(['rngd'], { kw_rngd: v })?.fields[0]?.kw).toBe(3)
  })
})
