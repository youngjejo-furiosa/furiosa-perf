// What Explorer's chart bar holds (slice 8, the seam for round 4): the metric select, the X chips and the bar's option
// rows, each able to say it does not apply and why. ChartBar draws only this, so round 4's Measure and Scale change
// this function and the bar's metric area, and nothing else. On Text and Image + text it holds what the bar held
// before: the Y list by group (metrics.ts), both axes, and Y scale, the rack chart and Scale from options.ts. Pure.
import { AXES, metricGroups, type AxisId } from '../metrics'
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
  // The select. A group with a heading is drawn under it; one without follows a rule (Power, alone under its own name;
  // "Cost (TCO) or custom…", last), unless it is the first (Embedding and Rerank's one list). `single`: one entry of the group's own name (Power), drawn as one item rather than
  // as a list of one, which keeps the item ids the bar had before this seam.
  metric: { label: string; value: string; groups: readonly { heading?: string; single?: true; choices: readonly Choice[] }[] }
  x: { label: string; value: string; choices: readonly (Choice & Applies)[] }
  rows: readonly OptionRow[]
  // Embedding and Rerank's E2EL limit (slice 8, D157), right after the metric: only while the metric takes one (lower is
  // better). null: the field is empty.
  limit?: { label: string; value: number | null }
}

// The bar's option rows: options.ts's, but for the text-only run, which is Compare's on Image + text.
const BAR_KEYS: ReadonlySet<OptionKey> = new Set<OptionKey>(['yscale', 'rackview', 'scale'])
export function barRows(s: ExplorerScenario): OptionRow[] {
  return chartOptions(s).filter((r) => BAR_KEYS.has(r.key))
}

// Under 'comma', round 4's settled name (separator.ts).
const METRIC_LABEL: Readonly<Record<Separator, string>> = { dot: 'Y axis · metric', comma: 'Metric' }
// Embedding and Rerank (slice 8, D155): the task's metrics as one list; X is Concurrency alone, so ChartBar draws no X
// chips; no option row (Y scale, the rack chart and Scale don't apply: D168). The limit's unit goes in its label (the
// designer, 22 Dec).
const LIMIT_LABEL = 'E2EL limit (s)'
const ONE_X: MetricBar['x'] = { label: 'X axis', value: 'conc', choices: [{ value: 'conc', label: AXES.conc.label, applies: true, reason: undefined }] }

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
      value: s.y.id,
      groups: metricGroups().map((g) => {
        const choices = g.metrics.map((m) => ({ value: m.id, label: m.label }))
        // No heading over one entry of the group's own name (it would say the name twice), nor over Custom.
        if (g.metrics.length === 1 && g.metrics[0]!.label === g.group) return { single: true as const, choices }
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
