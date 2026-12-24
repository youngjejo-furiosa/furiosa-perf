// RNGD vs GPU's panel words (slice 5, plan task 5; D96 to D98, D101): the title, the caption, the lines of "How this is
// calculated", the two-colour key and the empty lines, the old texts word for word (summary.js:130-144,
// common.js:419-438) with the shared hardware names (D87) and the listed changes (D100 (3), (7), (8)). Pure.
import { parseShape } from '../../data/shapes'
import { family, hardwareLabel, isRtxPro6000, platformLabel } from '../platforms'
import { taskName } from '../scenario'
import { PER_USER } from '../slo'
import { FAMILY_NAME } from '../server-power'
import { holdsServer } from '../rack'
import { sideCount, type Ranking, type RankedRow, type RowNote } from './rank'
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
  /** Why nothing is listed: no RNGD results, or no (featured) model with a result on both sides (`lacking`); none where
   *  the search finds nothing, which the line under it says. */
  empty: string | undefined
  /** Users per rack, where the rack is too small for a side's server: which side, with the figures. Its rows read 0 and
   *  no model has a multiple. */
  noFit: string | undefined
}

// Another shape of the task may have some, so the shape is named (the old page said "for this task").
const NO_RESULTS = 'No RNGD results for this task and shape.'

// What no model has (Codex's review of layout task 3, #6): a result on both sides. RNGD can have every run of the
// selection, and the cause can be the count, the versions or the SLO, so the line names the two sides, the count where
// one is set for both, and the SLO where the metric reads at it. The old page blamed RNGD's points in every case.
function lacking(s: SummaryScenario, who: 'model' | 'featured model'): string {
  if (s.gpuHardware === undefined) return 'No GPU has results for this task and shape.'
  const at = [...(typeof s.dev.applied === 'number' ? [`×${s.dev.applied}`] : []), ...(s.metric.uses.slo ? [`${s.slo} ${PER_USER}`] : [])]
  return `With these settings, no ${who} has a result for both RNGD and ${hardwareLabel(s.gpuHardware)}${at.length ? ` at ${at.join(' and ')}` : ''}.`
}

// The old hover hints of a row's notes (summary.js:123-124), said once in the method note so nothing depends on hover.
const HINTS: Readonly<Record<RowNote['kind'], string>> = {
  nearest: "the GPU was not measured at RNGD's device count",
  older: 'not measured on the newest version',
}

// The server power named in the caption, for a metric that divides by it (summary.js:132): RNGD's, then the GPU's where
// it has one, by its own name, as the power panel says it (Codex on layout task 4, L2; D98 named its power family). A ":"
// parts each name from its figure, since a name can end in a number (L7).
function servers(s: SummaryScenario): string {
  if (!s.metric.uses.serverPower) return ''
  const gpu = s.gpuHardware
  const kw = gpu === undefined ? undefined : s.power(gpu)
  return ` 8-card server power, RNGD: ${s.power('RNGD')} kW${kw === undefined ? '' : `, ${hardwareLabel(gpu as string)}: ${kw} kW`}.`
}

// A side whose server draws more than the rack has: 0 users on every row, whatever was measured, and no multiple (Codex on
// layout task 5). A GPU with no server power figure has no users per rack at all, so it isn't said not to fit.
function noFit(s: SummaryScenario): string | undefined {
  if (!s.metric.uses.rack || s.noResults) return undefined
  const sides = ['RNGD', ...(s.gpuHardware === undefined ? [] : [s.gpuHardware])].flatMap((hw) => {
    const kw = s.power(hw)
    return kw === undefined ? [] : [{ name: hardwareLabel(hw), kw, fits: holdsServer(s.rackKw, kw) }]
  })
  const out = sides.filter((x) => !x.fits)
  const [one, two] = out
  if (!one) return undefined
  if (two) return `No server fits in the rack: an 8-card ${one.name} server draws ${one.kw} kW, an 8-card ${two.name} server ${two.kw} kW, and the rack has ${s.rackKw} kW.`
  return `No ${one.name} server fits in the rack: an 8-card server draws ${one.kw} kW and the rack has ${s.rackKw} kW.`
}

// An RTX card that is not the RTX PRO 6000 has no server power figure of its own and takes that card's, unless one was
// typed or came with the link, the same figure included: the method says whose it is, since the caption gives it beside the card's name (Codex on layout task 4, L2).
function borrowed(s: SummaryScenario): string[] {
  const gpu = s.gpuHardware
  if (!s.metric.uses.serverPower || gpu === undefined || family(gpu) !== 'rtx' || isRtxPro6000(gpu) || s.gpuPowerGiven) return []
  return [`${hardwareLabel(gpu)} has no server power figure of its own, so it takes the one of ${FAMILY_NAME.rtx}.`]
}

