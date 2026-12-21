// The Releases panel's words (slice 6 D144): the title, the caption's two lines, the lines of "How this is calculated",
// the table's order in words and the empty line. The old texts word for word (releases.js:111-119, common.js:419-438),
// with the shared task names, `dev` read as a number (D131), and the sentences each body adds after the old ones: the
// band and the counts row for the table, what the marks are for the arrows, how tiles are ordered for per-batch. Pure.
import { shapeLabel } from '../../data/shapes'
import { taskName } from '../scenario'
import { CHANGE_BAND } from './band'
import type { ReleasePerBatch } from './batches'
import type { ReleaseGrid } from './grid'
import type { ReleasesScenario } from './state'

export interface ReleaseWords {
  /** "Throughput per kW, every user at ≥ 20 tok/s by furiosa-llm release"; the page draws it through panelTitle. */
  title: string
  /** Line one, the conditions; line two, how to read the body, where a body is drawn. None with no shape. */
  caption: readonly string[]
  /** "How this is calculated": the old sentences, then the body's own. None with no shape. */
  method: readonly string[]
  /** The order the rows follow, for the table's description (plan review Codex #17). */
  order: string
  /** "No RNGD results.", "No RNGD model…", "No featured model…" (D143); none while something is shown or loading. */
  empty: string | undefined
}

// After the old "≥" sentence, on a metric with an SLO (D133, D144): the steps ignore bounds, so say what one compares.
export const BOUNDS_COMPARED = 'A figure between two ≥ values compares the two lower bounds.'

const percent = (band: number) => `±${Number((band * 100).toFixed(2))}%`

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
    `${taskName(s.task ?? '')}, ${shapeLabel(s.shape, s.task ?? '')} ISL/OSL. ${dev}` +
    (m.uses.serverPower ? ` 8-card server power: RNGD ${s.power('RNGD')} kW.` : '') +
    (m.uses.slo ? ' ≥ = lower bound.' : '')

  // The old "≥" sentence (releases.js:118), "at or above" since a users figure that meets the SLO exactly is a bound too
  // (Releases task 11, code review #5), and after it the portal's bounds sentence (D144).
  const bound = m.uses.slo ? ` ≥: still at or above ${s.slo} tok/s per user at the largest batch measured. ${BOUNDS_COMPARED}` : ''
  const releases = grid?.heads.length ? ` furiosa-llm releases ${grid.heads.map((h) => h.version).join(', ')}.` : ''
  const shown = (grid?.rows.length ?? 0) > 0

  if (m.perBatch) {
    const b = perBatch?.bars
    const two = b ? [`Each batch's multiple is ${b.newest} over ${b.oldest}.${m.higher ? '' : ' Lower is better.'}`] : []
    return {
      ...base,
      caption: [one, ...two],
      method: [
        // The old sentence but for where the multiple is: in each batch's label until K13, not above it (portal-orch's
        // call, 15 Dec; Releases task 9). A listed parity difference.
        `${how} Pick a model to see every batch, one bar per release; the multiple in each batch's label is the latest release over the first that measured the model.${bound}`,
        // Worded as RNGD vs GPU's method sentence (summary/words.ts), with "both releases" for "both sides" (D144).
        `Tiles follow Sort by; the figure on each tile is the newest release over the first, the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at ${m.perBatch.read} where there is no such batch.`,
      ],
    }
  }

  const band = percent(CHANGE_BAND)
  if (s.view.applied === 'arrows') {
    return {
      ...base,
      caption: [one, ...(shown ? [`Each arrow runs from the first release that measured the model to the newest.${releases}`] : [])],
      method: [
        `${how} Total = first measured → latest.${bound}`,
        'Each arrow runs from a dot at 1×, the first release that measured the model, to its head at Total, the newest release over the first; ' +
          'a tick marks each release between, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
          'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is shared by the rows shown. ' +
          `The light strip is ${band} around 1×, a convention, not a measured noise level. ` +
          'Rows are ordered by Total, highest first, whatever Sort by says; Sort by orders the table.',
      ],
    }
  }
  return {
    ...base,
    caption: [one, ...(shown ? [`▲ better, ▼ worse than the previous release that measured the model.${releases}`] : [])],
    method: [
      `${how} Each cell is the value on that release; the small figure is the multiple over the previous release that measured the model (${m.higher ? 'higher' : 'lower'} is better). ` +
        `Total = first measured → latest. The header marks server flags a release turned on (e.g. +overlap = --enable-overlap-scheduling).${bound}`,
      `A figure within ${band} of 1× is muted; past that it is marked ▲ (better) or ▼ (worse), and a worse one has a rule beside its cell. ` +
        `The ${band.slice(1)} is a convention, not a measured noise level. ` +
        '“Models better ▲ / worse ▼ than the previous release” counts the ▲ and ▼ of each release over every row of this selection, including rows Show hides.',
    ],
  }
}
