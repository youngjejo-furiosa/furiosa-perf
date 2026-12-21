// Releases' table (slice 6 D135-D139; Releases task 7, step C): a kit Table at its default size, named by the panel's
// title and described by the order's words (grid.order.words), its own named scroll box when it is wider than the panel.
//   - Heads: Model, RNGD (the count), one per release, Total. A release's head is its short name, the month of its
//     earliest run under it and, on a third line, the server flags it turned on, in their own case (K63); its accessible
//     name is the full release name. Only Total is ever marked sorted, and only under the Total sort (D138, the 15 Dec
//     call): no column is marked under Latest release, whose order the description says in words.
//   - The counts row (D137): the first body row, "Models better ▲ / worse ▼ than the previous release" (Releases task
//     9b: the designer read "This release vs last" as a total), "▲ 3 ▼ 1" under each release, both always written, a
//     zero muted, glyph too; empty under a release with no step (the first) and under Total. Said as the count's words.
//     The ▲ and ▼, in the label and the counts, take their status colours as in the steps (ChangeGlyph).
//   - A row: the Model cell is its header, in the shared row title (F19), flush with the panel title (K52), its name
//     said with its count ("Qwen, RNGD ×4") and focusable by the page after "more" (data-shown-row, tabIndex -1). Then
//     the count, then per release the value with its "≥" and under it the step through ChangeMark (K60); a dash where
//     the row lacks the release. A worse step's cell carries data-regression and a 2 px rule at its start edge.
//   - Total: ChangeMark in the shared row figure (F29), the span ("4.0 → 5.0b5") under it. No rule on Total (D136).
// Every word and number comes from the grid (domain/releases/grid.ts); this block works nothing out.
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import type { ReleaseGrid, ReleaseRow, ReleaseTotal } from '../domain/releases/grid'
import { ChangeGlyph, ChangeMark } from './change-mark'
import './change-grid.css'
import './hidden-text.css'
import './row-figure.css'
import './row-title.css'
import './table-flush.css'

// The counts row's label says what it counts, with no tooltip (Releases task 9b; portal-orch's wording, 21 Dec). Its ▲
// and ▼ are coloured as in the cells; a screen reader hears it without them (COUNTS_SAID).
export const COUNTS_HEAD = 'Models better ▲ / worse ▼ than the previous release'
export const COUNTS_SAID = 'Models better or worse than the previous release'

// The parts the arrows view draws as the table does (Releases task 8, D141): the Model and RNGD heads, Total's head, a
// row's header, its count and its Total. One home each, so both views name and draw a row alike.
export function ModelHead(): React.JSX.Element {
  return <TableHead className="table-flush change-grid-model-head">Model</TableHead>
}
export function CountHead(): React.JSX.Element {
  return <TableHead className="change-grid-count">RNGD</TableHead>
}
// Only Total is ever marked sorted, and only under the Total sort (the arrows are always ordered by it).
export function TotalHead({ sorted }: { sorted: boolean }): React.JSX.Element {
  return (
    <TableHead className="change-grid-total" aria-sort={sorted ? 'descending' : undefined}>
      Total
    </TableHead>
  )
}
// The row's header: the model, said with its count ("Qwen, RNGD ×4"), in the shared row title, flush with the panel
// title; tabIndex -1 and data-shown-row: the page sends focus here when a last "more" step shows this row first.
export function RowHead({ row }: { row: Pick<ReleaseRow, 'key' | 'model' | 'said'> }): React.JSX.Element {
  return (
    <TableHead scope="row" className="table-flush row-title change-grid-model" tabIndex={-1} data-shown-row={row.key}>
      <span aria-hidden="true">{row.model}</span>
      <span className="hidden-text">{row.said}</span>
    </TableHead>
  )
}
export function CountCell({ n }: { n: number }): React.JSX.Element {
  return <TableCell className="change-grid-count">{`×${n}`}</TableCell>
}
// Total: ChangeMark in the shared row figure (F29), the span under it. No rule on Total (D136).
export function TotalCell({ total }: { total: ReleaseTotal }): React.JSX.Element {
  return (
    <TableCell className="change-grid-total">
      <span className="change-grid-line" data-total="">
        <ChangeMark multiple={total} className="row-figure" />
      </span>
      <span className="change-grid-line change-grid-sub">{total.span}</span>
    </TableCell>
  )
}

