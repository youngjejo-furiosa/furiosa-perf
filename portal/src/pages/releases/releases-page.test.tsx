import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Loadable, LoadedRun } from '../../data/types'
import { arrowRows } from '../../domain/releases/arrows'
import { releasePerBatch } from '../../domain/releases/batches'
import { NONE_FEATURED, NONE_RANKED, NO_RESULTS, releaseGrid } from '../../domain/releases/grid'
import { pageFacts, pickPatch, releaseBody, SORT_FIXED } from '../../domain/releases/page'
import { SETS, settingsOf } from '../../domain/releases/releases.testing'
import { madeFile, madeIndex, madeRun } from '../../domain/summary/summary.testing'
import { decodeRunFile } from '../../data/point'
import { hashCodec } from '../../settings/codec'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { readReleases, resolveReleases, type ReleasesScenario } from '../../domain/releases/state'
import { releaseWords } from '../../domain/releases/words'
import { joinUnits, panelTitle } from '../../domain/format'
import { ReleasesView } from './releases-page'

// Releases (slice 6 task 6), in layout B2 (D128): the column's raised cards (RNGD with Devices, Scenario), the server
// power fold for a metric that divides by it; one raised panel, its bar holding Metric and Sort by, the view
// switch at the bar's end for the at-SLO metrics (D140); its head the metric's title and "How this is calculated"; the
// caption under the body. D145's states and D143's empty lines. The body is the table (task 7), the arrows (task 8),
// or the tiles and the picked row's chart (task 9). First in the panel, the model search, Featured or All and the count
// (layout plan, task 3). The facts blob (D148) is pageFacts of what the page drew from.

