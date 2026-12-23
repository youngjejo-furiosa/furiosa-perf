// A chart that mixes runs sent at a set rate with runs sent without one (the user's rule, 23 Dec). A run held to a rate
// can't show what it could answer, so on throughput (Total TPS, RPS, Pairs / s) only one kind is drawn; latency and Run
// duration draw both and say which was sent how. No multiple is between the two. A run whose rate isn't recorded makes
// no mix by itself; on a mixed chart it is drawn, and gets no multiple. Read from each point's own record (rate.ts).
import type { LoadedRun, RunSummary } from '../../data/types'
import { distinctNames, nameList } from '../explorer/series'
import { family } from '../platforms'
import { POOL_SEPARATOR } from '../separator'
import { poolRates, type PoolRates, type RateSent } from './rate'
import type { PoolingScenario } from './state'

type Loaded = ReadonlyMap<string, LoadedRun>
type Place = Pick<PoolingScenario, 'drawn' | 'len' | 'batch'>

export type Sending = 'rated' | 'none'
// How a point was sent, its rate aside; undefined where it isn't recorded.
export const sendingOf = (rate: RateSent): Sending | undefined => (rate === 'unknown' ? undefined : rate === 'none' ? 'none' : 'rated')

export interface PoolMix {
  // The kind throughput draws: the first ticked RNGD run's; with none, the first ticked run's. A run sent both ways
  // counts as sent at a set rate.
  kind: Sending
  by: RunSummary
  // The runs with a point that counts, by ID: every such point at a set rate, every one without, some of each; and
  // those with one whose rate isn't recorded, which can be in one of the first three too.
  rated: readonly string[]
  without: readonly string[]
  both: readonly string[]
  unknown: readonly string[]
  // Those throughput leaves out: every point they have there was sent the other way.
  undrawn: ReadonlySet<string>
}

// Undefined where the chart doesn't mix the two. A failed point is no line's, so it doesn't count.
export function poolMix(s: Place, loaded: Loaded): PoolMix | undefined {
  const rates = poolRates(s, loaded, (p) => p.ok)
  if (!rates.mixed) return undefined
  const known = s.drawn.filter((r) => rates.rated.includes(r.id) || rates.without.includes(r.id))
  const by = (known.find((r) => family(r.hw) === 'rngd') ?? known[0]) as RunSummary
  const kind: Sending = rates.rated.includes(by.id) ? 'rated' : 'none'
  const both = rates.rated.filter((id) => rates.without.includes(id))
  const only = (ids: readonly string[]) => ids.filter((id) => !both.includes(id))
  const [rated, without] = [only(rates.rated), only(rates.without)]
  return { kind, by, rated, without, both, unknown: rates.unknown, undrawn: new Set((kind === 'rated' ? without : rated).filter((id) => !rates.unknown.includes(id))) }
}

// The runs ticked and not drawn on the metric shown, and what the list says beside each.
export const NOT_DRAWN = 'Not drawn, tested differently'
const NO_RUN: ReadonlySet<string> = new Set()
export const undrawnRuns = (s: Pick<PoolingScenario, 'metric'>, mix: PoolMix | undefined): ReadonlySet<string> => (mix && s.metric.higher ? mix.undrawn : NO_RUN)

// How the points the chart draws were sent, for "How this is calculated": on throughput, the kind drawn alone.
export function drawnRates(s: PoolingScenario, loaded: Loaded, mix: PoolMix | undefined): PoolRates {
  return mix && s.metric.higher ? poolRates(s, loaded, (_, rate) => (sendingOf(rate) ?? mix.kind) === mix.kind) : poolRates(s, loaded)
}

// Every request and input length the drawn runs have.
export function placesOf(s: Pick<PoolingScenario, 'drawn'>, loaded: Loaded): { len: number; batch: number }[] {
  return [...new Map(s.drawn.flatMap((r) => (loaded.get(r.id)?.points ?? []).map((p) => [`${p.isl}#${p.batch}`, { len: Number(p.isl), batch: Number(p.batch) }] as const))).values()]
}

// The runs some metric, request or length leaves undrawn: the list keeps the reason's line for each, so choosing one of
// those moves nothing in it.
export function everUndrawn(s: PoolingScenario, loaded: Loaded): ReadonlySet<string> {
  return new Set(placesOf(s, loaded).flatMap((at) => [...(poolMix({ ...s, ...at }, loaded)?.undrawn ?? [])]))
}

