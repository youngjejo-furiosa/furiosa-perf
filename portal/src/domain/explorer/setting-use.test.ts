// Whether a setting is used by what the page draws (layout plan, task 1): SLO, server power and rack power. A setting
// that does nothing is not drawn.
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { isYChoice, METRICS } from '../metrics'
import { readExplorer, resolveScenario } from './state'
import { settingUse } from './setting-use'
import { readPooling, resolvePooling } from '../pooling/state'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const useOf = (settings: Record<string, string>) => settingUse(resolveScenario(INDEX, FEATURED, readExplorer(settings), settings))

describe('settingUse', () => {
  it('server power: with TPS per kW as the metric, and with no other metric alone, a custom one and Power included', () => {
    for (const task of ['text', 'image-text'])
      for (const y of METRICS.filter((m) => isYChoice(m.id)).map((m) => m.id))
        expect(useOf({ task, y }), `${task} ${y}`).toEqual({ slo: true, serverPower: y === 'tps_kw', rackPower: false })
  })
  it('server power: with TPS per kW as the Batches metric, whatever Y is', () => {
    for (const y of ['ttft50', 'power', 'custom']) expect(useOf({ y, table: 'tps_kw' }), y).toEqual({ slo: true, serverPower: true, rackPower: false })
    expect(useOf({ y: 'ttft50', table: 'out' }).serverPower).toBe(false)
  })
  it('the rack chart uses both powers, whatever the metric', () => {
    for (const y of ['tps_kw', 'ttft50', 'custom']) expect(useOf({ y, rackview: 'show' }), y).toEqual({ slo: true, serverPower: true, rackPower: true })
    expect(useOf({ y: 'ttft50', rackview: 'hide', rack: '20' })).toEqual({ slo: true, serverPower: false, rackPower: false })
  })
  // Ruling 3: "Best per side" scores in TPS/kW, but does not draw the setting by itself.
  it('Best per side does not count', () => {
    expect(useOf({ y: 'ttft50', counts: 'best' }).serverPower).toBe(false)
  })
  it('on Embedding and Rerank: none of the three', () => {
    for (const settings of [{ task: 'embedding' }, { task: 'rerank' }, { task: 'embedding', y: 'e2el50' }, { task: 'rerank', rackview: 'show', table: 'tps_kw' }] as Record<string, string>[]) {
      const s = resolvePooling(INDEX, readPooling(settings))
      if (s === undefined) throw new Error(`no pooling view for ${JSON.stringify(settings)}`)
      expect(settingUse(s), JSON.stringify(settings)).toEqual({ slo: false, serverPower: false, rackPower: false })
    }
  })
})
