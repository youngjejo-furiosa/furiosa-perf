import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AppShell } from './app-shell'
import { SidePage } from './side-page'
import { createSettingsStore, SettingsProvider } from '../settings'
import { createFakeWindow } from '../settings/fake-window'

// SidePage (D27, kit ask K7, widened by K64 in feedback round 1): the app layout's two regions, a control column and a
// main area, under a strip that holds the page title across both (F30, option A, the designer's pick of 17 Dec),
// stacking on narrow screens with the title first (F5). The regions' scrolling is CSS and the shell's; the browser
// checks it (scripts/scroll-checks.mjs). Here: the parts.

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

  it('the title first, in a strip of its own and in neither region (F30 A); then the column; then the main area, a kit ScrollArea named by the title', () => {
    const strip = html.indexOf('class="side-page-strip"')
    const column = html.indexOf('class="side-page-column"')
    const region = html.search(/<div [^>]*data-slot="scroll-area"[^>]*class="[^"]*portal-region-main[^"]*side-page-region/)
    const main = html.indexOf('class="side-page-main"')
    expect(strip).toBeGreaterThan(-1)
    expect(html.indexOf('<h1')).toBeGreaterThan(strip)
    expect(html.indexOf('</h1>')).toBeLessThan(column)
    expect(html.indexOf('the controls')).toBeGreaterThan(column)
    expect(html.indexOf('the controls')).toBeLessThan(region)
    expect(region).toBeGreaterThan(column)
    expect(main).toBeGreaterThan(region)
    expect(html.indexOf('the main column')).toBeGreaterThan(main)
    // The main area keeps its name from the title, but no title of its own inside it.
    expect(html.slice(region)).not.toContain('<h1')
    expect(html.slice(region)).toMatch(/aria-label="Explorer"|portal-region-main/)
  })

  // Codex #5 (the addendum's review): the drawer's focus fallback finds the page's title as `main h1`. The strip is in
  // the shell's main, so the title is still found there.
  it('in the shell, the strip’s title is inside the page’s main, where the drawer’s focus fallback looks for it', () => {
    const store = createSettingsStore({ window: createFakeWindow('#explorer') })
    const shell = renderToStaticMarkup(
      <SettingsProvider store={store}>
        <AppShell current="explorer">
          <SidePage title="Explorer" controls={<p>the controls</p>}>
            <p>the main column</p>
          </SidePage>
        </AppShell>
      </SettingsProvider>,
    )
    const main = shell.indexOf('<main')
    expect(main).toBeGreaterThan(-1)
    expect(shell.indexOf('<h1')).toBeGreaterThan(main)
    expect(shell.indexOf('</main>')).toBeGreaterThan(shell.indexOf('</h1>'))
  })

  // Layout B2, L7: the column's cards are 352 px wide (192 + 128 + 32, on the kit's scale), so the Task row's 295 px
  // fits in a card's content; the column's region adds the frame's side on its left (F2). The width a browser draws is
  // checked by explorer-options.mjs (panels); here, the rule as written, wide and narrow.
  const css = readFileSync(new URL('./side-page.css', import.meta.url), 'utf8')
  const wide = css.slice(css.indexOf('@media (width >= 60rem)'), css.indexOf('@media (width < 60rem)'))
  it('the column is the frame’s side plus 352 px on the kit’s scale at 60rem and wider; below, the page stacks', () => {
    expect(css).toMatch(
      /@media \(width >= 60rem\) \{\s*\.side-page \{\s*display: grid;\s*grid-template-columns: calc\(var\(--portal-side\) \+ var\(--ui-space-48\) \+ var\(--ui-space-32\) \+ var\(--ui-space-8\)\) minmax\(0, 1fr\);/,
    )
    expect(css).toMatch(/@media \(width < 60rem\) \{\s*\.side-page \{\s*display: flex;\s*flex-direction: column;/)
  })

  it('at 60rem and wider the strip is a row of its own over both columns, at the frame’s side, 32 px under the bar; the regions take the row left (F30 A)', () => {
    expect(wide).toMatch(/\.side-page \{[^}]*grid-template-rows: auto minmax\(0, 1fr\);/)
    expect(wide).toMatch(/\.side-page-strip \{[^}]*grid-column: 1 \/ -1;[^}]*padding: var\(--ui-space-8\) var\(--portal-side\) 0;/)
    // Below 60rem the strip takes no padding of its own: the page's padding places it, as it placed the title before.
    expect(css.slice(css.indexOf('@media (width < 60rem)'))).not.toContain('.side-page-strip')
  })
})
