// Explorer's third control group, Chart (structure doc, CHART; D15, D28): "Y axis · metric" as the kit's Select with
// one group per kind of metric and "Cost (TCO) or custom…" last, after a rule, which draws the address's formula and
// opens the formula panel under the chart (slice 4 task 7, D64); "X axis" as two chips sharing the row. Both come from the one metric list (domain/metrics.ts). Under them, the Chart options
// fold (slice 4 task 3, D54), when the page hands it its rows.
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
import { AXES, isYChoice, metricGroups, type AxisId, type MetricDef } from '../../domain/metrics'
import { ChartOptions, type ChartOptionsProps } from './chart-options'

export interface ChartGroupProps {
  y: MetricDef
  x: AxisId
  onY(metric: string): void
  onX(axis: string): void
  // The Chart options fold (D54): its rows, whether it is open, and a choice.
  options?: ChartOptionsProps
}

const Y_LABEL = 'Y axis · metric'

export function ChartGroup({ y, x, onY, onX, options }: ChartGroupProps): React.JSX.Element {
  const id = useId()
  return (
    <>
      <Field>
        <FieldLabel htmlFor={`${id}-y`}>{Y_LABEL}</FieldLabel>
        <Select
          value={y.id}
          onValueChange={(next) => {
            if (isYChoice(next)) onY(next)
          }}
        >
          <SelectTrigger id={`${id}-y`}>
            <SelectValue />
          </SelectTrigger>
          {/* The trigger is named by the label; the list the kit opens is named here too, as ShapePicker's. */}
          <SelectContent aria-label={Y_LABEL}>
            {metricGroups().map((g) =>
              g.metrics.length === 1 && g.metrics[0]!.label === g.group ? (
                // A group whose one entry has the group's own name (Power): no heading over it, which would only say
                // the name twice; a rule sets it apart from the group above, as Custom's does.
                <Fragment key={g.group}>
                  <SelectSeparator />
                  <SelectItem value={g.metrics[0]!.id}>{g.metrics[0]!.label}</SelectItem>
                </Fragment>
              ) : g.group !== 'Custom' ? (
                <SelectGroup key={g.group} aria-labelledby={`${id}-${g.group}`}>
                  <SelectLabel id={`${id}-${g.group}`}>{g.group}</SelectLabel>
                  {g.metrics.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : (
                // "Cost (TCO) or custom…": last and alone, after a rule, with no heading (the structure doc). While Y is
                // custom the trigger shows these words too; the chart's axis title gives the formula's name.
                <Fragment key={g.group}>
                  <SelectSeparator />
                  {g.metrics.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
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
      {options && <ChartOptions {...options} />}
    </>
  )
}
