// The run drawer (D45, D46; slice 3 task 9): the kit's modal Sheet on the right, 560 px, opened from a run's name in
// header line 2 or a Batches column head. It shows one run on the chart: its title and two head lines; the run
// switcher (a kit Select of the runs on the chart, each with its swatch) when there is more than one; the batch
// stepper (previous, "b32", next) and that batch's numbers; how the run was measured (slice 1's Run method, its drawer
// surface); and a link to the full Run details page. Every word and number comes from buildRunDrawer
// (domain/explorer/run-drawer.ts), or on Embedding and Rerank from poolDrawer (domain/pooling/drawer.ts); every change goes to the page, which writes the address (DRAWER in
// explorer-page.tsx). The sheet stays mounted once it has shown a run, drawing the last run while it slides out.
import {
  Button,
  ButtonGroup,
  ButtonGroupText,
  Field,
  FieldLabel,
  Heading,
  MetadataList,
  MetadataListItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Stack,
} from '@furiosa-ai/ui-kit/components'
import { RunLink } from '../../blocks/run-link'
import { useEffect, useId, useRef } from 'react'
import { RunMethod } from '../../blocks/run-method'
import { SeriesSwatch } from '../../blocks/series-swatch'
import type { RunDrawerModel } from '../../domain/explorer/run-drawer'
import type { SeriesIdentity } from '../../domain/explorer/series'
import './run-drawer.css'

export interface RunDrawerProps {
  // The run shown; undefined while the drawer is closed (no `drawer` key, a run not on the chart, or its file on its
  // way).
  model: RunDrawerModel | undefined
  // The runs on the chart, in chart order, for the switcher: each named as the drawer titles it (drawerRunNames) and
  // with its line's identity for the swatch (D24; none while its line is not drawn).
  runs: readonly { id: string; label: string; identity: SeriesIdentity | undefined }[]
  // Run details on this run, shape and batch shown.
  detailsHref: string
  onRun(runId: string): void
  onBatch(conc: number): void
  // A close notice from the kit: the close button, Esc or a click outside. It may come more than once for one close.
  onClose(): void
  // The drawer has closed (by any route, Back included): the page puts focus back (the name that opened it, else the
  // run's Batches head).
  onClosed?(runId: string): void
}

// The stepper's words, by what the task calls one measured point (RunDrawerModel.step).
const STEP: Readonly<Record<RunDrawerModel['step'], { name: string; none: string }>> = {
  batch: { name: 'Batch', none: 'No batch was measured at this shape.' },
  concurrency: { name: 'Concurrency', none: 'This run was not measured at this request and input length.' },
}

// What the drawer shows, written on its own element for the comparison with the old pages (D51).
function drawerFacts(m: RunDrawerModel): string {
  return JSON.stringify({ run: m.run.id, shape: m.method.shape ?? null, batch: m.batch ?? null })
}

export function RunDrawer({ model, runs, detailsHref, onRun, onBatch, onClose, onClosed }: RunDrawerProps): React.JSX.Element | null {
  // The last run shown, drawn while the sheet slides out after a close.
  const last = useRef<{ model: RunDrawerModel; runs: RunDrawerProps['runs']; href: string } | undefined>(undefined)
  if (model) last.current = { model, runs, href: detailsHref }
  const open = model !== undefined
  const wasOpen = useRef(open)
  useEffect(() => {
    if (wasOpen.current && !open && last.current) onClosed?.(last.current.model.run.id)
    wasOpen.current = open
  }, [open, onClosed])
  // One dialog for every opening: the kit ignores the late close notice of a close it made itself, so a quick Forward
  // after a Back keeps the drawer it opened (K37; explorer-drawer.mjs `forward`). The sheet stays mounted while it
  // slides out.
  const shown = last.current
  if (!shown) return null
  return (
    <Sheet open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      {/* ui-kit-gap: a sheet beside a usable page, below the NavBar (kit ask K17). The kit's Sheet is modal, dims the
          page and covers the full height. Its scrim is made transparent through this class (--ui-color-scrim, read
          by the sheet's ::backdrop; decision of 10 Dec), and the class sets the sheet's top edge on the bar's bottom
          edge (the designer's K17 answer), in run-drawer.css. */}
      <SheetContent className="run-drawer" data-drawer={drawerFacts(shown.model)} side="right" size="lg">
        <DrawerBody model={shown.model} runs={shown.runs} detailsHref={shown.href} onRun={onRun} onBatch={onBatch} />
      </SheetContent>
    </Sheet>
  )
}

