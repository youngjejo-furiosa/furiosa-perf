import { Stack } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { PageHead } from './page-head'
import { MainRegion } from './regions'
import './side-page.css'

export interface SidePageProps {
  // The page title, written as a person reads it; the kit sets it in capitals.
  title: string
  // The column of controls: a ControlGroups, which is the column's region.
  controls: ReactNode
  // The main column.
  children: ReactNode
}

// ui-kit-gap: a side-panel page (kit ask K7, widened by K64): the app layout's two regions (feedback round 1, F2) under
// the page title's strip (F30, option A, the designer's pick of 17 Dec, which replaces F4's title in the main area).
// At 60rem and wider the strip holds the title across both sides, fixed under the bar, and under it the column
// (ControlGroups, a region of its own) and the main area each fill the rest of the window's height and scroll by
// themselves; their content eases out under the strip (the top fade, regions.css). Below 60rem the page scrolls and
// stacks as before the round (side-page.css): the title, the column, then the main column. Shared by Explorer, RNGD vs
// GPU and Releases.
export function SidePage({ title, controls, children }: SidePageProps): React.JSX.Element {
  return (
    <div className="side-page">
      <div className="side-page-strip">
        <PageHead title={title} />
      </div>
      <div className="side-page-column">{controls}</div>
      <MainRegion label={title} className="side-page-region">
        <Stack gap="xl" className="side-page-stack">
          <div className="side-page-main">{children}</div>
        </Stack>
      </MainRegion>
    </div>
  )
}
