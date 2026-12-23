// The chart bar's contents (slice 8, the seam for round 4): metricBar is what ChartBar draws, so round 4 changes the
// bar in one place. On Text and Image + text it holds what the bar held before: the Y list by group, the X chips and
// the bar's option rows from options.ts.
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { AXES, isYChoice, metricGroups, METRICS } from '../metrics'
import { barRows, metricBar } from './metric-bar'
import { chartOptions } from './options'
import { readExplorer, resolveScenario } from './state'
import { readPooling, resolvePooling } from '../pooling/state'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings), settings)

describe('metricBar on Text', () => {
  it('the metric: "Y axis · metric", the Y shown, and every Y choice once, grouped with a heading where the bar draws one', () => {
    const bar = metricBar(scenario({ y: 'ttft99' }))
    expect(bar.metric.label).toBe('Y axis · metric')
    expect(bar.metric.value).toBe('ttft99')
    expect(bar.metric.groups.map((g) => g.heading)).toEqual(['Efficiency', 'Throughput', 'Latency', undefined, undefined])
    expect(bar.metric.groups.map((g) => g.single === true)).toEqual([false, false, false, true, false])
    expect(bar.metric.groups.map((g) => g.choices.map((c) => c.label))).toEqual([
      ['TPS per kW', 'Output TPS / W'],
      ['Output TPS', 'Total TPS'],
      ['TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99'],
      ['Power'],
      ['Cost (TCO) or custom…'],
    ])
    const values = bar.metric.groups.flatMap((g) => g.choices.map((c) => c.value))
    expect(values).toEqual(metricGroups().flatMap((g) => g.metrics.map((m) => m.id)))
    expect([...values].sort()).toEqual(METRICS.filter((m) => isYChoice(m.id)).map((m) => m.id).sort())
    expect(metricBar(scenario({ y: 'custom' })).metric.value).toBe('custom')
  })

  it('X: "X axis", the axis shown, both axes and both apply', () => {
    for (const x of ['tps_user', 'conc']) {
      expect(metricBar(scenario({ x })).x).toEqual({
        label: 'X axis',
        value: x,
        choices: (Object.keys(AXES) as (keyof typeof AXES)[]).map((a) => ({ value: a, label: AXES[a].label, applies: true, reason: undefined })),
      })
    }
  })

  it('the rows: Y scale, the rack chart and Scale, as options.ts gives them; the text-only run is Compare’s', () => {
    for (const settings of [{}, { task: 'image-text' }, { y: 'out', scale: '8card' }, { rackview: 'show', yscale: 'log' }] as Record<string, string>[]) {
      const s = scenario(settings)
      expect(metricBar(s).rows, JSON.stringify(settings)).toEqual(chartOptions(s).slice(0, 3))
      expect(barRows(s), JSON.stringify(settings)).toEqual(chartOptions(s).slice(0, 3))
    }
  })

  it('a row that does not apply carries its reason; one that applies carries none', () => {
    const scale = metricBar(scenario({ y: 'tps_kw', scale: '8card' })).rows.find((r) => r.key === 'scale')
    expect(scale).toMatchObject({ applies: false, value: '8card', reason: 'Does not apply: used with Output TPS, Total TPS and Power' })
    for (const y of METRICS.filter((m) => isYChoice(m.id)).map((m) => m.id))
      for (const task of ['text', 'image-text'])
        for (const r of metricBar(scenario({ y, task })).rows) {
          expect(typeof r.reason === 'string' && r.reason.length > 0, `${task} ${y} ${r.key}`).toBe(!r.applies)
        }
  })
})

// Slice 8 task 2 (D155, D168): Embedding and Rerank's bar holds the metric alone.
describe('metricBar on Embedding and Rerank', () => {
  const pooled = (settings: Record<string, string>) => {
    const s = resolvePooling(INDEX, readPooling(settings))
    if (s === undefined) throw new Error('no pooling view')
    return metricBar(s)
  }
  it('the task’s metrics as one list under "Metric", the one shown; one X choice and no option row', () => {
    const bar = pooled({ task: 'rerank', y: 'e2el99' })
    expect(bar.metric).toEqual({
      label: 'Metric',
      value: 'e2el99',
      groups: [{ choices: [
        { value: 'tok', label: 'Total TPS' }, { value: 'seq', label: 'Pairs / s' }, { value: 'reqps', label: 'RPS' },
        { value: 'e2el50', label: 'E2EL p50 (s)' }, { value: 'e2el99', label: 'E2EL p99 (s)' }, { value: 'duration', label: 'Run duration (s)' },
      ] }],
    })
    expect(bar.x.choices.map((c) => c.value)).toEqual(['conc'])
    expect(bar.rows).toEqual([])
    expect(pooled({ task: 'embedding' }).metric.groups[0]?.choices.map((c) => c.value)).toEqual(['tok', 'reqps', 'e2el50', 'e2el99', 'duration'])
  })
  it('the E2EL limit on the three lower-is-better metrics alone, empty until one is asked (D157, D168)', () => {
    // Each task's own metrics: Embedding has no Pairs / s, and a value it lacks opens on E2EL p50 at one text.
    for (const [task, higher] of [['embedding', ['tok', 'reqps']], ['rerank', ['tok', 'seq', 'reqps']]] as const) {
      for (const y of ['e2el50', 'e2el99', 'duration']) {
        expect(pooled({ task, y }).limit, `${task} ${y}`).toEqual({ label: 'E2EL limit (s)', value: null })
        expect(pooled({ task, y, eslo: '0.02' }).limit, `${task} ${y}`).toEqual({ label: 'E2EL limit (s)', value: 0.02 })
      }
      for (const y of higher) expect(pooled({ task, y, eslo: '0.02' }), `${task} ${y}`).not.toHaveProperty('limit')
    }
    expect(metricBar(scenario({ y: 'ttft50' }))).not.toHaveProperty('limit')
  })
})
