import { Stack } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { PageHead } from './page-head'
import './side-page.css'

export interface SidePageProps {
  // The page title, written as a person reads it; the kit sets it in capitals.
  title: string
  // The column of controls: a ControlGroups.
  controls: ReactNode
  // The main column.
  children: ReactNode
}

// ui-kit-gap: a side-panel page (kit ask K7): a control column beside the main column, sticking under the bar and
// scrolling by itself, stacking above the main column on narrow screens. The kit's panel-sections pattern is the
// column's inside (ControlGroups); the page grid, the sticking and the stacking are this part's (side-page.css).
// Shared later by RNGD vs GPU and Releases.
export function SidePage({ title, controls, children }: SidePageProps): React.JSX.Element {
  return (
    <Stack gap="xl">
      <PageHead title={title} />
      <div className="side-page">
        <div className="side-page-column">{controls}</div>
        <div className="side-page-main">{children}</div>
      </div>
    </Stack>
  )
}
