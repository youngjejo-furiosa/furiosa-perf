import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BatchChartInput } from '../domain/batch-chart'
import { batchLine } from '../domain/batch-chart'
import type { BatchBars as Bars } from '../domain/summary/batches'
import { BatchBarsChart, BatchLine, BatchReadings } from './batch-bars'

// RNGD vs GPU's per-batch chart (D96; slice 5 task 8): a level-3 heading with the picked model, its comparison line, the
// kit BarChart (RNGD the brand series, the GPU the second; one group per batch, its label with the multiple; the old
// page's number format), and the per-batch line for a chart that does not show every label in full (Codex #5, #6).

const groups = [
  { conc: 1, label: 'b1 · 2.50× faster', rngd: 10, gpu: 25, ratio: 2.5, multiple: '2.50× faster' },
  { conc: 4, label: 'b4', rngd: null, gpu: 20.04, ratio: null, multiple: undefined },
]
const BARS: Bars = {
  heading: { model: 'Qwen3.6-27B-FP8', comparison: 'RNGD ×8 · RTX PRO 6000 ×2 · vLLM 0.12.0' },
  groups,
  series: [
    { id: 'rngd', name: 'RNGD ×8 · furiosa-llm 2026.4.0', brand: true, points: groups.map((g) => [g.label, g.rngd] as const) },
    { id: 'gpu', name: 'RTX PRO 6000 ×2 · vLLM 0.12.0', points: groups.map((g) => [g.label, g.gpu] as const) },
  ],
  runs: { rngd: 'r', gpu: 'g' },
  valueTitle: 'TPOT p50 (ms)',
  categoryTitle: 'Batch (concurrency)',
  empty: undefined,
}
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('BatchBarsChart', () => {
  const html = renderToStaticMarkup(<BatchBarsChart bars={BARS} line="Per batch: b1 · 2.50× faster; b4." />)
  it('a section named by its level-3 heading, the picked model, with its comparison line under it', () => {
    const id = /<section [^>]*aria-labelledby="([^"]+)"/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`<h3 [^>]*id="${id}"[^>]*>Qwen3.6-27B-FP8</h3>`))
    expect(text(html)).toContain('Qwen3.6-27B-FP8 RNGD ×8 · RTX PRO 6000 ×2 · vLLM 0.12.0')
  })
  it("the kit BarChart, its axes titled, the series named in its legend (the body's key, question 11)", () => {
    expect(html).toContain('data-slot="bar-chart"')
    expect(html).toContain('TPOT P50 (MS)')
    expect(html).toContain('BATCH (CONCURRENCY)')
    expect(html).toContain('RNGD ×8 · furiosa-llm 2026.4.0')
    expect(html).toContain('RTX PRO 6000 ×2 · vLLM 0.12.0')
  })
  it("values written in the old page's format (Codex #7): 20.04 is '20.0', not the kit's default", () => {
    // The accessible label lists every reading with the format given.
    const label = /<svg [^>]*aria-label="([^"]*)"/.exec(html)?.[1] ?? ''
    expect(label).toContain('b1 · 2.50× faster: RNGD ×8 · furiosa-llm 2026.4.0 10, RTX PRO 6000 ×2 · vLLM 0.12.0 25.')
    expect(label).toContain('b4: RNGD ×8 · furiosa-llm 2026.4.0 no value, RTX PRO 6000 ×2 · vLLM 0.12.0 20.0.')
  })
  it('the per-batch line is not drawn until the chart is seen not to show every label in full', () => {
    expect(html).not.toContain('Per batch:')
  })
  it('one series drawn alone where the page compares two: its name in the legend’s place; two, the kit’s own legend', () => {
    const alone = (bars: Bars) => /<div [^>]*data-legend=""[^>]*>(.*?)<\/div>/.exec(renderToStaticMarkup(<BatchBarsChart bars={bars} line="" />))?.[1]
    expect(text(alone({ ...BARS, series: BARS.series.slice(0, 1), keepLegend: true }) ?? '')).toBe('RNGD ×8 · furiosa-llm 2026.4.0')
    expect(alone({ ...BARS, series: BARS.series.slice(0, 1) })).toBeUndefined()
    expect(alone({ ...BARS, keepLegend: true })).toBeUndefined()
  })
  it('nothing to draw: "No measured batches." in place of the chart', () => {
    const empty = renderToStaticMarkup(<BatchBarsChart bars={{ ...BARS, groups: [], series: BARS.series.map((s) => ({ ...s, points: [] })), empty: 'No measured batches.' }} line="" />)
    expect(empty).not.toContain('data-slot="bar-chart"')
    expect(text(empty)).toContain('No measured batches.')
  })
})