// Runs' names as a sentence's subject: one that holds a comma ("RNGD ×4, measured 1 Dec 2026") is closed by one.
const closed = (name: string) => (name.includes(',') ? `${name},` : name)
const subject = (names: readonly string[]) => (names.length < 3 ? names.map(closed).join(' and ') : closed(nameList(names)))
const were = (names: readonly string[]) => (names.length > 1 ? 'were' : 'was')

// What isn't recorded: of runs with no point whose rate is, and of runs with some. Both pages' (summary/sending.ts).
export function unrecordedSentences(whole: readonly string[], partly: readonly string[]): string[] {
  return [
    ...(whole.length ? [`How ${subject(whole)} ${were(whole)} sent isn't recorded.`] : []),
    ...(partly.length ? [`How some points of ${subject(partly)} were sent isn't recorded.`] : []),
  ]
}

// The sentence under a mixed chart, on a metric where higher is better (throughput) or not (latency, Run duration). A
// run with points whose rate isn't recorded is never said to be sent one way throughout.
export function mixSentence(s: Pick<PoolingScenario, 'drawn'>, mix: PoolMix, higher: boolean): string {
  const all = distinctNames(s.drawn, [], POOL_SEPARATOR)
  const named = (ids: Iterable<string>) => {
    const set = new Set(ids)
    return s.drawn.flatMap((r, i) => (set.has(r.id) ? [all[i] as string] : []))
  }
  const unknown = (id: string) => mix.unknown.includes(id)
  const known = (id: string) => !unknown(id)
  const how = (kind: Sending, names: readonly string[]) => (kind === 'rated' ? 'at a set rate' : `as fast as ${names.length > 1 ? 'they' : 'it'} answered`)
  const recorded = [...mix.rated, ...mix.without, ...mix.both]
  const parts: string[] = []
  if (higher) {
    const [by] = named([mix.by.id]) as [string]
    const rated = mix.kind === 'rated'
    const other: Sending = rated ? 'none' : 'rated'
    // The points whose rate isn't recorded are drawn too.
    if (mix.both.includes(mix.by.id) || unknown(mix.by.id))
      parts.push(`Drawn: the points sent ${rated ? 'at a set rate' : 'as fast as they were answered'}${mix.unknown.length ? " and those whose rate isn't recorded" : ''}.`)
    else parts.push(`Drawn: the runs sent ${rated ? 'at a set rate' : 'requests as fast as they answered'}, as ${closed(by)} was${mix.unknown.length ? ", and points whose rate isn't recorded" : ''}.`)
    const left = named(mix.undrawn)
    if (left.length) parts.push(`${subject(left)} ${were(left)} sent requests ${how(other, left)}.`)
    // Drawn without some of their points: all the others of a run whose every rate is recorded.
    const others = named(mix.both.filter(known))
    if (others.length) parts.push(`The other points of ${subject(others)} were sent ${how(other, others)}.`)
    const some = named([...mix.both, ...(rated ? mix.without : mix.rated)].filter(unknown))
    if (some.length) parts.push(`Some points of ${subject(some)} were sent ${how(other, some)} and aren't drawn.`)
  } else {
    const [rated, without] = [named(mix.rated.filter(known)), named(mix.without.filter(known))]
    const was = (kind: Sending, names: readonly string[]) => `${subject(names)} ${were(names)} sent requests ${how(kind, names)}`
    if (rated.length && without.length) parts.push(`${was('rated', rated)}, ${subject(without)} ${how('none', without)}.`)
    else if (rated.length) parts.push(`${was('rated', rated)}.`)
    else if (without.length) parts.push(`${was('none', without)}.`)
    const [some, others] = [named(mix.rated.filter(unknown)), named(mix.without.filter(unknown))]
    if (some.length) parts.push(`${was('rated', some)} at some points.`)
    if (others.length) parts.push(`${was('none', others)} at some points.`)
    const both = named(mix.both)
    if (both.length) parts.push(`${was('rated', both)} at some points and ${how('none', both)} at others.`)
  }
  return [...parts, ...unrecordedSentences(named(mix.unknown.filter((id) => !recorded.includes(id))), named(mix.unknown.filter((id) => recorded.includes(id))))].join(' ')
}

// The longest of those sentences any metric, request or input length brings, whose room the caption keeps (as chart.ts
// overlapRoom); `here`: at the request and length shown alone, the room a narrow page keeps.
export function mixRoom(s: PoolingScenario, loaded: Loaded, here = false): string | undefined {
  const said = (here ? [{}] : placesOf(s, loaded)).flatMap((at) => {
    const mix = poolMix({ ...s, ...at }, loaded)
    return mix ? [mixSentence(s, mix, true), mixSentence(s, mix, false)] : []
  })
  return said.sort((a, b) => b.length - a.length)[0]
}
