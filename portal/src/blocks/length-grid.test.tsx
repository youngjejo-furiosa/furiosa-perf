import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { CellTipFacts } from './cell-tip'
import { LengthGrid, type LengthGridProps } from './length-grid'

// The grid and a cell's tooltip as markup, on hand-made cells (slice 8 task 4). The words come from the caller; what the
// browser alone shows (opening, places, widths) is scripts/explorer-pooling.mjs.

const TIP: CellTipFacts = {
  head: 'ISL 512, b1',
  runs: [{ name: 'RNGD ×4', identity: { brand: true, shade: 1 } }, { name: 'H100 ×1', identity: { brand: false, slot: 1, shade: 1 } }],
  rows: [{ id: 'tok', label: 'Total TPS', values: ['512', '600'], strong: true }, { id: 'reqps', label: 'RPS', values: ['1', '—'], strong: false }],
  notes: ['The server cut each text to 400 tokens.'],
  said: 'ISL 512, b1. RNGD ×4: Total TPS 512.',
}
const GRID: LengthGridProps['grid'] = {
  heads: ['b1', 'b2', 'b4'],
  rows: [
    {
      len: 512, label: '512', selected: true,
      cells: [
        { conc: 1, kind: 'value', text: '512', multiple: { text: '0.85×', below: true }, truncated: { text: '↓400 tok' }, missed: { text: '0.8 RPS' }, said: '512, cut' },
        { conc: 2, kind: 'failed', reason: 'Timed out.', said: 'failed: Timed out' },
        { conc: 4, kind: 'none' },
      ],
    },
    { len: 8192, label: '8192', selected: false, cells: [], failedWhole: 'Failed at every concurrency.' },
  ],
}
const html = renderToStaticMarkup(<LengthGrid grid={GRID} label="Grid" scrollLabel="Grid" tipOf={() => TIP} />)
const lines = (cell: string) => [...cell.matchAll(/data-line="(\w+)"[^>]*>([^<]*)</g)].map((m) => [m[1], m[2]])
const cells = html.split('<td').slice(1)

describe('LengthGrid', () => {
  it('a cell’s lines in order: the value, the missed load, the cut text, the multiple; a failed one says so, then why', () => {
    expect(lines(cells[0] as string)).toEqual([['value', '512'], ['missed', '0.8 RPS'], ['truncated', '↓400 tok'], ['multiple', '0.85×']])
    expect(lines(cells[1] as string)).toEqual([['failed', 'failed'], ['reason', 'Timed out.']])
  })
  it('a measured or failed cell is a tab stop named in words and described by the tooltip’s sentences alone; an unmeasured one is a dash and no stop', () => {
    expect(html.match(/tabindex="0"/gi)).toHaveLength(2)
    expect(cells[0]).toContain('aria-label="512, cut"')
    const id = /role="group"[^>]*/.exec(cells[0] as string)?.[0].match(/aria-describedby="([^"]*)"/)?.[1] ?? /aria-describedby="([^"]*)"[^>]*role="group"/.exec(cells[0] as string)?.[1]
    expect(cells[0]).toContain(`id="${id}">${TIP.said}</span>`)
    expect(cells[2]).toMatch(/data-cell="none"[^>]*>—</)
    expect(cells[2]).not.toContain('tooltip')
  })
  it('the tooltip: a column for each run, the chart’s metric marked, its table hidden from a screen reader', () => {
    expect(cells[0]).toMatch(/aria-hidden="true" class="cell-tip-seen"/)
    expect([...(cells[0] as string).matchAll(/class="series-swatch"/g)]).toHaveLength(2)
    expect([...(cells[0] as string).matchAll(/data-strong="" data-tip-row="(\w+)"/g)].map((m) => m[1])).toEqual(['tok'])
    expect([...(cells[0] as string).matchAll(/class="cell-tip-value">([^<]*)/g)].map((m) => m[1])).toEqual(['512', '600', '1', '—'])
  })
  it('a row that failed whole is one sentence across every column', () => {
    expect(html).toMatch(/colspan="3"[^>]*>Failed at every concurrency\.</i)
  })
})
