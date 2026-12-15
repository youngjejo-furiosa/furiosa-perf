import { useLayoutEffect, type RefObject } from 'react'
import { floorAt, holdAfterChange } from './scroll-hold'

// F9 (feedback round 1, task 4): a region never moves what the reader is looking at when its content gets shorter.
// ui-kit-gap: a ScrollArea that holds its length when its content shrinks (kit ask K67).
//
// The region's content sits in a box of its own (`holder`) whose minimum height is the floor: always the bottom of what
// the reader sees (scroll-hold.ts floorAt), kept up to date on every scroll. So when the content (`body`) gets shorter,
// the scroll box does not: the browser has no shorter end to clamp the scroll to, nothing moves, and no scroll fires.
// This is why the floor is set before a change rather than the scroll put back after it (Codex #6): by the time a
// change can be seen, the browser has already clamped the scroll and lost where the reader was. The content is measured
// on `body`, inside the floor, so a later shrink while held is still seen; the floor itself is the holder's.
//
// After each change of the content's or the view's size, holdAfterChange decides: nothing to hold; hold (the space under
// the content stays, and goes as the reader scrolls back up, since the floor follows the scroll); or, when the view
// would show (almost) only empty space, let go, and the browser shows the end of the new content (Codex #10).
//
// The hold writes no scroll: it only sets a minimum height, so it cannot close an open Select (kit K27). Below 60rem the
// regions do not scroll (F5) and nothing is held. While the region holds space, its viewport carries `data-held`.
const WIDE = '(width >= 60rem)'

export function useScrollHold(
  viewport: RefObject<HTMLElement | null>,
  holder: RefObject<HTMLElement | null>,
  body: RefObject<HTMLElement | null>,
): void {
  useLayoutEffect(() => {
    const el = viewport.current
    const box = holder.current
    const content = body.current
    if (!el || !box || !content) return
    const wide = window.matchMedia(WIDE)
    let floor = 0
    const setFloor = (px: number) => {
      if (Math.abs(px - floor) < 0.5) return
      floor = px
      if (px > 0) box.style.minBlockSize = `${px}px`
      else box.style.removeProperty('min-block-size')
    }
    const natural = () => content.getBoundingClientRect().height
    // Held: the floor makes the region scroll further than its content alone would (content shorter than the view is
    // no hold: at the top the floor is just the view).
    const mark = (n: number) => {
      if (floor > Math.max(n, el.clientHeight) + 0.5) el.setAttribute('data-held', '')
      else el.removeAttribute('data-held')
    }
    // The reader (or the browser, or the region's memory) moved the scroll: the floor follows it.
    const follow = () => {
      setFloor(wide.matches ? floorAt(el.scrollTop, el.clientHeight) : 0)
      mark(natural())
    }
    // The content or the view changed size.
    const changed = () => {
      const n = natural()
      if (!wide.matches) {
        setFloor(0)
        mark(n)
        return
      }
      const top = el.scrollTop
      const end = n - (parseFloat(getComputedStyle(content).paddingBlockEnd) || 0)
      const decision = holdAfterChange({ top, client: el.clientHeight, natural: n, contentEnd: end })
      // On 'release' the browser then clamps the scroll to the new end, and `follow` takes the floor down to it.
      setFloor(decision === 'release' ? 0 : floorAt(top, el.clientHeight))
      mark(n)
    }
    const sized = new ResizeObserver(changed)
    sized.observe(content)
    sized.observe(el)
    el.addEventListener('scroll', follow, { passive: true })
    wide.addEventListener('change', changed)
    follow()
    return () => {
      sized.disconnect()
      el.removeEventListener('scroll', follow)
      wide.removeEventListener('change', changed)
      box.style.removeProperty('min-block-size')
      el.removeAttribute('data-held')
    }
  }, [viewport, holder, body])
}
