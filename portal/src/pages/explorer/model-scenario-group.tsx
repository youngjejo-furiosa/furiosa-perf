// Explorer's first control group, Model and scenario (structure doc; D28): Task as chips, Model as a searchable
// list, Shape beside SLO. On Embedding and Rerank (slice 8, D153; P1 b, the designer, 22 Dec) "Request" and "Input
// length" take that row, two selects of fixed widths (model-scenario-group.css), and SLO is not drawn (D168). It draws
// a resolved scenario and reports choices; ExplorerPage turns them into the address.
import { Field, FieldLabel, Grid } from '@furiosa-ai/ui-kit/components'
import { useId } from 'react'
import { ControlSelect } from '../../blocks/control-select'
import { ModelCombobox } from '../../blocks/model-combobox'
import { EVERY_DIGIT } from '../../blocks/server-power-fields'
import { ShapePicker } from '../../blocks/shape-picker'
import { TaskChips } from '../../blocks/task-chips'
import { TypedNumberField } from '../../blocks/typed-number-field'
import type { SettingUse } from '../../domain/explorer/setting-use'
import type { ExplorerScenario } from '../../domain/explorer/state'
import { shapeChoices } from '../../domain/run-method'
import type { TaskId } from '../../domain/scenario'
import type { SelectControl } from '../../domain/controls'
import './model-scenario-group.css'

// Embedding and Rerank's row (slice 8, D153): the Request and Input length selects, built by the page from the pooling
// view (pooling-view.tsx poolRow); a choice is reported with its key and raw value.
export interface PoolRow {
  request: SelectControl<'batch'>
  length: SelectControl<'len'>
  onChange(key: 'batch' | 'len', value: string): void
}

export interface ModelScenarioGroupProps {
  scenario: Pick<ExplorerScenario, 'tasks' | 'task' | 'models' | 'model' | 'shapes' | 'shape' | 'slo'>
  // Embedding and Rerank: Request and Input length in Shape's place.
  pool?: PoolRow
  // Whether the SLO is used by what the page draws (settingUse; slice 8): not used, it is not drawn (D168). Its value
  // stays in the address.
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

export function ModelScenarioGroup({ scenario: s, pool, use, onTask, onModel, onShape, onSlo, at }: ModelScenarioGroupProps): React.JSX.Element {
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
      <Grid columns={2} gap="sm" className={pool ? 'model-scenario-pool-row' : undefined}>
        {pool ? (
          <>
            <ControlSelect control={pool.request} onChange={pool.onChange} />
            <ControlSelect control={pool.length} onChange={pool.onChange} />
          </>
        ) : (
          <ShapePicker
            label="Shape · ISL / OSL"
            shapes={shapeChoices(s.shapes, s.task ?? '')}
            value={s.shape}
            onChange={onShape}
          />
        )}
        {use.slo.applies && (
          <Field>
            <FieldLabel htmlFor={`${id}-slo`}>SLO · tok/s per user</FieldLabel>
            {/* No clamp to 1: as on the old page (explorer.js:260), a typed figure above zero is kept, and 0 or below
                is passed on so the page drops the key and the default shows. The kit's min would clamp it. Every digit is
                shown, as the old input showed the value in use (common.js:284-285). */}
            <TypedNumberField id={`${id}-slo`} min={0} step={1} formatOptions={EVERY_DIGIT} value={s.slo} at={at} onValueChange={onSlo} />
          </Field>
        )}
      </Grid>
    </>
  )
}
