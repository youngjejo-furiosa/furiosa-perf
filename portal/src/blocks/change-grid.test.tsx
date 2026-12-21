import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../data/point'
import type { LoadedRun, RunFile } from '../data/types'
import { num } from '../domain/numbers'
import { releaseGrid, type ReleaseGrid } from '../domain/releases/grid'
import { SETS } from '../domain/releases/releases.testing'
import { readReleases, resolveReleases } from '../domain/releases/state'
import type { RunMetric } from '../domain/run-metrics'
import { madeFile, madeIndex, madeRun } from '../domain/summary/summary.testing'
import { ChangeGrid, COUNTS_HEAD } from './change-grid'
import { ChangeMark } from './change-mark'

// Releases' table (task 7, step C; D135-D139). Drawn from the grid as it is: the heads, the counts row first, a row per
// model and count with its header said with the count, each release's value and step, the dash, the regression rule on
// exactly the worse steps, Total in the row figure with its span. Expected values come from the grid (grid.test.ts holds
// the grid to the old page); this holds the drawing to the grid.

const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/[\u00A0\s]+/g, ' ').trim()
// What is seen: the markup without the words for assistive technology only.
const seen = (html: string) => html.replace(/<span class="hidden-text"[^>]*>[^<]*<\/span>/g, '')
// What is said: the hidden words, and what is not hidden from assistive technology.
// The aria-hidden spans are cut out by depth, since a glyph sits in a span inside a count's span (Releases task 9b).
const unhidden = (html: string) => {
  let out = ''
  let depth = 0
  for (const m of html.matchAll(/<span aria-hidden="true">|<span\b[^>]*>|<\/span>|[^<]+|<[^>]+>/g)) {
    const x = m[0]
    if (depth > 0) depth += x.startsWith('</span') ? -1 : x.startsWith('<span') ? 1 : 0
    else if (x === '<span aria-hidden="true">') depth = 1
    else out += x
  }
  return out
}
const said = (html: string) => text(unhidden(html))
const rowsOf = (html: string) => [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map((m) => ({ attrs: m[1] ?? '', inner: m[2] ?? '' }))
const cellsOf = (row: string) => [...row.matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((m) => ({ tag: m[1] ?? '', attrs: m[2] ?? '', inner: m[3] ?? '' }))
const draw = (grid: ReleaseGrid, label = 'Throughput by furiosa-llm release') => renderToStaticMarkup(<ChangeGrid grid={grid} label={label} scrollLabel="Releases table" />)

// A made-up metric with one value per run (its one point's output), higher or lower better, as grid.test.ts's made().
function made(higher: boolean): RunMetric {
  return {
    id: 'tpkw',
    label: 'Made-up',
    higher,
    uses: { slo: false, rack: false, serverPower: false },
    value: (points) => (points.length ? { v: Math.max(...points.map((p) => num(p.out))), ge: false } : null),
    words: () => ({ title: 'Made-up', how: '' }),
  }
}
function madeGrid(cells: readonly { id: string; model: string; ver: string; v: number }[], higher: boolean, settings: Record<string, string> = { show: 'all' }): ReleaseGrid {
  const runs = cells.map((c) => madeRun(c.id, 'RNGD', 4, { model: c.model, ver: c.ver }))
  const files: Record<string, RunFile> = Object.fromEntries(cells.map((c) => [c.id, madeFile([{ conc: 1, out: c.v }])]))
  const r = resolveReleases(madeIndex({ runs, files }), {}, readReleases(settings), settings)
  const s = { ...r, metric: made(higher) }
  return releaseGrid(s, new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id] as RunFile)])))
}
function linkGrid(settings: Record<string, string>): ReleaseGrid {
  const set = SETS.main
  const s = resolveReleases(set.index, set.featured, readReleases(settings), settings)
  return releaseGrid(s, new Map(s.toLoad.map((id) => [id, set.file(id)])))
}

