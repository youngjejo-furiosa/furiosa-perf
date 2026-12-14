// The rack capacity chart's column (D59, D60; slice 4 task 5): beside the curve while the rack chart is on. From the
// top: a level-3 heading ("Users per rack at 20 tok/s per user"), the rack line and the multiple in words, the bars
// (the kit's BarChart in rows, one series per run in its one-category form), and the note on how the figure is worked
// out. When no run has both a server power and a result at the SLO, the column says so in place of the bars. Pure
// drawing: every word and number comes from domain/explorer/rack.ts, each number and its unit joined on the screen
// (B2 task 6; the exported picture draws rack.ts's words as they are). The column writes its bars on its own wrapper,
// unrounded (D80).
import { BarChart, Heading, type BarChartLabels } from '@furiosa-ai/ui-kit/components'
import { useId, useMemo } from 'react'
import { rackFacts, toBarSeries, type RackModel } from '../../domain/explorer/rack'
import { joinUnits } from '../../domain/format'
import './rack-column.css'

export interface RackColumnProps {
  rack: RackModel
  // The run files are on their way: the kit's placeholder in place of the bars.
  loading?: boolean
  // Some files are still on their way and the bars already in are drawn (Pick runs…, a tick).
  refreshing?: boolean
}

// The chart's own words, held by the portal (the kit's defaults otherwise).
const LABELS: BarChartLabels = {
  unit: 'users',
  readout: () => 'Users per rack',
  empty: 'No bar to draw',
  loading: 'Loading the rack chart',
}

export function RackColumn({ rack, loading = false, refreshing = false }: RackColumnProps): React.JSX.Element {
  const id = useId()
  const facts = useMemo(() => JSON.stringify(rackFacts(rack)), [rack])
  const empty = !loading && rack.empty !== undefined
  return (
    <section className="rack-column" aria-labelledby={`${id}-h`} aria-busy={refreshing || undefined} data-rack={facts}>
      <Heading level={3} size="subhead" id={`${id}-h`}>
        {joinUnits(rack.heading)}
      </Heading>
      {rack.lines.map((line) => (
        <p key={line} className="rack-column-line" data-rack-line="">
          {joinUnits(line)}
        </p>
      ))}
      {empty ? (
        <p className="rack-column-empty" data-rack-empty="">
          {joinUnits(rack.empty ?? '')}
        </p>
      ) : (
        <RackBars rack={rack} loading={loading} />
      )}
      <p className="rack-column-note" data-rack-note="">
        {joinUnits(rack.note)}
      </p>
    </section>
  )
}

// The bars alone: the kit's BarChart in rows, one series per run. Drawn in the column, and for a file off the screen
// (use-export.tsx ExportStage).
export function RackBars({ rack, loading = false }: { rack: RackModel; loading?: boolean }): React.JSX.Element {
  const bars = useMemo(() => toBarSeries(rack), [rack])
  return (
    // ui-kit-gap: a note per bar, the bar's own data handed to formatValue (K13), and a second brand bar or a shade
    // (K2): each bar's name carries its servers and users per server, "≥ " is put before a bound found by its value,
    // and a second RNGD run takes orange (rack.ts toBarSeries).
    <BarChart
      series={bars.series}
      orientation="horizontal"
      palette={bars.palette}
      hideValues={bars.hideValues}
      formatValue={bars.formatValue}
      labels={LABELS}
      loading={loading}
      aria-label={rack.heading}
    />
  )
}
