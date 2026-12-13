// The three basis lines over Explorer's chart (D25, plan task 8): what is shown; the runs compared and the multiple,
// or why there is none; when the runs were measured, how old the data is, and the server power the metric divides by.
// One pure function writes them as parts, so the screen can draw the run names as links and the multiple in its own
// colour, and basisText() joins the same parts into three plain strings for every export (slice 4; answers to the
// kit, K3: the portal writes them above the chart for the screen and for every export).
import type { RunSummary } from '../../data/types'
import { shapeLabel } from '../../data/shapes'
import type { MetricContext, MetricDef } from '../metrics'
import { backendLabel, family } from '../platforms'
import { FAMILY_NAME } from '../server-power'
import { TASKS, type TaskId } from '../scenario'
import { multipleText, type Multiple } from '../slo'
import { changeText, type Change, type ReleaseChanges } from './releases'
import { distinctNames, hardwareLabel, nameParts, runName, runShortName, type NamePart } from './series'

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
}

export type BasisPart =
  | { kind: 'text'; text: string }
  // A run's name and version: a link to how it was measured on the screen (the run drawer from slice 3).
  | { kind: 'run'; runId: string; text: string }
  // "2.0×", with its unrounded value (decision 2: one decimal, as the arrow).
  | { kind: 'multiple'; text: string; value: number }

export interface Basis {
  lines: readonly [readonly BasisPart[], readonly BasisPart[], readonly BasisPart[]]
}

// The SLO's unit, as the SLO field names it (model-scenario-group.tsx).
export const PER_USER = 'tok/s per user'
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
function dayList(days: readonly Day[]): string {
  const seen = new Map<string, Day>()
  for (const d of days) seen.set(`${d.year}-${d.month}-${d.day}`, d)
  const unique = [...seen.values()]
  const oneYear = unique.every((d) => d.year === unique[0]?.year)
  const words = unique.map((d, i) => (oneYear && i < unique.length - 1 ? `${d.day} ${d.month}` : `${d.day} ${d.month} ${d.year}`))
  return list(words, 'and')
}

const text = (t: string): BasisPart => ({ kind: 'text', text: t })

