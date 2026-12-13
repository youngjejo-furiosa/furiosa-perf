import { describe, expect, it } from 'vitest'
import { toPoint } from '../data/point'
import type { RawPoint, RunSummary } from '../data/types'
import { OLD, points, run } from './explorer-samples.testing'
import { formatNumber } from './format'
import {
  AXES, DEFAULT_AXIS, DEFAULT_METRIC, DEFAULT_SLO, findMetric, METRICS, metricGroups, scaleOf, type MetricContext, type MetricId,
} from './metrics'
import { oldViewer } from './old-viewer.testing'
import { serverPower } from './server-power'

const OLDV = oldViewer()
const ctxOf = (settings: Record<string, string>, y: string): MetricContext => ({
  serverPower: serverPower(settings),
  scale: scaleOf(y, settings.scale),
})

describe('the metric list (D15)', () => {
  it('holds the old Y metrics, by the structure doc’s labels, in its order', () => {
    expect(METRICS.map((m) => m.id).sort()).toEqual(OLDV.Y_KEYS.slice().sort())
    expect(METRICS.map((m) => m.label)).toEqual([
      'TPS per kW', 'Output TPS / W', 'Output TPS', 'Total TPS', 'TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99', 'Power', 'Cost (TCO) or custom…',
    ])
  })
  it('the Y axis list: the metrics by group, in the structure doc’s order, "Cost (TCO) or custom…" last and alone', () => {
    const groups = metricGroups()
    expect(groups.map((g) => g.group)).toEqual(['Efficiency', 'Throughput', 'Latency', 'Power', 'Custom'])
    expect(groups.map((g) => g.metrics.map((m) => m.id))).toEqual([
      ['tps_kw', 'tpw'], ['out', 'total'], ['ttft50', 'ttft99', 'tpot50', 'tpot99'], ['power'], ['custom'],
    ])
    // Every metric once.
    expect(groups.flatMap((g) => g.metrics).length).toBe(METRICS.length)
  })
  it('has a multiple for the old ones only (explorer.js:26)', () => {
    expect(METRICS.filter((m) => m.hasMultiple).map((m) => m.id).sort()).toEqual(Object.keys(OLDV.HIGHER_IS_BETTER).sort())
  })
  it('five chips up front, the default metric and axis, SLO 20 (explorer.js:255, :260)', () => {
    expect(METRICS.filter((m) => m.chip).map((m) => m.id)).toEqual(['tps_kw', 'out', 'ttft50', 'tpot50', 'power'])
    expect([DEFAULT_METRIC, DEFAULT_AXIS, DEFAULT_SLO]).toEqual(['tps_kw', 'tps_user', 20])
    expect(Object.keys(AXES)).toEqual(OLDV.X_KEYS)
  })
  it('only the custom formula is not built yet', () => {
    expect(METRICS.filter((m) => !m.built).map((m) => m.id)).toEqual(['custom'])
    expect(findMetric('tps_kw')?.label).toBe('TPS per kW')
    expect(findMetric('nope')).toBeUndefined()
  })
  it('each metric’s unit, for the chart’s read-out (the old axis labels’ units)', () => {
    expect(Object.fromEntries(METRICS.map((m) => [m.id, m.unit]))).toEqual({
      tps_kw: 'TPS/kW', tpw: 'TPS/W', out: 'TPS', total: 'TPS', ttft50: 's', ttft99: 's', tpot50: 'ms', tpot99: 'ms', power: 'W', custom: '',
    })
  })
  it('server power and device count are named where the formula or the reading depends on them', () => {
    const on = (k: 'serverPower' | 'deviceCount') => METRICS.filter((m) => m.dependsOn[k]).map((m) => m.id)
    expect(on('serverPower')).toEqual(['tps_kw'])
    expect(on('deviceCount')).toEqual(['out', 'total', 'power'])
  })
})

describe('scaleOf: per 8-card server only for the totals on the chart (explorer.js:257-258; Codex 9)', () => {
  it('8card with Output TPS, Total TPS or Power on Y; as measured otherwise', () => {
    for (const y of ['out', 'total', 'power']) expect(scaleOf(y, '8card')).toBe('8card')
    for (const y of ['tps_kw', 'tpw', 'ttft50', 'custom', 'bad']) expect(scaleOf(y, '8card')).toBe('measured')
    for (const s of [undefined, '', 'measured', '8CARD']) expect(scaleOf('out', s)).toBe('measured')
  })
})

