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

// The page an old alias shows, whose link it marks: #embed is Explorer on Embedding or Rerank (slice 8, D152; the
// designer, 22 Dec). The old viewer marked none there (common.js:319).
const ALIAS_OF: Readonly<Record<string, PageId>> = { embed: 'explorer' }

// The link marked as the current page, from the page name the address holds (CurrentRoute.addressPage), as the old
// viewer compares each link with '#' + PAGE (common.js:319): none on Run details, which has no link; Explorer on an old
// #embed link.
export function currentNavPage(addressPage: string): PageId | null {
  const page = Object.hasOwn(ALIAS_OF, addressPage) ? ALIAS_OF[addressPage] : addressPage
  return NAV_PAGES.find((p) => p.id === page)?.id ?? null
}
