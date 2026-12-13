// For tests only: the Image + text sample scripts/explorer-samples-s4-image.mjs copied from the reference site, and the
// old Explorer's Image + text facts for its links (read by scripts/explorer-old.mjs, slice 4 task 1). Expected image
// tokens, Text runs, shapes, names, sentences and text-only points come from here.
import { decodeRunFile } from '../data/point'
import { pointsAt } from '../data/shapes'
import type { LoadedRun, Point, RunFile, RunSummary, SiteIndex } from '../data/types'
import sample from '../data/samples/explorer-image.sample.json'
import { readExplorer, resolveScenario, type ExplorerScenario } from './explorer/state'
import type { MetricContext } from './metrics'
import { serverPower } from './server-power'

export const I_INDEX: SiteIndex = { generated: sample.generated, runs: sample.runs as unknown as RunSummary[] }
const FILES = sample.files as unknown as Record<string, RunFile>

// One text-only curve as the old page worked it out (explorer.js:328-342, copied into explorer-old.page.js).
export interface OldTextOnly {
  of: string // the Image + text run it belongs to
  textRun: string
  shape: string | null
  target: number
  exact: boolean
  imageTokens: number | null
  name: string // the old full name: the run's label, "text only", the shape, "≈ N text + M image"
  points: [run: string, batch: number, x: number, y: number][]
}

export interface ImageLink {
  name: string
  old: string
  new: string
  settings: Record<string, string>
  model: string
  shape: string
  x: string
  y: string
  // The runs the old page drew, in its order; the run its header multiple is read from and against.
  shown: string[]
  lead: string | null
  against: string | null
  overlay: string | null
  // Each run the old list showed, with its image tokens (null: no prompt-token counter).
  imageTokens: { run: string; value: number | null }[]
  textOnly: OldTextOnly[]
  // The old sentences about the text-only lines (explorer.js:436-441), with their leading space.
  textOnlyNote: string
  // The old legend's text-only entries, in drawn order: the name without the run's label.
  legendTextOnly: string[]
}

export const IMAGE_LINKS = sample.links as unknown as ImageLink[]

export function imageLink(part: string): ImageLink {
  const found = IMAGE_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} Image + text links named like "${part}"`)
  return found[0] as ImageLink
}

export function imageRun(id: string): RunSummary {
  const r = I_INDEX.runs.find((x) => x.id === id)
  if (!r) throw new Error(`no sample run ${id}`)
  return r
}

// A run's file as the site serves it (data/runs/<id>.json, rows only); undefined for a run the sample has no file of.
export function imageRunFile(id: string): RunFile | undefined {
  return FILES[id]
}

export function imageFile(id: string): LoadedRun {
  const file = FILES[id]
  if (!file) throw new Error(`no sample run file ${id}`)
  return decodeRunFile(file)
}

export function imagePoints(id: string, shape: string): Point[] {
  return pointsAt(imageFile(id).points, shape)
}

// The runs a link draws, in its order, each with its points at the link's shape.
export function imageDrawn(l: ImageLink): { run: RunSummary; points: Point[] }[] {
  return l.shown.map((id) => ({ run: imageRun(id), points: imagePoints(id, l.shape) }))
}

// Every file in the sample, as the page holds the files it loaded.
export function imageLoaded(ids: readonly string[] = Object.keys(FILES)): Map<string, LoadedRun> {
  return new Map(ids.map((id) => [id, imageFile(id)]))
}

// The scenario the new page resolves for an address's settings.
export function imageScenario(settings: Record<string, string>): ExplorerScenario {
  return resolveScenario(I_INDEX, {}, readExplorer(settings), settings)
}

export function imageCtx(settings: Record<string, string> = {}): MetricContext {
  return { serverPower: serverPower(settings), scale: 'measured' }
}
