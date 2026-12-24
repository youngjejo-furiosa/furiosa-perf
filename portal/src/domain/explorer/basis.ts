// The three basis lines of Explorer's chart (D25, plan task 8): what is shown; the runs compared and the multiple,
// or why there is none; when the runs were measured, how old the data is, and the server power the metric divides by.
// One pure function writes them as parts, so the screen can draw the run names as links and the multiple in its own
// colour, and basisText() joins the same parts into three plain strings for every export (slice 4; answers to the
// kit, K3). Layout B2 (L10-L12): every export keeps the three lines; the screen draws line 1 under the chart's title
// (the Y metric) and, under the chart, a caption written here from the same parts: what was compared, then line 3.
import type { RunSummary } from '../../data/types'
import type { CustomY, ParameterRow } from '../custom-y'
import { shapeLabel, shapePhrase } from '../../data/shapes'
import { metricLabel, metricPhrase, type MetricContext, type MetricDef } from '../metrics'
import { backendLabel, family } from '../platforms'
import { FAMILY_NAME } from '../server-power'
import { TASKS, type TaskId } from '../scenario'
import { ITEM_SEPARATOR } from '../separator'
import { multipleText, PER_USER, type Multiple } from '../slo'
import { changeText, type Change, type ReleaseChanges } from './releases'
import { closed, distinctNames, hardwareLabel, nameList, nameParts, NAME_SEPARATOR, runName, runShortName, variantShort, type NamePart } from './series'

// What the view compares (D33): one kind per view, "vs RTX PRO 6000" (task 3), Across releases (task 4) and Pick runs…
// (task 6).
export type BasisCompare =
  | {
      view: 'vs'
      // The multiple at the SLO (slo.ts multipleAtSlo); undefined while the run files are on their way.
      multiple: Multiple | undefined
      // Hardware the view compares with that has no run for this model and shape, by name ('RTX PRO 6000').
      absent: readonly string[]
      // A run drawn in place of a count picked by hand that is not measured: run id to the count asked (13 Dec).
      asked?: Readonly<Record<string, number>>
    }
  | {
      view: 'releases'
      // The RNGD count drawn (shown.ts ShownRuns.releases); undefined with no RNGD run.
      count: number | undefined
      // The two change figures (shown.ts shownChanges); undefined while a release's file is on its way.
      changes: ReleaseChanges | undefined
      // The task's releases with no run at the count for this model and shape, newest first (question 4).
      missing: readonly string[]
      // 'RNGD' when the model has no RNGD run here, as "vs" says it; empty while Best per side waits for its scores.
      absent: readonly string[]
    }
  | {
      view: 'runs'
      // The first ticked RNGD run in list order, and the reference (run-list.ts, D42); both among the runs drawn.
      lead: RunSummary | undefined
      against: RunSummary | undefined
      // The lead against the reference at the SLO; undefined while the run files are on their way.
      multiple: Multiple | undefined
    }

export interface BasisInput {
  model: string | undefined
  task: TaskId | undefined
  shape: string | undefined
  y: MetricDef
  slo: number
  // The runs drawn, in chart order, the lead first (the resolver's ShownRuns.runs).
  runs: readonly RunSummary[]
  compare: BasisCompare
  // data/index.json's `generated` stamp.
  generated: string
  ctx: MetricContext
  // With the rack chart on (D70): the rack power its figures are read at.
  rack?: { rackKw: number }
  // For a file that carries the Batches table (the CSV, D74): the table's metric, so line 3 names the server power it
  // divides by even when Y does not (portal-orch, 14 Dec: a file forwarded with no message still says what it rests
  // on). The screen and the picture leave it out: they show no table.
  table?: MetricDef
  // While Y is custom (D64, D70): the formula and the parameter rows of the runs drawn (custom-y.ts parameterRows).
  custom?: { custom: CustomY; rows: readonly ParameterRow[] }
  // Image + text (D67, D70; question 9): the image tokens per request of the runs drawn that recorded the server's
  // prompt-token counter, by run id (image-text.ts imageTokenMap).
  imageTokens?: ReadonlyMap<string, number>
  // The chart shows the multiple's number (series.ts figureOnChart; B2 L11, the plan's Codex review #6): the caption
  // then leaves the figure to the chart. Whether the arrow is drawn does not decide it: the kit leaves a short arrow out
  // and keeps its number. Left out, the caption keeps every figure. Never read by the three lines.
  figureOnChart?: boolean
}

