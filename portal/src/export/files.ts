// The browser's part of export (D73; slice 4 task 11): text measured as the picture draws it, the PNG drawn from the
// SVG on a canvas, and a file handed to the browser to save. No package: the browser's own SVG, canvas and download.
import type { FontMeasure } from './compose'

// The width of a run of text in the picture's face at a role's size and weight, by the canvas, once the page's fonts
// are in (so the face measured is the one drawn).
export function canvasMeasure(family: string): FontMeasure {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) throw new Error('the browser gave no canvas to measure text with')
  return (text, font) => {
    ctx.font = `${font.weight} ${font.size}px ${family}`
    return ctx.measureText(text).width
  }
}

// The SVG with the page's faces written in (fonts.ts), ahead of everything it draws.
export function withFonts(svg: string, css: string): string {
  if (css === '') return svg
  const end = svg.indexOf('>') + 1
  return `${svg.slice(0, end)}<style>${css.replace(/]]>/g, ']]]]><![CDATA[>')}</style>${svg.slice(end)}`
}

// The picture as a PNG: the SVG, its faces written in, drawn on a canvas `pixelRatio` times its size each way.
export async function pngOf(svg: string, width: number, height: number, pixelRatio: number, fontCss: string): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([withFonts(svg, fontCss)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.decoding = 'sync'
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * pixelRatio)
    canvas.height = Math.round(height * pixelRatio)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('the browser gave no canvas to draw the picture on')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('the canvas gave no PNG'))), 'image/png'))
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Hands a file to the browser to save under `name`; the browser says it downloaded (D75).
export function save(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.rel = 'noopener'
  document.body.append(a)
  a.click()
  a.remove()
  // Long enough for the browser to start reading the file.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
