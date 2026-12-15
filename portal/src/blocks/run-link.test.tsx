import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { RunLink } from './run-link'

// A run's name as a link (layout B2, L14; the designer, 14 Dec: "the links with red underlines I think they're too
// accentuated"): the kit's Link in its default variant, foreground and dimming on hover, never the inline variant's
// brand-red line, plus one quiet neutral underline of the portal's own so the name still reads as a link in muted text.

const tag = (html: string) => /<a\b[^>]*>/.exec(html)?.[0] ?? ''

describe('RunLink', () => {
  it('is the kit Link in its default variant, with its own class and the data-run-link marker', () => {
    const html = renderToStaticMarkup(<RunLink href="#explorer?drawer=r1">RNGD ×4</RunLink>)
    const a = tag(html)
    expect(a).toContain('href="#explorer?drawer=r1"')
    expect(a).toContain('data-variant="default"')
    expect(a).not.toContain('data-variant="inline"')
    expect(a).toMatch(/class="ui-link run-link"/)
    expect(a).toContain('data-run-link=""')
    expect(html).toMatch(/>RNGD ×4<\/a>$/)
  })
  it('passes its name and its click through', () => {
    let clicked = 0
    const el = RunLink({ href: '#x', 'aria-label': 'RNGD ×4 · furiosa-llm 2026.4.0', onClick: () => clicked++, children: 'RNGD ×4' })
    const html = renderToStaticMarkup(el)
    expect(tag(html)).toContain('aria-label="RNGD ×4 · furiosa-llm 2026.4.0"')
    const props = el.props as { onClick?: (e: unknown) => void }
    props.onClick?.({})
    expect(clicked).toBe(1)
  })
  it('without a name of its own, it has no aria-label: its text names it', () => {
    expect(tag(renderToStaticMarkup(<RunLink href="#x">H200 ×1</RunLink>))).not.toContain('aria-label')
  })
  it('download: the address is saved as a file rather than opened (Data\'s JSON link, slice 7 D117); off by default', () => {
    expect(tag(renderToStaticMarkup(<RunLink href="data/runs/r1.json" download>JSON</RunLink>))).toMatch(/ download=""/)
    expect(tag(renderToStaticMarkup(<RunLink href="data/runs/r1.json" download={false}>JSON</RunLink>))).not.toContain('download')
    expect(tag(renderToStaticMarkup(<RunLink href="#run?id=r1">Details</RunLink>))).not.toContain('download')
  })
  // The kit's link already sets the line's thickness (1 px) and offset; the portal adds only the line and its colour.
  it('its one rule: an underline in foreground-subtle, marked as a kit gap, aimed at no kit class (Codex #17)', () => {
    const css = readFileSync(new URL('./run-link.css', import.meta.url), 'utf8')
    expect(css).toMatch(/ui-kit-gap:/)
    const rule = /\.run-link\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(rule).toMatch(/text-decoration-line:\s*underline;/)
    expect(rule).toMatch(/text-decoration-color:\s*var\(--ui-color-foreground-subtle\);/)
    expect(css).not.toMatch(/\.ui-link|--ui-color-brand/)
  })
})
