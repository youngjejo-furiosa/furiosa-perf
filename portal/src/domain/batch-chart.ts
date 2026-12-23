// What the per-batch chart (blocks/batch-bars.tsx) is given, and the two rules it draws its labels by (slice 5 task 8;
// lifted for Releases, slice 6 D146). Any number of series: RNGD vs GPU gives two sides, Releases one per release.
import type { BarChartSeries } from '@furiosa-ai/ui-kit/components'

export interface BatchChartGroup {
  conc: number
  /** "b64 · 2.30×": the batch, and its multiple where there is one (question 10 of slice 5, until K13). */
  label: string
}

export interface BatchChartInput {
  /** The picked heading: the model and its whole line (Codex #21 on the slice 5 plan). */
  heading: { model: string; comparison: string }
  groups: readonly BatchChartGroup[]
  /** One point per group, by its label, in the groups' order. */
  series: BarChartSeries[]
  valueTitle: string
  categoryTitle: string
  /** Name a series drawn alone too, in the legend's place (RNGD vs GPU, where one side isn't drawn). */
  keepLegend?: boolean
  /** In place of the chart when no batch has a reading ("No measured batches."). */
  empty: string | undefined
}

// The per-batch line (Codex #5, #6 on the slice 5 plan; portal-orch: desktop first): every batch drawn, as its label
// reads, in a sentence under the chart, shown when the chart does not draw every label in full (thinned or cut short
// at a narrow width; up to kit 0.1.2 also a chart of one batch, where the kit named the bars by their series, which
// 0.1.3 draws grouped with the batch named under its bars).
export function batchLine(groups: readonly { label: string }[]): string {
  return groups.length ? `Per batch: ${groups.map((g) => g.label).join('; ')}.` : ''
}

// Whether the chart drew every label in full: the label lines it drew, each with its x (a band's lines share it), joined
// band by band, are the labels in order. Read from the drawing, since the kit does not say which names it thinned or
// cut (ui-kit-gap, K13).
export function labelsInFull(drawn: readonly { x: string; text: string }[], labels: readonly string[]): boolean {
  const bands: string[][] = []
  let at: string | undefined
  for (const d of drawn) {
    if (d.x !== at || !bands.length) bands.push([])
    at = d.x
    bands[bands.length - 1]?.push(d.text)
  }
  const joined = bands.map((b) => b.join(' '))
  return joined.length === labels.length && joined.every((t, i) => t === labels[i])
}
