import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { powerFigures } from '../../domain/server-power'
import type { SettingUse } from '../../domain/explorer/setting-use'
import { PowerCostGroup } from './power-cost-group'

// Power and cost (structure doc, POWER AND COST; D28; Codex 11), always open (feedback round 1, F11): the figures are
// one set of rows, a server power row per hardware and rack power as a row beside them (slice 4 task 5, D62), each
// figure followed by "kW"; then the three notes, each once: which are placeholder figures, what uses rack power, and
// where cost figures go.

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

const USED = { applies: true, reason: undefined }
const ALL_USED: SettingUse = { slo: USED, serverPower: USED, rackPower: USED }
const draw = (settings: Record<string, string> = {}, onPower: (family: string, kw: number | null) => void = () => {}, use: SettingUse = ALL_USED) =>
  renderToStaticMarkup(<PowerCostGroup power={powerFigures(settings)} use={use} onPower={onPower} />)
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

describe('PowerCostGroup (F11)', () => {
  it('one set of rows: the four server rows, then rack power, each figure followed by "kW"', () => {
    const html = draw()
    const f = fields(html)
    expect(f.map((x) => [x.label, x.value, x.disabled, x.described[0]])).toEqual([
      ['RNGD', '3', false, 'kW'],
      ['RTX PRO 6000', '6.5', false, 'kW'],
      ['H100', '10.2', false, 'kW'],
      ['H200', '10.2', false, 'kW'],
      ['Rack power', '15', false, 'kW'],
    ])
    expect(html.match(/<span class="server-power-unit"[^>]*>kW<\/span>/g)).toHaveLength(5)
    // The rows share one label column and one stack (server-power-fields.css): rack power is inside it.
    const stack = /<div class="server-power-fields">[\s\S]*$/.exec(html)?.[0] ?? ''
    expect(stack).toContain('>Rack power</label>')
    expect(html).toMatch(/<legend [^>]*>Server power<\/legend>/)
    expect(html).not.toContain('· kW')
  })

  it('the three notes, each once, after the rows: placeholders (describing each server field), rack power (describing its field), cost', () => {
    const html = draw()
    const f = fields(html)
    const notes = ['Per 8-card server. H100 and H200 are placeholder figures.', 'Rack power is used by the rack capacity chart.', 'Cost figures for a formula are entered under the chart, with Y set to Cost (TCO) or custom.']
    for (const n of notes) expect(html.split(n).length - 1, n).toBe(1)
    const at = notes.map((n) => html.indexOf(n))
    expect(at[0]).toBeGreaterThan(html.indexOf('>Rack power</label>'))
    expect(at).toEqual([...at].sort((a, b) => a - b))
    for (const x of f.slice(0, 4)) expect(x.described).toContain(notes[0])
    expect(f[4]?.described).toEqual(['kW', notes[1]])
  })

  it('server power follows the address: an override shows, an invalid value shows the default', () => {
    expect(fields(draw({ kw_rngd: '4', kw_rtx: '-1' })).slice(0, 2).map((x) => x.value)).toEqual(['4', '6.5'])
  })

  it('rack power: 15 kW by default, an override above zero, else 15; a working field (D62, Codex 11)', () => {
    for (const [settings, shown] of [[{}, '15'], [{ rack: '20' }, '20'], [{ rack: '-5' }, '15'], [{ rack: 'abc' }, '15'], [{ rack: '0' }, '15'], [{ rack: '0.3' }, '0.3']] as const) {
      const rack = fields(draw(settings)).find((x) => x.label === 'Rack power')
      expect(rack, JSON.stringify(settings)).toMatchObject({ value: shown, disabled: false })
    }
  })

  it('reports a server power change with its family, and a rack power change on its own (D62)', () => {
    const onPower = vi.fn()
    const onRack = vi.fn()
    renderToStaticMarkup(<PowerCostGroup power={powerFigures({})} use={ALL_USED} onPower={onPower} onRack={onRack} />)
    expect(kit.fields.length).toBe(5)
    kit.fields[0]!.f(4)
    kit.fields[3]!.f(null)
    kit.fields[4]!.f(20)
    kit.fields[4]!.f(null)
    // Not typed (a step, or the value handed over as here): no address goes with it (task 13; follow-up, 14 Dec).
    expect(onPower.mock.calls).toEqual([['rngd', 4, undefined], ['h200', null, undefined]])
    expect(onRack.mock.calls).toEqual([[20, undefined], [null, undefined]])
  })

  // Slice 8 task 2 (D168; the designer, 22 Dec): a figure not used by what the page draws is not drawn, nor its note;
  // in use, every row is. Rewritten from task 1's "marked data-unused in place".
  it('server power or rack power not used (settingUse): its rows and its note not drawn; used, drawn', () => {
    const NOT = { applies: false, reason: 'Not used here.' }
    const labels = (html: string) => fields(html).map((f) => f.label)
    expect(labels(draw())).toEqual([...labels(draw()).slice(0, 4), 'Rack power'])
    const server = draw({}, undefined, { ...ALL_USED, serverPower: NOT })
    expect(labels(server)).toEqual(['Rack power'])
    expect(server).not.toContain('Server power')
    expect(server).not.toContain('Per 8-card server.')
    expect(server).toContain('Rack power is used by the rack capacity chart.')
    const rack = draw({ rack: '20' }, undefined, { ...ALL_USED, rackPower: NOT })
    expect(labels(rack)).toEqual(labels(draw()).slice(0, 4))
    expect(rack).not.toContain('Rack power is used by the rack capacity chart.')
    for (const html of [server, rack]) expect(html).not.toContain('data-unused')
  })
})
