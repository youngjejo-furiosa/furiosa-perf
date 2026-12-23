// A labelled number field, with its unit after it where it has one: "Rack power", the field, "kW" (the writing rule,
// separator.ts: the unit follows the field; the SLO's does not fit there, so its label holds it, slo.ts). The unit describes the field, so it is heard with it.
// ui-kit-gap: the kit's NumberField has no unit of its own (kit ask K70), as Server power's rows (server-power-fields.tsx).
import { Field, FieldLabel } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { TypedNumberField } from './typed-number-field'
import './number-with-unit.css'

export type NumberWithUnitProps = Omit<React.ComponentProps<typeof TypedNumberField>, 'id' | 'aria-describedby'> & {
  label: string
  unit?: string | undefined
}

export function NumberWithUnit({ label, unit, ...field }: NumberWithUnitProps): React.JSX.Element {
  const id = useId()
  const unitId = `${id}-unit`
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="number-with-unit">
        <TypedNumberField {...field} id={id} aria-describedby={unit === undefined ? undefined : unitId} />
        {unit !== undefined && (
          <span className="number-with-unit-unit" id={unitId}>
            {unit}
          </span>
        )}
      </div>
    </Field>
  )
}
