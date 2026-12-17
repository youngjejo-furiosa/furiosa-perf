import { ScrollArea, Stack } from '@furiosa-ai/ui-kit/components'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { PageHead } from './page-head'
import type { RegionName } from './region-memory'
import { useRegionMemory } from './use-region-memory'
import { useEdgeFade } from './use-edge-fade'
import { useScrollHold } from './use-scroll-hold'
import './regions.css'

// ui-kit-gap: the app shell's regions (feedback round 1, F1-F8; kit ask K64, widening K7). At 60rem and wider the page
// never scrolls: under the bar, the column and the main area each scroll by themselves (SidePage), or the main area
// alone does (OnePage). Each region is the kit's ScrollArea with a label, its padding inside it (the kit's guide), so it
// is a named tab stop while it overflows and the arrow keys scroll it. Below 60rem the regions are switched off by one
// media query (regions.css) and the document scrolls, as before the round (F5).
//
// The kit spreads a ScrollArea's props on its outer box; what scrolls is the viewport inside (Codex #5). So the marker
// the checks read, `data-region`, is put on the viewport itself, and the scroll memory watches the viewport.
//
// Inside the viewport the content sits in a box of its own, the hold (`portal-region-hold`): the floor that keeps the
// region's length when its content gets shorter (F9, use-scroll-hold.ts). The padded body is inside it, and is what the
// hold measures.
//
// While a region is scrolled away from its top, its content fades out at its top edge (F30, use-edge-fade.ts).
export interface RegionProps {
  name: RegionName
  // The region's name, announced when it takes focus.
  label: string
  className?: string
  // The class of the box inside the viewport that holds the padding.
  bodyClassName?: string
  children: ReactNode
}

export function Region({ name, label, className, bodyClassName, children }: RegionProps): React.JSX.Element {
  const root = useRef<HTMLDivElement>(null)
  const viewport = useRef<HTMLElement | null>(null)
  const holder = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const v = root.current?.querySelector<HTMLElement>(':scope > [data-slot="scroll-area-viewport"]') ?? null
    viewport.current = v
    v?.setAttribute('data-region', name)
    return () => v?.removeAttribute('data-region')
  }, [name])
  useRegionMemory(name, viewport)
  useScrollHold(viewport, holder, body)
  useEdgeFade(viewport)
  return (
    <ScrollArea ref={root} label={label} className={['portal-region', `portal-region-${name}`, className].filter(Boolean).join(' ')}>
      <div ref={holder} className="portal-region-hold">
        <div ref={body} className={bodyClassName}>
          {children}
        </div>
      </div>
    </ScrollArea>
  )
}

// The main area: the page's content (on a SidePage the title is in the strip above it, F30 A), with the frame's padding and the width cap inside it
// (F2: the region reaches the window's edges, so the wheel works over the whole of it and its scroll bar sits at the
// window's edge).
export function MainRegion({ label, className, children }: { label: string; className?: string; children: ReactNode }): React.JSX.Element {
  return (
    <Region name="main" label={label} className={className} bodyClassName="portal-main-body">
      {children}
    </Region>
  )
}

export interface OnePageProps {
  // The page title; also the main area's name.
  title: string
  // A head of the page's own in place of the plain title (Run details: the link back and the run's lines).
  head?: ReactNode
  children?: ReactNode
}

// A page with no column (F3): Data, Run details, the placeholders, and a column page while it loads or fails. One main
// area under the bar, the head first, the content 32 px under it as the page-head pattern spaces it.
export function OnePage({ title, head, children }: OnePageProps): React.JSX.Element {
  return (
    <MainRegion label={title} className="portal-one-page">
      <Stack gap="xl">
        {head ?? <PageHead title={title} />}
        {children}
      </Stack>
    </MainRegion>
  )
}
