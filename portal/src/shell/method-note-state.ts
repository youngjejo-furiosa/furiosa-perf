// The rules of "How this is calculated" as a hover-and-press panel (feedback round 1, F13; Codex #11), apart from the
// browser so they can be tested on their own. method-note.tsx drives them from the pointer, the keys and the kit's
// Popover.

/** closed; open because the pointer rests on it (hover); open because the reader pressed it (pinned). */
export type NoteState = 'closed' | 'hover' | 'pinned'

/**
 * rest: the pointer has rested on the trigger for OPEN_AFTER_MS. left: the pointer has been off the trigger and the
 * panel for CLOSE_AFTER_MS. press: a click, a tap, Enter or Space on the trigger. focus-panel: focus came into the
 * panel. dismiss: Esc, a press outside, or a scroll that moved the trigger (the kit's onOpenChange(false)).
 */
export type NoteEvent = 'rest' | 'left' | 'press' | 'focus-panel' | 'dismiss'

/** Resting the pointer on the trigger this long opens the panel. */
export const OPEN_AFTER_MS = 150
/** Leaving the trigger and the panel closes a hover-open panel after this long. */
export const CLOSE_AFTER_MS = 300

export function nextNote(state: NoteState, event: NoteEvent): NoteState {
  switch (event) {
    case 'rest':
      return state === 'closed' ? 'hover' : state
    case 'left':
      return state === 'hover' ? 'closed' : state
    case 'press':
      return state === 'pinned' ? 'closed' : 'pinned'
    case 'focus-panel':
      return state === 'hover' ? 'pinned' : state
    case 'dismiss':
      return 'closed'
  }
}

/**
 * What Esc does. ignore: the note is closed. to-trigger: focus is on the trigger or in the panel, so the kit's own Esc
 * closes the panel and focuses the trigger. close-in-place: focus is elsewhere (the note was opened by the pointer,
 * or the reader tabbed on), so the panel closes and focus stays where it is.
 */
export type NoteEscape = 'ignore' | 'to-trigger' | 'close-in-place'

export function escapeOf(state: NoteState, focusInNote: boolean): NoteEscape {
  if (state === 'closed') return 'ignore'
  return focusInNote ? 'to-trigger' : 'close-in-place'
}
