import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PowerRow, ServerPowerFields } from './server-power-fields'

// Server power as rows (feedback round 1, F11; designer, 15 Dec, question 3: "always open, each figure with kW"): a
// row per hardware, its label, its number field and "kW" after it, lined up as the kit's field-rows pattern; one line
// under the rows says which figures are placeholders and describes every field. Explorer's popover adds its rack power
// row to the same set and says its own line (power-control.tsx).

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

const FIGURES = [
  { family: 'rngd', name: 'RNGD', kw: 3, placeholder: false },
  { family: 'h100', name: 'H100', kw: 10.2, placeholder: true },
] as const
const text = (html: string) => html.replace(/<[^>]+>/g, '')
// Every row: its label, the field's value, what follows the field, and what describes the field.
function rows(html: string) {
  return html.split(/(?=<div data-slot="field" class="ui-field" data-orientation="horizontal")/).slice(1).map((row) => {
    const input = /<input [^>]*>/.exec(row)?.[0] ?? ''
    const described = (/aria-describedby="([^"]+)"/.exec(input)?.[1] ?? '').split(' ').filter(Boolean).map((d) => new RegExp(`id="${d}"[^>]*>([^<]+)<`).exec(html)?.[1])
    // What the row holds after the number field (its group's last closing tag) up to the row's end.
    const field = row.indexOf('data-slot="number-field"')
    const after = /<\/button><\/div><\/div>(.*?)<\/div>/.exec(row.slice(field))?.[1] ?? ''
    return { label: /<label [^>]*>([^<]+)<\/label>/.exec(row)?.[1], value: /\svalue="([^"]*)"/.exec(input)?.[1], after: text(after).trim(), described }
  })
}

describe('ServerPowerFields (F11)', () => {
  it('a row per hardware: its label, its field with the figure, then "kW"; the unit describes the field', () => {
    const html = renderToStaticMarkup(<ServerPowerFields figures={FIGURES} onChange={() => {}} />)
    const r = rows(html)
    expect(r.map((x) => [x.label, x.value, x.after])).toEqual([
      ['RNGD', '3', 'kW'],
      ['H100', '10.2', 'kW'],
    ])
    for (const x of r) expect(x.described[0]).toBe('kW')
  })
  it('its legend is "Server power", with no "· kW", since each figure says it; one line says which are placeholders, describing every field', () => {
    const html = renderToStaticMarkup(<ServerPowerFields figures={FIGURES} onChange={() => {}} />)
    expect(html).toMatch(/<legend [^>]*>Server power<\/legend>/)
    expect(html).not.toContain('Server power · kW')
    expect(html.match(/Per 8-card server\. H100 is a placeholder figure\./g)).toHaveLength(1)
    for (const x of rows(html)) expect(x.described).toContain('Per 8-card server. H100 is a placeholder figure.')
  })
  it('named by what the page names (a card title): no legend of its own', () => {
    const html = renderToStaticMarkup(<ServerPowerFields figures={FIGURES} labelledBy="power-title" onChange={() => {}} />)
    expect(html).toMatch(/<fieldset [^>]*aria-labelledby="power-title"/)
    expect(html).not.toContain('<legend')
  })
  it('rows given after the server rows join the same set, before the line; a line given is said in place of the usual one, and null says none', () => {
    const html = renderToStaticMarkup(
      <ServerPowerFields figures={FIGURES} onChange={() => {}} after={<PowerRow id="rack" label="Rack power" kw={15} onChange={() => {}} />} />,
    )
    expect(rows(html).map((x) => [x.label, x.value, x.after])).toEqual([
      ['RNGD', '3', 'kW'],
      ['H100', '10.2', 'kW'],
      ['Rack power', '15', 'kW'],
    ])
    expect(html.indexOf('H100 is a placeholder figure')).toBeGreaterThan(html.indexOf('Rack power'))
    const own = renderToStaticMarkup(<ServerPowerFields figures={FIGURES} onChange={() => {}} line="Ask the vendor." />)
    expect(own).not.toContain('placeholder figure')
    expect(rows(own).map((x) => x.described)).toEqual([['kW', 'Ask the vendor.'], ['kW', 'Ask the vendor.']])
    const none = renderToStaticMarkup(<ServerPowerFields figures={FIGURES} onChange={() => {}} line={null} />)
    expect(none).not.toContain('data-slot="field-description"')
    expect(rows(none).map((x) => x.described)).toEqual([['kW'], ['kW']])
  })
  it('a change reports its family and the figure; an emptied field null', () => {
    const onChange = vi.fn()
    renderToStaticMarkup(<ServerPowerFields figures={FIGURES} onChange={onChange} />)
    kit.fields[1]!.f(9)
    kit.fields[0]!.f(null)
    expect(onChange.mock.calls).toEqual([['h100', 9, undefined], ['rngd', null, undefined]])
  })
})
