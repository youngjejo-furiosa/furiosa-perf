import { useCallback, useEffect, useRef, type RefObject } from 'react'
import { floorAt } from './scroll-hold'

// The search row stays where the reader sees it when what is under it gets shorter (layout plan, task 3). With the page
// scrolled, a search that finds little would end the page above where it is scrolled to: the browser lowers the scroll,
// and the row slides away under the caret. The region's own hold (use-scroll-hold.ts, F9) doesn't cover it: it lets go
// where little is left on screen, as when nothing matches, and below 60rem nothing is held.
//
// So before such a change the content under the row (`ref`) is given a floor that reaches the bottom of the view, never
// further; `hold` is called by the control that makes the change, since once the change is drawn the browser has
// already moved the page. The floor shrinks as the reader scrolls back up, and is gone at the top.
export function useRowHold<T extends HTMLElement>(): { ref: RefObject<T | null>; hold: () => void } {
  const ref = useRef<T | null>(null)
  const floor = useRef(0)
  const set = useCallback((px: number) => {
    const el = ref.current
    floor.current = px
    if (px > 0) el?.style.setProperty('min-block-size', `${px}px`)
    else el?.style.removeProperty('min-block-size')
  }, [])
  // What is left of the view under the content's top; 0 where nothing is scrolled.
  const room = useCallback(() => {
    const el = ref.current
    if (!el) return 0
    const region = el.closest<HTMLElement>('[data-region]')
    const scrolled = document.documentElement.scrollTop > 0 || (region?.scrollTop ?? 0) > 0
    // Below 60rem the region has no box of its own (F5): the window is the view.
    const box = region?.getBoundingClientRect()
    const bottom = box && box.height > 0 ? Math.min(window.innerHeight, box.bottom) : window.innerHeight
    return scrolled ? Math.max(0, floorAt(-el.getBoundingClientRect().top, bottom)) : 0
  }, [])
  useEffect(() => {
    const follow = () => {
      if (floor.current > 0) set(Math.min(floor.current, room()))
    }
    document.addEventListener('scroll', follow, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', follow, { capture: true })
  }, [room, set])
  return { ref, hold: useCallback(() => set(room()), [room, set]) }
}
