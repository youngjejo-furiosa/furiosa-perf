// Chart options (D54, D55; slice 4 task 2): the three options, always all three and in this order, each with the old
// page's choices (explorer.js:506-510) in the wireframe's words. A row that does not apply keeps the value the address
// asks (Codex 7): that key stays in the address untouched, so it works again once it applies. Since the chart controls
// placement (option A, 14 Dec) the first two are on the chart bar (chart-bar.tsx) and the text-only run is in Compare on
// Image + text (text-only-run.tsx). The old fourth, Scale, is entries of the metric list since the layout plan's task 1
// (metric-bar.ts). "Rack chart" is the bar's shorter name for the rack capacity chart. Pure: those parts only draw what
// this returns.
import type { Patch } from '../../settings/types'
import { OVERLAYS, RACKVIEWS, YSCALES, type ExplorerScenario } from './state'

export type OptionKey = 'yscale' | 'rackview' | 'overlay'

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

// The choices of each row, the default first (state.ts YSCALES, RACKVIEWS, OVERLAYS).
const CHOICES: Readonly<Record<OptionKey, readonly { value: string; label: string }[]>> = {
  yscale: YSCALES.map((value) => ({ value, label: value === 'log' ? 'Log' : 'Linear' })),
  rackview: RACKVIEWS.map((value) => ({ value, label: value === 'show' ? 'On' : 'Off' })),
  overlay: OVERLAYS.map((value) => ({ value, label: { total: 'Same total length', text: 'Same text length', off: 'Hide' }[value] })),
}
const LABEL: Readonly<Record<OptionKey, string>> = {
  yscale: 'Y scale',
  rackview: 'Rack chart',
  overlay: 'Text-only run',
}
const ORDER: readonly OptionKey[] = ['yscale', 'rackview', 'overlay']

// Whether a row applies, and why not (D55). Y scale and the rack chart always apply; the text-only run with Image + text.
function reasonOf(key: OptionKey, s: ExplorerScenario): string | undefined {
  if (key === 'overlay' && s.task !== 'image-text') return 'Does not apply: used with Image + text'
  return undefined
}

function row(key: OptionKey, s: ExplorerScenario): OptionRow {
  const reason = reasonOf(key, s)
  return { key, label: LABEL[key], choices: CHOICES[key], value: s.asked[key], applies: reason === undefined, reason }
}

export function chartOptions(s: ExplorerScenario): readonly [OptionRow, OptionRow, OptionRow] {
  const [a, b, c] = ORDER.map((k) => row(k, s)) as [OptionRow, OptionRow, OptionRow]
  return [a, b, c]
}

// What choosing a value writes (D52, D53: the page writes it with a replace): the default removes the key, another
// value writes it. The value shown, a value that is not one of the row's choices, and a row that does not apply write
// nothing.
export function optionPatch(s: ExplorerScenario, key: OptionKey, value: string): Patch | undefined {
  const r = row(key, s)
  if (!r.applies || value === r.value || !r.choices.some((c) => c.value === value)) return undefined
  return { [key]: value === r.choices[0]?.value ? null : value }
}
