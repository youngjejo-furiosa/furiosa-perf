// Which two runs "vs RTX PRO 6000" draws, and the Compare group's count rows: the shortcuts Same count and Best per
// side, and counts picked by hand (D19-D21, designer's answers 1, 6 and 8 of 11 Dec). Pure: the page passes the runs
// and, for Best per side, a score per run once their files are loaded.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, RunSummary, SiteIndex } from '../../data/types'
import type { Patch } from '../../settings/types'
import type { MetricContext } from '../metrics'
import { family, isRtxPro6000 } from '../platforms'
import { FAMILY_NAME } from '../server-power'
import { tpsPerKwAtSlo } from '../slo'
import { cmpVer, generationRuns } from '../versions'
import type { ExplorerAsked, ExplorerScenario, Shortcut } from './state'

export type Side = 'rngd' | 'rtx'

export interface CountChip {
  n: number
  available: boolean
}

export interface CountRow {
  side: Side
  label: string // 'RNGD', 'RTX PRO 6000'
  version: string | undefined // the side's newest version for this model and shape
  chips: readonly CountChip[]
  picked: number | undefined // the count drawn; undefined when the side has no run, or Best per side is still loading
  layout: string | undefined // the drawn run's layout (Best per side can pick a layout run: answer 6), for the header
  note: string | undefined // why the count drawn is not the one asked: the closest under Same count, a hand fallback
  reason: string | undefined // why chips are disabled (D20)
  asked?: number // a count picked by hand that the side lacks, swapped for the nearest it has (13 Dec)
}

// The counts picked by hand that were swapped for the nearest measured one, per side (13 Dec).
export interface Swaps {
  rngd?: number
  rtx?: number
}

export interface Candidates {
  counts: readonly number[] // every count measured for the task on RNGD or RTX PRO 6000 (D20)
  rngd: readonly RunSummary[] // this model's runs at this shape on the side's newest version (D19)
  rtx: readonly RunSummary[]
  older: { rngd: readonly number[]; rtx: readonly number[] } // counts this model has here only in older versions
}

const byN = (a: number, b: number) => a - b
const countsOf = (runs: readonly RunSummary[]) => [...new Set(runs.map((r) => r.n))].sort(byN)

// The runs Compare chooses from (D19): the task's pool (baseline, no server option changed, newest of each: the
// scenario's), this model at this shape as the index's `shapes` lists it, each side at its newest version there
// (common.js:136-140, explorer.js:278). Plain and layout runs both stay: Best per side scores each (Codex 5).
// Which side a run's hardware is on, if either. The "rtx" family holds every RTX product (as server power does,
// common.js:122-128), but this view compares with RTX PRO 6000 alone: another RTX card must not stand in for it, as
// the old page kept the newest version per exact hardware (common.js:136-139; Codex, task 11). The test is
// platforms.ts's isRtxPro6000 (lifted there in slice 5 task 2).
export function sideOf(hw: string): Side | undefined {
  if (family(hw) === 'rngd') return 'rngd'
  if (isRtxPro6000(hw)) return 'rtx'
  return undefined
}

export function candidates(taskRuns: readonly RunSummary[], model: string, shape: string): Candidates {
  const counts = countsOf(taskRuns.filter((r) => sideOf(r.hw) !== undefined))
  const here = taskRuns.filter((r) => r.model === model && (r.shapes || []).includes(shape))
  const side = (s: Side) => {
    const all = here.filter((r) => sideOf(r.hw) === s)
    const newest = all.map((r) => r.ver).reduce<string | undefined>((a, v) => (a === undefined || cmpVer(v, a) > 0 ? v : a), undefined)
    const runs = all.filter((r) => r.ver === newest)
    const have = new Set(runs.map((r) => r.n))
    return { runs, older: countsOf(all).filter((n) => !have.has(n)) }
  }
  const r = side('rngd')
  const g = side('rtx')
  return { counts, rngd: r.runs, rtx: g.runs, older: { rngd: r.older, rtx: g.older } }
}

// Question 1, the old Explorer's rule (explorer.js:291-293): RNGD starts at the smallest count of its newest release.
export function defaultCount(side: readonly RunSummary[]): number | undefined {
  return countsOf(side)[0]
}

// Question 1 (explorer.js:294-299): the count nearest by difference, ties to the smaller. Not RNGD vs GPU's nearest by
// ratio, ties to the larger (summary.js:66-67).
export function closestCount(want: number, have: readonly number[]): number | undefined {
  return [...have].sort((a, b) => Math.abs(a - want) - Math.abs(b - want) || a - b)[0]
}

