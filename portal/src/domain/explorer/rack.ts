// The rack capacity chart's model (D58-D61): one bar per run drawn that has a server power and a result at the SLO, in
// chart order; the multiple between the header's two runs; the heading, the lines and the note as text; and what the
// kit's BarChart takes. Pure: the rack column (task 5) only hands these to the kit.
import type { BarChartSeries } from '@furiosa-ai/ui-kit/components'
import type { Point, RunSummary } from '../../data/types'
import { formatNumber } from '../format'
import type { MetricContext } from '../metrics'
import { family } from '../platforms'
import { usersPerRack } from '../rack'
import { PER_USER } from './basis'
import { distinctNames, lineNames, seriesIdentities } from './series'
import type { ShownRuns } from './shown'

// The bar's fill (D60; Codex 10, portal-orch's call): the brand bar is the run whose line is in full red, the newest
// RNGD release drawn (seriesIdentities), not the first RNGD bar in list order. Any other RNGD bar takes the last hue,
// orange, the hue the old page gave RNGD's other device counts: the kit allows one brand bar (K2). Every other
// hardware takes its line's pinned slot; the bars have no second shade, so two releases of one GPU share a fill (K2).
export interface BarIdentity {
  brand: boolean
  slot?: number
}
// ui-kit-gap: a second brand bar or a shade on BarChart (K2).
const OTHER_RNGD_SLOT = 5

export interface RackBar {
  run: RunSummary
  // The run's line name: "RNGD ×4 · 2026.4.0".
  name: string
  // The bar's name, which also holds what the kit has no other place for (K13): "RNGD ×4 · 2026.4.0 · 5 servers × ≥ 143
  // users".
  label: string
  // Users per rack, unrounded; whether a lower bound; whole servers; users per server, unrounded; the server power, kW.
  users: number
  ge: boolean
  servers: number
  perServer: number
  kw: number
  identity: BarIdentity
}

export type RackMultiple =
  // The lead's users over the other run's; a bound when one of the two figures is (summary.js:119).
  | { state: 'value'; value: number; bound: 'at-least' | 'at-most' | undefined }
  // Both figures are lower bounds: the data supports no multiple (question 11).
  | { state: 'both-bounds' }
  // no-pair: no run read against (Across releases, Pick runs… with no reference), or a run of the pair has no bar.
  // no-users: the other run holds no user at the SLO (explorer.js:479); `who` says whether the lead holds none too.
  | { state: 'none'; reason: 'no-pair' }
  | { state: 'none'; reason: 'no-users'; who: 'against' | 'both' }

export interface RackModel {
  slo: number
  rackKw: number
  bars: readonly RackBar[]
  // The header's two runs (D61): the run the multiple is read from and the run it is read against.
  lead: RunSummary | undefined
  against: RunSummary | undefined
  multiple: RackMultiple
  heading: string
  // Under the heading: the rack, then the multiple in words when there is one or a reason there is none.
  lines: readonly string[]
  // In place of the bars when there is none.
  empty: string | undefined
  // Under the bars: how the figure is worked out (explorer.js:483-484).
  note: string
}

