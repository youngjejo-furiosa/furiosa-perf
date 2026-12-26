// The Releases grid (slice 6, plan task 4): one row per model, RNGD count and layout (the user, 24 Dec: a row is one
// setup, so no figure compares two), one column per release, each cell the release's value with its step over the previous release that measured the row; Total from the first measured release
// to the last; the order; the rows listed (Featured or All, and the search: model-list.ts); the counts row; the heads.
// The old page's rules (releases.js:41-109) on the runs state.ts selected, with the band of D134 read as D135-D138 say.
// The per-batch body lists the same rows (batches.ts). Pure: the page passes in the loaded run files.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { countLabel } from '../layout'
import { comparisonMultipleText } from '../multiple'
import { batchRatio, type RunValue } from '../run-metrics'
import { modelList, type ModelListView } from '../model-list'
import { holdsServer } from '../rack'
import { PER_USER } from '../slo'
import { cmpVer } from '../versions'
import { changeOf, glyphOf, wordOf, type Change } from './band'
import type { ReleaseSort, ReleasesScenario } from './state'

// A multiple of one release over another, oriented so above 1 is better: unrounded, its class in the band (read on the
// figure as written, band.ts), the glyph that marks it (▲ better, ▼ worse, none inside, for every metric), its text ("1.13×", "1.12× faster") and what a screen
// reader says ("1.13×, better than 5.0b1"). Bounds play no part (D133).
export interface Multiple {
  k: number
  change: Change
  glyph: '▲' | '▼' | ''
  text: string
  said: string
}
/** A release's step: the multiple over `previous`, the previous release that measured the row (plan review Codex #2). */
export interface ReleaseStep extends Multiple {
  previous: string
}
export interface ReleaseCell {
  version: string
  /** The run that fills the cell: the last in index order of the row's runs on this release (D132). */
  run: string
  v: number
  ge: boolean
  /** "≥1,912" and "at least 1,912". */
  text: string
  said: string
  /** None on the row's first measured release. */
  step?: ReleaseStep
}
/** Total: the last measured release over the first (D136), and its range, "4.0 to 5.0b5". */
export interface ReleaseTotal extends Multiple {
  first: string
  last: string
  span: string
}
export interface ReleaseRow {
  /** The `pick` value: `model|n`, the old page's row key (releases.js:48), for the default layout, so an old link picks the
   *  default row; `model|n|layout` for any other. */
  key: string
  model: string
  n: number
  /** '' for the default. */
  layout: string
  /** The count as every view writes it: "×4", "×4 tp2-dp2". */
  count: string
  /** The row's name with its count, for a screen reader: "Qwen, RNGD ×4" (plan review Codex #17). */
  said: string
  /** The releases that measured the row, oldest first. */
  measured: readonly string[]
  cells: ReadonlyMap<string, ReleaseCell>
  total: ReleaseTotal
}
export interface ReleaseHead {
  version: string
  /** "5.0b3"; the full name where the columns span two calendar years (D138). */
  short: string
  /** The month of the release's earliest valued run: "2026-07". */
  month: string
  /** The same in words, "Jul 2026": under "5.0b0", "2026-07" read as more of the version. */
  when: string
  /** The server flags the release turned on against the column before it: "+overlap" (releases.js:89-91). */
  added: readonly string[]
}
/** The counts row (D137): the steps of a release's column over the rows listed, the marks a reader can count (layout plan, task 3). */
export interface ReleaseCount {
  version: string
  up: number
  down: number
  compared: number
  /**
   * The tooltip: "Featured: 5 better, 0 worse. All 13 rows: 11 better, 1 worse."; one sentence where every row is listed; empty
   * where no row has a step.
   */
  tip: string
  /** The same after the release's name; "5.0b3: nothing compared" where no row has a step; empty for the first release. */
  said: string
  /** The same over every row ranked, whatever Show and the search hide. */
  all: { up: number; down: number; compared: number }
}
/** A model at a count with results on two releases and no row, no layout having two. */
export interface LeftOut {
  model: string
  n: number
}
/** A server flag and the releases that turned it on: "npu-sampling", "5.0b0 and 5.0b5". */
export interface ReleaseFlag {
  flag: string
  releases: string
}
export interface ReleaseGrid {
  heads: readonly ReleaseHead[]
  /** The first release to the last, "4.0 to 5.0b5": the range of every Total that doesn't write its own. */
  span: string
  /** Each flag a head added, once, in the order first turned on. */
  flags: readonly ReleaseFlag[]
  /** Every row with two or more measured releases, in order, before Show and the search. */
  ranked: readonly ReleaseRow[]
  /** The rows listed. */
  rows: readonly ReleaseRow[]
  /** The line under the search and what it offers (model-list.ts). */
  list: Omit<ModelListView<ReleaseRow>, 'rows'>
  /** The keys of rows measured on one release only, left out (releases.js:72). */
  dropped: readonly string[]
  /** The models and counts with a result on two or more releases and no layout with one on two: no row of theirs would
   *  compare a setup with itself. Whatever Show and the search hide. */
  leftOut: readonly LeftOut[]
  /** The sentence that says so, of the models Show and the search would list; '' where there is none. */
  leftOutSaid: string
  counts: readonly ReleaseCount[]
  /**
   * What the order follows (plan review Codex #17): the sort, the column whose shown figure is in that order (Total
   * under Total; none under Latest release, whose column shows values, not the steps rows are ordered by, or under
   * Biggest change), and the words that say the key.
   */
  order: { sort: ReleaseSort; column: 'total' | undefined; words: string }
  empty?: string
  /** Every loaded run's value at the shape, null where it gives none (releases.js:45), for the page's facts. */
  values: ReadonlyMap<string, RunValue | null>
}

