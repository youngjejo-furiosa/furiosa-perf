import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Loadable, SiteIndex } from '../../data/types'
import { isSameAddressPair, LINKS, OLD_WORDS, oldRow, pairOf, renameHardwareCell, renamePlatformName, renameTaskCell, renameTileLine, RUN_INDEX, RUNS, settingsOf } from '../../domain/data/data.testing'
import { DataView, type DataViewProps } from './data-page'
import { tileId } from './tile-builds'

// The Data page (slice 7 task 5; D106, D107, D113, D121), in layout B2: the head "Data", one raised card under it with
// the filters on a bar named "Filters" (Kind, Task, Hardware, "Model or version") and "Download CSV" at its end; then
// the four totals, each a kit Stat on its own raised card. While the index loads: the head and the loading box. When it
// fails: the head and the old failure words, no controls. Every link of tests/links/data.txt draws the totals the old
// page showed (at the fallback address for the unknown-value links, D110).

const INDEX: SiteIndex = { generated: '2026-12-01T00:00:00+00:00', runs: [...RUNS] }
const READY: Loadable<SiteIndex> = { state: 'ready', value: INDEX }
const draw = (address = '#data', index: Loadable<SiteIndex> = READY, more: Partial<DataViewProps> = {}) =>
  renderToStaticMarkup(<DataView index={index} settings={settingsOf(address)} at={address} {...more} />)
const unHtml = (x: string) => x.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
const text = (html: string) => unHtml(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const all = (html: string, re: RegExp) => [...html.matchAll(new RegExp(re, 'g'))]
const labels = (html: string) => all(html, /<label\b[^>]*>(.*?)<\/label>/).map((m) => text(m[1] ?? ''))
const h1s = (html: string) => all(html, /<h1\b[^>]*>([^<]*)<\/h1>/).map((m) => m[1])
// Each select's key and the option chosen in its list (the kit's trigger draws the chosen words only in the browser; in
// the server render, its list marks the chosen option).
const selects = (html: string) =>
  Object.fromEntries(
    all(html, /<button\b[^>]*data-control="([a-z]+)"[^>]*>[\s\S]*?<\/button><div\b[^>]*role="listbox"[^>]*>([\s\S]*?)<\/div><\/div><\/div>/).map((m) => [
      m[1],
      all(m[2] ?? '', /role="option" aria-selected="true"[^>]*>([^<]*)</).map((o) => o[1]).join('|'),
    ]),
  )
// Each total's key, label and value, in order.
const totalsOf = (html: string) =>
  all(html, /<div\b[^>]*data-total="([a-z]+)"[^>]*>([\s\S]*?)<\/div><\/div>/).map((m) => [m[1], text(m[2] ?? '')])
const filterCard = (html: string) => /<div\b[^>]*data-data-filters=""[^>]*>[\s\S]*?(?=<div\b[^>]*data-data-totals)/.exec(html)?.[0] ?? ''

describe('DataView: the page in layout B2', () => {
  const html = draw()

  it('one level-1 title, "Data"; no rule anywhere (layout B2: no rule inside a card)', () => {
    expect(h1s(html)).toEqual(['Data'])
    expect(html).not.toContain('ui-separator')
  })
  it('the filters: one raised card holding a bar named "Filters", labels above Kind, Task, Hardware, "Model or version"', () => {
    const card = filterCard(html)
    expect(card).toMatch(/^<div\b[^>]*class="ui-card"[^>]*data-variant="default"/)
    expect(card).toMatch(/role="toolbar"/)
    expect(card).toMatch(/aria-label="Filters"/)
    expect(labels(card)).toEqual(['Kind', 'Task', 'Hardware', 'Model or version'])
  })
  it('the three selects, keyed kind, dtask and hw, each reading "All"', () => {
    expect(selects(html)).toEqual({ kind: 'All', dtask: 'All', hw: 'All' })
  })
  it('the search field: a search input, labelled, with the old placeholder, keyed q, empty', () => {
    const input = /<input\b[^>]*data-control="q"[^>]*>/.exec(html)?.[0] ?? ''
    expect(input).toMatch(/type="search"/)
    expect(input).toMatch(/placeholder="e.g. Qwen3 or 2026.4"/)
    expect(input).toMatch(/value=""/)
    const id = /\sid="([^"]+)"/.exec(input)?.[1]
    expect(html).toContain(`for="${id}"`)
  })
  it('"Download CSV" at the bar\'s end, an outline button (D107, plan question 14)', () => {
    const card = filterCard(html)
    const end = /<div class="view-bar-end">([\s\S]*?)<\/div>/.exec(card)?.[1] ?? ''
    expect(text(end)).toBe('Download CSV')
    expect(end).toMatch(/<button\b[^>]*data-variant="outline"/)
  })
  it('four totals, each a kit Stat on its own raised card, in the old order; no colour on Failed points (D114)', () => {
    expect(totalsOf(html)).toEqual([
      ['runs', 'Runs 212'],
      ['points', 'Points 3,232'],
      ['models', 'Models 48'],
      ['failed', 'Failed points 65'],
    ])
    // The totals' grid, up to the runs panel under it (task 6).
    const grid = /<div\b[^>]*data-data-totals=""[^>]*>[\s\S]*?(?=<div\b[^>]*class="ui-card"[^>]*>(?:(?!<div\b[^>]*class="ui-card")[\s\S])*?data-data-(?:tiles|runs)=)/.exec(html)?.[0] ?? ''
    expect(all(grid, /class="ui-card"[^>]*data-variant="default"/)).toHaveLength(4)
    expect(all(grid, /class="ui-stat"/)).toHaveLength(4)
    expect(grid).not.toMatch(/style="[^"]*color/)
  })
  it('the order down the page: head, filter card, totals', () => {
    const at = (s: string) => html.indexOf(s)
    expect(at('<h1')).toBeLessThan(at('data-data-filters'))
    expect(at('data-data-filters')).toBeLessThan(at('data-data-totals'))
  })
})

