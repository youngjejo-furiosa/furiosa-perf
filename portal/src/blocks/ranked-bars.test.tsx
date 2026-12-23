import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { RankedBarRow } from '../domain/summary/page'
import { RankedBars } from './ranked-bars'

// RNGD vs GPU's ranked bars (D95; K14, K19; Codex #22): a kit Table, one row per model, the model a row header with its
// notes, the multiple in its own column (muted below 1×), a cell of two bars hidden from assistive technology, and the
// two values in a column at the bars' right (so every row's track is one length and the GPU bars line up), each said
// with its side, count and bound. The key heads the bars and the values together.

const ROWS: RankedBarRow[] = [
  {
    model: 'Llama-3.1-8B-Instruct',
    notes: [],
    multiple: { shown: '≥2.98×', said: 'at least 2.98×' },
    dimmed: false,
    values: [
      { shown: '≥1,912 ×4', said: 'RNGD ×4: at least 1,912' },
      { shown: '642 ×4', said: 'RTX PRO 6000 ×4: 642' },
    ],
    bars: { rngd: 85, gpu: 28.5 },
  },
  {
    model: 'Qwen3.6-27B-FP8',
    notes: ['GPU ×4 not measured'],
    multiple: { shown: '0.85×', said: '0.85×' },
    dimmed: true,
    values: [
      { shown: '690 ×4', said: 'RNGD ×4: 690' },
      { shown: '812 ×2', said: 'RTX PRO 6000 ×2: 812' },
    ],
    bars: { rngd: 24.2, gpu: 28.5 },
  },
  {
    model: 'Llama-3.3-70B-Instruct',
    notes: ['vLLM 0.11.0', 'GPU ×8 not measured'],
    multiple: { shown: '3.03×', said: '3.03×' },
    dimmed: false,
    values: [
      { shown: '3,151 ×8', said: 'RNGD ×8: 3,151' },
      { shown: '1,040 ×4', said: 'H100 80GB HBM3 ×4: 1,040' },
    ],
    bars: { rngd: 80, gpu: 26.4 },
  },
  {
    model: 'gpt-oss-120b',
    notes: [],
    multiple: { shown: '—', said: 'no multiple' },
    dimmed: false,
    values: [
      { shown: '0 ×4', said: 'RNGD ×4: 0' },
      { shown: '512 ×4', said: 'RTX PRO 6000 ×4: 512' },
    ],
    bars: { rngd: 0, gpu: 0 },
  },
]
const draw = () =>
  renderToStaticMarkup(<RankedBars rows={ROWS} label="Throughput per kW" scrollLabel="Ranked models" keyLabels={['RNGD, furiosa-llm 2026.4.0', 'RTX PRO 6000, newest version per model']} />)
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
const bodyRows = (html: string) => [...(/<tbody\b[\s\S]*<\/tbody>/.exec(html)?.[0] ?? '').matchAll(/<tr\b[\s\S]*?<\/tr>/g)].map((m) => m[0])
// What is drawn for the eye: the markup with the screen-reader-only words left out.
const seen = (html: string) => html.replace(/<span class="ranked-bars-said hidden-text">[^<]*<\/span>/g, '')
// What assistive technology reads: the markup with everything aria-hidden left out.
const read = (html: string) => html.replace(/<(\w+)[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g, '')

describe('RankedBars', () => {
  const html = draw()
  it('a kit Table named by the label, its scroll box by scrollLabel, at the default size', () => {
    expect(html).toMatch(/<table [^>]*aria-label="Throughput per kW"/)
    expect(html).toMatch(/data-size="default"/)
    expect(html).toContain('ui-table')
  })
  it('three column heads: Model, Multiple, and the two-colour key (RNGD, then the GPU)', () => {
    const heads = [...html.matchAll(/<th [^>]*scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1] ?? ''))
    expect(heads).toEqual(['Model', 'Multiple', 'RNGD, furiosa-llm 2026.4.0 RTX PRO 6000, newest version per model'])
    expect(html).toMatch(/<th [^>]*colSpan="2"[^>]*>|<th [^>]*colspan="2"[^>]*>/)
    // The swatches are colour alone: hidden from assistive technology.
    expect(html).toMatch(/<span [^>]*aria-hidden="true"[^>]*class="ranked-bars-swatch ranked-bars-swatch-rngd"|<span [^>]*class="ranked-bars-swatch ranked-bars-swatch-rngd"[^>]*aria-hidden="true"/)
  })
  it('one row per model, in order; the model is the row header, its notes after it', () => {
    const rows = bodyRows(html)
    expect(rows).toHaveLength(4)
    expect(rows.map((r) => text(/<th [^>]*scope="row"[^>]*>([\s\S]*?)<\/th>/.exec(r)?.[1] ?? ''))).toEqual([
      'Llama-3.1-8B-Instruct',
      'Qwen3.6-27B-FP8 GPU ×4 not measured',
      'Llama-3.3-70B-Instruct vLLM 0.11.0 , GPU ×8 not measured' /* the reader puts a space at each tag */,
      'gpt-oss-120b',
    ])
    expect(rows[1]).toMatch(/<span class="ranked-bars-note">GPU ×4 not measured<\/span>/)
  })
  it('each row header can take focus from the page (not a tab stop), so "more" can send it to the first row it showed (portal-orch, task 8)', () => {
    const heads = [...html.matchAll(/<th ([^>]*scope="row"[^>]*)>/g)].map((m) => m[1] ?? '')
    expect(heads).toHaveLength(ROWS.length)
    expect(heads.every((h) => /tabindex="-1"/.test(h))).toBe(true)
    expect(heads.map((h) => /data-shown-row="([^"]*)"/.exec(h)?.[1])).toEqual(ROWS.map((r) => r.model))
  })
  it('each model name takes the shared row title (F19: 16 px medium); the column head "Model" stays a column head', () => {
    const heads = [...html.matchAll(/<th ([^>]*scope="row"[^>]*)>/g)].map((m) => m[1] ?? '')
    expect(heads.every((h) => /class="[^"]*\brow-title\b[^"]*"/.test(h))).toBe(true)
    const colHeads = [...html.matchAll(/<th ([^>]*scope="col"[^>]*)>/g)].map((m) => m[1] ?? '')
    expect(colHeads.some((h) => /\brow-title\b/.test(h))).toBe(false)
    // The notes after a name keep their own type (12 px mono), not the title's.
    expect(html).toMatch(/<span class="ranked-bars-note">/)
  })
  it('the multiple in its own cell, as shown and said; muted below 1× only', () => {
    const cells = bodyRows(html).map((r) => /<td [^>]*class="[^"]*ranked-bars-multiple-cell[^"]*"[^>]*>([\s\S]*?)<\/td>/.exec(r)?.[1] ?? '')
    expect(cells.map((c) => text(seen(c)))).toEqual(['≥2.98×', '0.85×', '3.03×', '—'])
    expect(cells.map((c) => text(read(c)))).toEqual(['at least 2.98×', '0.85×', '3.03×', 'no multiple'])
    expect(cells.map((c) => /ranked-bars-multiple-dimmed/.test(c))).toEqual([false, true, false, false])
  })
  it('the bars: two per row, as long as given, hidden from assistive technology; a row with no multiple has both at zero', () => {
    const widths = bodyRows(html).map((r) => [...r.matchAll(/class="ranked-bars-bar ranked-bars-bar-(rngd|gpu)" style="inline-size:([\d.]+)%"/g)].map((m) => [m[1], Number(m[2])]))
    expect(widths).toEqual([
      [['rngd', 85], ['gpu', 28.5]],
      [['rngd', 24.2], ['gpu', 28.5]],
      [['rngd', 80], ['gpu', 26.4]],
      [['rngd', 0], ['gpu', 0]],
    ])
    for (const r of bodyRows(html)) expect(r).toMatch(/<div aria-hidden="true" class="ranked-bars-track">/)
  })
  it('the two values at the bars\' right, as shown; each said with its side, count and bound', () => {
    const cells = bodyRows(html).map((r) => /<td [^>]*class="[^"]*ranked-bars-values-cell[^"]*"[^>]*>([\s\S]*?)<\/td>/.exec(r)?.[1] ?? '')
    // Nothing else in the cell: what is seen is hidden from assistive technology, and what is said is not seen.
    expect(cells.map((c) => text(seen(read(c))))).toEqual(['', '', '', ''])
    expect(cells.map((c) => [...c.matchAll(/<span aria-hidden="true" class="ranked-bars-value[^"]*">([^<]*)<\/span>/g)].map((m) => m[1]))).toEqual([
      ['≥1,912 ×4', '642 ×4'],
      ['690 ×4', '812 ×2'],
      ['3,151 ×8', '1,040 ×4'],
      ['0 ×4', '512 ×4'],
    ])
    expect(cells.map((c) => text(read(c)))).toEqual([
      'RNGD ×4: at least 1,912 RTX PRO 6000 ×4: 642',
      'RNGD ×4: 690 RTX PRO 6000 ×2: 812',
      'RNGD ×8: 3,151 H100 80GB HBM3 ×4: 1,040',
      'RNGD ×4: 0 RTX PRO 6000 ×4: 512',
    ])
  })
  it('the kit gaps are marked in the source (K14 bars and key)', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./ranked-bars.css', import.meta.url), 'utf8')
    expect(css).toMatch(/ui-kit-gap:[^*]*K14/)
  })
  it('the rows\' room comes from the kit\'s --ui-table-pad-y on the bars and values cells, none of our own inside them (K19)', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./ranked-bars.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ selector: (m[1] ?? '').replace(/\s+/g, ' ').trim(), body: m[2] ?? '' }))
    // On the two cells whose content sets a row's height: the name cell keeps the kit's own padding, so a row with
    // notes, or a wrapped name, is no taller than before (measured both ways, kit 0.1.2 upgrade U2).
    expect(rules.filter((r) => /--ui-table-pad-y/.test(r.body)).map((r) => [r.selector, /--ui-table-pad-y:\s*var\(--ui-space-3\)/.test(r.body)])).toEqual([
      ['.ranked-bars-bars-cell, .ranked-bars-values-cell', true],
    ])
    expect(rules.filter((r) => /ranked-bars-(track|values)\b/.test(r.selector) && /padding/.test(r.body))).toEqual([])
  })
})

