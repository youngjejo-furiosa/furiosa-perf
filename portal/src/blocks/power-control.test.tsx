import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { powerControl, powerFigures, type PowerFamily } from '../domain/server-power'
import { PowerControl } from './power-control'

// Explorer's Server power on the chart bar (layout plan, task 1): a button with the select's looks, its name and the
// figures in use on it, that opens a popover of the same rows the other pages' card holds.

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

const N = '\u202F'
const draw = (families: PowerFamily[], rack: boolean, settings: Record<string, string> = {}, on: { onPower?(f: string, kw: number | null): void; onRack?(kw: number | null): void } = {}) =>
  renderToStaticMarkup(<PowerControl control={powerControl(families, rack, powerFigures(settings))!} onPower={on.onPower ?? (() => {})} onRack={on.onRack ?? (() => {})} />)
const trigger = (h: string) => /<button [^>]*data-slot="popover-trigger"[\s\S]*?<\/button>/.exec(h)?.[0] ?? ''
const panel = (h: string) => h.slice(h.indexOf('data-slot="popover-content"'))
const words = (h: string) => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').split('|').filter(Boolean)
const rows = (h: string) => [...panel(h).matchAll(/<label [^>]*>([^<]+)<\/label>[\s\S]*?\svalue="([^"]*)"/g)].map((m) => [m[1], m[2]])

describe('PowerControl', () => {
  it('the button: "Server power", then the figures in use, read out as one name; it opens a dialog of that name', () => {
    const b = trigger(draw(['rngd', 'rtx'], false))
    expect(b).toContain(`aria-label="Server power, RNGD: 3${N}kW, RTX PRO 6000: 6.5${N}kW"`)
    expect(b).toMatch(/aria-haspopup="dialog"/)
    expect(b).toMatch(/aria-expanded="false"/)
    expect(words(b)[0]).toBe('Server power')
    expect(words(b)).toContain(`RNGD: 3${N}kW, RTX PRO 6000: 6.5${N}kW`)
    expect(panel(draw(['rngd'], false))).toMatch(/role="dialog"[^>]*aria-label="Server power"|aria-label="Server power"[^>]*role="dialog"/)
  })
  it('its width is the face with the rack in it, whether or not the rack is used', () => {
    const wide = (h: string) => /<span [^>]*class="power-control-room"[^>]*>([^<]*)</.exec(trigger(h))?.[1]
    expect(wide(draw(['rngd'], false))).toBe(`RNGD: 3${N}kW, rack: 15${N}kW`)
    expect(wide(draw(['rngd'], true))).toBe(wide(draw(['rngd'], false)))
    expect(trigger(draw(['rngd'], false))).toMatch(/<span [^>]*aria-hidden="true"[^>]*class="power-control-room"|<span [^>]*class="power-control-room"[^>]*aria-hidden="true"/)
  })
  it('the popover: a row per hardware drawn, and Rack power only while the rack chart uses it', () => {
    expect(rows(draw(['rngd', 'rtx'], false, { kw_rngd: '4', rack: '20' }))).toEqual([['RNGD', '4'], ['RTX PRO 6000', '6.5']])
    expect(rows(draw(['rngd', 'rtx'], true, { kw_rngd: '4', rack: '20' }))).toEqual([['RNGD', '4'], ['RTX PRO 6000', '6.5'], ['Rack power', '20']])
    expect(draw(['rngd'], true).match(/<span class="server-power-unit"[^>]*>kW<\/span>/g)).toHaveLength(2)
  })
  it('one line, only where H100 or H200 is listed, describing the server fields', () => {
    const line = `H100 and H200 are placeholder figures (10.2${N}kW, an HGX server) until there is an official one.`
    const with200 = draw(['rngd', 'h200'], true)
    expect(with200.split(line)).toHaveLength(2)
    const id = new RegExp(`id="([^"]+)"[^>]*>${line.replace(/[()]/g, '\\$&')}`).exec(with200)?.[1]
    expect(panel(with200).match(new RegExp(`aria-describedby="[^"]*${id}"`, 'g'))).toHaveLength(2)
    const without = draw(['rngd', 'rtx'], true)
    expect(without).not.toMatch(/placeholder|Per 8-card server|Cost figures|Rack power is used/)
  })
  it('reports a server figure with its family and the rack on its own; an emptied field null', () => {
    const onPower = vi.fn()
    const onRack = vi.fn()
    draw(['rngd', 'rtx'], true, {}, { onPower, onRack })
    kit.fields[1]!.f(7)
    kit.fields[0]!.f(null)
    kit.fields[2]!.f(20)
    expect(onPower.mock.calls).toEqual([['rtx', 7, undefined], ['rngd', null, undefined]])
    expect(onRack.mock.calls).toEqual([[20, undefined]])
  })
})
