// Embedding and Rerank's grid (slice 8 task 4, D159, D160): one drawn run's value of the chart's metric at every input
// length and concurrency of the request shown, each cell with its marks and its multiple, and one cell's figures for
// the tooltip. The rules are the old view's (embed.js:122-139). Pure: length-grid.tsx and cell-tip.tsx only draw these.
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { family } from '../platforms'
import { POOL_SEPARATOR } from '../separator'
import { distinctNames, type SeriesIdentity } from '../explorer/series'
import { poolIdentities } from './chart'
import { poolMix, sendingOf, undrawnRuns } from './mix'
import { failReason, missedLoad, pointAt, truncatedTo } from './points'
import { rateSent, type RateSent } from './rate'
import type { PoolingScenario } from './state'
import { lengthWords, requestOption } from './words'

type Loaded = ReadonlyMap<string, LoadedRun>

// What a point carries whether or not it failed (D160): the length the server cut each text to, and the load it missed.
export interface GridMarks {
  truncated?: { to: number; text: string }
  missed?: { achieved: number; sent: number; text: string }
}
export interface GridMultiple {
  k: number
  text: string
  // Under 1× as written, so a "1.00×" is never muted.
  below: boolean
}
export type GridCell = { conc: number } & (
  | { kind: 'none' }
  | ({ kind: 'failed'; reason: string | undefined; said: string } & GridMarks)
  // `v` null: measured, but without this metric.
  | ({ kind: 'value'; v: number | null; text: string; multiple?: GridMultiple; said: string } & GridMarks)
)
export interface GridRow {
  len: number
  label: string
  // The chart's input length.
  selected: boolean
  cells: readonly GridCell[]
  // The one sentence across the row, where every concurrency the run measured failed for one reason and no cell has a
  // mark to lose. It says "measured" where the run lacks a column another run brings.
  failedWhole?: string
}
export interface PoolGrid {
  run: RunSummary
  against: RunSummary | undefined
  concs: readonly number[]
  heads: readonly string[]
  rows: readonly GridRow[]
  // The sentence under the grid: what each multiple compares.
  note: string
  // Said in place of the table, which then has no column and no row: the run has no point at the request.
  unmeasured?: string
}

export const GRID_TITLE = 'Every length × concurrency'
// The grid card's line: "Total TPS, 1 text / request".
export function gridLine(s: PoolingScenario): string {
  return [s.metric.label, s.batch === undefined ? undefined : requestOption(s.task, s.batch)].filter((x) => x !== undefined).join(', ')
}

const concHead = (conc: number) => `b${conc}`

// Whether two runs' points at one length and concurrency may be compared (mix.ts): both sent at a set rate, or both
// without one. Where one's way isn't recorded, only at a length whose chart has no mix, and otherwise that is why not.
// Undefined where one has no measured value there, so there is nothing to compare.
type Alike = 'like' | 'unlike' | 'unrecorded'
type Like = (a: RunSummary, b: RunSummary, at: { len: number; conc: number }) => Alike | undefined
function likeOf(s: PoolingScenario, loaded: Loaded): Like {
  const mixed = new Map<number, boolean>()
  const mixedAt = (len: number) => {
    const known = mixed.get(len) ?? poolMix({ ...s, len }, loaded) !== undefined
    mixed.set(len, known)
    return known
  }
  return (a, b, { len, conc }) => {
    if (s.batch === undefined) return undefined
    const at = { len, batch: s.batch, conc }
    const sent = [a, b].map((run) => {
      const file = loaded.get(run.id)
      const p = file && pointAt(file.points, at)
      return file && p?.ok ? { kind: sendingOf(rateSent(run, file, p)) } : undefined
    })
    const [x, y] = sent
    if (!x || !y) return undefined
    if (x.kind === undefined || y.kind === undefined) return mixedAt(len) ? 'unrecorded' : 'like'
    return x.kind === y.kind ? 'like' : 'unlike'
  }
}

const concsAt = (s: PoolingScenario, loaded: Loaded) =>
  [...new Set(s.drawn.flatMap((r) => (loaded.get(r.id)?.points ?? []).filter((p) => Number(p.batch) === s.batch).map((p) => Number(p.conc))))].filter((c) => Number.isFinite(c)).sort((a, b) => a - b)

