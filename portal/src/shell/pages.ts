import type { PageId } from '../settings'

// The page links in the bar, in the old viewer's order and words (viewer/index.html:13-19). Run details has none.
export const NAV_PAGES: readonly { readonly id: PageId; readonly label: string }[] = [
  { id: 'summary', label: 'RNGD vs GPU' },
  { id: 'explorer', label: 'Explorer' },
  { id: 'releases', label: 'Releases' },
  { id: 'variants', label: 'Variants' },
  { id: 'data', label: 'Data' },
]

// Each page's title, set in capitals by the page head.
export const PAGE_TITLES: Readonly<Record<PageId, string>> = {
  summary: 'RNGD vs GPU',
  explorer: 'Explorer',
  releases: 'Releases',
  variants: 'Variants',
  data: 'Data',
  run: 'Run details',
}

// The link marked as the current page, from the page name the address holds (CurrentRoute.addressPage). As in the
// old viewer, which compares each link with '#' + PAGE (common.js:319): none on Run details, none on an old #embed
// link although it shows Explorer.
export function currentNavPage(addressPage: string): PageId | null {
  return NAV_PAGES.find((page) => page.id === addressPage)?.id ?? null
}
