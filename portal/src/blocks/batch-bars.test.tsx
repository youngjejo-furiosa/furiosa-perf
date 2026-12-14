import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BatchBars as Bars } from '../domain/summary/batches'
import { BatchBarsChart, BatchLine } from './batch-bars'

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
