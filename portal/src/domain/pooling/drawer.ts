// Embedding and Rerank's run drawer (slice 8 task 5, D161): one drawn run at the chart's input length and request, at one
// concurrency: the same drawer as Text's (explorer/run-drawer.ts), with these tasks' figures and words. Its commands and
// its server are read as Run details reads them (run-method.ts). Pure: run-drawer.tsx only draws what this returns.
// Called a concurrency here, not a batch: on these tasks a batch is the texts of one request.
import { parseShape } from '../../data/shapes'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import { drawerRunNames, measuredText, type DrawerNumbers, type RunDrawerModel } from '../explorer/run-drawer'
import { formatNumber } from '../format'
import { batchCommand, buildRunMethod } from '../run-method'
import { POOL_SEPARATOR, SEPARATOR } from '../separator'
import { markSentences } from './grid'
import { failReason, pointsOf, truncatedTo, type PoolMetric } from './points'
import type { PoolingAsked, PoolingScenario } from './state'
import { poolHead } from './words'

// The run's own name for a length and request ("512/0#1"), which its commands and Run details go by; undefined where it
// has none.
function shapeOf(run: RunSummary, at: { len: number; batch: number }): string | undefined {
  return (run.shapes || []).find((k) => {
    const s = parseShape(k)
    return s.isl === at.len && (s.batch || 1) === at.batch
  })
}

// One figure as the drawer writes it: RPS beside the rate sent where there is one (queries: each user sends one request
// per second).
function figure(m: PoolMetric, p: Point, s: PoolingScenario): string {
  const v = m.value(p)
  const text = formatNumber(v)
  return m.id === 'reqps' && v !== null && s.task === 'embedding' && s.batch === 1 ? `${text} of ${Number(p.conc)} sent` : text
}

// Every metric of the task once, in the metric select's order, then the length the server cut each text to, where it
// did. A failed point has no figures, only its reason and what it still says of the load and the cut, in the grid's words.
function numbersOf(p: Point, s: PoolingScenario): DrawerNumbers {
  const conc = Number(p.conc)
  if (!p.ok) return { conc, failed: { reason: failReason(p) }, rows: [], notes: markSentences(s, p) }
  const cut = truncatedTo(p)
  return {
    conc,
    failed: undefined,
    rows: [
      ...s.metrics.map((m) => ({ label: m.label, text: figure(m, p, s) })),
      ...(cut === undefined ? [] : [{ label: 'Texts cut to', text: `${cut} tokens` }]),
    ],
  }
}

// "7 concurrencies, none failed", "1 concurrency, 1 failed".
function pointCount(points: readonly Point[]): string {
  const failed = points.filter((p) => !p.ok).length
  return `${points.length} ${points.length === 1 ? 'concurrency' : 'concurrencies'}, ${failed ? `${failed} failed` : 'none failed'}`
}

// Undefined unless `drawer` names a drawn run whose file is in. The concurrency shown is Text's rule: the one asked for
// (`b`) where the run measured it, else the first with a recorded command, else the first; one it lacks is said in `note`.
export function poolDrawer(s: PoolingScenario, loaded: ReadonlyMap<string, LoadedRun>, asked: Pick<PoolingAsked, 'drawer' | 'b'>): RunDrawerModel | undefined {
  const { len, batch } = s
  const run = s.drawn.find((r) => r.id === asked.drawer)
  const file = run && loaded.get(run.id)
  if (!run || !file || len === undefined || batch === undefined) return undefined
  // One point for each concurrency: of two records of one, the first, as the chart and the grid read it.
  const points = pointsOf(file.points, { len, batch })
  const own = shapeOf(run, { len, batch })
  const shape = own ?? `${len}/0#${batch}`
  // A run with nothing at this length is asked for it all the same, or its first length's commands would be shown.
  const measured = own === undefined ? { ...run, shapes: [...(run.shapes || []), shape] } : run
  const here = { ...file, points }
  const concs = points.map((p) => Number(p.conc))
  const has = asked.b !== undefined && concs.includes(asked.b)
  const withCommand = buildRunMethod(measured, here, { shape }).picked
  const conc = has ? asked.b : withCommand ? Number(withCommand.conc) : concs[0]
  const at = conc === undefined ? -1 : concs.indexOf(conc)
  const method = buildRunMethod(measured, here, { shape, batch: conc === undefined ? undefined : String(conc) })
  const names = drawerRunNames(s.drawn, POOL_SEPARATOR)
  return {
    run,
    step: 'concurrency',
    title: names[s.drawn.indexOf(run)] as string,
    lines: [poolHead(s).line, [run.kind, measuredText(run, POOL_SEPARATOR), ...(points.length ? [pointCount(points)] : [])].join(SEPARATOR[POOL_SEPARATOR])],
    batches: concs,
    batch: conc,
    note: asked.b !== undefined && !has && conc !== undefined ? `This run has no b${asked.b}; b${conc} is shown.` : undefined,
    previous: at > 0 ? concs[at - 1] : undefined,
    next: at >= 0 && at < concs.length - 1 ? concs[at + 1] : undefined,
    numbers: at >= 0 ? numbersOf(points[at] as Point, s) : undefined,
    method,
    command: conc === undefined ? null : batchCommand(method, String(conc)),
    details: { id: run.id, ...(own === undefined ? {} : { scen: own }), ...(conc === undefined ? {} : { b: String(conc) }) },
  }
}
