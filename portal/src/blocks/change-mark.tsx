// A release's change or Total, as Releases' table and arrows draw it (slice 6, D135, D136; Table A, 24 Dec): the multiple,
// with ▲ (better) or ▼ (worse) before it past the ±2% band, and nothing inside it. ▲ and ▼ mean better and worse for every
// metric, never that the raw number rose or fell: the renderer draws the multiple's own triangle and class (grid.ts works
// them out) and never a direction of its own. It has two forms: a change takes its colour whole, triangle and figure;
// Total, which is the row's rank and not one release's doing, on its triangle alone. Inside the band the figure is muted.
// The colours are change-mark.css's. For a screen reader what is seen is hidden and the multiple's words are said instead
// ("1.13×, better than 5.0b1"), through the shared hidden-text class.
// ui-kit-gap: a change mark for a table cell: a direction, a band, whole or on its triangle alone (kit ask K60).
import type { Multiple } from '../domain/releases/grid'
import './change-mark.css'
import './hidden-text.css'

export interface ChangeMarkProps {
  multiple: Pick<Multiple, 'change' | 'glyph' | 'text' | 'said'>
  colour?: 'whole' | 'triangle'
  // Another class on the mark, for its size.
  className?: string
}

const COLOUR = { '▲': 'change-up', '▼': 'change-down' } as const

// A ▲ or ▼, drawn as a triangle of one shape and size in every font, in the colour of what holds it. Seen only: whatever
// holds it says its words.
export function ChangeGlyph({ glyph }: { glyph: '▲' | '▼' }): React.JSX.Element {
  return (
    <span className="change-mark-glyph" data-glyph={glyph === '▲' ? 'up' : 'down'}>
      {glyph}
    </span>
  )
}

const Coloured = ({ glyph }: { glyph: '▲' | '▼' }) => (
  <span className={COLOUR[glyph]}>
    <ChangeGlyph glyph={glyph} />
  </span>
)

// A line of prose that names the marks, the caption's key and the method note (Releases task 10): each ▲ and ▼ in it in the
// colour of the marks it explains; the words around them, and the text as read, unchanged.
export function withGlyphs(text: string): React.ReactNode {
  const parts = text.split(/([▲▼])/)
  if (parts.length === 1) return text
  return parts.map((p, i) => (p === '▲' || p === '▼' ? <Coloured key={i} glyph={p} /> : p))
}

export function ChangeMark({ multiple, colour = 'whole', className }: ChangeMarkProps): React.JSX.Element {
  const { glyph } = multiple
  return (
    <span className={className ? `change-mark ${className}` : 'change-mark'} data-change={multiple.change}>
      <span aria-hidden="true" className={glyph && colour === 'whole' ? COLOUR[glyph] : undefined}>
        {glyph && (colour === 'whole' ? <ChangeGlyph glyph={glyph} /> : <Coloured glyph={glyph} />)}
        {glyph && '\u00A0'}
        {multiple.text}
      </span>
      <span className="hidden-text">{multiple.said}</span>
    </span>
  )
}

// How many got better, or worse, in the counts row: in its colour, and a zero muted, triangle too (D137).
export function ChangeCount({ glyph, n }: { glyph: '▲' | '▼'; n: number }): React.JSX.Element {
  return (
    <span className={n ? COLOUR[glyph] : 'change-grid-zero'}>
      <ChangeGlyph glyph={glyph} />
      {`\u00A0${n}`}
    </span>
  )
}
