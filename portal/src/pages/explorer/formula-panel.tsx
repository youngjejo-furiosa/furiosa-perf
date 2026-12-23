// The formula panel (D65; slice 4 task 7): between the chart and Batches while Y is "Cost (TCO) or custom…", as the
// old page placed it (explorer.js:488-500). From the top: the Name and Formula fields, the line saying whether the
// formula reads (it follows what is typed), the names a formula may use in three groups, and, when the formula has
// parameters, a table with one row per hardware and count drawn and one field per parameter, with the old sentence
// under it. Every word comes from domain/custom-y.ts and the names from domain/formula.ts.
//
// The fields write the address when the reader leaves them or presses Enter, as the old fields did (common.js:464).
// Until then the text is a draft of the address it was typed on (`at`), and only that address takes it (Codex 18):
// after Back or Forward the field shows the address's own value again, and a late blur writes nothing.
import {
  Code,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  MetadataList,
  MetadataListItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@furiosa-ai/ui-kit/components'
import { useId, useState } from 'react'
import { formulaValidity, PARAMETER_NOTE, paramFieldLabel, paramTyped, type CustomY, type ParameterRow } from '../../domain/custom-y'
import { FUNCTIONS, POINT_VALUES } from '../../domain/formula'
import { Panel } from '../../shell'
import './formula-panel.css'

export const FORMULA_TITLE = 'Cost (TCO) or custom metric'

export interface FormulaPanelProps {
  custom: CustomY
  // One row per hardware and count drawn (custom-y.ts parameterRows).
  rows: readonly ParameterRow[]
  // The address the panel is drawn on (the store's, written out): a field's draft belongs to it.
  at: string
  // What a field writes, with the address its text was typed on; the page writes it only if that is still the address.
  onFormula(field: 'fy' | 'fname', text: string, at: string): void
  // A parameter's number, or null for an emptied field (the key goes).
  onParam(key: string, value: number | null, at: string): void
}

// A text typed into a field and not yet written: its text and the address it was typed on.
interface Draft {
  text: string
  at: string
}

// A field's draft: the text shown is the draft while the address is the one it was typed on, else the address's
// value. `take` hands the draft over once (blur or Enter) and forgets it.
function useDraft(value: string, at: string) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const live = draft !== null && draft.at === at ? draft : null
  return {
    text: live?.text ?? value,
    edit: (text: string) => setDraft({ text, at }),
    take(): Draft | null {
      setDraft(null)
      return live
    },
  }
}

const composing = (e: React.KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

interface TextFieldProps {
  value: string
  at: string
  // Writes the text (blur or Enter) when it differs from the address's.
  onCommit(text: string, at: string): void
  // Written before the field, in its line: "y =".
  before?: React.ReactNode
  // What the text currently typed would mean, shown as the reader types (the formula's validity line).
  children?(text: string): React.ReactNode
  // Whether the text currently typed is not valid: the field says so (aria-invalid; task 13, code review finding 10).
  invalid?(text: string): boolean
  inputProps: React.ComponentProps<typeof Input> & { 'data-param'?: string }
}

function TextField({ value, at, onCommit, before, children, invalid, inputProps }: TextFieldProps) {
  const draft = useDraft(value, at)
  const commit = () => {
    const d = draft.take()
    if (d !== null && d.text !== value) onCommit(d.text, d.at)
  }
  const input = (
    <Input
      {...inputProps}
      {...(invalid?.(draft.text) ? { 'aria-invalid': true } : {})}
      value={draft.text}
      onChange={(e) => draft.edit(e.currentTarget.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !composing(e)) commit()
      }}
    />
  )
  return (
    <>
      {before === undefined ? (
        input
      ) : (
        <div className="formula-panel-line">
          {before}
          {input}
        </div>
      )}
      {children?.(draft.text)}
    </>
  )
}

