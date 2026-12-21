// The band a release's step is read against (slice 6, D134): ±2%, one constant. A step is the newer release over the
// one before it, oriented so above 1 is better; above 1.02 it is better, below 0.98 worse, and between, the edges
// included, about the same. The unrounded step is compared with the edges directly, as the old page's text colours
// were (releases.js:104-106); its tint's |k - 1| > 0.02 is not the rule (plan review Codex #1). The band is a
// convention, not a measured noise level; the functions take it as an argument so that a control can be added later.
export const CHANGE_BAND = 0.02

export type Change = 'up' | 'down' | 'inside'

// The step is read at 12 significant digits, so a step equal to an edge in exact arithmetic is on it: TPS per kW divides
// both releases by the same server power, and 98 over 100 at 3 kW comes out as 0.9799999999999999 (Releases task 11,
// code review #2). Parity with the old page's last digit is retired (21 Dec).
export function changeOf(step: number, band: number = CHANGE_BAND): Change {
  const k = Number(step.toPrecision(12))
  if (k > 1 + band) return 'up'
  if (k < 1 - band) return 'down'
  return 'inside'
}

// How a class reads (D135): ▲ better and ▼ worse, for every metric (neither means the raw number rose or fell); nothing
// inside the band. For a screen reader the glyph is hidden and the words are said, before the release compared with.
const GLYPH: Readonly<Record<Change, '▲' | '▼' | ''>> = { up: '▲', down: '▼', inside: '' }
const WORD: Readonly<Record<Change, string>> = { up: 'better than', down: 'worse than', inside: 'about the same as' }

export const glyphOf = (c: Change): '▲' | '▼' | '' => GLYPH[c]
export const wordOf = (c: Change): string => WORD[c]
