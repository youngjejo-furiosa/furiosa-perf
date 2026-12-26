// The Releases panel's words (slice 6 D144): the title, the caption's two lines, the lines of "How this is calculated",
// the table's order in words and the empty line. The old texts word for word (releases.js:111-119, common.js:419-438),
// with the shared task names, `dev` read as a number (D131), and the sentences each body adds after the old ones: the
// cell, the band and the counts row for the table, what the marks are for the arrows, what a multiple compares for per-batch. Pure.
import { shapePhrase } from '../../data/shapes'
import { taskName } from '../scenario'
import { CHANGE_BAND } from './band'
import type { ReleasePerBatch } from './batches'
import type { ReleaseGrid } from './grid'
import type { ReleasesScenario } from './state'

export interface ReleaseWords {
  /** "Throughput per kW, every user at ≥ 20 tok/s by furiosa-llm release"; the page draws it through panelTitle. */
  title: string
  /** Line one, the conditions; line two, how to read the body, where a body is drawn; last, the models left out because
   *  no layout has a result on two releases, where there are any. None with no shape. */
  caption: readonly string[]
  /** "How this is calculated": the old sentences, then the body's own. None with no shape. */
  method: readonly string[]
  /** The order the rows follow, for the table's description (plan review Codex #17). */
  order: string
  /** "No RNGD results.", or what no model, or no featured one, has (D143; grid.ts `lacking`); none while something is shown or loading. */
  empty: string | undefined
}

// After the old "≥" sentence, on a metric with an SLO (D133, D144): the steps ignore bounds, so say what one compares.
export const BOUNDS_COMPARED = 'A figure between two ≥ values compares the two lower bounds.'

const percent = (band: number) => `±${Number((band * 100).toFixed(2))}%`
const edges = (band: number) => `${(1 - band).toFixed(2)}× to ${(1 + band).toFixed(2)}×`

export function releaseWords(s: ReleasesScenario, grid: ReleaseGrid | undefined, perBatch: ReleasePerBatch | undefined): ReleaseWords {
  const m = s.metric
  const { title, how } = m.words(s.slo, s.rackKw)
  const order = grid?.order.words ?? ''
  const base = { title: `${title} by furiosa-llm release`, order, empty: grid?.empty }
  if (s.shape === undefined) return { ...base, caption: [], method: [] }

  // Line one (releases.js:113-114): the task, the shape, the devices, the server power for a metric that divides by
  // it, and the bound's mark.
  const dev = s.dev.applied === 'all' ? 'Every RNGD device count.' : `RNGD ×${s.dev.applied}.`
  const one =
    `${taskName(s.task ?? '')}, ${shapePhrase(s.shape, s.task ?? '')}. ${dev}` +
    (m.uses.serverPower ? ` 8-card server power: RNGD ${s.power('RNGD')} kW.` : '') +
    (m.uses.slo ? ' ≥ = lower bound.' : '')

  // The old "≥" sentence (releases.js:118), "at or above" since a users figure that meets the SLO exactly is a bound too
  // (Releases task 11, code review #5), and after it the portal's bounds sentence (D144).
  const bound = m.uses.slo ? ` ≥: still at or above ${s.slo} tok/s per user at the largest batch measured. ${BOUNDS_COMPARED}` : ''
  const releases = grid?.heads.length ? ` furiosa-llm releases ${grid.heads.map((h) => h.version).join(', ')}.` : ''
  const shown = (grid?.rows.length ?? 0) > 0
  // The caption's last line, so nothing above it moves: the models with results on two releases and no row.
  const left = grid?.leftOutSaid ? [grid.leftOutSaid] : []
  // Said only where a layout other than the default plays a part.
  const layouts = grid && (grid.leftOut.length > 0 || grid.ranked.some((r) => r.layout)) ? ' A row compares one layout with itself; one other than the default is named after the count.' : ''

  if (m.perBatch) {
    // Above 1× is better, so where lower is better the multiple is turned over (batches.ts; Codex on the plan, #18).
    const over = m.higher ? 'newest release over its oldest' : 'oldest release over its newest'
    const two = perBatch ? [`Each batch's multiple is the picked row's ${over}.${m.higher ? '' : ' Lower is better.'}`] : []
    return {
      ...base,
      caption: [one, ...two, ...left],
      method: [
        `${how} Pick a row to see every batch, one bar per release.${layouts}${bound}`,
        // The multiple is in each batch's label until K13. The rest is worded as RNGD vs GPU's method sentence
        // (summary/words.ts), with "both releases" for "both sides" (D144).
        `The multiple in each batch's label is the picked row's ${over}. The figure on each row of the list is the same over all batches: the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at ${m.perBatch.read} where there is no such batch.`,
      ],
    }
  }

  // "With a result": at an SLO a release can measure a model and have none (Codex on layout task 5).
  const band = percent(CHANGE_BAND)
  if (s.view.applied === 'arrows') {
    return {
      ...base,
      caption: [one, ...(shown ? [`Each arrow runs from the row's first release with a result to its last.${releases}`] : []), ...left],
      method: [
        `${how} Total = first result → latest.${layouts}${bound}`,
        'Each arrow runs from a dot at 1×, the row\'s first release with a result, to its head at Total, its last over its first; ' +
          'a tick marks each release between that has a result, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
          'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is one scale for every row, those that Featured or a search leaves out too. ' +
          `The light strip is ${band} around 1×, a convention, not a measured noise level. ` +
          // The class is read on the figure as written, the place on the multiple itself (arrows.ts).
          `A row is muted by its Total as written, to two decimals, from ${edges(CHANGE_BAND)}, so a muted arrow may end just past the strip. ` +
          'Rows are ordered by Total, highest first.',
      ],
    }
  }
  return {
    ...base,
    caption: [one, ...(shown ? [`▲ better, ▼ worse than the previous release with a result in the row.${releases}`] : []), ...left],
    method: [
      `${how} In each cell, the figure with × is the change over the previous release with a result in the row (${m.higher ? 'higher' : 'lower'} is better), and the smaller one is the value on that release. ` +
        `A row's first release with a result has its value alone. Total = first result → latest. “Flags turned on” names the server flags a release turned on (e.g. overlap = --enable-overlap-scheduling).${layouts}${bound}`,
      `A change is read as written, to two decimals: within ${band} of 1× (${edges(CHANGE_BAND)}) it is muted; past that it is marked ▲ (better) or ▼ (worse) and coloured. ` +
        `The ${band.slice(1)} is a convention, not a measured noise level. ` +
        'The first row counts the ▲ and ▼ of each release over the rows shown.',
    ],
  }
}
