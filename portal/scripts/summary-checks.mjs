/// <reference lib="dom" />
// RNGD vs GPU in the browser (slice 5 tasks 6 and 7; layout plan, task 4): the band, the card's bar and the states, the
// ranked bars, the list and its chart, the model search and Featured or All, on the dev server (5181, strictPort) or, with --base, on the site `npm run checks` serves. Exit 1 on
// any FAIL.
//
//   selects   every select of the band and Metric, opened, lists exactly the options of the page's blob, in order, on five
//             links, the GPU split into its hardware and its version; one with nothing to choose keeps its place; and the
//             name and value a browser gives assistive technology for each
//   address   every control, set from the page after arriving from Explorer by the tab: the band's selects, Featured and
//             All, the model search, Metric, SLO, Server power's fields and Rack power, and a row of the list. Each
//             replaces the address (no Back step, D84) and survives a reload on its own; then one Back leaves for Explorer
//   oldlinks  every link of tests/links/summary.txt opened at its old address (task 9): arriving rewrites nothing; the
//             page settles on the controls its new address gives; a Metric change keeps every other key and value
//   arrival   arriving writes nothing (`sentinel=1` and `kw_rngd=4` stay as written), and both survive a control change;
//             from Explorer, the RNGD vs GPU tab carries the kw_ keys and nothing else
//   metric    the SLO for an SLO metric and under Best per side, Rack power only for the rack metric, server power only
//             for a metric that divides by it, on every Text metric and an Embedding one
//   power     Server power on the bar: what its button shows and says, its panel's fields, a typed figure, the rack
//   pooling   Text → Embedding → Text with Best per side keeps dev=best in the address and shows "Same as RNGD" on
//             Embedding (D90)
//   opens     Embedding opens at 16 texts a request on Total TPS and writes nothing; a shape in the address wins, one
//             text included; the shape already shown, picked, is written and stays; Rerank opens where it did
//   stale     the slow-file check. With one run file held back, the settings work and no result worked out for others is
//             ever drawn, no row or chart. With one run file answering 2.5 s late, on both bodies, the spinner shows until
//             it lands, and then the page is the one opened with every file at hand (task 9)
//   keyboard  Tab reaches the band's selects, the bar, the note, the model search and Featured or All (one stop), and with
//             a search the clear button and "N more in All", in order, each with a visible ring; on the per-batch body the
//             list is one stop, then the chart; Down, Up, Home and End pick
//   note      the method note as a hover-and-press panel (feedback round 1 task 5, F13; Codex #11), by pointer, keyboard
//             and touch: harness.mjs noteChecks, shared with Releases
//   narrow    at 375 px nothing is wider than the window in any state; the settings are two lines with "Change", whose
//             sheets work; the list is one select over the chart
//   units     every number written with a unit on the panel is joined to it (U+202F), on four addresses
//   ranked    the ranked bars for assistive technology (Codex #22): the table named by the title; three column heads;
//             each model a row header; the bars and swatches hidden; each value said with its side, count and bound,
//             and the bounds in words, in the accessibility tree; at 375 the scroll box is a named region, a tab stop,
//             and the arrow keys scroll it
//   search    layout plan task 3: the model search, Featured or All and the count under them: search-checks.mjs, shared
//             with Releases
//   names     the model names' type on the rows and in the list, none cut on the rows, one cut in the list whole in a
//             tooltip; the rows' notes on a line of their own, with no "·"; every multiple 16 px mono, in the text colour
//             from 1× and muted below, those of the list at one edge; none where there is no multiple (F19, F28, F29)
//   rows      kit 0.1.2 upgrade (K19): at 1440 and 375 every ranked row whose name is one line is 56 to 57 px (within
//             0.5), none shorter, and the head row keeps the kit's height; every track is its measured length in px, each
//             bar its share of it
//   race      the stale-result race (Codex #24): a run file of comparison A held, B chosen and drawn, then A answers
//             late (or fails late, or Back is pressed while A loads): the page ends showing B, its controls, run IDs,
//             values, rows and chart those of B opened fresh
//   perbatch  the list and the per-batch chart (task 8; Codex #5-#7, #23): buttons in a group, one pressed; a pick replaces
//             the address, survives a reload, keeps focus on its row; a pick Featured hides gives the first row; the
//             chart's arrows read the first and last batch and say "no value" for a gap; "Lower is better." in the footer
//             for TPOT, TTFT and both E2EL; at 1440 every label drawn in full and no per-batch line; at 375 the labels
//             thinned and the line listing every batch; a chart of one batch
//   layouts   a run of a layout that isn't the default (the user, 24 Dec): named after its count in the table's values, seen
//             and said, and in the chart's legend and its keyboard sentence, whole at 1440, 1280 and 375, every track one
//             length; at a count both have, the default is drawn
//   still     nothing moves (0 px) whatever is chosen, at 1440×900 and 1280×720; the bar is one row (layout plan, task 4)
//   empty     with nothing ranked: no search and no switch, their place kept, and a line that is true by the site's index;
//             a rack too small for a side's server says which side doesn't fit
//   focus     focus held by a control that goes when the run files land is handed to one still there: field-checks.mjs
//   typed     a figure typed that equals the one shown is written; every + and − says what it changes: field-checks.mjs
//
//   node scripts/summary-checks.mjs                       every check, on the dev server
//   node scripts/summary-checks.mjs --base <url>          against an app already served there
//   node scripts/summary-checks.mjs --only power,stale    only the checks named
import { explorerApp, launch, noteChecks, openNote, printVerdict, run, unitGaps } from './harness.mjs'
import { openSummary, readSummaryLinks, SUMMARY_LINK_COUNT } from './summary-old.mjs'
import { searchChecks } from './search-checks.mjs'
import { focusChecks, typedChecks } from './field-checks.mjs'
import { drawnSummary, NEW_READY, readBatches } from './summary-page.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PARTS = ['selects', 'address', 'retyped', 'oldlinks', 'arrival', 'metric', 'power', 'pooling', 'opens', 'stale', 'race', 'keyboard', 'note', 'narrow', 'units', 'ranked', 'search', 'names', 'rows', 'perbatch', 'layouts', 'still', 'empty', 'focus', 'typed']
// The ranked table's head row, as the kit draws it at its default size, by window width (measured on kit 0.1.0,
// 17 Dec; at 375 a head wraps): `rows` holds that the room added to the body rows (K19) never reaches the head.
const RANKED_HEAD = /** @type {Record<number, number>} */ ({ 1440: 36, 375: 39.69 })
// The ranked rows' track, in px (feedback round 1 task 11c; the addendum's Codex call #11): at 1440 what the three fixed
// columns leave of a card as wide as the page (layout plan, task 4); at 375 of the table's 38rem, which scrolls in its box. Both on this site, whose index has a layout, so the values have room for one. A bar's length is a share of the track, so the share alone cannot see the track shrink.
const RANKED_TRACK = /** @type {Record<number, number>} */ ({ 1440: 678.25, 375: 149.77 })

// What says the runs are loading, by its own name (the count's line is a status too), and the ranked table (Codex on task 4, C6).
const LOADING_STATUS = '[data-region="main"] [role="status"][aria-label="Loading the data"]'
const RANKED = 'table.ranked-bars'
// The band's six selects, as places() names them.
const BAND = ['task', 'scen', 'rngd', 'hw', 'ver', 'dev']

// Server power figures a reader can type, longer in words than the defaults (Codex on task 4, U4).
const TYPED = ['metric=tpkw&kw_rngd=3.25', 'metric=rack&rack=13.5', 'metric=rack&kw_rngd=3.25&kw_rtx=10.25&rack=13.5', 'metric=rack&kw_rngd=12.75&kw_rtx=10.25&rack=42.25']

/**
 * In the page: the chart's legend words that aren't seen whole. A legend cut inside its own box keeps its text and makes
 * the page no wider, so the drawn words are held to every box that clips them (Codex, 25 Dec): the drawing and each box
 * around it that hides what runs past, up to the chart's own; past that by width alone, since the page scrolls. The kit
 * may write a name on two lines, and no name may run into the next.
 */
function legendCut() {
  const legends = [...document.querySelectorAll('[data-batch-bars] [class~="ui-bar-chart-legend"]')]
  /** @type {string[]} */
  const off = []
  const inkOf = (/** @type {Element} */ e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()].filter((x) => x.width > 0) }
  const inks = legends.map(inkOf)
  legends.forEach((g, i) => {
    const name = (g.textContent ?? '').trim()
    const ink = inks[i] ?? []
    if (!ink.length || !g.checkVisibility({ opacityProperty: true, visibilityProperty: true })) off.push(`${name}: not drawn`)
    let inChart = true
    for (let e = /** @type {Element | null} */ (g); e && e !== document.body; e = e.parentElement) {
      const c = getComputedStyle(e)
      if (c.clipPath !== 'none') off.push(`${name}: clipped by a path on ${e.getAttribute('class')}`)
      const drawing = e.tagName.toLowerCase() === 'svg'
      const b = e.getBoundingClientRect()
      const across = drawing || (c.overflowX !== 'visible' && b.width > 0)
      const down = inChart && (drawing || (c.overflowY !== 'visible' && b.height > 0))
      for (const r of ink) if ((across && (r.left < b.left - 0.5 || r.right > b.right + 0.5)) || (down && (r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5))) off.push(`${name}: ${Math.round(r.left)} to ${Math.round(r.right)} px, ${Math.round(r.top)} to ${Math.round(r.bottom)} down, in ${e.getAttribute('class')} of ${[b.left, b.right, b.top, b.bottom].map(Math.round).join(' ')}`)
      if (e.matches('[data-batch-bars]')) inChart = false
    }
    for (const other of inks.slice(i + 1).flat()) if (ink.some((r) => r.left < other.right && other.left < r.right && r.top < other.bottom - 3 && other.top < r.bottom - 3)) off.push(`${name}: under the next name`)
  })
  return { drawn: legends.length, off: [...new Set(off)] }
}

/**
 * In the page: where each part of RNGD vs GPU is, a part not drawn by the place kept for it, and what should be there by
 * the page's own facts. The region is read at the top of its scroll.
 */
function places() {
  const host = document.querySelector('[data-summary]')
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
  const choice = (/** @type {string} */ key) => (c.setup ?? []).flatMap((/** @type {any} */ g) => g.controls).find((/** @type {any} */ x) => x.key === key)?.options.length > 0
  for (const key of ['task', 'scen', 'rngd', 'hw', 'ver', 'dev']) {
    if (!choice(key)) kept.push(key)
    put(key, find(choice(key) ? `[data-setup] [data-control="${key}"]` : `[data-setup] [data-not-drawn="${key}"]`))
  }
  put('metric', find('[role="toolbar"] [data-control="metric"]'))
  if (!c.slo) kept.push('slo')
  put('slo', c.slo ? find('[role="toolbar"] [data-control="slo"]')?.closest('.inline-number') : find('[role="toolbar"] [data-not-drawn="slo"]'))
  if (!c.power) kept.push('power')
  if (!c.power && find('[data-control="power"]')) missing.push('power is drawn where nothing uses it')
  put('power', find(c.power ? '[role="toolbar"] [data-control="power"]' : '[role="toolbar"] [data-not-drawn="power"]'))
  const none = facts.state === 'no-results' || facts.list?.empty === 'none-ranked'
  put('note', find(facts.state === 'no-results' ? '[role="toolbar"] [data-not-drawn="note"] .method-note-trigger' : '[data-method-note]'))
  if (none) kept.push('search')
  put('search', find(none ? '[data-not-drawn="q show"] .model-search-row' : '[data-model-search] .model-search-row'))
  put('count', find(none ? '[data-not-drawn="q show"] .model-search-count' : '[data-model-count]'))
  if (!none) put('field', find('[data-model-search] .model-search-field'))
  if (!none && c.show) put('switch', find('[data-model-search] [data-control="show"]'))
  put('bar', find('[role="toolbar"]'))
  put('card', find('[data-region="main"] .ui-card'))
  const card = boxes['card']
  if (card) boxes['card'] = { ...card, h: 0 }
  // The result: the table's columns, or the list and the chart; the footer under a chart.
  const table = find('table.ranked-bars')
  if (table) [...table.querySelectorAll('thead th')].forEach((th, i) => put(`column ${i + 1}`, th))
  const chart = find('[data-summary-chart]')
  if (chart) {
    put('list', find('.model-picker'))
    put('chart', chart)
    put('chart plot', find('.batch-bars-host'), !facts.perBatch?.empty)
    put('footer', find('.batch-bars-foot'))
  }
  const result = table ? 'table' : chart ? 'chart' : find('[data-summary-empty]') ? 'empty' : facts.state === 'loading' ? 'loading' : /match$/.test(facts.list?.empty ?? '') ? 'no match' : 'nothing found'
  const mid = (/** @type {string} */ k) => (boxes[k] ? boxes[k].y + boxes[k].h / 2 : null)
  const mids = ['metric', 'slo', 'power', 'note'].map(mid).filter((y) => y !== null)
  // The lines under a chart, as tall as they are drawn: what the footer's kept room must hold.
  const lines = [...document.querySelectorAll('.batch-bars-foot > *')].map((e) => e.getBoundingClientRect())
  const foot = lines.length ? Math.max(...lines.map((b) => b.bottom)) - Math.min(...lines.map((b) => b.top)) : 0
  return { boxes, missing, kept, result, foot, task: c.task?.value ?? '', scrolled: main?.scrollTop ?? 0, oneRow: Math.max(...mids) - Math.min(...mids) <= 4, room: innerWidth - Math.max(...['task', 'scen', 'rngd', 'hw', 'ver', 'dev', 'note'].map((k) => (boxes[k] ? boxes[k].x + boxes[k].w : 0))) }
}

