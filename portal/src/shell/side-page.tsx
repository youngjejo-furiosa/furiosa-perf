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

// ui-kit-gap: a side-panel page (kit ask K7, widened by K64): the app layout's two regions (feedback round 1, F2, F4).
// At 60rem and wider the column (ControlGroups, a region of its own) and the main area each fill the window's height
// under the bar and scroll by themselves; the page title is the first thing in the main area and scrolls with it.
// Below 60rem the page scrolls and stacks as before the round: the title, the column, then the main column
// (side-page.css). Shared by Explorer, RNGD vs GPU and Releases.
export function SidePage({ title, controls, children }: SidePageProps): React.JSX.Element {
  return (
    <div className="side-page">
      <div className="side-page-column">{controls}</div>
      <MainRegion label={title} className="side-page-region">
        <Stack gap="xl" className="side-page-stack">
          <div className="side-page-head">
            <PageHead title={title} />
          </div>
          <div className="side-page-main">{children}</div>
        </Stack>
      </MainRegion>
    </div>
  )
}
