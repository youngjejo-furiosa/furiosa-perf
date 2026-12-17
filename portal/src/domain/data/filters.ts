// The Data page's filters (slice 7; D108-D111, D116): what the address asks, what is applied, the three selects' option
// lists, the filtered runs and the table's order, by the old page's rules (data.js:7-10, :38-40). Pure: the page reads
// the store and the index and passes them in.
import type { RunSummary } from '../../data/types'
import type { Patch, RawSettings } from '../../settings/types'
import type { Choice, SelectControl } from '../controls'
import { famOrder, hardwareLabel } from '../platforms'
import { taskName, tasksInOrder } from '../scenario'
import { cmpVer } from '../versions'

export type FilterKey = 'kind' | 'dtask' | 'hw'
// Each filter's raw value; '' is All.
export interface DataFilters {
  kind: string
  dtask: string
  hw: string
  q: string
}

// The order of names on this page is English's on every browser (D116; the slice 7 plan's Codex review, #18): the
// old page used the reader's own language, an accepted difference (D125).
const LANG = 'en'
export const byName = (a: string, b: string) => a.localeCompare(b, LANG)

// D108: the old keys with their raw values. `task` is not the task key (it is Explorer's); `dtask` is. A missing key
// and an empty value are both All; the search is kept as written, spaces included.
export function readData(settings: RawSettings): DataFilters {
  const read = (key: string) => (Object.hasOwn(settings, key) ? (settings[key] as string) : '')
  return { kind: read('kind'), dtask: read('dtask'), hw: read('hw'), q: read('q') }
}

// D109: a select writes its key with the raw value, the search writes its text untrimmed; "All" and an emptied search
// remove the key (the old page wrote `kind=`; both read as All).
export function filterPatch(key: FilterKey | 'q', value: string): Patch {
  return { [key]: value === '' ? null : value }
}

// D109, slice 7 task 5 (the plan's Codex review, #9): what committing the search writes. The field keeps a draft while
// the reader types; Enter, leaving the field and its clear button commit it. The draft is written only onto the address
// it was typed on (`typedAt`, the address of the last keystroke), compared with the address at the moment of the commit
// (`here`): a commit that comes late, after Back, Forward or any other change of address, writes nothing, and the field
// then shows the address's own search. The value the address already asks (`asked`) writes nothing either.
export function searchPatch(value: string, asked: string, typedAt: string | undefined, here: string): Patch | undefined {
  if (typedAt === undefined || typedAt !== here || value === asked) return undefined
  return filterPatch('q', value)
}

// Feedback round 1, task 10 (F20, F21; the round plan's Codex review, #22): the tab of "Download by", Platform first
// (Q9). It is in the address under `by`, which no page of the old viewer or of the portal wrote before, so no address a
// site made holds it: `model` and `run` name those tabs; no key, and any other value (empty, another case, `platform`),
// is Platform, and an unknown value is not rewritten (D110's rule for a filter). Choosing a tab writes only `by` and
// replaces the address (the store's default, D109); Platform removes the key; the tab already shown writes nothing,
// so an unknown value stays until another tab is chosen.
export type DataTab = 'platform' | 'model' | 'run'
export const DATA_TABS: readonly DataTab[] = ['platform', 'model', 'run']
export function readTab(settings: RawSettings): DataTab {
  const by = Object.hasOwn(settings, 'by') ? settings['by'] : undefined
  return by === 'model' || by === 'run' ? by : 'platform'
}
export function tabPatch(tab: DataTab, shown: DataTab): Patch | undefined {
  if (tab === shown) return undefined
  return { by: tab === 'platform' ? null : tab }
}

// Hardware in family order (RNGD, H100, H200, RTX, other), then by name: the table's and the tiles' order (D111).
export const compareHardware = (a: string, b: string) => famOrder(a) - famOrder(b) || byName(a, b)

// One list of choices headed by "All". The empty value is left out: it is All's, so a run whose value is empty cannot
// be chosen apart from every run (the old list offered it as a second '' that chose every run); it is shown under All.
// Two values that would read the same both show the raw value (D111).
function choices(values: readonly string[], label: (v: string) => string): Choice[] {
  const named = values.filter((v) => v !== '').map((v) => ({ value: v, label: label(v) }))
  const twice = new Set(named.map((c) => c.label).filter((l, i, all) => all.indexOf(l) !== i))
  return [{ value: '', label: 'All' }, ...named.map((c) => (twice.has(c.label) ? { value: c.value, label: c.value } : c))]
}

// D110, D111. The options come from every run, never narrowed by the other filters (data.js:38): Kind raw in code-unit
// order; Task named (D112), the portal's four first, then the rest by raw id; Hardware named, in family order. A
// value no run has (matched exactly, case included) reads as All for its key: the select says All and nothing is
// filtered by it; the key stays in the address until the control is changed. Known is judged against every run, so
// two known values that share no run still give no row. The search is applied as asked.
export function resolveData(
  runs: readonly RunSummary[],
  asked: DataFilters,
): { applied: DataFilters; controls: readonly [SelectControl<FilterKey>, SelectControl<FilterKey>, SelectControl<FilterKey>] } {
  const distinct = (pick: (r: RunSummary) => string) => [...new Set(runs.map(pick))]
  const applied: DataFilters = { ...asked }
  const control = (key: FilterKey, label: string, options: Choice[]): SelectControl<FilterKey> => {
    if (!options.some((o) => o.value === asked[key])) applied[key] = ''
    return { key, label, value: applied[key], options }
  }
  const controls = [
    control('kind', 'Kind', choices(distinct((r) => r.kind).sort(), (v) => v)),
    control('dtask', 'Task', choices(tasksInOrder(distinct((r) => r.task)), taskName)),
    control('hw', 'Hardware', choices(distinct((r) => r.hw).sort(compareHardware), hardwareLabel)),
  ] as const
  return { applied, controls }
}

// The runs the filters keep, in index order: the CSVs' order (data.js:7-10). Kind, task and hardware match exactly;
// the search is a substring of the model id, a space and the version, case ignored, not trimmed.
export function filterRuns(runs: readonly RunSummary[], applied: DataFilters): RunSummary[] {
  const q = applied.q.toLowerCase()
  return runs.filter(
    (r) =>
      (!applied.kind || r.kind === applied.kind) &&
      (!applied.dtask || r.task === applied.dtask) &&
      (!applied.hw || r.hw === applied.hw) &&
      (!q || `${r.model_id} ${r.ver}`.toLowerCase().includes(q)),
  )
}

// The table's order (data.js:39-40): family, hardware, device count, newest version first, task, short model. Rows
// equal on all six keys keep the order they are given in (the sort is stable): index order.
export function compareRuns(a: RunSummary, b: RunSummary): number {
  return (
    compareHardware(a.hw, b.hw) || a.n - b.n || cmpVer(b.ver, a.ver) || byName(a.task, b.task) || byName(a.model, b.model)
  )
}
export function sortRuns(runs: readonly RunSummary[]): RunSummary[] {
  return [...runs].sort(compareRuns)
}
