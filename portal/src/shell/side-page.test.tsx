import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SidePage } from './side-page'

// SidePage (D27, kit ask K7, widened by K64 in feedback round 1): the app layout's two regions, a control column and a
// main area whose first thing is the page title (F2, F4), stacking on narrow screens with the title first (F5). The
// regions' scrolling is CSS and the shell's; the browser checks it (scripts/scroll-checks.mjs). Here: the parts.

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

  it('the controls in the column; then the main area, a kit ScrollArea named by the title, the title first in it (F4)', () => {
    const column = html.indexOf('class="side-page-column"')
    const region = html.search(/<div [^>]*data-slot="scroll-area"[^>]*class="[^"]*portal-region-main[^"]*side-page-region/)
    const main = html.indexOf('class="side-page-main"')
    expect(column).toBeGreaterThan(-1)
    expect(html.indexOf('the controls')).toBeGreaterThan(column)
    expect(html.indexOf('the controls')).toBeLessThan(region)
    expect(region).toBeGreaterThan(column)
    expect(html.indexOf('<h1')).toBeGreaterThan(region)
    expect(main).toBeGreaterThan(html.indexOf('</h1>'))
    expect(html.indexOf('the main column')).toBeGreaterThan(main)
  })

  // Layout B2, L7: the column's cards are 352 px wide (192 + 128 + 32, on the kit's scale), so the Task row's 295 px
  // fits in a card's content; the column's region adds the frame's side on its left (F2). The width a browser draws is
  // checked by explorer-options.mjs (panels); here, the rule as written, wide and narrow.
  it('the column is the frame’s side plus 352 px on the kit’s scale at 60rem and wider; below, the page stacks, the title first', () => {
    const css = readFileSync(new URL('./side-page.css', import.meta.url), 'utf8')
    expect(css).toMatch(
      /@media \(width >= 60rem\) \{\s*\.side-page \{\s*display: grid;\s*grid-template-columns: calc\(var\(--portal-side\) \+ var\(--ui-space-48\) \+ var\(--ui-space-32\) \+ var\(--ui-space-8\)\) minmax\(0, 1fr\);/,
    )
    expect(css).toMatch(/@media \(width < 60rem\) \{\s*\.side-page \{\s*display: flex;\s*flex-direction: column;/)
    expect(css).toMatch(/\.side-page-head \{\s*order: -1;/)
  })
})
