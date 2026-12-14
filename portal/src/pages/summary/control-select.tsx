// One of RNGD vs GPU's selects in the column (RNGD, Compare with, Devices): the kit's Select in a Field, its label above
// it naming the trigger and the list it opens, as Explorer's column draws a select (text-only-run.tsx). Pure drawing:
// the control comes from page.ts (summaryControls), and a choice is reported with its key; the page checks the value
// and writes it (selectPatch). A control with nothing to choose (no RNGD platform at the shape) is drawn disabled,
// reading "None", as the old page drew an empty select.
import { Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import type { SelectControl, SelectKey } from '../../domain/summary/page'

export interface ControlSelectProps {
  control: SelectControl
  onChange(key: SelectKey, value: string): void
}

export function ControlSelect({ control: c, onChange }: ControlSelectProps): React.JSX.Element {
  const id = useId()
  const empty = c.options.length === 0
  return (
    <Field>
      <FieldLabel htmlFor={id}>{c.label}</FieldLabel>
      <Select disabled={empty} value={c.value} onValueChange={(value) => onChange(c.key, value)}>
        <SelectTrigger data-control={c.key} id={id}>
          <SelectValue placeholder="None" />
        </SelectTrigger>
        <SelectContent aria-label={c.label}>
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
