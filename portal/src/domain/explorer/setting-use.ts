// Whether a column setting is used by what the page draws (slice 8, the seam for round 4): SLO, server power and rack
// power. The column's parts draw an unused one in place, still working (model-scenario-group, power-cost-group). The
// generation scenario uses all three; Embedding and Rerank's view (task 2) and round 4's fuller rule change this body.
import type { Applies } from './metric-bar'
import type { ExplorerScenario } from './state'

export interface SettingUse {
  slo: Applies
  serverPower: Applies
  rackPower: Applies
}

const USED: Applies = { applies: true, reason: undefined }

export function settingUse(_view: ExplorerScenario): SettingUse {
  return { slo: USED, serverPower: USED, rackPower: USED }
}
