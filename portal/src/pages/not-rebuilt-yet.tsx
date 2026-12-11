import type { PageId } from '../settings'
import { PageHead } from '../shell/page-head'
import { PAGE_TITLES } from '../shell/pages'

// A page not rebuilt in this build: its title and one line saying so (D12). It exists so that navigation, the
// current-page mark and Back can be judged. Never published.
export function NotRebuiltYet({ page }: { page: PageId }): React.JSX.Element {
  return <PageHead title={PAGE_TITLES[page]}>This page is not rebuilt yet.</PageHead>
}
