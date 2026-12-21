// A release's step or Total as Releases' table draws it (slice 6, D135, D136; Releases task 7): the multiple, with ▲
// (better) or ▼ (worse) before it past the ±2% band, and nothing inside it. ▲ and ▼ mean better and worse for every
// metric, never that the raw number rose or fell: the renderer draws the multiple's own glyph and class (grid.ts works
// them out) and never a direction of its own. Coloured by its class (change-mark.css): past the band the multiple in the
// text colour and its glyph alone in the kit's status mark colour (▲ success, ▼ danger; Releases task 9b, the designer,
// 21 Dec); inside it, muted, with no glyph. For a screen reader what is seen is hidden and the multiple's words are said
// instead ("1.13×, better than 5.0b1"), through the shared hidden-text class.
// ui-kit-gap: a change mark for a table cell, a direction, a band and a regression rule (kit ask K60).
import type { Multiple } from '../domain/releases/grid'
import './change-mark.css'
import './hidden-text.css'

export interface ChangeMarkProps {
  multiple: Pick<Multiple, 'change' | 'glyph' | 'text' | 'said'>
  // Another class on the mark: `row-figure` on Total, the figure a row is ranked by (F29).
  className?: string
}

// A ▲ or ▼ on its own, so it alone takes its colour (change-mark.css): in a step, in Total, in the counts row and in the
// counts row's label. Seen only: whatever holds it says its words.
export function ChangeGlyph({ glyph }: { glyph: '▲' | '▼' }): React.JSX.Element {
  return (
    <span className="change-mark-glyph" data-glyph={glyph === '▲' ? 'up' : 'down'}>
      {glyph}
    </span>
  )
}

// A line of prose that names the marks, the caption's key and the method note (Releases task 10; the designer's rule of
// 21 Dec, applied by 9b's builder's note): each ▲ and ▼ in it drawn through ChangeGlyph, so the key takes the colours of
// the marks it explains; the words around them, and the text as read, unchanged.
export function withGlyphs(text: string): React.ReactNode {
  const parts = text.split(/([▲▼])/)
  if (parts.length === 1) return text
  return parts.map((p, i) => (p === '▲' || p === '▼' ? <ChangeGlyph key={i} glyph={p} /> : p))
}

export function ChangeMark({ multiple, className }: ChangeMarkProps): React.JSX.Element {
  return (
    <span className={className ? `change-mark ${className}` : 'change-mark'} data-change={multiple.change}>
      <span aria-hidden="true">
        {multiple.glyph ? (
          <>
            <ChangeGlyph glyph={multiple.glyph} />
            {`\u00A0${multiple.text}`}
          </>
        ) : (
          multiple.text
        )}
      </span>
      <span className="hidden-text">{multiple.said}</span>
    </span>
  )
}
