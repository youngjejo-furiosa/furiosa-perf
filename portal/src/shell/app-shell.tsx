import { FuriosaSymbol, NavBar, ScrollArea, Tabs, TabsList, TabsTrigger, ToastProvider } from '@furiosa-ai/ui-kit/components'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useHrefFor, useOpenPage, type PageId } from '../settings'
import { NAV_PAGES } from './pages'
import { useSelectKeepsFocus } from './select-focus'
import { usePageKeys } from './use-page-keys'

export type PageTabsVariant = 'underline' | 'segmented'

export interface AppShellProps {
  // The tab selected as the current page; null selects none (Run details, an old #embed link).
  current: PageId | null
  // How the page tabs are drawn: the kit Tabs variant, on both tab lists.
  tabsVariant?: PageTabsVariant
  children: ReactNode
}

// The five pages as the kit's Tabs, with no panels: selecting a tab goes to its page (a new history entry, as a link
// did), and the current page is the selected tab. Kit Tabs have no link form, so a tab cannot be opened in a new
// browser tab. With no panels, the selected tab's aria-controls names no element (axe: aria-valid-attr-value; the
// kit's own catalog lists the same for its panel-less demos); a page as the panel would make the whole page a tab stop.
// ui-kit-gap: a narrow form for page tabs in the NavBar (kit ask K6). The tabs are drawn twice, once in the bar and
// once in a row under it; CSS (styles.css) shows one and sets the other to display: none, so only one set reaches
// assistive technology. The row is a sideways ScrollArea: at 375px the five tabs are wider than the window.
function PageTabs({ current, variant, row }: { current: PageId | null; variant: PageTabsVariant; row: boolean }): React.JSX.Element {
  const open = useOpenPage()
  const navRef = useRef<HTMLElement>(null)
  // ui-kit-gap: kit Tabs with no tab selected leave the whole list out of the tab order (each trigger gets
  // tabIndex -1, and a trigger takes no tabIndex of ours). With no page current, the first tab takes the list's one
  // tab stop, as in the ARIA tabs pattern; once a tab is selected, every tab gets back the kit's own value.
  useLayoutEffect(() => {
    const tabs = [...(navRef.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])]
    tabs.forEach((tab, at) => {
      tab.tabIndex = (current === null ? at === 0 : tab.getAttribute('aria-selected') === 'true') ? 0 : -1
    })
  }, [current])
  // ui-kit-gap: NavBar tabs: full-height tabs with the underline on the bar's edge. Underline only: each tab fills
  // the bar (or the row) from top to bottom edge, and the current tab's underline lies on that edge (styles.css).
  const edge = variant === 'underline'
  const tabsClass = [row && 'portal-nav-row-tabs', edge && 'portal-edge-tabs'].filter(Boolean).join(' ') || undefined
  const tabs = (
    <Tabs value={current ?? ''} onValueChange={(page) => open(page as PageId)} className={tabsClass}>
      <TabsList variant={variant} className={edge ? 'portal-edge-tabs-list' : undefined}>
        {NAV_PAGES.map(({ id, label }) => (
          <TabsTrigger key={id} value={id} className={edge ? 'portal-edge-tab' : undefined}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
  return (
    <nav aria-label="Pages" className={`${row ? 'portal-nav-row' : 'portal-nav-in-bar'}${edge ? ' portal-edge' : ''}`} ref={navRef}>
      {row ? (
        <ScrollArea orientation="horizontal" label="Page tabs" className={edge ? 'portal-nav-row-scroll portal-edge-scroll' : 'portal-nav-row-scroll'}>
          {tabs}
        </ScrollArea>
      ) : (
        tabs
      )}
    </nav>
  )
}

// The top bar, the page tabs and the page under them. The kit's ToastProvider wraps it all, once, as the kit's guide
// asks (slice 4 task 11): it draws the toasts itself, after the page; a page says what an action did with useToast
// (Explorer's Export menu: "Link copied", D75).
//
// ui-kit-gap: the app shell (feedback round 1, F1-F8 and F12; kit ask K64, widening K7). At 60rem and wider the shell is
// as tall as the window: the bar, then the page's regions (regions.tsx), and the document has nothing to scroll
// (styles.css). The page draws its own regions: SidePage a column and a main area, OnePage a main area alone. The kit's
// SidebarProvider / Sidebar / SidebarInset is not used (F12): its rail is a 256 px menu with its own collapse and
// surface, and the column here is a panel of settings cards. The page keys reach the main area (usePageKeys, F7). A
// Select's option chosen with the mouse leaves focus on its trigger, so the kit's return of focus scrolls nothing
// (useSelectKeepsFocus, K74).
export function AppShell({ current, tabsVariant = 'underline', children }: AppShellProps): React.JSX.Element {
  const hrefFor = useHrefFor()
  usePageKeys()
  useSelectKeepsFocus()
  // ui-kit-gap: NavBar tabs: full-height tabs with the underline on the bar's edge. With underline tabs the bar's
  // slots fill its height (styles.css), so the tabs can.
  const barClass = tabsVariant === 'underline' ? 'portal-bar-edge-tabs' : undefined
  return (
    <ToastProvider>
      <div className="portal-app">
        <NavBar
          className={barClass}
          logo={
            // As the kit's Apps Hub template: the symbol, then the title, in one link to the default page. The title
            // names the link; the symbol is hidden from assistive technology. The symbol is red through its own class.
            <a href={hrefFor('summary')}>
              <FuriosaSymbol size="lg" className="portal-brand-mark" />
              Benchmark report
            </a>
          }
          actions={<PageTabs current={current} variant={tabsVariant} row={false} />}
        />
        <PageTabs current={current} variant={tabsVariant} row />
        <main className="portal-body">{children}</main>
      </div>
    </ToastProvider>
  )
}