// The run each multiple is over: the first drawn run of another hardware family (embed.js:125). Where the chart's length
// mixes the two ways and that run has no point there to compare, or one that can't be, the one with the most points there
// that can; with none, the first that has one at another length, else the first run again if none of its points were
// sent otherwise.
export function gridAgainst(s: PoolingScenario, loaded: Loaded): RunSummary | undefined {
  const { gridRun } = s
  if (!gridRun) return undefined
  const others = s.drawn.filter((r) => family(r.hw) !== family(gridRun.hw))
  const like = likeOf(s, loaded)
  const concs = concsAt(s, loaded)
  const at = (r: RunSummary, len: number) => concs.flatMap((conc) => like(gridRun, r, { len, conc }) ?? [])
  const count = (r: RunSummary, len: number) => at(r, len).filter((x) => x === 'like').length
  const [first] = others
  if (!first || s.len === undefined || !poolMix(s, loaded)) return first
  const { len: shown } = s
  const own = at(first, shown)
  if (own.length && own.every((x) => x === 'like')) return first
  const here = others.map((r) => count(r, shown))
  const most = Math.max(...here)
  return most > 0 ? others[here.indexOf(most)] : (others.find((r) => s.lens.some((len) => count(r, len) > 0)) ?? (own.length ? undefined : first))
}

// Why the grid has no multiple, though runs of another hardware are ticked: "tested the same way" is said only where the
// records show none was, a failed point's included. Otherwise, only that there is no point to compare.
function noneAlike(s: PoolingScenario, loaded: Loaded, run: RunSummary): string {
  const waysOf = (r: RunSummary) => {
    const file = loaded.get(r.id)
    return new Set((file?.points ?? []).filter((p) => Number(p.batch) === s.batch).map((p) => sendingOf(rateSent(r, file as LoadedRun, p))))
  }
  const own = waysOf(run)
  const others = s.drawn.filter((r) => family(r.hw) !== family(run.hw)).map(waysOf)
  const shown = !own.has(undefined) && others.every((w) => !w.has(undefined) && ![...w].some((way) => own.has(way)))
  return `No ticked run of another hardware ${shown ? 'was tested the same way' : 'has a point to compare'}, so there is no multiple.`
}

// This point over the other's, turned so that above 1 is better; none unless both are measured and above zero.
function multipleOf(s: PoolingScenario, p: Point, q: Point | undefined): GridMultiple | undefined {
  const v = p.ok ? s.metric.value(p) : null
  const w = q?.ok ? s.metric.value(q) : null
  if (v === null || w === null || !(v > 0) || !(w > 0)) return undefined
  const k = s.metric.higher ? v / w : w / v
  const written = k.toFixed(2)
  return { k, text: `${written}×`, below: Number(written) < 1 }
}

function marksOf(s: PoolingScenario, p: Point, sent: RateSent): GridMarks {
  const to = truncatedTo(p)
  const missed = missedLoad(p, s.task, sent)
  return {
    ...(missed ? { missed: { ...missed, text: `${formatNumber(missed.achieved)} RPS` } } : {}),
    ...(to === undefined ? {} : { truncated: { to, text: `↓${to} tok` } }),
  }
}

const withoutStop = (words: string) => words.replace(/\.$/, '')

function cellOf(s: PoolingScenario, conc: number, p: Point | undefined, sent: RateSent, q: Point | undefined, over: string): GridCell {
  if (!p) return { conc, kind: 'none' }
  const marks = marksOf(s, p, sent)
  const saidMarks = [
    marks.missed && `${formatNumber(marks.missed.achieved)} of ${marks.missed.sent} RPS answered`,
    marks.truncated && `each text cut to ${marks.truncated.to} tokens`,
  ]
  const said = (...parts: (string | undefined)[]) => parts.filter((x) => x !== undefined).join(', ')
  if (!p.ok) {
    const reason = failReason(p)
    return { conc, kind: 'failed', reason, said: said(reason === undefined ? 'failed' : `failed: ${withoutStop(reason)}`, ...saidMarks), ...marks }
  }
  const v = s.metric.value(p)
  const text = formatNumber(v)
  const multiple = multipleOf(s, p, q)
  return { conc, kind: 'value', v, text, ...(multiple ? { multiple } : {}), said: said(v === null ? 'no value' : text, ...saidMarks, multiple && `${multiple.text} ${over}`), ...marks }
}

