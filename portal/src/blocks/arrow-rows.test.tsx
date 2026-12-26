import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../data/point'
import type { LoadedRun, RunFile } from '../data/types'
import { num } from '../domain/numbers'
import { arrowRows, type Arrows } from '../domain/releases/arrows'
import { releaseGrid, type ReleaseGrid } from '../domain/releases/grid'
import { SETS } from '../domain/releases/releases.testing'
import { readReleases, resolveReleases } from '../domain/releases/state'
import type { RunMetric } from '../domain/run-metrics'
import { madeFile, madeIndex, madeRun } from '../domain/summary/summary.testing'
import { ARROW_HEAD, ArrowRows, AXIS_HEAD } from './arrow-rows'

// Releases' arrows view (task 8; D141, plan review Codex #14, #18): drawn from the grid's rows and the arrows' places,
// joined by key. The places are arrows.ts's (arrows.test.ts holds them to the oracle from the old page's values); this
// holds the drawing to them: every mark at its share of the track, the head pointing the way Total moved and none at
// equal endpoints, the track hidden from assistive technology with the releases said as text and shown in the kit
// Tooltip, and each row's header and Total as the table draws them.

const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/[\u00A0\s]+/g, ' ').trim()
const rowsOf = (html: string) => [...html.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/g)].map((m) => ({ attrs: m[1] ?? '', inner: m[2] ?? '' }))
const cellsOf = (row: string) => [...row.matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/g)].map((m) => ({ tag: m[1] ?? '', attrs: m[2] ?? '', inner: m[3] ?? '' }))
// What assistive technology gets of a piece of markup: everything outside an aria-hidden subtree.
function said(html: string): string {
  let out = html
  for (;;) {
    const at = out.search(/<(\w+)\b[^>]*aria-hidden="true"[^>]*>/)
    if (at < 0) break
    const tag = /<(\w+)/.exec(out.slice(at))?.[1] as string
    // The matching close tag, counting nested tags of the same name.
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g')
    re.lastIndex = at
    let depth = 0
    let end = out.length
    for (let m = re.exec(out); m; m = re.exec(out)) {
      depth += m[1] ? -1 : 1
      if (depth === 0) {
        end = m.index + m[0].length
        break
      }
    }
    out = out.slice(0, at) + out.slice(end)
  }
  return text(out)
}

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
const V = ['2026.2.0', '2026.3.0', '2026.4.0', '2026.5.0']
// Made-up rows for the geometry cases (Codex #4): a long arrow with a tick, a tick past the head, equal endpoints, a
// regression, two ticks at one place, a row inside the band.
const CASES: Record<string, readonly (number | null)[]> = {
  up: [100, 150, 200, null],
  excursion: [100, 153, 110, null],
  trip: [100, 77, 100, null],
  down: [100, 50, null, null],
  same: [100, 120, 120, 130],
  in: [100, 101, null, null],
}
function madeView(higher = true): { grid: ReleaseGrid; arrows: Arrows } {
  const cells = Object.entries(CASES).flatMap(([model, vs]) => vs.flatMap((v, i) => (v === null ? [] : [{ id: `${model}-${i}`, model, ver: V[i] as string, v }])))
  const runs = cells.map((c) => madeRun(c.id, 'RNGD', 4, { model: c.model, ver: c.ver }))
  const files: Record<string, RunFile> = Object.fromEntries(cells.map((c) => [c.id, madeFile([{ conc: 1, out: c.v }])]))
  const settings = { show: 'all', view: 'arrows' }
  const r = resolveReleases(madeIndex({ runs, files }), {}, readReleases(settings), settings)
  const s = { ...r, metric: made(higher) }
  const grid = releaseGrid(s, new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id] as RunFile)])))
  return { grid, arrows: arrowRows(grid, higher) }
}
const draw = (v: { grid: ReleaseGrid; arrows: Arrows }) =>
  renderToStaticMarkup(<ArrowRows grid={v.grid} arrows={v.arrows} label="Made-up by furiosa-llm release" scrollLabel="Release arrows" />)
const pct = (x: number) => `${x}%`

