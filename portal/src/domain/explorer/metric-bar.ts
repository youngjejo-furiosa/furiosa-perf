// What Explorer's chart bar holds (slice 8, the seam for round 4): the metric select, the X chips and the bar's option
// rows, each able to say it does not apply and why. ChartBar draws only this. On Text and Image + text: one Metric list
// (layout plan, task 1), by group (metrics.ts), each total followed by itself per 8-card server; both axes; and Y
// scale and the rack chart from options.ts. Pure.
import type { Patch } from '../../settings/types'
import { AXES, findMetric, isYChoice, metricGroups, metricLabel, type AxisId } from '../metrics'
import { isPooling, type PoolingScenario } from '../pooling/state'
import { POOL_SEPARATOR, type Separator } from '../separator'
import { chartOptions, type OptionKey, type OptionRow } from './options'
import type { ExplorerScenario } from './state'

export interface Applies {
  applies: boolean
  // Why not, in the page's words; undefined where it applies.
  reason: string | undefined
}

export interface Choice {
  value: string
  label: string
}

export interface MetricBar {
  // The select. A group with a heading is drawn under it; one without follows a rule ("Cost (TCO) or custom…", last),
  // unless it is the first (Embedding and Rerank's one list).
  metric: { label: string; value: string; groups: readonly { heading?: string; choices: readonly Choice[] }[] }
  x: { label: string; value: string; choices: readonly (Choice & Applies)[] }
  rows: readonly OptionRow[]
  // Embedding and Rerank's E2EL limit (slice 8, D157), right after the metric: only while the metric takes one (lower is
  // better). null: the field is empty.
  limit?: { label: string; value: number | null }
}

// The bar's option rows: options.ts's, but for the text-only run, which is Compare's on Image + text.
const BAR_KEYS: ReadonlySet<OptionKey> = new Set<OptionKey>(['yscale', 'rackview'])
export function barRows(s: ExplorerScenario): OptionRow[] {
  return chartOptions(s).filter((r) => BAR_KEYS.has(r.key))
}

// Under 'comma', round 4's settled name (separator.ts).
const METRIC_LABEL: Readonly<Record<Separator, string>> = { dot: 'Y axis · metric', comma: 'Metric' }
// Embedding and Rerank (slice 8, D155): the task's metrics as one list; X is Concurrency alone, so ChartBar draws no X
// chips; no option row (Y scale and the rack chart don't apply: D168). The limit's unit goes in its label (the
// designer, 22 Dec).
const LIMIT_LABEL = 'E2EL limit (s)'
const ONE_X: MetricBar['x'] = { label: 'X axis', value: 'conc', choices: [{ value: 'conc', label: AXES.conc.label, applies: true, reason: undefined }] }

// ---- the metric list's entries ---------------------------------------------------------------------------------------
// A total (Output TPS, Total TPS, Power) is two entries: as measured, and per 8-card server. An entry's value is the
// metric's id, and "@8card" after it for the scaled one; the address keeps the two keys it had (`y`, `scale`).
const PER_SERVER = '@8card'

// The entry shown: the scaled one where the address scales the metric (s.scale, the scale in use).
function metricChoiceOf(s: ExplorerScenario): string {
  return s.scale === '8card' ? s.y.id + PER_SERVER : s.y.id
}

// What choosing an entry writes, in one patch: its metric, and for a total its scale, removed as measured. A metric
// with no scaled entry leaves `scale` as the address has it: it does nothing there, and picking a total writes it anew.
// The entry shown, and one the list lacks, write nothing.
export function metricPatch(s: ExplorerScenario, choice: string): Patch | undefined {
  const scaled = choice.endsWith(PER_SERVER)
  const y = scaled ? choice.slice(0, -PER_SERVER.length) : choice
  const total = findMetric(y)?.dependsOn.deviceCount === true
  if (choice === metricChoiceOf(s) || !isYChoice(y) || (scaled && !total)) return undefined
  return total ? { y, scale: scaled ? '8card' : null } : { y }
}

export function metricBar(s: ExplorerScenario | PoolingScenario): MetricBar {
  if (isPooling(s)) {
    return {
      metric: { label: METRIC_LABEL[POOL_SEPARATOR], value: s.metric.id, groups: [{ choices: s.metrics.map((m) => ({ value: m.id, label: m.label })) }] },
      x: ONE_X,
      rows: [],
      ...(s.limit.applies ? { limit: { label: LIMIT_LABEL, value: s.limit.asked } } : {}),
    }
  }
  return {
    metric: {
      label: METRIC_LABEL.dot,
      value: metricChoiceOf(s),
      groups: metricGroups().map((g) => {
        const choices = g.metrics.flatMap((m) => [
          { value: m.id, label: m.label },
          ...(m.dependsOn.deviceCount ? [{ value: m.id + PER_SERVER, label: metricLabel(m, { scale: '8card' }) }] : []),
        ])
        // No heading over Custom: its one entry says what it is.
        return g.group === 'Custom' ? { choices } : { heading: g.group, choices }
      }),
    },
    x: {
      label: 'X axis',
      value: s.x,
      choices: (Object.keys(AXES) as AxisId[]).map((a) => ({ value: a, label: AXES[a].label, applies: true, reason: undefined })),
    },
    rows: barRows(s),
  }
}
