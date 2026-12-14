import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SidePage } from './side-page'

// SidePage (D27, kit ask K7): the page head, then a control column beside the main column, stacking on narrow
// screens. The sticking and the stacking are CSS; the browser checks them (scripts/explorer-layout.mjs). Here: the
// parts.

describe('SidePage', () => {
  const html = renderToStaticMarkup(
    <SidePage title="Explorer" controls={<p>the controls</p>}>
      <p>the main column</p>
    </SidePage>,
  )

  it('one page title, in the kit’s capitals', () => {
    expect(html.match(/<h1\b/g)?.length).toBe(1)
    expect(html).toMatch(/<h1 [^>]*>Explorer<\/h1>/)
  })

  it('the controls in the column, then the main column, in reading order', () => {
    const column = html.indexOf('class="side-page-column"')
    const main = html.indexOf('class="side-page-main"')
    expect(column).toBeGreaterThan(html.indexOf('</h1>'))
    expect(main).toBeGreaterThan(column)
    expect(html.indexOf('the controls')).toBeGreaterThan(column)
    expect(html.indexOf('the controls')).toBeLessThan(main)
    expect(html.indexOf('the main column')).toBeGreaterThan(main)
  })

  // Layout B2, L7: the column is 352 px (192 + 128 + 32, on the kit's scale), so the Task row's 295 px fits in its
  // card's content. The width a browser draws is checked by explorer-options.mjs (panels); here, the rule as written,
  // wide and narrow.
  it('the column is 352 px wide on the kit’s scale, and the page stacks below 60rem as before', () => {
    const css = readFileSync(new URL('./side-page.css', import.meta.url), 'utf8')
    expect(css).toMatch(/\.side-page \{[^}]*grid-template-columns: calc\(var\(--ui-space-48\) \+ var\(--ui-space-32\) \+ var\(--ui-space-8\)\) minmax\(0, 1fr\);/)
    expect(css).toMatch(/@media \(width < 60rem\) \{\s*\.side-page \{\s*grid-template-columns: minmax\(0, 1fr\);/)
  })
})
