import { DataPage } from './pages/data/data-page'
import { ExplorerPage } from './pages/explorer/explorer-page'
import { NotRebuiltYet } from './pages/not-rebuilt-yet'
import { ReleasesPage } from './pages/releases/releases-page'
import { RunDetailsPage } from './pages/run-details'
import { SummaryPage } from './pages/summary/summary-page'
import { useRoute } from './settings'
import { AppShell, currentNavPage, PageBoundary } from './shell'

// The shell around the page the address shows. Run details (slice 1), Explorer (slice 2), RNGD vs GPU (slice 5), Releases
// (slice 6) and Data (slice 7) are rebuilt; every other page is a placeholder in this build until its slice replaces it. A page that throws while drawing
// shows the failure alert inside the shell, as the old router did; the next address tries again. The page tabs' look is one prop,
// tabsVariant: 'underline' or 'segmented' (the designer chooses).
export function App(): React.JSX.Element {
  const route = useRoute()
  return (
    <AppShell current={currentNavPage(route.addressPage)} tabsVariant="underline">
      <PageBoundary resetKey={route}>
        {route.page === 'run' ? (
          <RunDetailsPage />
        ) : route.page === 'explorer' ? (
          <ExplorerPage />
        ) : route.page === 'summary' ? (
          <SummaryPage />
        ) : route.page === 'releases' ? (
          <ReleasesPage />
        ) : route.page === 'data' ? (
          <DataPage />
        ) : (
          <NotRebuiltYet page={route.page} />
        )}
      </PageBoundary>
    </AppShell>
  )
}
