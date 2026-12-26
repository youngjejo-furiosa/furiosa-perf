/// <reference lib="dom" />
// Releases in the browser (slice 6 task 6; layout plan, task 5): the band, the bar, the results and the states, on the dev server (5181,
// strictPort) or, with --base, on the site `npm run checks` serves (the main reference set). Exit 1 on any FAIL.
//
//   selects   every select of the band and Metric, opened, lists exactly the options of the page's blob, in order, the value
//             selected, on five links; so does "Ranked by", a menu under the count, which is words alone on the arrows; the
//             accessibility tree has each one's name, once, and its value
//   address   every control, set from the page after arriving from Explorer by the tab: Featured and All, the model search,
//             the ranking, the view switch (both ways, and the view already shown), Metric, SLO, Rack power, server power,
//             Devices, Shape, Task. Each replaces the address (no Back step, D130), writes exactly its key and raw value
//             (decoded), and survives a reload on its own; then one Back leaves the page for Explorer
//   oldlinks  every main-set link of tests/links/releases.txt opened at its new address (the address a reader asks):
//             arriving rewrites nothing; a Metric change keeps every other key and value and adds no Back step; the page
//             opened there again settles on the same controls (parity holds them to the old page)
//   arrival   arriving writes nothing (`sentinel=1` and `kw_rngd=4` stay as written), and both survive a control change;
//             from Explorer, the Releases tab carries the kw_ keys and nothing else
//   metric    SLO, Rack power, server power and the view switch come and go with the metric, each keeping its place, on
//             every Text metric and an Image + text one (D140)
//   power     server power on the bar: the button says each figure in use, its panel has a field for each with "kW"; a typed
//             figure shows on both after a reload and a metric change; the rack comes with its metric
//   back      plan review Codex #13 on this page: from Explorer by the tab, a server power set, then an SLO or server power
//             figure left pending, Back, a click away, Forward: nothing pending reaches Explorer or the entry left, and
//             Explorer gains the carried power only where it has none of its own; in-page Back with an SLO pending
//             writes nothing; retyped and committed where it was typed, it is written
//   states    D145: the index loading (the title and the shared line, no band) and refused (the failure line, no
//             band); run files loading (the band, the card's bar and head, the kit's spinner, no result); a run file
//             refused (the failure line in the panel, the band usable)
//   stale     a run file held back: the band works (Metric, Task) and no result worked out for other controls is drawn;
//             a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened fresh; from a
//             table and from arrows with rows, files held for another Task: no result of any kind, no earlier row
//   race      the late-file race (slice 5's, pointed here): a run file of selection A held, B chosen and drawn, then A
//             answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time;
//             with the table drawn, and again with the arrows (Releases task 8)
//   keyboard  Tab reaches the band's selects, then Metric, SLO, the view switch, server power, "How this is calculated", the
//             model search, Featured or All and the ranking, in order, each with a visible ring; the same on the arrows and
//             on a per-batch metric, whose list (one stop) and chart follow; in the list Up, Down, Home and End pick
//   note      the method note as a hover-and-press panel (feedback round 1 task 5, F13; Codex #11), by pointer, keyboard
//             and touch: harness.mjs noteChecks, shared with RNGD vs GPU
//   search    layout plan task 3: the model search, Featured or All and the count under them: search-checks.mjs, shared
//             with RNGD vs GPU
//   narrow    at 375 px nothing is wider than the window, and nothing in the band, the bar, the head, the caption or
//             the body runs past it, except inside a kit table's scroll box that is itself inside the window, named and
//             a tab stop while it overflows, whose last cell is whole once it is scrolled to its end (Releases task 7;
//             plan review Codex #1): the default, a changed server power figure, the method note open, the arrows view,
//             a per-batch metric, the empty lines, every row, two searches, loading and a failed file
//             the settings are a line per group with a sheet of selects behind "Change"; the list is one select over the
//             chart; the search row is at one height over the at-SLO metrics and both views, and at one over the rest
//   still     layout plan, task 5: nothing moves when a setting changes: the band, the bar, the note, the search row, the
//             lines under it, the list, the chart and its footer keep their boxes to 0 px over every task, metric, view,
//             ranking, device count and shape, a search, a pick and the runs arriving; the bar has one height at every width
//   empty     Codex on layout task 3, #5 and #6: with nothing ranked the search and the switch aren't drawn and their place is
//             kept; the line under them is true of the site's own files; a rack too small for a server says so
//   focus     focus held by a control that goes when the run files land is handed to one still there: field-checks.mjs
//   typed     a figure typed that equals the one shown is written; every + and − says what it changes: field-checks.mjs
//   table     the table as drawn (Releases task 7; Table A, layout plan task 6), on every table link and in both themes:
//             against the grid in the blob (heads, the flags line, the counts row first with its tooltips, each row's header
//             said with its count, the change over the value, a first release alone, Total and its own range); a change
//             coloured whole and Total on its triangle, green for better and orange for worse, muted inside the band as
//             written; no other hue, line or fill; type at 1440 and 375; the counts equal to the glyphs on every link; only
//             Total marked sorted and only under the Total sort. Its fixed columns: change-grid-checks.mjs
//   arrows    Releases task 8 (D141; plan review Codex #4, #9, #14, #18), on the {arrows} links that draw arrows, five on
//             each set: the rows are the old page's in its Total order whatever `sort` says, with Total and each tick's
//             release and multiple; every mark (the dot, each tick, each head's tip, the axis labels) within 1 px of the
//             place the oracle works out on its own from the old page's values (arrow-oracle.testing.ts, the sample of
//             task 1's reader; the scale over every row, whatever Featured or a search leaves out) on the track's measured box; the strip from 0.98× to 1.02×; the head the way Total moved,
//             none at equal endpoints; the releases said as text with the track hidden and the kit Tooltip holding the
//             same words on hover, no tab stop added; row headers said with their count; colours by Total's class; no
//             red; type at 1440 and 375; the track inside its cell at 1440 and at least 192 px at 375 in a named scroll box
//             Total's triangle alone in the colour of better or worse past the band, in both themes; its own range
//   perbatch  Releases task 9 (D142; plan review Codex #10, #11), on every per-batch link, against the old page's values
//             (task 1's reader): the list (id, model, order, count and figure, the pick), the chart read by keyboard at
//             1440 (heading, series newest first, every batch's label with its multiple and values), the caption's
//             second line; the newest series' bars and legend key the brand colour and nothing else; the row figure's
//             type and class colour, nothing cut, at 1440; a press on a row writes pick, replacing the address; the
//             "Per batch:" line and the readings lines each exactly where they belong
//   layouts   one row per model, count and layout (the user, 24 Dec): a layout that isn't the default is named after its
//             count in the table, the arrows, the list and the chart, seen and said; `pick` with and without one. The rows
//             the old page filled with runs of two layouts are held here, not against it
//
// The six set (Releases task 7, step B; plan review Codex #8), with --set six on the six set's site (browser-checks.mjs
// serves it beside the main site): every verdict's name starts "six: ", so the verdict list holds each name once.
//   identity  the site served holds the six set and its sentinel (site-sets.mjs)
//   witness   the six set's links reach the cases only it holds, at least as often as when the pass was written: a
//             model at two counts, six releases, six series
//   table     as on main, on the six set's table links; and the six-release table at 1440 has no scroll box, at 375 it
//             scrolls in its own named box (the measured widths are printed); the two-count model's rows are named with
//             "RNGD ×4" and "RNGD ×8", each asserted
//   arrows    as on main, on the six set's {arrows} links; and the geometry cases by name (a tick past its head, equal
//             endpoints, two ticks at one place, a regression), and the two-count model's arrow rows named with "RNGD ×4"
//             and "RNGD ×8", each asserted
//   perbatch  as on main, on the six set's per-batch links; and the six-series chart drawing every bar at 1440 and its
//             readings as text at 375, a chart of one batch (Codex #11), the two-count model's rows named with
//             "RNGD ×4" and "RNGD ×8" and told apart by pick
//   search    a model at two counts is two rows: the search finds both, the line counts both, under All and Featured
//
//   node scripts/releases-checks.mjs                       every check, on the dev server
//   node scripts/releases-checks.mjs --base <url>          against an app already served there
//   node scripts/releases-checks.mjs --only power,stale    only the checks named
//   node scripts/releases-checks.mjs --set six --base <url>   the six set's pass, on the six set's site
import { explorerApp, launch, noteChecks, openNote, printVerdict, run } from './harness.mjs'
import { dividerOf, shadowStrokes, transparentColour } from './measure-lib.mjs'
import { readReleasesLinks, RELEASES_LINK_COUNT } from './releases-old.mjs'
import { drawnReleases, NEW_READY } from './releases-page.mjs'
import { readBatches } from './summary-page.mjs'
import { searchChecks } from './search-checks.mjs'
import { focusChecks, typedChecks } from './field-checks.mjs'
import { columnChecks } from './change-grid-checks.mjs'
import { sentinelHolds, setOfIndex } from './site-sets.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PARTS = ['selects', 'address', 'bodies', 'oldlinks', 'arrival', 'metric', 'power', 'back', 'states', 'stale', 'race', 'keyboard', 'note', 'narrow', 'search', 'still', 'empty', 'focus', 'typed', 'table', 'arrows', 'perbatch', 'layouts']
// The six set's pass (--set six): its own parts, on its own site.
const SIX_PARTS = ['identity', 'witness', 'table', 'arrows', 'perbatch', 'search', 'still']
// The default selection's run files (Text, RNGD): held back where a check needs them late. Image + text's are other files.
const TEXT_FILE = /RNGD_[^/]*--text--[^/]*\.json$/
const IMAGE_FILE = /RNGD_[^/]*--image-text--[^/]*\.json$/
// What the six pass must reach, at least: links whose table holds one model at two counts, whose table has six release
// columns, whose per-batch chart six series. Counted on the six set's 31 links when the pass was written (Releases task
// 7, 21 Dec): 11, 13 and 2.
const SIX_WITNESSES = { twoCounts: 11, sixReleases: 13, sixSeries: 2 }
// The six set's model at two counts (tests/results-six/make-six-runs.mjs).
const TWO_COUNTS = 's6-two-counts'
// The counts row's label, said and not seen (Table A, 24 Dec).
const COUNTS_SAID = 'Rows better and worse than the previous release with a result in the row'
// The ±2% limit, on the figure as written (24 Dec): this script's own copy. `slower` says a lower-is-better figure turned over.
const classOf = (/** @type {number} */ k, higher = true) => {
  const cents = (/** @type {number} */ x) => Math.round(Number(x.toFixed(2)) * 100)
  if (!higher && k < 0.995) return cents(1 / k) > 102 ? 'down' : 'inside'
  return cents(k) > 102 ? 'up' : cents(k) < 98 ? 'down' : 'inside'
}
// Better and worse as drawn (Table A): green and orange, the kit's status marks in dark, two chart colours on loan in light
// (K112). Written here on their own, so a change in change-mark.css's one place shows.
const CHANGE_TOKENS = { dark: { up: '--ui-color-success-mark', down: '--ui-color-danger-mark' }, light: { up: '--ui-color-chart-2-second', down: '--ui-color-chart-5-second' } }

/**
 * How a ChangeMark is painted, read in the page (Table A, 24 Dec). Past the band: one glyph, its class's own, drawn in the
 * colour of better or worse, and the figure in the same colour (a step, `whole`) or in the text colour (Total). Inside the
 * band: no glyph, and every seen part muted. Gives null when right, otherwise what is off.
 * @param {Element} mark @param {string | null} change @param {{ fg: string, muted: string, up: string, down: string }} c @param {boolean} whole
 */
function markPaint(mark, change, c, whole) {
  const colour = (/** @type {Element} */ e) => getComputedStyle(e).color
  const hidden = mark.querySelector(':scope > [aria-hidden="true"]')
  const glyphs = [...mark.querySelectorAll('.change-mark-glyph')]
  if (change === 'inside') {
    const off = [mark, ...(hidden ? [hidden, ...hidden.querySelectorAll('*')] : [])].filter((e) => colour(e) !== c.muted)
    return glyphs.length || off.length || !hidden ? `inside: ${glyphs.length} glyphs, colours ${off.map(colour).join(' ')}` : null
  }
  const want = change === 'up' ? { g: '▲', c: c.up } : change === 'down' ? { g: '▼', c: c.down } : null
  const g = glyphs[0]
  const b = g?.getBoundingClientRect()
  if (!want || glyphs.length !== 1 || !g || !b || (g.textContent ?? '') !== want.g || getComputedStyle(g).backgroundColor !== want.c || b.width < 6 || b.height < 5 || !hidden || colour(hidden) !== (whole ? want.c : c.fg)) {
    return `${change}: ${glyphs.length} glyphs "${g?.textContent ?? ''}" ${g ? getComputedStyle(g).backgroundColor : ''}, figure ${hidden ? colour(hidden) : 'none'}`
  }
  return null
}
const PAINT = `window.__markPaint = ${markPaint.toString()}`

// Server power figures a reader can type, longer in words than the defaults (RNGD's always said: kw_ keys are carried from
// one address to the next).
const TYPED = ['metric=tpkw&kw_rngd=3.25', 'metric=rack&kw_rngd=3&rack=13.5', 'metric=rack&kw_rngd=3.5&rack=15', 'metric=rack&kw_rngd=3.25&rack=13.5']

/**
 * In the page: where each part of Releases is, a part not drawn by the place kept for it, and what should be there by the
 * page's own facts (RNGD vs GPU's own is in summary-checks.mjs). The region is read at the top of its scroll.
 */
function places() {
  const host = document.querySelector('[data-releases]')
  const facts = JSON.parse(host?.getAttribute('data-facts') ?? '{}')
  const c = facts.controls ?? {}
  const main = document.querySelector('[data-region="main"]')
  const find = (/** @type {string} */ sel) => host?.querySelector(sel) ?? null
  /** @type {Record<string, { x: number, y: number, w: number, h: number }>} */
  const boxes = {}
  /** @type {string[]} */
  const missing = []
  /** @type {string[]} */
  const kept = []
  const put = (/** @type {string} */ name, /** @type {Element | null | undefined} */ e, needed = true) => {
    const b = e?.getBoundingClientRect()
    if (!b || !b.width || !b.height) return void (needed && missing.push(name))
    boxes[name] = { x: b.x, y: b.y, w: b.width, h: b.height }
  }
  /** A part drawn where the facts have it, else its kept place; never both. */
  const part = (/** @type {string} */ name, /** @type {boolean} */ on, /** @type {Element | null | undefined} */ drawn, /** @type {Element | null | undefined} */ room) => {
    if (!on) kept.push(name)
    if (on ? room : drawn) missing.push(`${name} is ${on ? 'drawn and its place kept' : 'drawn where nothing uses it'}`)
    put(name, on ? drawn : room)
  }
  const groups = /** @type {any[]} */ (c.setup ?? []).flatMap((g) => g.controls)
  const bar = '[role="toolbar"] '
  for (const key of ['task', 'scen', 'dev']) part(key, groups.find((x) => x.key === key)?.options.length > 0, find(`[data-setup] [data-control="${key}"]`), find(`[data-setup] [data-not-drawn="${key}"]`))
  put('metric', find(`${bar}[data-control="metric"]`))
  part('slo', !!c.slo, find(`${bar}[data-control="slo"]`)?.closest('.inline-number'), find(`${bar}[data-not-drawn="slo"]`))
  part('view', !!c.view, find(`${bar}[data-control="view"]`), find(`${bar}[data-not-drawn="view"]`))
  part('power', !!c.power, find(`${bar}[data-control="power"]`), find(`${bar}[data-not-drawn="power"]`))
  const nothing = facts.state === 'no-results'
  put('note', find(nothing ? `${bar}[data-not-drawn="note"] .method-note-trigger` : '[data-method-note]'))
  const none = nothing || facts.list?.empty === 'none-ranked'
  part('search', !none, find('[data-model-search] .model-search-row'), find('[data-not-drawn="q show"] .model-search-row'))
  put('count', find(none ? '[data-not-drawn="q show"] .model-search-count' : '[data-model-count]'))
  if (!none) put('field', find('[data-model-search] .model-search-field'))
  if (!none && c.show) put('switch', find('[data-model-search] [data-control="show"]'))
  // The line that says what the rows are ranked by is kept whatever it says; its menu is there with rows, but for the arrows.
  put('ranked by', find('.model-search-order'))
  if (!none && c.sort && (facts.rows?.length || facts.perBatch || facts.state === 'loading')) put('ranked by menu', find('[data-control="sort"]'))
  // It is as wide as its words, at the end of its line: nothing follows it.
  if (boxes['ranked by menu']) boxes['ranked by menu'] = { ...boxes['ranked by menu'], w: 0 }
  put('bar', find('[role="toolbar"]'))
  put('card', find('[data-region="main"] .ui-card'))
  const card = boxes['card']
  if (card) boxes['card'] = { ...card, h: 0 }
  // The result: where the table or the arrows start (their columns are as wide as what is in them), or the list and the
  // chart; the footer under a chart.
  const table = find('[data-releases-result="table"], [data-releases-result="arrows"]')
  const chart = find('[data-releases-result="per-batch"]')
  if (table) put('table top', table)
  if (chart) {
    put('list', find('.model-picker'))
    put('chart', chart)
    put('chart plot', find('.batch-bars-host'), !facts.perBatch?.empty)
    put('footer', find('.batch-bars-foot'))
  }
  // A line in the result's place (nothing ranked, a search that finds nothing, the runs loading) starts where the table does.
  const say = find('.releases-say')
  if (say) put('table top', say.firstElementChild ? say : say.parentElement)
  const top = boxes['table top']
  if (top) boxes['table top'] = { ...top, h: 0 }
  const result = table ? (table.getAttribute('data-releases-result') ?? '') : chart ? 'chart' : facts.state === 'loading' ? 'loading' : (say?.getAttribute('data-releases-result') ?? 'nothing found')
  const mid = (/** @type {string} */ k) => (boxes[k] ? boxes[k].y + boxes[k].h / 2 : null)
  const mids = ['metric', 'slo', 'view', 'power', 'note'].map(mid).filter((y) => y !== null)
  // The lines under a chart, as tall as they are drawn: what the footer's kept room must hold.
  const lines = [...document.querySelectorAll('.batch-bars-foot > *')].map((e) => e.getBoundingClientRect())
  const foot = lines.length ? Math.max(...lines.map((b) => b.bottom)) - Math.min(...lines.map((b) => b.top)) : 0
  return { boxes, missing, kept, result, foot, batchLine: !!find('[data-batch-line]'), task: groups.find((x) => x.key === 'task')?.value ?? '', scrolled: main?.scrollTop ?? 0, oneRow: Math.max(...mids) - Math.min(...mids) <= 4, room: innerWidth - Math.max(...['task', 'scen', 'dev', 'note'].map((k) => (boxes[k] ? boxes[k].x + boxes[k].w : 0))) }
}