// Flag labels in the heads (releases.js:4); any other flag is shown as it is.
const FLAG_LABEL: Readonly<Record<string, string>> = { 'enable-overlap-scheduling': 'overlap', 'experimental-enable-npu-sampling': 'npu-sampling' }

/** A release's short name: the year dropped, "2026.5.0b3" → "5.0b3" (releases.js:84). */
export const shortRelease = (version: string): string => version.replace(/^\d{4}\./, '')

export const NO_RESULTS = 'No RNGD results.'
// What no model has, with the count and the SLO that apply (Codex on layout task 3, #6): on a metric read at the SLO a model
// can be measured on every release and have no result, so the line never says it wasn't measured, as the old page did.
// Worded as RNGD vs GPU's. A row is one device count, so with every count shown the line says so: a model can have a result
// on two releases at another count each. `sameLayout` where one it speaks of has them at one count, each with another layout.
export function lacking(s: Pick<ReleasesScenario, 'dev' | 'metric' | 'slo'>, who: 'RNGD model' | 'featured model', sameLayout = false): string {
  const same = [...(s.dev.applied === 'all' ? ['device count'] : []), ...(sameLayout ? ['layout'] : [])]
  const at = [...(s.dev.applied === 'all' ? [] : [`×${s.dev.applied}`]), ...(s.metric.uses.slo ? [`${s.slo} ${PER_USER}`] : [])]
  return `With these settings, no ${who} has a result on two or more releases${same.length ? ` with the same ${same.join(' and ')}` : ''}${at.length ? ` at ${at.join(' and ')}` : ''}.`
}

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
// "2026-07" as "Jul 2026"; a month it can't read as it is.
function monthWords(month: string): string {
  const [year, m] = month.split('-')
  const word = MONTHS[Number(m) - 1]
  return word ? `${word} ${year}` : month
}

