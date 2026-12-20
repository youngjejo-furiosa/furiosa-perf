// The clipboard for the portal's copy buttons (Copy all metrics, a run's command, a run's link). Where the browser gives
// none (an address that is not a secure origin) or throws at once, the copy is refused as a rejected promise, never a
// throw out of the button's press, so each caller's own refusal handling applies: the label stays as it is
// (feedback round 1 task 13, Codex code review #13; use-export.tsx already guarded its own).
export function writeClipboard(text: string): Promise<void> {
  try {
    const clipboard = typeof navigator === 'undefined' ? undefined : navigator.clipboard
    if (!clipboard) return Promise.reject(new Error('no clipboard on this page'))
    return clipboard.writeText(text)
  } catch (e) {
    return Promise.reject(e instanceof Error ? e : new Error(String(e)))
  }
}
