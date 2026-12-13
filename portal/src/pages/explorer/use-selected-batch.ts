import { batchParam } from '../../domain/explorer/state'
import { useSetting } from '../../settings'

// The selected batch (D26; K4: the portal holds the selected point, shared by the curve and Batches), in the address
// as `b`, the key Run details uses, written with a replace (slice 3 plan Q1, taken 13 Dec): a reload, a shared link
// and Back from Run details keep it, and selecting adds no Back step. Other keys leave it alone, so a model change
// keeps it; a batch the table lacks selects nothing (BatchesPanel). One hook, held by ExplorerPage: Batches selects
// and shows it now, the drawer's stepper moves it (slice 3, task 9), and the curve binds to it once the kit's chart
// takes a selected point (K4).
const REPLACE = { history: 'replace' } as const

export function useSelectedBatch(): [number | undefined, (conc: number | undefined) => void] {
  return useSetting('b', batchParam, REPLACE)
}
