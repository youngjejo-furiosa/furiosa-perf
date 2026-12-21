// For tests only: what the Releases page should show for one address, worked out from the source data alone (the
// index and the run files of a reference set) by the old page's rules (releases.js:16-109; D131-D138), written again here
// in their own terms on source-oracle.testing.ts. It imports nothing from the Releases domain, so source.test.ts and
// arrows.test.ts can hold the domain's grid to it. The shapes' order alone is taken from the page (a control's fact).
import type { Point, RunSummary } from '../../data/types'
import type { RawSettings } from '../../settings/types'
import { aboveZeroOr, bandOf, generationRunsOf, geometricMean, isRngd, olderFirst, pointsOfShape, SOURCE_METRICS, type SourceMetric, type Valued } from '../source-oracle.testing'
import { SETS, type SetName } from './releases.testing'

const TASK_ORDER = ['text', 'image-text'] as const
// The server flags a head names (releases.js:4); any other flag as it is.
const FLAG_NAME: Readonly<Record<string, string>> = { 'enable-overlap-scheduling': 'overlap', 'experimental-enable-npu-sampling': 'npu-sampling' }

// ---- what the source says, for one address ---------------------------------------------------------------------------

export interface Row {
  key: string
  model: string
  n: number
  measured: string[]
  cells: Map<string, { run: RunSummary; v: number; ge: boolean }>
  steps: Map<string, { k: number; previous: string }>
  total: { k: number; first: string; last: string }
}
export interface Expected {
  task: string | undefined
  dev: 'all' | number
  shape: string | undefined
  metric: string
  m: SourceMetric
  slo: number
  rackKw: number
  kw: number
  view: 'table' | 'arrows' | 'per-batch'
  versions: string[]
  name(v: string): string
  heads: { version: string; short: string; month: string; added: string[] }[]
  rows: Map<string, Row>
  dropped: string[]
  /** Every run loaded (its index entry lists the shape): its value at the shape, null for none. */
  values: Map<string, Valued | null>
  counts: { version: string; up: number; down: number; compared: number }[]
  points(run: RunSummary): Point[]
}

const own = (settings: RawSettings, key: string): string | undefined => (Object.hasOwn(settings, key) ? settings[key] : undefined)

