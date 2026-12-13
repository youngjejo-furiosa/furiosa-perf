// Image + text's own rules (slice 4, D66-D69): the image tokens a server prepended to each request, and each run's
// text-only run, drawn beside it to show what handling the image costs. Ported rule by rule from the old Explorer
// (explorer.js:267-270, :328-342, :436-441), which used one code path for both tasks. Pure: the page passes the index,
// the scenario, the runs drawn with their points, and the files it has.
import { parseShape, pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary, SiteIndex } from '../../data/types'
import { num } from '../numbers'
import { generationRuns } from '../versions'
import type { ExplorerScenario } from './state'

// The median of a list, as the old median (common.js:251-255); none for an empty list.
function median(xs: readonly number[]): number | null {
  const s = [...xs].sort((a, b) => a - b)
  if (!s.length) return null
  return s.length % 2 ? (s[(s.length - 1) / 2] as number) : ((s[s.length / 2 - 1] as number) + (s[s.length / 2] as number)) / 2
}

// The image tokens per request of a run at one shape (D67; explorer.js:267-270): over its measured batches whose
// server prompt-token counter, active time and completed count are each above zero, the median of prompt tokens per
// request less the text length, rounded. The client counts text only, so this is what the server prepended for the
// image, and what a changed image setting changes. None for a run that did not record the counter. Each value is read
// as the old arithmetic read it (D14): numeric text is its number.
export function imageTokens(points: readonly Point[]): number | null {
  const xs = points
    .filter((p) => p.ok && num(p.raw['server_prompt_tps']) > 0 && num(p.raw['active_s']) > 0 && num(p.raw['completed']) > 0)
    .map((p) => (num(p.raw['server_prompt_tps']) * num(p.raw['active_s'])) / num(p.raw['completed']) - num(p.isl))
  const m = median(xs)
  return m === null ? null : Math.round(m)
}

// Each run drawn that has a figure, by run id, on Image + text only (D67): what basis line 3 names.
export function imageTokenMap(s: Pick<ExplorerScenario, 'task'>, drawn: readonly { run: RunSummary; points: readonly Point[] }[]): Map<string, number> {
  if (s.task !== 'image-text') return new Map()
  return new Map(drawn.flatMap(({ run, points }) => {
    const v = imageTokens(points)
    return v === null ? [] : [[run.id, v] as const]
  }))
}

// The Text runs a text-only run is taken from: the default pool, no server option changed, the newest of each
// measurement (explorer.js:330 reads the old `gen`, common.js:83-85).
export function textPool(index: SiteIndex): RunSummary[] {
  return generationRuns(index).filter((r) => r.task === 'text')
}

// A run's text-only run (D68; explorer.js:330): the first Text run of the same model, hardware, count, layout, backend
// and version. The image run's changed server option is not matched, on purpose: a run with another image setting is
// compared with the same text-only server (Codex 2), so two image runs can share one Text run.
export function textRunOf(pool: readonly RunSummary[], run: RunSummary): RunSummary | undefined {
  return pool.find(
    (t) => t.task === 'text' && t.model === run.model && t.hw === run.hw && t.n === run.n && t.layout === run.layout && t.backend === run.backend && t.ver === run.ver,
  )
}

export type TextMode = 'total' | 'text'

export interface TextShape {
  // '1024/1024'; none when the Text run has no shape at the OSL.
  shape: string | undefined
  // The ISL aimed at: the text length, plus the image tokens under "Same total length".
  target: number
  // Within 10 % of the target.
  exact: boolean
}

// The Text run's shape a text-only line is drawn at (D68; explorer.js:335-340): the same OSL, no image, and the ISL
// nearest the target, the first listed on a tie. Under "Same total length" the target is the text length plus the
// image tokens; under "Same text length", or with no image tokens (no counter), it is the text length. Exact when the
// ISL is within 10 % of the target.
export function textShapeOf(textRun: RunSummary, imageShape: string, mode: TextMode, tokens: number | null): TextShape {
  const { isl, osl } = parseShape(imageShape)
  const target = mode === 'total' && tokens !== null ? isl + tokens : isl
  const candidates = (textRun.shapes ?? []).map(parseShape).filter((q) => q.osl === osl && !q.img)
  const best = [...candidates].sort((a, b) => Math.abs(a.isl - target) - Math.abs(b.isl - target))[0]
  if (!best) return { shape: undefined, target, exact: false }
  return { shape: `${best.isl}/${best.osl}`, target, exact: Math.abs(best.isl - target) <= target * 0.1 }
}

