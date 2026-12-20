// Explorer's chart bar (chart controls placement, option A; designer, 14 Dec): the Chart group and its Chart options
// fold left the control column for a bar on the chart card, above the title, so the exported picture (title, basis
// lines, curve, rack chart) stays one block under it. In order: "Y axis · metric" (the kit's Select, one group per kind
// of metric and "Cost (TCO) or custom…" last, after a rule, which draws the address's formula and opens the formula
// panel under the chart; slice 4 task 7, D64), "X axis" and "Y scale" as chips, "Rack chart" as the kit's Switch (feedback
// round 1, F27), and "More" holding Scale;
// the page's actions (Export, D71) at its end. Every option row comes from options.ts as the fold had it (D55). "More"
// is drawn only where Scale applies (feedback round 1, F15: Output TPS, Total TPS and Power, dependsOn.deviceCount);
// elsewhere it is not drawn at all, and the Scale row stays in the rows with its asked value and reason, so
// `scale=8card` stays in the address and works again once Y is one of those. Export is in the bar's end slot, so
// nothing moves when "More" comes or goes. Pure drawing: what a choice writes is the page's (CHANGES).
import { SelectGroup, SelectItem, SelectLabel, SelectSeparator } from '@furiosa-ai/ui-kit/components'
import { Fragment, useId, type ReactNode } from 'react'
import { ViewBar, ViewBarChips, ViewBarMenu, ViewBarSelect, ViewBarSwitch } from '../../blocks/view-bar'
import { chartOptions, type OptionKey, type OptionRow } from '../../domain/explorer/options'
import type { ExplorerScenario } from '../../domain/explorer/state'
import { AXES, isYChoice, metricGroups, type AxisId, type MetricDef } from '../../domain/metrics'

export interface ChartBarProps {
  y: MetricDef
  x: AxisId
  onY(metric: string): void
  onX(axis: string): void
  // The bar's option rows (barRows): Y scale, the rack chart and Scale.
  rows: readonly OptionRow[]
  onOption(key: OptionKey, value: string): void
  // At the bar's far end: the Export menu.
  end?: ReactNode
}

const LABEL = 'Chart controls'
const Y_LABEL = 'Y axis · metric'
const MORE = 'More'
// The options drawn on the bar itself; the rest go under "More".
const ON_BAR: ReadonlySet<OptionKey> = new Set<OptionKey>(['yscale', 'rackview'])
const IN_MORE: ReadonlySet<OptionKey> = new Set<OptionKey>(['scale'])
// The on/off options, drawn as a switch (F27): the choice that is on. Off is the row's other choice, its default, which
// removes the key (optionPatch). Any value but "on", rackview=hide and an unknown one included, shows off; the address
// keeps what it asked until the switch is flipped. Y scale stays chips: Linear and Log are two named values, not on
// and off.
const SWITCHES: Readonly<Partial<Record<OptionKey, string>>> = { rackview: 'show' }

// The bar's option rows: options.ts's, but for the text-only run, which is Compare's on Image + text.
export function barRows(s: ExplorerScenario): OptionRow[] {
  return chartOptions(s).filter((r) => ON_BAR.has(r.key) || IN_MORE.has(r.key))
}

export function ChartBar({ y, x, onY, onX, rows, onOption, end }: ChartBarProps): React.JSX.Element {
  // Only the rows that apply (F15): a menu of nothing but disabled items is not drawn.
  const more = rows.filter((r) => IN_MORE.has(r.key) && r.applies)
  return (
    <ViewBar label={LABEL} end={end}>
      <ViewBarSelect
        label={Y_LABEL}
        value={y.id}
        onValueChange={(next) => {
          if (isYChoice(next)) onY(next)
        }}
      >
        <YItems />
      </ViewBarSelect>
      <ViewBarChips
        label="X axis"
        options={(Object.keys(AXES) as AxisId[]).map((a) => ({ value: a, label: AXES[a].label }))}
        value={x}
        onChange={onX}
      />
      {rows
        .filter((r) => ON_BAR.has(r.key))
        .map((r) => {
          const on = SWITCHES[r.key]
          const off = r.choices.find((c) => c.value !== on)?.value
          return on !== undefined && off !== undefined ? (
            <ViewBarSwitch
              key={r.key}
              label={r.label}
              checked={r.value === on}
              disabled={!r.applies}
              reason={r.reason}
              onCheckedChange={(next) => onOption(r.key, next ? on : off)}
            />
          ) : (
            <ViewBarChips
              key={r.key}
              label={r.label}
              options={r.choices}
              value={r.value}
              disabled={!r.applies}
              reason={r.reason}
              onChange={(value) => onOption(r.key, value)}
            />
          )
        })}
      {more.length > 0 && (
        <ViewBarMenu
          label={MORE}
          groups={more.map((r) => ({ key: r.key, label: r.label, choices: r.choices, value: r.value }))}
          onChoose={(key, value) => {
            const row = more.find((r) => r.key === key)
            if (row !== undefined) onOption(row.key, value)
          }}
        />
      )}
    </ViewBar>
  )
}

// The Y list: one group per kind of metric, from the one metric list (domain/metrics.ts).
function YItems(): React.JSX.Element {
  const id = useId()
  return (
    <>
      {metricGroups().map((g) =>
        g.metrics.length === 1 && g.metrics[0]!.label === g.group ? (
          // A group whose one entry has the group's own name (Power): no heading over it, which would only say the
          // name twice; a rule sets it apart from the group above, as Custom's does.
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
    </>
  )
}
