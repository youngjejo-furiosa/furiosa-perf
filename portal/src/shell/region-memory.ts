// The regions' scroll per history entry (feedback round 1, F8; Codex #9), as pure parts: the positions, and one step of
// putting one back. use-region-memory.ts reads the entry from the settings store and runs the steps as the page draws.

export type RegionName = 'column' | 'main'

// A move the reader made that reaches a region without passing through it: the shell's page keys scroll the main area
// from the body or the bar (use-page-keys.ts). The shell sends this event to the region first, so a scroll being put
// back (use-region-memory.ts) stops, as it does for the reader's own wheel, touch, press or key inside the region, and
// the new place is remembered (feedback round 1 task 13, Codex code review #7).
export const REGION_READER_MOVE = 'portal-region-reader-move'

export interface RegionMemory {
  save(entry: string, region: RegionName, top: number): void
  load(entry: string, region: RegionName): number | undefined
}

// Kept for the visit (the module lives as long as the page is open). Keyed by the store's entry id, never the address:
// the same address twice in the history is two entries with two positions.
export function createRegionMemory(): RegionMemory {
  const positions = new Map<string, Partial<Record<RegionName, number>>>()
  return {
    save(entry, region, top) {
      positions.set(entry, { ...positions.get(entry), [region]: top })
    },
    load: (entry, region) => positions.get(entry)?.[region],
  }
}

// One step of putting a remembered scroll back, given how far the region can scroll now: as far as it can, and done once
// it holds the whole of it. While the page is still drawing (data loading, a list not yet built) it is not done, and the
// next step comes when the region's content grows.
export function restoreStep(wanted: number, max: number): { top: number; done: boolean } {
  return max >= wanted - 0.5 ? { top: Math.min(wanted, max), done: true } : { top: max, done: false }
}
