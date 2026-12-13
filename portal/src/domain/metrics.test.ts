import { describe, expect, it } from 'vitest'
import { toPoint } from '../data/point'
import type { RawPoint, RunSummary } from '../data/types'
import { OLD, points, run } from './explorer-samples.testing'
import { formatNumber } from './format'
import {
  AXES, DEFAULT_AXIS, DEFAULT_METRIC, DEFAULT_SLO, findMetric, isYChoice, METRICS, metricAxisTitle, metricGroups, metricLabel, metricPhrase, scaleOf,
  type MetricContext, type MetricId,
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
  it('the custom entry is the one placeholder: its metric is made from the address while Y is custom (custom-y.ts; Codex 6)', () => {
    expect(METRICS.filter((m) => !m.built).map((m) => m.id)).toEqual(['custom'])
    expect(findMetric('tps_kw')?.label).toBe('TPS per kW')
    expect(findMetric('nope')).toBeUndefined()
  })
  it('the Y axis list: every built metric can be chosen, and "Cost (TCO) or custom…", which opens the formula panel (slice 4 task 7)', () => {
    expect(METRICS.filter((m) => isYChoice(m.id)).map((m) => m.id)).toEqual(METRICS.map((m) => m.id))
    expect([isYChoice('nope'), isYChoice('')]).toEqual([false, false])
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

// Slice 4, task 2 (D56): the scale is said wherever a scaled total is named.
describe('a metric as named on the page, measured or per 8-card server (D56; explorer.js:7)', () => {
  const at = (scale: 'measured' | '8card') => ({ scale })
  const TOTALS = ['out', 'total', 'power']
  it('per 8-card server: each total gains " · per 8-card server" in its label and its axis title', () => {
    for (const id of TOTALS) {
      const m = findMetric(id)!
      expect(metricLabel(m, at('8card')), id).toBe(`${m.label} · per 8-card server`)
      expect(metricAxisTitle(m, at('8card')), id).toBe(`${m.axisTitle} · per 8-card server`)
    }
  })
  it('the axis title of a scaled total is the old axis label, word for word (explorer.js:7, :10-11, :19)', () => {
    OLDV.setState({})
    for (const id of TOTALS) {
      OLDV.setScale8(true)
      expect(metricAxisTitle(findMetric(id)!, at('8card'))).toBe(OLDV.AXES[id]?.label())
      OLDV.setScale8(false)
      expect(metricAxisTitle(findMetric(id)!, at('measured'))).toBe(OLDV.AXES[id]?.label())
    }
  })
  it('as measured, and any metric that is not a total: the plain label, axis title and phrase', () => {
    for (const m of METRICS) {
      expect(metricLabel(m, at('measured')), m.id).toBe(m.label)
      expect(metricAxisTitle(m, at('measured')), m.id).toBe(m.axisTitle)
      expect(metricPhrase(m, at('measured')), m.id).toBe(m.phrase)
      if (TOTALS.includes(m.id)) continue
      expect(metricLabel(m, at('8card')), m.id).toBe(m.label)
      expect(metricAxisTitle(m, at('8card')), m.id).toBe(m.axisTitle)
      expect(metricPhrase(m, at('8card')), m.id).toBe(m.phrase)
    }
  })
  it('the multiple’s phrase per 8-card server: "the output tokens per second per 8-card server"; Total TPS and Power have none', () => {
    expect(metricPhrase(findMetric('out')!, at('8card'))).toBe('the output tokens per second per 8-card server')
    expect(metricPhrase(findMetric('total')!, at('8card'))).toBeUndefined()
    expect(metricPhrase(findMetric('power')!, at('8card'))).toBeUndefined()
  })
})

describe('a total per 8-card server (explorer.js:5-6)', () => {
  const RNGD4 = { hw: 'RNGD', n: 4 } as RunSummary
  const RTX2 = { hw: 'RTX-PRO-6000', n: 2 } as RunSummary
  const raw: RawPoint = {
    'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: 8, 'Output Throughput(tok/s)': 800,
    'Total Throughput(tok/s)': 1600, 'Median TTFT(s)': 0.2, 'P99 TTFT(s)': 0.4, 'Median TPOT(ms)': 9, 'P99 TPOT(ms)': 12,
    mean_power: 400, ok: true,
  }
  const p = toPoint(raw)
  const value = (id: string, r: RunSummary, scale: 'measured' | '8card') => findMetric(id)!.value(p, r, { serverPower: serverPower({}), scale })
  it('times 8 ÷ the run’s devices: ×2 on RNGD ×4, ×4 on RTX PRO 6000 ×2', () => {
    expect([value('out', RNGD4, '8card'), value('total', RNGD4, '8card'), value('power', RNGD4, '8card')]).toEqual([1600, 3200, 800])
    expect([value('out', RTX2, '8card'), value('total', RTX2, '8card'), value('power', RTX2, '8card')]).toEqual([3200, 6400, 1600])
  })
  it('every other metric is untouched', () => {
    for (const m of METRICS.filter((x) => x.built && !['out', 'total', 'power'].includes(x.id)))
      for (const r of [RNGD4, RTX2]) expect(value(m.id, r, '8card'), m.id).toBe(value(m.id, r, 'measured'))
  })
  it('a missing value stays missing', () => {
    const gone = toPoint(Object.fromEntries(Object.entries(raw).filter(([k]) => k !== 'mean_power')) as RawPoint)
    expect(findMetric('total')!.value(toPoint({ ...raw, 'Total Throughput(tok/s)': null }), RNGD4, { serverPower: serverPower({}), scale: '8card' })).toBeNull()
    expect(findMetric('power')!.value(gone, RNGD4, { serverPower: serverPower({}), scale: '8card' })).toBeNull()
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
  it('the custom placeholder is listed, not built, and has no value of its own', () => {
    const p = toPoint(oddPoint('mean_power', 400))
    expect(findMetric('custom' as MetricId)?.value(p, RNGD4, { serverPower: serverPower({}), scale: 'measured' })).toBeNull()
  })
})
