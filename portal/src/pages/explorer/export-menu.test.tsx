import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ExportMenu } from './export-menu'

// The Export menu (D71; task 11): a trigger reading "Export" with the kit's caret and the button classes, a menu named
// "Export", four items in order, the three file items disabled while they cannot run, with the reason read with each.
const noop = () => {}
const html = (ready: { picture: boolean; csv: boolean }, why?: string) =>
  renderToStaticMarkup(<ExportMenu ready={ready} why={why} onPicture={noop} onCsv={noop} onCopyLink={noop} />)
const items = (h: string) => [...h.matchAll(/<div[^>]*role="menuitem"[^>]*>([^<]*)<\/div>/g)].map((m) => ({ text: m[1], disabled: /aria-disabled="true"/.test(m[0]), describedBy: /aria-describedby="([^"]+)"/.exec(m[0])?.[1] }))

describe('ExportMenu', () => {
  it('the trigger: "Export", the button classes, the caret; the menu is named "Export"; four items in order', () => {
    const h = html({ picture: true, csv: true })
    expect(h).toMatch(/<button[^>]*class="ui-dropdown-menu-trigger ui-button"[^>]*>Export<span[^>]*ui-dropdown-menu-caret/)
    expect(h).toMatch(/role="menu"[^>]*aria-label="Export"|aria-label="Export"[^>]*role="menu"/)
    expect(items(h)).toEqual([
      { text: 'Chart as PNG', disabled: false, describedBy: undefined },
      { text: 'Chart as SVG', disabled: false, describedBy: undefined },
      { text: 'Table as CSV', disabled: false, describedBy: undefined },
      { text: 'Copy link', disabled: false, describedBy: undefined },
    ])
    expect(h).not.toContain('data-export-why')
  })

  it('while files load: the three file items disabled, each described by the one line saying why; Copy link stays', () => {
    const h = html({ picture: false, csv: false }, 'Waiting for the run files.')
    const got = items(h)
    expect(got.map((i) => i.disabled)).toEqual([true, true, true, false])
    const id = got[0]?.describedBy as string
    expect(got.slice(0, 3).every((i) => i.describedBy === id)).toBe(true)
    expect(h).toMatch(new RegExp(`<div[^>]*id="${id}"[^>]*data-export-why=""[^>]*>Waiting for the run files.</div>`))
  })

  it('the CSV alone can run (a custom Y with an empty parameter): only the picture items disabled', () => {
    expect(items(html({ picture: false, csv: true }, 'No measured point to draw.')).map((i) => i.disabled)).toEqual([true, true, false, false])
  })
})
