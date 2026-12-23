// For tests only (slice 7, plan tasks 3 and 4): the reference links with what the old Data page showed and saved on
// each (data-page.sample.json, written from task 1's reader by scripts/data-samples-s7.mjs), every run's file, made-up
// runs, and D125's renaming, by which the old page's words become the new page's. The tests hold the new rules to the
// sample and to the old data.js run in Node (old-viewer.testing.ts, oldData) on the same states.
import type { RunFile, RunSummary } from '../../data/types'
import sample from '../../data/samples/data-page.sample.json'
import metrics from '../../data/samples/summary-metrics.sample.json'
import { hashCodec } from '../../settings/codec'
import type { RawSettings } from '../../settings/types'
import { backendLabel, hardwareLabel } from '../platforms'
import { taskName } from '../scenario'

const S = sample as any

// A run as the index has it: the sample keeps the fields Data reads; the rest are filled, empty.
export const asRun = (r: Partial<RunSummary> & { id: string }): RunSummary => ({
  kind: 'baseline', task: 'text', model: 'm', model_id: 'org/m', hw: 'RNGD', n: 1, layout: '', backend: 'furiosa-llm', ver: '2026.4.0',
  date: '2026-11-24T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes: [], ...r,
})
export const RUNS: readonly RunSummary[] = (S.runs as RunSummary[]).map(asRun)
export const runAt = (i: number) => RUNS[i] as RunSummary
export const idsOf = (rs: readonly { id: string }[]) => rs.map((r) => r.id)

// Every reference run's file as the site serves it: from the metric list's sample, or this one's for the runs it lacks.
const FILES: Readonly<Record<string, RunFile>> = { ...(metrics.files as unknown as Record<string, RunFile>), ...(S.runFiles as Record<string, RunFile>) }
export function runFile(id: string): RunFile {
  const f = FILES[id]
  if (!f) throw new Error(`no run file for ${id} in the samples`)
  return f
}
export const REFERENCE_FILES: Readonly<Record<string, RunFile>> = Object.fromEntries(RUNS.map((r) => [r.id, runFile(r.id)]))

// The old page's fixed words and options (the same on every link).
export interface OldWords {
  title: string
  labels: string[]
  search: { label: string; placeholder: string }
  button: string
  totals: string[]
  heads: string[]
  caption: string
  panels: Record<'platform' | 'model', { title: string; line: string }>
}
export const OLD_WORDS = S.words as OldWords
export const OLD_OPTIONS = S.options as Record<'kind' | 'dtask' | 'hw', [string, string][]>

// A row of the old table for a run: ten cells, the Failed cell's colour, the Details and JSON addresses.
export interface OldRow {
  cells: string[]
  failedColor: 'fail' | 'faint'
  details: string
  json: string
  download: string
}
export function oldRow(i: number): OldRow {
  const r = S.rows[i]
  if (!r) throw new Error(`run ${i} is shown on no reference link`)
  return { cells: r.slice(0, 10), failedColor: r[10], details: r[11], json: r[12], download: r[13] }
}

export interface OldCsv {
  name: string
  anchor: string
  size: number
  lines: number
  sha256: string
}
export interface DataLink {
  name: string
  old: string
  new: string
  /** What the old page showed at the old address. */
  values: [string, string][]
  search: string
  totals: string[]
  failedColour: string
  panels: { kind: 'platform' | 'model'; tiles: [string, string, string][] }[]
  filtered: string[]
  sorted: string[]
  csvs: { kind: 'runs' | 'platform' | 'model'; key: string; file: OldCsv }[]
}
export const LINKS: readonly DataLink[] = (S.links as any[]).map((l) => ({
  ...l,
  filtered: l.filtered.map((i: number) => runAt(i).id),
  sorted: l.sorted.map((i: number) => runAt(i).id),
  csvs: l.csvs.map(([kind, key, f]: [string, string, number]) => {
    const [name, anchor, size, lines, sha256] = S.csvs[f]
    return { kind, key, file: { name, anchor, size, lines, sha256 } }
  }),
}))
export const SAMPLE_STAMP: string = S.generated
export const RUN_INDEX: ReadonlyMap<string, number> = new Map(RUNS.map((r, i) => [r.id, i]))

// What location.hash gives for an address, read by the portal's codec; the old router reads it the same way
// (common.js:298-301: URLSearchParams over the part after "?").
export const settingsOf = (address: string): RawSettings =>
  hashCodec.read({ hash: new URL(`https://portal.invalid/${address}`).hash, search: '' }).settings
// The old page's STATE for an address (common.js:301-302; no `slo` on this page).
export const oldState = (address: string): Record<string, string> => ({ ...settingsOf(address) })

