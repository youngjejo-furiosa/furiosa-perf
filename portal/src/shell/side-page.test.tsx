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
})
