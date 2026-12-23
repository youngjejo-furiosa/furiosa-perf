// Explorer against its source data (source-data checks, 21 Dec; briefs/source-data-checks.md). On every reference link
// of the Explorer sample (explorer-old.sample.json's addresses), what the domain gives the page for the runs shown (the
// chart's points, the Batches table and the lines under it, the header's multiple at the SLO, and the run drawer) is
// compared with what the run files say, read again here and in source-oracle.testing.ts. The link's captured facts
// (curves, cells, multiples) are never opened: only its address and the runs it shows, which are selection facts held
// by shown.test.ts and compare.test.ts.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, Point, RunFile, RunSummary } from '../../data/types'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import { OLD, points as shapePoints, run as indexRun } from '../explorer-samples.testing'
import { explorerMetrics, findMetric, scaleOf, type AxisId, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { multipleAtSlo, multipleText } from '../slo'
import { agree, aboveZeroOr, backendName, figure, hardwareName, pointsOfShape, serverKwOf } from '../source-oracle.testing'
import { batchesFailureText, batchesSloText, buildBatches } from './batches'
import { buildRunDrawer } from './run-drawer'
import { buildSeries, toParetoSeries } from './series'

const FILES = runsSample as unknown as Record<string, RunFile>
const LOADED = (id: string): LoadedRun => decodeRunFile(FILES[id] as RunFile)

// ---- the page's readings, each written once ----------------------------------------------------------------------

const recorded = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const orNone = (v: number): number | null => (Number.isFinite(v) ? v : null)
// A total as measured, or × 8 ÷ devices per 8-card server; a missing cell stays missing.
const total = (v: unknown, run: RunSummary, per8: boolean) => (v === null || v === undefined ? null : per8 ? orNone((Number(v) * 8) / run.n) : recorded(v))
// Each metric at one batch: `per8` reads totals per 8-card server; `kw` is the run's 8-card server power.
const Y: Readonly<Record<string, (p: Point, run: RunSummary, per8: boolean, kw: number | undefined) => number | null>> = {
  tps_kw: (p, run, _, kw) => (kw ? orNone((8 * (Number(p.out) / run.n)) / kw) : null),
  tpw: (p) => (Number(p.power) > 0 ? orNone(Number(p.out) / Number(p.power)) : null),
  out: (p, run, per8) => total(p.out, run, per8),
  total: (p, run, per8) => total(p.total, run, per8),
  power: (p, run, per8) => total(p.power, run, per8),
  ttft50: (p) => recorded(p.ttft50),
  ttft99: (p) => recorded(p.ttft99),
  tpot50: (p) => recorded(p.tpot50),
  tpot99: (p) => recorded(p.tpot99),
}
const X: Readonly<Record<AxisId, (p: Point) => number | null>> = {
  tps_user: (p) => orNone(Number(p.out) / Number(p.conc)),
  conc: (p) => recorded(p.conc),
}
// The metrics with a multiple at the SLO: the efficiencies and Output TPS.
const HAS_MULTIPLE = new Set(['tps_kw', 'tpw', 'out'])
const DEVICE_TOTALS = new Set(['out', 'total', 'power'])
const reasonOf = (p: Point) => {
  const r = p.raw['fail_reason']
  return r === undefined || r === null || r === '' || r === false ? undefined : String(r)
}
// A curve on TPS per user: the OK batches with a value, in TPS-per-user order; the pair holding the SLO, ends included.
function pairAt(pts: readonly Point[], y: (p: Point) => number | null, slo: number) {
  const line = pts
    .filter((p) => p.ok)
    .map((p) => ({ x: X.tps_user(p), y: y(p), conc: Number(p.conc) }))
    .filter((c): c is { x: number; y: number; conc: number } => c.x !== null && c.y !== null)
    .sort((a, b) => a.x - b.x)
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as (typeof line)[number]
    const b = line[i] as (typeof line)[number]
    if (a.x <= slo && slo <= b.x) return { line, a, b, at: a.y + ((b.y - a.y) * (slo - a.x)) / (b.x - a.x || 1) }
  }
  return { line }
}

// ---- the links, and what the domain gives for each ---------------------------------------------------------------