describe('BatchLine', () => {
  it('the per-batch line, its text batchLine\'s, each batch kept whole so a label never breaks across lines (seen at 375)', () => {
    const html = renderToStaticMarkup(<BatchLine groups={groups} />)
    expect(html.replace(/<[^>]+>/g, '')).toBe('Per batch: b1 · 2.50× faster; b4.')
    expect([...html.matchAll(/<span class="batch-bars-item">([^<]*)<\/span>/g)].map((m) => m[1])).toEqual(['b1 · 2.50× faster', 'b4'])
    expect(html).toContain('data-batch-line=""')
  })
})

// Slice 6 D146: the chart takes any number of series (Releases draws one per release), its groups only a batch and a
// label. RNGD vs GPU's BatchBars is one such input.
describe('BatchBarsChart, any number of series', () => {
  const g3 = [
    { conc: 1, label: 'b1 · 1.20×' },
    { conc: 16, label: 'b16' },
  ]
  const THREE: BatchChartInput = {
    heading: { model: 's6-six', comparison: 'RNGD ×8 · 2026.4.0 → 2026.5.0b5' },
    groups: g3,
    series: [
      { id: 'c', name: 'furiosa-llm 2026.5.0b5', brand: true, points: [['b1 · 1.20×', 12], ['b16', 30]] },
      { id: 'b', name: 'furiosa-llm 2026.5.0b0', points: [['b1 · 1.20×', 11], ['b16', null]] },
      { id: 'a', name: 'furiosa-llm 2026.4.0', points: [['b1 · 1.20×', 10], ['b16', 28]] },
    ],
    valueTitle: 'Output TPS',
    categoryTitle: 'Batch (concurrency)',
    empty: undefined,
  }
  const html = renderToStaticMarkup(<BatchBarsChart bars={THREE} line={batchLine(g3)} />)
  it('every series is drawn and named, in the order given', () => {
    const label = /<svg [^>]*aria-label="([^"]*)"/.exec(html)?.[1] ?? ''
    expect(label).toContain('b1 · 1.20×: furiosa-llm 2026.5.0b5 12, furiosa-llm 2026.5.0b0 11, furiosa-llm 2026.4.0 10.')
    expect(label).toContain('b16: furiosa-llm 2026.5.0b5 30, furiosa-llm 2026.5.0b0 no value, furiosa-llm 2026.4.0 28.')
  })
  it('the heading is the input\'s', () => {
    expect(text(html)).toContain('s6-six RNGD ×8 · 2026.4.0 → 2026.5.0b5')
  })
  it('RNGD vs GPU\'s BatchBars is a BatchChartInput (typecheck), and draws the same through it', () => {
    const asInput: BatchChartInput = BARS
    expect(renderToStaticMarkup(<BatchBarsChart bars={asInput} line="" />)).toBe(renderToStaticMarkup(<BatchBarsChart bars={BARS} line="" />))
  })
  it('the per-batch line of groups that carry only a batch and a label', () => {
    expect(batchLine(g3)).toBe('Per batch: b1 · 1.20×; b16.')
    expect(renderToStaticMarkup(<BatchLine groups={g3} />).replace(/<[^>]+>/g, '')).toBe('Per batch: b1 · 1.20×; b16.')
  })
})

// Releases task 9 (plan review Codex #10; portal-orch's Q3, 21 Dec): where the chart cannot show its readings (the kit
// drew no bar: more than the width holds, as six series at 375), each batch's sentence as a plain line under it, in the
// caption's type. Only where readings are given: RNGD vs GPU gives none and draws as before.
describe('BatchBarsChart, the readings as lines where the chart cannot show them', () => {
  const readings = ['b1: 2026.5.0b5 12, 2026.4.0 10; 2026.5.0b5 over 2026.4.0 1.20×.', 'b16: 2026.5.0b5 30, 2026.4.0 28; 2026.5.0b5 over 2026.4.0 1.07×.']
  it('not drawn until the chart is seen to draw no bar (the desktop case)', () => {
    const html = renderToStaticMarkup(<BatchBarsChart bars={BARS} line="Per batch: b1 · 2.50× faster; b4." readings={readings} />)
    expect(html).not.toContain('data-batch-readings')
  })
  it('RNGD vs GPU\'s markup is unchanged by the new prop left out', () => {
    expect(renderToStaticMarkup(<BatchBarsChart bars={BARS} line="x" />)).toBe(renderToStaticMarkup(<BatchBarsChart bars={BARS} line="x" readings={undefined} />))
  })
  it('the lines: one paragraph per batch, its sentence as given, in a block marked for the checks', () => {
    const html = renderToStaticMarkup(<BatchReadings lines={readings} />)
    expect(html).toContain('data-batch-readings=""')
    expect([...html.matchAll(/<p class="batch-bars-reading">([^<]*)<\/p>/g)].map((m) => m[1])).toEqual(readings)
  })
})