// Plain before layout, then by layout name, then by id: which run stands for a count (question 6).
const plainFirst = (a: RunSummary, b: RunSummary) =>
  Number(!!a.layout) - Number(!!b.layout) || (a.layout || '').localeCompare(b.layout || '') || a.id.localeCompare(b.id)

// Question 6: at a count with a plain and a layout run the plain run is drawn; where a count has only layout runs,
// the first by layout name.
export function runAtCount(side: readonly RunSummary[], n: number): RunSummary | undefined {
  return side.filter((r) => r.n === n).sort(plainFirst)[0]
}

// Summary's order (summary.js:74-76): highest value first, a run with no value as -1 (so after a value of 0), ties to
// the smaller count. Runs are scored one by one, layouts included, before a count is picked (Codex 5).
const bySummary = (a: { n: number; value: number | null }, b: { n: number; value: number | null }) =>
  (b.value ?? -1) - (a.value ?? -1) || a.n - b.n

// The count Best per side picks from one entry per run (summary.js:73-77).
export function bestCount(values: readonly { n: number; value: number | null }[]): number | undefined {
  return [...values].sort(bySummary)[0]?.n
}

// The run Best per side draws: the one whose score picked the count (answer 6: a winning layout run is drawn, its
// layout named in the header). A plain and a layout run tied at one count: the plain run.
export function bestRun<T extends { run: RunSummary; value: number | null }>(scored: readonly T[]): T | undefined {
  return [...scored].sort((a, b) => bySummary({ n: a.run.n, value: a.value }, { n: b.run.n, value: b.value }) || plainFirst(a.run, b.run))[0]
}

// Best per side's score of a run: tokens per second per kW at the SLO by Summary's reader (common.js:189-199), a lower
// bound taken as its value as Summary does. No score while the run's file is not loaded.
export function tpsPerKwScore(
  loaded: ReadonlyMap<string, LoadedRun>,
  shape: string,
  slo: number,
  ctx: MetricContext,
): (run: RunSummary) => number | null {
  return (run) => {
    const file = loaded.get(run.id)
    return file ? (tpsPerKwAtSlo(pointsAt(file.points, shape), run, slo, ctx)?.v ?? null) : null
  }
}

export interface CompareModel {
  shortcut: Shortcut
  rows: readonly [CountRow, CountRow]
  rngd: RunSummary | undefined
  rtx: RunSummary | undefined
  /** Best per side before its scores: every candidate must be loaded first, and no pair is drawn yet. */
  pending: boolean
  /** The address says exactly the counts drawn, by hand: pressing one again writes nothing. */
  named: boolean
  /** Written by hand, the counts drawn draw the same runs. Not so where Best per side draws a run with its own layout at
   *  a count that has a plain run. */
  keeps: boolean
  /** Run ids the page must load: the pair, or every candidate of both sides for Best per side. */
  toLoad: readonly string[]
}

