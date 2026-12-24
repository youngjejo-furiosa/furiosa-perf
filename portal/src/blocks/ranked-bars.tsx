// RNGD vs GPU's ranked bars (D95; designer, 10 Dec: option A, the roomier rows, the multiple dimmed below 1×; slice 5
// task 7): a kit Table at its default size, one row per model, best multiple first.
//   - Model: the row's header (scope="row"), in the shared row title, 16 px medium (F19), its notes on a line of their
//     own under it in the subtle colour (D97; F28: no leading dot, ", " between two).
//   - Multiple: two decimals with its bound's mark, in the shared row figure, 16 px mono (F29), in the text colour from
//     1×, muted below (no red); a dash where there is none (D100 (9)).
//   - The bars: two per row, RNGD's over the GPU's, the lengths given (rank.ts, over every row ranked). They
//     only draw what the text says, so they are hidden from assistive technology.
//   - The values: a column of their own at the bars' right, so every row's track is one length and the GPU bars line
//     up; RNGD's over the GPU's, as the bars.
//   - The key (RNGD, then the GPU compared) heads the bars and the values together.
// For a screen reader (Codex #22): the marks are said in words ("at least 2.98×"), and each value with its side and
// count ("RNGD ×4: at least 1,912"), since both values share a cell under a key of colours. What is seen is hidden from
// it, and what is said is not seen; the words come from rankedBarRows (domain/summary/page.ts).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@furiosa-ai/ui-kit/components'
import { Fragment } from 'react'
import type { RankedBarRow } from '../domain/summary/page'
import './hidden-text.css'
import './ranked-bars.css'
import './row-title.css'
import './row-figure.css'
import './table-flush.css'

export interface RankedBarsProps {
  rows: readonly RankedBarRow[]
  // The table's name (the panel's title), and its scroll box's while it is wider than the panel (a tab stop then).
  label: string
  scrollLabel: string
  // The key: RNGD's platform, then the GPU compared.
  keyLabels: readonly [string, string]
  // How many characters the longest layout of the site's index has: the values' column has room for it after a count,
  // whatever is drawn. None where every run is of the default.
  layoutRoom?: number
}

export function RankedBars({ rows, label, scrollLabel, keyLabels, layoutRoom = 0 }: RankedBarsProps): React.JSX.Element {
  return (
    <Table aria-label={label} className="ranked-bars" scrollLabel={scrollLabel} style={layoutRoom ? ({ '--ranked-bars-layout': layoutRoom + 1 } as React.CSSProperties) : undefined}>
      {/* The columns' widths are the page's, not the rows': a search or a metric changes the rows and moves no column. */}
      <colgroup>
        <col className="ranked-bars-col-model" />
        <col className="ranked-bars-col-multiple" />
        <col />
        <col className="ranked-bars-col-values" />
      </colgroup>
      <TableHeader>
        <TableRow>
          <TableHead className="table-flush">Model</TableHead>
          <TableHead>Multiple</TableHead>
          <TableHead colSpan={2}>
            {/* ui-kit-gap: a key for bars drawn outside a kit chart (K14); the charts draw their own. */}
            <span className="ranked-bars-key">
              <span className="ranked-bars-key-item">
                <span aria-hidden="true" className="ranked-bars-swatch ranked-bars-swatch-rngd" />
                {keyLabels[0]}
              </span>{' '}
              <span className="ranked-bars-key-item">
                <span aria-hidden="true" className="ranked-bars-swatch ranked-bars-swatch-gpu" />
                {keyLabels[1]}
              </span>
            </span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.model}>
            {/* tabIndex -1 and data-shown-row: Down in the model search sends focus to the first row (focusList). */}
            {/* row-title: the model name is the row's main information, 16 px medium (F19); its notes keep their own type. */}
            {/* F28: the notes on a line of their own under the name, with a comma between two, inside the
                wrapper (Codex #2). The space keeps the name and the
                first note apart for a screen reader. */}
            <TableHead className="table-flush row-title" scope="row" tabIndex={-1} data-shown-row={r.model}>
              {r.model}
              {r.notes.length > 0 && (
                <>
                  {' '}
                  <span className="ranked-bars-notes">
                    {r.notes.map((n, i) => (
                      <Fragment key={i}>
                        {i > 0 && ', '}
                        <span className="ranked-bars-note">{n}</span>
                      </Fragment>
                    ))}
                  </span>
                </>
              )}
            </TableHead>
            <TableCell className="ranked-bars-multiple-cell">
              <span aria-hidden="true" className={r.dimmed ? 'ranked-bars-multiple row-figure ranked-bars-multiple-dimmed' : 'ranked-bars-multiple row-figure'}>
                {r.multiple.shown}
              </span>
              <span className="ranked-bars-said hidden-text">{r.multiple.said}</span>
            </TableCell>
            <TableCell className="ranked-bars-bars-cell">
              {/* ui-kit-gap: paired bars in a table cell, scaled to the row's multiple (K14): the kit has BarChart for a
                  whole chart and Sparkline for a trend, nothing for one row's pair. */}
              <div aria-hidden="true" className="ranked-bars-track">
                <div className="ranked-bars-bar ranked-bars-bar-rngd" style={{ inlineSize: `${r.bars.rngd}%` }} />
                <div className="ranked-bars-bar ranked-bars-bar-gpu" style={{ inlineSize: `${r.bars.gpu}%` }} />
              </div>
            </TableCell>
            <TableCell className="ranked-bars-values-cell">
              <div className="ranked-bars-values">
                {r.values.map((v, i) => (
                  <Fragment key={i}>
                    {/* A space between the two values' words, so they are not read as one. */}
                    {i > 0 && ' '}
                    <span aria-hidden="true" className={i === 0 ? 'ranked-bars-value' : 'ranked-bars-value ranked-bars-value-gpu'}>
                      {v.shown}
                    </span>
                    <span className="ranked-bars-said hidden-text">{v.said}</span>
                  </Fragment>
                ))}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
