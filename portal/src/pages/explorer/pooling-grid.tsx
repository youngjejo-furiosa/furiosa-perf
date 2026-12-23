// Embedding and Rerank's second card (slice 8 task 4, D159), where Text has Batches: the Run select on its bar, then every
// length × concurrency of that run on the chart's metric (length-grid.tsx), and under it what each multiple compares. One
// card through loading, failure and the grid, so the select keeps its place and its focus. Beside the select, "Open this
// run" opens the run drawer on the grid's run (task 5, D161), and at the bar's end "Export CSV" saves the table (task 6,
// D162), as on Batches. The grid's cells are tab stops, so it is the card's last thing.
import { Button, Field, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@furiosa-ai/ui-kit/components'
import { useId, useMemo } from 'react'
import { NO_CHOICE } from '../../blocks/control-select'
import { LengthGrid } from '../../blocks/length-grid'
import { RunLink } from '../../blocks/run-link'
import { SeriesSwatch } from '../../blocks/series-swatch'
import { ViewBar } from '../../blocks/view-bar'
import type { Loadable, LoadedRun } from '../../data'
import type { SeriesIdentity } from '../../domain/explorer/series'
import { poolIdentities } from '../../domain/pooling/chart'
import { poolMix, undrawnRuns } from '../../domain/pooling/mix'
import { cellTip, GRID_TITLE, gridLine, poolGrid, poolGridFacts } from '../../domain/pooling/grid'
import type { PoolingView } from '../../domain/pooling/state'
import { poolRunNames } from '../../domain/pooling/words'
import { PageLoading, Panel, PanelCaption } from '../../shell'
import { NO_RUN_TICKED, type PoolingChartProps } from './pooling-chart'
import './pooling-grid.css'

const NOTHING: ReadonlyMap<string, LoadedRun> = new Map()

export interface PoolingGridProps extends Pick<PoolingChartProps, 'runHref' | 'onRunOpen'> {
  view: PoolingView
  runs: Loadable<ReadonlyMap<string, LoadedRun>>
  onRun(runId: string): void
  // "Export CSV": whether the CSV can be written now, and what "Table as CSV" in the Export menu runs too. Without onCsv
  // it is not drawn (a failed file: the chart's card drops its Export too).
  csvReady?: boolean
  onCsv?(): void
}

export function PoolingGrid({ view: s, runs, onRun, runHref, onRunOpen, csvReady = false, onCsv }: PoolingGridProps): React.JSX.Element {
  const loaded = runs.state === 'ready' ? runs.value : NOTHING
  const grid = useMemo(() => poolGrid(s, loaded), [s, loaded])
  const facts = useMemo(() => grid && JSON.stringify(poolGridFacts(s, grid)), [s, grid])
  const identities = useMemo(() => poolIdentities(s), [s])
  const undrawn = useMemo(() => undrawnRuns(s, poolMix(s, loaded)), [s, loaded])
  const names = useMemo(() => poolRunNames(s), [s])
  const waiting = s.gridRun !== undefined && runs.state !== 'failed' && grid === undefined
  // The run its link opens: none with no run ticked, or where the files failed, since the drawer needs the run's.
  const open = runs.state === 'failed' ? undefined : s.gridRun?.id
  const bar = (
    <ViewBar
      label="Grid controls"
      end={
        onCsv && (
          <Button type="button" variant="outline" data-control="csv" disabled={!csvReady} onClick={onCsv}>
            Export CSV
          </Button>
        )
      }
    >
      <RunSelect
        runs={s.drawn.map((r, i) => ({ id: r.id, name: names[i] as string, identity: undrawn.has(r.id) ? undefined : identities.get(r.id) }))}
        value={s.gridRun?.id}
        onRun={onRun}
      />
      {open !== undefined && (
        <div className="view-bar-item pooling-grid-open" data-control="drawer">
          <RunLink href={runHref(open)} onClick={onRunOpen && ((e) => onRunOpen(open, e))}>
            Open this run
          </RunLink>
        </div>
      )}
    </ViewBar>
  )
  return (
    <Panel title={GRID_TITLE} description={gridLine(s)} bar={bar} raised busy={waiting} data-second-card="">
      <div data-pool-grid={grid ? (grid.unmeasured ? 'unmeasured' : 'ready') : waiting ? 'loading' : 'none'} {...(facts === undefined ? {} : { 'data-grid-facts': facts })}>
        {s.gridRun === undefined ? (
          <p className="pooling-grid-none">{NO_RUN_TICKED}</p>
        ) : waiting ? (
          <PageLoading />
        ) : grid?.unmeasured ? (
          <p className="pooling-grid-none">{grid.unmeasured}</p>
        ) : (
          grid && (
            <>
              <LengthGrid grid={grid} label={`${GRID_TITLE}, ${gridLine(s)}`} scrollLabel={GRID_TITLE} tipOf={(len, conc) => cellTip(s, loaded, { len, conc })} />
              <PanelCaption data-grid-note="">{grid.note}</PanelCaption>
            </>
          )
        )}
      </div>
    </Panel>
  )
}

// A run's swatch, or its room beside a run throughput leaves undrawn (mix.ts), which has no line to match.
function RunKey({ identity }: { identity: SeriesIdentity | undefined }): React.JSX.Element {
  return identity ? <SeriesSwatch identity={identity} /> : <span aria-hidden="true" className="pooling-grid-no-key" />
}

interface RunSelectProps {
  runs: readonly { id: string; name: string; identity: SeriesIdentity | undefined }[]
  value: string | undefined
  onRun(runId: string): void
}

// The grid's run, each choice and the closed select with the run's swatch before its name, so it is matched to its line
// (the designer, 22 Dec). As wide as its longest name: every name is laid out under the trigger, unseen, so choosing
// another run changes no width.
// ui-kit-gap: the kit's SeriesKey in a Select (K1, kit 0.2.0) replaces SeriesSwatch here; and a Select as wide as its
// longest option, whose closed face shows more of the chosen item than its text.
function RunSelect({ runs, value, onRun }: RunSelectProps): React.JSX.Element {
  const id = useId()
  const chosen = runs.find((r) => r.id === value)
  return (
    <Field className="view-bar-item">
      <FieldLabel htmlFor={id}>Run</FieldLabel>
      <Select disabled={!runs.length} value={value ?? ''} onValueChange={onRun}>
        <div className="pooling-grid-run">
          <SelectTrigger data-control="table" id={id}>
            {chosen && <RunKey identity={chosen.identity} />}
            <SelectValue placeholder={NO_CHOICE} />
          </SelectTrigger>
          {runs.map((r) => (
            <span aria-hidden="true" className="pooling-grid-run-room" key={r.id}>
              {r.name}
            </span>
          ))}
        </div>
        <SelectContent aria-label="Run">
          {runs.map((r) => (
            <SelectItem key={r.id} textValue={r.name} value={r.id}>
              <RunKey identity={r.identity} />
              {r.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
