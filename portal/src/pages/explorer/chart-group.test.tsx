import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findMetric, type MetricDef } from '../../domain/metrics'
import { customMetric, readCustomY } from '../../domain/custom-y'
import { ChartGroup } from './chart-group'

// Chart (structure doc, CHART; D28): "Y axis · metric" as the kit's Select with groups, "Cost (TCO) or custom…" last,
// choosable (slice 4 task 7); "X axis" as two chips across the row.

const kit = vi.hoisted(() => ({ select: [] as ((v: string) => void)[], toggles: [] as ((v: string) => void)[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.select.push(props.onValueChange)
      return createElement(real.Select, props)
    },
    ToggleGroup: (props: Parameters<typeof real.ToggleGroup>[0]) => {
      const f = (props as { onValueChange?: (v: string) => void }).onValueChange
      if (f) kit.toggles.push(f)
      return createElement(real.ToggleGroup, props)
    },
  }
})
beforeEach(() => {
  kit.select = []
  kit.toggles = []
})

const y = (id: string) => findMetric(id) as MetricDef
const draw = (yId = 'tps_kw', x: 'tps_user' | 'conc' = 'tps_user', handlers: { onY?(id: string): void; onX?(id: string): void } = {}) =>
  renderToStaticMarkup(<ChartGroup y={y(yId)} x={x} onY={handlers.onY ?? (() => {})} onX={handlers.onX ?? (() => {})} />)
const labelFor = (html: string, label: string) => new RegExp(`<label [^>]*for="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]

describe('ChartGroup', () => {
  it('Y axis · metric: a labelled Select showing the metric drawn', () => {
    const html = draw('ttft99')
    const id = labelFor(html, 'Y axis · metric')
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*>.*?TTFT p99`))
  })

  it('the list: Efficiency, Throughput, Latency with their headings; Power after a rule, with no heading over its one entry of the same name; then a rule and "Cost (TCO) or custom…", choosable (task 7)', () => {
    const html = draw()
    const list = html.slice(html.indexOf('role="listbox"'))
    const parts = [...list.matchAll(/data-slot="select-label"[^>]*>([^<]+)<|role="option"([^>]*)>(?:<[^>]+>)*([^<]+)<|data-slot="select-separator"/g)].map((m) =>
      m[1] !== undefined ? `# ${m[1]}` : m[3] !== undefined ? `${m[3]}${/aria-disabled="true"|data-disabled/.test(m[2] ?? '') ? ' (disabled)' : ''}` : '—',
    )
    expect(parts).toEqual([
      '# Efficiency', 'TPS per kW', 'Output TPS / W',
      '# Throughput', 'Output TPS', 'Total TPS',
      '# Latency', 'TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99',
      '—', 'Power',
      '—', 'Cost (TCO) or custom…',
    ])
  })

  it('while Y is custom the trigger shows the entry chosen', () => {
    const html = renderToStaticMarkup(<ChartGroup y={customMetric(readCustomY({ fname: 'Tokens per dollar' }))} x="tps_user" onY={() => {}} onX={() => {}} />)
    const id = labelFor(html, 'Y axis · metric')
    expect(html).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*>.*?Cost \\(TCO\\) or custom…`))
  })

  it('X axis: two chips sharing the row, the axis drawn pressed', () => {
    const html = draw('tps_kw', 'conc')
    expect(html).toMatch(/>X axis<\/label>/)
    const group = /<div data-slot="toggle-group"[^>]*>.*?<\/div>/.exec(html)?.[0] ?? ''
    expect(group).toMatch(/data-full-width="true"/)
    const chips = [...group.matchAll(/aria-checked="(true|false)"[^>]*>([^<]+)</g)].map((m) => [m[2], m[1] === 'true'])
    expect(chips).toEqual([['TPS / User', false], ['Concurrency', true]])
  })

  it('reports a metric, "Cost (TCO) or custom…" included, and an axis; never an unknown value, nor "" from the chips', () => {
    const onY = vi.fn()
    const onX = vi.fn()
    draw('tps_kw', 'tps_user', { onY, onX })
    kit.select[0]!('out')
    kit.select[0]!('custom')
    kit.select[0]!('nope')
    kit.toggles[0]!('conc')
    kit.toggles[0]!('')
    expect(onY.mock.calls).toEqual([['out'], ['custom']])
    expect(onX.mock.calls).toEqual([['conc']])
  })
})
