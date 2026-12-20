import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Loadable, SiteIndex } from '../../data/types'
import { isSameAddressPair, LINKS, OLD_WORDS, oldRow, pairOf, renameHardwareCell, renamePanelLine, renamePlatformName, renameTaskCell, renameTileLine, RUN_INDEX, RUNS, settingsOf } from '../../domain/data/data.testing'
import { isValidElement, type ReactElement, type ReactNode } from 'react'
import { DataView, type DataViewProps } from './data-page'
import { RunsTable } from './runs-table'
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
// The sortable heads' buttons of a drawn element tree, in order: every element's children walked, and each head's own
// component (SortHead, a function of the page, not the kit's) drawn to its button.
type Props = Record<string, any>
function sortButtons(node: ReactNode): ReactElement<Props>[] {
  if (Array.isArray(node)) return node.flatMap(sortButtons)
  if (!isValidElement<Props>(node)) return []
  if (typeof node.type === 'function' && 'column' in node.props && 'onSort' in node.props) {
    const drawn = (node.type as (p: Props) => ReactElement<Props>)(node.props)
    return [drawn]
  }
  return sortButtons(node.props.children as ReactNode)
}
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
  it('the order down the page: head, filter card, totals, then "Download by" (F20)', () => {
    const at = (s: string) => html.indexOf(s)
    expect(at('<h1')).toBeLessThan(at('data-data-filters'))
    expect(at('data-data-filters')).toBeLessThan(at('data-data-totals'))
    expect(at('data-data-totals')).toBeLessThan(at('data-data-tabs'))
  })
})

// Feedback round 1, task 10 (F20, F21; the round plan's Codex review, #19, #20, #22): under the totals, one raised panel
// titled "Download by" holding the kit Tabs (underline): a tablist named "Download by" with Platform, Model and Run, in
// that order (Q9), and one panel per tab. The tab shown is the address's (`by`; none or an unknown value is Platform).
// Exactly one tab is selected and is the list's one tab stop; it controls the one panel shown; the other two panels are
// in the document, hidden (the kit's TabsContent), so a reader must read the shown one only (#19).
interface DrawnTab { value: string; text: string; selected: boolean; tabIndex: string; controls: string; id: string }
const tabsOf = (html: string): DrawnTab[] =>
  all(html, /<button\b([^>]*role="tab"[^>]*data-data-tab="[^"]*"[^>]*)>([\s\S]*?)<\/button>/).map((m) => {
    const a = m[1] ?? ''
    const attr = (n: string) => new RegExp(`\\s${n}="([^"]*)"`).exec(a)?.[1] ?? ''
    return { value: attr('data-data-tab'), text: text(m[2] ?? ''), selected: attr('aria-selected') === 'true', tabIndex: attr('tabindex'), controls: attr('aria-controls'), id: attr('id') }
  })
