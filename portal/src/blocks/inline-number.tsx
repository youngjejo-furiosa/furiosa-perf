// A number field in a bar of settings, its label before it and its unit after: "SLO [20] tok/s per user" (layout plan,
// task 4). The unit describes the field, so it is heard with it. Its width never changes; with no figure given, its place
// is kept and nothing is drawn, so what comes after it on the bar holds still.
// ui-kit-gap: a NumberField with its label and unit in its row (kit ask K70).
import { useId } from 'react'
import { TypedNumberField } from './typed-number-field'
import './inline-number.css'

export type InlineNumberProps = Omit<React.ComponentProps<typeof TypedNumberField>, 'id' | 'aria-describedby' | 'className' | 'value'> & {
  label: string
  unit: string
  // Undefined: not used here, so not drawn. `name` marks its place for the checks.
  value: number | undefined
  name: string
}

export function InlineNumber({ label, unit, value, name, ...field }: InlineNumberProps): React.JSX.Element {
  const id = useId()
  if (value === undefined)
    return (
      <span aria-hidden="true" className="inline-number inline-number-none" data-not-drawn={name}>
        <span className="inline-number-words">{label}</span>
        <span className="inline-number-field" />
        <span className="inline-number-words">{unit}</span>
      </span>
    )
  return (
    <span className="inline-number">
      <label className="inline-number-words" htmlFor={id}>
        {label}
      </label>
      <TypedNumberField {...field} aria-describedby={`${id}-unit`} className="inline-number-field" data-control={name} decrementLabel={`Decrease ${label}`} id={id} incrementLabel={`Increase ${label}`} value={value} />
      <span className="inline-number-words" id={`${id}-unit`}>
        {unit}
      </span>
    </span>
  )
}
