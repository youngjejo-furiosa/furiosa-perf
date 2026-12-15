import { isShortcutBlocked } from '@furiosa-ai/ui-kit/components'
import { useEffect } from 'react'
import { pageKeyAction, pageKeyTop, type KeyFrom } from './page-keys'

// F7 (feedback round 1; Codex #12): the page keys reach the main area where Chrome would send them nowhere. One listener
// for the whole shell, on the window in the bubbling phase, so a control that handles a key itself (and says so with
// preventDefault, as the kit's tabs do) keeps it; the kit's isShortcutBlocked first (fields, open dialogs). Only at
// 60rem and wider (below, the document scrolls and the browser does it all) and only while the main area overflows.
//
// "Body" means focus on no control and no press in a region since: after a press in a region Chrome sends the keys to
// that region unaided (task 1, question 1), so the shell stays out of it.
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
    let pressedInRegion = false
    const onPress = (event: PointerEvent) => {
      pressedInRegion = event.target instanceof Element && event.target.closest('[data-region]') !== null
    }
    const onKey = (event: KeyboardEvent) => {
      if (!wide.matches || isShortcutBlocked(event)) return
      const action = pageKeyAction(event, keyFrom(event.target, pressedInRegion))
      if (action === null) return
      const main = document.querySelector<HTMLElement>('[data-region="main"]')
      if (!main) return
      const max = main.scrollHeight - main.clientHeight
      if (max <= 0) return
      event.preventDefault()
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
