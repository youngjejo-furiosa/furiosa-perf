import { describe, expect, it } from 'vitest'
import type { PictureText } from '../domain/explorer/export'
import { composePicture, PICTURE, type FontMeasure, type PictureStyle, type Placed } from './compose'
import { allElements, parseXml, textOf, type XmlElement } from './xml.testing'

// The picture's layout (D72; plan task 10), given two made-up drawings in place of the kit's: one well-formed SVG, the
// three basis lines first and in order, the curve, the rack column beside it, the lines under the chart last; no text
// wider than the picture; the page's words escaped. The drawings are copied in as they are.

// 0.6 of the size per character: about what a sans face measures, so line 2 wraps at the picture's width.
const measure: FontMeasure = (s, font) => [...s].length * font.size * 0.6
const STYLE: PictureStyle = {
  background: 'rgb(10, 10, 12)',
  foreground: 'rgb(240, 240, 240)',
  muted: 'rgb(160, 160, 170)',
  font: '"ABC Favorit", ui-sans-serif, sans-serif',
  title: { size: 18, weight: 400, lineHeight: 24 },
  body: { size: 13, weight: 400, lineHeight: 20 },
  caption: { size: 12, weight: 400, lineHeight: 16 },
  padding: 24,
  gap: 32,
  lineGap: 4,
}

const drawing = (width: number, height: number, mark: string): Placed => ({
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" data-made-up="${mark}"><path d="M0 0L${width} ${height}" stroke="rgb(255, 0, 0)"/><text x="4" y="12">${mark} &amp; axis</text></svg>`,
  width,
  height,
})
const CURVE = drawing(PICTURE.width, 420, 'curve')
const RACK = drawing(PICTURE.rackWidth, 260, 'rack')

const LINE2 =
  'RNGD ×4 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0 → 2.0× the tokens per second per kW at 20 tok/s per user. ' +
  'Device counts differ; Output TPS is as measured, not scaled to one count. And a sentence long enough to wrap twice at this width.'
const TEXT: PictureText = {
  lines: ['A&B <model> · Text · 1024/1024', LINE2, 'Runs measured 3 Nov and 10 Nov 2026 · data as of 13 Dec 2026 · server power: RNGD 3 kW, RTX PRO 6000 6.5 kW'],
  parts: [
    [{ text: 'A&B <model> · Text · 1024/1024', whole: false }],
    [
      { text: 'RNGD ×4 · furiosa-llm 2026.4.0', whole: true },
      { text: ' vs ', whole: false },
      { text: 'RTX PRO 6000 ×2 · vLLM 0.12.0', whole: true },
      { text: ' → ', whole: false },
      { text: '2.0×', whole: true },
      { text: LINE2.slice(LINE2.indexOf(' the tokens')), whole: false },
    ],
    [{ text: 'Runs measured 3 Nov and 10 Nov 2026 · data as of 13 Dec 2026 · server power: RNGD 3 kW, RTX PRO 6000 6.5 kW', whole: false }],
  ],
  rack: {
    heading: 'Users per rack at 20 tok/s per user',
    lines: ['15 kW rack, filled with whole 8-card servers', 'RNGD ×4 holds 2.31× the users of RTX PRO 6000 ×2.'],
    empty: undefined,
    note: 'Servers per rack: rack power ÷ 8-card server power, rounded down to whole servers. ≥: the largest batch completed still met the SLO.',
  },
  notes: ['Paler lines: the same server serving the same text without the image.', 'RNGD ×4 · 2026.3.0 and RNGD ×4 · 2026.2.0 share a colour.'],
}
const NO_RACK: PictureText = { ...TEXT, rack: undefined }

const svgOf = (t: PictureText = TEXT, charts: { curve: Placed; under?: Placed; rack?: Placed } = { curve: CURVE, rack: RACK }) => composePicture(t, charts, STYLE, measure)
const els = (root: XmlElement) => allElements(root)
const texts = (root: XmlElement) => els(root).filter((e) => e.name === 'text')
const num = (v: string | undefined) => Number(v)

