// What the per-batch chart (blocks/batch-bars.tsx) is given, and the two rules it draws its labels by (slice 5 task 8;
// lifted for Releases, slice 6 D146). Any number of series: RNGD vs GPU gives two sides, Releases one per release.
import type { BarChartSeries } from '@furiosa-ai/ui-kit/components'

export interface BatchChartGroup {
  conc: number
  /** "b64 (2.30×)": the batch, and its multiple where there is one (question 10 of slice 5, until K13). */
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

// What the chart says aloud, where the kit would run names together: it joins each series' name and value with a comma,
// and a name can hold commas ("RNGD ×4, furiosa-llm 2026.4.0"). Then every name is parted from its value by ":" and from
// the next by ";": "b64 (2.30×): RNGD ×4, furiosa-llm 2026.4.0: 500; RTX PRO 6000 ×2, vLLM 0.12.0: 217." Undefined where
// no name holds one (Releases' versions): the kit's own words.
export function batchesSaid(bars: Pick<BatchChartInput, 'series' | 'valueTitle' | 'categoryTitle'>, format: (v: number) => string): { chart: string; reading(category: string, rows: readonly { name: string; value: string | null }[]): string } | undefined {
  if (!bars.series.some((s) => s.name.includes(','))) return undefined
  const reading = (category: string, rows: readonly { name: string; value: string | null }[]) => `${category}: ${rows.map((r) => `${r.name}: ${r.value ?? 'no value'}`).join('; ')}.`
  const categories = [...new Set(bars.series.flatMap((s) => s.points.map((p) => String(p[0]))))]
  const valueOf = (s: BarChartSeries, c: string) => {
    const v = s.points.find((p) => String(p[0]) === c)?.[1]
    return { name: s.name, value: typeof v === 'number' ? format(v) : null }
  }
  return { chart: [`${bars.valueTitle} by ${bars.categoryTitle}.`, ...categories.map((c) => reading(c, bars.series.map((s) => valueOf(s, c))))].join(' '), reading }
}
