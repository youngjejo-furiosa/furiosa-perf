// Releases' table (slice 6 D135-D139; layout plan task 6, Table A of 24 Dec): a kit Table named by the panel's title and
// described by the order's words (grid.order.words), its own named scroll box when it is wider than the panel.
//   - What leads is the change: in a cell the multiple over the previous release with a result, triangle and figure in its
//     colour (ChangeMark, K60), and the release's value small and muted under it, with its "≥". A row's first release has
//     nothing to compare with, so its value stands alone, muted. "—" where the row lacks the release.
//   - Heads: Model, RNGD (the count), one per release, Total. A release's head is its version with its month under it, in
//     their own case (K63); its accessible name is the full release name. Total's head says the range every row has but
//     those that write their own. Only Total is ever marked sorted, and only under the Total sort (D138, the 15 Dec call).
//   - The flags the releases turned on are one line at the table's top right, before the table for a screen reader.
//   - The counts row (D137), the first body row: "▲ 3 ▼ 1" under each release, both always written, a zero muted; "—"
//     where nothing was compared, empty for the first release. Its label is said and not seen. Each count is a tab stop
//     whose tooltip has the rows listed and every row.
//   - A row: the Model cell is its header, in the shared row title (F19), flush with the panel title (K52), its name said
//     with its count ("Qwen, RNGD ×4") and focusable from the model search (data-shown-row, tabIndex -1). A long name goes
//     on under itself, so none is cut. Then the count, the releases and Total, whose triangle alone is coloured.
//   - The count is drawn once, in its column or, on a page too narrow to keep that in place, under the model's name (the
//     user, 24 Dec), and said once, in the row's header: the column is hidden from a screen reader.
//   - Model, RNGD and Total stay while the releases scroll between them, on a narrow page Model and Total, on the narrowest
//     phones Model alone (fixed-columns.ts, K62). ‹ and › step by a release,
//     for the pointer; the scroll box itself takes the keys.
// Every word and number comes from the grid (domain/releases/grid.ts); this block works nothing out but the widths.
import { Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tooltip } from '@furiosa-ai/ui-kit/components'
import { CaretLeft } from '@phosphor-icons/react/dist/ssr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/ssr/CaretRight'
import { Fragment, useId, useRef, type RefObject } from 'react'
import { countLabel } from '../domain/layout'
import type { ReleaseCell, ReleaseCount, ReleaseGrid, ReleaseRow, ReleaseTotal } from '../domain/releases/grid'
import { ChangeCount, ChangeMark } from './change-mark'
import { stepReleases, useFixedColumns, type TablePlace } from './fixed-columns'
import './change-grid.css'
import './hidden-text.css'
import './row-title.css'
import './table-flush.css'

// The counts row's label, for a screen reader; what is seen there is named by its tooltips.
export const COUNTS_SAID = 'Rows better and worse than the previous release with a result for the model'

// The parts the arrows view draws as the table does (Releases task 8, D141): the Model and RNGD heads, Total's head, a
// row's header, its count and its Total. One home each, so both views name and draw a row alike.
export function ModelHead(): React.JSX.Element {
  return (
    <TableHead className="table-flush change-grid-head change-grid-model" data-column="model">
      Model
    </TableHead>
  )
}
// `unsaid`: hidden from a screen reader, where the row's header alone says the count.
export function CountHead({ unsaid }: { unsaid?: boolean }): React.JSX.Element {
  return (
    <TableHead className="change-grid-head change-grid-count" data-column="count" aria-hidden={unsaid}>
      RNGD
    </TableHead>
  )
}
// Only Total is ever marked sorted, and only under the Total sort (the arrows are always ordered by it).
export function TotalHead({ sorted, span }: { sorted: boolean; span: string }): React.JSX.Element {
  return (
    <TableHead className="change-grid-head change-grid-total" data-column="total" aria-sort={sorted ? 'descending' : undefined}>
      {/* On the versions' own line, so the two lines of every head are level. */}
      <span className="change-grid-line change-grid-version">
        <span className="change-grid-label">Total</span>
      </span>{' '}
      <span className="change-grid-line change-grid-sub">{span}</span>
    </TableHead>
  )
}
// The row's header: the model, said with its count ("Qwen, RNGD ×4"), in the shared row title, flush with the panel
// title; tabIndex -1 and data-shown-row: Down in the model search sends focus to the first row (focusList).
// `under`: the count under the name, drawn where the page is narrow (change-grid.css); a layout after it stays whole.
export function RowHead({ row, under }: { row: Pick<ReleaseRow, 'key' | 'model' | 'said' | 'n' | 'layout'>; under?: boolean }): React.JSX.Element {
  return (
    <TableHead scope="row" className="table-flush row-title change-grid-model" tabIndex={-1} data-shown-row={row.key}>
      <span aria-hidden="true">{row.model}</span>
      {under && (
        <span aria-hidden="true" className="change-grid-under">
          {countLabel(row.n)}
          {row.layout && (
            <>
              {' '}
              <span className="change-grid-layout">{row.layout}</span>
            </>
          )}
        </span>
      )}
      <span className="hidden-text">{row.said}</span>
    </TableHead>
  )
}
export function CountCell({ count, unsaid }: { count: string; unsaid?: boolean }): React.JSX.Element {
  return (
    <TableCell className="change-grid-count" aria-hidden={unsaid}>
      {count}
    </TableCell>
  )
}
// Total, and its own range where it isn't the head's, at every width: without it a row would claim a range it doesn't have.
export function TotalCell({ total, span }: { total: ReleaseTotal; span: string }): React.JSX.Element {
  return (
    <TableCell className="change-grid-total">
      <span className="change-grid-line" data-total="">
        <ChangeMark multiple={total} colour="triangle" className="change-grid-lead" />
      </span>
      {total.span !== span && <span className="change-grid-line change-grid-sub">{total.span}</span>}
    </TableCell>
  )
}

