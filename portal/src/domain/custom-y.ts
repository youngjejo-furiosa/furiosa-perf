// Custom Y (D63, D64): the formula, its name and its parameters, read from the address, and the metric they make. The
// formula is parsed and worked out by formula.ts alone, which runs nothing but its own arithmetic (Codex 3). This
// module only reads the address and hands each point's values over as recorded (Codex 4).
import type { Point, RunSummary } from '../data/types'
import type { Patch, RawSettings } from '../settings/types'
import { hardwareLabel } from './explorer/series'
import { compileFormula, DEFAULT_FORMULA, DEFAULT_NAME, formulaResult, type Compiled, type Operand } from './formula'
import type { MetricDef } from './metrics'

// The key a parameter of a run is kept under: 'p.a.RNGD.4' (explorer.js:84).
export function paramKey(name: string, run: Pick<RunSummary, 'hw' | 'n'>): string {
  return `p.${name}.${run.hw}.${run.n}`
}

// A parameter's text as the old page read it (explorer.js:317-319): missing, empty or not a finite number as `+x`
// reads it is no value. So scientific notation is a number ("1e3" is 1000, "1e-3" is 0.001: Codex 5), and so, as the
// old `+x`, is "0x10" (16) and text of spaces (0).
export function paramNumber(text: string | undefined): number | undefined {
  if (text === undefined || text === '') return undefined
  const v = Number(text)
  return Number.isFinite(v) ? v : undefined
}

const own = (settings: RawSettings, key: string) => (Object.hasOwn(settings, key) ? settings[key] : undefined)

export interface CustomY {
  // fname, or "Custom"; fy, or "out / n * 8 / a" (explorer.js:308). An empty one is the default, as the old `||`.
  name: string
  formula: string
  // The old parser's message for a formula it cannot read; undefined when it reads.
  error: string | undefined
  // The formula's parameters in order of first use; none when it does not read.
  params: readonly string[]
  // A run's value of a parameter, from the address; undefined when missing, empty or not a number.
  param(name: string, run: Pick<RunSummary, 'hw' | 'n'>): number | undefined
  // The same parameter as the address writes it, '' when it holds none (the old field's value, explorer.js:497).
  paramText(name: string, run: Pick<RunSummary, 'hw' | 'n'>): string
  // The formula's value at a point: null when it does not read, a parameter of the run has no value, or the result is
  // not a finite number (explorer.js:313-322, :350).
  value(p: Point, run: RunSummary): number | null
}

// The values a formula reads at a point (explorer.js:40-43), as recorded: null where the point lacks one, undefined
// where the run lacks the column (Codex 4).
function pointValues(p: Point, run: RunSummary): [string, Operand][] {
  return [
    ['out', p.out],
    ['conc', p.conc],
    ['n', run.n],
    ['isl', p.isl],
    ['osl', p.osl],
    ['ttft50', p.ttft50],
    ['ttft99', p.ttft99],
    ['tpot50', p.tpot50],
    ['tpot99', p.tpot99],
    ['power', p.power],
  ]
}

export function readCustomY(settings: RawSettings): CustomY {
  const formula = own(settings, 'fy') || DEFAULT_FORMULA
  // A control character is read as a space (task 13; the slice's code review, findings 6 and 7): the name is written
  // into the chart, the SVG file and the copied rows, where a tab or a line break splits a row and U+0001 is not XML.
  const name = (own(settings, 'fname') || DEFAULT_NAME).replace(/[\u0000-\u001f\u007f]/g, ' ')
  let compiled: Compiled | undefined
  let error: string | undefined
  try {
    compiled = compileFormula(formula)
  } catch (e) {
    error = e instanceof Error ? e.message : String(e)
  }
  const param = (k: string, run: Pick<RunSummary, 'hw' | 'n'>) => paramNumber(own(settings, paramKey(k, run)))
  return {
    name,
    formula,
    error,
    params: compiled?.params ?? [],
    param,
    paramText: (k, run) => own(settings, paramKey(k, run)) ?? '',
    value(p, run) {
      if (!compiled) return null
      const values = new Map<string, Operand>(pointValues(p, run))
      for (const k of compiled.params) {
        const v = param(k, run)
        if (v === undefined) return null
        values.set(k, v)
      }
      return formulaResult(compiled.evaluate(values))
    },
  }
}

