import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TypedNumberField, typedHere } from './typed-number-field'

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
