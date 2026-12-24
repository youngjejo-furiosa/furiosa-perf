// For tests only: the Releases page's reference links with what the old page settled on and worked out for each
// (releases.sample.json, written from task 1's reader by scripts/releases-samples-s6.mjs), on both reference sets: the
// main set, whose run files are the metric list's sample's, and the six set (tests/results-six), whose files the
// sample holds. Made-up indexes for the cases no link reaches are built with summary.testing.ts's madeRun and madeFile.
import { decodeRunFile } from '../../data/point'
import type { Featured, LoadedRun, RunFile, RunSummary, SiteIndex } from '../../data/types'
import sample from '../../data/samples/releases.sample.json'
import { hashCodec } from '../../settings/codec'
import type { RawSettings } from '../../settings/types'
import { oldViewer, type OldReleases, type OldViewer } from '../old-viewer.testing'
import summaryMetrics from '../../data/samples/summary-metrics.sample.json'
import { runPoints } from '../summary-metrics.testing'

const MAIN_FILES = (summaryMetrics as any).files as Record<string, RunFile>

const S = sample as any

export type SetName = 'main' | 'six'

export interface ReferenceSet {
  index: SiteIndex
  featured: Featured
  /** A run's file as the page loads it. */
  file(id: string): LoadedRun
}

const sixDecoded = new Map<string, LoadedRun>()
function setOf(name: SetName): ReferenceSet {
  const s = S.sets[name]
  const runs = (s.runs as any[]).map((r) => ({ source: '', ...r }) as RunSummary)
  return {
    index: { generated: s.generated, runs },
    featured: s.featured as Featured,
    file(id) {
      if (name === 'main') return { points: runPoints(id), details: {} }
      let f = sixDecoded.get(id)
      if (!f) {
        const raw = (s.files as Record<string, RunFile>)[id]
        if (!raw) throw new Error(`no six-set run file ${id}`)
        f = decodeRunFile(raw)
        sixDecoded.set(id, f)
      }
      return f
    },
  }
}
export const SETS: Readonly<Record<SetName, ReferenceSet>> = { main: setOf('main'), six: setOf('six') }

// What location.hash gives for an address the page is opened at, read by the portal's codec.
export const settingsOf = (address: string): RawSettings => hashCodec.read({ hash: new URL(`https://portal.invalid/${address}`).hash, search: '' }).settings

// What the old page settled on (releases.js:16-33), as the reader captured it. `dev` is the address's value as the old
// page kept it; `devApplied` the count it filtered by, or "all"; `devShown` the value the Devices select showed (null
// where the page failed before drawing it). `metricOwn` and `sortOwn` are false for a name every object has
// ("constructor", "toString"), which the old lookup took for its own.
export interface OldSettings {
  tasks: string[]
  task: string
  devs: number[]
  dev: string
  devApplied: 'all' | number
  devShown: string | null
  shapes: string[]
  shape: string | null
  metrics: string[]
  metric: string
  metricOwn: boolean
  sort: string
  sortOwn: boolean
  sortShown: string | null
  show: 'featured' | 'all' | number
  featured: string[]
  newestVer: string | null
  slo: number
  rackKw: number
  serverKw: number
  uses: { slo: boolean; rack: boolean; kw: boolean }
  higher: boolean
  point: boolean
}

// A run the old page evaluated (releases.js:44-45): its points at the shape, its value, and whether it gave a cell.
export interface OldEvaluated {
  run: string
  points: number
  v: number | null
  ge: boolean
  kept: boolean
}

// A ranked row before Show, as the old page worked it out (releases.js:62-74), each step with the release it is taken
// against, recorded by the reader (plan review Codex #2), and its band class by D134 on the unrounded step.
export interface OldStep {
  version: string
  previous: string
  value: number
  class: 'up' | 'down' | 'inside'
  text: string
}
export interface OldRow {
  key: string
  model: string
  n: number
  measured: string[]
  cells: { version: string; run: string; v: number; ge: boolean }[]
  steps: OldStep[]
  total: { value: number; class: 'up' | 'down' | 'inside'; text: string; first: string; last: string }
}
export interface OldHead {
  version: string
  short: string
  month: string
  flags: string[]
  added: string[]
}
export interface OldGrid {
  versions: string[]
  heads: OldHead[]
  ranked: OldRow[]
  order: { before: string[]; after: string[] }
  total: number
  shown: number
  more: { value: string; text: string } | null
  empty: string | null
  dropped: string[]
  counts: { version: string; up: number; down: number; compared: number }[]
  /** Per shown row key, each cell's value text by version. */
  texts: Record<string, Record<string, string>>
}