// One tab's panel: from its opening tag to the next tab's panel, or to the page's status line after the last.
const tabPanel = (html: string, value: string) => {
  const start = html.search(new RegExp(`<div\\b[^>]*data-data-tab-panel="${value}"`))
  if (start < 0) return ''
  const rest = html.slice(start + 1)
  const next = rest.search(/<div\b[^>]*data-data-tab-panel="|<span\b[^>]*data-data-status=""/)
  return html.slice(start, next < 0 ? undefined : start + 1 + next)
}
const panelTag = (panel: string) => /^<div\b[^>]*>/.exec(panel)?.[0] ?? ''
const downloadCard = (html: string) => /<div\b[^>]*class="ui-card"[^>]*>(?:(?!<div\b[^>]*class="ui-card")[\s\S])*?data-data-tabs=""[\s\S]*$/.exec(html)?.[0] ?? ''

describe('DataView: "Download by", three tabs (F20, F21)', () => {
  const html = draw()
  const card = downloadCard(html)

  it('one raised panel titled "Download by", its only heading', () => {
    expect(card).toMatch(/^<div\b[^>]*class="ui-card"[^>]*data-variant="default"/)
    expect(all(card, /<h2\b[^>]*>([\s\S]*?)<\/h2>/).map((m) => text(m[1] ?? ''))).toEqual(['Download by'])
    expect(card).not.toContain('ui-separator')
  })
  it('the kit Tabs, underline: one tablist, named "Download by" (#20), holding Platform, Model and Run in order (Q9)', () => {
    const lists = all(card, /<div\b[^>]*role="tablist"[^>]*>/).map((m) => m[0])
    expect(lists).toHaveLength(1)
    expect(lists[0]).toMatch(/aria-label="Download by"/)
    expect(lists[0]).toMatch(/data-variant="underline"/)
    expect(tabsOf(card).map((t) => [t.value, t.text])).toEqual([
      ['platform', 'Platform'],
      ['model', 'Model'],
      ['run', 'Run'],
    ])
  })
  for (const [address, shown] of [
    ['#data', 'platform'],
    ['#data?by=model', 'model'],
    ['#data?by=run', 'run'],
    ['#data?by=foo', 'platform'],
    ['#data?by=', 'platform'],
    ['#data?by=RUN', 'platform'],
    ['#data?by=platform', 'platform'],
    ['#data?q=zzz&by=run', 'run'],
  ] as const) {
    it(`${address}: ${shown} selected, the list's one tab stop; it controls the one panel shown, the others hidden (#19, #20)`, () => {
      const h = draw(address)
      const tabs = tabsOf(h)
      expect(tabs.filter((t) => t.selected).map((t) => t.value)).toEqual([shown])
      expect(tabs.map((t) => t.tabIndex)).toEqual(tabs.map((t) => (t.value === shown ? '0' : '-1')))
      for (const t of tabs) {
        const tag = panelTag(tabPanel(h, t.value))
        expect(tag).toMatch(/role="tabpanel"/)
        // The kit's Tabs (K25, fixed in the pinned kit) names a panel in `aria-controls` only once the panel has
        // mounted, which a server render never reaches: the markup here has none. In the browser each tab controls its
        // panel: data-checks.mjs `tabs` ("one panel reached, named by its tab", `paired`) holds that.
        expect(t.controls).toBe('')
        expect(tag).toMatch(/\sid="[^"]+"/)
        expect(tag).toContain(`aria-labelledby="${t.id}"`)
        expect(/\shidden=""/.test(tag)).toBe(t.value !== shown)
      }
    })
  }
  it('the panel\'s own layout never undoes `hidden`: no display rule on the tab panel, only on a box inside it', () => {
    const css = readFileSync(new URL('./data-page.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const tag = panelTag(tabPanel(html, 'platform'))
    // The panel carries the kit's class and our marker only; no rule of the page names either, or the tab panel role.
    expect((/\sclass="([^"]*)"/.exec(tag)?.[1] ?? '').split(' ')).toEqual(['ui-tabs-content'])
    const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ selector: (m[1] ?? '').trim(), body: m[2] ?? '' }))
    const onPanel = rules.filter((r) => /data-data-tab-panel|tabpanel|tabs-content/.test(r.selector))
    expect(onPanel.filter((r) => /\bdisplay\s*:/.test(r.body))).toEqual([])
    expect(rules.find((r) => r.selector === '.data-tab-body')?.body).toMatch(/display: flex/)
  })
  it('each tile tab: the old line above its tiles, its runs "on the Run tab" for "shown below" (round 1 task 11, listed)', () => {
    for (const kind of ['platform', 'model'] as const) {
      const panel = tabPanel(html, kind)
      expect(text(/<p\b[^>]*class="data-tab-line"[^>]*>([\s\S]*?)<\/p>/.exec(panel)?.[1] ?? '')).toBe(renamePanelLine(OLD_WORDS.panels[kind].line))
      expect(panel.indexOf('data-tab-line')).toBeLessThan(panel.indexOf('data-data-tiles'))
    }
  })
  it('the Run tab: the runs table and its caption; no tiles', () => {
    const run = tabPanel(html, 'run')
    expect(run).toContain('data-data-runs')
    expect(run).toContain('data-data-caption')
    expect(run).not.toContain('data-tile=')
  })
  it('no rows: the panel and its three tabs stay, and each tab says "No run matches these filters."', () => {
    const none = draw('#data?q=zzz')
    expect(tabsOf(none).map((t) => t.value)).toEqual(['platform', 'model', 'run'])
    for (const kind of ['platform', 'model', 'run']) expect(text(tabPanel(none, kind))).toContain('No run matches these filters.')
    for (const kind of ['platform', 'model']) {
      expect(tabPanel(none, kind)).not.toContain('data-data-tiles')
      expect(tabPanel(none, kind)).toMatch(/<p\b[^>]*class="data-tab-line"[^>]*data-data-no-rows=""[^>]*>No run matches these filters\.<\/p>/)
    }
  })
  it('rows: no line for no rows on any tab', () => {
    expect(html).not.toContain('No run matches these filters.')
  })
  it('not drawn while the index loads or when it failed', () => {
    expect(draw('#data', { state: 'loading' })).not.toContain('data-data-tabs')
    expect(draw('#data', { state: 'failed', message: 'x' })).not.toContain('data-data-tabs')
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

// Task 6 (D116, D117; the plan's Codex review, #16): the runs table, on the Run tab of "Download by" since round 1
// task 10 (F20; until then a raised panel titled "Runs", after the totals).
// The kit Table, named "Runs" on the table itself (aria-label) and on its scroll box (scrollLabel); eleven heads as
// built; one row per filtered run in the old order (sortRuns), its Model cell the row's header (scope="row"); "Details"
// to the run's page (the address the page gives, which carries kw_*) and "JSON" saving the run's file, each named for
// its run; Points and Failed as right-aligned figures; Failed dimmed at 0; the server flags muted. With no rows, one line
// under the head. The old caption under the table, word for word.
const runsPanel = (html: string) => tabPanel(html, 'run')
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

  it('on the Run tab (F20): the kit Table, no heading of its own (the tab names it)', () => {
    expect(html.indexOf('data-data-totals')).toBeLessThan(html.indexOf('data-data-runs'))
    expect(panelTag(panel)).toMatch(/role="tabpanel"/)
    expect(panel).not.toMatch(/<h2\b/)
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
    expect(rows.every((r) => /class="[^"]*\btable-flush\b/.test(r.tags[0] ?? ''))).toBe(true)
    expect(rows.every((r) => r.tags.slice(1).every((t) => !/\btable-flush\b/.test(t)))).toBe(true)
    // Since round 1 task 11 the words sit in the head's sort button.
    expect(/<thead\b[\s\S]*?<\/thead>/.exec(panel)?.[0]).toMatch(/<th\b[^>]*class="[^"]*\btable-flush\b[^"]*"[^>]*><button\b[^>]*>Kind</)
    expect(runsPanel(draw('#data?q=zzz'))).toMatch(/<td\b[^>]*class="[^"]*\btable-flush\b[^>]*>No run matches/)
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
    // The figure heads' sort mark before their words (round 1 task 11), so the words keep the figures' edge.
    expect(/<thead\b[\s\S]*?<\/thead>/.exec(panel)?.[0]).toMatch(/<th\b[^>]*class="[^"]*\bruns-num\b[^"]*"[^>]*><button\b[^>]*><span\b[^>]*data-sort-mark[\s\S]*?<\/span>Points</)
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

// Task 7 (D115, D120; the plan's Codex review, #17): the platform tiles and the model tiles, since round 1 task 10 on
// the Platform and Model tabs of "Download by" (F20; until then two raised panels, "Download by platform" and
// "Download by model"), each tab with the old line above its tiles; in each, a kit Grid (at least 210 px) named by the
// old panel's title, of kit Item buttons (outline), each with
// its name and its line, marked with its raw key. A tile whose file is being built is busy (aria-busy), not disabled,
// so it keeps focus; its line reads "Preparing…". The page's status line, read by assistive technology only, sits
// outside the tiles and says what the builds are doing.
interface DrawnTile { key: string; name: string; line: string; tag: string }
interface DrawnPanel { kind: string; card: string; title: string; line: string; group: string; tiles: DrawnTile[] }
const tilePanels = (html: string): DrawnPanel[] =>
  (['platform', 'model'] as const).flatMap((kind) => {
    const card = tabPanel(html, kind)
    if (!card.includes('data-data-tiles=')) return []
    return [{
      kind,
      card,
      title: /<div\b[^>]*data-data-tiles="[^"]*"[^>]*aria-label="([^"]*)"|<div\b[^>]*aria-label="([^"]*)"[^>]*data-data-tiles=/.exec(card)?.slice(1).find((x) => x !== undefined) ?? '',
      line: text(/<p\b[^>]*class="data-tab-line"[^>]*>([\s\S]*?)<\/p>/.exec(card)?.[1] ?? ''),
      group: /<div\b[^>]*data-data-tiles="[^"]*"[^>]*>/.exec(card)?.[0] ?? '',
      tiles: all(card, /(<button\b[^>]*data-tile="([^"]*)"[^>]*>)([\s\S]*?)<\/button>/).map((b) => ({
        tag: b[1] ?? '',
        key: unHtml(b[2] ?? ''),
        name: text(/data-slot="item-title"[^>]*>([\s\S]*?)<\/div>/.exec(b[3] ?? '')?.[1] ?? ''),
        line: text(/data-slot="item-description"[^>]*>([\s\S]*?)<\/div>/.exec(b[3] ?? '')?.[1] ?? ''),
      })),
    }]
  })
