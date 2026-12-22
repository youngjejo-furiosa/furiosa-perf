// Whether a setting is used (slice 8, the seam for round 4): SLO, server power and rack power. On every task the
// generation scenario draws, all three are used, so the column draws them as before.
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { readExplorer, resolveScenario } from './state'
import { settingUse } from './setting-use'
import { readPooling, resolvePooling } from '../pooling/state'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured

describe('settingUse', () => {
  it('on Text and Image + text: SLO, server power and rack power all used, no reason', () => {
    const used = { applies: true, reason: undefined }
    for (const settings of [{}, { task: 'image-text' }, { rackview: 'show' }, { y: 'ttft50' }, { y: 'power' }] as Record<string, string>[]) {
      const s = resolveScenario(INDEX, FEATURED, readExplorer(settings), settings)
      expect(settingUse(s), JSON.stringify(settings)).toEqual({ slo: used, serverPower: used, rackPower: used })
    }
  })
  // Slice 8 task 2 (D168): not used means not drawn. No metric of Embedding or Rerank reads any of the three.
  it('on Embedding and Rerank: none of the three is used, each with its reason', () => {
    for (const settings of [{ task: 'embedding' }, { task: 'rerank' }, { task: 'embedding', y: 'e2el50' }, { task: 'rerank', y: 'duration' }] as Record<string, string>[]) {
      const s = resolvePooling(INDEX, readPooling(settings))
      if (s === undefined) throw new Error(`no pooling view for ${JSON.stringify(settings)}`)
      const use = settingUse(s)
      expect([use.slo.applies, use.serverPower.applies, use.rackPower.applies], JSON.stringify(settings)).toEqual([false, false, false])
      for (const a of [use.slo, use.serverPower, use.rackPower]) expect(a.reason).toBe('Not used on Embedding and Rerank.')
    }
  })
})
