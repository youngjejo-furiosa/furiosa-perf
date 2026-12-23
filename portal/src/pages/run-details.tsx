import { Link, Stack } from '@furiosa-ai/ui-kit/components'
import { useRun, type RunLoadable, type RunSummary } from '../data'
import { RunMethod } from '../blocks/run-method'
import { buildRunMethod, explorerLink, runLine } from '../domain/run-method'
import { textParam, useHrefFor, useSetting } from '../settings'
import { OnePage, PageEmpty, PageFailed, PageHead, PageLoading } from '../shell'

const TITLE = 'Run details'

export interface RunDetailsViewProps {
  // The id the address asks for, as written.
  id: string | undefined
  state: RunLoadable
  // Where "← model in Explorer" goes for the run shown.
  backHref: (run: RunSummary) => string
  // The shape and batch the address asks for, as written (`scen` and `b`).
  asked?: { shape?: string; batch?: string }
  onBatchChange?(conc: string): void
  onShapeChange?(shape: string): void
}

const ignore = () => {}

// What Run details draws for a state of its data: the head, then how the run was measured (Server, Benchmark,
// Environment). The hardware's colour dot before the run line waits for kit ask K1.
export function RunDetailsView({
  id,
  state,
  backHref,
  asked = {},
  onBatchChange = ignore,
  onShapeChange = ignore,
}: RunDetailsViewProps): React.JSX.Element {
  if (state.state === 'ready' && state.value) {
    const { run, loaded } = state.value
    return (
      <OnePage
        title={TITLE}
        head={
          <Stack gap="sm">
            <div>
              <Link variant="subtle" href={backHref(run)}>
                ← {run.model} in Explorer
              </Link>
            </div>
            <PageHead title={TITLE} data>
              {run.model_id}
              <br />
              {runLine(run)}
            </PageHead>
          </Stack>
        }
      >
        <RunMethod
          model={buildRunMethod(run, loaded, asked)}
          surface="page"
          onBatchChange={onBatchChange}
          onShapeChange={onShapeChange}
        />
      </OnePage>
    )
  }
  return (
    <OnePage title={TITLE}>
      {state.state === 'loading' ? (
        <PageLoading />
      ) : state.state === 'failed' ? (
        <PageFailed message={state.message} />
      ) : (
        // run.js:41
        <PageEmpty title={`No run ${id ?? ''} in this site.`} />
      )}
    </OnePage>
  )
}

// #run?id=…&scen=…&b=…: the run the id names, the shape `scen` names and the batch `b` names, both as written (b is
// compared with the concurrency as text, run.js:61). Picking either replaces the address, so Back leaves Run details
// in one step. Changing the shape keeps `b`, as the old page does (common.js:310-315).
export function RunDetailsPage(): React.JSX.Element {
  const [id] = useSetting('id', textParam)
  const [scen, setScen] = useSetting('scen', textParam, { history: 'replace' })
  const [batch, setBatch] = useSetting('b', textParam, { history: 'replace' })
  const hrefFor = useHrefFor()
  const state = useRun(id)
  return (
    <RunDetailsView
      id={id}
      state={state}
      backHref={(run) => hrefFor('explorer', explorerLink(run, scen))}
      asked={{ shape: scen, batch }}
      onBatchChange={setBatch}
      onShapeChange={setScen}
    />
  )
}