interface Case {
  label: string
  shape: string
  x: AxisId
  y: string
  slo: number
  per8(metric: string): boolean
  kw: (hw: string) => number | undefined
  ctx: MetricContext
  shown: RunSummary[]
  /** Each shown run's points at the shape, from its file, in concurrency order. */
  pts(run: RunSummary): Point[]
}
const CASES: Case[] = OLD.links
  .filter((l) => l.y !== 'custom')
  .map((l) => {
    const files = new Map(l.shown.map((id) => [id, pointsOfShape(LOADED(id).points, l.shape)]))
    const asked8 = l.settings.scale === '8card'
    return {
      label: l.name,
      shape: l.shape,
      x: l.x as AxisId,
      y: l.y,
      slo: aboveZeroOr(l.settings.slo, 20),
      per8: (m: string) => asked8 && DEVICE_TOTALS.has(l.y) && DEVICE_TOTALS.has(m),
      kw: serverKwOf(l.settings),
      ctx: { serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) },
      shown: l.shown.map(indexRun),
      pts: (run: RunSummary) => files.get(run.id) as Point[],
    }
  })
const shownOf = (c: Case) => c.shown.map((run) => ({ run, points: shapePoints(run.id, c.shape) }))
const yOf = (c: Case, id: string, run: RunSummary) => (p: Point) => (Y[id] as (typeof Y)[string])(p, run, c.per8(id), c.kw(run.hw))
const METRIC_IDS = explorerMetrics()
  .map((m) => m.id)
  .filter((id) => id !== 'custom')

const COMPARED: Record<string, number> = {}
function family(check: (c: Case, same: (fact: string, got: unknown, want: unknown) => void, near: (fact: string, got: number | null | undefined, want: number | null) => void) => void) {
  const found: string[] = []
  let compared = 0
  for (const c of CASES) {
    const same = (fact: string, got: unknown, want: unknown) => {
      compared++
      if (JSON.stringify(got) !== JSON.stringify(want)) found.push(`${c.label}: ${fact}: got ${JSON.stringify(got)}, the source gives ${JSON.stringify(want)}`)
    }
    const near = (fact: string, got: number | null | undefined, want: number | null) => {
      compared++
      if (!agree(got, want)) found.push(`${c.label}: ${fact}: got ${got}, the source gives ${want}`)
    }
    check(c, same, near)
  }
  const name = (expect.getState().currentTestName ?? '').split(' > ').pop() ?? ''
  COMPARED[name.split(':')[0] as string] = compared
  return found
}

