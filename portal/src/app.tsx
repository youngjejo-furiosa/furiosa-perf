import { NotRebuiltYet } from './pages/not-rebuilt-yet'
import { RunDetailsPage } from './pages/run-details'
import { useRoute } from './settings'
import { AppShell, currentNavPage, PageBoundary } from './shell'

// The shell around the page the address shows. Run details is the page this slice rebuilds; every other page is a
// placeholder in this build until its slice replaces it. A page that throws while drawing shows the failure alert
// inside the shell, as the old router did; the next address tries again. The page tabs' look is one prop,
// tabsVariant: 'underline' or 'segmented' (the designer chooses).
export function App(): React.JSX.Element {
  const route = useRoute()
  return (
    <AppShell current={currentNavPage(route.addressPage)} tabsVariant="underline">
      <PageBoundary resetKey={route}>
        {route.page === 'run' ? <RunDetailsPage /> : <NotRebuiltYet page={route.page} />}
      </PageBoundary>
    </AppShell>
  )
}
