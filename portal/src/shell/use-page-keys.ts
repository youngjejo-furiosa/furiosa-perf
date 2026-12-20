import { isShortcutBlocked } from '@furiosa-ai/ui-kit/components'
import { useEffect } from 'react'
import { pageKeyAction, pageKeyTop, type KeyFrom } from './page-keys'
import { REGION_READER_MOVE } from './region-memory'

// F7 (feedback round 1; Codex #12): the page keys reach the main area where Chrome would send them nowhere. One listener
// for the whole shell, on the window in the bubbling phase, so a control that handles a key itself (and says so with
// preventDefault, as the kit's tabs do) keeps it; the kit's isShortcutBlocked first (fields, open dialogs). Only at
// 60rem and wider (below, the document scrolls and the browser does it all) and only while the main area overflows.
//
// "Body" means focus on no control and no press in a region since: after a press in a region Chrome sends the keys to
// that region unaided (task 1, question 1), so the shell stays out of it, while what was pressed is still on the page.
// Once it has gone (another page drawn, Back), Chrome has nowhere to send them, so the body is the body again (Codex code
// review #8, feedback round 1 task 13).
//
// A page key the shell handles is the reader moving the main area: the region is told first (REGION_READER_MOVE), so a
// scroll being put back after Back stops there and the new place is remembered (Codex code review #7).
const WIDE = '(width >= 60rem)'

function keyFrom(target: EventTarget | null, pressedInRegion: boolean): KeyFrom {
  if (!(target instanceof Element) || target === document.body || target === document.documentElement)
    return pressedInRegion ? 'elsewhere' : 'body'
  if (target.closest('header, .portal-nav-row') === null) return 'elsewhere'
  return target.closest('a[href]') !== null ? 'bar-link' : 'bar-control'
}

export function usePageKeys(): void {
  useEffect(() => {
    const wide = window.matchMedia(WIDE)
    // The element last pressed inside a region, if the last press was in one.
    let pressed: Element | null = null
    const onPress = (event: PointerEvent) => {
      pressed = event.target instanceof Element && event.target.closest('[data-region]') !== null ? event.target : null
    }
    const onKey = (event: KeyboardEvent) => {
      if (!wide.matches || isShortcutBlocked(event)) return
      const action = pageKeyAction(event, keyFrom(event.target, pressed !== null && pressed.isConnected))
      if (action === null) return
      const main = document.querySelector<HTMLElement>('[data-region="main"]')
      if (!main) return
      const max = main.scrollHeight - main.clientHeight
      if (max <= 0) return
      event.preventDefault()
      main.dispatchEvent(new Event(REGION_READER_MOVE))
      main.scrollTop = pageKeyTop(action, main.scrollTop, main.clientHeight, max)
    }
    document.addEventListener('pointerdown', onPress, true)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPress, true)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
}
