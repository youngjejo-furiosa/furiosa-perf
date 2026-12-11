import {
  Alert,
  AlertDescription,
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  MetadataList,
  MetadataListItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@furiosa-ai/ui-kit/components'
import { paramText } from '../domain/format'
import { benchmarkNotes, pickedCaption, type BatchRow, type RunMethodModel } from '../domain/run-method'
import { Panel } from '../shell'
import { CommandBlock } from './command-block'
import { ServerPanel } from './server-panel'
import { ShapePicker } from './shape-picker'
import './run-method.css'

export interface RunMethodProps {
  model: RunMethodModel
  // page: three panels with level-2 headings. drawer: the run drawer of slice 3, drawn then; until then it draws as
  // the page does.
  surface: 'page' | 'drawer'
  // A batch picked in the table, as its concurrency text (BatchRow.conc).
  onBatchChange(conc: string): void
  // Absent: no shape picker (the drawer takes the shape from Explorer).
  onShapeChange?(shape: string): void
}

// How one run was measured: Server, Benchmark and Environment (run.js:48-79). It never reads the address: Run
// details binds the shape and batch to `scen` and `b`; the drawer will bind them to Explorer's selection.
export function RunMethod({ model, onBatchChange, onShapeChange }: RunMethodProps): React.JSX.Element {
  return (
    <>
      <ServerPanel server={model.server} />
      <BenchmarkPanel model={model} onBatchChange={onBatchChange} onShapeChange={onShapeChange} />
      <EnvironmentPanel environment={model.environment} />
    </>
  )
}

// The client's command for the picked batch, then the batches of the shape (run.js:55-75).
function BenchmarkPanel({
  model,
  onBatchChange,
  onShapeChange,
}: Pick<RunMethodProps, 'model' | 'onBatchChange' | 'onShapeChange'>): React.JSX.Element {
  const caption = pickedCaption(model)
  return (
    <Panel title="Benchmark" description={model.client || undefined}>
      <Stack gap="md">
        {onShapeChange && <ShapePicker shapes={model.shapes} value={model.shape} onChange={onShapeChange} />}
        {model.picked && caption && <CommandBlock command={model.picked.command} label="Client command" caption={caption} />}
        {benchmarkNotes(model).map((note) => (
          <Alert key={note} variant="warning">
            <AlertDescription>{note}</AlertDescription>
          </Alert>
        ))}
        <BatchTable model={model} onBatchChange={onBatchChange} />
      </Stack>
    </Panel>
  )
}

// One row per batch of the shape: its options not shared by every batch, then what the client recorded about it.
// A batch with a command can be picked, by its button (keyboard) or anywhere on its row (pointer); one without
// cannot. A failed batch is quieter, and can still be picked when it has a command.
function BatchTable({ model, onBatchChange }: Pick<RunMethodProps, 'model' | 'onBatchChange'>): React.JSX.Element {
  return (
    <Table scrollLabel={`Batches of ${model.shape ?? 'this run'}`} aria-label="Batches">
      <TableHeader>
        <TableRow>
          <TableHead className="run-method-end">Batch</TableHead>
          {model.hasCommands && <TableHead>Options of this batch</TableHead>}
          {model.paramColumns.map((column) => (
            <TableHead key={column} className="run-method-end">
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {model.batches.map((batch, i) => (
          <BatchTableRow key={i} batch={batch} model={model} onBatchChange={onBatchChange} />
        ))}
      </TableBody>
    </Table>
  )
}

function BatchTableRow({
  batch,
  model,
  onBatchChange,
}: { batch: BatchRow } & Pick<RunMethodProps, 'model' | 'onBatchChange'>): React.JSX.Element {
  const pick = batch.command ? () => onBatchChange(batch.conc) : undefined
  const classes = [batch.ok ? '' : 'run-method-failed', pick ? 'run-method-pickable' : ''].filter(Boolean).join(' ')
  return (
    // The row's click is for a pointer anywhere on it; the button's own click reaches it too, so the button needs
    // no handler of its own.
    <TableRow selected={batch.picked} className={classes || undefined} onClick={pick}>
      <TableCell className="run-method-end">
        {pick ? (
          <Button aria-pressed={batch.picked} className="run-method-batch" size="xs" type="button" variant="ghost">
            b{batch.conc}
          </Button>
        ) : (
          <span className="run-method-batch-text">b{batch.conc}</span>
        )}
      </TableCell>
      {model.hasCommands && (
        <TableCell className="run-method-options">
          {batch.command ? batch.ownOptions.join('  ') : <span className="run-method-quiet">not recorded</span>}
        </TableCell>
      )}
      {model.paramColumns.map((column) => (
        <TableCell key={column} className="run-method-end run-method-number">
          {paramText(batch.params[column])}
        </TableCell>
      ))}
    </TableRow>
  )
}

// What the run recorded about the machine (run.js:32-37, 77-79): text as String writes it, nested values as JSON.
function EnvironmentPanel({ environment }: { environment: RunMethodModel['environment'] }): React.JSX.Element {
  return (
    <Panel title="Environment">
      {environment.length ? (
        <MetadataList>
          {environment.map(([key, value]) => (
            <MetadataListItem key={key} label={key}>
              {value !== null && typeof value === 'object' ? (
                <>
                  {/* ui-kit-gap: a block of formatted JSON. The kit's Code is for inline text only; its guide says a
                      multi-line block is the app's own <pre>, styled from tokens (run-method.css). */}
                  <pre className="run-method-json">{JSON.stringify(value, null, 2)}</pre>
                </>
              ) : (
                String(value)
              )}
            </MetadataListItem>
          ))}
        </MetadataList>
      ) : (
        <Empty size="sm">
          <EmptyHeader>
            <EmptyDescription>No environment was recorded.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </Panel>
  )
}
