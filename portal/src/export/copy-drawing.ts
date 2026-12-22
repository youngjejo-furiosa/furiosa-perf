// ui-kit-gap: chart export (K3). The kit's charts have no export, so the picture is made from a copy of the kit's own
// drawing (D73; slice 4 task 11): its `svg` element, cloned, with every computed paint, stroke and type property written
// into the copy, so the copy draws as the page does with none of the page's stylesheets and no `var()` left. The copy
// relies on the drawing's shape in the pinned kit (on scripts/kit-markup.mjs's list), named here once: a chart's `svg` by its kit class, and the marks that say
// something is drawn. findDrawing fails when the drawing is not found or has no mark where one is expected; the
// browser check (scripts/explorer-export.mjs) goes red then. Interactive attributes (the tab stop, the role and the
// name the page gives it) are left out of the copy: a file has no focus.
import type { Placed } from './compose'
import type { UsedFont } from './fonts'

// The kit's drawings as the copy reads them (the pinned kit; scripts/kit-markup.mjs lists the names).
export const DRAWING = {
  curve: { svg: 'svg.ui-pareto-chart-svg', mark: '.ui-pareto-chart-curve' },
  bars: { svg: 'svg.ui-bar-chart-svg', mark: '.ui-bar-chart-bar' },
} as const
export type DrawingKind = keyof typeof DRAWING

// The kit's drawing inside `box`, checked: one `svg` of the kit's class, with a width and a height, and with at least
// one mark (a curve, a bar) when something is drawn (`marked`).
export function findDrawing(box: Element, kind: DrawingKind, marked: boolean): SVGSVGElement {
  const found = box.querySelectorAll<SVGSVGElement>(DRAWING[kind].svg)
  const svg = found[0]
  if (found.length !== 1 || svg === undefined) throw new Error(`the kit's ${kind} drawing was not found (${found.length} × ${DRAWING[kind].svg})`)
  if (!(Number(svg.getAttribute('width')) > 0 && Number(svg.getAttribute('height')) > 0)) throw new Error(`the kit's ${kind} drawing has no size`)
  if (marked && !svg.querySelector(DRAWING[kind].mark)) throw new Error(`the kit's ${kind} drawing has no ${DRAWING[kind].mark}`)
  return svg
}

// ui-kit-gap: K12. Embedding and Rerank's E2EL limit, the portal's own drawing beside the kit's chart
// (pages/explorer/limit-line.tsx): the line once it is placed on `curve`, the kit's drawing as it stands, at its size;
// undefined until then. With K12 the kit's drawing holds the limit, and this goes.
export function findLimit(box: Element, curve: SVGSVGElement): SVGSVGElement | undefined {
  const line = box.querySelector<SVGSVGElement>('svg.limit-line[data-placed]')
  return line && line.querySelector('.limit-line-rule') && ['width', 'height'].every((k) => line.getAttribute(k) === curve.getAttribute(k)) ? line : undefined
}
// Its words while they have no clear place: hidden on the page, left out of the copy.
export const LIMIT_WORDS_HIDDEN = '.limit-line-words:not([data-shown])'

// What is written into every element of the copy, from its computed style: paint, stroke and visibility.
const PAINT = [
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'paint-order',
  'opacity',
  'visibility',
  'shape-rendering',
  'vector-effect',
] as const
// And into text: its type.
const TYPE = [
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-stretch',
  'font-variant-numeric',
  'font-feature-settings',
  'letter-spacing',
  'word-spacing',
  'text-anchor',
  'dominant-baseline',
  'alignment-baseline',
  'baseline-shift',
  'white-space',
] as const
// And into a gradient's stops: their colour.
const STOP = ['stop-color', 'stop-opacity'] as const
// Elements that only define what others draw: their children are copied as they are, never dropped for display: none.
const DEFINITIONS = new Set(['defs', 'lineargradient', 'radialgradient', 'clippath', 'mask', 'marker', 'pattern', 'symbol', 'filter'])
// Attributes a file does not keep: focus, a role and the page's name for the chart.
const DROPPED = /^(tabindex|role|focusable|aria-.*)$/

const isText = (tag: string) => tag === 'text' || tag === 'tspan' || tag === 'textpath'

// Writes the computed style of `from` into `to`, and walks their children in step. An element the page does not show
// (display: none outside the definitions) is left out of the copy. Collects the fonts the text is drawn in.
function writeStyles(from: Element, to: Element, inDefs: boolean, fonts: Map<string, UsedFont>): void {
  const tag = from.tagName.toLowerCase()
  const defs = inDefs || DEFINITIONS.has(tag)
  const cs = getComputedStyle(from)
  const style = (to as SVGElement).style
  for (const a of [...to.attributes]) if (DROPPED.test(a.name)) to.removeAttribute(a.name)
  const props = tag === 'stop' ? STOP : isText(tag) ? [...PAINT, ...TYPE] : PAINT
  for (const p of props) {
    const v = cs.getPropertyValue(p)
    if (v !== '') style.setProperty(p, v)
  }
  if (isText(tag) && from.textContent?.trim()) {
    const weight = Number(cs.fontWeight) || 400
    fonts.set(`${cs.fontFamily}|${weight}`, { family: cs.fontFamily, weight })
  }
  const a = [...from.children]
  const b = [...to.children]
  a.forEach((child, i) => {
    const copy = b[i]
    if (copy === undefined) return
    if (!defs && getComputedStyle(child).display === 'none') {
      copy.remove()
      return
    }
    writeStyles(child, copy, defs, fonts)
  })
}

// A copy of one drawing as serialised SVG, with its own size, and the fonts its text is drawn in. `without`: what is
// left out of the copy.
export function copyDrawing(svg: SVGSVGElement, without?: string): Placed & { fonts: UsedFont[] } {
  const copy = svg.cloneNode(true) as SVGSVGElement
  const fonts = new Map<string, UsedFont>()
  writeStyles(svg, copy, false, fonts)
  if (without !== undefined) for (const e of copy.querySelectorAll(without)) e.remove()
  // The kit's drawing lets its last tick reach past its box (overflow: visible on the page); a nested svg clips unless
  // told otherwise.
  copy.style.setProperty('overflow', getComputedStyle(svg).overflow)
  const width = Number(svg.getAttribute('width'))
  const height = Number(svg.getAttribute('height'))
  copy.setAttribute('width', String(width))
  copy.setAttribute('height', String(height))
  if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${width} ${height}`)
  return { svg: new XMLSerializer().serializeToString(copy), width, height, fonts: [...fonts.values()] }
}
