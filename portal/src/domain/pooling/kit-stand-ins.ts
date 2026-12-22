// ui-kit-gap: K95 / K96. Everything Embedding and Rerank's chart does only because the kit's ParetoChart (0.1.3) lacks two
// things, in one place, so taking them from kit 0.3.0 is a change to this file and to what reads it (chart.ts,
// words.ts, pooling-chart.tsx), and to nothing else.
//
// K95: a log X axis, or tick labels of ours. The presets double the concurrency at each step, so on the kit's true
//   scale from zero b1 to b8 sit in the first eighth of the axis. Until then POOL_X is the plain axis, and POOL_SETTING
//   has the chart write "b8", "b16" beside the points where there is room. With K95: evenly spaced ticks "b1 … b64" in
//   POOL_X, and `labels` goes.
// K96: a gap in a line (an empty value at an x). Until then a failed point is left out (poolPoint), so the line joins the
//   points either side of it, and FAILED_LEFT_OFF says so in the caption. With K96: poolPoint gives the gap, and the
//   sentence goes.
//
// K12: a labelled horizontal reference line, for the E2EL limit. Its stand-in draws, so it is a component of its own:
//   pages/explorer/limit-line.tsx and .css, placed by limit-line.ts here.
import type { ParetoChartAxis, ParetoChartPoint, ParetoChartSetting } from '@furiosa-ai/ui-kit/components'
import { AXES } from '../metrics'

export const POOL_X: ParetoChartAxis = { title: AXES.conc.axisTitle }
export const POOL_SETTING: ParetoChartSetting = { title: AXES.conc.axisTitle, format: (n) => `b${n}`, labels: 'all' }

// A measured value at a concurrency, as the kit takes it; undefined where there is none (failed, or not reported).
export function poolPoint(conc: number, value: number | null): ParetoChartPoint | undefined {
  return value === null ? undefined : [conc, value, conc]
}

export const FAILED_LEFT_OFF = 'Failed points are left off the lines.'
