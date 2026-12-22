// Server power, one figure per hardware (structure doc, POWER AND COST), as rows that are always shown (feedback round
// 1, F11; designer, 15 Dec, question 3: "always open, each figure with kW"): a row per family, its label, a number
// field and "kW" after it, lined up as the kit's field-rows pattern does, then one line under the rows saying which
// figures are placeholders. The line describes every field, so it is read with each. Steps of 0.1 kW, as the old
// fields (common.js:157). A typed 0 or a figure below zero is passed on, not clamped to 0.1: the page then drops the
// key and the default shows, as the old page did (common.js:466). The kit's min would clamp it, so the field's floor is
// 0, which the page never keeps.
//
// Explorer's Power and cost adds its rack power row to the same set of rows (`after`, a PowerRow) and its own notes
// after the placeholder line (`notes`).
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@furiosa-ai/ui-kit/components'
import { useId, type ReactNode } from 'react'
import type { PowerFamily } from '../domain/server-power'
import { TypedNumberField } from './typed-number-field'
import './server-power-fields.css'

// The field shows the figure the page computes with, at every digit (the old inputs held the full value,
// common.js:157-158); the kit's default format stops at three decimals (Codex, task 11).
export const EVERY_DIGIT: Intl.NumberFormatOptions = { maximumFractionDigits: 20 }

export interface PowerRowProps {
  // The field's id, from the caller's own useId (so the rows add no id of their own to the page's sequence: an
  // exported picture's ids follow that sequence, and stay byte-equal).
  id: string
  label: string
  kw: number
  // The address the row is drawn on; a typed figure goes with the address it was typed on (TypedNumberField), so a
  // late blur after a Back cannot write it onto the entry Back reached (follow-up, 14 Dec).
  at?: string | undefined
  // The ids of what else describes the field (a note under the rows), after its unit.
  describedBy?: string | undefined
  // null: the field was emptied.
  onChange(kw: number | null, typedAt?: string): void
  // The figure is not used by what the page draws (Explorer's settingUse; slice 8): the row is not drawn (D168). Drawn
  // by default.
  unused?: boolean
}

// One row: the label, the number field, and "kW" after it. ui-kit-gap: the kit's NumberField has no unit of its own
// (its formatOptions take only the units ECMA-402 sanctions, and a kilowatt is not one), so the unit is a span after
// the field, in the place the field-rows pattern gives a read-out, and it describes the field (kit ask K70).
export function PowerRow({ id, label, kw, at, describedBy, onChange, unused = false }: PowerRowProps): React.JSX.Element | null {
  const unitId = `${id}-unit`
  if (unused) return null
  return (
    <Field orientation="horizontal">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <TypedNumberField
        aria-describedby={describedBy ? `${unitId} ${describedBy}` : unitId}
        id={id}
        min={0}
        formatOptions={EVERY_DIGIT}
        step={0.1}
        value={kw}
        at={at}
        onValueChange={onChange}
      />
      <span className="server-power-unit" id={unitId}>
        kW
      </span>
    </Field>
  )
}

export interface ServerPowerFieldsProps {
  figures: readonly { family: PowerFamily; name: string; kw: number; placeholder: boolean }[]
  // The address the fields are drawn on (PowerRow).
  at?: string | undefined
  // null: the field was emptied.
  onChange(family: PowerFamily, kw: number | null, typedAt?: string): void
  // The id of what names the fields in place of their own legend: RNGD vs GPU's and Releases' card title, "Server
  // power". Without it, the legend is drawn (Explorer, whose card is "Power and cost").
  labelledBy?: string
  // Rows after the server rows, in the same set (Explorer's rack power).
  after?: ReactNode
  // Notes after the placeholder line (Explorer's rack power and cost lines).
  notes?: ReactNode
  // The server figures are not used by what the page draws (Explorer's settingUse; slice 8): the server rows, their
  // legend and the placeholder line are not drawn (D168); `after` and `notes` still are. Drawn by default.
  unused?: boolean
}

export function ServerPowerFields({ figures, at, onChange, labelledBy, after, notes, unused = false }: ServerPowerFieldsProps): React.JSX.Element {
  const id = useId()
  const placeholders = unused ? [] : figures.filter((f) => f.placeholder).map((f) => f.name)
  const lineId = `${id}-line`
  return (
    <div className="server-power-fields">
      {!unused && (
        <FieldSet aria-labelledby={labelledBy}>
          {labelledBy === undefined && <FieldLegend variant="label">Server power</FieldLegend>}
          <FieldGroup className="server-power-rows">
            {figures.map((f) => (
              <PowerRow
                key={f.family}
                id={`${id}-${f.family}`}
                label={f.name}
                kw={f.kw}
                at={at}
                describedBy={placeholders.length ? lineId : undefined}
                onChange={(kw, typedAt) => onChange(f.family, kw, typedAt)}
              />
            ))}
          </FieldGroup>
        </FieldSet>
      )}
      {after}
      {placeholders.length > 0 && (
        <FieldDescription id={lineId}>
          Per 8-card server. {placeholders.join(' and ')} {placeholders.length === 1 ? 'is a placeholder figure' : 'are placeholder figures'}.
        </FieldDescription>
      )}
      {notes}
    </div>
  )
}