describe('DataView: what each address shows', () => {
  it('a filtered state: the selects read the shared names (D111, D112) and the totals follow', () => {
    const html = draw('#data?hw=RNGD&dtask=image-text')
    expect(selects(html)).toEqual({ kind: 'All', dtask: 'Image + text', hw: 'RNGD' })
    expect(totalsOf(html).map(([, t]) => t)).toEqual(['Runs 8', 'Points 98', 'Models 3', 'Failed points 0'])
  })
  it('a shared hardware name in the select: "RTX PRO 6000" for RTX-PRO-6000', () => {
    expect(selects(draw('#data?hw=RTX-PRO-6000')).hw).toBe('RTX PRO 6000')
  })
  it('an unknown value reads as All and filters nothing (D110)', () => {
    const html = draw('#data?kind=nope')
    expect(selects(html).kind).toBe('All')
    expect(totalsOf(html)).toEqual(totalsOf(draw()))
  })
  it('the search shows the address\'s text, untrimmed', () => {
    expect(/<input\b[^>]*data-control="q"[^>]*>/.exec(draw('#data?q=%20QWEN3'))?.[0]).toMatch(/value=" QWEN3"/)
  })
  it('no rows: all four totals read 0', () => {
    expect(totalsOf(draw('#data?q=zzz')).map(([, t]) => t)).toEqual(['Runs 0', 'Points 0', 'Models 0', 'Failed points 0'])
  })
  // Every reference link: the totals the old page showed at the old address, or at the fallback for an unknown value.
  for (const link of LINKS) {
    it(`the totals on "${link.name}" are the old page's${isSameAddressPair(link.name) ? ' at the fallback address (D110)' : ''}`, () => {
      const want = (isSameAddressPair(link.name) ? pairOf(link.name) : link).totals
      expect(totalsOf(draw(link.new)).map(([, t]) => t.split(' ').pop())).toEqual(want)
    })
  }
})

