// Releases' table keeps Model, RNGD and Total in place while the releases scroll between them (layout plan, task 6).
// ui-kit-gap: a Table with fixed columns that opens at its end and shows what is past its edges (kit asks K62, K75). The
// kit's Table is a scroll box round a table and nothing more, so its box is found by its slot, and its columns' widths and
// what is hidden past them are worked out here. change-grid.css draws them.
//
// Widths. A column is as wide as the widest thing it can hold, read from unseen copies (`[data-copy]`, change-grid.tsx) and
// never from the rows drawn, so Featured, All, a search and another metric leave every column where it is. The releases
// share what the fixed columns leave as a whole number of columns, so none is cut at rest.
//
// Where two releases don't fit between them RNGD leaves the table, its count under the model's name instead. On a phone too
// narrow for a release between Model and Total, Model gives way first; where that isn't enough, Total scrolls with the
// releases and only Model stays.
//
// Place. The table opens at its right end, on the newest release, and stays there while its size settles. Once the reader
// has scrolled, the release they are on is kept, by its name: the columns' widths change with the page, and the releases
// with the task and the shape. It is kept also while the table is away (a search with no result, a metric with a chart,
// files loading): the page holds it (`TablePlace`). Only the table's own box is ever scrolled.
import { useLayoutEffect, type RefObject } from 'react'
import { cmpVer } from '../domain/versions'

/** The release the reader left first in view: undefined at the right end, where the table opens. */
export interface TablePlace {
  on: string | undefined
}

// In rem: Model's least and most, on a narrow page, and on a phone with no room for that; ›, which Total's head has no
// place for once it scrolls. In px: a release column's own width, and its least.
const MODEL = { least: 13, most: 22, narrowLeast: 5.5, narrow: 7, phoneLeast: 4.4 }
const STEP = 1.5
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
  /** RNGD isn't drawn: its `count` is 0. */
  narrow: boolean
  /** Total scrolls with the releases. */
  totalMoves: boolean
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
  // Two releases don't fit between the fixed columns: RNGD goes, and one release is in view at a time.
  if (r.client - MODEL.least * r.rem - fixed < 2 * least) {
    const room = r.client - r.total
    const named = Math.max(MODEL.narrowLeast * r.rem, Math.min(MODEL.narrow * r.rem, room - least))
    const model = Math.floor(named + r.release <= room ? named : room - least)
    if (model >= MODEL.phoneLeast * r.rem) return { narrow: true, totalMoves: false, model, count: 0, release: room - model, total: r.total }
    const one = Math.max(r.total, least + STEP * r.rem)
    const alone = Math.floor(Math.max(MODEL.phoneLeast * r.rem, Math.min(MODEL.narrow * r.rem, r.client - one)))
    // A release and Total fill what Model leaves. Only a release's own name can need more than that, with large text.
    const each = Math.max(r.release, r.client - alone)
    return { narrow: true, totalMoves: true, model: alone, count: 0, release: each, total: each }
  }
  const names = Math.max(MODEL.least * r.rem, Math.min(r.model, MODEL.most * r.rem, r.client - fixed - r.releases * RELEASE.own))
  const room = r.client - names - fixed
  const seen = Math.min(r.releases, Math.floor(room / least))
  const release = Math.floor(room / seen)
  return { narrow: false, totalMoves: false, model: r.client - fixed - seen * release, count: r.count, release, total: r.total }
}

/** The release first in view with the box scrolled to `left`. */
export function onAt(left: number, columns: Columns, versions: readonly string[]): string | undefined {
  return versions[Math.round(left / columns.release)]
}
/** Where the box is scrolled to for a place kept: a release that is gone gives the nearest later one, else the right end. */
export function leftOf(on: string | undefined, columns: Columns, versions: readonly string[]): number {
  if (on === undefined) return Infinity
  const at = versions.findIndex((v) => cmpVer(v, on) >= 0)
  return at < 0 ? Infinity : at * columns.release
}

/** `releases`: the versions drawn, oldest first. */
export function useFixedColumns(wrap: RefObject<HTMLElement | null>, place: RefObject<TablePlace>, releases: readonly string[]): void {
  const drawn = releases.join(' ')
  useLayoutEffect(() => {
    const versions = drawn.split(' ')
    const root = wrap.current
    const box = boxOf(root)
    if (!root || !box) return
    // Where this last put the box: any other place is the reader's.
    let own = 0
    let columns = columnsFor(roomOf(root, box, versions.length))
    const cue = () => {
      root.toggleAttribute('data-earlier', box.scrollLeft > 1)
      root.toggleAttribute('data-later', box.scrollLeft < box.scrollWidth - box.clientWidth - 1)
    }
    const settle = () => {
      columns = columnsFor(roomOf(root, box, versions.length))
      root.toggleAttribute('data-narrow', columns.narrow)
      root.toggleAttribute('data-total-moves', columns.totalMoves)
      for (const key of ['model', 'count', 'release', 'total'] as const) root.style.setProperty(`--change-grid-${key}`, `${columns[key]}px`)
      // The box rests on a whole release: change-grid.css says where, so the kit's own 3px of scroll-padding goes.
      box.style.scrollPaddingInline = '0px'
      box.style.scrollSnapType = 'x mandatory'
      box.scrollLeft = Math.min(leftOf(place.current.on, columns, versions), box.scrollWidth)
      // The count that has the focus stays in view, though the place kept may leave it out at the new width: that place is
      // still the reader's, and comes back with the width.
      if (box.contains(document.activeElement)) clear(document.activeElement)
      own = box.scrollLeft
      cue()
    }
    const onScroll = () => {
      cue()
      if (Math.abs(box.scrollLeft - own) <= 1) return
      own = box.scrollLeft
      place.current.on = root.hasAttribute('data-later') ? onAt(own, columns, versions) : undefined
    }
    // A count focused by Tab may be under a fixed column, where the browser takes it for seen: its release is brought clear.
    const onFocus = (e: FocusEvent) => clear(e.target as Element)
    function clear(focused: Element | null) {
      const cell = focused?.closest<HTMLElement>('[data-counts]')
      if (!cell || !box) return
      const first = cell.offsetLeft - columns.model - columns.count
      const last = cell.offsetLeft + cell.offsetWidth - box.clientWidth + (columns.totalMoves ? 0 : columns.total)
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
  }, [wrap, place, drawn])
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
