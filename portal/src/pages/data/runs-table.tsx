// The Data page's runs table (slice 7 task 6; D116, D117), since feedback round 1 task 10 the body of the Run tab of
// "Download by" (F20; DownloadPanel), where it was a raised panel titled "Runs": the kit Table drawing the rows as given
// (no paging, as built), then the old caption under it, word for word. The table keeps
// the name "Runs".
//
// Named twice (the plan's Codex review, #16): the table itself (aria-label), and its box while it scrolls sideways
// (scrollLabel: the kit makes the box a named tab stop only then). The Model cell is each row's header, scope="row"
// written out. "Details" goes to the run's page at the address the page gives (hrefFor carries kw_*); "JSON" saves the
// run's file. Both keep their words; each is named for its run as well, since two runs of one model read alike.
//
// Feedback round 1 task 11 (F22; Q11; the round plan's Codex review, #20): the heads sort. Kind, Task, Model, Hardware,
// Backend, Measured, Points, Failed and Variant each hold a button (SortHead) with the head's own words; Server flags and
// the links' head do not. A press asks the page for the next order (nextRunSort: A to Z or largest first, then the
// reverse, then the default). The sorted head alone says `aria-sort` and is marked `data-sort`, and shows its direction
// in place with an arrow; at the default no head does. The button stays in the document across a sort, so focus stays on
// it. The rows come sorted (sortRows); this draws them as given.
//
// Pure drawing: every word comes from domain/data (runRows, DATA_WORDS).
import { ArrowDown } from '@phosphor-icons/react/dist/ssr/ArrowDown'
import { ArrowsDownUp } from '@phosphor-icons/react/dist/ssr/ArrowsDownUp'
import { ArrowUp } from '@phosphor-icons/react/dist/ssr/ArrowUp'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@furiosa-ai/ui-kit/components'
import type { ReactNode } from 'react'
import { RunLink } from '../../blocks/run-link'
import { DATA_WORDS, runLinkName, type RunRow } from '../../domain/data/page'
import { ariaSort, type RunColumn, type RunSort } from '../../domain/data/sort'
import { PanelCaption } from '../../shell'
import '../../blocks/table-flush.css'

export interface RunsTableProps {
  rows: readonly RunRow[]
  // The run's page (hrefFor('run', { id }), D117).
  runHref(id: string): string
  // The order the rows are in (none: the default), and a press on a head.
  sort?: RunSort
  onSort?(column: RunColumn): void
}

// The column each head sorts, by place; Server flags (8) and the links (10) sort nothing.
const SORTS: readonly (RunColumn | undefined)[] = ['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', undefined, 'variant', undefined]
const NOTHING = () => {}

// ui-kit-gap: a sortable table head (kit ask K66). The kit's TableHead has no sort control; this is a plain button
// holding the head's words and its direction mark, styled from tokens (data-page.css). The mark is decoration: the
// direction is said by the head's aria-sort. In a right-aligned (figure) head the mark goes before the words, so the
// words keep their edge over the figures.
function SortHead({ column, sort, onSort, end, children }: { column: RunColumn; sort: RunSort; onSort(c: RunColumn): void; end: boolean; children: ReactNode }): React.JSX.Element {
  const dir = ariaSort(sort, column)
  const mark = (
    <span className="runs-sort-mark" data-sort-mark={dir ?? 'none'} aria-hidden="true">
      {dir === 'descending' ? <ArrowDown size={16} weight="light" /> : dir === 'ascending' ? <ArrowUp size={16} weight="light" /> : <ArrowsDownUp size={16} weight="light" />}
    </span>
  )
  return (
    <button type="button" className="runs-sort" data-sort-column={column} onClick={() => onSort(column)}>
      {end && mark}
      {children}
      {!end && mark}
    </button>
  )
}

// The columns Points and Failed are figures, right-aligned (data.js:69, class "num").
const NUMBER_HEADS: ReadonlySet<number> = new Set([6, 7])

export function RunsTable({ rows, runHref, sort, onSort = NOTHING }: RunsTableProps): React.JSX.Element {
  const heads = DATA_WORDS.heads
  return (
    <>
      <Table className="runs-table" aria-label={DATA_WORDS.runs} scrollLabel={DATA_WORDS.runs} data-data-runs="">
        <TableHeader>
          <TableRow>
            {heads.map((h, i) => {
              const column = SORTS[i]
              const dir = column === undefined ? undefined : ariaSort(sort, column)
              return (
                <TableHead key={i} className={NUMBER_HEADS.has(i) ? 'runs-num' : i === 0 ? 'table-flush' : undefined} aria-sort={dir} data-sort={dir}>
                  {column === undefined ? (
                    h
                  ) : (
                    <SortHead column={column} sort={sort} onSort={onSort} end={NUMBER_HEADS.has(i)}>
                      {h}
                    </SortHead>
                  )}
                </TableHead>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={heads.length} className="table-flush runs-muted" data-data-no-rows="">
                {DATA_WORDS.noRows}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.id} data-run-id={r.id}>
                <TableCell className="table-flush">{r.kind}</TableCell>
                <TableCell>{r.task}</TableCell>
                <TableHead scope="row">{r.model}</TableHead>
                {/* The shared name holds spaces ("RTX PRO 6000 ×4"), where the raw one held none: kept on one line. */}
                <TableCell className="runs-nowrap">{r.hardware}</TableCell>
                <TableCell>{r.backend}</TableCell>
                <TableCell className="runs-nowrap">{r.measured}</TableCell>
                <TableCell className="runs-num">{r.points}</TableCell>
                {/* D114: the text colour above 0, dimmed at 0, never the warning colour. */}
                <TableCell className={r.failedAbove0 ? 'runs-num' : 'runs-num runs-dim'}>{r.failed}</TableCell>
                <TableCell className="runs-muted">{r.flags}</TableCell>
                <TableCell>{r.variant}</TableCell>
                <TableCell className="runs-nowrap">
                  <span className="runs-links">
                    <RunLink href={runHref(r.id)} aria-label={runLinkName(DATA_WORDS.links.details, r.id)}>
                      {DATA_WORDS.links.details}
                    </RunLink>{' '}
                    <RunLink href={r.json} download aria-label={runLinkName(DATA_WORDS.links.json, r.id)}>
                      {DATA_WORDS.links.json}
                    </RunLink>
                  </span>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <PanelCaption data-data-caption="">{DATA_WORDS.caption}</PanelCaption>
    </>
  )
}