await run(async () => {
  const args = process.argv.slice(2)
  const setAt = args.indexOf('--set')
  const set = setAt >= 0 ? args.splice(setAt, 2)[1] : 'main'
  if (set !== 'main' && set !== 'six') throw new Error(`--set takes main or six; got ${set}`)
  const own = set === 'six' ? SIX_PARTS : PARTS
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args.splice(onlyAt, 2)[1] ?? '').split(',') : own
  const unknown = parts.filter((p) => !own.includes(p))
  if (unknown.length) throw new Error(`--only takes ${own.join(', ')}${set === 'six' ? ' with --set six' : ''}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  let failed = 0
  // The six pass's names start "six: ", so a name is in the verdict list once (Releases task 7, step B).
  const prefix = set === 'six' ? 'six: ' : ''
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', prefix + name, saw)
  }
  /** @type {string[]} */
  const errors = []
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
    await page.waitForTimeout(250)
  }
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(app.base + hash)
    await settle(page)
    return page
  }
  /** @param {Page} page @returns {Promise<Record<string, any>>} */
  const blob = (page) => page.evaluate(() => JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}'))
  /** @param {Page} page */
  const at = (page) => page.evaluate(() => ({ hash: location.hash, length: history.length }))
  /** The address's own value of a key, decoded. @param {string} hash @param {string} key */
  const valueIn = (hash, key) => new URLSearchParams(hash.split('?').slice(1).join('?')).get(key)
  /** Whether the address holds exactly `key=value` (decoded; `kw_rngd=4` is not `rngd=4`). @param {string} hash @param {string} pair */
  const holds = (hash, pair) => valueIn(hash, pair.slice(0, pair.indexOf('='))) === pair.slice(pair.indexOf('=') + 1)
  /** @param {Page} page @param {string} pair */
  const waitPair = (page, pair) =>
    page.waitForFunction((p) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get(p.slice(0, p.indexOf('='))) === p.slice(p.indexOf('=') + 1), pair, { timeout: 5000 })
  /** A select, opened by pointer, an option picked by its words. @param {Page} page @param {string} name @param {string} option */
  const choose = async (page, name, option) => {
    await page.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  /** What the rows are ranked by, picked in the menu under the count. @param {Page} page @param {string} option */
  const rankBy = async (page, option) => {
    await page.locator('[data-control="sort"]').click()
    await page.getByRole('menuitemradio', { name: option, exact: true }).click()
  }
  /** Table or Arrows, pressed. @param {Page} page @param {string} name */
  const viewTo = (page, name) => page.locator('[data-control="view"]').getByRole('radio', { name, exact: true }).click()
  /** A figure typed into server power's panel, opened from its button on the bar and closed again. @param {Page} page @param {string} name @param {string} value */
  const powerTo = async (page, name, value) => {
    await page.locator('[data-control="power"]').click()
    const field = page.locator('.power-control-panel').getByRole('spinbutton', { name, exact: true })
    await field.fill(value)
    await field.press('Enter')
    await page.keyboard.press('Escape')
  }
  /** A select of the band, by its key, in the blob. @param {Record<string, any>} controls @param {string} key */
  const setupOf = (controls, key) => controls.setup.flatMap((/** @type {any} */ g) => g.controls).find((/** @type {any} */ c) => c.key === key)
  /** Featured or All, scrolled to where out of sight and pressed by the pointer at its centre, as a reader presses.
   *  @param {Page} page @param {string} name */
  const chip = async (page, name) => {
    const target = page.locator('[data-control="show"]').getByRole('radio', { name, exact: true })
    await target.scrollIntoViewIfNeeded()
    const box = await target.boundingBox()
    if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  }
  /** A number field typed into and left with Enter. @param {Page} page @param {string} name @param {string} value */
  const type = async (page, name, value) => {
    const field = page.getByRole('spinbutton', { name, exact: true })
    await field.fill(value)
    await field.press('Enter')
  }
  /** What a reader sees of a drawn page: the blob's controls, state and words, and the panel as drawn. @param {import('./releases-page.mjs').DrawnReleases} d */
  const drawnOf = (d) => ({ state: d.blob.state, controls: d.blob.controls, words: d.blob.words, total: d.blob.total, list: d.blob.list, rows: d.blob.rows, panel: d.panel, view: d.view, bar: d.bar, controlsDrawn: d.controls })
  // A drawn result of any kind (Releases task 7, step B; plan review Codex #7): the body the page marks as its result,
  // whatever it is (the table, the arrows, the list and chart, an empty line).
  const RESULT = '[data-view] [data-releases-result]'

  try {
    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      /** @type {unknown[]} */
      const bad = []
      let opened = 0
      let words = 0
      for (const hash of ['#releases', '#releases?show=all', '#releases?metric=tps', '#releases?task=image-text&show=all', '#releases?view=arrows&sort=abs']) {
        const page = await open(hash)
        const c = (await blob(page)).controls
        // Featured or All is drawn with a featured list, as the blob's.
        const chips = await page.locator('[data-control="show"] [role="radio"]').evaluateAll((xs) => xs.map((x) => [x.textContent, x.getAttribute('aria-checked')]))
        const wantChips = (c.show?.options ?? []).map((/** @type {any} */ o) => [o.label, String(o.value === c.show.value)])
        const setup = c.setup.flatMap((/** @type {any} */ g) => g.controls)
        const names = await page.getByRole('combobox').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))
        const wantNames = [...setup.map((/** @type {any} */ x) => x.said ?? x.label), 'Metric']
        if (JSON.stringify(chips) !== JSON.stringify(wantChips) || JSON.stringify(names) !== JSON.stringify(wantNames)) bad.push({ hash, chips, wantChips, names, wantNames })
        const same = (/** @type {string} */ name, /** @type {any} */ control, /** @type {(string | null)[]} */ drawn, /** @type {(string | null)[]} */ selected) => {
          opened++
          const want = control.options.map((/** @type {any} */ o) => o.label)
          const wantSelected = control.options.filter((/** @type {any} */ o) => o.value === control.value).map((/** @type {any} */ o) => o.label)
          if (JSON.stringify(drawn) !== JSON.stringify(want) || JSON.stringify(selected) !== JSON.stringify(wantSelected)) bad.push({ hash, name, drawn, want, selected, wantSelected })
        }
        for (const control of [...setup, c.metric]) {
          const name = control.said ?? control.label
          await page.getByRole('combobox', { name, exact: true }).click()
          const list = page.getByRole('listbox', { name, exact: true })
          await list.waitFor({ timeout: 3000 })
          same(name, control, await list.getByRole('option').allTextContents(), await list.locator('[role="option"][aria-selected="true"]').allTextContents())
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
        // What the rows are ranked by: a menu, or on the arrows its one order in words.
        const line = page.locator('[data-model-order]')
        if (!c.sort) {
          words++
          const said = ((await line.textContent()) ?? '').trim()
          if (said !== 'Ranked by Total' || (await line.locator('button').count()) || valueIn((await at(page)).hash, 'sort') !== 'abs') bad.push({ hash, said })
        } else {
          await page.locator('[data-control="sort"]').click()
          const menu = page.getByRole('menu', { name: 'Ranked by', exact: true })
          await menu.waitFor({ timeout: 3000 })
          same('Ranked by', c.sort, await menu.getByRole('menuitemradio').allTextContents(), await menu.locator('[role="menuitemradio"][aria-checked="true"]').allTextContents())
          await page.keyboard.press('Escape')
        }
        await page.close()
      }
      verdict('selects every select of the band, Metric and "Ranked by", opened, lists the blob\'s options in order with its value selected (5 links); on the arrows "Ranked by Total" is words, the asked ranking kept in the address; Featured or All as the blob\'s', bad.length === 0 && opened === 24 && words === 1, { opened, words, bad })
      // What a browser gives assistive technology for each: its name once, and the value it shows (kit ask K108).
      const page = await open('#releases')
      const d = await page.evaluate(drawnReleases)
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const tree = nodes.filter((n) => !n.ignored && n.role?.value === 'combobox').map((n) => [String(n.name?.value ?? ''), String(n.value?.value ?? '').replace(/\s+/g, ' ').trim()])
      const buttons = nodes.filter((n) => !n.ignored && n.role?.value === 'button').map((n) => String(n.name?.value ?? '').replace(/\u202f/g, ' ')).filter((n) => /^(Server power|Ranked by)/.test(n))
      const drawnPairs = [...d.controls, ...d.bar.filter((x) => x.kind === 'select')].map((x) => [x.name, x.shown])
      verdict('selects in the accessibility tree each select has its name, said once, and the value it shows; Server power and "Ranked by" say theirs (K108; not read with a screen reader)', JSON.stringify(tree) === JSON.stringify(drawnPairs) && tree.length === 4 && JSON.stringify(d.controls.map((x) => x.label)) === JSON.stringify(['Task', 'Shape', 'Devices']) && JSON.stringify(d.cards) === JSON.stringify(['Scenario', 'Compare']) && JSON.stringify(buttons) === JSON.stringify(['Server power, RNGD: 3 kW', 'Ranked by Total']), { tree, drawnPairs, buttons })
      // A pick in the menu closes it and gives the focus back to its button, by pointer and by keyboard.
      /** @type {unknown[]} */
      const picks = []
      // The rows as drawn: each pick must put them in another order.
      const rowsDrawn = () => page.locator('[data-releases-result] [data-shown-row]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-shown-row')).join())
      let rows = await rowsDrawn()
      for (const how of ['pointer', 'keyboard']) {
        const button = page.locator('[data-control="sort"]')
        if (how === 'pointer') await rankBy(page, 'Latest release')
        else {
          await button.focus()
          await page.keyboard.press('Enter')
          await page.getByRole('menu').waitFor({ timeout: 3000 })
          await page.keyboard.press('End')
          await page.keyboard.press('Enter')
        }
        await settle(page)
        picks.push({ how, sort: valueIn((await at(page)).hash, 'sort'), closed: (await page.getByRole('menu').count()) === 0, focused: await button.evaluate((e) => e === document.activeElement), said: await button.getAttribute('aria-label'), order: (await blob(page)).order.sort, moved: rows !== (rows = await rowsDrawn()) })
        // Left open, it is in the way of the next pick: one pick is then all there is, and the verdict is red.
        if (!(/** @type {{ closed: boolean }} */ (picks.at(-1))).closed) break
      }
      await page.close()
      verdict('selects a pick in "Ranked by" orders the rows, closes the menu and gives the focus back to its button, by pointer and by keyboard', JSON.stringify(picks) === JSON.stringify([{ how: 'pointer', sort: 'latest', closed: true, focused: true, said: 'Ranked by Latest release', order: 'latest', moved: true }, { how: 'keyboard', sort: 'abs', closed: true, focused: true, said: 'Ranked by Biggest change (±)', order: 'abs', moved: true }]), picks)
    }

    // ---- address ------------------------------------------------------------------------------------------------
    if (parts.includes('address')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(`${app.base}#explorer`)
      await page.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
      await page.getByRole('tab', { name: 'Releases' }).click()
      await settle(page)
      const start = await at(page)
      /** What a reload must keep: the controls, the state, the total and the list's line. @param {Record<string, any>} b */
      const kept = (b) => JSON.stringify([b.controls, b.state, b.total, b.list])
      /** @type {{ step: string, hash: string, added: number, wrote: boolean, reloaded: boolean }[]} */
      const steps = []
      // `pair` is the exact key and value the control must write, decoded.
      const step = async (/** @type {string} */ name, /** @type {string} */ pair, /** @type {() => Promise<void>} */ act) => {
        const before = await at(page)
        await act()
        await waitPair(page, pair).catch(() => {})
        await settle(page)
        const now = await at(page)
        const was = kept(await blob(page))
        await page.reload()
        await settle(page)
        const again = await at(page)
        // Only the control's key changed: every other key keeps its value.
        const key = pair.slice(0, pair.indexOf('='))
        const others = [...new URLSearchParams(before.hash.split('?').slice(1).join('?'))].filter(([k]) => k !== key)
        // Its own key, the keys there before as they were, and no other.
        const keys = [...new URLSearchParams(now.hash.split('?').slice(1).join('?')).keys()]
        const wrote = holds(now.hash, pair) && others.every(([k, v]) => valueIn(now.hash, k) === v) && keys.length === others.length + 1
        steps.push({ step: name, hash: now.hash, added: now.length - start.length, wrote, reloaded: again.hash === now.hash && kept(await blob(page)) === was })
      }
      await step('Featured, already shown', 'show=featured', () => chip(page, 'Featured'))
      await step('All', 'show=all', () => chip(page, 'All'))
      await step('the model search', 'q=-', () => page.locator('[data-control="q"]').fill('-'))
      await step('Ranked by, already shown', 'sort=total', () => rankBy(page, 'Total'))
      await step('Ranked by', 'sort=latest', () => rankBy(page, 'Latest release'))
      await step('the view switch, already shown', 'view=table', () => viewTo(page, 'Table'))
      await step('the view switch, to Arrows', 'view=arrows', () => viewTo(page, 'Arrows'))
      await step('the view switch, back to Table', 'view=table', () => viewTo(page, 'Table'))
      await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
      await step('SLO', 'slo=15', () => type(page, 'SLO', '15'))
      await step('Rack power', 'rack=13.5', () => powerTo(page, 'Rack power', '13.5'))
      await step('server power, RNGD', 'kw_rngd=4', () => powerTo(page, 'RNGD', '4'))
      await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
      await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
      await step('Task', 'task=image-text', () => choose(page, 'Task', 'Image + text'))
      const end = await at(page)
      await page.goBack()
      await page.waitForTimeout(800)
      const back = await at(page)
      const all = ['show=all', 'q=-', 'sort=latest', 'view=table', 'metric=rack', 'slo=15', 'rack=13.5', 'kw_rngd=4', 'dev=4', 'scen=128/128', 'task=image-text'].every((k) => holds(end.hash, k))
      verdict(
        'address every control replaces the address (no Back step), writes exactly its key and raw value, and survives a reload; one Back then leaves for Explorer',
        steps.length === 15 && steps.every((x) => x.added === 0 && x.wrote && x.reloaded) && all && back.hash.startsWith('#explorer'),
        { steps: steps.map((x) => `${x.step}: ${x.added === 0 ? 'replace' : `+${x.added}`}, ${x.wrote ? 'its key alone' : 'NOT its key alone'}, ${x.reloaded ? 'kept on reload' : 'NOT kept on reload'}`), end: end.hash, back: back.hash },
      )
      await page.close()
    }

    // ---- focus, typed (field-checks.mjs) ------------------------------------------------------------------------
    if (parts.includes('focus')) await focusChecks({ browser, base: app.base, name: 'releases', ready: NEW_READY, verdict, errors })
    if (parts.includes('typed')) await typedChecks({ browser, base: app.base, name: 'releases', ready: NEW_READY, verdict, errors })

    // ---- old links ----------------------------------------------------------------------------------------------
    if (parts.includes('oldlinks')) {
      const links = readReleasesLinks().filter((l) => l.set === 'main')
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      const pairs = (/** @type {string} */ hash) => [...new URLSearchParams(hash.split('?').slice(1).join('?'))]
      const go = async (/** @type {string} */ hash) => {
        await page.goto('about:blank')
        await page.goto(app.base + hash)
        await settle(page)
      }
      /** @type {unknown[]} */
      const bad = []
      let changed = 0
      // Releases task 10 (plan §7): each link opens on its body, worked out from its address alone: a per-batch metric
      // draws the list and chart, else `view=arrows` the arrows, else the table (an unknown metric is TPS per kW's);
      // drawn as that body, or as the empty line where nothing is ranked. The {old-fails} link draws the table.
      const PER_BATCH = ['tps', 'total', 'out', 'tpw', 'tpu', 'tpot', 'ttft']
      /** @type {unknown[]} */
      const offBody = []
      /** @type {Record<string, number>} */
      const bodies = {}
      for (const link of links) {
        await go(link.new)
        const arrived = await at(page)
        {
          const want = PER_BATCH.includes(valueIn(link.new, 'metric') ?? '') ? 'per-batch' : valueIn(link.new, 'view') === 'arrows' ? 'arrows' : 'table'
          const b0 = await blob(page)
          const drawn = await page.evaluate((sel) => document.querySelector(sel)?.getAttribute('data-releases-result') ?? null, RESULT)
          bodies[`${want} as ${drawn}`] = (bodies[`${want} as ${drawn}`] ?? 0) + 1
          // The empty line only where the blob's grid shows no row (tooling 3, Codex #13 of slice 6): a view that drew it
          // over a populated grid read as allowed before. The grid's rows are worked out apart from the view's branch.
          const none = (b0.state === 'ready' || b0.state === 'no-results') && (b0.rows ?? []).length === 0
          if (b0.body !== want || drawn !== (none ? 'empty' : want)) offBody.push({ link: link.name, want, body: b0.body, drawn, rows: (b0.rows ?? []).length })
        }
        const mine = JSON.stringify((await blob(page)).controls)
        // A Metric change: every other key of the link stays, with its value, and no Back step is added.
        const b = await blob(page)
        const other = b.controls.metric.options.find((/** @type {any} */ o) => o.value !== b.controls.metric.value)
        await choose(page, 'Metric', other.label)
        await waitPair(page, `metric=${other.value}`).catch(() => {})
        const after = await at(page)
        const left = pairs(link.new).filter(([k]) => k !== 'metric')
        const lost = left.filter(([k, v]) => valueIn(after.hash, k) !== v)
        changed++
        // The controls the page settles on are those of the address asked (for a {fallback} link, the old page's at
        // its fallback: parity holds that); here the same address opened twice gives the same controls.
        await go(link.new)
        const again = JSON.stringify((await blob(page)).controls)
        if (arrived.hash !== link.new || mine !== again || lost.length || after.length !== arrived.length || !holds(after.hash, `metric=${other.value}`)) {
          bad.push({ link: link.name, arrived: arrived.hash === link.new ? 'as written' : arrived.hash, sameControls: mine === again, lost, after: after.hash, added: after.length - arrived.length })
        }
      }
      await page.close()
      verdict(
        `oldlinks every main-set link (${links.length}): arriving rewrites nothing; a Metric change keeps every other key and value (no Back step)`,
        links.length === RELEASES_LINK_COUNT.main && changed === links.length && bad.length === 0,
        { links: links.length, changed, bad: bad.slice(0, 8), more: Math.max(0, bad.length - 8) },
      )
      verdict(
        `oldlinks every main-set link (${links.length}) opens on its body, worked out from its address: a per-batch metric's list and chart, else the arrows for view=arrows, else the table; drawn as that body or its empty line (Releases task 10)`,
        links.length === RELEASES_LINK_COUNT.main && offBody.length === 0 && Object.keys(bodies).some((k) => k.startsWith('per-batch as per-batch')) && Object.keys(bodies).some((k) => k.startsWith('arrows as arrows')) && Object.keys(bodies).some((k) => k.startsWith('table as table')),
        { bodies, off: offBody },
      )
    }

    // ---- arrival ------------------------------------------------------------------------------------------------
    if (parts.includes('arrival')) {
      const page = await open('#releases?sentinel=1&kw_rngd=4')
      const arrived = await at(page)
      // A control change: All.
      await chip(page, 'All')
      await waitPair(page, 'show=all')
      const changed = await at(page)
      await page.close()
      const ex = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      await ex.goto(`${app.base}#explorer?kw_rtx=8&model=x`)
      await ex.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
      await ex.getByRole('tab', { name: 'Releases' }).click()
      await settle(ex)
      const tab = await at(ex)
      await ex.close()
      const ok =
        arrived.hash === '#releases?sentinel=1&kw_rngd=4' && changed.length === arrived.length &&
        holds(changed.hash, 'sentinel=1') && holds(changed.hash, 'kw_rngd=4') && holds(changed.hash, 'show=all') && tab.hash === '#releases?kw_rtx=8'
      verdict('arrival arriving writes nothing; sentinel=1 and kw_rngd=4 survive a control change; the tab from Explorer carries only kw_ keys', ok, { arrived: arrived.hash, changed: changed.hash, fromExplorer: tab.hash })
    }

    // ---- metric -------------------------------------------------------------------------------------------------
    if (parts.includes('metric')) {
      const { runMetricsFor } = await app.load('/src/domain/run-metrics.ts')
      /** @type {unknown[]} */
      const seen = []
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      for (const [task, m] of [...runMetricsFor('text').map((/** @type {any} */ m) => ['text', m]), ['image-text', runMetricsFor('image-text')[3]]]) {
        await page.goto('about:blank')
        await page.goto(`${app.base}#releases?task=${task}&metric=${m.id}`)
        await settle(page)
        const d = await page.evaluate(drawnReleases)
        const shown = { slo: d.bar.some((c) => c.key === 'slo'), rack: / rack /.test(` ${d.power?.face.replace(/,/g, '')} `), power: d.power !== null, view: d.view !== null }
        const want = { slo: m.uses.slo, rack: m.uses.rack, power: m.uses.serverPower, view: m.perBatch === undefined }
        const places = /** @type {const} */ (['slo', 'power', 'view']).every((k) => d.notDrawn.includes(k) === !want[k])
        seen.push({ task, metric: m.id, ...shown, notDrawn: d.notDrawn, ok: JSON.stringify(shown) === JSON.stringify(want) && places })
      }
      await page.close()
      verdict('metric the SLO, Rack power, server power and the view switch show exactly for the metrics that use them (every Text metric, an Image + text one), and each not drawn keeps its place', seen.every((x) => /** @type {any} */ (x).ok) && seen.length >= 11, seen)
    }

    // ---- power --------------------------------------------------------------------------------------------------
    // Server power on the bar (layout plan, task 5): a button that says the figures in use; its panel has RNGD's field, and
    // the rack's for the rack metric. A typed figure shows on the button and in its field, survives a reload, and a metric
    // change that keeps the button keeps it.
    if (parts.includes('power')) {
      const page = await open('#releases')
      const read = async () => {
        await page.locator('[data-control="power"]').click()
        await page.waitForTimeout(150)
        const p = (await page.evaluate(drawnReleases)).power
        const drawn = await page.locator('.power-control-panel .ui-field').evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.checkVisibility()))
        await page.keyboard.press('Escape')
        await page.waitForTimeout(150)
        const closed = (await page.evaluate(drawnReleases)).power
        const w = (await page.locator('[data-control="power"]').boundingBox())?.width
        return { face: p?.face, said: p?.said, open: p?.open, drawn, closed: closed?.open === false, rows: p?.fields.map((f, i) => `${f.label} ${f.value} ${p.units[i]}`), w }
      }
      const first = await read()
      await powerTo(page, 'RNGD', '5')
      await waitPair(page, 'kw_rngd=5')
      await page.reload()
      await settle(page)
      const reloaded = await read()
      await choose(page, 'Metric', 'Users per rack at SLO')
      await waitPair(page, 'metric=rack')
      await settle(page)
      const rack = await read()
      const is = (/** @type {Awaited<ReturnType<typeof read>>} */ x, /** @type {string} */ face, /** @type {string[]} */ rows) => x.face === face && x.said === `Server power, ${face.replace(/ (?=[\d.]+ kW)/g, ': ')}` && x.open === true && x.closed && x.drawn && JSON.stringify(x.rows) === JSON.stringify(rows)
      const ok = is(first, 'RNGD 3 kW', ['RNGD 3 kW']) && is(reloaded, 'RNGD 5 kW', ['RNGD 5 kW']) && is(rack, 'RNGD 5 kW, rack 15 kW', ['RNGD 5 kW', 'Rack power 15 kW']) && first.w === rack.w && first.w === reloaded.w
      verdict('power Server power on the bar says each figure in use, its panel has a field for each with "kW"; a typed figure shows on both after a reload and a metric change; the rack comes with its metric, the button keeping its width', ok, { first, reloaded, rack })
      await page.close()
    }

    // ---- back (plan review Codex #13) -----------------------------------------------------------------------------
    if (parts.includes('back')) {
      const kv = (/** @type {string} */ hash) => Object.fromEntries(new URLSearchParams(hash.split('?').slice(1).join('?')))
      const hashOf = (/** @type {Page} */ p) => p.evaluate(() => location.hash)
      const pending = async (/** @type {Page} */ p, /** @type {string} */ name, /** @type {string} */ value) => {
        if (name === 'RNGD') await p.locator('[data-control="power"]').click()
        const f = p.getByRole('spinbutton', { name, exact: true })
        await f.click()
        await f.press('ControlOrMeta+a')
        await p.keyboard.type(value)
      }
      /** @type {unknown[]} */
      const seen = []
      // Across pages: Explorer, the Releases tab, server power set, an edit left pending, Back, a click away; Forward.
      for (const [field, typed, key] of [['SLO', '25', 'slo'], ['RNGD', '7', 'kw_rngd']]) {
        for (const start of ['#explorer?model=x', '#explorer?kw_rngd=4&kw_h100=11']) {
          const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
          page.on('pageerror', (e) => errors.push(e.message))
          await page.goto(app.base + start)
          await page.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
          await page.getByRole('tab', { name: 'Releases' }).click()
          await settle(page)
          await powerTo(page, 'RNGD', '5')
          await waitPair(page, 'kw_rngd=5')
          await settle(page)
          const onReleases = await hashOf(page)
          await pending(page, field, typed)
          await page.goBack()
          await page.waitForFunction(() => location.hash.startsWith('#explorer'), null, { timeout: 5000 })
          await page.waitForTimeout(600)
          await page.mouse.click(5, 5)
          await page.waitForTimeout(600)
          const back = await hashOf(page)
          await page.goForward()
          await page.waitForFunction(() => location.hash.startsWith('#releases'), null, { timeout: 5000 })
          await page.waitForTimeout(600)
          const fwd = await hashOf(page)
          const b = kv(back), f = kv(fwd), r = kv(onReleases)
          const want = start.includes('kw_rngd=4') ? '4' : '5'
          const ok = b.kw_rngd === want && (start.includes('kw_h100') ? b.kw_h100 === '11' : !('kw_h100' in b)) && b[key] !== typed && !('slo' in b) && f[key] === r[key] && f.kw_rngd === '5' && !('slo' in f)
          seen.push({ case: `from ${start}, ${field} pending`, ok, onReleases, back, fwd })
          await page.close()
        }
      }
      // In the page: two entries; an SLO typed on the second, Back to the first, then the field left.
      const page = await open('#releases?sentinel=1')
      await page.evaluate(() => { location.hash = '#releases?sentinel=1&slo=30' })
      await page.waitForFunction(() => location.hash.includes('slo=30'))
      await settle(page)
      await pending(page, 'SLO', '25')
      await page.goBack()
      await page.waitForFunction(() => !location.hash.includes('slo=30'), null, { timeout: 5000 })
      await page.waitForTimeout(600)
      await page.mouse.click(5, 5)
      await page.waitForTimeout(600)
      const back = await hashOf(page)
      await page.goForward()
      await page.waitForTimeout(600)
      const fwd = await hashOf(page)
      seen.push({ case: 'in-page Back with an SLO pending', ok: back === '#releases?sentinel=1' && fwd === '#releases?sentinel=1&slo=30', back, fwd })
      await settle(page)
      await pending(page, 'SLO', '26')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(600)
      const committed = await hashOf(page)
      seen.push({ case: 'retyped and committed where it was typed', ok: kv(committed).slo === '26' && kv(committed).sentinel === '1', committed })
      await page.close()
      verdict('back carried power on Back and Forward, and a figure left pending never written on another entry (Codex #13): 4 cross-page cases, in-page Back, a retyped commit', seen.length === 6 && seen.every((x) => /** @type {any} */ (x).ok), seen)
    }

    // ---- states (D145) --------------------------------------------------------------------------------------------
    if (parts.includes('states')) {
      /** @type {Record<string, unknown>} */
      const seen = {}
      const look = (/** @type {Page} */ p) =>
        p.evaluate(() => {
          const main = document.querySelector('main')
          const t = (/** @type {Element | null | undefined} */ e) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim()
          const body = document.querySelector('[data-view]')
          return {
            h1: [...(main?.querySelectorAll('h1') ?? [])].map((h) => h.textContent),
            band: !!document.querySelector('[data-setup]'),
            bar: [...document.querySelectorAll('[role="toolbar"] [data-control]')].filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-control')),
            title: t(document.querySelector('[data-region="main"] .ui-card h2')),
            spinner: !!(body ?? main)?.querySelector('[data-slot="spinner"], .ui-spinner'),
            alert: t((body ?? main)?.querySelector('[role="alert"], [data-slot="alert"]')),
            // A drawn result of any kind, by its marker (Releases task 7): its kind, and its words.
            result: document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null,
            line: t(document.querySelector('[data-view] [data-releases-result]')),
            state: JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}').state ?? null,
          }
        })
      // The index held: the title and the loading line, no band.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route('**/data/index.json', () => {})
        await p.goto(`${app.base}#releases`)
        await p.waitForSelector('main h1')
        await p.waitForTimeout(800)
        seen.indexLoading = await look(p)
        await p.close()
      }
      // The index refused: the title and the failure line, no band.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route('**/data/index.json', (r) => r.fulfill({ status: 404, body: 'Not found' }))
        await p.goto(`${app.base}#releases`)
        await p.waitForFunction(() => /Could not load the data/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 10000 })
        seen.indexFailed = await look(p)
        await p.close()
      }
      // Run files held: the band, the card's bar and head, the spinner; no result.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route(TEXT_FILE, () => {})
        await p.goto(`${app.base}#releases`)
        await p.waitForSelector('[data-releases]')
        await p.waitForTimeout(1200)
        seen.runsLoading = await look(p)
        await p.close()
      }
      // A run file refused: the failure line in the panel; the band stays and works.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        p.on('pageerror', (e) => errors.push(e.message))
        let refused = 0
        await p.route(TEXT_FILE, (r) => {
          if (refused++ === 0) return r.fulfill({ status: 404, body: 'Not found' })
          return r.continue()
        })
        await p.goto(`${app.base}#releases`)
        await settle(p)
        seen.runFailed = await look(p)
        await choose(p, 'Task', 'Image + text')
        await waitPair(p, 'task=image-text')
        await settle(p)
        seen.afterFailure = await look(p)
        await p.close()
      }
      const s = /** @type {Record<string, any>} */ (seen)
      const ok =
        JSON.stringify(s.indexLoading.h1) === '["Releases"]' && !s.indexLoading.band && s.indexLoading.spinner && s.indexLoading.state === null &&
        JSON.stringify(s.indexFailed.h1) === '["Releases"]' && !s.indexFailed.band && /^Could not load the data: /.test(s.indexFailed.alert) &&
        s.runsLoading.band && s.runsLoading.state === 'loading' && s.runsLoading.spinner && s.runsLoading.bar.join() === 'metric,slo,view,power' && s.runsLoading.title !== '' && s.runsLoading.result === null && s.runsLoading.line === '' &&
        s.runFailed.band && s.runFailed.state === 'failed' && /^Could not load the data: /.test(s.runFailed.alert) && s.runFailed.result === null && !s.runFailed.spinner &&
        s.afterFailure.state === 'ready' && s.afterFailure.alert === '' && s.afterFailure.result !== null && /no featured model has a result on two or more releases/.test(s.afterFailure.line)
      verdict('states the index loading (the title and the line, no band) and refused (the failure line, no band); run files loading (the band, the bar and head, the spinner, no result); a run file refused (the failure line in the panel; the band works)', ok, seen)
    }

    // ---- stale --------------------------------------------------------------------------------------------------
    if (parts.includes('stale')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      /** @type {string[]} */
      const asked = []
      await page.route(TEXT_FILE, (route) => {
        asked.push(route.request().url())
      })
      await page.goto(`${app.base}#releases`)
      await page.waitForSelector('[data-releases]')
      await page.waitForTimeout(1500)
      const state = async () => {
        const b = await blob(page)
        return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: await page.locator(RESULT).count(), count: ((await page.locator('[data-model-count]').textContent()) ?? '').length, spinner: await page.locator('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').count() }
      }
      const waiting = await state()
      await choose(page, 'Metric', 'Output TPS')
      await waitPair(page, 'metric=tps')
      await page.waitForTimeout(500)
      const otherMetric = await state()
      await choose(page, 'Task', 'Image + text')
      await waitPair(page, 'task=image-text')
      await settle(page)
      const imageText = await state()
      await choose(page, 'Task', 'Text')
      await waitPair(page, 'task=text')
      await page.waitForTimeout(1000)
      const textAgain = await state()
      await page.close()
      const none = (/** @type {any} */ s) => s.state === 'loading' && s.total === null && s.rows === 0 && s.line === 0 && s.count === 0 && s.spinner > 0
      verdict('stale with the run files held back the band works and the panel waits; no result worked out for other controls is drawn', asked.length > 0 && none(waiting) && none(otherMetric) && imageText.state === 'ready' && imageText.line > 0 && none(textAgain), { held: asked.length, waiting, otherMetric, imageText, textAgain })
      // A slow file: it answers 2.5 s late. Until it lands the spinner alone; then the page as opened with every file.
      /** @type {unknown[]} */
      const slow = []
      for (const hash of ['#releases', '#releases?view=arrows']) {
        const fresh = await open(hash)
        const want = JSON.stringify(drawnOf(await fresh.evaluate(drawnReleases)))
        await fresh.close()
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        p.on('pageerror', (e) => errors.push(e.message))
        let late = 0
        await p.route(TEXT_FILE, async (route) => {
          if (late++ > 0) return route.continue()
          await new Promise((r) => setTimeout(r, 2500))
          return route.continue()
        })
        await p.goto(app.base + hash)
        await p.waitForSelector('[data-releases]')
        await p.waitForTimeout(1200)
        const during = await p.evaluate(() => {
          const b = JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}')
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-view] [data-releases-result]').length, count: (document.querySelector('[data-model-count]')?.textContent ?? '').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
        })
        await settle(p)
        const got = JSON.stringify(drawnOf(await p.evaluate(drawnReleases)))
        await p.close()
        slow.push({ hash, late, during, same: got === want })
      }
      verdict('stale a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened with every file at hand (table and arrows)', slow.every((x) => /** @type {any} */ (x).late > 0 && /** @type {any} */ (x).same && none(/** @type {any} */ (x).during)), slow)
      // A wider selection whose files are partly at hand: from ×8 to every count, the other counts' files held. No result
      // is worked out from the ×8 files alone; once the rest land, the page is the one opened fresh.
      {
        const fresh = await open('#releases')
        const want = JSON.stringify(drawnOf(await fresh.evaluate(drawnReleases)))
        await fresh.close()
        const p = await open('#releases?dev=8')
        /** @type {import('playwright-core').Route[]} */
        const held = []
        await p.route(TEXT_FILE, (route) => (/\/RNGD_8_/.test(route.request().url()) ? route.continue() : void held.push(route)))
        await choose(p, 'Devices', 'All device counts')
        await waitPair(p, 'dev=all')
        await p.waitForTimeout(1200)
        const during = await p.evaluate(() => {
          const b = JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}')
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-view] [data-releases-result]').length, count: (document.querySelector('[data-model-count]')?.textContent ?? '').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
        })
        const n = held.length
        for (const r of held) await r.continue()
        await p.unroute(TEXT_FILE)
        await settle(p)
        const got = JSON.stringify(drawnOf(await p.evaluate(drawnReleases)))
        await p.close()
        verdict('stale from ×8 to every count with the other counts\' files held: the spinner alone, no result from the ×8 files; then the page as opened fresh', n > 0 && none(during) && got === want, { held: n, during, same: got === want })
      }
      // From content (Releases task 7, step B; the re-check's #7): a body drawn with rows, then a Task whose files are
      // not yet fetched (Image + text's are other files), held. While they are held: the spinner, no result of any
      // kind, and none of the earlier rows' keys anywhere in the panel. Each body runs this journey on its own: the
      // table (task 7), the arrows (task 8), the list and chart (task 9).
      const fromContent = async (/** @type {string} */ hash) => {
        const p = await open(hash)
        const before = await p.evaluate(() => ({ kind: document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null, keys: [...document.querySelectorAll('[data-view] [data-shown-row]')].map((e) => e.getAttribute('data-shown-row') ?? '') }))
        /** @type {import('playwright-core').Route[]} */
        const held = []
        await p.route(IMAGE_FILE, (route) => void held.push(route))
        await choose(p, 'Task', 'Image + text')
        await waitPair(p, 'task=image-text')
        await p.waitForTimeout(1200)
        const during = await p.evaluate((keys) => {
          const panel = document.querySelector('[data-region="main"] [data-slot="card"]')
          const b = JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}')
          const shown = [...(panel?.querySelectorAll('[data-shown-row]') ?? [])].map((e) => e.getAttribute('data-shown-row') ?? '')
          return {
            state: b.state,
            result: panel?.querySelectorAll('[data-releases-result]').length ?? -1,
            spinner: panel?.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length ?? 0,
            earlier: keys.filter((k) => shown.includes(k) || (panel?.innerHTML ?? '').includes(`"${k}"`)),
          }
        }, before.keys)
        const n = held.length
        for (const r of held) await r.continue().catch(() => {})
        await p.close()
        return { before, n, during }
      }
      const held = (/** @type {Awaited<ReturnType<typeof fromContent>>} */ x, /** @type {string} */ kind) =>
        x.before.kind === kind && x.before.keys.length > 0 && x.n > 0 && x.during.state === 'loading' && x.during.result === 0 && x.during.spinner > 0 && x.during.earlier.length === 0
      const table = await fromContent('#releases?show=all')
      verdict(
        'stale from a table with rows, files held for another Task: the spinner, no result of any kind, none of the earlier rows\' keys in the panel',
        held(table, 'table'),
        { from: { kind: table.before.kind, rows: table.before.keys.length }, held: table.n, during: table.during },
      )
      const arrows = await fromContent('#releases?show=all&view=arrows')
      verdict(
        'stale from arrows with rows, files held for another Task: the spinner, no result of any kind, none of the earlier rows\' keys in the panel (Releases task 8)',
        held(arrows, 'arrows'),
        { from: { kind: arrows.before.kind, rows: arrows.before.keys.length }, held: arrows.n, during: arrows.during },
      )
      const listed = await fromContent('#releases?show=all&metric=tps')
      verdict(
        'stale from the list and a chart, files held for another Task: the spinner, no result of any kind, none of the earlier rows\' keys in the panel (Releases task 9)',
        held(listed, 'per-batch'),
        { from: { kind: listed.before.kind, rows: listed.before.keys.length }, held: listed.n, during: listed.during },
      )
    }

    // ---- race ---------------------------------------------------------------------------------------------------
    if (parts.includes('race')) {
      const shown = async (/** @type {Page} */ page) => drawnOf(await page.evaluate(drawnReleases))
      // The journey on a body: A is Text, B Image + text, both drawing `view` (the table, or the arrows: Releases task 8).
      /** @param {string} view */
      const races = async (view) => {
        const B = `#releases?task=image-text&show=all${view}`
        const fresh = await open(B)
        const want = await shown(fresh)
        await fresh.close()
        /** @param {'answers' | 'fails' | 'back'} how */
        const race = async (how) => {
          const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
          page.on('pageerror', (e) => errors.push(e.message))
          /** @type {import('playwright-core').Route[]} */
          const held = []
          await page.route(TEXT_FILE, (route) => void held.push(route))
          if (how === 'back') {
            await page.goto(app.base + B)
            await settle(page)
            await page.evaluate((v) => { location.hash = `#releases?show=all${v}` }, view)
            await page.waitForTimeout(800)
            await page.goBack()
            await settle(page)
          } else {
            await page.goto(`${app.base}#releases?show=all${view}`)
            await page.waitForSelector('[data-releases]')
            await page.waitForTimeout(800)
            await choose(page, 'Task', 'Image + text')
            await waitPair(page, 'task=image-text')
            await settle(page)
          }
          const before = held.length
          await page.evaluate(() => {
            const w = /** @type {any} */ (window)
            w.__factsSeen = new Set()
            const look = () => {
              const f = document.querySelector('[data-releases][data-facts]')?.getAttribute('data-facts')
              if (f) w.__factsSeen.add(f)
            }
            look()
            new MutationObserver(look).observe(document.body, { subtree: true, attributes: true, childList: true, characterData: true })
          })
          /** @param {import('playwright-core').Request} req */
          const ended = (req) =>
            new Promise((done) => {
              const on = (/** @type {import('playwright-core').Request} */ x) => {
                if (x !== req) return
                page.off('requestfinished', on)
                page.off('requestfailed', on)
                done(true)
              }
              page.on('requestfinished', on)
              page.on('requestfailed', on)
              setTimeout(() => done(false), 10000)
            })
          const answered = held.map((r) => ended(r.request()))
          for (const r of held) await (how === 'fails' ? r.abort() : r.continue())
          const finished = (await Promise.all(answered)).every(Boolean)
          await page.waitForTimeout(2500)
          const states = await page.evaluate(() => /** @type {any} */ (window).__factsSeen.size)
          const got = await shown(page)
          await page.close()
          return { how, held: before, finished, states, same: JSON.stringify(got) === JSON.stringify(want), got: { state: got.state, task: setupOf(got.controls, 'task')?.value, total: got.total } }
        }
        const seen = [await race('answers'), await race('fails'), await race('back')]
        return { seen, ready: want.state === 'ready', kind: want.panel?.result?.kind ?? null }
      }
      const table = await races('')
      verdict('race A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (one state, 2.5 s watched)', table.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && table.ready, table.seen)
      const arrows = await races('&view=arrows')
      verdict('race with the arrows drawn: A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (Releases task 8)', arrows.kind === 'arrows' && arrows.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && arrows.ready, { kind: arrows.kind, seen: arrows.seen })
      const perBatch = await races('&metric=tps')
      verdict('race with the list and a chart drawn: A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (Releases task 9)', perBatch.kind === 'per-batch' && perBatch.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && perBatch.ready, { kind: perBatch.kind, seen: perBatch.seen })
    }

    // ---- keyboard -----------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) {
      // The band, then the bar (Metric, the SLO, the view switch, server power, the note), the search, Featured or All (one
      // stop, the chosen one) and "Ranked by". With a search, its clear button after it, and "N more in All" after the
      // switch. On the arrows "Ranked by Total" is words, no stop.
      const head = (/** @type {string} */ view) => ['combobox Task', 'combobox Shape (ISL / OSL)', 'combobox Devices', 'combobox Metric', 'spinbutton SLO', `radio ${view}`, 'button Server power, RNGD: 3 kW', 'button How this is calculated', 'input Search models']
      for (const [hash, view, tail] of /** @type {[string, string, string[]][]} */ ([
        ['#releases', 'Table', ['radio Featured', 'button Ranked by Total']],
        ['#releases?q=-3', 'Table', ['button Clear search', 'radio Featured', 'button 2 more in All', 'button Ranked by Total']],
        ['#releases?show=all&view=arrows', 'Arrows', ['radio All']],
      ])) {
      const page = await open(hash)
      // From the bar's current page tab, just before the band. A region itself is a stop while it overflows: read, not one of the controls listed.
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first().focus()
      /** @type {{ what: string, ring: boolean, region?: boolean }[]} */
      const all = []
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(300)
        all.push(
          await page.evaluate(() => {
            const el = /** @type {HTMLElement} */ (document.activeElement)
            const ringOf = (/** @type {Element | null} */ e) => {
              if (!e) return false
              const c = getComputedStyle(e)
              return (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)')
            }
            const ring = ringOf(el) || ringOf(el.closest('.ui-input-group'))
            const byIds = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent ?? '').join(' ').trim()
            const name = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || byIds || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || ''
            return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.replace(/\s+/g, ' ').trim(), ring, region: el.hasAttribute('data-region') }
          }),
        )
      }
      const stops = all.filter((x) => !x.region)
      const want = [...head(view), ...tail]
      const got = stops.slice(0, want.length)
      // On the arrows nothing in the card follows the switch.
      const ends = view !== 'Arrows' || !stops.slice(want.length).some((x) => /Ranked by/.test(x.what))
      verdict(`keyboard ${hash}: Tab reaches the band's selects, then Metric, the SLO, ${view}, Server power, How this is calculated, Search models, ${tail.join(', ').replace(/(radio|input|button) /g, '')}, in order, each with a ring`, JSON.stringify(got.map((s) => s.what)) === JSON.stringify(want) && got.every((s) => s.ring) && ends, stops)
      await page.close()
      }
      // The per-batch body: after "How this is calculated", the search, the switch, "Ranked by", the list (one stop, the
      // row picked, though its rows overflow), then the chart. In the list Down, Up, Home and End pick, and focus goes
      // with the pick.
      const pb = await open('#releases?metric=tps&show=all', 1440, 720)
      const rows = /** @type {any[]} */ ((await blob(pb)).perBatch.rows)
      await pb.getByRole('button', { name: 'How this is calculated', exact: true }).focus()
      const here = () => pb.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const c = getComputedStyle(el)
          const group = getComputedStyle(el.closest('.ui-input-group') ?? el)
          const ring = [c, group].some((c) => (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)'))
          const what = el.hasAttribute('data-shown-row') ? `row ${el.getAttribute('data-shown-row')}` : el.closest('[data-batch-bars]') && el.tagName.toLowerCase() === 'svg' ? 'chart' : el.getAttribute('data-control') === 'q' ? 'search' : el.getAttribute('data-control') === 'sort' ? 'ranked by' : el.closest('[data-control="show"]') ? `switch ${el.textContent}` : `${el.tagName.toLowerCase()} ${el.textContent?.trim().slice(0, 30)}`
          const box = el.closest('.model-picker')?.getBoundingClientRect()
          const r = el.getBoundingClientRect()
          return { what, ring, pressed: el.getAttribute('aria-pressed'), inView: !box || (r.top - 3 >= box.top - 0.5 && r.bottom + 3 <= box.bottom + 0.5), overflows: !!el.closest('.model-picker') && /** @type {Element} */ (el.closest('.model-picker')).scrollHeight > /** @type {Element} */ (el.closest('.model-picker')).clientHeight }
        })
      /** @type {Awaited<ReturnType<typeof here>>[]} */
      const after = []
      for (let i = 0; i < 5; i++) {
        await pb.keyboard.press('Tab')
        await pb.waitForTimeout(250)
        after.push(await here())
      }
      const wantPb = ['search', 'switch All', 'ranked by', `row ${rows[0].id}`, 'chart']
      verdict('keyboard on the per-batch body, after "How this is calculated": the search, the switch, "Ranked by", the list (one stop though it scrolls), then the chart, each with a ring', JSON.stringify(after.map((x) => x.what)) === JSON.stringify(wantPb) && after.every((x) => x.ring) && after[3]?.overflows === true, after)
      await pb.keyboard.press('Shift+Tab')
      const length = (await at(pb)).length
      /** @type {unknown[]} */
      const moves = []
      let movesOk = true
      const last = rows.length - 1
      for (const [key, i] of /** @type {[string, number][]} */ ([...rows.slice(1).map((_, i) => ['ArrowDown', i + 1]), ['ArrowDown', last], ...rows.slice(1).map((_, i) => ['ArrowUp', last - 1 - i]), ['ArrowUp', 0], ['End', last], ['Home', 0]])) {
        await pb.keyboard.press(key)
        await settle(pb)
        const h = await here()
        const now = await at(pb)
        const ok = h.what === `row ${rows[i].id}` && h.pressed === 'true' && h.inView && h.ring && now.length === length && valueIn(now.hash, 'pick') === rows[i].id && (await pb.locator('[data-batch-bars] h3').textContent()) === rows[i].model
        movesOk &&= ok
        moves.push({ key, ...h, ok })
      }
      verdict('keyboard in the list Down and Up through every row, Home and End pick the row they go to: focus, the chart and the address follow with no Back step, the row in view whole with its focus ring, and the ends hold', movesOk && rows.length > 10, moves)
      await pb.close()
    }

    // ---- each control on each body (Releases task 10, plan §7) ---------------------------------------------------
    // From Explorer, one entry onto a body; then each control the body draws replaces the address with exactly its key
    // and raw value, the body stays, and a reload keeps the controls, the state, the body and its pick; one Back then
    // leaves for Explorer. The table's own run is `address` (from the Releases tab).
    if (parts.includes('bodies')) {
      /** @type {unknown[]} */
      const seen = []
      for (const [hash, body] of /** @type {[string, 'arrows' | 'per-batch'][]} */ ([
        ['#releases?view=arrows', 'arrows'],
        ['#releases?metric=tps', 'per-batch'],
      ])) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        page.on('pageerror', (e) => errors.push(e.message))
        await page.goto(`${app.base}#explorer`)
        await page.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
        await page.evaluate((h) => { location.hash = h }, hash)
        await settle(page)
        const start = await at(page)
        const kept = (/** @type {Record<string, any>} */ b) => JSON.stringify([b.controls, b.state, b.total, b.list, b.body, b.perBatch?.pick ?? null])
        /** @type {{ step: string, added: number, wrote: boolean, body: unknown, reloaded: boolean }[]} */
        const steps = []
        const step = async (/** @type {string} */ name, /** @type {string} */ pair, /** @type {() => Promise<void>} */ act) => {
          const before = await at(page)
          await act()
          await waitPair(page, pair).catch(() => {})
          await settle(page)
          const now = await at(page)
          const b = await blob(page)
          const was = kept(b)
          await page.reload()
          await settle(page)
          const again = await at(page)
          const others = [...new URLSearchParams(before.hash.split('?').slice(1).join('?'))].filter(([k]) => k !== pair.slice(0, pair.indexOf('=')))
          const wrote = holds(now.hash, pair) && others.every(([k, v]) => valueIn(now.hash, k) === v)
          steps.push({ step: name, added: now.length - start.length, wrote, body: b.body, reloaded: again.hash === now.hash && kept(await blob(page)) === was })
        }
        if (body === 'arrows') {
          await step('Featured, already shown', 'show=featured', () => chip(page, 'Featured'))
          await step('All', 'show=all', () => chip(page, 'All'))
          await step('the model search', 'q=-', () => page.locator('[data-control="q"]').fill('-'))
          await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
          await step('SLO', 'slo=15', () => type(page, 'SLO', '15'))
          await step('server power, RNGD', 'kw_rngd=4', () => powerTo(page, 'RNGD', '4'))
          await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
          await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
        } else {
          const row = page.locator('[role="group"][aria-label="Ranked models"] [data-shown-row]').nth(1)
          const id = (await row.getAttribute('data-shown-row')) ?? ''
          await step('a row of the list', `pick=${id}`, () => row.click())
          await step('Ranked by', 'sort=latest', () => rankBy(page, 'Latest release'))
          await step('Featured, already shown', 'show=featured', () => chip(page, 'Featured'))
          await step('All', 'show=all', () => chip(page, 'All'))
          await step('the model search', 'q=-', () => page.locator('[data-control="q"]').fill('-'))
          await step('Metric', 'metric=out', () => choose(page, 'Metric', 'Output TPS per 8-card server'))
          await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
          await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
        }
        await page.goBack()
        await page.waitForTimeout(800)
        const back = await at(page)
        seen.push({ body, ok: steps.length === 8 && steps.every((x) => x.added === 0 && x.wrote && x.body === body && x.reloaded) && back.hash.startsWith('#explorer'), steps: steps.map((x) => `${x.step}: ${x.added === 0 ? 'replace' : `+${x.added}`}, ${x.wrote ? 'its key alone' : 'NOT its key alone'}, body ${x.body}, ${x.reloaded ? 'kept on reload' : 'NOT kept on reload'}`), back: back.hash })
        await page.close()
      }
      verdict(
        'bodies on the arrows and on a per-batch metric, each control the body draws replaces the address (no Back step) with exactly its key and raw value, the body stays, and a reload keeps it; one Back then leaves for Explorer',
        seen.every((x) => /** @type {any} */ (x).ok) && seen.length === 2,
        seen,
      )
    }

    // ---- the method note (feedback round 1 task 5, F13; Codex #11): the shared checks in harness.mjs ------------------
    if (parts.includes('note')) {
      await noteChecks({
        browser,
        base: app.base,
        ready: NEW_READY,
        hash: '#releases',
        // Every row: the main area scrolls at 1440×520.
        scrollHash: '#releases?show=all',
        atEnd: true,
        field: 'SLO',
        lines: async (page) => (await blob(page)).words?.method ?? [],
        verdict,
        errors,
      })
      // Releases task 10 (plan §7): the same checks on the arrows and on a per-batch metric, each under its prefix (the
      // table's keep their names).
      for (const [prefix, hash, field, fieldRole] of /** @type {[string, string, string, 'radio' | undefined][]} */ ([
        ['arrows', '#releases?show=all&view=arrows', 'SLO', undefined],
        // A per-batch metric draws no number field (no SLO, no Server power): the switch's All instead.
        ['per-batch', '#releases?metric=tps&show=all', 'All', 'radio'],
      ])) {
        await noteChecks({ prefix, fieldRole, atEnd: true, browser, base: app.base, ready: NEW_READY, hash, scrollHash: hash, field, lines: async (page) => (await blob(page)).words?.method ?? [], verdict, errors })
      }
    }

    // ---- narrow -------------------------------------------------------------------------------------------------
    // Releases task 7, step B (plan review Codex #1): the table is wider than 375 px and scrolls sideways in the kit
    // table's own box. Something past the window passes only inside such a box ([data-slot="table-container"]) that is
    // itself inside the window, named, and a tab stop while it overflows (RNGD vs GPU's checks read the same box);
    // inside it, each row's last cell is whole once the box is scrolled to its end. Everything else is held to the
    // window as before.
    if (parts.includes('narrow')) {
      /** @type {unknown[]} */
      const seen = []
      const states = [
        ['default', '#releases', null],
        ['a changed server power figure', '#releases?kw_rngd=5', null],
        ['method note open', '#releases', 'note'],
        ['arrows view, the method note open', '#releases?view=arrows', 'note'],
        ['per-batch metric', '#releases?metric=tps', null],
        ['nothing ranked', '#releases?dev=2', null],
        ['featured hides every ranked row', '#releases?task=image-text', null],
        ['Users per rack, every row', '#releases?metric=rack&show=all', null],
        ['a search with "more in All"', '#releases?q=-3', null],
        ['a search that finds nothing', '#releases?show=all&q=no%20such%20model%20in%20a%20long%20text', null],
      ]
      const measure = (/** @type {Page} */ page) =>
        page.evaluate(() => {
          const regions = ['[data-setup]', '[role="toolbar"]', '.method-note', '[data-region="main"] .ui-card h2', '[data-model-search]', '[data-model-picker]', '[data-releases-caption]', '[data-view]']
          const W = window.innerWidth
          const named = (/** @type {Element} */ e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`
          const boxes = [...document.querySelectorAll('[data-view] [data-slot="table-container"]')]
          // Each scroll box: inside the window; while it overflows, a named region and a tab stop; scrolled to its end,
          // each row's last cell whole inside it.
          const box = boxes.map((b) => {
            const h = /** @type {HTMLElement} */ (b)
            const r = h.getBoundingClientRect()
            const overflows = h.scrollWidth > h.clientWidth + 0.5
            const was = h.scrollLeft
            h.scrollLeft = h.scrollWidth
            const end = h.getBoundingClientRect()
            const cut = [...h.querySelectorAll('tr')].map((tr) => tr.lastElementChild).filter((c) => {
              const x = c?.getBoundingClientRect()
              return !x || x.right > end.right + 0.5 || x.left < end.left - 0.5
            }).length
            h.scrollLeft = was
            return { inside: r.left >= -0.5 && r.right <= W + 0.5, overflows, region: h.getAttribute('role') === 'region', name: h.getAttribute('aria-label') ?? '', tab: h.tabIndex === 0, cut }
          })
          const boxOk = box.every((b) => b.inside && (!b.overflows || (b.region && b.name.trim() !== '' && b.tab)) && b.cut === 0)
          const okBoxes = boxes.filter((_, i) => boxOk && box[i]?.inside)
          // Text for assistive technology only sits in a 1 × 1 px box, absolute and clipped (the hidden-text rule, and
          // the kit chart's table of every value when it has too many bars to draw any, Releases task 9): nothing in it
          // is seen, so nothing in it is held to the window.
          const unseen = (/** @type {Element} */ e) => {
            for (let a = /** @type {Element | null} */ (e); a; a = a.parentElement) {
              const st = getComputedStyle(a)
              const b = a.getBoundingClientRect()
              if (st.position === 'absolute' && st.clipPath !== 'none' && b.width <= 1 && b.height <= 1) return true
            }
            return false
          }
          const past = regions.flatMap((sel) => [...document.querySelectorAll(sel)].flatMap((r) => [r, ...r.querySelectorAll('*')]))
            .filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > W + 0.5 && !okBoxes.some((b) => b.contains(e) && b !== e) && !unseen(e))
            .map((e) => `${named(e)} ${Math.round(e.getBoundingClientRect().right)}`)
          return { width: document.documentElement.scrollWidth, past: [...new Set(past)].slice(0, 4), boxes: box, note: document.querySelector('.method-note [aria-expanded]')?.getAttribute('aria-expanded') ?? null, power: !!document.querySelector('[data-control="power"]')?.checkVisibility(), line: document.querySelector('[data-model-count]')?.textContent ?? '' }
        })
      for (const [name, hash, act] of states) {
        const page = await open(/** @type {string} */ (hash), 375, 800)
        if (act === 'note') await openNote(page)
        seen.push({ name, ...(await measure(page)) })
        await page.close()
      }
      for (const [name, how] of [['run files loading', 'hold'], ['a run file failed', 'refuse']]) {
        const page = await browser.newPage({ viewport: { width: 375, height: 800 } })
        await page.route(TEXT_FILE, (r) => (how === 'hold' ? undefined : r.fulfill({ status: 404, body: 'Not found' })))
        await page.goto(`${app.base}#releases`)
        await page.waitForSelector('[data-releases]')
        await page.waitForTimeout(1200)
        seen.push({ name, ...(await measure(page)) })
        await page.close()
      }
      const all = /** @type {any[]} */ (seen)
      const opened = all.filter((s) => s.note === 'true').length === 2 && all.some((s) => s.power === true)
      const searched = all.some((s) => /more in All$/.test(s.line)) && all.some((s) => s.line === 'No row matches')
      const scrolled = all.filter((s) => s.boxes.some((/** @type {any} */ b) => b.overflows)).length
      verdict(
        'narrow at 375 px nothing is wider than the window, and nothing in the lines of the settings, the bar, the head, the select of the list, the caption or the body runs past it outside a table\'s scroll box, which is inside the window, named and a tab stop while it overflows, its last cells whole at its end (12 states: default, a changed server power figure, method note open, arrows, per-batch, both empty lines, every row, a search with "more in All" and one that finds nothing, loading, a failed file)',
        all.every((s) => s.width <= 375 && !s.past.length && s.boxes.every((/** @type {any} */ b) => b.inside && (!b.overflows || (b.region && b.name.trim() !== '' && b.tab)) && b.cut === 0)) && opened && all.length === 12 && searched && scrolled > 0,
        { states: all.length, tablesScrolling: scrolled, seen: all.map((s) => ({ name: s.name, width: s.width, past: s.past, boxes: s.boxes, line: s.line })) },
      )

      // The settings on a phone: a line per group that says what is chosen, "Change" opening a sheet with the same selects;
      // and the list as one select over the chart.
      const page = await open('#releases?metric=tps', 375, 800)
      const read = () => page.evaluate(() => ({
        lines: [...document.querySelectorAll('.setup-band-said')].map((e) => e.textContent), selects: [...document.querySelectorAll('[data-setup] [role="combobox"]')].filter((e) => e.checkVisibility()).length,
        list: document.querySelectorAll('[data-model-picker="list"]').length, pick: document.querySelector('[data-model-picker="select"] [data-control="pick"] .labelled-select-value')?.firstElementChild?.textContent,
        heading: document.querySelector('[data-batch-bars] h3')?.textContent, overflow: document.documentElement.scrollWidth,
      }))
      const before = await read()
      /** @type {Record<string, unknown>} */
      const sheets = {}
      for (const [name, wants, says] of /** @type {[string, string[], string[]][]} */ ([['Change scenario', ['Task', 'Shape'], ['Task', 'Shape (ISL / OSL)']], ['Change compare', ['Devices'], ['Devices']]])) {
        await page.getByRole('button', { name, exact: true }).click()
        const sheet = page.getByRole('dialog')
        await sheet.waitFor({ state: 'visible', timeout: 5000 })
        await page.waitForTimeout(400)
        const labels = await sheet.locator('label').allTextContents()
        const inside = await sheet.evaluate((e) => [...e.querySelectorAll('[role="combobox"]')].filter((c) => { const b = c.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }).length)
        const said = await Promise.all(says.map((n) => sheet.getByRole('combobox', { name: n, exact: true }).count()))
        sheets[name] = { labels, inside, said, ok: JSON.stringify(labels) === JSON.stringify(wants) && inside === says.length && said.every((n) => n === 1) }
        if (name === 'Change compare') {
          await sheet.getByRole('combobox', { name: 'Devices', exact: true }).click()
          await page.getByRole('option', { name: 'RNGD ×4', exact: true }).click()
          await waitPair(page, 'dev=4').catch(() => {})
          await settle(page)
        }
        await page.keyboard.press('Escape')
        await page.waitForTimeout(400)
      }
      const after = await read()
      await page.locator('[data-control="pick"]').click()
      const second = page.getByRole('option').nth(1)
      const option = (await second.textContent()) ?? ''
      await second.click()
      await settle(page)
      const picked = await read()
      const pick = valueIn((await at(page)).hash, 'pick')
      await page.close()
      const said = /^(.+) ×(\d+) \([\d.]+×\)$/.exec(option)
      verdict('narrow at 375 px each group of settings is a line that says what is chosen, with "Change" opening a sheet of its selects, each there and named as on the band, which work; the list is one select over the chart, each option with its device count, and a pick there is written', before.selects === 0 && before.list === 0 && before.overflow <= 375 && JSON.stringify(before.lines) === JSON.stringify(['Text, 1024/1024', 'All device counts']) && Object.values(sheets).every((x) => /** @type {any} */ (x).ok) && after.lines[1] === 'RNGD ×4' && picked.pick === option && !!said && picked.heading === said[1] && pick === `${said[1]}|${said[2]}`, { before, sheets, after: after.lines, picked, option, pick })

      // Codex on layout task 3, #3: the search row's height on the page, by metric and view.
      const p = await open('#releases', 375, 800)
      /** @type {Record<string, number[]>} */
      const heights = { atSlo: [], perBatch: [] }
      const metrics = /** @type {any[]} */ ((await blob(p)).controls.metric.options)
      for (const m of metrics) for (const view of ['table', 'arrows']) {
        await p.evaluate((h) => { location.hash = h }, `#releases?metric=${m.value}&view=${view}`)
        await settle(p)
        const slo = !!(await blob(p)).controls.slo
        heights[slo ? 'atSlo' : 'perBatch']?.push(await p.evaluate(() => Math.round((/** @type {Element} */ (document.querySelector('.model-search-row')).getBoundingClientRect().top + scrollY) * 100) / 100))
      }
      await p.close()
      const one = (/** @type {number[] | undefined} */ xs) => !!xs?.length && new Set(xs).size === 1
      verdict('narrow at 375 px the search row is at one height on the page over the at-SLO metrics and both views, and at one over the per-batch metrics, which have no SLO, view switch or server power above it', one(heights.atSlo) && one(heights.perBatch) && (heights.atSlo?.length ?? 0) + (heights.perBatch?.length ?? 0) === 2 * metrics.length, heights)
    }
    // ---- the model search (layout plan, task 3): the shared checks in search-checks.mjs --------------------------------
    if (parts.includes('search') && set === 'main') {
      await searchChecks({
        browser,
        base: app.base,
        name: 'releases',
        ready: NEW_READY,
        held: TEXT_FILE,
        pick: 's3-releases|4',
        hides: '?task=image-text',
        why: /no featured model has a result on two or more releases/,
        none: '?slo=200',
        views: [
          ['the arrows', (page) => viewTo(page, 'Arrows')],
          ['the list and the chart', (page) => choose(page, 'Metric', 'Output TPS')],
          ['the arrows again', (page) => choose(page, 'Metric', 'TPS per kW at SLO')],
          ['the table again', (page) => viewTo(page, 'Table')],
        ],
        verdict,
        errors,
      })
    }
    if (parts.includes('search') && set === 'six') {
      // A model at two counts is two rows (Codex #16): the search finds both, and the line counts both.
      /** @type {unknown[]} */
      const seen = []
      for (const [hash, line] of [['#releases?show=all&q=two-counts', '2 of 37 rows match'], ['#releases?q=two-counts', '2 of 8 featured match'], ['#releases', '8 of 37 rows']]) {
        const page = await open(hash ?? '')
        const l = await page.evaluate((m) => ({ line: document.querySelector('[data-model-count]')?.textContent ?? '', keys: [...document.querySelectorAll('[data-view] [data-shown-row]')].map((r) => r.getAttribute('data-shown-row') ?? '').filter((k) => k.startsWith(`${m}|`)).sort() }), TWO_COUNTS)
        seen.push({ hash, ...l, ok: l.line === line && JSON.stringify(l.keys) === JSON.stringify([`${TWO_COUNTS}|4`, `${TWO_COUNTS}|8`]) })
        await page.close()
      }
      verdict('search a model at two counts is two rows: the search finds both and the line counts both, under All and Featured (Codex #16)', seen.every((x) => /** @type {any} */ (x).ok), seen)
    }
    // ---- still (layout plan, task 5): nothing moves when a setting changes ------------------------------------------------
    if (parts.includes('still')) {
      const differs = (/** @type {{ x: number, y: number, w: number, h: number }} */ a, /** @type {{ x: number, y: number, w: number, h: number }} */ b) => /** @type {const} */ (['x', 'y', 'w', 'h']).filter((side) => Math.abs(a[side] - b[side]) > 0.01).map((side) => `${side} ${a[side]} → ${b[side]}`)
      const look = async (/** @type {number} */ width, /** @type {number} */ height) => {
        const page = await browser.newPage({ viewport: { width, height } })
        page.on('pageerror', (e) => errors.push(e.message))
        /** @type {import('playwright-core').Route[]} */
        const routes = []
        let holding = true
        await page.route('**/data/runs/*--text--*.json', (route) => (holding ? void routes.push(route) : route.continue()))
        await page.goto(`${app.base}#releases`)
        await page.waitForSelector('[data-releases]')
        await page.waitForTimeout(600)
        /** @type {Record<string, Record<string, { x: number, y: number, w: number, h: number }>>} */
        const firsts = {}
        /** @type {{ state: string, moved: string[], missing: string[], result: string }[]} */
        const bad = []
        /** @type {Record<string, number>} */
        const results = {}
        const kept = new Set()
        const drawn = new Set()
        let states = 0
        let rows = 0
        let lined = 0
        let room = Infinity
        let foot = 0
        const hold = async (/** @type {string} */ state) => {
          const p = await page.evaluate(places)
          states++
          results[p.result] = (results[p.result] ?? 0) + 1
          for (const k of p.kept) kept.add(k)
          if (p.oneRow) rows++
          if (p.batchLine) lined++
          foot = Math.max(foot, p.foot)
          room = Math.min(room, p.room)
          const first = (firsts[p.task] ??= {})
          const moved = Object.entries(p.boxes).flatMap(([k, b]) => {
            drawn.add(k)
            return differs((first[k] ??= b), b).map((d) => `${k} ${d}`)
          })
          if (moved.length || p.missing.length || p.scrolled || p.result === 'nothing found') bad.push({ state, moved, missing: p.missing, result: p.result })
        }
        const to = async (/** @type {string} */ query) => {
          await page.evaluate((h) => { location.replace(h) }, `#releases?${query}`)
          await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
          await page.waitForTimeout(60)
          await hold(query)
        }
        await hold('the runs loading, a table')
        for (const [state, query] of [['the arrows', 'view=arrows'], ['a chart', 'metric=tps']]) {
          await page.evaluate((h) => { location.replace(h) }, `#releases?${query}`)
          await page.waitForTimeout(150)
          await hold(`the runs loading, ${state}`)
        }
        holding = false
        for (const route of routes) await route.continue()
        await to('metric=tpkw')
        const c = (await blob(page)).controls
        for (const { value: task } of setupOf(c, 'task').options) {
          await to(`task=${task}`)
          const own = (await blob(page)).controls
          const [shapes, devs, metrics] = [setupOf(own, 'scen').options, setupOf(own, 'dev').options, own.metric.options]
          for (const { value: metric } of metrics) for (const { value: dev } of devs) for (const view of ['table', 'arrows']) if (view === 'table' || !own.view || ['tpkw', 'rack', 'users'].includes(metric)) await to(`task=${task}&metric=${metric}&dev=${dev}&view=${view}`)
          for (const { value: scen } of shapes) for (const metric of [metrics[0].value, metrics.at(-1).value]) await to(`task=${task}&metric=${metric}&scen=${encodeURIComponent(scen)}`)
          for (const { value: sort } of own.sort?.options ?? []) for (const metric of [metrics[0].value, metrics.at(-1).value]) await to(`task=${task}&metric=${metric}&sort=${sort}&show=all`)
        }
        for (const typed of TYPED) await to(typed)
        for (const metric of ['tpkw', 'tps']) for (const q of ['-3', 'llama', 'two-counts', 'none such']) for (const show of ['featured', 'all']) await to(`metric=${metric}&show=${show}&q=${encodeURIComponent(q)}`)
        await to('slo=200')
        await to('slo=1000')
        // Every row picked, on a metric whose labels are long and on the first: the notes under the chart come and go, a chart
        // has one series or six, and it keeps its height.
        for (const from of ['metric=ttft&show=all', 'metric=tps&show=all']) {
          await to(from)
          for (const { id } of (await blob(page)).perBatch.rows) await to(`${from}&pick=${encodeURIComponent(id)}`)
        }
        await page.close()
        // The tasks against the first: Shape is as wide as the open task's longest one, and Compare's select starts after it.
        const names = Object.keys(firsts)
        const base = firsts[names[0] ?? ''] ?? {}
        /** @type {string[]} */
        const apart = []
        const tasks = names.map((task) => {
          const own = firsts[task] ?? {}
          const step = (own['scen']?.w ?? NaN) - (base['scen']?.w ?? NaN)
          for (const k of Object.keys(own).filter((x) => base[x])) {
            const was = /** @type {{ x: number, y: number, w: number, h: number }} */ (base[k])
            const may = { ...was, x: was.x + (k === 'dev' ? step : 0), w: was.w + (k === 'scen' ? step : 0) }
            apart.push(...differs(may, /** @type {any} */ (own[k])).map((d) => `${task}: ${k} ${d}`))
          }
          return { task, shape: own['scen']?.w, dev: own['dev']?.x, cardTop: own['card']?.y }
        })
        return { tasks, apart, states, rows, room, foot, lined, results, kept: [...kept], drawn: [...drawn], bad: bad.slice(0, 8), more: Math.max(0, bad.length - 8) }
      }
      const sizes = /** @type {[number, number][]} */ ([[1440, 900], [1280, 720]])
      const seen = await Promise.all(sizes.map(([w, h]) => look(w, h)))
      seen.forEach((x, i) => {
        const at_ = `${sizes[i]?.[0]}×${sizes[i]?.[1]}`
        const every = ['task', 'scen', 'dev', 'metric', 'slo', 'view', 'power', 'note', 'bar', 'search', 'count', 'field', 'switch', 'ranked by', 'ranked by menu', 'card', 'table top', 'list', 'chart', 'chart plot', 'footer'].filter((k) => !x.drawn.includes(k))
        const met = ['table', 'arrows', 'chart', 'empty', 'none', 'loading'].filter((k) => !x.results[k])
        const rooms = ['slo', 'view', 'power', ...(set === 'main' ? ['search'] : [])].filter((k) => !x.kept.includes(k))
        verdict(`still at ${at_} every setting of the band and the bar, the note, the search row, the line of the ranking, the top of the table and the arrows, the list, the chart and its footer keep their boxes to 0 px over every metric, view, Devices option, shape and ranking of each task, a typed server power figure, a search, every row picked, and the runs arriving; one not used is not drawn, and its place is what is measured`, x.bad.length === 0 && !every.length && !met.length && !rooms.length && x.states > 60, { ...x, neverDrawn: every, neverMet: met, neverKept: rooms })
        verdict(`still at ${at_} from one task to another only Shape's width differs, and where Devices starts by as much; every other place and size is the same to 0 px`, x.tasks.length >= (set === 'main' ? 2 : 1) && x.apart.length === 0, { tasks: x.tasks, apart: x.apart })
        verdict(`still at ${at_} the bar is one row in every state, and nothing on it or on the band runs past the page`, x.rows === x.states && x.room >= 24, { states: x.states, rows: x.rows, room: x.room })
      })
    }
    if (parts.includes('still') && set === 'main') {
      // Between the narrow page and 1280 the bar can take more rows: at each width it has one height, whatever the metric
      // brings on it and whatever figure is typed, so the result under it doesn't move.
      const look = async (/** @type {number} */ width) => {
        const page = await open('#releases', width, 720)
        /** @type {Record<string, { x: number, y: number, w: number, h: number }>} */
        const first = {}
        /** @type {{ state: string, moved: string[], missing: string[] }[]} */
        const bad = []
        const bars = new Set()
        const powers = new Set()
        /** @type {string[]} */
        const short = []
        let states = 0
        let lined = 0
        const to = async (/** @type {string} */ query, own = true) => {
          await page.evaluate((h) => { location.replace(h) }, `#releases?${query}`)
          await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
          await page.waitForTimeout(60)
          const p = await page.evaluate(places)
          states++
          bars.add(p.boxes['bar']?.h)
          powers.add(p.boxes['power']?.w)
          if (p.batchLine) lined++
          const moved = own ? Object.entries(p.boxes).flatMap(([k, b]) => {
            const was = (first[k] ??= b)
            return /** @type {const} */ (['x', 'y', 'w', 'h']).filter((side) => Math.abs(was[side] - b[side]) > 0.01).map((side) => `${k} ${side} ${was[side]} → ${b[side]}`)
          }) : []
          if (moved.length || p.missing.length || p.scrolled) bad.push({ state: query, moved, missing: p.missing })
        }
        await to('metric=tpkw')
        const c = (await blob(page)).controls
        for (const { value: metric } of c.metric.options) for (const { value: dev } of setupOf(c, 'dev').options) await to(`metric=${metric}&dev=${dev}`)
        await to('view=arrows')
        for (const typed of TYPED) {
          await to(typed)
          if (await page.locator('.power-control-face').evaluate((e) => e.scrollWidth > e.clientWidth)) short.push(typed)
        }
        // Another task's band can be wider, so of these only the bar is compared.
        await to('task=image-text', false)
        await to('task=image-text&metric=tps', false)
        await page.close()
        return { width, bars: [...bars], powers: [...powers], short, states, lined, bad: bad.slice(0, 3), more: Math.max(0, bad.length - 3) }
      }
      // 1265: a window of 1280 whose scroll bar takes 15 px.
      const widths = [960, 1000, 1040, 1080, 1120, 1160, 1200, 1240, 1265, 1280]
      /** @type {Awaited<ReturnType<typeof look>>[]} */
      const seen = []
      for (let i = 0; i < widths.length; i += 3) seen.push(...(await Promise.all(widths.slice(i, i + 3).map(look))))
      verdict('still at ten widths from 960 to 1280 the bar has one height, one row at 1280, and all on it and under it one place, over every metric, Devices option, both views and typed server power figure, a typed figure said whole; a line of the batches a chart can\'t label takes the footer\'s kept room; the bar is the same on Image + text', seen.length === widths.length && seen.every((x) => x.states > 20 && x.bars.length === 1 && x.powers.length === 1 && !x.bad.length && (x.width < 1280 || x.bars[0] === 36) && x.short.every((q) => q === TYPED.at(-1))) && seen.some((x) => x.lined > 0), seen)
    }

    // ---- empty (Codex on layout task 3, #5 and #6) ----------------------------------------------------------------------
    if (parts.includes('empty')) {
      const page = await open('#releases')
      const top = (await page.evaluate(places)).boxes
      await page.close()
      /** @param {string} hash */
      const read = async (hash) => {
        const p = await open(hash)
        const saw = await p.evaluate(() => ({
          line: document.querySelector('[data-releases-empty]')?.textContent?.replace(/\u202f/g, ' ') ?? null,
          search: document.querySelectorAll('[data-control="q"], [data-control="show"], [data-control="sort"], [data-model-count]').length,
          kept: document.querySelectorAll('[data-not-drawn="q show"]').length,
        }))
        const b = (await p.evaluate(places)).boxes
        const c = (await blob(p)).controls
        await p.close()
        return { hash, ...saw, same: ['search', 'count', 'ranked by', 'table top'].every((k) => JSON.stringify(b[k]) === JSON.stringify(top[k])), shape: setupOf(c, 'scen').value, metric: c.metric.value }
      }
      const eight = await read('#releases?dev=8')
      const fast = await read('#releases?slo=1000')
      const strict = await read('#releases?slo=200')
      // Whether each line is true is worked out from the site's own files: per model and count, the releases measured here,
      // and those with a batch at the speed asked (each user's tok/s is the output throughput over the users at once, as the page reads it).
      const index = await (await fetch(`${app.base}data/index.json`)).json()
      const { family } = await app.load('/src/domain/platforms.ts')
      const list = new Set((await (await fetch(`${app.base}featured.json`)).json()).default)
      /** @type {Map<string, { model: string, n: number, all: Set<string>, at200: Set<string>, at1000: Set<string> }>} */
      const rows = new Map()
      for (const r of index.runs.filter((/** @type {any} */ r) => r.kind === 'baseline' && r.task === 'text' && family(r.hw) === 'rngd' && r.shapes.includes(eight.shape))) {
        const file = await (await fetch(`${app.base}data/runs/${r.id}.json`)).json()
        const col = (/** @type {string} */ name) => file.cols.indexOf(name)
        const points = /** @type {any[][]} */ (file.rows).filter((p) => `${p[col('Input Tokens')]}/${p[col('Output Tokens')]}` === eight.shape && p[col('ok')]).map((p) => p[col('Output Throughput(tok/s)')] / p[col('Concurrent')])
        const key = `${r.model}|${r.n}`
        const row = rows.get(key) ?? { model: r.model, n: r.n, all: new Set(), at200: new Set(), at1000: new Set() }
        rows.set(key, row)
        if (points.length) row.all.add(r.ver)
        if (points.some((perUser) => perUser >= 200)) row.at200.add(r.ver)
        if (points.some((perUser) => perUser >= 1000)) row.at1000.add(r.ver)
      }
      const some = [...rows.values()]
      const facts = {
        rows: some.length, 'at ×8': some.filter((x) => x.n === 8).length, 'at ×8, on two releases': some.filter((x) => x.n === 8 && x.all.size > 1).length,
        'on two releases': some.filter((x) => x.all.size > 1).length, 'featured, on two releases': some.filter((x) => list.has(x.model) && x.all.size > 1).length,
        'featured, on two at 200': some.filter((x) => list.has(x.model) && x.at200.size > 1).length, 'any, on two at 1000': some.filter((x) => x.at1000.size > 1).length,
      }
      const saw = { eight, fast, strict, facts }
      // A rack that holds no whole server: every value is zero, and the models have nothing to do with it.
      const rack = [await read('#releases?metric=rack&rack=2'), await read('#releases?metric=rack&rack=2&view=arrows'), await read('#releases?metric=rack&rack=4&kw_rngd=4.5')].map((x) => x.line)
      verdict('empty a rack too small for one RNGD server: the line says that none fits, with both figures', JSON.stringify(rack) === JSON.stringify(['No RNGD server fits in the rack: an 8-card server draws 3 kW and the rack has 2 kW.', 'No RNGD server fits in the rack: an 8-card server draws 3 kW and the rack has 2 kW.', 'No RNGD server fits in the rack: an 8-card server draws 4.5 kW and the rack has 4 kW.']), rack)
      verdict('empty with nothing ranked (#releases?dev=8, an SLO no run meets) the search, the switch, the count and "Ranked by" are not drawn, and their place is kept: what is under them starts where it does with a ranking', [eight, fast].every((x) => x.search === 0 && x.kept === 1 && x.same), saw)
      verdict('empty the line says what is missing and is true: at ×8 no model is on two releases; at an SLO of 200 featured models are on two releases, and none has a result on two at that speed, so the line says "result", never "measured"', eight.line === 'With these settings, no RNGD model has a result on two or more releases at ×8 and 20 tok/s per user.' && fast.line === 'With these settings, no RNGD model has a result on two or more releases with the same device count at 1000 tok/s per user.' && strict.line === 'With these settings, no featured model has a result on two or more releases with the same device count at 200 tok/s per user.' && facts.rows > 0 && facts['at ×8, on two releases'] === 0 && facts['featured, on two releases'] > 0 && facts['featured, on two at 200'] === 0 && facts['any, on two at 1000'] === 0, saw)
    }

    // ---- the six set's identity and witnesses (Releases task 7, step B; plan review Codex #8) ------------------------
    if (parts.includes('identity')) {
      // What the site serves, by its own index (site-sets.mjs): the six set's models only, and its sentinel.
      const got = await (async () => {
        try {
          const r = await fetch(`${app.base}data/index.json`)
          const runs = (await r.json()).runs ?? []
          let which = null
          try {
            which = setOfIndex(runs)
          } catch (e) {
            which = `refused: ${/** @type {Error} */ (e).message}`
          }
          return { runs: runs.length, set: which, sentinel: sentinelHolds(runs) }
        } catch (e) {
          return { runs: 0, set: null, sentinel: false, error: String(e) }
        }
      })()
      verdict('identity the site served holds the six set and its sentinel', got.set === 'six' && got.sentinel, { base: app.base, ...got })
    }
    if (parts.includes('witness')) {
      const links = readReleasesLinks().filter((l) => l.set === set)
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      const found = { twoCounts: /** @type {string[]} */ ([]), sixReleases: /** @type {string[]} */ ([]), sixSeries: /** @type {string[]} */ ([]) }
      for (const link of links) {
        await page.goto('about:blank')
        await page.goto(app.base + link.new)
        await settle(page)
        const b = await blob(page)
        const rows = /** @type {{ model: string, n: number }[]} */ (b.rows ?? [])
        if (b.body === 'table' && rows.some((r) => rows.some((o) => o.model === r.model && o.n !== r.n))) found.twoCounts.push(link.name)
        if (b.body === 'table' && (b.heads ?? []).length === 6) found.sixReleases.push(link.name)
        if (b.body === 'per-batch' && (b.perBatch?.series ?? []).length === 6) found.sixSeries.push(link.name)
      }
      await page.close()
      const counts = { twoCounts: found.twoCounts.length, sixReleases: found.sixReleases.length, sixSeries: found.sixSeries.length }
      verdict(
        `witness the six set's links reach its own cases at least as often as when the pass was written: a model at two counts (${SIX_WITNESSES.twoCounts}), six releases (${SIX_WITNESSES.sixReleases}), six series (${SIX_WITNESSES.sixSeries})`,
        links.length === RELEASES_LINK_COUNT.six && counts.twoCounts >= SIX_WITNESSES.twoCounts && counts.sixReleases >= SIX_WITNESSES.sixReleases && counts.sixSeries >= SIX_WITNESSES.sixSeries,
        { links: links.length, counts, found },
      )
    }

    // ---- table (Releases task 7, step C) ---------------------------------------------------------------------------
    if (parts.includes('table')) {
      // The helpers the in-page reads use (measure-lib.mjs), installed beside them.
      const LIB = `window.__lib = (() => { ${[transparentColour, shadowStrokes, dividerOf].map((f) => f.toString()).join('\n')}; return { transparentColour, shadowStrokes, dividerOf } })()`
      /** The table as drawn, against the blob's grid; its lines, colours, fills and type. @param {Page} page @param {'dark' | 'light'} theme */
      const readTable = async (page, theme = 'dark') => {
        await page.evaluate(LIB)
        await page.evaluate(PAINT)
        await page.evaluate((x) => { document.documentElement.dataset['theme'] = x }, theme)
        await page.waitForTimeout(theme === 'light' ? 300 : 0)
        return page.evaluate((tokens) => {
          const lib = /** @type {any} */ (window).__lib
          const b = JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}')
          // An element's words: its text nodes, a space between each (a head's lines are spans of their own).
          const t = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return ''
            const words = []
            const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
            for (let n = walk.nextNode(); n; n = walk.nextNode()) words.push(n.textContent ?? '')
            return words.join(' ').replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim()
          }
          // What is seen of an element (its words less the hidden ones) and what is said (the hidden words).
          const without = (/** @type {Element | null | undefined} */ e, /** @type {string} */ sel) => {
            if (!e) return ''
            const c = /** @type {Element} */ (e.cloneNode(true))
            c.querySelectorAll(sel).forEach((x) => x.remove())
            return t(c)
          }
          // The count under the model's name is drawn on a phone alone (change-grid-checks.mjs holds it there).
          const seen = (/** @type {Element | null | undefined} */ e) => without(e, '.hidden-text, .change-grid-under')
          const said = (/** @type {Element | null | undefined} */ e) => [...(e?.querySelectorAll(':scope .hidden-text') ?? [])].map((x) => t(x)).join(' ')
          const probe = (/** @type {string} */ css) => {
            const e = document.createElement('span')
            e.style.cssText = css
            document.querySelector('[data-view]')?.appendChild(e)
            const c = getComputedStyle(e)
            const out = { color: c.color, font: `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.fontFamily}` }
            e.remove()
            return out
          }
          const fg = probe('color: var(--ui-color-foreground)').color
          const muted = probe('color: var(--ui-color-foreground-muted)').color
          const subtle = probe('color: var(--ui-color-foreground-subtle)').color
          const meta = probe('font: var(--ui-text-meta)').font
          const markUp = probe(`color: var(${tokens.up})`).color
          const markDown = probe(`color: var(${tokens.down})`).color
          const pc = { fg, muted, up: markUp, down: markDown }
          const markPaint = /** @type {any} */ (window).__markPaint
          // What was met and what is off: past the band (steps and Total, counts), inside it (and zero counts).
          const paint = { up: 0, down: 0, inside: 0, countGlyphs: 0, zeros: 0, past: /** @type {string[]} */ ([]), insideOff: /** @type {string[]} */ ([]) }
          // The kit's brand and danger colours (its tokens, read where they are defined), never drawn in this panel.
          const rootStyle = getComputedStyle(document.documentElement)
          const forbidden = ['--ui-color-brand', '--ui-color-brand-hover', '--ui-color-brand-active', '--ui-color-chart-brand', '--ui-color-chart-brand-second', '--ui-color-danger', '--ui-color-danger-hover', '--ui-color-danger-mark', '--ui-color-danger-subtle', '--ui-color-danger-subtle-foreground']
            .filter((v) => rootStyle.getPropertyValue(v).trim() !== '')
            .map((v) => probe(`color: var(${v})`).color)
            .filter((c) => c !== fg && c !== muted && c !== subtle && c !== markDown)
          // A colour with a hue of its own (a grey has none), and a red.
          const rgb = (/** @type {string} */ c) => {
            const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c)
            return m && !lib.transparentColour(c) ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
          }
          const hued = (/** @type {string} */ c) => {
            const x = rgb(c)
            return !!x && Math.max(...x) - Math.min(...x) > 40
          }
          const reddish = (/** @type {string} */ c) => {
            const [red = 0, green = 0, blue = 0] = rgb(c) ?? []
            return forbidden.includes(c) || (red > 120 && red - Math.max(green, blue) > 60)
          }
          const table = document.querySelector('[data-view] [data-releases-result="table"] table')
          const bad = /** @type {string[]} */ ([])
          const kind = document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null
          // `none`: the blob's grid shows no row, so the empty line is the right body (tooling 3, Codex #13 of slice 6).
          const none = (b.state === 'ready' || b.state === 'no-results') && (b.rows ?? []).length === 0
          if (!table) return { drawn: false, kind, none, gridRows: (b.rows ?? []).length, bad: ['no table drawn'], rows: 0, marks: 0, colours: [], fills: [], red: [], hues: [], type: null, sorted: [], glyphs: [], counts: [], paint, label: null, body: b.body }
          // ---- as drawn against the grid ----
          const heads = [...table.querySelectorAll('thead th')]
          const relHeads = heads.filter((h) => h.hasAttribute('data-release'))
          if (JSON.stringify(relHeads.map((h) => h.getAttribute('data-release'))) !== JSON.stringify(b.heads.map((/** @type {any} */ h) => h.version))) bad.push('heads: not the blob\'s releases')
          b.heads.forEach((/** @type {any} */ h, /** @type {number} */ i) => {
            const d = relHeads[i]
            const want = `${h.short} ${h.when}`
            if (seen(d) !== want || said(d) !== h.version) bad.push(`head ${h.version}: "${seen(d)}" said "${said(d)}"`)
          })
          if (t(heads[0]) !== 'Model' || t(heads[1]) !== 'RNGD' || t(heads.at(-1)) !== `Total ${b.span}`) bad.push(`heads: ${heads.map((h) => t(h)).join(' | ')}`)
          // The flags the releases turned on: one line before the table, none where there are none, and none in a head.
          const flags = document.querySelector('[data-view] [data-flags]')
          const wantFlags = b.flags.length ? `Flags turned on: ${b.flags.map((/** @type {any} */ f) => `${f.flag} in ${f.releases}`).join(', ')}` : ''
          if (t(flags).replace(/ ,/g, ',') !== wantFlags || (flags && !(flags.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING))) bad.push(`flags: "${t(flags)}", want "${wantFlags}"`)
          const body = [...table.querySelectorAll('tbody tr')]
          const countsRow = body[0]
          if (!countsRow?.hasAttribute('data-counts-row')) bad.push('the counts row is not the first body row')
          // Its label is said and not seen.
          const labelTh = countsRow?.querySelector('th')
          const label = { seen: seen(labelTh), said: said(labelTh) }
          // The key under the table and in the method note (Releases task 10; the designer's rule, 21 Dec): each ▲ and ▼
          // drawn as a triangle in its colour, none left bare, and the words around them in their line's own colour.
          const keyOf = (/** @type {Element[]} */ lines) => ({
            glyphs: lines.flatMap((l) => [...l.querySelectorAll('.change-mark-glyph')].map((g) => `${g.textContent} ${getComputedStyle(g).backgroundColor}`)),
            bare: lines.reduce((n, l) => {
              const c = /** @type {Element} */ (l.cloneNode(true))
              c.querySelectorAll('.change-mark-glyph').forEach((g) => g.remove())
              return n + ((c.textContent ?? '').match(/[▲▼]/g) ?? []).length
            }, 0),
            words: [...new Set(lines.map((l) => getComputedStyle(l).color))],
          })
          const key = {
            caption: keyOf([...document.querySelectorAll('[data-releases-caption] p')].filter((p) => /[▲▼]/.test(p.textContent ?? ''))),
            note: keyOf([...document.querySelectorAll('[data-region="main"] [data-slot="card"] .method-note-body > *')].filter((p) => /[▲▼]/.test(p.textContent ?? ''))),
          }
          const countCells = [...(countsRow?.querySelectorAll('[data-counts]') ?? [])]
          b.counts.forEach((/** @type {any} */ c, /** @type {number} */ i) => {
            const d = countCells[i]
            const want = i === 0 ? '' : c.compared ? `▲ ${c.up} ▼ ${c.down}` : '—'
            const bubble = d?.querySelector('[role="tooltip"]')
            // The tooltip's words, and that the count is named by them.
            if (t(bubble) !== c.tip || (c.tip && d?.querySelector('[role="img"]')?.getAttribute('aria-label') !== `${b.heads[i].short}. ${c.tip}`)) bad.push(`counts ${c.version}: tooltip "${t(bubble)}", want "${c.tip}"`)
            if (without(d, '.hidden-text, [role="tooltip"]') !== want || d?.getAttribute('data-counts') !== (c.compared ? `${c.up} ${c.down}` : '')) bad.push(`counts ${c.version}: "${seen(d)}"`)
          })
          const rows = body.slice(1)
          if (rows.length !== b.rows.length) bad.push(`rows: ${rows.length} drawn, ${b.rows.length} in the blob`)
          let marks = 0
          let firsts = 0
          let ownSpans = 0
          const colours = /** @type {string[]} */ ([])
          b.rows.forEach((/** @type {any} */ r, /** @type {number} */ i) => {
            const tr = rows[i]
            const th = tr?.querySelector('th[scope="row"]')
            if (tr?.getAttribute('data-row') !== r.key || th?.getAttribute('data-shown-row') !== r.key || seen(th) !== r.model || said(th) !== r.said) bad.push(`row ${i}: ${tr?.getAttribute('data-row')} "${seen(th)}" said "${said(th)}"`)
            const tds = [...(tr?.querySelectorAll('td') ?? [])]
            const count = `×${r.n}${r.layout ? ` ${r.layout}` : ''}`
            if (t(tds[0]) !== count || t(th?.querySelector('.change-grid-under')) !== count) bad.push(`${r.key}: count "${t(tds[0])}", under the name "${t(th?.querySelector('.change-grid-under'))}"`)
            for (const h of b.heads) {
              const cell = r.cells.find((/** @type {any} */ c) => c.version === h.version)
              const d = tr?.querySelector(`td[data-release="${CSS.escape(h.version)}"]`)
              if (!d) {
                bad.push(`${r.key} ${h.version}: no cell`)
                continue
              }
              if (!cell) {
                if (t(d) !== '—') bad.push(`${r.key} ${h.version}: "${t(d)}" where the row lacks the release`)
                if (getComputedStyle(d).color !== subtle) colours.push(`${r.key} ${h.version} dash ${getComputedStyle(d).color}`)
                continue
              }
              const value = d.querySelector(cell.step ? '.change-grid-value' : '.change-grid-first')
              const mark = d.querySelector('.change-mark')
              const wantSeen = cell.step ? `${cell.step.glyph ? `${cell.step.glyph} ` : ''}${cell.step.text} ${cell.text}` : cell.text
              if (seen(d) !== wantSeen.replace(/[\u00A0\u202F]/g, ' ')) bad.push(`${r.key} ${h.version}: "${seen(d)}", want "${wantSeen}"`)
              if (cell.step && (mark?.getAttribute('data-change') !== cell.step.change || said(mark) !== cell.step.said)) bad.push(`${r.key} ${h.version}: mark ${mark?.getAttribute('data-change')} said "${said(mark)}"`)
              if (!cell.step) {
                firsts++
                if (mark || !/, first release with a result$/.test(said(d))) bad.push(`${r.key} ${h.version}: a mark on the first release, or said "${said(d)}"`)
              }
              const valueColour = value ? getComputedStyle(value).color : null
              if (valueColour !== muted) colours.push(`${r.key} ${h.version} value ${valueColour}`)
              if (mark) {
                marks++
                const off = markPaint(mark, cell.step.change, pc, true)
                if (cell.step.change === 'inside') paint.inside++
                else paint[/** @type {'up' | 'down'} */ (cell.step.change)]++
                if (off) (cell.step.change === 'inside' ? paint.insideOff : paint.past).push(`${r.key} ${h.version} step ${off}`)
              }
            }
            const total = tds.at(-1)
            const tm = total?.querySelector('.change-mark')
            // Its own range where it isn't the head's, and none where it is.
            const wantTotal = `${r.total.glyph ? `${r.total.glyph} ` : ''}${r.total.text}${r.total.span === b.span ? '' : ` ${r.total.span}`}`
            if (r.total.span !== b.span) ownSpans++
            if (seen(total) !== wantTotal || tm?.getAttribute('data-change') !== r.total.change || said(tm) !== r.total.said) bad.push(`${r.key} Total: "${seen(total)}", want "${wantTotal}"`)
            if (tm) {
              marks++
              const off = markPaint(tm, r.total.change, pc, false)
              if (r.total.change === 'inside') paint.inside++
              else paint[/** @type {'up' | 'down'} */ (r.total.change)]++
              if (off) (r.total.change === 'inside' ? paint.insideOff : paint.past).push(`${r.key} Total ${off}`)
            }
            const span = total?.querySelector('.change-grid-sub')
            if (span && getComputedStyle(span).color !== muted) colours.push(`${r.key} span ${getComputedStyle(span).color}`)
          })
          // Counts: triangle and number in the colour of better or worse; a zero muted, its triangle too.
          countCells.forEach((d) => {
            for (const x of d.querySelectorAll('.change-grid-counts > span')) {
              const n = Number(/\d+/.exec(t(x))?.[0] ?? NaN)
              const g = x.querySelector('.change-mark-glyph')
              const want = n === 0 ? muted : g?.textContent === '▲' ? markUp : g?.textContent === '▼' ? markDown : 'none'
              const got = [getComputedStyle(x).color, g ? getComputedStyle(g).backgroundColor : 'no triangle']
              if (n === 0) paint.zeros++
              else paint.countGlyphs++
              if (got.some((c) => c !== want)) (n === 0 ? paint.insideOff : paint.past).push(`counts ${d.getAttribute('data-counts')} "${t(x)}": ${got.join(' ')}`)
            }
          })
          // Every dividing line in the result: the kit table's own row and head rules, and a line on a fixed column's edge
          // while releases are hidden under it.
          const panel = document.querySelector('[data-view]')
          const lines = [...(panel?.querySelectorAll('*') ?? [])].flatMap((e) => {
            const cs = getComputedStyle(e)
            const r = e.getBoundingClientRect()
            const found = lib.dividerOf({ width: r.width, height: r.height, background: cs.backgroundColor, boxShadow: cs.boxShadow, borders: ['top', 'right', 'bottom', 'left'].map((side) => ({ side, width: parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0, style: cs.getPropertyValue(`border-${side}-style`), color: cs.getPropertyValue(`border-${side}-color`) })) })
            return found.map((/** @type {any} */ d) => ({ e, d }))
          })
          const kitRule = (/** @type {{ e: Element, d: any }} */ x) => x.d.kind === 'rule' && x.d.sides === 'bottom' && x.e.matches('.ui-table-row, .ui-table-head')
          const hiddenAt = table.closest('.change-grid-box')
          const edge = (/** @type {{ e: Element, d: any }} */ x) =>
            x.d.kind === 'shadow' &&
            ((x.d.sides === 'right' && !!hiddenAt?.hasAttribute('data-earlier') && x.e.matches('.change-grid-count, .change-grid-model')) || (x.d.sides === 'left' && !!hiddenAt?.hasAttribute('data-later') && x.e.matches('.change-grid-total')))
          const other = lines.filter((x) => !kitRule(x) && !edge(x)).map((x) => `${x.e.tagName.toLowerCase()}.${[...x.e.classList].join('.')} ${x.d.kind} ${x.d.sides}`)
          // Fills: the fixed columns are the card's own surface, so nothing shows through them and nothing is seen of them;
          // no other cell or row has one.
          const surface = getComputedStyle(/** @type {Element} */ (document.querySelector('[data-region="main"] [data-slot="card"]'))).backgroundColor
          const fixed = [...table.querySelectorAll('.change-grid-model, .change-grid-count, .change-grid-total')]
          const fills = [...table.querySelectorAll('th, td, tr')].filter((e) => (fixed.includes(e) ? getComputedStyle(e).backgroundColor !== surface : !lib.transparentColour(getComputedStyle(e).backgroundColor))).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${getComputedStyle(e).backgroundColor}`)
          const card = document.querySelector('[data-region="main"] [data-slot="card"]')
          const paints = (/** @type {Element} */ e) => {
            const cs = getComputedStyle(e)
            const edges = ['top', 'right', 'bottom', 'left'].filter((side) => parseFloat(cs.getPropertyValue(`border-${side}-width`)) > 0).map((side) => cs.getPropertyValue(`border-${side}-color`))
            return [cs.color, cs.backgroundColor, ...edges, ...lib.shadowStrokes(cs.boxShadow).map((/** @type {any} */ k) => k.color)]
          }
          const named = (/** @type {Element} */ e, /** @type {string} */ c) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`
          // Worse's orange may be on a worse mark and nowhere else; in the result nothing else has a hue but better's green.
          const red = [...(card?.querySelectorAll('*') ?? [])].flatMap((e) => paints(e).filter((c) => !(c === markDown && e.closest('.change-down'))).filter(reddish).map((c) => named(e, c)))
          const hues = [...(panel?.querySelectorAll('*') ?? [])].flatMap((e) => paints(e).filter((c) => hued(c) && !(c === markDown && e.closest('.change-down')) && !(c === markUp && e.closest('.change-up'))).map((c) => named(e, c)))
          // Type: the Model column, Total, the steps and the counts.
          const font = (/** @type {Element | null} */ e) => {
            if (!e) return null
            const c = getComputedStyle(e)
            return { size: c.fontSize, lineHeight: c.lineHeight, weight: c.fontWeight, family: c.fontFamily.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? '', full: `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.fontFamily}` }
          }
          const root = getComputedStyle(document.documentElement)
          const firstFamily = (/** @type {string} */ v) => v.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
          const type = {
            sans: firstFamily(root.getPropertyValue('--ui-font-sans')),
            mono: firstFamily(root.getPropertyValue('--ui-font-mono')),
            meta,
            model: font(table.querySelector('tbody tr[data-row] th')),
            total: font(table.querySelector('tbody tr[data-row] [data-total] .change-mark')),
            step: font(table.querySelector('[data-step] .change-mark')),
            value: font(table.querySelector('.change-grid-value')),
            first: font(table.querySelector('.change-grid-first')),
            counts: font(table.querySelector('.change-grid-counts')),
            version: font(table.querySelector('[data-column="release"] .change-grid-version')),
            month: font(table.querySelector('[data-column="release"] .change-grid-sub')),
          }
          // aria-sort: which heads say they are sorted.
          const sorted = heads.filter((h) => h.hasAttribute('aria-sort')).map((h) => `${without(h, '.change-grid-sub')} ${h.getAttribute('aria-sort')}`)
          // The glyphs drawn in each release's column, against its counts.
          const glyphs = b.heads.map((/** @type {any} */ h) => {
            const cells = rows.map((tr) => tr.querySelector(`td[data-release="${CSS.escape(h.version)}"] .change-mark`)).filter(Boolean)
            return `${cells.filter((c) => c?.getAttribute('data-change') === 'up').length} ${cells.filter((c) => c?.getAttribute('data-change') === 'down').length}`
          })
          const counts = b.counts.map((/** @type {any} */ c) => `${c.up} ${c.down}`)
          return { drawn: true, kind, forbidden: forbidden.length, bad, rows: rows.length, marks, firsts, ownSpans, flags: wantFlags !== '', dashes: countCells.filter((d) => t(d) === '—').length, colours, other, fills, red, hues, type, sorted, glyphs, counts, paint, label, key, pc, sort: b.order?.sort ?? null, show: b.controls?.show?.value ?? null, body: b.body }
        }, CHANGE_TOKENS[theme])
      }
      const TABLE_LINKS = set === 'six'
        ? [...readReleasesLinks().filter((l) => l.set === 'six' && !l.arrows).map((l) => /** @type {[string, string]} */ ([l.name, l.new])), /** @type {[string, string]} */ (['a search, both counts of one model', `#releases?show=all&q=${TWO_COUNTS.slice(3)}`])]
        : /** @type {[string, string][]} */ ([
            ['default (Featured)', '#releases'],
            ['every row', '#releases?show=all'],
            ['a search', '#releases?q=-3&show=all'],
            ['sorted by the latest release, every row', '#releases?sort=latest&show=all'],
            ['sorted by the biggest change, every row', '#releases?sort=abs&show=all'],
            ['Users per rack, every row', '#releases?metric=rack&show=all'],
            ['every device count, SLO 1 (bounds), every row', '#releases?slo=1&show=all'],
            ['RNGD ×4, every row', '#releases?dev=4&show=all'],
          ])
      /** @type {any[]} */
      const read = []
      for (const [name, hash] of TABLE_LINKS) {
        const page = await open(hash)
        for (const theme of /** @type {const} */ (['dark', 'light'])) read.push({ name: `${name}, ${theme}`, theme, hash, ...(await readTable(page, theme)) })
        await page.close()
      }
      // A table link whose selection is empty draws its empty line, not a table; a six link for a per-batch metric
      // draws its own body (task 9), so only the links whose blob says table are held to it. The empty line is allowed
      // only where the blob's grid shows no row (tooling 3, Codex #13 of slice 6): over a populated grid it is a table
      // not drawn.
      const tables = read.filter((r) => r.drawn)
      const notDrawn = read.filter((r) => !r.drawn && r.body === 'table' && !(r.kind === 'empty' && r.none)).map((r) => `${r.name}: ${r.kind}${r.kind === 'empty' ? ` over ${r.gridRows} rows` : ''}`)
      const drawnRows = tables.reduce((n, r) => n + r.rows, 0)
      const sum = (/** @type {string} */ k) => tables.reduce((n, r) => n + (r[k] ?? 0), 0)
      verdict(
        `table the drawn table equals the blob's grid, in both themes: heads (version and month, said as the full release; Total's with the range), the flags on one line before the table and in no head, the counts row first with each count's tooltip, each row's header said with its count, the change leading and the value under it, a first release its value alone, a dash where a release is lacking, Total and its own range where it isn't the head's (${set === 'six' ? 'the six set\'s links that draw a table' : `${TABLE_LINKS.length} links`})`,
        notDrawn.length === 0 && tables.length > 0 && drawnRows > 0 && sum('firsts') > 0 && sum('ownSpans') > 0 && tables.some((r) => r.flags) && tables.every((r) => r.bad.length === 0),
        { links: TABLE_LINKS.length, reads: read.length, tables: tables.length, other: read.filter((r) => !r.drawn).map((r) => `${r.name}: ${r.kind}`), rows: drawnRows, firsts: sum('firsts'), ownRanges: sum('ownSpans'), notDrawn, bad: tables.filter((r) => r.bad.length).slice(0, 3).map((r) => ({ link: r.name, bad: r.bad.slice(0, 4) })) },
      )
      verdict(
        'table the only dividing lines in the result are the kit table\'s own row and head rules, and one on a fixed column\'s edge while releases are hidden under it; none beside a worse change',
        tables.length > 0 && tables.every((r) => r.other.length === 0),
        { tables: tables.length, other: tables.flatMap((r) => r.other.map((/** @type {string} */ o) => `${r.name}: ${o}`)).slice(0, 4) },
      )
      verdict(
        'table what is not a change is quiet, in both themes: the value under a change, a first release\'s value and a row\'s own range muted, a dash subtle',
        tables.length > 0 && tables.every((r) => r.marks > 0 && r.colours.length === 0),
        { marks: sum('marks'), off: tables.flatMap((r) => r.colours.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      const met = tables.reduce((m, r) => ({ up: m.up + r.paint.up, down: m.down + r.paint.down, inside: m.inside + r.paint.inside, countGlyphs: m.countGlyphs + r.paint.countGlyphs, zeros: m.zeros + r.paint.zeros }), { up: 0, down: 0, inside: 0, countGlyphs: 0, zeros: 0 })
      verdict(
        'table past the band a change is coloured whole, triangle and figure, green for better and orange for worse, and so is a count over zero; Total on its triangle alone, its figure in the text colour (Table A; dark the kit\'s success and danger marks, light the two chart colours on loan, K112)',
        tables.length > 0 && met.up > 0 && met.down > 0 && met.countGlyphs > 0 && ['dark', 'light'].every((x) => tables.some((r) => r.theme === x)) && tables.every((r) => r.pc.up !== r.pc.fg && r.pc.up !== r.pc.down && r.paint.past.length === 0),
        { met, colours: ['dark', 'light'].map((x) => ({ theme: x, ...tables.find((r) => r.theme === x)?.pc })), off: tables.flatMap((r) => r.paint.past.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      verdict(
        'table inside the band a step or Total is muted whole, with no glyph and no status colour; a zero count is muted, its glyph too (Releases task 9b)',
        tables.length > 0 && met.inside > 0 && met.zeros > 0 && tables.every((r) => r.paint.insideOff.length === 0),
        { met, off: tables.flatMap((r) => r.paint.insideOff.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      verdict(
        `table the counts row's label is said and not seen: "${COUNTS_SAID}"`,
        tables.length > 0 && tables.every((r) => r.label?.seen === '' && r.label?.said === COUNTS_SAID),
        tables.filter((r) => r.label?.seen !== '' || r.label?.said !== COUNTS_SAID).map((r) => ({ link: r.name, ...r.label })).slice(0, 3),
      )
      // Releases task 10 (the designer's rule, 21 Dec): the key's triangles as the marks', in the caption and the note.
      const keyOk = (/** @type {any} */ r) => {
        const k = r.key
        const pair = [`▲ ${r.pc.up}`, `▼ ${r.pc.down}`]
        return !!k && JSON.stringify(k.caption.glyphs) === JSON.stringify(pair) && k.caption.bare === 0 && k.note.glyphs.length === 4 && k.note.glyphs.every((/** @type {string} */ g, /** @type {number} */ i) => g === pair[i % 2]) && k.note.bare === 0 && [...k.caption.words, ...k.note.words].every((c) => c !== r.pc.up && c !== r.pc.down)
      }
      verdict(
        'table the key under the table and the method note\'s lines draw each ▲ and ▼ in the colour of the changes they explain, in both themes, none left bare, the words around them in their line\'s own colour (Releases task 10)',
        tables.length > 0 && tables.every(keyOk),
        { met: tables.map((r) => `${r.name}: caption ${r.key?.caption.glyphs.length}, note ${r.key?.note.glyphs.length}`).slice(0, 3), off: tables.filter((r) => !keyOk(r)).map((r) => ({ link: r.name, ...r.key })).slice(0, 2) },
      )
      verdict(
        'table only these colours and fills, in both themes: in the result green on a better mark and orange on a worse one and no other hue, blue included; no red or brand colour in the panel; no cell or row filled but the fixed columns, in the card\'s own surface',
        tables.length > 0 && tables.every((r) => r.forbidden >= 5 && r.fills.length === 0 && r.red.length === 0 && r.hues.length === 0),
        { brandAndDangerColours: tables[0]?.forbidden, fills: tables.flatMap((r) => r.fills).slice(0, 4), red: tables.flatMap((r) => r.red).slice(0, 4), hues: tables.flatMap((r) => r.hues).slice(0, 4) },
      )
      verdict(
        'table each release\'s counts equal the ▲ and ▼ drawn in its column, under Featured, All and a search',
        // A searched table on either set, with rows left out (Codex on layout task 3, #8).
        tables.length > 0 && tables.some((r) => r.show !== 'all') && tables.some((r) => /search/.test(r.name) && r.rows > 0) && tables.every((r) => JSON.stringify(r.glyphs) === JSON.stringify(r.counts)),
        tables.filter((r) => JSON.stringify(r.glyphs) !== JSON.stringify(r.counts)).map((r) => ({ link: r.name, glyphs: r.glyphs, counts: r.counts })).slice(0, 3),
      )
      verdict(
        'table only Total is marked sorted, descending, and only under the Total sort',
        tables.length > 0 && tables.every((r) => JSON.stringify(r.sorted) === JSON.stringify(r.sort === 'total' ? ['Total descending'] : [])) && tables.some((r) => r.sort !== 'total'),
        tables.map((r) => `${r.name}: ${r.sort} -> ${r.sorted.join(', ') || 'none'}`),
      )
      // Type at 1440 and 375 (Table A): the change leads.
      /** @type {any[]} */
      const types = []
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open(set === 'six' ? '#releases?show=all' : '#releases', w, h)
        const r = await readTable(page)
        types.push({ width: w, ...r.type })
        await page.close()
      }
      const typeOk = (/** @type {any} */ x) =>
        !!x.model && x.model.size === '16px' && x.model.weight === '500' && x.model.family === x.sans &&
        ['total', 'step'].every((k) => x[k]?.size === '16px' && x[k].weight === '400' && x[k].family === x.mono) &&
        x.first?.size === '14px' && x.first.family === x.mono && x.value?.full === x.meta && x.counts?.full === x.meta &&
        x.version?.size === '16px' && x.version.weight === '500' && x.month?.size === '12px'
      verdict(
        'table type at 1440 and 375: Model and a version 16 px medium; a change and Total 16 px mono at 400; a first release\'s value 14 px mono; the value under a change and the counts in the kit\'s meta role (12 px mono); a month 12 px',
        types.length === 2 && types.every(typeOk),
        types.map((x) => Object.fromEntries(['width', 'model', 'version', 'month', 'step', 'total', 'first', 'value', 'counts'].map((k) => [k, x[k]?.full ?? x[k]]))),
      )
      await columnChecks({ browser, base: app.base, set, ready: NEW_READY, verdict, errors })

      if (set === 'six') {
        // D139: six releases fit at 1440, with no scroll box; at 375 the table scrolls in its own named box. The
        // widths are printed for the report.
        /** @type {any[]} */
        const widths = []
        for (const [w, h] of [[1440, 1000], [375, 800]]) {
          const page = await open('#releases?show=all', w, h)
          widths.push({
            width: w,
            ...(await page.evaluate(() => {
              const box = /** @type {HTMLElement | null} */ (document.querySelector('[data-view] [data-releases-result="table"] [data-slot="table-container"]'))
              const content = document.querySelector('[data-region="main"] [data-slot="card-content"]')
              const cols = [...(box?.querySelectorAll('thead th') ?? [])].map((th) => `${(th.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 12)} ${Math.round(th.getBoundingClientRect().width)}`)
              return {
                releases: box?.querySelectorAll('thead th[data-release]').length ?? 0,
                content: content ? Math.round(content.getBoundingClientRect().width) : null,
                box: box ? Math.round(box.clientWidth) : null,
                table: box ? Math.round(box.scrollWidth) : null,
                overflows: !!box && box.scrollWidth > box.clientWidth + 0.5,
                region: box?.getAttribute('role') ?? null,
                name: box?.getAttribute('aria-label') ?? null,
                tab: box ? box.tabIndex : null,
                cols,
              }
            })),
          })
          await page.close()
        }
        const [wide, narrow] = widths
        verdict(
          'table the six-release table at 1440 has no scroll box; at 375 it scrolls in its own named box, a tab stop (D139)',
          wide?.releases === 6 && !wide.overflows && wide.region === null && wide.tab === -1 && narrow?.overflows && narrow.region === 'region' && !!narrow.name && narrow.tab === 0,
          widths,
        )
        // The two-count model's two rows, each named with its count (the re-check's New 2: "the names differ" would pass
        // without the count, since their releases differ).
        const page = await open('#releases?show=all')
        const four = await page.getByRole('rowheader', { name: `${TWO_COUNTS}, RNGD ×4`, exact: true }).count()
        const eight = await page.getByRole('rowheader', { name: `${TWO_COUNTS}, RNGD ×8`, exact: true }).count()
        const names = await page.locator('[data-view] tbody th[data-shown-row]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-shown-row')).filter((k) => (k ?? '').startsWith('s6-two-counts')))
        await page.close()
        verdict(`table the two-count model's rows are named with RNGD ×4 and RNGD ×8 (${TWO_COUNTS})`, four === 1 && eight === 1, { four, eight, rows: names })
      }
    }

    // ---- arrows (Releases task 8; D141, plan review Codex #4, #9, #14, #18) -----------------------------------------
    if (parts.includes('arrows')) {
      // The old page's values for the {arrows} links (task 1's reader, src/data/samples/releases.sample.json) and the
      // oracle that places every mark from them on its own (arrow-oracle.testing.ts, Codex #9): nothing here is read from
      // the blob that fed the renderer, except where a verdict says it compares with the blob.
      const { LINKS, mixedRows, withoutTopN } = await app.load('/src/domain/releases/releases.testing.ts')
      const { oraclePlaces } = await app.load('/src/domain/releases/arrow-oracle.testing.ts')
      const { comparisonMultipleText } = await app.load('/src/domain/multiple.ts')
      /** @type {any[]} */
      const arrowLinks = LINKS.filter((/** @type {any} */ l) => l.set === set && l.tags.arrows && !l.facts.settings.point)
      /** The arrows as drawn: every mark's box, the words seen and said, colours and type. @param {Page} page */
      const readArrows = async (page, /** @type {'dark' | 'light'} */ theme = 'dark') => {
        await page.evaluate(PAINT)
        await page.evaluate((x) => { document.documentElement.dataset['theme'] = x }, theme)
        await page.waitForTimeout(theme === 'light' ? 300 : 0)
        return page.evaluate((tokens) => {
          const t = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return ''
            const words = []
            const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
            for (let n = walk.nextNode(); n; n = walk.nextNode()) words.push(n.textContent ?? '')
            return words.join(' ').replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim()
          }
          const without = (/** @type {Element | null | undefined} */ e, /** @type {string} */ sel) => {
            if (!e) return ''
            const c = /** @type {Element} */ (e.cloneNode(true))
            c.querySelectorAll(sel).forEach((x) => x.remove())
            return t(c)
          }
          // What is seen (less the words for assistive technology only), and what assistive technology gets (less what
          // is hidden from it).
          const seen = (/** @type {Element | null | undefined} */ e) => without(e, '.hidden-text, .change-grid-under, [role="tooltip"]')
          const said = (/** @type {Element | null | undefined} */ e) => without(e, '[aria-hidden="true"]')
          const probe = (/** @type {string} */ css) => {
            const e = document.createElement('span')
            e.style.cssText = css
            document.querySelector('[data-view]')?.appendChild(e)
            const c = getComputedStyle(e)
            const out = { color: c.color, font: `${c.fontSize}/${c.lineHeight} ${c.fontWeight} ${c.fontFamily}` }
            e.remove()
            return out
          }
          const box = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return null
            const r = e.getBoundingClientRect()
            return { l: r.left, r: r.right, t: r.top, b: r.bottom, cx: (r.left + r.right) / 2 }
          }
          const font = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return null
            const c = getComputedStyle(e)
            return { size: c.fontSize, lineHeight: c.lineHeight, weight: c.fontWeight, family: c.fontFamily.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? '' }
          }
          const root = getComputedStyle(document.documentElement)
          const first = (/** @type {string} */ v) => v.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
          const kind = document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null
          const table = document.querySelector('[data-view] [data-releases-result="arrows"] table')
          if (!table) return { drawn: false, kind }
          const fg = probe('color: var(--ui-color-foreground)').color
          const muted = probe('color: var(--ui-color-foreground-muted)').color
          // Total's triangle in the colours of better and worse.
          const markDown = probe(`color: var(${tokens.down})`).color
          const pc = { fg, muted, up: probe(`color: var(${tokens.up})`).color, down: markDown }
          const markPaint = /** @type {any} */ (window).__markPaint
          const heads = [...table.querySelectorAll('thead th')]
          const axis = heads[2]
          const axisBox = box(axis?.querySelector('.arrow-rows-axis'))
          const rows = [...table.querySelectorAll('tbody tr')].map((tr) => {
            const th = tr.querySelector('th[scope="row"]')
            const tds = [...tr.querySelectorAll('td')]
            const cell = tds[1]
            const svg = cell?.querySelector('svg.arrow-rows-track')
            const marks = [...(svg?.querySelectorAll('.arrow-rows-dot, .arrow-rows-shaft, .arrow-rows-tick, .arrow-rows-head polygon, .arrow-rows-strip') ?? [])]
            const cellBox = box(cell)
            const polygon = svg?.querySelector('.arrow-rows-head polygon')
            const total = tds[2]
            const mark = total?.querySelector('.change-mark')
            const paint = (/** @type {Element | null | undefined} */ e, /** @type {'fill' | 'stroke'} */ p) => (e ? getComputedStyle(e)[p] : null)
            return {
              key: tr.getAttribute('data-row'),
              header: { seen: seen(th), said: said(th), key: th?.getAttribute('data-shown-row') ?? null, tab: th instanceof HTMLElement ? th.tabIndex : null, rowTitle: !!th?.classList.contains('row-title') },
              count: t(tds[0]),
              hidden: cell?.querySelector('.arrow-rows-tip')?.getAttribute('aria-hidden') ?? null,
              said: said(cell),
              bubble: t(cell?.querySelector('[role="tooltip"]')),
              track: box(svg),
              cell: cellBox,
              inside: marks.every((m) => {
                const b = m.getBoundingClientRect()
                return !!cellBox && b.left >= cellBox.l - 0.5 && b.right <= cellBox.r + 0.5
              }),
              dot: box(svg?.querySelector('.arrow-rows-dot')),
              strip: box(svg?.querySelector('.arrow-rows-strip')),
              ticks: [...(svg?.querySelectorAll('.arrow-rows-tick') ?? [])].map((x) => ({ release: x.getAttribute('data-release'), ...box(x) })),
              head: polygon ? box(polygon) : null,
              shaft: box(svg?.querySelector('.arrow-rows-shaft')),
              paints: {
                dot: paint(svg?.querySelector('.arrow-rows-dot'), 'fill'),
                shaft: paint(svg?.querySelector('.arrow-rows-shaft'), 'fill'),
                head: paint(polygon, 'fill'),
                ticks: [...(svg?.querySelectorAll('.arrow-rows-tick') ?? [])].map((x) => getComputedStyle(x).stroke),
              },
              total: { seen: seen(total), said: said(total), change: mark?.getAttribute('data-change') ?? null, colour: mark ? getComputedStyle(mark).color : null, font: font(mark), paint: mark ? markPaint(mark, mark.getAttribute('data-change'), pc, false) : 'no mark' },
              model: font(th),
            }
          })
          // Anything in the panel painted a red or the brand colour, fills and strokes included.
          const forbidden = ['--ui-color-brand', '--ui-color-brand-hover', '--ui-color-brand-active', '--ui-color-chart-brand', '--ui-color-chart-brand-second', '--ui-color-danger', '--ui-color-danger-hover', '--ui-color-danger-mark', '--ui-color-danger-subtle', '--ui-color-danger-subtle-foreground']
            .filter((v) => root.getPropertyValue(v).trim() !== '')
            .map((v) => probe(`color: var(${v})`).color)
            .filter((c) => c !== fg && c !== muted && c !== markDown)
          const reddish = (/** @type {string} */ c) => {
            const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c)
            if (!m || m[4] === '0') return false
            return forbidden.includes(c) || (Number(m[1]) > 120 && Number(m[1]) - Math.max(Number(m[2]), Number(m[3])) > 60)
          }
          const card = document.querySelector('[data-region="main"] [data-slot="card"]')
          // Worse's orange may be on a worse mark and nowhere else: Total's ▼.
          const red = [...(card?.querySelectorAll('*') ?? [])].flatMap((e) => {
            const cs = getComputedStyle(e)
            const worse = !!e.closest('.change-down')
            const edges = ['top', 'right', 'bottom', 'left'].filter((side) => parseFloat(cs.getPropertyValue(`border-${side}-width`)) > 0).map((side) => cs.getPropertyValue(`border-${side}-color`))
            return [cs.color, cs.backgroundColor, ...edges, cs.fill, cs.stroke, cs.boxShadow].filter((c) => typeof c === 'string' && !(worse && c === markDown) && reddish(c)).map((c) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`)
          })
          const container = /** @type {HTMLElement | null} */ (table.closest('[data-slot="table-container"]'))
          return {
            drawn: true,
            kind,
            fg,
            muted,
            sans: first(root.getPropertyValue('--ui-font-sans')),
            mono: first(root.getPropertyValue('--ui-font-mono')),
            heads: heads.map((h) => ({ seen: seen(h), said: said(h), sort: h.getAttribute('aria-sort') })),
            axis: axisBox,
            labels: [...(axis?.querySelectorAll('.arrow-rows-label') ?? [])].map((l) => ({ text: t(l), ...box(l) })),
            rows,
            stops: [...table.querySelectorAll('*')].filter((e) => /** @type {HTMLElement} */ (e).tabIndex >= 0).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
            forbidden: forbidden.length,
            red: red.slice(0, 6),
            inset: rows.length ? Math.min(...[...table.querySelectorAll('tbody .arrow-rows-inset')].map((e) => e.getBoundingClientRect().width)) : null,
            scroll: container ? { overflows: container.scrollWidth > container.clientWidth + 0.5, region: container.getAttribute('role'), name: container.getAttribute('aria-label'), tab: container.tabIndex } : null,
          }
        }, CHANGE_TOKENS[theme])
      }
      /** @type {any[]} */
      const read = []
      for (const link of arrowLinks) {
        const page = await open(link.new)
        read.push({ link, d: await readArrows(page), light: await readArrows(page, 'light'), b: await blob(page) })
        await page.close()
      }
      const near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
      const changeOf = (/** @type {number} */ k) => classOf(k)
      // Per link: the old rows in the old page's Total order after Show, the oracle's places, and what was drawn.
      const off = /** @type {string[]} */ ([])
      const order = /** @type {string[]} */ ([])
      const strip = /** @type {string[]} */ ([])
      const heads = /** @type {string[]} */ ([])
      const words = /** @type {string[]} */ ([])
      const headers = /** @type {string[]} */ ([])
      const colours = /** @type {string[]} */ ([])
      const overflow = /** @type {string[]} */ ([])
      let marks = 0
      let rowsSeen = 0
      // Links where a row left out reaches further than every row shown.
      let wider = 0
      // The rows seen in each class, so the colour verdict cannot pass on a class it never met: the main set's {arrows}
      // links have no row inside the band (Releases task 8's plant left them green), the six set's have (s6-round-trip).
      const classes = { up: 0, down: 0, inside: 0 }
      // Total's glyph by class (Releases task 9b): what was met, and what is off.
      const glyphMet = { up: 0, down: 0, inside: 0 }
      /** @type {string[]} */
      const glyphOff = []
      /** @type {Record<string, string[]>} */
      const cases = { 'a tick past its head': [], 'equal endpoints, no head': [], 'two ticks at one place': [], 'a regression, pointing left': [] }
      for (const { link, d, light, b } of read) {
        const name = link.name
        if (!d.drawn) {
          off.push(`${name}: no arrows drawn (${d.kind})`)
          continue
        }
        // A link that asks for an old Top N opens on Featured (layout plan, task 3).
        const g = withoutTopN(link).facts.grid
        const higher = link.facts.settings.higher
        // The rows the old page filled with runs of two layouts are the portal's own (the user, 24 Dec): they are left out
        // of both sides here, and held by the `layouts` part and by source.test.ts.
        const mixed = [.../** @type {Set<string>} */ (mixedRows(withoutTopN(link)))]
        const own = (/** @type {string} */ key) => !mixed.some((m) => key === m || key.startsWith(`${m}|`))
        d.rows = d.rows.filter((/** @type {any} */ r) => own(r.key))
        if (light?.rows) light.rows = light.rows.filter((/** @type {any} */ r) => own(r.key))
        const rowsNow = { rows: (b.rows ?? []).filter((/** @type {any} */ r) => own(r.key)), arrows: (b.arrows?.rows ?? []).filter((/** @type {any} */ _, /** @type {number} */ i) => own(b.rows[i].key)) }
        const wantKeys = g.order.after.filter(own)
        const old = wantKeys.map((/** @type {string} */ key) => {
          const r = g.ranked.find((/** @type {any} */ x) => x.key === key)
          return { key, measured: r.measured, values: Object.fromEntries(r.cells.map((/** @type {any} */ c) => [c.version, c.v])), total: r.total, model: r.model, n: r.n }
        })
        // The scale is over every row ranked, whatever Featured or a search leaves out (Codex on layout task 3, #7).
        const every = g.ranked.map((/** @type {any} */ x) => ({ key: x.key, measured: x.measured, values: Object.fromEntries(x.cells.map((/** @type {any} */ c) => [c.version, c.v])) }))
        const o = oraclePlaces(old, higher, 0.02, every)
        if (Math.abs(o.extent - oraclePlaces(old, higher).extent) > 1e-9) wider++
        const short = (/** @type {string} */ v) => g.heads.find((/** @type {any} */ h) => h.version === v)?.short ?? v
        // The order, Total and each tick's release and multiple, against the old page (the blob's unrounded figures).
        const keys = d.rows.map((/** @type {any} */ r) => r.key)
        if (JSON.stringify(keys) !== JSON.stringify(wantKeys)) order.push(`${name}: drawn ${keys.join(', ')}; old ${wantKeys.join(', ')}`)
        old.forEach((/** @type {any} */ r, /** @type {number} */ i) => {
          const br = rowsNow.rows[i]
          const ba = rowsNow.arrows[i]
          if (!br || !near(br.total.k, r.total.value)) order.push(`${name} ${r.key}: Total ${br?.total.k} against the old ${r.total.value}`)
          const between = o.rows[i]?.between ?? []
          if (!ba || JSON.stringify(ba.ticks.map((/** @type {any} */ x) => x.version)) !== JSON.stringify(between.map((/** @type {any} */ x) => x.version)) || !ba.ticks.every((/** @type {any} */ x, /** @type {number} */ j) => near(x.k, between[j]?.k ?? NaN))) order.push(`${name} ${r.key}: ticks ${JSON.stringify(ba?.ticks.map((/** @type {any} */ x) => [x.version, x.k]))} against ${JSON.stringify(between.map((/** @type {any} */ x) => [x.version, x.k]))}`)
        })
        // The axis labels, each at its multiple's place. A label below 1× is written rounded ("0.67×" for 1/1.5): it is the
        // mirror of the label above 1×, so its place is taken from that one.
        const above = d.labels.map((/** @type {any} */ l) => Number(String(l.text).replace('×', ''))).filter((/** @type {number} */ k) => k > 1)
        for (const l of d.labels) {
          const written = Number(String(l.text).replace('×', ''))
          const k = written < 1 && above.length === 1 ? 1 / /** @type {number} */ (above[0]) : written
          const want = d.axis.l + ((Math.log10(k) + o.extent) / (2 * o.extent)) * (d.axis.r - d.axis.l)
          if (!(Math.abs(l.cx - want) <= 1)) off.push(`${name}: label ${l.text} at ${l.cx.toFixed(2)}, want ${want.toFixed(2)}`)
        }
        if (!d.labels.some((/** @type {any} */ l) => l.text === '1×')) off.push(`${name}: 1× not labelled`)
        d.rows.forEach((/** @type {any} */ r, /** @type {number} */ i) => {
          const x = o.rows[i]
          const want = old[i]
          if (!x || !want || r.key !== want.key) return
          rowsSeen++
          const px = (/** @type {number} */ share) => r.track.l + (share / 100) * (r.track.r - r.track.l)
          const at = (/** @type {string} */ what, /** @type {number} */ got, /** @type {number} */ share) => {
            marks++
            if (!(Math.abs(got - px(share)) <= 1)) off.push(`${name} ${r.key} ${what}: ${got.toFixed(2)} px, want ${px(share).toFixed(2)}`)
          }
          at('dot', r.dot.cx, x.dot)
          if (JSON.stringify(r.ticks.map((/** @type {any} */ k) => k.release)) !== JSON.stringify(x.between.map((/** @type {any} */ k) => k.version))) off.push(`${name} ${r.key}: ticks ${r.ticks.map((/** @type {any} */ k) => k.release).join(', ')}, want ${x.between.map((/** @type {any} */ k) => k.version).join(', ')}`)
          r.ticks.forEach((/** @type {any} */ k, /** @type {number} */ j) => at(`tick ${k.release}`, k.cx, x.between[j]?.at ?? NaN))
          // The strip's edges.
          for (const [edge, got, share] of [['from', r.strip.l, o.strip.from], ['to', r.strip.r, o.strip.to]]) {
            if (!(Math.abs(/** @type {number} */ (got) - px(/** @type {number} */ (share))) <= 1)) strip.push(`${name} ${r.key} strip ${edge}: ${Number(got).toFixed(2)}, want ${px(/** @type {number} */ (share)).toFixed(2)}`)
          }
          // The head: its tip on Total's place, pointing the way Total moved; none at equal endpoints.
          const way = Math.abs(x.head - x.dot) < 1e-9 ? 'none' : x.head > x.dot ? 'right' : 'left'
          if (way === 'none') {
            if (r.head || r.shaft) heads.push(`${name} ${r.key}: equal endpoints drawn with a head or a shaft`)
          } else if (!r.head) heads.push(`${name} ${r.key}: no head, want one pointing ${way}`)
          else {
            const tip = way === 'right' ? r.head.r : r.head.l
            const base = way === 'right' ? r.head.l : r.head.r
            at('head', tip, x.head)
            if (way === 'right' ? !(base < tip - 4) : !(base > tip + 4)) heads.push(`${name} ${r.key}: the head points the other way (tip ${tip.toFixed(1)}, base ${base.toFixed(1)}), want ${way}`)
            // The shaft from the dot to the head's base, where there is room for one.
            const room = Math.abs(px(x.head) - px(x.dot)) - 8
            if (room > 1 && (!r.shaft || Math.abs((way === 'right' ? r.shaft.l : r.shaft.r) - px(x.dot)) > 1 || Math.abs((way === 'right' ? r.shaft.r : r.shaft.l) - base) > 1)) heads.push(`${name} ${r.key}: the shaft does not run from the dot to the head's base`)
          }
          if (!r.inside) overflow.push(`${name} ${r.key}: a mark past its cell`)
          // Named geometry cases (Codex #4), wherever they are drawn.
          if (x.between.some((/** @type {any} */ k) => (way === 'right' && k.at > x.head + 1e-9) || (way === 'left' && k.at < x.head - 1e-9))) cases['a tick past its head'].push(`${name}: ${r.key}`)
          if (way === 'none') cases['equal endpoints, no head'].push(`${name}: ${r.key}`)
          if (x.between.some((/** @type {any} */ k, /** @type {number} */ j) => x.between.some((/** @type {any} */ m, /** @type {number} */ n) => n !== j && k.at === m.at))) cases['two ticks at one place'].push(`${name}: ${r.key}`)
          if (way === 'left' && changeOf(want.total.value) === 'down') cases['a regression, pointing left'].push(`${name}: ${r.key}`)
          // The words: the header says the model and its count; the description each release after the first with its
          // multiple over the first, from the old values; the kit Tooltip the same words; the track hidden.
          if (r.header.seen !== want.model || r.header.said !== `${want.model}, RNGD ×${want.n}` || r.header.key !== want.key || r.header.tab !== -1 || !r.header.rowTitle || r.count !== `×${want.n}`) headers.push(`${name} ${r.key}: "${r.header.seen}" said "${r.header.said}", count "${r.count}"`)
          const base0 = want.values[want.measured[0]]
          const desc = `Each release over ${short(want.measured[0])}: ${want.measured.slice(1).map((/** @type {string} */ v) => `${short(v)} is ${comparisonMultipleText(higher ? want.values[v] / base0 : base0 / want.values[v], higher)}`).join(', ')}.`
          if (r.hidden !== 'true' || r.said !== desc || r.bubble !== desc) words.push(`${name} ${r.key}: said "${r.said}", shown "${r.bubble}", hidden ${r.hidden}; want "${desc}"`)
          // Colour: every mark in Total's class colour, worked out from the old Total.
          classes[changeOf(want.total.value)] += 1
          const c = changeOf(want.total.value) === 'inside' ? d.muted : d.fg
          const paints = [r.paints.dot, r.paints.head, r.paints.shaft, ...r.paints.ticks].filter((p) => p !== null)
          if (paints.some((p) => p !== c) || r.total.colour !== c || r.total.change !== changeOf(want.total.value)) colours.push(`${name} ${r.key} (${changeOf(want.total.value)}): marks ${[...new Set(paints)].join(' ')}, Total ${r.total.colour}`)
          // Total's glyph (Releases task 9b), by the class worked out from the old Total.
          glyphMet[changeOf(want.total.value)] += 1
          for (const x of [r, light.rows?.[i]]) if (!x || x.total.paint || x.total.change !== changeOf(want.total.value)) glyphOff.push(`${name} ${r.key} (${changeOf(want.total.value)}): ${x?.total.paint ?? x?.total.change}`)
          // Its own range under it where it isn't the head's.
          const range = `${short(want.total.first)} to ${short(want.total.last)}`
          if (r.total.seen.endsWith(range) === (range === b.span)) headers.push(`${name} ${r.key}: Total "${r.total.seen}", its range ${range}, the head's ${b.span}`)
        })
        if (d.heads.map((/** @type {any} */ h) => h.sort).filter(Boolean).join() !== 'descending' || d.heads[3]?.seen !== `Total ${b.span}`) headers.push(`${name}: heads ${JSON.stringify(d.heads)}`)
        if (d.stops.length) words.push(`${name}: tab stops in the arrows: ${d.stops.slice(0, 3).join(', ')}`)
      }
      const drawnLinks = read.filter((x) => x.d.drawn).length
      // Five on each set (plan §1): the eleventh {arrows} link is a per-batch metric and draws no arrows.
      const want = 5
      const linkNote = `${drawnLinks} of the ${arrowLinks.length} {arrows} links that draw arrows`
      verdict(
        `arrows the rows are the old page's, in its Total order after Show, whatever the address's sort says; Total and each tick's release and multiple equal the old page's within 1e-9 (the {arrows} links beside the old page at the address without view and sort)`,
        arrowLinks.length === want && drawnLinks === want && rowsSeen > 0 && order.length === 0,
        { links: linkNote, rows: rowsSeen, off: order.slice(0, 4) },
      )
      verdict(
        'arrows every mark is within 1 px of its place worked out on its own from the old page\'s values (arrow-oracle.testing.ts) on the track\'s measured box: the dot, every tick, every head\'s tip, and the axis labels',
        drawnLinks === want && marks > 0 && off.length === 0,
        { links: linkNote, rows: rowsSeen, marks, scaledByARowLeftOut: wider, cases: Object.fromEntries(Object.entries(cases).map(([c, xs]) => [c, xs.slice(0, 2)])), off: off.slice(0, 6) },
      )
      verdict('arrows the strip runs from 0.98× to 1.02× behind every row, each edge within 1 px of its worked-out place', drawnLinks === want && rowsSeen > 0 && strip.length === 0, { rows: rowsSeen, off: strip.slice(0, 4) })
      verdict('arrows the head points the way Total moved, its shaft from the dot to its base; none at exactly 1× (equal endpoints)', drawnLinks === want && rowsSeen > 0 && heads.length === 0, { rows: rowsSeen, off: heads.slice(0, 4) })
      verdict(
        'arrows each row\'s releases are said as text: the track hidden, the cell says each release after the first with its multiple over the first (worked out from the old values), and the kit Tooltip holds the same words; no tab stop in the arrows',
        drawnLinks === want && rowsSeen > 0 && words.length === 0,
        { rows: rowsSeen, off: words.slice(0, 4) },
      )
      verdict(
        'arrows each row header is the model in the row title, said with its count, keyed for focus (data-shown-row, tabIndex -1); the count beside it; only Total marked sorted, descending, its head with the range, and a row\'s own range where it isn\'t that one',
        drawnLinks === want && rowsSeen > 0 && headers.length === 0,
        { rows: rowsSeen, off: headers.slice(0, 4) },
      )
      verdict(
        'arrows each mark\'s colour is its class\'s: the dot, shaft, head and ticks with Total in the text colour past the band, muted inside it (the class worked out from the old Total)',
        // Both classes met: a row past the band, and on the six set a row inside it (main's links have none).
        drawnLinks === want && rowsSeen > 0 && colours.length === 0 && classes.up + classes.down > 0 && (set !== 'six' || classes.inside > 0),
        { rows: rowsSeen, classes, off: colours.slice(0, 4) },
      )
      verdict(
        'arrows Total\'s triangle alone is coloured past the band, green for better and orange for worse, in both themes; its figure the text colour; inside the band no triangle, muted whole (the class worked out from the old Total)',
        drawnLinks === want && rowsSeen > 0 && glyphOff.length === 0 && glyphMet.up > 0 && glyphMet.down > 0 && (set !== 'six' || glyphMet.inside > 0),
        { rows: rowsSeen, met: glyphMet, off: glyphOff.slice(0, 4) },
      )
      verdict(
        'arrows no red or brand colour in the panel, fills and strokes included, in both themes: worse\'s orange is on the ▼ and on nothing else',
        drawnLinks === want && read.every((x) => [x.d, x.light].every((y) => y.forbidden >= 5 && y.red.length === 0)),
        { brandAndDangerColours: read[0]?.d.forbidden, red: read.flatMap((x) => [...(x.d.red ?? []), ...(x.light.red ?? [])]).slice(0, 4) },
      )
      // The count beside the name is seen, and heard in the row's header alone (Codex, 25 Dec).
      /** @type {any[]} */
      const counted = []
      for (const w of [1440, 375]) {
        const page = await open('#releases?view=arrows&show=all', w, 1000)
        const want = (await blob(page)).rows.map((/** @type {any} */ r) => `×${r.n}${r.layout ? ` ${r.layout}` : ''}`)
        const seen = await page.locator('.arrow-rows tbody tr .change-grid-count').evaluateAll((all) => all.map((e) => (e.checkVisibility() && e.getBoundingClientRect().width > 0 ? (e.textContent ?? '').replace(/\s+/g, ' ').trim() : '')))
        const spoken = await page.locator('.arrow-rows').ariaSnapshot()
        // A row or a cell whose words hold a colon is written in quotes.
        const heads = [...spoken.matchAll(/- columnheader "([^"]*)"/g)].map((m) => m[1])
        const said = spoken.split(/\n\s*- '?row /).slice(2).map((r) => [...r.matchAll(/- '?(?:rowheader|cell) "([^"]*)"/g)].flatMap((m) => (m[1] ?? '').match(/×\d+(?: tp[^\s,"]+)?/g) ?? []))
        await page.close()
        counted.push({ w, rows: want.length, heads, off: want.flatMap((/** @type {string} */ c, /** @type {number} */ i) => (seen[i] === c && JSON.stringify(said[i]) === JSON.stringify([c]) ? [] : [{ want: c, seen: seen[i], said: said[i] }])).slice(0, 3), saidRows: said.length })
      }
      verdict(
        'arrows the card count is seen once and heard once in every row, at 1440 and 375: in its column, which is not said, and in the row\'s header',
        counted.every((x) => x.rows > 5 && x.saidRows === x.rows && x.off.length === 0 && x.heads.length === 3 && !x.heads.includes('RNGD')),
        counted,
      )
      // Type at 1440 and 375 (F19, F29), and the track's width: inside its cell at 1440; at 375 at least 192 px, the
      // table scrolling in its own named box.
      /** @type {any[]} */
      const sized = []
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open('#releases?view=arrows&show=all', w, h)
        const d = await readArrows(page)
        sized.push({ width: w, d })
        await page.close()
      }
      const typeOk = (/** @type {any} */ d) =>
        d.drawn && d.rows.length > 0 && d.rows.every((/** @type {any} */ r) =>
          r.model?.size === '16px' && r.model.weight === '500' && r.model.family === d.sans &&
          r.total.font?.size === '16px' && r.total.font.weight === '400' && r.total.font.family === d.mono)
      verdict(
        'arrows type at 1440 and 375: Model 16 px medium sans; Total 16 px mono at 400',
        sized.length === 2 && sized.every((x) => typeOk(x.d)),
        sized.map((x) => ({ width: x.width, model: x.d.rows?.[0]?.model, total: x.d.rows?.[0]?.total.font })),
      )
      const [wide, narrow] = sized
      verdict(
        'arrows the track stays inside its cell at 1440 (every mark too), with no scroll box; at 375 it keeps its least width (192 px) and the table scrolls in its own named box, a tab stop',
        !!wide?.d.drawn && wide.d.rows.every((/** @type {any} */ r) => r.inside && r.track.l >= r.cell.l - 0.5 && r.track.r <= r.cell.r + 0.5) && !wide.d.scroll?.overflows && overflow.length === 0 &&
          !!narrow?.d.drawn && narrow.d.inset >= 191.5 && !!narrow.d.scroll?.overflows && narrow.d.scroll.region === 'region' && !!narrow.d.scroll.name && narrow.d.scroll.tab === 0,
        { wide: { rows: wide?.d.rows?.length, scroll: wide?.d.scroll, track: wide?.d.rows?.[0]?.track && Math.round(wide.d.rows[0].track.r - wide.d.rows[0].track.l) }, narrow: { inset: narrow?.d.inset, scroll: narrow?.d.scroll }, off: overflow.slice(0, 3) },
      )
      // The read-out (plan Q2): hovering a row's track opens the kit Tooltip with that row's words, over the track.
      {
        const page = await open('#releases?view=arrows&show=all')
        const tips = page.locator('[data-view] .arrow-rows-tip')
        const n = Math.min(3, await tips.count())
        /** @type {any[]} */
        const hovered = []
        for (let i = 0; i < n; i++) {
          await tips.nth(i).hover()
          await page.waitForTimeout(450)
          hovered.push(
            await tips.nth(i).evaluate((tip) => {
              const bubble = tip.querySelector('[role="tooltip"]')
              const cell = tip.closest('td')
              const said = cell?.querySelector(':scope > .hidden-text')?.textContent ?? ''
              const shown = bubble?.matches(':popover-open') ?? false
              const others = [...document.querySelectorAll('[role="tooltip"]')].filter((b) => b !== bubble && b.matches(':popover-open')).length
              return { shown, words: bubble?.textContent ?? '', said, others, visible: !!bubble && bubble.getBoundingClientRect().width > 0 }
            }),
          )
        }
        await page.mouse.move(0, 0)
        await page.waitForTimeout(300)
        const closed = await page.evaluate(() => [...document.querySelectorAll('[role="tooltip"]')].filter((b) => b.matches(':popover-open')).length)
        await page.close()
        verdict(
          'arrows the read-out: hovering a row\'s track opens the kit Tooltip holding that row\'s words, one at a time, and it closes when the pointer leaves',
          n === 3 && hovered.every((x) => x.shown && x.visible && x.words === x.said && x.said.startsWith('Each release over ') && x.others === 0) && closed === 0,
          { hovered, closed },
        )
      }
      if (set === 'six') {
        // The geometry cases by name (Codex #4): each drawn on the six set's {arrows} links, every mark within 1 px.
        const named = {
          'a tick past its head': 's6-excursion|8',
          'equal endpoints, no head': 's6-round-trip|8',
          'two ticks at one place': 's6-same-ticks|8',
          'a regression, pointing left': 's6-down|8',
        }
        const missing = Object.entries(named).filter(([c, key]) => !cases[c]?.some((x) => x.endsWith(`: ${key}`)))
        const caseRows = new Set(Object.values(named))
        const offCases = [...off, ...heads, ...strip].filter((x) => [...caseRows].some((k) => x.includes(` ${k} `) || x.includes(` ${k}:`)))
        verdict(
          'arrows the geometry cases by name, each within 1 px of its worked-out place: a tick past its head (s6-excursion), equal endpoints with no head (s6-round-trip), two ticks at one place (s6-same-ticks), a regression pointing left (s6-down)',
          missing.length === 0 && offCases.length === 0 && drawnLinks === want,
          { seen: Object.fromEntries(Object.entries(cases).map(([c, xs]) => [c, xs.length])), missing, off: offCases.slice(0, 4) },
        )
        // The two-count model's arrow rows, each named with its count (the re-check's New 2).
        const page = await open('#releases?show=all&view=arrows')
        const four = await page.getByRole('rowheader', { name: `${TWO_COUNTS}, RNGD ×4`, exact: true }).count()
        const eight = await page.getByRole('rowheader', { name: `${TWO_COUNTS}, RNGD ×8`, exact: true }).count()
        const kind = await page.evaluate(() => document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result'))
        await page.close()
        verdict(`arrows the two-count model's arrow rows are named with RNGD ×4 and RNGD ×8 (${TWO_COUNTS})`, kind === 'arrows' && four === 1 && eight === 1, { kind, four, eight })
      }
    }
    // ---- perbatch (Releases task 9) -------------------------------------------------------------------------------
    if (parts.includes('perbatch')) {
      // The old page's per-batch body for each per-batch link (task 1's reader, src/data/samples/releases.sample.json):
      // the list (the old page's tiles), the pick, the heading, the series oldest first with their values and texts, the multiples, the
      // legend. Every expectation here is worked out from it, never from the blob that fed the renderer.
      const { LINKS, mixedRows } = await app.load('/src/domain/releases/releases.testing.ts')
      // The rows the old page filled with runs of two layouts (as for the arrows): left out of both sides of the list, and a
      // link whose old pick was one isn't compared. Where such a row now leads the list, the old pick is asked for.
      const mixed = /** @type {string[]} */ ([...new Set(LINKS.filter((/** @type {any} */ l) => l.set === set).flatMap((/** @type {any} */ l) => [...mixedRows(l)]))])
      const own = (/** @type {string} */ key) => !mixed.some((m) => key === m || key.startsWith(`${m}|`))
      let notCompared = 0
      /** @type {any[]} */
      const pbLinks = LINKS.filter((/** @type {any} */ l) => l.set === set && l.facts.perBatch !== null && !l.tags.oldFails)
      const byName = (/** @type {string} */ n) => pbLinks.find((l) => l.name === n)
      const inside = (/** @type {number} */ k, /** @type {boolean} */ higher) => classOf(k, higher) === 'inside'
      // The expected words, from the old capture: each batch's label (its multiple, until K13), the kit's keyboard
      // sentence (the series in full, newest first, the old fmt), and the readings line (the short names).
      /** @param {any} old @returns {{ name: string, version: string }[]} */
      const seriesOf = (old) => [...old.series].reverse().map((s, i) => (i === 0 ? { ...s, version: `RNGD ×${old.pick.split('|')[1]}, ${s.version}` } : s))
      /** @param {any} old */
      const expected = (old) => {
        // The newest series names the count too ("RNGD ×8, 2026.4.0"): the heading is the model alone.
        const series = seriesOf(old)
        const newest = series[0]
        const oldest = series[series.length - 1]
        return old.groups.map((/** @type {any} */ g) => {
          const texts = [...g.texts].reverse()
          const label = `b${g.conc}${g.multiple ? ` (${g.multiple})` : ''}`
          return {
            label,
            said: `${label}: ${series.map((s, i) => `${s.version}: ${texts[i] ?? 'no value'}`).join('; ')}.`,
            line: `b${g.conc}: ${series.map((s, i) => `${s.name}: ${texts[i] ?? 'no value'}`).join('; ')}.${g.multiple ? ` ${newest.name} over ${oldest.name}: ${g.multiple}.` : ''}`,
            newest: texts[0] !== null,
          }
        })
      }
      /** The per-batch body as drawn: the list, the heading, the legend, the bars, the lines under the chart. @param {Page} page */
      const readBody = (page) =>
        page.evaluate(() => {
          const t = (/** @type {{ textContent: string | null } | null | undefined} */ e) => (e?.textContent ?? '').replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim()
          const r = document.querySelector('[data-view] [data-releases-result]')
          const chart = r?.querySelector('[data-batch-bars]')
          const svg = chart?.querySelector('svg[role="img"]')
          return {
            kind: r?.getAttribute('data-releases-result') ?? null,
            list: [...document.querySelectorAll('[role="group"][aria-label="Ranked models"] [data-shown-row]')].map((b) => ({
              id: b.getAttribute('data-shown-row'),
              model: t(b.querySelector('.model-picker-name')),
              count: t(b.querySelector('.model-picker-count')),
              figure: b.querySelector('.model-picker-figure') ? t(b.querySelector('.model-picker-figure')) : null,
              said: t({ textContent: b.getAttribute('aria-label') }),
              pressed: b.getAttribute('aria-pressed'),
            })),
            heading: [t(chart?.querySelector('h3')), chart?.querySelector('.batch-bars-comparison') ? t(chart.querySelector('.batch-bars-comparison')) : null],
            empty: chart?.querySelector('[data-batch-empty]') ? t(chart.querySelector('[data-batch-empty]')) : null,
            legend: [...(svg?.querySelectorAll('[class~="ui-bar-chart-legend"]') ?? [])].map((g) => t(g)),
            labels: [...(svg?.querySelectorAll('text[class~="ui-bar-chart-label"]') ?? [])].map((x) => ({ x: x.getAttribute('x') ?? '', text: t(x) })),
            bars: svg?.querySelectorAll('rect[class~="ui-bar-chart-bar"]').length ?? 0,
            line: chart?.querySelector('[data-batch-line]') ? t(chart.querySelector('[data-batch-line]')) : null,
            readings: [...(chart?.querySelectorAll('[data-batch-readings] p') ?? [])].map((p) => {
              const b = p.getBoundingClientRect()
              return { text: t(p), seen: p.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && b.width > 0 && b.left >= -0.5 && b.right <= window.innerWidth + 0.5 }
            }),
            caption: [...document.querySelectorAll('[data-releases-caption] p')].map((p) => t(p)),
          }
        })
      // The labels drawn, band by band (a band's lines share their x), joined: the labels in full or not.
      const joinedLabels = (/** @type {{ x: string, text: string }[]} */ drawn) => {
        /** @type {string[][]} */
        const bands = []
        let x
        for (const d of drawn) {
          if (d.x !== x || !bands.length) bands.push([])
          x = d.x
          bands[bands.length - 1]?.push(d.text)
        }
        return bands.map((b) => b.join(' '))
      }
      // The list, the chart by keyboard, the caption: on every per-batch link at 1440, against the old page.
      /** @type {unknown[]} */
      const listBad = []
      /** @type {unknown[]} */
      const chartBad = []
      /** @type {unknown[]} */
      const captionBad = []
      /** @type {unknown[]} */
      const brandBad = []
      let rowsSeen = 0
      let batchesRead = 0
      let brandBars = 0
      for (const link of pbLinks) {
        const old = link.facts.perBatch
        const leads = old.tiles.some((/** @type {any} */ x) => !own(x.key)) && own(old.pick) && !/[?&]pick=/.test(link.new)
        const page = await open(leads ? `${link.new}&pick=${encodeURIComponent(old.pick)}` : link.new)
        const d = await readBody(page)
        rowsSeen += d.list.length
        // The list: each old tile's id, model and order, its count, the old Total as its figure, both in its spoken name;
        // the old pick pressed and no other (a pick not among the rows, or one Featured hides, gives the first: the old
        // page's). The releases of a tile's line are in the chart's legend.
        const wantRows = old.tiles.filter((/** @type {any} */ x) => own(x.key)).map((/** @type {any} */ x) => {
          const count = `×${x.key.split('|')[1]}`
          return [x.key, x.model, count, x.totalText, `${x.model}, RNGD ${count}: ${x.totalText}`, String(x.key === old.pick)]
        })
        const gotRows = d.list.filter((x) => own(x.id ?? '')).map((x) => [x.id, x.model, x.count, x.figure, x.said, x.pressed])
        if (d.kind !== 'per-batch' || JSON.stringify(gotRows) !== JSON.stringify(wantRows)) listBad.push({ link: link.name, kind: d.kind, got: gotRows.slice(0, 3), want: wantRows.slice(0, 3) })
        // The caption's second line: the picked row's newest release over its oldest, the other way round with "Lower is
        // better." for a lower-is-better metric (the old legend says so).
        const wantCaption = [old.legend?.includes('lower is better') ? "Each batch's multiple is the picked row's oldest release over its newest. Lower is better." : "Each batch's multiple is the picked row's newest release over its oldest."]
        if (JSON.stringify(d.caption.slice(1)) !== JSON.stringify(wantCaption)) captionBad.push({ link: link.name, got: d.caption.slice(1), want: wantCaption })
        if (old.empty !== null) {
          if (d.empty !== old.empty || d.bars !== 0) chartBad.push({ link: link.name, empty: d.empty, want: old.empty })
          await page.close()
          continue
        }
        if (!own(old.pick)) {
          notCompared++
          await page.close()
          continue
        }
        const want = expected(old)
        // The brand colour: the newest series' bars and its legend key, nothing else in the panel (D142). Read before
        // the keyboard puts a reading's wash and card up.
        const paint = await page.evaluate(() => {
          const probe = (/** @type {string} */ css) => {
            const e = document.createElement('span')
            e.style.cssText = css
            document.querySelector('[data-view]')?.appendChild(e)
            const c = getComputedStyle(e).color
            e.remove()
            return c
          }
          const brand = probe('color: var(--ui-color-chart-brand)')
          const card = document.querySelector('[data-region="main"] [data-slot="card"]')
          const svg = card?.querySelector('[data-batch-bars] svg[role="img"]')
          const bars = [...(svg?.querySelectorAll('rect[class~="ui-bar-chart-bar"]') ?? [])]
          const keys = [...(svg?.querySelectorAll('[class~="ui-bar-chart-legend"]') ?? [])].map((g) => g.querySelector('rect'))
          const allowed = new Set([...bars, ...keys].filter((e) => e && getComputedStyle(e).fill === brand))
          const others = [...(card?.querySelectorAll('*') ?? [])].filter((e) => !allowed.has(e)).flatMap((e) => {
            const cs = getComputedStyle(e)
            return [cs.color, cs.backgroundColor, cs.borderTopColor, cs.borderBottomColor, cs.borderLeftColor, cs.borderRightColor, cs.fill, cs.stroke].filter((c) => c === brand).map((c) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`)
          })
          return { brand, bars: bars.length, brandBars: bars.filter((b) => getComputedStyle(b).fill === brand).length, keys: keys.map((k) => (k ? getComputedStyle(k).fill === brand : null)), others: [...new Set(others)].slice(0, 4) }
        })
        brandBars += paint.brandBars
        const newestBars = want.filter((/** @type {any} */ g) => g.newest).length
        // Since kit 0.1.3 a chart of one batch is drawn as a chart of many batches is (its category titled): grouped,
        // with a legend of two series or more, the batch named under its bars. Up to 0.1.2 it had no legend and the
        // kit named its bars by series (Codex #11).
        const legendDrawn = old.series.length > 1
        const keysOk = legendDrawn ? paint.keys.length === old.series.length && paint.keys.every((k, i) => k === (i === 0)) : paint.keys.length === 0
        if (d.bars > 0 && (paint.brandBars !== newestBars || !keysOk || paint.others.length)) brandBad.push({ link: link.name, brandBars: paint.brandBars, newestBars, keys: paint.keys, others: paint.others })
        // The chart: the heading, the series newest first in its legend (in full; a chart of one batch too, since kit
        // 0.1.3), every batch read by keyboard.
        const readings = await readBatches(page)
        batchesRead += readings.length
        const okChart =
          JSON.stringify(d.heading) === JSON.stringify([old.heading?.name, null]) &&
          (legendDrawn ? JSON.stringify(d.legend) === JSON.stringify(seriesOf(old).map((s) => s.version)) : d.legend.length === 0) &&
          JSON.stringify(readings.map((r) => r.said)) === JSON.stringify(want.map((/** @type {any} */ g) => g.said))
        if (!okChart) chartBad.push({ link: link.name, heading: d.heading, legend: d.legend, said: readings.map((r) => r.said).slice(0, 2), want: want.map((/** @type {any} */ g) => g.said).slice(0, 2), n: [readings.length, want.length] })
        await page.close()
      }
      verdict(
        'perbatch the list is the old page\'s tiles on every per-batch link: each row\'s id, model and order, its device count, the old Total as its figure, and all three in its spoken name; the old pick pressed and no other (pick=nope and a pick Featured hides give the first)',
        pbLinks.length > 0 && rowsSeen > 0 && listBad.length === 0,
        { links: pbLinks.length, rows: rowsSeen, bad: listBad.slice(0, 3) },
      )
      verdict(
        'perbatch the chart is the old page\'s on every per-batch link, read by keyboard at 1440: the picked model alone over it, the series newest first in the legend in full, the newest with the device count (a chart of one batch too, kit 0.1.3), and every batch\'s label with its multiple and each release\'s value as the old fmt writes it',
        pbLinks.length > 0 && batchesRead > 0 && chartBad.length === 0,
        { links: pbLinks.length, ofTwoLayouts: notCompared, batches: batchesRead, bad: chartBad.slice(0, 3) },
      )
      verdict(
        'perbatch the caption\'s second line says each batch\'s multiple is the picked row\'s newest release over its oldest, and the oldest over the newest with "Lower is better." exactly for a lower-is-better metric (from the old page\'s legend)',
        pbLinks.length > 0 && captionBad.length === 0,
        { links: pbLinks.length, bad: captionBad.slice(0, 3) },
      )
      verdict(
        'perbatch the newest series\' bars and its legend key are the brand colour, and nothing else in the panel is (a chart of one batch too, kit 0.1.3)',
        brandBars > 0 && brandBad.length === 0,
        { brandBars, bad: brandBad.slice(0, 3) },
      )
      // The list's type and colour at 1440: the figure the row figure (16 / 20.8 px mono at 400) in its class's colour (from
      // the old Total: muted inside ±2%, the text colour past it either way), no glyph; the name 13 px medium, on one line;
      // the count in the kit's meta role, muted; the figures end at one edge; only a name is ever cut, and then it has a
      // tooltip (its own verdict below). At 375 the list is a select (narrow).
      {
        const name = set === 'six' ? 'six: tps, two counts x8' : 'metric tps, show all'
        const link = byName(name)
        const higherAt = link?.facts.settings.higher !== false
        const totals = new Map((link?.facts.perBatch?.tiles ?? []).map((/** @type {any} */ x) => [x.key, x.total]))
        /** @type {unknown[]} */
        const bad = []
        const met = { inside: 0, past: 0 }
        /** @type {Record<string, number[]>} */
        const heights = {}
        for (const [w, h] of [[1440, 1000]]) {
          const page = await open(link?.new ?? '#releases?metric=tps&show=all', w, h)
          const got = await page.evaluate(() => {
            const root = getComputedStyle(document.documentElement)
            const first = (/** @type {string} */ v) => v.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
            const probe = (/** @type {string} */ css) => {
              const e = document.createElement('span')
              e.style.cssText = css
              document.querySelector('[data-view]')?.appendChild(e)
              const c = getComputedStyle(e).color
              e.remove()
              return c
            }
            const font = (/** @type {Element | null} */ e) => {
              if (!e) return null
              const c = getComputedStyle(e)
              return { size: c.fontSize, lineHeight: c.lineHeight, weight: c.fontWeight, family: first(c.fontFamily), colour: c.color }
            }
            const cut = (/** @type {Element | null} */ e, /** @type {DOMRect} */ tile) => {
              if (!e) return false
              const b = e.getBoundingClientRect()
              return e.scrollWidth > e.clientWidth + 0.5 || getComputedStyle(e).textOverflow === 'ellipsis' || b.right > tile.right + 0.5 || b.left < tile.left - 0.5
            }
            return {
              fg: probe('color: var(--ui-color-foreground)'),
              muted: probe('color: var(--ui-color-foreground-muted)'),
              sans: first(root.getPropertyValue('--ui-font-sans')),
              mono: first(root.getPropertyValue('--ui-font-mono')),
              rows: [...document.querySelectorAll('[role="group"][aria-label="Ranked models"] [data-shown-row]')].map((b) => {
                const box = b.getBoundingClientRect()
                const parts = ['.model-picker-name', '.model-picker-count', '.model-picker-figure'].map((sel) => b.querySelector(sel))
                return { id: b.getAttribute('data-shown-row'), height: Math.round(box.height * 10) / 10, title: font(parts[0] ?? null), count: font(parts[1] ?? null), figure: font(parts[2] ?? null), right: parts[2]?.getBoundingClientRect().right, text: parts[2]?.textContent ?? null, cut: parts.slice(1).map((p) => cut(p ?? null, box)), short: !!parts[0] && parts[0].scrollWidth > parts[0].clientWidth + 1 }
              }),
            }
          })
          heights[w] = [...new Set(got.rows.map((x) => x.height))]
          for (const x of got.rows) {
            const k = own(x.id ?? '') ? totals.get(x.id) : Number.parseFloat(x.text ?? '')
            const cls = k === undefined ? null : inside(k, higherAt) ? 'inside' : 'past'
            if (cls) met[cls]++
            const ok =
              cls !== null &&
              x.figure?.size === '16px' && x.figure.lineHeight === '20.8px' && x.figure.weight === '400' && x.figure.family === got.mono &&
              x.figure.colour === (cls === 'inside' ? got.muted : got.fg) &&
              !/[▲▼]/.test(x.text ?? '▲') &&
              x.title?.size === '13px' && x.title.weight === '500' && x.title.family === got.sans &&
              x.count?.size === '12px' && x.count.family === got.mono && x.count.colour === got.muted &&
              x.right === got.rows[0]?.right && !x.cut.some(Boolean)
            if (!ok) bad.push({ w, ...x, cls })
          }
        }
        // Both classes where the set holds them: the main set's rows are all past the band; the six set has both.
        verdict(
          'perbatch a row\'s figure is the row figure, 16 / 20.8 px mono at 400, muted inside ±2% and in the text colour past it either way, with no glyph; its name 13 px medium, its count 12 px mono and muted; every row one height, every figure whole and at one edge, at 1440',
          bad.length === 0 && Object.values(heights).every((x) => x.length === 1) && met.past > 0 && (set !== 'six' || met.inside > 0),
          { link: name, met, heights, bad: bad.slice(0, 3) },
        )
      }
      // A row pressed by pointer: `pick` written with its id, replacing the address; the row pressed and charted; the same
      // after a reload.
      {
        const page = await open('#releases?metric=tps&show=all')
        const start = await at(page)
        const row = page.locator('[role="group"][aria-label="Ranked models"] [data-shown-row]').nth(2)
        const id = await row.getAttribute('data-shown-row')
        const title = ((await row.locator('.model-picker-name').textContent()) ?? '').trim()
        const count = ((await row.locator('.model-picker-count').textContent()) ?? '').trim()
        await row.click()
        await waitPair(page, `pick=${id}`).catch(() => {})
        await settle(page)
        const now = async () => ({
          hash: (await at(page)).hash,
          pressed: await page.locator('[data-shown-row][aria-pressed="true"]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-shown-row'))),
          heading: await page.locator('[data-batch-bars] h3').textContent(),
          newest: await page.locator('[data-batch-bars] [class~="ui-bar-chart-legend"]').first().textContent(),
        })
        const after = await now()
        const added = (await at(page)).length - start.length
        await page.reload()
        await settle(page)
        const reloaded = await now()
        await page.close()
        const okOne = (/** @type {any} */ x) => valueIn(x.hash, 'pick') === id && x.pressed.length === 1 && x.pressed[0] === id && x.heading === title && x.newest.startsWith(`RNGD ${count}, `)
        verdict('perbatch a press on a row writes pick with its id (model|n), replacing the address; that row pressed and charted, and so after a reload', id !== null && okOne(after) && okOne(reloaded) && added === 0, { id, after, added, reloaded })
      }
      // The row picked stays in the list's view, whole with its ring, when the rows' order or the list's height changes with
      // the pick the same; the page itself doesn't move (Codex on task 4, U2).
      {
        const page = await open('#releases?metric=ttft&show=all', 1280, 720)
        // By the address: the driver's press would scroll the page to the row first.
        const pick = await page.locator('[data-shown-row]').last().getAttribute('data-shown-row')
        await page.evaluate((p) => { location.replace(`#releases?metric=ttft&show=all&pick=${encodeURIComponent(p ?? '')}`) }, pick)
        await settle(page)
        /** @type {{ step: string, ok: boolean, saw: any }[]} */
        const seen = []
        const look = async (/** @type {string} */ step) => {
          await page.waitForTimeout(150)
          const saw = await page.evaluate(() => {
            const row = document.querySelector('.model-picker [aria-pressed="true"]')
            const [r, b] = [row?.getBoundingClientRect(), row?.closest('.model-picker')?.getBoundingClientRect()]
            return { picked: row?.getAttribute('data-shown-row') ?? null, at: [...document.querySelectorAll('[data-shown-row]')].indexOf(row ?? document.body), row: r && [r.top, r.bottom], box: b && [b.top, b.bottom], whole: !!r && !!b && r.top - 3 >= b.top - 0.5 && r.bottom + 3 <= b.bottom + 0.5, page: scrollY + (document.querySelector('[data-region="main"]')?.scrollTop ?? 0) }
          })
          seen.push({ step, ok: saw.whole && saw.picked === pick && saw.page === 0, saw })
        }
        await look('the last row picked')
        const { metric } = (await blob(page)).controls
        for (const m of metric.options.filter((/** @type {any} */ o) => !['tpkw', 'rack', 'users'].includes(o.value))) {
          await choose(page, 'Metric', m.label)
          await settle(page)
          await look(`metric ${m.value}`)
        }
        for (const order of ['Latest release', 'Biggest change (±)', 'Total']) {
          await rankBy(page, order)
          await settle(page)
          await look(`ranked by ${order}`)
        }
        for (const h of [560, 720, 480]) {
          await page.setViewportSize({ width: 1280, height: h })
          await look(`the window ${h} px tall`)
        }
        await page.close()
        verdict('perbatch the row picked stays in the list\'s view, whole with its ring, through every metric\'s order, every ranking and a shorter window, and the page doesn\'t move', seen.length > 8 && new Set(seen.map((x) => x.saw.at)).size > 1 && seen.every((x) => x.ok), seen)
      }
      // The lines under the chart: the "Per batch:" line exactly where the chart does not draw every label in full and
      // draws bars; the readings exactly where it draws no bar, each batch's sentence (from the old page's values), all
      // in view; never both.
      {
        const cases = set === 'six'
          ? [['six: tps, six series', 1440], ['six: tps, six series', 375], ['six: tps, one batch', 1440], ['six: tps, one batch', 375], ['six: tps, batches', 375]]
          : [['metric tps', 1440], ['metric tps', 375], ['pick a multiple on one batch', 1440], ['pick a multiple on one batch', 375], ['pick five series', 375]]
        /** @type {any[]} */
        const seen = []
        for (const [name, w] of /** @type {[string, number][]} */ (cases)) {
          const link = byName(name)
          if (!link) {
            seen.push({ name, w, missing: true, ok: false })
            continue
          }
          const want = expected(link.facts.perBatch)
          const page = await open(link.new, w, 800)
          const d = await readBody(page)
          await page.close()
          const labels = joinedLabels(d.labels)
          const inFull = labels.length === want.length && labels.every((x, i) => x === want[i].label)
          const ok =
            d.bars > 0
              ? d.readings.length === 0 && (inFull ? d.line === null : d.line === `Per batch: ${want.map((/** @type {any} */ g) => g.label).join('; ')}.`)
              : d.line === null && JSON.stringify(d.readings.map((r) => r.text)) === JSON.stringify(want.map((/** @type {any} */ g) => g.line)) && d.readings.every((r) => r.seen)
          seen.push({ name, w, bars: d.bars, inFull, line: d.line, readings: d.readings.length, first: d.readings[0]?.text ?? null, ok })
        }
        verdict(
          'perbatch under the chart: the "Per batch:" line exactly where it draws bars but not every label in full; where it draws no bar, each batch\'s readings as text lines (from the old values), all in view; never both',
          seen.every((x) => x.ok) && seen.some((x) => x.bars === 0) && seen.some((x) => x.bars > 0),
          seen,
        )
        if (set === 'six') {
          const six = seen.filter((x) => x.name === 'six: tps, six series')
          const wide = six.find((x) => x.w === 1440)
          const narrow = six.find((x) => x.w === 375)
          const link = byName('six: tps, six series')
          const values = link ? link.facts.perBatch.groups.flatMap((/** @type {any} */ g) => g.values.filter((/** @type {any} */ v) => v !== null)).length : -1
          verdict(
            'perbatch the six-series chart at 1440 draws every bar; at 375 every batch\'s readings are in view as text',
            link?.facts.perBatch.series.length === 6 && wide?.bars === values && narrow?.bars === 0 && narrow?.readings === link.facts.perBatch.groups.length && narrow.ok,
            { values, wide, narrow },
          )
          // A chart of one batch (Codex #11): the releases named in full in the kit's legend, newest first, and the batch
          // with its multiple drawn in full under its bars, so no "Per batch:" line (kit 0.1.3 draws a one-batch chart
          // with a category title grouped; up to 0.1.2 the releases were under the bars and the batch in the line).
          const one = byName('six: tps, one batch')
          const p = await open(one?.new ?? '#releases', 1440, 1000)
          const d = await readBody(p)
          await p.close()
          const o = one?.facts.perBatch
          const wantLabels = o ? expected(o).map((/** @type {any} */ g) => g.label) : null
          verdict(
            'perbatch a chart of one batch: the releases in full in its legend, newest first, and the batch with its multiple in full under its bars, no "Per batch:" line (Codex #11; kit 0.1.3)',
            !!o && o.groups.length === 1 && JSON.stringify(d.legend) === JSON.stringify(seriesOf(o).map((s) => s.version)) && JSON.stringify(joinedLabels(d.labels)) === JSON.stringify(wantLabels) && /×/.test(wantLabels?.[0] ?? '') && d.line === null,
            { legend: d.legend, names: joinedLabels(d.labels), line: d.line, want: wantLabels },
          )
          // The two-count model's rows, each named with its count (the re-check's New 2), and pick tells them apart.
          const q = await open('#releases?metric=tps&show=all')
          const rowOf = (/** @type {string} */ n) => q.getByRole('button', { name: new RegExp(`^${TWO_COUNTS}, RNGD ×${n}: `) })
          const named = { four: await rowOf('4').count(), eight: await rowOf('8').count() }
          /** @type {unknown[]} */
          const picked = []
          for (const n of ['4', '8']) {
            // A row not named with its count cannot be pressed by that name: the verdict says so, no press is tried.
            if ((await rowOf(n).count()) !== 1) {
              picked.push({ n, pick: null, newest: null, ok: false })
              continue
            }
            await rowOf(n).click()
            await waitPair(q, `pick=${TWO_COUNTS}|${n}`).catch(() => {})
            await settle(q)
            const h = await at(q)
            const newest = ((await q.locator('[data-batch-bars] [class~="ui-bar-chart-legend"]').first().textContent()) ?? '').trim()
            picked.push({ n, pick: valueIn(h.hash, 'pick'), newest, ok: valueIn(h.hash, 'pick') === `${TWO_COUNTS}|${n}` && newest.startsWith(`RNGD ×${n}, `) })
          }
          await q.close()
          verdict(
            `perbatch the two-count model's rows are named with RNGD ×4 and RNGD ×8 (${TWO_COUNTS}), and pick tells them apart`,
            named.four === 1 && named.eight === 1 && picked.every((x) => /** @type {any} */ (x).ok),
            { named, picked },
          )
          // The longest name in the index, at 1280: cut before its count and its figure, whole in a tooltip and over the
          // chart; a name that fits has no tooltip.
          const l = await open('#releases?metric=tps&show=all&q=s6-', 1280, 720)
          const all = /** @type {any[]} */ ((await blob(l)).perBatch.rows)
          const long = all.reduce((a, b) => (b.model.length > a.model.length ? b : a))
          const short = all.reduce((a, b) => (b.model.length < a.model.length ? b : a))
          const tips = async (/** @type {string} */ id) => {
            await l.locator(`[data-shown-row="${id}"]`).hover()
            await l.waitForTimeout(900)
            return l.locator('[role="tooltip"]:visible').allTextContents()
          }
          const saw = { long: long.model, tip: await tips(long.id), short: short.model, none: await tips(short.id), cut: await l.locator(`[data-shown-row="${long.id}"] .model-picker-name`).evaluate((e) => e.scrollWidth > e.clientWidth), heading: /** @type {string | null} */ (null) }
          await l.locator(`[data-shown-row="${long.id}"]`).click()
          await settle(l)
          saw.heading = await l.locator('[data-batch-bars] h3').textContent()
          await l.close()
          verdict('perbatch the longest name in the six set is cut before its count and its figure, whole in a tooltip and over the chart; a name that fits has no tooltip', saw.cut && JSON.stringify(saw.tip) === JSON.stringify([long.model]) && saw.none.length === 0 && saw.heading === long.model, saw)
        }
      }
    }
    // ---- layouts ----------------------------------------------------------------------------------------------------
    // One row per model, count and layout (the user, 24 Dec). s3-releases-layout has ×4 at 3.0 and 4.0 and ×4 tp2-dp2 at
    // 2.0 and 3.0; the old page made one row of the four, 1,208 to 1,413.
    if (parts.includes('layouts')) {
      const M = 's3-releases-layout'
      const LAYOUT = `${M}|4|tp2-dp2`
      /** @type {any[]} */
      const views = []
      for (const [w, h] of [[1440, 900], [1280, 720]]) for (const query of ['?metric=total&show=all', '?slo=10&show=all', '?slo=10&show=all&view=arrows']) {
        const page = await browser.newPage({ viewport: { width: w ?? 0, height: h ?? 0 } })
        page.on('pageerror', (e) => errors.push(e.message))
        await page.goto(`${app.base}#releases${query}`)
        await settle(page)
        const b = await blob(page)
        const perBatch = b.body === 'per-batch'
        const rows = (perBatch ? b.perBatch.rows : b.rows).filter((/** @type {any} */ r) => r.model === M).map((/** @type {any} */ r) => r.id ?? r.key)
        const names = perBatch
          ? await page.locator(`[data-shown-row^="${M}|"]`).evaluateAll((all) => all.map((e) => e.getAttribute('aria-label') ?? ''))
          : [await page.getByRole('rowheader', { name: `${M}, RNGD ×4`, exact: true }).count(), await page.getByRole('rowheader', { name: `${M}, RNGD ×4 tp2-dp2`, exact: true }).count()]
        // The count and its layout as seen, whole: in the list the name gives way to them.
        const shown = await page.evaluate((id) => {
          const e = document.querySelector(`[data-shown-row="${id}"] .model-picker-count, tr[data-row="${id}"] .change-grid-count`)
          if (!e) return null
          const r = document.createRange()
          r.selectNodeContents(e)
          const at = r.getBoundingClientRect()
          const cell = e.getBoundingClientRect()
          return { text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), lines: r.getClientRects().length, whole: at.width > 0 && at.left >= cell.left - 0.5 && at.right <= cell.right + 0.5 && e.scrollWidth <= e.clientWidth + 1 }
        }, LAYOUT)
        views.push({ w, query, body: b.body, rows, names, shown })
        await page.close()
      }
      verdict(
        'layouts the table, the arrows and the list have a row for ×4 and one for ×4 tp2-dp2, each named with its layout, seen whole on one line, at 1440 and 1280',
        views.every((x) => x.rows.length === 2 && x.rows.includes(`${M}|4`) && x.rows.includes(LAYOUT) && x.shown?.text === '×4 tp2-dp2' && x.shown.lines === 1 && x.shown.whole &&
          (x.body === 'per-batch' ? x.names.length === 2 && x.names.some((/** @type {string} */ n) => n.startsWith(`${M}, RNGD ×4: `)) && x.names.some((/** @type {string} */ n) => n.startsWith(`${M}, RNGD ×4 tp2-dp2: `)) : JSON.stringify(x.names) === '[1,1]')),
        views,
      )
      /** @type {any[]} */
      const picks = []
      for (const [pick, count, w] of /** @type {[string, string, number][]} */ ([[`${M}|4`, '×4', 1440], [LAYOUT, '×4 tp2-dp2', 1440], [LAYOUT, '×4 tp2-dp2', 375]])) {
        const page = await browser.newPage({ viewport: { width: w, height: 900 } })
        page.on('pageerror', (e) => errors.push(e.message))
        await page.goto(`${app.base}#releases?metric=total&show=all&pick=${encodeURIComponent(pick)}`)
        await settle(page)
        const b = (await blob(page)).perBatch
        picks.push({
          pick, w, picked: b.pick, runs: b.series.map((/** @type {any} */ s) => s.run),
          legendText: ((await page.locator('[data-batch-bars] [class~="ui-bar-chart-legend"]').first().textContent()) ?? '').replace(/\s+/g, ' ').trim(), want: `RNGD ${count}, `,
          select: w < 960 ? await page.locator('[data-model-picker]').innerText().catch(() => '') : null,
        })
        await page.close()
      }
      verdict(
        'layouts an old link\'s pick opens the default row and one with a layout that row, each chart with its own layout\'s runs alone, the newest series named with it; on a phone the select that stands for the list says the count and its layout',
        picks.every((x) => x.picked === x.pick && x.legendText.startsWith(x.want) && x.runs.length === 2 && x.runs.every((/** @type {string} */ r) => /tp2-dp2/.test(r) === /tp2-dp2/.test(x.pick)) && (x.select === null || /×4 tp2-dp2/.test(x.select))),
        picks,
      )
    }
  } finally {
    if (errors.length) verdict('no page error', false, errors.slice(0, 5))
  }
  return failed ? 1 : 0
})
