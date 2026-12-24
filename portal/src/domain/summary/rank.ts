// RNGD vs GPU's ranking (slice 5, plan task 5): each model compared on both sides, ranked by its multiple, and the rows
// listed (Featured or All, and the search: model-list.ts) with their multiple, bound, values, notes, bar lengths and
// tile line, by the old page's rules (summary.js:87-128; D86, D92, D95, D97, D100). Pure: the page passes the scenario
// (state.ts) and the loaded run files.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import { countLabel } from '../layout'
import { boundOf, comparisonMultipleText, type Bound } from '../multiple'
import { backendLabel, hardwareLabel } from '../platforms'
import { pairRatio } from '../run-metrics'
import { modelList, type ModelListView } from '../model-list'
import { compareRuns } from './pick'
import { pairMix, type PairMix } from './sending'
import type { Dev, SummaryScenario } from './state'

// One side of a model compared: its run, count and value with its bound. The value can be null where the run gives one
// the page cannot count (a TPOT not recorded at an OK batch 1): the model stays, its value reads "—".
export interface Side {
  run: RunSummary
  n: number
  v: number | null
  ge: boolean
}

// A model with a value on both sides and the ratio it is ranked by, oriented so above 1 is RNGD better: on a per-batch
// metric the geometric mean over the batches both measured, else the single values' ratio (pairRatio; Codex #4).
export interface RankedModel {
  model: string
  rngd: Side
  gpu: Side
  perBatch: number | null
  single: number | null
  ratio: number | null
  /** Embedding and Rerank: the two runs were sent differently, so the ratio is over the batches sent alike alone, and none
   *  without one (sending.ts). */
  mix?: PairMix | undefined
}

export interface RowNote {
  kind: 'older' | 'nearest'
  text: string
}

// A row shown, as the ranked bars and the tiles draw it.
export interface RankedRow extends RankedModel {
  /** "at least" when only RNGD's value is a lower bound, "at most" when only the GPU's; none when both are (D86). */
  bound: Bound
  /** The multiple with its bound's mark, two decimals ("≥2.64×", "2.31× faster"); a dash where there is none (D100 (9)). */
  multiple: string
  /** Below 1×: the multiple in the muted colour; at 1× and above in the text colour; never accent (D95). */
  dimmed: boolean
  notes: readonly RowNote[]
  /** Each side's value as written: "≥3,151 ×8", one space before the count (D100 (10)); "≥3,151 ×4 tp2-dp2". */
  values: { rngd: string; gpu: string }
  /** Bar lengths in % of the track, on the scale of every row ranked (D95; A18). */
  bars: { rngd: number; gpu: number }
  /** "RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0": the tile's line and the picked heading's. */
  comparison: string
  /** The tile's figure (F29): the multiple without its mark ("2.31×", "1.01× slower"); none where there is no multiple. */
  figure: string | undefined
  /** The tile's line: the comparison, then the figure, as the old page wrote it. */
  tile: string
}

export interface Ranking {
  /** Every model with a value on both sides, those with no multiple last, before Show and the search. */
  ranked: readonly RankedModel[]
  /** The rows listed. */
  rows: readonly RankedRow[]
  /** The line under the search and what it offers (model-list.ts); a model with no multiple is not counted as ranked. */
  list: Omit<ModelListView<RankedModel>, 'rows'>
  total: number
  scale: { maxRatio: number; gpuLen: number }
}

// Ratio highest first; a model with no ratio last; then by name (summary.js:96). A new list.
export function orderRanked<T extends { model: string; ratio: number | null }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => (b.ratio === null ? -1 : b.ratio) - (a.ratio === null ? -1 : a.ratio) || a.model.localeCompare(b.model))
}

// The bar scale over every row ranked (A18, layout plan task 3; the old page's was over the rows shown,
// summary.js:102-103), so no bar changes length while a reader types or goes from Featured to All: the GPU bar has one
// length on every row, 85 % ÷ the largest multiple (at least 1), kept between 25 % and 60 %; the RNGD bar is that × the
// multiple.
export function barScale(ratios: readonly (number | null)[]): { maxRatio: number; gpuLen: number } {
  const maxRatio = Math.max(1, ...ratios.map((r) => r || 0))
  return { maxRatio, gpuLen: Math.min(60, Math.max(25, 85 / maxRatio)) }
}
// A row's two bars (summary.js:115): the RNGD bar kept between 0.2 % and 88 %; both at zero where there is no multiple.
export function barLengths(ratio: number | null, gpuLen: number): { rngd: number; gpu: number } {
  if (ratio === null) return { rngd: 0, gpu: 0 }
  return { rngd: Math.max(0.2, Math.min(88, gpuLen * ratio)), gpu: gpuLen }
}