describe('Explorer against the source data: every reference link', () => {
  it("values: every point the chart plots, every Batches cell for every metric, and the header's multiple at the SLO (12 significant digits)", () => {
    const found = family((c, same, near) => {
      // The chart: each run's OK batches with a value on both axes, in batch order.
      const series = toParetoSeries(buildSeries(shownOf(c), c.x, findMetric(c.y) as MetricDef, c.ctx))
      for (const run of c.shown) {
        const y = yOf(c, c.y, run)
        const want = c.pts(run).flatMap((p) => {
          const vx = X[c.x](p)
          const vy = y(p)
          return p.ok && vx !== null && vy !== null ? [[vx, vy, Number(p.conc)]] : []
        })
        const got = series.find((s) => s.id === run.id)?.points ?? []
        same(`${run.id}: the batches plotted`, got.map((q) => q[2]), want.map((q) => q[2]))
        want.forEach((q, i) => {
          near(`${run.id} b${q[2]}: x`, got[i]?.[0], q[0] as number)
          near(`${run.id} b${q[2]}: y`, got[i]?.[1], q[1] as number)
        })
      }
      // Batches, for every metric: a value where the run has an OK batch.
      for (const id of METRIC_IDS) {
        const b = buildBatches(shownOf(c), findMetric(id) as MetricDef, true, c.slo, c.ctx)
        for (const row of b.rows)
          b.columns.forEach((col, i) => {
            const run = c.shown.find((r) => r.id === col.runId) as RunSummary
            const p = c.pts(run).find((q) => Number(q.conc) === row.conc)
            const cell = row.cells[i]
            if (p?.ok) near(`${id} ${run.id} b${row.conc}`, cell?.kind === 'value' ? cell.value : undefined, yOf(c, id, run)(p))
          })
      }
      // The multiple: RNGD's value at the SLO over the other run's, both read on TPS per user.
      const rngd = c.shown.find((r) => r.hw.includes('RNGD'))
      const other = c.shown.find((r) => !r.hw.includes('RNGD'))
      if (!rngd || !other || c.shown.length !== 2) return
      const got = multipleAtSlo(c.pts(rngd), c.pts(other), [rngd, other], findMetric(c.y) as MetricDef, c.slo, c.ctx)
      const r = pairAt(c.pts(rngd), yOf(c, c.y, rngd), c.slo).at
      const g = pairAt(c.pts(other), yOf(c, c.y, other), c.slo).at
      const want = !HAS_MULTIPLE.has(c.y)
        ? { state: 'none' }
        : r === undefined
          ? { state: 'not-measured', side: 'rngd' }
          : g === undefined
            ? { state: 'not-measured', side: 'other' }
            : g > 0
              ? { state: 'value', value: r / g }
              : { state: 'none' }
      same('the multiple: its state', got.state, want.state)
      if (got.state === 'value' && want.state === 'value') near('the multiple', got.value, (want as { value: number }).value)
      // The side not measured, named as the old header named it (tooling 3, Codex #15 of slice 6: the replacement test
      // had dropped this comparison, so a wrong side read green).
      if (got.state === 'not-measured' && want.state === 'not-measured') same('the multiple: the side not measured', got.side, (want as { side: string }).side)
    })
    expect(found).toEqual([])
  })

  it('precision: each Batches cell written by the number rule ("—" for no value); the multiple with one decimal', () => {
    const found = family((c, same) => {
      for (const id of METRIC_IDS) {
        const b = buildBatches(shownOf(c), findMetric(id) as MetricDef, true, c.slo, c.ctx)
        for (const row of b.rows)
          b.columns.forEach((col, i) => {
            const run = c.shown.find((r) => r.id === col.runId) as RunSummary
            const p = c.pts(run).find((q) => Number(q.conc) === row.conc)
            const cell = row.cells[i]
            if (p?.ok) same(`${id} ${run.id} b${row.conc}`, cell?.kind === 'value' ? cell.text : cell?.kind, figure(yOf(c, id, run)(p)))
          })
      }
    })
    expect(found).toEqual([])
    // The multiple, one decimal: hand-worked.
    const multiples = { 0.04: '0.0×', 0.96: '1.0×', 1: '1.0×', 1.26: '1.3×', 2.049: '2.0×', 12.345: '12.3×' }
    expect(Object.keys(multiples).map((k) => multipleText(Number(k)))).toEqual(Object.values(multiples))
  })

  it('counts: a Batches row for every batch any shown run recorded at the shape, a cell per run, and the run drawer\'s count of batches and failed ones', () => {
    const found = family((c, same) => {
      const b = buildBatches(shownOf(c), findMetric(c.y) as MetricDef, true, c.slo, c.ctx)
      const concs = [...new Set(c.shown.flatMap((r) => c.pts(r).map((p) => Number(p.conc))))].filter(Number.isFinite).sort((a, b) => a - b)
      same('the rows', b.rows.map((r) => r.conc), concs)
      same(
        'the cells: a value, failed or none',
        b.rows.map((r) => r.cells.map((x) => x.kind)),
        concs.map((conc) =>
          b.columns.map((col) => {
            const p = c.pts(c.shown.find((r) => r.id === col.runId) as RunSummary).find((q) => Number(q.conc) === conc)
            return p ? (p.ok ? 'value' : 'failed') : 'none'
          }),
        ),
      )
      for (const run of c.shown) {
        const all = c.pts(run)
        const failed = all.filter((p) => !p.ok).length
        const lines = buildRunDrawer(run, LOADED(run.id), c.shape, undefined, c.ctx).lines
        same(`${run.id}: the drawer's count`, lines[1].split(', ').pop(), `${all.length} ${all.length === 1 ? 'batch' : 'batches'} with ${failed || 'none'} failed`)
      }
    })
    expect(found).toEqual([])
  })

  it('device counts: each Batches column and the run drawer name the run\'s hardware and device count, with its layout', () => {
    const found = family((c, same) => {
      const b = buildBatches(shownOf(c), findMetric(c.y) as MetricDef, true, c.slo, c.ctx)
      const name = (r: RunSummary) => `${hardwareName(r.hw)} ×${r.n}${r.layout ? ` ${r.layout}` : ''}`
      same('the column titles', b.columns.map((x) => x.title), b.columns.map((x) => name(c.shown.find((r) => r.id === x.runId) as RunSummary)))
      for (const run of c.shown) {
        const d = buildRunDrawer(run, LOADED(run.id), c.shape, undefined, c.ctx)
        same(`${run.id}: the drawer's title`, d.title.split(', ').slice(0, 2).join(', '), `${name(run)}, ${backendName(run.backend)} ${run.ver}`)
      }
    })
    expect(found).toEqual([])
  })

  it('captions: the line under Batches, where each run\'s curve meets the SLO', () => {
    const found = family((c, same) => {
      const b = buildBatches(shownOf(c), findMetric(c.y) as MetricDef, true, c.slo, c.ctx)
      const words = b.columns.map((col) => {
        const run = c.shown.find((r) => r.id === col.runId) as RunSummary
        const who = col.name.includes(',') ? `${col.name},` : col.name
        const { line, a, b: z } = pairAt(c.pts(run), yOf(c, c.y, run), c.slo)
        if (a && z) {
          const exact = a.x === c.slo ? a.conc : z.x === c.slo ? z.conc : undefined
          return exact !== undefined ? `${who} at b${exact}` : `${who} between b${Math.min(a.conc, z.conc)} and b${Math.max(a.conc, z.conc)}`
        }
        if (line.length && line.every((q) => q.x > c.slo)) return `${who} above it at every batch`
        if (line.length && line.every((q) => q.x < c.slo)) return `${who} below it at every batch`
        return line.length === 1 ? `${who} has one batch only` : `${who} has no value`
      })
      same('the SLO line', batchesSloText(b), `SLO ${c.slo} tok/s per user: ${words.join('; ')}`)
    })
    expect(found).toEqual([])
  })

  it('notes: the failed batches under Batches, by run and reason, as each run file recorded them', () => {
    const found = family((c, same) => {
      const b = buildBatches(shownOf(c), findMetric(c.y) as MetricDef, true, c.slo, c.ctx)
      const list = (cs: number[]) => (cs.length < 2 ? `b${cs[0]}` : `${cs.slice(0, -1).map((x) => `b${x}`).join(', ')} and b${cs[cs.length - 1]}`)
      const sentences = b.columns.flatMap((col) => {
        const run = c.shown.find((r) => r.id === col.runId) as RunSummary
        const by = new Map<string, number[]>()
        for (const p of c.pts(run).filter((q) => !q.ok)) {
          const reason = reasonOf(p) ?? 'no reason recorded'
          by.set(reason, [...(by.get(reason) ?? []), Number(p.conc)])
        }
        return [...by].map(([reason, cs]) => `${col.name} failed at ${list(cs)}: ${reason}.`)
      })
      same('the failures', batchesFailureText(b), sentences.length ? sentences.join(' ') : undefined)
    })
    expect(found).toEqual([])
  })

  it('read-out: the run drawer\'s numbers for its batch, each metric by the number rule', () => {
    const found = family((c, same) => {
      for (const run of c.shown) {
        const d = buildRunDrawer(run, LOADED(run.id), c.shape, undefined, c.ctx)
        const p = c.pts(run).find((q) => Number(q.conc) === d.numbers?.conc)
        if (!p || !d.numbers) continue
        const want = p.ok ? [figure(X.tps_user(p)), ...METRIC_IDS.map((id) => figure(yOf(c, id, run)(p)))] : []
        same(`${run.id} b${d.numbers.conc}: the numbers`, d.numbers.rows.map((r) => r.text), want)
      }
    })
    expect(found).toEqual([])
  })
})

