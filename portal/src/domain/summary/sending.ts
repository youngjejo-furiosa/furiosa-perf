// A pair whose two runs were sent differently on Embedding or Rerank (the user's rule, 23 Dec; pooling/mix.ts has Explorer's
// half): requests at a set rate on one side, as fast as they were answered on the other. Throughput draws one kind, RNGD's;
// latency draws both. No multiple is between the two, and the model's ranking uses none. How a run was sent is read from
// each point's own record; a run whose rate isn't recorded makes no such pair by itself. Pure.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import { hardwareLabel } from '../platforms'
import { sendingOf, unrecordedSentences, type Sending } from '../pooling/mix'
import { rateSent } from '../pooling/rate'
import { sideCount } from './rank'
import type { SummaryScenario } from './state'

type Loaded = ReadonlyMap<string, LoadedRun>
// The ways a run's points there were sent; `undefined`, where a point's isn't recorded.
type Ways = ReadonlySet<Sending | undefined>

export interface PairMix {
  // The kind throughput draws: RNGD's; where RNGD was sent both ways, the GPU's one way, else a set rate.
  kind: Sending
  rngd: Ways
  gpu: Ways
  // Whether throughput draws the GPU: it has a point of that kind, or one whose rate isn't recorded.
  gpuDrawn: boolean
  // Whether throughput draws a point, and whether the two sides' points at a concurrency may be compared.
  draws(run: RunSummary, p: Point): boolean
  like(conc: number): boolean
}

export const isPoolTask = (task: string | undefined): boolean => task === 'embedding' || task === 'rerank'

// The one way a run's recorded points were sent; none where they were sent both ways, or none is recorded.
const oneWay = (w: Ways): Sending | undefined => (w.has('rated') === w.has('none') ? undefined : w.has('rated') ? 'rated' : 'none')

// Undefined where the pair doesn't mix the two. A failed point is not drawn, so it doesn't count.
export function pairMix(s: Pick<SummaryScenario, 'task' | 'shape' | 'metric'>, loaded: Loaded, rngd: RunSummary, gpu: RunSummary): PairMix | undefined {
  const { task, shape } = s
  if (!isPoolTask(task) || shape === undefined) return undefined
  const wayOf = (run: RunSummary, p: Point) => sendingOf(rateSent(run, loaded.get(run.id) as LoadedRun, p))
  const read = (run: RunSummary) => {
    const points = pointsAt(loaded.get(run.id)?.points ?? [], shape).filter((p) => p.ok)
    return { points, ways: new Set(points.map((p) => wayOf(run, p))) }
  }
  const [r, g] = [read(rngd), read(gpu)]
  const has = (kind: Sending) => r.ways.has(kind) || g.ways.has(kind)
  if (!has('rated') || !has('none')) return undefined
  const kind = oneWay(r.ways) ?? oneWay(g.ways) ?? 'rated'
  const at = (x: ReturnType<typeof read>, run: RunSummary, conc: number) => {
    const p = x.points.find((q) => q.conc === conc)
    return p && wayOf(run, p)
  }
  return {
    kind,
    rngd: r.ways,
    gpu: g.ways,
    gpuDrawn: g.ways.has(kind) || g.ways.has(undefined),
    draws: (run, p) => (wayOf(run, p) ?? kind) === kind,
    like: (conc) => {
      const way = at(r, rngd, conc)
      return way !== undefined && way === at(g, gpu, conc) && (!s.metric.higher || way === kind)
    },
  }
}

interface Named {
  model: string
  rngd: { run: RunSummary; n: number }
  gpu: { run: RunSummary; n: number }
}

// The caption's sentence for the picked model, on a metric where higher is better (throughput) or not (latency). A side
// with points whose rate isn't recorded is never said to be sent one way throughout, and points left out are said to be.
export function pairSentence(row: Named, mix: Pick<PairMix, 'kind' | 'rngd' | 'gpu' | 'gpuDrawn'>, higher: boolean): string {
  const [r, g] = [{ name: `RNGD ${sideCount(row.rngd)}`, ways: mix.rngd }, { name: `${hardwareLabel(row.gpu.run.hw)} ${sideCount(row.gpu)}`, ways: mix.gpu }]
  const sides = [r, g]
  const names = (is: (w: Ways) => boolean) => sides.filter((x) => is(x.ways)).map((x) => x.name)
  const both = (w: Ways) => w.has('rated') && w.has('none')
  const known = (w: Ways) => w.has('rated') || w.has('none')
  const how = (w: Ways) => (both(w) ? 'at a set rate at some points and as fast as it answered at others' : `${w.has('rated') ? 'at a set rate' : 'as fast as it answered'}${w.has(undefined) ? ' at some points' : ''}`)
  // "RNGD ×4 was sent requests at a set rate, H100 80GB HBM3 ×1 as fast as it answered", of the sides with a rate recorded.
  const sent = sides.filter((x) => known(x.ways)).map((x, i) => `${x.name} ${i ? '' : 'was sent requests '}${how(x.ways)}`).join(', ')
  const parts: string[] = []
  if (!higher) {
    // A batch can be sent alike only where both sides have points sent one way.
    const alike = (['rated', 'none'] as const).some((way) => mix.rngd.has(way) && mix.gpu.has(way))
    if (!alike) parts.push(`For ${row.model}, ${sent}, so there is no multiple.`)
    else parts.push(`For ${row.model}, ${sent}.`, `A batch has a multiple only where both ${sides.some((x) => x.ways.has(undefined)) ? 'are recorded as' : 'were'} sent the same way.`)
  } else if (!mix.gpuDrawn) parts.push(`${g.name} isn't drawn for ${row.model}: ${sent}.`)
  else {
    const kept = `sent ${mix.kind === 'rated' ? 'at a set rate' : 'as fast as they were answered'}`
    // The points whose rate isn't recorded are drawn too.
    parts.push(sides.some((x) => x.ways.has(undefined)) ? `For ${row.model}, the points drawn are those ${kept} and those whose rate isn't recorded.` : `For ${row.model}, only the points ${kept} are drawn.`)
    const two = names(both)
    if (two.length) parts.push(`${two.join(' and ')} ${two.length > 1 ? 'were' : 'was'} sent requests both ways.`)
    for (const x of sides) if (known(x.ways) && !x.ways.has(mix.kind)) parts.push(`Some points of ${x.name} were sent ${how(new Set(x.ways.has('rated') ? ['rated'] : ['none']))} and aren't drawn.`)
  }
  return [...parts, ...unrecordedSentences(names((w) => !known(w)), names((w) => known(w) && w.has(undefined)))].join(' ')
}

// The longest that sentence gets for any model shown, on either kind of metric, at any shape its two runs were measured at:
// the caption keeps its room, so choosing a model, metric or shape moves nothing. Undefined where none of them brings one.
export function pairRoom(s: Pick<SummaryScenario, 'task' | 'metric'>, loaded: Loaded, rows: readonly Named[]): string | undefined {
  if (!isPoolTask(s.task)) return undefined
  const said = rows.flatMap((row) => {
    const pair = [row.rngd.run, row.gpu.run]
    const shapes = new Set(pair.flatMap((run) => (loaded.get(run.id)?.points ?? []).map((p) => `${p.isl}/0#${p.batch}`)))
    return [...shapes].flatMap((shape) => {
      const mix = pairMix({ ...s, shape }, loaded, row.rngd.run, row.gpu.run)
      return mix ? [pairSentence(row, mix, true), pairSentence(row, mix, false)] : []
    })
  })
  return said.sort((a, b) => b.length - a.length)[0]
}