// The panel's words as the old page drew them (releases.js:111-119): the title, the caption, "How this is calculated",
// and how's three parts: the metric's own sentence, the page's method sentences, the bound's sentence (task 5).
export interface OldWords {
  title: string
  caption: string
  how: string
  parts: { metricHow: string; method: string; bound: string }
}

// The per-batch body as the old page drew it (releases.js:120-132, common.js:336-368, :453): each tile with the Total the
// page worked out and never showed (D142); the pick; the picked heading; the chart's series, oldest first, each with
// the run it draws; every batch with each series' value (the first OK record, null for none), its text by the old fmt,
// and the newest over the oldest; the legend and the axis titles (task 5).
export interface OldTile {
  key: string
  model: string
  n: number
  line: string
  total: number
  totalText: string
}
export interface OldPerBatch {
  tiles: OldTile[]
  pick: string | null
  heading: { name: string; sub: string } | null
  series: { version: string; name: string; run: string }[]
  groups: { conc: number; values: (number | null)[]; texts: (string | null)[]; ratio: number | null; multiple: string | null }[]
  legend: string[] | null
  axis: string[] | null
  empty: string | null
}

// A control as the old page showed it, in its group (RNGD, Scenario, View).
export interface OldControl {
  kind: 'select' | 'number' | 'server power'
  label?: string
  key?: string
  value?: string
  selected?: string
  options?: { value: string; label: string; selected: boolean }[]
  title?: string
  line?: string
  open?: boolean
  fields?: { label: string; key: string; value: string; changed: boolean }[]
}

export interface OldFacts {
  settings: OldSettings
  failure: string | null
  loaded: string[] | null
  evaluated: OldEvaluated[]
  grid: OldGrid | null
  words: OldWords | null
  perBatch: OldPerBatch | null
  controls: { title: string; controls: OldControl[] }[] | null
}

export interface ReleasesLink {
  set: SetName
  name: string
  /** The address the old page was read at, and the one the new page is opened at. */
  old: string
  new: string
  tags: { fallback: boolean; oldFails: boolean; arrows: boolean }
  settings: RawSettings
  facts: OldFacts
}

function expand(l: any): ReleasesLink {
  const runs = S.sets[l.set].runs as { id: string }[]
  const id = (i: number) => (runs[i] as { id: string }).id
  const grid = (i: number | null): OldGrid | null => {
    if (i === null) return null
    const g = S.grids[i]
    return {
      versions: g.versions,
      heads: g.heads.map(([version, short, month, flags, added]: any[]) => ({ version, short, month, flags, added })),
      ranked: g.rows.map((r: number) => {
        const x = S.rows[r]
        return {
          key: x.key,
          model: x.model,
          n: x.n,
          measured: x.measured,
          cells: x.cells.map(([version, run, v, ge]: any[]) => ({ version, run: id(run), v, ge })),
          steps: x.steps.map(([version, previous, value, cls, text]: any[]) => ({ version, previous, value, class: cls, text })),
          total: { value: x.total[0], class: x.total[1], text: x.total[2], first: x.total[3], last: x.total[4] },
        }
      }),
      order: g.order,
      total: g.total,
      shown: g.shown,
      more: g.more,
      empty: g.empty,
      dropped: g.dropped,
      counts: g.counts.map(([version, up, down, compared]: any[]) => ({ version, up, down, compared })),
      texts: g.texts,
    }
  }
  return {
    set: l.set,
    name: l.name,
    old: l.old,
    new: l.new,
    tags: l.tags,
    settings: settingsOf(l.new),
    facts: {
      settings: S.settings[l.s],
      failure: l.failure,
      loaded: l.loaded === null ? null : (S.lists[l.loaded] as number[]).map(id),
      evaluated: (S.evaluations[l.evaluated] as any[]).map(([run, points, v, ge, kept]) => ({ run: id(run), points, v, ge, kept })),
      grid: grid(l.g),
      words: l.w === null ? null : (S.words[l.w] as OldWords),
      perBatch: l.pb === null ? null : perBatchOf(S.perBatch[l.pb], id),
      controls: l.c === null ? null : S.controls[l.c],
    },
  }
}

