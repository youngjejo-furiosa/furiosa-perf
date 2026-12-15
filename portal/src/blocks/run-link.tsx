// A run's name as a link (layout B2, L14): in the basis lines (the caption from task 7), the Batches column heads and
// the run drawer's "Open full run page". The designer (14 Dec): "the links with red underlines I think they're too
// accentuated. Maybe use a different type of link." So the kit's Link in its default variant (foreground, dims on
// hover, the kit's focus ring), not the inline variant's brand-red line. The default variant has no underline, and in
// muted text a foreground name differs from the words around it by colour alone (1.59:1), too little to find a link by;
// run-link.css adds one quiet neutral underline (marked ui-kit-gap). Every run link carries `data-run-link`, so the
// checks find them all and nothing else.
import { Link } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import './run-link.css'

export interface RunLinkProps {
  href: string
  // A plain click opens the drawer (explorer-page.tsx isPlainClick); any other follows the address.
  onClick?(event: React.MouseEvent<HTMLAnchorElement>): void
  // A name of its own where the text alone repeats (five "RNGD ×4" heads in Batches).
  'aria-label'?: string
  // The address is saved as a file rather than opened (Data's JSON link, slice 7 D117), under the name the browser
  // takes from it, as the old page's bare `download`.
  download?: boolean
  children: ReactNode
}

export function RunLink({ href, onClick, 'aria-label': label, download = false, children }: RunLinkProps): React.JSX.Element {
  return (
    <Link
      variant="default"
      className="run-link"
      data-run-link=""
      href={href}
      onClick={onClick}
      aria-label={label}
      download={download || undefined}
    >
      {children}
    </Link>
  )
}