const statusOf = (html: string) => /<span\b[^>]*role="status"[^>]*data-data-status=""[^>]*>([\s\S]*?)<\/span>/.exec(html)

describe('DataView: the download tiles (task 7; D115, D120)', () => {
  const html = draw()
  const panels = tilePanels(html)

  it('the platform tiles on the Platform tab, the model tiles on the Model tab, before the runs (F20)', () => {
    expect(panels.map((p) => p.kind)).toEqual(['platform', 'model'])
    const at = (x: string) => html.indexOf(x)
    expect(at('data-data-totals')).toBeLessThan(at('data-data-tiles="platform"'))
    expect(at('data-data-tiles="platform"')).toBeLessThan(at('data-data-tiles="model"'))
    expect(at('data-data-tiles="model"')).toBeLessThan(at('data-data-runs'))
    for (const p of panels) expect(panelTag(p.card)).toMatch(/role="tabpanel"/)
  })
  it('the old titles name the tile groups and the old lines head the tabs ("on the Run tab" for "shown below", task 11)', () => {
    expect(panels.map((p) => [p.title, p.line])).toEqual([
      [OLD_WORDS.panels.platform.title, renamePanelLine(OLD_WORDS.panels.platform.line)],
      [OLD_WORDS.panels.model.title, renamePanelLine(OLD_WORDS.panels.model.line)],
    ])
  })
  it('each tab\'s tiles: a kit Grid named by the old panel\'s title, at least 210 px a column; no rule in the tab (B2)', () => {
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
  it('no rows: no tile is drawn on either tab (D115); the table is, on its tab', () => {
    const none = draw('#data?q=zzz')
    expect(tilePanels(none)).toEqual([])
    expect(none).not.toContain('data-data-tiles')
    expect(tabPanel(none, 'run')).toContain('data-data-runs')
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
    expect(quiet?.[0]).toMatch(/class="hidden-text"/)
    expect(quiet?.[1]).toBe('')
    expect(statusOf(draw('#data', READY, { status: 'Preparing the CSV of bge-m3…' }))?.[1]).toBe('Preparing the CSV of bge-m3…')
    expect(statusOf(draw('#data?q=zzz'))).not.toBeNull()
    expect(statusOf(draw('#data', { state: 'loading' }))).toBeNull()
    expect(readFileSync(new URL('../../blocks/hidden-text.css', import.meta.url), 'utf8')).toMatch(/\.hidden-text \{[^}]*clip-path: inset\(50%\);/)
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
          line: renamePanelLine(OLD_WORDS.panels[p.kind].line),
          tiles: p.tiles.map(([k, n, l]) => [k, p.kind === 'platform' ? renamePlatformName(n, k) : n, renameTileLine(l)]),
        })),
      )
    })
  }
})

