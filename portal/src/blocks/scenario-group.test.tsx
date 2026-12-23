import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { typedHere } from './typed-number-field'
import { ScenarioGroup, type ScenarioControls } from './scenario-group'

// The Scenario group (slice 6 D146, lifted from RNGD vs GPU for Releases): Task chips, Shape, then SLO and Rack power
// where the metric uses them; generic over the page's keys. A choice and a typed figure are made by calling what the
// kit's Select and NumberField were given, as control-select.test.tsx does.

const kit = vi.hoisted(() => ({ selects: [] as ((v: string) => void)[], numbers: [] as { onChange?: (e: unknown) => void; onValueChange?: (v: number | null) => void }[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
    NumberField: (props: Parameters<typeof real.NumberField>[0]) => {
      kit.numbers.push(props as (typeof kit.numbers)[number])
      return createElement(real.NumberField, props)
    },
  }
})
beforeEach(() => {
  kit.selects = []
  kit.numbers = []
})

type Shape = 'shape'
type Num = 'cap' | 'rack'
const CONTROLS: ScenarioControls<Shape, Num> = {
  shape: {
    key: 'shape',
    label: 'Shape (ISL / OSL)',
    value: '1024/1024',
    options: [
      { value: '128/128', label: '128/128' },
      { value: '1024/1024', label: '1024/1024' },
    ],
  },
  slo: { key: 'cap', label: 'SLO (tok/s per user)', value: 20 },
  rack: { key: 'rack', label: 'Rack power', unit: 'kW', value: 15 },
}
const labels = (h: string) => [...h.matchAll(/<label [^>]*>([^<]*)<\/label>/g)].map((m) => m[1])
const draw = (controls: ScenarioControls<Shape, Num>, on: { select?: (k: string, v: string) => void; number?: (k: Num, v: number | null, at?: string) => void } = {}, at?: string) =>
  renderToStaticMarkup(<ScenarioGroup controls={controls} tasks={['text', 'image-text']} task="text" onSelect={on.select ?? (() => {})} onNumber={on.number ?? (() => {})} at={at} />)

describe('ScenarioGroup', () => {
  it('Task chips, Shape, then SLO and Rack power, each under its label', () => {
    const h = draw(CONTROLS)
    expect(labels(h)).toEqual(['Task', 'Shape (ISL / OSL)', 'SLO (tok/s per user)', 'Rack power'])
    expect(h).toContain('>Text<')
    expect(h).toContain('>Image + text<')
  })
  it('a unit is written after its field and describes it; a field with none has neither', () => {
    const h = draw(CONTROLS)
    const inputs = [...h.matchAll(/<input [^>]*>/g)].map((m) => /aria-describedby="([^"]*)"/.exec(m[0])?.[1]).filter((_, i, all) => i >= all.length - 2)
    expect(inputs[0]).toBeUndefined()
    expect(inputs[1]).toBeTruthy()
    expect(new RegExp(`<span [^>]*id="${inputs[1]}"[^>]*>([^<]*)</span>`).exec(h)?.[1]).toBe('kW')
  })
  it('SLO and Rack power come and go with the controls given', () => {
    expect(labels(draw({ ...CONTROLS, slo: undefined, rack: undefined }))).toEqual(['Task', 'Shape (ISL / OSL)'])
    expect(labels(draw({ ...CONTROLS, rack: undefined }))).toEqual(['Task', 'Shape (ISL / OSL)', 'SLO (tok/s per user)'])
  })
  it('the shape reports with its control\'s key, whatever the page calls it', () => {
    const select = vi.fn()
    draw(CONTROLS, { select })
    kit.selects[0]!('128/128')
    expect(select.mock.calls).toEqual([['shape', '128/128']])
  })
  it('a number field reports with its own key; a typed figure carries the address it was typed on', () => {
    const number = vi.fn()
    draw(CONTROLS, { number }, '#releases?slo=20')
    const [slo, rack] = kit.numbers
    // A step by the buttons: no address goes with it.
    slo!.onValueChange!(21)
    // A keystroke, then the commit: the address of the keystroke goes with it.
    rack!.onChange!({})
    rack!.onValueChange!(12)
    slo!.onChange!({})
    slo!.onValueChange!(null)
    expect(number.mock.calls).toEqual([
      ['cap', 21, undefined],
      ['rack', 12, '#releases?slo=20'],
      ['cap', null, '#releases?slo=20'],
    ])
  })
  it('Codex #13: a figure typed on one address and committed after Back reached another is refused by the page\'s rule', () => {
    const number = vi.fn()
    draw(CONTROLS, { number }, '#releases?metric=tpkw&slo=30')
    kit.numbers[0]!.onChange!({})
    kit.numbers[0]!.onValueChange!(25)
    const typedAt = number.mock.calls[0]?.[2] as string
    expect(typedHere(typedAt, '#releases?metric=tpkw&slo=30')).toBe(true)
    expect(typedHere(typedAt, '#releases?metric=tpkw')).toBe(false)
    expect(typedHere(typedAt, '#explorer?kw_rngd=5')).toBe(false)
  })
})