describe('DataView: the states (D121)', () => {
  it('while the index loads: the head and the loading box, no controls and no totals', () => {
    const html = draw('#data', { state: 'loading' })
    expect(h1s(html)).toEqual(['Data'])
    expect(text(html)).toContain('Loading…')
    expect(html).not.toContain('role="toolbar"')
    expect(html).not.toContain('data-total')
  })
  it('the index failed: the head and the old words, no controls and no totals', () => {
    const html = draw('#data', { state: 'failed', message: 'data/index.json: HTTP 503' })
    expect(h1s(html)).toEqual(['Data'])
    expect(text(html)).toContain('Could not load the data: data/index.json: HTTP 503')
    expect(html).not.toContain('role="toolbar"')
    expect(html).not.toContain('data-control')
    expect(html).not.toContain('data-total')
  })
})

// Task 6 (D116, D117; the plan's Codex review, #16): the runs table in a raised panel titled "Runs", after the totals.
// The kit Table, named "Runs" on the table itself (aria-label) and on its scroll box (scrollLabel); eleven heads as
// built; one row per filtered run in the old order (sortRuns), its Model cell the row's header (scope="row"); "Details"
// to the run's page (the address the page gives, which carries kw_*) and "JSON" saving the run's file, each named for
// its run; Points and Failed as right-aligned figures; Failed dimmed at 0; the server flags muted. With no rows, one line
// under the head. The old caption under the table, word for word.
const runsPanel = (html: string) => /<div\b[^>]*class="ui-card"[^>]*>(?:(?!<div\b[^>]*class="ui-card")[\s\S])*?data-data-runs=""[\s\S]*$/.exec(html)?.[0] ?? ''
const tableTag = (html: string) => /<table\b[^>]*>/.exec(html)?.[0] ?? ''
const headsOf = (html: string) => all(/<thead\b[\s\S]*?<\/thead>/.exec(html)?.[0] ?? '', /<th\b[^>]*>([\s\S]*?)<\/th>/).map((m) => text(m[1] ?? ''))
interface DrawnRow { id: string; cells: string[]; tags: string[]; links: { text: string; href: string; download: boolean; label: string | undefined }[] }
const rowsOf = (html: string): DrawnRow[] =>
  all(/<tbody\b[\s\S]*?<\/tbody>/.exec(html)?.[0] ?? '', /<tr\b[^>]*data-run-id="([^"]*)"[^>]*>([\s\S]*?)<\/tr>/).map((m) => {
    const cells = all(m[2] ?? '', /(<t[hd]\b[^>]*>)([\s\S]*?)<\/t[hd]>/)
    return {
      id: unHtml(m[1] ?? ''),
      cells: cells.map((c) => text(c[2] ?? '')),
      tags: cells.map((c) => c[1] ?? ''),
      links: all(cells[10]?.[2] ?? '', /<a\b([^>]*)>([\s\S]*?)<\/a>/).map((a) => ({
        text: text(a[2] ?? ''),
        href: unHtml(/\shref="([^"]*)"/.exec(a[1] ?? '')?.[1] ?? ''),
        download: /\sdownload=""/.test(a[1] ?? ''),
        label: ((l) => (l === undefined ? undefined : unHtml(l)))(/\saria-label="([^"]*)"/.exec(a[1] ?? '')?.[1]),
      })),
    }
  })

