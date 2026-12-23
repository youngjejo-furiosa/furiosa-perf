// For tests only (slice 5, plan task 4): the reference links with what the old RNGD vs GPU page settled on for each
// (summary-pick.sample.json, written from task 1's reader by scripts/summary-samples-s5-pick.mjs), and made-up indexes
// run through both the old page's own code (old-viewer.testing.ts) and the new modules, for the cases no link reaches.
import { decodeRunFile } from '../../data/point'
import type { Featured, LoadedRun, RunFile, RunSummary, SiteIndex } from '../../data/types'
import sample from '../../data/samples/summary-pick.sample.json'
import { hashCodec } from '../../settings/codec'
import type { RawSettings } from '../../settings/types'
import { oldViewer, type OldSummary } from '../old-viewer.testing'
import { oldWithPoints, runPoints } from '../summary-metrics.testing'
import type { PickFacts } from './pick-facts.testing'

const S = sample as any
export const INDEX: SiteIndex = { generated: S.generated, runs: S.runs as RunSummary[] }
export const SITE_FEATURED = S.featured as Featured
export const HARDWARE: readonly string[] = [...new Set(INDEX.runs.map((r) => r.hw))]
const FEATURED_FILES = import.meta.glob('../../../tests/links/summary-featured/*.json', { eager: true, import: 'default' }) as Record<string, Featured>

// What location.hash gives for an address the page is opened at, read by the portal's codec.
export const settingsOf = (address: string): RawSettings => hashCodec.read({ hash: new URL(`https://portal.invalid/${address}`).hash, search: '' }).settings

// A reference link's settings, compared with what the old page settled on. The new page opens Embedding at 16 texts a
// request where the link names no shape, the old one at one text (state.ts openShape, tested in state.test.ts): the old
// one's shape is written in, so the rest of the page is still compared at the same shape.
export const asOldOpened = (settings: RawSettings): RawSettings => (settings.task === 'embedding' && settings.scen === undefined ? { ...settings, scen: '512/0#1' } : settings)

// A run's file as the page loads it, from the metric list's sample (every run of the reference site).
export const sampleFile = (id: string): LoadedRun => ({ points: runPoints(id), details: {} })

// A case of the sample, expanded to the facts' shape.
function expand(c: any): PickFacts {
  const s = S.settings[c.s]
  const list = (i: number | null) => (i === null ? null : S.lists[i])
  const settings = Object.fromEntries(Object.entries(s).map(([k, v]) => [k, ['tasks', 'shapes', 'rngdOptions', 'gpuOptions', 'counts', 'metrics', 'featured', 'powerFamilies'].includes(k) ? list(v as number) : v]))
  const id = (i: number) => (S.runs[i] as RunSummary).id
  return {
    settings: settings as unknown as PickFacts['settings'],
    labels: S.labels[c.l],
    empty: c.empty,
    loaded: c.loaded.map(id),
    counts: Object.fromEntries(c.counts.map(([m, r, g]: [number, number | null, number | null]) => [S.models[m], [r, g]])),
    evaluated: c.evaluated.map((e: any[]) => (e.length > 1 ? { run: id(e[0]), v: e[1], ge: e[2] } : { run: id(e[0]) })),
    ranked: c.ranked.map(([r, g]: [number, number]) => [(S.runs[r] as RunSummary).model, id(r), id(g)]).sort((a: string[], b: string[]) => (a[0]! < b[0]! ? -1 : 1)),
    dropped: c.dropped.map(([m, r, g]: [number, boolean, boolean]) => [S.models[m], r, g]),
  }
}

export interface SampleLink {
  name: string
  address: string
  settings: RawSettings
  featured: Featured
  old: PickFacts
}
export const LINKS: readonly SampleLink[] = (S.links as any[]).map((l) => {
  const featured = l.featured ? FEATURED_FILES[`../../../tests/links/summary-featured/${l.featured}`] : SITE_FEATURED
  if (!featured) throw new Error(`no featured file ${l.featured}`)
  return { name: l.name, address: l.address, settings: asOldOpened(settingsOf(l.address)), featured, old: expand(S.cases[l.case]) }
})

// The old page's code run in Node on the reference index and its run files, for an address's settings: the check that
// oldOn below reproduces the page, before made-up indexes rely on it.
export async function oldOnReference(settings: RawSettings, featured: Featured): Promise<OldSummary> {
  const { old } = oldWithPoints()
  old.setIndex(INDEX.runs)
  old.setFeatured(featured as Record<string, string[]>)
  return old.summary(oldState(settings))
}
// The old router turns the SLO into a number on arrival (common.js:303); every other key stays text.
function oldState(settings: RawSettings): Record<string, unknown> {
  const st: Record<string, unknown> = { ...settings }
  if (st.slo !== undefined) st.slo = Number(st.slo)
  return st
}

// ---- made-up indexes -------------------------------------------------------------------------------------------------
// A Text run of a made-up index: one model, RNGD on furiosa-llm 2026.4.0 or a GPU on vLLM 0.12.0, measured at 1024/1024 on
// 20 Nov, unless `extra` says otherwise.
export function madeRun(id: string, hw: string, n: number, extra: Partial<RunSummary> = {}): RunSummary {
  return {
    id, kind: 'baseline', task: 'text', model: 'm', model_id: 'org/m', hw, n, layout: '',
    backend: hw.includes('RNGD') ? 'furiosa-llm' : 'vllm', ver: hw.includes('RNGD') ? '2026.4.0' : '0.12.0',
    date: '2026-11-20T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0,
    shapes: ['1024/1024'], ...extra,
  }
}

// A run file with one point per batch: output tok/s at a concurrency, at 1024/1024 unless given. Every column the old
// toPoint reads for a Text point; `ok` false where the point failed.
export interface MadePoint {
  conc: number
  out: number
  isl?: number
  osl?: number
  ok?: boolean
  tpot?: number
}
export function madeFile(points: readonly MadePoint[]): RunFile {
  const cols = ['Input Tokens', 'Output Tokens', 'Concurrent', 'Output Throughput(tok/s)', 'Total Throughput(tok/s)', 'Median TPOT(ms)', 'ok']
  return {
    cols,
    rows: points.map((p) => [p.isl ?? 1024, p.osl ?? 1024, p.conc, p.out, p.out * 2, p.tpot ?? 1000 / Math.max(1, p.out / p.conc), p.ok ?? true]),
  }
}

export interface MadeSite {
  runs: readonly RunSummary[]
  files: Readonly<Record<string, RunFile>>
  featured?: Featured
}

// The old page run on a made-up site for an address's settings (summary.js through old-viewer.testing.ts).
export async function oldOn(site: MadeSite, settings: RawSettings): Promise<OldSummary> {
  const old = oldViewer()
  old.setIndex(site.runs)
  old.setFeatured(site.featured ?? {})
  const points: Record<string, object[]> = {}
  for (const [id, f] of Object.entries(site.files)) points[id] = f.rows.map((row) => old.toPoint(Object.fromEntries(f.cols.map((c, i) => [c, row[i]]))))
  for (const r of site.runs) points[r.id] ??= []
  old.setPoints(points)
  return old.summary(oldState(settings))
}

// The made-up site's files as the page would load them.
export function loadedOf(site: MadeSite): ReadonlyMap<string, LoadedRun> {
  return new Map(site.runs.map((r) => [r.id, decodeRunFile(site.files[r.id] ?? { cols: [], rows: [] })]))
}
export const madeIndex = (site: MadeSite): SiteIndex => ({ generated: '2026-11-25T00:00:00+00:00', runs: [...site.runs] })
