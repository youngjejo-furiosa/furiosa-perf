// Batches (plan task 9, D26): the raw values of every batch the runs shown measured, one column per run, under the
// chart. Over the table, the metric chips (D15's five) ending in a "more" menu, and while the table follows the chart's
// Y, a line saying so. Each column head carries the run's swatch (D24, decided: answers to the kit, K1) and its name as
// a link that opens the run drawer (runHref, onRunOpen; slice 3 task 9). A failed batch says "failed",
// and the reasons are listed under the table. The SLO is text only (decision 5; designer, 12 Dec): one line under the
// table naming the pair each run was read between. A row is selected with the button in its batch cell (or a click
// on the row); the selected row holds "copy all metrics" (decision 7). Every word and number here comes from
// batches.ts; the copied text from the page (copyRowText).
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tooltip,
} from '@furiosa-ai/ui-kit/components'
import { useEffect, useRef, useState } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import { COPIED_MS } from '../../blocks/command-block'
import { SeriesSwatch } from '../../blocks/series-swatch'
import { batchesChips, batchesFailureText, batchesFollowText, batchesSloText, type BatchCell, type BatchesModel } from '../../domain/explorer/batches'
import type { MetricDef, MetricId } from '../../domain/metrics'
import { Panel } from '../../shell'
import './batches-panel.css'

export interface BatchesPanelProps {
  model: BatchesModel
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
  // "Export CSV" in the head (D71): the same code as the Export menu's "Table as CSV", disabled while it cannot run.
  csvReady?: boolean
  onCsv?(): void
}

function cellText(c: BatchCell | undefined): string {
  if (c === undefined || c.kind === 'none') return '—'
  return c.kind === 'failed' ? 'failed' : c.text
}

// The chips, then the "more" menu at the group's end (the kit: a ToggleGroup may end in a DropdownMenu).
function MetricChips({ model, metrics, onMetric }: Pick<BatchesPanelProps, 'model' | 'metrics' | 'onMetric'>) {
  const { chips, more, pressed, moreActive, label } = batchesChips(model.metric, model, metrics)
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
      note={batchesFollowText(model)}
      trailing={menu}
      // Five chips and the menu are wider than the main column at 375 px; the kit's group does not wrap (K8).
      scrollLabel="Metric chips"
    />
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
      <Tooltip label={`Every metric at b${conc} for each run, tab-separated, under the three lines over the chart`}>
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

export function BatchesPanel({ model, metrics, runHref, onRunOpen, selected, onSelect, onMetric, copyText, csvReady = false, onCsv }: BatchesPanelProps): React.JSX.Element {
  const action =
    onCsv === undefined ? undefined : (
      <Button type="button" variant="outline" disabled={!csvReady} onClick={onCsv}>
        Export CSV
      </Button>
    )
  const failed = batchesFailureText(model)
  const name = `Batches · ${model.label}`
  const chips = <MetricChips model={model} metrics={metrics} onMetric={onMetric} />
  // No run drawn (the basis lines say why): no empty table.
  if (!model.columns.length)
    return (
      <Panel title="Batches" action={action}>
        <Stack gap="md">
          {chips}
          <p className="batches-note">No run to show.</p>
        </Stack>
      </Panel>
    )
  const shown = model.rows.some((r) => r.conc === selected) ? selected : undefined
  const pick = (conc: number) => onSelect(conc === shown ? undefined : conc)
  return (
    <Panel title="Batches" action={action}>
      <Stack gap="md">
        {chips}
        <Stack gap="sm">
          <Table size="sm" className="batches-table" aria-label={name} scrollLabel={name}>
            <TableHeader>
              <TableRow>
                <TableHead>Batch</TableHead>
                {model.columns.map((c) => (
                  <TableHead key={c.runId} className="batches-num" data-run={c.runId}>
                    <span className="batches-run">
                      <SeriesSwatch identity={c.identity} />
                      {/* Named with the line under it, so five "RNGD ×4" links are five names (Codex #5, slice 3 task 11). */}
                      <Link
                        variant="inline"
                        href={runHref(c.runId)}
                        aria-label={`${c.title} · ${c.sub}`}
                        onClick={onRunOpen && ((e) => onRunOpen(c.runId, e))}
                      >
                        {c.title}
                      </Link>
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
                  <TableHead scope="row">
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
          <p className="batches-note" data-batches-slo="">
            {batchesSloText(model)}
          </p>
          {failed !== undefined && (
            <p className="batches-note" data-batches-failed="">
              {failed}
            </p>
          )}
        </Stack>
      </Stack>
    </Panel>
  )
}
