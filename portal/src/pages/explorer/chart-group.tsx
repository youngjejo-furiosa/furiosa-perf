// Explorer's third control group, Chart (structure doc, CHART; D15, D28): "Y axis · metric" as the kit's Select with
// one group per kind of metric and "Cost (TCO) or custom…" last, disabled until its formula panel (slice 4); "X axis"
// as two chips sharing the row. Both come from the one metric list (domain/metrics.ts). Chart options are slice 4's.
import {
  Field,
  FieldLabel,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@furiosa-ai/ui-kit/components'
import { Fragment, useId } from 'react'
import { ChipRow } from '../../blocks/chip-row'
import { AXES, findMetric, metricGroups, type AxisId, type MetricDef } from '../../domain/metrics'

export interface ChartGroupProps {
  y: MetricDef
  x: AxisId
  onY(metric: string): void
  onX(axis: string): void
}

const Y_LABEL = 'Y axis · metric'

export function ChartGroup({ y, x, onY, onX }: ChartGroupProps): React.JSX.Element {
  const id = useId()
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-y`}>{Y_LABEL}</FieldLabel>
        <Select
          value={y.id}
          onValueChange={(next) => {
            if (findMetric(next)?.built) onY(next)
          }}
        >
          <SelectTrigger id={`${id}-y`}>
            <SelectValue />
          </SelectTrigger>
          {/* The trigger is named by the label; the list the kit opens is named here too, as ShapePicker's. */}
          <SelectContent aria-label={Y_LABEL}>
            {metricGroups().map((g) =>
              g.metrics.length === 1 && g.metrics[0]!.label === g.group && g.metrics[0]!.built ? (
                // A group whose one entry has the group's own name (Power): no heading over it, which would only say
                // the name twice; a rule sets it apart from the group above, as the unbuilt entry's does.
                <Fragment key={g.group}>
                  <SelectSeparator />
                  <SelectItem value={g.metrics[0]!.id}>{g.metrics[0]!.label}</SelectItem>
                </Fragment>
              ) : g.metrics.every((m) => m.built) ? (
                <SelectGroup key={g.group} aria-labelledby={`${id}-${g.group}`}>
                  <SelectLabel id={`${id}-${g.group}`}>{g.group}</SelectLabel>
                  {g.metrics.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : (
                // Not built yet (D13): last, after a rule, shown and not choosable.
                <Fragment key={g.group}>
                  <SelectSeparator />
                  {g.metrics.map((m) => (
                    <SelectItem key={m.id} disabled value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </Fragment>
              ),
            )}
          </SelectContent>
        </Select>
      </Field>
      <ChipRow
        fullWidth
        label="X axis"
        options={(Object.keys(AXES) as AxisId[]).map((a) => ({ value: a, label: AXES[a].label }))}
        value={x}
        onChange={onX}
      />
    </>
  )
}
