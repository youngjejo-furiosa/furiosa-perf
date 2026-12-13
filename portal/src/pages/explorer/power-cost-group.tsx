// Explorer's fourth control group, Power and cost (structure doc, POWER AND COST; D28; Codex 11): server power per
// hardware, rack power, and a placeholder line for cost. Rack power is used only by the rack capacity chart, which is
// not rebuilt yet (slice 4), so it is shown as not used yet, with that reason; its figure still follows the address
// by the old rule (15 kW, or a `rack` above zero). Closed, the group shows its values (PowerCostSummary).
import { Field, FieldDescription, FieldLabel, NumberField } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { ServerPowerFields } from '../../blocks/server-power-fields'
import { powerSummary, type PowerFamily, type PowerFigures } from '../../domain/server-power'
import './power-cost-group.css'

export interface PowerCostGroupProps {
  power: PowerFigures
  // null: the field was emptied.
  onPower(family: PowerFamily, kw: number | null): void
}

export function PowerCostGroup({ power, onPower }: PowerCostGroupProps): React.JSX.Element {
  const id = useId()
  return (
    <>
      <ServerPowerFields figures={power.server} onChange={onPower} />
      <Field>
        <FieldLabel htmlFor={`${id}-rack`}>Rack power · kW</FieldLabel>
        <NumberField aria-describedby={`${id}-rack-why`} disabled id={`${id}-rack`} value={power.rack} />
        <FieldDescription id={`${id}-rack-why`}>Not used yet: the rack capacity chart is not rebuilt.</FieldDescription>
      </Field>
      <FieldDescription>Cost inputs for TCO come with the TCO design, later.</FieldDescription>
    </>
  )
}

// The values on the closed group's title row (the structure doc: "its current values stay readable").
export function PowerCostSummary({ power }: { power: PowerFigures }): React.JSX.Element {
  return (
    <>
      {powerSummary(power).map((line) => (
        <span key={line} className="power-cost-summary-line">
          {line}
        </span>
      ))}
    </>
  )
}
