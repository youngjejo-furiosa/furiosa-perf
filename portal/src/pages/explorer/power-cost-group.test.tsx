import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { powerFigures } from '../../domain/server-power'
import { PowerCostGroup, PowerCostSummary } from './power-cost-group'

// Power and cost (structure doc, POWER AND COST; D28; Codex 11): one server power field per hardware with one line
// saying H100 and H200 are placeholder figures, rack power shown as not used yet with its reason, and a placeholder
// line for cost. Closed, the group shows its values.

const kit = vi.hoisted(() => ({ fields: [] as { id?: string; f: (v: number | null) => void }[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    NumberField: (props: Parameters<typeof real.NumberField>[0]) => {
      if (props.onValueChange) kit.fields.push({ id: props.id, f: props.onValueChange })
      return createElement(real.NumberField, props)
    },
  }
})
beforeEach(() => {
  kit.fields = []
})

const draw = (settings: Record<string, string> = {}, onPower: (family: string, kw: number | null) => void = () => {}) =>
  renderToStaticMarkup(<PowerCostGroup power={powerFigures(settings)} onPower={onPower} />)
// Every number field: its label, value, whether disabled, and what describes it.
function fields(html: string) {
  return [...html.matchAll(/<input [^>]*>/g)].flatMap((m) => {
    const tag = m[0]
    const id = /\sid="([^"]+)"/.exec(tag)?.[1]
    if (!id) return []
    const label = new RegExp(`<label [^>]*for="${id}"[^>]*>([^<]+)</label>`).exec(html)?.[1]
    const described = (/aria-describedby="([^"]+)"/.exec(tag)?.[1] ?? '')
      .split(' ')
      .filter(Boolean)
      .map((d) => new RegExp(`id="${d}"[^>]*>([^<]+)<`).exec(html)?.[1])
    return [{ label, value: /\svalue="([^"]*)"/.exec(tag)?.[1], disabled: /\sdisabled=""/.test(tag), described }]
  })
}

describe('PowerCostGroup', () => {
  it('server power: one field per hardware, in order, holding its figure; one line says which are placeholders', () => {
    const f = fields(draw())
    expect(f.slice(0, 4).map((x) => [x.label, x.value, x.disabled])).toEqual([
      ['RNGD', '3', false],
      ['RTX PRO 6000', '6.5', false],
      ['H100', '10.2', false],
      ['H200', '10.2', false],
    ])
    const html = draw()
    expect(html).toMatch(/<legend [^>]*>Server power · kW<\/legend>/)
    expect(html.match(/H100 and H200 are placeholder figures/g)?.length).toBe(1)
    // The line describes each field, so it is read with them.
    for (const x of f.slice(0, 4)) expect(x.described.join(' ')).toContain('H100 and H200 are placeholder figures')
  })

  it('server power follows the address: an override shows, an invalid value shows the default', () => {
    expect(fields(draw({ kw_rngd: '4', kw_rtx: '-1' })).slice(0, 2).map((x) => x.value)).toEqual(['4', '6.5'])
  })

  it('rack power: 15 kW by default, an override above zero, else 15; shown as not used yet, with the reason (Codex 11)', () => {
    for (const [settings, shown] of [[{}, '15'], [{ rack: '20' }, '20'], [{ rack: '-5' }, '15'], [{ rack: 'abc' }, '15'], [{ rack: '0' }, '15']] as const) {
      const rack = fields(draw(settings)).find((x) => x.label === 'Rack power · kW')
      expect(rack, JSON.stringify(settings)).toMatchObject({ value: shown, disabled: true })
      expect(rack?.described).toEqual(['Not used yet: the rack capacity chart is not rebuilt.'])
    }
  })

  it('a placeholder line for cost, after the power fields', () => {
    const html = draw()
    expect(html.indexOf('Cost inputs for TCO come with the TCO design, later.')).toBeGreaterThan(html.indexOf('Rack power · kW'))
  })

  it('reports a server power change with its family; rack power reports nothing', () => {
    const onPower = vi.fn()
    draw({}, onPower)
    expect(kit.fields.length).toBe(4)
    kit.fields[0]!.f(4)
    kit.fields[3]!.f(null)
    expect(onPower.mock.calls).toEqual([['rngd', 4], ['h200', null]])
  })
})

describe('PowerCostSummary: the values on the closed group', () => {
  it('two lines, server power then rack power', () => {
    const html = renderToStaticMarkup(<PowerCostSummary power={powerFigures({ kw_rtx: '7' })} />)
    const lines = [...html.matchAll(/<span class="power-cost-summary-line">([^<]+)<\/span>/g)].map((m) => m[1])
    expect(lines).toEqual(['Server power: RNGD 3 kW · RTX PRO 6000 7 kW · H100 10.2 kW · H200 10.2 kW', 'Rack power: 15 kW'])
  })
})
