// Embedding and Rerank's chart (slice 8 task 3, D156, D157): the metric against concurrency, one line for each run
// drawn, for the kit's ParetoChart, as Text draws it against Concurrency. Identities and names are Text's own
// (series.ts: D39's two shades for each hardware, all lines solid). Pure: pooling-chart.tsx only hands these to the kit.
import type { ParetoChartSeries } from '@furiosa-ai/ui-kit/components'
import type { LoadedRun, RunSummary } from '../../data/types'
import { andList, distinctNames, lineNames, seriesIdentities, swatchColor, type SeriesIdentity } from '../explorer/series'
import { failReason, pointsOf, type PoolMetric } from './points'
import { poolPoint } from './kit-stand-ins'
import type { PoolingScenario } from './state'

export interface PoolLine {
  run: RunSummary
  id: string
  name: string // "RNGD ×4 · 2026.4.0", in the legend and the read-out
  shortName: string // "RNGD ×4", told apart from the other lines (D47): the sentences and the narrow read-out
  identity: SeriesIdentity
  points: ParetoChartSeries['points']
}

type Loaded = ReadonlyMap<string, LoadedRun>

// Each run drawn, by ID, with its colour: the lines, and the run list's swatches. Read from the runs ticked, not from
// the files in, so a colour does not change when a file lands.
export function poolIdentities(s: Pick<PoolingScenario, 'drawn'>): ReadonlyMap<string, SeriesIdentity> {
  const identities = seriesIdentities(s.drawn)
  return new Map(s.drawn.map((r, i) => [r.id, identities[i] as SeriesIdentity]))
}

// The runs whose files are in, in list order. A failed point, or one without the metric, is no point: never zero.
export function poolLines(s: PoolingScenario, loaded: Loaded, metric: PoolMetric = s.metric): PoolLine[] {
  const identities = poolIdentities(s)
  const names = lineNames(s.drawn)
  const short = distinctNames(s.drawn)
  return s.drawn.flatMap((run, i) => {
    const file = loaded.get(run.id)
    if (!file) return []
    const points = pointsOf(file.points, s)
      .map((p) => poolPoint(Number(p.conc), p.ok ? metric.value(p) : null))
      .filter((p) => p !== undefined)
    return [{ run, id: run.id, name: names[i] as string, shortName: short[i] as string, identity: identities.get(run.id) as SeriesIdentity, points }]
  })
}

// ui-kit-gap: a reference line on ParetoChart (K12). Until then the limit is one more line, flat, named in the legend, in
// a hue no hardware has (Q15). Its points carry no concurrency, so no "b1" is written beside them.
export const LIMIT_SLOT = 5
const LIMIT_ID = 'e2el-limit'
export function limitLine(s: PoolingScenario, lines: readonly PoolLine[]): ParetoChartSeries | undefined {
  const { asked, applies } = s.limit
  const xs = lines.flatMap((l) => l.points.map((p) => p[0]))
  if (!applies || asked === null || !xs.length) return undefined
  const last = Math.max(...xs)
  const first = Math.min(...xs)
  // One concurrency: from the axis to it, so the limit is a line and not a dot like a run's.
  return { id: LIMIT_ID, name: `E2EL limit ${asked} s`, points: [[first === last ? 0 : first, asked], [last, asked]], slot: LIMIT_SLOT, shade: 1 }
}

export interface PoolChart {
  // The runs' lines, then the limit's.
  series: ParetoChartSeries[]
  limit: ParetoChartSeries | undefined
  better: 'higher' | 'lower'
  // The Y axis's end, only where the limit is above every value: 5 % above it, as the old page left (embed.js:93), so the
  // limit is not drawn on the plot's edge. Anywhere else the kit's own, which holds every value.
  yMax: number | undefined
  // What the plot says when no run has a value (D163).
  empty: string | undefined
}

const LIMIT_ROOM = 1.05