// The custom Y as a metric (D64): named by its name wherever the page names a metric, read as higher is better with a
// multiple, as the old page counted it (explorer.js:26). Built as itself only: the shared list's "Cost (TCO) or custom…"
// stays the placeholder, and explorerMetrics puts this one in its place while Y is custom (Codex 6).
export function customMetric(custom: CustomY): MetricDef {
  return {
    id: 'custom',
    label: custom.name,
    axisTitle: custom.name,
    unit: '',
    // The header's multiple: "→ 1.3× on “Custom” at 20 tok/s per user" (D64).
    phrase: `on “${custom.name}”`,
    group: 'Custom',
    higherIsBetter: true,
    hasMultiple: true,
    dependsOn: { serverPower: false, deviceCount: false },
    chip: false,
    built: true,
    value: (p, run) => custom.value(p, run),
  }
}

export interface ParameterCell {
  param: string
  key: string // 'p.a.RNGD.4'
  text: string // as the address holds it, '' when it holds none (explorer.js:497)
  value: number | undefined
}

export interface ParameterRow {
  hw: string
  n: number
  label: string // "RNGD ×4"
  cells: readonly ParameterCell[]
}

// One row per hardware and count drawn, in chart order, one cell per parameter (explorer.js:488, :496-499); none when
// the formula has no parameter or does not read.
export function parameterRows(runs: readonly Pick<RunSummary, 'hw' | 'n'>[], custom: CustomY): ParameterRow[] {
  if (!custom.params.length) return []
  const rows: ParameterRow[] = []
  for (const run of runs) {
    if (rows.some((r) => r.hw === run.hw && r.n === run.n)) continue
    rows.push({
      hw: run.hw,
      n: run.n,
      label: `${hardwareLabel(run.hw)} ×${run.n}`,
      cells: custom.params.map((param) => ({ param, key: paramKey(param, run), text: custom.paramText(param, run), value: custom.param(param, run) })),
    })
  }
  return rows
}

// What the Name and Formula fields write (D65): the text as typed, a broken formula included; the default or nothing
// removes the key. The text the address already reads as writes nothing.
export function formulaPatch(settings: RawSettings, field: 'fy' | 'fname', text: string): Patch | undefined {
  const fallback = field === 'fy' ? DEFAULT_FORMULA : DEFAULT_NAME
  if (text === '' || text === fallback) return Object.hasOwn(settings, field) ? { [field]: null } : undefined
  return own(settings, field) === text ? undefined : { [field]: text }
}

// What a parameter field writes (D65; Codex 5): a finite number as itself, which the store writes as JavaScript does
// ("1000", "0.001", "-4"), so it reads back as the same number; an emptied field removes the key. The number the address
// already reads as writes nothing, so a value written "1e3" stays as written.
export function paramPatch(settings: RawSettings, key: string, value: number | null): Patch | undefined {
  const valid = value !== null && Number.isFinite(value)
  if (valid ? paramNumber(own(settings, key)) === value && Object.hasOwn(settings, key) : !Object.hasOwn(settings, key)) return undefined
  return { [key]: valid ? value : null }
}

// ---- the formula panel (slice 4, task 7; D65) -------------------------------------------------------------------

// The validity line under the Formula field: it follows the text typed, before it is written (D65). An empty field
// is the default formula once written (formulaPatch), so it reads as that. The old parser's message word for word.
export function formulaValidity(text: string): { valid: boolean; text: string } {
  const { error } = readCustomY({ fy: text })
  return error === undefined ? { valid: true, text: 'The formula is valid.' } : { valid: false, text: `The formula is not valid: ${error}` }
}

// What the chart says when it draws nothing on a custom Y: the formula does not read, or a run drawn has a parameter
// missing (task 7's words); otherwise none of the panel's own, and the chart's usual words stand.
export function customEmpty(custom: CustomY, rows: readonly ParameterRow[]): string | undefined {
  if (custom.error !== undefined) return 'Correct the formula to draw this metric'
  if (rows.some((r) => r.cells.some((c) => c.value === undefined))) return 'Enter every parameter to draw this metric'
  return undefined
}

// A parameter field's name, for a reader who cannot see the table's heads (Codex 17): "a for RNGD ×4".
export function paramFieldLabel(cell: ParameterCell, row: ParameterRow): string {
  return `${cell.param} for ${row.label}`
}

// The sentence under the parameter table (explorer.js:499; "run" for the old "series", portal-orch's call at task 1).
export const PARAMETER_NOTE = 'A run with an empty parameter is left out. The formula and its parameters are kept in the link.'

// What a typed parameter writes (Codex 5): the grammar of the old field, an HTML number field with step="any", which
// takes scientific notation ("1e3" is 1000, "1e-3" is 0.001). Spaces around are dropped. Empty: null, so the key goes.
// Text that is no such number: undefined, so nothing is written and the field goes back to the address's value.
const HTML_NUMBER = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?$/
export function paramTyped(text: string): number | null | undefined {
  const t = text.trim()
  if (t === '') return null
  if (!HTML_NUMBER.test(t)) return undefined
  const v = Number(t)
  return Number.isFinite(v) ? v : undefined
}
