// For tests and parity only (slice 5, plan task 4): which runs RNGD vs GPU compares, as facts in one shape for the old
// page and the new modules, and their comparison. The old facts come from task 1's reader (scripts/summary-old.page.js),
// live in `npm run parity -- --only summary` or through the committed sample in the unit tests; the new ones from
// state.ts and pick.ts. scripts/summary-parity.mjs loads this module through Vite.
import type { Featured, LoadedRun, SiteIndex } from '../../data/types'
import type { RawSettings } from '../../settings/types'
import { hardwareLabel } from '../platforms'
import { compareRuns } from './pick'
import { readSummary, resolveSummary } from './state'

// The settings line both sides are compared on, under the old reader's names (summary-old.page.js `settings`).
export interface PickSettings {
  tasks: readonly string[]
  task: string | null
  shapes: readonly string[]
  shape: string | null
  slo: number
  rackKw: number
  rngdOptions: readonly string[]
  rngd: string | null
  gpuOptions: readonly string[]
  gpu: string | null
  gpuHw: string | null
  counts: readonly number[]
  dev: string | number // as applied
  devShown: string | null // the Devices control's value
  metrics: readonly string[]
  metric: string
  featured: readonly string[]
  show: string | number
  powerFamilies: readonly string[]
}

// Which runs were compared. `evaluated` holds every run evaluated at its side's count, in pool order, with its value;
// no `v` where the metric gave nothing (summary.js:84-85). `ranked` is each model with a value on both sides and its
// two runs, by model name; `dropped` each model with a side missing.
export interface PickFacts {
  settings: PickSettings
  labels: { rngd: readonly string[]; gpu: readonly string[]; dev: readonly string[] }
  empty: boolean
  loaded: readonly string[]
  counts: Readonly<Record<string, readonly [number | null, number | null]>>
  evaluated: readonly { run: string; v?: number | null; ge?: boolean }[]
  ranked: readonly (readonly [string, string, string])[]
  dropped: readonly (readonly [string, boolean, boolean])[]
}

const byModel = <T extends readonly [string, ...unknown[]]>(xs: T[]): T[] => xs.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))

// The old page's facts, from what task 1's reader returns for a link (summary-old.page.js `facts()`).
export function oldPickFacts(f: any): PickFacts {
  const s = f.settings
  const controls = (f.shown?.groups ?? []).flatMap((g: any) => g.controls)
  const labels = (k: string) => (controls.find((c: any) => c.key === k)?.options ?? []).map((o: any) => o.label as string)
  return {
    settings: {
      tasks: s.tasks,
      task: s.task ?? null,
      shapes: s.shapes,
      shape: s.shape ?? null,
      slo: s.slo,
      rackKw: s.rackKw,
      rngdOptions: s.rngdOptions,
      rngd: s.rngd ?? null,
      gpuOptions: s.gpuOptions,
      gpu: s.gpu ?? null,
      gpuHw: s.gpuHw ?? null,
      counts: s.counts,
      dev: s.dev,
      devShown: s.devShown ?? null,
      metrics: s.metrics,
      metric: s.metric,
      featured: s.featured,
      show: s.show,
      powerFamilies: s.powerFamilies,
    },
    labels: { rngd: labels('rngd'), gpu: labels('gpu'), dev: labels('dev') },
    empty: f.empty === 'No RNGD results for this task.',
    loaded: f.loaded ?? [],
    counts: Object.fromEntries(Object.entries(f.counts ?? {}).map(([m, c]: [string, any]) => [m, [c.r ?? null, c.g ?? null]])),
    evaluated: (f.evaluated ?? []).map((e: any) => (e.value ? { run: e.run, v: e.value.v, ge: e.value.ge } : { run: e.run })),
    ranked: byModel((f.ranked ?? []).map((x: any) => [x.model, x.rngd.run, x.gpu.run] as const)),
    dropped: byModel((f.dropped ?? []).map((d: any) => [d.model, d.rngd, d.gpu] as const)),
  }
}

// The new modules' facts for an address's settings: the index, the featured lists and the run files as the page would
// have them (`file` gives a loaded run by ID). Every run the scenario asks for is given, as the page draws only then.
export function newPickFacts(index: SiteIndex, featured: Featured, settings: RawSettings, file: (id: string) => LoadedRun): PickFacts {
  const s = resolveSummary(index, featured, readSummary(settings), settings)
  const loaded = new Map(s.toLoad.map((id) => [id, file(id)]))
  const c = compareRuns(s, loaded)
  if (!c) throw new Error('compareRuns gave nothing with every run loaded')
  const ranked: [string, string, string][] = []
  const dropped: [string, boolean, boolean][] = []
  for (const model of c.counts.keys()) {
    const x = c.sides.get(model)
    if (x?.rngd && x.gpu) ranked.push([model, x.rngd.run.id, x.gpu.run.id])
    else dropped.push([model, !!x?.rngd, !!x?.gpu])
  }
  return {
    settings: {
      tasks: s.tasks,
      task: s.task ?? null,
      shapes: s.shapes,
      shape: s.shape ?? null,
      slo: s.slo,
      rackKw: s.rackKw,
      rngdOptions: s.rngdChoices.map((o) => o.value),
      rngd: s.rngd ?? null,
      gpuOptions: s.gpuChoices.map((o) => o.value),
      gpu: s.gpu ?? null,
      gpuHw: s.gpuHw ?? null,
      counts: s.counts,
      dev: s.dev.applied,
      devShown: s.dev.shown,
      metrics: s.metrics.map((m) => m.id),
      metric: s.metric.id,
      featured: s.featured,
      show: s.show,
      powerFamilies: s.powerFamilies,
    },
    labels: { rngd: s.rngdChoices.map((o) => o.label), gpu: s.gpuChoices.map((o) => o.label), dev: s.devChoices.map((o) => o.label) },
    empty: s.noResults,
    loaded: s.toLoad,
    counts: Object.fromEntries([...c.counts].map(([m, x]) => [m, [x.rngd ?? null, x.gpu ?? null] as const])),
    evaluated: c.evaluated.map((e) => (e.value ? { run: e.run.id, v: e.value.v, ge: e.value.ge } : { run: e.run.id })),
    ranked: byModel(ranked),
    dropped: byModel(dropped),
  }
}

