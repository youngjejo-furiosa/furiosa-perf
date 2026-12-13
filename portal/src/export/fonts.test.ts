import { describe, expect, it } from 'vitest'
import { faceCss, facesFor, familiesOf, fontUrls, type FaceRule } from './fonts'

// Which of the page's font faces the PNG carries (D73; task 11): the faces of the families and weights the picture
// uses, read from the page's @font-face rules, each file written in. Pure: the browser part reads the rules and fetches.

const THEME = 'http://127.0.0.1:5187/theme/theme.css'
const face = (family: string, weight: string, file: string): FaceRule => ({ family, weight, style: 'normal', src: `url("fonts/${file}") format("opentype")`, base: THEME })
const FACES = [
  face('"ABC Favorit"', '300', 'ABCFavorit-Light.otf'),
  face('"ABC Favorit"', '400', 'ABCFavorit-Regular.otf'),
  face('"ABC Favorit"', '500', 'ABCFavorit-Medium.otf'),
  face('"ABC Favorit"', '600 700', 'ABCFavorit-Bold.otf'),
  face('"ABC Favorit Mono"', '100 900', 'ABCFavoritMono-Regular.otf'),
]

describe('familiesOf: the names in a computed font-family stack', () => {
  it('unquoted, in order, generic names kept', () => {
    expect(familiesOf('"ABC Favorit", Pretendard, system-ui, -apple-system, "Segoe UI", sans-serif')).toEqual([
      'ABC Favorit',
      'Pretendard',
      'system-ui',
      '-apple-system',
      'Segoe UI',
      'sans-serif',
    ])
    expect(familiesOf("'ABC Favorit Mono', ui-monospace")).toEqual(['ABC Favorit Mono', 'ui-monospace'])
  })
})

describe('facesFor: the faces the picture uses', () => {
  it('the sans at 400 and the mono: Regular and the mono face, not Light, Medium or Bold', () => {
    const got = facesFor(FACES, [
      { family: '"ABC Favorit", Pretendard, system-ui', weight: 400 },
      { family: '"ABC Favorit Mono", ui-monospace', weight: 400 },
    ])
    expect(got.map((f) => f.src)).toEqual(['url("fonts/ABCFavorit-Regular.otf") format("opentype")', 'url("fonts/ABCFavoritMono-Regular.otf") format("opentype")'])
  })

  it('a weight inside a face’s range takes that face; a weight no face holds takes none of that family', () => {
    expect(facesFor(FACES, [{ family: '"ABC Favorit"', weight: 650 }]).map((f) => f.weight)).toEqual(['600 700'])
    expect(facesFor(FACES, [{ family: '"ABC Favorit"', weight: 800 }])).toEqual([])
  })

  it('"normal" and "bold" are 400 and 700', () => {
    const named = [face('X', 'normal', 'x-regular.otf'), face('X', 'bold', 'x-bold.otf')]
    expect(facesFor(named, [{ family: 'X', weight: 700 }]).map((f) => f.weight)).toEqual(['bold'])
    expect(facesFor(named, [{ family: 'X', weight: 400 }]).map((f) => f.weight)).toEqual(['normal'])
  })

  it('a family the page does not declare (system fonts only): no face', () => {
    expect(facesFor(FACES, [{ family: 'system-ui, sans-serif', weight: 400 }])).toEqual([])
  })

  it('each face once, however many uses ask for it', () => {
    expect(facesFor(FACES, [{ family: '"ABC Favorit"', weight: 400 }, { family: '"ABC Favorit", x', weight: 400 }])).toHaveLength(1)
  })
})

describe('fontUrls and faceCss: the files, resolved against their stylesheet, and the rule written back', () => {
  it('each url() of a src, resolved against the sheet it came from, with its format', () => {
    const f = face('"ABC Favorit"', '400', 'ABCFavorit-Regular.otf')
    expect(fontUrls(f)).toEqual([{ url: 'http://127.0.0.1:5187/theme/fonts/ABCFavorit-Regular.otf', format: 'opentype' }])
    expect(fontUrls({ ...f, src: "local('X'), url(a.woff2) format('woff2'), url(\"b.otf\")" })).toEqual([
      { url: 'http://127.0.0.1:5187/theme/a.woff2', format: 'woff2' },
      { url: 'http://127.0.0.1:5187/theme/b.otf', format: undefined },
    ])
  })

  it('the rule with its file written in as a data address', () => {
    const f = face('"ABC Favorit"', '400', 'ABCFavorit-Regular.otf')
    expect(faceCss(f, [{ data: 'data:font/otf;base64,AAAA', format: 'opentype' }])).toBe(
      '@font-face{font-family:"ABC Favorit";font-weight:400;font-style:normal;src:url("data:font/otf;base64,AAAA") format("opentype");}',
    )
  })
})
