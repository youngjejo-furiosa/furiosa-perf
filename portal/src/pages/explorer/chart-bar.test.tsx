import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { metricBar } from '../../domain/explorer/metric-bar'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { readPooling, resolvePooling } from '../../domain/pooling/state'
import { ChartBar } from './chart-bar'

// The chart bar (chart controls placement, option A; designer, 14 Dec): on the chart card, above its title, the
// kit's Toolbar pattern in two rows (layout plan, task 1): "Y axis · metric" (the kit's Select with groups, "Cost (TCO)
// or custom…" last), "X axis", "Y scale" and "Rack chart"; then Server power, where the page uses it, with the page's
// actions (Export) at the end. A choice is made by calling what the kit's control was given.

const kit = vi.hoisted(() => ({ select: [] as ((v: string) => void)[], toggles: [] as ((v: string) => void)[], switches: [] as ((v: boolean) => void)[] }))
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
    Switch: (props: Parameters<typeof real.Switch>[0]) => {
      if (props.onCheckedChange) kit.switches.push(props.onCheckedChange)
      return createElement(real.Switch, props)
    },
  }
})
beforeEach(() => {
  kit.select = []
  kit.toggles = []
  kit.switches = []
})

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings))
const noop = () => {}
const draw = (settings: Record<string, string> = {}, handlers: { onY?(v: string): void; onX?(v: string): void; onOption?(k: string, v: string): void } = {}, power?: React.ReactNode) =>
  renderToStaticMarkup(
    <ChartBar bar={metricBar(scenario(settings))} onMetric={handlers.onY ?? noop} onX={handlers.onX ?? noop} onOption={handlers.onOption ?? noop} power={power} end={<span>EXPORT</span>} />,
  )
const labelFor = (html: string, label: string) => new RegExp(`<label [^>]*for="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]
const chipsOf = (html: string, label: string) => {
  const id = new RegExp(`<label [^>]*id="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]
  const group = new RegExp(`<div [^>]*aria-labelledby="${id}"[^>]*>(.*?)</div>`).exec(html)?.[0] ?? ''
  return [...group.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[1], /aria-checked="true"/.test(m[0]), /\sdisabled=""/.test(m[0])])
}
// What the reader meets along the bar, row by row: each label, and what the page hands in.
const along = (h: string) =>
  h.split(/(?=<div [^>]*data-direction="row")/).slice(1).map((row) => [...row.matchAll(/<label [^>]*>([^<]+)<\/label>|<span>(EXPORT|POWER)<\/span>/g)].map((m) => m[1] ?? m[2]))

