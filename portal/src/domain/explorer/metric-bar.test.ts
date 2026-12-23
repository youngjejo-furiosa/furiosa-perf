// The chart bar's contents (slice 8, the seam for round 4): metricBar is what ChartBar draws, so round 4 changes the
// bar in one place. On Text and Image + text: the one Metric list, its totals each with a per-server entry beside it
// (layout plan, task 1), the X chips and the bar's option rows from options.ts.
import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { AXES, metricGroups } from '../metrics'
import { barRows, metricBar, metricPatch } from './metric-bar'
import { chartOptions } from './options'
import { readExplorer, resolveScenario } from './state'
import { readPooling, resolvePooling } from '../pooling/state'

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings), settings)

describe('metricBar on Text', () => {
  it('the metric: "Y axis · metric", every Y choice in its group under a heading, each total followed by itself per 8-card server; "Cost (TCO) or custom…" last, with no heading', () => {
    const bar = metricBar(scenario({ y: 'ttft99' }))
    expect(bar.metric.label).toBe('Y axis · metric')
    expect(bar.metric.value).toBe('ttft99')
    expect(bar.metric.groups.map((g) => [g.heading, g.choices.map((c) => c.label)])).toEqual([
      ['Efficiency', ['TPS per kW', 'Output TPS / W']],
      ['Throughput', ['Output TPS', 'Output TPS · per 8-card server', 'Total TPS', 'Total TPS · per 8-card server']],
      ['Latency', ['TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99']],
      ['Power', ['Power', 'Power · per 8-card server']],
      [undefined, ['Cost (TCO) or custom…']],
    ])
    const values = bar.metric.groups.flatMap((g) => g.choices.map((c) => c.value))
    expect(values.filter((v) => !v.includes('@'))).toEqual(metricGroups().flatMap((g) => g.metrics.map((m) => m.id)))
    expect(values.filter((v) => v.includes('@'))).toEqual(['out@8card', 'total@8card', 'power@8card'])
    expect(new Set(values).size).toBe(values.length)
    expect(metricBar(scenario({ y: 'custom' })).metric.value).toBe('custom')
  })
  it('the entry shown: a total the address scales is its per-server entry; a scale left on another metric changes nothing', () => {
    for (const y of ['out', 'total', 'power']) {
      expect(metricBar(scenario({ y, scale: '8card' })).metric.value).toBe(`${y}@8card`)
      expect(metricBar(scenario({ y })).metric.value).toBe(y)
      expect(metricBar(scenario({ y, scale: 'nonsense' })).metric.value).toBe(y)
    }
    for (const y of ['tps_kw', 'ttft50', 'custom']) expect(metricBar(scenario({ y, scale: '8card' })).metric.value).toBe(y)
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

  it('the rows: Y scale and the rack chart, as options.ts gives them; the text-only run is Compare’s', () => {
    for (const settings of [{}, { task: 'image-text' }, { y: 'out', scale: '8card' }, { rackview: 'show', yscale: 'log' }] as Record<string, string>[]) {
      const s = scenario(settings)
      expect(metricBar(s).rows, JSON.stringify(settings)).toEqual(chartOptions(s).slice(0, 2))
      expect(barRows(s).map((r) => [r.key, r.applies, r.reason]), JSON.stringify(settings)).toEqual([['yscale', true, undefined], ['rackview', true, undefined]])
    }
  })
})

describe('metricPatch: what an entry of the list writes', () => {
  const patch = (settings: Record<string, string>, choice: string) => metricPatch(scenario(settings), choice)
  it('a metric with no scaled entry writes y alone, so a scale in the address stays for the next total', () => {
    expect(patch({}, 'ttft50')).toEqual({ y: 'ttft50' })
    expect(patch({ y: 'out', scale: '8card' }, 'ttft50')).toEqual({ y: 'ttft50' })
    expect(patch({}, 'custom')).toEqual({ y: 'custom' })
  })
  it('a per-server entry writes its metric and the scale; the total as measured clears the scale', () => {
    for (const y of ['out', 'total', 'power']) {
      expect(patch({}, `${y}@8card`)).toEqual({ y, scale: '8card' })
      expect(patch({ y }, `${y}@8card`)).toEqual({ y, scale: '8card' })
      expect(patch({ y, scale: '8card' }, y)).toEqual({ y, scale: null })
      expect(patch({ scale: '8card' }, y)).toEqual({ y, scale: null })
    }
  })
  it('the entry shown, an entry the list lacks and an unknown one write nothing', () => {
    expect(patch({}, 'tps_kw')).toBeUndefined()
    expect(patch({ y: 'out' }, 'out')).toBeUndefined()
    expect(patch({ y: 'out', scale: '8card' }, 'out@8card')).toBeUndefined()
    for (const c of ['nope', '', 'ttft50@8card', 'tps_kw@8card', 'custom@8card', 'out@', 'out@measured', '@8card']) expect(patch({}, c), c).toBeUndefined()
  })
  it('every entry of the list, chosen from any other, is the entry then shown', () => {
    const all = metricBar(scenario({})).metric.groups.flatMap((g) => g.choices.map((c) => c.value))
    for (const from of all)
      for (const to of all) {
        const start = (from === 'tps_kw' ? {} : metricPatch(scenario({}), from)) as Record<string, string>
        const p = metricPatch(scenario(start), to)
        if (from === to) expect(p, from).toBeUndefined()
        else expect(metricBar(scenario(Object.fromEntries(Object.entries({ ...start, ...p }).filter(([, v]) => v !== null)) as Record<string, string>)).metric.value, `${from} to ${to}`).toBe(to)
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
