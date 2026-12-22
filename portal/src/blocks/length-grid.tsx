// Embedding and Rerank's grid (slice 8 task 4, D159): a kit Table, one row for each input length and one column for each
// concurrency, every column one width. The chart's length is the kit's selected row. A cell holds its value, then "19.8
// RPS" where load was missed, "↓4915 tok" where the server cut the text, and its multiple; a failed one says so and why;
// a point the run lacks is a dash. A row that failed whole says so once, across the row.
// - Each measured cell is a tab stop with a kit Tooltip (CellTipTable) on hover and on focus. The Tooltip's own box is the
//   whole cell, so its bubble opens clear of the cell and never covers it.
// - Its name is the cell in words, its description the tooltip's; the kit describes the box around the cell, which takes no
//   focus, so the cell names the description itself (as Batches' Copy all metrics does).
// Every word and number comes from the caller (domain/pooling/grid.ts).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tooltip } from '@furiosa-ai/ui-kit/components'
import { useId, type CSSProperties } from 'react'
import { CellTipTable, type CellTipFacts } from './cell-tip'
import './length-grid.css'

interface Marks {
  truncated?: { text: string }
  missed?: { text: string }
}
export type LengthGridCell = { conc: number } & (
  | { kind: 'none' }
  | ({ kind: 'failed'; reason: string | undefined; said: string } & Marks)
  | ({ kind: 'value'; text: string; multiple?: { text: string; below: boolean }; said: string } & Marks)
)
export interface LengthGridProps {
  grid: {
    heads: readonly string[]
    rows: readonly { len: number; label: string; selected: boolean; cells: readonly LengthGridCell[]; failedWhole?: string }[]
  }
  tipOf(len: number, conc: number): CellTipFacts | undefined
  // The table's name, and its scroll box's while it is wider than the card (a tab stop then).
  label: string
  scrollLabel: string
}

// A cell with its value alone, or its dash.
const oneLine = (c: LengthGridCell) => c.kind === 'none' || !(c.missed || c.truncated || (c.kind === 'value' ? c.multiple : c.reason))

export function LengthGrid({ grid, tipOf, label, scrollLabel }: LengthGridProps): React.JSX.Element {
  // The table's least width follows from its number of columns (length-grid.css).
  const columns = { '--length-grid-columns': grid.heads.length } as CSSProperties
  return (
    <Table aria-label={label} className="length-grid" scrollLabel={scrollLabel} style={columns}>
      <TableHeader>
        <TableRow>
          <TableHead className="length-grid-length">ISL</TableHead>
          {/* ui-kit-gap: a Table head that keeps its case (kit ask K63): "b1", not "B1". */}
          {grid.heads.map((h) => (
            <TableHead className="length-grid-head" key={h}>
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {grid.rows.map((r) => (
          <TableRow className="length-grid-row" data-len={r.len} data-one-line={r.failedWhole !== undefined || r.cells.every(oneLine) ? '' : undefined} key={r.len} selected={r.selected}>
            <TableHead className="length-grid-length" scope="row">
              {r.label}
            </TableHead>
            {r.failedWhole !== undefined ? (
              <TableCell className="length-grid-whole" colSpan={grid.heads.length} data-failed-whole="">
                {r.failedWhole}
              </TableCell>
            ) : (
              r.cells.map((c) => <Cell cell={c} key={c.conc} tip={c.kind === 'none' ? undefined : tipOf(r.len, c.conc)} />)
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Cell({ cell: c, tip }: { cell: LengthGridCell; tip: CellTipFacts | undefined }): React.JSX.Element {
  const id = useId()
  if (c.kind === 'none') {
    return (
      <TableCell className="length-grid-cell length-grid-none" data-cell="none" data-conc={c.conc}>
        —
      </TableCell>
    )
  }
  const face = (
    <span aria-describedby={tip && id} aria-label={c.said} className="length-grid-face" role="group" tabIndex={0}>
      <span aria-hidden="true" className="length-grid-lines">
        {c.kind === 'value' ? (
          <span data-line="value">{c.text}</span>
        ) : (
          <>
            <span data-line="failed">failed</span>
            {c.reason !== undefined && (
              <span className="length-grid-mark length-grid-reason" data-line="reason">
                {c.reason}
              </span>
            )}
          </>
        )}
        {c.missed && (
          <span className="length-grid-mark" data-line="missed">
            {c.missed.text}
          </span>
        )}
        {c.truncated && (
          <span className="length-grid-mark" data-line="truncated">
            {c.truncated.text}
          </span>
        )}
        {c.kind === 'value' && c.multiple && (
          <span className="length-grid-mark" data-below={c.multiple.below ? '' : undefined} data-line="multiple">
            {c.multiple.text}
          </span>
        )}
      </span>
    </span>
  )
  return (
    <TableCell className="length-grid-cell" data-cell={c.kind} data-conc={c.conc} data-missed={c.missed && ''} data-truncated={c.truncated && ''}>
      {tip ? (
        <Tooltip className="length-grid-tip" label={<CellTipTable id={id} tip={tip} />}>
          {face}
        </Tooltip>
      ) : (
        face
      )}
    </TableCell>
  )
}
