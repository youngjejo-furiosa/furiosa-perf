// F30 (feedback round 1; the designer's pick of 17 Dec, option A with a fade): a region's content eases out at its top
// edge, under the title's strip, instead of being cut hard there. The fade shows only while the region is scrolled away
// from its top, so a page's first screen is the same with it or without it. A scroll under half a pixel (a zoom, a
// restore that lands a fraction short) still counts as the top.
export function fadeShows(scrollTop: number): boolean {
  return scrollTop >= 0.5
}