function Cell({ cell }: { cell: ReleaseCell }): React.JSX.Element {
  if (!cell.step) {
    return (
      <span className="change-grid-first">
        <span aria-hidden="true">{cell.text}</span>
        <span className="hidden-text">{cell.said}, first release with a result</span>
      </span>
    )
  }
  return (
    <>
      <span className="change-grid-line" data-step={cell.step.previous}>
        <ChangeMark multiple={cell.step} className="change-grid-lead" />
      </span>{' '}
      <span className="change-grid-line change-grid-value">
        <span aria-hidden="true">{cell.text}</span>
        <span className="hidden-text">{cell.said}</span>
      </span>
    </>
  )
}

function Counts({ count, first }: { count: ReleaseCount | undefined; first: boolean }): React.JSX.Element | null {
  if (!count || first) return null
  const figures = count.compared ? (
    <>
      <ChangeCount glyph="▲" n={count.up} /> <ChangeCount glyph="▼" n={count.down} />
    </>
  ) : (
    '—'
  )
  if (!count.tip) {
    return (
      <>
        <span aria-hidden="true">{figures}</span>
        <span className="hidden-text">{count.said}</span>
      </>
    )
  }
  return (
    <Tooltip label={count.tip} side="bottom" className="change-grid-tip">
      <span role="img" tabIndex={0} aria-label={count.said} className="change-grid-counts">
        {figures}
      </span>
    </Tooltip>
  )
}

function Flags({ flags }: Pick<ReleaseGrid, 'flags'>): React.JSX.Element {
  return (
    <p className="change-grid-flags" data-flags="">
      Flags turned on:{' '}
      {flags.map((f, i) => (
        <Fragment key={f.flag}>
          {i > 0 && ', '}
          <span className="change-grid-flag">{f.flag}</span>
          {` in\u00A0${f.releases}`}
        </Fragment>
      ))}
    </p>
  )
}

// The widest thing each fixed column and a release can hold, unseen and taking no room (fixed-columns.ts): every name and
// count the index has, the longest figures of every ranked row, listed or not, and a range between any two releases.
function Copies({ grid, room }: Pick<ChangeGridProps, 'grid' | 'room'>): React.JSX.Element {
  const names = [...new Set([...room.models, ...grid.ranked.map((r) => r.model)])]
  const counts = [...new Set([...room.counts, ...grid.ranked.map((r) => r.count)])]
  const cells = grid.ranked.flatMap((r) => [...r.cells.values()])
  // Figures are in mono, so the longest is the widest. A Total has room for "10.00×" whatever the metric.
  const longest = (xs: readonly string[]) => xs.reduce((a, b) => (b.length > a.length ? b : a), '')
  const mark = (text: string) => <ChangeMark multiple={{ change: 'up', glyph: '▲', text, said: '' }} className="change-grid-lead" />
  return (
    <div className="change-grid-copies" aria-hidden="true">
      <span data-copy="model" className="row-title">
        {names.map((x) => (
          <span key={x}>{x} </span>
        ))}
      </span>
      <span data-copy="count">
        <span className="change-grid-label">RNGD</span> {counts.map((x) => <span key={x}>{x} </span>)}
      </span>
      <span data-copy="release">
        {grid.heads.map((h) => (
          <Fragment key={h.version}>
            <span className="change-grid-version">{h.short}</span>
            <span className="change-grid-sub">{h.when}</span>
          </Fragment>
        ))}
        <span>{mark(longest(cells.flatMap((c) => (c.step ? [c.step.text] : []))))}</span>
        <span className="change-grid-value">{longest(cells.flatMap((c) => (c.step ? [c.text] : [])))}</span>
        <span className="change-grid-first">{longest(cells.flatMap((c) => (c.step ? [] : [c.text])))}</span>
        <span className="change-grid-counts">{longest(grid.counts.map((c) => `▲ ${c.all.up} ▼ ${c.all.down}`))}</span>
      </span>
      <span data-copy="total">
        <span>{mark(longest(['10.00×', ...grid.ranked.map((r) => r.total.text)]))}</span>
        {grid.heads.map((h) => (
          <span key={h.version} className="change-grid-sub">{`${h.short} to ${h.short}`}</span>
        ))}
      </span>
    </div>
  )
}

