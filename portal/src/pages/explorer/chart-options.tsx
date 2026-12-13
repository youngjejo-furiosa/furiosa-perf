// Chart options (D54, D55; slice 4 task 3): one fold inside Chart, under the X axis row, closed at first. Its closed
// row reads "Chart options" and names what is inside (question 7). Inside, the rows the page hands it, in order, each
// a chip row (question 6; two chips share the row, as X axis's do), or the kit's Select where its chips do not fit the
// column (AS_SELECT). A row that does not apply stays in place, disabled, its chosen value still showing, with its
// reason under it as a plain description that also describes the control. Pure drawing: the rows and what a choice writes come from options.ts.
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import { optionsSummary, type OptionKey, type OptionRow } from '../../domain/explorer/options'
import './chart-options.css'

export interface ChartOptionsProps {
  rows: readonly OptionRow[]
  open: boolean
  onOpenChange(open: boolean): void
  onOption(key: OptionKey, value: string): void
}

const TITLE = 'Chart options'

// The rows whose chips are wider than the 20rem column (question 6: such a row becomes a Select). Measured at 1440 in
// the browser check (scripts/explorer-options.mjs, "fit"): the three text-only chips are wider than the column.
export const AS_SELECT: ReadonlySet<OptionKey> = new Set<OptionKey>(['overlay'])

export function ChartOptions({ rows, open, onOpenChange, onOption }: ChartOptionsProps): React.JSX.Element {
  return (
    <Collapsible className="chart-options" open={open} onOpenChange={onOpenChange}>
      <CollapsibleTrigger>
        {open ? (
          TITLE
        ) : (
          <span className="chart-options-title">
            <span>{TITLE}</span>
            <span className="chart-options-summary">{optionsSummary(rows)}</span>
          </span>
        )}
      </CollapsibleTrigger>
      <CollapsibleContent>
        <FieldGroup>
          {rows.map((row) =>
            AS_SELECT.has(row.key) ? (
              <OptionSelect key={row.key} row={row} onOption={onOption} />
            ) : (
              <ChipRow
                key={row.key}
                label={row.label}
                options={row.choices}
                value={row.value}
                // Two choices share the row, as the X axis row above does.
                fullWidth={row.choices.length === 2}
                disabled={!row.applies}
                note={row.reason}
                onChange={(value) => onOption(row.key, value)}
              />
            ),
          )}
        </FieldGroup>
      </CollapsibleContent>
    </Collapsible>
  )
}

// A row as the kit's Select: labelled, its value shown, disabled with its reason where it does not apply.
function OptionSelect({ row, onOption }: { row: OptionRow; onOption: ChartOptionsProps['onOption'] }): React.JSX.Element {
  const id = useId()
  const why = row.reason === undefined ? undefined : `${id}-why`
  return (
    <Field>
      <FieldLabel htmlFor={id}>{row.label}</FieldLabel>
      <Select
        value={row.value}
        disabled={!row.applies}
        onValueChange={(value) => {
          if (row.applies && row.choices.some((c) => c.value === value)) onOption(row.key, value)
        }}
      >
        <SelectTrigger id={id} aria-describedby={why}>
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
      {why !== undefined && <FieldDescription id={why}>{row.reason}</FieldDescription>}
    </Field>
  )
}