const listWords = (xs: readonly string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

function flagsOf(heads: readonly ReleaseHead[]): ReleaseFlag[] {
  const by = new Map<string, string[]>()
  for (const h of heads) for (const f of h.added) by.set(f.slice(1), [...(by.get(f.slice(1)) ?? []), h.short])
  return [...by].map(([flag, on]) => ({ flag, releases: listWords(on) }))
}

// Why nothing is ranked. With a rack too small for one server every value is zero, whatever was measured, so the line says
// that and both figures (Codex on layout task 5); else what no model has.
function unranked(s: ReleasesScenario, sameLayout: boolean): string {
  const kw = s.power('RNGD') as number
  if (s.metric.uses.rack && !holdsServer(s.rackKw, kw)) return `No RNGD server fits in the rack: an 8-card server draws ${kw} kW and the rack has ${s.rackKw} kW.`
  return lacking(s, 'RNGD model', sameLayout)
}

// Why a model has no row though two releases have a result for it: how many models, and at which count where the one it
// speaks of has a result at another. Not that its layout changed: both can be measured on both releases and reach the SLO
// on one each. Nor of the model's results at every count together, since at two counts one layout can be on two releases.
function leftOutWords(out: readonly LeftOut[], measured: readonly LeftOut[]): string {
  const models = [...new Set(out.map((x) => x.model))]
  const [model] = models
  if (model === undefined) return ''
  const why = 'results on different releases use different layouts.'
  const several = models.some((m) => measured.filter((x) => x.model === m).length > 1)
  if (models.length > 1) return several ? `${models.length} models have a device count left out because its ${why}` : `${models.length} models aren't listed because their ${why}`
  if (!several) return `1 model isn't listed because its ${why}`
  const counts = out.map((x) => x.n).sort((a, b) => a - b).map((n) => countLabel(n))
  return `1 model isn't listed at ${listWords(counts)} because ${counts.length > 1 ? 'at each count its' : `its ${counts[0]}`} ${why}`
}

export function multipleOf(k: number, higher: boolean, against: string, name: (v: string) => string): Multiple {
  const change = changeOf(k, higher)
  const text = comparisonMultipleText(k, higher)
  return { k, change, glyph: glyphOf(change), text, said: `${text}, ${wordOf(change)} ${name(against)}` }
}

const valueText = (v: number, ge: boolean) => ({ text: (ge ? '≥' : '') + formatNumber(v), said: (ge ? 'at least ' : '') + formatNumber(v) })

// A release's value in a row, and the run it came from.
interface Valued {
  value: RunValue & { v: number }
  run: RunSummary
}
interface Building {
  model: string
  n: number
  layout: string
  values: Map<string, Valued>
}

export function releaseGrid(s: ReleasesScenario, loaded: ReadonlyMap<string, LoadedRun>): ReleaseGrid {
  const M = s.metric
  const shape = s.shape
  const ctx = { slo: s.slo, rackKw: s.rackKw, power: s.power }
  const values = new Map<string, RunValue | null>()
  const sorted = (column: 'total' | undefined, words: string) => ({ sort: s.sort.applied, column, words })
  const base = { heads: [], span: '', flags: [], ranked: [], rows: [], list: { count: '', inAll: undefined, empty: 'none-ranked' as const }, dropped: [], leftOut: [], leftOutSaid: '', counts: [], values }
  if (shape === undefined) return { ...base, order: sorted(undefined, ''), empty: NO_RESULTS }

  // One row per model, count and layout, one column per release (releases.js:42-55, where a row held every layout). A run with no value above zero leaves its
  // release out of the row; the last run in index order fills a cell; a release's flags and date come from every
  // valued run of it.
  const points = new Map<string, ReturnType<typeof pointsAt>>()
  const pointsOf = (run: RunSummary) => {
    let p = points.get(run.id)
    if (!p) {
      p = pointsAt(loaded.get(run.id)?.points ?? [], shape)
      points.set(run.id, p)
    }
    return p
  }
  const vers: string[] = []
  const rowsByKey = new Map<string, Building>()
  const flags = new Map<string, Set<string>>()
  const dates = new Map<string, string>()
  for (const r of s.runs) {
    if (!loaded.has(r.id)) continue
    const pts = pointsOf(r)
    const m = pts.length ? M.value(pts, r, ctx) : null
    values.set(r.id, m)
    if (!m || m.v === null || !(m.v > 0)) continue
    if (!vers.includes(r.ver)) vers.push(r.ver)
    const layout = r.layout || ''
    const key = `${r.model}|${r.n}${layout ? `|${layout}` : ''}`
    const row = rowsByKey.get(key) ?? { model: r.model, n: r.n, layout, values: new Map() }
    row.values.set(r.ver, { value: { v: m.v, ge: m.ge }, run: r })
    rowsByKey.set(key, row)
    const f = flags.get(r.ver) ?? new Set<string>()
    for (const x of r.flags || []) f.add(x)
    flags.set(r.ver, f)
    if (r.date && (!dates.has(r.ver) || r.date < (dates.get(r.ver) as string))) dates.set(r.ver, r.date)
  }
  vers.sort(cmpVer)

  // Short names, unless the columns span two calendar years (D138).
  const years = new Set(vers.map((v) => /^(\d{4})\./.exec(v)?.[1]))
  const name = years.size > 1 ? (v: string) => v : shortRelease
  const spanOf = (first: string, last: string) => `${name(first)} to ${name(last)}`

  // The newer release over the older, oriented so above 1 is better: on a per-batch metric the geometric mean over the
  // batches both measured, read at each batch's last OK record, else the two values (releases.js:58-61).
  const better = (row: Building, older: string, newer: string): number => {
    const a = row.values.get(older) as Valued
    const b = row.values.get(newer) as Valued
    const x = M.perBatch ? batchRatio(M, pointsOf(a.run), a.run, pointsOf(b.run), b.run) : null
    return x !== null ? x : M.higher ? b.value.v / a.value.v : a.value.v / b.value.v
  }

  const ranked: (ReleaseRow & { steps: Map<string, number> })[] = []
  const dropped: string[] = []
  for (const [key, row] of rowsByKey) {
    const measured = vers.filter((v) => row.values.has(v))
    if (measured.length < 2) {
      dropped.push(key)
      continue
    }
    const cells = new Map<string, ReleaseCell>()
    const steps = new Map<string, number>()
    let previous: string | undefined
    for (const v of measured) {
      const { value, run } = row.values.get(v) as Valued
      const cell: ReleaseCell = { version: v, run: run.id, v: value.v, ge: value.ge, ...valueText(value.v, value.ge) }
      if (previous !== undefined) {
        const k = better(row, previous, v)
        steps.set(v, k)
        cell.step = { ...multipleOf(k, M.higher, previous, name), previous }
      }
      cells.set(v, cell)
      previous = v
    }
    const first = measured[0] as string
    const last = measured[measured.length - 1] as string
    const total = { ...multipleOf(better(row, first, last), M.higher, first, name), first, last, span: spanOf(first, last) }
    const count = countLabel(row.n, row.layout)
    ranked.push({ key, model: row.model, n: row.n, layout: row.layout, count, said: `${row.model}, RNGD ${count}`, measured, cells, total, steps })
  }

  // The models at a count whose results are on two or more releases, but on one each for every layout.
  const pairs = new Map<string, LeftOut & { releases: Set<string>; row: boolean }>()
  for (const row of rowsByKey.values()) {
    const key = JSON.stringify([row.model, row.n])
    const pair = pairs.get(key) ?? { model: row.model, n: row.n, releases: new Set<string>(), row: false }
    for (const v of row.values.keys()) pair.releases.add(v)
    pair.row ||= row.values.size > 1
    pairs.set(key, pair)
  }
  const leftOut = [...pairs.values()].filter((p) => !p.row && p.releases.size > 1).map(({ model, n }): LeftOut => ({ model, n }))

  // Order (releases.js:76-79): by Total, by the newest release's step (rows without one last), or by |ln Total|,
  // highest first; ties by model name, in English order, then index order.
  // No release at all where no run has a value above zero: then nothing is ranked and the empty line is drawn (Releases
  // task 11, code review #1).
  const latest = vers[vers.length - 1]
  const sort = s.sort.applied
  const keyOf = (r: (typeof ranked)[number]) =>
    sort === 'latest' ? ((latest !== undefined ? r.steps.get(latest) : undefined) ?? -Infinity) : sort === 'abs' ? Math.abs(Math.log(r.total.k)) : r.total.k
  ranked.sort((a, b) => keyOf(b) - keyOf(a) || a.model.localeCompare(b.model, 'en'))
  const rankedRows: ReleaseRow[] = ranked.map(({ steps: _steps, ...r }) => r)

  // Every row has a Total, so every one counts as ranked.
  const { rows, ...list } = modelList({ ranked: rankedRows, featured: s.featured, show: s.show, q: s.q }, 'row')
  // The sentence counts the models the reader would look for in this list.
  const missed = modelList({ ranked: leftOut, featured: s.featured, show: s.show, q: s.q }, 'row').rows

  // Heads (releases.js:84-97): the flags a release turned on against the column before it; the first counts every one.
  const heads: ReleaseHead[] = vers.map((v, j) => {
    const before = j ? (flags.get(vers[j - 1] as string) ?? new Set<string>()) : new Set<string>()
    const added = [...(flags.get(v) ?? [])].sort().filter((f) => !before.has(f)).map((f) => `+${FLAG_LABEL[f] ?? f}`)
    const month = (dates.get(v) ?? '').slice(0, 7)
    return { version: v, short: name(v), month, when: monthWords(month), added }
  })

  // The counts row (D137): every step of each column over the rows listed, and over every row.
  const marksIn = (list: readonly ReleaseRow[], v: string) => {
    const marks = list.map((r) => r.cells.get(v)?.step?.change).filter((c): c is Change => c !== undefined)
    return { up: marks.filter((c) => c === 'up').length, down: marks.filter((c) => c === 'down').length, compared: marks.length }
  }
  const countWords = (who: string, n: { up: number; down: number; compared: number }) => `${who}: ${n.compared ? `${n.up} better, ${n.down} worse` : 'none compared'}.`
  const counts: ReleaseCount[] = vers.map((v, i) => {
    const listed = marksIn(rows, v)
    const all = marksIn(rankedRows, v)
    const every = countWords(rankedRows.length === 1 ? 'The one row' : `All ${rankedRows.length} rows`, all)
    const tip = !all.compared ? '' : rows.length === rankedRows.length ? every : `${countWords(s.q ? 'Rows shown' : 'Featured', listed)} ${every}`
    return { version: v, ...listed, tip, said: tip ? `${name(v)}. ${tip}` : i ? `${name(v)}: nothing compared` : '', all }
  })

  const words =
    sort === 'latest'
      ? `Rows are ordered by the step on ${latest !== undefined ? name(latest) : 'the newest release'}, highest first; rows with no step there come last.`
      : sort === 'abs'
        ? 'Rows are ordered by the size of Total either way, largest first.'
        : 'Rows are ordered by Total, highest first.'
  return {
    heads,
    span: latest === undefined ? '' : spanOf(vers[0] as string, latest),
    flags: flagsOf(heads),
    ranked: rankedRows,
    rows,
    list,
    dropped,
    leftOut,
    leftOutSaid: leftOutWords(missed, [...pairs.values()]),
    counts,
    order: sorted(sort === 'total' ? 'total' : undefined, words),
    // A search that finds nothing says so in its own line.
    ...(list.empty === 'none-ranked' ? { empty: unranked(s, leftOut.length > 0) } : list.empty === 'no-featured' ? { empty: lacking(s, 'featured model', leftOut.some((x) => s.featured.includes(x.model))) } : {}),
    values,
  }
}