describe('ChangeMark (K60)', () => {
  it('past the band: the glyph, a no-break space and the multiple, all hidden; the words said; its class on data-change', () => {
    const html = renderToStaticMarkup(<ChangeMark multiple={{ change: 'down', glyph: '▼', text: '0.92×', said: '0.92×, worse than 5.0b3' }} />)
    expect(html).toBe('<span class="change-mark" data-change="down"><span aria-hidden="true"><span class="change-mark-glyph" data-glyph="down">▼</span>\u00A00.92×</span><span class="hidden-text">0.92×, worse than 5.0b3</span></span>')
  })
  it('past the band, better: the ▲ in its own span, marked up, so the glyph alone takes the colour (Releases task 9b)', () => {
    const html = renderToStaticMarkup(<ChangeMark multiple={{ change: 'up', glyph: '▲', text: '1.13×', said: '1.13×, better than 5.0b1' }} className="row-figure" />)
    expect(html).toBe('<span class="change-mark row-figure" data-change="up"><span aria-hidden="true"><span class="change-mark-glyph" data-glyph="up">▲</span>\u00A01.13×</span><span class="hidden-text">1.13×, better than 5.0b1</span></span>')
  })
  it('inside the band: the multiple alone', () => {
    const html = renderToStaticMarkup(<ChangeMark multiple={{ change: 'inside', glyph: '', text: '1.01×', said: '1.01×, about the same as 4.0' }} className="row-figure" />)
    expect(html).toBe('<span class="change-mark row-figure" data-change="inside"><span aria-hidden="true">1.01×</span><span class="hidden-text">1.01×, about the same as 4.0</span></span>')
  })
  it('the glyph colours: ▲ the kit\'s success mark, ▼ its danger mark, the glyph alone; a zero count\'s glyph muted with its number (Releases task 9b)', () => {
    const css = readFileSync(new URL('./change-mark.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rules = Object.fromEntries([...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim().replace(/\s+/g, ' '), m[2]?.trim()]))
    expect(rules['.change-mark-glyph[data-glyph="up"]']).toBe('color: var(--ui-color-success-mark);')
    expect(rules['.change-mark-glyph[data-glyph="down"]']).toBe('color: var(--ui-color-danger-mark);')
    expect(rules['.change-mark[data-change="inside"]']).toBe('color: var(--ui-color-foreground-muted);')
    const grid = readFileSync(new URL('./change-grid.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    expect(grid).toMatch(/\.change-grid-zero \.change-mark-glyph\s*\{\s*color: inherit;\s*\}/)
  })
})

describe('change-grid, lower is better: glyph, rule, spoken words and counts in both directions', () => {
  // A latency falling from 12 to 10 is better (▲, no rule); rising from 10 to 12 is worse (▼, the rule): the glyph is
  // the step's own, never the raw number's direction (D135; plan review Codex #3).
  const grid = madeGrid(
    [
      { id: 'f1', model: 'falls', ver: '2026.2.0', v: 12 }, { id: 'f2', model: 'falls', ver: '2026.3.0', v: 10 },
      { id: 'r1', model: 'rises', ver: '2026.2.0', v: 10 }, { id: 'r2', model: 'rises', ver: '2026.3.0', v: 12 },
    ],
    false,
  )
  const html = draw(grid)
  const body = rowsOf(html.split('<tbody')[1] ?? '')
  const cell = (key: string, ver: string) => cellsOf(body.find((r) => r.attrs.includes(`data-row="${key}"`))?.inner ?? '').find((c) => c.attrs.includes(`data-release="${ver}"`))
  it('falls: ▲ 1.20× faster, better, no rule; rises: ▼ 1.20× slower, worse, the rule', () => {
    const f = cell('falls|4', '2026.3.0')
    const r = cell('rises|4', '2026.3.0')
    expect(text(seen(f?.inner ?? ''))).toBe('10 ▲ 1.20× faster')
    expect(text(seen(r?.inner ?? ''))).toBe('12 ▼ 1.20× slower')
    expect(f?.attrs).not.toContain('data-regression')
    expect(r?.attrs).toContain('data-regression=""')
    expect(said(f?.inner ?? '')).toBe('10 1.20× faster, better than 2.0')
    expect(said(r?.inner ?? '')).toBe('12 1.20× slower, worse than 2.0')
    expect(f?.inner).toContain('data-change="up"')
    expect(r?.inner).toContain('data-change="down"')
  })
  it('Total likewise, without a rule', () => {
    const totals = body.slice(1).map((row) => cellsOf(row.inner).at(-1))
    expect(totals.map((t) => text(seen(t?.inner ?? '')))).toEqual(['▲ 1.20× faster 2.0 → 3.0', '▼ 1.20× slower 2.0 → 3.0'])
    expect(totals.every((t) => !t?.attrs.includes('data-regression'))).toBe(true)
  })
  it('the counts row counts the better as ▲ and the worse as ▼', () => {
    const counts = cellsOf(body[0]?.inner ?? '')
    expect(text(seen(counts[0]?.inner ?? ''))).toBe(COUNTS_HEAD)
    const newest = counts.find((c) => c.attrs.includes('data-counts="1 1"'))
    expect(text(seen(newest?.inner ?? ''))).toBe('▲ 1 ▼ 1')
    expect(said(newest?.inner ?? '')).toBe('3.0: 1 better, 1 worse, of 2 compared')
  })
})

describe('ChangeGrid on the main set\'s default link (Featured)', () => {
  const grid = linkGrid({})
  const html = draw(grid)
  const head = rowsOf(/<thead\b[\s\S]*?<\/thead>/.exec(html)?.[0] ?? '')[0]?.inner ?? ''
  const heads = cellsOf(head)
  const body = rowsOf(html.split('<tbody')[1] ?? '')
  it('a kit table named by the panel title, described by the order\'s words, its scroll box named', () => {
    expect(html).toMatch(/<table [^>]*aria-label="Throughput by furiosa-llm release"/)
    const id = /<table [^>]*aria-describedby="([^"]+)"/.exec(html)?.[1]
    expect(new RegExp(`<span class="hidden-text" id="${id}">([^<]*)</span>`).exec(html)?.[1]).toBe(grid.order.words)
  })
  it('heads: Model, RNGD, one per release (short name, month, flags; said as the full name), Total', () => {
    expect(heads.length).toBe(grid.heads.length + 3)
    expect(text(heads[0]?.inner ?? '')).toBe('Model')
    expect(text(heads[1]?.inner ?? '')).toBe('RNGD')
    grid.heads.forEach((h, i) => {
      const c = heads[i + 2]
      expect(c?.attrs).toContain(`data-release="${h.version}"`)
      expect(text(seen(c?.inner ?? ''))).toBe([h.short, h.month, ...(h.added.length ? [h.added.join(' ')] : [])].join(' '))
      expect(said(c?.inner ?? '')).toBe(h.version)
    })
    expect(text(heads.at(-1)?.inner ?? '')).toBe('Total')
  })
  it('only Total is marked sorted, descending, under the Total sort; nothing under Latest release or Biggest change', () => {
    expect([...head.matchAll(/aria-sort="([^"]+)"/g)].map((m) => m[1])).toEqual(['descending'])
    expect(heads.at(-1)?.attrs).toContain('aria-sort="descending"')
    for (const sort of ['latest', 'abs']) expect(draw(linkGrid({ sort }))).not.toContain('aria-sort')
  })
  it('the counts row is the first body row: its header, an empty count and Total, "▲ n ▼ m" under each compared release', () => {
    const cells = cellsOf(body[0]?.inner ?? '')
    expect(body[0]?.attrs).toContain('data-counts-row')
    expect(cells[0]).toMatchObject({ tag: 'th' })
    expect(cells[0]?.attrs).toContain('scope="row"')
    // Its label says what it counts (Releases task 9b; the designer, 21 Dec): its ▲ and ▼ each in a glyph span, coloured
    // as in the cells; said without the glyphs.
    expect(COUNTS_HEAD).toBe('Models better ▲ / worse ▼ than the previous release')
    expect(text(seen(cells[0]?.inner ?? ''))).toBe(COUNTS_HEAD)
    expect(cells[0]?.inner).toContain('better <span class="change-mark-glyph" data-glyph="up">▲</span> / worse <span class="change-mark-glyph" data-glyph="down">▼</span> than')
    expect(said(cells[0]?.inner ?? '')).toBe('Models better or worse than the previous release')
    expect(text(cells[1]?.inner ?? '')).toBe('')
    expect(text(cells.at(-1)?.inner ?? '')).toBe('')
    grid.counts.forEach((c, i) => {
      const drawn = cells[i + 2]
      expect(text(seen(drawn?.inner ?? ''))).toBe(c.compared ? `▲ ${c.up} ▼ ${c.down}` : '')
      expect(said(drawn?.inner ?? '')).toBe(c.said)
      // Each count's glyph in its own span, marked up or down; a zero keeps its muted span around glyph and number.
      if (c.compared) {
        expect(drawn?.inner).toContain(`<span${c.up ? '' : ' class="change-grid-zero"'}><span class="change-mark-glyph" data-glyph="up">▲</span>\u00A0${c.up}</span>`)
        expect(drawn?.inner).toContain(`<span${c.down ? '' : ' class="change-grid-zero"'}><span class="change-mark-glyph" data-glyph="down">▼</span>\u00A0${c.down}</span>`)
      }
    })
  })
  it('a row per shown row, in order: its header said with its count, focusable, keyed; the count; Total in the row figure', () => {
    const rows = body.slice(1)
    expect(rows.map((r) => /data-row="([^"]+)"/.exec(r.attrs)?.[1])).toEqual(grid.rows.map((r) => r.key))
    rows.forEach((row, i) => {
      const r = grid.rows[i]!
      const cells = cellsOf(row.inner)
      expect(cells[0]?.attrs).toMatch(/class="[^"]*\btable-flush row-title\b/)
      expect(cells[0]?.attrs).toContain('scope="row"')
      expect(cells[0]?.attrs).toContain('tabindex="-1"')
      expect(cells[0]?.attrs).toContain(`data-shown-row="${r.key}"`)
      expect(said(cells[0]?.inner ?? '')).toBe(`${r.model}, RNGD ×${r.n}`)
      expect(text(seen(cells[0]?.inner ?? ''))).toBe(r.model)
      expect(text(cells[1]?.inner ?? '')).toBe(`×${r.n}`)
      expect(cells.at(-1)?.inner).toMatch(/<span class="change-mark row-figure" data-change="(up|down|inside)">/)
      expect(text(seen(cells.at(-1)?.inner ?? ''))).toBe(`${r.total.glyph ? `${r.total.glyph} ` : ''}${r.total.text} ${r.total.span}`)
    })
  })
  it('each release cell: the value, the step under it with its class; a dash where the row lacks the release; the rule on exactly the worse steps', () => {
    let rules = 0
    let downs = 0
    grid.rows.forEach((r) => {
      const cells = cellsOf(body.find((b) => b.attrs.includes(`data-row="${r.key}"`))?.inner ?? '').slice(2, -1)
      grid.heads.forEach((h, j) => {
        const c = r.cells.get(h.version)
        const drawn = cells[j]
        if (!c) return expect(text(drawn?.inner ?? '')).toBe('—')
        expect(text(seen(drawn?.inner ?? ''))).toBe(c.step ? `${c.text} ${c.step.glyph ? `${c.step.glyph} ` : ''}${c.step.text}` : c.text)
        if (c.step) expect(drawn?.inner).toContain(`data-change="${c.step.change}"`)
        if (c.step?.change === 'down') downs++
        if (drawn?.attrs.includes('data-regression')) rules++
      })
    })
    expect(rules).toBe(downs)
  })
})
