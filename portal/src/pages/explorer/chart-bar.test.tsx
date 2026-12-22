import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { barRows, metricBar } from '../../domain/explorer/metric-bar'
import { chartOptions } from '../../domain/explorer/options'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { readPooling, resolvePooling } from '../../domain/pooling/state'
import { findMetric, isYChoice, metricGroups } from '../../domain/metrics'
import { ChartBar } from './chart-bar'

// The chart bar (chart controls placement, option A; designer, 14 Dec): on the chart card, above its title, the
// kit's Toolbar pattern holding "Y axis · metric" (the kit's Select with groups, "Cost (TCO) or custom…" last, slice 4
// task 7), "X axis", "Y scale" and "Rack chart" as chips, and "More" holding Scale; the page's actions (Export) at its
// end. Scale, where it does not apply, is disabled with its reason describing it (D55, as the Chart options fold did).
// A choice is made by calling what the kit's control was given.

const kit = vi.hoisted(() => ({ select: [] as ((v: string) => void)[], toggles: [] as ((v: string) => void)[], radios: [] as ((v: string) => void)[], switches: [] as ((v: boolean) => void)[] }))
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
    DropdownMenuRadioGroup: (props: Parameters<typeof real.DropdownMenuRadioGroup>[0]) => {
      if (props.onValueChange) kit.radios.push(props.onValueChange)
      return createElement(real.DropdownMenuRadioGroup, props)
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
  kit.radios = []
  kit.switches = []
})

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings))
const noop = () => {}
const draw = (settings: Record<string, string> = {}, handlers: { onY?(v: string): void; onX?(v: string): void; onOption?(k: string, v: string): void } = {}) =>
  renderToStaticMarkup(
    <ChartBar bar={metricBar(scenario(settings))} onMetric={handlers.onY ?? noop} onX={handlers.onX ?? noop} onOption={handlers.onOption ?? noop} end={<span>EXPORT</span>} />,
  )
const labelFor = (html: string, label: string) => new RegExp(`<label [^>]*for="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]
const chipsOf = (html: string, label: string) => {
  const id = new RegExp(`<label [^>]*id="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]
  const group = new RegExp(`<div [^>]*aria-labelledby="${id}"[^>]*>(.*?)</div>`).exec(html)?.[0] ?? ''
  return [...group.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[1], /aria-checked="true"/.test(m[0]), /\sdisabled=""/.test(m[0])])
}
const menuItems = (h: string) =>
  [...h.matchAll(/<div[^>]*role="menuitemradio"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => ({
    text: m[1],
    checked: /aria-checked="true"/.test(m[0]),
    disabled: /aria-disabled="true"/.test(m[0]),
    describedBy: /aria-describedby="([^"]+)"/.exec(m[0])?.[1],
  }))
// What the reader meets along the bar, in order: each label, the "More" button and the actions.
const along = (h: string) =>
  [...h.matchAll(/<label [^>]*>([^<]+)<\/label>|data-slot="dropdown-menu-trigger"[^>]*>([^<]+)<|<span>(EXPORT)<\/span>/g)].map((m) => m[1] ?? m[2] ?? m[3])

describe('barRows', () => {
  it('the bar’s options: Y scale, the rack chart and Scale, as options.ts gives them; the text-only run goes to Compare', () => {
    const s = scenario({ task: 'image-text' })
    expect(barRows(s).map((r) => r.key)).toEqual(['yscale', 'rackview', 'scale'])
    expect(barRows(s)).toEqual(chartOptions(s).slice(0, 3))
  })
  it('Scale stays in the rows where "More" is not drawn (F15): its asked value and its reason, so the address keeps it', () => {
    const scale = barRows(scenario({ scale: '8card' })).find((r) => r.key === 'scale')
    expect(scale).toMatchObject({ value: '8card', applies: false, reason: 'Does not apply: used with Output TPS, Total TPS and Power' })
  })
})

