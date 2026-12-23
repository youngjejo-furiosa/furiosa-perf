// The words of Embedding and Rerank's column and chart head (slice 8, D153, D158). Lengths are whole numbers, "8192"
// (the designer, 22 Dec; the old view wrote "8K"); a request in the old words (shapes.ts requestWords). Every new
// string keeps the "·" rule (reports/separator-audit.md): a comma between facts about one thing.
import type { LoadedRun } from '../../data/types'
import { requestWords } from '../../data/shapes'
import { AXES } from '../metrics'
import { dayList, measuredDay } from '../explorer/basis'
import { colourNote, nameList, nameParts, runName } from '../explorer/series'
import { taskName } from '../scenario'
import { POOL_SEPARATOR } from '../separator'
import { overlapNote, overlapRoom, poolLines, type PoolChart, type PoolLine } from './chart'
import { FAILED_LEFT_OFF } from './kit-stand-ins'
import type { PoolMetricId } from './points'
import { everUndrawn, mixRoom, mixSentence, poolMix, undrawnRuns } from './mix'
import type { PoolRates } from './rate'
import type { PoolingScenario } from './state'

export function lengthWords(len: number): string {
  return String(len)
}
// The Input length select's option: "8192", with no unit, as Text's Shape writes "1024 / 1024": so the select is narrow
// enough to sit beside Request with neither cutting its words, and its label stays on one line ("Input length · tokens"
// wrapped in the 6rem column and moved everything under it; measured, reports/slice-8-task-2.md).
export const lengthOption = (len: number): string => lengthWords(len)
export const LENGTH_LABEL = 'Input length'
// The Request select's option: "1 text / request", "16 texts / request", "10 documents / query".
export const requestOption = (task: string, batch: number): string => requestWords(task, batch)

// The chart card's head (D158): the metric's name, then "bge-m3, Embedding, ISL 512, 1 text / request".
export function poolHead(s: PoolingScenario): { title: string; line: string } {
  const parts = [
    s.model,
    taskName(s.task),
    s.len === undefined ? undefined : `ISL ${lengthWords(s.len)}`,
    s.batch === undefined ? undefined : requestOption(s.task, s.batch),
  ].filter((x): x is string => x !== undefined)
  return { title: s.metric.label, line: parts.join(', ') }
}

// "How this is calculated" (D158): the old page's three notes, one line each (embed.js:33-47, 148-152): what the axis is,
// what the metric is, what a request is. The old page said on every Embedding chart that requests are sent at a rate, one per
// user each second. Here that is said only of queries (Embedding at one text per request) where every run with points in
// the chart was sent at a rate (rate.ts), and "per user" only where each rate is the concurrency. Where none
// of them was, it says what the other requests say. `rates` is of the points drawn (mix.ts drawnRates), so on throughput a
// chart that mixes the two describes the kind it draws. One that draws both, or has a run whose rate isn't recorded, says
// neither: each sentence would be untrue of some run in it. Batches and Rerank say the next request follows at once, but
// not where any run of the chart is recorded as sent at a rate.
export function poolMethod(s: PoolingScenario, rates: PoolRates): string[] {
  const { task, batch, len, metric } = s
  if (batch === undefined || len === undefined) return []
  const queries = task === 'embedding' && batch === 1
  const recorded = rates.unknown.length === 0
  const rated = queries && recorded && rates.rated.length > 0 && !rates.mixed
  const wait = queries ? ', any wait in the server included' : ''
  const request = task === 'rerank' ? 'one query with its documents' : queries ? 'one text' : `a batch of ${batch} texts`
  const what: Readonly<Record<PoolMetricId, string>> = {
    tok:
      task === 'rerank'
        ? 'input tokens scored per second. The server reports no token count for Rerank, so this is pairs per second × input length.'
        : 'input tokens embedded per second. There are no output tokens.',
    seq: 'pairs of a query and a document scored per second.',
    reqps: `requests completed per second. A request is ${request}.`,
    e2el50: `the median time from sending a request to its full response${wait}.`,
    e2el99: `the 99th percentile time from sending a request to its full response${wait}.`,
    duration: `how long the point ran.${rated ? ' Requests are sent at a set rate, so a server that falls behind takes longer.' : ''}`,
  }
  const length = lengthWords(len)
  const next = ' The next request is sent as soon as one returns.'
  // Batches and Rerank: untrue of a run recorded as sent at a rate, so left out where the chart has one.
  const follows = rates.rated.length ? '' : next
  return [
    `Concurrency: requests in flight at once.${rated && rates.perUser ? ' It is also the RPS sent: each user sends one request per second.' : ''}`,
    `${metric.label}: ${what[metric.id]}`,
    task === 'rerank'
      ? `Each request is one query with ${batch} documents, each pair ${length} tokens long.${follows}`
      : queries
        ? `Each request is one text of ${length} tokens.${rated ? ' When a server cannot keep up, the RPS achieved falls below the RPS sent, and the run takes longer.' : recorded && rates.without.length && !rates.mixed ? next : ''}`
        : `Each request is ${batch} texts of ${length} tokens, as when indexing documents.${follows}`,
  ]
}

