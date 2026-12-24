/// <reference lib="dom" />
// Releases in the browser (slice 6 task 6): the column, the bar, the head and the states, on the dev server (5181,
// strictPort) or, with --base, on the site `npm run checks` serves (the main reference set). Exit 1 on any FAIL.
//
//   selects   every select of the column and the bar, opened, lists exactly the options of the page's blob, in order,
//             the value selected, on four links (the default, a per-batch metric, Image + text, the arrows view); in the
//             arrows view Sort by is disabled on "Total" and described by its reason: the blob is what parity compares
//             with the old page
//   address   every control, set from the page after arriving from Explorer by the tab: "more", Show, Sort by, the view
//             switch (both ways), Metric, SLO, Rack power, server power, Devices, Shape, Task. Each replaces the address
//             (no Back step, D130), writes exactly its key and raw value (decoded), and survives a reload on its own;
//             then one Back leaves the page for Explorer
//   oldlinks  every main-set link of tests/links/releases.txt opened at its new address (the address a reader asks):
//             arriving rewrites nothing; a Metric change keeps every other key and value and adds no Back step; the page
//             opened there again settles on the same controls (parity holds them to the old page)
//   arrival   arriving writes nothing (`sentinel=1` and `kw_rngd=4` stay as written), and both survive a control change;
//             from Explorer, the Releases tab carries the kw_ keys and nothing else
//   metric    SLO, Rack power, the Server power card and the view switch come and go with the metric, on every Text
//             metric and an Image + text one (D128, D140)
//   power     Server power always open (feedback round 1 task 3, F11): a plain card, its field drawn, the figure followed
//             by "kW", no button or caret; a typed figure shows in its field after a reload and a metric change
//   back      plan review Codex #13 on this page: from Explorer by the tab, a server power set, then an SLO or server power
//             figure left pending, Back, a click away, Forward: nothing pending reaches Explorer or the entry left, and
//             Explorer gains the carried power only where it has none of its own; in-page Back with an SLO pending
//             writes nothing; retyped and committed where it was typed, it is written
//   states    D145: the index loading (the title and the shared line, no column) and refused (the failure line, no
//             column); run files loading (the column, the panel's bar and head, the kit's spinner, no result); a run file
//             refused (the failure line in the panel, the column usable)
//   stale     a run file held back: the column works (Metric, Task) and no result worked out for other controls is drawn;
//             a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened fresh; from a
//             table and from arrows with rows, files held for another Task: no result of any kind, no earlier row
//   race      the late-file race (slice 5's, pointed here): a run file of selection A held, B chosen and drawn, then A
//             answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time;
//             with the table drawn, and again with the arrows (Releases task 8)
//   keyboard  Tab reaches Devices, the Task chips, Shape, SLO, RNGD's server power, Metric, Sort by, Models (and Show and the
//             step at Top 10; F17), the view switch, "How this is calculated", in order, each with a visible ring
//   note      the method note as a hover-and-press panel (feedback round 1 task 5, F13; Codex #11), by pointer, keyboard
//             and touch: harness.mjs noteChecks, shared with RNGD vs GPU
//   models    feedback round 1 task 8 (F17, F18): the Models chips pressed by pointer, Show comes and goes after them
//             with Metric, Sort by and Models unmoved, at 1440 and 375; the Featured line in rows exactly under
//             Featured (Codex #16: a model at two counts is two rows; the main set has none, so page.test.ts and the six
//             pass hold that case); "Show all models" on the line where Featured hides every row writes show=all (Codex
//             #14), focus then on the first row; under Top 10, "more" focused once and pressed by Enter alone until it
//             goes, focus judged where the page left it: on the button while it stays, then on the first row the last
//             step showed, against the rows shown just before that press (Releases task 7; plan review Codex #13;
//             slice 6 review #12), in the table, the arrows (task 8) and the tiles (task 9)
//   narrow    at 375 px nothing is wider than the window, and nothing in the column, the bar, the head, the caption or
//             the body runs past it, except inside a kit table's scroll box that is itself inside the window, named and
//             a tab stop while it overflows, whose last cell is whole once it is scrolled to its end (Releases task 7;
//             plan review Codex #1): the default, a changed server power figure, the method note open, the arrows view,
//             a per-batch metric, the empty lines, every row, Top 10 with its step button, loading and a failed file
//   table     Releases task 7, step C: the table as drawn against the grid in the blob (heads, the counts row first,
//             each row's header said with its count, every value, step, class and glyph, Total and its span), a rule
//             beside every ▼ step and nowhere else, each mark's colour its class's, no red and no fill, the type of
//             Model, Total, steps and counts at 1440 and 375, the counts equal to the glyphs under Show on All, only
//             Total marked sorted and only under the Total sort. Releases task 9b: past the band the glyph alone in the
//             kit's status mark colour (▲ success, ▼ danger) in steps, Total and counts; inside the band and on a zero
//             count, muted, glyph too; the counts row's label as worded, in at most two lines at 1440; the ▼ glyph the
//             one red allowed
//   arrows    Releases task 8 (D141; plan review Codex #4, #9, #14, #18), on the {arrows} links that draw arrows, five on
//             each set: the rows are the old page's in its Total order whatever Sort by says, with Total and each tick's
//             release and multiple; every mark (the dot, each tick, each head's tip, the axis labels) within 1 px of the
//             place the oracle works out on its own from the old page's values (arrow-oracle.testing.ts, the sample of
//             task 1's reader) on the track's measured box; the strip from 0.98× to 1.02×; the head the way Total moved,
//             none at equal endpoints; the releases said as text with the track hidden and the kit Tooltip holding the
//             same words on hover, no tab stop added; row headers said with their count; colours by Total's class; no
//             red; type at 1440 and 375; the track inside its cell at 1440 and at least 192 px at 375 in a named scroll box
//             Releases task 9b: Total's glyph alone in the status mark colour past the band; no red but Total's ▼ glyph
//   perbatch  Releases task 9 (D142; plan review Codex #10, #11), on every per-batch link, against the old page's values
//             (task 1's reader): the tiles (id, title, order, line and figure, the pick), the chart read by keyboard at
//             1440 (heading, series newest first, every batch's label with its multiple and values), the caption's
//             second line; the newest series' bars and legend key the brand colour and nothing else; the tile figure's
//             type and class colour, nothing cut, at 1440 and 375; a tile press writes pick, replacing the address; the
//             "Per batch:" line and the readings lines each exactly where they belong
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
//             readings as text at 375, a chart of one batch (Codex #11), the two-count model's tiles named with
//             "RNGD ×4" and "RNGD ×8" and told apart by pick
//   models    the Top 10 journey alone, as on main (slice 6 review #12): 37 rows, so "more" takes two presses, Top 20
//             with focus kept on the button, then all with focus on row 21, the first the second press showed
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
import { sentinelHolds, setOfIndex } from './site-sets.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PARTS = ['selects', 'address', 'bodies', 'oldlinks', 'arrival', 'metric', 'power', 'back', 'states', 'stale', 'race', 'keyboard', 'note', 'narrow', 'models', 'table', 'arrows', 'perbatch']
// The six set's pass (--set six): its own parts, on its own site.
const SIX_PARTS = ['identity', 'witness', 'table', 'arrows', 'perbatch', 'models']
// The default selection's run files (Text, RNGD): held back where a check needs them late. Image + text's are other files.
const TEXT_FILE = /RNGD_[^/]*--text--[^/]*\.json$/
const IMAGE_FILE = /RNGD_[^/]*--image-text--[^/]*\.json$/
// What the six pass must reach, at least: links whose table holds one model at two counts, whose table has six release
// columns, whose per-batch chart six series. Counted on the six set's 31 links when the pass was written (Releases task
// 7, 21 Dec): 11, 13 and 2.
const SIX_WITNESSES = { twoCounts: 11, sixReleases: 13, sixSeries: 2 }
// The six set's model at two counts (tests/results-six/make-six-runs.mjs).
const TWO_COUNTS = 's6-two-counts'
// The counts row's label as the brief words it (Releases task 9b; the designer, 21 Dec), and what is said for it.
const COUNTS_LABEL = 'Models better ▲ / worse ▼ than the previous release'
const COUNTS_SAID = 'Models better or worse than the previous release'

/**
 * Releases task 9b: how a ChangeMark (a step or Total) is painted, read in the page. Past the band: one glyph, its
 * class's own, in the kit's mark colour (▲ success, ▼ danger), and the multiple in the text colour. Inside the band: no
 * glyph, and every seen part muted. Gives null when right, otherwise what is off.
 * @param {Element} mark @param {string | null} change @param {{ fg: string, muted: string, up: string, down: string }} c
 */
