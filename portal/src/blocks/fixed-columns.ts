// Releases' table keeps Model, RNGD and Total in place while the releases scroll between them (layout plan, task 6).
// ui-kit-gap: a Table with fixed columns that opens at its end and shows what is past its edges (kit asks K62, K75). The
// kit's Table is a scroll box round a table and nothing more, so its box is found by its slot, and its columns' widths and
// what is hidden past them are worked out here. change-grid.css draws them.
//
// Widths. A column is as wide as the widest thing it can hold, read from unseen copies (`[data-copy]`, change-grid.tsx) and
// never from the rows drawn, so Featured, All, a search and another metric leave every column where it is. The releases
// share what the fixed columns leave as a whole number of columns, so none is cut at rest.
//
// Place. The table opens at its right end, on the newest release, and stays there while its size settles. Once the reader
// has scrolled, their place is kept, also while the table is away (a search with no result, a metric with a chart, files
// loading): the page holds it (`TablePlace`). Only the table's own box is ever scrolled.
import { useLayoutEffect, type RefObject } from 'react'

/** Where the reader left the releases: undefined at the right end, where the table opens. */
export interface TablePlace {
  left: number | undefined
}

// In rem: Model's least and most, and on a narrow page; in px: a release column's own width, and its least.
const MODEL = { least: 13, most: 22, narrowLeast: 5.5, narrow: 7 }
const RELEASE = { own: 104, least: 88 }

const boxOf = (wrap: HTMLElement | null) => wrap?.querySelector<HTMLElement>('[data-slot="table-container"]') ?? undefined

export interface ColumnRoom {
  client: number
  rem: number
  releases: number
  /** What each column needs: its widest content and its padding. */
  model: number
  count: number
  total: number
  release: number
}
export interface Columns {
  narrow: boolean
  model: number
  count: number
  release: number
  total: number
}

/** The columns' widths, in whole px: Model grows with its names while every release keeps its own width. */
export function columnsFor(r: ColumnRoom): Columns {
  // Two widths a release column may start from, so a figure a little longer on another metric moves nothing.
  const least = r.release <= RELEASE.least ? RELEASE.least : Math.max(RELEASE.own, r.release)
  const fixed = r.count + r.total
  // Two releases don't fit between the fixed columns: RNGD scrolls with the releases, one column to a view.
  if (r.client - MODEL.least * r.rem - fixed < 2 * least) {
    const model = Math.floor(Math.max(MODEL.narrowLeast * r.rem, Math.min(MODEL.narrow * r.rem, r.client - r.total - RELEASE.least)))
    const release = Math.max(r.release, r.client - model - r.total)
    return { narrow: true, model, count: release, release, total: r.total }
  }
  const names = Math.max(MODEL.least * r.rem, Math.min(r.model, MODEL.most * r.rem, r.client - fixed - r.releases * RELEASE.own))
  const room = r.client - names - fixed
  const seen = Math.min(r.releases, Math.floor(room / least))
  const release = Math.floor(room / seen)
  return { narrow: false, model: r.client - fixed - seen * release, count: r.count, release, total: r.total }
}

export function useFixedColumns(wrap: RefObject<HTMLElement | null>, place: RefObject<TablePlace>, releases: number): void {
  useLayoutEffect(() => {
    const root = wrap.current
    const box = boxOf(root)
    if (!root || !box) return
    // Where this last put the box: any other place is the reader's.
    let own = 0
    const cue = () => {
      root.toggleAttribute('data-earlier', box.scrollLeft > 1)
      root.toggleAttribute('data-later', box.scrollLeft < box.scrollWidth - box.clientWidth - 1)
    }
    const settle = () => {
      const columns = columnsFor(roomOf(root, box, releases))
      root.toggleAttribute('data-narrow', columns.narrow)
      for (const key of ['model', 'count', 'release', 'total'] as const) root.style.setProperty(`--change-grid-${key}`, `${columns[key]}px`)
      // The box rests on a whole release: change-grid.css says where, so the kit's own 3px of scroll-padding goes.
      box.style.scrollPaddingInline = '0px'
      box.style.scrollSnapType = 'x mandatory'
      box.scrollLeft = place.current.left ?? box.scrollWidth
      own = box.scrollLeft
      cue()
    }
    const onScroll = () => {
      cue()
      if (Math.abs(box.scrollLeft - own) <= 1) return
      own = box.scrollLeft
      place.current.left = root.hasAttribute('data-later') ? own : undefined
    }
    // A count focused by Tab may be under a fixed column, where the browser takes it for seen: its release is brought clear.
    const onFocus = (e: FocusEvent) => {
      const cell = (e.target as HTMLElement).closest<HTMLElement>('[data-counts]')
      if (!cell) return
      const columns = columnsFor(roomOf(root, box, releases))
      const first = cell.offsetLeft - columns.model - (columns.narrow ? 0 : columns.count)
      const last = cell.offsetLeft + cell.offsetWidth - box.clientWidth + columns.total
      box.scrollLeft = Math.max(last, Math.min(first, box.scrollLeft))
    }
    settle()
    // The page's width, and the copies as fonts come in or their figures change.
    const watch = new ResizeObserver(settle)
    watch.observe(box)
    for (const copy of root.querySelectorAll('[data-copy]')) watch.observe(copy)
    box.addEventListener('scroll', onScroll, { passive: true })
    box.addEventListener('focusin', onFocus)
    return () => {
      watch.disconnect()
      box.removeEventListener('scroll', onScroll)
      box.removeEventListener('focusin', onFocus)
    }
  }, [wrap, place, releases])
}

/** One release column earlier (-1) or later (1): the ‹ › buttons, which are for the pointer; the box itself takes the keys. */
export function stepReleases(root: HTMLElement | null, by: 1 | -1): void {
  const column = Number.parseFloat(root?.style.getPropertyValue('--change-grid-release') ?? '')
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (column) boxOf(root)?.scrollBy({ left: by * column, behavior: calm ? 'instant' : 'smooth' })
}

function roomOf(root: HTMLElement, box: HTMLElement, releases: number): ColumnRoom {
  const need = (column: string) => {
    const copy = root.querySelector<HTMLElement>(`[data-copy="${column}"]`)
    const head = root.querySelector<HTMLElement>(`thead [data-column="${column}"]`)
    const style = head && getComputedStyle(head)
    return Math.ceil((copy?.getBoundingClientRect().width ?? 0) + (style ? Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight) : 0))
  }
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return { client: box.clientWidth, rem, releases, model: need('model'), count: need('count'), total: need('total'), release: need('release') }
}