// "2.33×": two decimals, as the old rack column and the old RNGD vs GPU page write this figure (question 11). The
// header's multiple stays at one decimal (decision 2): this is another figure.
export function rackMultipleText(value: number): string {
  return `${value.toFixed(2)}×`
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

// "5 servers × ≥ 143 users", the numbers as the old page wrote them (fmt).
function serversText(b: Pick<RackBar, 'servers' | 'perServer' | 'ge'>): string {
  return `${formatNumber(b.servers)} ${plural(b.servers, 'server', 'servers')} × ${b.ge ? '≥ ' : ''}${formatNumber(b.perServer)} ${plural(b.perServer, 'user', 'users')}`
}

// The bars' fills, by the lines' rule (see BarIdentity).
function barIdentities(runs: readonly RunSummary[]): BarIdentity[] {
  return seriesIdentities(runs).map((id, i) => {
    if (!id.brand) return { brand: false, slot: id.slot as number }
    return id.shade === 1 && family((runs[i] as RunSummary).hw) === 'rngd' ? { brand: true } : { brand: false, slot: OTHER_RNGD_SLOT }
  })
}

function multipleOf(lead: RackBar | undefined, against: RackBar | undefined): RackMultiple {
  if (!lead || !against) return { state: 'none', reason: 'no-pair' }
  if (!(against.users > 0)) return { state: 'none', reason: 'no-users', who: lead.users > 0 ? 'against' : 'both' }
  if (lead.ge && against.ge) return { state: 'both-bounds' }
  return { state: 'value', value: lead.users / against.users, bound: lead.ge ? 'at-least' : against.ge ? 'at-most' : undefined }
}

const LARGEST = 'still met the SLO at the largest batch'

// The multiple in words (the plan's proposed wording, task 4); none where there is no pair to compare.
function multipleLine(m: RackMultiple, lead: string, against: string, slo: number): string | undefined {
  if (m.state === 'both-bounds') return `No multiple: both runs ${LARGEST} they completed.`
  if (m.state === 'none') {
    if (m.reason === 'no-pair') return undefined
    return m.who === 'both' ? `No multiple: neither run holds a user at ${slo} ${PER_USER}.` : `No multiple: ${against} holds no user at ${slo} ${PER_USER}.`
  }
  const figure = rackMultipleText(m.value)
  if (m.bound === 'at-least') return `${lead} holds at least ${figure} the users of ${against}: ${lead} ${LARGEST} it completed.`
  if (m.bound === 'at-most') return `${lead} holds at most ${figure} the users of ${against}: ${against} ${LARGEST} it completed.`
  return `${lead} holds ${figure} the users of ${against}.`
}

// The rack chart for the runs drawn. `shown` gives the chart order and the header's two runs; `drawn` the runs whose
// files are in, with their points at the shape. A run drawn that the resolver does not show (a text-only line) is not
// read, and a run whose file is not in yet has no bar. Users at the SLO are read on TPS per user whatever the chart's X.
export function buildRack(
  shown: ShownRuns,
  drawn: readonly { run: RunSummary; points: readonly Point[] }[],
  slo: number,
  rackKw: number,
  ctx: MetricContext,
): RackModel {
  const runs = shown.runs.filter((r) => drawn.some((d) => d.run.id === r.id))
  const names = lineNames(runs)
  const identities = barIdentities(runs)
  const bars = runs.flatMap((run, i): RackBar[] => {
    const points = drawn.find((d) => d.run.id === run.id)?.points ?? []
    const r = usersPerRack(points, run, slo, rackKw, ctx.serverPower)
    if (!r) return []
    const name = names[i] as string
    const figures = { users: r.v, ge: r.ge, servers: r.servers, perServer: r.perServer, kw: r.kw }
    return [{ run, name, label: `${name} · ${serversText(figures)}`, ...figures, identity: identities[i] as BarIdentity }]
  })
  const barOf = (r: RunSummary | undefined) => (r ? bars.find((b) => b.run.id === r.id) : undefined)
  const multiple = multipleOf(barOf(shown.lead), barOf(shown.against))
  const sentence = new Map(distinctNames(runs).map((n, k) => [runs[k]?.id, n]))
  const nameOf = (r: RunSummary | undefined) => (r ? (sentence.get(r.id) ?? '') : '')
  const line = multipleLine(multiple, nameOf(shown.lead), nameOf(shown.against), slo)
  return {
    slo,
    rackKw,
    bars,
    lead: shown.lead,
    against: shown.against,
    multiple,
    heading: `Users per rack at ${slo} ${PER_USER}`,
    // Numbers as JavaScript writes them, as Power and cost shows them (common.js:159).
    lines: [`${rackKw} kW rack, filled with whole 8-card servers`, ...(line ? [line] : [])],
    empty: bars.length ? undefined : `No run here has both a server power and a result at ${slo} ${PER_USER}.`,
    note:
      'Servers per rack: rack power ÷ 8-card server power, rounded down to whole servers. Users per server: the most ' +
      `concurrent users still at or above ${slo} ${PER_USER}, read between measured batches, × 8 ÷ devices measured. ` +
      '≥: the largest batch completed still met the SLO, so the figure is a lower bound.',
  }
}

// The one category the bars stand in.
const CATEGORY = 'Users per rack'

// What the kit's BarChart takes (D60), in rows (question 14): one series per bar in its one-category form, so each bar
// carries its own name; the brand bar first, as the kit draws it (it moves the brand first), then the others in chart
// order; the hues pinned as the lines' (palette 'coloured'). The kit hands the value formatter the value alone, so a
// bound is found by its value: "≥ 640". Where a bound and a plain figure are the same number the formatter cannot tell
// them apart: the values at the bars' ends are hidden and each name carries its rack figure instead.
// ui-kit-gap: a note per bar, or the bar's own data handed to formatValue (K13).
export function toBarSeries(rack: RackModel): {
  series: BarChartSeries[]
  formatValue(v: number): string
  hideValues: boolean
  palette: 'coloured'
} {
  const bounds = new Set(rack.bars.filter((b) => b.ge).map((b) => b.users))
  const plain = new Set(rack.bars.filter((b) => !b.ge).map((b) => b.users))
  const clash = [...bounds].some((v) => plain.has(v))
  const value = (b: RackBar) => `${b.ge ? '≥ ' : ''}${formatNumber(b.users)}`
  const ordered = [...rack.bars.filter((b) => b.identity.brand), ...rack.bars.filter((b) => !b.identity.brand)]
  // One bar alone is not the kit's one-category form (that takes two series or more): the kit writes the category in
  // the names column and no series name, so the bar's label is its category (slice 4 task 5).
  const lone = ordered.length === 1
  return {
    series: ordered.map((b) => ({
      id: b.run.id,
      name: clash ? `${b.label} = ${value(b)}` : b.label,
      shortName: b.name,
      points: [[lone ? b.label : CATEGORY, b.users]],
      ...(b.identity.brand ? { brand: true } : { slot: b.identity.slot as number }),
    })),
    formatValue: (v) => `${!clash && bounds.has(v) ? '≥ ' : ''}${formatNumber(v)}`,
    hideValues: clash,
    palette: 'coloured',
  }
}

// The rack column's blob (D80), read by the comparison with the old page: every bar unrounded, in chart order, with its
// fill; the order the kit draws them (the brand first); the header's pair; the multiple unrounded; the empty line.
export interface RackFacts {
  slo: number
  rackKw: number
  bars: { run: string; users: number; ge: boolean; servers: number; perServer: number; kw: number; brand: boolean; slot: number | null }[]
  drawn: string[]
  lead: string | null
  against: string | null
  multiple: { state: 'value'; value: number; bound: 'at-least' | 'at-most' | null } | Exclude<RackMultiple, { state: 'value' }>
  empty: string | null
}
export function rackFacts(rack: RackModel): RackFacts {
  const m = rack.multiple
  return {
    slo: rack.slo,
    rackKw: rack.rackKw,
    bars: rack.bars.map((b) => ({
      run: b.run.id,
      users: b.users,
      ge: b.ge,
      servers: b.servers,
      perServer: b.perServer,
      kw: b.kw,
      brand: b.identity.brand,
      slot: b.identity.slot ?? null,
    })),
    drawn: toBarSeries(rack).series.map((x) => x.id),
    lead: rack.lead?.id ?? null,
    against: rack.against?.id ?? null,
    multiple: m.state === 'value' ? { state: 'value', value: m.value, bound: m.bound ?? null } : m,
    empty: rack.empty ?? null,
  }
}
