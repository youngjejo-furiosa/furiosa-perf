import { useLayoutEffect, type RefObject } from 'react'
import { fadeShows } from './edge-fade'

// ui-kit-gap: a ScrollArea whose content fades out at its top edge while it is scrolled (kit ask candidate K75; the
// pinned kit's ScrollArea has no edge fade). The region's viewport carries `data-fade` while fadeShows says so, and
// regions.css masks the viewport's top band then (F30). The attribute follows every scroll, the reader's and the
// shell's own (Back restoring a region, the hold), since each fires a scroll event. Below 60rem the regions do not
// scroll (F5), so the attribute never comes, and regions.css draws no mask there either.
export function useEdgeFade(viewport: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el) return
    const follow = () => el.toggleAttribute('data-fade', fadeShows(el.scrollTop))
    follow()
    el.addEventListener('scroll', follow, { passive: true })
    return () => {
      el.removeEventListener('scroll', follow)
      el.removeAttribute('data-fade')
    }
  }, [viewport])
}
