// A select in a page's column (lifted out of RNGD vs GPU in slice 7, D122; Releases' Devices takes it too): the kit's
// Select in a Field, its label above it naming the trigger and the list it opens, as Explorer's column draws a select
// (text-only-run.tsx). Pure drawing: the control comes from the page's domain module, and a choice is reported with
// its key, as the kit reported it; the page checks the value and writes it. An option whose value is '' is an option
// like any other (Data's "All": the kit's Select shows, marks and reports it, by pointer, keys and type-ahead; probed in
// Chrome on kit 0.1.0, reports/slice-7-task-2.md). A control with nothing to choose (RNGD vs GPU's RNGD with no platform
// at the shape) is drawn disabled, reading "None", as the old page drew an empty select. The trigger carries the key in
// `data-control`, for the checks.
import { Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import type { SelectControl } from '../domain/controls'

// What a select with nothing to choose reads (ControlSelect, ViewBarControl).
export const NO_CHOICE = 'None'

export interface ControlSelectProps<K extends string> {
  // `said`: its spoken name, where the label drawn is short for it ("Shape" for "Shape (ISL / OSL)").
  control: SelectControl<K> & { said?: string | undefined }
  onChange(key: K, value: string): void
}

export function ControlSelect<K extends string>({ control: c, onChange }: ControlSelectProps<K>): React.JSX.Element {
  const id = useId()
  const empty = c.options.length === 0
  return (
    <Field>
      <FieldLabel htmlFor={id}>{c.label}</FieldLabel>
      <Select disabled={empty} value={c.value} onValueChange={(value) => onChange(c.key, value)}>
        <SelectTrigger data-control={c.key} id={id} {...(c.said === undefined ? {} : { 'aria-label': c.said })}>
          <SelectValue placeholder={NO_CHOICE} />
        </SelectTrigger>
        <SelectContent aria-label={c.said ?? c.label}>
          {c.options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