describe('the Explorer source-data checks cover the cases', () => {
  it('each family compares a fixed number of facts (a skipped link or fact changes it)', () => {
    expect(COMPARED).toEqual(FACTS)
  })
  it('both scales, both axes, a failed batch with and without a reason, every SLO place, a multiple and a side not measured', () => {
    expect(new Set(CASES.map((c) => c.ctx.scale))).toEqual(new Set(['measured', '8card']))
    expect(new Set(CASES.map((c) => c.x))).toEqual(new Set(['tps_user', 'conc']))
    const failed = CASES.flatMap((c) => c.shown.flatMap((r) => c.pts(r).filter((p) => !p.ok)))
    expect(failed.some((p) => reasonOf(p) !== undefined) && failed.some((p) => reasonOf(p) === undefined)).toBe(true)
    const lines = CASES.map((c) => batchesSloText(buildBatches(shownOf(c), findMetric(c.y) as MetricDef, true, c.slo, c.ctx))).join(' ')
    for (const w of [' at b', ' between b', 'above it at every batch', 'below it at every batch']) expect(lines, w).toContain(w)
  })
})
// The facts each family compared over every link; set from a run, changed only with a reason.
const FACTS: Record<string, number> = {
  values: 5302, // tooling 3: +4, the side not measured on the four links whose multiple has none
  precision: 4257,
  counts: 119,
  'device counts': 89,
  captions: 30,
  notes: 30,
  'read-out': 59,
}
