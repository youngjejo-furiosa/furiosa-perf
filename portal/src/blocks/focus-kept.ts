// Focus held by a part that goes from the page is lost to the page itself: a reader on the keyboard starts again from the
// top. A part that can go while it is being used (the model search once nothing is ranked, "Ranked by" once no row is left)
// hands its focus on instead. Only its own: focus anywhere else, or on nothing, stays as it is.
import { useLayoutEffect, useRef, type RefObject } from 'react'

export function useFocusHandedOn(part: RefObject<HTMLElement | null>, onFocusLost: (() => void) | undefined): void {
  const next = useRef(onFocusLost)
  useLayoutEffect(() => {
    next.current = onFocusLost
  })
  useLayoutEffect(() => {
    const el = part.current
    return () => {
      // Read while the part is still in the page; handed on once what replaces it is there, before it is painted.
      if (!el?.contains(document.activeElement)) return
      queueMicrotask(() => {
        if (!el.isConnected && (document.activeElement === null || document.activeElement === document.body)) next.current?.()
      })
    }
  }, [part])
}
