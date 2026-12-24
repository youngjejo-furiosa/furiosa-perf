// The per-batch body (slice 6 D142; plan review Codex #10, #11): for a metric with no one value per run, a tile per row
// shown and the picked row's chart, one bar per release at every batch, by the old page's rules (releases.js:120-132,
// common.js:336-368, :453). Tiles follow the grid's order, which is Sort by's; each tile's figure is the Total that
// order is by. In the chart the newest release is the brand series and each older one a grey, newest first, so
// the kit's one red series is the newest (D142). Each batch's multiple is the newest release over the oldest, in its
// label until K13, and every batch is also written out as text for a chart too narrow to carry its readings. Pure.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import type { BatchChartGroup, BatchChartInput } from '../batch-chart'
import { formatNumber } from '../format'
import { comparisonMultipleText } from '../multiple'
import type { PickTile } from '../tiles'
import type { ReleaseGrid, ReleaseHead, ReleaseRow } from './grid'
import type { ReleasesScenario } from './state'

/** A tile of a model and a count: its id `model|n` is the `pick` value; `total` is the unrounded figure it shows. */
export interface ReleaseTile extends PickTile {
  total: number
}

const nameOf = (heads: readonly ReleaseHead[]) => (v: string) => heads.find((h) => h.version === v)?.short ?? v

// The line under a tile's model and the picked heading's: "RNGD ×4, releases 2.0, 3.0, 4.0" (releases.js:124), the releases
// named as the heads name them.
const releasesLine = (row: ReleaseRow, heads: readonly ReleaseHead[]) => `RNGD ×${row.n}, ${row.measured.length === 1 ? 'release' : 'releases'} ${row.measured.map(nameOf(heads)).join(', ')}`

// A tile per row shown, in the rows' order: its line the count and the releases, and its figure Total as the old
// multText writes it (D142, D149 (9); Releases task 9, F29), drawn in the shared row figure with no glyph, muted inside
// the ±2% band and in the text colour past it either way (portal-orch's Q1, 21 Dec); the address's `pick` when it is
// one of the tiles' ids, else the first (common.js:453).
export function releaseTiles(rows: readonly ReleaseRow[], heads: readonly ReleaseHead[], asked: string | undefined): { items: ReleaseTile[]; pick: string | undefined } {
  const pick = rows.some((r) => r.key === asked) ? asked : rows[0]?.key
  const items = rows.map((r) => ({
    id: r.key,
    title: r.model,
    line: releasesLine(r, heads),
    figure: { shown: r.total.text, dimmed: r.total.change === 'inside' },
    pressed: r.key === pick,
    total: r.total.k,
  }))
  return { items, pick }
}

/** A batch of the chart: each release's reading, newest first, null for none; their texts; the newest over the oldest. */
export interface ReleaseBatchGroup extends BatchChartGroup {
  values: readonly (number | null)[]
  /** Each reading as the old fmt writes it ("876", "0.074"); null for none. */
  texts: readonly (string | null)[]
  /** Oriented so above 1 is the newest better; none unless both readings are above zero. */
  ratio: number | null
  multiple: string | undefined
  /** The batch as text (Codex #10): "b8: 4.0: 160; 3.0: 230. 4.0 over 3.0: 0.70×." */
  said: string
}
export interface ReleaseBatches extends BatchChartInput {
  groups: readonly ReleaseBatchGroup[]
  /** The releases drawn, newest first, and the run each one draws (the facts blob, D148). */
  versions: readonly string[]
  runs: readonly string[]
  /** The two releases each batch's multiple compares: the newest over the oldest. */
  newest: string
  oldest: string
}

// The picked row's chart (common.js:336-368). One series per release that measured the row, newest first. The batches
// are every concurrency any of its runs recorded at the shape, in order; a release's reading at a batch is its first OK
// record there (the steps read the last, Codex #7); a reading that is none or not finite is a gap; a batch with no
// reading is left out.
export function releaseBatches(s: ReleasesScenario, row: ReleaseRow, loaded: ReadonlyMap<string, LoadedRun>, heads: readonly ReleaseHead[]): ReleaseBatches {
  const m = s.metric
  const read = m.perBatch
  if (!read) throw new Error(`${m.id} has no per-batch reading`)
  const name = nameOf(heads)
  const runOf = new Map(s.runs.map((r) => [r.id, r]))
  const versions = [...row.measured].reverse()
  const drawn = versions.map((v) => {
    const run = runOf.get(row.cells.get(v)?.run as string) as RunSummary
    return { version: v, run, points: pointsAt(loaded.get(run.id)?.points ?? [], s.shape as string) }
  })
  const cell = (points: readonly Point[], run: RunSummary, conc: number): number | null => {
    const p = points.find((q) => q.ok && q.conc === conc)
    const v = p ? read.value(p, run) : null
    return v === null || !Number.isFinite(v) ? null : v
  }
  const newest = versions[0] as string
  const oldest = versions[versions.length - 1] as string
  const concs = [...new Set(drawn.flatMap((d) => d.points.map((p) => p.conc)))].sort((a, b) => Number(a) - Number(b)) as number[]
  const groups = concs
    .map((conc) => ({ conc, values: drawn.map((d) => cell(d.points, d.run, conc)) }))
    .filter((g) => g.values.some((v) => v !== null))
    .map((g): ReleaseBatchGroup => {
      const a = g.values[0] as number | null
      const b = g.values[g.values.length - 1] as number | null
      const ratio = a !== null && b !== null && a > 0 && b > 0 ? (m.higher ? a / b : b / a) : null
      const multiple = ratio === null ? undefined : comparisonMultipleText(ratio, m.higher)
      const texts = g.values.map((v) => (v === null ? null : formatNumber(v)))
      const each = texts.map((t, i) => `${name(versions[i] as string)}: ${t ?? 'no value'}`).join('; ')
      return {
        conc: g.conc,
        label: `b${g.conc}${multiple ? ` (${multiple})` : ''}`,
        values: g.values,
        texts,
        ratio,
        multiple,
        said: `b${g.conc}: ${each}.${multiple ? ` ${name(newest)} over ${name(oldest)}: ${multiple}.` : ''}`,
      }
    })
  return {
    heading: { model: row.model, comparison: releasesLine(row, heads) },
    groups,
    series: drawn.map((d, i) => ({
      id: d.version,
      name: d.version,
      shortName: name(d.version),
      ...(i === 0 ? { brand: true } : {}),
      points: groups.map((g) => [g.label, g.values[i] ?? null] as const),
    })),
    versions,
    runs: drawn.map((d) => d.run.id),
    newest,
    oldest,
    valueTitle: read.label,
    categoryTitle: 'Batch (concurrency)',
    empty: groups.length ? undefined : 'No measured batches.',
  }
}

/** The per-batch body: the tiles, the pick and its chart. */
export interface ReleasePerBatch {
  tiles: readonly ReleaseTile[]
  pick: string
  bars: ReleaseBatches
}

// None for a metric with one value per run, or with no row shown.
export function releasePerBatch(s: ReleasesScenario, grid: ReleaseGrid, loaded: ReadonlyMap<string, LoadedRun>): ReleasePerBatch | undefined {
  if (!s.metric.perBatch) return undefined
  const { items, pick } = releaseTiles(grid.rows, grid.heads, s.pick)
  const row = grid.rows.find((r) => r.key === pick)
  if (pick === undefined || !row) return undefined
  return { tiles: items, pick, bars: releaseBatches(s, row, loaded, grid.heads) }
}