describe('composePicture', () => {
  it('is one well-formed SVG, its size the curve’s width, and the rack column’s beside it', () => {
    const p = svgOf()
    const root = parseXml(p.svg)
    expect(root.name).toBe('svg')
    expect(root.attrs.xmlns).toBe('http://www.w3.org/2000/svg')
    expect(p.width).toBe(PICTURE.width + STYLE.gap + PICTURE.rackWidth)
    expect(num(root.attrs.width)).toBe(p.width)
    expect(num(root.attrs.height)).toBe(p.height)
    expect(root.attrs.viewBox).toBe(`0 0 ${p.width} ${p.height}`)
    const alone = svgOf(NO_RACK, { curve: CURVE })
    parseXml(alone.svg)
    expect(alone.width).toBe(PICTURE.width)
  })

  it('is dark, on the background given, edge to edge', () => {
    const root = parseXml(svgOf().svg)
    const bg = root.children.find((c): c is XmlElement => typeof c !== 'string' && c.name === 'rect')
    expect(bg?.attrs.fill).toBe(STYLE.background)
    expect([bg?.attrs.x ?? '0', bg?.attrs.y ?? '0', bg?.attrs.width, bg?.attrs.height].map(num)).toEqual([0, 0, svgOf().width, svgOf().height])
  })

  it('holds the three basis lines, character for character, first and in order; then the charts; then the lines under the chart', () => {
    const root = parseXml(svgOf().svg)
    const lines = texts(root).filter((t) => t.attrs['data-line'])
    expect(lines.map((t) => t.attrs['data-line'])).toEqual(['1', '2', '3'])
    expect(lines.map(textOf)).toEqual([...TEXT.lines])
    // Line 2 wraps: more than one row, each at its own y, going down.
    const rows = (t: XmlElement) => t.children.filter((c): c is XmlElement => typeof c !== 'string' && c.name === 'tspan')
    expect(rows(lines[1] as XmlElement).length).toBeGreaterThan(1)
    const ys = lines.flatMap((t) => rows(t).map((r) => num(r.attrs.y)))
    expect([...ys].sort((a, b) => a - b)).toEqual(ys)
    // Document order: the lines, the curve, the rack column (heading, lines, bars, note), the notes.
    const order = els(root).flatMap((e) => {
      if (e.attrs['data-line']) return [`line ${e.attrs['data-line']}`]
      if (e.attrs['data-chart']) return [`chart ${e.attrs['data-chart']}`]
      if (e.attrs['data-rack']) return [`rack ${e.attrs['data-rack']}`]
      if (e.attrs['data-note'] !== undefined) return ['note']
      return []
    })
    expect(order).toEqual(['line 1', 'line 2', 'line 3', 'chart curve', 'rack heading', 'rack line', 'rack line', 'chart rack', 'rack note', 'note', 'note'])
    const notes = texts(root).filter((t) => t.attrs['data-note'] !== undefined)
    expect(notes.map(textOf)).toEqual([...TEXT.notes])
    const rack = texts(root).filter((t) => t.attrs['data-rack'])
    expect(rack.map(textOf)).toEqual([TEXT.rack?.heading, ...(TEXT.rack?.lines ?? []), TEXT.rack?.note])
  })

  it('places each block under the one before it: nothing overlaps, and the picture holds all of it', () => {
    const p = svgOf()
    const root = parseXml(p.svg)
    const top = (e: XmlElement) => {
      const t = /translate\(([-\d.]+)[ ,]([-\d.]+)\)/.exec(e.attrs.transform ?? '')
      return t ? num(t[2]) : NaN
    }
    const curve = els(root).find((e) => e.attrs['data-chart'] === 'curve') as XmlElement
    const rack = els(root).find((e) => e.attrs['data-chart'] === 'rack') as XmlElement
    const rowsOf = (t: XmlElement) => t.children.filter((c): c is XmlElement => typeof c !== 'string')
    const lastLine = rowsOf(texts(root).find((t) => t.attrs['data-line'] === '3') as XmlElement).at(-1) as XmlElement
    expect(top(curve)).toBeGreaterThan(num(lastLine.attrs.y))
    // The rack column starts level with the curve, to its right.
    const heading = rowsOf(texts(root).find((t) => t.attrs['data-rack'] === 'heading') as XmlElement)[0] as XmlElement
    expect(num(heading.attrs.y)).toBeGreaterThan(top(curve))
    expect(num(heading.attrs.x)).toBeGreaterThanOrEqual(PICTURE.width + STYLE.gap)
    expect(top(rack)).toBeGreaterThan(num(heading.attrs.y))
    // The notes come under both charts.
    const firstNote = rowsOf(texts(root).find((t) => t.attrs['data-note'] !== undefined) as XmlElement)[0] as XmlElement
    expect(num(firstNote.attrs.y)).toBeGreaterThan(top(curve) + CURVE.height)
    expect(num(firstNote.attrs.y)).toBeGreaterThan(top(rack) + RACK.height)
    const lastNote = rowsOf(texts(root).filter((t) => t.attrs['data-note'] !== undefined).at(-1) as XmlElement).at(-1) as XmlElement
    expect(p.height).toBeGreaterThanOrEqual(num(lastNote.attrs.y) + STYLE.padding)
  })

  it('no text wider than the picture: every row inside the padding; a rack row inside its column', () => {
    const p = svgOf()
    const root = parseXml(p.svg)
    for (const t of texts(root)) {
      const size = num(t.attrs['font-size'])
      for (const r of t.children.filter((c): c is XmlElement => typeof c !== 'string')) {
        const x = num(r.attrs.x)
        const w = measure(textOf(r).replace(/ $/, ''), { size, weight: num(t.attrs['font-weight']) })
        expect(x, textOf(r)).toBeGreaterThanOrEqual(STYLE.padding)
        const right = t.attrs['data-rack'] ? p.width : t.attrs['data-line'] || t.attrs['data-note'] !== undefined ? p.width : PICTURE.width
        expect(x + w, textOf(r)).toBeLessThanOrEqual(right - STYLE.padding)
        if (t.attrs['data-rack']) expect(x).toBeGreaterThanOrEqual(PICTURE.width + STYLE.gap)
      }
    }
  })

  it('escapes the page’s words: "&" and "<" in a model name, quotes in the font’s name', () => {
    const p = svgOf()
    expect(p.svg).toContain('A&amp;B &lt;model&gt;')
    expect(p.svg).not.toContain('A&B <model>')
    const root = parseXml(p.svg)
    expect(textOf(texts(root)[0] as XmlElement)).toBe('A&B <model> · Text · 1024/1024')
    expect(texts(root)[0]?.attrs['font-family']).toBe(STYLE.font)
  })

  it('a drawing narrower than its slot (task 11): the curve centred in its slot, inside the padding; the rack drawing at its column’s left', () => {
    const narrow = drawing(PICTURE.width - 2 * STYLE.padding, 420, 'curve')
    const rack = drawing(PICTURE.rackWidth - STYLE.padding, 260, 'rack')
    const root = parseXml(svgOf(TEXT, { curve: narrow, rack }).svg)
    const left = (kind: string) => {
      const g = els(root).find((e) => e.attrs['data-chart'] === kind) as XmlElement
      return num(/translate\(([-\d.]+)[ ,]/.exec(g.attrs.transform ?? '')?.[1] ?? 'NaN')
    }
    expect(left('curve')).toBe(STYLE.padding)
    expect(left('rack')).toBe(PICTURE.width + STYLE.gap)
    // A drawing as wide as its slot still sits at the slot's left edge.
    const full = parseXml(svgOf().svg)
    const g = els(full).find((e) => e.attrs['data-chart'] === 'curve') as XmlElement
    expect(g.attrs.transform).toMatch(/^translate\(0 /)
  })

  it('copies each drawing in as it is, placed by a translate', () => {
    const p = svgOf()
    expect(p.svg).toContain(CURVE.svg)
    expect(p.svg).toContain(RACK.svg)
    const root = parseXml(p.svg)
    const made = els(root).filter((e) => e.attrs['data-made-up'])
    expect(made.map((e) => e.attrs['data-made-up'])).toEqual(['curve', 'rack'])
  })

  it('the rack column with no bars says so in their place; colours as the page: titles and the "no bars" line in the text colour, the rest quieter', () => {
    const empty: PictureText = { ...TEXT, rack: { ...(TEXT.rack as NonNullable<PictureText['rack']>), lines: ['15 kW rack, filled with whole 8-card servers'], empty: 'No run here has both a server power and a result at 20 tok/s per user.' } }
    const p = svgOf(empty, { curve: CURVE })
    const root = parseXml(p.svg)
    expect(els(root).some((e) => e.attrs['data-chart'] === 'rack')).toBe(false)
    const said = texts(root).find((t) => t.attrs['data-rack'] === 'empty') as XmlElement
    expect(textOf(said)).toBe(empty.rack?.empty)
    expect(p.width).toBe(PICTURE.width + STYLE.gap + PICTURE.rackWidth)
    const fill = (pick: (t: XmlElement) => boolean) => texts(root).filter(pick).map((t) => t.attrs.fill)
    expect(fill((t) => t.attrs['data-line'] === '1')).toEqual([STYLE.foreground])
    expect(fill((t) => t.attrs['data-rack'] === 'heading' || t.attrs['data-rack'] === 'empty')).toEqual([STYLE.foreground, STYLE.foreground])
    const quiet = fill((t) => t.attrs['data-line'] === '2' || t.attrs['data-line'] === '3' || t.attrs['data-rack'] === 'line' || t.attrs['data-rack'] === 'note' || t.attrs['data-note'] !== undefined)
    // Lines 2 and 3, one rack line, the rack note, two notes.
    expect(quiet).toEqual(Array(6).fill(STYLE.muted))
  })

  it('an empty line takes no row, as the page draws none', () => {
    const t: PictureText = { ...NO_RACK, lines: ['m · Text · 1024/1024', '', 'Run measured 3 Nov 2026'], parts: [[{ text: 'm · Text · 1024/1024', whole: false }], [], [{ text: 'Run measured 3 Nov 2026', whole: false }]], notes: [] }
    const root = parseXml(svgOf(t, { curve: CURVE }).svg)
    expect(texts(root).flatMap((e) => (e.attrs['data-line'] ? [e.attrs['data-line']] : []))).toEqual(['1', '3'])
  })

  it('refuses a drawing wider than its place, rather than letting it run past the picture', () => {
    expect(() => svgOf(NO_RACK, { curve: drawing(PICTURE.width + 1, 400, 'wide') })).toThrow(/wider/)
    expect(() => svgOf(TEXT, { curve: CURVE, rack: drawing(PICTURE.rackWidth + 1, 200, 'wide') })).toThrow(/wider/)
  })

  it('one size, whatever the window: the options are the picture’s, and the PNG has twice its pixels each way', () => {
    expect(PICTURE).toEqual({ theme: 'dark', width: 960, rackWidth: 480, pixelRatio: 2 })
  })

  // Slice 8 task 6: Embedding and Rerank's limit line, which the portal draws beside the kit's chart.
  it('a drawing under the curve is on the curve’s own place, before it, so the curve is painted over it; one of another size is refused', () => {
    const p = svgOf(NO_RACK, { curve: CURVE, under: drawing(CURVE.width, CURVE.height, 'limit') })
    const curve = els(parseXml(p.svg)).find((e) => e.attrs['data-chart'] === 'curve') as XmlElement
    expect(curve.children.filter((c): c is XmlElement => typeof c !== 'string').map((c) => c.attrs['data-made-up'])).toEqual(['limit', 'curve'])
    expect(p.height).toBe(svgOf(NO_RACK, { curve: CURVE }).height)
    expect(() => svgOf(NO_RACK, { curve: CURVE, under: drawing(CURVE.width, CURVE.height - 1, 'limit') })).toThrow(/under the curve/)
  })
})
