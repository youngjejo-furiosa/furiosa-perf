import { useSyncExternalStore } from 'react'

// Whether the app shell's regions are on: a window at least 60rem wide (regions.css). For what a narrow page draws with
// other parts, not only other places (the setup's lines and sheets, the list as one select); a page drawn with no window
// is a wide one.
const WIDE = '(width >= 60rem)'
const follow = (changed: () => void) => {
  const wide = window.matchMedia(WIDE)
  wide.addEventListener('change', changed)
  return () => wide.removeEventListener('change', changed)
}
export function useWide(): boolean {
  return useSyncExternalStore(
    follow,
    () => window.matchMedia(WIDE).matches,
    () => true,
  )
}
