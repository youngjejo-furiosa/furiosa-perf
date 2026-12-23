// Pick runs… on the page (D40, D42, D43; slice 3 task 7). RunList sits under Compare's view switch while "Pick runs…"
// is chosen, outside the switch and inside no label (Codex 19; layout B2, L8): the heading "Runs for this model and
// shape" with the kit's Switch "Newest only"; one kit Collapsible per hardware, its trigger saying how many runs it
// shows; in each a row per run, a Checkbox and its label: the run's swatch once the chart draws it (the chart's own
// series, K1), the run's words, and "reference" as plain quiet words on the reference run. The list is one stack at
// the column's 24 px (ControlStack; layout B2, L9), and its hardware folds are 24 px apart too (run-list.css). Each
// checkbox is named by its hardware and its row, so no two share a name (Codex 15). Under the list the "Reference run"
// Select (None and every ticked run but the lead, named as the chart's lines), the line saying which RNGD run the
// multiple is read from, and "Copy link to these exact runs". GoneRuns is the warning above the chart naming each
// ticked ID that is not drawn, and why. Every word comes from run-list.ts; clicks go to the page, which writes the
// address (CHANGES.tick, .reference, .newest).
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Checkbox,
  Code,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Field,
  FieldDescription,
  FieldLabel,
  Heading,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@furiosa-ai/ui-kit/components'
import { useEffect, useId, useRef, useState } from 'react'
import { COPIED_MS } from '../../blocks/command-block'
import { SeriesSwatch } from '../../blocks/series-swatch'
import { ControlStack } from '../../shell'
import { goneTitle, goneWhy, referenceNote, tickedNames, type GoneRun, type RunGroup, type RunPick } from '../../domain/explorer/run-list'
import type { SeriesIdentity } from '../../domain/explorer/series'
import '../../blocks/hidden-text.css'
import './run-list.css'
import { writeClipboard } from '../../shell/clipboard'

export interface RunListProps {
  pick: RunPick
  // Each drawn run's identity, from the chart's own series, for its swatch (D24): a ticked run whose file is still on
  // its way has none yet, and so no swatch.
  identities: ReadonlyMap<string, SeriesIdentity>
  // "Copy link to these exact runs" (D43): the address it copies, resolved against the page's own when copied.
  exactHref: string
  onTick(runId: string, ticked: boolean): void
  // The reference picked; '' is None. Without it the Reference run field and its line are not drawn (Embedding and
  // Rerank, which have no Reference run: slice 8, D154).
  onReference?(runId: string): void
  onNewestOnly(on: boolean): void
  // Embedding and Rerank (domain/pooling/mix.ts): the ticked runs the chart leaves out, the reason said under each name,
  // and those another metric, request or length leaves out, whose line for it is kept.
  undrawn?: { reason: string; now: ReadonlySet<string>; ever: ReadonlySet<string> }
}

const NONE = 'none'

// Which hardware groups are open, kept for the visit and not in the address (D40); a group not opened or closed yet
// starts as the pick says (RNGD, RTX PRO 6000, and any group holding a tick).
const openByHardware = new Map<string, boolean>()

function Group({ group, base, identities, undrawn, onTick }: { group: RunGroup; base: string } & Pick<RunListProps, 'identities' | 'undrawn' | 'onTick'>) {
  const [open, setOpen] = useState(() => openByHardware.get(group.hw) ?? group.openAtFirst)
  const hwId = `${base}-hw`
  // An untick can take its row away: "Newest only" shows an older run only while it is ticked. Focus would then fall to
  // the page, so it goes to this group's trigger, the nearest control that stays (Codex #6, slice 3 task 11).
  const root = useRef<HTMLDivElement>(null)
  const unticked = useRef<string | undefined>(undefined)
  useEffect(() => {
    const id = unticked.current
    if (id === undefined || group.runs.some((r) => r.run.id === id)) return
    unticked.current = undefined
    const active = document.activeElement
    if (active === null || active === document.body || !active.isConnected) {
      root.current?.querySelector<HTMLElement>('[data-slot="collapsible-trigger"]')?.focus()
    }
  }, [group.runs])
  const tick = (runId: string, ticked: boolean) => {
    unticked.current = ticked ? undefined : runId
    onTick(runId, ticked)
  }
  return (
    <Collapsible
      ref={root}
      className="run-list-group"
      open={open}
      onOpenChange={(next) => {
        openByHardware.set(group.hw, next)
        setOpen(next)
      }}
    >
      <CollapsibleTrigger>
        {/* One child: the trigger spaces its children apart, and the words are one line ("RNGD · 4 runs"). */}
        <span>
          <span id={hwId}>{group.name}</span>
          {group.label.slice(group.name.length)}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="run-list-rows">
        {group.runs.map((r, i) => {
          const id = `${base}-${i}`
          const off = undrawn?.now.has(r.run.id) ?? false
          const identity = r.ticked && !off ? identities.get(r.run.id) : undefined
          const described = [r.reference && `${id}-ref`, off && `${id}-reason`].filter((x) => x).join(' ')
          return (
            <Field key={r.run.id} className="run-list-row" data-run={r.run.id} orientation="horizontal">
              <Checkbox
                aria-describedby={described || undefined}
                aria-labelledby={`${hwId} ${id}-name`}
                checked={r.ticked}
                id={id}
                onCheckedChange={(ticked) => tick(r.run.id, ticked)}
              />
              <FieldLabel className="run-list-label" htmlFor={id}>
                {/* ui-kit-gap: series key (K1). The kit draws no key outside its chart's legend: the ticked run's
                    swatch is the portal's SeriesSwatch, in its line's colour. */}
                <span className="run-list-key">{identity && <SeriesSwatch identity={identity} />}</span>
                <span className="run-list-name" id={`${id}-name`}>
                  {r.label}
                </span>
                {r.reference && (
                  <span className="run-list-reference" id={`${id}-ref`}>
                    reference
                  </span>
                )}
                {undrawn && (off || undrawn.ever.has(r.run.id)) && (
                  <span className="run-list-reason" data-undrawn={off ? '' : undefined} id={`${id}-reason`}>
                    {off ? undrawn.reason : '\u00a0'}
                  </span>
                )}
              </FieldLabel>
            </Field>
          )
        })}
      </CollapsibleContent>
    </Collapsible>
  )
}

