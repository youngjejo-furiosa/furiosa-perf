// Explorer's chart bar (chart controls placement, option A; designer, 14 Dec): the Chart group and its Chart options
// fold left the control column for a bar on the chart card, above the title, so the exported picture (title, basis
// lines, curve, rack chart) stays one block under it. In order: "Y axis · metric" (the kit's Select, one group per kind
// of metric and "Cost (TCO) or custom…" last, after a rule, which draws the address's formula and opens the formula
// panel under the chart; slice 4 task 7, D64), "X axis" and "Y scale" as chips, "Rack chart" as the kit's Switch (feedback
// round 1, F27), and "More" holding Scale;
// the page's actions (Export, D71) at its end. What the bar holds comes from metric-bar.ts (metricBar; slice 8, the seam
// for round 4), its option rows from options.ts as the fold had them (D55). "More"
// is drawn only where Scale applies (feedback round 1, F15: Output TPS, Total TPS and Power, dependsOn.deviceCount);
// elsewhere it is not drawn at all, and the Scale row stays in the rows with its asked value and reason, so
// `scale=8card` stays in the address and works again once Y is one of those. Export is in the bar's end slot, so
// nothing moves when "More" comes or goes. Pure drawing: what a choice writes is the page's (CHANGES).
// Embedding and Rerank (slice 8, D155, D168): one X axis is no choice, so no X chips are drawn; and no option row.
// Their E2EL limit (D157) comes right after the metric, only while the metric takes one; nothing follows it but the
// actions, which keep to the far end, so nothing moves when it comes or goes.
import { SelectGroup, SelectItem, SelectLabel, SelectSeparator } from '@furiosa-ai/ui-kit/components'
import { Fragment, useId, type ReactNode } from 'react'
import { ViewBar, ViewBarChips, ViewBarMenu, ViewBarNumber, ViewBarSelect, ViewBarSwitch } from '../../blocks/view-bar'
import type { MetricBar } from '../../domain/explorer/metric-bar'
import type { OptionKey } from '../../domain/explorer/options'
import { LIMIT_STEP } from '../../domain/pooling/state'

export interface ChartBarProps {
  // What the bar holds (metricBar): the metric select, the X chips and the option rows (Y scale, the rack chart and
  // Scale).
  bar: MetricBar
  // A metric of the bar's list; never a value the list lacks.
  onMetric(metric: string): void
  onX(axis: string): void
  onOption(key: OptionKey, value: string): void
  // Embedding and Rerank's E2EL limit; null: the field was emptied. With a typed figure, the address it was typed on.
  onLimit?(limit: number | null, typedAt?: string): void
  // The address the bar is drawn on (TypedNumberField).
  at?: string
  // At the bar's far end: the Export menu.
  end?: ReactNode
}

const LABEL = 'Chart controls'
const MORE = 'More'
// The options drawn on the bar itself; the rest go under "More".
const ON_BAR: ReadonlySet<OptionKey> = new Set<OptionKey>(['yscale', 'rackview'])
const IN_MORE: ReadonlySet<OptionKey> = new Set<OptionKey>(['scale'])
// The on/off options, drawn as a switch (F27): the choice that is on. Off is the row's other choice, its default, which
// removes the key (optionPatch). Any value but "on", rackview=hide and an unknown one included, shows off; the address
// keeps what it asked until the switch is flipped. Y scale stays chips: Linear and Log are two named values, not on
// and off.
const SWITCHES: Readonly<Partial<Record<OptionKey, string>>> = { rackview: 'show' }

export function ChartBar({ bar, onMetric, onX, onOption, onLimit, at, end }: ChartBarProps): React.JSX.Element {
  const { metric, x, rows, limit } = bar
  // Only the rows that apply (F15): a menu of nothing but disabled items is not drawn.
  const more = rows.filter((r) => IN_MORE.has(r.key) && r.applies)
  // An axis that does not apply is a disabled chip, the first such reason under the chips. Every axis applies on Text.
  const xOff = x.choices.find((c) => !c.applies)
  return (
    <ViewBar label={LABEL} end={end}>
      <ViewBarSelect
        label={metric.label}
        value={metric.value}
        onValueChange={(next) => {
          if (metric.groups.some((g) => g.choices.some((c) => c.value === next))) onMetric(next)
        }}
      >
        <MetricItems groups={metric.groups} />
      </ViewBarSelect>
      {limit && <ViewBarNumber label={limit.label} value={limit.value} step={LIMIT_STEP} at={at} marker="eslo" placeholder="None" onValueChange={(v, typedAt) => onLimit?.(v, typedAt)} />}
      {x.choices.length > 1 && (
        <ViewBarChips
          label={x.label}
          options={x.choices.map((c) => (c.applies ? { value: c.value, label: c.label } : { value: c.value, label: c.label, disabled: true }))}
          value={x.value}
          reason={xOff?.reason}
          onChange={onX}
        />
      )}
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

// The metric list: a group with a heading drawn under it; one without after a rule (metricBar: Power, whose one entry
// has the group's own name, and "Cost (TCO) or custom…", last and alone; the structure doc). While Y is custom the
// trigger shows those words too; the chart's axis title gives the formula's name.
function MetricItems({ groups }: { groups: MetricBar['metric']['groups'] }): React.JSX.Element {
  const id = useId()
  return (
    <>
      {groups.map((g, i) =>
        g.heading !== undefined ? (
          <SelectGroup key={g.heading} aria-labelledby={`${id}-${g.heading}`}>
            <SelectLabel id={`${id}-${g.heading}`}>{g.heading}</SelectLabel>
            {g.choices.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectGroup>
        ) : g.single === true && g.choices[0] !== undefined ? (
          <Fragment key={`rule-${i}`}>
            <SelectSeparator />
            <SelectItem value={g.choices[0].value}>{g.choices[0].label}</SelectItem>
          </Fragment>
        ) : (
          <Fragment key={`rule-${i}`}>
            {i > 0 && <SelectSeparator />}
            {g.choices.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </Fragment>
        ),
      )}
    </>
  )
}
