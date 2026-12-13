import { describe, expect, it } from 'vitest'
import { withFonts } from './files'

// The faces written into the SVG the PNG is drawn from (D73; task 11): a <style> first inside the root, the rest as it
// was; nothing added when there is no face (no theme: the fallback lettering).
describe('withFonts', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="500"><rect/><text>a</text></svg>'
  it('puts the faces in a <style> right after the root’s opening tag', () => {
    expect(withFonts(svg, '@font-face{font-family:"X";src:url("data:font/otf;base64,AA==")}')).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="500"><style>@font-face{font-family:"X";src:url("data:font/otf;base64,AA==")}</style><rect/><text>a</text></svg>',
    )
  })
  it('no face, no change', () => {
    expect(withFonts(svg, '')).toBe(svg)
  })
})