export interface ChangeGridProps {
  grid: Pick<ReleaseGrid, 'heads' | 'rows' | 'counts' | 'order'>
  // The table's name (the panel's title), and its scroll box's while it is wider than the panel (a tab stop then).
  label: string
  scrollLabel: string
}

export function ChangeGrid({ grid, label, scrollLabel }: ChangeGridProps): React.JSX.Element {
  const orderId = `${useId()}-order`
  const sorted = grid.order.column === 'total'
  return (
    <div className="change-grid-box">
      <Table aria-label={label} aria-describedby={orderId} className="change-grid" scrollLabel={scrollLabel}>
        <TableHeader>
          <TableRow>
            <ModelHead />
            <CountHead />
            {grid.heads.map((h) => (
              // ui-kit-gap: a Table head that keeps its case (kit ask K63): the release's name, month and flags.
              <TableHead key={h.version} className="change-grid-release" data-release={h.version}>
                <span aria-hidden="true">
                  <span className="change-grid-line">{h.short}</span>
                  <span className="change-grid-line change-grid-sub">{h.month}</span>
                  {h.added.length > 0 && <span className="change-grid-line change-grid-flags">{h.added.join(' ')}</span>}
                </span>
                <span className="hidden-text">{h.version}</span>
              </TableHead>
            ))}
            <TotalHead sorted={sorted} />
          </TableRow>
        </TableHeader>
        <TableBody>
          {/* ui-kit-gap: a summary row set apart at the top of a Table's body (kit ask candidate K84): the kit's rows
              all read as data; this one holds the counts of each release's ▲ and ▼. */}
          <TableRow data-counts-row="">
            <TableHead scope="row" className="table-flush change-grid-counts-head">
              <span aria-hidden="true">
                {COUNTS_HEAD.split(/([▲▼])/).map((x, i) => (x === '▲' || x === '▼' ? <ChangeGlyph key={i} glyph={x} /> : x))}
              </span>
              <span className="hidden-text">{COUNTS_SAID}</span>
            </TableHead>
            <TableCell className="change-grid-count" />
            {grid.heads.map((h, i) => {
              const c = grid.counts[i]
              const written = !!c && c.compared > 0
              return (
                <TableCell key={h.version} className="change-grid-cell change-grid-counts" data-counts={written ? `${c.up} ${c.down}` : ''}>
                  {written && (
                    <>
                      <span aria-hidden="true">
                        <span className={c.up ? undefined : 'change-grid-zero'}>
                          <ChangeGlyph glyph="▲" />
                          {`\u00A0${c.up}`}
                        </span>{' '}
                        <span className={c.down ? undefined : 'change-grid-zero'}>
                          <ChangeGlyph glyph="▼" />
                          {`\u00A0${c.down}`}
                        </span>
                      </span>
                      <span className="hidden-text">{c.said}</span>
                    </>
                  )}
                </TableCell>
              )
            })}
            <TableCell className="change-grid-total" />
          </TableRow>
          {grid.rows.map((r) => (
            <TableRow key={r.key} data-row={r.key}>
              <RowHead row={r} />
              <CountCell n={r.n} />
              {grid.heads.map((h) => {
                const c = r.cells.get(h.version)
                if (!c) {
                  return (
                    <TableCell key={h.version} className="change-grid-cell change-grid-missing" data-release={h.version}>
                      —
                    </TableCell>
                  )
                }
                return (
                  <TableCell
                    key={h.version}
                    className="change-grid-cell"
                    data-release={h.version}
                    data-regression={c.step?.change === 'down' ? '' : undefined}
                  >
                    <span className="change-grid-line">
                      <span aria-hidden="true">{c.text}</span>
                      <span className="hidden-text">{c.said}</span>
                    </span>
                    {c.step && (
                      <span className="change-grid-line change-grid-step" data-step={c.step.previous}>
                        <ChangeMark multiple={c.step} />
                      </span>
                    )}
                  </TableCell>
                )
              })}
              <TotalCell total={r.total} />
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