describe('DataView: the runs table (task 6; D116, D117)', () => {
  const html = draw()
  const panel = runsPanel(html)

  it('after the totals: a raised panel titled "Runs" (D125 (7)) holding the kit Table', () => {
    expect(html.indexOf('data-data-totals')).toBeLessThan(html.indexOf('data-data-runs'))
    expect(panel).toMatch(/^<div\b[^>]*class="ui-card"[^>]*data-variant="default"/)
    expect(all(panel, /<h2\b[^>]*>([\s\S]*?)<\/h2>/).map((m) => text(m[1] ?? ''))).toEqual(['Runs'])
    expect(tableTag(panel)).toMatch(/class="ui-table\b/)
  })
  it('the table is at least the old one\'s width, so it scrolls in its box when narrow (data.js:69)', () => {
    expect(tableTag(panel)).toMatch(/class="ui-table runs-table"/)
    expect(readFileSync(new URL('./data-page.css', import.meta.url), 'utf8')).toMatch(/\.runs-table \{\s*min-inline-size: 62\.5rem;/)
  })
  it('the table is named "Runs" itself, not only its scroll box (#16)', () => {
    expect(tableTag(panel)).toMatch(/aria-label="Runs"/)
  })
  it('eleven heads as built, the last one empty', () => {
    expect(headsOf(panel)).toEqual(['Kind', 'Task', 'Model', 'Hardware', 'Backend', 'Measured', 'Points', 'Failed', 'Server flags', 'Variant', ''])
  })
  it('one row per run, in the old order; Model is each row\'s header, scope="row" (#16)', () => {
    const rows = rowsOf(panel)
    expect(rows.map((r) => r.id)).toEqual(LINKS[0]!.sorted)
    for (const r of rows) {
      expect(r.tags.map((t) => t.slice(0, 3))).toEqual(['<td', '<td', '<th', '<td', '<td', '<td', '<td', '<td', '<td', '<td', '<td'])
      expect(r.tags[2]).toMatch(/scope="row"/)
    }
  })
  it('"Details · JSON": the run\'s page and its file, each named for its run, so no two links share a name (#16)', () => {
    const rows = rowsOf(panel)
    const r = rows[0]!
    expect(r.cells[10]).toBe('Details · JSON')
    expect(r.links).toEqual([
      { text: 'Details', href: `#run?id=${encodeURIComponent(r.id)}`, download: false, label: `Details, ${r.id}` },
      { text: 'JSON', href: `data/runs/${encodeURIComponent(r.id)}.json`, download: true, label: `JSON, ${r.id}` },
    ])
    const names = rows.flatMap((x) => x.links.map((l) => l.label))
    expect(new Set(names).size).toBe(rows.length * 2)
  })
  it('"Details" goes where the page says (hrefFor carries kw_*, D117)', () => {
    const drawn = renderToStaticMarkup(<DataView index={READY} settings={settingsOf('#data')} at="#data" runHref={(id) => `#run?id=${id}&kw_rngd=5`} />)
    const r = rowsOf(runsPanel(drawn))[0]!
    expect(r.links[0]!.href).toBe(`#run?id=${r.id}&kw_rngd=5`)
  })
  it('the first column starts on the panel\'s content edge (K52, as Batches): the Kind head and cells, and the no-rows line', () => {
    const rows = rowsOf(panel)
    expect(rows.every((r) => /class="[^"]*\bruns-first\b/.test(r.tags[0] ?? ''))).toBe(true)
    expect(rows.every((r) => r.tags.slice(1).every((t) => !/\bruns-first\b/.test(t)))).toBe(true)
    expect(/<thead\b[\s\S]*?<\/thead>/.exec(panel)?.[0]).toMatch(/<th\b[^>]*class="[^"]*\bruns-first\b[^"]*"[^>]*>Kind</)
    expect(runsPanel(draw('#data?q=zzz'))).toMatch(/<td\b[^>]*class="[^"]*\bruns-first\b[^>]*>No run matches/)
  })
  it('Points and Failed right-aligned figures; Failed dimmed at 0 only (D114); the server flags muted; hardware, date and links on one line', () => {
    const rows = rowsOf(panel)
    const above = rows.find((r) => r.cells[7] !== '0')!
    const zero = rows.find((r) => r.cells[7] === '0')!
    for (const r of [above, zero]) {
      expect(r.tags[6]).toMatch(/class="[^"]*\bruns-num\b/)
      expect(r.tags[7]).toMatch(/class="[^"]*\bruns-num\b/)
      expect(r.tags[8]).toMatch(/class="[^"]*\bruns-muted\b/)
    }
    expect(zero.tags[3]).toMatch(/class="[^"]*\bruns-nowrap\b/)
    expect(zero.tags[5]).toMatch(/class="[^"]*\bruns-nowrap\b/)
    expect(zero.tags[10]).toMatch(/class="[^"]*\bruns-nowrap\b/)
    expect(zero.tags[7]).toMatch(/\bruns-dim\b/)
    expect(above.tags[7]).not.toMatch(/\bruns-dim\b/)
    expect(headsOf(panel).length).toBe(11)
    expect(/<thead\b[\s\S]*?<\/thead>/.exec(panel)?.[0]).toMatch(/<th\b[^>]*class="[^"]*\bruns-num\b[^"]*"[^>]*>Points</)
  })
  it('the old caption under the table, word for word, as the panel\'s caption', () => {
    const caption = /<div\b[^>]*data-data-caption=""[^>]*>([\s\S]*?)<\/div>/.exec(panel)
    expect(caption?.[0]).toMatch(/class="panel-caption"/)
    expect(text(caption?.[1] ?? '')).toBe(
      'A failed point is one the run judged invalid (client error, failure rate over 5%, no output) or, for results from before the presets, one with no output. ' +
        "JSON has every recorded value of a run's points; the CSV lists the runs shown here.",
    )
    expect(panel.indexOf('</table>')).toBeLessThan(panel.indexOf('data-data-caption'))
  })
  it('no rows: the head stays, one line under it says so (D116), the caption stays', () => {
    const empty = runsPanel(draw('#data?q=zzz'))
    expect(headsOf(empty).length).toBe(11)
    expect(rowsOf(empty)).toEqual([])
    const body = /<tbody\b[\s\S]*?<\/tbody>/.exec(empty)?.[0] ?? ''
    expect(text(body)).toBe('No run matches these filters.')
    expect(body).toMatch(/<td\b[^>]*colSpan="11"|<td\b[^>]*colspan="11"/)
    expect(empty).toContain('data-data-caption')
  })
  it('the line for no rows is not drawn when rows are there', () => {
    expect(panel).not.toContain('No run matches these filters.')
  })
  it('not drawn while the index loads or when it failed', () => {
    expect(draw('#data', { state: 'loading' })).not.toContain('data-data-runs')
    expect(draw('#data', { state: 'failed', message: 'x' })).not.toContain('data-data-runs')
  })
  // Every reference link: the rows in the old order, each cell's words after D125's renaming, both addresses. The
  // unknown-value links at the same address: the old page's rows at the fallback (D110).
  for (const link of LINKS) {
    it(`the rows on "${link.name}" are the old page's${isSameAddressPair(link.name) ? ' at the fallback address (D110)' : ''}`, () => {
      const want = isSameAddressPair(link.name) ? pairOf(link.name) : link
      const rows = rowsOf(runsPanel(draw(link.new)))
      expect(rows.map((r) => r.id)).toEqual(want.sorted)
      for (const r of rows) {
        const i = RUN_INDEX.get(r.id)!
        const old = oldRow(i)
        const cells = [...old.cells]
        cells[1] = renameTaskCell(cells[1] ?? '')
        cells[3] = renameHardwareCell(cells[3] ?? '', RUNS[i]!.hw)
        expect(r.cells.slice(0, 10)).toEqual(cells.map((c) => c.replace(/\s+/g, ' ').trim()))
        expect(r.links.map((l) => l.href)).toEqual([old.details, old.json])
        expect(/\bruns-dim\b/.test(r.tags[7] ?? '')).toBe(old.failedColor === 'faint')
      }
    })
  }
})

