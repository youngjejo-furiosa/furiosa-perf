import { useLayoutEffect, useRef, type RefObject } from 'react'
import { keptHeight } from './scroll-hold'

// F10 (feedback round 1, task 4): a card keeps its height while its view loads. The height is read while the card is
// drawn in full, every time it changes size, never once the view has started loading: by the time `busy` is true the
// card may already hold only its loading line (the scroll investigation: Explorer's chart card 672 -> 633 px and the
// Batches card 563 -> 328 px). While busy its minimum height is that last full height, set before the browser paints;
// on a first load there is none; once loaded, or failed, it is let go (a failure that shortens the card is the region's
// hold to cover, F9). While kept, the card carries `data-busy`.
export function useKeptHeight<T extends HTMLElement>(busy: boolean): RefObject<T | null> {
  const ref = useRef<T | null>(null)
  const full = useRef<number | undefined>(undefined)
  const busyNow = useRef(busy)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const sized = new ResizeObserver(() => {
      if (!busyNow.current) full.current = el.getBoundingClientRect().height
    })
    sized.observe(el)
    return () => sized.disconnect()
  }, [])
  useLayoutEffect(() => {
    busyNow.current = busy
    const el = ref.current
    if (!el) return
    const keep = keptHeight(busy, full.current)
    if (keep === undefined) {
      el.style.removeProperty('min-block-size')
      el.removeAttribute('data-busy')
      // Drawn in full again: its height now, in case it is the same as while kept (then no resize is seen).
      if (!busy) full.current = el.getBoundingClientRect().height
    } else {
      el.style.minBlockSize = `${keep}px`
      el.setAttribute('data-busy', '')
    }
  }, [busy])
  return ref
}