await run(async () => {
  const args = process.argv.slice(2)
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args.splice(onlyAt, 2)[1] ?? '').split(',') : PARTS
  const unknown = parts.filter((p) => !PARTS.includes(p))
  if (unknown.length) throw new Error(`--only takes ${PARTS.join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  /** @type {string[]} */
  const errors = []
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(app.base + hash)
    await settle(page)
    return page
  }
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
    await page.waitForTimeout(250)
  }
  /** @param {Page} page @returns {Promise<Record<string, any>>} */
  const blob = (page) => page.evaluate(() => JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}'))
  /** @param {Page} page */
  const at = (page) => page.evaluate(() => ({ hash: location.hash, length: history.length }))
  /** What a reader sees of a drawn page: the blob's controls, rows and per-batch body, the tiles and the chart. @param {import('./summary-page.mjs').DrawnSummary} d */
  const drawnOf = (d) => ({ controls: d.blob.controls, total: d.blob.total, rows: d.blob.rows, perBatch: d.blob.perBatch, ranked: d.ranked?.rows, tiles: d.perBatch?.tiles, labels: d.perBatch?.labels, search: d.panel?.search })
  /** @param {Page} page @param {string} what */
  const waitHash = (page, what) => page.waitForFunction((w) => location.hash.includes(w), what, { timeout: 5000 })
  /** The address's own value of a key, decoded (`kw_rngd` is not `rngd`). @param {string} hash @param {string} key */
  const valueIn = (hash, key) => new URLSearchParams(hash.split('?').slice(1).join('?')).get(key)
  /** Whether the address holds exactly `key=value` (decoded). Task 10, Codex code review 6: a substring test took
   *  `kw_rngd=4` for `rngd=`. @param {string} hash @param {string} pair */
  const holds = (hash, pair) => {
    const i = pair.indexOf('=')
    return valueIn(hash, pair.slice(0, i)) === pair.slice(i + 1)
  }
  /** @param {Page} page @param {string} pair */
  const waitPair = (page, pair) =>
    page.waitForFunction(
      (p) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get(p.slice(0, p.indexOf('='))) === p.slice(p.indexOf('=') + 1),
      pair,
      { timeout: 5000 },
    )
  /** A select, opened by pointer, an option picked by its words. @param {Page} page @param {string} name @param {string} option */
  const choose = async (page, name, option) => {
    await page.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  /** Featured or All, pressed by the pointer at its centre, as a reader presses. @param {Page} page @param {string} name */
  const chip = async (page, name) => {
    const target = page.locator('[data-control="show"]').getByRole('radio', { name, exact: true })
    // A reader scrolls to the switch first where they are out of sight (below 60rem the page scrolls).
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

  /** A figure typed into server power's panel, opened from its button on the bar and closed again. @param {Page} page @param {string} name @param {string} value */
  const powerTo = async (page, name, value) => {
    await page.locator('[data-control="power"]').click()
    const field = page.locator('.power-control-panel').getByRole('spinbutton', { name, exact: true })
    await field.fill(value)
    await field.press('Enter')
    await page.keyboard.press('Escape')
  }

  try {
    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      const links = ['#summary', '#summary?show=all', '#summary?task=embedding', '#summary?gpu=H100-80GB-HBM3%7Cvllm%7C0.12.0&metric=tps', '#summary?task=embedding&scen=256%2F0%234']
      const { gpuChoice } = await app.load('/src/domain/summary/setup.ts')
      /** @type {unknown[]} */
      const bad = []
      let opened = 0
      for (const hash of links) {
        const page = await open(hash)
        const b = await blob(page)
        const c = b.controls
        const [rngd, gpu, dev] = c.compare
        // The GPU split into its hardware and its version (A12), both from the one list the address holds.
        const split = gpuChoice({ gpu: gpu.value || undefined, gpuChoices: gpu.options, gpuHardware: gpu.value.replace(/^hw:/, '').split('|')[0] || undefined })
        const want = [
          ['Task', c.task], [c.shape.label, c.shape],
          ['furiosa-llm', { value: rngd.value, options: rngd.options.map((/** @type {any} */ o) => ({ ...o, label: o.label.replace(/^RNGD, furiosa-llm /, '') })) }],
          ['GPU', split.hw], ['vLLM', split.version], ['Devices', dev], ['Metric', c.metric],
        ]
        const chips = await page.locator('[data-control="show"] [role="radio"]').evaluateAll((xs) => xs.map((x) => [x.textContent, x.getAttribute('aria-checked')]))
        const wantChips = c.show && b.state !== 'no-results' ? c.show.options.map((/** @type {any} */ o) => [o.label, String(o.value === c.show.value)]) : []
        const names = await page.getByRole('combobox').evaluateAll((xs) => xs.map((x) => x.getAttribute('aria-label')))
        const wantNames = want.filter(([, x]) => x.options.length).map(([n]) => n)
        if (JSON.stringify(chips) !== JSON.stringify(wantChips) || JSON.stringify(names) !== JSON.stringify(wantNames)) bad.push({ hash, chips, wantChips, names, wantNames })
        for (const [name, control] of /** @type {[string, any][]} */ (want)) {
          const trigger = page.getByRole('combobox', { name, exact: true })
          if (!control.options.length) {
            // Nothing to choose: its place is kept, with nothing to use.
            const kept = await page.locator('[data-not-drawn="rngd"]').boundingBox()
            if ((await trigger.count()) || !kept || kept.width < 100) bad.push({ hash, name, kept, saw: 'drawn with no option, or no place kept' })
            continue
          }
          await trigger.click()
          const list = page.getByRole('listbox', { name, exact: true })
          await list.waitFor({ timeout: 3000 })
          const drawn = await list.getByRole('option').allTextContents()
          const selected = await list.locator('[role="option"][aria-selected="true"]').allTextContents()
          opened++
          const wantLabels = control.options.map((/** @type {any} */ o) => o.label)
          const wantSelected = control.options.filter((/** @type {any} */ o) => o.value === control.value).map((/** @type {any} */ o) => o.label)
          if (JSON.stringify(drawn) !== JSON.stringify(wantLabels) || JSON.stringify(selected) !== JSON.stringify(wantSelected)) bad.push({ hash, name, drawn, want: wantLabels, selected, wantSelected })
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
        await page.close()
      }
      verdict('selects every select of the band and Metric, opened, lists the blob\'s options in order with the value selected (5 links); one with nothing to choose keeps its place, not drawn; Featured or All as the blob\'s', bad.length === 0 && opened === 34, { opened, bad })
      // What a browser gives assistive technology for each: its name once, and the value it shows (kit ask K108: a label
      // inside a trigger is no name by itself, since a combobox takes none from its content).
      const page = await open('#summary')
      const d = await page.evaluate(drawnSummary)
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const tree = nodes.filter((n) => !n.ignored && n.role?.value === 'combobox').map((n) => [String(n.name?.value ?? ''), String(n.value?.value ?? '').replace(/\s+/g, ' ').trim()])
      const button = nodes.find((n) => !n.ignored && n.role?.value === 'button' && /^Server power/.test(String(n.name?.value ?? '')))
      const drawnPairs = [...d.controls, ...d.bar.filter((x) => x.kind === 'select')].map((x) => [x.name, x.shown])
      const names = d.controls.map((x) => x.label)
      await page.close()
      verdict('selects in the accessibility tree each select has its name, said once, and the value it shows, and Server power its figures with the GPU\'s own name (K108; not read with a screen reader)', JSON.stringify(tree) === JSON.stringify(drawnPairs) && tree.length === 7 && JSON.stringify(names) === JSON.stringify(['Task', 'Shape', 'furiosa-llm', 'GPU', 'vLLM', 'Devices']) && String(button?.name?.value ?? '').replace(/\u202f/g, ' ') === 'Server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW', { tree, drawnPairs, power: button?.name?.value })
    }

    // ---- address ------------------------------------------------------------------------------------------------
    if (parts.includes('address')) {
      // Arrive from Explorer by the tab (one entry pushed), then every control: each replaces, each survives a reload
      // on its own, and one Back at the end goes back to Explorer.
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(`${app.base}#explorer`)
      await page.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
      await page.getByRole('tab', { name: 'RNGD vs GPU' }).click()
      await settle(page)
      const start = await at(page)
      /** What a reload must keep: the controls, the rows, the pick. @param {Record<string, any>} b */
      const kept = (b) => JSON.stringify([b.controls, b.total, (b.rows ?? []).map((/** @type {any} */ r) => r.model), b.perBatch?.pick ?? null])
      /** @type {{ step: string, hash: string, added: number, reloaded: boolean }[]} */
      const steps = []
      // `pair` is the exact key and value the control must write, decoded.
      const step = async (/** @type {string} */ name, /** @type {string} */ pair, /** @type {() => Promise<void>} */ act) => {
        await act()
        await waitPair(page, pair).catch(() => {})
        await settle(page)
        const now = await at(page)
        const before = kept(await blob(page))
        await page.reload()
        await settle(page)
        const again = await at(page)
        steps.push({ step: name, hash: now.hash, added: now.length - start.length, reloaded: again.hash === now.hash && kept(await blob(page)) === before && holds(now.hash, pair) })
      }
      await step('Featured, already shown', 'show=featured', () => chip(page, 'Featured'))
      await step('All', 'show=all', () => chip(page, 'All'))
      await step('the model search', 'q=-', () => page.locator('[data-control="q"]').fill('-'))
      await step('Metric (to a per-batch metric)', 'metric=tps', () => choose(page, 'Metric', 'Output TPS'))
      const tile = page.locator('[data-shown-row][aria-pressed="false"]').first()
      const other = await tile.getAttribute('data-shown-row', { timeout: 5000 }).catch(() => null)
      await step('a row of the list', `pick=${other ?? '(no tile)'}`, () => tile.click({ timeout: 5000 }).catch(() => {}))
      await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
      await step('SLO', 'slo=15', () => type(page, 'SLO', '15'))
      await step('Rack power', 'rack=13.5', () => powerTo(page, 'Rack power', '13.5'))
      await step('server power, RNGD', 'kw_rngd=4', () => powerTo(page, 'RNGD', '4'))
      await step('server power, RTX PRO 6000', 'kw_rtx=8', () => powerTo(page, 'RTX PRO 6000', '8'))
      await step('furiosa-llm', 'rngd=RNGD|furiosa-llm|2026.3.0', () => choose(page, 'furiosa-llm', '2026.3.0'))
      await step('vLLM', 'gpu=RTX-PRO-6000|vllm|0.12.0', () => choose(page, 'vLLM', '0.12.0'))
      // Another GPU that has the version keeps it (A13); the version set back to the newest is written too.
      await step('GPU', 'gpu=H100-80GB-HBM3|vllm|0.12.0', () => choose(page, 'GPU', 'H100 80GB HBM3'))
      await step('vLLM, newest per model', 'gpu=hw:H100-80GB-HBM3', () => choose(page, 'vLLM', 'Newest per model'))
      await step('Devices', 'dev=4', () => choose(page, 'Devices', '×4 both sides'))
      await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
      await step('Task', 'task=image-text', () => choose(page, 'Task', 'Image + text'))
      const end = await at(page)
      // Back: no control added a step, so one Back leaves the page for Explorer.
      await page.goBack()
      await page.waitForTimeout(800)
      const back = await at(page)
      const all = ['rngd=RNGD|furiosa-llm|2026.3.0', 'gpu=hw:H100-80GB-HBM3', 'dev=4', 'show=all', 'q=-', 'metric=rack', 'slo=15', 'rack=13.5', 'kw_rngd=4', 'kw_rtx=8', 'scen=128/128', 'task=image-text', `pick=${other}`].every((k) => holds(end.hash, k))
      verdict(
        'address every control replaces the address (no Back step) and survives a reload; one Back then leaves for Explorer',
        steps.length === 17 && steps.every((x) => x.added === 0 && x.reloaded) && all && back.hash.startsWith('#explorer'),
        { steps: steps.map((x) => `${x.step}: ${x.added === 0 ? 'replace' : `+${x.added}`}, ${x.reloaded ? 'kept on reload' : 'NOT kept on reload'}`), end: end.hash, back: back.hash },
      )
      await page.close()
    }

    // ---- focus, typed (field-checks.mjs) ------------------------------------------------------------------------
    if (parts.includes('focus')) await focusChecks({ browser, base: app.base, name: 'summary', ready: NEW_READY, verdict, errors })
    if (parts.includes('typed')) await typedChecks({ browser, base: app.base, name: 'summary', ready: NEW_READY, verdict, errors })

    // ---- retyped -----------------------------------------------------------------------------------------------
    if (parts.includes('retyped')) {
      // Task 10, Codex code review 1: a figure retyped as it already is (key by key, as a reader types) and left, then
      // another control changes the address, then a step by the field's + button. The step is not typed, so it is
      // written; before the fix the typed address stayed and the step was dropped. The guard it must not break (a
      // figure typed, Back, then the field left is not written) is Explorer's `explorer-options` drafts check.
      const page = await open('#summary')
      const field = page.getByRole('spinbutton', { name: 'SLO', exact: true })
      const was = await field.inputValue()
      await field.click()
      await field.press('ControlOrMeta+A')
      await page.keyboard.type(was, { delay: 30 })
      await field.press('Enter')
      await field.press('Tab')
      // Another control: All.
      await chip(page, 'All')
      await waitPair(page, 'show=all').catch(() => {})
      await settle(page)
      await field.locator('xpath=ancestor::*[@data-slot="number-field"][1]').getByRole('button', { name: 'Increase' }).click()
      const want = `slo=${Number(was) + 1}`
      await waitPair(page, want).catch(() => {})
      const now = await at(page)
      const shown = await field.inputValue()
      verdict('retyped a figure retyped as it is and left, then another control, then a step by +: the step is written', holds(now.hash, want) && shown === String(Number(was) + 1), { was, shown, hash: now.hash, want })
      await page.close()
    }

    // ---- old links ----------------------------------------------------------------------------------------------
    if (parts.includes('oldlinks')) {
      const links = readSummaryLinks()
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      const pairs = (/** @type {string} */ hash) => [...new URLSearchParams(hash.split('?').slice(1).join('?'))]
      const controls = async () => JSON.stringify((await blob(page)).controls)
      /** @type {unknown[]} */
      const bad = []
      let changed = 0
      for (const link of links) {
        await openSummary(page, app.base, link.old, link.featured, NEW_READY)
        await page.waitForTimeout(150)
        const arrived = await at(page)
        const mine = await controls()
        let want = mine
        if (link.new !== link.old) {
          await openSummary(page, app.base, link.new, link.featured, NEW_READY)
          await page.waitForTimeout(150)
          want = await controls()
          await openSummary(page, app.base, link.old, link.featured, NEW_READY)
          await page.waitForTimeout(150)
        }
        // A Metric change: every other key of the old link stays, with its value.
        const b = await blob(page)
        const other = b.controls.metric.options.find((/** @type {any} */ o) => o.value !== b.controls.metric.value)
        const length = (await at(page)).length
        await choose(page, 'Metric', other.label)
        await waitHash(page, `metric=${other.value}`).catch(() => {})
        const after = await at(page)
        const left = pairs(link.old).filter(([k]) => k !== 'metric')
        const now = pairs(after.hash)
        const lost = left.filter(([k, v]) => !now.some(([k2, v2]) => k2 === k && v2 === v))
        changed++
        if (arrived.hash !== link.old || mine !== want || lost.length || after.length !== length || !after.hash.includes(`metric=${other.value}`)) {
          bad.push({ link: link.name, arrived: arrived.hash === link.old ? 'as written' : arrived.hash, sameControls: mine === want, lost, after: after.hash, added: after.length - length })
        }
      }
      await page.close()
      verdict(
        `oldlinks every old link (${links.length}): arriving rewrites nothing, the controls are those of its new address, and a Metric change keeps every other key and value (no Back step)`,
        links.length === SUMMARY_LINK_COUNT && changed === links.length && bad.length === 0,
        { links: links.length, changed, bad: bad.slice(0, 8), more: Math.max(0, bad.length - 8) },
      )
    }

    // ---- arrival ------------------------------------------------------------------------------------------------
    if (parts.includes('arrival')) {
      const page = await open('#summary?sentinel=1&kw_rngd=4')
      const arrived = await at(page)
      await choose(page, 'Metric', 'Output TPS')
      await waitHash(page, 'metric=tps')
      const changed = await at(page)
      await page.close()
      // From Explorer: the tab carries the kw_ keys (the router's rule), and the page adds nothing.
      const ex = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      await ex.goto(`${app.base}#explorer?kw_rtx=8&model=x`)
      await ex.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
      await ex.getByRole('tab', { name: 'RNGD vs GPU' }).click()
      await settle(ex)
      const tab = await at(ex)
      await ex.close()
      const ok =
        arrived.hash === '#summary?sentinel=1&kw_rngd=4' &&
        changed.length === arrived.length &&
        /sentinel=1/.test(changed.hash) && /kw_rngd=4/.test(changed.hash) && /metric=tps/.test(changed.hash) &&
        tab.hash === '#summary?kw_rtx=8'
      verdict('arrival arriving writes nothing; sentinel=1 and kw_rngd=4 survive a control change; the tab from Explorer carries only kw_ keys', ok, { arrived: arrived.hash, changed: changed.hash, fromExplorer: tab.hash })
    }

    // ---- metric -------------------------------------------------------------------------------------------------
    if (parts.includes('metric')) {
      const { runMetricsFor } = await app.load('/src/domain/run-metrics.ts')
      /** @type {unknown[]} */
      const seen = []
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      const states = [...runMetricsFor('text').flatMap((/** @type {any} */ m) => [['task=text', m], ['task=text&dev=best', m]]), ['task=embedding', runMetricsFor('embedding')[0]]]
      for (const [query, m] of states) {
        await page.goto('about:blank')
        await page.goto(`${app.base}#summary?${query}&metric=${m.id}`)
        await settle(page)
        const d = await page.evaluate(drawnSummary)
        const shown = { slo: d.bar.some((c) => c.key === 'slo'), rack: / rack /.test(` ${d.power?.face.replace(/,/g, '')} `), power: d.power !== null }
        // "Best per side" picks each side's count by TPS per kW at the SLO whatever the metric, so the SLO shows there too;
        // server power scales every count of a side alike, so it doesn't (Codex on the plan, #3).
        const best = new URLSearchParams(query).get('dev') === 'best'
        const want = { slo: m.uses.slo || best, rack: m.uses.rack, power: m.uses.serverPower }
        const places = d.notDrawn.includes('slo') === !want.slo
        seen.push({ query, metric: m.id, ...shown, notDrawn: d.notDrawn, ok: JSON.stringify(shown) === JSON.stringify(want) && places })
      }
      await page.close()
      verdict('metric the SLO, Rack power and server power show exactly where they are used (every Text metric, as RNGD\'s count and at each side\'s best, and an Embedding one); the place of an SLO not drawn is kept', seen.every((x) => /** @type {any} */ (x).ok) && seen.length >= 21, seen)
    }

    // ---- power --------------------------------------------------------------------------------------------------
    // Server power on the bar (layout plan, task 4): a button that says the figures in use, the GPU as "GPU"; its panel has
    // a field per hardware compared, by its own name, and the rack's for the rack metric. A typed figure shows on the
    // button and in its field, survives a reload, and a metric change that keeps the button keeps it.
    if (parts.includes('power')) {
      const page = await open('#summary')
      const read = async () => {
        await page.locator('[data-control="power"]').click()
        await page.waitForTimeout(150)
        const p = (await page.evaluate(drawnSummary)).power
        const drawn = await page.locator('.power-control-panel .ui-field').evaluateAll((xs) => xs.length > 0 && xs.every((x) => x.checkVisibility()))
        await page.keyboard.press('Escape')
        await page.waitForTimeout(150)
        const closed = (await page.evaluate(drawnSummary)).power
        const w = (await page.locator('[data-control="power"]').boundingBox())?.width
        return { face: p?.face, said: p?.said, open: p?.open, drawn, closed: closed?.open === false, rows: p?.fields.map((f, i) => `${f.label} ${f.value} ${p.units[i]}`), w }
      }
      const first = await read()
      await powerTo(page, 'RTX PRO 6000', '8')
      await waitHash(page, 'kw_rtx=8')
      await page.reload()
      await settle(page)
      const reloaded = await read()
      await choose(page, 'Metric', 'Users per rack at SLO')
      await waitHash(page, 'metric=rack')
      await settle(page)
      const rack = await read()
      const is = (/** @type {Awaited<ReturnType<typeof read>>} */ x, /** @type {string} */ face, /** @type {string[]} */ rows) => x.face === face && x.said === `Server power, ${face.replace('GPU', 'RTX PRO 6000').replace(/ (?=[\d.]+ kW)/g, ': ')}` && x.open === true && x.closed && x.drawn && JSON.stringify(x.rows) === JSON.stringify(rows)
      const ok = is(first, 'RNGD 3 kW, GPU 6.5 kW', ['RNGD 3 kW', 'RTX PRO 6000 6.5 kW']) && is(reloaded, 'RNGD 3 kW, GPU 8 kW', ['RNGD 3 kW', 'RTX PRO 6000 8 kW']) && is(rack, 'RNGD 3 kW, GPU 8 kW, rack 15 kW', ['RNGD 3 kW', 'RTX PRO 6000 8 kW', 'Rack power 15 kW']) && first.w === rack.w && first.w === reloaded.w
      verdict('power Server power on the bar says each figure in use, its panel has a field for each with "kW"; a typed figure shows on both after a reload and a metric change; the rack comes with its metric, the button keeping its width', ok, { first, reloaded, rack })
      await page.close()
    }

    // ---- pooling ------------------------------------------------------------------------------------------------
    if (parts.includes('pooling')) {
      const page = await open('#summary?dev=best')
      const devices = async () => (await page.evaluate(drawnSummary)).controls.find((c) => c.key === 'dev')?.shown
      const onText = await devices()
      await choose(page, 'Task', 'Embedding')
      await waitHash(page, 'task=embedding')
      await settle(page)
      const onEmbedding = { hash: (await at(page)).hash, devices: await devices(), applied: (await blob(page)).controls.compare[2].value }
      await choose(page, 'Task', 'Text')
      await waitHash(page, 'task=text')
      await settle(page)
      const back = { hash: (await at(page)).hash, devices: await devices() }
      const ok = onText === 'Best per side' && /dev=best/.test(onEmbedding.hash) && onEmbedding.devices === 'Same as RNGD' && onEmbedding.applied === 'match' && /dev=best/.test(back.hash) && back.devices === 'Best per side'
      verdict('pooling Text → Embedding → Text with Best per side: dev=best stays in the address, Embedding shows "Same as RNGD"', ok, { onText, onEmbedding, back })
      await page.close()
    }

    // ---- opens --------------------------------------------------------------------------------------------------
    if (parts.includes('opens')) {
      /** What a page opened on. @param {Page} page */
      const state = async (page) => {
        const b = await blob(page)
        return { hash: (await at(page)).hash, shape: b.controls.shape.value, metric: b.controls.metric.value, tiles: (await page.evaluate(drawnSummary)).perBatch?.tiles.length ?? 0 }
      }
      const page = await open('#summary?task=embedding')
      const plain = await state(page)
      const { shape } = (await blob(page)).controls
      await choose(page, shape.label, shape.options.find((/** @type {any} */ o) => o.value === plain.shape)?.label)
      await page.waitForTimeout(300)
      const picked = await state(page)
      await page.reload()
      await settle(page)
      const reloaded = await state(page)
      await page.close()
      const named = await open('#summary?task=embedding&scen=512%2F0%231')
      const one = await state(named)
      await named.close()
      const other = await open('#summary?task=rerank')
      const rerank = await state(other)
      await other.close()
      const saw = { plain, picked, reloaded, one, rerank }
      verdict('opens Embedding opens at 16 texts a request on Total TPS, with tiles drawn, and writes nothing; Rerank opens at 512 tokens and 10 documents as before',
        plain.shape === '512/0#16' && plain.metric === 'etps' && plain.tiles > 0 && plain.hash === '#summary?task=embedding' && rerank.shape === '512/0#10', saw)
      verdict('opens a shape in the address wins, one text a request included; the shape already shown, picked, is written and stays after a reload',
        one.shape === '512/0#1' && valueIn(picked.hash, 'scen') === '512/0#16' && picked.shape === '512/0#16' && reloaded.shape === '512/0#16' && valueIn(reloaded.hash, 'scen') === '512/0#16', saw)
    }

    // ---- stale --------------------------------------------------------------------------------------------------
    if (parts.includes('stale')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      page.on('pageerror', (e) => errors.push(e.message))
      // One run file of the default Text comparison never answers.
      const held = 'RNGD_8_furiosa-llm_2026.4.0--baseline--text--Qwen3.6-27B-FP8'
      /** @type {string[]} */
      const asked = []
      await page.route('**/data/runs/*.json', (route) => {
        const url = route.request().url()
        if (url.includes(held)) {
          asked.push(url)
          return // held: never answered
        }
        return route.continue()
      })
      await page.goto(`${app.base}#summary`)
      await page.waitForSelector('[data-summary]')
      await page.waitForTimeout(1500)
      const state = async () => {
        const b = await blob(page)
        return {
          state: b.state, total: b.total, rows: b.rows.length, ranked: await page.locator(RANKED).count(),
          tiles: await page.locator('[data-shown-row]').count(), chart: await page.locator('[data-batch-bars]').count(),
          spinner: await page.locator(LOADING_STATUS).filter({ visible: true }).count(),
        }
      }
      const waiting = await state()
      // The column works while it waits: Metric (the same files), then Task (other files, all answered).
      await choose(page, 'Metric', 'Output TPS')
      await waitHash(page, 'metric=tps')
      await page.waitForTimeout(500)
      const otherMetric = await state()
      await choose(page, 'Task', 'Embedding')
      await waitHash(page, 'task=embedding')
      await settle(page)
      const embedding = await state()
      await choose(page, 'Task', 'Text')
      await waitHash(page, 'task=text')
      await page.waitForTimeout(1000)
      const textAgain = await state()
      const none = (/** @type {any} */ s) => s.state === 'loading' && s.total === null && s.rows === 0 && s.ranked === 0 && s.tiles === 0 && s.chart === 0 && s.spinner > 0
      const ok = asked.length > 0 && none(waiting) && none(otherMetric) && embedding.state === 'ready' && embedding.total > 0 && embedding.spinner === 0 && none(textAgain)
      verdict('stale with a run file held back the column works and the panel waits; no row, tile or chart worked out for other controls is drawn', ok, { held: asked.length, waiting, otherMetric, embedding, textAgain })
      await page.close()
      // A slow file (task 9): it answers 2.5 s late, on the ranked body and on the per-batch one. Until it lands the
      // panel shows the spinner and nothing else; then the page is the one opened with every file at hand.
      /** @type {unknown[]} */
      const slow = []
      for (const hash of ['#summary', '#summary?metric=tps']) {
        const fresh = await open(hash)
        const want = JSON.stringify(drawnOf(await fresh.evaluate(drawnSummary)))
        await fresh.close()
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        p.on('pageerror', (e) => errors.push(e.message))
        let late = 0
        await p.route('**/data/runs/*.json', async (route) => {
          if (!route.request().url().includes(held)) return route.continue()
          late++
          await new Promise((r) => setTimeout(r, 2500))
          return route.continue()
        })
        await p.goto(app.base + hash)
        await p.waitForSelector('[data-summary]')
        await p.waitForTimeout(1200)
        const during = await p.evaluate(({ ranked, status }) => {
          const b = JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}')
          return { state: b.state, rows: (b.rows ?? []).length, ranked: document.querySelectorAll(ranked).length, tiles: document.querySelectorAll('[data-shown-row]').length, chart: document.querySelectorAll('[data-batch-bars]').length, spinner: [...document.querySelectorAll(status)].filter((e) => e.checkVisibility()).length }
        }, { ranked: RANKED, status: LOADING_STATUS })
        await settle(p)
        const got = JSON.stringify(drawnOf(await p.evaluate(drawnSummary)))
        const after = { ranked: await p.locator(RANKED).count(), spinner: await p.locator(LOADING_STATUS).count() }
        await p.close()
        slow.push({ hash, late, during, after, same: got === want && after.ranked === (hash === '#summary' ? 1 : 0) && after.spinner === 0 })
      }
      verdict(
        'stale a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened with every file at hand (ranked and per-batch bodies)',
        slow.every((x) => /** @type {any} */ (x).late > 0 && /** @type {any} */ (x).same && none({ ...(/** @type {any} */ (x).during), total: null })),
        slow,
      )
    }

    // ---- keyboard -----------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) {
      // The band, then the bar (Metric, the SLO, server power, the note), the search, Featured or All (one stop, the chosen
      // one). With a search, its clear button after it, and "N more in All" after the switch.
      const head = ['combobox Task', 'combobox Shape (ISL / OSL)', 'combobox furiosa-llm', 'combobox GPU', 'combobox vLLM', 'combobox Devices', 'combobox Metric', 'spinbutton SLO', 'button Server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW', 'button How this is calculated']
      for (const [hash, tail] of /** @type {[string, string[]][]} */ ([
        ['#summary', ['input Search models', 'radio Featured']],
        ['#summary?q=-3', ['input Search models', 'button Clear search', 'radio Featured', 'button 2 more in All']],
      ])) {
      const page = await open(hash)
      // From the bar's current page tab, just before the band. A region itself is a stop while it overflows: read, not one
      // of the controls listed.
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first().focus()
      /** @type {{ what: string, ring: boolean, region?: boolean }[]} */
      const all = []
      for (let i = 0; i < 16; i++) {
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
      const want = [...head, ...tail]
      const got = stops.slice(0, want.length)
      const orderOk = JSON.stringify(got.map((s) => s.what)) === JSON.stringify(want)
      const ringsOk = got.every((s) => s.ring)
      verdict(`keyboard ${hash}: Tab reaches the band's selects, then Metric, the SLO, Server power, How this is calculated, ${tail.join(', ').replace(/(radio|input|button) /g, '')}, in order, each with a ring`, orderOk && ringsOk, stops)
      await page.close()
      }
      // The per-batch body: after "How this is calculated", the search and the switch, the list (one stop, the row picked,
      // though its rows overflow), then the chart. In the list Down, Up, Home and End pick, and focus goes with the pick.
      const pb = await open('#summary?metric=tps&show=all')
      const models = (await blob(pb)).perBatch.tiles.map((/** @type {any} */ t) => t.model)
      await pb.getByRole('button', { name: 'How this is calculated', exact: true }).focus()
      const here = () => pb.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const c = getComputedStyle(el)
          const group = getComputedStyle(el.closest('.ui-input-group') ?? el)
          const ring = [c, group].some((c) => (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)'))
          const what = el.hasAttribute('data-shown-row') ? `row ${el.getAttribute('data-shown-row')}` : el.closest('[data-batch-bars]') && el.tagName.toLowerCase() === 'svg' ? 'chart' : el.getAttribute('data-control') === 'q' ? 'search' : el.closest('[data-control="show"]') ? `switch ${el.textContent}` : `${el.tagName.toLowerCase()} ${el.textContent?.trim().slice(0, 30)}`
          const box = el.closest('.model-picker')?.getBoundingClientRect()
          const r = el.getBoundingClientRect()
          return { what, ring, pressed: el.getAttribute('aria-pressed'), inView: !box || (r.top - 3 >= box.top - 0.5 && r.bottom + 3 <= box.bottom + 0.5), overflows: !!el.closest('.model-picker') && /** @type {Element} */ (el.closest('.model-picker')).scrollHeight > /** @type {Element} */ (el.closest('.model-picker')).clientHeight }
        })
      /** @type {Awaited<ReturnType<typeof here>>[]} */
      const after = []
      for (let i = 0; i < 4; i++) {
        await pb.keyboard.press('Tab')
        await pb.waitForTimeout(250)
        after.push(await here())
      }
      const wantPb = ['search', 'switch All', `row ${models[0]}`, 'chart']
      verdict('keyboard on the per-batch body, after "How this is calculated": the search, the switch, the list (one stop though it scrolls), then the chart, each with a ring', JSON.stringify(after.map((x) => x.what)) === JSON.stringify(wantPb) && after.every((x) => x.ring) && after[2]?.overflows === true, after)
      await pb.keyboard.press('Shift+Tab')
      const length = (await at(pb)).length
      /** @type {unknown[]} */
      const moves = []
      let movesOk = true
      for (const [key, i] of /** @type {[string, number][]} */ ([...models.slice(1).map((/** @type {string} */ _, /** @type {number} */ i) => ['ArrowDown', i + 1]), ['ArrowDown', models.length - 1], ...models.slice(1).map((/** @type {string} */ _, /** @type {number} */ i) => ['ArrowUp', models.length - 2 - i]), ['ArrowUp', 0], ['End', models.length - 1], ['Home', 0]])) {
        await pb.keyboard.press(key)
        await settle(pb)
        const h = await here()
        const now = await at(pb)
        const ok = h.what === `row ${models[i]}` && h.pressed === 'true' && h.inView && h.ring && now.length === length && valueIn(now.hash, 'pick') === models[i] && (await pb.locator('[data-batch-bars] h3').textContent()) === models[i]
        movesOk &&= ok
        moves.push({ key, ...h, ok })
      }
      verdict('keyboard in the list Down and Up through every row, Home and End pick the row they go to: focus, the chart and the address follow with no Back step, the row in view whole with its focus ring, and the ends hold', movesOk && models.length > 15, moves)
      await pb.close()
    }

    // ---- the method note (feedback round 1 task 5, F13; Codex #11): the shared checks in harness.mjs ------------------
    if (parts.includes('note')) {
      await noteChecks({
        browser,
        base: app.base,
        ready: NEW_READY,
        hash: '#summary',
        scrollHash: '#summary?show=all',
        atEnd: true,
        field: 'SLO',
        lines: async (page) => (await blob(page)).words?.method ?? [],
        verdict,
        errors,
      })
    }

    // ---- narrow -------------------------------------------------------------------------------------------------
    if (parts.includes('narrow')) {
      /** @type {{ name: string, width: number }[]} */
      const seen = []
      const states = [
        ['default', '#summary', null],
        ['a changed server power figure', '#summary?kw_rtx=8', null],
        ['method note open', '#summary?metric=tpot', 'note'],
        ['Embedding', '#summary?task=embedding', null],
        ['no RNGD result', '#summary?task=embedding&scen=256%2F0%234', null],
        ['nothing ranked', '#summary?gpu=hw:MI300X', null],
        ['ranked bars, every model', '#summary?show=all', null],
        ['ranked bars, the GPU\'s older versions noted', '#summary?gpu=hw%3AH100-80GB-HBM3&show=all', null],
        ['none of the ranked featured, with "1 more in All"', '#summary?gpu=hw%3AMI300X&metric=tps', null],
        ['a search with "more in All"', '#summary?q=-3', null],
        ['a search that finds nothing', '#summary?show=all&q=no%20such%20model%20in%20a%20long%20text', null],
        // Task 9: both bodies with the method note open, the ranked one with Server power beside it (no per-batch
        // metric uses server power, so the card never shows beside the tiles), and the chart of one batch.
        ['ranked bars, Server power and the method note open', '#summary?kw_rtx=8&show=all', 'note'],
        ['per-batch body (Output TPS, every model), the method note open', '#summary?metric=tps&show=all', 'note'],
        ['per-batch body (Embedding), the method note open', '#summary?task=embedding', 'note'],
        ['per-batch chart of one batch, the method note open', '#summary?task=embedding&scen=128%2F0%231&pick=s5-one-batch', 'note'],
      ]
      /** @type {unknown[]} */
      const ranked = []
      for (const [name, hash, act] of states) {
        const page = await open(/** @type {string} */ (hash), 375, 800)
        if (act === 'note') await openNote(page)
        const states = await page.evaluate(() => {
          // Task 9: a box that clips (overflow hidden) keeps the page's width while its content runs past the window;
          // so each region's content is measured too: every element's right edge inside the window, apart from the
          // ranked table, which scrolls in its own named box (task 7).
          const regions = ['.method-note', '[data-setup]', '[role="toolbar"]', '[data-summary-caption]', '[data-model-picker]', '[data-batch-bars]', '[data-summary-empty]', '[data-model-search]']
          const past = regions.flatMap((sel) => [...document.querySelectorAll(sel)].flatMap((r) => [r, ...r.querySelectorAll('*')]))
            .filter((e) => !e.closest('table.ranked-bars') && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(e.getBoundingClientRect().right)}`)
          return {
            note: document.querySelector('.method-note [aria-expanded]')?.getAttribute('aria-expanded') ?? null,
            power: !!document.querySelector('[data-control="power"]')?.checkVisibility(),
            body: document.querySelector('[data-batch-bars]') ? 'per-batch' : document.querySelector('table.ranked-bars') ? 'ranked' : 'none',
            past: [...new Set(past)].slice(0, 4),
          }
        })
        seen.push({ name: /** @type {string} */ (name), width: await page.evaluate(() => document.documentElement.scrollWidth), ...states })
        // The ranked bars: every multiple seen without sideways scroll (its cell inside the table's box, at scroll 0).
        ranked.push({
          name,
          ...(await page.evaluate(() => {
            const box = document.querySelector('table.ranked-bars')?.parentElement
            const right = box?.getBoundingClientRect().right ?? 0
            const cells = [...document.querySelectorAll('.ranked-bars-multiple')]
            const cut = cells.filter((c) => c.getBoundingClientRect().right > right + 0.5).length
            return { multiples: cells.length, cut }
          })),
        })
        await page.close()
      }
      // Run files loading (one held back).
      const page = await browser.newPage({ viewport: { width: 375, height: 800 } })
      await page.route('**/data/runs/*.json', (route) => (route.request().url().includes('--text--') ? undefined : route.continue()))
      await page.goto(`${app.base}#summary`)
      await page.waitForSelector('[data-summary]')
      await page.waitForTimeout(800)
      seen.push({ name: 'run files loading', width: await page.evaluate(() => document.documentElement.scrollWidth) })
      await page.close()
      // The states task 9 adds are what they say: each body, the note open, Server power where it shows.
      const asked = seen.filter((s) => /the method note open/.test(s.name))
      const shapeOk = asked.length === 4 && asked.every((s) => /** @type {any} */ (s).note === 'true') &&
        asked.filter((s) => /** @type {any} */ (s).body === 'per-batch').length === 3 && asked.some((s) => /** @type {any} */ (s).body === 'ranked' && /** @type {any} */ (s).power === true)
      verdict('narrow at 375 px nothing is wider than the window, and nothing in the note, the lines of the settings, the bar, the footer, the search row, the select of the list or the chart runs past it (default, a changed figure, method note open, Embedding, both empty states, ranked bars, both bodies with the method note open and Server power, one batch, loading)', seen.every((s) => s.width <= 375 && !(/** @type {any} */ (s).past ?? []).length) && shapeOk, seen)
      verdict(
        'narrow at 375 px every multiple is seen without sideways scroll',
        ranked.every((r) => /** @type {any} */ (r).cut === 0) && ranked.some((r) => /** @type {any} */ (r).multiples > 20),
        ranked,
      )
    }

    if (parts.includes('narrow')) {
      // The settings on a phone: a line per group that says what is chosen, "Change" opening a sheet with the same selects;
      // and the list as one select over the chart.
      const page = await open('#summary?metric=tps', 375, 800)
      const read = () => page.evaluate(() => ({
        lines: [...document.querySelectorAll('.setup-band-said')].map((e) => e.textContent), selects: [...document.querySelectorAll('[data-setup] [role="combobox"]')].filter((e) => e.checkVisibility()).length,
        list: document.querySelectorAll('[data-model-picker="list"]').length, pick: document.querySelector('[data-model-picker="select"] [data-control="pick"] .labelled-select-value')?.firstElementChild?.textContent,
        heading: document.querySelector('[data-batch-bars] h3')?.textContent, overflow: document.documentElement.scrollWidth,
      }))
      const before = await read()
      /** @type {Record<string, unknown>} */
      const sheets = {}
      for (const [name, wants, says] of /** @type {[string, string[], string[]][]} */ ([['Change scenario', ['Task', 'Shape'], ['Task', 'Shape (ISL / OSL)']], ['Change compare', ['furiosa-llm', 'GPU', 'vLLM', 'Devices'], ['furiosa-llm', 'GPU', 'vLLM', 'Devices']]])) {
        await page.getByRole('button', { name: /** @type {string} */ (name), exact: true }).click()
        const sheet = page.getByRole('dialog')
        await sheet.waitFor({ state: 'visible', timeout: 5000 })
        await page.waitForTimeout(400)
        const labels = await sheet.locator('label').allTextContents()
        // By role and name, as a screen reader finds them; each on the screen.
        const inside = await sheet.evaluate((e) => [...e.querySelectorAll('[role="combobox"]')].filter((c) => { const b = c.getBoundingClientRect(); return b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }).length)
        const said = await Promise.all(says.map((n) => sheet.getByRole('combobox', { name: n, exact: true }).count()))
        sheets[/** @type {string} */ (name)] = { labels, inside, said, ok: JSON.stringify(labels) === JSON.stringify(wants) && inside === says.length && said.every((n) => n === 1) }
        if (name === 'Change compare') {
          await sheet.getByRole('combobox', { name: 'GPU', exact: true }).click()
          await page.getByRole('option', { name: 'H100 80GB HBM3', exact: true }).click()
          await waitPair(page, 'gpu=hw:H100-80GB-HBM3').catch(() => {})
          await settle(page)
        }
        await page.keyboard.press('Escape')
        await page.waitForTimeout(400)
      }
      const after = await read()
      await page.locator('[data-control="pick"]').click()
      const second = page.getByRole('option').nth(1)
      const name = (await second.textContent()) ?? ''
      await second.click()
      await settle(page)
      const picked = await read()
      const pick = valueIn((await at(page)).hash, 'pick')
      await page.close()
      const ok = before.selects === 0 && before.list === 0 && before.overflow <= 375 && JSON.stringify(before.lines) === JSON.stringify(['Text, 1024/1024', 'RNGD, furiosa-llm 2026.4.0 vs RTX PRO 6000, newest version per model; devices same as RNGD']) &&
        Object.values(sheets).every((x) => /** @type {any} */ (x).ok) && /vs H100 80GB HBM3, newest/.test(after.lines[1] ?? '') && picked.pick === name && /^.+ \([\d.]+×\)$/.test(name) && picked.heading === name.replace(/ \(.*$/, '') && pick === picked.heading
      verdict('narrow at 375 px each group of settings is a line that says what is chosen, with "Change" opening a sheet of its selects, each there and named as on the band, which work; the list is one select over the chart, and a pick there is written', ok, { before, sheets, after: after.lines, picked, name, pick })
    }

    // ---- units --------------------------------------------------------------------------------------------------
    if (parts.includes('units')) {
      /** @type {unknown[]} */
      const seen = []
      for (const hash of ['#summary', '#summary?metric=rack&rack=13.5', '#summary?gpu=hw:MI300X&kw_other=7', '#summary?metric=tpot']) {
        const page = await open(hash)
        // The panel's text as drawn, the method note open, each block on its own line (innerText).
        await openNote(page)
        const text = await page.evaluate(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-region="main"] .ui-card'))?.innerText ?? '')
        seen.push({ hash, gaps: unitGaps(text), joined: (text.match(/ /g) ?? []).length })
        await page.close()
      }
      verdict('units every number written with a unit on the panel is joined to it by a narrow no-break space (4 addresses)', seen.every((x) => /** @type {any} */ (x).gaps.length === 0) && seen.some((x) => /** @type {any} */ (x).joined > 0), seen)
    }

    // ---- ranked -------------------------------------------------------------------------------------------------
    if (parts.includes('ranked')) {
      // H100 newest per model, every model: rows with "≥" and "≤", notes, values bounded on either side.
      const page = await open('#summary?gpu=hw%3AH100-80GB-HBM3&show=all')
      const table = page.locator('table.ranked-bars')
      const tree = await table.ariaSnapshot()
      const shape = await page.evaluate(() => {
        const t = /** @type {HTMLTableElement} */ (document.querySelector('table.ranked-bars'))
        const rows = [...t.querySelectorAll('tbody tr')]
        return {
          label: t.getAttribute('aria-label'),
          title: document.querySelector('[data-region="main"] h2')?.textContent?.replace(/[\u00A0\u202F]/g, ' '),
          heads: [...t.querySelectorAll('thead th[scope="col"]')].length,
          rows: rows.length,
          rowHeaders: rows.filter((r) => r.querySelector(':scope > th[scope="row"]')).length,
          hidden: [...t.querySelectorAll('.ranked-bars-track, .ranked-bars-swatch, .ranked-bars-value, .ranked-bars-multiple')].every((e) => e.closest('[aria-hidden="true"]')),
          // Each mark seen is the one said: "≥" at least, "≤" at most, on the multiple and on each value.
          marks: rows.flatMap((r) => {
            const seenOf = (/** @type {Element | null} */ e) => e?.textContent ?? ''
            const pairs = [[seenOf(r.querySelector('.ranked-bars-multiple')), seenOf(r.querySelector('.ranked-bars-multiple-cell .ranked-bars-said'))]]
            const said = [...r.querySelectorAll('.ranked-bars-values .ranked-bars-said')]
            r.querySelectorAll('.ranked-bars-value').forEach((v, i) => pairs.push([v.textContent ?? '', (said[i]?.textContent ?? '').replace(/^.*?: /, '')]))
            return pairs.filter(([shown, words]) => (shown.startsWith('≥') !== words.startsWith('at least ')) || (shown.startsWith('≤') !== words.startsWith('at most ')))
          }),
        }
      })
      // The cells as read (a row's own line repeats its cells' words, so only the cells are counted).
      const lines = tree.split('\n').filter((l) => /^\s*- '?cell "/.test(l))
      // Every value said with its side and count; "≥" said as "at least", and no bare mark left to read.
      const rngdSaid = lines.filter((l) => /RNGD ×\d+: /.test(l)).length
      const gpuSaid = lines.filter((l) => /H100 80GB HBM3 ×\d+: /.test(l)).length
      const atLeast = lines.some((l) => /: at least /.test(l)) && lines.some((l) => /cell "at least \d[\d.]*×"/.test(l))
      const atMost = lines.some((l) => /cell "at most \d[\d.]*×"/.test(l))
      const bareMark = lines.filter((l) => /[≥≤]/.test(l))
      const ok1 =
        shape.label === shape.title && shape.heads === 3 && shape.rows > 10 && shape.rowHeaders === shape.rows && shape.hidden &&
        rngdSaid === shape.rows && gpuSaid === shape.rows && atLeast && atMost && bareMark.length === 0 && shape.marks.length === 0
      verdict('ranked the table is named by the title, with three column heads; each model a row header; bars, swatches and seen texts hidden; each value said with its side, count and bound', ok1, { ...shape, rngdSaid, gpuSaid, atLeast, atMost, bareMark: bareMark.slice(0, 3) })
      await page.close()
      // At 375 the table is wider than the panel: its box is a named region and a tab stop, and the arrows scroll it.
      const narrow = await open('#summary?show=all', 375, 800)
      const box = narrow.getByRole('region', { name: 'Ranked models', exact: true })
      const named = (await box.count()) === 1
      const tab = named ? await box.getAttribute('tabindex') : null
      if (named) {
        await box.focus()
        await narrow.keyboard.press('ArrowRight')
        await narrow.keyboard.press('ArrowRight')
        await narrow.waitForTimeout(300)
      }
      const scrolled = named ? await box.evaluate((e) => e.scrollLeft) : 0
      verdict('ranked at 375 px the table\'s box is a region named "Ranked models", a tab stop, and the arrow keys scroll it', named && tab === '0' && scrolled > 0, { named, tab, scrolled })
      await narrow.close()
    }

    // ---- the model search (layout plan, task 3): the shared checks in search-checks.mjs --------------------------------
    if (parts.includes('search')) {
      await searchChecks({
        browser,
        base: app.base,
        name: 'summary',
        ready: NEW_READY,
        held: /\/data\/runs\/.*--text--.*\.json$/,
        pick: 's3-picks',
        hides: '?gpu=hw%3AMI300X&metric=tps',
        why: /no featured model has a result for both RNGD and MI300X\./,
        none: '?slo=200',
        views: [
          ['the tiles and the chart', (page) => choose(page, 'Metric', 'Output TPS')],
          ['the ranked list again', (page) => choose(page, 'Metric', 'TPS per kW at SLO')],
        ],
        verdict,
        errors,
      })
    }

    // ---- names (feedback round 1 task 9, F19) ---------------------------------------------------------------------
    if (parts.includes('names')) {
      // The model names are the main information: 16 px medium in the kit's sans on every ranked row (the shared row-title
      // class: the subhead's 16/24, at the medium weight). A row's notes stay 12 px mono, regular. At 1440 no name is cut
      // and the table doesn't scroll sideways; a long name wraps (listed, not failed). In the list beside the chart they
      // are the kit Item's sm title (layout plan, task 4), on one line; a name cut there is whole in a tooltip, and the
      // chart's heading has it whole.
      /** @param {Page} page */
      const read = (page) =>
        page.evaluate(() => {
          const root = getComputedStyle(document.documentElement)
          const first = (/** @type {string} */ f) => f.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
          const sans = first(root.getPropertyValue('--ui-font-sans'))
          const mono = first(root.getPropertyValue('--ui-font-mono'))
          const lines = (/** @type {Node} */ node) => {
            const r = document.createRange()
            r.selectNodeContents(node)
            return new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size
          }
          const type = (/** @type {Element} */ e) => {
            const s = getComputedStyle(e)
            return { size: s.fontSize, weight: s.fontWeight, lineHeight: s.lineHeight, family: first(s.fontFamily) }
          }
          const cut = (/** @type {Element} */ e) => e.scrollWidth > e.clientWidth + 0.5
          const rows = [...document.querySelectorAll('.ranked-bars tbody th[scope="row"]')].map((th) => {
            const name = [...th.childNodes].find((n) => n.nodeType === 3)
            return { name: name?.textContent ?? '', ...type(th), lines: name ? lines(name) : 0, cut: cut(th), notes: [...th.querySelectorAll('.ranked-bars-note')].map(type) }
          })
          const tiles = [...document.querySelectorAll('.model-picker [data-slot="item-title"]')].map((t) => ({ name: t.textContent ?? '', ...type(t), lines: lines(t), cut: cut(t), notes: [] }))
          const box = document.querySelector('.ranked-bars')?.closest('[data-slot="table-container"]')
          return { sans, mono, rows, tiles, sideways: box ? box.scrollWidth > box.clientWidth + 0.5 : null }
        })
      for (const [w, h, what, hash] of /** @type {[number, number, string, string][]} */ ([[1440, 1000, 'ranked rows', '#summary?show=all'], [1440, 1000, 'the list', '#summary?metric=tps&show=all'], [375, 800, 'ranked rows', '#summary?show=all']])) {
        {
          const page = await open(hash, w, h)
          const r = await read(page)
          const list = what === 'the list'
          const names = list ? r.tiles : r.rows
          const [size, lh] = list ? ['13px', '18.2px'] : ['16px', '24px']
          const isName = (/** @type {{ size: string, weight: string, lineHeight: string, family: string }} */ n) => n.size === size && n.weight === '500' && n.lineHeight === lh && n.family === r.sans
          const notes = r.rows.flatMap((x) => x.notes)
          const ok =
            names.length > 0 &&
            names.every(isName) &&
            notes.every((n) => n.size === '12px' && n.weight === '400' && n.family === r.mono) &&
            (list || notes.length > 0) &&
            (!list || names.every((n) => n.lines === 1)) &&
            (w < 600 || (names.every((n) => !n.cut) && r.sideways !== true))
          const odd = names.filter((n) => !isName(n) || (w >= 600 && n.cut))
          verdict(`names ${what} at ${w}: every name ${size} medium in ${r.sans}${list ? ', on one line' : ', its notes 12 px mono'}${w < 600 ? '' : ', none cut, no sideways scroll'} (F19)`, ok, {
            names: names.length,
            first: { ...names[0], notes: undefined },
            notes: notes.length,
            odd: odd.slice(0, 3).map((n) => ({ ...n, notes: undefined })),
            wrapped: names.filter((n) => n.lines > 1).map((n) => n.name),
            sideways: r.sideways,
          })
          await page.close()
        }
      }
      // A name cut in the list is whole in a tooltip, on hover and on focus, and only then (layout plan, task 4). The names
      // are the six set's longest, put in a run's index entry on the way in.
      {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
        page.on('pageerror', (e) => errors.push(e.message))
        const long = 'a-long-model-name-that-does-not-fit-its-row-in-the-list'
        const swap = async (/** @type {import('playwright-core').Route} */ route) => {
          const res = await route.fetch()
          await route.fulfill({ response: res, body: (await res.text()).replaceAll('"gpt-oss-120b"', `"${long}"`) })
        }
        await page.route('**/data/index.json*', swap)
        await page.route('**/data/runs/*.json', swap)
        await page.goto(`${app.base}#summary?metric=tps&show=all`)
        await settle(page)
        const tips = () => page.locator('[role="tooltip"]:visible').allTextContents()
        const row = page.locator(`[data-shown-row="${long}"]`)
        const other = page.locator('[data-shown-row="Llama-3.3-70B-Instruct"]')
        const right = async (/** @type {import('playwright-core').Locator} */ l) => l.locator('.model-picker-figure').evaluate((e) => e.getBoundingClientRect().right)
        await other.hover()
        await page.waitForTimeout(900)
        const whole = await tips()
        await row.hover()
        await page.waitForTimeout(900)
        const hovered = await tips()
        const cut = await row.locator('.model-picker-name').evaluate((e) => e.scrollWidth > e.clientWidth)
        const edges = [await right(row), await right(other)]
        await row.click()
        await settle(page)
        const heading = await page.locator('[data-batch-bars] h3').textContent()
        await page.close()
        // The same rows in the same order, their figures longer ("2.31× faster"): a name that fitted no longer does, and the
        // other way round (Codex on task 4, U5).
        const turned = await open('#summary?metric=tps&show=all&q=gemma-4-31B-it-FP8-block', 1280, 720)
        const one = turned.locator('[data-shown-row]').first()
        /** @type {{ cut: boolean, tips: string[] }[]} */
        const turns = []
        for (const metric of ['tps', 'tpot', 'tps']) {
          await turned.mouse.move(2, 2)
          await turned.evaluate((m) => { location.replace(`#summary?metric=${m}&show=all&q=gemma-4-31B-it-FP8-block`) }, metric)
          await settle(turned)
          await one.hover()
          await turned.waitForTimeout(900)
          turns.push({ cut: await one.locator('.model-picker-name').evaluate((e) => e.scrollWidth > e.clientWidth), tips: await turned.locator('[role="tooltip"]:visible').allTextContents() })
        }
        await turned.close()
        verdict('names in the list after a change of the figures alone, a name now cut has its tooltip and one that fits again has none', JSON.stringify(turns.map((t) => [t.cut, t.tips.join()])) === JSON.stringify([[false, ''], [true, 'gemma-4-31B-it-FP8-block'], [false, '']]), turns)
        verdict('names in the list a name too long for its row is cut before its multiple and whole in a tooltip and in the chart\'s heading; a name that fits has no tooltip', cut && JSON.stringify(hovered) === JSON.stringify([long]) && whole.length === 0 && edges[0] === edges[1] && heading === long, { cut, hovered, whole, edges, heading })
      }
      // Feedback round 1 task 11c (F28, F29; the addendum's Codex calls #1, #2, #10). The notes: none starts with "·",
      // each row's notes on a line of their own under its name (the wrapper's top at or below the name's last line,
      // its start at the name's start), each note whole (one line), 12 px mono; the name holds no "·". The figures:
      // every multiple on the rows and in the list is 16 px, weight 400, the kit's mono, at 20.8 px line height,
      // in the text colour from 1× and muted below (the blob's dimmed flag, from the ratio); each row of the list whose line (the blob's) ends
      // with a multiple draws it, seen (its box drawn, read by innerText), at the row's end, on the name's line, all of
      // them ending at one edge, its text box inside every box that clips it and inside the window; a row with no
      // multiple draws none, and says so to a screen reader. At 1440 no figure is cut.
      /** @param {Page} page */
      const readF = (page) =>
        page.evaluate(() => {
          const root = getComputedStyle(document.documentElement)
          const first = (/** @type {string} */ f) => f.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
          const mono = first(root.getPropertyValue('--ui-font-mono'))
          const probe = (/** @type {string} */ token) => {
            const e = document.createElement('span')
            e.style.color = `var(${token})`
            document.body.appendChild(e)
            const c = getComputedStyle(e).color
            e.remove()
            return c
          }
          const tones = { text: probe('--ui-color-foreground'), muted: probe('--ui-color-foreground-muted') }
          const blob = JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}')
          const tone = (/** @type {Element} */ e) => {
            const c = getComputedStyle(e).color
            return c === tones.text ? 'text' : c === tones.muted ? 'muted' : c
          }
          const type = (/** @type {Element} */ e) => {
            const st = getComputedStyle(e)
            return { size: st.fontSize, weight: st.fontWeight, lineHeight: st.lineHeight, family: first(st.fontFamily) }
          }
          const tops = (/** @type {Node} */ node) => {
            const r = document.createRange()
            r.selectNodeContents(node)
            return [...r.getClientRects()].filter((b) => b.width > 0)
          }
          // The text's own box (the range's), held to every ancestor that clips and to the window (Codex #10). Sideways,
          // every box that clips counts, one that scrolls included (a figure reached only by a sideways scroll is cut).
          // Up and down, only the boxes inside the first one that scrolls up and down: the tiles below a region's fold
          // are reached by its scroll, so it and the boxes round it don't cut them. A box with no box of its own
          // (display: contents) clips nothing.
          const clipped = (/** @type {Element} */ e) => {
            const r = document.createRange()
            r.selectNodeContents(e)
            const b = r.getBoundingClientRect()
            if (!b.width || !b.height) return 'no box'
            if (b.left < -0.5 || b.right > window.innerWidth + 0.5) return `window ${Math.round(b.left)}..${Math.round(b.right)}`
            let scrolledY = false
            for (let a = e.parentElement; a; a = a.parentElement) {
              const st = getComputedStyle(a)
              if (st.display === 'contents') continue
              const c = a.getBoundingClientRect()
              const name = `${a.tagName.toLowerCase()}.${[...a.classList].join('.')}`
              if ((st.overflowX !== 'visible' || st.clipPath !== 'none') && (b.left < c.left - 0.5 || b.right > c.right + 0.5)) return name
              if (!scrolledY && (st.overflowY !== 'visible' || st.clipPath !== 'none') && !/auto|scroll/.test(st.overflowY) && (b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5)) return name
              if (/auto|scroll/.test(st.overflowY)) scrolledY = true
            }
            return null
          }
          const rowsBlob = /** @type {any[]} */ (blob.rows ?? [])
          const rows = [...document.querySelectorAll('.ranked-bars tbody tr')].map((tr, i) => {
            const th = /** @type {Element} */ (tr.querySelector('th[scope="row"]'))
            const nameNode = [...th.childNodes].find((n) => n.nodeType === 3)
            const nameRects = nameNode ? tops(nameNode) : []
            const wrap = th.querySelector('.ranked-bars-notes')
            const notes = [...th.querySelectorAll('.ranked-bars-note')]
            const wb = wrap?.getBoundingClientRect()
            const last = nameRects[nameRects.length - 1]
            const mult = tr.querySelector('.ranked-bars-multiple')
            const cell = tr.querySelector('.ranked-bars-multiple-cell')
            return {
              model: nameNode?.textContent ?? '',
              nameDot: /·/.test(nameNode?.textContent ?? ''),
              notes: notes.map((n) => ({ text: n.textContent ?? '', lines: new Set(tops(n).map((b) => Math.round(b.top))).size, ...type(n) })),
              notesWrap: wrap ? { text: (wrap.textContent ?? '').trim(), below: !!last && !!wb && wb.top >= last.bottom - 0.5, start: !!wb && !!nameRects[0] && Math.abs(wb.left - nameRects[0].left) <= 0.5 } : null,
              strayDot: [...th.childNodes].some((n) => n.nodeType === 3 && n !== nameNode && /·/.test(n.textContent ?? '')),
              figure: mult ? { text: mult.textContent ?? '', ...type(mult), tone: tone(mult), cut: !!cell && mult.getBoundingClientRect().right > cell.getBoundingClientRect().right + 0.5, lines: new Set(tops(mult).map((b) => Math.round(b.top))).size } : null,
              dimmed: rowsBlob[i]?.dimmed ?? null,
              blobModel: rowsBlob[i]?.model ?? null,
            }
          })
          const tilesBlob = /** @type {any[]} */ (blob.perBatch?.tiles ?? [])
          const dimmedOf = new Map(rowsBlob.map((r) => [r.model, r.dimmed]))
          const tiles = [...document.querySelectorAll('.model-picker [data-shown-row]')].map((b, i) => {
            const fig = /** @type {HTMLElement | null} */ (b.querySelector('.model-picker-figure'))
            const name = b.querySelector('.model-picker-name')?.getBoundingClientRect()
            const box = fig?.getBoundingClientRect()
            const seen = !!fig && !!box && box.width > 0 && box.height > 0 && fig.checkVisibility({ opacityProperty: true, visibilityProperty: true })
            const m = /, ([\d.]+×(?: faster| slower)?)$/.exec(tilesBlob[i]?.line ?? '')
            const model = tilesBlob[i]?.model ?? null
            return {
              model,
              want: m ? m[1] : null,
              said: b.getAttribute('aria-label') === `${model}: ${m ? m[1] : 'no multiple'}`,
              figure: fig ? { seen, text: seen ? fig.innerText.trim() : '', ...type(fig), tone: tone(fig), clip: clipped(fig), right: Math.round((box?.right ?? 0) * 10) / 10, level: !!name && !!box && name.right <= box.left && box.top < name.bottom && name.top < box.bottom } : null,
              dimmed: dimmedOf.get(model) ?? null,
            }
          })
          return { mono, rows, tiles, sideways: window.innerWidth < document.documentElement.scrollWidth }
        })
      const isFigure = (/** @type {any} */ f, /** @type {string} */ mono) => f.size === '16px' && f.weight === '400' && f.lineHeight === '20.8px' && f.family === mono
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        // Rows: every model, and the GPU's older versions noted (rows with two notes).
        /** @type {any[]} */
        const rowsSeen = []
        let mono = ''
        for (const hash of ['#summary?show=all', '#summary?gpu=hw%3AH100-80GB-HBM3&show=all']) {
          const page = await open(hash, w, h)
          const r = await readF(page)
          mono = r.mono
          rowsSeen.push(...r.rows.map((x) => ({ ...x, hash })))
          await page.close()
        }
        const noted = rowsSeen.filter((x) => x.notes.length > 0)
        const notesBad = rowsSeen.filter(
          (x) =>
            x.nameDot ||
            x.strayDot ||
            x.notes.some((/** @type {any} */ n) => /^\s*·/.test(n.text) || n.lines !== 1 || n.size !== '12px' || n.weight !== '400' || n.family !== mono) ||
            (x.notes.length > 0 && !(x.notesWrap?.below && x.notesWrap?.start)) ||
            (x.notes.length > 1 && x.notesWrap?.text !== x.notes.map((/** @type {any} */ n) => n.text).join(', ')),
        )
        verdict(`names notes at ${w}: no note starts with "·" and no "·" is left by the name; each row's notes on a line of their own under its name, each whole, 12 px mono; two notes joined by a comma (F28)`, noted.length > 0 && noted.some((x) => x.notes.length > 1) && notesBad.length === 0, {
          rows: rowsSeen.length,
          noted: noted.length,
          two: noted.filter((x) => x.notes.length > 1).length,
          first: noted[0] && { model: noted[0].model, notes: noted[0].notes, wrap: noted[0].notesWrap },
          bad: notesBad.slice(0, 3),
        })
        const figBad = rowsSeen.filter((x) => !x.figure || !isFigure(x.figure, mono) || x.figure.tone !== (x.dimmed ? 'muted' : 'text') || x.figure.lines !== 1 || (w >= 600 && x.figure.cut) || x.model !== x.blobModel)
        verdict(`names figures ranked rows at ${w}: every multiple 16 px, weight 400, ${mono}, 20.8 px line height, on one line, in the text colour from 1× and muted below${w >= 600 ? ', none cut' : ''} (F29)`, rowsSeen.length > 0 && rowsSeen.some((x) => x.dimmed) && figBad.length === 0, {
          rows: rowsSeen.length,
          dimmed: rowsSeen.filter((x) => x.dimmed).length,
          first: rowsSeen[0]?.figure,
          bad: figBad.slice(0, 3).map((x) => ({ model: x.model, figure: x.figure, dimmed: x.dimmed })),
        })
        if (w < 600) continue
        // The list: Output TPS (higher is better), TPOT (lower is better: "faster", "slower", dimmed from the ratio), and
        // the per-batch Embedding body. A row with no multiple is on the six set: explorer-pooling.mjs `pair`.
        /** @type {any[]} */
        const listSeen = []
        for (const hash of ['#summary?metric=tps&show=all', '#summary?metric=tpot&show=all', '#summary?task=embedding&show=all']) {
          const page = await open(hash, w, h)
          const r = await readF(page)
          listSeen.push(...r.tiles.map((x) => ({ ...x, hash })))
          await page.close()
        }
        const rights = new Set(listSeen.flatMap((x) => (x.figure ? [x.figure.right] : [])))
        const listBad = listSeen.filter((x) =>
          !x.said || (x.want === null ? x.figure !== null : !x.figure || !x.figure.seen || x.figure.text !== x.want || !isFigure(x.figure, mono) || x.figure.tone !== (x.dimmed ? 'muted' : 'text') || x.figure.clip !== null || !x.figure.level),
        )
        verdict(`names figures the list at ${w}: each row's multiple seen at its end beside the name, as the blob's line ends, 16 px, weight 400, ${mono}, 20.8 px line height, one right edge, coloured by the ratio (muted below 1×, "slower" included), inside every box that clips it, and said with its model (F29; Codex #1, #10)`, listSeen.length > 0 && rights.size === 1 && listSeen.some((x) => /slower$/.test(x.want ?? '')) && listSeen.some((x) => x.dimmed) && listBad.length === 0, {
          rows: listSeen.length,
          rights: [...rights],
          slower: listSeen.filter((x) => /slower$/.test(x.want ?? '')).length,
          dimmed: listSeen.filter((x) => x.dimmed).length,
          first: listSeen[0],
          bad: listBad.slice(0, 3),
        })
      }
    }

    // ---- rows (kit 0.1.2 upgrade, K19) -------------------------------------------------------------------------------
    if (parts.includes('rows')) {
      // The ranked rows' room above and below the bars (designer, 10 Dec: about 56 px a row). A row whose name is one
      // line is 56 to 57 px (within half a pixel: rows measured 56.19 and 57 on kit 0.1.0, 17 Dec); a row
      // whose name wraps is taller, never shorter. The head row keeps the kit's height: the room is the body rows'.
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open('#summary?show=all', w, h)
        const r = await page.evaluate(() => {
          const lines = (/** @type {Node} */ node) => {
            const range = document.createRange()
            range.selectNodeContents(node)
            return new Set([...range.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size
          }
          const height = (/** @type {Element} */ e) => Math.round(e.getBoundingClientRect().height * 100) / 100
          const width = (/** @type {Element | null} */ e) => (e ? Math.round(e.getBoundingClientRect().width * 100) / 100 : NaN)
          const blob = JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}')
          return {
            head: [...document.querySelectorAll('.ranked-bars thead tr')].map(height),
            rows: [...document.querySelectorAll('.ranked-bars tbody tr')].map((tr, i) => {
              const th = tr.querySelector('th[scope="row"]')
              const name = th ? [...th.childNodes].find((n) => n.nodeType === 3) : undefined
              const b = blob.rows?.[i]?.bars ?? { rngd: NaN, gpu: NaN }
              const track = width(tr.querySelector('.ranked-bars-track'))
              return {
                name: name?.textContent ?? '',
                height: height(tr),
                lines: name ? lines(name) : 0,
                track,
                // Each bar's laid-out px against the track's px × the blob's share.
                barsOff: [['rngd', b.rngd], ['gpu', b.gpu]].map(([k, pct]) => Math.abs(width(tr.querySelector(`.ranked-bars-bar-${k}`)) - (track * Number(pct)) / 100)),
              }
            }),
          }
        })
        await page.close()
        const track = RANKED_TRACK[w] ?? 0
        const trackOk = r.rows.length > 0 && r.rows.every((x) => Math.abs(x.track - track) <= 0.5 && x.barsOff.every((d) => d <= 0.5))
        verdict(`rows ranked rows at ${w}: every track ${track} px (within 0.5), each bar its share of it (Codex #11 on the addendum)`, trackOk, {
          rows: r.rows.length,
          tracks: [...new Set(r.rows.map((x) => x.track))],
          worstBar: Math.max(...r.rows.flatMap((x) => x.barsOff)),
          off: r.rows.filter((x) => Math.abs(x.track - track) > 0.5 || x.barsOff.some((d) => d > 0.5)).slice(0, 3),
        })
        const one = r.rows.filter((x) => x.lines === 1)
        const head = RANKED_HEAD[w] ?? 0
        const fits = (/** @type {number} */ h) => h >= 55.5 && h <= 57.5
        const ok = one.length > 0 && one.every((x) => fits(x.height)) && r.rows.every((x) => x.height >= 55.5) && r.head.length === 1 && Math.abs((r.head[0] ?? 0) - head) <= 0.5
        verdict(`rows ranked rows at ${w}: 56 to 57 px (within 0.5) where the name is one line, none shorter; the head row ${head} px (K19)`, ok, {
          rows: r.rows.length,
          heights: [...new Set(r.rows.map((x) => x.height))],
          off: r.rows.filter((x) => (x.lines === 1 && !fits(x.height)) || x.height < 55.5).slice(0, 3),
          wrapped: r.rows.filter((x) => x.lines > 1).map((x) => `${x.name} ${x.height}`),
          head: r.head,
        })
      }
    }

    // ---- race (Codex #24) ---------------------------------------------------------------------------------------
    if (parts.includes('race')) {
      const A = 'RNGD_8_furiosa-llm_2026.4.0--baseline--text--Qwen3.6-27B-FP8'
      const B = '#summary?task=embedding'
      /** What the page shows: its controls, runs and values from the blob, and the tiles and chart as drawn. @param {Page} page */
      const shown = async (page) => {
        const d = await page.evaluate(drawnSummary)
        const b = d.blob
        return {
          state: b.state, task: b.controls?.task?.value, metric: b.controls?.metric?.value, total: b.total,
          rows: (b.rows ?? []).map((/** @type {any} */ r) => [r.model, r.rngd.run, r.gpu.run, r.rngd.v, r.gpu.v]),
          perBatch: b.perBatch && { pick: b.perBatch.pick, series: b.perBatch.series, groups: b.perBatch.groups },
          tiles: d.perBatch?.tiles.map((t) => [t.model, t.pressed]) ?? null,
          readings: (await readBatches(page)).map((r) => r.said),
        }
      }
      const fresh = await open(B)
      const want = await shown(fresh)
      await fresh.close()
      /** @param {'answers' | 'fails' | 'back'} how */
      const race = async (how) => {
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        page.on('pageerror', (e) => errors.push(e.message))
        /** @type {import('playwright-core').Route[]} */
        const held = []
        await page.route('**/data/runs/*.json', (route) => (route.request().url().includes(A) ? void held.push(route) : route.continue()))
        if (how === 'back') {
          await page.goto(app.base + B)
          await settle(page)
          // A pushed on top of B (an address typed or followed), then Back while A's file is held.
          await page.evaluate(() => { location.hash = '#summary?metric=tps' })
          await page.waitForTimeout(800)
          await page.goBack()
          await settle(page)
        } else {
          await page.goto(app.base + '#summary')
          await page.waitForSelector('[data-summary]')
          await page.waitForTimeout(800)
          await choose(page, 'Task', 'Embedding')
          await waitHash(page, 'task=embedding')
          await settle(page)
        }
        const before = held.length
        // Task 10, Codex code review 11: wait until each held file has really answered (or failed), not a fixed time
        // after it is let go, and watch the panel's facts the whole while, so a stale draw that comes and goes, or
        // comes late, is seen. Every state the facts take from here on must be one: B's.
        await page.evaluate(() => {
          const w = /** @type {any} */ (window)
          w.__factsSeen = new Set()
          const look = () => {
            const f = document.querySelector('[data-summary][data-facts]')?.getAttribute('data-facts')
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
        return { how, held: before, finished, states, same: JSON.stringify(got) === JSON.stringify(want), got: { state: got.state, task: got.task, total: got.total, tiles: got.tiles?.length } }
      }
      const seen = [await race('answers'), await race('fails'), await race('back')]
      verdict('race A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: once A has answered or failed, the page holds B as opened fresh the whole time (one state, 2.5 s watched: controls, runs, values, tiles, chart)', seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && want.readings.length > 0, seen)
    }

    // ---- per-batch ----------------------------------------------------------------------------------------------
    if (parts.includes('perbatch')) {
      const tilesOf = (/** @type {Page} */ page) => page.evaluate(() => {
        const g = document.querySelector('[data-model-picker] [role="group"][aria-label="Ranked models"]')
        return [...(g?.querySelectorAll('[data-shown-row]') ?? [])].map((b) => ({ tag: b.tagName, model: b.querySelector('[data-slot="item-title"]')?.textContent, pressed: b.getAttribute('aria-pressed') }))
      })
      // The tiles: buttons in a named group, one pressed, the first by default.
      const page = await open('#summary?metric=tps&show=all')
      const start = await at(page)
      const tiles = await tilesOf(page)
      const okTiles = tiles.length > 20 && (await page.getByRole('group', { name: 'Models', exact: true }).count()) === 0 && tiles.every((t) => t.tag === 'BUTTON' && (t.pressed === 'true' || t.pressed === 'false')) && tiles.filter((t) => t.pressed === 'true').map((t) => t.model).join() === tiles[0]?.model
      verdict('perbatch the list is buttons in a group named "Ranked models", the first pressed and the others not', okTiles, { n: tiles.length, first: tiles[0], pressed: tiles.filter((t) => t.pressed === 'true').length })
      // A pick on the third row, focused, by Space; it replaces the address, keeps focus, and survives a reload.
      const third = /** @type {string} */ (tiles[2]?.model)
      await page.locator('[data-shown-row]').nth(2).focus()
      await page.keyboard.press('Space')
      await waitHash(page, `pick=${encodeURIComponent(third)}`).catch(() => {})
      await settle(page)
      const after = await at(page)
      const focus = await page.evaluate(() => ({ model: document.activeElement?.querySelector('[data-slot="item-title"]')?.textContent, pressed: document.activeElement?.getAttribute('aria-pressed') }))
      const heading = await page.locator('[data-batch-bars] h3').textContent()
      await page.reload()
      await settle(page)
      const reloaded = { pressed: (await tilesOf(page)).filter((t) => t.pressed === 'true').map((t) => t.model), heading: await page.locator('[data-batch-bars] h3').textContent(), pick: (await blob(page)).perBatch?.pick }
      const okPick = after.length === start.length && after.hash.includes('pick=') && focus.model === third && focus.pressed === 'true' && heading === third && reloaded.pressed.join() === third && reloaded.heading === third && reloaded.pick === third
      verdict('perbatch a row picked by keyboard replaces the address (no Back step), keeps focus pressed, redraws the chart, and survives a reload', okPick, { hash: after.hash, added: after.length - start.length, focus, heading, reloaded })
      // Tab from the row picked reaches the chart; its arrows read the first and the last batch.
      await page.locator('[data-shown-row][aria-pressed="true"]').focus()
      await page.keyboard.press('Tab')
      const onChart = await page.evaluate(() => document.activeElement?.closest('[data-batch-bars]') !== null && document.activeElement?.tagName === 'svg')
      const live = () => page.evaluate(() => document.querySelector('[data-batch-bars] [aria-live]')?.textContent ?? '')
      await page.keyboard.press('Home')
      const first = await live()
      await page.keyboard.press('End')
      const last = await live()
      const groups = (await blob(page)).perBatch.groups
      const okChart = onChart && first.startsWith(`${groups[0].label}: `) && last.startsWith(`${groups.at(-1).label}: `)
      verdict('perbatch Tab from the row picked reaches the chart; Home and End read the first and the last batch', okChart, { onChart, first, last })
      await page.close()
      // A batch one side did not measure: its reading says "no value" and draws one bar.
      const gap = await open('#summary?metric=tps&show=all&pick=s5-no-shared-batch')
      const readings = await readBatches(gap)
      const okGap = readings.some((r) => /no value/.test(r.said) && r.bars === 1) && readings.every((r) => r.bars === (r.said.match(/no value/g) ? 1 : 2))
      verdict('perbatch a batch one side lacks reads "no value" and draws one bar, not a zero', okGap, readings.map((r) => [r.said.slice(0, 60), r.bars]))
      await gap.close()
      // A pick Featured hides: the first row.
      const hidden = await open('#summary?metric=tps&pick=s5-tie-a')
      const ht = await tilesOf(hidden)
      verdict('perbatch a pick Featured hides gives the first row', ht[0]?.pressed === 'true' && !ht.some((t) => t.model === 's5-tie-a') && /pick=s5-tie-a/.test((await at(hidden)).hash), ht.slice(0, 2))
      await hidden.close()
      // "Lower is better." in the caption exactly for the latency metrics.
      /** @type {unknown[]} */
      const lower = []
      for (const [hash, want] of /** @type {[string, boolean][]} */ ([['#summary?metric=tpot', true], ['#summary?metric=ttft', true], ['#summary?task=embedding&metric=e2el', true], ['#summary?task=embedding&metric=e2el99', true], ['#summary?metric=tps', false], ['#summary?task=embedding', false]])) {
        const p = await open(hash)
        const caption = (await p.locator('[data-summary-caption]').textContent()) ?? ''
        lower.push({ hash, said: /Lower is better\./.test(caption), ok: /Lower is better\./.test(caption) === want })
        await p.close()
      }
      verdict('perbatch "Lower is better." is in the caption for TPOT, TTFT and both E2EL metrics, and not for the others', lower.every((x) => /** @type {any} */ (x).ok), lower)
      // Labels in full at 1440 (no line); thinned at 375, the line listing every batch; nothing wider than the window.
      /** @type {unknown[]} */
      const widths = []
      for (const [w, hash] of /** @type {[number, string][]} */ ([[1440, '#summary?metric=tpot&show=all&pick=explorer-closest'], [375, '#summary?metric=tpot&show=all&pick=explorer-closest'], [375, '#summary?task=rerank']])) {
        const p = await open(hash, w, 900)
        const d = await p.evaluate(drawnSummary)
        const labels = d.blob.perBatch.groups.map((/** @type {any} */ g) => g.label)
        const shownLabels = d.perBatch?.labels ?? []
        widths.push({
          w, hash, line: d.perBatch?.line ?? null, want: `Per batch: ${labels.join('; ')}.`, labelLines: shownLabels.length,
          joinedAll: labels.every((/** @type {string} */ l) => shownLabels.map((x) => x.text).join(' ').includes(l)),
          scroll: await p.evaluate(() => document.documentElement.scrollWidth),
        })
        await p.close()
      }
      const [wide, narrow, rerank] = /** @type {any[]} */ (widths)
      const okWidths = wide.line === null && wide.joinedAll && narrow.line === narrow.want && !narrow.joinedAll && narrow.scroll <= 375 && rerank.scroll <= 375 && (rerank.line === null || rerank.line === rerank.want)
      verdict('perbatch at 1440 every batch label is drawn in full and no per-batch line; at 375 the kit thins them and the line lists every batch; nothing wider than the window', okWidths, widths)
      // One batch: the run files cut to batch 1 on their way in. Since kit 0.1.3 the chart is drawn grouped, as a chart of
      // many batches is (its category titled): the series in its legend, the batch with its multiple in full under its
      // bars, so no per-batch line. Up to 0.1.2 the kit named the two bars by series and the line named the batch.
      for (const w of [1440, 375]) {
        const p = await browser.newPage({ viewport: { width: w, height: 900 } })
        p.on('pageerror', (e) => errors.push(e.message))
        await p.route('**/data/runs/*.json', async (route) => {
          const res = await route.fetch()
          const d = await res.json()
          const c = d.cols.indexOf('Concurrent')
          d.rows = d.rows.filter((/** @type {any[]} */ r) => r[c] === 1)
          await route.fulfill({ response: res, json: d })
        })
        await p.goto(`${app.base}#summary?metric=tps`)
        await settle(p)
        const d = await p.evaluate(drawnSummary)
        const g = d.blob.perBatch?.groups ?? []
        const shown = (d.perBatch?.labels ?? []).map((/** @type {any} */ x) => x.text)
        const ok = g.length === 1 && /^b1 \(.*×/.test(g[0].label) && JSON.stringify(shown) === JSON.stringify([g[0].label]) && d.perBatch?.line === null && (d.perBatch?.legend ?? []).length === 2 && (await p.evaluate(() => document.documentElement.scrollWidth)) <= w
        verdict(`perbatch one batch at ${w} px: the chart names the batch and its multiple in full under its bars and both series in its legend, no per-batch line (kit 0.1.3)`, ok, { groups: g.map((/** @type {any} */ x) => x.label), line: d.perBatch?.line, labels: d.perBatch?.labels.map((x) => x.text), legend: d.perBatch?.legend })
        await p.close()
      }
    }

    // ---- layouts ----------------------------------------------------------------------------------------------------
    if (parts.includes('layouts')) {
      // s5-null-last: at ×4 its default run has no value, its tp2-dp2 run has one.
      /** @type {any[]} */
      const table = []
      for (const [w, h] of [[1440, 900], [1280, 720], [375, 812]]) {
        const page = await open('#summary?metric=users&show=all', w, h)
        table.push({ w, ...(await page.evaluate(() => {
          const row = [...document.querySelectorAll('.ranked-bars tbody tr')].find((r) => /^s5-null-last/.test(r.querySelector('th')?.textContent ?? ''))
          const cell = row?.querySelector('.ranked-bars-values-cell')
          const c = cell?.getBoundingClientRect()
          const ink = [...(row?.querySelectorAll('.ranked-bars-value') ?? [])].map((v) => { const r = document.createRange(); r.selectNodeContents(v); const b = r.getBoundingClientRect(); return { text: (v.textContent ?? '').replace(/\s+/g, ' '), lines: r.getClientRects().length, whole: !!c && b.left >= c.left - 0.5 && b.right <= c.right + 0.5 } })
          const tracks = [...document.querySelectorAll('.ranked-bars-track')].map((t) => Math.round(t.getBoundingClientRect().width * 100) / 100)
          return { ink, said: [...(row?.querySelectorAll('.ranked-bars-values .ranked-bars-said') ?? [])].map((x) => x.textContent ?? ''), tracks: [...new Set(tracks)] }
        })) })
        await page.close()
      }
      verdict(
        'layouts in the table a run of another layout has it after its count, whole on one line and said the same, and every track is one length, at 1440, 1280 and 375 (s5-null-last, RNGD ×4 tp2-dp2)',
        table.every((x) => /^[\d.,≥]+ ×4 tp2-dp2$/.test(x.ink[0]?.text ?? '') && /^[\d.,≥]+ ×4$/.test(x.ink[1]?.text ?? '') && x.ink.every((/** @type {any} */ i) => i.lines === 1 && i.whole) && /^RNGD ×4 tp2-dp2: /.test(x.said[0] ?? '') && x.tracks.length === 1 && x.tracks[0] >= 128),
        table,
      )
      /** @type {any[]} */
      const charts = []
      for (const [w, h] of [[1440, 900], [1280, 720], [375, 812]]) {
        const page = await open('#summary?metric=tps&show=all&pick=s5-null-last', w, h)
        const d = await page.evaluate(drawnSummary)
        charts.push({
          w, legend: d.perBatch?.legend ?? [], reading: (await readBatches(page))[0]?.said ?? '',
          names: d.blob.perBatch.series.map((/** @type {any} */ s) => s.name), cut: await page.evaluate(legendCut),
          wide: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
        })
        await page.close()
      }
      verdict(
        'layouts in the chart\'s legend and its keyboard sentence the layout follows the count, whole, at 1440, 1280 and 375',
        charts.every((x) => /^RNGD ×4 tp2-dp2, furiosa-llm ?2026/.test(x.legend[0] ?? '') && /RNGD ×4 tp2-dp2, furiosa-llm /.test(x.reading) && x.legend.length === x.names.length && x.legend.every((/** @type {string} */ l, /** @type {number} */ i) => l.replace(/\s/g, '') === x.names[i].replace(/\s/g, '')) && x.cut.drawn >= 2 && x.cut.off.length === 0 && x.wide <= 0),
        charts,
      )
      // explorer-best-layout has ×4, ×4 tp2-dp2 (faster) and ×8: the default at a count asked, and its own best count.
      /** @type {any[]} */
      const plain = []
      for (const hash of ['#summary?metric=tps&show=all&dev=4&pick=explorer-best-layout', '#summary?metric=tps&show=all&dev=best&pick=explorer-best-layout']) {
        const page = await open(hash)
        plain.push({ hash, legend: (await page.evaluate(drawnSummary)).perBatch?.legend ?? [] })
        await page.close()
      }
      verdict(
        'layouts where the default layout has a value it is the one drawn, and it alone picks the count of "Best per side", though a faster layout is at another (explorer-best-layout)',
        /^RNGD ×4, /.test(plain[0]?.legend[0] ?? '') && /^RNGD ×8, /.test(plain[1]?.legend[0] ?? ''),
        plain,
      )
    }

    // ---- still (layout plan, task 4) ------------------------------------------------------------------------------
    // Nothing moves when a setting changes: the band's six selects, the bar's Metric, SLO and Server power, the note, the
    // search row, the table's columns, the list, the chart, its plot and its footer keep their boxes to 0 px over every
    // task, every metric of each and every Devices option, every GPU, version and shape, a search, and the runs arriving.
    // Each part must first be there, or be one the page's facts leave out, whose place is then the one measured.
    //
    // Shape is as wide as the longest shape of the task that is open, so a change of task, and nothing else, may move
    // something (24 Dec; it replaces finding 15 for Shape). Each task's states are held to that task's first one. Then the
    // tasks' first ones are held to each other, all four sides of every part, but for exactly this: Shape's own width; the
    // place of Compare's four selects, by one step for the four, which is Shape's where the band has as many rows; and,
    // only where the band has more or fewer rows, how far down everything under it starts, by one step for all of it.
    if (parts.includes('still')) {
      const look = async (/** @type {number} */ width, /** @type {number} */ height) => {
        const page = await browser.newPage({ viewport: { width, height } })
        page.on('pageerror', (e) => errors.push(e.message))
        /** @type {import('playwright-core').Route[]} */
        const routes = []
        let holding = true
        await page.route('**/data/runs/*--text--*.json', (route) => (holding ? void routes.push(route) : route.continue()))
        await page.goto(`${app.base}#summary`)
        await page.waitForSelector('[data-summary]')
        await page.waitForTimeout(600)
        /** @type {Record<string, Record<string, { x: number, y: number, w: number, h: number }>>} */
        const firsts = {}
        /** @type {Record<string, Set<number>>} */
        const bandRows = {}
        /** @type {{ state: string, moved: string[], missing: string[] }[]} */
        const bad = []
        /** @type {Record<string, number>} */
        const results = {}
        const kept = new Set()
        const drawn = new Set()
        let states = 0
        let rows = 0
        let room = Infinity
        let foot = 0
        const hold = async (/** @type {string} */ state) => {
          const p = await page.evaluate(places)
          states++
          results[p.result] = (results[p.result] ?? 0) + 1
          for (const k of p.kept) kept.add(k)
          if (p.oneRow) rows++
          foot = Math.max(foot, p.foot)
          room = Math.min(room, p.room)
          const moved = []
          const first = (firsts[p.task] ??= {})
          ;(bandRows[p.task] ??= new Set()).add(new Set(BAND.map((k) => p.boxes[k]?.y)).size)
          for (const [k, b] of Object.entries(p.boxes)) {
            drawn.add(k)
            const was = (first[k] ??= b)
            for (const side of /** @type {const} */ (['x', 'y', 'w', 'h'])) if (Math.abs(was[side] - b[side]) > 0.01) moved.push(`${k} ${side} ${was[side]} → ${b[side]}`)
          }
          if (moved.length || p.missing.length || p.scrolled || p.result === 'nothing found') bad.push({ state, moved, missing: p.missing })
        }
        const to = async (/** @type {string} */ query) => {
          await page.evaluate((h) => { location.replace(h) }, `#summary?${query}`)
          await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
          await page.waitForTimeout(60)
          await hold(query)
        }
        await hold('the runs loading, a table')
        await page.evaluate(() => { location.replace('#summary?metric=tps') })
        await page.waitForTimeout(150)
        await hold('the runs loading, a chart')
        holding = false
        for (const route of routes) await route.continue()
        await to('metric=tpkw')
        const c = (await blob(page)).controls
        for (const { value: task } of c.task.options) {
          await to(`task=${task}`)
          const own = (await blob(page)).controls
          for (const { value: metric } of own.metric.options) for (const { value: dev } of own.compare[2].options) await to(`task=${task}&metric=${metric}&dev=${dev}`)
          for (const { value: scen } of own.shape.options) await to(`task=${task}&scen=${encodeURIComponent(scen)}`)
          if (task === 'text') for (const typed of TYPED) await to(`task=text&${typed}`)
          for (const metric of [own.metric.options[0].value, own.metric.options.at(-1).value]) for (const { value: gpu } of own.compare[1].options) await to(`task=${task}&metric=${metric}&gpu=${encodeURIComponent(gpu)}`)
        }
        for (const metric of ['tpkw', 'tps']) for (const q of ['-3', 'llama', 'qwen', 's4']) for (const show of ['featured', 'all']) await to(`metric=${metric}&show=${show}&q=${q}`)
        // Every model picked, on a metric whose labels are long and on every pooling shape: the notes under the chart come
        // and go, and the chart keeps its height.
        for (const from of ['metric=ttft&show=all', 'task=embedding&gpu=hw%3AH100-80GB-HBM3&scen=512%2F0%231', 'task=embedding&gpu=hw%3AH100-80GB-HBM3&metric=e2el&scen=2048%2F0%231', 'task=rerank&metric=e2el']) {
          await to(from)
          for (const { model } of (await blob(page)).perBatch.tiles) await to(`${from}&pick=${encodeURIComponent(model)}`)
        }
        await page.close()
        // The tasks against the first: `apart` is every difference the rule above doesn't allow.
        const near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 0.01
        const names = Object.keys(firsts)
        const base = firsts[names[0] ?? ''] ?? {}
        /** @type {string[]} */
        const apart = []
        const tasks = names.map((task) => {
          const own = firsts[task] ?? {}
          const by = (/** @type {string} */ k, /** @type {'x' | 'y' | 'w' | 'h'} */ side) => (own[k]?.[side] ?? NaN) - (base[k]?.[side] ?? NaN)
          const rowsOf = (/** @type {string} */ t) => [...(bandRows[t] ?? [])]
          const sameRows = JSON.stringify(rowsOf(task)) === JSON.stringify(rowsOf(names[0] ?? ''))
          const step = sameRows ? { x: by('scen', 'w'), y: 0, under: 0 } : { x: by('rngd', 'x'), y: by('rngd', 'y'), under: by('card', 'y') }
          for (const k of Object.keys(own).filter((x) => base[x])) {
            const compare = ['rngd', 'hw', 'ver', 'dev'].includes(k)
            const may = { x: compare ? step.x : 0, y: compare ? step.y : BAND.includes(k) ? 0 : step.under, w: k === 'scen' ? by(k, 'w') : 0, h: 0 }
            for (const side of /** @type {const} */ (['x', 'y', 'w', 'h'])) if (!near(by(k, side), may[side])) apart.push(`${task}: ${k} ${side} by ${by(k, side)}, not ${may[side]}`)
          }
          return { task, shape: own['scen']?.w, bandRows: rowsOf(task), compareX: own['rngd']?.x, compareEnd: (own['dev']?.x ?? 0) + (own['dev']?.w ?? 0), cardTop: own['card']?.y }
        })
        return { tasks, apart, states, rows, room, foot, results, kept: [...kept], drawn: [...drawn], bad: bad.slice(0, 8), more: Math.max(0, bad.length - 8) }
      }
      const sizes = /** @type {[number, number][]} */ ([[1440, 900], [1280, 720]])
      const seen = await Promise.all(sizes.map(([w, h]) => look(w, h)))
      seen.forEach((x, i) => {
        const at_ = `${sizes[i]?.[0]}×${sizes[i]?.[1]}`
        const every = ['task', 'scen', 'rngd', 'hw', 'ver', 'dev', 'metric', 'slo', 'power', 'note', 'bar', 'search', 'count', 'field', 'switch', 'card', 'column 1', 'column 2', 'column 3', 'list', 'chart', 'chart plot', 'footer'].every((k) => x.drawn.includes(k))
        verdict(`still at ${at_} every setting of the band and the bar, the note, the search row, the table's columns, the list, the chart and its footer keep their boxes to 0 px over every metric, Devices option, shape and GPU of each task, a typed server power figure, a search, and the runs arriving; one not used is not drawn, and its place is what is measured`, x.bad.length === 0 && every && x.states > 100 && ['table', 'chart', 'empty', 'loading'].every((k) => (x.results[k] ?? 0) > 0) && ['rngd', 'slo', 'power', 'search'].every((k) => x.kept.includes(k)), { ...x, bad: x.bad.length ? x.bad : [] })
        verdict(`still at ${at_} from one task to another only Shape's width differs, with where Compare's selects start and, where the band has another number of rows, how far down everything under it starts, all by one step; every other place and size is the same to 0 px`, x.tasks.length >= 4 && x.apart.length === 0, { tasks: x.tasks, apart: x.apart })
        verdict(`still at ${at_} on Text, Scenario and Compare are on one row in every state`, JSON.stringify(x.tasks.find((t) => t.task === 'text')?.bandRows) === '[1]', x.tasks.find((t) => t.task === 'text'))
        verdict(`still at ${at_} the bar is one row in every state, and nothing on it or on the band runs past the page`, x.rows === x.states && x.room >= 24, { states: x.states, rows: x.rows, room: x.room })
      })
    }

    if (parts.includes('still')) {
      // Between the narrow page and 1280 the bar can take two rows: at each width it has one height, whatever the metric
      // brings on it and whatever figure is typed, so the result under it doesn't move (Codex on task 4, U1, U4 and C5).
      const look = async (/** @type {number} */ width) => {
        const page = await open('#summary', width, 720)
        /** @type {Record<string, { x: number, y: number, w: number, h: number }>} */
        const first = {}
        /** @type {{ state: string, moved: string[], missing: string[] }[]} */
        const bad = []
        const bars = new Set()
        const powers = new Set()
        // The faces typed figures cut short.
        const cut = []
        let states = 0
        const to = async (/** @type {string} */ query, own = true) => {
          await page.evaluate((h) => { location.replace(h) }, `#summary?${query}`)
          await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
          await page.waitForTimeout(60)
          const p = await page.evaluate(places)
          states++
          bars.add(p.boxes['bar']?.h)
          powers.add(p.boxes['power']?.w)
          const moved = own ? Object.entries(p.boxes).flatMap(([k, b]) => {
            const was = (first[k] ??= b)
            return /** @type {const} */ (['x', 'y', 'w', 'h']).filter((side) => Math.abs(was[side] - b[side]) > 0.01).map((side) => `${k} ${side} ${was[side]} → ${b[side]}`)
          }) : []
          if (moved.length || p.missing.length || p.scrolled) bad.push({ state: query, moved, missing: p.missing })
        }
        await to('metric=tpkw')
        const c = (await blob(page)).controls
        for (const { value: metric } of c.metric.options) for (const { value: dev } of c.compare[2].options) await to(`metric=${metric}&dev=${dev}`)
        for (const typed of TYPED) {
          await to(typed)
          if (await page.locator('.power-control-face').evaluate((e) => e.scrollWidth > e.clientWidth)) cut.push(typed)
        }
        await to('metric=tpkw&gpu=hw%3AH100-80GB-HBM3')
        // Another task's band can be taller, so of these only the bar is compared: a pooling metric, and no result.
        await to('task=embedding', false)
        await to('task=embedding&scen=256%2F0%234', false)
        await page.close()
        return { width, bars: [...bars], powers: [...powers], cut, states, bad: bad.slice(0, 3), more: Math.max(0, bad.length - 3) }
      }
      // 1265: a window of 1280 whose scroll bar takes 15 px.
      const widths = [960, 1000, 1040, 1080, 1120, 1160, 1200, 1240, 1265, 1280]
      /** @type {Awaited<ReturnType<typeof look>>[]} */
      const seen = []
      for (let i = 0; i < widths.length; i += 3) seen.push(...(await Promise.all(widths.slice(i, i + 3).map(look))))
      verdict('still at ten widths from 960 to 1280 the bar has one height, one row from 1265, and all on it and under it one place, over every metric, Devices option and typed server power figure, the ordinary ones said whole; the bar too with a pooling metric and with no result', seen.length === widths.length && seen.every((x) => x.states > 20 && x.bars.length === 1 && x.powers.length === 1 && !x.bad.length && (x.width < 1265 || x.bars[0] === 36) && x.cut.every((q) => q === TYPED.at(-1))), seen)
    }

    if (parts.includes('perbatch')) {
      // The row picked stays in the list's view, whole with its ring, when the rows' order or the list's height changes with
      // the pick the same; the page itself doesn't move (Codex on task 4, U2).
      const page = await open('#summary?metric=ttft&show=all', 1280, 720)
      // By the address: the driver's press would scroll the page to the row first.
      const pick = await page.locator('[data-shown-row]').last().getAttribute('data-shown-row')
      await page.evaluate((p) => { location.replace(`#summary?metric=ttft&show=all&pick=${encodeURIComponent(p ?? '')}`) }, pick)
      await settle(page)
      /** @type {{ step: string, ok: boolean, saw: unknown }[]} */
      const seen = []
      const read = async (/** @type {string} */ step) => {
        await page.waitForTimeout(150)
        const saw = await page.evaluate(() => {
          const row = document.querySelector('.model-picker [aria-pressed="true"]')
          const [r, b] = [row?.getBoundingClientRect(), row?.closest('.model-picker')?.getBoundingClientRect()]
          return { picked: row?.getAttribute('data-shown-row') ?? null, at: [...document.querySelectorAll('[data-shown-row]')].indexOf(row ?? document.body), row: r && [r.top, r.bottom], box: b && [b.top, b.bottom], whole: !!r && !!b && r.top - 3 >= b.top - 0.5 && r.bottom + 3 <= b.bottom + 0.5, page: scrollY + (document.querySelector('[data-region="main"]')?.scrollTop ?? 0) }
        })
        seen.push({ step, ok: saw.whole && saw.picked === pick && saw.page === 0, saw })
      }
      await read('the last row picked')
      const { metric } = (await blob(page)).controls
      for (const m of [...metric.options.filter((/** @type {any} */ o) => !['tpkw', 'rack', 'users'].includes(o.value)), metric.options.find((/** @type {any} */ o) => o.value === 'ttft')]) {
        await choose(page, 'Metric', m.label)
        await settle(page)
        await read(`metric ${m.value}`)
      }
      for (const h of [560, 720, 480]) {
        await page.setViewportSize({ width: 1280, height: h })
        await read(`the window ${h} px tall`)
      }
      await page.close()
      verdict('perbatch the row picked stays in the list\'s view, whole with its ring, through every metric\'s order and a shorter window, and the page doesn\'t move', seen.length > 7 && new Set(seen.map((x) => /** @type {any} */ (x.saw).at)).size > 1 && seen.every((x) => x.ok), seen)
    }

    if (parts.includes('narrow')) {
      // On a phone the list is one select: Down in the search goes to it (Codex on task 4, U7).
      const page = await open('#summary?metric=tps&q=qwen', 375, 800)
      await page.locator('[data-control="q"]').focus()
      await page.keyboard.press('ArrowDown')
      const to = await page.evaluate(() => document.activeElement?.getAttribute('data-control') ?? document.activeElement?.tagName)
      await page.close()
      verdict('narrow at 375 px Down in the search goes to the model select', to === 'pick', to)
      // With nothing ranked the method note isn't drawn: on a phone its place takes no row in the bar either.
      /** @type {{ width: number, bar: number | undefined, drawn: number, note: boolean }[]} */
      const bars = []
      for (const width of [320, 360, 375, 400, 480, 560, 640]) {
        const p = await open('#summary?task=embedding&scen=256%2F0%234', width, 800)
        bars.push({ width, ...(await p.evaluate(() => {
          const bar = document.querySelector('[role="toolbar"]')
          const drawn = [...(bar?.querySelectorAll('[data-control]') ?? [])].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect())
          return { bar: bar?.getBoundingClientRect().height, drawn: Math.max(...drawn.map((b) => b.bottom)) - Math.min(...drawn.map((b) => b.top)), note: !!document.querySelector('[data-method-note]') }
        })) })
        await p.close()
      }
      verdict('narrow from 320 to 640 px, with nothing ranked, the bar is as tall as the controls drawn on it: the method note\'s kept place takes no row', bars.every((x) => !x.note && x.bar !== undefined && Math.abs(x.bar - x.drawn) <= 0.5), bars)
    }

    // ---- empty (Codex on task 3, #5 and #6) -----------------------------------------------------------------------
    if (parts.includes('empty')) {
      // Whether the line is true is worked out from the site's own index: which models have a run on each side here.
      const index = await (await fetch(`${app.base}data/index.json`)).json()
      const { family } = await app.load('/src/domain/platforms.ts')
      const page = await open('#summary')
      const drawn = await page.evaluate(places)
      /** @param {string} hash */
      const read = async (hash) => {
        const p = await open(hash)
        const saw = await p.evaluate(() => ({
          line: document.querySelector('[data-summary-empty]')?.textContent?.replace(/\u202f/g, ' ') ?? null,
          search: document.querySelectorAll('[data-control="q"], [data-control="show"], [data-model-count]').length,
          kept: document.querySelectorAll('[data-not-drawn="q show"]').length,
          top: document.querySelector('[data-summary-empty]')?.getBoundingClientRect().y,
        }))
        const boxes = (await p.evaluate(places)).boxes
        const b = await blob(p)
        await p.close()
        return { hash, ...saw, row: boxes['search'], facts: { shape: b.controls.shape.value, dev: b.controls.compare[2].value } }
      }
      const top = await page.evaluate(() => document.querySelector('.summary-under')?.getBoundingClientRect().y)
      await page.close()
      const eight = await read('#summary?dev=8')
      const other = await read('#summary?gpu=hw%3AMI300X')
      const shape = await read('#summary?task=embedding&scen=256%2F0%234')
      const runs = /** @type {any[]} */ index.runs.filter((/** @type {any} */ r) => r.kind === 'baseline' && r.task === 'text' && r.shapes.includes(eight.facts.shape) && (family(r.hw) !== 'rngd' || r.ver === '2026.4.0'))
      const of = (/** @type {(r: any) => boolean} */ f) => new Set(runs.filter(f).map((/** @type {any} */ r) => r.model))
      const rngd = of((r) => family(r.hw) === 'rngd')
      const rngd8 = of((r) => family(r.hw) === 'rngd' && r.n === 8)
      const gpu8 = of((r) => family(r.hw) === 'rtx' && r.n === 8)
      const both = [...rngd8].filter((m) => gpu8.has(m))
      // Users per rack where a side's server draws more than the rack has: its rows read 0, none has a multiple, and the
      // first line under the rows says which side doesn't fit, with the figures. Where both fit, no such line.
      const NONE_FIT = {
        '#summary?metric=rack&rack=5': 'No RTX PRO 6000 server fits in the rack: an 8-card server draws 6.5 kW and the rack has 5 kW.',
        '#summary?metric=rack&rack=7&kw_rngd=8': 'No RNGD server fits in the rack: an 8-card server draws 8 kW and the rack has 7 kW.',
        '#summary?metric=rack&rack=2': 'No server fits in the rack: an 8-card RNGD server draws 3 kW, an 8-card RTX PRO 6000 server 6.5 kW, and the rack has 2 kW.',
        '#summary?metric=rack&rack=6.5': null,
        '#summary?rack=2': null,
      }
      const fits = []
      for (const [hash, want] of Object.entries(NONE_FIT)) {
        const p = await open(hash)
        const drawn_ = await p.evaluate(() => ({ foot: document.querySelector('[data-summary-caption]')?.innerHTML.replace(/<[^>]+>/g, '|').replace(/\u202f/g, ' ').split('|').filter((x) => x.trim() !== '') ?? [], main: document.querySelector('main')?.textContent ?? '' }))
        const shown = (await blob(p)).rows.length
        await p.close()
        const first = drawn_.foot.find((/** @type {string} */ x) => /fits in the rack/.test(x)) ?? null
        fits.push({ hash, first, rows: shown, atLeastNone: /≥0(?![\d.])/.test(drawn_.main), ok: first === want && (want === null || drawn_.foot[0] === want) && shown > 0 && !/≥0(?![\d.])/.test(drawn_.main) })
      }
      verdict('empty a rack too small for one server: the first line under the rows names the side that does not fit, or both, with the figures; none where both fit or on another metric; its users read 0, never "≥0"', fits.every((x) => x.ok), fits)
      const saw = { eight, other, shape, top, models: { rngd: rngd.size, 'RNGD ×8': rngd8.size, 'RTX PRO 6000 ×8': gpu8.size, both: both.length } }
      verdict('empty with nothing ranked (#summary?dev=8, a GPU with no shared model, a shape with no RNGD run) the search, the switch and the count are not drawn, and their place is kept: what is under them starts where it does with a ranking', [eight, other, shape].every((x) => x.search === 0 && x.kept === 1 && x.top === top && x.row?.y === drawn.boxes['search']?.y && x.row?.h === drawn.boxes['search']?.h), saw)
      verdict('empty the line says what is missing and is true: at #summary?dev=8 RNGD has results here, but no model has one on both sides at ×8', eight.line === 'With these settings, no model has a result for both RNGD and RTX PRO 6000 at ×8 and 20 tok/s per user.' && rngd.size > 0 && rngd8.size > 0 && both.length === 0 && /^With these settings, no model has a result for both RNGD and MI300X at 20 tok\/s per user\.$/.test(other.line ?? '') && shape.line === 'No RNGD results for this task and shape.', saw)
    }
  } finally {
    if (errors.length) {
      printVerdict('FAIL', 'no page error', errors.slice(0, 5))
      failed++
    }
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
