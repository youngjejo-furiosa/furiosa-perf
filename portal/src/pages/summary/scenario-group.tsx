// RNGD vs GPU's Scenario group (D99; summary.js:45-49): Task as chips, Shape, then SLO and Rack power for the metrics
// that use them. Each comes and goes with the metric, as built (D99: Explorer's "greyed with a reason" is not applied
// here). Server power, folded, is its own card after this one, as Explorer's (slice 5 task 7; summary-page.tsx). Pure
// drawing: the controls come from page.ts.
import { Field, FieldLabel } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { ShapePicker } from '../../blocks/shape-picker'
import { TaskChips } from '../../blocks/task-chips'
import { TypedNumberField } from '../../blocks/typed-number-field'
import { shapeChoices } from '../../domain/run-method'
import type { TaskId } from '../../domain/scenario'
import type { NumberControl, SelectKey, SummaryControls } from '../../domain/summary/page'

export interface ScenarioGroupProps {
  controls: SummaryControls
  tasks: readonly TaskId[]
  task: TaskId | undefined
  onSelect(key: SelectKey, value: string): void
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField).
  onNumber(key: 'slo' | 'rack', value: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out).
  at?: string
}

export function ScenarioGroup({ controls: c, tasks, task, onSelect, onNumber, at }: ScenarioGroupProps): React.JSX.Element {
  return (
    <>
      <TaskChips tasks={tasks} value={task} onChange={(t) => onSelect('task', t)} />
      <ShapePicker
        label={c.shape.label}
        shapes={shapeChoices(c.shape.options.map((o) => o.value), task ?? '')}
        value={c.shape.value}
        onChange={(v) => onSelect('scen', v)}
      />
      {c.slo && <NumberRow control={c.slo} step={1} at={at} onNumber={onNumber} />}
      {c.rack && <NumberRow control={c.rack} step={0.1} at={at} onNumber={onNumber} />}
    </>
  )
}

// SLO or Rack power: a number field, as Explorer's (no clamp: a typed 0 or below is passed on, so the page drops the key
// and the default shows; every digit shown).
function NumberRow({ control, step, at, onNumber }: { control: NumberControl; step: number; at?: string; onNumber: ScenarioGroupProps['onNumber'] }) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{control.label}</FieldLabel>
      <TypedNumberField
        id={id}
        min={0}
        step={step}
        formatOptions={EVERY_DIGIT}
        value={control.value}
        at={at}
        onValueChange={(v, typedAt) => onNumber(control.key, v, typedAt)}
      />
    </Field>
  )
}