describe('ArrowRows: the heads (D141)', () => {
  const v = madeView()
  const html = draw(v)
  const head = cellsOf(rowsOf(html)[0]?.inner ?? '')
  it('Model, RNGD, the track and Total; Total marked sorted, descending (the arrows are ranked by it)', () => {
    expect(head.map((c) => c.tag)).toEqual(['th', 'th', 'th', 'th'])
    expect([text(head[0]?.inner ?? ''), text(head[1]?.inner ?? ''), text(head[3]?.inner ?? '')]).toEqual(['Model', 'RNGD', `Total ${v.grid.span}`])
    expect(v.grid.span).toBe('2.0 to 5.0')
    expect(head[3]?.attrs).toContain('aria-sort="descending"')
    expect(head.filter((c) => c.attrs.includes('aria-sort'))).toHaveLength(1)
  })
  it('the axis labels in the track\'s head, each at its place, 1× always; hidden, the head named in words', () => {
    const axis = head[2]?.inner ?? ''
    const labels = [...axis.matchAll(/<span class="arrow-rows-label"[^>]*style="inset-inline-start:([^"]+)"[^>]*>([^<]*)<\/span>/g)].map((m) => [m[1], m[2]])
    expect(labels).toEqual(v.arrows.axis.ticks.map((t) => [pct(t.at), t.label]))
    expect(labels.map((l) => l[1])).toContain('1×')
    expect(said(axis)).toBe(AXIS_HEAD)
  })
  it('the table is named by the panel title and described by the order\'s words (its scroll box is named in the browser, while it overflows)', () => {
    expect(html).toMatch(/<table[^>]*aria-label="Made-up by furiosa-llm release"/)
    const described = /<table[^>]*aria-describedby="([^"]+)"/.exec(html)?.[1] as string
    expect(text(new RegExp(`id="${described}"[^>]*>([^<]*)<`).exec(html)?.[1] ?? '')).toBe(v.grid.order.words)
  })
})

describe('ArrowRows: a row, joined to its arrow by key (Codex #14)', () => {
  const v = madeView()
  const html = draw(v)
  const body = rowsOf(html).slice(1)
  it('one row per row of the grid, in its order (by Total)', () => {
    expect(body.map((r) => /data-row="([^"]+)"/.exec(r.attrs)?.[1])).toEqual(v.grid.rows.map((r) => r.key))
    expect(v.grid.rows.map((r) => r.key)).toEqual(['up|4', 'same|4', 'excursion|4', 'in|4', 'trip|4', 'down|4'])
  })
  it('the row header: the model seen, said with its count, flush, row-title, tabIndex -1 and data-shown-row', () => {
    for (const [i, r] of v.grid.rows.entries()) {
      const th = cellsOf(body[i]?.inner ?? '')[0]
      expect(th?.attrs).toContain('scope="row"')
      expect(th?.attrs).toContain('table-flush row-title change-grid-model"')
      expect(th?.attrs).toContain('tabindex="-1"')
      expect(th?.attrs).toContain(`data-shown-row="${r.key}"`)
      expect(said(th?.inner ?? '')).toBe(`${r.model}, RNGD ×4`)
    }
  })
  it('the count is said by the row\'s header alone: its column, head and cells, is hidden from a screen reader, as in the table', () => {
    const [head, ...rows] = rowsOf(html)
    expect(cellsOf(head?.inner ?? '')[1]?.attrs).toContain('aria-hidden="true"')
    expect(rows.map((r) => cellsOf(r.inner)[1]?.attrs.includes('aria-hidden="true"'))).toEqual(v.grid.rows.map(() => true))
  })
  it('the count, then the track, then Total as the table draws it: its triangle alone coloured, its own range under it where it differs from the head\'s', () => {
    for (const [i, r] of v.grid.rows.entries()) {
      const cells = cellsOf(body[i]?.inner ?? '')
      expect(text(cells[1]?.inner ?? '')).toBe('×4')
      expect(cells[2]?.attrs).toContain(' arrow-rows-track-cell"')
      const total = cells[3]?.inner ?? ''
      expect(total).toContain(`<span class="change-mark change-grid-lead" data-change="${r.total.change}">`)
      expect(total).not.toMatch(/aria-hidden="true" class="change-(up|down)"/)
      expect(said(total)).toBe(r.total.span === v.grid.span ? r.total.said : `${r.total.said} ${r.total.span}`)
    }
  })
})