export interface ChangeGridProps {
  grid: Pick<ReleaseGrid, 'heads' | 'rows' | 'ranked' | 'counts' | 'order' | 'span' | 'flags'>
  // Every model and count, layouts included, the site's index has, for the columns' widths.
  room: { models: readonly string[]; counts: readonly string[] }
  // Where the reader left the releases, held by the page while the table is away; the right end where it isn't given.
  place?: RefObject<TablePlace>
  // The table's name (the panel's title), and its scroll box's while it is wider than the panel (a tab stop then).
  label: string
  scrollLabel: string
}

export function ChangeGrid({ grid, room, place, label, scrollLabel }: ChangeGridProps): React.JSX.Element {
  const orderId = `${useId()}-order`
  const box = useRef<HTMLDivElement>(null)
  const here = useRef<TablePlace>({ on: undefined })
  useFixedColumns(box, place ?? here, grid.heads.map((h) => h.version))
  // A press on a button keeps the focus where it was: at the end of its way the button goes.
  const step = (by: 1 | -1) => ({
    variant: 'outline' as const,
    size: 'icon-xs' as const,
    'aria-hidden': true,
    tabIndex: -1,
    onPointerDown: (e: React.PointerEvent) => e.preventDefault(),
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => stepReleases(box.current, by),
  })
  return (
    <div className="change-grid-place">
      {grid.flags.length > 0 && <Flags flags={grid.flags} />}
      <div className="change-grid-box" ref={box}>
        <Copies grid={grid} room={room} />
        <Table aria-label={label} aria-describedby={orderId} className="change-grid" scrollLabel={scrollLabel}>
          <TableHeader>
            <TableRow>
              <ModelHead />
              <CountHead unsaid />
              {grid.heads.map((h) => (
                // ui-kit-gap: a Table head that keeps its case (kit ask K63): the release's name and month.
                <TableHead key={h.version} className="change-grid-head change-grid-release" data-column="release" data-release={h.version}>
                  <span aria-hidden="true">
                    <span className="change-grid-line change-grid-version">{h.short}</span> <span className="change-grid-line change-grid-sub">{h.when}</span>
                  </span>
                  <span className="hidden-text">{h.version}</span>
                </TableHead>
              ))}
              <TotalHead sorted={grid.order.column === 'total'} span={grid.span} />
            </TableRow>
          </TableHeader>
          <TableBody>
            {/* ui-kit-gap: a summary row set apart at the top of a Table's body (kit ask candidate K84): the kit's rows
                all read as data; this one holds the counts of each release's ▲ and ▼. */}
            <TableRow data-counts-row="" className="change-grid-counts-row">
              <TableHead scope="row" className="table-flush change-grid-model">
                <span className="hidden-text">{COUNTS_SAID}</span>
              </TableHead>
              <TableCell className="change-grid-count" aria-hidden />
              {grid.heads.map((h, i) => {
                const c = grid.counts[i]
                return (
                  <TableCell key={h.version} className={c?.compared ? 'change-grid-cell' : 'change-grid-cell change-grid-missing'} data-counts={c?.compared ? `${c.up} ${c.down}` : ''}>
                    <Counts count={c} first={i === 0} />
                  </TableCell>
                )
              })}
              <TableCell className="change-grid-total" />
            </TableRow>
            {grid.rows.map((r) => (
              <TableRow key={r.key} data-row={r.key}>
                <RowHead row={r} under />
                <CountCell count={r.count} unsaid />
                {grid.heads.map((h) => {
                  const c = r.cells.get(h.version)
                  return (
                    <TableCell key={h.version} className={c ? 'change-grid-cell' : 'change-grid-cell change-grid-missing'} data-release={h.version}>
                      {c ? <Cell cell={c} /> : '—'}
                    </TableCell>
                  )
                })}
                <TotalCell total={r.total} span={grid.span} />
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <span aria-hidden="true" className="change-grid-fade change-grid-earlier" />
        <span aria-hidden="true" className="change-grid-fade change-grid-later" />
        <Button {...step(-1)} className="change-grid-step change-grid-earlier">
          <CaretLeft size={16} weight="light" />
        </Button>
        <Button {...step(1)} className="change-grid-step change-grid-later">
          <CaretRight size={16} weight="light" />
        </Button>
        <span className="hidden-text" id={orderId}>
          {grid.order.words}
        </span>
      </div>
    </div>
  )
}
