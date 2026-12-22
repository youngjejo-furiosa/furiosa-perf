// Whether a column setting is used by what the page draws (slice 8, the seam for round 4): SLO, server power and rack
// power. A setting not used is not drawn (D168; the designer, 22 Dec): the column's parts leave it out
// (model-scenario-group, power-cost-group), and the page leaves the Power and cost card out when neither power is used;
// its value stays in the address. The generation scenario uses all three; Embedding and Rerank none (slice 8 task 2).
// Round 4's fuller rule changes this body.
import { isPooling, type PoolingScenario } from '../pooling/state'
import type { Applies } from './metric-bar'
import type { ExplorerScenario } from './state'

export interface SettingUse {
  slo: Applies
  serverPower: Applies
  rackPower: Applies
}

const USED: Applies = { applies: true, reason: undefined }
const NOT_POOLING: Applies = { applies: false, reason: 'Not used on Embedding and Rerank.' }

export function settingUse(view: ExplorerScenario | PoolingScenario): SettingUse {
  if (isPooling(view)) return { slo: NOT_POOLING, serverPower: NOT_POOLING, rackPower: NOT_POOLING }
  return { slo: USED, serverPower: USED, rackPower: USED }
}
