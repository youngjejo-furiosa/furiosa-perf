/*
 * Copied from the kit's pattern `dist/patterns/page-header.tsx` (+ `page-header.css`) at @furiosa-ai/ui-kit 0.1.0.
 * A copied pattern does not update with the kit: compare it with the kit's copy when the kit is updated.
 *
 * Changes from the pattern, and nothing else: the component and its class are renamed (PageHead,
 * page-head-description); the sample title, line, Share and Export buttons are now the `title`, `children` and
 * `actions` props, and the line and the actions are left out when not given; the two sample cards are gone, so
 * the page puts its own content after the head, in a `Stack gap="xl"` with the head, as the pattern does.
 * Added: `data`, for lines that are data rather than a sentence (Run details: the model ID and the run line),
 * which then run the page's width instead of the pattern's 60ch measure, as the old viewer's run line does.
 * Added (feedback round 1, task 11b): `tabIndex={-1}` on the title, so a script can focus it (the run drawer's focus
 * fallback) while Tab passes it by, and its class `page-head-title`, which keeps it drawn as unfocused (page-head.css).
 *
 * What makes it right (the pattern's own notes):
 *   - The title is `Heading level={1}` with NO `size`: level 1 gives the tool-page size (28px, regular weight).
 *   - `uppercase` sets it in capitals with the kit's letter-spacing.
 *   - The gap under the head (`xl`) is twice the gaps inside the content (`md`), so the head reads as the page's
 *     and not as one more block of content.
 */
import { Heading, Stack } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import './page-head.css'

export interface PageHeadProps {
  // Written as a person reads it; the kit sets it in capitals.
  title: string
  // The line under the title: what the page is for, or which run.
  children?: ReactNode
  // The page's own buttons, at the right.
  actions?: ReactNode
  // The lines under the title are data (an ID, a run line), not a sentence: no reading measure.
  data?: boolean
}

export function PageHead({ title, children, actions, data = false }: PageHeadProps): React.JSX.Element {
  return (
    <Stack align="start" direction="row" gap="lg" justify="between" wrap>
      <Stack gap="sm">
        {/* Task 11b: takes focus from a script, never from Tab, so the run drawer's focus fallback (`main h1`,
            drawerFocusTarget) can move focus here, drawn as it is unfocused (page-head.css). Not in the kit's pattern. */}
        <Heading className="page-head-title" level={1} tabIndex={-1} uppercase>
          {title}
        </Heading>
        {children !== undefined && (
          <p className={data ? 'page-head-description page-head-data' : 'page-head-description'}>{children}</p>
        )}
      </Stack>
      {actions !== undefined && (
        <Stack align="center" direction="row" gap="sm">
          {actions}
        </Stack>
      )}
    </Stack>
  )
}
