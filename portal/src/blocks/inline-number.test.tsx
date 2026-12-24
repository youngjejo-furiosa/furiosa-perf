import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { InlineNumber } from './inline-number'

const draw = (value: number | undefined) => renderToStaticMarkup(<InlineNumber label="SLO" unit="tok/s per user" name="slo" value={value} at="" onValueChange={() => {}} />)

describe('InlineNumber', () => {
  it('the label names the field and the unit describes it', () => {
    const html = draw(20)
    const id = /<label[^>]*for="([^"]+)"[^>]*>SLO</.exec(html)?.[1]
    expect(html).toMatch(new RegExp(`<input[^>]*id="${id}"`))
    expect(/aria-describedby="([^"]+)"/.exec(html)?.[1]).toContain(`${id}-unit`)
    expect(html).toContain(`id="${id}-unit">tok/s per user<`)
  })
  it('not used: its place alone, with nothing to use or to hear', () => {
    const html = draw(undefined)
    expect(html).not.toMatch(/<input|<button|<label/)
    expect(html).toMatch(/^<span aria-hidden="true" [^>]*data-not-drawn="slo"/)
  })
})