// Line 1: model · task · shape, the shape as the Shape control names it.
function shown(i: BasisInput): BasisPart[] {
  const task = TASKS.find((t) => t.id === i.task)?.label
  const shape = i.shape === undefined || i.task === undefined ? undefined : shapeLabel(i.shape, i.task)
  return [text([i.model, task, shape].filter((x) => x !== undefined && x !== '').join(' · '))]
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
function comparison(i: BasisInput): BasisPart[] {
  const c = i.compare
  if (c.view === 'releases') return releasesComparison(i, c)
  if (c.view === 'runs') return runsComparison(i, c)
  const named = sentenceNames(i.runs)
  const parts: BasisPart[] = []
  i.runs.forEach((r, n) => {
    if (n > 0) parts.push(text(n === 1 ? ' vs ' : ', '))
    // "RNGD ×4 (×8 not measured) · furiosa-llm 2026.4.0": a swapped count is said with its run (designer, 13 Dec).
    const asked = c.asked?.[r.id]
    const swap = asked === undefined ? '' : ` (×${asked} not measured)`
    parts.push({ kind: 'run', runId: r.id, text: `${runShortName(r)}${swap} · ${backendLabel(r.backend)} ${r.ver}` })
  })
  const m = c.multiple
  if (m?.state === 'value' && i.runs.length >= 2 && i.y.phrase !== undefined) {
    parts.push(text(' → '), { kind: 'multiple', text: multipleText(m.value), value: m.value }, text(` ${i.y.phrase} at ${i.slo} ${PER_USER}`))
  }
  const sentences: string[] = []
  if (m?.state === 'not-measured') {
    const run = i.runs[m.side === 'rngd' ? 0 : 1]
    if (run) sentences.push(`No multiple: ${named(run)} was not measured at ${i.slo} ${PER_USER}.`)
  }
  if (c.absent.length) sentences.push(`No ${list(c.absent, 'or')} run for this model and shape.`)
  if (i.y.dependsOn.deviceCount && i.ctx.scale === 'measured' && new Set(i.runs.map((r) => r.n)).size > 1) {
    sentences.push(`Device counts differ; ${i.y.label} is as measured, not scaled to one count.`)
  }
  if (sentences.length) parts.push(text((parts.length ? '. ' : '') + sentences.join(' ')))
  return parts
}

type RunsCompare = Extract<BasisCompare, { view: 'runs' }>

// The sentences after a multiple, as "vs RTX PRO 6000" writes them: why there is none (the run not measured at the SLO,
// the lead named first when neither was), and, once, that totals at different device counts are as measured.
function multipleSentences(i: BasisInput, m: Multiple | undefined, lead: RunSummary | undefined, against: RunSummary | undefined): string[] {
  const named = sentenceNames(i.runs)
  const out: string[] = []
  if (m?.state === 'not-measured') {
    const run = m.side === 'rngd' ? lead : against
    if (run) out.push(`No multiple: ${named(run)} was not measured at ${i.slo} ${PER_USER}.`)
  }
  if (i.y.dependsOn.deviceCount && i.ctx.scale === 'measured' && new Set(i.runs.map((r) => r.n)).size > 1) {
    out.push(`Device counts differ; ${i.y.label} is as measured, not scaled to one count.`)
  }
  return out
}

// Line 2 of Pick runs… (the plan's wording, task 6):
// - the lead and its reference alone: as the default view's line 2, "RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 ·
//   vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user";
// - more runs: every run, each with its backend and version and what tells it from the others (D47), then the multiple
//   as a sentence, "RNGD ×4 against H200 ×1 → 1.6× the tokens per second per kW at 20 tok/s per user.";
// - no reference: the runs alone (question 6); nothing ticked: "No run ticked."
// Why there is no multiple, and that device counts differ, follow as in "vs RTX PRO 6000".
function runsComparison(i: BasisInput, c: RunsCompare): BasisPart[] {
  const runs = i.runs
  if (!runs.length) return [text('No run ticked.')]
  // Each run in full: backend, version and any changed server option, as the old legend (explorer.js:273).
  const parts = nameParts(runs, ['backend', 'version', 'variant'])
  const full = (r: RunSummary, k: number): BasisPart => ({ kind: 'run', runId: r.id, text: runName(r, parts[k] as Set<NamePart>) })
  const pair = runs.length === 2 && c.lead !== undefined && c.against !== undefined && runs[0] === c.lead && runs[1] === c.against
  const out: BasisPart[] = []
  runs.forEach((r, k) => {
    if (k > 0) out.push(text(pair ? ' vs ' : ', '))
    out.push(full(r, k))
  })
  const m = c.multiple
  const figure = m?.state === 'value' && c.lead !== undefined && c.against !== undefined && i.y.phrase !== undefined
  const sentences = multipleSentences(i, m, c.lead, c.against)
  if (figure && m?.state === 'value') {
    const named = sentenceNames(runs)
    const multiple: BasisPart = { kind: 'multiple', text: multipleText(m.value), value: m.value }
    const at = ` ${i.y.phrase} at ${i.slo} ${PER_USER}`
    if (pair) out.push(text(' → '), multiple, text(at))
    else {
      out.push(text(`. ${named(c.lead as RunSummary)} against ${named(c.against as RunSummary)} → `), multiple, text(`${at}.`))
      if (sentences.length) out.push(text(` ${sentences.join(' ')}`))
      return out
    }
  }
  if (sentences.length) out.push(text(`. ${sentences.join(' ')}`))
  return out
}

type ReleasesCompare = Extract<BasisCompare, { view: 'releases' }>

// A release as line 2 names it: its version, and its layout where the release's run has one (answer 6: a release with
// only a layout run at the count is drawn with it). A link to the run.
const release = (r: RunSummary): BasisPart => ({ kind: 'run', runId: r.id, text: r.layout ? `${r.ver} (${r.layout})` : r.ver })

// The metric's phrase after "in": "tokens per second per kW" (the plan's wording; the multiple's phrase has "the").
const inPhrase = (phrase: string) => phrase.replace(/^the /, '')

// 'a and b', 'a, b and c': the release figures' sentences name versions with "and", as line 3 does.
const andList = (xs: readonly string[]) => list(xs, 'and')

// Line 2 of Across releases (D37, the plan's proposed wording, task 4):
// - several releases: "RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 to 2026.4.0" (two: "2026.3.0 and 2026.4.0"),
//   then "→ 1.04× from 2026.3.0, 1.21× since 2026.2.0, in tokens per second per kW at 20 tok/s per user" with the
//   figures it has (two decimals, question 2), each version a link to its run;
// - a figure missing because a release was not measured at the SLO: "No change figure: 2026.3.0 was not measured at
//   20 tok/s per user." when there is no figure at all, else "No change from 2026.3.0: it was not measured at …";
// - one release: "RNGD ×8 · furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.";
// - no RNGD run: as "vs" says it. No figure and no sentence for a metric with no multiple, an older value that is not
//   above zero (explorer.js:400), or while a file is on its way.
function releasesComparison(i: BasisInput, c: ReleasesCompare): BasisPart[] {
  const runs = i.runs
  const newest = runs[0]
  if (!newest) return c.absent.length ? [text(`No ${list(c.absent, 'or')} run for this model and shape.`)] : []
  const count = c.count ?? newest.n
  if (runs.length === 1) {
    return [
      { kind: 'run', runId: newest.id, text: `${runShortName(newest)} · ${backendLabel(newest.backend)} ${newest.ver}` },
      text(`, the only release with a run at ×${count} for this model and shape.`),
    ]
  }
  const oldest = runs[runs.length - 1] as RunSummary
  const parts: BasisPart[] = [
    text(`${hardwareLabel(newest.hw)} ×${count} across ${runs.length} ${backendLabel(newest.backend)} releases, `),
    release(oldest),
    text(runs.length === 2 ? ' and ' : ' to '),
    release(newest),
  ]
  const ch = c.changes
  if (!ch || i.y.phrase === undefined || !i.y.hasMultiple) return parts
  const figures: { change: Change; word: string; run: RunSummary | undefined }[] = [
    { change: ch.fromPrevious, word: 'from', run: ch.previous },
    { change: ch.sinceFirst, word: 'since', run: ch.first },
  ]
  const shown = figures.filter((f) => f.change.state === 'value' && f.run)
  shown.forEach((f, n) => {
    const v = f.change.state === 'value' ? f.change.value : 0
    parts.push(text(n === 0 ? ' → ' : ', '), { kind: 'multiple', text: changeText(v), value: v }, text(` ${f.word} `), release(f.run as RunSummary))
  })
  if (shown.length) parts.push(text(`, in ${inPhrase(i.y.phrase)} at ${i.slo} ${PER_USER}`))
  const unmeasured = figures.flatMap((f) => (f.change.state === 'not-measured' ? [{ ...f, version: f.change.version }] : []))
  const sentences: string[] = []
  if (!shown.length && unmeasured.length) {
    const versions = [...new Set(unmeasured.map((f) => f.version))]
    sentences.push(`No change figure: ${andList(versions)} ${versions.length > 1 ? 'were' : 'was'} not measured at ${i.slo} ${PER_USER}.`)
  } else {
    for (const f of unmeasured) sentences.push(`No change ${f.word} ${f.version}: it was not measured at ${i.slo} ${PER_USER}.`)
  }
  if (sentences.length) parts.push(text(`. ${sentences.join(' ')}`))
  return parts
}

// The releases of the task with no run at the count, for line 3 (question 4): up to three named, newest first, then
// "and N earlier releases". "no ×4 run of this model on 2026.5.0b0".
function missingText(count: number, missing: readonly string[]): string | undefined {
  if (!missing.length) return undefined
  const named = missing.slice(0, 3)
  const rest = missing.length - named.length
  const items = rest ? [...named, `${rest} earlier ${rest === 1 ? 'release' : 'releases'}`] : named
  return `no ×${count} run of this model on ${andList(items)}`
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

// Line 3: when the runs were measured (UTC days, in run order; a run with no readable date named), "data as of" the
// index's stamp, and the server power of each family shown when the metric divides by it, by its family's name, as
// Power and cost names it (explorer.js:445; D48).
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
    out.push(`${dated.length > 1 ? 'Runs' : 'Run'} measured ${days}${undated.length ? `; no date recorded for ${list(undated, 'or')}` : ''}`)
  } else if (undated.length) out.push(`No date recorded for ${list(undated, 'or')}`)
  const asOf = measuredDay(i.generated)
  if (asOf) out.push(`data as of ${asOf.day} ${asOf.month} ${asOf.year}`)
  // With one release drawn, line 2 already says it is the only one, so line 3 names no release with none (portal-orch,
  // 13 Dec: say it once).
  const missing = releases?.count === undefined || i.runs.length < 2 ? undefined : missingText(releases.count, releases.missing)
  if (missing) out.push(missing)
  if (i.y.dependsOn.serverPower) {
    const kw = new Map<string, number>()
    for (const r of i.runs) {
      const v = i.ctx.serverPower(r.hw)
      const f = family(r.hw)
      if (v !== undefined && f !== 'other') kw.set(FAMILY_NAME[f], v)
    }
    // Numbers as JavaScript writes them, as Power and cost shows them (common.js:159).
    if (kw.size) out.push(`server power: ${[...kw].map(([name, v]) => `${name} ${v} kW`).join(', ')}`)
  }
  return [text(out.join(' · '))]
}

export function buildBasis(input: BasisInput): Basis {
  return { lines: [shown(input), comparison(input), facts(input)] }
}

// The same three lines as plain text, for a file or a paste.
export function basisText(basis: Basis): [string, string, string] {
  const [a, b, c] = basis.lines.map((parts) => parts.map((p) => p.text).join(''))
  return [a ?? '', b ?? '', c ?? '']
}