// F28 and F29 (feedback round 1 task 11c). The notes: no leading dot; one line of their own under the name, a wrapper
// that holds the notes and the ", " between two (Codex #2: the name, read without the wrapper, stays clean). The
// multiple: the shared row-figure class (16 px mono, regular), its colour rule unchanged.
describe('RankedBars, the notes and the figure (F28, F29)', () => {
  const html = draw()
  const heads = bodyRows(html).map((r) => /<th [^>]*scope="row"[^>]*>([\s\S]*?)<\/th>/.exec(r)?.[1] ?? '')
  const wrapper = (h: string) => /<span class="ranked-bars-notes">([\s\S]*)<\/span>$/.exec(h)?.[1]
  it('a row\'s notes sit in one wrapper after the name; a row without notes has none', () => {
    expect(heads.map((h) => wrapper(h) !== undefined)).toEqual([false, true, true, false])
    // The name is everything before the wrapper, and holds no note and no dot.
    expect(heads.map((h) => text(h.replace(/<span class="ranked-bars-notes">[\s\S]*$/, '')))).toEqual(ROWS.map((r) => r.model))
  })
  it('no drawn note starts with "·"; two notes keep ", " between them, inside the wrapper', () => {
    const notes = heads.flatMap((h) => [...h.matchAll(/<span class="ranked-bars-note">([^<]*)<\/span>/g)].map((m) => m[1] ?? ''))
    expect(notes).toEqual(['GPU ×4 not measured', 'vLLM 0.11.0', 'GPU ×8 not measured'])
    expect(notes.some((n) => /^\s*·/.test(n))).toBe(false)
    expect(wrapper(heads[2] ?? '')).toBe('<span class="ranked-bars-note">vLLM 0.11.0</span>, <span class="ranked-bars-note">GPU ×8 not measured</span>')
    expect(wrapper(heads[1] ?? '')).toBe('<span class="ranked-bars-note">GPU ×4 not measured</span>')
  })
  it('the stylesheet: the wrapper is a line of its own in the notes\' type (12 px mono, subtle); each note kept whole', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./ranked-bars.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rule = (sel: string) => new RegExp(`(?:^|\\})\\s*${sel.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''
    // An inline block the cell's full width: a line of its own, while the Model column is sized as before (task 11c).
    expect(rule('.ranked-bars-notes')).toMatch(/display:\s*inline-block/)
    expect(rule('.ranked-bars-notes')).toMatch(/inline-size:\s*100%/)
    expect(rule('.ranked-bars-notes')).toMatch(/font:\s*var\(--ui-text-meta\)/)
    expect(rule('.ranked-bars-notes')).toMatch(/color:\s*var\(--ui-color-foreground-subtle\)/)
    expect(rule('.ranked-bars-note')).toMatch(/white-space:\s*nowrap/)
  })
  it('every multiple takes the shared row figure; its colour classes stay', () => {
    const mults = bodyRows(html).map((r) => /<span aria-hidden="true" class="([^"]*\branked-bars-multiple\b[^"]*)"/.exec(r)?.[1] ?? '')
    expect(mults.every((c) => c.split(' ').includes('row-figure'))).toBe(true)
    expect(mults.map((c) => c.split(' ').includes('ranked-bars-multiple-dimmed'))).toEqual([false, true, false, false])
  })
  it('the multiple\'s own rule sets no type of its own (row-figure does), only its colour and nowrap', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(new URL('./ranked-bars.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const body = /(?:^|\})\s*\.ranked-bars-multiple\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
    expect(body).not.toMatch(/font/)
    expect(body).toMatch(/color:\s*var\(--ui-color-foreground\)/)
    expect(body).toMatch(/white-space:\s*nowrap/)
  })
})