// Feedback round 1 task 11 (F22; the round plan's Codex review, #20, #23): each tile tab has a "Sort by" on a bar of its
// own above its line; the Run tab's heads sort. With no key every order is the old page's (held above, on every link).
// A tile tab's sort bar: from its box to the tab's line under it.
const sortBar = (html: string, kind: string) => {
  const panel = tabPanel(html, kind)
  const start = panel.search(/<div\b[^>]*data-data-sort="/)
  return start < 0 ? '' : panel.slice(start, panel.indexOf('class="data-tab-line"', start))
}
const sortOptions = (bar: string) => all(bar, /role="option" aria-selected="(true|false)"[^>]*>([^<]*)</).map((o) => [o[2], o[1] === 'true'] as const)
const tileKeys = (html: string, kind: string) => all(tabPanel(html, kind), /data-tile="([^"]*)"/).map((m) => unHtml(m[1] ?? ''))
const headTags = (html: string) => all(/<thead\b[\s\S]*?<\/thead>/.exec(runsPanel(html))?.[0] ?? '', /(<th\b[^>]*>)([\s\S]*?)<\/th>/).map((m) => ({ tag: m[1] ?? '', inner: m[2] ?? '' }))
const attrOf = (tag: string, n: string) => new RegExp(`\\s${n}="([^"]*)"`).exec(tag)?.[1]

