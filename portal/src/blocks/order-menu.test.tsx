import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OrderMenu } from './order-menu'

// "Ranked by Total" as words that open the ways to rank (layout plan, task 5). What a pick writes, the chosen one
// included, and that the menu closes and gives the focus back, are in the browser checks (releases-checks `selects`).
describe('OrderMenu', () => {
  const html = renderToStaticMarkup(
    <OrderMenu control={{ key: 'sort', label: 'Ranked by', value: 'abs', options: [{ value: 'total', label: 'Total' }, { value: 'abs', label: 'Biggest change (±)' }] }} onChange={() => {}} />,
  )
  it('the words, then a button of the value, said with them, that opens a menu', () => {
    const button = /<button\b[^>]*>[\s\S]*?<\/button>/.exec(html)?.[0] ?? ''
    expect(html).toMatch(/^<span class="order-menu">Ranked by <button/)
    expect(button).toMatch(/aria-label="Ranked by Biggest change \(±\)"/)
    expect(button).toMatch(/aria-haspopup="menu"/)
    expect(button).toMatch(/aria-expanded="false"/)
    expect(button).toMatch(/data-control="sort"/)
    expect(button.replace(/<[^>]+>/g, '')).toBe('Biggest change (±)')
  })
  it('the menu: "Rank by" over one item per way, the one in use checked', () => {
    expect(html).toMatch(/data-slot="dropdown-menu-label"[^>]*>Rank by</)
    expect([...html.matchAll(/<div\b[^>]*role="menuitemradio"[^>]*aria-checked="(true|false)"/g)].map((m) => m[1])).toEqual(['false', 'true'])
  })
})
