// Explorer's first control group, Model and scenario (structure doc; D28): Task as chips, Model as a searchable
// list, Shape beside SLO. It draws a resolved scenario and reports choices; ExplorerPage turns them into the address.
import { Field, FieldLabel, Grid } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { ModelCombobox } from '../../blocks/model-combobox'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { ShapePicker } from '../../blocks/shape-picker'
import { TaskChips } from '../../blocks/task-chips'
import { TypedNumberField } from '../../blocks/typed-number-field'
import type { SettingUse } from '../../domain/explorer/setting-use'
import type { ExplorerScenario } from '../../domain/explorer/state'
import { shapeChoices } from '../../domain/run-method'
import type { TaskId } from '../../domain/scenario'

export interface ModelScenarioGroupProps {
  scenario: ExplorerScenario
  // Whether the SLO is used by what the page draws (settingUse; slice 8, the seam for round 4): not used, it is marked
  // data-unused in place, keeps its value and still works.
  use: Pick<SettingUse, 'slo'>
  onTask(task: TaskId): void
  onModel(model: string): void
  onShape(shape: string): void
  // null: the field was emptied. With a typed SLO, the address it was typed on: the page writes it only there
  // (TypedNumberField; follow-up, 14 Dec).
  onSlo(slo: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out).
  at?: string
}

export function ModelScenarioGroup({ scenario: s, use, onTask, onModel, onShape, onSlo, at }: ModelScenarioGroupProps): React.JSX.Element {
  const id = useId()
  return (
    <>
      {/* Every task with runs can be chosen; one not rebuilt yet says so in the main column (D13). */}
      <TaskChips tasks={s.tasks} value={s.task} onChange={onTask} />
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
        <Field data-unused={use.slo.applies ? undefined : ''}>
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
