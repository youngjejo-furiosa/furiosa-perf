import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { swatchColor } from '../domain/explorer/series'
import { SeriesSwatch } from './series-swatch'

// The hand-made series key (D24, K1): a short line in the colour the chart gives the run, beside text that names it.

describe('SeriesSwatch', () => {
  it('draws swatchColor of the identity, hidden from the accessibility tree (the run is named beside it)', () => {
    for (const identity of [{ brand: true, shade: 1 as const }, { brand: true, shade: 2 as const }, { brand: false, slot: 2, shade: 1 as const }, { brand: false, slot: 3, shade: 2 as const }]) {
      const html = renderToStaticMarkup(<SeriesSwatch identity={identity} />)
      expect(html).toContain('class="series-swatch"')
      expect(html).toContain('aria-hidden="true"')
      expect(html).toContain(`background-color:${swatchColor(identity)}`)
    }
  })
})