export type BasisPart =
  | { kind: 'text'; text: string }
  // A run's name and version: a link to how it was measured on the screen (the run drawer from slice 3).
  | { kind: 'run'; runId: string; text: string }
  // "2.0×", with its unrounded value (decision 2: one decimal, as the arrow).
  | { kind: 'multiple'; text: string; value: number }

// Line 1's items, in order: the model, the task and the shape. Whatever keeps an item whole reads them from here, never by
// splitting the line, since an item can hold a comma of its own ("ISL 512, 1 text / request").
export interface ShownLine {
  readonly items: readonly string[]
}

export interface Basis {
  shown: ShownLine
  // What every export repeats.
  lines: readonly [readonly BasisPart[], readonly BasisPart[], readonly BasisPart[]]
  // The caption under the chart on the screen (B2 L11): what was compared (line 2's runs and sentences, the figure
  // only where the chart shows none), then the facts (line 3 as written).
  caption: readonly [compared: readonly BasisPart[], facts: readonly BasisPart[]]
  // "How this is calculated" in the chart's head (feedback round 1 task 6, F14): methodLines. On the screen only; no
  // export carries it.
  method: readonly string[]
}

// Line 2 and the caption's first line, written from the same parts.
interface Compared {
  line: BasisPart[]
  caption: BasisPart[]
}
const same = (parts: BasisPart[]): Compared => ({ line: parts, caption: parts })

// Per 8-card server (D56): said whenever the scale is on, whether or not the counts differ, in place of the sentence
// that totals at different counts are as measured.
export const SCALED_SENTENCE = 'Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).'

// How the rack figures are worked out, sentence by sentence (slice 4 task 5's wording): the rack column's note
// (rack.ts), and Explorer's method note while the rack chart is on (feedback round 1 task 6, F14).
export function rackNote(slo: number): string[] {
  return [
    'Servers per rack: rack power ÷ 8-card server power, rounded down to whole servers.',
    `Users per server: the most concurrent users still at or above ${slo} ${PER_USER}, read between measured batches, × 8 ÷ devices measured.`,
    '≥: the largest batch completed still met the SLO, so the figure is a lower bound.',
  ]
}

