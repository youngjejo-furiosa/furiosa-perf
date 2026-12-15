// Batches (plan task 9, D26): the raw values of every batch the runs shown measured, one column per run, under the
// chart. Layout B2 (L15, "Batches as in B"): the metric chips (D15's five) ending in a "more" menu, and "Export CSV" at
// the end, sit on a bar first in the card, the same part as the chart's (ViewBar, "Batches controls"); the head is the
// title and, while the table follows the chart's Y, a line saying so; the table fills the card, its Batch column narrow
// and on the title's edge. Each column head carries the run's swatch (D24, decided: answers to the kit, K1) and its
// name as a link that opens the run drawer (runHref, onRunOpen; slice 3 task 9). A failed batch says "failed",
// and the reasons are listed under the table. The SLO is text only (decision 5; designer, 12 Dec): one line under the
// table naming the pair each run was read between. A row is selected with the button in its batch cell (or a click
// on the row); the selected row holds "copy all metrics" (decision 7). Every word and number here comes from
// batches.ts; the copied text from the page (copyRowText). While the files load, or when one failed, the page shows
// BatchesStandIn: the same card and bar, from the scenario (Codex #20 on the B2 plan).
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
} from '@furiosa-ai/ui-kit/components'
import { RunLink } from '../../blocks/run-link'
import { useEffect, useRef, useState } from 'react'
import { ChipRow, revealLeft } from '../../blocks/chip-row'
import { COPIED_MS } from '../../blocks/command-block'
import { SeriesSwatch } from '../../blocks/series-swatch'
import { joinUnits } from '../../domain/format'
import { batchesChips, batchesFailureText, batchesFollowText, batchesSloText, type BatchCell, type BatchesModel } from '../../domain/explorer/batches'
import type { MetricContext, MetricDef, MetricId } from '../../domain/metrics'
import { ViewBar } from '../../blocks/view-bar'
import { Panel } from '../../shell'
import './batches-panel.css'

// The card while it has no model: the files on their way, or one failed (Codex #20 on the B2 plan). What the chips and
// the follow line show comes from the scenario the model will be built from; `children` is the loading line, or nothing.
export interface BatchesWaiting {
  metric: MetricDef
  scale: MetricContext['scale']
  follows: boolean
  children: React.ReactNode
}

// One card through loading, failure and the drawn table (B2 task 9, Codex code review #2): the page always renders
// BatchesPanel here, with `waiting` while there is no model, so React keeps the card and its bar mounted, and a chip
// that has keyboard focus keeps it when the table arrives or the files fail. A stand-in of its own type was replaced
// whole, and focus fell to the page.
export type BatchesPanelProps = BatchesCardProps & ({ model: BatchesModel; waiting?: undefined } | { model: undefined; waiting: BatchesWaiting })

interface BatchesCardProps {
  // The page's metrics (Codex 6): while Y is custom, the custom one is in "More" under its name (explorer.js:413).
  metrics?: readonly MetricDef[]
  // Where a run's name in a column head goes: this view with the drawer on that run (D45). A plain click is handed to
  // onRunOpen, which opens the drawer in the page.
  runHref(runId: string): string
  onRunOpen?(runId: string, event: React.MouseEvent<HTMLAnchorElement>): void
  // The selected batch (useSelectedBatch); a batch the table lacks selects nothing.
  selected: number | undefined
  onSelect(conc: number | undefined): void
  // A metric picked from the chips or the menu: written to the address as `table` (explorer.js:411-414).
  onMetric(id: MetricId): void
  // The text "copy all metrics" writes for a batch (copyRowText).
  copyText(conc: number): string
  // "Export CSV" at the bar's end (D71, L15): the same code as the Export menu's "Table as CSV", disabled while it
  // cannot run.
  csvReady?: boolean
  onCsv?(): void
}

function cellText(c: BatchCell | undefined): string {
  if (c === undefined || c.kind === 'none') return '—'
  return c.kind === 'failed' ? 'failed' : c.text
}

// What the chips show: the table's metric, the scale it is named at (D56), and the page's metrics. The drawn card
// takes them from its model; the stand-ins from the scenario, which the model is built from (explorer-page.tsx).
interface ChipsFor {
  metric: MetricDef
  scale: MetricContext['scale']
  metrics?: readonly MetricDef[]
  onMetric(id: MetricId): void
}