function perBatchOf(p: any, id: (i: number) => string): OldPerBatch {
  return {
    tiles: p.tiles.map(([key, model, n, line, total, totalText]: any[]) => ({ key, model, n, line, total, totalText })),
    pick: p.pick,
    heading: p.heading && { name: p.heading[0], sub: p.heading[1] },
    series: p.series.map(([version, name, run]: any[]) => ({ version, name, run: id(run) })),
    groups: p.groups.map(([conc, values, texts, ratio, multiple]: any[]) => ({ conc, values, texts, ratio, multiple })),
    legend: p.legend,
    axis: p.axis,
    empty: p.empty,
  }
}

export const LINKS: readonly ReleasesLink[] = (S.links as any[]).map(expand)

/** The link of the same set at the same new address with no tag: what a {fallback} link stands beside. */
export function askedLinkOf(link: ReleasesLink): ReleasesLink {
  const found = LINKS.find((l) => l.set === link.set && l.new === link.new && !l.tags.fallback && !l.tags.arrows)
  if (!found) throw new Error(`no link at ${link.new} for "${link.name}"`)
  return found
}

/** Top 10, 20 and 50 are gone (layout plan, task 3), so a link that asks for one opens on Featured: the link whose old
 *  page it is held to, at the same address with no `show`. Any other link is its own. */
export function withoutTopN(link: ReleasesLink): ReleasesLink {
  if (typeof link.facts.settings.show !== 'number') return link
  const old = link.old.replace(/([?&])show=\d+(&|$)/, (_, a: string, b: string) => (b === '&' ? a : '')).replace(/[?&]$/, '')
  const found = LINKS.find((l) => l.set === link.set && l.old === old && l.facts.grid !== null)
  if (!found) throw new Error(`no link at ${old} for "${link.name}"`)
  return found
}

/** The old page's rows that hold a run of a layout other than the default: it kept one row a model and count and filled each
 *  release with the last run in the index, whatever its layout. The portal's row is one layout (the user, 24 Dec), so such a
 *  row is not compared with the old page; source.test.ts holds it to the source data. */
export function mixedRows(link: ReleasesLink): ReadonlySet<string> {
  const layout = new Map(SETS[link.set].index.runs.map((r) => [r.id, r.layout]))
  return new Set((link.facts.grid?.ranked ?? []).filter((r) => r.cells.some((c) => layout.get(c.run))).map((r) => r.key))
}

/** The run files a link's page loads (its scenario's toLoad), from the link's set. */
export function loadedFor(set: SetName, toLoad: readonly string[]): ReadonlyMap<string, LoadedRun> {
  return new Map(toLoad.map((id) => [id, SETS[set].file(id)]))
}

// ---- the old page's own code, in Node (old-viewer.testing.ts; builder question 4) -------------------------------------
// The old router turns the SLO into a number on arrival (common.js:303); every other key stays text.
export function oldState(settings: RawSettings): Record<string, unknown> {
  const st: Record<string, unknown> = { ...settings }
  if (st.slo !== undefined) st.slo = Number(st.slo)
  return st
}

// The old viewer with an index, featured lists and run files set, each file's points made by the old toPoint.
export function oldOnFiles(runs: readonly RunSummary[], featured: Featured, files: Readonly<Record<string, RunFile>>): OldViewer {
  const old = oldViewer()
  old.setIndex(runs)
  old.setFeatured(featured as Record<string, string[]>)
  const points: Record<string, object[]> = {}
  for (const [id, f] of Object.entries(files)) points[id] = f.rows.map((row) => old.toPoint(Object.fromEntries(f.cols.map((c, i) => [c, row[i]]))))
  for (const r of runs) points[r.id] ??= []
  old.setPoints(points)
  return old
}

// The old page in Node on a reference set, for an address's settings.
export function oldOnReference(set: SetName, settings: RawSettings): Promise<OldReleases> {
  const { index, featured } = SETS[set]
  const files = set === 'main' ? MAIN_FILES : (S.sets.six.files as Record<string, RunFile>)
  return oldOnFiles(index.runs, featured, files).releases(oldState(settings))
}
