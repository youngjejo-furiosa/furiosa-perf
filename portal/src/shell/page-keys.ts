// The page keys of the app layout (feedback round 1, F7; Codex #12), as pure rules: which key does what, from where,
// and where the main area goes. use-page-keys.ts listens; these decide.
//
// At 60rem and wider the document cannot scroll. Chrome then sends Page Down, Space and the rest to a region only once
// the reader has clicked in it (task 1, question 1); before that, and with focus in the bar, they would do nothing. The
// shell's listener covers exactly those two cases, and in the bar only keys the focused control does not use itself:
// Space presses a button or a tab, and Home and End move along the kit's tabs (kit tabs.js), so from a control in the
// bar only Page Up and Page Down scroll. A link uses none of these keys.

export type PageKey = 'down' | 'up' | 'start' | 'end'
// Where focus is: the body (no control focused), a link or another control in the bar, or anywhere else.
export type KeyFrom = 'body' | 'bar-link' | 'bar-control' | 'elsewhere'

interface KeyLike {
  key: string
  shiftKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
}

export function pageKeyAction(event: KeyLike, from: KeyFrom): PageKey | null {
  if (from === 'elsewhere' || event.ctrlKey || event.metaKey || event.altKey) return null
  const step: PageKey | null =
    event.key === 'PageDown' ? 'down' : event.key === 'PageUp' ? 'up' : event.key === ' ' ? (event.shiftKey ? 'up' : 'down') : null
  if (from === 'bar-control') return event.key === ' ' ? null : step
  if (step !== null) return step
  if (event.shiftKey) return null
  return event.key === 'Home' ? 'start' : event.key === 'End' ? 'end' : null
}

// Where the main area's scroll goes: a page is seven eighths of its visible height (Chrome's own step), clamped to the
// scroll's range.
export function pageKeyTop(action: PageKey, top: number, visible: number, max: number): number {
  const page = Math.round(visible * 0.875)
  const next = action === 'start' ? 0 : action === 'end' ? max : action === 'down' ? top + page : top - page
  return Math.min(max, Math.max(0, next))
}
