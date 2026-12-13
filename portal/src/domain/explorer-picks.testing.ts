// For tests only: the Pick runs… sample scripts/explorer-samples-s3-picks.mjs copied from the reference site, and the
// old Explorer's facts for its links (read by scripts/explorer-old.mjs, slice 3 task 1). Expected lists, leads and
// multiples come from here. The whole index and the release models' files are the Across releases sample's.
import { decodeRunFile } from '../data/point'
import type { LoadedRun, RunFile } from '../data/types'
import sample from '../data/samples/explorer-picks.sample.json'
import { R_INDEX, R_LOADED } from './explorer-releases.testing'

export { R_FEATURED, R_INDEX, CTX, settingsOf, rrun, rpoints } from './explorer-releases.testing'

if (sample.generated !== R_INDEX.generated) throw new Error('the Pick runs… sample is not of the releases sample’s site')

const FILES = sample.files as unknown as Record<string, RunFile>
// Every run file of both samples: the release models' and the Pick runs… models'.
export const P_LOADED: ReadonlyMap<string, LoadedRun> = new Map([
  ...R_LOADED,
  ...Object.entries(FILES).map(([id, f]) => [id, decodeRunFile(f)] as const),
])

// What the old Explorer did with one link (explorer-old.page.js).
export interface PicksLink {
  name: string
  old: string
  new: string
  model: string
  shape: string
  x: string
  y: string
  // The runs it lists for ticking, in its order, and whether each was ticked (explorer.js:271-289).
  candidates: { id: string; ticked: boolean }[]
  // The runs it drew, in its order.
  shown: string[]
  // The RNGD run its multiple is read from (explorer.js:357); null when it drew none.
  lead: string | null
  vsAsked: string | null
  // The run the multiple is read against (explorer.js:358): `vs` when it names a drawn GPU run.
  against: string | null
  multiple: number | null
  multipleText: string | null
  notMeasured: string | null
}
export const P_LINKS = sample.links as unknown as PicksLink[]

export function picksLink(part: string): PicksLink {
  const found = P_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} Pick runs… links named like "${part}"`)
  return found[0] as PicksLink
}
