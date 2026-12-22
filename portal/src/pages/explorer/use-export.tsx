// What Export does (D71-D76; slice 4 task 11): the picture, the CSV and Copy link, for the Export menu and Batches'
// "Export CSV". The picture is made from the kit's own drawing, drawn once more off the screen at the file's width
// (ExportStage), copied (export/copy-drawing.ts), laid out under the three basis lines (export/compose.ts), and saved
// as SVG, or drawn on a canvas at twice the size with the page's fonts written in (export/files.ts, fonts.ts) and saved
// as PNG. Every word in a file comes from domain/explorer/export.ts, or on Embedding and Rerank (slice 8 task 6) from
// domain/pooling/export.ts; their picture also holds the E2EL limit's line, laid under the kit's drawing. What an action
// did is told by `onNotice` (a toast, D75): a copied link, a copy refused, a picture that could not be made. A file that
// downloads says nothing.
import { useCallback, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { PictureText } from '../../domain/explorer/export'
import { composePicture, PICTURE, type PictureStyle, type TextType } from '../../export/compose'
import { copyDrawing, findDrawing, findLimit, LIMIT_WORDS_HIDDEN } from '../../export/copy-drawing'
import { canvasMeasure, pngOf, save } from '../../export/files'
import { fontCss, type UsedFont } from '../../export/fonts'
import './use-export.css'

// What a toast says (D75).
export interface Notice {
  title: string
  description?: string
  variant?: 'error'
}
export const NOTICES = {
  copied: { title: 'Link copied' },
  copyFailed: { title: 'Could not copy the link', description: 'Copy the address from the address bar.', variant: 'error' },
  pictureFailed: { title: 'Could not make the picture', description: 'The chart could not be drawn for the file. Try again.', variant: 'error' },
} as const satisfies Record<string, Notice>

// The picture as the page it is on would have it: Text's from explorer/export.ts, Embedding and Rerank's from
// pooling/export.ts.
export interface PictureInput {
  fileName(kind: 'png' | 'svg'): string
  // The lines over the chart, the rack column's words and the lines under it.
  text: PictureText
  // Whether the curve has a point to draw (the picture then needs the kit's curve in the drawing).
  curveDrawn: boolean
  // Whether the rack chart draws bars beside it.
  bars?: boolean
  // Embedding and Rerank's E2EL limit is set, so its line must be in the picture (slice 8 task 6): the portal's own
  // drawing, which the kit's does not hold (limit-line.tsx, K12). No picture is made without it.
  limit?: boolean
  // What else the drawing is drawn with, where the words do not say it (Text's Y scale).
  drawnWith?: string
}

export interface ExportInputs {
  // None while the page draws no chart.
  picture: PictureInput | undefined
  // The table as shown; none while there is none.
  csv: { fileName: string; text(): string } | undefined
  // Which files can be written now (exportReady).
  ready: { picture: boolean; csv: boolean }
  // The address Copy link copies (D75): the page's own, or in Pick runs… the link to these exact runs.
  link: string
  onNotice(notice: Notice): void
}

export interface ExportActions {
  picture(kind: 'png' | 'svg'): Promise<void>
  csv(): void
  copyLink(): Promise<void>
  // While a picture is being made: where ChartPanel draws the kit's charts once more, off the screen (ExportStage).
  stage: RefObject<HTMLDivElement | null> | undefined
}

const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()))
// The most frames the off-screen drawing is given to reach the file's width (about two seconds).
const MAX_FRAMES = 120

// The off-screen box once the kit's charts in it are laid out at its width: the curve's `svg` as wide as its box, the
// bars' too while they are drawn, and the limit's line placed on that curve while one is set. How many frames it took is
// kept on the box, for the browser check (question 1).
async function laidOut(ref: RefObject<HTMLDivElement | null>, bars: boolean, limit: boolean): Promise<HTMLDivElement> {
  let missing = "the kit's chart was not laid out"
  for (let n = 1; n <= MAX_FRAMES; n++) {
    await frame()
    const box = ref.current
    const fits = (slot: string, svg: string) => {
      const at = box?.querySelector<HTMLElement>(`[data-stage="${slot}"]`)
      const drawn = at?.querySelector(svg)
      return !!at && !!drawn && Number(drawn.getAttribute('width')) === at.clientWidth
    }
    if (box && fits('curve', 'svg.ui-pareto-chart-svg') && (!bars || fits('rack', 'svg.ui-bar-chart-svg'))) {
      const curve = box.querySelector<SVGSVGElement>('[data-stage="curve"] svg.ui-pareto-chart-svg')
      if (!limit || (curve && findLimit(box, curve))) {
        box.dataset.frames = String(n)
        return box
      }
      missing = 'a limit is set, but its line was not placed'
    }
  }
  throw new Error(`${missing} off the screen in ${MAX_FRAMES} frames`)
}

const px = (v: string) => Number.parseFloat(v) || 0
// One type role as a probe in the stage draws it.
function typeOf(el: Element | null): TextType {
  const cs = el ? getComputedStyle(el) : undefined
  const size = px(cs?.fontSize ?? '14')
  return { size, weight: Number(cs?.fontWeight) || 400, lineHeight: px(cs?.lineHeight ?? '') || size * 1.4 }
}
// The page's look as the picture takes it, read from the stage's computed styles (use-export.css): the surface, the
// two text colours, the face, the three roles, and the spacing.
function pictureStyle(box: HTMLElement): PictureStyle {
  const cs = getComputedStyle(box)
  const title = box.querySelector('.export-stage-title')
  const body = box.querySelector('.export-stage-body')
  return {
    background: cs.backgroundColor,
    foreground: title ? getComputedStyle(title).color : cs.color,
    muted: body ? getComputedStyle(body).color : cs.color,
    font: cs.fontFamily,
    title: typeOf(title),
    body: typeOf(body),
    caption: typeOf(box.querySelector('.export-stage-caption')),
    padding: px(cs.paddingTop),
    gap: px(cs.columnGap),
    lineGap: px(cs.rowGap),
  }
}

