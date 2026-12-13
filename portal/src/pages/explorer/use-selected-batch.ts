import { useState } from 'react'

// The selected batch (D26; K4: the portal holds the selected point, shared by the curve and Batches). Page state for
// the visit, not in the address (map Q11 is parked). One hook, held by ExplorerPage: Batches selects and shows it now;
// the curve can neither mark nor set it until the kit's chart takes a selected point (K4), and then binds to the same
// state.
export function useSelectedBatch(): [number | undefined, (conc: number | undefined) => void] {
  const [selected, setSelected] = useState<number | undefined>(undefined)
  return [selected, setSelected]
}
