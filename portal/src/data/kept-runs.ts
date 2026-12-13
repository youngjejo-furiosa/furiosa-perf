import type { Loadable, LoadedRun } from './types'

export interface KeptRuns {
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  // Files shown from the set before, while the rest of the new set loads.
  refreshing: boolean
}

// What to show while the run files of a new set load (Pick runs…, slice 3 task 7: a tick keeps the curves already
// drawn on screen while the new file loads): the files of the set shown before that the new set keeps, marked as
// refreshing. A set that is in, or failed, is shown as it is; with nothing kept, the set is loading. A file the new set
// dropped is never shown.
export function keptRuns(
  now: Loadable<ReadonlyMap<string, LoadedRun>>,
  last: ReadonlyMap<string, LoadedRun> | undefined,
  ids: readonly string[],
): KeptRuns {
  if (now.state !== 'loading' || last === undefined) return { runs: now, refreshing: false }
  const kept = new Map(ids.flatMap((id) => (last.has(id) ? [[id, last.get(id) as LoadedRun] as const] : [])))
  return kept.size ? { runs: { state: 'ready', value: kept }, refreshing: true } : { runs: now, refreshing: false }
}
