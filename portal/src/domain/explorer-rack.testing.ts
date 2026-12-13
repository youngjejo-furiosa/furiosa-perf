// For tests only: the rack chart sample scripts/explorer-samples-s4-rack.mjs copied from the reference site, and the
// old Explorer's rack facts for its links (read by scripts/explorer-old.mjs, slice 4 task 1). Expected users, servers,
// users per server and bounds come from here.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { Point, RunFile, RunSummary } from '../data/types'
import sample from '../data/samples/explorer-rack.sample.json'

const RUNS = sample.runs as unknown as RunSummary[]
const FILES = sample.files as unknown as Record<string, RunFile>

// One bar as the old page worked it out (common.js usersPerRack); `none` where it gave none (no server power), and
// then no figures.
export interface OldBar {
  run: string
  none?: true
  users?: number
  servers?: number
  perServer?: number
  ge?: boolean
  kw?: number
}

export interface RackLink {
  name: string
  old: string
  new: string
  // The old address's settings: its kw_ keys give the server power.
  settings: Record<string, string>
  shape: string
  x: string
  // The runs the old page drew, in its order; the run its header multiple is read from and against.
  shown: string[]
  lead: string | null
  against: string | null
  slo: number
  rackKw: number
  // One per run drawn, in drawn order.
  bars: OldBar[]
  // The old rack line: the first RNGD bar over the best GPU bar (explorer.js:455-456, :479-480), unrounded.
  multiple: { value: number; of: string; over: string; overBound: boolean; text: string } | null
  // What the old page wrote at each bar's end and under it, in drawn order.
  texts: { value: string; servers: string }[]
}

export const RACK_LINKS = sample.links as unknown as RackLink[]

export function rackLink(part: string): RackLink {
  const found = RACK_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} rack links named like "${part}"`)
  return found[0] as RackLink
}

export function rackRun(id: string): RunSummary {
  const r = RUNS.find((x) => x.id === id)
  if (!r) throw new Error(`no sample run ${id}`)
  return r
}

export function rackPoints(id: string, shape: string): Point[] {
  const file = FILES[id]
  if (!file) throw new Error(`no sample run file ${id}`)
  return pointsAt(decodeRunFile(file).points, shape)
}

// The runs a link draws, in its order, each with its points at the link's shape.
export function rackDrawn(l: RackLink): { run: RunSummary; points: Point[] }[] {
  return l.shown.map((id) => ({ run: rackRun(id), points: rackPoints(id, l.shape) }))
}
