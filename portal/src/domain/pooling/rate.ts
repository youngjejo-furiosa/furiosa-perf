// The rate a point's requests were sent at (slice 8 task 6b). A run may be held to a rate, "--request-rate 32", or send
// each request as soon as one returns; the embedding preset sets one only since 13 Nov 2026, and anyone can run without
// it. So a rate is read from what the point itself recorded, never from its concurrency, and "not recorded" is an
// answer of its own: it is never said to be a run without a rate.
import { parseShape } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import { optionValue } from '../commands'
import { shapeRecord } from '../run-method'
import { pointsOf } from './points'
import type { PoolingScenario } from './state'

// Requests per second; 'none', sent without a rate; 'unknown', not recorded.
export type RateSent = number | 'none' | 'unknown'

// One recorded value: a rate above zero, or "inf", which is the client's word for no rate; undefined for anything else.
function rateIn(v: unknown): number | 'none' | undefined {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined
  if (/^\+?inf(inity)?$/i.test(String(v).trim())) return 'none'
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

// The command's own option first; where it gives none, what the client recorded (`request_rate`, in results from before
// record.json: site.py LEGACY_PARAMS); then a command without the option was sent without a rate, the client's default.
export function rateOf(command: string | null, params: Readonly<Record<string, unknown>> | undefined): RateSent {
  const option = command === null ? undefined : optionValue(command, '--request-rate')
  return rateIn(option) ?? rateIn(params?.request_rate) ?? (command !== null && option === undefined ? 'none' : 'unknown')
}

// The run's own name for a length and request ("512/0#1"), which its commands and Run details go by; undefined where it
// has none.
export function shapeOf(run: RunSummary, at: { len: number; batch: number }): string | undefined {
  return (run.shapes || []).find((k) => {
    const s = parseShape(k)
    return s.isl === at.len && (s.batch || 1) === at.batch
  })
}

export function rateSent(run: RunSummary, loaded: LoadedRun, p: Point): RateSent {
  const shape = shapeOf(run, { len: Number(p.isl), batch: Number(p.batch) })
  if (shape === undefined) return 'unknown'
  const { commandOf, paramsOf } = shapeRecord(run, loaded, shape)
  return rateOf(commandOf(p.conc), paramsOf(p.conc))
}

// How the drawn runs were sent at the chart's length and request, by run ID, in list order. A run whose points differ is
// in more than one list; one with no point there, or whose file is on its way, in none. `mixed`: the chart puts requests
// held to a rate beside requests sent as fast as they were answered, whose RPS and Total TPS aren't like for like: mix.ts
// has what the page then draws and says. `counts`: the points to read, every one unless given.
export interface PoolRates {
  rated: string[]
  without: string[]
  unknown: string[]
  mixed: boolean
  // Every point there was sent its concurrency each second: one request per user.
  perUser: boolean
}
export function poolRates(
  s: Pick<PoolingScenario, 'drawn' | 'len' | 'batch'>,
  loaded: ReadonlyMap<string, LoadedRun>,
  counts: (p: Point, rate: RateSent) => boolean = () => true,
): PoolRates {
  const sent = s.drawn.flatMap((run) => {
    const file = loaded.get(run.id)
    return file ? pointsOf(file.points, s).flatMap((p) => {
      const rate = rateSent(run, file, p)
      return counts(p, rate) ? [{ id: run.id, conc: Number(p.conc), rate }] : []
    }) : []
  })
  const runsOf = (points: typeof sent) => [...new Set(points.map((p) => p.id))]
  const rated = runsOf(sent.filter((p) => typeof p.rate === 'number'))
  const without = runsOf(sent.filter((p) => p.rate === 'none'))
  return {
    rated,
    without,
    unknown: runsOf(sent.filter((p) => p.rate === 'unknown')),
    mixed: rated.length > 0 && without.length > 0,
    perUser: sent.length > 0 && sent.every((p) => p.rate === p.conc),
  }
}