// The copy button's label reads "Copied" for a moment after a copy, as every Copy of the portal (D11), and only while
// the address it copied is still the one it would copy; a hidden status says so for assistive technology.
function CopyExact({ href, disabled }: { href: string; disabled: boolean }) {
  const [copied, setCopied] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const copy = () => {
    const written = href
    writeClipboard(new URL(written, window.location.href).href).then(
      () => {
        clearTimeout(timer.current)
        setCopied(written)
        timer.current = setTimeout(() => setCopied(null), COPIED_MS)
      },
      () => {},
    )
  }
  const done = copied === href
  return (
    <div>
      <Button disabled={disabled} onClick={copy} size="sm" type="button" variant="outline">
        {done ? 'Copied' : 'Copy link to these exact runs'}
      </Button>
      <span className="hidden-text" role="status">
        {done ? 'Copied' : ''}
      </span>
    </div>
  )
}

export function RunList({ pick, identities, undrawn, exactHref, onTick, onReference, onNewestOnly }: RunListProps): React.JSX.Element {
  const id = useId()
  const names = tickedNames(pick)
  const note = referenceNote(pick, names)
  return (
    <ControlStack className="run-list">
      <Heading className="run-list-heading" level={3} size="body">
        Runs for this model and shape
      </Heading>
      <Field orientation="horizontal">
        <FieldLabel htmlFor={`${id}-newest`}>Newest only</FieldLabel>
        <Switch checked={pick.newestOnly} id={`${id}-newest`} onCheckedChange={onNewestOnly} />
      </Field>
      <div className="run-list-groups">
        {pick.groups.map((g, i) => (
          <Group key={g.hw} base={`${id}-g${i}`} group={g} identities={identities} undrawn={undrawn} onTick={onTick} />
        ))}
      </div>
      {onReference !== undefined && (
        <Field>
          <FieldLabel htmlFor={`${id}-ref`}>Reference run</FieldLabel>
          <Select
            disabled={note.disabled}
            value={pick.reference?.id ?? NONE}
            onValueChange={(next) => {
              if (next === NONE) onReference('')
              else if (pick.referenceChoices.some((r) => r.id === next)) onReference(next)
            }}
          >
            <SelectTrigger aria-describedby={`${id}-ref-note`} id={`${id}-ref`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent aria-label="Reference run">
              <SelectItem textValue="None" value={NONE}>
                None
              </SelectItem>
              {pick.referenceChoices.map((r) => {
                const identity = identities.get(r.id)
                return (
                  <SelectItem key={r.id} textValue={names.get(r.id)} value={r.id}>
                    {/* ui-kit-gap: series key (K1), as on the list's rows. */}
                    {identity && <SeriesSwatch identity={identity} />}
                    {names.get(r.id)}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          <FieldDescription id={`${id}-ref-note`}>{note.text}</FieldDescription>
        </Field>
      )}
      <CopyExact disabled={!pick.ticked.length} href={exactHref} />
    </ControlStack>
  )
}

// The warning above the chart (D43): a ticked ID that cannot be drawn is never replaced; it is named here, as code,
// with why. Nothing when every ticked run is drawn.
export function GoneRuns({ asked, gone }: { asked: number; gone: readonly GoneRun[] }): React.JSX.Element | null {
  if (!gone.length) return null
  return (
    <Alert data-gone-runs="" variant="warning">
      <AlertTitle>{goneTitle(asked, gone.length)}</AlertTitle>
      <AlertDescription>
        <ul className="gone-runs-list">
          {gone.map((g) => (
            <li key={g.id}>
              <Code className="gone-runs-id">{g.id}</Code>: {goneWhy(g.why)}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  )
}
