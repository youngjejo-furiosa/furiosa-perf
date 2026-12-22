// ui-kit-content-file: the exported picture's layout (D72, D73; slice 4 task 10). The kit has no chart export (K3);
// this lays out the file's picture around copies of the kit's drawings: the three basis lines as text, the curve, the
// rack column beside it with the rack chart on, then the lines under the chart. Its sizes are the picture's own, and
// its colours and type are handed in from the page's computed styles (task 11).
import type { PictureText } from '../domain/explorer/export'
import { wrapLines } from './wrap'

// The picture's one size and look today (D72, questions 1 and 2): dark, the curve drawn 960 px wide, the rack column
// 480 px beside it, the PNG at twice the pixels each way. The background and the width are inputs, so a light or
// slide-sized picture is a later choice and not a rebuild.
export interface PictureOptions {
  theme: 'dark'
  width: number
  rackWidth: number
  pixelRatio: number
}
export const PICTURE: PictureOptions = { theme: 'dark', width: 960, rackWidth: 480, pixelRatio: 2 }

// A copy of one of the kit's drawings, as serialised SVG with its own size (task 11's copyDrawing).
export interface Placed {
  svg: string
  width: number
  height: number
}

// One type role: size and weight as the font is measured and drawn, and the height of one row.
export interface TextType {
  size: number
  weight: number
  lineHeight: number
}

// The page's look as the picture takes it: the surface, the text and the quieter text colour, the face, three roles
// (line 1 and the rack heading; lines 2 and 3 and the rack lines; the notes), and the spacing: round the picture,
// between the curve and the rack column and between blocks, and between lines of a block.
export interface PictureStyle {
  background: string
  foreground: string
  muted: string
  font: string
  title: TextType
  body: TextType
  caption: TextType
  padding: number
  gap: number
  lineGap: number
}

export type FontMeasure = (text: string, font: { size: number; weight: number }) => number

const xml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
    // Characters XML does not allow are dropped.
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
const px = (v: number) => String(Math.round(v * 100) / 100)

export function composePicture(
  text: PictureText,
  // `under`: a drawing of the portal's own on the curve's place, laid under it (Embedding and Rerank's limit line).
  charts: { curve: Placed; under?: Placed; rack?: Placed },
  style: PictureStyle,
  measure: FontMeasure,
  options: PictureOptions = PICTURE,
): { svg: string; width: number; height: number } {
  if (charts.curve.width > options.width) throw new Error(`the curve's drawing is ${charts.curve.width} px, wider than its ${options.width} px`)
  if (charts.rack && charts.rack.width > options.rackWidth) throw new Error(`the rack chart's drawing is ${charts.rack.width} px, wider than its ${options.rackWidth} px`)
  if (charts.under && (charts.under.width !== charts.curve.width || charts.under.height !== charts.curve.height)) throw new Error(`the drawing under the curve is ${charts.under.width} × ${charts.under.height} px, the curve's ${charts.curve.width} × ${charts.curve.height} px`)
  const rackOn = text.rack !== undefined
  const width = options.width + (rackOn ? style.gap + options.rackWidth : 0)
  const out: string[] = []

  // One block of text: its rows wrapped to the width, one <text> holding one <tspan> per row, so the block's text is
  // the line itself. Returns the y under it.
  const block = (attr: string, source: string | PictureText['parts'][number], type: TextType, fill: string, x: number, right: number, top: number): number => {
    const rows = wrapLines(source, right - x, (s) => measure(s, type))
    const baseline = (k: number) => top + k * type.lineHeight + (type.lineHeight - type.size) / 2 + type.size * 0.8
    const spans = rows.map((r, k) => `<tspan x="${px(x)}" y="${px(baseline(k))}">${xml(r)}</tspan>`).join('')
    out.push(
      `<text ${attr} font-family="${xml(style.font)}" font-size="${px(type.size)}" font-weight="${type.weight}" fill="${xml(fill)}">${spans}</text>`,
    )
    return top + rows.length * type.lineHeight
  }
  // Several blocks one under the other, lineGap apart.
  const blocks = (items: readonly { attr: string; source: string | PictureText['parts'][number]; type: TextType; fill: string }[], x: number, right: number, top: number) => {
    let y = top
    items.forEach((b, k) => {
      y = block(b.attr, b.source, b.type, b.fill, x, right, y + (k ? style.lineGap : 0))
    })
    return y
  }

  // The basis lines across the whole picture; an empty line takes no row, as the page draws none.
  const lines = text.lines.flatMap((l, k) =>
    l === '' ? [] : [{ attr: `data-line="${k + 1}"`, source: text.parts[k] ?? l, type: k === 0 ? style.title : style.body, fill: k === 0 ? style.foreground : style.muted }],
  )
  let y = blocks(lines, style.padding, width - style.padding, style.padding)

  // The charts: the curve in its slot, centred, so a drawing narrower than the slot keeps clear of both edges (task 11:
  // the page draws it the padding narrower on each side, as the kit's last tick reaches past its box); a drawing as wide
  // as the slot sits at the left edge, as the old file placed it. The rack column beside it.
  const chartsTop = y + style.gap
  out.push(`<g data-chart="curve" transform="translate(${px((options.width - charts.curve.width) / 2)} ${px(chartsTop)})">${charts.under?.svg ?? ''}${charts.curve.svg}</g>`)
  let bottom = chartsTop + charts.curve.height
  if (text.rack) {
    const x = options.width + style.gap
    const right = width - style.padding
    let cy = blocks(
      [
        { attr: 'data-rack="heading"', source: text.rack.heading, type: style.title, fill: style.foreground },
        ...text.rack.lines.map((l) => ({ attr: 'data-rack="line"', source: l, type: style.body, fill: style.muted })),
      ],
      x,
      right,
      chartsTop,
    )
    cy += style.lineGap * 2
    if (charts.rack) {
      out.push(`<g data-chart="rack" transform="translate(${px(x)} ${px(cy)})">${charts.rack.svg}</g>`)
      cy += charts.rack.height
    } else if (text.rack.empty !== undefined) {
      cy = block('data-rack="empty"', text.rack.empty, style.body, style.foreground, x, right, cy)
    }
    cy = block('data-rack="note"', text.rack.note, style.caption, style.muted, x, right, cy + style.lineGap * 2)
    bottom = Math.max(bottom, cy)
  }
  y = bottom
  // The lines under the chart, across the whole picture.
  if (text.notes.length) {
    y = blocks(
      text.notes.map((n) => ({ attr: 'data-note=""', source: n, type: style.caption, fill: style.muted })),
      style.padding,
      width - style.padding,
      y + style.gap / 2,
    )
  }
  const height = Math.ceil(y + style.padding)
  // The surface, edge to edge, under everything.
  const body = `<rect x="0" y="0" width="${px(width)}" height="${height}" fill="${xml(style.background)}"/>${out.join('')}`
  return {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
    width,
    height,
  }
}