describe('ChartBar', () => {
  it('one toolbar, "Chart controls", in two rows: Y axis · metric, X axis, Y scale, Rack chart; then Server power, with the actions at the end', () => {
    const h = draw({ y: 'out' }, {}, <span>POWER</span>)
    expect(h).toMatch(/^<div [^>]*aria-label="Chart controls"[^>]*role="toolbar"|^<div [^>]*role="toolbar"[^>]*aria-label="Chart controls"/)
    expect(along(h)).toEqual([['Y axis · metric', 'X axis', 'Y scale', 'Rack chart'], ['POWER', 'EXPORT']])
  })
  it('with no Server power to draw the second row stays, holding the actions alone; the first is the same', () => {
    for (const y of ['tps_kw', 'out', 'ttft50', 'custom']) expect(along(draw({ y })), y).toEqual([['Y axis · metric', 'X axis', 'Y scale', 'Rack chart'], ['EXPORT']])
  })
  it('no "More" and no menu: Scale is entries of the metric list', () => {
    for (const y of ['out', 'tps_kw']) expect(draw({ y, scale: '8card' })).not.toMatch(/dropdown-menu|>More<|>Scale<|As measured/)
  })

  it('Y axis · metric: a labelled Select showing the metric drawn', () => {
    const h = draw({ y: 'ttft99' })
    const id = labelFor(h, 'Y axis · metric')
    expect(id).toBeTruthy()
    expect(h).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*>.*?TTFT p99`))
  })

  it('the Y list: Efficiency, Throughput, Latency and Power under their headings, each total followed by itself per 8-card server; then a rule and "Cost (TCO) or custom…"', () => {
    const h = draw()
    const list = h.slice(h.indexOf('role="listbox"'), h.indexOf('>X axis<'))
    const parts = [...list.matchAll(/data-slot="select-label"[^>]*>([^<]+)<|role="option"([^>]*)>(?:<[^>]+>)*([^<]+)<|data-slot="select-separator"/g)].map((m) =>
      m[1] !== undefined ? `# ${m[1]}` : m[3] !== undefined ? `${m[3]}${/aria-disabled="true"|data-disabled/.test(m[2] ?? '') ? ' (disabled)' : ''}` : '—',
    )
    expect(parts).toEqual([
      '# Efficiency', 'TPS per kW', 'Output TPS / W',
      '# Throughput', 'Output TPS', 'Output TPS · per 8-card server', 'Total TPS', 'Total TPS · per 8-card server',
      '# Latency', 'TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99',
      '# Power', 'Power', 'Power · per 8-card server',
      '—', 'Cost (TCO) or custom…',
    ])
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Y axis · metric"|aria-label="Y axis · metric"[^>]*role="listbox"/)
  })
  it('a total scaled per 8-card server: the trigger and the list show that entry chosen', () => {
    const h = draw({ y: 'out', scale: '8card' })
    expect([...h.matchAll(/role="option"[^>]*aria-selected="true"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => m[1])).toEqual(['Output TPS · per 8-card server'])
  })

  it('while Y is custom the trigger shows the entry chosen', () => {
    const h = draw({ y: 'custom', fname: 'Tokens per dollar' })
    const id = labelFor(h, 'Y axis · metric')
    expect(h).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*>.*?Cost \\(TCO\\) or custom…`))
  })

  it('X axis and Y scale: chips, the value shown pressed, none disabled', () => {
    const h = draw({ x: 'conc', yscale: 'log', rackview: 'show', y: 'ttft50' })
    expect(chipsOf(h, 'X axis')).toEqual([['TPS / User', false, false], ['Concurrency', true, false]])
    expect(chipsOf(h, 'Y scale')).toEqual([['Linear', false, false], ['Log', true, false]])
  })

  // F27 (designer, 16 Dec: "a toggle switch UI instead of text"): the rack chart is the kit's Switch, named by its label
  // "Rack chart" above it; no chips and no radio group of that name. On is rackview=show; anything else, the default,
  // rackview=hide and an unknown value, is off.
  const rackSwitch = (h: string) => {
    const id = labelFor(h, 'Rack chart')
    const tag = id === undefined ? undefined : new RegExp(`<button [^>]*id="${id}"[^>]*>`).exec(h)?.[0]
    return tag === undefined ? undefined : { role: /role="([^"]+)"/.exec(tag)?.[1], checked: /aria-checked="true"/.test(tag), disabled: /\sdisabled=""/.test(tag) }
  }
  it('Rack chart: the kit Switch, its label tied to it, on where the address says show and off otherwise; no chips of that name (F27)', () => {
    expect(rackSwitch(draw({ rackview: 'show' }))).toEqual({ role: 'switch', checked: true, disabled: false })
    for (const rackview of [undefined, 'hide', 'nonsense']) {
      const h = draw(rackview === undefined ? {} : { rackview })
      expect(rackSwitch(h), String(rackview)).toEqual({ role: 'switch', checked: false, disabled: false })
      expect(chipsOf(h, 'Rack chart'), String(rackview)).toEqual([])
      expect(h, String(rackview)).not.toMatch(/>(Off|On)</)
    }
    expect(draw().match(/role="switch"/g)?.length).toBe(1)
  })

  it('reports an entry of the list (a per-server one and "Cost (TCO) or custom…" included), an axis and each option; never an unknown value, nor "" from the chips', () => {
    const onY = vi.fn()
    const onX = vi.fn()
    const onOption = vi.fn()
    draw({ y: 'out' }, { onY, onX, onOption })
    kit.select[0]!('ttft50')
    kit.select[0]!('out@8card')
    kit.select[0]!('custom')
    kit.select[0]!('nope')
    const [xChips, yScale] = kit.toggles
    expect(kit.toggles).toHaveLength(2)
    xChips!('conc')
    xChips!('')
    yScale!('log')
    kit.switches[0]!(true)
    expect(onY.mock.calls).toEqual([['ttft50'], ['out@8card'], ['custom']])
    expect(onX.mock.calls).toEqual([['conc']])
    expect(onOption.mock.calls).toEqual([['yscale', 'log'], ['rackview', 'show']])
  })

  it('the switch flipped off reports the default, which removes the key (options.ts): rackview hide', () => {
    const onOption = vi.fn()
    draw({ rackview: 'show' }, { onOption })
    kit.switches[0]!(false)
    expect(onOption.mock.calls).toEqual([['rackview', 'hide']])
  })
})

// Slice 8 task 2 (D155, D168): on Embedding and Rerank the bar holds the metric alone: no X chips (Concurrency is the
// one axis), no Y scale, no Rack chart; the actions on the second row, as on Text, so a change of Task moves nothing.
describe('ChartBar on Embedding and Rerank', () => {
  const pooled = (settings: Record<string, string>) => {
    const s = resolvePooling(INDEX, readPooling(settings))
    if (s === undefined) throw new Error('no pooling view')
    return renderToStaticMarkup(<ChartBar bar={metricBar(s)} onMetric={noop} onX={noop} onOption={noop} end={<span>EXPORT</span>} />)
  }
  it('Metric, then the actions; the task’s metrics as one list, no rule', () => {
    const h = pooled({ task: 'rerank', y: 'reqps' })
    expect(along(h)).toEqual([['Metric'], ['EXPORT']])
    expect(h).not.toContain('role="radio"')
    expect(h).not.toContain('data-slot="switch"')
    const list = h.slice(h.indexOf('role="listbox"'))
    expect([...list.matchAll(/role="option"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => m[1])).toEqual(['Total TPS', 'Pairs / s', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'])
    expect(list).not.toContain('data-slot="select-separator"')
    expect(h).toMatch(new RegExp(`<button [^>]*id="${labelFor(h, 'Metric')}"[^>]*>.*?RPS`))
  })
  // Slice 8 task 3 (D157, D168): the limit comes last on its row, so nothing moves when it comes or goes.
  it('the E2EL limit right after the metric on the three lower-is-better metrics, with the figure asked; on no other', () => {
    for (const y of ['e2el50', 'e2el99', 'duration']) {
      const h = pooled({ task: 'embedding', y, eslo: '0.0125' })
      expect(along(h), y).toEqual([['Metric', 'E2EL limit (s)'], ['EXPORT']])
      expect(h).toMatch(/data-control="eslo"/)
      expect(h).toMatch(/value="0.0125"/)
    }
    expect(pooled({ task: 'embedding', y: 'e2el50' })).toMatch(/placeholder="None"/)
    for (const y of ['tok', 'reqps']) expect(along(pooled({ task: 'embedding', y, eslo: '0.02' })), y).toEqual([['Metric'], ['EXPORT']])
  })
})
