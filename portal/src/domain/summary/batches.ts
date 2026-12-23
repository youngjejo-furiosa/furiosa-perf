// RNGD vs GPU's per-batch body (slice 5, plan task 5; D96): for a metric with no single value, a tile per ranked model,
// the picked model, and its chart of both sides at every batch with each batch's multiple in its label, by the old
// page's rules (summary.js:106-112, common.js:336-368, :453). Pure.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import type { BatchChartGroup, BatchChartInput } from '../batch-chart'
import { comparisonMultipleText } from '../multiple'
import { backendLabel, hardwareLabel } from '../platforms'
import type { RankedRow } from './rank'
import type { SummaryScenario } from './state'

export interface ModelTile {
  model: string
  /** The whole line, as the old page wrote it: the comparison, then the figure (the facts blob's). */
  line: string
  /** F29: the two parts apart, for the drawing (pickTiles, page.ts): the comparison, and the figure, none without a
   *  multiple; and the row's dimmed flag (ratio below 1, Codex #1), so the figure keeps the rows' colour rule. */
  comparison: string
  figure: string | undefined
  dimmed: boolean
}

// A tile per row shown, its line the comparison and the multiple; the address's `pick` when it is one of them, else the
// first (common.js:453): a model Show hides gives the first tile.
export function modelTiles(rows: readonly RankedRow[], asked: string | undefined): { items: ModelTile[]; pick: string | undefined } {
  const items = rows.map((r) => ({ model: r.model, line: r.tile, comparison: r.comparison, figure: r.figure, dimmed: r.dimmed }))
  return { items, pick: items.some((x) => x.model === asked) ? asked : items[0]?.model }
}

// A batch of the chart; its label is "b64 · 2.30×", the batch, and its multiple where both sides have a reading above
// zero (question 10, until K13).
export interface BatchGroup extends BatchChartGroup {
  rngd: number | null
  gpu: number | null
  /** Oriented so above 1 is RNGD better; none unless both readings are above zero. */
  ratio: number | null
  multiple: string | undefined
}

// What the shared chart is given (batch-chart.ts), for two sides. heading: the model and its whole comparison line
// (Codex #21); series: RNGD as the brand series, the GPU second, each named with its count, platform and version
// (D96); empty: "No measured batches." when no batch has a reading on either side.
export interface BatchBars extends BatchChartInput {
  groups: readonly BatchGroup[]
  /** The two runs compared, RNGD's and the GPU's (the facts blob, D105). */
  runs: { rngd: string; gpu: string }
}

// The name D96 gives a side's series: "RNGD ×8 · furiosa-llm 2026.4.0", "RTX PRO 6000 ×2 · vLLM 0.12.0".
const seriesName = (run: RunSummary, n: number) => `${hardwareLabel(run.hw)} ×${n} · ${backendLabel(run.backend)} ${run.ver}`

// A picked row's chart (common.js:336-368). The batches are every concurrency either run recorded at the shape, in
// order; a side's reading at a batch is its first OK record there, the ranking reading the last (Codex #4); a reading that
// is none or not finite is a gap; a batch with a gap on both sides is left out. Where the two runs were sent differently
// (sending.ts): on throughput the points of the kind drawn alone, and no GPU series where it has none; a multiple only at a
// batch sent alike.
export function batchBars(s: SummaryScenario, row: RankedRow, loaded: ReadonlyMap<string, LoadedRun>): BatchBars {
  const m = s.metric
  const read = m.perBatch
  if (!read) throw new Error(`${m.id} has no per-batch reading`)
  const at = (run: RunSummary) => pointsAt(loaded.get(run.id)?.points ?? [], s.shape as string)
  const cell = (points: readonly Point[], run: RunSummary, conc: number): number | null => {
    const p = points.find((q) => q.ok && q.conc === conc)
    const v = p ? read.value(p, run) : null
    return v === null || !Number.isFinite(v) ? null : v
  }
  const { mix } = row
  const alone = mix !== undefined && m.higher
  const drawn = (run: RunSummary) => at(run).filter((p) => !alone || mix.draws(run, p))
  const rp = drawn(row.rngd.run)
  const gp = drawn(row.gpu.run)
  const concs = [...new Set([...rp, ...gp].map((p) => p.conc))].sort((a, b) => Number(a) - Number(b)) as number[]
  const groups = concs
    .map((conc) => ({ conc, rngd: cell(rp, row.rngd.run, conc), gpu: cell(gp, row.gpu.run, conc) }))
    .filter((g) => g.rngd !== null || g.gpu !== null)
    .map((g): BatchGroup => {
      const ratio = (!mix || mix.like(g.conc)) && g.rngd !== null && g.gpu !== null && g.rngd > 0 && g.gpu > 0 ? (m.higher ? g.rngd / g.gpu : g.gpu / g.rngd) : null
      const multiple = ratio === null ? undefined : comparisonMultipleText(ratio, m.higher)
      return { conc: g.conc, label: `b${g.conc}${multiple ? ` · ${multiple}` : ''}`, rngd: g.rngd, gpu: g.gpu, ratio, multiple }
    })
  return {
    heading: { model: row.model, comparison: row.comparison },
    groups,
    series: [
      { id: 'rngd', name: seriesName(row.rngd.run, row.rngd.n), brand: true, points: groups.map((g) => [g.label, g.rngd] as const) },
      ...(alone && !mix.gpuDrawn ? [] : [{ id: 'gpu', name: seriesName(row.gpu.run, row.gpu.n), points: groups.map((g) => [g.label, g.gpu] as const) }]),
    ],
    keepLegend: true,
    runs: { rngd: row.rngd.run.id, gpu: row.gpu.run.id },
    valueTitle: read.label,
    categoryTitle: 'Batch (concurrency)',
    empty: groups.length ? undefined : 'No measured batches.',
  }
}
