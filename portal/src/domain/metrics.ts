// Every Explorer metric, as data (D15): what the Y axis select, the Batches chips, the basis lines and "copy all
// metrics" read. Each formula is the old Explorer's (explorer.js:8-21), on the recorded values through numbers.ts.
import type { Point, RunSummary } from '../data/types'
import { finite, measured, num } from './numbers'
import type { ServerPower } from './server-power'

export type MetricId = 'tps_kw' | 'tpw' | 'out' | 'total' | 'ttft50' | 'ttft99' | 'tpot50' | 'tpot99' | 'power' | 'custom'
export type AxisId = 'tps_user' | 'conc'
// The totals as measured on the run's devices, or per 8-card server (× 8 ÷ devices) (explorer.js:4-6).
export type Scale = 'measured' | '8card'

export interface MetricContext {
  serverPower: ServerPower
  scale: Scale
}

export interface MetricDef {
  id: MetricId
  label: string // "TPS per kW"
  axisTitle: string // the old axis label, unit included
  unit: string // after a value in the chart's read-out
  phrase?: string // "the tokens per second per kW", for the header's multiple
  // The multiple's phrase per 8-card server (D56): "the output tokens per second per 8-card server".
  scaledPhrase?: string
  group: 'Efficiency' | 'Throughput' | 'Latency' | 'Power' | 'Custom'
  higherIsBetter: boolean
  hasMultiple: boolean // explorer.js:26
  // serverPower: the formula divides by it. deviceCount: a total over the run's devices, so runs at different counts
  // are not like for like, and what scale=8card scales (explorer.js:257).
  dependsOn: { serverPower: boolean; deviceCount: boolean }
  chip: boolean // one of the five up front on Batches
  built: boolean
  value(p: Point, run: RunSummary, ctx: MetricContext): number | null
}

// A total as measured, or per 8-card server when the page scales (explorer.js:6): a missing cell stays missing.
function scaled(v: Point['out'], run: RunSummary, ctx: MetricContext): number | null {
  if (v === null || v === undefined) return null
  return ctx.scale === '8card' ? finite((num(v) * 8) / run.n) : measured(v)
}

const NONE = { serverPower: false, deviceCount: false }
const TOTAL = { serverPower: false, deviceCount: true }

// In the structure doc's order. The five chips up front and the default metric are fields here, so changing them
// after the user sessions is an edit (D15).
export const METRICS: readonly MetricDef[] = [
  {
    id: 'tps_kw',
    label: 'TPS per kW',
    axisTitle: 'Tokens per second (TPS) per kW',
    unit: 'TPS/kW',
    phrase: 'the tokens per second per kW',
    group: 'Efficiency',
    higherIsBetter: true,
    hasMultiple: true,
    dependsOn: { serverPower: true, deviceCount: false },
    chip: true,
    built: true,
    // Per-device output scaled to an 8-card server, per kW of that server (explorer.js:12). Kept in the old order of
    // operations, so the figures equal the old ones to the last digit.
    value: (p, run, ctx) => {
      const kw = ctx.serverPower(run.hw)
      return kw ? finite(((num(p.out) / run.n) * 8) / kw) : null
    },
  },
  {
    id: 'tpw',
    label: 'Output TPS / W',
    axisTitle: 'Output TPS / W',
    unit: 'TPS/W',
    phrase: 'the output tokens per second per watt',
    group: 'Efficiency',
    higherIsBetter: true,
    hasMultiple: true,
    dependsOn: NONE,
    chip: false,
    built: true,
    // Only where the run recorded power above zero (explorer.js:18).
    value: (p) => (num(p.power) > 0 ? finite(num(p.out) / num(p.power)) : null),
  },
  {
    id: 'out',
    label: 'Output TPS',
    axisTitle: 'Output TPS',
    unit: 'TPS',
    phrase: 'the output tokens per second',
    scaledPhrase: 'the output tokens per second per 8-card server',
    group: 'Throughput',
    higherIsBetter: true,
    hasMultiple: true,
    dependsOn: TOTAL,
    chip: true,
    built: true,
    value: (p, run, ctx) => scaled(p.out, run, ctx), // explorer.js:10
  },
  {
    id: 'total',
    label: 'Total TPS',
    axisTitle: 'Total TPS',
    unit: 'TPS',
    group: 'Throughput',
    higherIsBetter: true,
    hasMultiple: false,
    dependsOn: TOTAL,
    chip: false,
    built: true,
    value: (p, run, ctx) => scaled(p.total, run, ctx), // input + output tokens (explorer.js:11)
  },
  latency('ttft50', 'TTFT p50', 'TTFT p50 (s)', 's', true, (p) => p.ttft50), // explorer.js:14
  latency('ttft99', 'TTFT p99', 'TTFT p99 (s)', 's', false, (p) => p.ttft99), // explorer.js:15
  latency('tpot50', 'TPOT p50', 'TPOT p50 (ms)', 'ms', true, (p) => p.tpot50), // explorer.js:16
  latency('tpot99', 'TPOT p99', 'TPOT p99 (ms)', 'ms', false, (p) => p.tpot99), // explorer.js:17
  {
    id: 'power',
    label: 'Power',
    axisTitle: 'Power (W)',
    unit: 'W',
    group: 'Power',
    higherIsBetter: false,
    hasMultiple: false,
    dependsOn: TOTAL,
    chip: true,
    built: true,
    value: (p, run, ctx) => scaled(p.power, run, ctx), // explorer.js:19
  },
  {
    // "Cost (TCO) or custom…" in the Y axis list (explorer.js:20), the structure doc's words. Choosing it opens the formula
    // panel (slice 4 task 7); the metric drawn is then the address's formula (custom-y.ts customMetric), which
    // explorerMetrics puts in this entry's place. The entry itself has no value and stays unbuilt, so no list offers it
    // on another Y (Codex 6).
    id: 'custom',
    label: 'Cost (TCO) or custom…',
    axisTitle: 'Custom',
    unit: '',
    group: 'Custom',
    higherIsBetter: true,
    hasMultiple: true,
    dependsOn: NONE,
    chip: false,
    built: false,
    value: () => null,
  },
]

