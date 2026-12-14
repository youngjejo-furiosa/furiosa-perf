// Explorer's fourth control group, Power and cost (structure doc, POWER AND COST; D28; Codex 11): server power per
// hardware, rack power, and one line saying where cost figures go (question 12: under the chart, in the formula panel). Rack power is a working field (D62, question 13): always
// editable, as the server power fields are, with one line saying what uses it; its figure follows the address by the
// old rule (15 kW, or a `rack` above zero), and a value of zero or less, or an emptied field, removes the key so 15
// shows. Closed, the group shows one line of its values (server-power.ts powerLine: the hardware on the chart, then rack
// power; layout B2, L6), which the page hands to ControlGroups as the folded group's summary.
import { Field, FieldDescription, FieldLabel } from '@furiosa-ai/ui-kit/components'
import { Fragment, useId } from 'react'
import { EVERY_DIGIT, ServerPowerFields } from '../../blocks/server-power-fields'
import { TypedNumberField } from '../../blocks/typed-number-field'
import type { PowerFamily, PowerFigures } from '../../domain/server-power'
import './power-line.css'

// The closed line as drawn (server-power.ts powerLine, its numbers joined to their units): each item a span that does
// not wrap, the " · " between them plain text, so the line breaks only between items (B2 task 6's call). Its words are
// the line's own, for a screen reader and the readers that compare them.
export function PowerLine({ line }: { line: string }): React.JSX.Element {
  const items = line.split(' · ')
  return (
    <>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && ' · '}
          <span className="power-line-item">{item}</span>
        </Fragment>
      ))}
    </>
  )
}

export interface PowerCostGroupProps {
  power: PowerFigures
  // null: the field was emptied. With a typed figure, the address it was typed on: the page writes it only there
  // (TypedNumberField; follow-up, 14 Dec).
  onPower(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out), and with a typed rack power the address it was typed
  // on: the page writes it only there (task 13; the slice's code review, finding 4).
  at?: string
  onRack?(kw: number | null, typedAt?: string): void
}

const NOTHING = () => {}

export function PowerCostGroup({ power, onPower, at, onRack = NOTHING }: PowerCostGroupProps): React.JSX.Element {
  const id = useId()
  // Each field says on which address a value was typed, so a late blur after a Back cannot write onto the entry Back
  // reached (TypedNumberField).
  return (
    <>
      <ServerPowerFields figures={power.server} at={at} onChange={onPower} />
      <Field>
        <FieldLabel htmlFor={`${id}-rack`}>Rack power · kW</FieldLabel>
        {/* As the server power fields: every digit shown, steps of 0.1 kW, a floor of 0 so a typed 0 or less is passed
            on (and drops the key) rather than clamped. */}
        <TypedNumberField
          aria-describedby={`${id}-rack-why`}
          id={`${id}-rack`}
          min={0}
          formatOptions={EVERY_DIGIT}
          step={0.1}
          value={power.rack}
          at={at}
          onValueChange={onRack}
        />
        <FieldDescription id={`${id}-rack-why`}>Used by the rack capacity chart.</FieldDescription>
      </Field>
      {/* Question 12: the formula panel holds cost figures; no "Set up…" row here (TCO's own design is later work). */}
      <FieldDescription>Cost figures for a formula are entered under the chart, with Y set to Cost (TCO) or custom.</FieldDescription>
    </>
  )
}