// Each run drawn, by the shared run name with its backend and version, and what else tells two runs apart (series.ts):
// the caption's names, and the grid's Run select's.
export function poolRunNames(s: Pick<PoolingScenario, 'drawn'>): string[] {
  const parts = nameParts(s.drawn, ['version', 'backend'])
  return s.drawn.map((r, i) => runName(r, parts[i] as (typeof parts)[number], 'run', POOL_SEPARATOR))
}

// The caption under the chart (D158): the runs drawn, each a part of its own (task 5 makes them links); that failed
// points are left off; how the runs were sent, on a chart that mixes the two (mix.ts); the runs' dates and the data's; then,
// where they apply, the shared-colour and the overlap sentence. Where another metric, request or input length has a mix,
// `sentRoom`, `runsRoom` and `colourRoom` are the longest each line gets, whose place is kept, so choosing one moves
// nothing; `sentRoomHere` the longest another metric alone brings, for a narrow page. `room`: the longest overlap
// sentence another metric, request or input length brings, whose place is kept (chart.ts overlapRoom); `roomHere`: the
// longest another metric alone brings, for a narrow page.
export interface PoolCaption {
  runs: { id: string; text: string }[]
  failed: string
  runsRoom: string | undefined
  sent: string | undefined
  sentRoom: string | undefined
  sentRoomHere: string | undefined
  dates: string
  colour: string | undefined
  colourRoom: string | undefined
  overlap: string | undefined
  room: string | undefined
  roomHere: string | undefined
}
export function poolCaption(s: PoolingScenario, lines: readonly PoolLine[], loaded: ReadonlyMap<string, LoadedRun>, generated: string): PoolCaption {
  const names = poolRunNames(s)
  const mix = poolMix(s, loaded)
  const undrawn = undrawnRuns(s, mix)
  const leaves = everUndrawn(s, loaded).size > 0
  // Every run's line, as latency draws them: what the colour sentence is of where none is left out.
  const every = s.metrics.find((m) => !m.higher)
  return {
    runs: s.drawn.map((r, i) => ({ id: r.id, text: names[i] as string })).filter((r) => !undrawn.has(r.id)),
    failed: FAILED_LEFT_OFF,
    runsRoom: leaves ? `${names.join('; ')}. ${FAILED_LEFT_OFF}` : undefined,
    sent: mix && mixSentence(s, mix, s.metric.higher),
    sentRoom: mixRoom(s, loaded),
    sentRoomHere: mixRoom(s, loaded, true),
    dates: poolDates(s.drawn.map((r, i) => ({ date: r.date, name: names[i] as string })), generated),
    colour: colourNote(lines, 'no-batches', POOL_SEPARATOR),
    colourRoom: leaves && every ? colourNote(poolLines(s, loaded, every), 'no-batches', POOL_SEPARATOR) : undefined,
    overlap: overlapNote(lines),
    room: overlapRoom(s, loaded),
    roomHere: overlapRoom(s, loaded, true),
  }
}

// "Runs measured 3 Nov and 10 Nov 2026. Data as of 14 Dec 2026.", a run with no date named: the caption's, and the CSV's
// for its one run (export.ts).
export function poolDates(runs: readonly { date: string | null | undefined; name: string }[], generated: string): string {
  const days = runs.map((r) => measuredDay(r.date))
  const dated = days.filter((d) => d !== undefined)
  const undated = runs.filter((_, i) => days[i] === undefined).map((r) => r.name)
  const asOf = measuredDay(generated)
  return [
    dated.length ? `${dated.length > 1 ? 'Runs' : 'Run'} measured ${dayList(dated)}.` : undefined,
    undated.length ? `No date recorded for ${nameList(undated, 'or')}.` : undefined,
    asOf ? `Data as of ${dayList([asOf])}.` : undefined,
  ]
    .filter((x) => x !== undefined)
    .join(' ')
}

// The chart's name for a screen reader, in the kit's own words for it, but for two things: the lines' names, which hold
// commas, are told apart by ";" (the kit joins them with commas), and the limit, which the kit doesn't know of
// (limit-line.ts), is said last, once.
export function poolChartName(s: PoolingScenario, lines: readonly PoolLine[], c: PoolChart): string {
  const head = `${s.metric.label} by ${AXES.conc.axisTitle}.`
  if (c.empty !== undefined) return `${head} ${c.empty}`
  const concs = lines.flatMap((l) => l.points.map((p) => p[0]))
  return [
    head,
    `Lines: ${lines.map((l) => l.name).join('; ')}.`,
    `Points are ${AXES.conc.axisTitle} b${Math.min(...concs)} to b${Math.max(...concs)}.`,
    ...(c.limit ? [`${c.limit.name}.`] : []),
  ].join(' ')
}