// D87, D100 (1): the old page wrote hardware as the data spells it ("RTX-PRO-6000"); the new one by the shared names.
// An old label is compared after the same renaming, each hardware of the index replaced by its shared name, and after the
// writing rule's (separator.ts; the samples keep the old page's words): a comma for each "·", "vs" between the two
// sides, nothing before a note, "per" read on, and an image after the lengths.
export function renamedOld(label: string, hardware: readonly string[]): string {
  let out = label
  for (const hw of [...hardware].sort((a, b) => b.length - a.length)) out = out.split(hw).join(hardwareLabel(hw))
  return out
    .replace(/^· /, '')
    .replace(/^(RNGD ×\d+) · (?=.* ×\d)/, '$1 vs ')
    .replace('Best per side · TPS/kW', 'Best per side')
    .replace(/ · (\S+) image ISL\/OSL/, ' ISL/OSL with a $1 image')
    .replace(/ · (?=per 8-card server)/i, ' ')
    .replace(/ · /g, ', ')
}

// Two numbers alike: equal, or within 1e-9 relative (Chrome and Node differ in the last digit of some results, task 3).
const near = (a: unknown, b: unknown) =>
  a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)))

export interface PickDifference {
  fact: string
  old: unknown
  new: unknown
}

// One fact compared, for the suite's record (feedback round 1 task 3): its name, the two values compared (a difference's
// own values where one was found), and the difference found, if any. scripts/fact-record.mjs's TallyFact.
export interface ComparedFact<D> {
  fact: string
  old: unknown
  new: unknown
  found?: D
  counted: boolean
}

// Every fact of the two compared: the number of facts and the differences. Option labels are compared after the old
// one's renaming (D87); values within 1e-9.
// `facts` lists every fact compared, in order, for the record: the differences are those of `found`, the same objects.
export function comparePickFacts(
  old: PickFacts,
  now: PickFacts,
  hardware: readonly string[],
): { counted: number; found: PickDifference[]; facts: ComparedFact<PickDifference>[] } {
  const found: PickDifference[] = []
  const facts: ComparedFact<PickDifference>[] = []
  let counted = 0
  const differ = (fact: string, a: unknown, b: unknown, d: PickDifference | undefined) => {
    counted++
    if (d) found.push(d)
    facts.push(d ? { fact, old: d.old, new: d.new, found: d, counted: true } : { fact, old: a, new: b, counted: true })
  }
  const same = (fact: string, a: unknown, b: unknown) => differ(fact, a, b, JSON.stringify(a) !== JSON.stringify(b) ? { fact, old: a, new: b } : undefined)
  for (const k of Object.keys(old.settings) as (keyof PickSettings)[]) same(`settings: ${k}`, old.settings[k], now.settings[k])
  for (const k of ['rngd', 'gpu', 'dev'] as const) same(`option labels: ${k} (shared hardware names, D87)`, old.labels[k].map((l) => renamedOld(l, hardware)), now.labels[k])
  same('"No RNGD results for this task."', old.empty, now.empty)
  same('the runs loaded, in order', old.loaded, now.loaded)
  same('the count per model and side', sorted(old.counts), sorted(now.counts))
  same('the runs evaluated at their count, in pool order', old.evaluated.map((e) => e.run), now.evaluated.map((e) => e.run))
  const values = (f: PickFacts) => f.evaluated.map((e) => ('v' in e ? [e.v, e.ge] : null))
  const ov = values(old)
  const nv = values(now)
  const alike = ov.length === nv.length && ov.every((o, i) => {
    const n = nv[i]
    return o === null || n === null || n === undefined ? o === n : near(o[0], n[0]) && o[1] === n[1]
  })
  const valuesFact = 'each evaluated run\'s value and bound, or none (within 1e-9)'
  differ(valuesFact, ov, nv, alike ? undefined : { fact: valuesFact, old: ov, new: nv })
  same('each model\'s two runs (a value on both sides)', old.ranked, now.ranked)
  same('each model dropped, and the side it lacks', old.dropped, now.dropped)
  return { counted, found, facts }
}

const sorted = (o: Readonly<Record<string, unknown>>) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))

// D90, D100 (5): an address asking Best per side on Embedding or Rerank. The old page applied it, scoring by the shown
// metric while its control read "Same as RNGD"; the new page applies Same as RNGD. Its facts must equal the old page's at
// the same address with dev=match (the second oracle, Codex #9), and differ from the old page at the address itself only
// as that change explains.
export function asksPoolingBest(settings: RawSettings, now: PickFacts): boolean {
  return settings.dev === 'best' && (now.settings.task === 'embedding' || now.settings.task === 'rerank')
}
export function poolingBestAccepted(old: PickFacts, now: PickFacts): boolean {
  return old.settings.dev === 'best' && old.settings.devShown === 'match' && now.settings.dev === 'match' && now.settings.devShown === 'match'
}