function failedWhole(cells: readonly GridCell[]): string | undefined {
  const reasons = new Set<string | undefined>()
  const measured = cells.filter((c) => c.kind !== 'none')
  for (const c of measured) {
    if (c.kind !== 'failed' || c.missed || c.truncated) return undefined
    reasons.add(c.reason)
  }
  if (reasons.size !== 1) return undefined
  const [reason] = reasons
  return `Failed at every concurrency${measured.length < cells.length ? ' measured' : ''}${reason === undefined ? '' : `: ${withoutStop(reason)}`}.`
}

// Undefined with no run ticked, or while the run's file is on its way. The columns are every concurrency the drawn runs
// measured at the request, at any length, so choosing another run or length keeps them; the rows every length of the
// request (the Input length select's).
export function poolGrid(s: PoolingScenario, loaded: Loaded): PoolGrid | undefined {
  const { gridRun: run, batch } = s
  const file = run && loaded.get(run.id)
  if (!run || !file || batch === undefined) return undefined
  const against = gridAgainst(s, loaded)
  const other = against && loaded.get(against.id)?.points
  const like = likeOf(s, loaded)
  const names = shortNames(s)
  const over = against ? `${names.get(against.id)}` : ''
  const note = against
    ? `Each multiple is ${names.get(run.id)} over ${over}.${s.metric.higher ? '' : ' It is turned so that above 1× is better.'}`
    : s.drawn.some((r) => family(r.hw) !== family(run.hw))
      ? noneAlike(s, loaded, run)
      : 'No run of another hardware is drawn, so there is no multiple.'
  if (!file.points.some((p) => Number(p.batch) === batch))
    return { run, against, concs: [], heads: [], rows: [], note, unmeasured: `This run wasn't measured at ${requestOption(s.task, batch)}.` }
  const concs = concsAt(s, loaded)
  const why = new Set<Alike>()
  const rows = s.lens.map((len): GridRow => {
    const cells = concs.map((conc) => {
      const at = { len, batch, conc }
      const p = pointAt(file.points, at)
      const alike = against && like(run, against, at)
      if (alike) why.add(alike)
      return cellOf(s, conc, p, p ? rateSent(run, file, p) : 'unknown', other && (alike === undefined || alike === 'like') ? pointAt(other, at) : undefined, over)
    })
    const whole = failedWhole(cells)
    return { len, label: lengthWords(len), selected: len === s.len, cells, ...(whole === undefined ? {} : { failedWhole: whole }) }
  })
  const none = [...(why.has('unlike') ? ['the two were tested differently'] : []), ...(why.has('unrecorded') ? ["how one was tested isn't recorded"] : [])]
  return { run, against, concs, heads: concs.map(concHead), rows, note: none.length ? `${note} There is none where ${none.join(' or where ')}.` : note }
}

function shortNames(s: Pick<PoolingScenario, 'drawn'>): Map<string, string> {
  const names = distinctNames(s.drawn, [], POOL_SEPARATOR)
  return new Map(s.drawn.map((r, i) => [r.id, names[i] as string]))
}

