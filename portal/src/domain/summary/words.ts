// RNGD vs GPU's panel words (slice 5, plan task 5; D96 to D98, D101): the title, the caption, the lines of "How this is
// calculated", the two-colour key and the empty lines, the old texts word for word (summary.js:130-144,
// common.js:419-438) with the shared hardware names (D87) and the listed changes (D100 (3), (7), (8)). Pure.
import { shapePhrase } from '../../data/shapes'
import { family, hardwareLabel, platformLabel } from '../platforms'
import { TASKS } from '../scenario'
import { FAMILY_NAME, type PowerFamily } from '../server-power'
import type { Ranking, RankedRow, RowNote } from './rank'
import type { SummaryScenario } from './state'

export interface PanelWords {
  title: string
  caption: string
  /** Embedding and Rerank: the longest the caption gets at any shape and metric, for a page that keeps its room. */
  captionRoom?: string
  /** "How this is calculated": the old how-line, then one sentence per hover hint the rows shown need (D97). */
  method: readonly string[]
  /** The two-colour key: RNGD's platform, then the GPU compared. */
  key: readonly [string, string]
  /** "No RNGD results for this task.", "No RNGD points for this task and ISL/OSL." or, with no featured model among those
   *  ranked, NONE_FEATURED; none where the search finds nothing, which the line under it says. */
  empty: string | undefined
}

const NO_RESULTS = 'No RNGD results for this task.'
const NOTHING_RANKED = 'No RNGD points for this task and ISL/OSL.'
const NONE_FEATURED = 'No featured model was measured on both sides for this selection.'

// The old hover hints of a row's notes (summary.js:123-124), said once in the method note so nothing depends on hover.
const HINTS: Readonly<Record<RowNote['kind'], string>> = {
  nearest: "the GPU was not measured at RNGD's device count",
  older: 'not measured on the newest version',
}

// The server power named in the caption, for a metric that divides by it (summary.js:132): RNGD's, then the GPU's where
// it has one, named by its power family, or, for hardware of no known family given a power by kw_other, by its own name
// (D98, D100 (8); the old page left that out).
function servers(s: SummaryScenario): string {
  if (!s.metric.uses.serverPower) return ''
  const gpu = s.gpuHardware
  const kw = gpu === undefined ? undefined : s.power(gpu)
  const f = gpu === undefined ? undefined : family(gpu)
  const name = f === undefined ? '' : f === 'other' ? hardwareLabel(gpu as string) : FAMILY_NAME[f as PowerFamily]
  return ` 8-card server power: RNGD ${s.power('RNGD')} kW${kw === undefined ? '' : `, ${name} ${kw} kW`}.`
}

// How the counts were chosen (summary.js:133-134).
function devices(s: SummaryScenario): string {
  const dev = s.dev.applied
  if (dev === 'match') return " Both sides at RNGD's device count (the GPU at its nearest measured count where it lacks it, marked)."
  if (dev === 'best') return ' Each side at its best device count by TPS per kW at the SLO, the same for every metric.'
  return ` ×${dev} on both sides.`
}

// One sentence per hint the rows shown carry, the count note first: the notes' texts in quotes, then the hint.
function hintLines(rows: readonly RankedRow[]): string[] {
  return (['nearest', 'older'] as const).flatMap((kind) => {
    const texts = [...new Set(rows.flatMap((r) => r.notes.filter((n) => n.kind === kind).map((n) => n.text)))]
    return texts.length ? [`${texts.map((t) => `“${t}”`).join(', ')} after a name: ${HINTS[kind]}.`] : []
  })
}

// The panel's words for the scenario and its ranking (undefined while run files load).
export function panelWords(s: SummaryScenario, ranking: Ranking | undefined): PanelWords {
  const m = s.metric
  const { title, how } = m.words(s.slo, s.rackKw)
  const pooling = s.task === 'embedding' || s.task === 'rerank'
  const taskLabel = TASKS.find((t) => t.id === s.task)?.label ?? ''
  const captionAt = (shape: string, higher: boolean) =>
    `${taskLabel}, ${shapePhrase(shape, s.task ?? '')}.${servers(s)}${devices(s)}` +
    (m.uses.slo ? ' ≥ = lower bound.' : '') +
    // D96: "lower is better" in the caption, where the old page had it in the per-batch chart's legend (Codex #21).
    (higher ? '' : ' Lower is better.')
  const caption = s.shape === undefined ? '' : captionAt(s.shape, m.higher)
  const captionRoom = pooling ? s.shapes.map((shape) => captionAt(shape, false)).sort((a, b) => b.length - a.length)[0] : undefined
  // How a per-batch metric is ranked, as rank.ts does it (pairRatio): the geometric mean of the per-batch multiples over
  // the batches where both sides have a value above zero, and the single value at batch 1 or the peak only where there
  // is no such batch (task 10, Codex code review 4: a batch both sides measured can still have no usable pair). The old
  // page said "Ranked at batch 1", which was wrong (slice 5 task 5's open item; portal-orch's call, done in task 6).
  // Where a pair shown was sent differently (sending.ts), its ranking uses the batches both sides draw that were sent
  // alike, and has no single value to fall back on (rank.ts).
  const mixed = ranking?.rows.some((r) => r.mix)
    ? ' For a model whose two runs were sent requests differently, only the batches drawn on both sides and recorded as sent the same way count, and with none it has no multiple.'
    : ''
  const rankedAt = m.perBatch
    ? ` Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at ${m.perBatch.read} where there is no such batch; pick a model to see every batch.${mixed}`
    : ''
  // "at or above" (Releases task 11, code review #5): a users figure that meets the SLO exactly is a bound too.
  const bound = m.uses.slo ? ` ≥: still at or above ${s.slo} tok/s per user at the largest batch measured.` : ''
  // The notes are drawn on the ranked bars only; a tile says the same in its line.
  const hints = ranking && !m.perBatch ? hintLines(ranking.rows) : []
  const gpu = s.gpu === undefined ? '—' : s.gpuHw !== undefined ? `${hardwareLabel(s.gpuHw)}, newest version per model` : platformLabel(s.gpu)
  return {
    title,
    caption,
    ...(captionRoom === undefined ? {} : { captionRoom }),
    method: [how + rankedAt + bound, ...hints],
    key: [s.rngd === undefined ? '' : platformLabel(s.rngd), gpu],
    empty: s.noResults ? NO_RESULTS : ranking?.list.empty === 'none-ranked' ? NOTHING_RANKED : ranking?.list.empty === 'no-featured' ? NONE_FEATURED : undefined,
  }
}
