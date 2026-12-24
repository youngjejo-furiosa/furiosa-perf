import type { ReactNode } from 'react'
import { PageHead } from './page-head'
import { MainRegion } from './regions'
import './band-page.css'

export interface BandPageProps {
  // The page title, written as a person reads it; the kit sets it in capitals.
  title: string
  // What the page compares, in one band under the title (SetupBand).
  band: ReactNode
  // One card, as a rule; it may fill the height the window has left (band-page.css, --band-page-fill).
  children: ReactNode
}

// ui-kit-gap: a page whose controls are a band under its title (kit ask K64, with SidePage). At 60rem and wider the
// title and the band are fixed under the bar, and the main area under them fills the rest of the window's height and
// scrolls by itself, its content easing out under the band (the top fade, regions.css). Below 60rem the page scrolls:
// the title, the band, the card. RNGD vs GPU's; Releases takes it in the layout plan's task 5.
export function BandPage({ title, band, children }: BandPageProps): React.JSX.Element {
  return (
    <div className="band-page">
      <div className="band-page-strip">
        <PageHead title={title} />
        {band}
      </div>
      <MainRegion label={title} className="band-page-region">
        {children}
      </MainRegion>
    </div>
  )
}
