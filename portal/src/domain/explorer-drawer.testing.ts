// For tests only: the drawer sample scripts/explorer-samples-s3-drawer.mjs copied from the reference site (each drawer
// link's run, its whole file, and what the old Run details page showed for it; slice 3 task 1's facts). Expected
// commands, flags and environment values come from here.
import { decodeRunFile } from '../data/point'
import type { LoadedRun, RunFile, RunSummary } from '../data/types'
import sample from '../data/samples/explorer-drawer.sample.json'
import { R_INDEX } from './explorer-releases.testing'

if (sample.generated !== R_INDEX.generated) throw new Error('the drawer sample is not of the releases sample’s site')

export const D_RUNS = sample.runs as unknown as RunSummary[]
const FILES = sample.files as unknown as Record<string, RunFile>
export const D_LOADED: ReadonlyMap<string, LoadedRun> = new Map(Object.entries(FILES).map(([id, f]) => [id, decodeRunFile(f)]))

// What the old Run details page showed for one drawer link (explorer-old.page.js readRunOld).
export interface DrawerLink {
  name: string
  old: string
  new: string
  id: string
  scen: string
  // The batch the address asks for; null when it asks for none.
  asked: number | null
  line: string
  // The server command as shown (one option per line) and as copied (one line); null when not recorded.
  server: string | null
  serverCopy: string | null
  serverMissing: string | null
  flags: string[]
  // The batches of the shape, in the old table's order, and whether each recorded a command.
  batches: { conc: number; ok: boolean; command: boolean }[]
  // The batch whose command the old page shows (run.js:61) and that command, portable, on one line.
  picked: number | null
  pickedCommand: string | null
  // The command stored for the exact shape and batch asked (Codex 7); null when the address asks for no batch.
  exact: { key: string; command: string | null } | null
  notes: string[]
  // Each recorded key and its value as listed: text as String writes it, nested values as JSON.
  environment: { key: string; value: string }[]
  environmentMissing: string | null
}
export const D_LINKS = sample.links as unknown as DrawerLink[]

export function drawerLink(part: string): DrawerLink {
  const found = D_LINKS.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} drawer links named like "${part}"`)
  return found[0] as DrawerLink
}

export function drun(id: string): RunSummary {
  const r = D_RUNS.find((x) => x.id === id)
  if (!r) throw new Error(`no run ${id} in the drawer sample`)
  return r
}

export function dloaded(id: string): LoadedRun {
  const l = D_LOADED.get(id)
  if (!l) throw new Error(`no run file ${id} in the drawer sample`)
  return l
}
