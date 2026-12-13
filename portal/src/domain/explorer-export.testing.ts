// For tests only: the export sample scripts/explorer-samples-s4-export.mjs copied from the reference site (the whole
// index and its featured list) and the old Explorer's file names for every slice 4 link (read by
// scripts/explorer-old.mjs, slice 4 task 1). Expected names come from here.
import type { Featured, RunSummary, SiteIndex } from '../data/types'
import sample from '../data/samples/explorer-export.sample.json'
import { readExplorer, resolveScenario, type ExplorerScenario } from './explorer/state'

export const E_INDEX: SiteIndex = { generated: sample.generated, runs: sample.runs as unknown as RunSummary[] }
export const E_FEATURED = sample.featured as unknown as Featured

export interface ExportLink {
  name: string
  old: string
  new: string
  // The curve's file name as the old page's EXPORTS held it, without its extension.
  main: string
  // The curve and rack file's name: as EXPORTS held it when the old page showed the rack chart (`bothDrawn`), else as
  // the old code (explorer.js:485-486) works it out for the same address.
  both: string
  bothDrawn: boolean
  // The old Batches metric's key.
  batchesKey: string
}

export const EXPORT_LINKS = sample.links as unknown as ExportLink[]

// The link of that name, else the one link whose name holds it.
export function exportLink(part: string): ExportLink {
  const exact = EXPORT_LINKS.filter((l) => l.name === part)
  const found = exact.length ? exact : EXPORT_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} export links named like "${part}"`)
  return found[0] as ExportLink
}

// An address's settings, as the store reads them.
export function settingsOf(address: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(address.split('?')[1] ?? ''))
}

// The scenario the new page resolves for a link's new address.
export function exportScenario(l: ExportLink): ExplorerScenario {
  const settings = settingsOf(l.new)
  return resolveScenario(E_INDEX, E_FEATURED, readExplorer(settings), settings)
}
