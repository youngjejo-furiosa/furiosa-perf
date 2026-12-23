// Whether a setting is used by what the page draws (layout plan, task 1): SLO, server power and rack power. A setting
// that does nothing is not drawn (the user's rule; D168 before it, for Embedding and Rerank); its value stays in the
// address, so it is as it was when it is drawn again.
import { isPooling, type PoolingScenario } from '../pooling/state'
import type { ExplorerScenario } from './state'

export interface SettingUse {
  slo: boolean
  serverPower: boolean
  rackPower: boolean
}

// Server power: where the metric, the Batches metric or the rack chart divides by it. "Best per side", which scores in
// TPS/kW, does not count by itself (ruling 3), nor does a custom Y, whose formula has no server power. Rack power: the
// rack chart. Embedding and Rerank use none of the three.
export function settingUse(view: ExplorerScenario | PoolingScenario): SettingUse {
  if (isPooling(view)) return { slo: false, serverPower: false, rackPower: false }
  return { slo: true, serverPower: view.y.dependsOn.serverPower || view.tableMetric.dependsOn.serverPower || view.rack, rackPower: view.rack }
}
