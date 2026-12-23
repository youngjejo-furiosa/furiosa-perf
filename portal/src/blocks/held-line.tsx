// A caption's line that keeps its place (D168): its text over the room of the longest one another choice on the page
// brings. `room` is that text; `roomHere` the longest on a narrow page, '' for none, where the line then goes. `note` marks
// the line for the checks. Lifted out of Explorer's pooling chart when RNGD vs GPU's caption needed it.
import type { ReactNode } from 'react'
import './held-line.css'

export interface HeldLineProps {
  room: string
  roomHere: string
  note?: string
  children?: ReactNode
}

export function HeldLine({ room, roomHere, note, children }: HeldLineProps): React.JSX.Element {
  return (
    <span className="held-line" data-chart-note={note} data-room={room} data-room-here={roomHere}>
      <span>{children}</span>
    </span>
  )
}