// The Text files the runs given need for their text-only lines, once each, in run order (D29): known from the index
// alone, so the page can ask for them with the runs drawn. None with "Hide" or on any task but Image + text.
export function textOnlyToLoad(index: SiteIndex, s: Pick<ExplorerScenario, 'overlay'>, runs: readonly RunSummary[]): string[] {
  if (s.overlay === 'off') return []
  const pool = textPool(index)
  return [...new Set(runs.flatMap((r) => textRunOf(pool, r)?.id ?? []))]
}

export interface TextOnly {
  // The chart's ID for the line: keyed by the image run it belongs to (Codex 2), since two image runs can share one
  // Text run and the kit refuses two series of one ID.
  id: string
  // The Image + text run it belongs to, and its Text run.
  of: RunSummary
  run: RunSummary
  shape: string | undefined
  target: number
  exact: boolean
  // The image run's image tokens; none with no counter.
  imageTokens: number | null
  // The Text run's points at the shape.
  points: Point[]
  // "text only 1024/1024 ≈ 768 text + 280 image" ("text only 1024/1024" under "Same text length" or with no counter):
  // what the old legend wrote under the run (explorer.js:341, :433); the line's name adds it to its run's name.
  name: string
}

export const textOnlyId = (of: RunSummary): string => `text-only:${of.id}`

// The text-only lines of the runs drawn (D68, D69; explorer.js:328-342), in drawn order: one for each run that has a
// Text run with points at the shape found, once that Text run's file is in. None with "Hide" or on Text.
export function textOnlyRuns(
  index: SiteIndex,
  s: Pick<ExplorerScenario, 'overlay' | 'shape'>,
  drawn: readonly { run: RunSummary; points: readonly Point[] }[],
  loaded: ReadonlyMap<string, LoadedRun>,
): TextOnly[] {
  if (s.overlay === 'off' || s.shape === undefined) return []
  const mode: TextMode = s.overlay
  const { isl } = parseShape(s.shape)
  const pool = textPool(index)
  return drawn.flatMap(({ run: of, points }): TextOnly[] => {
    const run = textRunOf(pool, of)
    const file = run && loaded.get(run.id)
    if (!run || !file) return []
    const tokens = imageTokens(points)
    const { shape, target, exact } = textShapeOf(run, s.shape as string, mode, tokens)
    const at = shape === undefined ? [] : pointsAt(file.points, shape)
    if (!at.length) return []
    const name = `text only ${shape}${mode === 'total' && tokens !== null ? ` ≈ ${isl} text + ${tokens} image` : ''}`
    return [{ id: textOnlyId(of), of, run, shape, target, exact, imageTokens: tokens, points: at, name }]
  })
}

// What the old page said when it had none to draw, reworded from "overlay" (D69).
export const NO_TEXT_ONLY = 'No text-only run of these servers to draw.'

// The line under the chart about the text-only lines (D69; explorer.js:436-441), the old sentences reworded from
// "Dotted" to what is drawn (the kit has no dash for a line: K2): what they are; under "Same total length" the
// nearest shapes that stand in for a length, and that a run with no prompt-token counter falls back to the same text
// length; under "Same text length" the nearest shapes that stand in for the text length. A run with no counter is
// named only by the sentence that it falls back, not also as a nearest shape for its text length (portal-orch's call,
// task 1). None with "Hide", on Text, or while no run is drawn.
export function textOnlyNote(lines: readonly TextOnly[], s: Pick<ExplorerScenario, 'overlay' | 'shape'>, drawnRuns: number): string | undefined {
  if (s.overlay === 'off' || s.shape === undefined || drawnRuns === 0) return undefined
  if (!lines.length) return NO_TEXT_ONLY
  const { isl, osl } = parseShape(s.shape)
  if (s.overlay === 'total') {
    const out = [
      "Paler lines: the same server serving text only at the same total input length, text + image tokens (image tokens = the server's prompt tokens per request − the text ISL).",
    ]
    const nearest = lines.filter((t) => !t.exact && t.imageTokens !== null)
    if (nearest.length) {
      out.push(`Where the text preset has no row at that length, the nearest one is drawn: ${nearest.map((t) => `${t.shape} for ${t.target}`).join(', ')}.`)
    }
    if (lines.some((t) => t.imageTokens === null)) out.push('A run without the server prompt-token counter falls back to the same text length.')
    return out.join(' ')
  }
  const out = [`Paler lines: the same server serving the same text (${isl}/${osl}) without the image.`]
  if (lines.some((t) => parseShape(t.shape ?? '').isl !== isl)) {
    out.push(`The text preset has no ${isl}/${osl} row, so the nearest is drawn: ${[...new Set(lines.map((t) => t.shape))].join(', ')}.`)
  }
  return out.join(' ')
}
