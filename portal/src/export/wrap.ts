// Wrapping a line of the picture to a width (D72, D73; slice 4 task 10), by measuring, since an SVG does not wrap its
// own text. Breaks fall between words, at a space, each row as full as it fits. A part marked whole (a run's name, the
// multiple) is not broken where a break elsewhere fits; one wider than the width alone breaks at its own spaces, and a
// word wider than the width breaks between characters, so no row is ever wider than the width.
//
// Each row but the last keeps the space it broke at on its end, so the rows joined give the line back, character for
// character: the picture holds the line the screen shows. The width measured is the row's without that space.

export interface WrapPart {
  text: string
  whole?: boolean
}

export type Measure = (text: string) => number

// The pieces a line breaks between: runs of text with no break inside, each after one space (but the first).
function pieces(parts: readonly WrapPart[]): string[] {
  const out: string[] = []
  let cur: string | undefined
  for (const p of parts) {
    if (p.whole) {
      cur = (cur ?? '') + p.text
      continue
    }
    const words = p.text.split(' ')
    words.forEach((w, i) => {
      if (i === 0) cur = (cur ?? '') + w
      else {
        out.push(cur ?? '')
        cur = w
      }
    })
  }
  out.push(cur ?? '')
  return out
}

// A piece too wide for a row of its own: its words, and any word still too wide, its characters.
function breakWide(piece: string, maxWidth: number, measure: Measure): string[] {
  const rows: string[] = []
  let cur = ''
  const flush = (row: string) => rows.push(row)
  for (const [i, word] of piece.split(' ').entries()) {
    const sep = i === 0 ? '' : ' '
    if (cur !== '' && measure(cur + sep + word) <= maxWidth) {
      cur += sep + word
      continue
    }
    if (cur !== '' || i > 0) {
      flush(cur + sep)
      cur = ''
    }
    if (measure(word) <= maxWidth) {
      cur = word
      continue
    }
    let chunk = ''
    for (const ch of word) {
      if (chunk !== '' && measure(chunk + ch) > maxWidth) {
        flush(chunk)
        chunk = ''
      }
      chunk += ch
    }
    cur = chunk
  }
  return [...rows, cur]
}

export function wrapLines(text: string | readonly WrapPart[], maxWidth: number, measure: Measure): string[] {
  const all = pieces(typeof text === 'string' ? [{ text }] : text)
  const rows: string[] = []
  let cur: string | undefined
  for (const piece of all) {
    if (cur !== undefined && measure(`${cur} ${piece}`) <= maxWidth) {
      cur = `${cur} ${piece}`
      continue
    }
    if (cur !== undefined) rows.push(`${cur} `)
    if (measure(piece) <= maxWidth) {
      cur = piece
      continue
    }
    const broken = breakWide(piece, maxWidth, measure)
    rows.push(...broken.slice(0, -1))
    cur = broken[broken.length - 1] as string
  }
  return [...rows, cur ?? '']
}
