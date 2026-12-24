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
import { ChangeGrid, COUNTS_SAID } from './change-grid'
import { ChangeMark } from './change-mark'

// Releases' table (layout plan, task 6: Table A). Drawn from the grid as it is: the flags line, the heads, the counts row
// first, a row per model and count with its header said with the count, each release's change with its value under it, a
// first release's value alone, the dash, Total with its own range where it differs from the head's. Expected values come
// from the grid (grid.test.ts and source.test.ts hold it to the data); this holds the drawing to the grid.

const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/[\u00A0\s]+/g, ' ').trim()
// What is seen: the markup without the words for assistive technology only.
const seen = (html: string) => html.replace(/<span class="hidden-text"[^>]*>[^<]*<\/span>/g, '')
// What is said: the hidden words, and what is not hidden from assistive technology.
// The aria-hidden spans are cut out by depth, since a glyph sits in a span inside a count's span (Releases task 9b).
const unhidden = (html: string) => {
  let out = ''
  let depth = 0
  for (const m of html.matchAll(/<span\b[^>]*>|<\/span>|[^<]+|<[^>]+>/g)) {
    const x = m[0]
    if (depth > 0) depth += x.startsWith('</span') ? -1 : x.startsWith('<span') ? 1 : 0
    else if (x.startsWith('<span aria-hidden="true"')) depth = 1
    else out += x
  }
  return out
}
const said = (html: string) => text(unhidden(html))
const rowsOf = (html: string) => [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map((m) => ({ attrs: m[1] ?? '', inner: m[2] ?? '' }))
const cellsOf = (row: string) => [...row.matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((m) => ({ tag: m[1] ?? '', attrs: m[2] ?? '', inner: m[3] ?? '' }))
const ROOM = { models: ['a-model'], counts: ['×4', '×8'] }
const draw = (grid: ReleaseGrid, label = 'Throughput by furiosa-llm release') => renderToStaticMarkup(<ChangeGrid grid={grid} room={ROOM} label={label} scrollLabel="Releases table" />)
// The table alone, without the copies its widths are read from.
const tableOf = (html: string) => /<table\b[\s\S]*<\/table>/.exec(html)?.[0] ?? ''
// A tooltip's bubble is shown on hover or focus, so it is not what the cell shows or says at rest.
const atRest = (html: string) => html.replace(/<span[^>]*role="tooltip"[^>]*>[^<]*<\/span>/g, '')
const rulesOf = (file: string) => {
  const css = readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  return Object.fromEntries([...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => [m[1]?.trim().replace(/\s+/g, ' '), m[2]?.trim().replace(/\s+/g, ' ')]))
}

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

describe('ChangeMark (K60), in its two forms', () => {
  const GLYPH = (way: 'up' | 'down') => `<span class="change-mark-glyph" data-glyph="${way}">${way === 'up' ? '▲' : '▼'}</span>`
  it('a step: the triangle and the figure in one colour, seen; the words said', () => {
    expect(renderToStaticMarkup(<ChangeMark multiple={{ change: 'down', glyph: '▼', text: '0.92×', said: '0.92×, worse than 5.0b3' }} />)).toBe(
      `<span class="change-mark" data-change="down"><span aria-hidden="true" class="change-down">${GLYPH('down')}\u00A00.92×</span><span class="hidden-text">0.92×, worse than 5.0b3</span></span>`,
    )
  })
  it('Total: the triangle alone takes the colour', () => {
    expect(renderToStaticMarkup(<ChangeMark colour="triangle" multiple={{ change: 'up', glyph: '▲', text: '1.13×', said: '1.13×, better than 5.0b1' }} className="x" />)).toBe(
      `<span class="change-mark x" data-change="up"><span aria-hidden="true"><span class="change-up">${GLYPH('up')}</span>\u00A01.13×</span><span class="hidden-text">1.13×, better than 5.0b1</span></span>`,
    )
  })
  it('inside the band: the figure alone, with no colour', () => {
    for (const colour of ['whole', 'triangle'] as const)
      expect(renderToStaticMarkup(<ChangeMark colour={colour} multiple={{ change: 'inside', glyph: '', text: '1.01×', said: '1.01×, about the same as 4.0' }} />)).toBe(
        '<span class="change-mark" data-change="inside"><span aria-hidden="true">1.01×</span><span class="hidden-text">1.01×, about the same as 4.0</span></span>',
      )
  })
  it('one place sets the colours of both themes: green better, orange worse (the user, 24 Dec); the light pair is on loan until K112', () => {
    const css = rulesOf('./change-mark.css')
    expect(css[':root']).toBe('--change-better: var(--ui-color-success-mark); --change-worse: var(--ui-color-danger-mark);')
    expect(css['.light, [data-theme="light"]']).toBe('--change-better: var(--ui-color-chart-2-second); --change-worse: var(--ui-color-chart-5-second);')
    expect(css['.change-up']).toBe('color: var(--change-better);')
    expect(css['.change-down']).toBe('color: var(--change-worse);')
    expect(readFileSync(new URL('./change-mark.css', import.meta.url), 'utf8')).toMatch(/ui-kit-gap:[^*]*K112/)
    const colours = /success|danger|chart-[0-9]|--ui-(red|blue|green|orange)/
    for (const file of ['./change-grid.css', './arrow-rows.css']) expect(Object.values(rulesOf(file)).filter((x) => colours.test(x ?? '')), file).toEqual([])
    expect(Object.entries(css).filter(([, x]) => colours.test(x ?? '')).map(([k]) => k)).toEqual([':root', '.light, [data-theme="light"]'])
  })
})

describe('change-grid, lower is better: triangle, spoken words and counts in both directions', () => {
  // A latency falling from 12 to 10 is better (▲); rising from 10 to 12 is worse (▼): the triangle is the step's own, never
  // the raw number's direction (D135; plan review Codex #3).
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
  it('falls: ▲ 1.20× faster, better; rises: ▼ 1.20× slower, worse; the value after it', () => {
    const f = cell('falls|4', '2026.3.0')
    const r = cell('rises|4', '2026.3.0')
    expect(text(seen(f?.inner ?? ''))).toBe('▲ 1.20× faster 10')
    expect(text(seen(r?.inner ?? ''))).toBe('▼ 1.20× slower 12')
    expect(said(f?.inner ?? '')).toBe('1.20× faster, better than 2.0 10')
    expect(said(r?.inner ?? '')).toBe('1.20× slower, worse than 2.0 12')
    expect(f?.inner).toContain('data-change="up"')
    expect(r?.inner).toContain('data-change="down"')
  })
  it('Total likewise; its range is the head\'s, so no row writes it', () => {
    const totals = body.slice(1).map((row) => cellsOf(row.inner).at(-1))
    expect(totals.map((t) => text(seen(t?.inner ?? '')))).toEqual(['▲ 1.20× faster', '▼ 1.20× slower'])
  })
  it('the counts row counts the better as ▲ and the worse as ▼', () => {
    const newest = cellsOf(body[0]?.inner ?? '').find((c) => c.attrs.includes('data-counts="1 1"'))
    expect(text(seen(atRest(newest?.inner ?? '')))).toBe('▲ 1 ▼ 1')
    expect(newest?.inner).toContain('aria-label="3.0. All 2 rows: 1 better, 1 worse."')
  })
})

describe('Table A: a row\'s own range, the counts and the flags', () => {
  const grid = madeGrid(
    [
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a3', model: 'a', ver: '2026.4.0', v: 120 },
      { id: 'b2', model: 'b', ver: '2026.3.0', v: 100 }, { id: 'b3', model: 'b', ver: '2026.4.0', v: 101 },
      { id: 'c1', model: 'c', ver: '2026.2.0', v: 100 }, { id: 'c2', model: 'c', ver: '2026.3.0', v: 101 },
    ],
    true,
  )
  const bodyOf = (html: string) => rowsOf(html.split('<tbody')[1] ?? '')
  it('the range is in Total\'s head, and in a row that starts later or ends sooner', () => {
    const html = draw(grid)
    expect(text(cellsOf(rowsOf(tableOf(html))[0]?.inner ?? '').at(-1)?.inner ?? '')).toBe('Total 2.0 to 4.0')
    const totals = Object.fromEntries(bodyOf(html).slice(1).map((r) => [/data-row="([^"]+)"/.exec(r.attrs)?.[1], text(seen(cellsOf(r.inner).at(-1)?.inner ?? ''))]))
    expect(totals).toEqual({ 'a|4': '▲ 1.20×', 'b|4': '1.01× 3.0 to 4.0', 'c|4': '1.01× 2.0 to 3.0' })
  })
  it('the counts: "—" where nothing was compared, empty for the first release, a tooltip on a tab stop for the rest', () => {
    const one = madeGrid(
      [
        { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a3', model: 'a', ver: '2026.4.0', v: 120 },
        { id: 'b2', model: 'b', ver: '2026.3.0', v: 100 }, { id: 'b3', model: 'b', ver: '2026.4.0', v: 101 },
      ],
      true,
      { show: 'all', q: 'b' },
    )
    const cells = cellsOf(bodyOf(draw(one))[0]?.inner ?? '').slice(2, -1)
    expect(cells.map((c) => text(seen(atRest(c.inner))))).toEqual(['', '—', '▲ 0 ▼ 0'])
    expect(cells.map((c) => (c.inner.match(/tabindex="0"/g) ?? []).length)).toEqual([0, 0, 1])
    expect(said(cells[1]?.inner ?? '')).toBe('3.0: nothing compared')
    expect(text(/<span[^>]*role="tooltip"[^>]*>([^<]*)<\/span>/.exec(cells[2]?.inner ?? '')?.[1] ?? '')).toBe('Rows shown: 0 better, 0 worse. All 2 rows: 1 better, 0 worse.')
    // Zeros are muted, triangle too: no colour class.
    expect(cells[2]?.inner).not.toMatch(/change-(up|down)/)
  })
  it('the flags, once each, in one line before the table; no line without any; none in a head', () => {
    const html = draw({ ...grid, flags: [{ flag: 'overlap', releases: '2.0' }, { flag: 'npu-sampling', releases: '3.0 and 4.0' }] })
    const line = /<p class="change-grid-flags"[^>]*>([\s\S]*?)<\/p>/.exec(html)
    expect(text(line?.[1] ?? '').replaceAll(' ,', ',')).toBe('Flags turned on: overlap in 2.0, npu-sampling in 3.0 and 4.0')
    expect(html.indexOf('change-grid-flags')).toBeLessThan(html.indexOf('<table'))
    expect(tableOf(html)).not.toMatch(/overlap|npu-sampling/)
    expect(draw(grid)).not.toContain('change-grid-flags')
  })
  it('the widths are read from every ranked row and every name and count the index has, whatever is listed (0 px)', () => {
    const copies = (html: string) => /<div class="change-grid-copies"[\s\S]*?<\/div>/.exec(html)?.[0]
    const listed = (settings: Record<string, string>) => copies(draw(madeGrid([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 123456 }, { id: 'b1', model: 'b', ver: '2026.2.0', v: 1 }, { id: 'b2', model: 'b', ver: '2026.3.0', v: 2 }], true, settings)))
    expect(listed({ show: 'all' })).toBeDefined()
    expect(listed({ show: 'all', q: 'b' })).toBe(listed({ show: 'all' }))
    expect(text(listed({ show: 'all' }) ?? '')).toMatch(/123,456/)
    expect(text(listed({ show: 'all' }) ?? '')).toMatch(/a-model.*×4 ×8/)
  })
  it('a value is measured in the type it is drawn in: a first release\'s at 14 px, the others at 12', () => {
    const copies = /<div class="change-grid-copies"[\s\S]*?<\/div>/.exec(draw(madeGrid([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 123456 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 1234 }], true)))?.[0]
    expect(copies).toContain('<span class="change-grid-first">123,456</span>')
    expect(copies).toContain('<span class="change-grid-value">1,234</span>')
  })
})

// The user, 24 Dec: on a phone the count is under the model name and its column is gone; heard once at every width.
describe('the count: in its column, or under the name on a narrow page; said by the row header alone', () => {
  const grid = linkGrid({ show: 'all', metric: 'tpkw' })
  const html = draw(grid)
  const rows = rowsOf(tableOf(html))
  it('every cell of the RNGD column is hidden from a screen reader, the head and the counts row\'s included', () => {
    expect(rows.length).toBeGreaterThan(3)
    for (const r of rows) {
      const cell = cellsOf(r.inner)[1]
      expect([cell?.attrs.includes('change-grid-count'), cell?.attrs.includes('aria-hidden="true"')]).toEqual([true, true])
    }
  })
  it('the count under the name is hidden from it too, with a layout as a part of its own that goes to the next line whole', () => {
    const head = (key: string) => cellsOf(rows.find((r) => r.attrs.includes(`data-row="${key}"`))?.inner ?? '')[0]?.inner ?? ''
    expect(head('s3-releases-layout|4|tp2-dp2')).toContain('<span aria-hidden="true" class="change-grid-under">×4 <span class="change-grid-layout">tp2-dp2</span></span>')
    expect(said(head('s3-releases-layout|4|tp2-dp2'))).toBe('s3-releases-layout, RNGD ×4 tp2-dp2')
    expect(head(grid.rows.find((r) => !r.layout)?.key ?? '')).toMatch(/<span aria-hidden="true" class="change-grid-under">×\d+<\/span>/)
  })
  it('one of the two is drawn: the one under the name only where the page is narrow, the column only where it isn\'t', () => {
    const css = rulesOf('./change-grid.css')
    expect(css['.change-grid-under']).toBe('display: none;')
    expect(css['.change-grid-box[data-narrow] .change-grid-under']).toContain('display: block;')
    expect(css['.change-grid-box[data-narrow] .change-grid-count']).toBe('display: none;')
  })
})

describe.each([['Featured', {}], ['All', { show: 'all' }]] as [string, Record<string, string>][])('ChangeGrid on the main set\'s default link (%s)', (list, settings) => {
  const grid = linkGrid(settings)
  const html = draw(grid)
  const head = rowsOf(/<thead\b[\s\S]*?<\/thead>/.exec(html)?.[0] ?? '')[0]?.inner ?? ''
  const heads = cellsOf(head)
  const body = rowsOf(html.split('<tbody')[1] ?? '')
  it('a kit table named by the panel title, described by the order\'s words, its scroll box named', () => {
    expect(html).toMatch(/<table [^>]*aria-label="Throughput by furiosa-llm release"/)
    const id = /<table [^>]*aria-describedby="([^"]+)"/.exec(html)?.[1]
    expect(new RegExp(`<span class="hidden-text" id="${id}">([^<]*)</span>`).exec(html)?.[1]).toBe(grid.order.words)
  })
  it('heads: Model, RNGD, one per release (its version, its month in words; said as the full name), Total with the common range', () => {
    expect(heads.length).toBe(grid.heads.length + 3)
    expect(text(heads[0]?.inner ?? '')).toBe('Model')
    expect(text(heads[1]?.inner ?? '')).toBe('RNGD')
    grid.heads.forEach((h, i) => {
      const c = heads[i + 2]
      expect(c?.attrs).toContain(`data-release="${h.version}"`)
      expect(h.when).toMatch(/^[A-Z][a-z]{2} \d{4}$/)
      expect(text(seen(c?.inner ?? ''))).toBe(`${h.short} ${h.when}`)
      expect(said(c?.inner ?? '')).toBe(h.version)
    })
    expect(text(heads.at(-1)?.inner ?? '')).toBe(`Total ${grid.span}`)
  })
  it('only Total is marked sorted, descending, under the Total sort; nothing under Latest release or Biggest change', () => {
    expect([...head.matchAll(/aria-sort="([^"]+)"/g)].map((m) => m[1])).toEqual(['descending'])
    expect(heads.at(-1)?.attrs).toContain('aria-sort="descending"')
    for (const sort of ['latest', 'abs']) expect(draw(linkGrid({ sort }))).not.toContain('aria-sort')
  })
  it('the counts row is the first body row: its label said and not seen, an empty count and Total, "▲ n ▼ m" under each compared release, in its colours but for a zero', () => {
    const cells = cellsOf(body[0]?.inner ?? '')
    expect(body[0]?.attrs).toContain('data-counts-row')
    expect(cells[0]).toMatchObject({ tag: 'th' })
    expect(cells[0]?.attrs).toContain('scope="row"')
    expect(text(seen(cells[0]?.inner ?? ''))).toBe('')
    expect(said(cells[0]?.inner ?? '')).toBe(COUNTS_SAID)
    expect(COUNTS_SAID).toBe('Rows better and worse than the previous release with a result for the model')
    expect(text(cells[1]?.inner ?? '')).toBe('')
    expect(text(cells.at(-1)?.inner ?? '')).toBe('')
    let coloured = 0
    grid.counts.forEach((c, i) => {
      const drawn = cells[i + 2]?.inner ?? ''
      expect(text(seen(atRest(drawn)))).toBe(c.compared ? `▲ ${c.up} ▼ ${c.down}` : i ? '—' : '')
      if (!c.tip) return
      // The tooltip by focus: a tab stop that names its release and says the same words.
      expect(drawn).toContain(`tabindex="0"`)
      expect(unHtml(/aria-label="([^"]*)"/.exec(drawn)?.[1] ?? '')).toBe(c.said)
      expect(text(/<span[^>]*role="tooltip"[^>]*>([^<]*)<\/span>/.exec(drawn)?.[1] ?? '')).toBe(c.tip)
      if (!c.compared) return
      expect(drawn).toContain(`<span class="${c.up ? 'change-up' : 'change-grid-zero'}"><span class="change-mark-glyph" data-glyph="up">▲</span>\u00A0${c.up}</span>`)
      expect(drawn).toContain(`<span class="${c.down ? 'change-down' : 'change-grid-zero'}"><span class="change-mark-glyph" data-glyph="down">▼</span>\u00A0${c.down}</span>`)
      coloured += Number(c.up > 0) + Number(c.down > 0)
    })
    expect(coloured).toBeGreaterThan(0)
  })
  it('a row per shown row, in order: its header said with its count, focusable, keyed; the count; Total, its triangle alone coloured, with its own range where it differs', () => {
    const rows = body.slice(1)
    expect(rows.map((r) => /data-row="([^"]+)"/.exec(r.attrs)?.[1])).toEqual(grid.rows.map((r) => r.key))
    let own = 0
    rows.forEach((row, i) => {
      const r = grid.rows[i]!
      const cells = cellsOf(row.inner)
      expect(cells[0]?.attrs).toMatch(/class="[^"]*\btable-flush row-title\b/)
      expect(cells[0]?.attrs).toContain('scope="row"')
      expect(cells[0]?.attrs).toContain('tabindex="-1"')
      expect(cells[0]?.attrs).toContain(`data-shown-row="${r.key}"`)
      expect(said(cells[0]?.inner ?? '')).toBe(`${r.model}, RNGD ${r.count}`)
      // The count is written under the name too, where the column has no room (change-grid.css shows one of the two).
      expect(text(seen(cells[0]?.inner ?? ''))).toBe(`${r.model} ${r.count}`)
      expect(text(cells[1]?.inner ?? '')).toBe(r.count)
      const total = cells.at(-1)?.inner ?? ''
      expect(total).toContain(`<span class="change-mark change-grid-lead" data-change="${r.total.change}">`)
      expect(total).not.toMatch(/aria-hidden="true" class="change-(up|down)"/)
      if (r.total.span !== grid.span) own++
      expect(text(seen(total))).toBe(`${r.total.glyph ? `${r.total.glyph} ` : ''}${r.total.text}${r.total.span === grid.span ? '' : ` ${r.total.span}`}`)
    })
    // Only All has a row whose range is its own.
    expect(own > 0).toBe(list === 'All')
  })
  it('each release cell: the change, then the value; a row\'s first release its value alone; a dash where the row lacks the release; no rule and no red on any', () => {
    let firsts = 0
    grid.rows.forEach((r) => {
      const cells = cellsOf(body.find((b) => b.attrs.includes(`data-row="${r.key}"`))?.inner ?? '').slice(2, -1)
      grid.heads.forEach((h, j) => {
        const c = r.cells.get(h.version)
        const drawn = cells[j]?.inner ?? ''
        if (!c) return expect(text(drawn)).toBe('—')
        expect(text(seen(drawn))).toBe(c.step ? `${c.step.glyph ? `${c.step.glyph} ` : ''}${c.step.text} ${c.text}` : c.text)
        if (c.step) expect(drawn).toContain(`<span class="change-mark change-grid-lead" data-change="${c.step.change}">`)
        else {
          firsts++
          expect(drawn).toContain('class="change-grid-first"')
          expect(said(drawn)).toBe(`${c.said}, first release with a result`)
        }
      })
    })
    expect(firsts).toBe(grid.rows.length)
    expect(html).not.toContain('data-regression')
  })
})