function DrawerBody({ model: d, runs, detailsHref, onRun, onBatch }: Omit<RunDrawerProps, 'model' | 'onClose' | 'onClosed'> & { model: RunDrawerModel }) {
  const id = useId()
  const [one, two] = d.lines
  return (
    <>
      <SheetHeader>
        <SheetTitle>{d.title}</SheetTitle>
        <SheetDescription className="run-drawer-lines">
          <span>{one}</span>
          <span>{two}</span>
        </SheetDescription>
      </SheetHeader>
      <Stack gap="lg">
        {runs.length > 1 && (
          <Field>
            <FieldLabel htmlFor={`${id}-run`}>Run</FieldLabel>
            <Select value={d.run.id} onValueChange={(next) => next !== d.run.id && onRun(next)}>
              <SelectTrigger className="run-drawer-switcher" id={`${id}-run`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent aria-label="Runs on the chart">
                {runs.map((r) => (
                  <SelectItem key={r.id} textValue={r.label} value={r.id}>
                    {/* ui-kit-gap: series key (K1). The kit draws no key outside its chart's legend: the run's swatch
                        is the portal's SeriesSwatch, in its line's colour. */}
                    {r.identity && <SeriesSwatch identity={r.identity} />}
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <Stack as="section" gap="sm" aria-labelledby={`${id}-batch`}>
          <Heading id={`${id}-batch`} level={3} size="body">
            {STEP[d.step].name}
          </Heading>
          {d.batch !== undefined && (
            <ButtonGroup aria-label={STEP[d.step].name} className="run-drawer-stepper" size="sm">
              <Button
                aria-label={d.previous === undefined ? `Previous ${d.step}` : `Previous ${d.step}, b${d.previous}`}
                arrow="left"
                disabled={d.previous === undefined}
                onClick={() => d.previous !== undefined && onBatch(d.previous)}
                size="icon-sm"
                type="button"
                variant="outline"
              />
              <ButtonGroupText aria-live="polite" className="run-drawer-batch">
                b{d.batch}
              </ButtonGroupText>
              <Button
                aria-label={d.next === undefined ? `Next ${d.step}` : `Next ${d.step}, b${d.next}`}
                arrow="right"
                disabled={d.next === undefined}
                onClick={() => d.next !== undefined && onBatch(d.next)}
                size="icon-sm"
                type="button"
                variant="outline"
              />
            </ButtonGroup>
          )}
          {d.note !== undefined && <p className="run-drawer-note">{d.note}</p>}
          <Numbers numbers={d.numbers} none={STEP[d.step].none} />
        </Stack>
        <RunMethod model={d.method} surface="drawer" batch={d.batch === undefined ? undefined : String(d.batch)} step={d.step} />
        <div>
          {/* A RunLink, drawn as the run names in line 2 and the Batches heads are (B2 L14). */}
          <RunLink href={detailsHref}>Open full run page</RunLink>
        </div>
      </Stack>
    </>
  )
}

// The batch shown's numbers (Q8): one compact list, as Batches writes its cells; a failed batch says so, with its
// recorded reason.
function Numbers({ numbers, none }: { numbers: RunDrawerModel['numbers']; none: string }) {
  if (numbers === undefined) return <p className="run-drawer-note">{none}</p>
  if (numbers.failed)
    return (
      <>
        <p className="run-drawer-failed" data-drawer-failed="">
          b{numbers.conc} failed{numbers.failed.reason === undefined ? '; no reason was recorded.' : `: ${numbers.failed.reason}`}
        </p>
        {numbers.notes?.map((note) => (
          <p className="run-drawer-note" data-drawer-mark="" key={note}>
            {note}
          </p>
        ))}
      </>
    )
  return (
    <MetadataList className="run-drawer-numbers" data-drawer-numbers="">
      {numbers.rows.map((r) => (
        <MetadataListItem key={r.label} label={r.label}>
          {r.text}
        </MetadataListItem>
      ))}
    </MetadataList>
  )
}
