// The arrows view (slice 6 D141; plan review Codex #8, #9, #18): one arrow per row from the first release that measured
// it to the newest, with a tick for each release between and a light strip around 1×, on one shared log axis. Every
// place is a share of the track, 0 to 100, worked out here; the renderer (blocks/arrow-rows.tsx, task 8) only draws
// them. The rows come in the order given: the grid's rows, which in this view are always ranked by Total (state.ts,
// Codex #8). A row's marks are its values over its first measured release, oriented so above 1 is better; bounds play
// no part, as for the steps (D133). Pure.
import { comparisonMultipleText } from '../multiple'
import { CHANGE_BAND, type Change } from './band'
import type { ReleaseGrid, ReleaseRow } from './grid'

/** A release between the first and the newest: its multiple over the first, its place, and how it reads ("1.53×"). */
export interface ArrowTick {
  version: string
  /** Its name as the heads write it: "5.0b0", or in full where the columns span two years (D138). */
  short: string
  k: number
  at: number
  text: string
}
export interface ArrowRow {
  key: string
  /** 1×, the dot: always the middle of the track. */
  one: number
  /** The newest release that measured the row: Total's place. */
  head: number
  /** Which way the head points: the way Total moved, none at exactly 1× (equal endpoints). */
  direction: 'right' | 'left' | 'none'
  /**
   * Total's own class (grid.ts): the text colour past the band, muted inside it (D141). It is read on the figure as written, and
   * the place on the multiple itself, so a muted arrow's head may sit just past the strip.
   */
  change: Change
  /** The releases between, oldest first. A tick may sit past the head, where a release dipped or rose and came back. */
  ticks: readonly ArrowTick[]
  /** The row's releases as text (Codex #18): "Each release over 4.0: 5.0b0 is 1.53×, 5.0b1 is 1.10×." */
  said: string
}
export interface ArrowAxis {
  /** The furthest multiple either way: the track runs from 1/reach to reach, 1× in the middle. */
  reach: number
  /** 1×, and the largest round multiple within reach on each side, labelled ("0.8×", "1×", "1.25×"). */
  ticks: readonly { k: number; at: number; label: string }[]
  /** The strip from 1 - band to 1 + band (0.98× to 1.02×). */
  band: { from: number; to: number }
}
export interface Arrows {
  axis: ArrowAxis
  rows: readonly ArrowRow[]
}

// The axis always covers 0.9× to 1/0.9× (1.11×), so a row of small changes is not drawn as if it were large (D141).
export const LEAST_REACH = 1 / 0.9

/** A multiple's place on a track reaching from 1/reach to reach: the log scale, symmetric in multiples. */
export function trackPlace(k: number, reach: number): number {
  return 50 + (50 * Math.log(k)) / Math.log(reach)
}

// The round multiples the axis may label above 1×: 1.1, 1.25, 1.5, 2, 3, 5, 10, then 20, 50, 100 and on; below 1×,
// their inverses.
function roundMultiples(upTo: number): number[] {
  const list = [1.1, 1.25, 1.5, 2, 3, 5, 10]
  for (let d = 10; (list[list.length - 1] as number) <= upTo; d *= 10) list.push(2 * d, 5 * d, 10 * d)
  return list
}
// Two decimals above 1× ("1.25×"), two figures below it ("0.8×", "0.67×", "0.05×").
const label = (k: number) => `${Number(k >= 1 ? k.toFixed(2) : k.toPrecision(2))}×`

export function arrowRows(grid: Pick<ReleaseGrid, 'rows' | 'ranked' | 'heads'>, higher: boolean, band: number = CHANGE_BAND): Arrows {
  const name = (v: string) => grid.heads.find((h) => h.version === v)?.short ?? v
  // Each row's multiples over its first measured release, from the values themselves (not from the rounded steps).
  const marksOf = (r: ReleaseRow) => {
    const base = r.cells.get(r.measured[0] as string)?.v as number
    return r.measured.map((version) => {
      const v = r.cells.get(version)?.v as number
      return { version, k: higher ? v / base : base / v }
    })
  }
  // The reach is every ranked row's, so the scale and a row's marks hold still as Featured, All or a search changes the rows
  // listed (layout plan, task 5); from the finite multiples only; one past what a number holds (1e100 over 1e-300) sits at the track's end
  // (Releases task 11, code review #6: an infinite reach never ended the list of round multiples).
  let reach = LEAST_REACH
  for (const r of grid.ranked) for (const m of marksOf(r)) if (Number.isFinite(m.k) && Number.isFinite(1 / m.k)) reach = Math.max(reach, m.k, 1 / m.k)
  const at = (k: number) => Math.min(100, Math.max(0, trackPlace(k, reach)))

  const step = roundMultiples(reach).filter((m) => m <= reach).pop() as number
  const axis: ArrowAxis = {
    reach,
    ticks: [1 / step, 1, step].map((k) => ({ k, at: at(k), label: label(k) })),
    band: { from: at(1 - band), to: at(1 + band) },
  }

  const rows = grid.rows.map((r): ArrowRow => {
    const list = marksOf(r)
    const total = r.total.k
    const later = list.slice(1).map((m) => ({ version: m.version, short: name(m.version), k: m.k, at: at(m.k), text: comparisonMultipleText(m.k, higher) }))
    return {
      key: r.key,
      one: at(1),
      head: at(total),
      direction: total > 1 ? 'right' : total < 1 ? 'left' : 'none',
      change: r.total.change,
      ticks: later.slice(0, -1),
      said: `Each release over ${name(r.measured[0] as string)}: ${later.map((m) => `${m.short} is ${m.text}`).join(', ')}.`,
    }
  })
  return { axis, rows }
}

/** A row of the arrows view: the grid's row (its model, count, words and Total) and its places (Codex #14). */
export interface ArrowPair {
  row: ReleaseRow
  arrow: ArrowRow
}

// The rows joined by key (Releases task 8; plan review Codex #14): an arrow row holds places and the releases'
// description, the grid's row the model, the count and Total. In the rows' order; a key on one side without its pair on
// the other throws, so no row is ever drawn half.
export function arrowPairs(rows: readonly ReleaseRow[], arrows: readonly ArrowRow[]): ArrowPair[] {
  const byKey = new Map(arrows.map((a) => [a.key, a]))
  const keys = new Set(rows.map((r) => r.key))
  const loose = arrows.find((a) => !keys.has(a.key))
  if (loose) throw new Error(`an arrow with no row: ${loose.key}`)
  return rows.map((row) => {
    const arrow = byKey.get(row.key)
    if (!arrow) throw new Error(`a row with no arrow: ${row.key}`)
    return { row, arrow }
  })
}