export function FormulaPanel({ custom, rows, at, onFormula, onParam }: FormulaPanelProps): React.JSX.Element {
  const id = useId()
  const validityId = `${id}-validity`
  return (
    <Panel title={FORMULA_TITLE} raised>
      <div className="formula-panel" data-formula-panel="">
        <div className="formula-panel-fields">
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
            <TextField value={custom.name} at={at} onCommit={(text, a) => onFormula('fname', text, a)} inputProps={{ id: `${id}-name` }} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-formula`}>Formula</FieldLabel>
            <TextField
              value={custom.formula}
              at={at}
              onCommit={(text, a) => onFormula('fy', text, a)}
              before={
                <span className="formula-panel-mono formula-panel-before" id={`${id}-y`}>
                  y =
                </span>
              }
              invalid={(text) => !formulaValidity(text).valid}
              inputProps={{ id: `${id}-formula`, className: 'formula-panel-mono', spellCheck: false, autoComplete: 'off', 'aria-describedby': `${id}-y ${validityId}` }}
            >
              {(text) => {
                const v = formulaValidity(text)
                // Said as the reader types: polite, not an alert on every key. One live region holds the line in both
                // states, so a change either way is read (task 13; the slice's code review, finding 10).
                return (
                  <div role="status" className="formula-panel-validity">
                    {v.valid ? (
                      <FieldDescription id={validityId} data-formula-validity="valid">
                        {v.text}
                      </FieldDescription>
                    ) : (
                      // The kit's FieldError is an alert by default; inside the region it is plain text.
                      <FieldError id={validityId} role={undefined} data-formula-validity="not-valid">
                        {v.text}
                      </FieldError>
                    )}
                  </div>
                )
              }}
            </TextField>
          </Field>
        </div>
        <MetadataList className="formula-panel-names" aria-label="Names a formula may use">
          <MetadataListItem label="Point values">
            <Names names={POINT_VALUES} />
          </MetadataListItem>
          <MetadataListItem label="Parameters">
            {custom.params.length ? <Names names={custom.params} /> : <span className="formula-panel-none">none</span>}
          </MetadataListItem>
          <MetadataListItem label="Functions">
            <Names names={FUNCTIONS} />
          </MetadataListItem>
        </MetadataList>
        {custom.params.length > 0 && (
          <div className="formula-panel-params">
            <Table aria-label="Parameters" scrollLabel="Parameters">
              <TableHeader>
                <TableRow>
                  <TableHead>Hardware × count</TableHead>
                  {custom.params.map((p) => (
                    <TableHead key={p}>
                      {/* A parameter's name is case-sensitive: written as typed, not in the head's capitals. */}
                      <Code className="formula-panel-as-typed">{p}</Code>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={`${row.hw}.${row.n}`} data-params={`${row.hw}.${row.n}`}>
                    <TableCell>{row.label}</TableCell>
                    {row.cells.map((cell) => (
                      <TableCell key={cell.key}>
                        <ParamField value={cell.text} at={at} label={paramFieldLabel(cell, row)} paramKey={cell.key} onParam={onParam} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <p className="formula-panel-note">{PARAMETER_NOTE}</p>
          </div>
        )}
      </div>
    </Panel>
  )
}

function Names({ names }: { names: readonly string[] }) {
  return (
    <span className="formula-panel-codes">
      {names.map((n) => (
        <Code key={n}>{n}</Code>
      ))}
    </span>
  )
}

// One parameter's field. The address's text is shown as written ("1e3" stays "1e3"); what is typed is read by the old
// field's grammar, scientific notation included (Codex 5): a number is written as itself, an emptied field removes the
// key, and text that is no number writes nothing and the field shows the address's value again.
// A portal choice, not a kit gap: the kit's NumberField reads scientific notation since K41 was fixed, but it shows a
// figure as a number ("1,000"), and this field shows the address's text as written (a link holding "1e3" shows "1e3").
// So the kit's plain Input stays, with the portal's own reading (custom-y.ts paramTyped).
function ParamField({ value, at, label, paramKey, onParam }: { value: string; at: string; label: string; paramKey: string; onParam: FormulaPanelProps['onParam'] }) {
  return (
    <TextField
      value={value}
      at={at}
      onCommit={(text, a) => {
        const v = paramTyped(text)
        if (v !== undefined) onParam(paramKey, v, a)
      }}
      inputProps={{ className: 'formula-panel-mono formula-panel-param', inputMode: 'decimal', autoComplete: 'off', spellCheck: false, 'aria-label': label, 'data-param': paramKey }}
    />
  )
}
