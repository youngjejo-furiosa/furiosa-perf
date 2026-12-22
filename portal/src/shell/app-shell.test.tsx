import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { App } from '../app'
import { AppShell, type AppShellProps } from './app-shell'
import { DataProvider, type DataSource } from '../data'
import { createSettingsStore, SettingsProvider } from '../settings'
import { createFakeWindow } from '../settings/fake-window'

// Data that never arrives: the server render draws each page's first state.
const pending = () => new Promise<never>(() => {})
const source: DataSource = { index: pending, featured: pending, run: pending, runs: pending }

// The tests run in Node with no DOM, so they read the server-rendered markup as text.
function render(hash: string): string {
  const store = createSettingsStore({ window: createFakeWindow(hash) })
  return renderToStaticMarkup(
    <SettingsProvider store={store}>
      <DataProvider source={source}>
        <App />
      </DataProvider>
    </SettingsProvider>,
  )
}

const all = (html: string, re: RegExp) => [...html.matchAll(new RegExp(re, 'g'))]
const between = (html: string, open: string, close: string) => all(html, new RegExp(`${open}[\\s\\S]*?${close}`)).map((m) => m[0])
const navs = (html: string) => between(html, '<nav\\b', '</nav>')
const header = (html: string) => between(html, '<header\\b', '</header>')[0] ?? ''
const tabTexts = (html: string) => all(html, /<button\b[^>]*role="tab"[^>]*>([^<]*)<\/button>/).map((m) => m[1])
const selectedTexts = (html: string) => all(html, /<button\b[^>]*aria-selected="true"[^>]*>([^<]*)<\/button>/).map((m) => m[1])
const inTabOrder = (html: string) => all(html, /<button\b[^>]*role="tab"[^>]*tabindex="0"[^>]*>([^<]*)<\/button>/).map((m) => m[1])

function renderShell(props: Partial<AppShellProps>): string {
  const store = createSettingsStore({ window: createFakeWindow('#explorer') })
  return renderToStaticMarkup(
    <SettingsProvider store={store}>
      <AppShell current="explorer" {...props}>
        page
      </AppShell>
    </SettingsProvider>,
  )
}

