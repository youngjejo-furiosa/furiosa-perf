import {
  Alert,
  AlertDescription,
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Empty,
  EmptyDescription,
  EmptyHeader,
  Heading,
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
import { batchMethod, benchmarkNotes, pickedCaption, type BatchRow, type DrawerStep, type RunMethodModel } from '../domain/run-method'
import { Panel } from '../shell'
import { CommandBlock } from './command-block'
import { ServerBody, ServerPanel } from './server-panel'
import { ShapePicker } from './shape-picker'
import './run-method.css'

// page: Run details' three panels with level-2 headings, the shape picker and the batch table; a batch is picked in
// the table. drawer: the run drawer's plain sections with level-3 headings (D46): no cards, no shape picker (the drawer
// takes the shape from Explorer), no batch table (its stepper picks the batch), and the environment folded. The drawer
// shows the command of `batch`, the batch shown, and never another batch's (Codex 7).
export type RunMethodProps =
  | {
      model: RunMethodModel
      surface: 'page'
      // A batch picked in the table, as its concurrency text (BatchRow.conc).
      onBatchChange(conc: string): void
      // Absent: no shape picker.
      onShapeChange?(shape: string): void
    }
  | {
      model: RunMethodModel
      surface: 'drawer'
      // The batch shown, as its concurrency text (BatchRow.conc); undefined when the run has no batch at the shape.
      batch: string | undefined
      // What a batch is called: "concurrency" on Embedding and Rerank.
      step?: DrawerStep
    }

// How one run was measured: Server, Benchmark and Environment (run.js:48-79). It never reads the address: Run
// details binds the shape and batch to `scen` and `b`; the drawer binds them to Explorer's shape and `b`.
export function RunMethod(props: RunMethodProps): React.JSX.Element {
  if (props.surface === 'drawer') return <DrawerMethod model={props.model} batch={props.batch} step={props.step} />
  const { model, onBatchChange, onShapeChange } = props
  return (
    <>
      <ServerPanel server={model.server} />
      <BenchmarkPanel model={model} onBatchChange={onBatchChange} onShapeChange={onShapeChange} />
      <EnvironmentPanel environment={model.environment} />
    </>
  )
}

type PageProps = Extract<RunMethodProps, { surface: 'page' }>

// The client's command for the picked batch, then the batches of the shape (run.js:55-75).
function BenchmarkPanel({
  model,
  onBatchChange,
  onShapeChange,
}: Pick<PageProps, 'model' | 'onBatchChange' | 'onShapeChange'>): React.JSX.Element {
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
function BatchTable({ model, onBatchChange }: Pick<PageProps, 'model' | 'onBatchChange'>): React.JSX.Element {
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
}: { batch: BatchRow } & Pick<PageProps, 'model' | 'onBatchChange'>): React.JSX.Element {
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

// What the run recorded about the machine (run.js:32-37, 77-79), in its panel on the page.
function EnvironmentPanel({ environment }: { environment: RunMethodModel['environment'] }): React.JSX.Element {
  return (
    <Panel title="Environment">
      <EnvironmentBody environment={environment} />
    </Panel>
  )
}

// Text as String writes it, nested values as JSON; the same on both surfaces.
function EnvironmentBody({ environment }: { environment: RunMethodModel['environment'] }): React.JSX.Element {
  return environment.length ? (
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
  )
}

// The drawer surface (D46): three sections, each under a level-3 heading at the kit's body size (the control column's
// titles' size), under the sheet's own title. Each section's parts are a small gap apart, the Collapsible's own gap
// under its trigger. Server as on the page. Benchmark: the client, then the command of the batch shown with Copy, or the line
// that this batch recorded none (Codex 7), then slice 1's notes as the drawer words them (batchMethod). Environment as
// on the page, in a kit Collapsible that starts closed, its trigger inside the section's heading.
// Without a point shown or anything recorded, there is no Benchmark section (Embedding and Rerank: a run with nothing at
// the length shown).
function DrawerMethod({ model, batch, step }: { model: RunMethodModel; batch: string | undefined; step: DrawerStep | undefined }): React.JSX.Element {
  const b = batchMethod(model, batch, step)
  const bench = batch !== undefined || model.client !== '' || b.notes.length > 0
  return (
    <Stack gap="lg">
      <Stack as="section" gap="sm">
        <Heading level={3} size="body">
          Server
        </Heading>
        <ServerBody server={model.server} />
      </Stack>
      {bench && (
        <Stack as="section" gap="sm">
          <Heading level={3} size="body">
            Benchmark
          </Heading>
          {model.client && <p className="run-method-client">{model.client}</p>}
          <Stack gap="md">
            {b.command && b.caption && <CommandBlock command={b.command.command} label="Client command" caption={b.caption} />}
            {b.missing && (
              <Empty size="sm">
                <EmptyHeader>
                  <EmptyDescription>{b.missing}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {b.notes.map((note) => (
              <Alert key={note} variant="warning">
                <AlertDescription>{note}</AlertDescription>
              </Alert>
            ))}
          </Stack>
        </Stack>
      )}
      <Collapsible>
        <Heading level={3} size="body">
          <CollapsibleTrigger>Environment</CollapsibleTrigger>
        </Heading>
        <CollapsibleContent>
          <EnvironmentBody environment={model.environment} />
        </CollapsibleContent>
      </Collapsible>
    </Stack>
  )
}
