/// <reference lib="dom" />
// RNGD vs GPU in the browser (slice 5 tasks 6 and 7): the column, the panel's head and the states, the ranked bars,
// Show and "more", on the dev server (5181, strictPort) or, with --base, on the site `npm run checks` serves. Exit 1 on
// any FAIL.
//
//   selects   every select of the column and the bar, opened, lists exactly the options of the page's blob, in order,
//             on four links (the default, Embedding, an exact GPU platform, a shape no RNGD measured): the blob is
//             what parity compares with the old page
//   address   every control, set from the page after arriving from Explorer by the tab (task 9): RNGD, Compare with,
//             Devices, "more", Show, Metric, SLO, Rack power, both server power fields, Shape, Task, and a tile. Each
//             replaces the address (no Back step, D84) and survives a reload on its own; then one Back leaves the page
//             for Explorer
//   oldlinks  every link of tests/links/summary.txt opened at its old address (task 9): arriving rewrites nothing; the
//             page settles on the controls its new address gives; a Metric change keeps every other key and value
//   arrival   arriving writes nothing (`sentinel=1` and `kw_rngd=4` stay as written), and both survive a control change;
//             from Explorer, the RNGD vs GPU tab carries the kw_ keys and nothing else
//   metric    SLO only for an SLO metric, Rack power only for the rack metric, server power only for a metric that
//             divides by it, on every Text metric and an Embedding one (D99)
//   power     Server power always open (feedback round 1 task 3, F11): a plain card, every field drawn, each figure
//             followed by "kW", no button or caret; a typed figure shows in its field and survives a reload; still open
//             after a metric change that keeps it
//   pooling   Text → Embedding → Text with Best per side keeps dev=best in the address and shows "Same as RNGD" on
//             Embedding (D90)
//   opens     Embedding opens at 16 texts a request on Total TPS and writes nothing; a shape in the address wins, one
//             text included; the shape already shown, picked, is written and stays; Rerank opens where it did
//   stale     the slow-file check. With one run file held back, the column works (Metric, Task) and no result worked
//             out for other controls is ever drawn, no row, tile or chart: the panel waits under the controls it is
//             for. With one run file answering 2.5 s late, on both bodies, the spinner shows until it lands, and then
//             the page is the one opened with every file at hand (task 9)
//   keyboard  Tab reaches every control of the column, then the bar's Metric and Models (Featured: then "How this is
//             calculated", and nothing after it in the panel), or Metric, Models, Show, the note and "more" (Top 10),
//             in order, each with a visible ring (F17); on the per-batch body at Top 10 (task 9), after "How this is
//             calculated", every tile, then the chart, then "more"
//   note      the method note as a hover-and-press panel (feedback round 1 task 5, F13; Codex #11), by pointer, keyboard
//             and touch: harness.mjs noteChecks, shared with Releases
//   narrow    at 375 px nothing is wider than the window: the default, a changed server power figure, the method note
//             open, Embedding, both empty states, and run files loading; and (task 9) both bodies with the method note
//             open, the ranked one with Server power beside it, and the per-batch chart of one batch
//   units     every number written with a unit on the panel is joined to it (U+202F), on four addresses
//   ranked    the ranked bars for assistive technology (Codex #22): the table named by the title; three column heads;
//             each model a row header; the bars and swatches hidden; each value said with its side, count and bound,
//             and the bounds in words, in the accessibility tree; at 375 the scroll box is a named region, a tab stop,
//             and the arrow keys scroll it
//   more      no step under Featured (F17); "more" steps Top 10 → 20 → all, each replacing the address (no Back step),
//             the rows following; under the nothing-ranked line one button, "Show all models", writes show=all and
//             shows the hidden model. While the button stays it keeps focus; when the last step takes it away, focus
//             goes to the first row or tile it showed (task 8; Codex #15)
//   models    feedback round 1 task 8 (F17, F18): the Models chips pressed by pointer, Show comes and goes after them
//             with Metric and Models unmoved, at 1440 and 375; the Featured line exactly under Featured; no step
//   names     feedback round 1 task 9 (F19): at 1440 and 375, every ranked row's model name and every tile's title is
//             16 px medium in the kit's sans (rows: the shared row-title class, 16/24; tiles: the kit Item's title at
//             the md size, 16/22.4); a row's notes stay 12 px mono, regular; at 1440 no name is cut and the table
//             doesn't scroll sideways. Names that wrap are listed, not failed. Task 11c (F28, F29): no note starts
//             with "·", each row's notes on a line of their own under its name, whole, " · " between two; every
//             multiple on the rows and the tiles 16 px mono regular at 20.8 px, in the text colour from 1× and muted
//             below; each tile's figure seen as its last line, inside every box that clips it; none without a multiple
//   rows      kit 0.1.2 upgrade (K19): at 1440 and 375 every ranked row whose name is one line is 56 to 57 px (within
//             0.5), none shorter, and the head row keeps the kit's height; task 11c (Codex #11): every track is its
//             measured length in px, each bar its share of it
//   race      the stale-result race (Codex #24): a run file of comparison A held, B chosen and drawn, then A answers
//             late (or fails late, or Back is pressed while A loads): the page ends showing B, its controls, run IDs,
//             values, tiles and chart those of B opened fresh
//   perbatch  the tiles and the per-batch chart (task 8; Codex #5-#7, #23): the tiles are buttons in a group, one
//             pressed; a pick replaces the address, survives a reload, keeps focus on its tile; a pick Show hides gives
//             the first tile; Tab reaches the chart, whose arrows read the first and last batch and say "no value" for
//             a gap; "Lower is better." in the caption for TPOT, TTFT and both E2EL; at 1440 every label drawn in full
//             and no per-batch line; at 375 the labels thinned and the line listing every batch; a chart of one batch
//             (run files cut to batch 1 on the way in) naming the batch in full under its bars, no line (kit 0.1.3)
//
//   node scripts/summary-checks.mjs                       every check, on the dev server
//   node scripts/summary-checks.mjs --base <url>          against an app already served there
//   node scripts/summary-checks.mjs --only power,stale    only the checks named
import { explorerApp, launch, noteChecks, openNote, printVerdict, run, unitGaps } from './harness.mjs'
import { openSummary, readSummaryLinks, SUMMARY_LINK_COUNT } from './summary-old.mjs'
import { drawnSummary, NEW_READY, readBatches } from './summary-page.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PARTS = ['selects', 'address', 'retyped', 'oldlinks', 'arrival', 'metric', 'power', 'pooling', 'opens', 'stale', 'race', 'keyboard', 'note', 'narrow', 'units', 'ranked', 'more', 'models', 'names', 'rows', 'perbatch']
// The ranked table's head row, as the kit draws it at its default size, by window width (measured on kit 0.1.0,
// 17 Dec; at 375 a head wraps): `rows` holds that the room added to the body rows (K19) never reaches the head.
const RANKED_HEAD = /** @type {Record<number, number>} */ ({ 1440: 36, 375: 39.69 })
// The ranked rows' track, in px (feedback round 1 task 11c; the addendum's Codex call #11): measured on the committed
// page before F29 (20 Dec, `333830d`), 407.09 at 1440, and at 375 the track's floor (--ui-space-32), the table scrolling
// in its own box. A bar's length is a share of the track, so the share alone cannot see the track shrink.
const RANKED_TRACK = /** @type {Record<number, number>} */ ({ 1440: 407.09, 375: 128 })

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
  const drawnOf = (d) => ({ controls: d.blob.controls, total: d.blob.total, rows: d.blob.rows, perBatch: d.blob.perBatch, ranked: d.ranked?.rows, tiles: d.perBatch?.tiles, labels: d.perBatch?.labels, more: d.more })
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
  /** A Models chip (F17), pressed by the pointer at its centre, as a reader presses. @param {Page} page @param {string} name */
  const chip = async (page, name) => {
    const target = page.locator('[data-models-switch]').getByRole('radio', { name, exact: true })
    // A reader scrolls to the chips first where they are out of sight (below 60rem the page scrolls).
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

  try {
    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      const links = ['#summary', '#summary?show=10', '#summary?task=embedding', '#summary?gpu=H100-80GB-HBM3%7Cvllm%7C0.12.0&metric=tps', '#summary?task=embedding&scen=256%2F0%234']
      /** @type {unknown[]} */
      const bad = []
      let opened = 0
      for (const hash of links) {
        const page = await open(hash)
        const b = await blob(page)
        // F17: Show is drawn unless Models is Featured; the Models chips are drawn with a featured list, as the blob's.
        const showDrawn = b.controls.models?.value !== 'featured'
        const want = [
          ...b.controls.compare.map((/** @type {any} */ c) => [c.label, c.options]),
          [b.controls.shape.label, b.controls.shape.options],
          [b.controls.metric.label, b.controls.metric.options],
          ...(showDrawn ? [[b.controls.show.label, b.controls.show.options]] : []),
        ]
        const chips = await page.locator('[data-models-switch] [role="radio"]').evaluateAll((xs) => xs.map((x) => [x.textContent, x.getAttribute('aria-checked')]))
        const wantChips = (b.controls.models?.options ?? []).map((/** @type {any} */ o) => [o.label, String(o.value === b.controls.models.value)])
        const showCount = await page.getByRole('combobox', { name: 'Show', exact: true }).count()
        if (JSON.stringify(chips) !== JSON.stringify(wantChips) || showCount !== (showDrawn ? 1 : 0)) bad.push({ hash, chips, wantChips, showCount, showDrawn })
        for (const [name, options] of want) {
          const trigger = page.getByRole('combobox', { name, exact: true })
          if (!options.length) {
            // Nothing to choose: the select is disabled.
            if (!(await trigger.isDisabled())) bad.push({ hash, name, saw: 'enabled with no option' })
            continue
          }
          await trigger.click()
          const list = page.getByRole('listbox', { name, exact: true })
          await list.waitFor({ timeout: 3000 })
          const drawn = await list.getByRole('option').allTextContents()
          const selected = await list.locator('[role="option"][aria-selected="true"]').allTextContents()
          opened++
          const wantLabels = options.map((/** @type {any} */ o) => o.label)
          const value = name === b.controls.metric.label ? b.controls.metric.value : name === b.controls.show.label ? b.controls.show.value : name === b.controls.shape.label ? b.controls.shape.value : b.controls.compare.find((/** @type {any} */ c) => c.label === name).value
          const wantSelected = options.filter((/** @type {any} */ o) => o.value === value).map((/** @type {any} */ o) => o.label)
          if (JSON.stringify(drawn) !== JSON.stringify(wantLabels) || JSON.stringify(selected) !== JSON.stringify(wantSelected)) bad.push({ hash, name, drawn, want: wantLabels, selected, wantSelected })
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
        await page.close()
      }
      verdict('selects every select, opened, lists the blob\'s options in order with the value selected (5 links); one with nothing to choose is disabled; the Models chips as the blob\'s, and Show only while Models is not Featured (F17)', bad.length === 0 && opened >= 26, { opened, bad })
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
      // F17: each of the five values of `show`, reached by Models, Show or the step, and written exactly.
      await step('Models: All', 'show=all', () => chip(page, 'All'))
      await step('Show: Top 50', 'show=50', () => choose(page, 'Show', 'Top 50'))
      await step('Show: Top 10', 'show=10', () => choose(page, 'Show', 'Top 10'))
      await step('"more"', 'show=20', () => page.locator('.summary-more').click())
      await step('Models: Featured', 'show=featured', () => chip(page, 'Featured'))
      await step('Models: All, again', 'show=all', () => chip(page, 'All'))
      await step('Show', 'show=10', () => choose(page, 'Show', 'Top 10'))
      await step('Metric (to a per-batch metric)', 'metric=tps', () => choose(page, 'Metric', 'Output TPS'))
      const tile = page.locator('[data-shown-row][aria-pressed="false"]').first()
      const other = await tile.getAttribute('data-shown-row', { timeout: 5000 }).catch(() => null)
      await step('a tile', `pick=${other ?? '(no tile)'}`, () => tile.click({ timeout: 5000 }).catch(() => {}))
      await step('Metric', 'metric=rack', () => choose(page, 'Metric', 'Users per rack at SLO'))
      await step('SLO', 'slo=15', () => type(page, 'SLO · tok/s per user', '15'))
      await step('Rack power', 'rack=13.5', () => type(page, 'Rack power · kW', '13.5'))
      // Server power is always open (F11): its fields are typed into straight away.
      await step('server power, RNGD', 'kw_rngd=4', () => type(page, 'RNGD', '4'))
      await step('server power, RTX PRO 6000', 'kw_rtx=8', () => type(page, 'RTX PRO 6000', '8'))
      await step('RNGD', 'rngd=RNGD|furiosa-llm|2026.3.0', () => choose(page, 'RNGD', 'RNGD · furiosa-llm 2026.3.0'))
      await step('Compare with', 'gpu=hw:H100-80GB-HBM3', () => choose(page, 'Compare with', 'H100 80GB HBM3 · newest per model'))
      await step('Devices', 'dev=4', () => choose(page, 'Devices', '×4 both sides'))
      await step('Shape', 'scen=128/128', () => choose(page, 'Shape · ISL / OSL', '128/128'))
      await step('Task', 'task=image-text', () => page.getByRole('radio', { name: 'Image + text', exact: true }).click())
      const end = await at(page)
      // Back: no control added a step, so one Back leaves the page for Explorer.
      await page.goBack()
      await page.waitForTimeout(800)
      const back = await at(page)
      const all = ['rngd=RNGD|furiosa-llm|2026.3.0', 'gpu=hw:H100-80GB-HBM3', 'dev=4', 'show=10', 'metric=rack', 'slo=15', 'rack=13.5', 'kw_rngd=4', 'kw_rtx=8', 'scen=128/128', 'task=image-text', `pick=${other}`].every((k) => holds(end.hash, k))
      verdict(
        'address every control replaces the address (no Back step) and survives a reload; one Back then leaves for Explorer',
        steps.length === 19 && steps.every((x) => x.added === 0 && x.reloaded) && all && back.hash.startsWith('#explorer'),
        { steps: steps.map((x) => `${x.step}: ${x.added === 0 ? 'replace' : `+${x.added}`}, ${x.reloaded ? 'kept on reload' : 'NOT kept on reload'}`), end: end.hash, back: back.hash },
      )
      await page.close()
    }

    // ---- retyped -----------------------------------------------------------------------------------------------
    if (parts.includes('retyped')) {
      // Task 10, Codex code review 1: a figure retyped as it already is (key by key, as a reader types) and left, then
      // another control changes the address, then a step by the field's + button. The step is not typed, so it is
      // written; before the fix the typed address stayed and the step was dropped. The guard it must not break (a
      // figure typed, Back, then the field left is not written) is Explorer's `explorer-options` drafts check.
      const page = await open('#summary')
      const field = page.getByRole('spinbutton', { name: 'SLO · tok/s per user', exact: true })
      const was = await field.inputValue()
      await field.click()
      await field.press('ControlOrMeta+A')
      await page.keyboard.type(was, { delay: 30 })
      await field.press('Enter')
      await field.press('Tab')
      // Another control: Models' All (F17; under Featured, Show is not drawn).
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
      for (const [task, m] of [...runMetricsFor('text').map((/** @type {any} */ m) => ['text', m]), ['embedding', runMetricsFor('embedding')[0]]]) {
        await page.goto('about:blank')
        await page.goto(`${app.base}#summary?task=${task}&metric=${m.id}`)
        await settle(page)
        const shown = await page.evaluate(() => {
          const column = document.querySelector('.side-page-column')
          const labels = [...(column?.querySelectorAll('label') ?? [])].filter((l) => !l.closest('[data-group="power"]')).map((l) => l.textContent)
          return { slo: labels.includes('SLO · tok/s per user'), rack: labels.includes('Rack power · kW'), power: !!column?.querySelector('.control-groups-card[data-group="power"]') }
        })
        const want = { slo: m.uses.slo, rack: m.uses.rack, power: m.uses.serverPower }
        seen.push({ task, metric: m.id, ...shown, ok: JSON.stringify(shown) === JSON.stringify(want) })
      }
      await page.close()
      verdict('metric SLO, Rack power and server power show exactly for the metrics that use them (every Text metric, an Embedding one)', seen.every((x) => /** @type {any} */ (x).ok) && seen.length >= 11, seen)
    }

    // ---- power --------------------------------------------------------------------------------------------------
    // Feedback round 1 task 3 (F11): Server power is a plain card, always open, every field drawn, each figure followed
    // by "kW"; nothing to open or close. A typed figure shows in its field and survives a reload; a metric change that
    // keeps the card keeps it as it is.
    if (parts.includes('power')) {
      const page = await open('#summary')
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
      await type(page, 'RTX PRO 6000', '8')
      await waitHash(page, 'kw_rtx=8')
      await page.reload()
      await settle(page)
      const reloaded = await card()
      await choose(page, 'Metric', 'Users per rack at SLO')
      await waitHash(page, 'metric=rack')
      await settle(page)
      const afterMetric = await card()
      const plain = (/** @type {Awaited<ReturnType<typeof card>>} */ c) => c.title === 'Server power' && c.buttons === 0 && c.expanded === 0 && c.drawn
      const ok =
        [first, reloaded, afterMetric].every(plain) &&
        JSON.stringify(first.rows) === JSON.stringify(['RNGD 3 kW', 'RTX PRO 6000 6.5 kW']) &&
        JSON.stringify(reloaded.rows) === JSON.stringify(['RNGD 3 kW', 'RTX PRO 6000 8 kW']) &&
        JSON.stringify(afterMetric.rows) === JSON.stringify(reloaded.rows)
      verdict('power Server power is a plain card, always open, each figure followed by "kW"; a typed figure shows in its field after a reload and a metric change (F11)', ok, { first, reloaded, afterMetric })
      await page.close()
    }

    // ---- pooling ------------------------------------------------------------------------------------------------
    if (parts.includes('pooling')) {
      const page = await open('#summary?dev=best')
      const devices = () => page.getByRole('combobox', { name: 'Devices', exact: true }).textContent()
      const onText = await devices()
      await page.getByRole('radio', { name: 'Embedding', exact: true }).click()
      await waitHash(page, 'task=embedding')
      await settle(page)
      const onEmbedding = { hash: (await at(page)).hash, devices: await devices(), applied: (await blob(page)).controls.compare[2].value }
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      await waitHash(page, 'task=text')
      await settle(page)
      const back = { hash: (await at(page)).hash, devices: await devices() }
      const ok = onText === 'Best per side · TPS/kW' && /dev=best/.test(onEmbedding.hash) && onEmbedding.devices === 'Same as RNGD' && onEmbedding.applied === 'match' && /dev=best/.test(back.hash) && back.devices === 'Best per side · TPS/kW'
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
          state: b.state, total: b.total, rows: b.rows.length, ranked: await page.locator('[data-ranked]').count(),
          tiles: await page.locator('[data-shown-row]').count(), chart: await page.locator('[data-batch-bars]').count(),
          spinner: await page.locator('.side-page-main [role="status"]').count(),
        }
      }
      const waiting = await state()
      // The column works while it waits: Metric (the same files), then Task (other files, all answered).
      await choose(page, 'Metric', 'Output TPS')
      await waitHash(page, 'metric=tps')
      await page.waitForTimeout(500)
      const otherMetric = await state()
      await page.getByRole('radio', { name: 'Embedding', exact: true }).click()
      await waitHash(page, 'task=embedding')
      await settle(page)
      const embedding = await state()
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      await waitHash(page, 'task=text')
      await page.waitForTimeout(1000)
      const textAgain = await state()
      const none = (/** @type {any} */ s) => s.state === 'loading' && s.total === null && s.rows === 0 && s.ranked === 0 && s.tiles === 0 && s.chart === 0 && s.spinner > 0
      const ok = asked.length > 0 && none(waiting) && none(otherMetric) && embedding.state === 'ready' && embedding.total > 0 && none(textAgain)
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
        const during = await p.evaluate(() => {
          const b = JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}')
          return { state: b.state, rows: (b.rows ?? []).length, ranked: document.querySelectorAll('[data-ranked]').length, tiles: document.querySelectorAll('[data-shown-row]').length, chart: document.querySelectorAll('[data-batch-bars]').length, spinner: document.querySelectorAll('.side-page-main [role="status"]').length }
        })
        await settle(p)
        const got = JSON.stringify(drawnOf(await p.evaluate(drawnSummary)))
        await p.close()
        slow.push({ hash, late, during, same: got === want })
      }
      verdict(
        'stale a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened with every file at hand (ranked and per-batch bodies)',
        slow.every((x) => /** @type {any} */ (x).late > 0 && /** @type {any} */ (x).same && none({ ...(/** @type {any} */ (x).during), total: null })),
        slow,
      )
    }

    // ---- keyboard -----------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) {
      // F17: under Featured the bar's stops are Metric and the Models chips (one stop, the pressed chip) and no step
      // follows the note; under Top N, Models, Show, and the step after the note.
      const head = ['combobox RNGD', 'combobox Compare with', 'combobox Devices', 'radio Text', 'combobox Shape · ISL / OSL', 'spinbutton SLO · tok/s per user', 'spinbutton RNGD', 'spinbutton RTX PRO 6000', 'combobox Metric']
      for (const [hash, tail] of /** @type {[string, string[]][]} */ ([
        ['#summary', ['radio Featured', 'button How this is calculated']],
        ['#summary?show=10', ['radio All', 'combobox Show', 'button How this is calculated', 'button Show top 20 · 22 more']],
      ])) {
      const page = await open(hash)
      // From the bar's current page tab, just before the column (feedback round 1: the title is now in the main area,
      // after the column). A region itself is a stop while it overflows: read, not one of the controls listed.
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
            return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.trim(), ring, region: el.hasAttribute('data-region') }
          }),
        )
      }
      const stops = all.filter((x) => !x.region)
      const want = [...head, ...tail]
      const got = stops.slice(0, want.length)
      const orderOk = JSON.stringify(got.map((s) => s.what)) === JSON.stringify(want)
      const ringsOk = got.every((s) => s.ring)
      // Under Featured nothing after the note in the panel: the next stop is not in the main area's panel.
      verdict(`keyboard ${hash}: Tab reaches the column's controls, then Metric, ${tail.slice(0, -1).join(', ').replace(/(radio|combobox|button) /g, '')}${tail.length > 2 ? ', and the step' : ''}, in order, each with a ring (F17)`, orderOk && ringsOk, stops)
      await page.close()
      }
      // The per-batch body (task 9): after "How this is calculated", every tile in order, then the chart, then "more"
      // (under Top N; F17: no step under Featured).
      const pb = await open('#summary?metric=tps&show=10')
      const models = (await blob(pb)).perBatch.tiles.map((/** @type {any} */ t) => t.model)
      await pb.getByRole('button', { name: 'How this is calculated', exact: true }).focus()
      /** @type {{ what: string, ring: boolean }[]} */
      const after = []
      for (let i = 0; i < models.length + 2; i++) {
        await pb.keyboard.press('Tab')
        await pb.waitForTimeout(250)
        after.push(await pb.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const c = getComputedStyle(el)
          const ring = (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)')
          const what = el.hasAttribute('data-shown-row') ? `tile ${el.getAttribute('data-shown-row')}` : el.closest('[data-batch-bars]') && el.tagName.toLowerCase() === 'svg' ? 'chart' : el.classList.contains('summary-more') ? 'more' : `${el.tagName.toLowerCase()} ${el.textContent?.trim().slice(0, 30)}`
          return { what, ring }
        }))
      }
      const wantPb = [...models.map((/** @type {string} */ m) => `tile ${m}`), 'chart', 'more']
      verdict('keyboard on the per-batch body, after "How this is calculated": every tile in order, the chart, then "more", each with a ring', JSON.stringify(after.map((x) => x.what)) === JSON.stringify(wantPb) && after.every((x) => x.ring), after)
      await pb.close()
    }

    // ---- the method note (feedback round 1 task 5, F13; Codex #11): the shared checks in harness.mjs ------------------
    if (parts.includes('note')) {
      await noteChecks({
        browser,
        base: app.base,
        ready: NEW_READY,
        // Under Top N, so a control (the step) follows the note: its Esc check Tabs on past a pinned note to it. Under
        // Featured nothing follows the note in the panel (F17: no step).
        hash: '#summary?show=10',
        // At Top 10 the step sits at 957-993 px, inside the main area's 16 px scroll padding at 1000: Tab onto it scrolls
        // the region, which closes the note by design. The Esc case is read in a window 1,100 px tall.
        escHeight: 1100,
        scrollHash: '#summary?show=all',
        field: 'SLO · tok/s per user',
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
        ['nothing ranked with "more"', '#summary?gpu=hw%3AMI300X&metric=tps', null],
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
          const regions = ['.method-note', '.control-groups-card[data-group="power"]', '[data-summary-caption]', '[role="group"][aria-label="Models"]', '[data-batch-bars]', '[data-summary-empty]', '.summary-more']
          const past = regions.flatMap((sel) => [...document.querySelectorAll(sel)].flatMap((r) => [r, ...r.querySelectorAll('*')]))
            .filter((e) => !e.closest('table.ranked-bars') && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(e.getBoundingClientRect().right)}`)
          return {
            note: document.querySelector('.method-note [aria-expanded]')?.getAttribute('aria-expanded') ?? null,
            power: !!document.querySelector('.control-groups-card[data-group="power"] .server-power-unit'),
            body: document.querySelector('[data-batch-bars]') ? 'per-batch' : document.querySelector('table.ranked-bars') ? 'ranked' : 'none',
            past: [...new Set(past)].slice(0, 4),
          }
        })
        seen.push({ name: /** @type {string} */ (name), width: await page.evaluate(() => document.documentElement.scrollWidth), ...states })
        // The ranked bars: every multiple seen without sideways scroll (its cell inside the table's box, at scroll 0);
        // the title's bound, figure and unit on one line (portal-orch, task 7).
        ranked.push({
          name,
          ...(await page.evaluate(() => {
            const box = document.querySelector('table.ranked-bars')?.parentElement
            const right = box?.getBoundingClientRect().right ?? 0
            const cells = [...document.querySelectorAll('.ranked-bars-multiple')]
            const cut = cells.filter((c) => c.getBoundingClientRect().right > right + 0.5).length
            const h2 = document.querySelector('.side-page-main h2')
            const node = [...(h2?.childNodes ?? [])].find((n) => n.nodeType === 3 && /≥/.test(n.textContent ?? ''))
            let together = true
            if (node) {
              const text = node.textContent ?? ''
              const range = document.createRange()
              const at = (/** @type {number} */ i) => {
                range.setStart(node, i)
                range.setEnd(node, i + 1)
                return range.getBoundingClientRect().top
              }
              const from = text.indexOf('≥')
              const to = text.indexOf('tok/s')
              together = Math.abs(at(from) - at(to)) < 2
            }
            return { multiples: cells.length, cut, bound: !!node, together }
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
      verdict('narrow at 375 px nothing is wider than the window, and nothing in the note, Server power, the caption, the tiles, the chart or "more" runs past it (default, a changed figure, method note open, Embedding, both empty states, ranked bars, both bodies with the method note open and Server power, one batch, loading)', seen.every((s) => s.width <= 375 && !(/** @type {any} */ (s).past ?? []).length) && shapeOk, seen)
      verdict(
        'narrow at 375 px every multiple is seen without sideways scroll, and "≥ 20 tok/s" stays on one line',
        ranked.every((r) => /** @type {any} */ (r).cut === 0 && /** @type {any} */ (r).together) && ranked.some((r) => /** @type {any} */ (r).multiples > 20) && ranked.some((r) => /** @type {any} */ (r).bound),
        ranked,
      )
    }

    // ---- units --------------------------------------------------------------------------------------------------
    if (parts.includes('units')) {
      /** @type {unknown[]} */
      const seen = []
      for (const hash of ['#summary', '#summary?metric=rack&rack=13.5', '#summary?gpu=hw:MI300X&kw_other=7', '#summary?metric=tpot']) {
        const page = await open(hash)
        // The panel's text as drawn, the method note open, each block on its own line (innerText).
        await openNote(page)
        const text = await page.evaluate(() => /** @type {HTMLElement | null} */ (document.querySelector('.side-page-main .ui-card'))?.innerText ?? '')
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
          title: document.querySelector('.side-page-main h2')?.textContent?.replace(/[\u00A0\u202F]/g, ' '),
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

    // ---- more ---------------------------------------------------------------------------------------------------
    if (parts.includes('more')) {
      /** @type {unknown[]} */
      const steps = []
      const more = (/** @type {Page} */ page) => page.locator('.summary-more')
      const state = async (/** @type {Page} */ page, /** @type {number} */ base) => {
        const b = await blob(page)
        const now = await at(page)
        return {
          hash: now.hash, added: now.length - base, shown: b.rows.length, total: b.total, more: b.more?.text ?? null,
          drawn: await page.locator('table.ranked-bars tbody tr').count(), button: (await more(page).count()) ? await more(page).textContent() : null,
        }
      }
      const walk = async (/** @type {string} */ hash, /** @type {string[]} */ want) => {
        const page = await open(hash)
        const base = (await at(page)).length
        const seen = [await state(page, base)]
        for (const show of want) {
          // A button that is missing, or writes another Show, is a FAIL with what was seen, not a throw.
          if (!(await more(page).count())) break
          await more(page).click()
          await page.waitForFunction((w) => location.hash.includes(w), `show=${show}`, { timeout: 5000 }).catch(() => {})
          await settle(page)
          seen.push(await state(page, base))
        }
        await page.close()
        return seen
      }
      const featured = await walk('#summary', ['all'])
      const top = await walk('#summary?show=10', ['20', 'all'])
      const steady = (/** @type {any[]} */ xs) => xs.every((x) => x.added === 0 && x.button === x.more && (x.drawn === x.shown))
      // F17: under Featured no step, though Featured hides most ranked models.
      const okFeatured = featured.length === 1 && steady(featured) && featured[0].shown === 5 && featured[0].total > 5 && featured[0].button === null && featured[0].more === null
      const okTop = top.length === 3 && /show=20/.test(top[1].hash) && /show=all/.test(top[2].hash) && steady(top) && top.map((x) => x.shown).join() === `10,20,${top[0].total}` && top[2].button === null
      steps.push({ featured, top })
      verdict('more: no step under Featured (F17); Top 10 → 20 → all, each replacing the address; the rows follow; the button goes once all are shown', okFeatured && okTop, steps)
      // Focus (portal-orch's call for task 8; Codex #15 on the round's plan): an intermediate step (Top 10 → 20) keeps
      // its button, so focus stays on it; the last step (→ all) takes the button away and sends focus to the first row
      // or tile it showed. Pressed by keyboard (Enter), on the ranked bars and the tiles (Top 10 → 20 → all each).
      /** @type {unknown[]} */
      const focus = []
      for (const [hash, presses] of /** @type {[string, number][]} */ ([['#summary?show=10', 2], ['#summary?metric=tps&show=10', 2]])) {
        const p = await open(hash)
        for (let i = 0; i < presses; i++) {
          const shown = await p.locator('[data-shown-row]').count()
          const before = await p.evaluate(() => [...document.querySelectorAll('[data-shown-row]')].map((e) => e.getAttribute('data-shown-row')))
          await more(p).focus()
          await p.keyboard.press('Enter')
          await p.waitForFunction((n) => document.querySelectorAll('[data-shown-row]').length > n, shown, { timeout: 5000 }).catch(() => {})
          await settle(p)
          focus.push({
            hash, step: i + 1, shown,
            ...(await p.evaluate((n) => {
              const el = document.activeElement
              const rows = [...document.querySelectorAll('[data-shown-row]')]
              // The first row or tile not shown before the step.
              const firstNew = rows.findIndex((r) => !n.includes(r.getAttribute('data-shown-row')))
              return { button: el?.classList.contains('summary-more') ?? false, index: rows.indexOf(/** @type {Element} */ (el)), firstNew, focused: el?.getAttribute('data-shown-row') ?? null, total: rows.length, gone: !document.querySelector('.summary-more') }
            }, before)),
          })
        }
        await p.close()
      }
      const okFocus = focus.every((f) => /** @type {any} */ (f).gone ? /** @type {any} */ (f).index >= 0 && /** @type {any} */ (f).index === /** @type {any} */ (f).firstNew : /** @type {any} */ (f).button) && focus.filter((f) => /** @type {any} */ (f).gone).length === 2 && focus.filter((f) => !(/** @type {any} */ (f).gone)).length === 2
      verdict('more keeps focus while it stays (Top 10 → 20); the last step sends focus to the first row or tile it showed (→ all)', okFocus, focus)
      // Under the nothing-ranked line (Codex #17): featured, none of them ranked.
      // F17, Codex #14: the line keeps one button, "Show all models", writing exactly show=all; pressed by keyboard, focus
      // goes to the first tile it showed.
      const page = await open('#summary?gpu=hw%3AMI300X&metric=tps')
      const line = await page.locator('[data-summary-empty]').textContent()
      const buttons = await more(page).count()
      const button = buttons ? await more(page).textContent() : null
      const base = (await at(page)).length
      if (button !== null) {
        await more(page).focus()
        await page.keyboard.press('Enter')
        await waitPair(page, 'show=all').catch(() => {})
        await settle(page)
      }
      const after = await blob(page)
      const end = await at(page)
      const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-shown-row') ?? document.activeElement?.tagName ?? null)
      verdict(
        'more under "No RNGD points for this task and ISL/OSL.": one button, "Show all models", writes show=all (replacing), shows the hidden model, focus on its tile (F17; Codex #14)',
        line === 'No RNGD points for this task and ISL/OSL.' && buttons === 1 && button === 'Show all models' && holds(end.hash, 'show=all') && end.length === base && after.rows.length === 1 && after.more === null && focused === after.rows[0]?.model,
        { line, buttons, button, hash: end.hash, added: end.length - base, rows: after.rows.length, focused },
      )
      await page.close()
    }

    // ---- models (feedback round 1 task 8, F17, F18) ------------------------------------------------------------
    if (parts.includes('models')) {
      // Models and Show: pressing the chips by pointer, Show comes and goes after Models, and nothing before it on the
      // bar moves (Metric's and Models' boxes equal to 0.5 px), at 1440 and 375. The Featured line is drawn exactly
      // while Models is Featured, as the blob says it. No step under Featured on either body.
      /** @param {Page} page */
      const read = (page) =>
        page.evaluate(() => {
          const box = (/** @type {Element | null | undefined} */ e) => {
            const b = e?.getBoundingClientRect()
            return b ? [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 100) / 100) : null
          }
          const items = [...document.querySelectorAll('[role="toolbar"] .view-bar-item')]
          const named = (/** @type {string} */ n) => items.find((i) => i.querySelector('label')?.textContent === n)
          const b = JSON.parse(document.querySelector('[data-summary]')?.getAttribute('data-facts') ?? '{}')
          const line = document.querySelector('[data-featured-line]')
          return {
            hash: location.hash,
            metric: box(named('Metric')),
            models: box(document.querySelector('[data-models-switch]')),
            show: !!named('Show'),
            line: line && line.getAttribute('aria-hidden') !== 'true' ? line.textContent : null,
            featured: b.featured ?? null,
            step: document.querySelectorAll('.summary-more').length,
            scroll: document.querySelector('[data-region="main"]')?.scrollTop ?? null,
          }
        })
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        const page = await open('#summary', w, h)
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
          seen.every((x) => same(x.metric, f1.metric) && same(x.models, f1.models)) &&
          !f1.show && all.show && !f2.show &&
          /^\d+ featured models? of \d+ ranked\.$/.test(f1.line ?? '') && f1.line === f1.featured && f2.line === f1.line && all.line === null && all.featured === null &&
          f1.step === 0 && f2.step === 0
        verdict(`models at ${w}: Show comes and goes after Models with Metric and Models unmoved; the Featured line exactly under Featured; no step under Featured (F17, F18)`, ok, seen)
        await page.close()
      }
      const tiles = await open('#summary?metric=tps')
      const t = await read(tiles)
      verdict('models no step under Featured on the per-batch body (F17)', t.step === 0 && !t.show && t.line === t.featured && t.line !== null, t)
      await tiles.close()
    }

    // ---- names (feedback round 1 task 9, F19) ---------------------------------------------------------------------
    if (parts.includes('names')) {
      // The model names are the main information: 16 px medium in the kit's sans on every ranked row (the shared
      // row-title class: the subhead's 16/24, at the medium weight) and every tile (the kit Item's title at the md
      // size: 16, its own line height 1.4). A row's notes stay 12 px mono, regular. At 1440 no name is cut and the
      // table doesn't scroll sideways; a long name wraps (listed, not failed).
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
          const cut = (/** @type {Element} */ e) => e.scrollWidth > e.clientWidth + 0.5 || getComputedStyle(e).textOverflow === 'ellipsis'
          const rows = [...document.querySelectorAll('.ranked-bars tbody th[scope="row"]')].map((th) => {
            const name = [...th.childNodes].find((n) => n.nodeType === 3)
            return { name: name?.textContent ?? '', ...type(th), lines: name ? lines(name) : 0, cut: cut(th), notes: [...th.querySelectorAll('.ranked-bars-note')].map(type) }
          })
          const tiles = [...document.querySelectorAll('.model-tiles [data-slot="item-title"]')].map((t) => ({ name: t.textContent ?? '', ...type(t), lines: lines(t), cut: cut(t), notes: [] }))
          const box = document.querySelector('.ranked-bars')?.closest('[data-slot="table-container"]')
          return { sans, mono, rows, tiles, sideways: box ? box.scrollWidth > box.clientWidth + 0.5 : null }
        })
      for (const [w, h] of [[1440, 1000], [375, 800]]) {
        for (const [what, hash] of [['ranked rows', '#summary?show=all'], ['tiles', '#summary?metric=tps&show=all']]) {
          const page = await open(hash, w, h)
          const r = await read(page)
          const names = what === 'tiles' ? r.tiles : r.rows
          const lh = what === 'tiles' ? '22.4px' : '24px'
          const isName = (/** @type {{ size: string, weight: string, lineHeight: string, family: string }} */ n) => n.size === '16px' && n.weight === '500' && n.lineHeight === lh && n.family === r.sans
          const notes = r.rows.flatMap((x) => x.notes)
          const ok =
            names.length > 0 &&
            names.every(isName) &&
            notes.every((n) => n.size === '12px' && n.weight === '400' && n.family === r.mono) &&
            (what === 'tiles' || notes.length > 0) &&
            (w < 600 || (names.every((n) => !n.cut) && r.sideways !== true))
          const odd = names.filter((n) => !isName(n) || (w >= 600 && n.cut))
          verdict(`names ${what} at ${w}: every name 16 px medium in ${r.sans}${what === 'tiles' ? '' : ', its notes 12 px mono'}${w < 600 ? '' : ', none cut, no sideways scroll'} (F19)`, ok, {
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
      // Feedback round 1 task 11c (F28, F29; the addendum's Codex calls #1, #2, #10). The notes: none starts with "·",
      // each row's notes on a line of their own under its name (the wrapper's top at or below the name's last line,
      // its start at the name's start), each note whole (one line), 12 px mono; the name holds no "·". The figures:
      // every multiple on the rows and every tile figure is 16 px, weight 400, the kit's mono, at 20.8 px line height,
      // in the text colour from 1× and muted below (the blob's dimmed flag, from the ratio); each tile whose whole line
      // (the blob's) ends with a multiple draws it, seen (its box drawn, read by innerText), as its last line, with
      // the comparison alone above it, and its text box inside every box that clips it and inside the window; a tile
      // with no multiple draws none. At 1440 no figure is cut.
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
          const tiles = [...document.querySelectorAll('.model-tiles [data-shown-row]')].map((b, i) => {
            const fig = /** @type {HTMLElement | null} */ (b.querySelector('.model-tiles-figure'))
            const desc = b.querySelector('[data-slot="item-description"]')
            const box = fig?.getBoundingClientRect()
            const seen = !!fig && !!box && box.width > 0 && box.height > 0 && fig.checkVisibility({ opacityProperty: true, visibilityProperty: true })
            const whole = tilesBlob[i]?.line ?? ''
            const m = / · ([\d.]+×(?: faster| slower)?)$/.exec(whole)
            const content = fig?.parentElement
            return {
              model: tilesBlob[i]?.model ?? null,
              want: m ? m[1] : null,
              wantLine: m ? whole.slice(0, -m[0].length) : whole,
              line: (desc?.textContent ?? '').trim(),
              figure: fig ? { seen, text: seen ? fig.innerText.trim() : '', ...type(fig), tone: tone(fig), clip: clipped(fig), last: content?.lastElementChild === fig, below: !!desc && !!box && box.top >= desc.getBoundingClientRect().bottom - 0.5 } : null,
              dimmed: dimmedOf.get(tilesBlob[i]?.model) ?? null,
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
            (x.notes.length > 1 && x.notesWrap?.text !== x.notes.map((/** @type {any} */ n) => n.text).join(' · ')),
        )
        verdict(`names notes at ${w}: no note starts with "·" and no "·" is left by the name; each row's notes on a line of their own under its name, each whole, 12 px mono; two notes joined by " · " (F28)`, noted.length > 0 && noted.some((x) => x.notes.length > 1) && notesBad.length === 0, {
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
        // Tiles: Output TPS (higher is better), TPOT (lower is better: "faster", "slower", dimmed from the ratio), and
        // the per-batch Embedding body.
        /** @type {any[]} */
        const tilesSeen = []
        for (const hash of ['#summary?metric=tps&show=all', '#summary?metric=tpot&show=all', '#summary?task=embedding&show=all']) {
          const page = await open(hash, w, h)
          const r = await readF(page)
          tilesSeen.push(...r.tiles.map((x) => ({ ...x, hash })))
          await page.close()
        }
        const tileBad = tilesSeen.filter((x) =>
          x.want === null
            ? x.figure !== null || x.line !== x.wantLine
            : !x.figure || !x.figure.seen || x.figure.text !== x.want || !isFigure(x.figure, mono) || x.figure.tone !== (x.dimmed ? 'muted' : 'text') || x.figure.clip !== null || !x.figure.last || !x.figure.below || x.line !== x.wantLine,
        )
        verdict(`names figures tiles at ${w}: each tile's multiple seen as its last line under the comparison, its text as the blob's line ends, 16 px, weight 400, ${mono}, 20.8 px line height, coloured by the ratio (muted below 1×, "slower" included), its text inside every box that clips it and the window; none on a tile with no multiple (F29; Codex #1, #10)`, tilesSeen.length > 0 && tilesSeen.some((x) => /slower$/.test(x.want ?? '')) && tilesSeen.some((x) => x.dimmed) && tileBad.length === 0, {
          tiles: tilesSeen.length,
          noMultiple: tilesSeen.filter((x) => x.want === null).length,
          slower: tilesSeen.filter((x) => /slower$/.test(x.want ?? '')).length,
          dimmed: tilesSeen.filter((x) => x.dimmed).length,
          first: tilesSeen[0] && { want: tilesSeen[0].want, line: tilesSeen[0].line, figure: tilesSeen[0].figure },
          bad: tileBad.slice(0, 3),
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
          await page.getByRole('radio', { name: 'Embedding', exact: true }).click()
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
        const g = document.querySelector('[role="group"][aria-label="Models"]')
        return [...(g?.querySelectorAll('[data-shown-row]') ?? [])].map((b) => ({ tag: b.tagName, model: b.querySelector('[data-slot="item-title"]')?.textContent, pressed: b.getAttribute('aria-pressed') }))
      })
      // The tiles: buttons in a named group, one pressed, the first by default.
      const page = await open('#summary?metric=tps&show=all')
      const start = await at(page)
      const tiles = await tilesOf(page)
      const okTiles = tiles.length > 20 && tiles.every((t) => t.tag === 'BUTTON' && (t.pressed === 'true' || t.pressed === 'false')) && tiles.filter((t) => t.pressed === 'true').map((t) => t.model).join() === tiles[0]?.model
      verdict('perbatch the tiles are buttons in a group named "Models", the first pressed and the others not', okTiles, { n: tiles.length, first: tiles[0], pressed: tiles.filter((t) => t.pressed === 'true').length })
      // A pick by keyboard: Tab to the third tile, Space; it replaces the address, keeps focus, and survives a reload.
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
      verdict('perbatch a tile picked by keyboard replaces the address (no Back step), keeps focus pressed, redraws the chart, and survives a reload', okPick, { hash: after.hash, added: after.length - start.length, focus, heading, reloaded })
      // Tab from the last tile reaches the chart; its arrows read the first and the last batch.
      await page.locator('[data-shown-row]').last().focus()
      await page.keyboard.press('Tab')
      const onChart = await page.evaluate(() => document.activeElement?.closest('[data-batch-bars]') !== null && document.activeElement?.tagName === 'svg')
      const live = () => page.evaluate(() => document.querySelector('[data-batch-bars] [aria-live]')?.textContent ?? '')
      await page.keyboard.press('Home')
      const first = await live()
      await page.keyboard.press('End')
      const last = await live()
      const groups = (await blob(page)).perBatch.groups
      const okChart = onChart && first.startsWith(`${groups[0].label}: `) && last.startsWith(`${groups.at(-1).label}: `)
      verdict('perbatch Tab from the last tile reaches the chart; Home and End read the first and the last batch', okChart, { onChart, first, last })
      await page.close()
      // A batch one side did not measure: its reading says "no value" and draws one bar.
      const gap = await open('#summary?metric=tps&show=all&pick=s5-no-shared-batch')
      const readings = await readBatches(gap)
      const okGap = readings.some((r) => /no value/.test(r.said) && r.bars === 1) && readings.every((r) => r.bars === (r.said.match(/no value/g) ? 1 : 2))
      verdict('perbatch a batch one side lacks reads "no value" and draws one bar, not a zero', okGap, readings.map((r) => [r.said.slice(0, 60), r.bars]))
      await gap.close()
      // A pick Show hides: the first tile.
      const hidden = await open('#summary?metric=tps&pick=s5-tie-a')
      const ht = await tilesOf(hidden)
      verdict('perbatch a pick Show hides gives the first tile', ht[0]?.pressed === 'true' && !ht.some((t) => t.model === 's5-tie-a') && /pick=s5-tie-a/.test((await at(hidden)).hash), ht.slice(0, 2))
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
        const ok = g.length === 1 && /^b1 · .*×/.test(g[0].label) && JSON.stringify(shown) === JSON.stringify([g[0].label]) && d.perBatch?.line === null && (d.perBatch?.legend ?? []).length === 2 && (await p.evaluate(() => document.documentElement.scrollWidth)) <= w
        verdict(`perbatch one batch at ${w} px: the chart names the batch and its multiple in full under its bars and both series in its legend, no per-batch line (kit 0.1.3)`, ok, { groups: g.map((/** @type {any} */ x) => x.label), line: d.perBatch?.line, labels: d.perBatch?.labels.map((x) => x.text), legend: d.perBatch?.legend })
        await p.close()
      }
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
