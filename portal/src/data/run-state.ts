import type { Loadable, LoadedRun, RunSummary, SiteIndex } from './types'

export type RunLoadable = Loadable<{ run: RunSummary; loaded: LoadedRun } | null>

// The run an id names in a loaded index; undefined when it names none, or no id was given (run.js:40).
export function findRun(index: SiteIndex, id: string | undefined): RunSummary | undefined {
  return id === undefined ? undefined : index.runs.find((r) => r.id === id)
}

// What Run details shows, from the state of the index and of the run's own file (null: not asked for yet).
// Only an id missing from an index that did load is "no run" (null); a run file that fails is a load failure
// (run.js:40-43, common.js:45, 317-325).
export function runState(
  index: Loadable<SiteIndex>,
  id: string | undefined,
  file: Loadable<LoadedRun> | null,
): RunLoadable {
  if (index.state !== 'ready') return index
  const run = findRun(index.value, id)
  if (!run) return { state: 'ready', value: null }
  if (file === null || file.state === 'loading') return { state: 'loading' }
  if (file.state === 'failed') return file
  return { state: 'ready', value: { run, loaded: file.value } }
}
