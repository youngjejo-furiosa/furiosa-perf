// Releases' arrows view (slice 6 D141; Releases task 8): a kit Table at its default size with a portal-drawn track
// cell, as RNGD vs GPU's ranked bars are (K14). Columns: Model, RNGD, the track, Total.
//   - The rows are the grid's (model, count, words, Total) joined by key to the arrows' places (arrowPairs; plan review
//     Codex #14). The row header, the count and Total are the table's own parts (change-grid.tsx), so Down in the
//     model search lands on a row header here too (data-shown-row, tabIndex -1).
//   - The track draws the places arrowRows gives, as shares of its width (0 to 100), on one shared log axis: the light
//     strip from 0.98× to 1.02× behind every row, a dot at 1×, a shaft to the head at Total, an arrowhead there pointing
//     the way Total moved (none at exactly 1×: equal endpoints), and a short tick per release between, which may sit off
//     the shaft. Its marks take Total's class: the text colour past the band, muted inside it; no red (D141).
//   - The axis labels sit in the track's column head, each at its place; 1× is always labelled.
//   - For assistive technology the track is hidden and each row's releases are said as text ("Each release over 4.0:
//     5.0b0 is 1.53×, …", ArrowRow.said; Codex #18), through the shared hidden-text class. For a sighted reader the kit
//     Tooltip on the track shows the same words on hover; no new tab stop (plan Q2, decided 21 Dec).
// Every word, number and place comes from the domain (grid.ts, arrows.ts); this block works nothing out.
// ui-kit-gap: an arrow or range row with ticks and a band on a shared axis (kit ask K61): the kit has no arrow or range
// chart, so the track is an inline SVG in a table cell.
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tooltip } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { arrowPairs, type ArrowRow, type Arrows } from '../domain/releases/arrows'
import type { ReleaseGrid } from '../domain/releases/grid'
import { CountCell, CountHead, ModelHead, RowHead, TotalCell, TotalHead } from './change-grid'
import './arrow-rows.css'
import './hidden-text.css'

// The track's column head, for assistive technology (its labels are only seen).
export const AXIS_HEAD = 'Each release over the first'
// The arrowhead, 8 px long and 10 px across, its tip on the head's place: pointing right (Total above 1×) or left.
export const ARROW_HEAD = { right: '-8,-5 0,0 -8,5', left: '8,-5 0,0 8,5' } as const
// The head's length: the shaft stops at its base, so the tip is the head's alone.
const HEAD_LENGTH = '8px'

export interface ArrowRowsProps {
  grid: Pick<ReleaseGrid, 'rows' | 'order' | 'span'>
  arrows: Arrows
  // The table's name (the panel's title), and its scroll box's while it is wider than the panel (a tab stop then).
  label: string
  scrollLabel: string
}

const pct = (x: number) => `${x}%`

// The shaft, from the dot to the head's base: a rect whose place and length are CSS geometry (SVG 2), so the head's
// length can be taken off a share of the track. Under 8 px between the dot and the head, no shaft is left to draw.
function shaftStyle(a: ArrowRow): React.CSSProperties {
  const along: Record<string, string> =
    a.direction === 'right'
      ? { x: pct(a.one), width: `calc(${pct(a.head - a.one)} - ${HEAD_LENGTH})` }
      : { x: `calc(${pct(a.head)} + ${HEAD_LENGTH})`, width: `calc(${pct(a.one - a.head)} - ${HEAD_LENGTH})` }
  // 2 px thick, on the track's middle.
  return { ...along, y: 'calc(50% - 1px)', height: '2px' } as React.CSSProperties
}

function Track({ arrow, band }: { arrow: ArrowRow; band: Arrows['axis']['band'] }): React.JSX.Element {
  return (
    <span className="arrow-rows-inset">
      <svg className="arrow-rows-track" data-change={arrow.change} focusable="false">
        <rect className="arrow-rows-strip" x={pct(band.from)} y="0" width={pct(band.to - band.from)} height="100%" />
        {arrow.direction !== 'none' && <rect className="arrow-rows-shaft" style={shaftStyle(arrow)} />}
        {arrow.ticks.map((t) => (
          <line key={t.version} className="arrow-rows-tick" data-release={t.version} x1={pct(t.at)} x2={pct(t.at)} y1="25%" y2="75%" />
        ))}
        <circle className="arrow-rows-dot" cx={pct(arrow.one)} cy="50%" r="4" />
        {arrow.direction !== 'none' && (
          <svg className="arrow-rows-head" x={pct(arrow.head)} y="50%" overflow="visible">
            <polygon points={ARROW_HEAD[arrow.direction]} />
          </svg>
        )}
      </svg>
    </span>
  )
}

export function ArrowRows({ grid, arrows, label, scrollLabel }: ArrowRowsProps): React.JSX.Element {
  const orderId = `${useId()}-order`
  const pairs = arrowPairs(grid.rows, arrows.rows)
  return (
    <div className="arrow-rows-box">
      <Table aria-label={label} aria-describedby={orderId} className="arrow-rows" scrollLabel={scrollLabel}>
        <TableHeader>
          <TableRow>
            <ModelHead />
            <CountHead unsaid />
            <TableHead className="arrow-rows-axis-head">
              <span className="arrow-rows-inset" aria-hidden="true">
                <span className="arrow-rows-axis">
                  {arrows.axis.ticks.map((t) => (
                    <span key={t.label} className="arrow-rows-label" style={{ insetInlineStart: pct(t.at) }}>
                      {t.label}
                    </span>
                  ))}
                </span>
              </span>
              <span className="hidden-text">{AXIS_HEAD}</span>
            </TableHead>
            <TotalHead sorted={grid.order.column === 'total'} span={grid.span} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {pairs.map(({ row, arrow }) => (
            <TableRow key={row.key} data-row={row.key}>
              <RowHead row={row} />
              <CountCell count={row.count} unsaid />
              <TableCell className="arrow-rows-track-cell">
                {/* The kit Tooltip shows the row's releases on hover; the track and the Tooltip are hidden from assistive
                    technology, which reads the same words in the hidden text after them. */}
                <Tooltip label={arrow.said} aria-hidden="true" className="arrow-rows-tip">
                  <Track arrow={arrow} band={arrows.axis.band} />
                </Tooltip>
                <span className="hidden-text">{arrow.said}</span>
              </TableCell>
              <TotalCell total={row.total} span={grid.span} />
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <span className="hidden-text" id={orderId}>
        {grid.order.words}
      </span>
    </div>
  )
}
