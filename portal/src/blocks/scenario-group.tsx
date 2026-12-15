// The Scenario group of RNGD vs GPU (D99; summary.js:45-49) and Releases (slice 6 D128; releases.js:16-33): Task as
// chips, Shape, then SLO and Rack power for the metrics that use them. Each comes and goes with the metric, as built
// (D99: Explorer's "greyed with a reason" is not applied here). Server power, folded, is its own card after this one,
// as Explorer's. Lifted from RNGD vs GPU (slice 6 D146), generic over the page's keys: the shape reports with its
// control's key, a number field with its own. Pure drawing: the controls come from the page's domain module.
import { Field, FieldLabel } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { EVERY_DIGIT } from './server-power-fields'
import { ShapePicker } from './shape-picker'
import { TaskChips } from './task-chips'
import { TypedNumberField } from './typed-number-field'
import type { NumberControl, SelectControl } from '../domain/controls'
import { shapeChoices } from '../domain/run-method'
import type { TaskId } from '../domain/scenario'

// What the group draws: the shape select, and SLO and Rack power where the metric uses them.
export interface ScenarioControls<S extends string = string, N extends string = string> {
  shape: SelectControl<S>
  slo: NumberControl<N> | undefined
  rack: NumberControl<N> | undefined
}

export interface ScenarioGroupProps<S extends string, N extends string> {
  controls: ScenarioControls<S, N>
  tasks: readonly TaskId[]
  task: TaskId | undefined
  // A task chip reports 'task'; the shape, its control's key.
  onSelect(key: 'task' | S, value: string): void
  // null: the field was emptied. With a typed figure, the address it was typed on (TypedNumberField): the page writes
  // it only there, so an edit left pending across Back never lands on another entry (Codex #13 on the slice 6 plan).
  onNumber(key: N, value: number | null, typedAt?: string): void
  // The address the group is drawn on (the store's, written out).
  at?: string
}

export function ScenarioGroup<S extends string, N extends string>({ controls: c, tasks, task, onSelect, onNumber, at }: ScenarioGroupProps<S, N>): React.JSX.Element {
  return (
    <>
      <TaskChips tasks={tasks} value={task} onChange={(t) => onSelect('task', t)} />
      <ShapePicker
        label={c.shape.label}
        shapes={shapeChoices(c.shape.options.map((o) => o.value), task ?? '')}
        value={c.shape.value}
        onChange={(v) => onSelect(c.shape.key, v)}
      />
      {c.slo && <NumberRow control={c.slo} step={1} at={at} onNumber={onNumber} />}
      {c.rack && <NumberRow control={c.rack} step={0.1} at={at} onNumber={onNumber} />}
    </>
  )
}

// SLO or Rack power: a number field, as Explorer's (no clamp: a typed 0 or below is passed on, so the page drops the key
// and the default shows; every digit shown).
function NumberRow<N extends string>({ control, step, at, onNumber }: { control: NumberControl<N>; step: number; at?: string | undefined; onNumber: (key: N, value: number | null, typedAt?: string) => void }) {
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