describe('ChartBar', () => {
  it('one toolbar, "Chart controls": Y axis · metric, X axis, Y scale, Rack chart, then "More" where Scale applies, then the actions at its end', () => {
    const h = draw({ y: 'out' })
    expect(h).toMatch(/^<div [^>]*aria-label="Chart controls"[^>]*role="toolbar"|^<div [^>]*role="toolbar"[^>]*aria-label="Chart controls"/)
    expect(along(h)).toEqual(['Y axis · metric', 'X axis', 'Y scale', 'Rack chart', 'More', 'EXPORT'])
    expect(along(draw())).toEqual(['Y axis · metric', 'X axis', 'Y scale', 'Rack chart', 'EXPORT'])
  })

  // F15 (designer, 15 Dec: "More button isn't really necessary on other metrics than output tps and total tps"; Q6,
  // portal-orch: it follows Scale's rule, dependsOn.deviceCount). Every entry of the Y list, the custom one included.
  it('"More" is drawn exactly where Scale applies: Output TPS, Total TPS and Power, and on no other entry of the Y list (F15)', () => {
    const drawn = metricGroups()
      .flatMap((g) => g.metrics)
      .filter((m) => isYChoice(m.id))
      .map((m) => {
        const s = scenario({ y: m.id, scale: '8card' })
        const h = renderToStaticMarkup(<ChartBar bar={metricBar(s)} onMetric={noop} onX={noop} onOption={noop} end={<span>EXPORT</span>} />)
        return [m.id, h.includes('data-slot="dropdown-menu-trigger"') && /role="menu"[^>]*aria-label="More"|aria-label="More"[^>]*role="menu"/.test(h)]
      })
    expect(drawn.filter(([, more]) => more).map(([id]) => id)).toEqual(['out', 'total', 'power'])
    expect(drawn.length).toBeGreaterThan(8)
    for (const [id, more] of drawn) expect(more, String(id)).toBe(findMetric(String(id))?.dependsOn.deviceCount === true)
  })

  it('Y axis · metric: a labelled Select showing the metric drawn', () => {
    const h = draw({ y: 'ttft99' })
    const id = labelFor(h, 'Y axis · metric')
    expect(id).toBeTruthy()
    expect(h).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*>.*?TTFT p99`))
  })

  it('the Y list: Efficiency, Throughput, Latency with their headings; Power after a rule, with no heading over its one entry of the same name; then a rule and "Cost (TCO) or custom…"', () => {
    const h = draw()
    const list = h.slice(h.indexOf('role="listbox"'), h.indexOf('data-slot="dropdown-menu-trigger"'))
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
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Y axis · metric"|aria-label="Y axis · metric"[^>]*role="listbox"/)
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

  it('"More" holds Scale; where Scale applies its value is checked and live', () => {
    const h = draw({ y: 'out', scale: '8card' })
    expect(h).toMatch(/role="menu"[^>]*aria-label="More"|aria-label="More"[^>]*role="menu"/)
    expect(h).toMatch(/data-slot="dropdown-menu-label"[^>]*>Scale</)
    expect(menuItems(h)).toEqual([
      { text: 'As measured', checked: false, disabled: false, describedBy: undefined },
      { text: 'Per 8-card server', checked: true, disabled: false, describedBy: undefined },
    ])
  })

  it('where Scale does not apply: no "More", no Scale item and no reason drawn; the asked value is still the row\'s (F15, replacing D55\'s greyed group)', () => {
    for (const y of ['tps_kw', 'tpw', 'ttft50', 'tpot99']) {
      const s = scenario({ y, scale: '8card' })
      const h = draw({ y, scale: '8card' })
      expect(h, y).not.toContain('data-slot="dropdown-menu-trigger"')
      expect(h, y).not.toMatch(/role="menu"|menuitemradio|Per 8-card server|As measured|Does not apply/)
      expect(barRows(s).find((r) => r.key === 'scale')?.value, y).toBe('8card')
    }
  })

  it('reports a metric ("Cost (TCO) or custom…" included), an axis and each option; never an unknown value, nor "" from the chips', () => {
    const onY = vi.fn()
    const onX = vi.fn()
    const onOption = vi.fn()
    draw({ y: 'out' }, { onY, onX, onOption })
    kit.select[0]!('ttft50')
    kit.select[0]!('custom')
    kit.select[0]!('nope')
    const [xChips, yScale] = kit.toggles
    expect(kit.toggles).toHaveLength(2)
    xChips!('conc')
    xChips!('')
    yScale!('log')
    kit.switches[0]!(true)
    kit.radios[0]!('8card')
    expect(onY.mock.calls).toEqual([['ttft50'], ['custom']])
    expect(onX.mock.calls).toEqual([['conc']])
    expect(onOption.mock.calls).toEqual([['yscale', 'log'], ['rackview', 'show'], ['scale', '8card']])
  })

  it('the switch flipped off reports the default, which removes the key (options.ts): rackview hide', () => {
    const onOption = vi.fn()
    draw({ rackview: 'show' }, { onOption })
    kit.switches[0]!(false)
    expect(onOption.mock.calls).toEqual([['rackview', 'hide']])
  })
})

// Slice 8 task 2 (D155, D168): on Embedding and Rerank the bar holds the metric alone: no X chips (Concurrency is the
// one axis), no Y scale, no Rack chart, no "More".
describe('ChartBar on Embedding and Rerank', () => {
  const pooled = (settings: Record<string, string>) => {
    const s = resolvePooling(INDEX, readPooling(settings))
    if (s === undefined) throw new Error('no pooling view')
    return renderToStaticMarkup(<ChartBar bar={metricBar(s)} onMetric={noop} onX={noop} onOption={noop} end={<span>EXPORT</span>} />)
  }
  it('Y axis · metric, then the actions; the task’s metrics as one list, no rule', () => {
    const h = pooled({ task: 'rerank', y: 'reqps' })
    expect(along(h)).toEqual(['Y axis · metric', 'EXPORT'])
    expect(h).not.toContain('role="radio"')
    expect(h).not.toContain('data-slot="switch"')
    const list = h.slice(h.indexOf('role="listbox"'))
    expect([...list.matchAll(/role="option"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => m[1])).toEqual(['Total TPS', 'Pairs / s', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'])
    expect(list).not.toContain('data-slot="select-separator"')
    expect(h).toMatch(new RegExp(`<button [^>]*id="${labelFor(h, 'Y axis · metric')}"[^>]*>.*?RPS`))
  })
  // Slice 8 task 3 (D157, D168): the limit comes last before the actions, so nothing moves when it comes or goes.
  it('the E2EL limit right after the metric on the three lower-is-better metrics, with the figure asked; on no other', () => {
    for (const y of ['e2el50', 'e2el99', 'duration']) {
      const h = pooled({ task: 'embedding', y, eslo: '0.0125' })
      expect(along(h), y).toEqual(['Y axis · metric', 'E2EL limit (s)', 'EXPORT'])
      expect(h).toMatch(/data-control="eslo"/)
      expect(h).toMatch(/value="0.0125"/)
    }
    expect(pooled({ task: 'embedding', y: 'e2el50' })).toMatch(/placeholder="None"/)
    for (const y of ['tok', 'reqps']) expect(along(pooled({ task: 'embedding', y, eslo: '0.02' })), y).toEqual(['Y axis · metric', 'EXPORT'])
  })
})
