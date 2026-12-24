import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OptionSwitch, OptionSwitchRoom } from './option-switch'

// One of two views, both named, one pressed (layout plan, tasks 3 and 5). What a press and an arrow write is in the
// browser checks (search-checks `switch`, releases-checks `selects`).
const VIEW = { key: 'view', label: 'View', value: 'table', options: [{ value: 'table', label: 'Table' }, { value: 'arrows', label: 'Arrows' }] }
const items = (html: string) => [...html.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].map((m) => [m[2], /data-state="on"/.test(m[1] ?? '')])

describe('OptionSwitch', () => {
  it('a group with a spoken name and no drawn label, its key for the checks, and one option pressed', () => {
    const html = renderToStaticMarkup(<OptionSwitch control={VIEW} onChange={() => {}} />)
    expect(html).toMatch(/aria-label="View"/)
    expect(html).toMatch(/data-control="view"/)
    expect(html.replace(/<[^>]+>/g, ' ').trim().split(/\s+/)).toEqual(['Table', 'Arrows'])
    expect(items(html)).toEqual([['Table', true], ['Arrows', false]])
  })
  it('its place where it is not drawn: the same options, out of reach and not a control', () => {
    const html = renderToStaticMarkup(<OptionSwitchRoom name="view" labels={['Table', 'Arrows']} />)
    expect(html).toMatch(/^<span aria-hidden="true" class="option-switch-none" data-not-drawn="view" inert="">/)
    expect(html).not.toContain('data-control')
    expect(items(html)).toEqual([['Table', false], ['Arrows', false]])
  })
})