// What a picture says and draws, written out (task 13; the slice's code review, finding 2): its name, its words and
// what the drawing is drawn with. The page keeps drawing while the picture waits for the fonts and the layout, so a
// reader's change in that time would put one chart's words over another chart's drawing; a change refuses the picture.
function said(x: ExportInputs): string {
  const p = x.picture
  return JSON.stringify(p === undefined ? null : [p.fileName('svg'), p.drawnWith, p.curveDrawn, p.bars, p.limit, p.text])
}

export function useExport(inputs: ExportInputs): ExportActions {
  // The inputs at the moment an item is chosen, read by the async work that follows.
  const now = useRef(inputs)
  now.current = inputs
  const ref = useRef<HTMLDivElement | null>(null)
  const [staging, setStaging] = useState(false)
  const busy = useRef(false)

  const picture = useCallback(async (kind: 'png' | 'svg') => {
    const i = now.current
    const asked = i.picture
    if (!i.ready.picture || asked === undefined || busy.current) return
    busy.current = true
    setStaging(true)
    try {
      const bars = asked.bars === true
      await document.fonts.ready
      const box = await laidOut(ref, bars, asked.limit === true)
      const drawing = findDrawing(box.querySelector('[data-stage="curve"]') ?? box, 'curve', asked.curveDrawn)
      const curve = copyDrawing(drawing)
      const line = asked.limit === true ? findLimit(box, drawing) : undefined
      if (asked.limit === true && line === undefined) throw new Error('a limit is set, but its line is not on the chart')
      const under = line && copyDrawing(line, LIMIT_WORDS_HIDDEN)
      const rackDrawing = bars ? copyDrawing(findDrawing(box.querySelector('[data-stage="rack"]') ?? box, 'bars', true)) : undefined
      if (said(now.current) !== said(i)) throw new Error('the chart changed while the picture was being made')
      const style = pictureStyle(box)
      const made = composePicture(asked.text, { curve, ...(under ? { under } : {}), ...(rackDrawing ? { rack: rackDrawing } : {}) }, style, canvasMeasure(style.font))
      const name = asked.fileName(kind)
      if (kind === 'svg') {
        save(name, new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${made.svg}`], { type: 'image/svg+xml' }))
        return
      }
      const used: UsedFont[] = [
        ...curve.fonts,
        ...(under?.fonts ?? []),
        ...(rackDrawing?.fonts ?? []),
        ...[style.title, style.body, style.caption].map((t) => ({ family: style.font, weight: t.weight })),
      ]
      save(name, await pngOf(made.svg, made.width, made.height, PICTURE.pixelRatio, await fontCss(used)))
    } catch (e) {
      console.error('Export: the picture could not be made:', e)
      i.onNotice(NOTICES.pictureFailed)
    } finally {
      busy.current = false
      setStaging(false)
    }
  }, [])

  const csv = useCallback(() => {
    const i = now.current
    if (!i.ready.csv || i.csv === undefined) return
    save(i.csv.fileName, new Blob([i.csv.text()], { type: 'text/csv;charset=utf-8' }))
  }, [])

  const copyLink = useCallback(async () => {
    const i = now.current
    try {
      // On an address that is not a secure origin the browser gives no clipboard: that is a refusal too (question 16).
      if (!navigator.clipboard) throw new Error('no clipboard on this page')
      await navigator.clipboard.writeText(new URL(i.link, window.location.href).href)
      i.onNotice(NOTICES.copied)
    } catch {
      i.onNotice(NOTICES.copyFailed)
    }
  }, [])

  return { picture, csv, copyLink, stage: staging ? ref : undefined }
}

export interface ExportStageProps {
  stage: RefObject<HTMLDivElement | null>
  // The kit's curve, as the chart panel draws it.
  curve: ReactNode
  // The kit's rack bars, while the rack chart draws bars.
  bars?: ReactNode
}

// ui-kit-content: the picture's two slots (D72), handed to use-export.css, which draws each kit chart in its slot
// less the picture's padding.
const SLOTS = { '--export-curve-slot': `${PICTURE.width}px`, '--export-rack-slot': `${PICTURE.rackWidth}px` } as React.CSSProperties

// ui-kit-gap: chart export (K3). The kit's charts drawn once more for the file (D73), at the picture's own widths
// (D72), whatever the window: in a box off the screen, under the document's body so no container of the page bounds
// it, inert and hidden from assistive technology, so the copy's chart adds no tab stop and nothing is read twice while
// the picture is made (Codex 17). Three probes give the picture the page's type roles and colours (use-export.css).
export function ExportStage({ stage, curve, bars }: ExportStageProps): React.JSX.Element {
  return createPortal(
    <div ref={stage} className="export-stage" inert aria-hidden="true" data-export-stage="" style={SLOTS}>
      {/* The picture's slots (D72), each less the picture's padding (use-export.css) at the edge it meets, since the
          kit's last tick and a bar's value reach past the drawing's box; composePicture centres the curve in its slot. */}
      <div data-stage="curve" className="export-stage-curve">
        {curve}
      </div>
      {bars !== undefined && (
        <div data-stage="rack" className="export-stage-rack">
          {bars}
        </div>
      )}
      <span className="export-stage-title">Title</span>
      <span className="export-stage-body">Body</span>
      <span className="export-stage-caption">Caption</span>
    </div>,
    document.body,
  )
}