const MAIN = SETS.main
const scenario = (settings: Record<string, string> = {}): ReleasesScenario => resolveReleases(MAIN.index, MAIN.featured, readReleases(settings), settings)
const filesOf = (s: ReleasesScenario): Loadable<ReadonlyMap<string, LoadedRun>> => ({ state: 'ready', value: new Map(s.toLoad.map((id) => [id, MAIN.file(id)])) })
const draw = (settings: Record<string, string> = {}, runs?: Loadable<ReadonlyMap<string, LoadedRun>>) => {
  const s = scenario(settings)
  return renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={runs ?? filesOf(s)} settings={settings} />)
}
// What the domain works out for an address with every file at hand: what the page must draw from.
function worked(settings: Record<string, string> = {}) {
  const s = scenario(settings)
  const loaded = new Map(s.toLoad.map((id) => [id, MAIN.file(id)]))
  const grid = releaseGrid(s, loaded)
  const body = releaseBody(s)
  const perBatch = body === 'per-batch' ? releasePerBatch(s, grid, loaded) : undefined
  const arrows = body === 'arrows' ? arrowRows(grid, s.metric.higher) : undefined
  const words = releaseWords(s, grid, perBatch)
  return { s, grid, perBatch, arrows, words, facts: pageFacts(s, settings, { state: 'ready', grid, arrows, perBatch, words }) }
}
const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const facts = (html: string) => JSON.parse(unHtml(/data-facts="([^"]*)"/.exec(html)?.[1] ?? 'null'))
const h2s = (html: string) => [...html.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map((m) => text(m[1] ?? ''))
const labels = (html: string) => [...html.matchAll(/<label\b[^>]*>(.*?)<\/label>/g)].map((m) => text(m[1] ?? ''))
const column = (html: string) => html.split('<div class="side-page-main">')[0] ?? ''
const main = (html: string) => /<div class="side-page-main">([\s\S]*)$/.exec(html)?.[1] ?? ''
const bar = (html: string) => /<div class="panel-bar">([\s\S]*?)<\/div><div[^>]*class="ui-card-header/.exec(main(html))?.[1] ?? ''
const caption = (html: string) => /<div class="panel-caption"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
const captionLines = (html: string) => [...caption(html).matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => text(m[1] ?? ''))
// The search row and the line under it, and what the panel draws after them.
const searchOf = (html: string) => /<div class="model-search"[\s\S]*?<\/p><\/div>/.exec(main(html))?.[0] ?? ''
const under = (html: string) => main(html).split('data-model-count')[1] ?? ''
const line = (html: string) => text(/<p class="model-search-count"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? 'none')
const LOADING: Loadable<never> = { state: 'loading' }
// The chips drawn in a bar, each with its words and whether it is pressed.
const chips = (b: string) => [...b.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].filter((m) => /data-state="(on|off)"/.test(m[1] ?? '')).map((m) => [m[2], /data-state="on"/.test(m[1] ?? '') ? 'on' : 'off'])

describe('ReleasesView: the page in layout B2 (D128)', () => {
  const html = draw()
  const { words, grid, facts: want } = worked()

  it('one level-1 title "Releases", the column cards (RNGD, Scenario, Server power), then the panel titled by the metric', () => {
    expect([...html.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1])).toEqual(['Releases'])
    expect(h2s(html)).toEqual(['RNGD', 'Scenario', 'Server power', text(joinUnits(panelTitle(words.title)))])
    expect(html).not.toContain('ui-separator')
  })
  it('the column holds what is compared: Devices; Task, Shape, the SLO; then server power with RNGD\'s field alone', () => {
    expect(labels(column(html))).toEqual(['Devices', 'Task', 'Shape (ISL / OSL)', 'SLO (tok/s per user)', 'RNGD'])
  })
  it('the bar: Metric and Sort by, then the view switch "View" (Table, Arrows) at its end, Table pressed (D140)', () => {
    const b = bar(html)
    expect(b).toMatch(/role="toolbar"/)
    expect(b).toMatch(/aria-label="View controls"/)
    expect(labels(b)).toEqual(['Metric', 'Sort by', 'View'])
    expect(chips(b)).toEqual([['Table', 'on'], ['Arrows', 'off']])
    const end = /<div class="view-bar-end">([\s\S]*)$/.exec(b)?.[1] ?? ''
    expect(labels(end)).toEqual(['View'])
    expect([...end.matchAll(/<button\b[^>]*>([^<]*)<\/button>/g)].map((m) => [m[1], /aria-checked="true"|data-state="on"/.test(m[0])])).toEqual([
      ['Table', true],
      ['Arrows', false],
    ])
    // Sort by can be chosen in the table.
    expect(b).not.toMatch(/disabled=""/)
  })
  it('the head: the title and "How this is calculated", closed, with the method\'s lines; the caption under the body, each line its own', () => {
    expect(text(main(html))).toContain('How this is calculated')
    for (const line of words.method) expect(text(main(html))).toContain(text(joinUnits(line)))
    expect(captionLines(html)).toEqual(words.caption.map((l) => text(joinUnits(l))))
    expect(words.caption.length).toBe(2)
    expect(caption(html)).toContain('3 kW')
  })
  it('the caption\'s key and the method note: every ▲ and ▼ is drawn as its own glyph, ▲ up and ▼ down, the words around them plain (Releases task 10; the designer\'s rule of 21 Dec)', () => {
    // The glyph spans the cells use (ChangeGlyph), so the key takes the same colours as the marks it explains.
    const glyphs = (h: string) => [...h.matchAll(/<span class="change-mark-glyph" data-glyph="(up|down)">([▲▼])<\/span>/g)].map((m) => `${m[1]} ${m[2]}`)
    // Glyphs not inside a glyph span: what is left once the spans are taken out.
    const bare = (h: string) => (h.replace(/<span class="change-mark-glyph" data-glyph="(up|down)">[▲▼]<\/span>/g, '').match(/[▲▼]/g) ?? []).length
    expect(glyphs(caption(html))).toEqual(['up ▲', 'down ▼'])
    expect(bare(caption(html))).toBe(0)
    const note = /<div class="method-note-body"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    expect(note).not.toBe('')
    expect(glyphs(note)).toEqual(['up ▲', 'down ▼', 'up ▲', 'down ▼', 'up ▲', 'down ▼'])
    expect(bare(note)).toBe(0)
    // The words read as before: the glyph spans change what is drawn, not what is said or compared.
    expect(captionLines(html)).toEqual(words.caption.map((l) => text(joinUnits(l))))
  })
  it('the table view draws the table (task 7), marked as the result; no stand-in line', () => {
    expect(main(html)).toMatch(/data-view="table"/)
    expect([...main(html).matchAll(/data-releases-result="([^"]+)"/g)].map((m) => m[1])).toEqual(['table'])
    expect(main(html)).not.toContain('data-releases-body')
    expect(text(main(html))).not.toMatch(/\d+ rows? ranked\./)
    // Every shown row has its header, keyed for Down in the search.
    expect([...main(html).matchAll(/data-shown-row="([^"]+)"/g)].map((m) => m[1])).toEqual(grid.rows.map((r) => r.key))
    expect(grid.rows.length).toBeLessThan(grid.ranked.length)
  })
  it('the arrows view draws the arrows (task 8), marked as the result, every shown row keyed; no stand-in line', () => {
    for (const settings of [{ view: 'arrows' }, { view: 'arrows', show: '10' }, { view: 'arrows', show: 'all', sort: 'latest' }] as Record<string, string>[]) {
      const m = main(draw(settings))
      const w = worked(settings)
      expect(m, JSON.stringify(settings)).toMatch(/data-view="arrows"/)
      expect([...m.matchAll(/data-releases-result="([^"]+)"/g)].map((x) => x[1]), JSON.stringify(settings)).toEqual(['arrows'])
      expect(m).toContain('class="arrow-rows-box"')
      expect(m).not.toContain('data-releases-body')
      // The rows by Total, whatever Sort by says (Codex #8), each header keyed for Down in the search.
      expect([...m.matchAll(/data-shown-row="([^"]+)"/g)].map((x) => x[1]), JSON.stringify(settings)).toEqual(w.grid.rows.map((r) => r.key))
      expect(w.grid.order.sort).toBe('total')
    }
  })
  it('a per-batch metric draws the tiles and the picked row\'s chart (task 9), marked as the result; no stand-in line', () => {
    for (const settings of [{ metric: 'tps' }, { metric: 'tps', show: '10' }, { metric: 'tpot', show: 'all', pick: 's3-releases|4' }, { metric: 'tps', pick: 'nope' }] as Record<string, string>[]) {
      const m = main(draw(settings))
      const w = worked(settings)
      const p = w.perBatch
      const at = JSON.stringify(settings)
      expect(p, at).toBeDefined()
      if (!p) continue
      expect(m, at).toMatch(/data-view="per-batch"/)
      expect([...m.matchAll(/data-releases-result="([^"]+)"/g)].map((x) => x[1]), at).toEqual(['per-batch'])
      expect(m).not.toContain('data-releases-body')
      expect(text(m), at).not.toMatch(/\d+ rows? ranked\./)
      // The tiles: a group named "Models", one button per row shown, keyed by the row's key, in the rows' order; the
      // pick pressed (the first where the address names no tile); the line without Total, Total its figure.
      expect(m).toMatch(/role="group" aria-label="Models"/)
      expect([...m.matchAll(/data-shown-row="([^"]+)"/g)].map((x) => x[1]), at).toEqual(w.grid.rows.map((r) => r.key))
      expect([...m.matchAll(/<button[^>]*aria-pressed="true"[^>]*data-shown-row="([^"]+)"/g)].map((x) => x[1]), at).toEqual([p.pick])
      if (settings.pick === 'nope') expect(p.pick).toBe(w.grid.rows[0]?.key)
      for (const t of p.tiles) {
        expect(text(m)).toContain(`${t.title} ${t.line} ${t.figure?.shown}`)
        expect(t.line).not.toContain(t.figure?.shown as string)
      }
      expect(m).toContain('model-tiles-figure row-figure')
      // The chart: the picked row's model as its heading, the series newest first, the newest the brand one.
      expect(m).toMatch(new RegExp(`<h3 [^>]*>${p.bars.heading.model}</h3>`))
      expect(m).toContain('data-slot="bar-chart"')
      expect(p.bars.series.map((x) => x.brand === true)).toEqual(p.bars.series.map((_, i) => i === 0))
      // Not until the chart is seen to draw no bar: no readings lines in the first draw.
      expect(m).not.toContain('data-batch-readings')
    }
  })
  it('a tile\'s figure is muted inside ±2% and in the text colour past it either way, with no glyph (Q1)', () => {
    const six = SETS.six
    const settings = { metric: 'tps', show: 'all' }
    const s = resolveReleases(six.index, six.featured, readReleases(settings), settings)
    const html = renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={{ state: 'ready', value: new Map(s.toLoad.map((id) => [id, six.file(id)])) }} settings={settings} />)
    const figures = [...html.matchAll(/<div class="(model-tiles-figure[^"]*)">([^<]*)<\/div>/g)].map((x) => [x[1]?.includes('dimmed'), x[2]])
    const loaded = new Map(s.toLoad.map((id) => [id, six.file(id)]))
    const grid = releaseGrid(s, loaded)
    expect(figures).toEqual(grid.rows.map((r) => [r.total.change === 'inside', r.total.text]))
    expect(figures.some((f) => f[0])).toBe(true)
    expect(figures.some((f) => !f[0])).toBe(true)
    expect(figures.every((f) => !/[▲▼]/.test(String(f[1])))).toBe(true)
  })
  it('a pick holding an encoded "|" survives a reload: the tile it names is pressed and charted (a made-up index; Codex #19)', () => {
    const at = (id: string, model: string, ver: string) => madeRun(id, 'RNGD', 4, { model, ver })
    const runs = [at('a1', 'foo', '2026.3.0'), at('a2', 'foo', '2026.4.0'), at('b1', 'foo|bar', '2026.3.0'), at('b2', 'foo|bar', '2026.4.0')]
    const pts = (out: number) => madeFile([{ conc: 1, out }, { conc: 4, out: out * 3 }])
    const files = { a1: pts(300), a2: pts(450), b1: pts(100), b2: pts(120) }
    const index = madeIndex({ runs, files })
    const address = hashCodec.write({ page: 'releases', settings: { metric: 'tps', show: 'all', scen: '1024/1024', pick: 'foo|bar|4' } })
    expect(address).toContain('pick=foo%7Cbar%7C4')
    // A reload reads the same address.
    const settings = createSettingsStore({ window: createFakeWindow(address) }).getRoute().settings
    const s = resolveReleases(index, {}, readReleases(settings), settings)
    const loaded = new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(files[id as keyof typeof files])]))
    const m = main(renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={{ state: 'ready', value: loaded }} settings={settings} />))
    expect([...m.matchAll(/data-shown-row="([^"]+)"/g)].map((x) => unHtml(x[1] ?? ''))).toEqual(['foo|4', 'foo|bar|4'])
    expect([...m.matchAll(/<button[^>]*aria-pressed="true"[^>]*data-shown-row="([^"]+)"/g)].map((x) => unHtml(x[1] ?? ''))).toEqual(['foo|bar|4'])
    expect(m).toMatch(/<h3 [^>]*>foo\|bar<\/h3>/)
    // The tile pressed writes its id whole, and the address it makes reads back the same.
    const grid = releaseGrid(s, loaded)
    const body = releasePerBatch(s, grid, loaded)
    expect(pickPatch(body, 'foo|bar|4')).toEqual({ pick: 'foo|bar|4' })
    expect(pickPatch(body, 'foo|bar')).toBeUndefined()
    expect(readReleases(settingsOf(hashCodec.write({ page: 'releases', settings: { ...settings, pick: 'foo|bar|4' } }))).pick).toBe('foo|bar|4')
  })
  it('an empty line is marked as the empty result; loading and a failed file mark no result', () => {
    expect([...main(draw({ task: 'image-text' })).matchAll(/data-releases-result="([^"]+)"/g)].map((x) => x[1])).toEqual(['empty'])
    expect(main(draw({}, LOADING))).not.toContain('data-releases-result')
    expect(main(draw({}, { state: 'failed', message: 'x' }))).not.toContain('data-releases-result')
  })
  it('the search, Featured or All beside it and the count of rows under them, after the note and before the result; an old Top N link is on Featured', () => {
    expect(main(html).indexOf('How this is calculated')).toBeLessThan(main(html).indexOf('data-model-search'))
    expect(main(html).indexOf('data-model-count')).toBeLessThan(main(html).indexOf('data-releases-result'))
    expect(searchOf(html)).toContain('aria-label="Search models"')
    expect(chips(searchOf(html))).toEqual([['Featured', 'on'], ['All', 'off']])
    expect(line(html)).toBe(`${grid.rows.length} of ${grid.ranked.length} rows`)
    for (const show of ['10', '010', '1e1', '20', '50', 'nope']) {
      expect(chips(searchOf(draw({ show }))), show).toEqual([['Featured', 'on'], ['All', 'off']])
      expect(line(draw({ show })), show).toBe(line(html))
    }
    const all = draw({ show: 'all' })
    expect(chips(searchOf(all))).toEqual([['Featured', 'off'], ['All', 'on']])
    expect(line(all)).toBe(`${grid.ranked.length} rows`)
    for (const h of [html, all]) expect(main(h)).not.toContain('card-description')
  })
  it('a search that finds nothing: the line says so, nothing is drawn under it, and the result is marked "none"', () => {
    for (const settings of [{ q: 'zzz' }, { q: 'zzz', show: 'all', view: 'arrows' }, { q: 'zzz', metric: 'tps' }] as Record<string, string>[]) {
      const none = draw(settings)
      expect(line(none)).toBe('No model matches')
      expect(searchOf(none)).toContain('value="zzz"')
      expect([...main(none).matchAll(/data-releases-result="([^"]+)"/g)].map((x) => x[1])).toEqual(['none'])
      expect(under(none)).not.toMatch(/<table|data-slot="bar-chart"|data-releases-empty|ui-spinner/)
    }
  })
  it('the blob is what the domain worked out, ready (D148)', () => {
    expect(facts(html)).toEqual(JSON.parse(JSON.stringify(want)))
    expect(facts(html).state).toBe('ready')
  })
})

describe('the bar follows the metric and the view (D140; plan review Codex #8)', () => {
  it('the arrows view: Sort by fixed on Total, disabled, its reason describing it; Arrows pressed', () => {
    const html = draw({ sort: 'abs', view: 'arrows' })
    const b = bar(html)
    const sort = b.split('<div data-slot="field"').find((f) => />Sort by<\/label>/.test(f)) ?? ''
    expect(sort).toMatch(/<button [^>]*disabled=""/)
    const id = /aria-describedby="([^"]+)"/.exec(sort)?.[1]
    expect(unHtml(sort)).toContain(`id="${id}">${SORT_FIXED}</span>`)
    expect(sort).toMatch(/data-value="total"[^>]*>|aria-selected="true"[^>]*data-value="total"/)
    expect(facts(html).controls.sort.value).toBe('total')
    expect(main(html)).toMatch(/data-view="arrows"/)
    expect(/<button\b[^>]*>Arrows<\/button>/.exec(b)?.[0]).toMatch(/aria-checked="true"|data-state="on"/)
    expect(captionLines(html)[1]).toMatch(/^Each arrow runs from the first release/)
  })
  it('a per-batch metric: no view switch, `view` kept in the address and ignored; no SLO, no Server power for Output TPS', () => {
    const html = draw({ metric: 'tps', view: 'arrows' })
    expect(labels(bar(html))).toEqual(['Metric', 'Sort by'])
    expect(bar(html)).not.toContain('view-bar-end')
    expect(labels(column(html))).toEqual(['Devices', 'Task', 'Shape (ISL / OSL)'])
    expect(h2s(html).slice(0, 2)).toEqual(['RNGD', 'Scenario'])
    expect(h2s(html)).not.toContain('Server power')
    expect(main(html)).toMatch(/data-view="per-batch"/)
    expect(facts(html).view).toEqual({ asked: 'arrows', applied: undefined, offered: false })
  })
  it('Users per rack: SLO and Rack power, and Server power', () => {
    const html = draw({ metric: 'rack' })
    expect(labels(column(html))).toEqual(['Devices', 'Task', 'Shape (ISL / OSL)', 'SLO (tok/s per user)', 'Rack power', 'RNGD'])
  })
})

describe('the server power card: always open (feedback round 1, F11; D128 before)', () => {
  const card = (html: string) => /<div data-slot="card"[^>]*data-group="power"[\s\S]*$/.exec(column(html))?.[0] ?? ''
  it('a plain card titled "Server power": no button, no caret, no closed line; RNGD\'s field named by the title, its figure followed by "kW"', () => {
    for (const html of [draw(), draw({ kw_rngd: '5' })]) {
      const c = card(html)
      expect(c).not.toMatch(/aria-expanded|collapsible|inert|power-line/)
      const title = /<h2\b[^>]*id="([^"]+)"[^>]*>Server power<\/h2>/.exec(c)?.[1]
      expect(c).toMatch(new RegExp(`<fieldset [^>]*aria-labelledby="${title}"`))
      expect(labels(c)).toEqual(['RNGD'])
      expect(c.match(/<span class="server-power-unit"[^>]*>kW<\/span>/g)).toHaveLength(1)
    }
    expect(/\svalue="([^"]*)"/.exec(card(draw({ kw_rngd: '5' })))?.[1]).toBe('5')
  })
})

describe('the states (D145) and the empty lines (D143)', () => {
  it('index loading or failed: the title and the shared line, no column', () => {
    const loading = renderToStaticMarkup(<ReleasesView state={LOADING} runs={LOADING} settings={{}} />)
    expect(text(loading)).toBe('Releases Loading…')
    expect(loading).not.toContain('side-page')
    const failed = renderToStaticMarkup(<ReleasesView state={{ state: 'failed', message: 'HTTP 404' }} runs={LOADING} settings={{}} />)
    expect(text(failed)).toBe('Releases Could not load the data: HTTP 404')
    expect(failed).not.toContain('side-page')
  })
  it('run files loading: the column, the panel with its bar, title, note and caption line one, and the kit\'s spinner; no result drawn', () => {
    const html = draw({}, LOADING)
    expect(labels(column(html))).toEqual(['Devices', 'Task', 'Shape (ISL / OSL)', 'SLO (tok/s per user)', 'RNGD'])
    expect(labels(bar(html))).toEqual(['Metric', 'Sort by', 'View'])
    // The search row is as it will be; the count's line is kept, blank.
    expect(chips(searchOf(html))).toEqual([['Featured', 'on'], ['All', 'off']])
    expect(line(html)).toBe('')
    expect(main(html)).toMatch(/data-slot="spinner"|ui-spinner/)
    expect(text(main(html))).not.toMatch(/ranked\.|Show all/)
    expect(captionLines(html)).toHaveLength(1)
    const f = facts(html)
    expect([f.state, f.total, f.rows, f.list]).toEqual(['loading', null, [], null])
  })
  it('a run file failed: the shared failure line in the panel, nothing else in the body', () => {
    const html = draw({}, { state: 'failed', message: 'HTTP 404 for RNGD_8' })
    expect(text(main(html))).toContain('Could not load the data: HTTP 404 for RNGD_8')
    expect(text(main(html))).not.toMatch(/ranked\./)
    expect(facts(html).state).toBe('failed')
  })
  it('nothing ranked: "No RNGD model was measured…", a blank count, the caption\'s first line only', () => {
    const html = draw({ dev: '2' })
    expect(text(main(html))).toContain(NONE_RANKED)
    expect(main(html)).toMatch(/data-releases-empty=""/)
    expect(line(html)).toBe('')
    expect(captionLines(html)).toHaveLength(1)
  })
  it('featured, none of them ranked: the true line, the count, and the way to All in it (D143; Codex #14)', () => {
    const { grid } = worked({ task: 'image-text' })
    const html = draw({ task: 'image-text' })
    expect(text(main(html))).toContain(NONE_FEATURED)
    expect(line(html)).toBe(`0 of ${grid.ranked.length} ${grid.ranked.length === 1 ? 'row' : 'rows'}, ${grid.ranked.length} more in All`)
  })
  it('no shape at the count: "No RNGD results."; the column stays; no method and no caption', () => {
    const s = resolveReleases({ generated: '', runs: [] }, {}, {}, {})
    const html = renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={{ state: 'ready', value: new Map() }} settings={{}} />)
    expect(text(main(html))).toContain(NO_RESULTS)
    expect(html).toContain('side-page-column')
    expect(text(main(html))).not.toContain('How this is calculated')
    expect(caption(html)).toBe('')
    expect(facts(html).state).toBe('no-results')
  })
})
