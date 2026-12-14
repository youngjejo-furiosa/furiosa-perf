// The text-only run (D68, D69): how Image + text draws each run's Text run beside it. It moved from the Chart options
// fold into Compare, under the views (chart controls placement, option A; designer, 14 Dec): it says what is compared,
// not how the chart is shown. It is drawn on Image + text only, where it applies; elsewhere there is no row. The kit's
// Select, as the fold had it (its three choices are wider than the column as chips; slice 4 task 3). Pure drawing:
// the row and what a choice writes come from options.ts.
import { Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { chartOptions, type OptionKey, type OptionRow } from '../../domain/explorer/options'
import type { ExplorerScenario } from '../../domain/explorer/state'

// The row, where it applies (Image + text); undefined elsewhere, so nothing is drawn.
export function textOnlyRow(s: ExplorerScenario): OptionRow | undefined {
  const row = chartOptions(s).find((r) => r.key === 'overlay')
  return row?.applies ? row : undefined
}

export interface TextOnlyRunProps {
  row: OptionRow
  onOption(key: OptionKey, value: string): void
}

export function TextOnlyRun({ row, onOption }: TextOnlyRunProps): React.JSX.Element {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{row.label}</FieldLabel>
      <Select
        value={row.value}
        onValueChange={(value) => {
          if (row.choices.some((c) => c.value === value)) onOption(row.key, value)
        }}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent aria-label={row.label}>
          {row.choices.map((c) => (
            <SelectItem key={c.value} value={c.value}>
              {c.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
