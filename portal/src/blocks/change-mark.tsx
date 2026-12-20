// A release's step or Total as Releases' table draws it (slice 6, D135, D136; Releases task 7): the multiple, with ▲
// (better) or ▼ (worse) before it past the ±2% band, and nothing inside it. ▲ and ▼ mean better and worse for every
// metric, never that the raw number rose or fell: the renderer draws the multiple's own glyph and class (grid.ts works
// them out) and never a direction of its own. Coloured by its class (change-mark.css): past the band the text colour,
// inside it muted; no red. For a screen reader what is seen is hidden and the multiple's words are said instead ("1.13×,
// better than 5.0b1"), through the shared hidden-text class.
// ui-kit-gap: a change mark for a table cell, a direction, a band and a regression rule (kit ask K60).
import type { Multiple } from '../domain/releases/grid'
import './change-mark.css'
import './hidden-text.css'

export interface ChangeMarkProps {
  multiple: Pick<Multiple, 'change' | 'glyph' | 'text' | 'said'>
  // Another class on the mark: `row-figure` on Total, the figure a row is ranked by (F29).
  className?: string
}

export function ChangeMark({ multiple, className }: ChangeMarkProps): React.JSX.Element {
  return (
    <span className={className ? `change-mark ${className}` : 'change-mark'} data-change={multiple.change}>
      <span aria-hidden="true">{multiple.glyph ? `${multiple.glyph}\u00A0${multiple.text}` : multiple.text}</span>
      <span className="hidden-text">{multiple.said}</span>
    </span>
  )
}