// One cell's figures (D159): this run's column, then the compared run's; every metric of the task, the chart's marked;
// then a sentence for each mark, the compared run's naming it. The compared run is left out where the two can't be
// compared (likeOf). A failed or unmeasured point has no figures: what a failed point recorded is not a measurement.
export interface CellTip {
  head: string
  // A run throughput leaves undrawn has no swatch: there is no line for it to match (mix.ts).
  runs: readonly { name: string; identity: SeriesIdentity | undefined }[]
  rows: readonly { id: string; label: string; values: readonly string[]; strong: boolean }[]
  notes: readonly string[]
  // All of it as sentences, run by run, for a screen reader, which would hear a table of figures without its columns.
  said: string
}
export function cellTip(s: PoolingScenario, loaded: Loaded, at: { len: number; conc: number }): CellTip | undefined {
  const { gridRun: run, batch } = s
  if (!run || batch === undefined) return undefined
  const spot = { ...at, batch }
  const read = (r: RunSummary) => {
    const file = loaded.get(r.id)
    const p = file && pointAt(file.points, spot)
    return { run: r, p, sent: file && p ? rateSent(r, file, p) : ('unknown' as const) }
  }
  const own = read(run)
  if (!own.p) return undefined
  const against = gridAgainst(s, loaded)
  const names = shortNames(s)
  const identities = poolIdentities(s)
  const undrawn = undrawnRuns(s, poolMix(s, loaded))
  const alike = against && likeOf(s, loaded)(run, against, at)
  const shown = [own, ...(against && (alike === undefined || alike === 'like') ? [read(against)] : [])].map((x) => ({
    ...x,
    name: names.get(x.run.id) as string,
    identity: undrawn.has(x.run.id) ? undefined : identities.get(x.run.id),
  }))
  const head = `ISL ${lengthWords(at.len)}, ${concHead(at.conc)}, ${requestOption(s.task, batch)}`
  const rows = s.metrics.map((m) => ({
    id: m.id,
    label: m.label,
    values: shown.map(({ p }) => formatNumber(p?.ok ? m.value(p) : null)),
    strong: m.id === s.metric.id,
  }))
  return {
    head,
    runs: shown.map(({ name, identity }) => ({ name, identity })),
    rows,
    notes: shown.flatMap(({ name, p, sent }, i) => sentencesOf(s, p, sent, i === 0 ? undefined : name)),
    said: [
      `${head}.`,
      ...shown.map(({ name, p, sent }, i) =>
        [...(p?.ok ? [`${name}: ${rows.map((r) => `${r.label} ${r.values[i]}`).join(', ')}.`] : []), ...sentencesOf(s, p, sent, name)].join(' '),
      ),
    ].join(' '),
  }
}

// A sentence for each thing a point's figures don't say; under a run's name where it is not the grid's own. The CSV's
// too, under the table (export.ts).
export function sentencesOf(s: PoolingScenario, p: Point | undefined, sent: RateSent, name?: string): string[] {
  if (!p) return [name === undefined ? 'Not measured here.' : `${name} was not measured here.`]
  const reason = failReason(p)
  const failed = `${name === undefined ? 'Failed' : `${name} failed`}${reason === undefined ? '' : `: ${withoutStop(reason)}`}.`
  return [...(p.ok ? [] : [failed]), ...markSentences(s, p, sent, name)]
}
// The sentences of a point's marks alone, for the drawer too (drawer.ts).
export function markSentences(s: PoolingScenario, p: Point, sent: RateSent, name?: string): string[] {
  const { missed, truncated } = marksOf(s, p, sent)
  const server = name === undefined ? 'The server' : `On ${name}, the server`
  return [
    missed && `${server} answered ${formatNumber(missed.achieved)} of the ${missed.sent} requests sent each second.`,
    truncated && `${server} cut each text to ${truncated.to} tokens.`,
  ].filter((x) => x !== undefined)
}

// The grid as one blob (data-grid-facts), for the checks.
export interface PoolGridFacts {
  run: string
  against: string | null
  y: string
  batch: number | undefined
  concs: readonly number[]
  rows: { len: number; selected: boolean; failedWhole: string | null; cells: { conc: number; kind: GridCell['kind']; v: number | null; k: number | null; truncated: number | null; missed: [number, number] | null; reason: string | null }[] }[]
}
export function poolGridFacts(s: PoolingScenario, g: PoolGrid): PoolGridFacts {
  return {
    run: g.run.id,
    against: g.against?.id ?? null,
    y: s.metric.id,
    batch: s.batch,
    concs: g.concs,
    rows: g.rows.map((r) => ({
      len: r.len,
      selected: r.selected,
      failedWhole: r.failedWhole ?? null,
      cells: r.cells.map((c) => ({
        conc: c.conc,
        kind: c.kind,
        v: c.kind === 'value' ? c.v : null,
        k: c.kind === 'value' ? (c.multiple?.k ?? null) : null,
        truncated: c.kind === 'none' ? null : (c.truncated?.to ?? null),
        missed: c.kind === 'none' || !c.missed ? null : [c.missed.achieved, c.missed.sent],
        reason: c.kind === 'failed' ? (c.reason ?? null) : null,
      })),
    })),
  }
}
