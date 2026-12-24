// "How this is calculated" (feedback round 1, F13): the shared method note in a panel's head, for RNGD vs GPU and
// Releases (and Explorer from task 6). The kit's Popover, controlled, with hover added here:
// - resting the pointer on the trigger for 150 ms opens it; leaving the trigger and the panel closes it after 300 ms;
// - a press (click, tap, Enter, Space) pins it open, also when the pointer opened it; a second press closes it;
// - a press outside closes it, and so does a scroll that moves the trigger (both the kit's);
// - Esc (Codex #11): with focus on the trigger or in the panel, the kit closes it and focuses the trigger; with focus
//   anywhere else, it closes and focus stays where it is (the kit's own Esc since 0.1.3, K71). It never sends focus
//   anywhere but the note's own trigger;
// - a keyboard reader opens it with Enter or Space and reads it by Tab: the open panel is the next tab stop, and focus
//   there pins it, so the pointer leaving can't hide it.
// Nothing on the page moves when it opens: the panel is in the top layer. It keeps no state between visits.
//
// ui-kit-gap: a Popover that also opens on hover, or a HoverCard with a button trigger that opens on a tap (kit ask
// K65). The kit's Tooltip must not hold the only copy of something and can't be reached by touch; HoverCard's trigger
// is a link that never opens on a tap.
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from '@furiosa-ai/ui-kit/components'
import { Info } from '@phosphor-icons/react/dist/ssr/Info'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { CLOSE_AFTER_MS, nextNote, OPEN_AFTER_MS, type NoteEvent, type NoteState } from './method-note-state'
import './method-note.css'

export interface MethodNoteProps {
  // The method, in sentences; each line its own element.
  children: ReactNode
  // Which of its edges the panel shares with the words: their start, in a panel's head; their end, at the far end of a bar.
  align?: 'start' | 'end'
}

const NAME = 'How this is calculated'

// A pointer that can rest: a mouse or a pen. A touch has no hover; its tap is a press.
const rests = (event: PointerEvent) => event.pointerType === 'mouse' || event.pointerType === 'pen'

// The place of a note with nothing to say (RNGD vs GPU with no result): what its bar holds keeps its rows.
export function MethodNoteRoom(): React.JSX.Element {
  return (
    <div aria-hidden="true" className="method-note method-note-none" data-not-drawn="note">
      <span className="method-note-trigger">
        <Info size={16} weight="light" />
        {NAME}
      </span>
    </div>
  )
}

export function MethodNote({ children, align = 'start' }: MethodNoteProps): React.JSX.Element {
  const [state, setState] = useState<NoteState>('closed')
  const now = useRef<NoteState>('closed')
  const openTimer = useRef<number | undefined>(undefined)
  const closeTimer = useRef<number | undefined>(undefined)

  const send = (event: NoteEvent) => {
    const next = nextNote(now.current, event)
    now.current = next
    setState(next)
  }
  const clear = () => {
    window.clearTimeout(openTimer.current)
    window.clearTimeout(closeTimer.current)
    openTimer.current = undefined
    closeTimer.current = undefined
  }
  // The pointer came onto the trigger or the panel: a pending close is off, and on the trigger a rest begins.
  const enter = (event: PointerEvent, onTrigger: boolean) => {
    if (!rests(event)) return
    window.clearTimeout(closeTimer.current)
    closeTimer.current = undefined
    if (onTrigger && now.current === 'closed' && openTimer.current === undefined) {
      openTimer.current = window.setTimeout(() => {
        openTimer.current = undefined
        send('rest')
      }, OPEN_AFTER_MS)
    }
  }
  // The pointer left the trigger or the panel: a rest not yet over is off, and the note closes unless it comes back.
  const leave = (event: PointerEvent) => {
    if (!rests(event)) return
    window.clearTimeout(openTimer.current)
    openTimer.current = undefined
    if (now.current !== 'hover') return
    window.clearTimeout(closeTimer.current)
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = undefined
      send('left')
    }, CLOSE_AFTER_MS)
  }

  // The timers go with the note.
  useEffect(() => clear, [])

  return (
    <div className="method-note">
      <Popover
        open={state !== 'closed'}
        onOpenChange={(open) => {
          if (open) return
          clear()
          send('dismiss')
        }}
      >
        <PopoverTrigger
          className="method-note-trigger"
          data-method-note=""
          onClick={(event) => {
            // The press is this note's: pin, or close a pinned note. The kit's toggle would close a hover-open one.
            event.preventDefault()
            clear()
            send('press')
          }}
          onPointerEnter={(event) => enter(event, true)}
          onPointerLeave={leave}
        >
          {/* The panel lines up with the icon and the words, not with the trigger's box, whose padding gives the ring
              air: so its edge is the card's content edge, where the description lines start. */}
          <PopoverAnchor>
            <Info size={16} weight="light" aria-hidden="true" />
            {NAME}
          </PopoverAnchor>
        </PopoverTrigger>
        <PopoverContent
          className="method-note-panel"
          side="bottom"
          align={align}
          aria-label={NAME}
          data-method-lines=""
          tabIndex={0}
          onFocus={() => send('focus-panel')}
          onPointerEnter={(event) => enter(event, false)}
          onPointerLeave={leave}
        >
          <div className="method-note-body">{children}</div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
