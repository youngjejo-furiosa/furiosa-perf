// Explorer's fourth control group, Power and cost (structure doc, POWER AND COST; D28; Codex 11), always open (feedback
// round 1, F11; designer, 15 Dec: "I don't understand why Power and Cost panel should be a dropdown"). The figures are
// one set of rows: server power per hardware, then rack power as a row beside them, each figure followed by "kW"
// (this also answers slice 5's open item on bare figures). Then the three notes, each once: which server figures are
// placeholders, what uses rack power, and where cost figures go (question 12: under the chart, in the formula panel).
// Rack power is a working field (D62, question 13): always editable, as the server power fields are; its figure
// follows the address by the old rule (15 kW, or a `rack` above zero), and a value of zero or less, or an emptied
// field, removes the key so 15 shows.
import { FieldDescription } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { PowerRow, ServerPowerFields } from '../../blocks/server-power-fields'
import type { SettingUse } from '../../domain/explorer/setting-use'
import type { PowerFamily, PowerFigures } from '../../domain/server-power'

export interface PowerCostGroupProps {
  power: PowerFigures
  // Whether server power and rack power are used by what the page draws (settingUse; slice 8): a figure not used is not
  // drawn, nor its note (D168); its value stays in the address. The page leaves the card out when neither is used.
  use: Pick<SettingUse, 'serverPower' | 'rackPower'>
  // null: the field was emptied. With a typed figure, the address it was typed on: the page writes it only there
  // (TypedNumberField; follow-up, 14 Dec).
  onPower(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out), and with a typed rack power the address it was typed
  // on: the page writes it only there (task 13; the slice's code review, finding 4).
  at?: string
  onRack?(kw: number | null, typedAt?: string): void
}

const NOTHING = () => {}

export function PowerCostGroup({ power, use, onPower, at, onRack = NOTHING }: PowerCostGroupProps): React.JSX.Element {
  const id = useId()
  // Each field says on which address a value was typed, so a late blur after a Back cannot write onto the entry Back
  // reached (TypedNumberField).
  return (
    <ServerPowerFields
      figures={power.server}
      at={at}
      onChange={onPower}
      unused={!use.serverPower.applies}
      after={
        <PowerRow
          id={`${id}-rack`}
          label="Rack power"
          kw={power.rack}
          at={at}
          describedBy={`${id}-rack-why`}
          unused={!use.rackPower.applies}
          onChange={onRack}
        />
      }
      notes={
        <>
          {/* Under the rows, not under its field, so it names what it is about. */}
          {use.rackPower.applies && <FieldDescription id={`${id}-rack-why`}>Rack power is used by the rack capacity chart.</FieldDescription>}
          {/* Question 12: the formula panel holds cost figures; no "Set up…" row here (TCO's own design is later work). */}
          <FieldDescription>Cost figures for a formula are entered under the chart, with Y set to Cost (TCO) or custom.</FieldDescription>
        </>
      }
    />
  )
}