describe('ArrowRows: the track (D141), every mark at its share', () => {
  const v = madeView()
  const html = draw(v)
  const body = rowsOf(html).slice(1)
  const track = (key: string) => cellsOf(body[v.grid.rows.findIndex((r) => r.key === key)]?.inner ?? '')[2]?.inner ?? ''
  const arrow = (key: string) => v.arrows.rows.find((a) => a.key === key) as Arrows['rows'][number]
  it('the strip from 0.98× to 1.02× behind every row, the dot at 1×, the track in Total\'s class', () => {
    for (const a of v.arrows.rows) {
      const t = track(a.key)
      expect(t).toContain(`<rect class="arrow-rows-strip" x="${pct(v.arrows.axis.band.from)}" y="0" width="${pct(v.arrows.axis.band.to - v.arrows.axis.band.from)}" height="100%">`)
      expect(t).toContain(`<circle class="arrow-rows-dot" cx="${pct(a.one)}" cy="50%" r="4">`)
      expect(t).toContain(`data-change="${a.change}"`)
    }
    expect(['in|4', 'trip|4'].map((k) => arrow(k).change)).toEqual(['inside', 'inside'])
  })
  it('a tick per release between at its place, one each even where two coincide; a tick past the head stays where it is', () => {
    for (const a of v.arrows.rows) {
      const ticks = [...track(a.key).matchAll(/<line class="arrow-rows-tick" data-release="([^"]+)" x1="([^"]+)" x2="([^"]+)"/g)].map((m) => [m[1], m[2], m[3]])
      expect(ticks).toEqual(a.ticks.map((t) => [t.version, pct(t.at), pct(t.at)]))
    }
    expect(arrow('same|4').ticks[0]?.at).toBe(arrow('same|4').ticks[1]?.at)
    expect(arrow('excursion|4').ticks[0]?.at).toBeGreaterThan(arrow('excursion|4').head)
  })
  it('the head at Total, its tip on the place, pointing the way Total moved; the shaft from the dot to the head\'s base', () => {
    const right = track('up|4')
    const a = arrow('up|4')
    expect(right).toContain(`<svg class="arrow-rows-head" x="${pct(a.head)}" y="50%" overflow="visible"><polygon points="${ARROW_HEAD.right}"></polygon></svg>`)
    expect(right).toContain(`<rect class="arrow-rows-shaft" style="x:${pct(a.one)};width:calc(${pct(a.head - a.one)} - 8px);y:calc(50% - 1px);height:2px"`)
    const left = track('down|4')
    const d = arrow('down|4')
    expect(left).toContain(`<svg class="arrow-rows-head" x="${pct(d.head)}" y="50%" overflow="visible"><polygon points="${ARROW_HEAD.left}"></polygon></svg>`)
    expect(left).toContain(`<rect class="arrow-rows-shaft" style="x:calc(${pct(d.head)} + 8px);width:calc(${pct(d.one - d.head)} - 8px);y:calc(50% - 1px);height:2px"`)
  })
  it('equal endpoints: the dot alone, no shaft and no head (none at exactly 1×); the dip still ticked', () => {
    const t = track('trip|4')
    expect(arrow('trip|4').direction).toBe('none')
    expect(t).not.toContain('arrow-rows-head')
    expect(t).not.toContain('arrow-rows-shaft')
    expect(t).toContain('arrow-rows-tick')
  })
  it('lower is better: the head follows Total\'s direction, not the raw numbers\'', () => {
    const lower = madeView(false)
    const h = draw(lower)
    const up = lower.arrows.rows.find((a) => a.key === 'down|4') as Arrows['rows'][number]
    // 100 → 50 on a lower-is-better metric is 2× better: right.
    expect(up.direction).toBe('right')
    expect(h).toContain(`<svg class="arrow-rows-head" x="${pct(up.head)}" y="50%" overflow="visible"><polygon points="${ARROW_HEAD.right}"></polygon></svg>`)
  })
})

describe('ArrowRows: the releases as text (Codex #18; Q2: the kit Tooltip on hover, no new tab stop)', () => {
  const v = madeView()
  const html = draw(v)
  const body = rowsOf(html).slice(1)
  it('the track is hidden from assistive technology; the cell says the row\'s releases, and the Tooltip shows the same words', () => {
    for (const [i, a] of v.arrows.rows.entries()) {
      const cell = cellsOf(body[i]?.inner ?? '')[2]?.inner ?? ''
      expect(said(cell)).toBe(a.said)
      expect(cell).toMatch(/^<span data-slot="tooltip" aria-hidden="true"/)
      expect(text(/<span[^>]*role="tooltip"[^>]*>([^<]*)<\/span>/.exec(cell)?.[1] ?? '')).toBe(a.said)
    }
    expect(v.arrows.rows.find((a) => a.key === 'excursion|4')?.said).toBe('Each release over 2.0: 3.0 is 1.53×, 4.0 is 1.10×.')
  })
  it('no tab stop: nothing in the arrows takes focus but the row headers, by script (tabIndex -1)', () => {
    expect(html).not.toMatch(/tabindex="(?!-1)/)
  })
})

describe('ArrowRows on a reference link: every row of the grid drawn, joined to its arrow', () => {
  it('main, every row in the arrows view: as many rows as the grid, each key once', () => {
    const settings = { show: 'all', view: 'arrows' }
    const set = SETS.main
    const s = resolveReleases(set.index, set.featured, readReleases(settings), settings)
    const grid = releaseGrid(s, new Map(s.toLoad.map((id) => [id, set.file(id)])))
    const html = draw({ grid, arrows: arrowRows(grid, s.metric.higher) })
    const keys = rowsOf(html).slice(1).map((r) => /data-row="([^"]+)"/.exec(r.attrs)?.[1])
    expect(keys).toEqual(grid.rows.map((r) => r.key))
    expect(keys.length).toBeGreaterThan(10)
  })
  it('a row without its arrow is refused (arrowPairs), never drawn half', () => {
    const v = madeView()
    expect(() => draw({ grid: v.grid, arrows: { ...v.arrows, rows: v.arrows.rows.slice(1) } })).toThrow(/up\|4/)
  })
})