describe('every Batches cell of the old page, for each metric (explorer.js:8-21, :415-417)', () => {
  it('formats to the old cell on every sample pair, null cells, absent columns and failed batches included', () => {
    let cells = 0
    for (const l of OLD.links) {
      const ctx = ctxOf(l.settings, l.y)
      for (const [id, table] of Object.entries(l.batches)) {
        const metric = findMetric(id)
        if (!metric) throw new Error(id)
        l.shown.forEach((runId, col) => {
          const pts = points(runId, l.shape)
          for (const row of table.rows) {
            const p = pts.find((q) => q.conc === row.batch)
            const text = p ? formatNumber(metric.value(p, run(runId), ctx)) : '—'
            expect(text, `${l.name}: ${id} ${runId} b${row.batch}`).toBe(row.cells[col]?.text)
            cells++
          }
        })
      }
    }
    expect(cells).toBeGreaterThan(1000)
  })
  it('the samples hold the cases: a null Total TPS on an OK batch, a run with no power column, a failed batch', () => {
    const same = points('RTX-PRO-6000_2_vllm_0.12.0--baseline--text--explorer-same-count--202611250300', '1024/1024')
    const b8 = same.find((p) => p.conc === 8)
    expect(b8?.ok && b8.total === null).toBe(true)
    expect(findMetric('total')?.value(b8!, run('RTX-PRO-6000_2_vllm_0.12.0--baseline--text--explorer-same-count--202611250300'), ctxOf({}, 'total'))).toBeNull()
    const closest = points('RNGD_4_furiosa-llm_2026.4.0--baseline--text--explorer-closest--202611240300', '1024/1024')
    expect(closest.every((p) => p.power === undefined)).toBe(true)
    expect(same.some((p) => !p.ok)).toBe(true)
  })
})

// Odd cells no sample holds, against the old formulas themselves.
const RNGD4 = { hw: 'RNGD', n: 4 } as RunSummary
const OTHER = { hw: 'MI300X', n: 8 } as RunSummary
const ODD: (string | number | boolean | null | undefined)[] = [null, undefined, 0, '', 'abc', true]
function oddPoint(field: string, v: unknown): RawPoint {
  const raw: RawPoint = {
    'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: 8, 'Output Throughput(tok/s)': 800,
    'Total Throughput(tok/s)': 1600, 'Median TTFT(s)': 0.2, 'P99 TTFT(s)': 0.4, 'Median TPOT(ms)': 9, 'P99 TPOT(ms)': 12,
    mean_power: 400, ok: true,
  }
  if (v === undefined) delete raw[field]
  else raw[field] = v as RawPoint[string]
  return raw
}
const FIELDS = ['Concurrent', 'Output Throughput(tok/s)', 'Total Throughput(tok/s)', 'Median TTFT(s)', 'P99 TPOT(ms)', 'mean_power']

describe('odd cells against the old formulas (D14, Codex 10)', () => {
  it('arithmetic metrics read a null cell as 0 and an absent column as no value, as the old ones do', () => {
    for (const field of FIELDS)
      for (const v of ODD)
        for (const r of [RNGD4, OTHER])
          for (const scale of ['measured', '8card'] as const)
            for (const m of METRICS.filter((x) => x.built)) {
              const raw = oddPoint(field, v)
              OLDV.setState({})
              OLDV.setScale8(scale === '8card')
              const old = OLDV.AXES[m.id]?.f(OLDV.toPoint(raw), r)
              const ours = m.value(toPoint(raw), r, { serverPower: serverPower({}), scale })
              const what = `${m.id} ${field}=${JSON.stringify(v)} on ${r.hw} ${scale}`
              // Where the old formula passes a recorded cell through and that cell is not a number, the old page
              // plotted it if it looked like one and then threw in its table; ours is no value (numbers.ts).
              if (typeof old !== 'number' && old !== null && old !== undefined) {
                expect(ours, what).toBeNull()
                continue
              }
              expect(formatNumber(ours), what).toBe(OLDV.fmt(old))
            }
  })
  it('Output TPS / W with power of zero is no value (explorer.js:18)', () => {
    const p = toPoint(oddPoint('mean_power', 0))
    expect(findMetric('tpw')?.value(p, RNGD4, { serverPower: serverPower({}), scale: 'measured' })).toBeNull()
  })
  it('TPS per kW on hardware with no server power is no value (explorer.js:12)', () => {
    const p = toPoint(oddPoint('mean_power', 400))
    expect(findMetric('tps_kw')?.value(p, OTHER, { serverPower: serverPower({}), scale: 'measured' })).toBeNull()
    expect(findMetric('tps_kw')?.value(p, OTHER, { serverPower: serverPower({ kw_other: '8' }), scale: 'measured' })).toBe(100)
  })
  it('the axes: TPS / User is output over concurrency, Concurrency as recorded (explorer.js:9, :13)', () => {
    for (const field of FIELDS)
      for (const v of ODD) {
        const raw = oddPoint(field, v)
        for (const id of ['tps_user', 'conc'] as const) {
          const old = OLDV.AXES[id]?.f(OLDV.toPoint(raw), RNGD4)
          const ours = AXES[id].value(toPoint(raw))
          if (typeof old !== 'number' && old !== null && old !== undefined) expect(ours).toBeNull()
          else expect(formatNumber(ours), `${id} ${field}=${JSON.stringify(v)}`).toBe(OLDV.fmt(old))
        }
      }
  })
  it('custom is listed, not built, and has no value', () => {
    const p = toPoint(oddPoint('mean_power', 400))
    expect(findMetric('custom' as MetricId)?.value(p, RNGD4, { serverPower: serverPower({}), scale: 'measured' })).toBeNull()
  })
})