describe('DataView: Sort by on the tile tabs (F22)', () => {
  const html = draw()
  it('each tile tab: a bar named for its order, above the tab\'s line, holding one select labelled "Sort by"', () => {
    for (const [kind, name] of [['platform', 'Platform order'], ['model', 'Model order']] as const) {
      const panel = tabPanel(html, kind)
      const bar = sortBar(html, kind)
      expect(bar).toMatch(new RegExp(`data-data-sort="${kind}"`))
      expect(bar).toMatch(/role="toolbar"/)
      expect(bar).toMatch(new RegExp(`aria-label="${name}"`))
      expect(labels(bar)).toEqual(['Sort by'])
      expect(panel.indexOf('data-data-sort=')).toBeLessThan(panel.indexOf('data-tab-line'))
    }
  })
  it('the four orders, the default chosen with no key: Hardware, or Name', () => {
    expect(sortOptions(sortBar(html, 'platform'))).toEqual([['Hardware', true], ['Most runs', false], ['Most points', false], ['Newest run', false]])
    expect(sortOptions(sortBar(html, 'model'))).toEqual([['Name', true], ['Most runs', false], ['Most points', false], ['Newest run', false]])
  })
  it('the address\'s order chosen; an unknown value shows the default', () => {
    const s = draw('#data?psort=points&msort=newest')
    expect(sortOptions(sortBar(s, 'platform')).filter((o) => o[1]).map((o) => o[0])).toEqual(['Most points'])
    expect(sortOptions(sortBar(s, 'model')).filter((o) => o[1]).map((o) => o[0])).toEqual(['Newest run'])
    const odd = draw('#data?psort=Runs&msort=')
    expect(sortOptions(sortBar(odd, 'platform')).filter((o) => o[1]).map((o) => o[0])).toEqual(['Hardware'])
    expect(sortOptions(sortBar(odd, 'model')).filter((o) => o[1]).map((o) => o[0])).toEqual(['Name'])
  })
  it('the tiles drawn in the order asked; each key sorts its own tab only', () => {
    const def = { platform: tileKeys(html, 'platform'), model: tileKeys(html, 'model') }
    const s = draw('#data?psort=runs')
    expect(tileKeys(s, 'model')).toEqual(def.model)
    expect(tileKeys(s, 'platform')).not.toEqual(def.platform)
    expect([...tileKeys(s, 'platform')].sort()).toEqual([...def.platform].sort())
    // The largest platform first: 81 runs (the reference's RNGD 2026.4.0).
    expect(tileKeys(s, 'platform')[0]).toBe('RNGD|furiosa-llm|2026.4.0')
    const m = draw('#data?msort=points')
    expect(tileKeys(m, 'platform')).toEqual(def.platform)
    expect(tileKeys(m, 'model')).not.toEqual(def.model)
  })
  it('no rows: the bar stays on each tile tab, with the line for no rows', () => {
    const none = draw('#data?q=zzz')
    for (const kind of ['platform', 'model']) {
      expect(sortBar(none, kind)).toMatch(/role="toolbar"/)
      expect(text(tabPanel(none, kind))).toContain('No run matches these filters.')
    }
  })
  it('the Run tab has no Sort by: its heads sort', () => {
    expect(runsPanel(html)).not.toContain('data-data-sort=')
  })
})