// The chips, then the "more" menu at the group's end (the kit: a ToggleGroup may end in a DropdownMenu). No note under
// them: the follow line is the card's description (L15).
function MetricChips({ metric, scale, metrics, onMetric }: ChipsFor) {
  const { chips, more, pressed, moreActive, label } = batchesChips(metric, { scale }, metrics)
  const [open, setOpen] = useState(false)
  const menu = (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      {/* ui-kit-gap: a menu button ending a ToggleGroup, drawn as one of its segments, pressed while one of its
          metrics is shown (plan question 8). The trigger takes the segment's own class as its hook, as the guide has
          a trigger take Button's; the trigger sets its own data-state (open/closed), so the kit's pressed rule cannot
          reach it, and the pressed look is the portal's class (batches-panel.css). */}
      <DropdownMenuTrigger caret className="ui-toggle-group-item batches-more" data-active={moreActive ? '' : undefined}>
        {moreActive ? label(moreActive) : 'More'}
      </DropdownMenuTrigger>
      {/* Named on its own: its button reads "More" or the metric shown, so the open menu would otherwise go unnamed. */}
      <DropdownMenuContent align="end" aria-label="More metrics">
        <DropdownMenuRadioGroup
          value={moreActive?.id ?? ''}
          onValueChange={(v) => {
            setOpen(false)
            const m = more.find((x) => x.id === v)
            if (m) onMetric(m.id)
          }}
        >
          {more.map((m) => (
            <DropdownMenuRadioItem key={m.id} value={m.id}>
              {label(m)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <ChipRow
      label="Metric"
      options={chips.map((m) => ({ value: m.id, label: label(m) }))}
      value={pressed}
      onChange={(v) => {
        const m = chips.find((x) => x.id === v)
        if (m) onMetric(m.id)
      }}
      trailing={menu}
      // Five chips and the menu are wider than the main column at 375 px; the kit's group does not wrap (K8).
      scrollLabel="Metric chips"
    />
  )
}

// The bar (L15): the chips, then "Export CSV" at its end, as the chart's bar ends in Export. Without onCsv, no button
// (a failed file: the chart's failed card drops its Export too).
function BatchesBar({ csvReady = false, onCsv, ...chips }: ChipsFor & { csvReady?: boolean; onCsv?(): void }): React.JSX.Element {
  const csv =
    onCsv === undefined ? undefined : (
      <Button type="button" variant="outline" disabled={!csvReady} onClick={onCsv}>
        Export CSV
      </Button>
    )
  return (
    <ViewBar label="Batches controls" end={csv}>
      <div className="view-bar-item">
        <MetricChips {...chips} />
      </div>
    </ViewBar>
  )
}

export interface BatchesStandInProps extends ChipsFor {
  // Whether the table follows the chart's Y (the scenario's tableFollows): the follow line.
  follows: boolean
  // "Export CSV", disabled: the files are on their way. Left out where a file failed.
  onCsv?(): void
  // What the card holds in place of the table: the page's loading line, or nothing.
  children: React.ReactNode
}

// The Batches card before its model exists (Codex #20): while the run files load or refresh, and when one failed. The
// same title, bar and follow line as the drawn card, so nothing moves when the table arrives; the chips work (a
// metric picked now is the one the table opens on); "Export CSV" waits.
export function BatchesStandIn(props: BatchesStandInProps): React.JSX.Element {
  return standInCard(props)
}
// The stand-in's card, returned as elements (not a component of its own), so BatchesPanel draws the same Panel and
// BatchesBar as the drawn card in the same places.
// While the files load (children is the loading line) the card keeps the height it had with its table (F10); a failed
// file (nothing under the bar) lets go.
function standInCard({ follows, onCsv, children, ...chips }: BatchesStandInProps): React.JSX.Element {
  return (
    <Panel title="Batches" bar={<BatchesBar {...chips} onCsv={onCsv} csvReady={false} />} description={batchesFollowText({ follows })} raised busy={children !== null && children !== undefined}>
      {children}
    </Panel>
  )
}

// "Copy all metrics" on the selected row: a ghost button with a tooltip; its label reads "Copied" for a moment, as
// slice 1's Copy does (D11), and a hidden status says so for assistive technology.
function CopyAll({ conc, copyText }: { conc: number; copyText(conc: number): string }) {
  const [copied, setCopied] = useState<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = () => {
    navigator.clipboard.writeText(copyText(conc)).then(
      () => {
        clearTimeout(timer.current)
        setCopied(conc)
        timer.current = setTimeout(() => setCopied(null), COPIED_MS)
      },
      () => {},
    )
  }
  const done = copied === conc
  return (
    <>
      <Tooltip label={`Every metric at b${conc} for each run, tab-separated, after the three lines that describe the comparison`}>
        <Button size="xs" type="button" variant="ghost" onClick={copy}>
          {done ? 'Copied' : 'Copy all metrics'}
        </Button>
      </Tooltip>
      <span role="status" className="batches-hidden">
        {done ? 'Copied' : ''}
      </span>
    </>
  )
}

export function BatchesPanel({ model, waiting, metrics, runHref, onRunOpen, selected, onSelect, onMetric, copyText, csvReady = false, onCsv }: BatchesPanelProps): React.JSX.Element {
  if (model === undefined) return standInCard({ metric: waiting.metric, scale: waiting.scale, follows: waiting.follows, metrics, onMetric, onCsv, children: waiting.children })
  const bar = <BatchesBar metric={model.metric} scale={model.scale} metrics={metrics} onMetric={onMetric} csvReady={csvReady} onCsv={onCsv} />
  // The follow line (batches.ts), the card's description under its title.
  const follow = batchesFollowText(model)
  const failed = batchesFailureText(model)
  // No run drawn (the basis lines say why): no empty table.
  if (!model.columns.length)
    return (
      <Panel title="Batches" bar={bar} description={follow} raised>
        <p className="batches-note">No run to show.</p>
      </Panel>
    )
  const shown = model.rows.some((r) => r.conc === selected) ? selected : undefined
  const pick = (conc: number) => onSelect(conc === shown ? undefined : conc)
  return (
    <Panel title="Batches" bar={bar} description={follow} raised>
      <Stack gap="sm">
        <BatchesTable model={model} runHref={runHref} onRunOpen={onRunOpen} shown={shown} pick={pick} copyText={copyText} />
        <p className="batches-note" data-batches-slo="">
          {joinUnits(batchesSloText(model))}
        </p>
        {failed !== undefined && (
          <p className="batches-note" data-batches-failed="">
            {failed}
          </p>
        )}
      </Stack>
    </Panel>
  )
}

// A link or button taking focus inside the table, whose box scrolls sideways at 375 px: brought whole into that box, as
// far in as its own scroll margin (the run link's 4 px, for its ring). Chrome's focus() leaves a head link that shows by
// a few pixels at the box's edge where it is, mostly hidden (B2 task 6; fixed in task 9, Codex code review #3). The kit's
// Table hands onFocus to its <table>; its box is the one around it.
function revealInBox(event: React.FocusEvent<HTMLTableElement>) {
  const box = event.currentTarget.closest<HTMLElement>('[data-slot="table-container"]')
  const target = event.target
  if (!box || target === event.currentTarget) return
  const gap = Number.parseFloat(getComputedStyle(target).scrollMarginInlineStart) || 0
  const b = box.getBoundingClientRect()
  const next = revealLeft(target.getBoundingClientRect(), { left: b.left, right: b.right, scrollLeft: box.scrollLeft }, gap)
  if (next !== box.scrollLeft) box.scrollLeft = next
}

interface BatchesTableProps {
  model: BatchesModel
  runHref(runId: string): string
  onRunOpen?: BatchesPanelProps['onRunOpen']
  // The selected batch, if the table has it; pick toggles a row.
  shown: number | undefined
  pick(conc: number): void
  copyText(conc: number): string
}

// The table (L15): as wide as its card, the Batch column narrow and on the title's edge (batches-panel.css).
function BatchesTable({ model, runHref, onRunOpen, shown, pick, copyText }: BatchesTableProps): React.JSX.Element {
  const name = `Batches · ${model.label}`
  return (
    // ui-kit-gap: a table's scroll box that brings a focused cell's link or button whole into view (kit ask K53).
    <Table size="sm" className="batches-table" aria-label={name} scrollLabel={name} onFocus={revealInBox}>
      <TableHeader>
        <TableRow>
          <TableHead className="batches-batch">Batch</TableHead>
          {model.columns.map((c) => (
            <TableHead key={c.runId} className="batches-num" data-run={c.runId}>
              <span className="batches-run">
                <SeriesSwatch identity={c.identity} />
                {/* Named with the line under it, so five "RNGD ×4" links are five names (Codex #5, slice 3 task 11). */}
                <RunLink
                  href={runHref(c.runId)}
                  aria-label={`${c.title} · ${c.sub}`}
                  onClick={onRunOpen && ((e) => onRunOpen(c.runId, e))}
                >
                  {c.title}
                </RunLink>
              </span>
              <span className="batches-sub">{c.sub}</span>
            </TableHead>
          ))}
          <TableHead className="batches-action">
            <span className="batches-hidden">Copy</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {model.rows.map((r) => (
          <TableRow
            key={r.conc}
            data-batch={r.conc}
            selected={r.conc === shown}
            className="batches-row"
            // A click anywhere on the row selects it too; its buttons do their own work.
            onClick={(e) => {
              if (!(e.target instanceof Element && e.target.closest('button, a'))) pick(r.conc)
            }}
          >
            <TableHead scope="row" className="batches-batch">
              <Button size="xs" type="button" variant="ghost" aria-pressed={r.conc === shown} onClick={() => pick(r.conc)}>
                b{r.conc}
              </Button>
            </TableHead>
            {r.cells.map((c, i) => (
              <TableCell key={model.columns[i]?.runId ?? i} className={c.kind === 'failed' ? 'batches-num batches-failed' : 'batches-num'}>
                {cellText(c)}
              </TableCell>
            ))}
            <TableCell className="batches-action">{r.conc === shown && <CopyAll conc={r.conc} copyText={copyText} />}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
