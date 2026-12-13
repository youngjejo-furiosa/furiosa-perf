// For tests only: the Across releases sample scripts/explorer-samples-s3.mjs copied from the reference site, and the
// old pages' facts for its links (read by scripts/explorer-old.mjs, slice 3 task 1). Expected figures come from here.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { Featured, LoadedRun, Point, RunFile, RunSummary, SiteIndex } from '../data/types'
import sample from '../data/samples/explorer-releases.sample.json'
import { serverPower } from './server-power'
import { compareOf } from './explorer/compare'
import { resolveShown } from './explorer/shown'
import { readExplorer, resolveScenario } from './explorer/state'
import { generationRuns } from './versions'

export const R_INDEX = sample.index as unknown as SiteIndex
export const R_FEATURED = sample.featured as unknown as Featured
const FILES = sample.files as unknown as Record<string, RunFile>
export const R_LOADED: ReadonlyMap<string, LoadedRun> = new Map(Object.entries(FILES).map(([id, f]) => [id, decodeRunFile(f)]))
export const CTX = { serverPower: serverPower({}), scale: 'measured' as const }

// A drawn run's value at the SLO by the old Explorer's own reader (explorer.js:109-113) on what it plotted.
export interface OldReading {
  x: string
  y: string
  slo: number
  values: { run: string; value: number | null }[]
}
export interface ReleasesLink {
  name: string
  new: string
  // explorer-old.page.js expectedReleases: the runs the view must draw, newest first, and the task's releases with
  // no such run, newest first.
  expected: { shortcut: string; count: number; runs: string[]; versions: string[]; missing: string[] }
  atSlo: OldReading
  // The same at TPS / User where the link's X is Concurrency (Codex 6); null otherwise.
  atSloTpsUser: OldReading | null
  // The old Releases page's row for the model, count and shape (releases.js:41-75), and whether its step and total can
  // stand for the view's figures (Codex 5): "yes", or "no: why".
  releases: {
    cells: { version: string; run: string; value: number; step: number | null; previous: string | null }[]
    first: string
    last: string
    total: number | null
    texts: { cells: string[]; steps: string[]; total: string | null }
    comparable: { step: string; total: string }
  } | null
}
export const R_LINKS = sample.links as unknown as ReleasesLink[]

export function releasesLink(part: string): ReleasesLink {
  const found = R_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} releases links named like "${part}"`)
  return found[0] as ReleasesLink
}

// The settings of a new address ('#explorer?model=…&view=releases').
export function settingsOf(address: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(address.split('?')[1] ?? ''))
}

export function rrun(id: string): RunSummary {
  const r = R_INDEX.runs.find((x) => x.id === id)
  if (!r) throw new Error(`no sample run ${id}`)
  return r
}

export function rpoints(id: string, shape: string): Point[] {
  const file = R_LOADED.get(id)
  if (!file) throw new Error(`no sample run file ${id}`)
  return pointsAt(file.points, shape)
}

// The old reader's value for a run, as the facts hold it.
export function oldValue(reading: OldReading, id: string): number | null {
  const v = reading.values.find((x) => x.run === id)
  if (!v) throw new Error(`no old reading for ${id}`)
  return v.value
}

// The page's path for an address: the scenario, Compare's model (scored when `loaded` is given) and the runs drawn.
export function resolveReleases(settings: Record<string, string>, loaded?: ReadonlyMap<string, LoadedRun>) {
  const asked = readExplorer(settings)
  const s = resolveScenario(R_INDEX, R_FEATURED, asked)
  const compare = compareOf(R_INDEX, s, asked, loaded, CTX)
  return { s, asked, compare, shown: resolveShown(R_INDEX, s, asked, compare) }
}

// The task's pool, as resolveShown reads it.
export const textRuns = (): RunSummary[] => generationRuns(R_INDEX).filter((r) => r.task === 'text')