describe('DataView: the Run table\'s heads sort (F22; #20, #23)', () => {
  const html = draw()
  it('the heads\' words are as built; nine hold a button, Server flags and the links\' head none', () => {
    expect(headsOf(runsPanel(html))).toEqual(['Kind', 'Task', 'Model', 'Hardware', 'Backend', 'Measured', 'Points', 'Failed', 'Server flags', 'Variant', ''])
    const heads = headTags(html)
    const withButton = heads.map((h) => /<button\b[^>]*type="button"/.test(h.inner))
    expect(withButton).toEqual([true, true, true, true, true, true, true, true, false, true, false])
    for (const h of heads.filter((x) => /<button/.test(x.inner))) expect(h.inner).toMatch(/data-sort-column="[a-z]+"/)
  })
  it('at the default no head says aria-sort and none is marked', () => {
    for (const h of headTags(html)) {
      expect(attrOf(h.tag, 'aria-sort')).toBeUndefined()
      expect(attrOf(h.tag, 'data-sort')).toBeUndefined()
    }
  })
  it('rsort=-points: Points alone says descending and is marked; the rows largest first, ties in the default order', () => {
    const s = draw('#data?rsort=-points')
    const sorted = headTags(s).filter((h) => attrOf(h.tag, 'aria-sort') !== undefined)
    expect(sorted).toHaveLength(1)
    expect(text(sorted[0]!.inner)).toBe('Points')
    expect(attrOf(sorted[0]!.tag, 'aria-sort')).toBe('descending')
    expect(attrOf(sorted[0]!.tag, 'data-sort')).toBe('descending')
    const points = rowsOf(runsPanel(s)).map((r) => Number(r.cells[6]))
    expect(points).toEqual([...points].sort((a, b) => b - a))
    const def = rowsOf(runsPanel(html)).map((r) => r.id)
    const ids = rowsOf(runsPanel(s)).map((r) => r.id)
    // Ties keep the default order: among rows of equal points, their order is the default's.
    const pointsOf = new Map(rowsOf(runsPanel(html)).map((r) => [r.id, r.cells[6]]))
    for (const p of new Set(pointsOf.values())) expect(ids.filter((id) => pointsOf.get(id) === p)).toEqual(def.filter((id) => pointsOf.get(id) === p))
  })
  it('rsort=model: Model says ascending, the rows by the model id shown', () => {
    const s = draw('#data?rsort=model')
    const m = headTags(s).find((h) => text(h.inner) === 'Model')!
    expect(attrOf(m.tag, 'aria-sort')).toBe('ascending')
    const models = rowsOf(runsPanel(s)).map((r) => r.cells[2] ?? '')
    expect(models).toEqual([...models].sort((a, b) => a.localeCompare(b, 'en')))
  })
  it('the direction is shown in place: an arrow on the sorted head only, which way it points', () => {
    const down = headTags(draw('#data?rsort=-points')).find((h) => text(h.inner) === 'Points')!
    const up = headTags(draw('#data?rsort=points')).find((h) => text(h.inner) === 'Points')!
    expect(down.inner).toMatch(/data-sort-mark="descending"/)
    expect(up.inner).toMatch(/data-sort-mark="ascending"/)
    for (const h of headTags(draw('#data?rsort=points')).filter((x) => text(x.inner) !== 'Points')) expect(h.inner).not.toMatch(/data-sort-mark="(a|de)scending"/)
  })
  it('an unknown rsort shows the default: no head marked, the old order', () => {
    const s = draw('#data?rsort=flags')
    expect(headTags(s).filter((h) => attrOf(h.tag, 'aria-sort') !== undefined)).toEqual([])
    expect(rowsOf(runsPanel(s)).map((r) => r.id)).toEqual(LINKS[0]!.sorted)
  })
  it('the row header and the links are kept under a sort (#16)', () => {
    const rows = rowsOf(runsPanel(draw('#data?rsort=-measured')))
    for (const r of rows) expect(r.tags[2]).toMatch(/^<th\b[^>]*scope="row"/)
    expect(rows).toHaveLength(212)
  })
  it('the head\'s button calls back with its column, when pressed (code review #14: it once asserted no call at all)', () => {
    const pressed: string[] = []
    const s = draw('#data', READY, { onRunSort: (c) => void pressed.push(c) })
    expect(s).toContain('data-sort-column="points"')
    expect(pressed).toEqual([])
    // With no DOM here, the table's element tree is walked: each sortable head's button is drawn from its SortHead and
    // its click handler called, as a press would.
    const buttons = sortButtons(RunsTable({ rows: [], runHref: () => '', sort: undefined, onSort: (c) => void pressed.push(c) }))
    expect(buttons.map((b) => b.props['data-sort-column'])).toEqual(['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', 'variant'])
    buttons.find((b) => b.props['data-sort-column'] === 'points')?.props.onClick()
    buttons.find((b) => b.props['data-sort-column'] === 'model')?.props.onClick()
    expect(pressed).toEqual(['points', 'model'])
  })
})
