import { useId } from 'react'
import { Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import type { ShapeChoice } from '../domain/run-method'

export interface ShapePickerProps {
  // Every shape of the run, in the run's order, as the old tiles name them (run.js:70).
  shapes: readonly ShapeChoice[]
  // The shape shown; none when the run has no shape.
  value: string | undefined
  onChange(shape: string): void
  // The control's name, on the trigger's label and on the list the kit opens. Explorer: "Shape (ISL / OSL)".
  label?: string
}

// The shape control of Run details and Explorer: the kit's dropdown in a Field labelled "Shape" (the designer's
// choice, as a run's list of shapes is long). Each option is the shape's label as the old tile's first line wrote it,
// in the run's order (run.js:70). Nothing for a run with no shape: the old page drew no tile then.
export function ShapePicker({ shapes, value, onChange, label = 'Shape' }: ShapePickerProps): React.JSX.Element | null {
  const id = useId()
  if (!shapes.some((s) => s.key === value)) return null
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        {/* The trigger is named by the label; the list the kit opens is not, so it is named here too (Codex review). */}
        <SelectContent aria-label={label}>
          {shapes.map((s) => (
            <SelectItem key={s.key} value={s.key}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