function markPaint(mark, change, c) {
  const colour = (/** @type {Element} */ e) => getComputedStyle(e).color
  const hidden = mark.querySelector(':scope > [aria-hidden="true"]')
  const glyphs = [...mark.querySelectorAll('.change-mark-glyph')]
  if (change === 'inside') {
    const off = [mark, ...(hidden ? [hidden, ...hidden.querySelectorAll('*')] : [])].filter((e) => colour(e) !== c.muted)
    return glyphs.length || off.length || !hidden ? `inside: ${glyphs.length} glyphs, colours ${off.map(colour).join(' ')}` : null
  }
  const want = change === 'up' ? { g: '▲', c: c.up } : change === 'down' ? { g: '▼', c: c.down } : null
  const g = glyphs[0]
  if (!want || glyphs.length !== 1 || !g || (g.textContent ?? '') !== want.g || colour(g) !== want.c || !hidden || colour(hidden) !== c.fg) {
    return `${change}: ${glyphs.length} glyphs "${g?.textContent ?? ''}" ${g ? colour(g) : ''}, multiple ${hidden ? colour(hidden) : 'none'}`
  }
  return null
}
const PAINT = `window.__markPaint = ${markPaint.toString()}`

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
  /** A Models chip (F17), scrolled to where out of sight and pressed by the pointer at its centre, as a reader presses.
   *  @param {Page} page @param {string} name */
  const chip = async (page, name) => {
    const target = page.locator('[data-models-switch]').getByRole('radio', { name, exact: true })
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
  const drawnOf = (d) => ({ state: d.blob.state, controls: d.blob.controls, words: d.blob.words, total: d.blob.total, more: d.blob.more, rows: d.blob.rows, panel: d.panel, view: d.view, bar: d.bar, controlsDrawn: d.controls })
  // A drawn result of any kind (Releases task 7, step B; plan review Codex #7): the body the page marks as its result,
  // whatever it is (the table, the arrows, the tiles and chart, an empty line).
  const RESULT = '[data-view] [data-releases-result]'

  try {
    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      /** @type {unknown[]} */
      const bad = []
      let opened = 0
      let fixedSeen = null
      for (const hash of ['#releases', '#releases?show=10', '#releases?metric=tps', '#releases?task=image-text', '#releases?view=arrows&sort=abs']) {
        const page = await open(hash)
        const b = await blob(page)
        const c = b.controls
        // F17: Show is drawn unless Models is Featured; the Models chips with a featured list, as the blob's.
        const showDrawn = c.models?.value !== 'featured'
        const chips = await page.locator('[data-models-switch] [role="radio"]').evaluateAll((xs) => xs.map((x) => [x.textContent, x.getAttribute('aria-checked')]))
        const wantChips = (c.models?.options ?? []).map((/** @type {any} */ o) => [o.label, String(o.value === c.models.value)])
        const showCount = await page.getByRole('combobox', { name: 'Show', exact: true }).count()
        if (JSON.stringify(chips) !== JSON.stringify(wantChips) || showCount !== (showDrawn ? 1 : 0)) bad.push({ hash, chips, wantChips, showCount, showDrawn })
        for (const control of [c.dev, c.shape, c.metric, c.sort, ...(showDrawn ? [c.show] : [])]) {
          const trigger = page.getByRole('combobox', { name: control.label, exact: true })
          if (control.key === 'sort' && c.sort.fixed) {
            // Fixed in the arrows view: disabled on "Total", described by its reason (plan review Codex #8).
            const shown = { disabled: await trigger.isDisabled(), text: ((await trigger.textContent()) ?? '').trim(), described: await trigger.evaluate((e) => (e.getAttribute('aria-describedby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent ?? '').join(' ')) }
            fixedSeen = shown
            if (!shown.disabled || shown.text !== 'Total' || shown.described !== c.sort.fixed) bad.push({ hash, name: control.label, shown })
            continue
          }
          await trigger.click()
          const list = page.getByRole('listbox', { name: control.label, exact: true })
          await list.waitFor({ timeout: 3000 })
          const drawn = await list.getByRole('option').allTextContents()
          const selected = await list.locator('[role="option"][aria-selected="true"]').allTextContents()
          opened++
          const want = control.options.map((/** @type {any} */ o) => o.label)
          const wantSelected = control.options.filter((/** @type {any} */ o) => o.value === control.value).map((/** @type {any} */ o) => o.label)
          if (JSON.stringify(drawn) !== JSON.stringify(want) || JSON.stringify(selected) !== JSON.stringify(wantSelected)) bad.push({ hash, name: control.label, drawn, want, selected, wantSelected })
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
        await page.close()
      }
      verdict('selects every select, opened, lists the blob\'s options in order with its value selected (5 links); in the arrows view Sort by is disabled on "Total", described by its reason; the Models chips as the blob\'s, and Show only while Models is not Featured (F17)', bad.length === 0 && opened === 20 && fixedSeen !== null, { opened, fixed: fixedSeen, bad })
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
      /** What a reload must keep: the controls, the state, the total and "more". @param {Record<string, any>} b */
      const kept = (b) => JSON.stringify([b.controls, b.state, b.total, b.more])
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
        const others = [...new URLSearchParams(before.hash.split('?').slice(1).join('?'))].filter(([k]) => k !== pair.slice(0, pair.indexOf('=')))
        const wrote = holds(now.hash, pair) && others.every(([k, v]) => valueIn(now.hash, k) === v)
        steps.push({ step: name, hash: now.hash, added: now.length - start.length, wrote, reloaded: again.hash === now.hash && kept(await blob(page)) === was })
      }
      // F17: each of the five values of `show`, reached by Models, Show or the step, and written exactly.
      await step('Models: All', 'show=all', () => chip(page, 'All'))
      await step('Show: Top 50', 'show=50', () => choose(page, 'Show', 'Top 50'))
      await step('Show: Top 20', 'show=20', () => choose(page, 'Show', 'Top 20'))
      await step('Show: Top 10', 'show=10', () => choose(page, 'Show', 'Top 10'))
      await step('"more"', 'show=all', () => page.locator('.releases-more').click())
      await step('Models: Featured', 'show=featured', () => chip(page, 'Featured'))
      await step('Models: All, again', 'show=all', () => chip(page, 'All'))
      await step('Show', 'show=10', () => choose(page, 'Show', 'Top 10'))
      await step('Sort by', 'sort=latest', () => choose(page, 'Sort by', 'Latest release'))
      await step('the view switch, to Arrows', 'view=arrows', () => page.getByRole('radio', { name: 'Arrows', exact: true }).click())
      await step('the view switch, back to Table', 'view=table', () => page.getByRole('radio', { name: 'Table', exact: true }).click())
      await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
      await step('SLO', 'slo=15', () => type(page, 'SLO (tok/s per user)', '15'))
      await step('Rack power', 'rack=13.5', () => type(page, 'Rack power', '13.5'))
      // Server power is always open (F11): its field is typed into straight away.
      await step('server power, RNGD', 'kw_rngd=4', () => type(page, 'RNGD', '4'))
      await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
      await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
      await step('Task', 'task=image-text', () => page.getByRole('radio', { name: 'Image + text', exact: true }).click())
      const end = await at(page)
      await page.goBack()
      await page.waitForTimeout(800)
      const back = await at(page)
      const all = ['show=10', 'sort=latest', 'view=table', 'metric=rack', 'slo=15', 'rack=13.5', 'kw_rngd=4', 'dev=4', 'scen=128/128', 'task=image-text'].every((k) => holds(end.hash, k))
      verdict(
        'address every control replaces the address (no Back step), writes exactly its key and raw value, and survives a reload; one Back then leaves for Explorer',
        steps.length === 18 && steps.every((x) => x.added === 0 && x.wrote && x.reloaded) && all && back.hash.startsWith('#explorer'),
        { steps: steps.map((x) => `${x.step}: ${x.added === 0 ? 'replace' : `+${x.added}`}, ${x.wrote ? 'its key alone' : 'NOT its key alone'}, ${x.reloaded ? 'kept on reload' : 'NOT kept on reload'}`), end: end.hash, back: back.hash },
      )
      await page.close()
    }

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
      // draws the tiles and chart, else `view=arrows` the arrows, else the table (an unknown metric is TPS per kW's);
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
        `oldlinks every main-set link (${links.length}) opens on its body, worked out from its address: a per-batch metric's tiles and chart, else the arrows for view=arrows, else the table; drawn as that body or its empty line (Releases task 10)`,
        links.length === RELEASES_LINK_COUNT.main && offBody.length === 0 && Object.keys(bodies).some((k) => k.startsWith('per-batch as per-batch')) && Object.keys(bodies).some((k) => k.startsWith('arrows as arrows')) && Object.keys(bodies).some((k) => k.startsWith('table as table')),
        { bodies, off: offBody },
      )
    }

    // ---- arrival ------------------------------------------------------------------------------------------------
    if (parts.includes('arrival')) {
      const page = await open('#releases?sentinel=1&kw_rngd=4')
      const arrived = await at(page)
      // A control change: Models' All (F17; under Featured, Show is not drawn).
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
        const shown = await page.evaluate(() => {
          const column = document.querySelector('.side-page-column')
          const labels = [...(column?.querySelectorAll('label') ?? [])].filter((l) => !l.closest('[data-group="power"]')).map((l) => l.textContent)
          return { slo: labels.includes('SLO (tok/s per user)'), rack: labels.includes('Rack power'), power: !!column?.querySelector('.control-groups-card[data-group="power"]'), view: !!document.querySelector('[role="toolbar"] .view-bar-end [role="radiogroup"]') }
        })
        const want = { slo: m.uses.slo, rack: m.uses.rack, power: m.uses.serverPower, view: m.perBatch === undefined }
        seen.push({ task, metric: m.id, ...shown, ok: JSON.stringify(shown) === JSON.stringify(want) })
      }
      await page.close()
      verdict('metric SLO, Rack power, the Server power card and the view switch show exactly for the metrics that use them (every Text metric, an Image + text one)', seen.every((x) => /** @type {any} */ (x).ok) && seen.length >= 11, seen)
    }

    // ---- power --------------------------------------------------------------------------------------------------
    // Feedback round 1 task 3 (F11): Server power is a plain card, always open, its field drawn, the figure followed by
    // "kW"; nothing to open or close. A typed figure shows in its field after a reload and a metric change that keeps
    // the card.
    if (parts.includes('power')) {
      const page = await open('#releases')
      const card = async () =>
        page.evaluate(() => {
          const c = document.querySelector('.side-page-column .control-groups-card[data-group="power"]')
          const rows = [...(c?.querySelectorAll('.ui-field') ?? [])]
          return {
            title: c?.querySelector('h2')?.textContent ?? null,
            buttons: [...(c?.querySelectorAll('button') ?? [])].filter((b) => !b.closest('[data-slot="number-field"]')).length,
            expanded: c?.querySelectorAll('[aria-expanded], [data-slot^="collapsible"], [inert]').length ?? 0,
            rows: rows.map((f) => `${f.querySelector('label')?.textContent} ${f.querySelector('input')?.value} ${f.querySelector('.server-power-unit')?.textContent ?? ''}`.trim()),
            drawn: rows.length > 0 && rows.every((f) => f.checkVisibility()),
          }
        })
      const first = await card()
      await type(page, 'RNGD', '5')
      await waitPair(page, 'kw_rngd=5')
      await page.reload()
      await settle(page)
      const reloaded = await card()
      await choose(page, 'Metric', 'Users per rack at SLO')
      await waitPair(page, 'metric=rack')
      await settle(page)
      const afterMetric = await card()
      const plain = (/** @type {Awaited<ReturnType<typeof card>>} */ c) => c.title === 'Server power' && c.buttons === 0 && c.expanded === 0 && c.drawn
      const ok =
        [first, reloaded, afterMetric].every(plain) &&
        JSON.stringify(first.rows) === JSON.stringify(['RNGD 3 kW']) &&
        JSON.stringify(reloaded.rows) === JSON.stringify(['RNGD 5 kW']) &&
        JSON.stringify(afterMetric.rows) === JSON.stringify(reloaded.rows)
      verdict('power Server power is a plain card, always open, its figure followed by "kW"; a typed figure shows in its field after a reload and a metric change (F11)', ok, { first, reloaded, afterMetric })
      await page.close()
    }

    // ---- back (plan review Codex #13) -----------------------------------------------------------------------------
    if (parts.includes('back')) {
      const kv = (/** @type {string} */ hash) => Object.fromEntries(new URLSearchParams(hash.split('?').slice(1).join('?')))
      const hashOf = (/** @type {Page} */ p) => p.evaluate(() => location.hash)
      const pending = async (/** @type {Page} */ p, /** @type {string} */ name, /** @type {string} */ value) => {
        const f = p.getByRole('spinbutton', { name, exact: true })
        await f.click()
        await f.press('ControlOrMeta+a')
        await p.keyboard.type(value)
      }
      /** @type {unknown[]} */
      const seen = []
      // Across pages: Explorer, the Releases tab, server power set, an edit left pending, Back, a click away; Forward.
      for (const [field, typed, key] of [['SLO (tok/s per user)', '25', 'slo'], ['RNGD', '7', 'kw_rngd']]) {
        for (const start of ['#explorer?model=x', '#explorer?kw_rngd=4&kw_h100=11']) {
          const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
          page.on('pageerror', (e) => errors.push(e.message))
          await page.goto(app.base + start)
          await page.waitForSelector('[data-resolved] .side-page', { timeout: 20000 })
          await page.getByRole('tab', { name: 'Releases' }).click()
          await settle(page)
          await type(page, 'RNGD', '5')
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
      await pending(page, 'SLO (tok/s per user)', '25')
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
      await pending(page, 'SLO (tok/s per user)', '26')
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
            column: !!document.querySelector('.side-page-column'),
            bar: [...document.querySelectorAll('[role="toolbar"] label')].map((l) => t(l)),
            title: t(document.querySelector('.side-page-main h2')),
            spinner: !!(body ?? main)?.querySelector('[data-slot="spinner"], .ui-spinner'),
            alert: t((body ?? main)?.querySelector('[role="alert"], [data-slot="alert"]')),
            // A drawn result of any kind, by its marker (Releases task 7): its kind, and its words.
            result: document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null,
            line: t(document.querySelector('[data-view] [data-releases-result]')),
            state: JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}').state ?? null,
          }
        })
      // The index held: the title and the loading line, no column.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route('**/data/index.json', () => {})
        await p.goto(`${app.base}#releases`)
        await p.waitForSelector('main h1')
        await p.waitForTimeout(800)
        seen.indexLoading = await look(p)
        await p.close()
      }
      // The index refused: the title and the failure line, no column.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route('**/data/index.json', (r) => r.fulfill({ status: 404, body: 'Not found' }))
        await p.goto(`${app.base}#releases`)
        await p.waitForFunction(() => /Could not load the data/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 10000 })
        seen.indexFailed = await look(p)
        await p.close()
      }
      // Run files held: the column, the panel's bar and head, the spinner; no result.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await p.route(TEXT_FILE, () => {})
        await p.goto(`${app.base}#releases`)
        await p.waitForSelector('[data-releases]')
        await p.waitForTimeout(1200)
        seen.runsLoading = await look(p)
        await p.close()
      }
      // A run file refused: the failure line in the panel; the column stays and works.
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
        await p.getByRole('radio', { name: 'Image + text', exact: true }).click()
        await waitPair(p, 'task=image-text')
        await settle(p)
        seen.afterFailure = await look(p)
        await p.close()
      }
      const s = /** @type {Record<string, any>} */ (seen)
      const ok =
        JSON.stringify(s.indexLoading.h1) === '["Releases"]' && !s.indexLoading.column && s.indexLoading.spinner && s.indexLoading.state === null &&
        JSON.stringify(s.indexFailed.h1) === '["Releases"]' && !s.indexFailed.column && /^Could not load the data: /.test(s.indexFailed.alert) &&
        s.runsLoading.column && s.runsLoading.state === 'loading' && s.runsLoading.spinner && s.runsLoading.bar.join() === 'Metric,Sort by,Models,View' && s.runsLoading.title !== '' && s.runsLoading.result === null && s.runsLoading.line === '' &&
        s.runFailed.column && s.runFailed.state === 'failed' && /^Could not load the data: /.test(s.runFailed.alert) && s.runFailed.result === null && !s.runFailed.spinner &&
        s.afterFailure.state === 'ready' && s.afterFailure.alert === '' && s.afterFailure.result !== null && /measured/.test(s.afterFailure.line)
      verdict('states the index loading (the title and the line, no column) and refused (the failure line, no column); run files loading (the column, the bar and head, the spinner, no result); a run file refused (the failure line in the panel; the column works)', ok, seen)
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
        return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: await page.locator(RESULT).count(), more: await page.locator('.releases-more').count(), spinner: await page.locator('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').count() }
      }
      const waiting = await state()
      await choose(page, 'Metric', 'Output TPS')
      await waitPair(page, 'metric=tps')
      await page.waitForTimeout(500)
      const otherMetric = await state()
      await page.getByRole('radio', { name: 'Image + text', exact: true }).click()
      await waitPair(page, 'task=image-text')
      await settle(page)
      const imageText = await state()
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      await waitPair(page, 'task=text')
      await page.waitForTimeout(1000)
      const textAgain = await state()
      await page.close()
      const none = (/** @type {any} */ s) => s.state === 'loading' && s.total === null && s.rows === 0 && s.line === 0 && s.more === 0 && s.spinner > 0
      verdict('stale with the run files held back the column works and the panel waits; no result worked out for other controls is drawn', asked.length > 0 && none(waiting) && none(otherMetric) && imageText.state === 'ready' && imageText.line > 0 && none(textAgain), { held: asked.length, waiting, otherMetric, imageText, textAgain })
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
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-view] [data-releases-result]').length, more: document.querySelectorAll('.releases-more').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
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
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-view] [data-releases-result]').length, more: document.querySelectorAll('.releases-more').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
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
      // table (task 7), the arrows (task 8), the tiles and chart (task 9).
      const fromContent = async (/** @type {string} */ hash) => {
        const p = await open(hash)
        const before = await p.evaluate(() => ({ kind: document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null, keys: [...document.querySelectorAll('[data-view] [data-shown-row]')].map((e) => e.getAttribute('data-shown-row') ?? '') }))
        /** @type {import('playwright-core').Route[]} */
        const held = []
        await p.route(IMAGE_FILE, (route) => void held.push(route))
        await p.getByRole('radio', { name: 'Image + text', exact: true }).click()
        await waitPair(p, 'task=image-text')
        await p.waitForTimeout(1200)
        const during = await p.evaluate((keys) => {
          const panel = document.querySelector('.side-page-main [data-slot="card"]')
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
      const tiles = await fromContent('#releases?show=all&metric=tps')
      verdict(
        'stale from tiles and a chart, files held for another Task: the spinner, no result of any kind, none of the earlier tiles\' keys in the panel (Releases task 9)',
        held(tiles, 'per-batch'),
        { from: { kind: tiles.before.kind, tiles: tiles.before.keys.length }, held: tiles.n, during: tiles.during },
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
            await page.getByRole('radio', { name: 'Image + text', exact: true }).click()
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
          return { how, held: before, finished, states, same: JSON.stringify(got) === JSON.stringify(want), got: { state: got.state, task: got.controls?.task?.value, total: got.total } }
        }
        const seen = [await race('answers'), await race('fails'), await race('back')]
        return { seen, ready: want.state === 'ready', kind: want.panel?.result?.kind ?? null }
      }
      const table = await races('')
      verdict('race A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (one state, 2.5 s watched)', table.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && table.ready, table.seen)
      const arrows = await races('&view=arrows')
      verdict('race with the arrows drawn: A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (Releases task 8)', arrows.kind === 'arrows' && arrows.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && arrows.ready, { kind: arrows.kind, seen: arrows.seen })
      const perBatch = await races('&metric=tps')
      verdict('race with tiles and a chart drawn: A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (Releases task 9)', perBatch.kind === 'per-batch' && perBatch.seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && perBatch.ready, { kind: perBatch.kind, seen: perBatch.seen })
    }

    // ---- keyboard -----------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) {
      // F17: under Featured the bar's stops are Metric, Sort by, the Models chips (one stop) and the view switch, and no
      // step follows the note; under Top N, Models, Show, and the step after the note.
      for (const [hash, tail] of /** @type {[string, string[]][]} */ ([
        ['#releases', ['radio Featured', 'radio Table', 'button How this is calculated']],
        ['#releases?show=10', ['radio All', 'combobox Show', 'radio Table', 'button How this is calculated', 'step']],
      ])) {
      const page = await open(hash)
      // From the bar's current page tab, just before the column (feedback round 1: the title is now in the main area,
      // after the column). A region itself is a stop while it overflows: read, not one of the controls listed.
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
            return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.trim(), ring, region: el.hasAttribute('data-region') }
          }),
        )
      }
      const stops = all.filter((x) => !x.region)
      const more = (await blob(page)).more?.text
      const want = [
        'combobox Devices', 'radio Text', 'combobox Shape (ISL / OSL)', 'spinbutton SLO (tok/s per user)', 'spinbutton RNGD',
        'combobox Metric', 'combobox Sort by', ...tail.map((x) => (x === 'step' ? `button ${more}` : x)),
      ]
      const got = stops.slice(0, want.length)
      const panelAfter = stops[want.length]?.what ?? null
      verdict(`keyboard ${hash}: Tab reaches the column's controls, then Metric, Sort by, ${tail.join(', ').replace(/(radio|combobox|button) /g, '')}, in order, each with a ring (F17)`, JSON.stringify(got.map((s) => s.what)) === JSON.stringify(want) && got.every((s) => s.ring) && (tail.includes('step') || !/^button Show /.test(panelAfter ?? '')), stops)
      await page.close()
      }
      // Releases task 10 (plan §7): the other two bodies under Top 10. The arrows: no Sort by stop (disabled there, with
      // its reason), the view switch, the note, the step. A per-batch metric: no number field in the column, no view
      // switch; after the note each tile in the tiles' order, the chart (one stop, read by keyboard), then the step.
      for (const [hash, body] of /** @type {[string, 'arrows' | 'per-batch'][]} */ ([
        ['#releases?show=10&view=arrows', 'arrows'],
        ['#releases?metric=tps&show=10', 'per-batch'],
      ])) {
        const page = await open(hash)
        const b = await blob(page)
        await page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first().focus()
        /** @type {{ what: string, ring: boolean, region: boolean }[]} */
        const all = []
        for (let i = 0; i < 26; i++) {
          await page.keyboard.press('Tab')
          await page.waitForTimeout(150)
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
              const tile = el.getAttribute('data-shown-row')
              const role = el.getAttribute('role') ?? el.tagName.toLowerCase()
              const name = tile ?? ((el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || byIds || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || '')
              return { what: tile ? `tile ${tile}` : role === 'img' ? 'chart' : `${role} ${name}`.trim(), ring, region: el.hasAttribute('data-region') }
            }),
          )
        }
        const stops = all.filter((x) => !x.region)
        const more = b.more?.text
        const want =
          body === 'arrows'
            ? ['combobox Devices', 'radio Text', 'combobox Shape (ISL / OSL)', 'spinbutton SLO (tok/s per user)', 'spinbutton RNGD', 'combobox Metric', 'radio All', 'combobox Show', 'radio Arrows', 'button How this is calculated', `button ${more}`]
            : ['combobox Devices', 'radio Text', 'combobox Shape (ISL / OSL)', 'combobox Metric', 'combobox Sort by', 'radio All', 'combobox Show', 'button How this is calculated', ...(b.perBatch?.tiles ?? []).map((/** @type {any} */ t) => `tile ${t.id}`), 'chart', `button ${more}`]
        const got = stops.slice(0, want.length)
        verdict(
          `keyboard ${hash}: on the ${body === 'arrows' ? 'arrows' : 'per-batch body'}, Tab reaches the column's controls, then ${body === 'arrows' ? 'Metric, Models, Show, View (no Sort by: disabled), the note and the step' : 'Metric, Sort by, Models, Show, the note, each tile in order, the chart and the step'}, each with a ring (Releases task 10)`,
          !!more && b.body === body && JSON.stringify(got.map((x) => x.what)) === JSON.stringify(want) && got.every((x) => x.ring),
          { body: b.body, want, got },
        )
        await page.close()
      }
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
        const kept = (/** @type {Record<string, any>} */ b) => JSON.stringify([b.controls, b.state, b.total, b.more, b.body, b.perBatch?.pick ?? null])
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
          await step('Models: All', 'show=all', () => chip(page, 'All'))
          await step('Show: Top 10', 'show=10', () => choose(page, 'Show', 'Top 10'))
          await step('"more"', 'show=all', () => page.locator('.releases-more').click())
          await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
          await step('SLO', 'slo=15', () => type(page, 'SLO (tok/s per user)', '15'))
          await step('server power, RNGD', 'kw_rngd=4', () => type(page, 'RNGD', '4'))
          await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
          await step('Shape', 'scen=128/128', () => choose(page, 'Shape (ISL / OSL)', '128/128'))
        } else {
          const tile = page.locator('[data-view] [role="group"][aria-label="Models"] [data-shown-row]').nth(1)
          const id = (await tile.getAttribute('data-shown-row')) ?? ''
          await step('a tile', `pick=${id}`, () => tile.click())
          await step('Sort by', 'sort=latest', () => choose(page, 'Sort by', 'Latest release'))
          await step('Models: All', 'show=all', () => chip(page, 'All'))
          await step('Show: Top 10', 'show=10', () => choose(page, 'Show', 'Top 10'))
          await step('"more"', 'show=all', () => page.locator('.releases-more').click())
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
        // Under Top N, so a control (the step) follows the note: its Esc check Tabs on past a pinned note to it. Under
        // Featured nothing follows the note in the panel (F17: no step).
        hash: '#releases?show=10',
        // Under Top N: with its step the main area still scrolls at 1440×520 (under Featured it no longer does, F17).
        scrollHash: '#releases?show=10',
        field: 'SLO (tok/s per user)',
        lines: async (page) => (await blob(page)).words?.method ?? [],
        verdict,
        errors,
      })
      // Releases task 10 (plan §7): the same checks on the arrows and on a per-batch metric, each under its prefix (the
      // table's keep their names). The arrows under Top 10 keep the step after the note and the SLO field.
      for (const [prefix, hash, field, fieldRole] of /** @type {[string, string, string, 'radio' | undefined][]} */ ([
        ['arrows', '#releases?show=10&view=arrows', 'SLO (tok/s per user)', undefined],
        // A per-batch metric draws no number field (no SLO, no Server power): the Models chip under Top 10 instead.
        ['per-batch', '#releases?metric=tps&show=10', 'All', 'radio'],
      ])) {
        await noteChecks({ prefix, fieldRole, browser, base: app.base, ready: NEW_READY, hash, scrollHash: hash, field, lines: async (page) => (await blob(page)).words?.method ?? [], verdict, errors })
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
        ['Top 10, the step button under the table', '#releases?show=10', null],
      ]
      const measure = (/** @type {Page} */ page) =>
        page.evaluate(() => {
          const regions = ['.side-page-column', '[role="toolbar"]', '.method-note', '.side-page-main h2', '[data-releases-caption]', '[data-view]']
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
          return { width: document.documentElement.scrollWidth, past: [...new Set(past)].slice(0, 4), boxes: box, note: document.querySelector('.method-note [aria-expanded]')?.getAttribute('aria-expanded') ?? null, power: !!document.querySelector('.control-groups-card[data-group="power"] .server-power-unit'), step: !!document.querySelector('.releases-more') }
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
      const top10 = all.find((s) => s.name === 'Top 10, the step button under the table')
      const scrolled = all.filter((s) => s.boxes.some((/** @type {any} */ b) => b.overflows)).length
      verdict(
        'narrow at 375 px nothing is wider than the window, and nothing in the column, the bar, the head, the caption or the body runs past it outside a table\'s scroll box, which is inside the window, named and a tab stop while it overflows, its last cells whole at its end (11 states: default, a changed server power figure, method note open, arrows, per-batch, both empty lines, every row, Top 10 with its step button, loading, a failed file)',
        all.every((s) => s.width <= 375 && !s.past.length && s.boxes.every((/** @type {any} */ b) => b.inside && (!b.overflows || (b.region && b.name.trim() !== '' && b.tab)) && b.cut === 0)) && opened && all.length === 11 && !!top10?.step && scrolled > 0,
        { states: all.length, tablesScrolling: scrolled, seen: all.map((s) => ({ name: s.name, width: s.width, past: s.past, boxes: s.boxes, step: s.step })) },
      )
    }
    // ---- models (feedback round 1 task 8, F17, F18; Codex #14, #15, #16) -----------------------------------------
    // On the main set only: the six set's pass runs the Top 10 journey (topTenPart, below) and nothing else of this part.
    if (parts.includes('models') && set === 'main') {
      // Models and Show: pressing the chips by pointer, Show comes and goes after Models and nothing before it on the bar
      // moves (Metric, Sort by and Models equal to 0.5 px), at 1440 and 375. The Featured line exactly while Models is
      // Featured, counting rows as the page groups them (a model at each device count). No step under Featured.
      /** @param {Page} page */
      const read = (page) =>
        page.evaluate(() => {
          const box = (/** @type {Element | null | undefined} */ e) => {
            const b = e?.getBoundingClientRect()
            return b ? [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 100) / 100) : null
          }
          const items = [...document.querySelectorAll('[role="toolbar"] .view-bar-item')]
          const named = (/** @type {string} */ n) => items.find((i) => i.querySelector('label')?.textContent === n)
          const b = JSON.parse(document.querySelector('[data-releases]')?.getAttribute('data-facts') ?? '{}')
          const line = document.querySelector('[data-featured-line]')
          return {
            hash: location.hash,
            metric: box(named('Metric')),
            sort: box(named('Sort by')),
            models: box(document.querySelector('[data-models-switch]')),
            show: !!named('Show'),
            line: line && line.getAttribute('aria-hidden') !== 'true' ? line.textContent : null,
            featured: b.featured ?? null,
            rows: (b.rows ?? []).length,
            models_: new Set((b.rows ?? []).map((/** @type {any} */ r) => r.model)).size,
            total: b.total,
            step: document.querySelectorAll('.releases-more').length,
          }
        })
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open('#releases', w, h)
        await page.locator('[data-models-switch]').scrollIntoViewIfNeeded()
        const seen = [await read(page)]
        for (const [name, pair] of [['All', 'show=all'], ['Featured', 'show=featured']]) {
          await chip(page, name)
          await waitPair(page, pair).catch(() => {})
          await settle(page)
          seen.push(await read(page))
        }
        const [f1, all, f2] = /** @type {any[]} */ (seen)
        const same = (/** @type {any} */ a, /** @type {any} */ b) => !!a && !!b && a.every((/** @type {number} */ v, /** @type {number} */ i) => Math.abs(v - b[i]) <= 0.5)
        const ok =
          seen.every((x) => same(x.metric, f1.metric) && same(x.sort, f1.sort) && same(x.models, f1.models)) &&
          !f1.show && all.show && !f2.show &&
          f1.line === `${f1.rows} featured ${f1.rows === 1 ? 'row' : 'rows'} of ${f1.total} ranked.` && f1.line === f1.featured && f2.line === f1.line && all.line === null &&
          f1.step === 0 && f2.step === 0
        verdict(`models at ${w}: Show comes and goes after Models with Metric, Sort by and Models unmoved; the Featured line, in rows, exactly under Featured; no step under Featured (F17, F18)`, ok, seen)
        await page.close()
      }
      // Codex #16: every device count: the line counts rows. On the main set each featured model is one row; the six set's
      // s6-two-counts (×4 and ×8, two rows) is held by page.test.ts and by the six set's parity (six: default).
      const p = await open('#releases?dev=all')
      const d = await read(p)
      verdict('models the Featured line counts rows, a model at each device count, as the page groups them (Codex #16)', d.line === `${d.rows} featured ${d.rows === 1 ? 'row' : 'rows'} of ${d.total} ranked.` && d.line === d.featured, { line: d.line, rows: d.rows, distinctModels: d.models_, total: d.total })
      await p.close()
      // Codex #14: Featured hiding every ranked row keeps one button, "Show all models", writing exactly show=all.
      const e = await open('#releases?task=image-text')
      const base = await at(e)
      const buttons = await e.locator('.releases-more').count()
      const words = buttons ? ((await e.locator('.releases-more').textContent()) ?? '').trim() : null
      const line0 = await read(e)
      if (buttons) {
        await e.locator('.releases-more').focus()
        await e.keyboard.press('Enter')
        await waitPair(e, 'show=all').catch(() => {})
        await settle(e)
      }
      const end = await at(e)
      const after = await read(e)
      // Codex #15, gated now that the table draws rows (Releases task 7): after "Show all models" focus is on the first
      // row, the first one it showed.
      const focus = await e.evaluate(() => ({ tag: document.activeElement?.tagName ?? null, row: document.activeElement?.getAttribute('data-shown-row') ?? null, first: document.querySelector('[data-view] [data-shown-row]')?.getAttribute('data-shown-row') ?? null, rows: document.querySelectorAll('[data-view] [data-shown-row]').length }))
      verdict(
        'models Featured hiding every ranked row: one button, "Show all models", writes show=all (replacing), the rows follow; the line said "0 featured rows of N ranked." (F17, F18; Codex #14)',
        buttons === 1 && words === 'Show all models' && holds(end.hash, 'show=all') && end.length === base.length && after.rows === after.total && after.total > 0 && after.step === 0 && line0.line === `0 featured rows of ${line0.total} ranked.`,
        { buttons, words, hash: end.hash, added: end.length - base.length, rows: after.rows, total: after.total, line: line0.line },
      )
      verdict('models Featured hiding every ranked row: after "Show all models", focus is on the first row it showed (Codex #15)', buttons === 1 && focus.rows > 0 && focus.row !== null && focus.row === focus.first, focus)
      await e.close()
    }
    // Top 10 (Releases task 7; plan review Codex #13; tooling 4, slice 6 review #12), the whole of `models` on the six
    // set, where it runs last so the six pass's earlier verdicts keep their places in the list.
    const topTenPart = async () => {
      // "more" is focused once, as a reader tabbing to it would, then pressed with Enter alone until it goes, focus
      // never put back. Each press is judged where the page left focus: while the button stays (Top 20 on the six set),
      // on the button; once it goes, on the first row or tile not shown just before that press. A press is made only
      // while focus is on the button, so a step that drops focus ends the journey there. The main set (13 rows) takes
      // one press, the six set (37 rows) two, which it must reach.
      const least = set === 'six' ? 2 : 1
      /** @param {Page} t */
      const shown = (t) => t.evaluate(() => [...document.querySelectorAll('[data-view] [data-shown-row]')].map((x) => x.getAttribute('data-shown-row') ?? ''))
      const topTen = async (/** @type {string} */ hash) => {
        const t = await open(hash)
        const first = await shown(t)
        if ((await t.locator('.releases-more').count()) > 0) await t.locator('.releases-more').focus()
        /** @type {{ before: number, shown: number, more: boolean, onButton: boolean, focused: string | null, firstNew: string | null, ok: boolean }[]} */
        const steps = []
        while (steps.length < 5 && (await t.locator('.releases-more').count()) > 0 && (await t.evaluate(() => !!document.activeElement?.classList.contains('releases-more')))) {
          const before = await shown(t)
          await t.keyboard.press('Enter')
          await settle(t)
          const after = await t.evaluate((before) => {
            const keys = [...document.querySelectorAll('[data-view] [data-shown-row]')].map((x) => x.getAttribute('data-shown-row') ?? '')
            const more = document.querySelector('.releases-more')
            const a = document.activeElement
            return { shown: keys.length, more: !!more, onButton: !!more && a === more, focused: a?.getAttribute('data-shown-row') ?? a?.tagName ?? null, firstNew: keys.find((k) => !before.includes(k)) ?? null }
          }, before)
          const ok = after.shown > before.length && (after.more ? after.onButton : after.firstNew !== null && after.focused === after.firstNew)
          steps.push({ before: before.length, ...after, ok })
        }
        const hashNow = await t.evaluate(() => location.hash)
        await t.close()
        const last = steps[steps.length - 1]
        return { ok: first.length > 0 && steps.length >= least && steps.every((s) => s.ok) && !!last && !last.more, saw: { first: first.length, least, steps, hash: hashNow } }
      }
      const rows = await topTen('#releases?show=10')
      verdict('models Top 10: "more" pressed by Enter alone, focus judged where the page left it: on the button while it stays, then on the first row the last step showed (plan review Codex #13; slice 6 review #12)', rows.ok, rows.saw)
      const arrows = await topTen('#releases?show=10&view=arrows')
      verdict('models Top 10 in the arrows view: "more" pressed by Enter alone, focus on the button while it stays, then on the first row the last step showed (Releases task 8; slice 6 review #12)', arrows.ok && /view=arrows/.test(String(arrows.saw.hash)), arrows.saw)
      const tiles = await topTen('#releases?show=10&metric=tps')
      verdict('models Top 10 with tiles: "more" pressed by Enter alone, focus on the button while it stays, then on the first tile the last step showed (Releases task 9; slice 6 review #12)', tiles.ok && /metric=tps/.test(String(tiles.saw.hash)), tiles.saw)
    }
    if (parts.includes('models') && set === 'main') await topTenPart()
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
      /** The table as drawn, against the blob's grid; its rules, colours, fills and type. @param {Page} page */
      const readTable = async (page) => {
        await page.evaluate(LIB)
        await page.evaluate(PAINT)
        return page.evaluate(() => {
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
          const seen = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return ''
            const c = /** @type {Element} */ (e.cloneNode(true))
            c.querySelectorAll('.hidden-text').forEach((x) => x.remove())
            return t(c)
          }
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
          // The kit's status mark colours: ▲ and ▼ past the band take them, the glyph alone (Releases task 9b).
          const markUp = probe('color: var(--ui-color-success-mark)').color
          const markDown = probe('color: var(--ui-color-danger-mark)').color
          const pc = { fg, muted, up: markUp, down: markDown }
          const markPaint = /** @type {any} */ (window).__markPaint
          // What the glyphs met and what is off: past the band (steps and Total, counts), inside it (and zero counts).
          const paint = { up: 0, down: 0, inside: 0, countGlyphs: 0, zeros: 0, past: /** @type {string[]} */ ([]), insideOff: /** @type {string[]} */ ([]) }
          // The kit's brand and danger colours (its tokens, read where they are defined), never drawn in this panel.
          const rootStyle = getComputedStyle(document.documentElement)
          const forbidden = ['--ui-color-brand', '--ui-color-brand-hover', '--ui-color-brand-active', '--ui-color-chart-brand', '--ui-color-chart-brand-second', '--ui-color-danger', '--ui-color-danger-hover', '--ui-color-danger-mark', '--ui-color-danger-subtle', '--ui-color-danger-subtle-foreground']
            .filter((v) => rootStyle.getPropertyValue(v).trim() !== '')
            .map((v) => probe(`color: var(${v})`).color)
            .filter((c) => c !== fg && c !== muted && c !== subtle)
          const reddish = (/** @type {string} */ c) => {
            const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)/.exec(c)
            return !!m && !lib.transparentColour(c) && (forbidden.includes(c) || (Number(m[1]) > 120 && Number(m[1]) - Math.max(Number(m[2]), Number(m[3])) > 60))
          }
          const table = document.querySelector('[data-view] [data-releases-result="table"] table')
          const bad = /** @type {string[]} */ ([])
          const kind = document.querySelector('[data-view] [data-releases-result]')?.getAttribute('data-releases-result') ?? null
          // `none`: the blob's grid shows no row, so the empty line is the right body (tooling 3, Codex #13 of slice 6).
          const none = (b.state === 'ready' || b.state === 'no-results') && (b.rows ?? []).length === 0
          if (!table) return { drawn: false, kind, none, gridRows: (b.rows ?? []).length, bad: ['no table drawn'], rows: 0, downs: 0, rules: 0, marks: 0, colours: [], fills: [], red: [], type: null, sorted: [], glyphs: [], counts: [], paint, label: null, body: b.body }
          // ---- as drawn against the grid ----
          const heads = [...table.querySelectorAll('thead th')]
          const relHeads = heads.filter((h) => h.hasAttribute('data-release'))
          if (JSON.stringify(relHeads.map((h) => h.getAttribute('data-release'))) !== JSON.stringify(b.heads.map((/** @type {any} */ h) => h.version))) bad.push('heads: not the blob\'s releases')
          b.heads.forEach((/** @type {any} */ h, /** @type {number} */ i) => {
            const d = relHeads[i]
            const want = [h.short, h.month, ...(h.added.length ? [h.added.join(' ')] : [])].join(' ')
            if (seen(d) !== want || said(d) !== h.version) bad.push(`head ${h.version}: "${seen(d)}" said "${said(d)}"`)
          })
          if (t(heads[0]) !== 'Model' || t(heads[1]) !== 'RNGD' || t(heads.at(-1)) !== 'Total') bad.push(`heads: ${heads.map((h) => t(h)).join(' | ')}`)
          const body = [...table.querySelectorAll('tbody tr')]
          const countsRow = body[0]
          if (!countsRow?.hasAttribute('data-counts-row')) bad.push('the counts row is not the first body row')
          // Its label (Releases task 9b): what is seen and said, its lines, its glyphs' colours and its words'.
          const labelTh = countsRow?.querySelector('th')
          const labelSeen = labelTh?.querySelector(':scope > [aria-hidden="true"]')
          const label = {
            seen: seen(labelTh),
            said: said(labelTh),
            lines: labelSeen ? new Set([...labelSeen.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top))).size : 0,
            glyphs: [...(labelTh?.querySelectorAll('.change-mark-glyph') ?? [])].map((g) => `${g.textContent} ${getComputedStyle(g).color}`),
            words: labelSeen ? getComputedStyle(labelSeen).color : null,
          }
          // The key under the table and in the method note (Releases task 10; the designer's rule, 21 Dec): each ▲ and ▼
          // drawn as a glyph in its mark colour, none left bare, and the words around them in their line's own colour.
          const keyOf = (/** @type {Element[]} */ lines) => ({
            glyphs: lines.flatMap((l) => [...l.querySelectorAll('.change-mark-glyph')].map((g) => `${g.textContent} ${getComputedStyle(g).color}`)),
            bare: lines.reduce((n, l) => {
              const c = /** @type {Element} */ (l.cloneNode(true))
              c.querySelectorAll('.change-mark-glyph').forEach((g) => g.remove())
              return n + ((c.textContent ?? '').match(/[▲▼]/g) ?? []).length
            }, 0),
            words: [...new Set(lines.map((l) => getComputedStyle(l).color))],
          })
          const key = {
            caption: keyOf([...document.querySelectorAll('[data-releases-caption] p')].filter((p) => /[▲▼]/.test(p.textContent ?? ''))),
            note: keyOf([...document.querySelectorAll('.side-page-main [data-slot="card"] .method-note-body > *')].filter((p) => /[▲▼]/.test(p.textContent ?? ''))),
          }
          const countCells = [...(countsRow?.querySelectorAll('[data-counts]') ?? [])]
          b.counts.forEach((/** @type {any} */ c, /** @type {number} */ i) => {
            const d = countCells[i]
            const want = c.compared ? `▲ ${c.up} ▼ ${c.down}` : ''
            if (seen(d) !== want || d?.getAttribute('data-counts') !== (c.compared ? `${c.up} ${c.down}` : '')) bad.push(`counts ${c.version}: "${seen(d)}"`)
          })
          const rows = body.slice(1)
          if (rows.length !== b.rows.length) bad.push(`rows: ${rows.length} drawn, ${b.rows.length} in the blob`)
          let downs = 0
          let rules = 0
          let marks = 0
          const colours = /** @type {string[]} */ ([])
          const ruled = (/** @type {Element} */ e) => lib.shadowStrokes(getComputedStyle(e).boxShadow).some((/** @type {any} */ k) => k.side === 'left' && k.width >= 2)
          b.rows.forEach((/** @type {any} */ r, /** @type {number} */ i) => {
            const tr = rows[i]
            const th = tr?.querySelector('th[scope="row"]')
            if (tr?.getAttribute('data-row') !== r.key || th?.getAttribute('data-shown-row') !== r.key || seen(th) !== r.model || said(th) !== r.said) bad.push(`row ${i}: ${tr?.getAttribute('data-row')} "${seen(th)}" said "${said(th)}"`)
            const tds = [...(tr?.querySelectorAll('td') ?? [])]
            if (t(tds[0]) !== `×${r.n}`) bad.push(`${r.key}: count "${t(tds[0])}"`)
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
                if (ruled(d)) bad.push(`${r.key} ${h.version}: a rule on a dash`)
                continue
              }
              const value = d.querySelector('.change-grid-line')
              const mark = d.querySelector('.change-mark')
              const wantSeen = cell.step ? `${cell.text} ${cell.step.glyph ? `${cell.step.glyph} ` : ''}${cell.step.text}` : cell.text
              if (seen(d) !== wantSeen.replace(/[\u00A0\u202F]/g, ' ')) bad.push(`${r.key} ${h.version}: "${seen(d)}", want "${wantSeen}"`)
              if (cell.step && (mark?.getAttribute('data-change') !== cell.step.change || said(mark) !== cell.step.said)) bad.push(`${r.key} ${h.version}: mark ${mark?.getAttribute('data-change')} said "${said(mark)}"`)
              if (!cell.step && mark) bad.push(`${r.key} ${h.version}: a mark on the first measured release`)
              const valueColour = value ? getComputedStyle(/** @type {Element} */ (value.firstElementChild ?? value)).color : null
              if (valueColour !== fg) colours.push(`${r.key} ${h.version} value ${valueColour}`)
              if (mark) {
                marks++
                const c = getComputedStyle(mark).color
                if (c !== (cell.step.change === 'inside' ? muted : fg)) colours.push(`${r.key} ${h.version} ${cell.step.change} step ${c}`)
                const off = markPaint(mark, cell.step.change, pc)
                if (cell.step.change === 'inside') paint.inside++
                else paint[/** @type {'up' | 'down'} */ (cell.step.change)]++
                if (off) (cell.step.change === 'inside' ? paint.insideOff : paint.past).push(`${r.key} ${h.version} step ${off}`)
              }
              const down = cell.step?.change === 'down'
              if (down) downs++
              if (ruled(d)) {
                rules++
                const k = lib.shadowStrokes(getComputedStyle(d).boxShadow).find((/** @type {any} */ x) => x.side === 'left')
                if (k?.color !== fg) colours.push(`${r.key} ${h.version} rule ${k?.color}`)
              }
              if (ruled(d) !== down || d.hasAttribute('data-regression') !== down) bad.push(`${r.key} ${h.version}: ${down ? 'a ▼ step without' : 'a rule without a ▼ step'}`)
            }
            const total = tds.at(-1)
            const tm = total?.querySelector('.change-mark')
            const wantTotal = `${r.total.glyph ? `${r.total.glyph} ` : ''}${r.total.text} ${r.total.span}`
            if (seen(total) !== wantTotal || tm?.getAttribute('data-change') !== r.total.change || said(tm) !== r.total.said) bad.push(`${r.key} Total: "${seen(total)}"`)
            if (total && ruled(total)) bad.push(`${r.key}: a rule on Total`)
            if (tm) {
              marks++
              const c = getComputedStyle(tm).color
              if (c !== (r.total.change === 'inside' ? muted : fg)) colours.push(`${r.key} Total ${r.total.change} ${c}`)
              const off = markPaint(tm, r.total.change, pc)
              if (r.total.change === 'inside') paint.inside++
              else paint[/** @type {'up' | 'down'} */ (r.total.change)]++
              if (off) (r.total.change === 'inside' ? paint.insideOff : paint.past).push(`${r.key} Total ${off}`)
            }
            const span = total?.querySelector('.change-grid-sub')
            if (span && getComputedStyle(span).color !== subtle) colours.push(`${r.key} span ${getComputedStyle(span).color}`)
          })
          // Counts: the number the text colour, a zero muted. Its glyph (Releases task 9b): the mark colour of its kind, a
          // zero's muted with its number.
          countCells.forEach((d) => {
            for (const x of d.querySelectorAll('[aria-hidden="true"] > span')) {
              const n = Number(/\d+/.exec(t(x))?.[0] ?? NaN)
              const c = getComputedStyle(x).color
              if (c !== (n === 0 ? muted : fg)) colours.push(`counts ${d.getAttribute('data-counts')} "${t(x)}" ${c}`)
              const g = x.querySelectorAll('.change-mark-glyph')
              const glyph = g[0]?.textContent ?? ''
              const gc = g[0] ? getComputedStyle(g[0]).color : null
              if (n === 0) {
                paint.zeros++
                if (g.length !== 1 || gc !== muted) paint.insideOff.push(`counts ${d.getAttribute('data-counts')} "${t(x)}": glyph ${gc}`)
              } else {
                paint.countGlyphs++
                if (g.length !== 1 || (glyph === '▲' ? gc !== markUp : glyph === '▼' ? gc !== markDown : true)) paint.past.push(`counts ${d.getAttribute('data-counts')} "${t(x)}": glyph "${glyph}" ${gc}`)
              }
            }
          })
          // Every dividing line in the result: the kit table's own row and head rules, and the regression rules.
          const panel = document.querySelector('[data-view]')
          const lines = [...(panel?.querySelectorAll('*') ?? [])].flatMap((e) => {
            const cs = getComputedStyle(e)
            const r = e.getBoundingClientRect()
            const found = lib.dividerOf({ width: r.width, height: r.height, background: cs.backgroundColor, boxShadow: cs.boxShadow, borders: ['top', 'right', 'bottom', 'left'].map((side) => ({ side, width: parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0, style: cs.getPropertyValue(`border-${side}-style`), color: cs.getPropertyValue(`border-${side}-color`) })) })
            return found.map((/** @type {any} */ d) => ({ e, d }))
          })
          const kitRule = (/** @type {{ e: Element, d: any }} */ x) => x.d.kind === 'rule' && x.d.sides === 'bottom' && x.e.matches('.ui-table-row, .ui-table-head')
          const regression = (/** @type {{ e: Element, d: any }} */ x) => x.d.kind === 'shadow' && x.d.sides === 'left' && x.e.hasAttribute('data-regression')
          const other = lines.filter((x) => !kitRule(x) && !regression(x)).map((x) => `${x.e.tagName.toLowerCase()}.${[...x.e.classList].join('.')} ${x.d.kind} ${x.d.sides}`)
          const regressionLines = lines.filter(regression).length
          // No fill on the table's cells and rows; nothing red in the panel.
          const fills = [...table.querySelectorAll('th, td, tr')].filter((e) => !lib.transparentColour(getComputedStyle(e).backgroundColor)).map((e) => `${e.tagName.toLowerCase()} ${getComputedStyle(e).backgroundColor}`)
          const card = document.querySelector('.side-page-main [data-slot="card"]')
          // The one red allowed (Releases task 9b): a ▼ glyph's own colour, the kit's danger mark (and its border colours,
          // which follow it as currentColor with no border drawn).
          const downGlyph = (/** @type {Element} */ e) => e.matches('.change-mark-glyph[data-glyph="down"]') && getComputedStyle(e).color === markDown
          const red = [...(card?.querySelectorAll('*') ?? [])].flatMap((e) => {
            const cs = getComputedStyle(e)
            const shadows = lib.shadowStrokes(cs.boxShadow).map((/** @type {any} */ k) => k.color)
            const allowed = downGlyph(e) && parseFloat(cs.borderTopWidth) + parseFloat(cs.borderRightWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) === 0 ? markDown : null
            return [cs.color, cs.backgroundColor, cs.borderTopColor, cs.borderBottomColor, cs.borderLeftColor, cs.borderRightColor, ...shadows].filter((c) => c !== allowed).filter(reddish).map((c) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`)
          })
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
            total: font(table.querySelector('tbody tr[data-row] .change-mark.row-figure')),
            step: font(table.querySelector('.change-grid-step')),
            counts: font(table.querySelector('.change-grid-counts')),
          }
          // aria-sort: which heads say they are sorted.
          const sorted = heads.filter((h) => h.hasAttribute('aria-sort')).map((h) => `${t(h)} ${h.getAttribute('aria-sort')}`)
          // The glyphs drawn in each release's column, against its counts.
          const glyphs = b.heads.map((/** @type {any} */ h) => {
            const cells = rows.map((tr) => tr.querySelector(`td[data-release="${CSS.escape(h.version)}"] .change-mark`)).filter(Boolean)
            return `${cells.filter((c) => c?.getAttribute('data-change') === 'up').length} ${cells.filter((c) => c?.getAttribute('data-change') === 'down').length}`
          })
          const counts = b.counts.map((/** @type {any} */ c) => `${c.up} ${c.down}`)
          return { drawn: true, kind, forbidden: forbidden.length, bad, rows: rows.length, downs, rules, regressionLines, marks, colours, other, fills, red, type, sorted, glyphs, counts, paint, label, key, pc, sort: b.order?.sort ?? null, show: b.controls?.show?.value ?? null, body: b.body }
        })
      }
      const TABLE_LINKS = set === 'six'
        ? readReleasesLinks().filter((l) => l.set === 'six' && !l.arrows).map((l) => /** @type {[string, string]} */ ([l.name, l.new]))
        : /** @type {[string, string][]} */ ([
            ['default (Featured)', '#releases'],
            ['every row', '#releases?show=all'],
            ['Top 10', '#releases?show=10'],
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
        read.push({ name, hash, ...(await readTable(page)) })
        await page.close()
      }
      // A table link whose selection is empty draws its empty line, not a table; a six link for a per-batch metric
      // draws its own body (task 9), so only the links whose blob says table are held to it. The empty line is allowed
      // only where the blob's grid shows no row (tooling 3, Codex #13 of slice 6): over a populated grid it is a table
      // not drawn.
      const tables = read.filter((r) => r.drawn)
      const notDrawn = read.filter((r) => !r.drawn && r.body === 'table' && !(r.kind === 'empty' && r.none)).map((r) => `${r.name}: ${r.kind}${r.kind === 'empty' ? ` over ${r.gridRows} rows` : ''}`)
      const drawnRows = tables.reduce((n, r) => n + r.rows, 0)
      verdict(
        `table the drawn table equals the blob's grid: heads (name, month, flags; said as the full release), the counts row first, each row's header said with its count, every value, step, class and glyph, a dash where a release is lacking, Total and its span (${set === 'six' ? 'the six set\'s links that draw a table' : `${TABLE_LINKS.length} links`})`,
        notDrawn.length === 0 && tables.length > 0 && drawnRows > 0 && tables.every((r) => r.bad.length === 0),
        { links: read.length, tables: tables.length, other: read.filter((r) => !r.drawn).map((r) => `${r.name}: ${r.kind}`), rows: drawnRows, notDrawn, bad: tables.filter((r) => r.bad.length).slice(0, 3).map((r) => ({ link: r.name, bad: r.bad.slice(0, 4) })) },
      )
      const downs = tables.reduce((n, r) => n + r.downs, 0)
      verdict(
        'table a rule beside every ▼ step and nowhere else: never on Total; the only other dividing lines in the result are the kit table\'s own row and head rules',
        tables.length > 0 && tables.every((r) => r.drawn && r.rules === r.downs && r.regressionLines === r.downs && r.other.length === 0 && !r.bad.some((/** @type {string} */ x) => /rule/.test(x))),
        { downs, rules: tables.reduce((n, r) => n + r.rules, 0), other: tables.flatMap((r) => r.other.map((/** @type {string} */ o) => `${r.name}: ${o}`)).slice(0, 4), bad: tables.flatMap((r) => r.bad.filter((/** @type {string} */ x) => /rule/.test(x))).slice(0, 4) },
      )
      verdict(
        'table each mark\'s colour is its class\'s: the multiple the text colour past the band, the whole mark muted inside it; values and the rule the text colour; the dash and Total\'s span subtle; a count\'s number the text colour, a zero muted',
        tables.length > 0 && tables.every((r) => r.marks > 0 && r.colours.length === 0),
        { marks: tables.reduce((n, r) => n + r.marks, 0), off: tables.flatMap((r) => r.colours.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      // Releases task 9b (the designer, 21 Dec): the ▲ and ▼ in colour, the glyph alone; the counts row's label.
      const met = tables.reduce((m, r) => ({ up: m.up + r.paint.up, down: m.down + r.paint.down, inside: m.inside + r.paint.inside, countGlyphs: m.countGlyphs + r.paint.countGlyphs, zeros: m.zeros + r.paint.zeros }), { up: 0, down: 0, inside: 0, countGlyphs: 0, zeros: 0 })
      verdict(
        'table past the band the glyph alone takes the kit\'s status mark colour, ▲ success and ▼ danger, in every step and Total, the multiple keeping the text colour; each count\'s glyph likewise, its number the text colour (Releases task 9b)',
        tables.length > 0 && met.up > 0 && met.down > 0 && met.countGlyphs > 0 && tables.every((r) => r.paint.past.length === 0),
        { met, off: tables.flatMap((r) => r.paint.past.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      verdict(
        'table inside the band a step or Total is muted whole, with no glyph and no status colour; a zero count is muted, its glyph too (Releases task 9b)',
        tables.length > 0 && met.inside > 0 && met.zeros > 0 && tables.every((r) => r.paint.insideOff.length === 0),
        { met, off: tables.flatMap((r) => r.paint.insideOff.map((/** @type {string} */ c) => `${r.name}: ${c}`)).slice(0, 6) },
      )
      verdict(
        `table the counts row's label reads "${COUNTS_LABEL}" in at most two lines at 1440, its ▲ and ▼ in the kit's success and danger marks and its words in the text colour; said "${COUNTS_SAID}" (Releases task 9b)`,
        tables.length > 0 && tables.every((r) => {
          const l = r.label
          const pc = r.pc
          return !!l && l.seen === COUNTS_LABEL && l.said === COUNTS_SAID && l.lines >= 1 && l.lines <= 2 && l.words === pc.fg && JSON.stringify(l.glyphs) === JSON.stringify([`▲ ${pc.up}`, `▼ ${pc.down}`])
        }),
        { lines1440: [...new Set(tables.map((r) => r.label?.lines))], off: tables.filter((r) => r.label?.seen !== COUNTS_LABEL || r.label?.said !== COUNTS_SAID || !(r.label?.lines <= 2) || r.label?.words !== r.pc.fg || JSON.stringify(r.label?.glyphs) !== JSON.stringify([`▲ ${r.pc.up}`, `▼ ${r.pc.down}`])).map((r) => ({ link: r.name, ...r.label })).slice(0, 3) },
      )
      // Releases task 10 (the designer's rule, 21 Dec): the key's glyphs as the marks', in the caption and the note.
      const keyOk = (/** @type {any} */ r) => {
        const k = r.key
        const pair = [`▲ ${r.pc.up}`, `▼ ${r.pc.down}`]
        return !!k && JSON.stringify(k.caption.glyphs) === JSON.stringify(pair) && k.caption.bare === 0 && k.note.glyphs.length === 6 && k.note.glyphs.every((/** @type {string} */ g, /** @type {number} */ i) => g === pair[i % 2]) && k.note.bare === 0 && [...k.caption.words, ...k.note.words].every((c) => c !== r.pc.up && c !== r.pc.down)
      }
      verdict(
        'table the key under the table and the method note\'s lines draw each ▲ in the kit\'s success mark and each ▼ in its danger mark, none left bare, the words around them in their line\'s own colour (Releases task 10)',
        tables.length > 0 && tables.every(keyOk),
        { met: tables.map((r) => `${r.name}: caption ${r.key?.caption.glyphs.length}, note ${r.key?.note.glyphs.length}`).slice(0, 3), off: tables.filter((r) => !keyOk(r)).map((r) => ({ link: r.name, ...r.key })).slice(0, 2) },
      )
      verdict(
        'table no red and no fill: no cell or row has a background; nothing in the panel is a red or the brand colour, but for the ▼ glyphs in the kit\'s danger mark (Releases task 9b)',
        tables.length > 0 && tables.every((r) => r.forbidden >= 6 && r.fills.length === 0 && r.red.length === 0),
        { brandAndDangerColours: tables[0]?.forbidden, fills: tables.flatMap((r) => r.fills).slice(0, 4), red: tables.flatMap((r) => r.red).slice(0, 4) },
      )
      const showAll = tables.filter((r) => r.show === 'all')
      verdict(
        'table with Show on All, each release\'s counts equal the ▲ and ▼ drawn in its column',
        showAll.length > 0 && showAll.every((r) => JSON.stringify(r.glyphs) === JSON.stringify(r.counts)),
        showAll.filter((r) => JSON.stringify(r.glyphs) !== JSON.stringify(r.counts)).map((r) => ({ link: r.name, glyphs: r.glyphs, counts: r.counts })).slice(0, 3),
      )
      verdict(
        'table only Total is marked sorted, descending, and only under the Total sort',
        tables.length > 0 && tables.every((r) => JSON.stringify(r.sorted) === JSON.stringify(r.sort === 'total' ? ['Total descending'] : [])) && tables.some((r) => r.sort !== 'total'),
        tables.map((r) => `${r.name}: ${r.sort} -> ${r.sorted.join(', ') || 'none'}`),
      )
      // Type at 1440 and 375 (F19, F29): Model 16 px medium sans; Total 16 / 20.8 px mono at 400; steps and counts the
      // kit's meta role.
      /** @type {any[]} */
      const types = []
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open(set === 'six' ? '#releases?show=all' : '#releases', w, h)
        const r = await readTable(page)
        types.push({ width: w, ...r.type, labelLines: r.label?.lines ?? null })
        await page.close()
      }
      const typeOk = (/** @type {any} */ x) =>
        !!x.model && x.model.size === '16px' && x.model.weight === '500' && x.model.family === x.sans &&
        !!x.total && x.total.size === '16px' && x.total.lineHeight === '20.8px' && x.total.weight === '400' && x.total.family === x.mono &&
        !!x.step && x.step.full === x.meta && !!x.counts && x.counts.full === x.meta
      verdict(
        'table type at 1440 and 375: Model 16 px medium sans, Total 16 / 20.8 px mono at 400, steps and counts in the kit\'s meta role',
        types.length === 2 && types.every(typeOk),
        types.map((x) => ({ width: x.width, model: x.model?.full, total: x.total?.full, step: x.step?.full, counts: x.counts?.full, meta: x.meta, labelLines: x.labelLines })),
      )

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
              const content = document.querySelector('.side-page-main [data-slot="card-content"]')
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
      const { LINKS } = await app.load('/src/domain/releases/releases.testing.ts')
      const { oraclePlaces } = await app.load('/src/domain/releases/arrow-oracle.testing.ts')
      const { comparisonMultipleText } = await app.load('/src/domain/multiple.ts')
      /** @type {any[]} */
      const arrowLinks = LINKS.filter((/** @type {any} */ l) => l.set === set && l.tags.arrows && !l.facts.settings.point)
      /** The arrows as drawn: every mark's box, the words seen and said, colours and type. @param {Page} page */
      const readArrows = async (page) => {
        await page.evaluate(PAINT)
        return page.evaluate(() => {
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
          const seen = (/** @type {Element | null | undefined} */ e) => without(e, '.hidden-text, [role="tooltip"]')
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
          // Total's glyph in the kit's status mark colour (Releases task 9b).
          const markDown = probe('color: var(--ui-color-danger-mark)').color
          const pc = { fg, muted, up: probe('color: var(--ui-color-success-mark)').color, down: markDown }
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
              total: { seen: seen(total), said: said(total), change: mark?.getAttribute('data-change') ?? null, colour: mark ? getComputedStyle(mark).color : null, font: font(mark), figure: !!mark?.classList.contains('row-figure'), paint: mark ? markPaint(mark, mark.getAttribute('data-change'), pc) : 'no mark' },
              model: font(th),
            }
          })
          // Anything in the panel painted a red or the brand colour, fills and strokes included.
          const forbidden = ['--ui-color-brand', '--ui-color-brand-hover', '--ui-color-brand-active', '--ui-color-chart-brand', '--ui-color-chart-brand-second', '--ui-color-danger', '--ui-color-danger-hover', '--ui-color-danger-mark', '--ui-color-danger-subtle', '--ui-color-danger-subtle-foreground']
            .filter((v) => root.getPropertyValue(v).trim() !== '')
            .map((v) => probe(`color: var(${v})`).color)
            .filter((c) => c !== fg && c !== muted)
          const reddish = (/** @type {string} */ c) => {
            const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c)
            if (!m || m[4] === '0') return false
            return forbidden.includes(c) || (Number(m[1]) > 120 && Number(m[1]) - Math.max(Number(m[2]), Number(m[3])) > 60)
          }
          const card = document.querySelector('.side-page-main [data-slot="card"]')
          // The one red allowed (Releases task 9b): Total's ▼ glyph's own colour, the kit's danger mark.
          const red = [...(card?.querySelectorAll('*') ?? [])].flatMap((e) => {
            const cs = getComputedStyle(e)
            // Its border colours follow it as currentColor, with no border drawn.
            const allowed = e.matches('.change-mark-glyph[data-glyph="down"]') && cs.color === markDown && parseFloat(cs.borderTopWidth) + parseFloat(cs.borderRightWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) === 0 ? markDown : null
            return [cs.color, cs.backgroundColor, cs.borderTopColor, cs.borderBottomColor, cs.borderLeftColor, cs.borderRightColor, cs.fill, cs.stroke, cs.boxShadow].filter((c) => typeof c === 'string' && c !== allowed && reddish(c)).map((c) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`)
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
        })
      }
      /** @type {any[]} */
      const read = []
      for (const link of arrowLinks) {
        const page = await open(link.new)
        read.push({ link, d: await readArrows(page), b: await blob(page) })
        await page.close()
      }
      const near = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
      const changeOf = (/** @type {number} */ k) => (k > 1.02 ? 'up' : k < 0.98 ? 'down' : 'inside')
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
      // The rows seen in each class, so the colour verdict cannot pass on a class it never met: the main set's {arrows}
      // links have no row inside the band (Releases task 8's plant left them green), the six set's have (s6-round-trip).
      const classes = { up: 0, down: 0, inside: 0 }
      // Total's glyph by class (Releases task 9b): what was met, and what is off.
      const glyphMet = { up: 0, down: 0, inside: 0 }
      /** @type {string[]} */
      const glyphOff = []
      /** @type {Record<string, string[]>} */
      const cases = { 'a tick past its head': [], 'equal endpoints, no head': [], 'two ticks at one place': [], 'a regression, pointing left': [] }
      for (const { link, d, b } of read) {
        const name = link.name
        if (!d.drawn) {
          off.push(`${name}: no arrows drawn (${d.kind})`)
          continue
        }
        const g = link.facts.grid
        const higher = link.facts.settings.higher
        const old = g.order.after.map((/** @type {string} */ key) => {
          const r = g.ranked.find((/** @type {any} */ x) => x.key === key)
          return { key, measured: r.measured, values: Object.fromEntries(r.cells.map((/** @type {any} */ c) => [c.version, c.v])), total: r.total, model: r.model, n: r.n }
        })
        const o = oraclePlaces(old, higher)
        const short = (/** @type {string} */ v) => g.heads.find((/** @type {any} */ h) => h.version === v)?.short ?? v
        // The order, Total and each tick's release and multiple, against the old page (the blob's unrounded figures).
        const keys = d.rows.map((/** @type {any} */ r) => r.key)
        if (JSON.stringify(keys) !== JSON.stringify(g.order.after)) order.push(`${name}: drawn ${keys.join(', ')}; old ${g.order.after.join(', ')}`)
        old.forEach((/** @type {any} */ r, /** @type {number} */ i) => {
          const br = (b.rows ?? [])[i]
          const ba = (b.arrows?.rows ?? [])[i]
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
          if (r.total.paint || r.total.change !== changeOf(want.total.value)) glyphOff.push(`${name} ${r.key} (${changeOf(want.total.value)}): ${r.total.paint ?? r.total.change}`)
        })
        if (d.heads.map((/** @type {any} */ h) => h.sort).filter(Boolean).join() !== 'descending' || d.heads[3]?.seen !== 'Total') headers.push(`${name}: heads ${JSON.stringify(d.heads)}`)
        if (d.stops.length) words.push(`${name}: tab stops in the arrows: ${d.stops.slice(0, 3).join(', ')}`)
      }
      const drawnLinks = read.filter((x) => x.d.drawn).length
      // Five on each set (plan §1): the eleventh {arrows} link is a per-batch metric and draws no arrows.
      const want = 5
      const linkNote = `${drawnLinks} of the ${arrowLinks.length} {arrows} links that draw arrows`
      verdict(
        `arrows the rows are the old page's, in its Total order after Show, whatever Sort by says; Total and each tick's release and multiple equal the old page's within 1e-9 (the {arrows} links beside the old page at the address without view and sort)`,
        arrowLinks.length === want && drawnLinks === want && rowsSeen > 0 && order.length === 0,
        { links: linkNote, rows: rowsSeen, off: order.slice(0, 4) },
      )
      verdict(
        'arrows every mark is within 1 px of its place worked out on its own from the old page\'s values (arrow-oracle.testing.ts) on the track\'s measured box: the dot, every tick, every head\'s tip, and the axis labels',
        drawnLinks === want && marks > 0 && off.length === 0,
        { links: linkNote, rows: rowsSeen, marks, cases: Object.fromEntries(Object.entries(cases).map(([c, xs]) => [c, xs.slice(0, 2)])), off: off.slice(0, 6) },
      )
      verdict('arrows the strip runs from 0.98× to 1.02× behind every row, each edge within 1 px of its worked-out place', drawnLinks === want && rowsSeen > 0 && strip.length === 0, { rows: rowsSeen, off: strip.slice(0, 4) })
      verdict('arrows the head points the way Total moved, its shaft from the dot to its base; none at exactly 1× (equal endpoints)', drawnLinks === want && rowsSeen > 0 && heads.length === 0, { rows: rowsSeen, off: heads.slice(0, 4) })
      verdict(
        'arrows each row\'s releases are said as text: the track hidden, the cell says each release after the first with its multiple over the first (worked out from the old values), and the kit Tooltip holds the same words; no tab stop in the arrows',
        drawnLinks === want && rowsSeen > 0 && words.length === 0,
        { rows: rowsSeen, off: words.slice(0, 4) },
      )
      verdict(
        'arrows each row header is the model in the row title, said with its count, keyed for focus (data-shown-row, tabIndex -1); the count beside it; only Total marked sorted, descending',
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
        'arrows Total\'s glyph alone takes the kit\'s status mark colour past the band, ▲ success and ▼ danger, its multiple the text colour; inside the band no glyph, muted whole (Releases task 9b; the class worked out from the old Total)',
        drawnLinks === want && rowsSeen > 0 && glyphOff.length === 0 && glyphMet.up > 0 && glyphMet.down > 0 && (set !== 'six' || glyphMet.inside > 0),
        { rows: rowsSeen, met: glyphMet, off: glyphOff.slice(0, 4) },
      )
      verdict(
        'arrows no red: nothing in the panel is a red or the brand colour, fills and strokes included, but for Total\'s ▼ glyphs in the kit\'s danger mark (Releases task 9b)',
        drawnLinks === want && read.every((x) => x.d.forbidden >= 6 && x.d.red.length === 0),
        { brandAndDangerColours: read[0]?.d.forbidden, red: read.flatMap((x) => x.d.red ?? []).slice(0, 4) },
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
          r.total.figure && r.total.font?.size === '16px' && r.total.font.lineHeight === '20.8px' && r.total.font.weight === '400' && r.total.font.family === d.mono)
      verdict(
        'arrows type at 1440 and 375: Model 16 px medium sans; Total the row figure, 16 / 20.8 px mono at 400',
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
      // the tiles, the pick, the heading, the series oldest first with their values and texts, the multiples, the
      // legend. Every expectation here is worked out from it, never from the blob that fed the renderer.
      const { LINKS } = await app.load('/src/domain/releases/releases.testing.ts')
      /** @type {any[]} */
      const pbLinks = LINKS.filter((/** @type {any} */ l) => l.set === set && l.facts.perBatch !== null && !l.tags.oldFails)
      const byName = (/** @type {string} */ n) => pbLinks.find((l) => l.name === n)
      const inside = (/** @type {number} */ k) => k >= 0.98 && k <= 1.02
      // The expected words, from the old capture: each batch's label (its multiple, until K13), the kit's keyboard
      // sentence (the series in full, newest first, the old fmt), and the readings line (the short names).
      /** @param {any} old */
      const expected = (old) => {
        const series = [...old.series].reverse()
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
      /** The per-batch body as drawn: the tiles, the heading, the legend, the bars, the lines under the chart. @param {Page} page */
      const readBody = (page) =>
        page.evaluate(() => {
          const t = (/** @type {Element | null | undefined} */ e) => (e?.textContent ?? '').replace(/[\u00A0\u202F]/g, ' ').replace(/\s+/g, ' ').trim()
          const r = document.querySelector('[data-view] [data-releases-result]')
          const chart = r?.querySelector('[data-batch-bars]')
          const svg = chart?.querySelector('svg[role="img"]')
          return {
            kind: r?.getAttribute('data-releases-result') ?? null,
            tiles: [...(r?.querySelectorAll('[role="group"][aria-label="Models"] [data-shown-row]') ?? [])].map((b) => ({
              id: b.getAttribute('data-shown-row'),
              title: t(b.querySelector('[data-slot="item-title"]')),
              line: t(b.querySelector('.model-tiles-line')),
              figure: b.querySelector('.model-tiles-figure') ? t(b.querySelector('.model-tiles-figure')) : null,
              pressed: b.getAttribute('aria-pressed'),
            })),
            heading: [t(chart?.querySelector('h3')), t(chart?.querySelector('.batch-bars-comparison'))],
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
      // Tiles, chart by keyboard, caption: on every per-batch link at 1440, against the old page.
      /** @type {unknown[]} */
      const tilesBad = []
      /** @type {unknown[]} */
      const chartBad = []
      /** @type {unknown[]} */
      const captionBad = []
      /** @type {unknown[]} */
      const brandBad = []
      let tilesSeen = 0
      let batchesRead = 0
      let brandBars = 0
      for (const link of pbLinks) {
        const old = link.facts.perBatch
        const page = await open(link.new)
        const d = await readBody(page)
        tilesSeen += d.tiles.length
        // The tiles: id, title and order; its line the old one after the writing rule ("RNGD ×8, releases 4.0, 5.0b5"), its figure the old Total; the old pick
        // pressed and no other (a pick not among the tiles, or one Show hides, gives the first: the old page's).
        const releasesIn = (/** @type {string} */ line) => line.replace(/ · (.*)$/, (_, v) => `, ${v.includes(', ') ? 'releases' : 'release'} ${v}`)
        const wantTiles = old.tiles.map((/** @type {any} */ x) => [x.key, x.model, `${releasesIn(x.line)}, ${x.totalText}`, String(x.key === old.pick)])
        const gotTiles = d.tiles.map((x) => [x.id, x.title, x.figure === null ? x.line : `${x.line}, ${x.figure}`, x.pressed])
        if (d.kind !== 'per-batch' || JSON.stringify(gotTiles) !== JSON.stringify(wantTiles)) tilesBad.push({ link: link.name, kind: d.kind, got: gotTiles.slice(0, 3), want: wantTiles.slice(0, 3) })
        // The caption's second line: the newest and the oldest release each batch compares, "Lower is better." for a
        // lower-is-better metric (the old legend says so).
        const lower = old.legend?.includes('lower is better') ? ' Lower is better.' : ''
        const pair = old.series.length > 1 ? `Each batch's multiple is ${old.series[old.series.length - 1].version} over ${old.series[0].version}.` : ''
        const wantCaption = [`${pair}${lower}`.trim()].filter((x) => x)
        if (JSON.stringify(d.caption.slice(1)) !== JSON.stringify(wantCaption)) captionBad.push({ link: link.name, got: d.caption.slice(1), want: wantCaption })
        if (old.empty !== null) {
          if (d.empty !== old.empty || d.bars !== 0) chartBad.push({ link: link.name, empty: d.empty, want: old.empty })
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
          const card = document.querySelector('.side-page-main [data-slot="card"]')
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
          JSON.stringify(d.heading) === JSON.stringify([old.heading?.name, releasesIn(old.heading?.sub ?? '')]) &&
          (legendDrawn ? JSON.stringify(d.legend) === JSON.stringify([...old.series].reverse().map((s) => s.version)) : d.legend.length === 0) &&
          JSON.stringify(readings.map((r) => r.said)) === JSON.stringify(want.map((/** @type {any} */ g) => g.said))
        if (!okChart) chartBad.push({ link: link.name, heading: d.heading, legend: d.legend, said: readings.map((r) => r.said).slice(0, 2), want: want.map((/** @type {any} */ g) => g.said).slice(0, 2), n: [readings.length, want.length] })
        await page.close()
      }
      verdict(
        'perbatch the tiles are the old page\'s on every per-batch link: each tile\'s id, title and order; its line is the old one after the writing rule ("RNGD ×8, releases 4.0, 5.0b5") and its figure the old Total; the old pick pressed and no other (pick=nope and a pick Show hides give the first)',
        pbLinks.length > 0 && tilesSeen > 0 && tilesBad.length === 0,
        { links: pbLinks.length, tiles: tilesSeen, bad: tilesBad.slice(0, 3) },
      )
      verdict(
        'perbatch the chart is the old page\'s on every per-batch link, read by keyboard at 1440: the picked heading and its line, the series newest first in the legend in full (a chart of one batch too, kit 0.1.3), and every batch\'s label with its multiple and each release\'s value as the old fmt writes it',
        pbLinks.length > 0 && batchesRead > 0 && chartBad.length === 0,
        { links: pbLinks.length, batches: batchesRead, bad: chartBad.slice(0, 3) },
      )
      verdict(
        'perbatch the caption\'s second line names the newest and the oldest release each batch compares, with "Lower is better." exactly for a lower-is-better metric (from the old page\'s series and legend)',
        pbLinks.length > 0 && captionBad.length === 0,
        { links: pbLinks.length, bad: captionBad.slice(0, 3) },
      )
      verdict(
        'perbatch the newest series\' bars and its legend key are the brand colour, and nothing else in the panel is (a chart of one batch too, kit 0.1.3)',
        brandBars > 0 && brandBad.length === 0,
        { brandBars, bad: brandBad.slice(0, 3) },
      )
      // The tiles' type and colour, at 1440 and 375: the figure the row figure (16 / 20.8 px mono at 400) in its
      // class's colour (from the old Total: muted inside ±2%, the text colour past it either way), no glyph; the title
      // 16 px medium; no tile's text cut. Tile heights are reported.
      {
        const name = set === 'six' ? 'six: tps, two counts x8' : 'metric tps, show all'
        const link = byName(name)
        const totals = new Map((link?.facts.perBatch?.tiles ?? []).map((/** @type {any} */ x) => [x.key, x.total]))
        /** @type {unknown[]} */
        const bad = []
        const met = { inside: 0, past: 0 }
        /** @type {Record<string, number[]>} */
        const heights = {}
        for (const [w, h] of [[1440, 1000], [375, 800]]) {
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
              tiles: [...document.querySelectorAll('[data-view] [role="group"][aria-label="Models"] [data-shown-row]')].map((b) => {
                const box = b.getBoundingClientRect()
                const parts = [b.querySelector('[data-slot="item-title"]'), b.querySelector('.model-tiles-line'), b.querySelector('.model-tiles-figure')]
                return { id: b.getAttribute('data-shown-row'), height: Math.round(box.height * 10) / 10, title: font(parts[0]), figure: font(parts[2]), text: parts[2]?.textContent ?? null, cut: parts.map((p) => cut(p, box)) }
              }),
            }
          })
          heights[w] = [...new Set(got.tiles.map((x) => x.height))]
          for (const x of got.tiles) {
            const k = totals.get(x.id)
            const cls = k === undefined ? null : inside(k) ? 'inside' : 'past'
            if (cls) met[cls]++
            const ok =
              cls !== null &&
              x.figure?.size === '16px' && x.figure.lineHeight === '20.8px' && x.figure.weight === '400' && x.figure.family === got.mono &&
              x.figure.colour === (cls === 'inside' ? got.muted : got.fg) &&
              !/[▲▼]/.test(x.text ?? '▲') &&
              x.title?.size === '16px' && x.title.weight === '500' && x.title.family === got.sans &&
              !x.cut.some(Boolean)
            if (!ok) bad.push({ w, ...x, cls })
          }
        }
        // Both classes where the set holds them: the main set's tiles are all past the band; the six set has both.
        verdict(
          'perbatch a tile\'s figure is the row figure, 16 / 20.8 px mono at 400, muted inside ±2% and in the text colour past it either way, with no glyph; its title 16 px medium; no tile\'s text cut at 1440 or 375',
          bad.length === 0 && met.past > 0 && (set !== 'six' || met.inside > 0),
          { link: name, met, heights, bad: bad.slice(0, 3) },
        )
      }
      // A tile pressed by pointer: `pick` written with its id, replacing the address; the tile pressed and charted; the
      // same after a reload.
      {
        const page = await open(set === 'six' ? '#releases?metric=tps&show=all' : '#releases?metric=tps&show=all')
        const start = await at(page)
        const tile = page.locator('[data-view] [role="group"][aria-label="Models"] [data-shown-row]').nth(2)
        const id = await tile.getAttribute('data-shown-row')
        const line = ((await tile.locator('.model-tiles-line').textContent()) ?? '').trim()
        const title = ((await tile.locator('[data-slot="item-title"]').textContent()) ?? '').trim()
        await tile.scrollIntoViewIfNeeded()
        await tile.click()
        await page.waitForFunction((want) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get('pick') === want, id, { timeout: 5000 }).catch(() => {})
        await settle(page)
        const now = async () => ({
          hash: (await at(page)).hash,
          pressed: await page.locator('[data-view] [data-shown-row][aria-pressed="true"]').evaluateAll((xs) => xs.map((x) => x.getAttribute('data-shown-row'))),
          heading: await page.locator('[data-batch-bars]').evaluate((c) => [c.querySelector('h3')?.textContent ?? '', (c.querySelector('.batch-bars-comparison')?.textContent ?? '').trim()]),
        })
        const after = await now()
        const added = (await at(page)).length - start.length
        await page.reload()
        await settle(page)
        const reloaded = await now()
        await page.close()
        const okOne = (/** @type {any} */ x) => valueIn(x.hash, 'pick') === id && x.pressed.length === 1 && x.pressed[0] === id && x.heading[0] === title && x.heading[1] === line
        verdict('perbatch a tile press writes pick with its id (model|n), replacing the address; that tile pressed and charted, and so after a reload', id !== null && okOne(after) && okOne(reloaded) && added === 0, { id, after, added, reloaded })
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
            !!o && o.groups.length === 1 && JSON.stringify(d.legend) === JSON.stringify([...o.series].reverse().map((s) => s.version)) && JSON.stringify(joinedLabels(d.labels)) === JSON.stringify(wantLabels) && /×/.test(wantLabels?.[0] ?? '') && d.line === null,
            { legend: d.legend, names: joinedLabels(d.labels), line: d.line, want: wantLabels },
          )
          // The two-count model's tiles, each named with its count (the re-check's New 2), and pick tells them apart.
          const q = await open('#releases?metric=tps&show=all')
          const named = { four: await q.getByRole('button', { name: `${TWO_COUNTS} RNGD ×4`, exact: false }).count(), eight: await q.getByRole('button', { name: `${TWO_COUNTS} RNGD ×8`, exact: false }).count() }
          /** @type {unknown[]} */
          const picked = []
          for (const n of ['4', '8']) {
            // A tile not named with its count cannot be pressed by that name: the verdict says so, no click is tried.
            const button = q.getByRole('button', { name: `${TWO_COUNTS} RNGD ×${n}`, exact: false })
            if ((await button.count()) !== 1) {
              picked.push({ n, pick: null, comparison: null, ok: false })
              continue
            }
            await button.click()
            await q.waitForFunction((want) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get('pick') === want, `${TWO_COUNTS}|${n}`, { timeout: 5000 }).catch(() => {})
            await settle(q)
            const h = await at(q)
            const comparison = ((await q.locator('[data-batch-bars] .batch-bars-comparison').textContent()) ?? '').trim()
            picked.push({ n, pick: valueIn(h.hash, 'pick'), comparison, ok: valueIn(h.hash, 'pick') === `${TWO_COUNTS}|${n}` && comparison.startsWith(`RNGD ×${n}, `) })
          }
          await q.close()
          verdict(
            `perbatch the two-count model's tiles are named with RNGD ×4 and RNGD ×8 (${TWO_COUNTS}), and pick tells them apart`,
            named.four === 1 && named.eight === 1 && picked.every((x) => /** @type {any} */ (x).ok),
            { named, picked },
          )
        }
      }
    }
    if (parts.includes('models') && set === 'six') await topTenPart()
  } finally {
    if (errors.length) verdict('no page error', false, errors.slice(0, 5))
  }
  return failed ? 1 : 0
})