// Task 7 (D115, D120; the plan's Codex review, #17): between the totals and the runs, "Download by platform" then
// "Download by model", each a raised panel with the old title and the old line as its description, drawn only when it
// has a tile; in each, a kit Grid (at least 210 px) named by the panel's title, of kit Item buttons (outline), each with
// its name and its line, marked with its raw key. A tile whose file is being built is busy (aria-busy), not disabled,
// so it keeps focus; its line reads "Preparing…". The page's status line, read by assistive technology only, sits
// outside the tiles and says what the builds are doing.
interface DrawnTile { key: string; name: string; line: string; tag: string }
interface DrawnPanel { kind: string; card: string; title: string; line: string; group: string; tiles: DrawnTile[] }
const tilePanels = (html: string): DrawnPanel[] =>
  all(html, /<div\b[^>]*class="ui-card"[^>]*>(?:(?!<div\b[^>]*class="ui-card")[\s\S])*?data-data-tiles="(platform|model)"[\s\S]*?<\/button><\/div><\/div><\/div>/).map((m) => {
    const card = m[0]
    return {
      kind: m[1] ?? '',
      card,
      title: text(/<h2\b[^>]*>([\s\S]*?)<\/h2>/.exec(card)?.[1] ?? ''),
      line: text(/<div\b[^>]*data-slot="card-description"[^>]*>([\s\S]*?)<\/div>/.exec(card)?.[1] ?? ''),
      group: /<div\b[^>]*data-data-tiles="[^"]*"[^>]*>/.exec(card)?.[0] ?? '',
      tiles: all(card, /(<button\b[^>]*data-tile="([^"]*)"[^>]*>)([\s\S]*?)<\/button>/).map((b) => ({
        tag: b[1] ?? '',
        key: unHtml(b[2] ?? ''),
        name: text(/data-slot="item-title"[^>]*>([\s\S]*?)<\/div>/.exec(b[3] ?? '')?.[1] ?? ''),
        line: text(/data-slot="item-description"[^>]*>([\s\S]*?)<\/div>/.exec(b[3] ?? '')?.[1] ?? ''),
      })),
    }
  })
