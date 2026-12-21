// Whether a setting is used (slice 8, the seam for round 4): SLO, server power and rack power. On every task the
// generation scenario draws, all three are used, so the column draws them as before.
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { readExplorer, resolveScenario } from './state'
import { settingUse } from './setting-use'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured

describe('settingUse', () => {
  it('on Text, Image + text and every other task Explorer resolves today: SLO, server power and rack power all used, no reason', () => {
    const used = { applies: true, reason: undefined }
    for (const settings of [{}, { task: 'image-text' }, { task: 'embedding' }, { task: 'rerank' }, { rackview: 'show' }, { y: 'ttft50' }] as Record<string, string>[]) {
      const s = resolveScenario(INDEX, FEATURED, readExplorer(settings), settings)
      expect(settingUse(s), JSON.stringify(settings)).toEqual({ slo: used, serverPower: used, rackPower: used })
    }
  })
})
