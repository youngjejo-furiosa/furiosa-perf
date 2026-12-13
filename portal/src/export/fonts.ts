// The page's fonts for the PNG (D73; slice 4 task 11). A picture drawn on a canvas from an SVG cannot reach the page's
// font files, so the faces it uses are written into it: each @font-face rule of the page whose family and weight the
// picture uses, with its file as a data address. The SVG file names the fonts and carries none, as the old page's did
// (explorer.js:198-225). Without the site's theme there is no face to carry, and the PNG is lettered in the fallback.

// One @font-face rule as the page has it: its family, weight and style as written, its src, and the stylesheet's
// address its url()s are relative to.
export interface FaceRule {
  family: string
  weight: string
  style: string
  src: string
  base: string
}

// A family stack and a weight the picture draws text in.
export interface UsedFont {
  family: string
  weight: number
}

const unquote = (s: string) => s.trim().replace(/^(['"])(.*)\1$/, '$2')

// The names in a font-family stack, unquoted, in order.
export function familiesOf(stack: string): string[] {
  return (stack.match(/"[^"]*"|'[^']*'|[^,]+/g) ?? []).map(unquote).filter((n) => n !== '')
}

const WEIGHT_NAMES: Readonly<Record<string, number>> = { normal: 400, bold: 700 }
// A face's weight, or its range ("600 700"), as two numbers.
function weightRange(weight: string): [number, number] {
  const [a = 400, b = a] = weight
    .trim()
    .split(/\s+/)
    .map((w) => WEIGHT_NAMES[w] ?? Number(w))
  return [a, b]
}

// The faces the picture uses: a face whose family is in a use's stack and whose weight (or range) holds the use's
// weight. Each face once, in the page's order.
export function facesFor(faces: readonly FaceRule[], used: readonly UsedFont[]): FaceRule[] {
  return faces.filter((f) => {
    const family = unquote(f.family).toLowerCase()
    const [lo, hi] = weightRange(f.weight)
    return used.some((u) => u.weight >= lo && u.weight <= hi && familiesOf(u.family).some((n) => n.toLowerCase() === family))
  })
}

// The files of a face's src, resolved against its stylesheet, with the format each names; local() sources are left out.
export function fontUrls(face: FaceRule): { url: string; format: string | undefined }[] {
  const out: { url: string; format: string | undefined }[] = []
  for (const m of face.src.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s]*))\s*\)(?:\s*format\(\s*["']?([^"')]*)["']?\s*\))?/g)) {
    const href = m[1] ?? m[2] ?? m[3] ?? ''
    out.push({ url: new URL(href, face.base).href, format: m[4] })
  }
  return out
}

// The rule written back with its files as data addresses.
export function faceCss(face: FaceRule, files: readonly { data: string; format: string | undefined }[]): string {
  const src = files.map((f) => `url("${f.data}")${f.format ? ` format("${f.format}")` : ''}`).join(',')
  return `@font-face{font-family:${face.family};font-weight:${face.weight};font-style:${face.style};src:${src};}`
}

// The page's @font-face rules, from every stylesheet it can read (the site's theme/theme.css among them).
function pageFaces(): FaceRule[] {
  const faces: FaceRule[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList
    try {
      rules = sheet.cssRules
    } catch {
      continue
    }
    const base = sheet.href ?? document.baseURI
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue
      const st = rule.style
      faces.push({
        family: st.getPropertyValue('font-family'),
        weight: st.getPropertyValue('font-weight') || '400',
        style: st.getPropertyValue('font-style') || 'normal',
        src: st.getPropertyValue('src'),
        base,
      })
    }
  }
  return faces
}

const dataUrl = (blob: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result))
    reader.onerror = () => fail(reader.error ?? new Error('a font file could not be read'))
    reader.readAsDataURL(blob)
  })

// The page's faces the picture uses, with their files written in, as CSS for the SVG drawn on the canvas. A face whose
// file cannot be fetched is left out, so its text falls back as on a page without it (a theme.css whose fonts/ is not
// there; task 11).
export async function fontCss(used: readonly UsedFont[]): Promise<string> {
  const rules = await Promise.all(
    facesFor(pageFaces(), used).map(async (face) => {
      try {
        const files = await Promise.all(
          fontUrls(face).map(async ({ url, format }) => {
            const res = await fetch(url)
            if (!res.ok) throw new Error(`the font file ${url} answered ${res.status}`)
            return { data: await dataUrl(await res.blob()), format }
          }),
        )
        return files.length ? faceCss(face, files) : ''
      } catch (e) {
        console.warn('Export: a font face is left out of the PNG:', e)
        return ''
      }
    }),
  )
  return rules.join('')
}
