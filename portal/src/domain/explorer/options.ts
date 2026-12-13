// Chart options (D54, D55; slice 4 task 2): the four rows of the fold inside Chart, always all four and in this order,
// each a chip row of the old page's choices (explorer.js:506-510) in the wireframe's words. A row that does not apply
// stays, greyed, with its reason, and still shows the value the address asks (Codex 7): that key stays in the address
// untouched, so it works again once it applies. Pure: the fold only draws what this returns.
import type { Patch } from '../../settings/types'
import { OVERLAYS, RACKVIEWS, SCALES, YSCALES, type ExplorerScenario } from './state'

export type OptionKey = 'yscale' | 'rackview' | 'scale' | 'overlay'

export interface OptionRow {
  key: OptionKey
  label: string
  choices: readonly { value: string; label: string }[]
  // The value the address asks, the default where it asks none (ExplorerScenario.asked).
  value: string
  applies: boolean
  // Why the row does not apply, in the wireframe's words; undefined where it applies.
  reason: string | undefined
}

// The choices of each row, the default first (state.ts YSCALES, RACKVIEWS, SCALES, OVERLAYS).
const CHOICES: Readonly<Record<OptionKey, readonly { value: string; label: string }[]>> = {
  yscale: YSCALES.map((value) => ({ value, label: value === 'log' ? 'Log' : 'Linear' })),
  rackview: RACKVIEWS.map((value) => ({ value, label: value === 'show' ? 'On' : 'Off' })),
  scale: SCALES.map((value) => ({ value, label: value === '8card' ? 'Per 8-card server' : 'As measured' })),
  overlay: OVERLAYS.map((value) => ({ value, label: { total: 'Same total length', text: 'Same text length', off: 'Hide' }[value] })),
}
const LABEL: Readonly<Record<OptionKey, string>> = {
  yscale: 'Y scale',
  rackview: 'Rack capacity chart',
  scale: 'Scale',
  overlay: 'Text-only run',
}
const ORDER: readonly OptionKey[] = ['yscale', 'rackview', 'scale', 'overlay']

// Whether a row applies, and why not (D55). Y scale and the rack chart always apply. Scale applies with Output TPS,
// Total TPS and Power, the totals over a run's devices (explorer.js:256-258); the text-only run with Image + text.
function reasonOf(key: OptionKey, s: ExplorerScenario): string | undefined {
  if (key === 'scale' && !s.y.dependsOn.deviceCount) return 'Does not apply: used with Output TPS, Total TPS and Power'
  if (key === 'overlay' && s.task !== 'image-text') return 'Does not apply: used with Image + text'
  return undefined
}

function row(key: OptionKey, s: ExplorerScenario): OptionRow {
  const reason = reasonOf(key, s)
  return { key, label: LABEL[key], choices: CHOICES[key], value: s.asked[key], applies: reason === undefined, reason }
}

export function chartOptions(s: ExplorerScenario): readonly [OptionRow, OptionRow, OptionRow, OptionRow] {
  const [a, b, c, d] = ORDER.map((k) => row(k, s)) as [OptionRow, OptionRow, OptionRow, OptionRow]
  return [a, b, c, d]
}

// What choosing a value writes (D52, D53: the page writes it with a replace): the default removes the key, another
// value writes it. The value shown, a value that is not one of the row's choices, and a row that does not apply write
// nothing.
export function optionPatch(s: ExplorerScenario, key: OptionKey, value: string): Patch | undefined {
  const r = row(key, s)
  if (!r.applies || value === r.value || !r.choices.some((c) => c.value === value)) return undefined
  return { [key]: value === r.choices[0]?.value ? null : value }
}

// The closed fold's row (D54, question 7): what is inside, named as the wireframe names it, in order. Built from the
// rows given, so it names only the rows the fold holds.
const SUMMARY: Readonly<Record<OptionKey, string>> = {
  yscale: 'Y scale',
  rackview: 'rack capacity chart',
  scale: 'Scale',
  overlay: 'text-only run',
}
export function optionsSummary(rows: readonly OptionRow[]): string {
  return rows.map((r) => SUMMARY[r.key]).join(', ')
}