const statusOf = (html: string) => /<span\b[^>]*role="status"[^>]*data-data-status=""[^>]*>([\s\S]*?)<\/span>/.exec(html)

describe('DataView: the download tiles (task 7; D115, D120)', () => {
  const html = draw()
  const panels = tilePanels(html)

  it('between the totals and the runs: "Download by platform" then "Download by model", each a raised panel', () => {
    expect(panels.map((p) => p.kind)).toEqual(['platform', 'model'])
    const at = (x: string) => html.indexOf(x)
    expect(at('data-data-totals')).toBeLessThan(at('data-data-tiles="platform"'))
    expect(at('data-data-tiles="platform"')).toBeLessThan(at('data-data-tiles="model"'))
    expect(at('data-data-tiles="model"')).toBeLessThan(at('data-data-runs'))
    for (const p of panels) expect(p.card).toMatch(/^<div\b[^>]*class="ui-card"[^>]*data-variant="default"/)
  })
  it('the old titles and the old lines, word for word, the line as the panel\'s description', () => {
    expect(panels.map((p) => [p.title, p.line])).toEqual([
      [OLD_WORDS.panels.platform.title, OLD_WORDS.panels.platform.line],
      [OLD_WORDS.panels.model.title, OLD_WORDS.panels.model.line],
    ])
  })
  it('each panel\'s tiles: a kit Grid named by its title, at least 210 px a column; no rule in the panel (B2)', () => {
    for (const p of panels) {
      expect(p.group).toMatch(/role="group"/)
      expect(p.group).toMatch(new RegExp(`aria-label="${p.title}"`))
      expect(p.group).toMatch(/class="ui-grid\b/)
      expect(p.group).toMatch(/210px/)
      expect(p.card).not.toContain('ui-separator')
    }
  })
  it('each tile a kit Item button, outline, marked with its raw key, holding its name and its line', () => {
    expect(panels.map((p) => p.tiles.length)).toEqual([12, 48])
    const first = panels[0]!.tiles[0]!
    expect(first).toMatchObject({ key: 'RNGD|furiosa-llm|2026.4.0', name: 'RNGD · furiosa-llm 2026.4.0' })
    expect(first.line).toMatch(/^\d+ runs · [\d,]+ points · CSV$/)
    for (const t of panels.flatMap((p) => p.tiles)) {
      expect(t.tag).toMatch(/class="ui-item data-tile"/)
      expect(t.tag).toMatch(/data-variant="outline"/)
      expect(t.tag).toMatch(/type="button"/)
      expect(t.tag).not.toMatch(/aria-busy|aria-disabled|\sdisabled/)
    }
  })
  it('no rows: neither panel is drawn (D115), the runs panel is', () => {
    const none = draw('#data?q=zzz')
    expect(tilePanels(none)).toEqual([])
    expect(none).not.toContain('data-data-tiles')
    expect(none).toContain('data-data-runs')
  })
  it('not drawn while the index loads or when it failed', () => {
    expect(draw('#data', { state: 'loading' })).not.toContain('data-data-tiles')
    expect(draw('#data', { state: 'failed', message: 'x' })).not.toContain('data-data-tiles')
  })
  it('a busy tile: aria-busy, never disabled (it keeps focus, #17); its line "Preparing…", its name kept; the others as they were', () => {
    const busyKey = 'bge-m3'
    const busy = draw('#data', READY, { busy: new Set([tileId({ kind: 'model', key: busyKey })]) })
    const tiles = tilePanels(busy).flatMap((p) => p.tiles)
    const t = tiles.find((x) => x.key === busyKey)!
    expect(t.tag).toMatch(/aria-busy="true"/)
    expect(t.tag).toMatch(/aria-disabled="true"/)
    expect(t.tag).not.toMatch(/\sdisabled=""/)
    expect(t.name).toBe('bge-m3')
    expect(t.line).toBe('Preparing…')
    const before = panels.flatMap((p) => p.tiles).filter((x) => x.key !== busyKey)
    expect(tiles.filter((x) => x.key !== busyKey)).toEqual(before)
  })
  it('a platform and a model of one key are told apart: only the busy kind is busy', () => {
    const busy = draw('#data', READY, { busy: new Set([tileId({ kind: 'platform', key: 'bge-m3' })]) })
    expect(busy).not.toContain('aria-busy')
  })
  it('the status line: drawn once the page is, read by assistive technology only, holding the words it is given', () => {
    const quiet = statusOf(html)
    expect(quiet?.[0]).toMatch(/class="data-hidden"/)
    expect(quiet?.[1]).toBe('')
    expect(statusOf(draw('#data', READY, { status: 'Preparing the CSV of bge-m3…' }))?.[1]).toBe('Preparing the CSV of bge-m3…')
    expect(statusOf(draw('#data?q=zzz'))).not.toBeNull()
    expect(statusOf(draw('#data', { state: 'loading' }))).toBeNull()
    expect(readFileSync(new URL('./data-page.css', import.meta.url), 'utf8')).toMatch(/\.data-hidden \{[^}]*clip-path: inset\(50%\);/)
  })
  // Every reference link: each panel's presence, title and line, and each tile's key, name, line and order are the old
  // page's after D125's renaming (shared hardware names, "1 run", "1 point"). The unknown-value links at the same address:
  // the old page's at the fallback (D110).
  for (const link of LINKS) {
    it(`the tiles on "${link.name}" are the old page's${isSameAddressPair(link.name) ? ' at the fallback address (D110)' : ''}`, () => {
      const want = isSameAddressPair(link.name) ? pairOf(link.name) : link
      const drawn = tilePanels(draw(link.new))
      expect(drawn.map((p) => ({ kind: p.kind, title: p.title, line: p.line, tiles: p.tiles.map((t) => [t.key, t.name, t.line]) }))).toEqual(
        want.panels.map((p) => ({
          kind: p.kind,
          title: OLD_WORDS.panels[p.kind].title,
          line: OLD_WORDS.panels[p.kind].line,
          tiles: p.tiles.map(([k, n, l]) => [k, p.kind === 'platform' ? renamePlatformName(n, k) : n, renameTileLine(l)]),
        })),
      )
    })
  }
})
