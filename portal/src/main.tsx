import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app'
import { createDataSource, DataProvider } from './data'
import { createSettingsStore, SettingsProvider } from './settings'
import './styles.css'

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root')

const store = createSettingsStore()
// The site's data/ folder and featured.json, next to the page. One source per visit: each file is fetched once.
const source = createDataSource()

createRoot(root).render(
  <StrictMode>
    <SettingsProvider store={store}>
      <DataProvider source={source}>
        <App />
      </DataProvider>
    </SettingsProvider>
  </StrictMode>,
)
