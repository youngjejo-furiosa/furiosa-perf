// Explorer's first control group, Model and scenario (structure doc; D28): Task as chips, Model as a searchable
// list, Shape beside SLO. It draws a resolved scenario and reports choices; ExplorerPage turns them into the address.
import { Field, FieldLabel, Grid } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import { ModelCombobox } from '../../blocks/model-combobox'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { ShapePicker } from '../../blocks/shape-picker'
import { TypedNumberField } from '../../blocks/typed-number-field'
import type { ExplorerScenario } from '../../domain/explorer/state'
import { shapeChoices } from '../../domain/run-method'
import { TASKS, type TaskId } from '../../domain/scenario'

export interface ModelScenarioGroupProps {
  scenario: ExplorerScenario
  onTask(task: TaskId): void
  onModel(model: string): void
  onShape(shape: string): void
  // null: the field was emptied. With a typed SLO, the address it was typed on: the page writes it only there
  // (TypedNumberField; follow-up, 14 Dec).
  onSlo(slo: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out).
  at?: string
}

const taskLabel = (task: TaskId) => TASKS.find((t) => t.id === task)?.label ?? task

export function ModelScenarioGroup({ scenario: s, onTask, onModel, onShape, onSlo, at }: ModelScenarioGroupProps): React.JSX.Element {
  const id = useId()
  return (
    <>
      {/* Every task with runs can be chosen; one not rebuilt yet says so in the main column (D13). */}
      <ChipRow
        label="Task"
        options={s.tasks.map((t) => ({ value: t, label: taskLabel(t) }))}
        value={s.task ?? ''}
        onChange={(value) => {
          const next = s.tasks.find((t) => t === value)
          if (next !== undefined) onTask(next)
        }}
      />
      <Field>
        <FieldLabel htmlFor={`${id}-model`}>Model</FieldLabel>
        <ModelCombobox
          id={`${id}-model`}
          items={s.models.map((m) => ({ value: m.value, label: m.label }))}
          value={s.model}
          onValueChange={onModel}
        />
      </Field>
      <Grid columns={2} gap="sm">
        <ShapePicker
          label="Shape · ISL / OSL"
          shapes={shapeChoices(s.shapes, s.task ?? '')}
          value={s.shape}
          onChange={onShape}
        />
        <Field>
          <FieldLabel htmlFor={`${id}-slo`}>SLO · tok/s per user</FieldLabel>
          {/* No clamp to 1: as on the old page (explorer.js:260), a typed figure above zero is kept, and 0 or below
              is passed on so the page drops the key and the default shows. The kit's min would clamp it. Every digit is
              shown, as the old input showed the value in use (common.js:284-285). */}
          <TypedNumberField id={`${id}-slo`} min={0} step={1} formatOptions={EVERY_DIGIT} value={s.slo} at={at} onValueChange={onSlo} />
        </Field>
      </Grid>
    </>
  )
}
