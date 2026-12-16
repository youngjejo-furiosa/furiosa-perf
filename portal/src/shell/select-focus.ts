import { useEffect } from 'react'

// ui-kit-gap: a Select that keeps its trigger's focus while an option is chosen with the mouse (kit ask K74; feedback
// round 1, overlay and 720 report). The kit's options take no focus, so a press on one moves focus off the trigger to
// the nearest focusable box around the list, the region's viewport. On the click the kit puts focus back with a plain
// trigger.focus(), and that scrolls the trigger into view: to the region's 16 px scroll padding (F7), so by 14 px when
// the trigger sat 2 px under the main area's top edge (RNGD vs GPU at 1280x720 with classic scroll bars), by more when
// it was partly under the edge. The reader sees the page jump as the list closes.
//
// So a primary press on an option is kept from moving focus (its mousedown's default), as a native select keeps it:
// focus stays on the trigger, the kit's focus() is then a no-op, and nothing scrolls. The click still reaches the
// option, so the kit chooses and closes as before. A press on the list's own scroll bar, or anywhere else, is left
// alone. Remove when the kit's Select returns focus with preventScroll, or keeps it on the trigger itself (K74).
const OPTION = '[data-select-option]'

interface Press {
  button: number
  target: unknown
}

// Whether this press must keep focus where it is: a primary press on a Select option or inside one.
export function keepsTriggerFocus(press: Press): boolean {
  if (press.button !== 0) return false
  const t = press.target as { closest?: unknown } | null
  if (t === null || typeof t !== 'object' || typeof t.closest !== 'function') return false
  return (t as { closest(selector: string): unknown }).closest(OPTION) !== null
}

// One listener for the whole shell, in the capturing phase, so it runs before anything in the list.
export function useSelectKeepsFocus(): void {
  useEffect(() => {
    const onPress = (event: MouseEvent) => {
      if (keepsTriggerFocus(event)) event.preventDefault()
    }
    document.addEventListener('mousedown', onPress, true)
    return () => document.removeEventListener('mousedown', onPress, true)
  }, [])
}
