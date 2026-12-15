// Focus after "more" (portal-orch's call for slice 5 task 8; lifted from RNGD vs GPU for Releases, slice 6 D146).
// While the "more" button stays it keeps focus. When the last step takes it away, focus goes to the first row or tile
// the step showed: the first one, in drawing order, not shown before the press. From featured the rows are reordered,
// so it is neither the one at the old count nor the first row. Rows and tiles are found in the box by `data-shown-row`,
// whose value is the row's key (RNGD vs GPU: the model; Releases: the model and the count).
import { useCallback, useEffect, useRef, type RefObject } from 'react'

// Where focus goes: the index of the first row whose key was not shown before; none when every row was.
export function firstNewRow(before: ReadonlySet<string>, rows: readonly string[]): number | undefined {
  const at = rows.findIndex((r) => !before.has(r))
  return at < 0 ? undefined : at
}

// `shown`: how many rows or tiles are drawn now (none while the result is not worked out); `more`: whether a "more"
// button is drawn. Returns what the button calls when pressed, with the keys of the rows shown at the press.
export function useFocusAfterMore(box: RefObject<HTMLElement | null>, shown: number | undefined, more: boolean): (keys: Iterable<string>) => void {
  const from = useRef<ReadonlySet<string> | undefined>(undefined)
  useEffect(() => {
    const before = from.current
    if (before === undefined || shown === undefined || shown <= before.size) return
    from.current = undefined
    if (more) return
    const rows = [...(box.current?.querySelectorAll<HTMLElement>('[data-shown-row]') ?? [])]
    const at = firstNewRow(
      before,
      rows.map((r) => r.dataset.shownRow ?? ''),
    )
    if (at !== undefined) rows[at]?.focus()
  })
  return useCallback((keys: Iterable<string>) => {
    from.current = new Set(keys)
  }, [])
}