describe('the shell', () => {
  it('draws one bar, two navs of the same five page tabs (in the bar and in the narrow row) and one main', () => {
    const html = render('#explorer')
    expect(all(html, /<header\b[^>]*class="ui-navbar/)).toHaveLength(1)
    expect(all(html, /<main\b/)).toHaveLength(1)
    const [bar, row] = navs(html)
    expect(navs(html)).toHaveLength(2)
    expect(header(html)).toContain(bar)
    expect(header(html)).not.toContain(row)
    for (const nav of [bar ?? '', row ?? '']) {
      expect(nav).toMatch(/^<nav\b[^>]*aria-label="Pages"/)
      expect(all(nav, /role="tablist"/)).toHaveLength(1)
      expect(tabTexts(nav)).toEqual(['RNGD vs GPU', 'Explorer', 'Releases', 'Variants', 'Data'])
      // Tabs are buttons: the navs hold no link.
      expect(nav).not.toContain('<a ')
    }
  })

  it('selects the current page once in each nav, for each of the five pages, and only it is in the tab order', () => {
    for (const [page, label] of [
      ['summary', 'RNGD vs GPU'],
      ['explorer', 'Explorer'],
      ['releases', 'Releases'],
      ['variants', 'Variants'],
      ['data', 'Data'],
    ]) {
      for (const nav of navs(render(`#${page}`))) {
        expect(selectedTexts(nav)).toEqual([label])
        expect(inTabOrder(nav)).toEqual([label])
      }
    }
  })

  // Slice 8 task 2 (the designer, 22 Dec): an old #embed link marks Explorer, the page it shows; Run details none.
  it('selects no tab on Run details, and Explorer on an old #embed link', () => {
    expect(render('#run?id=r')).not.toContain('aria-selected="true"')
    expect(render('#run?id=r')).not.toContain('aria-current')
    for (const nav of navs(render('#embed?model=m'))) {
      expect(selectedTexts(nav)).toEqual(['Explorer'])
      expect(inTabOrder(nav)).toEqual(['Explorer'])
    }
  })

  it('selects RNGD vs GPU for an unknown page, which shows it (common.js:301, 319)', () => {
    for (const nav of navs(render('#nowhere'))) expect(selectedTexts(nav)).toEqual(['RNGD vs GPU'])
  })

  it('gives every element a distinct id, though the tabs are drawn twice', () => {
    const ids = all(render('#explorer'), /\sid="([^"]+)"/).map((m) => m[1])
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('draws both tab lists in the variant asked for: underline by default, or segmented', () => {
    const variants = (html: string) => all(html, /role="tablist"[^>]*data-variant="([a-z]+)"/).map((m) => m[1])
    expect(variants(renderShell({}))).toEqual(['underline', 'underline'])
    expect(variants(renderShell({ tabsVariant: 'segmented' }))).toEqual(['segmented', 'segmented'])
    expect(variants(render('#explorer'))).toEqual(['underline', 'underline'])
  })

  it('links the symbol and the title to the default page, carrying server power, with no badge', () => {
    const bar = header(render('#data?kw_rngd=15'))
    const logo = all(bar, /<span class="ui-navbar-logo"><a\b([^>]*)>([\s\S]*?)<\/a><\/span>/)[0]
    expect(logo?.[1]).toContain('href="#summary?kw_rngd=15"')
    // The symbol is hidden from assistive technology; the title text names the link.
    expect(logo?.[1]).not.toContain('aria-label')
    expect(logo?.[2]).toMatch(/^<svg\b[^>]*aria-hidden="true"[^>]*class="ui-brand-symbol portal-brand-mark"[^>]*data-size="lg"/)
    expect(logo?.[2]).toMatch(/<\/svg>Benchmark report$/)
    expect(bar).not.toContain('ui-navbar-badge')
  })

  it('shows the page title in capitals as the one level-1 heading, and the line saying it is not rebuilt', () => {
    for (const [hash, title, rebuilt] of [
      ['#summary', 'RNGD vs GPU', true],
      ['#releases', 'Releases', true],
      ['#releases?kw_rngd=15', 'Releases', true],
      ['#embed', 'Explorer', true],
      ['#run?id=r', 'Run details', true],
      ['#data', 'Data', true],
      ['#data?kind=nope&kw_rngd=5', 'Data', true],
      ['#variants', 'Variants', false],
    ] as const) {
      const main = between(render(hash), '<main\\b', '</main>')[0] ?? ''
      const h1 = all(main, /<h1\b([^>]*)>([^<]*)<\/h1>/)
      expect(h1.map((m) => m[2])).toEqual([title])
      expect(h1[0]?.[1]).toContain('data-uppercase="true"')
      // Task 11b: the title takes focus from a script, never from Tab (tabindex -1), so the run drawer's fallback
      // (drawerFocusTarget, `main h1`) can move focus to it. Without it an h1 takes no focus at all (task 11a, 6).
      expect(h1[0]?.[1]).toContain('tabindex="-1"')
      // Run details (slice 1), Explorer (slice 2), RNGD vs GPU (slice 5), Releases (slice 6) and Data (slice 7) are rebuilt:
      // no placeholder line.
      expect(main.includes('<p class="page-head-description">This page is not rebuilt yet.</p>')).toBe(!rebuilt)
    }
  })

  it('leaves the tab stop to the kit: the shell writes no tabIndex of its own (K23, fixed in the pinned kit)', async () => {
    // A server render can't show the stop the kit gives a list with no selected tab (it is set once the list has
    // mounted): browser-checks.mjs `tabs-reach` and `tabs-keys` hold it, at 1440 and 375 px.
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('./app-shell.tsx', import.meta.url), 'utf8')
    expect(src).not.toMatch(/\.tabIndex\s*=/)
  })
})
