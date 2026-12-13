// The three basis lines over Explorer's chart (D25, plan task 8): what is shown; the runs compared and the multiple,
// or why there is none; when the runs were measured, how old the data is, and the server power the metric divides by.
// One pure function writes them as parts, so the screen can draw the run names as links and the multiple in its own
// colour, and basisText() joins the same parts into three plain strings for every export (slice 4; answers to the
// kit, K3: the portal writes them above the chart for the screen and for every export).
import type { RunSummary } from '../../data/types'
import { shapeLabel } from '../../data/shapes'
import type { MetricContext, MetricDef } from '../metrics'
import { backendLabel } from '../platforms'
import { TASKS, type TaskId } from '../scenario'
import { multipleText, type Multiple } from '../slo'
import { hardwareLabel, runShortName } from './series'

export interface BasisInput {
  model: string | undefined
  task: TaskId | undefined
  shape: string | undefined
  y: MetricDef
  slo: number
  // The runs drawn, RNGD first (the side the multiple measures).
  runs: readonly RunSummary[]
  // Hardware the view compares with that has no run for this model and shape, by name ('RTX PRO 6000').
  absent: readonly string[]
  // The multiple at the SLO (slo.ts multipleAtSlo); undefined while the run files are on their way.
  multiple: Multiple | undefined
  // data/index.json's `generated` stamp.
  generated: string
  // A run drawn in place of a count picked by hand that is not measured: run id to the count asked (13 Dec).
  asked?: Readonly<Record<string, number>>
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

// Line 2: the runs, "vs" between RNGD and the run it is compared with, then the multiple at the SLO in words. After it,
// each in a sentence of its own: why there is no multiple (the run not measured at the SLO, RNGD named first when
// neither was: explorer.js:399), a side with no run, and, once, that totals at different device counts are as
// measured. No figure and no sentence where the other run's value is not above zero (explorer.js:400) or the metric
// has no multiple (decision 3).
function comparison(i: BasisInput): BasisPart[] {
  const parts: BasisPart[] = []
  i.runs.forEach((r, n) => {
    if (n > 0) parts.push(text(n === 1 ? ' vs ' : ', '))
    // "RNGD ×4 (×8 not measured) · furiosa-llm 2026.4.0": a swapped count is said with its run (designer, 13 Dec).
    const asked = i.asked?.[r.id]
    const swap = asked === undefined ? '' : ` (×${asked} not measured)`
    parts.push({ kind: 'run', runId: r.id, text: `${runShortName(r)}${swap} · ${backendLabel(r.backend)} ${r.ver}` })
  })
  const m = i.multiple
  if (m?.state === 'value' && i.runs.length >= 2 && i.y.phrase !== undefined) {
    parts.push(text(' → '), { kind: 'multiple', text: multipleText(m.value), value: m.value }, text(` ${i.y.phrase} at ${i.slo} ${PER_USER}`))
  }
  const sentences: string[] = []
  if (m?.state === 'not-measured') {
    const named = i.runs[m.side === 'rngd' ? 0 : 1]
    if (named) sentences.push(`No multiple: ${runShortName(named)} was not measured at ${i.slo} ${PER_USER}.`)
  }
  if (i.absent.length) sentences.push(`No ${list(i.absent, 'or')} run for this model and shape.`)
  if (i.y.dependsOn.deviceCount && i.ctx.scale === 'measured' && new Set(i.runs.map((r) => r.n)).size > 1) {
    sentences.push(`Device counts differ; ${i.y.label} is as measured, not scaled to one count.`)
  }
  if (sentences.length) parts.push(text((parts.length ? '. ' : '') + sentences.join(' ')))
  return parts
}

// Line 3: when the runs were measured (UTC days, in run order; a run with no readable date named), "data as of" the
// index's stamp, and the server power of each family shown when the metric divides by it (explorer.js:445).
function facts(i: BasisInput): BasisPart[] {
  const out: string[] = []
  const dated = i.runs.flatMap((r) => {
    const d = measuredDay(r.date)
    return d ? [d] : []
  })
  const undated = i.runs.filter((r) => !measuredDay(r.date)).map(runShortName)
  if (dated.length) {
    out.push(`${dated.length > 1 ? 'Runs' : 'Run'} measured ${dayList(dated)}${undated.length ? `; no date recorded for ${list(undated, 'or')}` : ''}`)
  } else if (undated.length) out.push(`No date recorded for ${list(undated, 'or')}`)
  const asOf = measuredDay(i.generated)
  if (asOf) out.push(`data as of ${asOf.day} ${asOf.month} ${asOf.year}`)
  if (i.y.dependsOn.serverPower) {
    const kw = new Map<string, number>()
    for (const r of i.runs) {
      const v = i.ctx.serverPower(r.hw)
      if (v !== undefined) kw.set(hardwareLabel(r.hw), v)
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
