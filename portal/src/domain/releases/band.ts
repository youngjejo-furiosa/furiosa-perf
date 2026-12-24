// The band a release's change is read against (slice 6, D134): ±2%, one constant. The figure read is the one people see
// (the user, 24 Dec): the multiple as written, to two decimals, so two changes that both read "1.02×" can't be one coloured
// and one grey. 0.98× to 1.02× is about the same; better starts at 1.03× and worse at 0.97×. Where lower is better the
// text turns a worse one over ("1.03× slower"), and that figure is the one read. This replaces D134's "unrounded" and its
// note on 12 digits; the order of the rows still follows the unrounded multiple. The band is a convention, not a measured
// noise level; the functions take it as an argument so that a control can be added later.
import { writtenMultiple } from '../multiple'

export const CHANGE_BAND = 0.02

export type Change = 'up' | 'down' | 'inside'

// `writtenMultiple` is what the text is written from, so the class and the text can't disagree.
export function changeOf(k: number, higher: boolean, band: number = CHANGE_BAND): Change {
  const { figure, word } = writtenMultiple(k, higher)
  const shown = Number(figure)
  if (shown > 1 + band) return word === 'slower' ? 'down' : 'up'
  if (shown < 1 - band) return 'down'
  return 'inside'
}

// How a class reads (D135): ▲ better and ▼ worse, for every metric (neither means the raw number rose or fell); nothing
// inside the band. For a screen reader the glyph is hidden and the words are said, before the release compared with.
const GLYPH: Readonly<Record<Change, '▲' | '▼' | ''>> = { up: '▲', down: '▼', inside: '' }
const WORD: Readonly<Record<Change, string>> = { up: 'better than', down: 'worse than', inside: 'about the same as' }

export const glyphOf = (c: Change): '▲' | '▼' | '' => GLYPH[c]
export const wordOf = (c: Change): string => WORD[c]
