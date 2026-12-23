import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { parameterRows, readCustomY } from '../../domain/custom-y'
import { FORMULA_TITLE, FormulaPanel } from './formula-panel'

// The formula panel (D65; slice 4 task 7): its title (question 12), the Name and Formula fields, the validity line
// tied to the formula's field (Codex 17), the names a formula may use, the parameter table with one named field per
// parameter, hardware and count (Codex 17), and the sentence under it.

const RUNS = [
  { hw: 'RNGD', n: 4 },
  { hw: 'RTX-PRO-6000', n: 2 },
]
const draw = (settings: Record<string, string>) => {
  const custom = readCustomY(settings)
  return renderToStaticMarkup(<FormulaPanel custom={custom} rows={parameterRows(RUNS, custom)} at="#explorer" onFormula={() => {}} onParam={() => {}} />)
}
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const labelFor = (html: string, label: string) => new RegExp(`<label [^>]*for="([^"]+)"[^>]*>${label}</label>`).exec(html)?.[1]
const inputById = (html: string, id: string) => new RegExp(`<input [^>]*id="${id}"[^>]*>`).exec(html)?.[0] ?? ''
const attr = (tag: string, name: string) => new RegExp(`${name}="([^"]*)"`).exec(tag)?.[1]

describe('FormulaPanel', () => {
  it('is titled "Cost (TCO) or custom metric" (question 12)', () => {
    expect(FORMULA_TITLE).toBe('Cost (TCO) or custom metric')
    expect(draw({})).toMatch(/<h2[^>]*>Cost \(TCO\) or custom metric<\/h2>/)
  })

  it('the Name and Formula fields hold the address’s name and formula; the formula in the mono face, spell-check off', () => {
    const html = draw({ fname: 'Tokens per dollar', fy: 'out * a' })
    const name = inputById(html, labelFor(html, 'Name') ?? '-')
    const formula = inputById(html, labelFor(html, 'Formula') ?? '-')
    expect(attr(name, 'value')).toBe('Tokens per dollar')
    expect(attr(formula, 'value')).toBe('out * a')
    expect(attr(formula, 'class')).toContain('formula-panel-mono')
    expect(attr(formula, 'spellCheck') ?? attr(formula, 'spellcheck')).toBe('false')
  })

  it('the defaults when the address has none: "Custom", "out / n * 8 / a"', () => {
    const html = draw({})
    expect(attr(inputById(html, labelFor(html, 'Name') ?? '-'), 'value')).toBe('Custom')
    expect(attr(inputById(html, labelFor(html, 'Formula') ?? '-'), 'value')).toBe('out / n * 8 / a')
  })

  it('the validity line describes the formula’s field (Codex 17): valid, or the old message', () => {
    for (const [fy, want, kind] of [
      ['out * a', 'The formula is valid.', 'valid'],
      ['out / (n * 8', 'The formula is not valid: expected ) at the end', 'not-valid'],
    ] as const) {
      const html = draw({ fy })
      const formula = inputById(html, labelFor(html, 'Formula') ?? '-')
      const described = attr(formula, 'aria-describedby')?.split(' ').at(-1) ?? '-'
      const line = new RegExp(`<[a-z]+ [^>]*id="${described}"[^>]*>([^<]*)<`).exec(html)
      expect(line?.[1], fy).toBe(want)
      expect(line?.[0], fy).toContain(`data-formula-validity="${kind}"`)
    }
  })

  it('"y =" is written before the field and said with it, before the validity', () => {
    const html = draw({ fy: 'out * a' })
    const formula = inputById(html, labelFor(html, 'Formula') ?? '-')
    const [y, validity] = (attr(formula, 'aria-describedby') ?? '').split(' ')
    expect(new RegExp(`<span [^>]*id="${y}"[^>]*>([^<]*)</span>`).exec(html)?.[1]).toBe('y =')
    expect(validity).toBeTruthy()
    expect(html.indexOf(`id="${y}"`)).toBeLessThan(html.indexOf(formula as string))
  })

  // Task 13, the slice's code review (finding 10): the line is said as the reader types, valid or not, so one polite
  // live region holds it in both states (a region mounted with its message already in it is often not read), and the
  // field says when what it holds is not valid.
  it('the validity line sits in one live region in both states; the field is marked invalid only when it is', () => {
    for (const [fy, invalid] of [['out * a', false], ['out / (n * 8', true]] as const) {
      const html = draw({ fy })
      const formula = inputById(html, labelFor(html, 'Formula') ?? '-')
      const described = attr(formula, 'aria-describedby')?.split(' ').at(-1) ?? '-'
      expect(html, fy).toMatch(new RegExp(`<div role="status" class="formula-panel-validity"><[a-z]+ [^>]*id="${described}"`))
      expect(html.match(/role="status"/g)?.length, fy).toBe(1)
      // The kit's FieldError is an alert by default: inside the region it is not one.
      expect(html, fy).not.toContain('role="alert"')
      expect(attr(formula, 'aria-invalid'), fy).toBe(invalid ? 'true' : undefined)
    }
  })

  it('the names a formula may use, in three groups, each in code', () => {
    const html = draw({ fy: 'out * a / b' })
    const names = text(html.slice(html.indexOf('Names a formula may use')))
    expect(names).toContain('Point values out conc n isl osl ttft50 ttft99 tpot50 tpot99 power')
    expect(names).toContain('Parameters a b')
    expect(names).toContain('Functions min max log log10 sqrt abs exp')
    expect(text(draw({ fy: 'out * 2' }))).toContain('Parameters none')
  })

  it('one row per hardware and count, one field per parameter named by its parameter, hardware and count, holding the address’s text as written', () => {
    const html = draw({ fy: 'out * a / b', 'p.a.RNGD.4': '1e3', 'p.b.RTX-PRO-6000.2': '-4' })
    expect(text(html)).toContain('Hardware × count a b')
    const fields = [...html.matchAll(/<input [^>]*data-param="([^"]+)"[^>]*>/g)].map((m) => [m[1], attr(m[0], 'aria-label'), attr(m[0], 'value'), attr(m[0], 'inputMode') ?? attr(m[0], 'inputmode')])
    expect(fields).toEqual([
      ['p.a.RNGD.4', 'a for RNGD ×4', '1e3', 'decimal'],
      ['p.b.RNGD.4', 'b for RNGD ×4', '', 'decimal'],
      ['p.a.RTX-PRO-6000.2', 'a for RTX PRO 6000 ×2', '', 'decimal'],
      ['p.b.RTX-PRO-6000.2', 'b for RTX PRO 6000 ×2', '-4', 'decimal'],
    ])
    expect(text(html)).toContain('A run with an empty parameter is left out. The formula and its parameters are kept in the link.')
  })

  it('no table and no sentence when the formula has no parameter, or does not read', () => {
    for (const fy of ['out * 2', 'out / (n * 8']) {
      const html = draw({ fy })
      expect(html, fy).not.toContain('data-param=')
      expect(html, fy).not.toContain('A run with an empty parameter')
    }
  })
})
