import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Loadable, LoadedRun } from '../../data/types'
import { arrowRows } from '../../domain/releases/arrows'
import { releasePerBatch } from '../../domain/releases/batches'
import { NO_RESULTS, releaseGrid } from '../../domain/releases/grid'
import { pageFacts, pickPatch, releaseBody } from '../../domain/releases/page'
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

// Releases in its layout of 24 Dec (layout plan, task 5): the band under the title (Scenario, Compare), then one card: its
// bar (Metric, the SLO, Table or Arrows, server power, the method note), the model search, Featured or All, the count and
// what the rows are ranked by, then the table (task 7), the arrows (task 8), or the list beside the picked row's chart;
// one footer. D145's states and D143's empty lines. The facts blob (D148) is pageFacts of what the page drew from.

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
const main = (html: string) => /<div class="portal-main-body">([\s\S]*)$/.exec(html)?.[1] ?? ''
const bandOf = (html: string) => html.split('portal-main-body')[0] ?? ''
const barOf = (html: string) => /<div class="panel-bar">([\s\S]*?)<div[^>]*class="ui-card-content/.exec(main(html))?.[1] ?? ''
// The selects drawn in a part of the page, by their spoken names, and the places kept for what is not drawn.
const selects = (html: string) => [...html.matchAll(/<button\b[^>]*role="combobox"[^>]*>/g)].map((m) => unHtml(/aria-label="([^"]*)"/.exec(m[0])?.[1] ?? 'unnamed'))
const notDrawn = (html: string) => [...html.matchAll(/data-not-drawn="([^"]*)"/g)].map((m) => m[1])
// What the rows are ranked by: the line's words, and the menu's button where there is a choice.
const order = (html: string) => ({
  said: text(/data-model-order="">([\s\S]*?)(<div data-slot="dropdown-menu-content"|<\/div>)/.exec(html)?.[1] ?? 'none'),
  menu: /<button\b[^>]*data-control="sort"[^>]*>/.exec(html)?.[0].match(/aria-label="([^"]*)"/)?.[1],
  options: [...html.matchAll(/<div\b[^>]*role="menuitemradio"[^>]*aria-checked="(true|false)"[^>]*>([\s\S]*?)<\/div>/g)].map((m) => [text(m[2] ?? ''), m[1] === 'true']),
})
const caption = (html: string) => /<div class="panel-caption"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
const captionLines = (html: string) => [...caption(html).matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => text(m[1] ?? ''))
// The search row and the line under it, and what the panel draws after them.
const searchOf = (html: string) => /<div class="model-search" data-model-search[\s\S]*?<\/p>/.exec(main(html))?.[0] ?? ''
const under = (html: string) => main(html).split('data-model-count')[1] ?? ''
const line = (html: string) => text(/<p class="model-search-count"[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? 'none')
const LOADING: Loadable<never> = { state: 'loading' }
// The switches' options drawn in a part of the page, each with its words and whether it is pressed.
const chips = (b: string) => [...b.matchAll(/<button\b([^>]*)>([^<]*)<\/button>/g)].filter((m) => /data-state="(on|off)"/.test(m[1] ?? '')).map((m) => [m[2], /data-state="on"/.test(m[1] ?? '') ? 'on' : 'off'])

describe('ReleasesView: the band, and one card', () => {
  const html = draw()
  const { words, grid, facts: want } = worked()

  it('one level-1 title; the card\'s heading is the metric\'s title, not drawn, and names what is in it', () => {
    expect([...html.matchAll(/<h1\b[^>]*>([^<]*)<\/h1>/g)].map((m) => m[1])).toEqual(['Releases'])
    expect(h2s(html)).toEqual([text(joinUnits(panelTitle(words.title)))])
    expect(html).toMatch(/<h2\b[^>]*class="[^"]*hidden-text/)
    expect(html).not.toContain('ui-separator')
    expect(html).not.toContain('side-page')
  })
  it('the band: Scenario (Task, Shape), then Compare (Devices), each label inside its select', () => {
    const band = bandOf(html)
    expect([...band.matchAll(/class="setup-band-title"[^>]*>([^<]*)</g)].map((m) => m[1])).toEqual(['Scenario', 'Compare'])
    expect(selects(band)).toEqual(['Task', 'Shape (ISL / OSL)', 'Devices'])
    expect([...band.matchAll(/<span aria-hidden="true" class="labelled-select-label">([^<]*)</g)].map((m) => m[1])).toEqual(['Task', 'Shape', 'Devices'])
  })
  it('the bar, a toolbar first in the card: Metric, the SLO, Table or Arrows, server power, and "How this is calculated" at its end', () => {
    const bar = barOf(html)
    expect(bar).toMatch(/role="toolbar"/)
    expect(bar).toMatch(/aria-label="View controls"/)
    expect(selects(bar)).toEqual(['Metric'])
    expect(labels(bar)).toEqual(['SLO', 'RNGD'])
    expect(chips(bar)).toEqual([['Table', 'on'], ['Arrows', 'off']])
    expect(bar).toMatch(/aria-label="View"/)
    const places = ['data-control="metric"', '>SLO<', 'data-control="view"', 'data-control="power"', 'view-bar-end', 'How this is calculated'].map((x) => bar.indexOf(x))
    expect(places.every((x) => x >= 0)).toBe(true)
    expect(places).toEqual([...places].sort((x, y) => x - y))
    expect(notDrawn(html)).toEqual([])
  })
  it('the method\'s lines are in the note; the caption is under the body, each line its own', () => {
    for (const line of words.method) expect(text(main(html))).toContain(text(joinUnits(line)))
    expect(captionLines(html)).toEqual(words.caption.map((l) => text(joinUnits(l))))
    expect(words.caption.length).toBe(2)
    expect(caption(html)).toContain('3\u202FkW')
  })
  it('the caption\'s key and the method note: every ▲ and ▼ is drawn as its own glyph, ▲ up and ▼ down, the words around them plain (Releases task 10; the designer\'s rule of 21 Dec)', () => {
    // The glyph spans the cells use (ChangeGlyph), so the key takes the same colours as the marks it explains.
    const glyphs = (h: string) => [...h.matchAll(/<span class="change-(up|down)"><span class="change-mark-glyph" data-glyph="\1">([▲▼])<\/span><\/span>/g)].map((m) => `${m[1]} ${m[2]}`)
    // Glyphs not inside a glyph span: what is left once the spans are taken out.
    const bare = (h: string) => (h.replace(/<span class="change-mark-glyph" data-glyph="(up|down)">[▲▼]<\/span>/g, '').match(/[▲▼]/g) ?? []).length
    expect(glyphs(caption(html))).toEqual(['up ▲', 'down ▼'])
    expect(bare(caption(html))).toBe(0)
    const note = /<div class="method-note-body"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    expect(note).not.toBe('')
    expect(glyphs(note)).toEqual(['up ▲', 'down ▼', 'up ▲', 'down ▼'])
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
  it('a per-batch metric draws the list and the picked row\'s chart, marked as the result; no stand-in line', () => {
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
      // The list: one button per row shown, keyed by the row's key, in the rows' order; the pick pressed (the first where
      // the address names no row); its count and Total beside the name, and all three in its spoken name.
      expect(m).toMatch(/role="group" aria-label="Ranked models"/)
      expect([...m.matchAll(/data-shown-row="([^"]+)"/g)].map((x) => x[1]), at).toEqual(w.grid.rows.map((r) => r.key))
      const buttons = [...m.matchAll(/<button\b[^>]*data-shown-row="[^"]+"[^>]*>[\s\S]*?<\/button>/g)].map((x) => x[0])
      expect(buttons.filter((x) => x.includes('aria-pressed="true"')).map((x) => /data-shown-row="([^"]+)"/.exec(x)?.[1]), at).toEqual([p.pick])
      if (settings.pick === 'nope') expect(p.pick).toBe(w.grid.rows[0]?.key)
      expect(buttons.map((x) => [unHtml(/aria-label="([^"]*)"/.exec(x)?.[1] ?? ''), text(x)]), at).toEqual(p.rows.map((t) => [t.said, `${t.model} ${t.count} ${t.figure.shown}`]))
      // The chart: the picked row's model as its heading, the series newest first, the newest the brand one.
      expect(m).toMatch(new RegExp(`<h3 [^>]*>${p.bars.heading.model}</h3>`))
      expect(m).not.toContain('batch-bars-comparison')
      expect(m).toContain('data-slot="bar-chart"')
      expect(p.bars.series.map((x) => x.brand === true)).toEqual(p.bars.series.map((_, i) => i === 0))
      // Not until the chart is seen to draw no bar: no readings lines in the first draw.
      expect(m).not.toContain('data-batch-readings')
    }
  })
  it('a row\'s figure is muted inside ±2% and in the text colour past it either way, with no glyph (Q1)', () => {
    const six = SETS.six
    const settings = { metric: 'tps', show: 'all' }
    const s = resolveReleases(six.index, six.featured, readReleases(settings), settings)
    const html = renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={{ state: 'ready', value: new Map(s.toLoad.map((id) => [id, six.file(id)])) }} settings={settings} />)
    const figures = [...html.matchAll(/<span class="(model-picker-figure[^"]*)">([^<]*)<\/span>/g)].map((x) => [x[1]?.includes('dimmed'), x[2]])
    const loaded = new Map(s.toLoad.map((id) => [id, six.file(id)]))
    const grid = releaseGrid(s, loaded)
    expect(figures).toEqual(grid.rows.map((r) => [r.total.change === 'inside', r.total.text]))
    expect(figures.some((f) => f[0])).toBe(true)
    expect(figures.some((f) => !f[0])).toBe(true)
    expect(figures.every((f) => !/[▲▼]/.test(String(f[1])))).toBe(true)
  })
  it('a pick holding an encoded "|" survives a reload: the row it names is pressed and charted (a made-up index; Codex #19)', () => {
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
    // The row pressed writes its id whole, and the address it makes reads back the same.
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
      expect(line(none)).toBe('No row matches')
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

describe('a setting that does nothing is not drawn, and its place is kept (Codex on the plan, #3)', () => {
  const drawn = (settings: Record<string, string>) => {
    const bar = barOf(draw(settings))
    return { slo: labels(bar).includes('SLO'), view: bar.includes('data-control="view"'), power: bar.includes('data-control="power"'), rack: /rack/.test(/class="power-control-face">([^<]*)</.exec(bar)?.[1] ?? ''), kept: notDrawn(bar) }
  }
  it('each kind of metric', () => {
    expect(drawn({ metric: 'tpkw' })).toEqual({ slo: true, view: true, power: true, rack: false, kept: [] })
    expect(drawn({ metric: 'rack' })).toEqual({ slo: true, view: true, power: true, rack: true, kept: [] })
    expect(drawn({ metric: 'users' })).toEqual({ slo: true, view: true, power: false, rack: false, kept: ['power'] })
    expect(drawn({ metric: 'tps' })).toEqual({ slo: false, view: false, power: false, rack: false, kept: ['slo', 'view', 'power'] })
    // The view in the address waits for a metric that has it.
    const html = draw({ metric: 'tps', view: 'arrows' })
    expect(main(html)).toMatch(/data-view="per-batch"/)
    expect(facts(html).view).toEqual({ asked: 'arrows', applied: undefined, offered: false })
  })
  it('server power is said with its figures, and a changed figure shows on it', () => {
    const said = unHtml(/aria-label="(Server power[^"]*)"/.exec(draw({ kw_rngd: '5', metric: 'rack' }))?.[1] ?? '').replaceAll('\u202F', ' ')
    expect(said).toBe('Server power, RNGD: 5 kW, rack: 15 kW')
  })
})

describe('what the rows are ranked by, under the count (layout plan, task 5; A8)', () => {
  const OPTIONS = ['Total', 'Latest release', 'Biggest change (±)']
  it('a menu on the table and on the list, on the one in use', () => {
    for (const [settings, on] of [[{}, 'Total'], [{ sort: 'latest' }, 'Latest release'], [{ metric: 'tps', sort: 'abs' }, 'Biggest change (±)'], [{ sort: 'nope' }, 'Total']] as [Record<string, string>, string][]) {
      const o = order(draw(settings))
      expect([o.said, unHtml(o.menu ?? '')], JSON.stringify(settings)).toEqual([`Ranked by ${on}`, `Ranked by ${on}`])
      expect(o.options).toEqual(OPTIONS.map((x) => [x, x === on]))
    }
  })
  it('the arrows: words, no menu, and Total whatever the address asks', () => {
    const html = draw({ sort: 'abs', view: 'arrows' })
    expect(order(html)).toEqual({ said: 'Ranked by Total', menu: undefined, options: [] })
    expect(facts(html).controls.sort).toBeUndefined()
    expect(facts(html).order.sort).toBe('total')
    expect(chips(barOf(html))).toEqual([['Table', 'off'], ['Arrows', 'on']])
    expect(captionLines(html)[1]).toMatch(/^Each arrow runs from the row(&#x27;|')s first release with a result/)
  })
  it('said while the runs load; not where no row is shown or a run failed, when its line is kept', () => {
    expect(order(draw({}, LOADING)).said).toBe('Ranked by Total')
    for (const html of [draw({ q: 'zzz' }), draw({ task: 'image-text' }), draw({}, { state: 'failed', message: 'x' })]) expect(order(html)).toEqual({ said: '', menu: undefined, options: [] })
  })
})

describe('the states (D145) and the empty lines (D143)', () => {
  it('index loading or failed: the title and the shared line, no band', () => {
    const loading = renderToStaticMarkup(<ReleasesView state={LOADING} runs={LOADING} settings={{}} />)
    expect(text(loading)).toBe('Releases Loading…')
    expect(loading).not.toContain('Compare')
    const failed = renderToStaticMarkup(<ReleasesView state={{ state: 'failed', message: 'HTTP 404' }} runs={LOADING} settings={{}} />)
    expect(text(failed)).toBe('Releases Could not load the data: HTTP 404')
    expect(failed).not.toContain('Compare')
  })
  it('run files loading: the band, the card with its bar, title, note and caption line one, and the kit\'s spinner; no result drawn', () => {
    const html = draw({}, LOADING)
    expect(selects(bandOf(html))).toEqual(['Task', 'Shape (ISL / OSL)', 'Devices'])
    expect([selects(barOf(html)), labels(barOf(html)), notDrawn(html)]).toEqual([['Metric'], ['SLO', 'RNGD'], []])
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
  it('nothing ranked: what has no result, the caption\'s first line only, and nothing to search or switch, whose place is kept (Codex on task 3, #5)', () => {
    const html = draw({ dev: '8' })
    expect(text(main(html)).replaceAll('\u202F', ' ')).toContain('With these settings, no RNGD model has a result on two or more releases at ×8 and 20 tok/s per user.')
    expect(main(html)).toMatch(/data-releases-empty=""/)
    expect(searchOf(html)).toBe('')
    expect(notDrawn(html)).toEqual(['q show'])
    expect(captionLines(html)).toHaveLength(1)
    // While its files load the page can't tell yet, so both are there.
    expect(searchOf(draw({ dev: '8' }, LOADING))).toContain('Search models')
  })
  it('featured, none of them ranked: the true line, the count, and the way to All in it (D143; Codex #14); an SLO that leaves models out is not a model never measured (Codex on task 3, #6)', () => {
    const { grid } = worked({ task: 'image-text' })
    const html = draw({ task: 'image-text' })
    expect(text(main(html))).toContain('no featured model has a result on two or more releases')
    expect(line(html)).toBe(`0 of ${grid.ranked.length} ${grid.ranked.length === 1 ? 'row' : 'rows'}, ${grid.ranked.length} more in All`)
    const slo = text(main(draw({ slo: '200' }))).replaceAll('\u202F', ' ')
    expect(slo).toContain('With these settings, no featured model has a result on two or more releases with the same device count at 200 tok/s per user.')
    expect(slo).not.toContain('was measured on')
  })
  it('no shape at the count: "No RNGD results."; the band stays; no method and no caption, and the places of all of them', () => {
    const s = resolveReleases({ generated: '', runs: [] }, {}, {}, {})
    const html = renderToStaticMarkup(<ReleasesView state={{ state: 'ready', value: s }} runs={{ state: 'ready', value: new Map() }} settings={{}} />)
    expect(text(main(html))).toContain(NO_RESULTS)
    expect(bandOf(html)).toContain('setup-band')
    expect(main(html)).not.toContain('data-method-note')
    expect(notDrawn(main(html))).toEqual(expect.arrayContaining(['note', 'q show']))
    expect(caption(html)).toBe('')
    expect(facts(html).state).toBe('no-results')
  })
})