/** A side's count, with its run's layout where that isn't the default (the user, 24 Dec): "×4 tp2-dp2". */
export const sideCount = (x: { n: number; run: Pick<RunSummary, 'layout'> }): string => countLabel(x.n, x.run.layout)

// A value with its bound and count (summary.js:105), one space before the count (D100 (10)).
export function valueText(x: { v: number | null; ge: boolean; n: number; run: Pick<RunSummary, 'layout'> }): string {
  return `${x.ge ? '≥' : ''}${formatNumber(x.v)} ${sideCount(x)}`
}

// The notes after a model's name (summary.js:123-124; D97): the GPU's version where "newest per model" took an older one
// for this model, then the RNGD count the GPU was not measured at under Same as RNGD.
export function rowNotes(rngd: Side, gpu: Side, dev: Dev, gpuHw: string | undefined, gpuNewest: string | undefined): RowNote[] {
  const notes: RowNote[] = []
  if (gpuHw !== undefined && gpu.run.ver !== gpuNewest) notes.push({ kind: 'older', text: `${backendLabel(gpu.run.backend)} ${gpu.run.ver}` })
  if (gpu.n !== rngd.n && dev === 'match') notes.push({ kind: 'nearest', text: `GPU ×${rngd.n} not measured` })
  return notes
}

// What a row compares, in words (summary.js:107-108), with the shared hardware name (D87): the counts, the RNGD count the
// GPU lacks under Same as RNGD, and under "newest per model" the GPU's version.
export function comparisonLine(rngd: Side, gpu: Side, dev: Dev, gpuHw: string | undefined): string {
  return (
    `RNGD ${sideCount(rngd)} vs ${hardwareLabel(gpu.run.hw)} ${sideCount(gpu)}` +
    (dev === 'match' && gpu.n !== rngd.n ? ` (×${rngd.n} not measured)` : '') +
    (gpuHw !== undefined ? `, ${backendLabel(gpu.run.backend)} ${gpu.run.ver}` : '')
  )
}

// The ranking, once every run file of the scenario is loaded; undefined before. Only models with a value on both sides
// are ranked (summary.js:89); Show and the search keep their rows (D94), on bars scaled over every one (D95; A18).
export function rank(s: SummaryScenario, loaded: ReadonlyMap<string, LoadedRun>): Ranking | undefined {
  const compared = compareRuns(s, loaded)
  if (!compared) return undefined
  const m = s.metric
  const points = (run: RunSummary) => pointsAt((loaded.get(run.id) as LoadedRun).points, s.shape as string)
  const side = (x: { run: RunSummary; n: number; value: { v: number | null; ge: boolean } }): Side => ({ run: x.run, n: x.n, v: x.value.v, ge: x.value.ge })

  const list: RankedModel[] = []
  for (const [model, x] of compared.sides) {
    if (!x.rngd || !x.gpu) continue
    const mix = pairMix(s, loaded, x.rngd.run, x.gpu.run)
    const read = (y: { run: RunSummary; value: { v: number | null; ge: boolean } }) => {
      const all = points(y.run)
      return { points: mix ? all.filter((p) => mix.like(p.conc as number)) : all, run: y.run, value: y.value }
    }
    const r = pairRatio(m, read(x.rngd), read(x.gpu))
    // The single values compare the two ways of sending, so a mixed pair has none to fall back on.
    list.push({ model, rngd: side(x.rngd), gpu: side(x.gpu), ...(mix ? { perBatch: r.perBatch, single: null, ratio: r.perBatch, mix } : r) })
  }
  const ranked = orderRanked(list)
  const { rows: listed, ...view } = modelList({ ranked, featured: s.featured, show: s.show, q: s.q, counts: (x) => x.ratio !== null }, 'model')
  const scale = barScale(ranked.map((x) => x.ratio))
  const dev = s.dev.applied
  const rows = listed.map((x): RankedRow => {
    const bound = x.ratio === null ? undefined : boundOf(x.rngd.ge, x.gpu.ge)
    const comparison = comparisonLine(x.rngd, x.gpu, dev, s.gpuHw)
    const figure = x.ratio === null ? undefined : comparisonMultipleText(x.ratio, m.higher)
    return {
      ...x,
      bound,
      multiple: x.ratio === null ? '—' : comparisonMultipleText(x.ratio, m.higher, bound),
      dimmed: x.ratio !== null && x.ratio < 1,
      notes: rowNotes(x.rngd, x.gpu, dev, s.gpuHw, s.gpuNewestOverall),
      values: { rngd: valueText(x.rngd), gpu: valueText(x.gpu) },
      bars: barLengths(x.ratio, scale.gpuLen),
      comparison,
      figure,
      tile: comparison + (figure === undefined ? '' : `, ${figure}`),
    }
  })
  return { ranked, rows, list: view, total: ranked.length, scale }
}