// The sentence on how the totals read: scaled to an 8-card server, or, at different device counts on a total, as
// measured; none otherwise.
function scaleSentence(i: BasisInput): string | undefined {
  if (i.ctx.scale === '8card' && i.y.dependsOn.deviceCount) return SCALED_SENTENCE
  if (i.y.dependsOn.deviceCount && new Set(i.runs.map((r) => r.n)).size > 1) {
    return `Device counts differ; ${metricLabel(i.y, i.ctx)} is as measured, not scaled to one count.`
  }
  return undefined
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

export interface Day {
  day: number
  month: (typeof MONTHS)[number]
  year: number
}

// The UTC day of a stamp as the index writes it ('2026-11-03T03:00:00+00:00'). A stamp with no offset is read as UTC,
// as Run details reads it (run-method.ts runLine); a date alone is that day. Anything else: no day.
export function measuredDay(stamp: string | null | undefined): Day | undefined {
  if (!stamp) return undefined
  const s = /^\d{4}-\d{2}-\d{2}$/.test(stamp) ? `${stamp}T00:00:00Z` : /T[^Z+-]*$/.test(stamp) ? `${stamp}Z` : stamp
  const t = Date.parse(s)
  if (!/^\d{4}-\d{2}-\d{2}/.test(stamp) || Number.isNaN(t)) return undefined
  const d = new Date(t)
  return { day: d.getUTCDate(), month: MONTHS[d.getUTCMonth()] as Day['month'], year: d.getUTCFullYear() }
}

// 'a', 'a and b', 'a, b and c' (or 'or').
function list(xs: readonly string[], word: 'and' | 'or'): string {
  return xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} ${word} ${xs[xs.length - 1]}`
}

// '3 Nov and 10 Nov 2026' within one year; '30 Dec 2025 and 3 Nov 2026' across years. Each day once, in run order.
// Also Embedding and Rerank's caption (pooling/words.ts).
export function dayList(days: readonly Day[]): string {
  const seen = new Map<string, Day>()
  for (const d of days) seen.set(`${d.year}-${d.month}-${d.day}`, d)
  const unique = [...seen.values()]
  const oneYear = unique.every((d) => d.year === unique[0]?.year)
  const words = unique.map((d, i) => (oneYear && i < unique.length - 1 ? `${d.day} ${d.month}` : `${d.day} ${d.month} ${d.year}`))
  return list(words, 'and')
}

const text = (t: string): BasisPart => ({ kind: 'text', text: t })

// Line 1: "gemma-4-31B-it-FP8-block, Text, 1024/1024", the shape as the Shape control names it.
function shown(i: BasisInput): ShownLine {
  const task = TASKS.find((t) => t.id === i.task)?.label
  const shape = i.shape === undefined || i.task === undefined ? undefined : shapeLabel(i.shape, i.task)
  return { items: [i.model, task, shape].filter((x): x is string => x !== undefined && x !== '') }
}

// A run's name in a sentence: told apart from the other runs drawn (D47; Codex 15), "RNGD ×4" where it is unique.
function sentenceNames(runs: readonly RunSummary[]): (r: RunSummary) => string {
  const names = new Map(distinctNames(runs).map((n, k) => [runs[k]?.id, n]))
  return (r) => names.get(r.id) ?? runShortName(r)
}

// Line 2 of "vs RTX PRO 6000": the runs, "vs" between RNGD and the run it is compared with, then the multiple at the
// SLO in words. After it, each in a sentence of its own: why there is no multiple (the run not measured at the SLO,
// RNGD named first when neither was: explorer.js:399), a side with no run, and, once, that totals at different device
// counts are as measured. No figure and no sentence where the other run's value is not above zero (explorer.js:400)
// or the metric has no multiple (decision 3).
// The caption (B2 L11) is line 2 with the figure and its words left out where the chart shows the number.
function comparison(i: BasisInput): Compared {
  const c = i.compare
  if (c.view === 'releases') return releasesComparison(i, c)
  if (c.view === 'runs') return runsComparison(i, c)
  const named = sentenceNames(i.runs)
  const runs: BasisPart[] = []
  i.runs.forEach((r, n) => {
    if (n > 0) runs.push(text(n === 1 ? ' vs ' : NAME_SEPARATOR))
    // "RNGD ×4 (×8 not measured), furiosa-llm 2026.4.0": a swapped count is said with its run (designer, 13 Dec).
    const asked = c.asked?.[r.id]
    const swap = asked === undefined ? '' : ` (×${asked} not measured)`
    runs.push({ kind: 'run', runId: r.id, text: `${runShortName(r)}${swap}, ${backendLabel(r.backend)} ${r.ver}` })
  })
  const m = c.multiple
  const phrase = metricPhrase(i.y, i.ctx)
  const figure: BasisPart[] =
    m?.state === 'value' && i.runs.length >= 2 && phrase !== undefined
      ? [text(' → '), { kind: 'multiple', text: multipleText(m.value), value: m.value }, text(` ${phrase} at ${i.slo} ${PER_USER}`)]
      : []
  const sentences: string[] = []
  if (m?.state === 'not-measured') {
    const run = i.runs[m.side === 'rngd' ? 0 : 1]
    if (run) sentences.push(`No multiple: ${whyNone(i, run, named(run))}.`)
  }
  if (c.absent.length) sentences.push(`No ${list(c.absent, 'or')} run for this model and shape.`)
  const scale = scaleSentence(i)
  if (scale) sentences.push(scale)
  const withSentences = (parts: BasisPart[]) => (sentences.length ? [...parts, text((parts.length ? '. ' : '') + sentences.join(' '))] : parts)
  return { line: withSentences([...runs, ...figure]), caption: withSentences(i.figureOnChart ? runs : [...runs, ...figure]) }
}

type RunsCompare = Extract<BasisCompare, { view: 'runs' }>

// Why a run has no value at the SLO, after "No multiple: " (task 13, task 7's note). On a custom Y a run with no value
// was measured all the same: the formula does not read, or a parameter of the run has none. Otherwise, or when it has
// every parameter, it was not measured at the SLO.
function whyNone(i: BasisInput, run: RunSummary, name: string): string {
  return customGap(i, run, name) ?? `${closed(name)} was not measured at ${i.slo} ${PER_USER}`
}
function customGap(i: BasisInput, run: RunSummary, name: string): string | undefined {
  const c = i.custom?.custom
  if (c === undefined) return undefined
  if (c.error !== undefined) return 'the formula is not valid'
  const missing = c.params.filter((p) => c.param(p, run) === undefined)
  if (!missing.length) return undefined
  return `${closed(name)} has no value for ${missing.length > 1 ? 'parameters' : 'parameter'} ${list(missing, 'and')}`
}

// The sentences after a multiple, as "vs RTX PRO 6000" writes them: why there is none (the run not measured at the SLO,
// the lead named first when neither was), and, once, that totals at different device counts are as measured.
function multipleSentences(i: BasisInput, m: Multiple | undefined, lead: RunSummary | undefined, against: RunSummary | undefined): string[] {
  const named = sentenceNames(i.runs)
  const out: string[] = []
  if (m?.state === 'not-measured') {
    const run = m.side === 'rngd' ? lead : against
    if (run) out.push(`No multiple: ${whyNone(i, run, named(run))}.`)
  }
  const scale = scaleSentence(i)
  if (scale) out.push(scale)
  return out
}

// Line 2 of Pick runs… (the plan's wording, task 6):
// - the lead and its reference alone: as the default view's line 2, "RNGD ×4, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2,
//   vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user";
// - more runs: every run, each with its backend and version and what tells it from the others (D47), ";" between two
//   since a name holds commas, then the multiple
//   as a sentence, "RNGD ×4 against H200 ×1 → 1.6× the tokens per second per kW at 20 tok/s per user.";
// - no reference: the runs alone (question 6); nothing ticked: "No run ticked."
// Why there is no multiple, and that device counts differ, follow as in "vs RTX PRO 6000".
// The caption (B2 L11), where the chart shows the number: the lead and its reference alone as the default pair's runs;
// more runs, every run and then "The multiple on the chart compares RNGD ×4 with H200 ×1." in place of the figure. That
// sentence names the number, not the arrow: the kit leaves a short arrow out and keeps the number (Codex review #6).
function runsComparison(i: BasisInput, c: RunsCompare): Compared {
  const runs = i.runs
  if (!runs.length) return same([text('No run ticked.')])
  // Each run in full: backend, version and any changed server option, as the old legend (explorer.js:273).
  const parts = nameParts(runs, ['backend', 'version', 'variant'])
  const full = (r: RunSummary, k: number): BasisPart => ({ kind: 'run', runId: r.id, text: runName(r, parts[k] as Set<NamePart>) })
  const pair = runs.length === 2 && c.lead !== undefined && c.against !== undefined && runs[0] === c.lead && runs[1] === c.against
  const names: BasisPart[] = []
  runs.forEach((r, k) => {
    if (k > 0) names.push(text(pair ? ' vs ' : NAME_SEPARATOR))
    names.push(full(r, k))
  })
  const m = c.multiple
  const phrase = metricPhrase(i.y, i.ctx)
  const figure = m?.state === 'value' && c.lead !== undefined && c.against !== undefined && phrase !== undefined
  const sentences = multipleSentences(i, m, c.lead, c.against)
  const after = (lead: string) => (sentences.length ? [text(`${lead}${sentences.join(' ')}`)] : [])
  if (figure && m?.state === 'value') {
    const named = sentenceNames(runs)
    const multiple: BasisPart = { kind: 'multiple', text: multipleText(m.value), value: m.value }
    const at = ` ${phrase} at ${i.slo} ${PER_USER}`
    if (pair) {
      const line = [...names, text(' → '), multiple, text(at), ...after('. ')]
      return { line, caption: i.figureOnChart ? [...names, ...after('. ')] : line }
    }
    const lead = named(c.lead as RunSummary)
    const against = named(c.against as RunSummary)
    const line = [...names, text(`. ${closed(lead)} against ${closed(against)} → `), multiple, text(`${at}.`), ...after(' ')]
    return { line, caption: i.figureOnChart ? [...names, text(`. The multiple on the chart compares ${closed(lead)} with ${against}.`), ...after(' ')] : line }
  }
  return same([...names, ...after('. ')])
}

type ReleasesCompare = Extract<BasisCompare, { view: 'releases' }>

// A release as line 2 names it: its version, and its layout where the release's run has one (answer 6: a release with
// only a layout run at the count is drawn with it). A link to the run.
const release = (r: RunSummary): BasisPart => ({ kind: 'run', runId: r.id, text: r.layout ? `${r.ver} (${r.layout})` : r.ver })

// The metric's phrase after "in": "tokens per second per kW" (the plan's wording; the multiple's phrase has "the").
// A custom Y's phrase is "on “Custom”", so its figures are "in “Custom”" (D64).
const inPhrase = (phrase: string) => phrase.replace(/^(the|on) /, '')

// 'a and b', 'a, b and c': the release figures' sentences name versions with "and", as line 3 does.
const andList = (xs: readonly string[]) => list(xs, 'and')

// Line 2 of Across releases (D37, the plan's proposed wording, task 4):
// - several releases: "RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 to 2026.4.0" (two: "2026.3.0 and 2026.4.0"),
//   then "→ 1.04× from 2026.3.0, 1.21× since 2026.2.0, in tokens per second per kW at 20 tok/s per user" with the
//   figures it has (two decimals, question 2), each version a link to its run;
// - a figure missing because a release was not measured at the SLO: "No change figure: 2026.3.0 was not measured at
//   20 tok/s per user." when there is no figure at all, else "No change from 2026.3.0: it was not measured at …";
// - one release: "RNGD ×8, furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.";
// - no RNGD run: as "vs" says it. No figure and no sentence for a metric with no multiple, an older value that is not
//   above zero (explorer.js:400), or while a file is on its way.
// The caption (B2 L11): the same, its figures kept (the chart shows none here, D38), without the metric's words the
// chart's title says: "…, 1.88× since 2026.2.0, at 20 tok/s per user".
function releasesComparison(i: BasisInput, c: ReleasesCompare): Compared {
  const runs = i.runs
  const newest = runs[0]
  if (!newest) return same(c.absent.length ? [text(`No ${list(c.absent, 'or')} run for this model and shape.`)] : [])
  const count = c.count ?? newest.n
  // Per 8-card server, said at the end of the line, as "vs RTX PRO 6000" says it (D56).
  const scaled = i.ctx.scale === '8card' && i.y.dependsOn.deviceCount ? ` ${SCALED_SENTENCE}` : ''
  if (runs.length === 1) {
    return same([
      { kind: 'run', runId: newest.id, text: `${runShortName(newest)}, ${backendLabel(newest.backend)} ${newest.ver}` },
      text(`, the only release with a run at ×${count} for this model and shape.${scaled}`),
    ])
  }
  const oldest = runs[runs.length - 1] as RunSummary
  const parts: BasisPart[] = [
    text(`${hardwareLabel(newest.hw)} ×${count} across ${runs.length} ${backendLabel(newest.backend)} releases, `),
    release(oldest),
    text(runs.length === 2 ? ' and ' : ' to '),
    release(newest),
  ]
  const ch = c.changes
  const phrase = metricPhrase(i.y, i.ctx)
  if (!ch || phrase === undefined || !i.y.hasMultiple) {
    if (scaled) parts.push(text(`.${scaled}`))
    return same(parts)
  }
  const figures: { change: Change; word: string; run: RunSummary | undefined }[] = [
    { change: ch.fromPrevious, word: 'from', run: ch.previous },
    { change: ch.sinceFirst, word: 'since', run: ch.first },
  ]
  const shown = figures.filter((f) => f.change.state === 'value' && f.run)
  shown.forEach((f, n) => {
    const v = f.change.state === 'value' ? f.change.value : 0
    parts.push(text(n === 0 ? ' → ' : ', '), { kind: 'multiple', text: changeText(v), value: v }, text(` ${f.word} `), release(f.run as RunSummary))
  })
  const caption = [...parts]
  if (shown.length) {
    parts.push(text(`, in ${inPhrase(phrase)} at ${i.slo} ${PER_USER}`))
    caption.push(text(`, at ${i.slo} ${PER_USER}`))
  }
  const unmeasured = figures.flatMap((f) => (f.change.state === 'not-measured' ? [{ ...f, version: f.change.version }] : []))
  const sentences: string[] = []
  // On a custom Y every release of one hardware and count shares its parameters, so a gap there is said once (task 13).
  const gap = unmeasured.length ? customGap(i, newest, `${hardwareLabel(newest.hw)} ×${count}`) : undefined
  if (gap !== undefined) {
    sentences.push(`No change figure: ${gap}.`)
  } else if (!shown.length && unmeasured.length) {
    const versions = [...new Set(unmeasured.map((f) => f.version))]
    sentences.push(`No change figure: ${andList(versions)} ${versions.length > 1 ? 'were' : 'was'} not measured at ${i.slo} ${PER_USER}.`)
  } else {
    for (const f of unmeasured) sentences.push(`No change ${f.word} ${f.version}: it was not measured at ${i.slo} ${PER_USER}.`)
  }
  if (scaled) sentences.push(SCALED_SENTENCE)
  if (sentences.length) for (const line of [parts, caption]) line.push(text(`. ${sentences.join(' ')}`))
  return { line: parts, caption }
}

// The releases of the task with no run at the count, for line 3 (question 4): up to three named, newest first, then
// "and N earlier releases". "No ×4 run of this model on 2026.5.0b0".
function missingText(count: number, missing: readonly string[]): string | undefined {
  if (!missing.length) return undefined
  const named = missing.slice(0, 3)
  const rest = missing.length - named.length
  const items = rest ? [...named, `${rest} earlier ${rest === 1 ? 'release' : 'releases'}`] : named
  return `No ×${count} run of this model on ${andList(items)}`
}

const dayKey = (d: Day) => d.year * 10000 + MONTHS.indexOf(d.month) * 100 + d.day

// Across releases' measured days (the plan's line 3): oldest first; more than two days as a span, "10 Aug to 3 Nov
// 2026" ("30 Dec 2025 to 3 Nov 2026" across years).
function daySpan(days: readonly Day[]): string {
  const unique = [...new Map(days.map((d) => [dayKey(d), d])).values()].sort((a, b) => dayKey(a) - dayKey(b))
  if (unique.length <= 2) return dayList(unique)
  const a = unique[0] as Day
  const b = unique[unique.length - 1] as Day
  return `${a.day} ${a.month}${a.year === b.year ? '' : ` ${a.year}`} to ${b.day} ${b.month} ${b.year}`
}

// Line 3, a sentence each: when the runs were measured (UTC days, in run order; a run with no readable date named), "Data
// as of" the index's stamp, and the server power of each family shown when the metric divides by it, by its family's name, as
// Server power names it (explorer.js:445; D48).
function facts(i: BasisInput): BasisPart[] {
  const out: string[] = []
  const named = sentenceNames(i.runs)
  const dated = i.runs.flatMap((r) => {
    const d = measuredDay(r.date)
    return d ? [d] : []
  })
  const undated = i.runs.filter((r) => !measuredDay(r.date)).map(named)
  const releases = i.compare.view === 'releases' ? i.compare : undefined
  const days = releases ? daySpan(dated) : dayList(dated)
  if (dated.length) {
    out.push(`${dated.length > 1 ? 'Runs' : 'Run'} measured ${days}`)
  }
  if (undated.length) out.push(`No date recorded for ${nameList(undated, 'or')}`)
  const asOf = measuredDay(i.generated)
  if (asOf) out.push(`Data as of ${asOf.day} ${asOf.month} ${asOf.year}`)
  // With one release drawn, line 2 already says it is the only one, so line 3 names no release with none (portal-orch,
  // 13 Dec: say it once).
  const missing = releases?.count === undefined || i.runs.length < 2 ? undefined : missingText(releases.count, releases.missing)
  if (missing) out.push(missing)
  // Image + text (D67): what the server prepended for the image, for each run drawn that recorded it, so a forwarded
  // chart says it; a changed image setting changes it. A run with no counter is not named. A name can end in a number or
  // hold a comma ("RNGD ×4, max_soft_tokens=560"): a colon parts each from its count and ";" one run from the next.
  const tokens = i.runs.flatMap((r) => {
    const v = i.imageTokens?.get(r.id)
    return v === undefined ? [] : [`${named(r)}: ${v}`]
  })
  if (tokens.length) out.push(`Image tokens per request: ${tokens.join(NAME_SEPARATOR)}`)
  // A custom Y (D64, D70): what it is, so a forwarded chart says what its Y means.
  if (i.custom) out.push(...customText(i.custom.custom, i.custom.rows))
  // The server power, where the metric divides by it or the rack chart reads it (D70). A hardware of no known family
  // that has a power (kw_other) is named by its own name, since its curve or its bar uses that power (Codex 16), with
  // the rack chart on or off (portal-orch's call, slice 4 task 5). The old caption left such hardware out: a listed
  // difference in parity. In the CSV, also where the table's metric divides by it (portal-orch, 14 Dec).
  if (i.y.dependsOn.serverPower || i.table?.dependsOn.serverPower || i.rack) {
    const kw = powerList(i)
    if (kw) out.push(`Server power: ${kw}`)
  }
  if (i.rack) out.push(`Rack power: ${i.rack.rackKw} kW`)
  return out.length ? [text(out.map((x) => `${x}.`).join(' '))] : []
}

// The server power of each family drawn, in run order, each family once: "RNGD 3 kW, RTX PRO 6000 6.5 kW"; undefined
// when no run drawn has one. A hardware of no known family with a power (kw_other) by its own name (Codex 16).
// Numbers as JavaScript writes them, as Server power shows them (common.js:159). `parted`: what is between a name and its
// figure; line 3 goes into the exports, which keep a space.
function powerList(i: BasisInput, parted = ' '): string | undefined {
  const kw = new Map<string, number>()
  for (const r of i.runs) {
    const v = i.ctx.serverPower(r.hw)
    const f = family(r.hw)
    if (v === undefined) continue
    kw.set(f === 'other' ? hardwareLabel(r.hw) : FAMILY_NAME[f], v)
  }
  return kw.size ? [...kw].map(([name, v]) => `${name}${parted}${v} kW`).join(', ') : undefined
}

// "How this is calculated" on Explorer (feedback round 1 task 6, F14; question 10): the old page's folded description,
// whole (explorer.js:444-446, :483-484, :519), so the note is never empty, one sentence a line, in the portal's names:
// - what is drawn: "gemma-4-31B-it-FP8-block, 1024/1024 ISL/OSL.";
// - the runs drawn, in chart order, each as the old list named it: hardware and count (and layout), backend and
//   version, a changed server option, and on Image + text its image tokens: "RNGD ×4, furiosa-llm 2026.4.0, 280
//   image tokens; RTX PRO 6000 ×2, vLLM 0.12.0.";
// - where Y divides by the server power: "Per-device throughput scaled to 8-card server power, RNGD: 3 kW, …" (as line
//   3 names the families, kw_other's hardware too; left out where no run drawn has a power);
// - where Scale is on: the scaling sentence line 2 says (SCALED_SENTENCE);
// - while the rack chart is on: the rack column's three sentences (rackNote).
// Nothing while the model or the shape is not yet resolved. Held to the old code run in Node (method.test.ts) and to
// the old page on every Explorer link (explorer-parity.mjs), after the renamings of method-words.testing.ts.
export function methodLines(i: BasisInput): string[] {
  if (i.model === undefined || i.shape === undefined || i.task === undefined) return []
  const out = [`${i.model}, ${shapePhrase(i.shape, i.task)}.`]
  const name = (r: RunSummary) => {
    const tokens = i.imageTokens?.get(r.id)
    return [runShortName(r), `${backendLabel(r.backend)} ${r.ver}`, r.variant ? variantShort(r.variant) : '', tokens === undefined ? '' : `${tokens} image tokens`]
      .filter((x) => x !== '')
      .join(ITEM_SEPARATOR)
  }
  if (i.runs.length) out.push(`${i.runs.map(name).join(NAME_SEPARATOR)}.`)
  const kw = i.y.dependsOn.serverPower ? powerList(i, ': ') : undefined
  if (kw) out.push(`Per-device throughput scaled to 8-card server power, ${kw}.`)
  if (i.ctx.scale === '8card' && i.y.dependsOn.deviceCount) out.push(SCALED_SENTENCE)
  if (i.rack) out.push(...rackNote(i.slo))
  return out
}

// "Formula: y = out / n * 8 / a", then one sentence per parameter with each row's value as the address holds it,
// "Parameter a: RNGD ×4 = 3, RTX PRO 6000 ×2 = 6.5", "RTX PRO 6000 ×2 has no value" where a row has none (the runs it
// leaves out). A formula that does not read: the old message after it.
function customText(custom: CustomY, rows: readonly ParameterRow[]): string[] {
  const formula = `Formula: y = ${custom.formula}`
  if (custom.error !== undefined) return [formula, `Not valid: ${custom.error}`]
  const params = custom.params.map((param, k) => {
    const values = rows.map((r) => `${r.label} ${r.cells[k]?.text ? `= ${r.cells[k].text}` : 'has no value'}`)
    return `Parameter ${param}: ${values.join(', ')}`
  })
  return [formula, ...(rows.length ? params : [])]
}

export function buildBasis(input: BasisInput): Basis {
  const compared = comparison(input)
  const three = facts(input)
  const first = shown(input)
  return { shown: first, lines: [[text(first.items.join(ITEM_SEPARATOR))], compared.line, three], caption: [compared.caption, three], method: methodLines(input) }
}

// The same three lines as plain text, for a file or a paste.
export function basisText(basis: Basis): [string, string, string] {
  const [a, b, c] = basis.lines.map((parts) => parts.map((p) => p.text).join(''))
  return [a ?? '', b ?? '', c ?? '']
}