export function sourceOf(set: SetName, settings: RawSettings, fallbackShape: string | undefined): Expected {
  const { index, file } = SETS[set]
  const rngd = generationRunsOf(index.runs).filter((r) => isRngd(r.hw))
  const tasks = TASK_ORDER.filter((t) => rngd.some((r) => r.task === t))
  const askedTask = own(settings, 'task')
  const task = tasks.find((t) => t === askedTask) ?? tasks[0]
  const ofTask = rngd.filter((r) => r.task === task)
  // Devices: the address's count read as a number ("04" is 4), when the task has runs at it; else every count.
  const counts = new Set(ofTask.map((r) => r.n))
  const askedDev = own(settings, 'dev')
  const dev: 'all' | number = askedDev && counts.has(Number(askedDev)) ? Number(askedDev) : 'all'
  const selected = ofTask.filter((r) => dev === 'all' || r.n === dev)
  // The shape: as asked when a selected run lists it, else 1024/1024, else the one the page settled on (the shapes'
  // order is a control's fact, held by state.test.ts).
  const offered = new Set(selected.flatMap((r) => r.shapes ?? []))
  const askedShape = own(settings, 'scen')
  const shape = askedShape && offered.has(askedShape) ? askedShape : offered.has('1024/1024') ? '1024/1024' : fallbackShape && offered.has(fallbackShape) ? fallbackShape : undefined
  const askedMetric = own(settings, 'metric')
  const metric = askedMetric !== undefined && Object.hasOwn(SOURCE_METRICS, askedMetric) ? askedMetric : 'tpkw'
  const m = SOURCE_METRICS[metric] as SourceMetric
  const slo = aboveZeroOr(own(settings, 'slo'), 20)
  const rackKw = aboveZeroOr(own(settings, 'rack'), 15)
  const kw = aboveZeroOr(own(settings, 'kw_rngd'), 3)
  const view = m.perBatch ? 'per-batch' : own(settings, 'view') === 'arrows' ? 'arrows' : 'table'

  const byShape = new Map<string, Point[]>()
  const points = (run: RunSummary) => {
    let p = byShape.get(run.id)
    if (!p) byShape.set(run.id, (p = shape === undefined ? [] : pointsOfShape(file(run.id).points, shape)))
    return p
  }
  const values = new Map<string, Valued | null>()
  const building = new Map<string, { model: string; n: number; cells: Map<string, { run: RunSummary; v: number; ge: boolean }> }>()
  const flags = new Map<string, Set<string>>()
  const earliest = new Map<string, string>()
  const seen = new Set<string>()
  for (const run of selected) {
    if (shape === undefined || !(run.shapes ?? []).includes(shape)) continue
    const pts = points(run)
    const value = pts.length ? m.value(pts, run, { slo, rackKw, serverKw: (hw) => (isRngd(hw) ? kw : undefined) }) : null
    values.set(run.id, value)
    if (!value || value.v === null || !(value.v > 0)) continue
    seen.add(run.ver)
    const key = `${run.model}|${run.n}`
    const row = building.get(key) ?? { model: run.model, n: run.n, cells: new Map() }
    row.cells.set(run.ver, { run, v: value.v, ge: value.ge })
    building.set(key, row)
    const f = flags.get(run.ver) ?? new Set<string>()
    for (const x of run.flags ?? []) f.add(x)
    flags.set(run.ver, f)
    if (run.date && (!earliest.has(run.ver) || run.date < (earliest.get(run.ver) as string))) earliest.set(run.ver, run.date)
  }
  const versions = [...seen].sort(olderFirst)
  const years = new Set(versions.map((v) => /^(\d{4})\./.exec(v)?.[1]))
  const name = (v: string) => (years.size > 1 ? v : v.replace(/^\d{4}\./, ''))
  // The newer release over the older, oriented so above 1 is better: per batch where the metric reads one, else the
  // two values.
  const over = (row: { cells: Row['cells'] }, older: string, newer: string) => {
    const a = row.cells.get(older) as { run: RunSummary; v: number }
    const b = row.cells.get(newer) as { run: RunSummary; v: number }
    const perBatch = m.perBatch ? geometricMean(m, points(a.run), a.run, points(b.run), b.run) : null
    return perBatch ?? (m.higher ? b.v / a.v : a.v / b.v)
  }
  const rows = new Map<string, Row>()
  const dropped: string[] = []
  for (const [key, row] of building) {
    const measured = versions.filter((v) => row.cells.has(v))
    if (measured.length < 2) {
      dropped.push(key)
      continue
    }
    const steps = new Map<string, { k: number; previous: string }>()
    for (let i = 1; i < measured.length; i++) steps.set(measured[i] as string, { k: over(row, measured[i - 1] as string, measured[i] as string), previous: measured[i - 1] as string })
    const first = measured[0] as string
    const last = measured[measured.length - 1] as string
    rows.set(key, { key, model: row.model, n: row.n, measured, cells: row.cells, steps, total: { k: over(row, first, last), first, last } })
  }
  const heads = versions.map((v, i) => {
    const before = i ? (flags.get(versions[i - 1] as string) ?? new Set()) : new Set()
    const added = [...(flags.get(v) ?? [])].sort().filter((f) => !before.has(f)).map((f) => `+${FLAG_NAME[f] ?? f}`)
    return { version: v, short: name(v), month: (earliest.get(v) ?? '').slice(0, 7), added }
  })
  const countRows = versions.map((v) => {
    const marks = [...rows.values()].flatMap((r) => (r.steps.has(v) ? [bandOf((r.steps.get(v) as { k: number }).k)] : []))
    return { version: v, up: marks.filter((x) => x === 'up').length, down: marks.filter((x) => x === 'down').length, compared: marks.length }
  })
  return { task, dev, shape, metric, m, slo, rackKw, kw, view, versions, name, heads, rows, dropped, values, counts: countRows, points }
}
