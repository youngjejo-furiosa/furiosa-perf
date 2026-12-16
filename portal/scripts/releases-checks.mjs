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
//             a run file answering 2.5 s late: the spinner alone until it lands, then the page as opened fresh
//   race      the late-file race (slice 5's, pointed here): a run file of selection A held, B chosen and drawn, then A
//             answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time
//   keyboard  Tab reaches Devices, the Task chips, Shape, SLO, RNGD's server power, Metric, Sort by, Models (and Show and the
//             step at Top 10; F17), the view switch, "How this is calculated", in order, each with a visible ring
//   note      the method note as a hover-and-press panel (feedback round 1 task 5, F13; Codex #11), by pointer, keyboard
//             and touch: harness.mjs noteChecks, shared with RNGD vs GPU
//   models    feedback round 1 task 8 (F17, F18): the Models chips pressed by pointer, Show comes and goes after them
//             with Metric, Sort by and Models unmoved, at 1440 and 375; the Featured line in rows exactly under
//             Featured (Codex #16: a model at two counts is two rows; the main set has none, so page.test.ts and the six
//             set's parity hold that case); "Show all models" on the line where Featured
//             hides every row writes show=all (Codex #14); focus after the last step is printed, not gated, until the
//             table draws rows (Codex #15)
//   narrow    at 375 px nothing is wider than the window, and nothing in the column, the bar, the head, the caption or
//             the body runs past it: the default, a changed server power figure, the method note open, the arrows view, a per-batch
//             metric, the empty lines, loading and a failed file
//
//   node scripts/releases-checks.mjs                       every check, on the dev server
//   node scripts/releases-checks.mjs --base <url>          against an app already served there
//   node scripts/releases-checks.mjs --only power,stale    only the checks named
import { explorerApp, launch, noteChecks, openNote, run } from './harness.mjs'
import { readReleasesLinks, RELEASES_LINK_COUNT } from './releases-old.mjs'
import { drawnReleases, NEW_READY } from './releases-page.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PARTS = ['selects', 'address', 'oldlinks', 'arrival', 'metric', 'power', 'back', 'states', 'stale', 'race', 'keyboard', 'note', 'narrow', 'models']
// The default selection's run files (Text, RNGD): held back where a check needs them late. Image + text's are other files.
const TEXT_FILE = /RNGD_[^/]*--text--[^/]*\.json$/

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
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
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
  const drawnOf = (d) => ({ state: d.blob.state, controls: d.blob.controls, words: d.blob.words, total: d.blob.total, more: d.blob.more, panel: d.panel, view: d.view, bar: d.bar, controlsDrawn: d.controls })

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
      await step('SLO', 'slo=15', () => type(page, 'SLO · tok/s per user', '15'))
      await step('Rack power', 'rack=13.5', () => type(page, 'Rack power · kW', '13.5'))
      // Server power is always open (F11): its field is typed into straight away.
      await step('server power, RNGD', 'kw_rngd=4', () => type(page, 'RNGD', '4'))
      await step('Devices', 'dev=4', () => choose(page, 'Devices', 'RNGD ×4'))
      await step('Shape', 'scen=128/128', () => choose(page, 'Shape · ISL / OSL', '128/128'))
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
      for (const link of links) {
        await go(link.new)
        const arrived = await at(page)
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
          return { slo: labels.includes('SLO · tok/s per user'), rack: labels.includes('Rack power · kW'), power: !!column?.querySelector('.control-groups-card[data-group="power"]'), view: !!document.querySelector('[role="toolbar"] .view-bar-end [role="radiogroup"]') }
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
      for (const [field, typed, key] of [['SLO · tok/s per user', '25', 'slo'], ['RNGD', '7', 'kw_rngd']]) {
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
      await pending(page, 'SLO · tok/s per user', '25')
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
      await pending(page, 'SLO · tok/s per user', '26')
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
            line: t(document.querySelector('[data-releases-body], [data-releases-empty]')),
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
        s.runsLoading.column && s.runsLoading.state === 'loading' && s.runsLoading.spinner && s.runsLoading.bar.join() === 'Metric,Sort by,Models,View' && s.runsLoading.title !== '' && s.runsLoading.line === '' &&
        s.runFailed.column && s.runFailed.state === 'failed' && /^Could not load the data: /.test(s.runFailed.alert) && s.runFailed.line === '' && !s.runFailed.spinner &&
        s.afterFailure.state === 'ready' && s.afterFailure.alert === '' && /ranked\.|measured/.test(s.afterFailure.line)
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
        return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: await page.locator('[data-releases-body], [data-releases-empty]').count(), more: await page.locator('.releases-more').count(), spinner: await page.locator('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').count() }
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
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-releases-body], [data-releases-empty]').length, more: document.querySelectorAll('.releases-more').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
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
          return { state: b.state, total: b.total, rows: (b.rows ?? []).length, line: document.querySelectorAll('[data-releases-body], [data-releases-empty]').length, more: document.querySelectorAll('.releases-more').length, spinner: document.querySelectorAll('[data-view] [data-slot="spinner"], [data-view] .ui-spinner').length }
        })
        const n = held.length
        for (const r of held) await r.continue()
        await p.unroute(TEXT_FILE)
        await settle(p)
        const got = JSON.stringify(drawnOf(await p.evaluate(drawnReleases)))
        await p.close()
        verdict('stale from ×8 to every count with the other counts\' files held: the spinner alone, no result from the ×8 files; then the page as opened fresh', n > 0 && none(during) && got === want, { held: n, during, same: got === want })
      }
    }

    // ---- race ---------------------------------------------------------------------------------------------------
    if (parts.includes('race')) {
      const B = '#releases?task=image-text&show=all'
      const shown = async (/** @type {Page} */ page) => drawnOf(await page.evaluate(drawnReleases))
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
          await page.evaluate(() => { location.hash = '#releases?show=all' })
          await page.waitForTimeout(800)
          await page.goBack()
          await settle(page)
        } else {
          await page.goto(`${app.base}#releases?show=all`)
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
      verdict('race A held, B drawn, then A answers late, fails late, or Back is pressed while A loads: the page holds B as opened fresh the whole time (one state, 2.5 s watched)', seen.every((x) => x.held > 0 && x.finished && x.states === 1 && x.same) && want.state === 'ready', seen)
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
        'combobox Devices', 'radio Text', 'combobox Shape · ISL / OSL', 'spinbutton SLO · tok/s per user', 'spinbutton RNGD',
        'combobox Metric', 'combobox Sort by', ...tail.map((x) => (x === 'step' ? `button ${more}` : x)),
      ]
      const got = stops.slice(0, want.length)
      const panelAfter = stops[want.length]?.what ?? null
      verdict(`keyboard ${hash}: Tab reaches the column's controls, then Metric, Sort by, ${tail.join(', ').replace(/(radio|combobox|button) /g, '')}, in order, each with a ring (F17)`, JSON.stringify(got.map((s) => s.what)) === JSON.stringify(want) && got.every((s) => s.ring) && (tail.includes('step') || !/^button Show /.test(panelAfter ?? '')), stops)
      await page.close()
      }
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
        field: 'SLO · tok/s per user',
        lines: async (page) => (await blob(page)).words?.method ?? [],
        verdict,
        errors,
      })
    }

    // ---- narrow -------------------------------------------------------------------------------------------------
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
      ]
      const measure = (/** @type {Page} */ page) =>
        page.evaluate(() => {
          const regions = ['.side-page-column', '[role="toolbar"]', '.method-note', '.side-page-main h2', '[data-releases-caption]', '[data-view]']
          const past = regions.flatMap((sel) => [...document.querySelectorAll(sel)].flatMap((r) => [r, ...r.querySelectorAll('*')]))
            .filter((e) => e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().right > window.innerWidth + 0.5)
            .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(e.getBoundingClientRect().right)}`)
          return { width: document.documentElement.scrollWidth, past: [...new Set(past)].slice(0, 4), note: document.querySelector('.method-note [aria-expanded]')?.getAttribute('aria-expanded') ?? null, power: !!document.querySelector('.control-groups-card[data-group="power"] .server-power-unit') }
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
      const opened = seen.filter((s) => /** @type {any} */ (s).note === 'true').length === 2 && seen.some((s) => /** @type {any} */ (s).power === true)
      verdict('narrow at 375 px nothing is wider than the window, and nothing in the column, the bar, the head, the caption or the body runs past it (default, a changed server power figure, method note open, arrows, per-batch, both empty lines, every row, loading, a failed file)', seen.every((s) => /** @type {any} */ (s).width <= 375 && !(/** @type {any} */ (s).past.length)) && opened && seen.length === 10, seen)
    }
    // ---- models (feedback round 1 task 8, F17, F18; Codex #14, #15, #16) -----------------------------------------
    if (parts.includes('models')) {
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
      // Codex #15: Releases draws a count, not rows, until its table (slice 6 task 7): there is no row to take focus yet.
      // Where focus goes after the last step is printed, not gated; the row-focus gate waits for the table.
      const focus = await e.evaluate(() => ({ tag: document.activeElement?.tagName ?? null, row: document.activeElement?.getAttribute('data-shown-row') ?? null, rows: document.querySelectorAll('[data-shown-row]').length }))
      verdict(
        'models Featured hiding every ranked row: one button, "Show all models", writes show=all (replacing), the rows follow; the line said "0 featured rows of N ranked." (F17, F18; Codex #14)',
        buttons === 1 && words === 'Show all models' && holds(end.hash, 'show=all') && end.length === base.length && after.rows === after.total && after.total > 0 && after.step === 0 && line0.line === `0 featured rows of ${line0.total} ranked.`,
        { buttons, words, hash: end.hash, added: end.length - base.length, rows: after.rows, total: after.total, line: line0.line },
      )
      console.log(`NOTE  models focus after the last step on Releases: ${JSON.stringify(focus)}; no row is drawn until the table (slice 6 task 7), so the first-new-row gate waits for it (Codex #15)`)
      await e.close()
    }
  } finally {
    if (errors.length) verdict('no page error', false, errors.slice(0, 5))
  }
  return failed ? 1 : 0
})
