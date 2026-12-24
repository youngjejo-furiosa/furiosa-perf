// Server power on Explorer's chart bar (layout plan, task 1): a button that says the figures in use, "Server power" and
// then "RNGD: 3 kW, RTX PRO 6000: 6.5 kW" (and the rack's while the rack chart uses it), and opens a popover that edits
// them. The same button is on RNGD vs GPU's and Releases' bars. The popover holds the rows (server-power-fields.tsx):
// the hardware drawn, then Rack power while it is used, and one line where a placeholder figure is listed. What it
// holds comes from domain/server-power.ts powerControl; the page draws it only where the figures are used.
//
// The button looks like the bar's selects, not like Export: it shows a value and opens to change it. The kit's
// PopoverTrigger takes its looks from a class (it has no `asChild`), so it carries the select trigger's class, as the
// menu buttons carry the Button's; the select's open looks come from `data-state`, which the kit writes on a
// SelectTrigger but not on a PopoverTrigger. The arrow is the kit's own (Phosphor's CaretDown, 16, light).
import { Popover, PopoverContent, PopoverTrigger } from '@furiosa-ai/ui-kit/components'
import { CaretDown } from '@phosphor-icons/react/dist/ssr/CaretDown'
import { useId, useState } from 'react'
import type { PowerControl as PowerControlModel, PowerFamily } from '../domain/server-power'
import { PowerRow, ServerPowerFields } from './server-power-fields'
import './power-control.css'

export interface PowerControlProps {
  control: PowerControlModel
  // The address the fields are drawn on, and with a typed figure the one it was typed on (TypedNumberField): the page
  // writes it only there.
  at?: string | undefined
  // null: the field was emptied.
  onPower(family: PowerFamily, kw: number | null, typedAt?: string): void
  onRack(kw: number | null, typedAt?: string): void
}

const NAME = 'Server power'

// The place of a button that isn't drawn, as wide as the button is (RNGD vs GPU's bar): what the bar holds keeps its rows and
// its places whether or not the metric uses server power.
export function PowerControlRoom({ widest }: { widest: string }): React.JSX.Element {
  return (
    <span aria-hidden="true" className="ui-select-trigger power-control power-control-none" data-not-drawn="power" data-size="default">
      <span className="power-control-label">{NAME}</span>
      <span className="power-control-value">{widest}</span>
      <span className="power-control-caret">
        <CaretDown size={16} weight="light" />
      </span>
    </span>
  )
}

export function PowerControl({ control: c, at, onPower, onRack }: PowerControlProps): React.JSX.Element {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={c.said} className="ui-select-trigger power-control" data-control="power" data-size="default" data-state={open ? 'open' : 'closed'}>
        <span className="power-control-label">{NAME}</span>
        {/* The figures over the widest they can be here, unseen: the button keeps one width as the rack comes and goes. */}
        <span className="power-control-value">
          <span aria-hidden="true" className="power-control-room">
            {c.widest}
          </span>
          <span className="power-control-face">{c.face}</span>
        </span>
        <span className="power-control-caret">
          {/* ui-kit-gap: a PopoverTrigger that draws a caret (DropdownMenuTrigger takes `caret`; this one draws none). */}
          <CaretDown aria-hidden="true" size={16} weight="light" />
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" aria-label={NAME} className="power-control-panel">
        <ServerPowerFields
          figures={c.fields}
          at={at}
          line={c.note ?? null}
          onChange={onPower}
          after={c.rack !== undefined && <PowerRow id={`${id}-rack`} label="Rack power" what="rack power" kw={c.rack} at={at} onChange={onRack} />}
        />
      </PopoverContent>
    </Popover>
  )
}
