// F9 and F10 (feedback round 1, task 4), the pure rules; use-scroll-hold.ts and use-kept-height.ts run them.
//
// A scroll box cannot be scrolled past its content: when the content gets shorter under a region scrolled near its
// end, the browser lowers the scroll to the new end, and everything still in view slides down under the pointer
// (the scroll investigation's "column clamp" and "page clamp"). A region therefore keeps a floor under its content,
// always the bottom of what the reader sees: the content can get shorter, the scroll box cannot, so the browser has
// nothing to clamp and fires no scroll (an open Select, which closes on a scroll that moves its trigger, stays open:
// kit K27). The floor follows the reader's scroll, so scrolling back up takes the held space away, and it can never be
// scrolled into.

// The floor: the bottom of the view in the content's coordinates. Rounded up, so a fractional scroll is never left a
// fraction short, which would clamp it by that fraction and fire a scroll.
export function floorAt(top: number, client: number): number {
  return Math.ceil(top + client)
}

export interface HoldInput {
  // The region's scroll, which the floor kept where the reader left it.
  top: number
  // The view's height.
  client: number
  // The content's own height (the padded box inside the region), without the floor.
  natural: number
  // Where its content ends: `natural` less its end padding, which is space, not content.
  contentEnd: number
}

// Of the view, at least this much must still show content for the region to keep holding.
export const HOLD_SHOWS = 1 / 4

// After the content changed under a region:
// - 'none': the content still reaches the bottom of the view; nothing is held.
// - 'hold': it no longer does, but at least a quarter of the view still shows content; the floor stays, and the reader
//   sees what they were looking at where it was, with space under it.
// - 'release': what would be left on screen is (almost) only empty space, as when a filter empties a long list with the
//   reader deep in it (Codex #10). The floor goes, and the browser shows the end of the new content (portal-orch's
//   call on Codex #6 and #10: a region never leaves the reader looking at only empty space).
export function holdAfterChange({ top, client, natural, contentEnd }: HoldInput): 'none' | 'hold' | 'release' {
  if (client <= 0 || natural >= top + client - 0.5) return 'none'
  return contentEnd - top >= client * HOLD_SHOWS ? 'hold' : 'release'
}

// F10: while a card's view loads its minimum height is the height it had when it was last drawn in full. On a first
// load there is none to keep; once loaded, or failed, nothing is kept (a failure lets go, and the region's hold, F9,
// covers the card getting shorter).
export function keptHeight(busy: boolean, lastFull: number | undefined): number | undefined {
  return busy ? lastFull : undefined
}
