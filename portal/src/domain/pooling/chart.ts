// Embedding and Rerank's chart (slice 8 task 3, D156, D157): the metric against concurrency, one line for each run
// drawn, for the kit's ParetoChart, as Text draws it against Concurrency. Identities and names are Text's own
// (series.ts: D39's two shades for each hardware, all lines solid). Pure: pooling-chart.tsx only hands these to the kit.
import type { ParetoChartSeries } from '@furiosa-ai/ui-kit/components'
import type { LoadedRun, RunSummary } from '../../data/types'
import { distinctNames, lineNames, nameList, seriesIdentities, swatchColor, type SeriesIdentity } from '../explorer/series'
import { POOL_SEPARATOR } from '../separator'
import { failReason, pointsOf, type PoolMetric } from './points'
import { poolPoint } from './kit-stand-ins'
import { placesOf, poolMix, sendingOf, undrawnRuns, type PoolMix, type Sending } from './mix'
import { rateSent, type PoolRates } from './rate'
import type { PoolingScenario } from './state'

export interface PoolLine {
  run: RunSummary
  id: string
  name: string // "RNGD ×4, 2026.4.0", in the legend and the read-out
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

// The runs whose files are in, in list order. A failed point, or one without the metric, is no point: never zero. On
// throughput, where the chart would mix runs sent at a set rate with runs sent without one, the kind drawn alone (mix.ts).
export function poolLines(s: PoolingScenario, loaded: Loaded, metric: PoolMetric = s.metric): PoolLine[] {
  const identities = poolIdentities(s)
  const names = lineNames(s.drawn, 'run', POOL_SEPARATOR)
  const short = distinctNames(s.drawn, [], POOL_SEPARATOR)
  const mix = metric.higher ? poolMix(s, loaded) : undefined
  return s.drawn.flatMap((run, i) => {
    const file = loaded.get(run.id)
    if (!file || mix?.undrawn.has(run.id)) return []
    const points = pointsOf(file.points, s)
      .filter((p) => !mix || (sendingOf(rateSent(run, file, p)) ?? mix.kind) === mix.kind)
      .map((p) => poolPoint(Number(p.conc), p.ok ? metric.value(p) : null))
      .filter((p) => p !== undefined)
    return [{ run, id: run.id, name: names[i] as string, shortName: short[i] as string, identity: identities.get(run.id) as SeriesIdentity, points }]
  })
}

// The E2EL limit (D157; the designer, 22 Dec): a reference line, not a run. It is no series, so it has no legend entry, no
// colour of a run's, no markers and no row in the read-out; limit-line.ts and limit-line.tsx draw it over the kit's
// chart until K12. None on a metric where higher is better, and none where no run has a value.
export interface PoolLimit {
  value: number
  name: string // "E2EL limit 0.02 s", written beside the line and said with the chart
}
export function poolLimit(s: PoolingScenario, lines: readonly PoolLine[]): PoolLimit | undefined {
  const { asked, applies } = s.limit
  if (!applies || asked === null || !lines.some((l) => l.points.length)) return undefined
  return { value: asked, name: `E2EL limit ${asked} s` }
}

export interface PoolChart {
  series: ParetoChartSeries[]
  limit: PoolLimit | undefined
  better: 'higher' | 'lower'
  // The Y axis's end, only where the limit is above every value: 5 % above it, as the old page left (embed.js:93), so the
  // limit is not drawn on the plot's edge. Anywhere else the kit's own, which holds every value.
  yMax: number | undefined
  // What the plot says when no run has a value (D163).
  empty: string | undefined
}

const LIMIT_ROOM = 1.05

export function poolChart(s: PoolingScenario, lines: readonly PoolLine[], loaded: Loaded): PoolChart {
  const limit = poolLimit(s, lines)
  const highest = Math.max(...lines.flatMap((l) => l.points.map((p) => p[1])))
  return {
    series: lines.map((l) => ({
      id: l.id,
      name: l.name,
      shortName: l.shortName,
      points: l.points,
      brand: l.identity.brand,
      ...(l.identity.slot === undefined ? {} : { slot: l.identity.slot }),
      shade: l.identity.shade,
    })),
    limit,
    better: s.metric.higher ? 'higher' : 'lower',
    yMax: limit && limit.value > highest ? limit.value * LIMIT_ROOM : undefined,
    empty: lines.some((l) => l.points.length) ? undefined : emptyText(s, lines, loaded),
  }
}

// No line has a point (D163): no run was measured there, or each that was failed at every concurrency, with the reason where
// all give the same one. A run never measured there did not fail, so where there is one, those that failed are named, or
// counted past two, and the rest are said not to be measured, all in one sentence. `there` names the request too where a
// run has this input length on another request.
function emptyText(s: PoolingScenario, lines: readonly PoolLine[], loaded: Loaded): string {
  const runs = lines.map((l) => ({ name: l.shortName, all: loaded.get(l.id)?.points ?? [], points: pointsOf(loaded.get(l.id)?.points ?? [], s) }))
  const measured = runs.filter((r) => r.points.length)
  const there = runs.some((r) => !r.points.length && r.all.some((p) => Number(p.isl) === s.len)) ? 'at this input length and request' : 'at this input length'
  if (!measured.length) return `No ticked run was measured ${there}.`
  // Measured, but without this metric (a run that recorded no p99, say): not a failure.
  const points = measured.flatMap((r) => r.points)
  if (points.some((p) => p.ok)) return `No ticked run has a value for ${s.metric.label} at this input length.`
  const [reason, ...others] = new Set(points.map(failReason))
  const why = `${reason === undefined || others.length ? '' : `: ${reason.replace(/\.$/, '')}`}.`
  const n = measured.length
  if (n === runs.length) return `Every run failed at this input length${why}`
  if (n > 2) return `Only ${n} of the ${runs.length} ticked runs were measured ${there}, and all ${n} failed${why}`
  const names = nameList(measured.map((r) => r.name))
  return n === 2 ? `Only ${names} were measured ${there}, and both failed${why}` : `Only ${names} was measured ${there}, and it failed${why}`
}

// Runs whose lines are the same at every concurrency hide one another (D156): RPS is the rate sent for every
// run held to one that keeps up. Each group named in list order; undefined where no two are the same.
export function overlapNote(lines: readonly PoolLine[]): string | undefined {
  const same = new Map<string, string[]>()
  for (const l of lines) {
    if (!l.points.length) continue
    const key = JSON.stringify(l.points)
    same.set(key, [...(same.get(key) ?? []), l.shortName])
  }
  const [first, ...rest] = [...same.values()].filter((g) => g.length > 1).map((g) => nameList(g))
  if (first === undefined) return undefined
  return `${first} have the same values here, so their lines overlap.${rest.map((g) => ` So do ${g}.`).join('')}`
}

// The longest overlap sentence any metric of the task brings at any request and input length the drawn runs have: its room
// is kept in the caption whichever is chosen, so choosing another moves nothing under the chart (D168), not even one
// where every run failed. `here`: at the request and input length shown alone, the room a narrow page keeps.
export function overlapRoom(s: PoolingScenario, loaded: Loaded, here = false): string | undefined {
  const notes = (here ? [{}] : placesOf(s, loaded)).flatMap((at) => s.metrics.flatMap((m) => overlapNote(poolLines({ ...s, ...at }, loaded, m)) ?? []))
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
  limit: PoolLimit | null
  yMax: number | null
  empty: string | null
  // Which runs were sent at a rate here, and whether the chart mixes them with runs sent without one (rate.ts).
  rates: PoolRates
  // Only on a chart that mixes the two: the kind throughput draws, whose it is, and the runs not drawn on this metric (mix.ts).
  mix?: { kind: Sending; by: string; undrawn: string[] }
}
export function poolChartFacts(s: PoolingScenario, lines: readonly PoolLine[], c: PoolChart, rates: PoolRates, mix?: PoolMix): PoolChartFacts {
  return {
    task: s.task,
    model: s.model,
    len: s.len,
    batch: s.batch,
    y: s.metric.id,
    better: c.better,
    series: lines.map((l) => ({ run: l.id, name: l.name, color: swatchColor(l.identity), brand: l.identity.brand, points: l.points.map((p) => [p[2] ?? p[0], p[0], p[1]]) })),
    limit: c.limit ?? null,
    yMax: c.yMax ?? null,
    empty: c.empty ?? null,
    rates,
    ...(mix ? { mix: { kind: mix.kind, by: mix.by.id, undrawn: [...undrawnRuns(s, mix)] } } : {}),
  }
}
