import { useLayoutEffect, type RefObject } from 'react'
import { useHistoryEntry } from '../settings'
import { createRegionMemory, restoreStep, type RegionName } from './region-memory'

// F8 (feedback round 1; Codex #9): Back and Forward put each region's scroll back. At 60rem and wider the document
// cannot scroll, so the browser's own restoring has nothing to restore; the shell does it per region.
//
// - Each region's scroll is saved as it moves (and as it is when an entry is first seen), under the settings store's id
//   for the current history entry (kept in the
//   entry's history state beside the drawer's mark, so the drawer's Back still finds its mark). Two entries with the
//   same address keep two positions.
// - When the entry changes (Back, Forward, a link), or a region is drawn on an entry, the region is given back the scroll
//   saved for that entry: step by step as the page draws (data loading, a long list being built), and never clamped
//   short by restoring before the page is tall enough. Once whole it is held while the page settles (SETTLED), then
//   let go; it also stops when the reader moves the region themselves (wheel, touch, a press, a key inside it), or after
//   PATIENCE.
// - While a scroll is being put back, the region's own scroll events are not saved: a clamp on the way would overwrite
//   the position being restored.
// - A focus the page moves after a Back (the drawer's opener, D45) lands on a control that was in view, so it does not
//   move the region; if it did, the reader's movement rule applies to it no more than to the browser's own.
const memory = createRegionMemory()
const PATIENCE = 5000
// Once the scroll is whole, the page may still be settling above it (a card above growing as its data arrives, which
// the browser's scroll anchoring answers by moving the scroll): it is held there until the region's content has not
// changed size for this long.
const SETTLED = 400
const READER = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const

export function useRegionMemory(name: RegionName, viewport: RefObject<HTMLElement | null>): void {
  const history = useHistoryEntry()
  const entry = history?.entry
  const subscribe = history?.subscribe
  useLayoutEffect(() => {
    const el = viewport.current
    if (!el || !entry || !subscribe) return
    let at = entry()
    let wanted: number | undefined
    let patience: ReturnType<typeof setTimeout> | undefined
    let settled: ReturnType<typeof setTimeout> | undefined
    const stop = () => {
      wanted = undefined
      clearTimeout(patience)
      clearTimeout(settled)
    }
    const step = () => {
      if (wanted === undefined) return
      const s = restoreStep(wanted, el.scrollHeight - el.clientHeight)
      if (Math.abs(el.scrollTop - s.top) > 0.5) el.scrollTop = s.top
      if (s.done) {
        clearTimeout(settled)
        settled = setTimeout(stop, SETTLED)
      }
    }
    // An entry with nothing saved yet starts with where the region is: a page just drawn on it at its start, or this
    // region kept across a push on its own page (the drawer, a view), so a later Back to that entry from another page
    // finds it. After an entry change the region may be on its way out (the page changes), so that seed waits until
    // the page has been drawn; a region gone by then seeds nothing.
    let seed: ReturnType<typeof setTimeout> | undefined
    const seedNow = () => {
      if (memory.load(at, name) === undefined) memory.save(at, name, el.scrollTop)
    }
    const begin = (mounted: boolean) => {
      stop()
      clearTimeout(seed)
      const saved = memory.load(at, name)
      if (saved === undefined) {
        if (mounted) seedNow()
        else seed = setTimeout(seedNow, 0)
      }
      if (saved === undefined || saved <= 0) return
      wanted = saved
      patience = setTimeout(stop, PATIENCE)
      step()
    }
    const onScroll = () => {
      if (wanted === undefined) memory.save(at, name, el.scrollTop)
    }
    const grown = new ResizeObserver(step)
    grown.observe(el)
    for (const child of Array.from(el.children)) grown.observe(child)
    el.addEventListener('scroll', onScroll, { passive: true })
    for (const type of READER) el.addEventListener(type, stop, { passive: true })
    const unsubscribe = subscribe(() => {
      const next = entry()
      if (next === at) return
      at = next
      begin(false)
    })
    begin(true)
    return () => {
      stop()
      clearTimeout(seed)
      unsubscribe()
      grown.disconnect()
      el.removeEventListener('scroll', onScroll)
      for (const type of READER) el.removeEventListener(type, stop)
    }
  }, [entry, subscribe, name, viewport])
}
