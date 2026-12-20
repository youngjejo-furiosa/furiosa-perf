import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { fadeShows } from './edge-fade'

// F30, the designer's pick of 17 Dec: option A, with the scrolling regions' content easing out at their top edge under
// the title's strip instead of being cut hard there. ui-kit-gap: the pinned kit's ScrollArea has no edge fade (kit ask
// candidate K75). The fade is a mask on each region's viewport, shown only while the region is scrolled away from its
// top, so the first screen is unchanged.

describe('fadeShows: the top fade shows only while the region is scrolled away from its top', () => {
  it('at the top, none', () => {
    expect(fadeShows(0)).toBe(false)
  })
  it('a fractional scroll left by a zoom or a restore is still the top', () => {
    expect(fadeShows(0.4)).toBe(false)
    expect(fadeShows(-3)).toBe(false)
  })
  it('scrolled away by a pixel or more, it shows', () => {
    expect(fadeShows(1)).toBe(true)
    expect(fadeShows(486)).toBe(true)
  })
})

describe('the fade as written (regions.css)', () => {
  const css = readFileSync(new URL('./regions.css', import.meta.url), 'utf8')
  const wide = css.slice(css.indexOf('@media (width >= 60rem)'), css.indexOf('@media (width < 60rem)'))

  it('its height is a kit space token, set once', () => {
    expect(css).toMatch(/--portal-region-fade: var\(--ui-space-\d+\);/)
    expect(css.match(/--portal-region-fade:/g)).toHaveLength(1)
  })

  it('a mask on the region’s viewport while it carries data-fade, at 60rem and wider only; transparent at the edge, opaque at the fade’s height', () => {
    expect(wide).toMatch(
      /\.portal-region > \[data-slot="scroll-area-viewport"\]\[data-fade\] \{[^}]*mask-image: linear-gradient\(to bottom, transparent, #000 var\(--portal-region-fade\)\);/,
    )
    // A mask, never a coloured layer laid over the content.
    expect(css).not.toMatch(/data-fade[^{]*::(before|after)/)
    expect(css.slice(css.indexOf('@media (width < 60rem)'))).not.toContain('mask')
  })

  // The ring's room under the band is the kit's 4 px step, not F7's 16: a field the reader types in while it is just
  // clear of the band would otherwise be nudged down as the caret is kept in view (scroll-checks' jump part,
  // data-empties-near: 11 px with 16).
  it('a control brought into view sits clear of the band, with room for its 3 px ring under it; the bottom keeps F7’s 16 px', () => {
    expect(wide).toMatch(/scroll-padding-block: calc\(var\(--portal-region-fade\) \+ var\(--ui-space-1\)\) var\(--ui-space-4\);/)
  })
})
