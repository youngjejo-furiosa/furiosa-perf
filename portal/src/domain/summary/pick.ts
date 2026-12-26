// Which runs RNGD vs GPU compares, from the scenario (state.ts) and the loaded run files (slice 5, plan task 4): each
// model's device count per side, chosen once so every metric compares the same runs, and the run at that count with
// its value, by the old page's rules (summary.js:61-86; D90, D91). Pure.
import { pointsAt } from '../../data/shapes'
import type { LoadedRun, RunSummary } from '../../data/types'
import { bestCount } from '../explorer/compare'
import { byLayout } from '../layout'
import { findRunMetric, type RunMetric, type RunValue } from '../run-metrics'
import type { PoolSide, SummaryScenario } from './state'

// The count of `have` nearest `want` by ratio, ties to the larger (summary.js:71). Explorer's Same count keeps its own
// rule, nearest by difference with ties to the smaller (compare.ts closestCount; D90, question 3). With no count to
// match (a model RNGD did not measure), every distance is unknown and the old sort leaves the largest first.
export function nearestByRatio(want: number | undefined, have: readonly number[]): number | undefined {
  const w = want ?? Number.NaN
  return [...have].sort((a, b) => Math.abs(Math.log(a / w)) - Math.abs(Math.log(b / w)) || b - a)[0]
}

// Which of a side's runs at one count is compared: this page shows the default setup (the user, 24 Dec), so the default
// layout wherever it has a value, zero included (D91); where it has none, the first other layout by name that has one, as
// Explorer picks; a result that holds no value only after those. Two runs of one layout,
// which only two backends of one version can be (versions.ts latestRuns): the last in pool order (summary.js:80-86).
function standing<T extends { run: RunSummary; v: number | null }>(runs: readonly T[]): T | undefined {
  const after = (a: T, b: T) => Number(a.v === null) - Number(b.v === null) || byLayout(a.run.layout, b.run.layout)
  return runs.reduce<T | undefined>((held, x) => (held === undefined || after(x, held) <= 0 ? x : held), undefined)
}

export interface SideCounts {
  rngd?: number
  gpu?: number
}

// Each model's counts per side in the pool, in the order first met (summary.js:63-64).
function countsMet(s: SummaryScenario): Map<string, { rngd: number[]; gpu: number[] }> {
  const ns = new Map<string, { rngd: number[]; gpu: number[] }>()
  for (const { run, side } of s.pool) {
    let c = ns.get(run.model)
    if (!c) ns.set(run.model, (c = { rngd: [], gpu: [] }))
    if (!c[side].includes(run.n)) c[side].push(run.n)
  }
  return ns
}

const pointsOf = (s: SummaryScenario, loaded: ReadonlyMap<string, LoadedRun>, run: RunSummary) =>
  pointsAt((loaded.get(run.id) as LoadedRun).points, s.shape as string)

// Each model's count per side (summary.js:65-79), by the Devices rule applied:
// - Same as RNGD: RNGD's largest count the GPU also measured, else RNGD's largest; the GPU at that count, else its
//   count nearest by ratio, ties to the larger.
// - Best per side: each side's count whose run scores best by TPS per kW at the SLO, ties to the smaller count. At each
//   count only the run that stands for it is scored, so a layout the page wouldn't show never picks the count. Undefined
//   while a run it scores is not loaded.
// - A count: that count on both sides.
export function pickCounts(s: SummaryScenario, loaded: ReadonlyMap<string, LoadedRun>): ReadonlyMap<string, SideCounts> | undefined {
  const dev = s.dev.applied
  if (dev === 'best' && s.toLoad.some((id) => !loaded.has(id))) return undefined
  const ctx = { slo: s.slo, rackKw: s.rackKw, power: s.power }
  // The old page scored by TPS per kW, or by the shown metric where the task has none; Best per side applies only where
  // it has one (D90).
  const score = findRunMetric(s.task ?? '', 'tpkw') ?? s.metric
  const out = new Map<string, SideCounts>()
  for (const [model, c] of countsMet(s)) {
    if (dev === 'match') {
      const rs = [...c.rngd].sort((a, b) => b - a)
      const rn = rs.find((n) => c.gpu.includes(n)) || rs[0]
      out.set(model, withSides(rn, nearestByRatio(rn, c.gpu)))
    } else if (dev === 'best') {
      const by = (side: PoolSide) => {
        const scored = s.pool.filter((p) => p.run.model === model && p.side === side).map(({ run }) => ({ run, v: score.value(pointsOf(s, loaded, run), run, ctx)?.v ?? null }))
        return bestCount(c[side].map((n) => ({ n, value: standing(scored.filter((x) => x.run.n === n))?.v ?? null })))
      }
      out.set(model, withSides(by('rngd'), by('gpu')))
    } else out.set(model, { rngd: dev, gpu: dev })
  }
  return out
}

const withSides = (rngd: number | undefined, gpu: number | undefined): SideCounts => ({
  ...(rngd === undefined ? {} : { rngd }),
  ...(gpu === undefined ? {} : { gpu }),
})

// A side compared: its run, count and value at the shape.
export interface PickedSide {
  run: RunSummary
  n: number
  value: RunValue
}
// A run evaluated at its side's count, with the metric's value, or none (the metric gave nothing).
export interface Evaluated {
  model: string
  side: PoolSide
  run: RunSummary
  value: RunValue | null
}
export interface Compared {
  /** Each model of the pool and its count per side, in the order first met. */
  counts: ReadonlyMap<string, SideCounts>
  /** Each model's run per side at that count: the default layout where it has a value (`standing`). */
  sides: ReadonlyMap<string, { rngd?: PickedSide; gpu?: PickedSide }>
  /** Every run at its side's count, in pool order, with its value. */
  evaluated: readonly Evaluated[]
}

// The runs compared, once every run file of the pool is loaded; undefined before. A run whose metric gives no result at all
// is never one (D91, Codex #1). A model with one side has no comparison and drops (summary.js:89).
export function compareRuns(s: SummaryScenario, loaded: ReadonlyMap<string, LoadedRun>): Compared | undefined {
  if (s.toLoad.some((id) => !loaded.has(id))) return undefined
  const counts = pickCounts(s, loaded) as ReadonlyMap<string, SideCounts>
  const ctx = { slo: s.slo, rackKw: s.rackKw, power: s.power }
  const m: RunMetric = s.metric
  const sides = new Map<string, { rngd?: PickedSide; gpu?: PickedSide }>()
  const evaluated: Evaluated[] = []
  for (const { run, side } of s.pool) {
    if (run.n !== counts.get(run.model)?.[side]) continue
    const value = m.value(pointsOf(s, loaded, run), run, ctx)
    evaluated.push({ model: run.model, side, run, value })
    if (!value) continue
    let x = sides.get(run.model)
    if (!x) sides.set(run.model, (x = {}))
    const held = x[side]
    const picked: PickedSide = { run, n: run.n, value }
    if (!held || standing([held, picked].map((p) => ({ run: p.run, v: p.value.v })))?.run === run) x[side] = picked
  }
  return { counts, sides, evaluated }
}