// The scenario in a sentence, with no label beside it to say what the numbers are: "Text, 1024 input and 1024 output
// tokens.", "Image + text, 768 input and 1024 output tokens, with a 512×512 image.", "Embedding, 512 input tokens, 16 texts
// per request.", "Rerank, 256 input tokens, 10 documents per query." (layout plan, task 4).
export function scenarioSentence(task: string, shape: string): string {
  const x = parseShape(shape)
  const input = `${taskName(task)}, ${x.isl} input`
  if (x.batch) return `${input} tokens, ${task === 'rerank' ? `${x.batch} documents per query` : `${x.batch} ${x.batch === 1 ? 'text' : 'texts'} per request`}.`
  return `${input} and ${x.osl} output tokens${x.img ? `, with a ${x.img.replace(/^(\d+)x(\d+)$/, '$1×$2')} image` : ''}.`
}

// How the counts were chosen (summary.js:133-134), with the SLO that chose them where one did.
function devices(s: SummaryScenario): string {
  const dev = s.dev.applied
  if (dev === 'match') return " Both sides at RNGD's device count (the GPU at its nearest measured count where it lacks it, marked)."
  if (dev === 'best') {
    const by = `best device count by TPS per kW at ${s.slo} ${PER_USER}`
    // A side with no server power can't be scored, so its smallest measured count is taken (state.ts, the old page's rule;
    // Codex on layout task 4, L5). RNGD always has one.
    if (s.gpuHardware !== undefined && s.power(s.gpuHardware) === undefined) return ` RNGD at its ${by}; ${hardwareLabel(s.gpuHardware)} at its smallest measured count, since it has no server power figure. The same for every metric.`
    return ` Each side at its ${by}, the same for every metric.`
  }
  return ` ×${dev} on both sides.`
}

// One sentence per hint the rows shown carry, the count note first: the notes' texts in quotes, then the hint.
function hintLines(rows: readonly RankedRow[]): string[] {
  return (['nearest', 'older'] as const).flatMap((kind) => {
    const texts = [...new Set(rows.flatMap((r) => r.notes.filter((n) => n.kind === kind).map((n) => n.text)))]
    return texts.length ? [`${texts.map((t) => `“${t}”`).join(', ')} after a name: ${HINTS[kind]}.`] : []
  })
}

// The lines over the scenario sentence under a picked model's chart: the count the GPU lacks under "Same as RNGD", and why
// the model has no multiple, where it has none and `sent`, the sentence on two runs sent differently, doesn't say so. The
// ranked rows say the first beside the name (rank.ts rowNotes), and draw a dash for the second.
export function chartNotes(s: SummaryScenario, row: RankedRow, sent: string | undefined): { missing: string | undefined; none: string | undefined } {
  // Throughput leaves the GPU's bars out where the two were sent differently (batches.ts).
  const alone = s.metric.higher && row.mix?.gpuDrawn === false
  const lacks = s.dev.applied === 'match' && row.gpu.n !== row.rngd.n ? `${hardwareLabel(row.gpu.run.hw)} has no ×${row.rngd.n} run for this model with these settings` : undefined
  const missing = lacks && `${lacks}${alone ? '' : `; ${sideCount(row.gpu)} is shown`}.`
  const told = sent !== undefined && (alone || / no multiple\b/.test(sent))
  if (row.ratio !== null || told) return { missing, none: undefined }
  return { missing, none: `No batch has a value above zero on both sides${row.mix ? ' that were sent the same way' : ''}, so there is no multiple.` }
}

// The panel's words for the scenario and its ranking (undefined while run files load).
export function panelWords(s: SummaryScenario, ranking: Ranking | undefined): PanelWords {
  const m = s.metric
  const { title, how } = m.words(s.slo, s.rackKw)
  const pooling = s.task === 'embedding' || s.task === 'rerank'
  const captionAt = (shape: string, higher: boolean) =>
    `${scenarioSentence(s.task ?? '', shape)}${servers(s)}${devices(s)}` +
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
    method: [how + rankedAt + bound, ...borrowed(s), ...hints],
    key: [s.rngd === undefined ? '' : platformLabel(s.rngd), gpu],
    empty: s.noResults ? NO_RESULTS : ranking?.list.empty === 'none-ranked' ? lacking(s, 'model') : ranking?.list.empty === 'no-featured' ? lacking(s, 'featured model') : undefined,
    noFit: noFit(s),
  }
}
