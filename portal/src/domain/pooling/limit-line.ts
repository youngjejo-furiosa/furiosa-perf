// ui-kit-gap: K12, a reference line on ParetoChart: a labelled horizontal line at a y we pass. The kit's chart (0.1.3)
// takes only vertical guides (`callout`), so the E2EL limit (chart.ts PoolLimit) is drawn over it by
// pages/explorer/limit-line.tsx. This file is where it goes: from what the kit has drawn, read off the page, never from a
// copy of the kit's layout. With K12: this file, limit-line.tsx and limit-line.css go, and the limit is one prop on
// ParetoChart (its `y.max` in chart.ts may go too). Pure.
export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}
export type At = readonly [x: number, y: number]

// What the kit drew, in its drawing's own px. `ticks`: the Y axis's, each its words and its baseline. `lines`: each run's
// line as points along it. `words`: every text on the plot (the "b64" labels, a name on a line).
export interface Drawn {
  plot: Box
  ticks: readonly { text: string; y: number }[]
  lines: readonly (readonly At[])[]
  words: readonly Box[]
}

// The px a value lies at, by the Y axis's own ticks: zero is on the axis line, and the others say how far apart values
// are. The kit writes a tick in full ("0.025", "1,200"). Undefined, and no line drawn, where the ticks don't say it
// exactly: no zero, no second tick, or one off the straight scale the others make.
const EXACT = 0.25
export function valueAt(drawn: Pick<Drawn, 'plot' | 'ticks'>, value: number): number | undefined {
  const ticks = drawn.ticks.map((t) => ({ v: Number(t.text.replace(/,/g, '')), y: t.y }))
  const zero = ticks.find((t) => t.v === 0)
  const far = ticks.reduce<{ v: number; y: number } | undefined>((a, t) => (t.v > (a?.v ?? 0) ? t : a), undefined)
  if (!zero || !far) return undefined
  const perUnit = (zero.y - far.y) / far.v
  if (!(perUnit > 0) || ticks.some((t) => !(Math.abs(zero.y - t.v * perUnit - t.y) <= EXACT))) return undefined
  const y = drawn.plot.bottom - value * perUnit
  return y >= drawn.plot.top - EXACT && y <= drawn.plot.bottom + EXACT ? y : undefined
}

// Where the line's words go: beside it, at the end of the plot, over it or else under it, clear of every run's line and
// every word there; the next clear place to the left where that one is taken. `top` and `left` are the words' box.
// Undefined where no place is clear (a phone's plot, with lines crossing the limit): the line then stands without its
// words, as Text's SLO guide always does, under the field that names it.
const GAP = 4 // between the line and its words
const CLEAR = 6 // from the middle of a run's line to the words
const CLEAR_WORDS = 4
const INSET = 8 // from the plot's ends
const STEP = 8
const apart = (a: Box, b: Box) => Math.hypot(Math.max(a.left - b.right, 0, b.left - a.right), Math.max(a.top - b.bottom, 0, b.top - a.bottom))
export function wordsAt(drawn: Pick<Drawn, 'plot' | 'lines' | 'words'>, y: number, size: { width: number; height: number }): { left: number; top: number } | undefined {
  const { plot, lines, words } = drawn
  const tops = [y - GAP - size.height, y + GAP].filter((top) => top >= plot.top && top + size.height <= plot.bottom)
  for (let left = plot.right - INSET - size.width; left >= plot.left + INSET; left -= STEP) {
    for (const top of tops) {
      const box = { left, top, right: left + size.width, bottom: top + size.height }
      if (words.some((w) => apart(box, w) < CLEAR_WORDS)) continue
      if (lines.some((l) => l.some(([x, at]) => apart(box, { left: x, right: x, top: at, bottom: at }) < CLEAR))) continue
      return { left, top }
    }
  }
  return undefined
}