export function poolChart(s: PoolingScenario, lines: readonly PoolLine[], loaded: Loaded): PoolChart {
  const limit = limitLine(s, lines)
  const highest = Math.max(...lines.flatMap((l) => l.points.map((p) => p[1])))
  const asked = s.limit.asked
  return {
    series: [
      ...lines.map((l) => ({
        id: l.id,
        name: l.name,
        shortName: l.shortName,
        points: l.points,
        brand: l.identity.brand,
        ...(l.identity.slot === undefined ? {} : { slot: l.identity.slot }),
        shade: l.identity.shade,
      })),
      ...(limit ? [limit] : []),
    ],
    limit,
    better: s.metric.higher ? 'higher' : 'lower',
    yMax: limit && asked !== null && asked > highest ? asked * LIMIT_ROOM : undefined,
    empty: lines.some((l) => l.points.length) ? undefined : emptyText(s, loaded),
  }
}

// No line has a point (D163): every point failed, with the reason where all give the same one; or there is none.
function emptyText(s: PoolingScenario, loaded: Loaded): string {
  const points = s.drawn.flatMap((r) => {
    const file = loaded.get(r.id)
    return file ? pointsOf(file.points, s) : []
  })
  if (!points.length) return 'No ticked run was measured at this input length.'
  // Measured, but without this metric (a run that recorded no p99, say): not a failure.
  if (points.some((p) => p.ok)) return `No ticked run has a value for ${s.metric.label} at this input length.`
  const [reason, ...others] = new Set(points.map(failReason))
  return `Every run failed at this input length${reason === undefined || others.length ? '' : `: ${reason.replace(/\.$/, '')}`}.`
}

// Runs whose lines are the same at every concurrency hide one another (D156): RPS at one text per request is the RPS sent
// for every run that keeps up. Each group named in list order; undefined where no two are the same.
export function overlapNote(lines: readonly PoolLine[]): string | undefined {
  const same = new Map<string, string[]>()
  for (const l of lines) {
    if (!l.points.length) continue
    const key = JSON.stringify(l.points)
    same.set(key, [...(same.get(key) ?? []), l.shortName])
  }
  const [first, ...rest] = [...same.values()].filter((g) => g.length > 1).map(andList)
  if (first === undefined) return undefined
  return `${first} have the same values here${rest.map((g) => `, as do ${g}`).join('')}, so their lines overlap.`
}

// The longest overlap sentence any metric of the task brings: its room is kept in the caption on every metric, so
// choosing another moves nothing under the chart (D168).
export function overlapRoom(s: PoolingScenario, loaded: Loaded): string | undefined {
  const notes = s.metrics.flatMap((m) => overlapNote(poolLines(s, loaded, m)) ?? [])
  return notes.sort((a, b) => b.length - a.length)[0]
}

// The chart's input as one blob (data-pool-facts), for the checks, its series as Text's (series.ts ChartFacts).
export interface PoolChartFacts {
  task: string
  model: string | undefined
  len: number | undefined
  batch: number | undefined
  y: string
  better: 'higher' | 'lower'
  series: { run: string; name: string; color: string; brand: boolean; points: [conc: number, x: number, y: number][] }[]
  limit: { name: string; value: number; color: string; points: (readonly [number, number])[] } | null
  yMax: number | null
  empty: string | null
}
export function poolChartFacts(s: PoolingScenario, lines: readonly PoolLine[], c: PoolChart): PoolChartFacts {
  return {
    task: s.task,
    model: s.model,
    len: s.len,
    batch: s.batch,
    y: s.metric.id,
    better: c.better,
    series: lines.map((l) => ({ run: l.id, name: l.name, color: swatchColor(l.identity), brand: l.identity.brand, points: l.points.map((p) => [p[2] ?? p[0], p[0], p[1]]) })),
    limit: c.limit
      ? { name: c.limit.name, value: s.limit.asked as number, color: swatchColor({ brand: false, slot: LIMIT_SLOT, shade: 1 }), points: c.limit.points.map((p) => [p[0], p[1]] as const) }
      : null,
    yMax: c.yMax ?? null,
    empty: c.empty ?? null,
  }
}
