// Across releases (D36, D37): every furiosa-llm release that measured this model on RNGD at one count, newest first,
// and the two change figures of the header: the newest release over the previous release drawn, and over the first.
// Pure: the resolver (shown.ts) passes the task's pool and the count; the page passes the points once they are in.
import type { Point, RunSummary } from '../../data/types'
import type { MetricContext, MetricDef } from '../metrics'
import { family } from '../platforms'
import { multipleAtSlo } from '../slo'
import { cmpVer } from '../versions'
import { runAtCount } from './compare'

export interface ReleaseSet {
  // The count drawn: the RNGD count row's (question 3: the counts the newest release has). Undefined with no RNGD run.
  count: number | undefined
  // One run per release, newest first (version order, pre-releases before their release: common.js:112-121).
  runs: readonly RunSummary[]
  // The task's RNGD releases with no such run for this model and shape, newest first (question 4).
  missing: readonly string[]
}

const newestFirst = (a: string, b: string) => cmpVer(b, a)

// The runs Across releases draws (D36): from the task's pool (baseline, no server option changed, newest of each
// identical measurement: generationRuns), this model's RNGD runs at this shape and count, one per release. Where a
// release has a plain run and a layout run at the count, the plain run; where it has only a layout run, that run
// (answer 6, as runAtCount picks a count's run). `missing` lists the releases of the task, on any model, count or
// shape, that have no such run.
export function releaseSet(taskRuns: readonly RunSummary[], model: string, shape: string, count: number | undefined): ReleaseSet {
  if (count === undefined) return { count, runs: [], missing: [] }
  const rngd = taskRuns.filter((r) => family(r.hw) === 'rngd')
  const here = rngd.filter((r) => r.model === model && r.n === count && (r.shapes || []).includes(shape))
  const versions = [...new Set(here.map((r) => r.ver))].sort(newestFirst)
  const runs = versions.flatMap((v) => runAtCount(here.filter((r) => r.ver === v), count) ?? [])
  const drawn = new Set(versions)
  const missing = [...new Set(rngd.map((r) => r.ver))].filter((v) => !drawn.has(v)).sort(newestFirst)
  return { count, runs, missing }
}

// One change figure: newest over an older release at the SLO; the release not measured there (the newest named when
// neither was); or none (the metric has no figure, or the older value is not above zero).
export type Change = { state: 'value'; value: number } | { state: 'not-measured'; version: string } | { state: 'none' }

export interface ReleaseChanges {
  newest: RunSummary
  // The release drawn after the newest; undefined with one release.
  previous: RunSummary | undefined
  // The oldest release drawn, when it is not the previous one (three releases or more).
  first: RunSummary | undefined
  fromPrevious: Change
  sinceFirst: Change
}

const NONE: Change = { state: 'none' }
type Drawn = { run: RunSummary; points: readonly Point[] }

// Newest over older, read as slice 2 reads the multiple (multipleAtSlo): both curves at the SLO on TPS / User whatever
// the chart's X (Codex 6), by the old Explorer's reader (explorer.js:109-113), only for the metrics with a multiple.
function change(newest: Drawn, older: Drawn, y: MetricDef, slo: number, ctx: MetricContext): Change {
  const m = multipleAtSlo(newest.points, older.points, [newest.run, older.run], y, slo, ctx)
  if (m.state === 'value') return m
  if (m.state === 'not-measured') return { state: 'not-measured', version: (m.side === 'rngd' ? newest : older).run.ver }
  return NONE
}

// The two figures of D37 for the runs drawn, newest first, each with its points at the shape. The caller passes every
// release drawn (shown.ts shownChanges waits for every file), so "previous" and "first" are the view's.
export function releaseChanges(shown: readonly Drawn[], y: MetricDef, slo: number, ctx: MetricContext): ReleaseChanges | undefined {
  const [newest, previous] = shown
  if (!newest) return undefined
  const first = shown.length >= 3 ? shown[shown.length - 1] : undefined
  return {
    newest: newest.run,
    previous: previous?.run,
    first: first?.run,
    fromPrevious: previous ? change(newest, previous, y, slo, ctx) : NONE,
    sinceFirst: first ? change(newest, first, y, slo, ctx) : NONE,
  }
}

// "1.04×": two decimals for the release figures (question 2), as the old Releases page writes a change
// (common.js:332-333). The RNGD vs GPU multiple keeps one decimal (slo.ts multipleText).
export function changeText(value: number): string {
  return `${value.toFixed(2)}×`
}
