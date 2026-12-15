import { describe, expect, it } from 'vitest'
import { numberPatch, type NumberControl } from './controls'

// The shared number control (slice 6 D146, lifted from RNGD vs GPU's page.ts for Releases): what an SLO or Rack power
// field shows, and what it writes (common.js:466): a value above zero, else the key goes and the default shows.

describe('numberPatch', () => {
  it('a value above zero is written under the control\'s key', () => {
    expect(numberPatch('slo', 15)).toEqual({ slo: 15 })
    expect(numberPatch('rack', 13.5)).toEqual({ rack: 13.5 })
    expect(numberPatch('slo', 0.25)).toEqual({ slo: 0.25 })
  })
  it('an emptied field, zero or a value below zero removes the key, so the default shows', () => {
    for (const v of [null, 0, -3]) expect(numberPatch('slo', v)).toEqual({ slo: null })
    expect(numberPatch('rack', null)).toEqual({ rack: null })
  })
  it('the key is the one given, whatever page asks', () => {
    const c: NumberControl<'slo' | 'rack'> = { key: 'rack', label: 'Rack power · kW', value: 15 }
    expect(numberPatch(c.key, 20)).toEqual({ rack: 20 })
  })
})