function latency(id: MetricId, label: string, axisTitle: string, unit: string, chip: boolean, field: (p: Point) => Point['out']): MetricDef {
  return {
    id,
    label,
    axisTitle,
    unit,
    group: 'Latency',
    higherIsBetter: false,
    hasMultiple: false,
    dependsOn: NONE,
    chip,
    built: true,
    value: (p) => measured(field(p)),
  }
}

// The Y axis list (structure doc, CHART): the metrics by group, groups in the order their first metric comes in the
// list, so "Cost (TCO) or custom…" is last and alone.
export function metricGroups(): { group: MetricDef['group']; metrics: MetricDef[] }[] {
  const groups: { group: MetricDef['group']; metrics: MetricDef[] }[] = []
  for (const m of METRICS) {
    const g = groups.find((x) => x.group === m.group)
    if (g) g.metrics.push(m)
    else groups.push({ group: m.group, metrics: [m] })
  }
  return groups
}

// What the Y axis list lets a reader choose (slice 4 task 7): every built metric, and "Cost (TCO) or custom…", which
// draws the address's formula and opens its panel (D64, D65).
export function isYChoice(id: string): boolean {
  const m = findMetric(id)
  return m !== undefined && (m.built || m.id === 'custom')
}

export function findMetric(id: string | undefined): MetricDef | undefined {
  return METRICS.find((m) => m.id === id)
}

// The metrics a page lists where it lists them all (Codex 6): Batches' chips and "More" menu, "copy all metrics", the
// drawer's numbers, and the Batches metric an address may pick. Every built metric of the shared list in its order; and,
// while Y is custom, the custom metric (custom-y.ts customMetric) in the placeholder's place, under its own name, as
// the old page offered it only then (explorer.js:413). With no custom metric the placeholder is left out, so it is
// never offered and the shared list never marks it built.
export function explorerMetrics(custom?: MetricDef): readonly MetricDef[] {
  return METRICS.flatMap((m) => (m.id === 'custom' ? (custom ? [custom] : []) : m.built ? [m] : []))
}

// X: what is swept or held to an SLO (explorer.js:9, :13, :23).
export const AXES: Readonly<Record<AxisId, { label: string; axisTitle: string; value(p: Point): number | null }>> = {
  tps_user: {
    label: 'TPS / User',
    axisTitle: 'TPS per user (interactivity)',
    value: (p) => finite(num(p.out) / num(p.conc)),
  },
  conc: { label: 'Concurrency', axisTitle: 'Concurrency', value: (p) => measured(p.conc) },
}

export const DEFAULT_METRIC: MetricId = 'tps_kw' // explorer.js:255
export const DEFAULT_AXIS: AxisId = 'tps_user' // explorer.js:255
export const DEFAULT_SLO = 20 // explorer.js:260

// The scale the page reads every metric at: per 8-card server only when the chart's Y is a total and the address
// asks for it; it then also scales a total in Batches (explorer.js:257-258).
export function scaleOf(y: string, asked: string | undefined): Scale {
  return findMetric(y)?.dependsOn.deviceCount && asked === '8card' ? '8card' : 'measured'
}

// What a metric is called where the page names it (D56; slice 4, task 2): a total read per 8-card server
// gains " per 8-card server", before its unit where it writes one: "Power per 8-card server (W)" (explorer.js:7).
// Every surface names a metric through these: the
// chart's Y axis title and read-out, the Batches chips and head, "copy all metrics", the drawer's numbers and the basis
// lines. Only the scale is read, so a part with no server power at hand can name a metric too.
export type NameContext = Pick<MetricContext, 'scale'>
const perServer = (name: string) => name.replace(/( \([^()]*\))?$/, (unit) => ` per 8-card server${unit}`)
const isScaled = (m: MetricDef, ctx: NameContext) => ctx.scale === '8card' && m.dependsOn.deviceCount

export function metricLabel(m: MetricDef, ctx: NameContext): string {
  return isScaled(m, ctx) ? perServer(m.label) : m.label
}

export function metricAxisTitle(m: MetricDef, ctx: NameContext): string {
  return isScaled(m, ctx) ? perServer(m.axisTitle) : m.axisTitle
}

// The multiple's phrase (D56, D64): undefined for a metric with no multiple.
export function metricPhrase(m: MetricDef, ctx: NameContext): string | undefined {
  return isScaled(m, ctx) ? m.scaledPhrase : m.phrase
}
