import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { figureOf, givesFigure, TypedNumberField, typedAgain, typedHere } from './typed-number-field'

// A typed figure is written only on the address it was typed on (slice 4 task 13; follow-up, 14 Dec). The browser
// checks `explorer-options rackdraft,slodraft,powerdraft` type, press Back and leave the field.

describe('typedHere', () => {
  it('a value not typed (a step) is written wherever the page is', () => {
    expect(typedHere(undefined, '#explorer')).toBe(true)
  })
  it('a typed value only on the address it was typed on', () => {
    expect(typedHere('#explorer?scen=128%2F128', '#explorer?scen=128%2F128')).toBe(true)
    expect(typedHere('#explorer?scen=128%2F128', '#explorer')).toBe(false)
  })
})

describe('TypedNumberField', () => {
  it('draws the kit NumberField itself, with no wrapper between it and its row (a horizontal Field sizes its own child)', () => {
    const html = renderToStaticMarkup(<TypedNumberField id="f" value={3} at="#explorer" onValueChange={() => {}} />)
    expect(html).toMatch(/^<div [^>]*data-slot="number-field"/)
    expect(html).toMatch(/<input [^>]*id="f"[^>]*value="3"/)
  })
})

describe('the Enter that gives a figure', () => {
  it('not one an input method takes, by isComposing or key code 229, as the kit tells it; nor one already handled', () => {
    const key = (o: object, native: object = {}) => ({ key: 'Enter', defaultPrevented: false, nativeEvent: { isComposing: false, keyCode: 13, ...native }, ...o }) as unknown as React.KeyboardEvent
    expect(givesFigure(key({}))).toBe(true)
    expect(givesFigure(key({}, { isComposing: true }))).toBe(false)
    expect(givesFigure(key({}, { keyCode: 229 }))).toBe(false)
    expect(givesFigure(key({ defaultPrevented: true }))).toBe(false)
    expect(givesFigure(key({ key: 'a' }))).toBe(false)
  })
})

// Codex on layout task 5's fix: a figure typed that is the one shown is told by reading the text as the kit's field reads it.
describe('the text read as the kit reads it', () => {
  const EVERY = { maximumFractionDigits: 20 }
  it('each language\'s own marks: "6,5" is 6.5 in German and French, "6.5" and "1,000" are 6.5 and 1000 in English and Korean', () => {
    for (const locale of ['de-DE', 'fr-FR']) expect(figureOf('6,5', locale, EVERY), locale).toBe(6.5)
    expect(figureOf('1.000', 'de-DE', EVERY)).toBe(1000)
    for (const locale of ['en-US', 'ko-KR']) expect([figureOf('6.5', locale, EVERY), figureOf('1,000', locale, EVERY), figureOf('6.5 kW', locale, EVERY)], locale).toEqual([6.5, 1000, 6.5])
  })
  it('retyping the 6,5 shown is a figure given, with the address it was typed on', () => {
    expect(typedAgain('6,5', 6.5, '#releases?a', 'de-DE', EVERY)).toBe(true)
    expect(typedAgain('6.5', 6.5, '#releases?a', 'en-US', EVERY)).toBe(true)
    expect(typedAgain('6,5', 6.5, undefined, 'de-DE', EVERY)).toBe(false)
    expect(typedAgain('', 6.5, '#releases?a', 'de-DE', EVERY)).toBe(false)
  })
  it('"2,0" typed over an SLO of 20, then Back and Enter: the kit reads 2, so it is not the 20 shown; the typed address stays for the 2 the kit reports, and the page drops it on the entry Back reached', () => {
    for (const locale of ['en-US', 'ko-KR', 'de-DE']) {
      expect(figureOf('2,0', locale, EVERY), locale).toBe(2)
      expect(typedAgain('2,0', 20, '#releases?slo=20', locale, EVERY), locale).toBe(false)
    }
    expect(typedHere('#releases?slo=20', '#releases')).toBe(false)
  })
  it('every text reads as the installed kit\'s own parser reads it, in six languages', () => {
    const source = readFileSync(new URL('../../node_modules/@furiosa-ai/ui-kit/dist/components/number-field.js', import.meta.url), 'utf8')
    const from = source.indexOf('var EXPONENT_ATTEMPT')
    const to = source.indexOf('function NumberField(')
    expect(from > 0 && to > from).toBe(true)
    const kit = new Function(`${source.slice(from, to)}; return createParser`)() as (locale: string, options: object) => (text: string) => number | null
    const texts = ['6,5', '6.5', '1,000', '1.000', '2,0', '2.0', '1 000', '1\u202F000,5', '1,234,567.8', '1.234.567,8', "1'000", '-3', '\u22123', '1e3', '1e', '1e3e4', '6.5 kW', '', ' ', 'abc', '.', '-', '1,00', '12,3456', '0,001', '1.2.3', '1e-2', '1.5e+2', '٣']
    for (const locale of ['en-US', 'ko-KR', 'de-DE', 'fr-FR', 'de-CH', 'en-IN'])
      for (const t of texts) expect(figureOf(t, locale, EVERY), `${locale} "${t}"`).toBe(kit(locale, EVERY)(t) ?? Number.NaN)
  })
})
