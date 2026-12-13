// For tests only: the samples scripts/explorer-samples.mjs copied from the reference site, and the old Explorer's
// facts for them (read from the old page by scripts/explorer-old.mjs). Expected values come from here.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { Point, RunFile, RunSummary, SiteIndex } from '../data/types'
import indexSample from '../data/samples/explorer-index.sample.json'
import oldSample from '../data/samples/explorer-old.sample.json'
import runsSample from '../data/samples/explorer-runs.sample.json'

export interface OldCell {
  text: string
  failed?: string
}
export interface OldLink {
  name: string
  settings: Record<string, string>
  model: string
  shapes: string[]
  shape: string
  x: string
  y: string
  slo: number
  shown: string[]
  vs: string
  // Every point the old chart plotted: [batch, x, y], unrounded (HOVER.curves).
  curves: { run: string; points: [number, number, number][] }[]
  multiple: number | null
  multipleText: string | null
  notMeasured: string | null
  // Summary's reader (common.js:189-199) on each shown run, at `slo`.
  tpsPerKwAtSlo: Record<string, { v: number; ge?: boolean } | null>
  serverPower: Record<string, string>
  rackShown: string | null
  // The Batches table for each metric, a column per shown run in `shown` order; once per pair and setting.
  batches: Record<string, { rows: { batch: number; cells: OldCell[] }[] }>
}

export const INDEX = indexSample as SiteIndex
// pools: the runs the old page drew from for a model at a shape (its series list: runs with points there).
export const OLD = oldSample as unknown as { pools: Record<string, { shape: string; ids: string[] }>; links: OldLink[] }
const FILES = runsSample as unknown as Record<string, RunFile>

export function link(part: string): OldLink {
  const found = OLD.links.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} sample links named like "${part}"`)
  return found[0] as OldLink
}

export function run(id: string): RunSummary {
  const r = INDEX.runs.find((x) => x.id === id)
  if (!r) throw new Error(`no sample run ${id}`)
  return r
}

export function points(id: string, shape: string): Point[] {
  const file = FILES[id]
  if (!file) throw new Error(`no sample run file ${id}`)
  return pointsAt(decodeRunFile(file).points, shape)
}