// The unknown-value links (D110): "<x> (same address)" pairs with the link of the old page at the fallback.
export const isSameAddressPair = (name: string) => name.endsWith('(same address)')
export function pairOf(name: string): DataLink {
  const stem = name.replace(' (same address)', '')
  const pair = LINKS.find((l) => l.name !== name && l.name.startsWith(stem + ', against '))
  if (!pair) throw new Error(`no fallback pair for ${name}`)
  return pair
}

// D125's renaming: the old page's words as the new page writes them, each named by its reason.
export const RENAMED = {
  hardware: 'D125 (1): shared hardware names in the filter, table and platform tiles (D111)',
  task: 'D125 (2): task names in the filter and table, and the Task and Hardware lists\' order (D111, D112)',
  oneRun: 'D125 (5): "1 run" and "1 point" (D115; portal-orch\'s call after tasks 3-4)',
  models: 'D125: Models with a thousands separator from 1,000 (D113)',
} as const
// "RNGD ×4 tp2-dp2": the hardware part named (D125 (1)).
export function renameHardwareCell(cell: string, hw: string): string {
  if (!cell.startsWith(`${hw} ×`)) throw new Error(`the Hardware cell "${cell}" does not start with ${hw}`)
  return hardwareLabel(hw) + cell.slice(hw.length)
}
// The old "RTX-PRO-6000 · vLLM 0.12.0", for the key "RTX-PRO-6000|vllm|0.12.0".
export function renamePlatformName(name: string, key: string): string {
  const [hw = '', backend = '', ver = ''] = key.split('|')
  if (name !== `${hw} · ${backendLabel(backend)} ${ver}`) throw new Error(`the platform name "${name}" is not the old one of ${key}`)
  return `${hardwareLabel(hw)}, ${backendLabel(backend)} ${ver}`
}
export const renameTaskCell = (cell: string) => taskName(cell)
// Feedback round 1 task 11 (portal-orch's call, 17 Dec; listed as 'Run tab wording'): a tile tab's line says its runs
// are "on the Run tab", where the old panel said "shown below". Exactly one occurrence, or the old line is not the one.
export function renamePanelLine(line: string): string {
  if (line.split(' shown below').length !== 2) throw new Error(`the line "${line}" does not say "shown below" once`)
  return line.replace(' shown below', ' on the Run tab')
}
// "81 runs · 999 points · CSV" as the page writes it since the writing rule (separator.ts): "81 runs, 999 points".
export function renameTileLine(line: string): string {
  const m = /^([\d,]+) runs · ([\d,]+) points · CSV$/.exec(line)
  if (!m) throw new Error(`the tile's line "${line}" is not the old one`)
  return `${m[1]} ${m[1] === '1' ? 'run' : 'runs'}, ${m[2]} ${m[2] === '1' ? 'point' : 'points'}`
}

// Task 4: a CSV as the data form writes it, read back into cells (RFC 4180 with LF line ends; a CR is a cell's own
// character), each cell's text and whether it was quoted. For the real-runs check and the writer's round trips.
export interface ParsedCell {
  text: string
  quoted: boolean
}
export function parseCsv(text: string): ParsedCell[][] {
  const rows: ParsedCell[][] = []
  let row: ParsedCell[] = []
  let i = 0
  while (i < text.length) {
    let cell = ''
    const quoted = text[i] === '"'
    if (quoted) {
      i++
      for (;;) {
        const j = text.indexOf('"', i)
        if (j < 0) throw new Error(`a quoted cell is not closed (row ${rows.length + 1})`)
        cell += text.slice(i, j)
        if (text[j + 1] === '"') {
          cell += '"'
          i = j + 2
        } else {
          i = j + 1
          break
        }
      }
    } else {
      while (i < text.length && text[i] !== ',' && text[i] !== '\n') cell += text[i++]
    }
    row.push({ text: cell, quoted })
    if (text[i] === ',') {
      i++
    } else if (text[i] === '\n' || i >= text.length) {
      rows.push(row)
      row = []
      i++
    } else throw new Error(`a character after a quoted cell (row ${rows.length + 1})`)
  }
  if (row.length) rows.push(row)
  return rows
}
// A runs CSV row typed back as the index has it: n, num_points and failed as numbers where the text is one as
// JavaScript prints it, flags as the list the cell joins, every other column as text.
const NUMBERS: ReadonlySet<string> = new Set(['n', 'num_points', 'failed'])
export function typedRun(names: readonly string[], texts: readonly string[]): Record<string, unknown> {
  return Object.fromEntries(
    names.map((name, i) => {
      const t = texts[i] ?? ''
      if (NUMBERS.has(name) && t !== '' && String(Number(t)) === t) return [name, Number(t)]
      if (name === 'flags') return [name, t === '' ? [] : t.split(' ')]
      return [name, t]
    }),
  )
}
