// Server power, one figure per hardware (structure doc, POWER AND COST): a number field per family, lined up as the
// kit's field-rows pattern does, with one line under the list saying which figures are placeholders. The line
// describes every field, so it is read with each. Steps of 0.1 kW, as the old fields (common.js:157). A typed 0 or
// a figure below zero is passed on, not clamped to 0.1: the page then drops the key and the default shows, as the old
// page did (common.js:466). The kit's min would clamp it, so the field's floor is 0, which the page never keeps.
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import type { PowerFamily, PowerFigures } from '../domain/server-power'
import { TypedNumberField } from './typed-number-field'
import './server-power-fields.css'

// The field shows the figure the page computes with, at every digit (the old inputs held the full value,
// common.js:157-158); the kit's default format stops at three decimals (Codex, task 11).
export const EVERY_DIGIT: Intl.NumberFormatOptions = { maximumFractionDigits: 20 }

export interface ServerPowerFieldsProps {
  figures: PowerFigures['server']
  // The address the fields are drawn on; a typed figure goes with the address it was typed on (TypedNumberField), so a
  // late blur after a Back cannot write it onto the entry Back reached (follow-up, 14 Dec).
  at?: string | undefined
  // null: the field was emptied.
  onChange(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The id of what names the fields in place of their own legend: RNGD vs GPU's fold, whose trigger already reads
  // "Server power · kW" (slice 5 task 6). Without it, the legend is drawn (Explorer).
  labelledBy?: string
}

export function ServerPowerFields({ figures, at, onChange, labelledBy }: ServerPowerFieldsProps): React.JSX.Element {
  const id = useId()
  const placeholders = figures.filter((f) => f.placeholder).map((f) => f.name)
  const lineId = `${id}-line`
  return (
    <FieldSet aria-labelledby={labelledBy}>
      {labelledBy === undefined && <FieldLegend variant="label">Server power · kW</FieldLegend>}
      <FieldGroup className="server-power-fields">
        {figures.map((f) => (
          <Field key={f.family} orientation="horizontal">
            <FieldLabel htmlFor={`${id}-${f.family}`}>{f.name}</FieldLabel>
            <TypedNumberField
              aria-describedby={placeholders.length ? lineId : undefined}
              id={`${id}-${f.family}`}
              min={0}
              formatOptions={EVERY_DIGIT}
              step={0.1}
              value={f.kw}
              at={at}
              onValueChange={(kw, typedAt) => onChange(f.family, kw, typedAt)}
            />
          </Field>
        ))}
      </FieldGroup>
      {placeholders.length > 0 && (
        <FieldDescription id={lineId}>
          Per 8-card server. {placeholders.join(' and ')} {placeholders.length === 1 ? 'is a placeholder figure' : 'are placeholder figures'}.
        </FieldDescription>
      )}
    </FieldSet>
  )
}