// '×1', '×1 or ×2', '×1, ×2 or ×4'.
function countList(ns: readonly number[]): string {
  const xs = ns.map((n) => `×${n}`)
  return xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`
}

// Why the count drawn is not the one asked: under Same count the closest to RNGD's count, or a hand pick's fallback.
interface Swap {
  want: number
  shown: number
  why: 'closest' | 'fallback'
}

// The note under a count row. A hand pick's swap reads one way on both sides, "No run at ×N; ×M is shown", even where
// the row's reason names ×N too (13 Dec). Same count's closest note, with no hand pick, does not repeat a reason that
// names the count (task 11 polish: "No run at ×4" showed twice on the default pair).
function noteText(s: Swap, reasonNamesIt: boolean): string {
  if (s.why === 'fallback') return `No run at ×${s.want}; ×${s.shown} is shown`
  return reasonNamesIt ? `The closest to ×${s.want} is ×${s.shown}` : `No run at ×${s.want}; the closest is ×${s.shown}`
}

function row(c: Candidates, side: Side, drawn: RunSummary | undefined, swap: Swap | undefined): CountRow {
  const runs = c[side]
  const have = new Set(runs.map((r) => r.n))
  const lacks = c.counts.filter((n) => !have.has(n))
  const older = c.older[side].filter((n) => lacks.includes(n))
  const name = FAMILY_NAME[side]
  const reason = !runs.length
    ? `No ${name} run for this model and shape`
    : lacks.length
      ? `No run at ${countList(lacks)} for this model and shape` + (older.length ? `; ${countList(older)} only in an older release` : '')
      : undefined
  const note = swap && noteText(swap, runs.length > 0 && lacks.includes(swap.want))
  const asked = swap?.why === 'fallback' ? swap.want : undefined
  return {
    side,
    label: name,
    version: runs[0]?.ver,
    chips: c.counts.map((n) => ({ n, available: have.has(n) })),
    picked: drawn?.n,
    layout: drawn?.layout || undefined,
    note,
    reason,
    ...(asked === undefined ? {} : { asked }),
  }
}

// The pair and the two count rows (D21). Same count, the default: RNGD at its default count, RTX PRO 6000 at that
// count or the closest it has (explorer.js:291-300; with no RNGD run, the count nearest ×1). Counts by hand: rn and gn,
// each drawn as the nearest count its side has when the model lacks it (explorer.js:295-299, designer 13 Dec); the
// row's `asked` keeps the count asked, and the page then rewrites the address to the count drawn (swapPatch). Best per
// side: each side's best run by `valueOf`, layouts included; without `valueOf` the model is pending and asks for
// every candidate. rn and gn count only under "hand" (D16: they are written only when picked).
export function resolveCompare(
  c: Candidates,
  asked: Pick<ExplorerAsked, 'counts' | 'rn' | 'gn'>,
  valueOf?: (run: RunSummary) => number | null,
): CompareModel {
  const shortcut = asked.counts ?? 'same'
  const rHave = countsOf(c.rngd)
  const gHave = countsOf(c.rtx)
  const rDefault = defaultCount(c.rngd)
  const gDefault = closestCount(rDefault ?? 1, gHave)
  let rn: number | undefined
  let gn: number | undefined
  const swaps: [Swap | undefined, Swap | undefined] = [undefined, undefined]
  let rngd: RunSummary | undefined
  let rtx: RunSummary | undefined
  let pending = false

  if (shortcut === 'best') {
    if (valueOf) {
      const best = (runs: readonly RunSummary[]) => bestRun(runs.map((run) => ({ run, value: valueOf(run) })))?.run
      rngd = best(c.rngd)
      rtx = best(c.rtx)
    } else pending = c.rngd.length + c.rtx.length > 0
  } else {
    if (shortcut === 'hand') {
      // A count the side lacks: the nearest it has, by the old Explorer's rule (explorer.js:295-299: nearest by
      // difference, ties to the smaller; designer, 13 Dec). No count asked: the side's default.
      const fallback = (want: number | undefined, have: readonly number[], dflt: number | undefined, i: 0 | 1) => {
        if (want === undefined) return dflt
        if (have.includes(want)) return want
        const near = closestCount(want, have)
        if (near !== undefined) swaps[i] = { want, shown: near, why: 'fallback' }
        return near
      }
      rn = fallback(asked.rn, rHave, rDefault, 0)
      gn = fallback(asked.gn, gHave, gDefault, 1)
    } else {
      rn = rDefault
      gn = rn !== undefined && gHave.includes(rn) ? rn : gDefault
    }
    rngd = rn === undefined ? undefined : runAtCount(c.rngd, rn)
    rtx = gn === undefined ? undefined : runAtCount(c.rtx, gn)
  }
  // RTX PRO 6000 drawn at the closest count to RNGD's, which it lacks: said from the counts drawn, whatever drew them, so
  // pressing a count already shown changes no line under the rows.
  if (!swaps[1] && rngd && rtx && !gHave.includes(rngd.n) && rtx.n === closestCount(rngd.n, gHave)) swaps[1] = { want: rngd.n, shown: rtx.n, why: 'closest' }

  const pair = [rngd, rtx].filter((r): r is RunSummary => r !== undefined).map((r) => r.id)
  return {
    shortcut,
    rows: [row(c, 'rngd', rngd, swaps[0]), row(c, 'rtx', rtx, swaps[1])],
    rngd,
    rtx,
    pending,
    named: shortcut === 'hand' && asked.rn === rngd?.n && asked.gn === rtx?.n,
    keeps: (!rngd || runAtCount(c.rngd, rngd.n)?.id === rngd.id) && (!rtx || runAtCount(c.rtx, rtx.n)?.id === rtx.id),
    toLoad: shortcut === 'best' ? [...c.rngd, ...c.rtx].map((r) => r.id) : pair,
  }
}

// The hand-picked counts this model swapped, per side (13 Dec).
export function swapsOf(model: CompareModel): Swaps {
  const [r, g] = model.rows
  return { ...(r.asked === undefined ? {} : { rngd: r.asked }), ...(g.asked === undefined ? {} : { rtx: g.asked }) }
}

// The address that says what is drawn (designer, 13 Dec): each swapped side's count rewritten to the count drawn.
// The page writes it with a replace, so Back gains no step. Undefined where nothing was swapped.
export function swapPatch(model: CompareModel): Patch | undefined {
  if (model.shortcut !== 'hand') return undefined
  const [r, g] = model.rows
  const patch: Patch = {
    ...(r.asked !== undefined && r.picked !== undefined ? { rn: r.picked } : {}),
    ...(g.asked !== undefined && g.picked !== undefined ? { gn: g.picked } : {}),
  }
  return Object.keys(patch).length ? patch : undefined
}

// After that rewrite the address asks for what is drawn, so the model has no swap of its own: the swaps the page
// remembers are put back on the rows, with their notes, until the reader next changes something (13 Dec).
export function withSwaps(model: CompareModel, swaps: Swaps): CompareModel {
  const put = (row: CountRow, want: number | undefined): CountRow => {
    if (want === undefined || row.asked !== undefined || row.picked === undefined || want === row.picked) return row
    return { ...row, asked: want, note: noteText({ want, shown: row.picked, why: 'fallback' }, false) }
  }
  const [r, g] = model.rows
  const rows: [CountRow, CountRow] = [put(r, swaps.rngd), put(g, swaps.rtx)]
  return rows[0] === r && rows[1] === g ? model : { ...model, rows }
}

// A click on a shortcut chip (decision 8, Codex 17). The kit's chip row sends "" when the active chip is clicked: that
// does nothing, and the shortcut stays on. Choosing the other shortcut drops the counts picked by hand. undefined: no
// change to the address.
export function shortcutPatch(current: Shortcut, clicked: string): Patch | undefined {
  if ((clicked !== 'same' && clicked !== 'best') || clicked === current) return undefined
  return { counts: clicked, rn: null, gn: null }
}

// A press on a count chip: both counts are written and the shortcut becomes "hand" (D21). The other side is written as
// drawn; a side with no run isn't written at all, so a count the address holds for it stays for the next model. The count already drawn is a pick like any other (the user's
// rule, 23 Dec: a reader's pick always wins), so it stays when another choice would change the default: it writes the
// same, until the address says exactly that, and nothing where writing the counts would draw another run (`keeps`). A
// count the side lacks, or "", does nothing.
export function countPatch(model: CompareModel, side: Side, clicked: string): Patch | undefined {
  const n = Number(clicked)
  const [r, g] = model.rows
  const mine = side === 'rngd' ? r : g
  // While Best per side waits for its scores neither count is known, so both could not be written (Codex, task 11).
  if (model.pending) return undefined
  if (!clicked || !mine.chips.some((x) => x.n === n && x.available) || (mine.picked === n && (model.named || !model.keeps))) return undefined
  const rn = side === 'rngd' ? n : r.picked
  const gn = side === 'rtx' ? n : g.picked
  return { counts: 'hand', ...(rn === undefined ? {} : { rn }), ...(gn === undefined ? {} : { gn }) }
}

// The Compare group of a resolved scenario: the task's candidates for the model and shape shown, then the pair and
// rows. Best per side is scored once every candidate's file is in `loaded`; until then it is pending. Undefined where
// there is no model or shape to compare (Embedding and Rerank resolve theirs in slice 8).
export function compareOf(
  index: SiteIndex,
  s: ExplorerScenario,
  asked: Pick<ExplorerAsked, 'counts' | 'rn' | 'gn'>,
  loaded: ReadonlyMap<string, LoadedRun> | undefined,
  ctx: MetricContext,
): CompareModel | undefined {
  if (s.task === undefined || s.model === undefined || s.shape === undefined) return undefined
  const c = candidates(generationRuns(index).filter((r) => r.task === s.task), s.model, s.shape)
  const first = resolveCompare(c, asked)
  if (!first.pending || !loaded || !first.toLoad.every((id) => loaded.has(id))) return first
  return resolveCompare(c, asked, tpsPerKwScore(loaded, s.shape, s.slo, ctx))
}
