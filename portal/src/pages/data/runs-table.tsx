// The Data page's runs table (slice 7 task 6; D116, D117), since feedback round 1 task 10 the body of the Run tab of
// "Download by" (F20; DownloadPanel), where it was a raised panel titled "Runs": the kit Table drawing the rows as given
// (the old order, no sort control, no paging, as built), then the old caption under it, word for word. The table keeps
// the name "Runs".
//
// Named twice (the plan's Codex review, #16): the table itself (aria-label), and its box while it scrolls sideways
// (scrollLabel: the kit makes the box a named tab stop only then). The Model cell is each row's header, scope="row"
// written out. "Details" goes to the run's page at the address the page gives (hrefFor carries kw_*); "JSON" saves the
// run's file. Both keep their words; each is named for its run as well, since two runs of one model read alike.
//
// Pure drawing: every word comes from domain/data (runRows, DATA_WORDS).
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@furiosa-ai/ui-kit/components'
import { RunLink } from '../../blocks/run-link'
import { DATA_WORDS, runLinkName, type RunRow } from '../../domain/data/page'
import { PanelCaption } from '../../shell'

export interface RunsTableProps {
  rows: readonly RunRow[]
  // The run's page (hrefFor('run', { id }), D117).
  runHref(id: string): string
}

// The columns Points and Failed are figures, right-aligned (data.js:69, class "num").
const NUMBER_HEADS: ReadonlySet<number> = new Set([6, 7])

export function RunsTable({ rows, runHref }: RunsTableProps): React.JSX.Element {
  const heads = DATA_WORDS.heads
  return (
    <>
      <Table className="runs-table" aria-label={DATA_WORDS.runs} scrollLabel={DATA_WORDS.runs} data-data-runs="">
        <TableHeader>
          <TableRow>
            {heads.map((h, i) => (
              <TableHead key={i} className={NUMBER_HEADS.has(i) ? 'runs-num' : i === 0 ? 'runs-first' : undefined}>
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={heads.length} className="runs-first runs-muted" data-data-no-rows="">
                {DATA_WORDS.noRows}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((r) => (
              <TableRow key={r.id} data-run-id={r.id}>
                <TableCell className="runs-first">{r.kind}</TableCell>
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
                  <RunLink href={runHref(r.id)} aria-label={runLinkName(DATA_WORDS.links.details, r.id)}>
                    {DATA_WORDS.links.details}
                  </RunLink>
                  {' · '}
                  <RunLink href={r.json} download aria-label={runLinkName(DATA_WORDS.links.json, r.id)}>
                    {DATA_WORDS.links.json}
                  </RunLink>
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
