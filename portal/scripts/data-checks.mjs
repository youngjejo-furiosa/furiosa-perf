/// <reference lib="dom" />
// Data in the browser (slice 7 tasks 5 and 6): the head, the filter card, the totals, the states and the runs table, on
// the dev server (5181, strictPort) or, with --base, on the site `npm run checks` serves. Exit 1 on any FAIL.
//
//   selects   each select, opened by pointer on three links, lists exactly the options the page's list holds (what
//             parity compares with the old page), the chosen one ticked; each is named by its label
//   address   Kind, Task, Hardware and the search, each set from the page: each replaces the address (no Back step),
//             writes its key with the raw value and changes no other setting (decoded; the plan's Codex review, #11),
//             and survives a reload with the controls and totals it showed; "All" and an emptied search remove their key
//   back      (task 8) arriving from RNGD vs GPU by the Data tab, then setting Kind, Task, Hardware and the search: no
//             control adds a Back step, so one Back leaves Data for the page before, and Forward returns to the last
//             filters, drawn as they were
//   focus     focus stays on the control that changed: a select chosen by pointer and by keyboard, the search after Enter
//   typing    typing alone writes nothing; Enter writes; leaving the field (Tab) writes
//   clear     deleting the last character by keyboard waits for Enter; the field's own clear button applies at once,
//             focus staying in the field (#10); which events the clear button fires
//   draft     a draft follows an address changed under it; Back with a draft, then leaving the field, writes nothing on
//             either entry (two entries with the same search, other hardware); Back, quick Forward, then leaving writes
//             nothing either (#9)
//   download  searching then "Download CSV" (#10): a search typed and not committed, then the button pressed by pointer,
//             and by Tab and Enter: the address, the totals and the one file saved all agree, the file's bytes the old
//             page's for that search (.local/parity/data-old, scripts/data-old.mjs)
//   arrival   arriving writes nothing: every link of tests/links/data.txt, and an address holding an unknown key, kw_rngd,
//             an unknown value and a search with "/" and "%20", stay as written (#11); from RNGD vs GPU, the Data tab
//             carries kw_ keys and nothing else
//   cold      the index refused (HTTP 503, and the network failing): the old failure words, no controls, no run file
//             asked for; the index held back: the head and the loading box, no controls, then the page once it lands;
//             each in a fresh window, so nothing is in the cache (#15)
//   keyboard  Tab from the title reaches Kind, Task, Hardware, the search and "Download CSV", in order, each with a ring;
//             the bar is named "Filters"
//   order     (task 8) Tab from the title, at 1440 and at 375: Kind, Task, Hardware, the search, "Download CSV", every
//             tile in order (platforms, then models), the runs table's box where it scrolls (375), then the first three
//             rows' Details and JSON; each stop with a ring
//   narrow    at 375 px nothing is wider than the window: the default, a filtered state, no rows, an unknown value, the
//             index failed and loading; the runs table's box is no wider than the window either
//   regions   (task 8) at 375 px, in the default, a filtered state and no rows: each region (the filter card, the totals,
//             the tile panels, the Runs panel) inside the window; each control of the filter card inside the card; no
//             total's words cut; the tile panels absent with no rows
//   table     (task 6) at 1440 and 375: the table is named "Runs" on the table itself (#16); its box is a tab stop and a
//             region named "Runs" exactly while the table is wider than it; Model is each row's header (scope="row");
//             no two links in the table share a name; with no rows, the line under the head
//   tone      (task 6) the Failed cell's colour, computed: the text colour above 0, the kit's muted colour at 0 (D114);
//             the server flags muted; Points and Failed right-aligned; the panel's title, the Kind head and the first
//             Kind cell start on one edge (K52)
//   details   (task 6) "Details" by pointer opens the run's page with kw_ carried, one history entry; Back returns to
//             the same filters and rows; the same by keyboard (Enter on the focused link)
//   json      (task 6) "JSON" saves exactly one file, the run's file byte for byte as the site serves it, under the
//             run's name, and the page stays where it was; by pointer and by keyboard
//   names     (task 7) every tile's accessible name holds its name and its line; the tiles are in groups named by their
//             panels' titles; Tab goes from "Download CSV" to the first platform tile, then every tile in order, to the
//             first model tile, each with a ring
//   fetch     (task 7) in a fresh window (#15): a tile click asks for its own runs' files, each once, and nothing else; a
//             second click on it asks for none; another tile sharing runs asks only for those still missing; each
//             click saves one file, the old page's bytes for it; the largest platform tile, timed (plan question 8)
//   held      (task 7) one run file held back: the tile clicked by keyboard is busy (aria-busy, not disabled, "Preparing…",
//             focus kept) and the status line says so; clicking it again by pointer and by Enter saves nothing and asks
//             for nothing; meanwhile another tile saves its file, a filter changes the page, and a tile under the new
//             filter saves its file; once the file comes, the first tile saves the file of its click (the filters then,
//             not now, #3), the tile is free and the status line says it was saved; three files in all (#2)
//   refused   (task 7) one run file refused (HTTP 503) or never answered (the network): the toast names the run (#15),
//             nothing is saved, the tile is free again; with the refusal lifted, a click asks only for the failed file
//             and saves the right file
//   leave     (task 7) the reader leaves the page during a build: the file is still saved, the right one, and nothing
//             warns or throws (plan question 12)
//   tabs      (feedback round 1 task 10; F20, F21; the round plan's Codex review, #19, #20, #22) "Download by": one tab
//             list named "Download by", Platform, Model and Run, one selected, controlling the one panel shown and
//             labelled by it; by keyboard (the arrows, Home and End move the focus and choose, the ring on the tab; Tab
//             from the tab enters its panel, then its first control), by pointer; each choice replaces the address with
//             `by` alone (Platform removes it), survives a reload and adds no Back step; an unknown, empty or other-case
//             `by`, and every reference link, open on Platform and stay as written, through a filter change and a press on
//             Platform; Back and Forward around tab changes; with no rows each tab says so
//   sort      (feedback round 1 task 11; F22; the round plan's Codex review, #20-#23) each tile tab's Sort by by pointer
//             (every order as its rule says on the reference, ties in the default order) and by keyboard; the Run
//             tab's heads by pointer (three presses, one head marked, ties kept) and by keyboard (focus and ring kept);
//             the head row's height; old links and odd values (#22); Back and Forward; a file being built across a sort
//   sortfiles (round 1 task 11; F23, #21) every file on every reference link with all three keys set, and on five links
//             under every value of every key, byte-equal to the old page's
//
// Since round 1 task 10 the tiles and the table are on the tabs of "Download by", and the two panels not shown are in the
// document, hidden: each check that reads or presses a tile or the table opens or chooses the tab that shows it, and
// reads in that tab's panel (#19).
//
//   node scripts/data-checks.mjs                       every check, on the dev server
//   node scripts/data-checks.mjs --base <url>          against an app already served there
//   node scripts/data-checks.mjs --only draft,download only the checks named
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { readDataLinks, readDataOldManifest, oldFile, oldFileBytes } from './data-old.mjs'
import { chooseDataTab, DATA_TABS, openDataNew, readDataNew, tabShown } from './data-parity.mjs'
import { download, downloads, explorerApp, launch, printDiagnostic, printVerdict, recordSaves, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').BrowserContext} BrowserContext */

const PARTS = ['selects', 'address', 'back', 'focus', 'typing', 'clear', 'draft', 'download', 'arrival', 'cold', 'keyboard', 'order', 'narrow', 'regions', 'table', 'tone', 'details', 'json', 'names', 'fetch', 'held', 'refused', 'leave', 'race', 'tabs', 'sort', 'sortfiles']

await run(async () => {
  const args = process.argv.slice(2)
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args.splice(onlyAt, 2)[1] ?? '').split(',') : PARTS
  const unknown = parts.filter((p) => !PARTS.includes(p))
  if (unknown.length) throw new Error(`--only takes ${PARTS.join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  let failed = 0
  let ran = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    ran++
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  /** @type {string[]} */
  const errors = []
  /** A fresh window (nothing cached), downloads accepted and saved anchors recorded. */
  const fresh = async (width = 1440, height = 1000) => {
    const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true })
    await context.addInitScript(recordSaves)
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    return page
  }
  const open = async (/** @type {string} */ hash, width = 1440) => {
    const page = await fresh(width)
    await openDataNew(page, app.base, hash)
    await page.waitForTimeout(150)
    return page
  }
  const close = (/** @type {Page} */ page) => page.context().close()
  /** @param {Page} page */
  const at = (page) => page.evaluate(() => ({ hash: location.hash, length: history.length }))
  /** The address's settings, decoded. @param {string} hash */
  const settingsOf = (hash) => Object.fromEntries(new URLSearchParams(hash.split('?').slice(1).join('?')))
  /** @param {Page} page */
  const totals = (page) => page.evaluate(() => [...document.querySelectorAll('main [data-total] .ui-stat-value')].map((v) => v.textContent))
  /** What the filters show: each select's words and the search's text. @param {Page} page */
  const shown = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('main [data-control]')].map((e) => [/** @type {HTMLElement} */ (e).dataset.control, e.tagName === 'INPUT' ? /** @type {HTMLInputElement} */ (e).value : (e.textContent ?? '').trim()])))
  const search = (/** @type {Page} */ page) => page.locator('main [data-control="q"]')
  /** @param {Page} page @param {(s: Record<string, string>) => boolean} test */
  const waitSettings = (page, test) => page.waitForFunction((src) => {
    const s = Object.fromEntries(new URLSearchParams(location.hash.split('?').slice(1).join('?')))
    return new Function('s', `return (${src})(s)`)(s)
  }, test.toString(), { timeout: 5000 })
  /** A select opened by pointer and an option picked by its words. @param {Page} page @param {string} name @param {string} option */
  const choose = async (page, name, option) => {
    await page.getByRole('combobox', { name, exact: true }).click()
    await page.getByRole('option', { name: option, exact: true }).click()
  }
  const sha = (/** @type {Buffer} */ b) => createHash('sha256').update(b).digest('hex')

  try {
    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      /** @type {unknown[]} */
      const bad = []
      let opened = 0
      for (const hash of ['#data', '#data?hw=RNGD&dtask=image-text', '#data?kind=nope&hw=RTX-PRO-6000']) {
        const page = await open(hash)
        const facts = /** @type {any} */ (await readDataNew(page, app.base, hash))
        for (const c of facts.controls.filter((/** @type {any} */ x) => x.kind === 'select')) {
          const box = page.getByRole('combobox', { name: c.label, exact: true })
          await box.click()
          const list = page.getByRole('listbox', { name: c.label, exact: true })
          await list.waitFor({ state: 'visible' })
          const drawn = await list.getByRole('option').evaluateAll((os) => os.map((o) => ({ label: (o.textContent ?? '').trim(), selected: o.getAttribute('aria-selected') === 'true', visible: !!(/** @type {HTMLElement} */ (o).offsetWidth) })))
          opened++
          const want = c.options.map((/** @type {any} */ o) => o.label)
          const chosen = c.options.find((/** @type {any} */ o) => o.value === c.value)?.label
          if (JSON.stringify(drawn.map((d) => d.label)) !== JSON.stringify(want) || drawn.filter((d) => d.selected).map((d) => d.label).join() !== chosen || !drawn.every((d) => d.visible) || c.shown !== chosen) bad.push({ hash, label: c.label, drawn, want, chosen, shown: c.shown })
          await page.keyboard.press('Escape')
        }
        await close(page)
      }
      verdict('selects every select, opened, lists the options parity reads, the chosen one ticked and shown', bad.length === 0 && opened === 9, bad.length ? bad : `${opened} lists opened`)
    }

    // ---- address ------------------------------------------------------------------------------------------------
    if (parts.includes('address')) {
      const page = await open('#data?kw_rngd=5&foo=bar')
      /** @type {unknown[]} */
      const steps = []
      let ok = true
      /** One control set from the page: the address replaced, only its key changed, kept through a reload. */
      const step = async (/** @type {string} */ name, /** @type {Record<string, string | null>} */ change, /** @type {() => Promise<void>} */ act) => {
        const before = await at(page)
        await act()
        const [key, value] = /** @type {[string, string | null]} */ (Object.entries(change)[0])
        await page.waitForFunction(([k, v]) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get(/** @type {string} */ (k)) === v, [key, value], { timeout: 5000 })
        await page.waitForTimeout(200)
        const after = await at(page)
        const want = { ...settingsOf(before.hash) }
        if (value === null) delete want[key]
        else want[key] = value
        const drawn = { shown: await shown(page), totals: await totals(page) }
        await page.reload()
        await page.waitForSelector('main [data-total]')
        await page.waitForTimeout(200)
        const reloaded = { shown: await shown(page), totals: await totals(page) }
        const s = { name, hash: after.hash, added: after.length - before.length, settings: JSON.stringify(settingsOf(after.hash)) === JSON.stringify(want), reloaded: JSON.stringify(reloaded) === JSON.stringify(drawn), drawn }
        steps.push(s)
        ok = ok && s.added === 0 && s.settings && s.reloaded
      }
      await step('Kind', { kind: 'scenario' }, () => choose(page, 'Kind', 'scenario'))
      await step('Task', { dtask: 'chat' }, () => choose(page, 'Task', 'chat'))
      await step('Kind back to All', { kind: null }, () => choose(page, 'Kind', 'All'))
      await step('Hardware', { hw: 'RTX-PRO-6000' }, () => choose(page, 'Hardware', 'RTX PRO 6000'))
      await step('search', { q: 'qwen3' }, async () => {
        await search(page).fill('qwen3')
        await search(page).press('Enter')
      })
      await step('Task back to All', { dtask: null }, () => choose(page, 'Task', 'All'))
      await step('search emptied', { q: null }, async () => {
        await search(page).fill('')
        await search(page).press('Enter')
      })
      verdict('address each control replaces the address, changes only its key (decoded), survives a reload; "All" and an emptied search remove their key', ok, steps)
      const last = await at(page)
      verdict('address the unknown key and kw_rngd stayed through every change', settingsOf(last.hash).foo === 'bar' && settingsOf(last.hash).kw_rngd === '5', last.hash)
      await close(page)
    }

    // ---- back (task 8) -------------------------------------------------------------------------------------------
    if (parts.includes('back')) {
      const page = await fresh()
      await page.goto(app.base + '#summary')
      await page.waitForSelector('main h1')
      await page.waitForTimeout(300)
      await page.getByRole('tab', { name: 'Data' }).first().click().catch(async () => page.getByRole('tab', { name: 'Data' }).last().click())
      await page.waitForSelector('main [data-total]')
      await page.waitForTimeout(250)
      const start = await at(page)
      /** @type {{ name: string, hash: string, added: number }[]} */
      const steps = []
      const step = async (/** @type {string} */ name, /** @type {string} */ key, /** @type {string} */ value, /** @type {() => Promise<void>} */ act) => {
        await act()
        await page.waitForFunction(([k, v]) => new URLSearchParams(location.hash.split('?').slice(1).join('?')).get(/** @type {string} */ (k)) === v, [key, value], { timeout: 5000 })
        await page.waitForTimeout(200)
        const now = await at(page)
        steps.push({ name, hash: now.hash, added: now.length - start.length })
      }
      await step('Kind', 'kind', 'baseline', () => choose(page, 'Kind', 'baseline'))
      await step('Task', 'dtask', 'text', () => choose(page, 'Task', 'Text'))
      await step('Hardware', 'hw', 'RNGD', () => choose(page, 'Hardware', 'RNGD'))
      await step('search', 'q', 'qwen', async () => {
        await search(page).fill('qwen')
        await search(page).press('Enter')
      })
      const last = { hash: (await at(page)).hash, shown: await shown(page), totals: await totals(page) }
      await page.goBack()
      await page.waitForFunction(() => location.hash.startsWith('#summary'), null, { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(400)
      const back = (await at(page)).hash
      await page.goForward()
      await page.waitForSelector('main [data-total]')
      await page.waitForTimeout(400)
      const forward = { hash: (await at(page)).hash, shown: await shown(page), totals: await totals(page) }
      const ok = steps.length === 4 && steps.every((x) => x.added === 0) && back.startsWith('#summary') && JSON.stringify(forward) === JSON.stringify(last) && ['kind', 'dtask', 'hw', 'q'].every((k) => settingsOf(last.hash)[k])
      verdict('back no control adds a Back step: one Back from Data after Kind, Task, Hardware and the search lands on RNGD vs GPU; Forward returns to the last filters, drawn as they were', ok, { steps, back, last, forward })
      await close(page)
    }

    // ---- focus --------------------------------------------------------------------------------------------------
    if (parts.includes('focus')) {
      const page = await open('#data')
      const focused = () => page.evaluate(() => {
        const el = document.activeElement
        return el ? `${el.getAttribute('data-control') ?? el.tagName}` : null
      })
      await choose(page, 'Hardware', 'RNGD')
      await waitSettings(page, (s) => s.hw === 'RNGD')
      await page.waitForTimeout(200)
      const byPointer = await focused()
      // By keyboard: the trigger focused, its list opened with Enter, the next option, Enter.
      await page.getByRole('combobox', { name: 'Kind', exact: true }).focus()
      await page.keyboard.press('Enter')
      await page.getByRole('listbox', { name: 'Kind', exact: true }).waitFor({ state: 'visible' })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await waitSettings(page, (s) => s.kind === 'baseline')
      await page.waitForTimeout(200)
      const byKeys = await focused()
      await search(page).fill('2026.4')
      await search(page).press('Enter')
      await waitSettings(page, (s) => s.q === '2026.4')
      await page.waitForTimeout(200)
      const afterEnter = await focused()
      verdict('focus stays on the control that changed: a select by pointer and by keys, the search after Enter', byPointer === 'hw' && byKeys === 'kind' && afterEnter === 'q', { byPointer, byKeys, afterEnter, hash: (await at(page)).hash })
      await close(page)
    }

    // ---- typing -------------------------------------------------------------------------------------------------
    if (parts.includes('typing')) {
      const page = await open('#data')
      const before = await at(page)
      await search(page).click()
      await page.keyboard.type('QWEN3', { delay: 30 })
      await page.waitForTimeout(800)
      const typed = { ...(await at(page)), totals: await totals(page) }
      await page.keyboard.press('Enter')
      await waitSettings(page, (s) => s.q === 'QWEN3')
      await page.waitForTimeout(200)
      const entered = { ...(await at(page)), totals: await totals(page) }
      await page.keyboard.type('-AWQ', { delay: 30 })
      await page.waitForTimeout(400)
      const typedMore = (await at(page)).hash
      await page.keyboard.press('Tab')
      await waitSettings(page, (s) => s.q === 'QWEN3-AWQ')
      const left = await at(page)
      const ok = typed.hash === before.hash && typed.totals[0] === '212' && entered.totals[0] === '23' && entered.length === before.length && typedMore === entered.hash && left.length === before.length
      verdict('typing typing alone writes nothing; Enter writes; leaving the field writes; no Back step', ok, { before, typed, entered, typedMore, left })
      await close(page)
    }

    // ---- clear --------------------------------------------------------------------------------------------------
    if (parts.includes('clear')) {
      // By keyboard: deleting the last character waits for Enter.
      const page = await open('#data?q=QWEN3')
      await search(page).click()
      await page.keyboard.press('End')
      for (let i = 0; i < 5; i++) await page.keyboard.press('Backspace')
      await page.waitForTimeout(600)
      const deleted = { hash: (await at(page)).hash, value: await search(page).inputValue() }
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => !location.hash.includes('q='), null, { timeout: 5000 }).catch(() => null)
      const entered = (await at(page)).hash
      verdict('clear deleting the last character by keyboard writes nothing until Enter, which removes the key', deleted.hash === '#data?q=QWEN3' && deleted.value === '' && entered === '#data', { deleted, entered })
      await close(page)
      // By the field's own clear button: at once, with focus kept. The browser draws the button at the field's end.
      const p2 = await open('#data?q=QWEN3')
      await p2.evaluate(() => {
        const el = /** @type {HTMLInputElement} */ (document.querySelector('main [data-control="q"]'))
        const seen = /** @type {string[]} */ ([])
        Object.assign(window, { __events: seen })
        for (const type of ['input', 'change', 'search']) el.addEventListener(type, (e) => seen.push(`${type}${/** @type {InputEvent} */ (e).inputType ? `:${/** @type {InputEvent} */ (e).inputType}` : ''}`))
      })
      await search(p2).click()
      const box = await search(p2).boundingBox()
      const pad = await search(p2).evaluate((el) => parseFloat(getComputedStyle(el).paddingInlineEnd))
      if (!box) throw new Error('no search field')
      // The cancel button sits inside the end padding; its middle is about 7 px in from the content's end.
      await p2.mouse.click(box.x + box.width - pad - 7, box.y + box.height / 2)
      await p2.waitForFunction(() => !location.hash.includes('q='), null, { timeout: 3000 }).catch(() => null)
      const after = { hash: (await at(p2)).hash, value: await search(p2).inputValue(), focus: await p2.evaluate(() => document.activeElement?.getAttribute('data-control') ?? null), events: await p2.evaluate(() => /** @type {any} */ (window).__events) }
      verdict("clear the field's own clear button removes the key at once, focus kept in the field", after.hash === '#data' && after.value === '' && after.focus === 'q', after)
      await close(p2)
    }

    // ---- draft --------------------------------------------------------------------------------------------------
    if (parts.includes('draft')) {
      // A draft follows an address changed under it.
      const page = await open('#data?q=qwen')
      await search(page).click()
      await page.keyboard.press('End')
      await page.keyboard.type('zzz')
      await page.evaluate(() => (location.hash = '#data?q=2026.4'))
      await page.waitForFunction(() => /** @type {HTMLInputElement} */ (document.querySelector('main [data-control="q"]')).value === '2026.4', null, { timeout: 3000 }).catch(() => null)
      const followed = await search(page).inputValue()
      await page.keyboard.press('Tab')
      await page.waitForTimeout(300)
      const afterLeave = (await at(page)).hash
      verdict('draft a draft follows an address changed under it, and leaving then writes nothing', followed === '2026.4' && afterLeave === '#data?q=2026.4', { followed, afterLeave })
      await close(page)

      // Back with a draft (#9): two entries with the same search and other hardware.
      const A = '#data?q=qwen&hw=RNGD'
      const B = '#data?q=qwen&hw=H200'
      for (const forward of [false, true]) {
        const p = await open(A)
        await p.evaluate((b) => (location.hash = b), B)
        await p.waitForFunction((b) => location.hash === b, B)
        await p.waitForTimeout(200)
        await search(p).click()
        await p.keyboard.press('End')
        await p.keyboard.type('zzz')
        await p.goBack()
        await p.waitForFunction((a) => location.hash === a, A)
        await p.waitForTimeout(150)
        const onA = { hash: (await at(p)).hash, value: await search(p).inputValue(), focus: await p.evaluate(() => document.activeElement?.getAttribute('data-control') ?? null) }
        if (forward) {
          await p.goForward()
          await p.waitForFunction((b) => location.hash === b, B)
          await p.waitForTimeout(50)
        }
        await p.keyboard.press('Tab')
        await p.waitForTimeout(400)
        const end = { hash: (await at(p)).hash, value: await search(p).inputValue(), totals: await totals(p) }
        // The other entry, unchanged.
        if (forward) await p.goBack()
        else await p.goForward()
        await p.waitForTimeout(300)
        const other = (await at(p)).hash
        const ok = onA.hash === A && onA.value === 'qwen' && onA.focus === 'q' && end.hash === (forward ? B : A) && end.value === 'qwen' && other === (forward ? A : B)
        verdict(`draft Back${forward ? ', a quick Forward,' : ''} then leaving the field writes the draft on neither entry (same search, other hardware; #9)`, ok, { onA, end, other })
        await close(p)
      }
    }

    // ---- download -----------------------------------------------------------------------------------------------
    if (parts.includes('download')) {
      const manifest = readDataOldManifest()
      const ref = oldFile(manifest, 'q=QWEN3', 'runs', '')
      for (const how of ['pointer', 'keys']) {
        const page = await open('#data')
        await search(page).click()
        await page.keyboard.type('QWEN3', { delay: 20 })
        const { files } = await downloads(page, async () => {
          if (how === 'pointer') await page.locator('main [data-data-csv]').click()
          else {
            await page.keyboard.press('Tab')
            await page.keyboard.press('Enter')
          }
        })
        const f = /** @type {{ name: string, bytes: Buffer }} */ (files[0])
        const state = { hash: (await at(page)).hash, totals: await totals(page), name: f.name, lines: f.bytes.toString('utf8').split('\n').length - 1, same: sha(f.bytes) === ref.sha256 }
        verdict(`download a search typed, then "Download CSV" by ${how}: the address, the totals and the one file saved agree, the file the old page's for q=QWEN3 (#10)`, state.hash === '#data?q=QWEN3' && state.totals[0] === '23' && state.name === ref.name && state.same && state.lines === 24, state)
        await close(page)
      }
    }

    // ---- arrival ------------------------------------------------------------------------------------------------
    if (parts.includes('arrival')) {
      /** @type {unknown[]} */
      const moved = []
      const page = await fresh()
      const links = readDataLinks()
      // Round 1 task 10 (#22): `by` named, unknown, empty and in another case, each beside other keys.
      const extra = ['#data?q=meta-llama/&x=a%20b&kw_rngd=5&foo=bar&kind=nope', '#data?kind=&dtask=&hw=&q=&task=text', '#data?by=model&kw_rngd=5', '#data?hw=RNGD&by=run', '#data?by=foo&foo=bar', '#data?by=', '#data?by=RUN&q=qwen']
      for (const hash of [...links.map((l) => l.new), ...extra]) {
        await openDataNew(page, app.base, hash)
        await page.waitForTimeout(250)
        const now = await at(page)
        if (now.hash !== hash) moved.push({ hash, now: now.hash })
      }
      verdict(`arrival arriving writes nothing: ${links.length} links and ${extra.length} more stay as written (#11)`, moved.length === 0, moved.length ? moved : `${links.length + extra.length} addresses`)
      // A change keeps every other setting, decoded; the encoding is the codec's (#11).
      await openDataNew(page, app.base, extra[0] ?? '')
      const before = settingsOf((await at(page)).hash)
      await choose(page, 'Kind', 'baseline')
      await waitSettings(page, (s) => s.kind === 'baseline')
      const after = settingsOf((await at(page)).hash)
      verdict('arrival a change keeps every other key and its decoded value (/, %20, kw_rngd, an unknown key)', JSON.stringify(after) === JSON.stringify({ ...before, kind: 'baseline' }), { before, after })
      // From RNGD vs GPU by the tab: the kw_ keys carried, nothing else.
      await page.goto(app.base + '#summary?kw_rngd=5&metric=tps')
      await page.waitForSelector('main h1')
      await page.getByRole('tab', { name: 'Data' }).first().click().catch(async () => page.getByRole('tab', { name: 'Data' }).last().click())
      await page.waitForSelector('main [data-total]')
      await page.waitForTimeout(250)
      const tab = (await at(page)).hash
      verdict('arrival the Data tab from RNGD vs GPU carries kw_rngd and nothing else; arriving writes nothing more', tab === '#data?kw_rngd=5', tab)
      await close(page)
    }

    // ---- cold ---------------------------------------------------------------------------------------------------
    if (parts.includes('cold')) {
      for (const how of ['503', 'abort']) {
        const page = await fresh()
        /** @type {string[]} */
        const asked = []
        page.on('request', (r) => {
          const path = new URL(r.url()).pathname
          if (/^\/data\//.test(path)) asked.push(path.slice('/data/'.length))
        })
        await page.route('**/data/index.json', (route) => (how === '503' ? route.fulfill({ status: 503, body: 'down' }) : route.abort('failed')))
        await page.goto(app.base + '#data?hw=RNGD')
        await page.waitForFunction(() => /Could not load the data/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 10000 })
        await page.waitForTimeout(300)
        const s = await page.evaluate(() => ({
          title: document.querySelector('main h1')?.textContent,
          alert: document.querySelector('main [role="alert"]')?.textContent,
          controls: document.querySelectorAll('main [data-control], main [role="toolbar"], main [data-total], main [data-data-csv], main [data-data-tabs]').length,
        }))
        const words = how === '503' ? s.alert === 'Could not load the data: data/index.json: HTTP 503' : /^Could not load the data: /.test(s.alert ?? '')
        verdict(`cold the index ${how === '503' ? 'refused (HTTP 503)' : 'not reached (network failure)'}: the head, the old failure words, no controls, no run file asked for`, s.title === 'Data' && words && s.controls === 0 && JSON.stringify(asked) === JSON.stringify(['index.json']), { ...s, asked })
        await close(page)
      }
      // Held back: the head and the loading box, no controls; then the page.
      const page = await fresh()
      /** @type {string[]} */
      const asked = []
      page.on('request', (r) => {
        const path = new URL(r.url()).pathname
        if (/^\/data\//.test(path)) asked.push(path.slice('/data/'.length))
      })
      /** @type {() => void} */
      let release = () => {}
      const held = new Promise((done) => (release = () => done(undefined)))
      await page.route('**/data/index.json', async (route) => {
        await held
        await route.continue()
      })
      await page.goto(app.base + '#data')
      await page.waitForSelector('main h1')
      await page.waitForTimeout(600)
      const loading = await page.evaluate(() => ({
        title: document.querySelector('main h1')?.textContent,
        text: (document.querySelector('main')?.textContent ?? '').includes('Loading…'),
        spinner: !!document.querySelector('main [role="status"]'),
        controls: document.querySelectorAll('main [data-control], main [role="toolbar"], main [data-total], main [data-data-tabs]').length,
      }))
      release()
      await page.waitForSelector('main [data-total]', { timeout: 10000 })
      await page.waitForTimeout(500)
      const drawn = await totals(page)
      verdict('cold the index held back: the head and the loading box, no controls; then the page, the index asked for once and no run file', loading.title === 'Data' && loading.text && loading.spinner && loading.controls === 0 && drawn[0] === '212' && JSON.stringify(asked) === JSON.stringify(['index.json']), { loading, drawn, asked })
      await close(page)
    }

    // ---- keyboard -----------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) {
      const page = await open('#data')
      await page.evaluate(() => {
        const h = /** @type {HTMLElement} */ (document.querySelector('main h1'))
        h.tabIndex = -1
        h.focus()
      })
      /** @type {{ what: string, ring: boolean }[]} */
      const stops = []
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(150)
        stops.push(
          await page.evaluate(() => {
            const el = /** @type {HTMLElement} */ (document.activeElement)
            const c = getComputedStyle(el)
            const ring = (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)')
            const name = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.getAttribute('aria-label') || el.textContent?.trim() || ''
            return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.trim(), ring }
          }),
        )
      }
      const want = ['combobox Kind', 'combobox Task', 'combobox Hardware', 'input Model or version', 'button Download CSV']
      const named = {
        toolbar: await page.getByRole('toolbar', { name: 'Filters', exact: true }).count(),
        search: await page.getByRole('searchbox', { name: 'Model or version', exact: true }).count(),
        selects: await Promise.all(['Kind', 'Task', 'Hardware'].map((n) => page.getByRole('combobox', { name: n, exact: true }).count())),
        button: await page.getByRole('button', { name: 'Download CSV', exact: true }).count(),
      }
      const ok = JSON.stringify(stops.map((s) => s.what)) === JSON.stringify(want) && stops.every((s) => s.ring) && named.toolbar === 1 && named.search === 1 && named.selects.join() === '1,1,1' && named.button === 1
      verdict('keyboard Tab reaches Kind, Task, Hardware, the search and "Download CSV", in order, each with a ring; each control and the bar named', ok, { stops, named })
      await close(page)
    }

    // ---- narrow -------------------------------------------------------------------------------------------------
    if (parts.includes('narrow')) {
      /** @type {{ state: string, tab?: string, width: number, table?: number, tiles?: { right: number, cut: (string | null)[] } }[]} */
      const seen = []
      // Each state on each tab (round 1 task 10): the table is measured where it is shown (the Run tab), the tiles on theirs.
      for (const [state, hash] of [['default', '#data'], ['filtered', '#data?hw=RNGD&dtask=image-text'], ['no rows', '#data?q=zzz'], ['unknown value', '#data?kind=nope'], ['long search', '#data?q=google%2Fgemma-4-31B-it-FP8-block%202026.4.0']]) {
        for (const tab of DATA_TABS) {
          const page = await open(tab === 'platform' ? hash : `${hash}${hash.includes('?') ? '&' : '?'}by=${tab}`, 375)
          seen.push({
            state,
            tab,
            width: await page.evaluate(() => document.documentElement.scrollWidth),
            table: await page.evaluate(() => Math.round(document.querySelector('main table[data-data-runs]')?.parentElement?.getBoundingClientRect().right ?? 0)),
            // Task 7: the tiles' right edge, and any tile whose words overflow it.
            tiles: await page.evaluate(() => {
              const ts = [...document.querySelectorAll('main [data-tile]')].filter((t) => t.checkVisibility())
              return { right: Math.round(Math.max(0, ...ts.map((t) => t.getBoundingClientRect().right))), cut: ts.filter((t) => t.scrollWidth > t.clientWidth + 1).map((t) => t.getAttribute('data-tile')) }
            }),
          })
          await close(page)
        }
      }
      for (const how of ['failed', 'loading']) {
        const page = await fresh(375)
        await page.route('**/data/index.json', (route) => (how === 'failed' ? route.fulfill({ status: 503, body: 'down' }) : new Promise(() => {})))
        await page.goto(app.base + '#data')
        await page.waitForSelector('main h1')
        await page.waitForTimeout(500)
        seen.push({ state: how, width: await page.evaluate(() => document.documentElement.scrollWidth) })
        await close(page)
      }
      verdict('narrow at 375 px nothing is wider than the window, the runs table\'s box and the tiles included, no tile\'s words cut', seen.every((s) => s.width <= 375 && (s.table ?? 0) <= 375 && (s.tiles?.right ?? 0) <= 375 && (s.tiles?.cut.length ?? 0) === 0) && seen.filter((s) => s.table).length === 5 && seen.filter((s) => s.table).every((s) => s.tab === 'run') && seen.filter((s) => (s.tiles?.right ?? 0) > 0).length === 8, seen)
    }

    // ---- order (task 8; round 1 task 10) ---------------------------------------------------------------------------
    // Each tab at its address: Tab from the title reaches the filters, "Download CSV", the tab shown (the list's one
    // stop), its panel where the kit makes it a stop, then what the panel holds: every tile in order, or the table's box
    // where it scrolls and the first three rows' Details and JSON. Nothing of a hidden tab is reached. Since kit 0.1.3
    // (K76) a panel is a stop only when it starts with text: Platform's and Model's start with their Sort by's label, so
    // they are; Run's starts with the table, so Tab from the tab goes straight into it.
    if (parts.includes('order')) {
      for (const width of [1440, 375])
        for (const tab of DATA_TABS) {
          const page = await open(tab === 'platform' ? '#data' : `#data?by=${tab}`, width)
          const want = await page.evaluate((tab) => {
            const main = /** @type {HTMLElement} */ (document.querySelector('main'))
            const panel = /** @type {HTMLElement} */ (main.querySelector(`[data-data-tab-panel="${tab}"]`))
            const box = /** @type {HTMLElement | undefined} */ (panel.querySelector('table[data-data-runs]')?.parentElement ?? undefined)
            const links = [...panel.querySelectorAll('table[data-data-runs] tbody tr[data-run-id]')].slice(0, 3).flatMap((tr) => [...tr.querySelectorAll('a')].map((a) => `link ${a.getAttribute('aria-label')}`))
            return [
              ...[...main.querySelectorAll('[data-data-filters] [data-control]')].map((e) => `control ${/** @type {HTMLElement} */ (e).dataset.control}`),
              'button Download CSV',
              `tab ${tab}`,
              ...(tab === 'run' ? [] : [`panel ${tab}`]),
              // Round 1 task 11: a tile tab's Sort by, before its tiles; the Run tab's nine sort heads, in the table's box.
              ...(tab === 'run' ? [] : [`sort ${tab}`]),
              ...[...panel.querySelectorAll('[data-data-tiles] [data-tile]')].map((t) => `tile ${t.closest('[data-data-tiles]')?.getAttribute('data-data-tiles')} ${t.getAttribute('data-tile')}`),
              ...(box && box.tabIndex === 0 ? ['box Runs'] : []),
              ...[...panel.querySelectorAll('thead [data-sort-column]')].map((b) => `head ${b.getAttribute('data-sort-column')}`),
              ...links,
            ]
          }, tab)
          await page.evaluate(() => {
            const h = /** @type {HTMLElement} */ (document.querySelector('main h1'))
            h.tabIndex = -1
            h.focus()
          })
          /** @type {{ what: string, ring: boolean }[]} */
          const stops = []
          for (let i = 0; i < want.length; i++) {
            await page.keyboard.press('Tab')
            // The kit's ring fades in (its colour transitions); read it once it has (a read at once missed the search
            // field's ring about one run in two).
            await page.waitForTimeout(150)
            stops.push(
              await page.evaluate(() => {
                const el = /** @type {HTMLElement} */ (document.activeElement)
                const c = getComputedStyle(el)
                const ring = el.matches(':focus-visible') && ((c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) || (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)'))
                const what = el.closest('[data-data-sort]')
                  ? `sort ${el.closest('[data-data-sort]')?.getAttribute('data-data-sort')}`
                  : el.hasAttribute('data-sort-column')
                    ? `head ${el.getAttribute('data-sort-column')}`
                  : el.dataset.control
                  ? `control ${el.dataset.control}`
                  : el.hasAttribute('data-data-csv')
                    ? `button ${el.textContent?.trim()}`
                    : el.getAttribute('role') === 'tab'
                      ? `tab ${el.getAttribute('data-data-tab')}`
                      : el.getAttribute('role') === 'tabpanel'
                        ? `panel ${el.getAttribute('data-data-tab-panel')}`
                        : el.hasAttribute('data-tile')
                          ? `tile ${el.closest('[data-data-tiles]')?.getAttribute('data-data-tiles')} ${el.getAttribute('data-tile')}`
                          : el.querySelector(':scope > table[data-data-runs]')
                            ? `box ${el.getAttribute('aria-label')}`
                            : el.tagName === 'A'
                              ? `link ${el.getAttribute('aria-label')}`
                              : `${el.tagName.toLowerCase()} ${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30)}`
                return { what, ring }
              }),
            )
          }
          const got = stops.map((x) => x.what)
          const wrong = got.findIndex((w, i) => w !== want[i])
          const noRing = stops.filter((x) => !x.ring).map((x) => x.what)
          const tiles = want.filter((w) => w.startsWith('tile')).length
          // The filters and Download (5), the tab and the panel where it is a stop (2; the Run tab's 1, K76), then its content.
          const least = tab === 'run' ? 5 + 1 + 9 + 6 : 5 + 2 + 1 + (tab === 'platform' ? 12 : 48)
          verdict(
            `order at ${width}, the ${tab} tab: Tab from the title reaches the four filters, "Download CSV", the tab, ${tab === 'run' ? `no panel stop (K76), ${want.includes('box Runs') ? 'the table\'s box, ' : ''}the nine sort heads, the first three rows' Details and JSON` : `its panel, its Sort by, all ${tiles} tiles in order`}; each with a ring`,
            wrong < 0 && noRing.length === 0 && want.length >= least,
            wrong < 0 ? { stops: got.length, noRing } : { at: wrong, want: want[wrong], got: got[wrong], noRing },
          )
          await close(page)
        }
    }

    // ---- regions (task 8) ----------------------------------------------------------------------------------------
    if (parts.includes('regions')) {
      /** @type {unknown[]} */
      const seen = []
      let ok = true
      for (const [state, hash] of [['default', '#data'], ['filtered', '#data?hw=RNGD&dtask=image-text'], ['no rows', '#data?q=zzz']]) {
        const page = await open(hash, 375)
        const s = await page.evaluate(() => {
          const main = /** @type {HTMLElement} */ (document.querySelector('main'))
          const W = document.documentElement.clientWidth
          const edge = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return null
            const r = e.getBoundingClientRect()
            return { left: Math.round(r.left), right: Math.round(r.right) }
          }
          const card = main.querySelector('[data-data-filters]')
          const cardBox = card?.getBoundingClientRect()
          const inCard = [...(card?.querySelectorAll('[data-control], [data-data-csv]') ?? [])].filter((e) => {
            const r = e.getBoundingClientRect()
            return !cardBox || r.left < cardBox.left - 0.5 || r.right > cardBox.right + 0.5
          }).map((e) => e.getAttribute('data-control') ?? 'Download CSV')
          const cut = [...main.querySelectorAll('[data-total] .ui-stat-value, [data-total] .ui-stat-label')].filter((v) => v.scrollWidth > v.clientWidth + 1).map((v) => v.textContent)
          return {
            W,
            filters: edge(card),
            totals: edge(main.querySelector('[data-data-totals]')),
            download: edge(main.querySelector('[data-data-tabs]')?.closest('[data-slot="card"]')),
            tiles: [...main.querySelectorAll('[data-data-tiles]')].filter((g) => g.checkVisibility()).length,
            noRows: main.querySelector('[data-data-tab-panel="platform"] [data-data-no-rows]')?.checkVisibility() ?? false,
            outOfCard: inCard,
            cut,
          }
        })
        const inside = (/** @type {{ left: number, right: number } | null} */ r) => !!r && r.left >= 0 && r.right <= s.W
        const good = inside(s.filters) && inside(s.totals) && inside(s.download) && s.tiles === (state === 'no rows' ? 0 : 1) && s.noRows === (state === 'no rows') && s.outOfCard.length === 0 && s.cut.length === 0
        ok = ok && good
        seen.push({ state, ...s, good })
        await close(page)
      }
      verdict('regions at 375 px each region (filter card, totals, "Download by") inside the window, every filter inside its card, no total cut; on the Platform tab its tiles, or with no rows the line that says so', ok, seen)
    }

    // ---- table (task 6) -----------------------------------------------------------------------------------------
    if (parts.includes('table')) {
      // On the Run tab (round 1 task 10), where the table is shown.
      for (const [width, hash] of /** @type {[number, string][]} */ ([[1440, '#data?by=run'], [375, '#data?by=run'], [1440, '#data?q=zzz&by=run'], [375, '#data?hw=RNGD&dtask=image-text&by=run']])) {
        const page = await open(hash, width)
        const s = await page.evaluate(() => {
          const table = /** @type {HTMLTableElement} */ (document.querySelector('main table[data-data-runs]'))
          const box = /** @type {HTMLElement} */ (table.parentElement)
          const rows = [...table.querySelectorAll('tbody tr[data-run-id]')]
          const names = [...table.querySelectorAll('a')].map((a) => a.getAttribute('aria-label') ?? a.textContent)
          return {
            overflows: box.scrollWidth > box.clientWidth,
            tabIndex: box.tabIndex,
            role: box.getAttribute('role'),
            boxName: box.getAttribute('aria-label'),
            rows: rows.length,
            rowHeaders: rows.filter((r) => r.querySelectorAll('th[scope="row"]').length === 1 && /** @type {HTMLTableRowElement} */ (r).cells[2]?.matches('th[scope="row"]')).length,
            links: names.length,
            uniqueNames: new Set(names).size,
            noRows: table.querySelector('[data-data-no-rows]')?.textContent ?? null,
          }
        })
        const named = await page.getByRole('table', { name: 'Runs', exact: true }).count()
        const rowheaders = await page.getByRole('rowheader').count()
        const region = await page.getByRole('region', { name: 'Runs', exact: true }).count()
        const scrollOk = s.overflows ? s.tabIndex === 0 && s.role === 'region' && s.boxName === 'Runs' && region === 1 : s.tabIndex === -1 && s.role === null && s.boxName === null && region === 0
        const rowsOk = s.rows === 0 ? s.noRows === 'No run matches these filters.' && s.links === 0 : s.rowHeaders === s.rows && rowheaders === s.rows && s.links === 2 * s.rows && s.uniqueNames === s.links && s.noRows === null
        verdict(`table ${hash} at ${width}: named "Runs" (#16); its box a named tab stop only while it overflows; Model each row's header; every link named apart${s.rows === 0 ? '; the line for no rows' : ''}`, named === 1 && scrollOk && rowsOk, { ...s, named, rowheaders, region })
        await close(page)
      }
    }

    // ---- tone (task 6) ------------------------------------------------------------------------------------------
    if (parts.includes('tone')) {
      const page = await open('#data?by=run')
      const s = await page.evaluate(() => {
        const probe = (/** @type {string} */ v) => {
          const p = document.createElement('span')
          p.style.color = `var(${v})`
          document.querySelector('main')?.appendChild(p)
          const c = getComputedStyle(p).color
          p.remove()
          return c
        }
        const text = probe('--ui-color-foreground')
        const muted = probe('--ui-color-foreground-muted')
        const rows = [...document.querySelectorAll('main table[data-data-runs] tbody tr[data-run-id]')].map((r) => /** @type {HTMLTableRowElement} */ (r).cells)
        const ink = (/** @type {Element | undefined} */ c) => (c ? getComputedStyle(c).color : null)
        const align = (/** @type {Element | undefined} */ c) => (c ? getComputedStyle(c).textAlign : null)
        const above = rows.filter((c) => c[7]?.textContent !== '0')
        const zero = rows.filter((c) => c[7]?.textContent === '0')
        return {
          text, muted, above: above.length, zero: zero.length,
          aboveInks: [...new Set(above.map((c) => ink(c[7])))],
          zeroInks: [...new Set(zero.map((c) => ink(c[7])))],
          flagInks: [...new Set(rows.map((c) => ink(c[8])))],
          kindInks: [...new Set(rows.map((c) => ink(c[0])))],
          aligns: [...new Set(rows.flatMap((c) => [align(c[6]), align(c[7])]))],
          // Where the words start: the panel's title, the Kind head, the first Kind cell (K52, as Batches).
          starts: (() => {
            const table = /** @type {HTMLElement} */ (document.querySelector('main table[data-data-runs]'))
            const at = (/** @type {Element | null | undefined} */ e) => {
              if (!e) return null
              const r = document.createRange()
              r.selectNodeContents(e)
              return Math.round(r.getBoundingClientRect().left)
            }
            return [at(table.closest('.ui-card')?.querySelector('h2')), at(table.querySelector('thead th')), at(rows[0]?.[0])]
          })(),
        }
      })
      const ok = s.above > 0 && s.zero > 0 && s.text !== s.muted && s.aboveInks.join() === s.text && s.zeroInks.join() === s.muted && s.flagInks.join() === s.muted && s.kindInks.join() === s.text && s.aligns.join() === 'end' && new Set(s.starts).size === 1 && s.starts[0] !== null
      verdict('tone Failed in the text colour above 0 and muted at 0 (D114), computed; the server flags muted; Points and Failed right-aligned; the title, the Kind head and the first cell start on one edge', ok, s)
      await close(page)
    }

    // ---- details (task 6) ---------------------------------------------------------------------------------------
    if (parts.includes('details')) {
      for (const how of ['pointer', 'keys']) {
        const start = '#data?hw=RNGD&kw_rngd=5&by=run'
        const page = await open(start)
        const rowsOf = () => page.evaluate(() => [...document.querySelectorAll('main tbody tr[data-run-id]')].map((r) => /** @type {HTMLElement} */ (r).dataset.runId))
        const before = { ...(await at(page)), rows: await rowsOf(), shown: await shown(page) }
        const id = before.rows[0] ?? ''
        const link = page.locator('main tbody tr[data-run-id]').first().getByRole('link', { name: `Details, ${id}`, exact: true })
        // The link itself carries kw_ (D117), not only the router after it: a link copied or opened in a new tab keeps them.
        const linkSettings = settingsOf((await link.getAttribute('href')) ?? '')
        if (how === 'pointer') await link.click()
        else {
          await link.focus()
          await page.keyboard.press('Enter')
        }
        await page.waitForFunction(() => location.hash.startsWith('#run?'), null, { timeout: 5000 }).catch(() => null)
        await page.waitForSelector('main h1', { timeout: 10000 })
        await page.waitForTimeout(300)
        const run = { ...(await at(page)), title: await page.evaluate(() => document.querySelector('main h1')?.textContent ?? null) }
        const runSettings = settingsOf(run.hash)
        await page.goBack()
        await page.waitForFunction((h) => location.hash === h, start, { timeout: 5000 }).catch(() => null)
        await page.waitForSelector('main [data-total]', { timeout: 10000 }).catch(() => null)
        await page.waitForTimeout(300)
        const back = { ...(await at(page)), rows: await rowsOf(), shown: await shown(page) }
        const ok = linkSettings.id === id && linkSettings.kw_rngd === '5' && run.hash.startsWith('#run?') && runSettings.id === id && runSettings.kw_rngd === '5' && Object.keys(runSettings).length === 2 && run.length === before.length + 1 && back.hash === start && JSON.stringify(back.rows) === JSON.stringify(before.rows) && JSON.stringify(back.shown) === JSON.stringify(before.shown)
        verdict(`details "Details" by ${how}: the link carries kw_rngd; the run's page with kw_rngd, one history entry; Back to the same filters and rows`, ok, { link: linkSettings, before: { hash: before.hash, length: before.length, rows: before.rows.length }, run, back: { hash: back.hash, length: back.length, rows: back.rows.length, shown: back.shown } })
        await close(page)
      }
    }

    // ---- json (task 6) ------------------------------------------------------------------------------------------
    if (parts.includes('json')) {
      for (const how of ['pointer', 'keys']) {
        const page = await open('#data?q=QWEN3&by=run')
        const before = await at(page)
        const id = (await page.locator('main tbody tr[data-run-id]').nth(1).getAttribute('data-run-id')) ?? ''
        const link = page.locator('main tbody tr[data-run-id]').nth(1).getByRole('link', { name: `JSON, ${id}`, exact: true })
        const href = (await link.getAttribute('href')) ?? ''
        // Exactly one file (#2): the ledger fails on none, two, or two anchors clicked.
        const f = await download(page, async () => {
          if (how === 'pointer') await link.click()
          else {
            await link.focus()
            await page.keyboard.press('Enter')
          }
        })
        const served = await page.request.get(new URL(href, app.base).href)
        const body = await served.body()
        const after = await at(page)
        const s = { id, href, name: f.name, anchor: f.anchor, size: f.bytes.length, served: { status: served.status(), size: body.length }, same: sha(f.bytes) === sha(body), stayed: after.hash === before.hash && after.length === before.length }
        verdict(`json "JSON" by ${how}: one file, the run's file as the site serves it (${app.served}), named for the run; the page stays`, served.ok() && s.same && s.size > 0 && s.name === `${id}.json` && s.anchor === '' && s.stayed && href === `data/runs/${encodeURIComponent(id)}.json`, s)
        await close(page)
      }
    }

    // ---- task 7: the download tiles ------------------------------------------------------------------------------
    /** The index as the site serves it, read outside the page (so the page's own requests are not touched). */
    const index = /** @type {{ runs: { id: string, model: string, hw: string, backend: string, ver: string }[] }} */ (await (await fetch(new URL('data/index.json', app.base))).json())
    /** A tile's runs under no filter or under hw=RNGD, in index order. @param {'platform' | 'model'} kind @param {string} key @param {string} [hw] */
    const runsOf = (kind, key, hw) => index.runs.filter((r) => (!hw || r.hw === hw) && (kind === 'model' ? r.model === key : `${r.hw}|${r.backend}|${r.ver}` === key)).map((r) => r.id)
    /** Every run file the page asks for, by id, in order. @param {Page} page */
    const runsAsked = (page) => {
      /** @type {string[]} */
      const ids = []
      page.on('request', (r) => {
        const m = /\/data\/runs\/([^/]+)\.json$/.exec(new URL(r.url()).pathname)
        if (m) ids.push(decodeURIComponent(m[1] ?? ''))
      })
      return ids
    }
    const runPath = (/** @type {string} */ id) => `**/data/runs/${encodeURIComponent(id)}.json`
    /** @param {Page} page @param {'platform' | 'model'} kind @param {string} key */
    const tile = (page, kind, key) => page.locator(`main [data-data-tiles="${kind}"] [data-tile="${key}"]`)
    /** What a tile shows and says. @param {Page} page @param {'platform' | 'model'} kind @param {string} key */
    const tileState = (page, kind, key) =>
      tile(page, kind, key).evaluate((b) => ({
        busy: b.getAttribute('aria-busy'),
        ariaDisabled: b.getAttribute('aria-disabled'),
        disabled: b.hasAttribute('disabled'),
        line: b.querySelector('[data-slot="item-description"]')?.textContent ?? null,
        focused: document.activeElement === b,
      }))
    const statusText = (/** @type {Page} */ page) => page.evaluate(() => document.querySelector('main [role="status"][data-data-status]')?.textContent ?? null)
    const toastsOf = (/** @type {Page} */ page) =>
      page.evaluate(() => [...document.querySelectorAll('[data-slot="toast"]')].map((t) => ({ title: t.querySelector('[data-slot="toast-title"]')?.textContent ?? null, variant: t.getAttribute('data-variant'), live: t.closest('[aria-live]')?.getAttribute('aria-live') ?? null })))
    /** Every file the page saves, in order, read once each is whole. @param {Page} page */
    const saves = (page) => {
      /** @type {Promise<{ name: string, bytes: Buffer }>[]} */
      const got = []
      page.on('download', (d) => void got.push(d.path().then((p) => ({ name: d.suggestedFilename(), bytes: readFileSync(/** @type {string} */ (p)) }))))
      return { count: () => got.length, all: () => Promise.all(got) }
    }
    /** The old page's file for an identity on a link, its bytes. @param {string} link @param {'platform' | 'model'} kind @param {string} key */
    const refBytes = (link, kind, key) => oldFileBytes(oldFile(readDataOldManifest(), link, kind, key))
    /** Waits until a held request has been asked for. @param {string[]} asked @param {string} id */
    const askedFor = async (/** @type {Page} */ page, asked, id) => {
      const until = Date.now() + 10000
      while (!asked.includes(id) && Date.now() < until) await page.waitForTimeout(20)
      return asked.includes(id)
    }
    /** A route that holds one run file until released. @param {Page} page @param {string} id */
    const holdRun = async (page, id) => {
      /** @type {() => void} */
      let release = () => {}
      const held = new Promise((done) => (release = () => done(undefined)))
      await page.route(runPath(id), async (route) => {
        await held
        await route.continue()
      })
      return release
    }

    // ---- names (task 7; round 1 task 10) ----------------------------------------------------------------------------
    if (parts.includes('names')) {
      const page = await open('#data')
      /** @type {unknown[]} */
      const bad = []
      let named = 0
      for (const [kind, title] of /** @type {const} */ ([['platform', 'Download by platform'], ['model', 'Download by model']])) {
        // Each group is read on its own tab, shown (#19): a hidden one is not in the accessibility tree.
        await chooseDataTab(page, kind)
        const group = page.getByRole('group', { name: title, exact: true })
        const snap = await group.ariaSnapshot()
        const names = [...snap.matchAll(/- button "((?:[^"\\]|\\.)*)"/g)].map((m) => (m[1] ?? '').replace(/\\(.)/g, '$1'))
        const drawn = await page.locator(`main [data-data-tab-panel="${kind}"] [data-data-tiles="${kind}"] [data-tile]`).evaluateAll((bs) => bs.map((b) => ({ name: b.querySelector('[data-slot="item-title"]')?.textContent ?? '', line: b.querySelector('[data-slot="item-description"]')?.textContent ?? '' })))
        if (names.length !== drawn.length || names.length === 0) bad.push({ kind, names: names.length, drawn: drawn.length })
        for (const [i, d] of drawn.entries()) {
          named++
          const n = names[i] ?? ''
          if (!(n.includes(d.name) && n.includes(d.line))) bad.push({ kind, name: n, want: d })
        }
      }
      verdict('names every tile\'s accessible name holds its name and its line, in groups named by their panels\' titles', bad.length === 0 && named === 60, bad.length ? bad.slice(0, 5) : `${named} tiles named`)
      await close(page)
      // Keyboard: from "Download CSV", Tab reaches the Platform tab, its panel, then every platform tile in order, each
      // with a ring; on the Model tab (ArrowRight on the tab), Tab reaches its panel, then the model tiles in order.
      const kb = await open('#data')
      const stop = () =>
        kb.evaluate(() => {
          const a = /** @type {HTMLElement} */ (document.activeElement)
          const what = a.closest('[data-data-sort]') ? `sort:${a.closest('[data-data-sort]')?.getAttribute('data-data-sort')}` : a.getAttribute('role') === 'tab' ? `tab:${a.getAttribute('data-data-tab')}` : a.getAttribute('role') === 'tabpanel' ? `panel:${a.getAttribute('data-data-tab-panel')}` : `${a.closest('[data-data-tiles]')?.getAttribute('data-data-tiles') ?? null}:${a.getAttribute('data-tile')}`
          return { what, ring: a.matches(':focus-visible') && getComputedStyle(a).boxShadow !== 'none' }
        })
      await kb.locator('main [data-data-csv]').focus()
      /** @type {{ what: string, ring: boolean }[]} */
      const stops = []
      for (let i = 0; i < 15; i++) {
        await kb.keyboard.press('Tab')
        await kb.waitForTimeout(120)
        stops.push(await stop())
      }
      const platforms = await kb.locator('main [data-data-tab-panel="platform"] [data-tile]').evaluateAll((bs) => bs.map((b) => `platform:${b.getAttribute('data-tile')}`))
      // Back to the tab, and on to Model by the arrow key.
      await kb.locator('main [role="tab"][data-data-tab="platform"]').focus()
      await kb.keyboard.press('ArrowRight')
      await kb.waitForFunction(() => document.querySelector('main [data-data-tab-panel="model"]')?.checkVisibility() === true, null, { timeout: 5000 })
      /** @type {{ what: string, ring: boolean }[]} */
      const onModel = [await stop()]
      for (let i = 0; i < 5; i++) {
        await kb.keyboard.press('Tab')
        await kb.waitForTimeout(120)
        onModel.push(await stop())
      }
      const models = await kb.locator('main [data-data-tab-panel="model"] [data-tile]').evaluateAll((bs) => bs.slice(0, 3).map((b) => `model:${b.getAttribute('data-tile')}`))
      const want = ['tab:platform', 'panel:platform', 'sort:platform', ...platforms]
      const wantModel = ['tab:model', 'panel:model', 'sort:model', ...models]
      verdict('names Tab from "Download CSV" reaches the Platform tab, its panel, its Sort by and the 12 platform tiles in order; on the Model tab, its panel, its Sort by and the model tiles in order; each with a ring',
        JSON.stringify(stops.map((x) => x.what)) === JSON.stringify(want) && platforms.length === 12 && JSON.stringify(onModel.map((x) => x.what)) === JSON.stringify(wantModel) && [...stops, ...onModel].every((x) => x.ring),
        { platform: stops.map((x) => `${x.what}${x.ring ? '' : ' (no ring)'}`), model: onModel.map((x) => `${x.what}${x.ring ? '' : ' (no ring)'}`) })
      await close(kb)
    }

    // ---- fetch (task 7) -----------------------------------------------------------------------------------------
    if (parts.includes('fetch')) {
      const page = await fresh()
      const asked = runsAsked(page)
      await openDataNew(page, app.base, '#data')
      await page.waitForTimeout(300)
      // Round 1 task 10: the model tiles are on their tab; choosing it asks for nothing.
      await chooseDataTab(page, 'model')
      await page.waitForTimeout(200)
      const atOpen = [...asked]
      const model = runsOf('model', 'bge-m3')
      const f1 = await download(page, () => tile(page, 'model', 'bge-m3').click())
      const first = [...asked]
      const f2 = await download(page, () => tile(page, 'model', 'bge-m3').click())
      const second = asked.slice(first.length)
      // A platform tile holding one of bge-m3's runs: only its other runs are asked for.
      const shared = index.runs.find((r) => r.id === model[0])
      const platKey = `${shared?.hw}|${shared?.backend}|${shared?.ver}`
      const plat = runsOf('platform', platKey)
      await chooseDataTab(page, 'platform')
      const f3 = await download(page, () => tile(page, 'platform', platKey).click())
      const third = asked.slice(first.length + second.length)
      const want = refBytes('default', 'model', 'bge-m3')
      const s = { atOpen, first, second, third: third.length, platform: { key: platKey, runs: plat.length, shared: plat.filter((id) => model.includes(id)).length }, f1: f1.name, f2: f2.name, f3: f3.name }
      const sorted = (/** @type {string[]} */ x) => JSON.stringify([...x].sort())
      verdict('fetch a tile asks for its own runs\' files once each and nothing more; again, none; a tile sharing runs asks only for the rest; each click one file, the old page\'s bytes',
        atOpen.length === 0 && sorted(first) === sorted(model) && second.length === 0 && sorted(third) === sorted(plat.filter((id) => !model.includes(id))) && s.platform.shared > 0 &&
          f1.bytes.equals(want) && f2.bytes.equals(want) && f3.bytes.equals(refBytes('default', 'platform', platKey)) && f1.name === 'furiosa-perf_bge-m3.csv', s)
      await close(page)
      // Plan question 8: the largest platform tile, cold (nothing of it cached), from the site served (dev or static).
      const big = await fresh()
      const bigAsked = runsAsked(big)
      await openDataNew(big, app.base, '#data')
      const bigKey = 'RNGD|furiosa-llm|2026.4.0'
      /** @type {string | null} */
      let busySeen = null
      const t0 = Date.now()
      // Whether the tile was ever busy, seen by an observer set before the click (the build may end before a read).
      await tile(big, 'platform', bigKey).evaluate((b) => {
        const w = /** @type {any} */ (window)
        w.__busySeen = null
        new MutationObserver(() => (w.__busySeen ??= b.getAttribute('aria-busy') === 'true' ? b.querySelector('[data-slot="item-description"]')?.textContent ?? '' : null)).observe(b, { attributes: true, subtree: true, childList: true, characterData: true })
      })
      const fb = await download(big, () => tile(big, 'platform', bigKey).click())
      busySeen = await big.evaluate(() => /** @type {any} */ (window).__busySeen)
      const ms = Date.now() - t0
      // The time it took is what the check saw, not its name: a name holds no measured value (tooling task 1b, where the
      // whole-name verdict list found this one differing between two runs, 419 ms and 451 ms).
      verdict(`fetch the largest platform tile, cold (${app.served}): ${runsOf('platform', bigKey).length} run files, busy seen with the line "Preparing…"`, busySeen === 'Preparing…' && fb.bytes.equals(refBytes('default', 'platform', bigKey)) && sorted(bigAsked) === sorted(runsOf('platform', bigKey)), { asked: bigAsked.length, ms, busySeen, size: fb.bytes.length })
      await close(big)
    }

    // ---- held (task 7) ------------------------------------------------------------------------------------------
    if (parts.includes('held')) {
      const page = await fresh()
      const asked = runsAsked(page)
      const saved = saves(page)
      const runs = runsOf('model', 'bge-m3')
      const heldId = /** @type {string} */ (runs[1])
      const release = await holdRun(page, heldId)
      await openDataNew(page, app.base, '#data')
      await page.waitForTimeout(150)
      await chooseDataTab(page, 'model')
      // By keyboard: focus the tile, Enter.
      await tile(page, 'model', 'bge-m3').focus()
      await page.keyboard.press('Enter')
      const reached = await askedFor(page, asked, heldId)
      await page.waitForTimeout(200)
      const busy = await tileState(page, 'model', 'bge-m3')
      const status = await statusText(page)
      const statusRole = await page.getByRole('status').filter({ hasText: 'Preparing the CSV of bge-m3…' }).count()
      const inTile = await page.evaluate(() => !!document.querySelector('main [data-tile] [data-data-status]'))
      // Again, by pointer and by Enter: nothing asked for, nothing saved. (The pointer's click is forced: Playwright
      // waits for a control marked aria-disabled, where a reader's pointer does not.)
      const askedBefore = asked.length
      await tile(page, 'model', 'bge-m3').click({ force: true })
      await tile(page, 'model', 'bge-m3').focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(500)
      const again = { asked: asked.length - askedBefore, saved: saved.count() }
      verdict('held the tile clicked by keyboard is busy (aria-busy, aria-disabled, not disabled), reads "Preparing…", keeps focus; the status line, outside the tiles, says so (#17); clicked again, by pointer and by Enter, it asks for and saves nothing (#2)',
        reached && busy.busy === 'true' && busy.ariaDisabled === 'true' && !busy.disabled && busy.line === 'Preparing…' && busy.focused && status === 'Preparing the CSV of bge-m3…' && statusRole === 1 && !inTile && again.asked === 0 && again.saved === 0,
        { reached, busy, status, statusRole, inTile, again })
      // Meanwhile the rest of the page works: another tile saves its file; a filter changes the page; a tile under it saves.
      const other = await download(page, () => tile(page, 'model', 'gpt-oss-120b').click())
      const totalsBefore = await totals(page)
      await choose(page, 'Hardware', 'RNGD')
      await page.waitForFunction(() => location.hash.includes('hw=RNGD'))
      await page.waitForTimeout(200)
      const totalsAfter = await totals(page)
      const stillBusy = await tileState(page, 'model', 'bge-m3')
      const underKey = /** @type {string} */ (await page.locator('main [data-data-tiles="model"] [data-tile]').evaluateAll((bs) => bs.map((b) => b.getAttribute('data-tile')).find((k) => k !== 'bge-m3' && k !== 'gpt-oss-120b')))
      const under = await download(page, () => tile(page, 'model', underKey).click())
      verdict('held meanwhile another tile saves its file, the Hardware filter changes the page, and a tile under it saves the file of the new filters; the held tile stays busy',
        other.bytes.equals(refBytes('default', 'model', 'gpt-oss-120b')) && totalsBefore[0] === '212' && totalsAfter[0] !== '212' && stillBusy.busy === 'true' && under.bytes.equals(refBytes('hw=RNGD', 'model', underKey)),
        { other: other.name, totalsBefore, totalsAfter, stillBusy, under: under.name })
      // Round 1 task 10 (F20): the tab changes while the file is held (to Run, then Platform): nothing stops the build.
      await chooseDataTab(page, 'run')
      await page.waitForTimeout(200)
      const onRun = { status: await statusText(page), busy: (await tileState(page, 'model', 'bge-m3')).busy, saved: saved.count() }
      const toPlatform = tabShown(await chooseDataTab(page, 'platform'), 'platform')
      // The file comes: the file of the click (no filter), not of the filters now (hw=RNGD), with the Platform tab shown.
      const late = await download(page, async () => release())
      await page.waitForTimeout(200)
      const shownAtSave = (await page.evaluate(() => [...document.querySelectorAll('main [data-data-tab-panel]')].filter((p) => p.checkVisibility()).map((p) => p.getAttribute('data-data-tab-panel')))).join()
      // (The status line then says the last event, the other tile's file saved; the held tile is still busy.)
      verdict('held a tab change while the file is held (to Run, then Platform) stops nothing: the tile still busy, nothing saved early; the file is saved with the Platform tab shown',
        onRun.busy === 'true' && onRun.saved === 2 && toPlatform.controls && shownAtSave === 'platform' && late.name === 'furiosa-perf_bge-m3.csv',
        { onRun, toPlatform, shownAtSave, late: late.name })
      await chooseDataTab(page, 'model')
      const free = await tileState(page, 'model', 'bge-m3')
      const all = await saved.all()
      const clickFile = refBytes('default', 'model', 'bge-m3')
      const nowFile = refBytes('hw=RNGD', 'model', 'bge-m3')
      verdict('held once its file comes, the tile saves the file of its click (the filters then, #3) and is free; the status line says it was saved; three files in all, each once (#2)',
        late.name === 'furiosa-perf_bge-m3.csv' && late.bytes.equals(clickFile) && !late.bytes.equals(nowFile) && free.busy === null && free.ariaDisabled === null && free.line === '1 run · 56 points · CSV' && (await statusText(page)) === 'Saved furiosa-perf_bge-m3.csv.' && all.length === 3 && all.map((f) => f.name).join() === [other.name, under.name, 'furiosa-perf_bge-m3.csv'].join(),
        { late: { name: late.name, lines: late.bytes.toString('utf8').split('\n').length - 1 }, free, status: await statusText(page), files: all.map((f) => f.name) })
      await close(page)
    }

    // ---- refused (task 7) ---------------------------------------------------------------------------------------
    if (parts.includes('refused')) {
      for (const how of ['503', 'abort']) {
        const page = await fresh()
        const asked = runsAsked(page)
        const saved = saves(page)
        const runs = runsOf('model', 'bge-m3')
        const bad = /** @type {string} */ (runs[1])
        await page.route(runPath(bad), (route) => (how === '503' ? route.fulfill({ status: 503, body: 'down' }) : route.abort('failed')))
        await openDataNew(page, app.base, '#data?by=model')
        await page.waitForTimeout(150)
        const line = await tileState(page, 'model', 'bge-m3')
        await tile(page, 'model', 'bge-m3').click()
        await page.waitForFunction(() => document.querySelectorAll('[data-slot="toast"]').length > 0, null, { timeout: 10000 })
        await page.waitForTimeout(800)
        const toasts = await toastsOf(page)
        const after = await tileState(page, 'model', 'bge-m3')
        const words = how === '503' ? toasts[0]?.title === `Could not build the CSV: ${bad}: HTTP 503` : (toasts[0]?.title ?? '').startsWith(`Could not build the CSV: ${bad}: `)
        verdict(`refused a run file ${how === '503' ? 'refused (HTTP 503)' : 'never answered (the network)'}: one toast, an error, naming the run (#15); nothing saved; the tile free again, its line back`,
          toasts.length === 1 && words && toasts[0]?.variant === 'error' && toasts[0]?.live === 'assertive' && saved.count() === 0 && after.busy === null && after.line === line.line && (await statusText(page)) === '',
          { toasts, saved: saved.count(), after, asked })
        // The refusal lifted: a click asks only for the file that failed, and saves the right file.
        await page.unroute(runPath(bad))
        const from = asked.length
        const f = await download(page, () => tile(page, 'model', 'bge-m3').click())
        const retried = asked.slice(from)
        verdict(`refused (${how}) then lifted: a click asks only for the failed file and saves the old page's file`, JSON.stringify(retried) === JSON.stringify([bad]) && f.bytes.equals(refBytes('default', 'model', 'bge-m3')) && saved.count() === 1, { retried, name: f.name, size: f.bytes.length })
        await close(page)
      }
    }

    // ---- leave (task 7; plan question 12) -----------------------------------------------------------------------
    if (parts.includes('leave')) {
      const page = await fresh()
      /** @type {string[]} */
      const said = []
      page.on('console', (m) => {
        if (m.type() === 'error' || m.type() === 'warning') said.push(`${m.type()}: ${m.text()}`)
      })
      const asked = runsAsked(page)
      const heldId = /** @type {string} */ (runsOf('model', 'bge-m3')[1])
      const release = await holdRun(page, heldId)
      await openDataNew(page, app.base, '#data?by=model')
      // Slice 7 task 9, Codex code review #5 and #6: the held file must have been asked for, RNGD vs GPU drawn and Data's
      // controls gone before the release, so a Data page still mounted under #summary cannot pass; and every file saved
      // in the whole scenario is counted, a late second one included.
      let saves = 0
      page.on('download', () => void saves++)
      await tile(page, 'model', 'bge-m3').click()
      const reached = await askedFor(page, asked, heldId)
      await page.evaluate(() => (location.hash = '#summary'))
      const drawn = await page.waitForSelector('main [data-summary]', { timeout: 15000 }).then(() => true, () => false)
      const left = await page.evaluate(() => ({ hash: location.hash, data: document.querySelectorAll('main [data-data-filters], main [data-data-totals], main [data-tile]').length }))
      const f = await download(page, async () => release())
      await page.waitForTimeout(1500)
      verdict('leave the reader leaves the page during a build: the file is still saved, the file of the click, once, and nothing warns or throws', reached && drawn && left.hash === '#summary' && left.data === 0 && f.bytes.equals(refBytes('default', 'model', 'bge-m3')) && saves === 1 && said.length === 0, { reached, drawn, left, name: f.name, saves, said })
      await close(page)
    }

    // ---- race (slice 7 task 9; Codex code review #7, the plan's Codex review #10) ------------------------------------
    // A search typed and not applied, then a tile pressed by pointer: the press takes focus from the field, which applies
    // the search and redraws the tiles under the pointer. Two tiles: one the search removes (bge-m3 under "QWEN3"), one
    // it keeps but moves (bge-reranker-v2-m3 under "bge", from the third model tile to the second). Whatever the click
    // then reaches, the search is applied (address and totals), no file but the pressed tile's is saved, at most once,
    // and nothing throws. Every file saved in 2 s after the press is counted.
    if (parts.includes('race')) {
      for (const [typed, key, runs] of /** @type {const} */ ([['QWEN3', 'bge-m3', '23'], ['bge', 'bge-reranker-v2-m3', '6']])) {
        const page = await open('#data?by=model')
        const got = saves(page)
        const box = await tile(page, 'model', key).boundingBox()
        await search(page).click()
        await page.keyboard.type(typed, { delay: 20 })
        if (!box) throw new Error(`race: no ${key} tile on #data`)
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.down()
        await page.mouse.up()
        await page.waitForTimeout(2000)
        const files = await got.all()
        const state = { hash: (await at(page)).hash, totals: await totals(page), files: files.map((f) => f.name) }
        const right = files.every((f) => f.name === `furiosa-perf_${key}.csv` && f.bytes.equals(refBytes('default', 'model', key)))
        verdict(`race "${typed}" typed, then the ${key} tile pressed by pointer: the search applied, and no file but that tile's, at most once`, state.hash === `#data?by=model&q=${typed}` && state.totals[0] === runs && files.length <= 1 && right, state)
        await close(page)
      }
    }

    // ---- tabs (round 1 task 10; F20, F21; the round plan's Codex review, #19, #20, #22) ---------------------------------
    if (parts.includes('tabs')) {
      /** The panel and its tabs, as assistive technology and the reader meet them. @param {Page} page */
      const state = (page) =>
        page.evaluate(() => {
          const main = /** @type {HTMLElement} */ (document.querySelector('main'))
          const lists = [...main.querySelectorAll('[data-data-tabs] [role="tablist"]')]
          const tabs = [...main.querySelectorAll('[data-data-tabs] [role="tab"]')]
          // Drawn, whatever the attributes say (a panel marked hidden but drawn is seen).
          const shown = [...main.querySelectorAll('[data-data-tab-panel]')].filter((p) => p.checkVisibility())
          const panel = shown[0]
          const a = /** @type {HTMLElement | null} */ (document.activeElement)
          const c = a ? getComputedStyle(a) : null
          return {
            hash: location.hash,
            length: history.length,
            lists: lists.map((l) => l.getAttribute('aria-label')),
            tabs: tabs.map((t) => (t.textContent ?? '').trim()),
            selected: tabs.filter((t) => t.getAttribute('aria-selected') === 'true').map((t) => t.getAttribute('data-data-tab')),
            stops: tabs.filter((t) => /** @type {HTMLElement} */ (t).tabIndex === 0).map((t) => t.getAttribute('data-data-tab')),
            shown: shown.map((p) => p.getAttribute('data-data-tab-panel')),
            // The panel shown is the one the selected tab controls, and is labelled by it.
            paired: !!panel && !(/** @type {HTMLElement} */ (panel).hidden) && tabs.some((t) => t.getAttribute('aria-selected') === 'true' && t.getAttribute('aria-controls') === panel.id && panel.getAttribute('aria-labelledby') === t.id),
            focus: a?.closest('[data-data-sort]') ? `sort ${a.closest('[data-data-sort]')?.getAttribute('data-data-sort')}` : a?.getAttribute('role') === 'tab' ? `tab ${a.getAttribute('data-data-tab')}` : a?.getAttribute('role') === 'tabpanel' ? `panel ${a.getAttribute('data-data-tab-panel')}` : a?.hasAttribute('data-tile') ? `tile ${a.getAttribute('data-tile')}` : a?.tagName === 'A' ? `link ${a.getAttribute('aria-label')}` : a ? `${a.tagName.toLowerCase()} ${a.getAttribute('aria-label') ?? ''}`.trim() : null,
            ring: !!a && !!c && a.matches(':focus-visible') && c.boxShadow !== 'none' && c.boxShadow !== '',
          }
        })
      /** One tab shown, as it should be. @param {Awaited<ReturnType<typeof state>>} x @param {string} tab */
      const one = (x, tab) => x.selected.join() === tab && x.stops.join() === tab && x.shown.join() === tab && x.paired

      // What assistive technology meets (#20): one tab list named "Download by", its three tabs, one selected.
      {
        const page = await open('#data')
        const list = await page.getByRole('tablist', { name: 'Download by', exact: true }).count()
        const tabs = await page.getByRole('tablist', { name: 'Download by', exact: true }).getByRole('tab').evaluateAll((ts) => ts.map((t) => `${(t.textContent ?? '').trim()}${t.getAttribute('aria-selected') === 'true' ? ' (selected)' : ''}`))
        const panel = await page.getByRole('tabpanel', { name: 'Platform', exact: true }).count()
        const hidden = await page.getByRole('tabpanel').count()
        const x = await state(page)
        verdict('tabs one tab list named "Download by": Platform (selected), Model, Run; one panel reached, named by its tab; the other two hidden from assistive technology (#19, #20)',
          list === 1 && JSON.stringify(tabs) === JSON.stringify(['Platform (selected)', 'Model', 'Run']) && panel === 1 && hidden === 1 && one(x, 'platform') && JSON.stringify(x.lists) === JSON.stringify(['Download by']),
          { list, tabs, panel, panels: hidden, x })
        await close(page)
      }

      // By keyboard (#20): Tab from "Download CSV" to the tab; the arrows, Home and End move the focus and choose, with the
      // ring on the tab; each choice replaces the address with `by` alone; Tab enters the panel, then its first control.
      {
        const page = await open('#data?kw_rngd=5&foo=bar')
        const start = await at(page)
        await page.locator('main [data-data-csv]').focus()
        await page.keyboard.press('Tab')
        await page.waitForTimeout(150)
        const first = await state(page)
        /** @type {{ key: string, want: string, x: Awaited<ReturnType<typeof state>>, ok: boolean }[]} */
        const steps = []
        for (const [key, want] of /** @type {const} */ ([['ArrowRight', 'model'], ['ArrowRight', 'run'], ['ArrowRight', 'platform'], ['ArrowLeft', 'run'], ['Home', 'platform'], ['End', 'run'], ['ArrowLeft', 'model']])) {
          await page.keyboard.press(key)
          await page.waitForFunction((t) => document.querySelector(`main [data-data-tab-panel="${t}"]`)?.checkVisibility() === true, want, { timeout: 5000 }).catch(() => null)
          await page.waitForTimeout(200)
          const x = await state(page)
          const settings = settingsOf(x.hash)
          const wantSettings = { kw_rngd: '5', foo: 'bar', ...(want === 'platform' ? {} : { by: want }) }
          const ok = one(x, want) && x.focus === `tab ${want}` && x.ring && x.length === start.length && JSON.stringify(Object.entries(settings).sort()) === JSON.stringify(Object.entries(wantSettings).sort())
          steps.push({ key, want, x, ok })
        }
        verdict('tabs by keyboard: Tab from "Download CSV" reaches the selected tab; the arrows (wrapping), Home and End move the focus and choose, the ring on the tab; each choice writes only `by` (Platform removes it), replacing the address',
          first.focus === 'tab platform' && first.ring && steps.every((x) => x.ok), { first: { focus: first.focus, ring: first.ring }, steps: steps.map((x) => ({ key: x.key, want: x.want, ok: x.ok, hash: x.x.hash, focus: x.x.focus, ring: x.x.ring, shown: x.x.shown, added: x.x.length - start.length })) })
        // Tab from the tab enters its panel, then its first control: on Model, its Sort by (round 1 task 11; the tiles
        // after it, held by `order`).
        await page.keyboard.press('Tab')
        await page.waitForTimeout(150)
        const inPanel = await state(page)
        await page.keyboard.press('Tab')
        await page.waitForTimeout(150)
        const firstControl = await state(page)
        verdict('tabs Tab from the chosen tab enters its panel (a stop, with a ring), then its first control', inPanel.focus === 'panel model' && inPanel.ring && firstControl.focus === 'sort model' && firstControl.ring, { inPanel: { focus: inPanel.focus, ring: inPanel.ring }, firstControl: { focus: firstControl.focus, ring: firstControl.ring } })
        await close(page)
      }

      // By pointer: a press on a tab chooses it, replacing the address; a reload keeps it; a press on the tab shown writes
      // nothing; Back leaves Data, since no tab change added a step.
      {
        const page = await fresh()
        await page.goto(app.base + '#summary')
        await page.waitForSelector('main h1')
        await page.waitForTimeout(300)
        await page.getByRole('tab', { name: 'Data' }).first().click().catch(async () => page.getByRole('tab', { name: 'Data' }).last().click())
        await page.waitForSelector('main [data-total]')
        await page.waitForTimeout(250)
        const start = await at(page)
        await chooseDataTab(page, 'run')
        await page.waitForTimeout(200)
        const onRun = await state(page)
        await page.reload()
        await page.waitForSelector('main [data-total]')
        await page.waitForTimeout(300)
        const reloaded = await state(page)
        await page.locator('main [role="tab"][data-data-tab="run"]').click()
        await page.waitForTimeout(300)
        const again = await state(page)
        await chooseDataTab(page, 'model')
        await page.waitForTimeout(200)
        const onModel = await state(page)
        await page.goBack()
        await page.waitForFunction(() => location.hash.startsWith('#summary'), null, { timeout: 5000 }).catch(() => null)
        await page.waitForTimeout(400)
        const back = (await at(page)).hash
        await page.goForward()
        await page.waitForSelector('main [data-total]')
        await page.waitForTimeout(400)
        const forward = await state(page)
        const ok =
          start.hash === '#data' && onRun.hash === '#data?by=run' && one(onRun, 'run') && onRun.length === start.length && reloaded.hash === '#data?by=run' && one(reloaded, 'run') &&
          again.hash === '#data?by=run' && again.length === start.length && onModel.hash === '#data?by=model' && onModel.length === start.length && back.startsWith('#summary') && forward.hash === '#data?by=model' && one(forward, 'model')
        verdict('tabs by pointer: a press chooses the tab and replaces the address (by=run), a reload keeps it, a press on the tab shown writes nothing; Back leaves Data in one step, Forward returns to the last tab, shown', ok,
          { start: start.hash, onRun: onRun.hash, reloaded: [reloaded.hash, reloaded.shown], again: again.hash, onModel: onModel.hash, added: onModel.length - start.length, back, forward: [forward.hash, forward.shown] })
        await close(page)
      }

      // Old links and unknown values (F21; #22): every reference link opens on Platform; `by=model` and `by=run` on their
      // tabs; an unknown, empty or other-case value on Platform; none is rewritten on arrival.
      {
        const page = await fresh()
        /** @type {unknown[]} */
        const bad = []
        const cases = [
          ...readDataLinks().map((l) => /** @type {[string, string]} */ ([l.new, 'platform'])),
          ...(/** @type {[string, string][]} */ ([['#data?by=model', 'model'], ['#data?by=run&hw=RNGD', 'run'], ['#data?by=foo&foo=bar', 'platform'], ['#data?by=', 'platform'], ['#data?by=RUN', 'platform'], ['#data?by=Model&q=qwen', 'platform'], ['#data?by=platform', 'platform'], ['#data?by=%20run', 'platform']])),
        ]
        for (const [hash, tab] of cases) {
          await openDataNew(page, app.base, hash)
          await page.waitForTimeout(200)
          const x = await state(page)
          if (!one(x, tab) || x.hash !== hash) bad.push({ hash, tab, now: x.hash, selected: x.selected, shown: x.shown })
        }
        verdict(`tabs old links keep their meaning (#22): ${cases.length - 8} reference links open on Platform; by=model and by=run on theirs; an unknown, empty or other-case \`by\` on Platform; none rewritten`, bad.length === 0, bad.length ? bad : `${cases.length} addresses`)
        await close(page)
      }

      // An unknown value stays through a filter change and a press on the tab shown (Platform), and goes only when another
      // tab is chosen (F21, D110's rule).
      {
        const page = await open('#data?by=foo&kw_rngd=5')
        await choose(page, 'Kind', 'baseline')
        await waitSettings(page, (s) => s.kind === 'baseline')
        await page.waitForTimeout(200)
        const afterFilter = await state(page)
        await page.locator('main [role="tab"][data-data-tab="platform"]').click()
        await page.waitForTimeout(300)
        const afterPlatform = await state(page)
        await chooseDataTab(page, 'model')
        await page.waitForTimeout(200)
        const afterModel = await state(page)
        await choose(page, 'Kind', 'All')
        await waitSettings(page, (s) => !('kind' in s))
        await page.waitForTimeout(200)
        const modelAfterFilter = await state(page)
        const ok =
          JSON.stringify(settingsOf(afterFilter.hash)) === JSON.stringify({ by: 'foo', kw_rngd: '5', kind: 'baseline' }) && one(afterFilter, 'platform') &&
          afterPlatform.hash === afterFilter.hash && JSON.stringify(settingsOf(afterModel.hash)) === JSON.stringify({ by: 'model', kw_rngd: '5', kind: 'baseline' }) && one(afterModel, 'model') &&
          JSON.stringify(settingsOf(modelAfterFilter.hash)) === JSON.stringify({ by: 'model', kw_rngd: '5' }) && one(modelAfterFilter, 'model')
        verdict('tabs an unknown `by` stays through a filter change and a press on Platform, and is replaced only by another tab; a filter change keeps the tab chosen', ok,
          { afterFilter: afterFilter.hash, afterPlatform: afterPlatform.hash, afterModel: afterModel.hash, modelAfterFilter: [modelAfterFilter.hash, modelAfterFilter.shown] })
        await close(page)
      }

      // With no rows, each tab says so, in its panel, shown.
      {
        const page = await open('#data?q=zzz')
        /** @type {Record<string, string | null>} */
        const said = {}
        for (const tab of DATA_TABS) {
          await chooseDataTab(page, tab)
          said[tab] = await page.evaluate((t) => {
            const line = document.querySelector(`main [data-data-tab-panel="${t}"] [data-data-no-rows]`)
            return line?.checkVisibility() ? (line.textContent ?? '').trim() : null
          }, tab)
        }
        verdict('tabs with no rows, each tab says "No run matches these filters.", seen', DATA_TABS.every((t) => said[t] === 'No run matches these filters.'), said)
        await close(page)
      }
    }

    // ---- sort (feedback round 1 task 11; F22; the round plan's Codex review, #20, #22, #23) --------------------------
    if (parts.includes('sort')) {
      /** Each tile tab's keys as drawn, Sort by's words, and every head's sort state. @param {Page} page */
      const sortState = (page) =>
        page.evaluate(() => {
          const main = /** @type {HTMLElement} */ (document.querySelector('main'))
          const keys = (/** @type {string} */ k) => [...main.querySelectorAll(`[data-data-tab-panel="${k}"] [data-tile]`)].map((b) => b.getAttribute('data-tile') ?? '')
          const trig = (/** @type {string} */ k) => (main.querySelector(`[data-data-sort="${k}"] [role="combobox"]`)?.textContent ?? '').trim()
          const heads = [...main.querySelectorAll('table[data-data-runs] thead th')]
          const a = /** @type {HTMLElement | null} */ (document.activeElement)
          return {
            hash: location.hash,
            length: history.length,
            platform: keys('platform'),
            model: keys('model'),
            shown: { platform: trig('platform'), model: trig('model') },
            rows: [...main.querySelectorAll('table[data-data-runs] tbody tr[data-run-id]')].map((tr) => /** @type {HTMLElement} */ (tr).dataset.runId),
            points: [...main.querySelectorAll('table[data-data-runs] tbody tr[data-run-id]')].map((tr) => Number(/** @type {HTMLTableRowElement} */ (tr).cells[6]?.textContent)),
            aria: heads.map((th) => th.getAttribute('aria-sort')).filter((x) => x !== null),
            marked: heads.filter((th) => th.hasAttribute('data-sort')).map((th) => `${th.querySelector('[data-sort-column]')?.getAttribute('data-sort-column')} ${th.getAttribute('data-sort')} ${th.getAttribute('aria-sort')} ${th.querySelector('[data-sort-mark]')?.getAttribute('data-sort-mark')}`),
            focus: a?.getAttribute('data-sort-column') ?? (a?.closest('[data-data-sort]') ? `sort ${a.closest('[data-data-sort]')?.getAttribute('data-data-sort')}` : a?.tagName ?? null),
            ring: !!a && a.matches(':focus-visible') && getComputedStyle(a).boxShadow !== 'none',
          }
        })
      /** The runs and points of each tile, from the index the site serves. @param {'platform' | 'model'} kind @param {string} key */
      const countOf = (kind, key) => {
        const ids = new Set(runsOf(kind, key))
        const rs = /** @type {any[]} */ (index.runs).filter((r) => ids.has(r.id))
        const dates = rs.map((r) => r.date).filter((d) => !!d).sort()
        return { runs: rs.length, points: rs.reduce((n, r) => n + r.num_points, 0), newest: dates.at(-1) ?? '' }
      }
      /** The expected order: the default order sorted largest first on the count, ties kept (a stable sort). */
      const expect = (/** @type {'platform' | 'model'} */ kind, /** @type {string[]} */ def, /** @type {'runs' | 'points' | 'newest'} */ by) =>
        [...def].sort((a, b) => {
          const x = countOf(kind, a)[by]
          const y = countOf(kind, b)[by]
          return by === 'newest' ? (x === y ? 0 : x === '' ? 1 : y === '' ? -1 : x < y ? 1 : -1) : /** @type {number} */ (y) - /** @type {number} */ (x)
        })

      // A tile tab's Sort by, by pointer: each order writes its key alone, replacing the address; the tiles follow; the
      // other tab's order and the filters stay; the default removes the key.
      {
        const page = await open('#data?kw_rngd=5&foo=bar')
        const start = await sortState(page)
        /** @type {unknown[]} */
        const bad = []
        for (const [kind, words] of /** @type {const} */ ([['platform', ['Hardware', 'Most runs', 'Most points', 'Newest run']], ['model', ['Name', 'Most runs', 'Most points', 'Newest run']]])) {
          await chooseDataTab(page, kind)
          const key = kind === 'platform' ? 'psort' : 'msort'
          for (const [i, by] of /** @type {const} */ ([[1, 'runs'], [2, 'points'], [3, 'newest'], [0, 'default']])) {
            await page.locator(`main [data-data-sort="${kind}"] [role="combobox"]`).click()
            await page.getByRole('option', { name: words[i], exact: true }).click()
            await page.waitForFunction(([k, v]) => (new URLSearchParams(location.hash.split('?')[1] ?? '').get(k) ?? 'default') === v, [key, by], { timeout: 5000 }).catch(() => null)
            await page.waitForTimeout(150)
            const x = await sortState(page)
            const s = settingsOf(x.hash)
            const want = by === 'default' ? start[kind] : expect(kind, start[kind], by)
            const wantSettings = { kw_rngd: '5', foo: 'bar', ...(kind === 'model' ? { by: 'model' } : {}), ...(by === 'default' ? {} : { [key]: by }) }
            const other = kind === 'platform' ? 'model' : 'platform'
            const ok = JSON.stringify(x[kind]) === JSON.stringify(want) && JSON.stringify(x[other]) === JSON.stringify(start[other]) && x.shown[kind] === words[i] && x.length === start.length && JSON.stringify(Object.entries(s).sort()) === JSON.stringify(Object.entries(wantSettings).sort()) && x.focus === `sort ${kind}`
            if (!ok) bad.push({ kind, by, hash: x.hash, first: x[kind].slice(0, 3), want: want.slice(0, 3), shown: x.shown[kind], focus: x.focus, added: x.length - start.length })
          }
        }
        verdict('sort Sort by on each tile tab, by pointer: Most runs, Most points, Newest run and the default each write only its key (psort or msort; the default removes it), replacing the address; the tiles in that order, ties in the default order; the other tab and the filters as they were; focus back on the select',
          bad.length === 0 && start.platform.length === 12 && start.model.length === 48, bad.length ? bad : 'every order as its rule says')
        await close(page)
      }

      // Sort by by keyboard: Space opens the list, the arrows move, Enter chooses; focus returns to the select, with its
      // ring; a reload keeps the order.
      {
        const page = await open('#data?by=model')
        await page.locator('main [data-data-sort="model"] [role="combobox"]').focus()
        await page.keyboard.press('Space')
        await page.getByRole('listbox', { name: 'Sort by', exact: true }).waitFor({ state: 'visible' })
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        await page.waitForFunction(() => location.hash.includes('msort='), null, { timeout: 5000 }).catch(() => null)
        await page.waitForTimeout(250)
        const x = await sortState(page)
        await page.reload()
        await page.waitForSelector('main [data-tile]', { state: 'attached' })
        await page.waitForTimeout(200)
        const r = await sortState(page)
        verdict('sort Sort by by keyboard (Space, the arrows, Enter) chooses Most points: msort=points, focus back on the select with its ring; a reload keeps it',
          x.hash === '#data?by=model&msort=points' && x.focus === 'sort model' && x.ring && x.shown.model === 'Most points' && r.hash === x.hash && r.shown.model === 'Most points' && JSON.stringify(r.model) === JSON.stringify(x.model),
          { hash: x.hash, focus: x.focus, ring: x.ring, shown: x.shown.model, reload: { hash: r.hash, shown: r.shown.model } })
        await close(page)
      }

      // The heads, by pointer (#20, #23): three presses on Points; exactly one head marked at a time; rows in order.
      {
        const page = await open('#data?by=run&kw_rngd=5')
        const def = await sortState(page)
        /** @type {Awaited<ReturnType<typeof sortState>>[]} */
        const steps = []
        for (let i = 0; i < 3; i++) {
          await page.locator('main [data-sort-column="points"]').click()
          await page.waitForTimeout(250)
          steps.push(await sortState(page))
        }
        const [one, two, three] = /** @type {Awaited<ReturnType<typeof sortState>>[]} */ (steps)
        const desc = (/** @type {number[]} */ p) => p.every((v, i) => i === 0 || (p[i - 1] ?? 0) >= v)
        const asc = (/** @type {number[]} */ p) => p.every((v, i) => i === 0 || (p[i - 1] ?? 0) <= v)
        // Ties keep the default order, in both directions.
        const tiesKept = (/** @type {Awaited<ReturnType<typeof sortState>>} */ x) => {
          const pts = new Map(def.rows.map((id, i) => [id, def.points[i]]))
          return [...new Set(def.points)].every((p) => JSON.stringify(x.rows.filter((id) => pts.get(id) === p)) === JSON.stringify(def.rows.filter((id) => pts.get(id) === p)))
        }
        const s = (/** @type {string} */ h) => settingsOf(h)
        const ok =
          def.aria.length === 0 && def.marked.length === 0 &&
          s(one.hash).rsort === '-points' && JSON.stringify(one.marked) === JSON.stringify(['points descending descending descending']) && one.aria.length === 1 && desc(one.points) && tiesKept(one) &&
          s(two.hash).rsort === 'points' && JSON.stringify(two.marked) === JSON.stringify(['points ascending ascending ascending']) && two.aria.length === 1 && asc(two.points) && tiesKept(two) &&
          !('rsort' in s(three.hash)) && three.aria.length === 0 && three.marked.length === 0 && JSON.stringify(three.rows) === JSON.stringify(def.rows) &&
          steps.every((x) => x.length === def.length && s(x.hash).kw_rngd === '5' && s(x.hash).by === 'run')
        verdict('sort the heads by pointer: three presses on Points give rsort=-points (largest first), points (smallest first), then no key and the old order; only the sorted head says aria-sort and shows its arrow, none at the default; ties in the default order both ways; each press replaces the address',
          ok, { def: { aria: def.aria, marked: def.marked }, steps: steps.map((x) => ({ hash: x.hash, marked: x.marked, aria: x.aria, first: x.points.slice(0, 4), added: x.length - def.length })) })
        await close(page)
      }

      // The heads by keyboard (#20): Enter and Space press; focus stays on the head's button with its ring; another head
      // starts at its first press (text A to Z).
      {
        const page = await open('#data?by=run')
        // Each column's texts, row by row, as the table shows them (tooling task 2b; the round's Codex code review #10:
        // the orders the key presses produced are checked, not only the address they wrote).
        const texts = (/** @type {string} */ column) =>
          page.evaluate((column) => {
            const heads = [...document.querySelectorAll('main table[data-data-runs] thead th')]
            const at = heads.findIndex((th) => th.querySelector(`[data-sort-column="${column}"]`))
            return [...document.querySelectorAll('main table[data-data-runs] tbody tr[data-run-id]')].map((tr) => (/** @type {HTMLTableRowElement} */ (tr).cells[at]?.textContent ?? '').trim())
          }, column)
        // English order, a blank cell last either way; Hardware by its name, then the card count as a number, then the
        // layout (the cell is "<name> ×<n>[ <layout>]").
        const text = (/** @type {string} */ a, /** @type {string} */ b) => a.localeCompare(b, 'en')
        const hardware = (/** @type {string} */ a, /** @type {string} */ b) => {
          const pa = /^(.*) ×(\d+)(?: (.*))?$/.exec(a) ?? [a, a, '0', '']
          const pb = /^(.*) ×(\d+)(?: (.*))?$/.exec(b) ?? [b, b, '0', '']
          return text(pa[1] ?? '', pb[1] ?? '') || Number(pa[2]) - Number(pb[2]) || text(pa[3] ?? '', pb[3] ?? '')
        }
        const inOrder = (/** @type {string[]} */ xs, /** @type {1 | -1} */ way, by = text) =>
          xs.length > 0 && xs.every((x, i) => i === 0 || x === '' || ((xs[i - 1] ?? '') !== '' && way * by(xs[i - 1] ?? '', x) <= 0))
        const def = await sortState(page)
        await page.locator('main [data-sort-column="model"]').focus()
        await page.keyboard.press('Enter')
        await page.waitForTimeout(250)
        const a = await sortState(page)
        const aModels = await texts('model')
        await page.keyboard.press('Space')
        await page.waitForTimeout(250)
        const b = await sortState(page)
        const bModels = await texts('model')
        await page.keyboard.press('Tab')
        await page.keyboard.press('Enter')
        await page.waitForTimeout(250)
        const c = await sortState(page)
        const cHardware = await texts('hardware')
        const pressed = { modelAZ: inOrder(aModels, 1), modelZA: inOrder(bModels, -1), hardwareAZ: inOrder(cHardware, 1, hardware), rows: [aModels.length, bModels.length, cHardware.length] }
        const pressedOk = pressed.modelAZ && pressed.modelZA && pressed.hardwareAZ && pressed.rows.every((n) => n === def.rows.length)
        const models = await page.evaluate(() => [...document.querySelectorAll('main table[data-data-runs] tbody tr[data-run-id]')].map((tr) => /** @type {HTMLTableRowElement} */ (tr).cells[2]?.textContent ?? ''))
        await page.evaluate(() => location.hash = '#data?by=run&rsort=model')
        await page.waitForTimeout(250)
        const az = await page.evaluate(() => [...document.querySelectorAll('main table[data-data-runs] tbody tr[data-run-id]')].map((tr) => /** @type {HTMLTableRowElement} */ (tr).cells[2]?.textContent ?? ''))
        const sortedAZ = [...az].every((m, i) => i === 0 || (az[i - 1] ?? '').localeCompare(m, 'en') <= 0)
        verdict('sort the heads by keyboard: Enter on Model sorts A to Z (rsort=model), Space reverses (-model), focus and its ring stay on the button; Tab to Hardware and Enter starts it at A to Z; the rows by the model id shown',
          settingsOf(a.hash).rsort === 'model' && a.focus === 'model' && a.ring && settingsOf(b.hash).rsort === '-model' && b.focus === 'model' && b.ring && settingsOf(c.hash).rsort === 'hardware' && c.focus === 'hardware' && c.ring && c.length === def.length && pressedOk && sortedAZ && models.length === 212,
          { a: [a.hash, a.focus, a.ring], b: [b.hash, b.focus, b.ring], c: [c.hash, c.focus, c.ring], pressed, sortedAZ })
        await close(page)
      }

      // The heads add nothing to the head row's height: the same with and without a sort, and the kit's row size.
      {
        /** @type {Record<string, unknown>} */
        const seen = {}
        let ok = true
        for (const width of [1440, 375])
          for (const hash of ['#data?by=run', '#data?by=run&rsort=-points', '#data?by=run&rsort=model']) {
            const page = await open(hash, width)
            const m = await page.evaluate(() => {
              const tr = /** @type {HTMLElement} */ (document.querySelector('main table[data-data-runs] thead tr'))
              const th = /** @type {HTMLElement} */ (tr.querySelector('th'))
              // The kit's row size, resolved to pixels by a probe in the table's own context (it is written in rem).
              const probe = document.createElement('div')
              probe.style.cssText = 'position: absolute; block-size: var(--ui-table-row-size)'
              th.appendChild(probe)
              const rowSize = probe.getBoundingClientRect().height || null
              probe.remove()
              const tops = [...tr.querySelectorAll('[data-sort-column]')].map((b) => Math.round(b.getBoundingClientRect().top * 10) / 10)
              return { row: tr.getBoundingClientRect().height, th: th.getBoundingClientRect().height, rowSize, tops: [...new Set(tops)] }
            })
            seen[`${width} ${hash}`] = m
            if (m.row !== m.rowSize || m.tops.length !== 1) ok = false
            await close(page)
          }
        verdict('sort the head row keeps the kit\'s row height (36 px) with the sort buttons, sorted or not, at 1440 and 375; every head\'s button on one line', ok, seen)
      }

      // Old links and other values (#22): every reference link opens on the defaults (Sort by reads Hardware and Name, no
      // head marked); unknown values open on the defaults and stay as written through a filter change and a tab change;
      // the default chosen writes nothing; a known value is replaced by the next choice.
      {
        /** @type {unknown[]} */
        const bad = []
        const page = await fresh()
        for (const link of readDataLinks()) {
          await openDataNew(page, app.base, link.new)
          await page.waitForTimeout(80)
          const x = await sortState(page)
          if (x.hash !== link.new || x.shown.platform !== 'Hardware' || x.shown.model !== 'Name' || x.aria.length || x.marked.length) bad.push({ link: link.name, hash: x.hash, shown: x.shown, marked: x.marked })
        }
        for (const odd of ['#data?psort=&msort=&rsort=', '#data?psort=Runs&msort=NAME&rsort=Points', '#data?psort=hardware&msort=name&rsort=-flags', '#data?psort=%20runs&rsort=--points&foo=psort', '#data?rsort=points%20&msort=newest%20']) {
          await openDataNew(page, app.base, odd)
          await page.waitForTimeout(80)
          const x = await sortState(page)
          if (x.hash !== odd || x.shown.platform !== 'Hardware' || x.shown.model !== 'Name' || x.aria.length || x.marked.length) bad.push({ odd, hash: x.hash, shown: x.shown, marked: x.marked })
        }
        await close(page)
        verdict('sort old links keep their meaning (#22): the 37 reference links and five addresses with empty, other-case, default-named or unknown psort, msort and rsort open on Hardware and Name with no head sorted, not rewritten',
          bad.length === 0, bad.length ? bad : '42 addresses')
        // Through a filter change and a tab change, unknown values stay; the default chosen writes nothing; another
        // choice and a head press replace them.
        const p2 = await open('#data?psort=Runs&rsort=flags&kw_rngd=5')
        await choose(p2, 'Kind', 'baseline')
        await waitSettings(p2, (s) => s.kind === 'baseline')
        await chooseDataTab(p2, 'run')
        await p2.waitForTimeout(150)
        const kept = settingsOf((await at(p2)).hash)
        await chooseDataTab(p2, 'platform')
        await p2.locator('main [data-data-sort="platform"] [role="combobox"]').click()
        await p2.getByRole('option', { name: 'Hardware', exact: true }).click()
        await p2.waitForTimeout(250)
        const afterDefault = settingsOf((await at(p2)).hash)
        await chooseDataTab(p2, 'run')
        await p2.locator('main [data-sort-column="failed"]').click()
        await p2.waitForTimeout(250)
        const afterHead = settingsOf((await at(p2)).hash)
        verdict('sort unknown values stay through a filter change and a tab change, and through the default chosen; a head press replaces rsort with its first press',
          JSON.stringify(kept) === JSON.stringify({ psort: 'Runs', rsort: 'flags', kw_rngd: '5', kind: 'baseline', by: 'run' }) &&
            JSON.stringify(afterDefault) === JSON.stringify({ psort: 'Runs', rsort: 'flags', kw_rngd: '5', kind: 'baseline' }) &&
            JSON.stringify(afterHead) === JSON.stringify({ psort: 'Runs', rsort: '-failed', kw_rngd: '5', kind: 'baseline', by: 'run' }),
          { kept, afterDefault, afterHead })
        await close(p2)
      }

      // Back and Forward: from RNGD vs GPU by the bar's Data tab, a sort choice and two head presses add no step; Back
      // leaves Data; Forward returns with the orders drawn.
      {
        const page = await fresh()
        await page.goto(app.base + '#summary')
        await page.waitForSelector('main h1')
        await page.getByRole('tab', { name: 'Data' }).first().click().catch(async () => page.getByRole('tab', { name: 'Data' }).last().click())
        await page.waitForSelector('main [data-tile]', { state: 'attached' })
        const start = await sortState(page)
        await page.locator('main [data-data-sort="platform"] [role="combobox"]').click()
        await page.getByRole('option', { name: 'Most points', exact: true }).click()
        await chooseDataTab(page, 'run')
        await page.locator('main [data-sort-column="measured"]').click()
        await page.waitForTimeout(250)
        const sorted = await sortState(page)
        await page.goBack()
        await page.waitForFunction(() => location.hash.startsWith('#summary'), null, { timeout: 5000 }).catch(() => null)
        const back = (await at(page)).hash
        await page.goForward()
        await page.waitForSelector('main [data-tile]', { state: 'attached' })
        await page.waitForTimeout(300)
        const fwd = await sortState(page)
        verdict('sort Back and Forward: Sort by and a head press add no Back step; one Back leaves Data; Forward returns to the orders chosen, drawn',
          sorted.length === start.length && back.startsWith('#summary') && fwd.hash === sorted.hash && JSON.stringify(fwd.rows) === JSON.stringify(sorted.rows) && JSON.stringify(fwd.platform) === JSON.stringify(sorted.platform) && fwd.marked.join() === 'measured descending descending descending' && settingsOf(fwd.hash).psort === 'points',
          { sorted: sorted.hash, added: sorted.length - start.length, back, fwd: fwd.hash, marked: fwd.marked })
        await close(page)
      }

      // A file being built when the order changes (#21): the build keeps going and saves the old page's bytes.
      {
        const page = await fresh()
        const runs = runsOf('model', 'bge-m3')
        const release = await holdRun(page, /** @type {string} */ (runs[1]))
        await openDataNew(page, app.base, '#data?by=model')
        await page.waitForTimeout(150)
        await tile(page, 'model', 'bge-m3').click()
        await page.waitForTimeout(300)
        await page.locator('main [data-data-sort="model"] [role="combobox"]').click()
        await page.getByRole('option', { name: 'Most runs', exact: true }).click()
        await chooseDataTab(page, 'run')
        await page.locator('main [data-sort-column="points"]').click()
        await page.waitForTimeout(200)
        const busy = (await tileState(page, 'model', 'bge-m3')).busy
        const late = await download(page, async () => release())
        verdict('sort a tile\'s file being built when the tile order and the table order change: still busy, then saved once, the old page\'s bytes',
          busy === 'true' && late.name === 'furiosa-perf_bge-m3.csv' && late.bytes.equals(refBytes('default', 'model', 'bge-m3')), { busy, name: late.name, hash: (await at(page)).hash })
        await close(page)
      }
    }

    // ---- sortfiles (feedback round 1 task 11; F23; the round plan's Codex review, #21) ------------------------------
    // No order reaches a file. On every reference link, with every key set to an order other than the default (the
    // values turn round from link to link so each is used), "Download CSV" and every tile on both tabs are pressed and
    // each file is compared byte for byte with the old page's, by kind and raw key (at the fallback for an unknown value,
    // D110). On five links, every value of every key: the runs CSV and the first platform and model tiles drawn.
    if (parts.includes('sortfiles')) {
      const manifest = readDataOldManifest()
      const all = readDataLinks()
      const refOf = (/** @type {{ name: string }} */ link) => {
        if (!link.name.endsWith('(same address)')) return link.name
        const stem = link.name.replace(' (same address)', '')
        return /** @type {{ name: string }} */ (all.find((l) => l.name !== link.name && l.name.startsWith(`${stem}, against `))).name
      }
      const TILE = ['runs', 'points', 'newest']
      const RUN = ['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', 'variant'].flatMap((c) => [c, `-${c}`])
      const withSort = (/** @type {string} */ hash, /** @type {Record<string, string>} */ s) => `${hash}${hash.includes('?') ? '&' : '?'}${new URLSearchParams(s).toString()}`
      /** @type {unknown[]} */
      const bad = []
      let files = 0
      const page = await fresh()
      for (const [i, link] of all.entries()) {
        const ref = refOf(link)
        const hash = withSort(link.new, { psort: /** @type {string} */ (TILE[i % 3]), msort: /** @type {string} */ (TILE[(i + 1) % 3]), rsort: /** @type {string} */ (RUN[i % RUN.length]) })
        await openDataNew(page, app.base, hash)
        const runsCsv = await download(page, () => page.locator('main [data-data-csv]').click(), { settle: 150 })
        const want = oldFile(manifest, ref, 'runs', '')
        files++
        if (sha(runsCsv.bytes) !== want.sha256 || runsCsv.name !== want.name) bad.push({ link: link.name, hash, kind: 'runs' })
        for (const kind of /** @type {const} */ (['platform', 'model'])) {
          await chooseDataTab(page, kind)
          const keys = await page.locator(`main [data-data-tab-panel="${kind}"] [data-tile]`).evaluateAll((bs) => bs.map((b) => /** @type {string} */ (b.getAttribute('data-tile'))))
          const offered = manifest.links.find((l) => l.name === ref)?.files.filter((f) => f.kind === kind).map((f) => f.key) ?? []
          if (JSON.stringify([...keys].sort()) !== JSON.stringify([...offered].sort())) bad.push({ link: link.name, kind, keys: keys.length, offered: offered.length })
          for (const key of keys) {
            const f = await download(page, () => tile(page, kind, key).click(), { settle: 150 })
            const w = oldFile(manifest, ref, kind, key)
            files++
            if (sha(f.bytes) !== w.sha256 || f.name !== w.name) bad.push({ link: link.name, hash, kind, key })
          }
        }
        // Back to Platform for the next link's "Download CSV" (the filter card is on every tab; this only resets).
      }
      verdict('sortfiles every file on every reference link, with psort, msort and rsort set: the runs CSV and every tile\'s file byte-equal to the old page\'s, by kind and raw key (F23, #21)',
        bad.length === 0 && files > 37, bad.length ? bad.slice(0, 8) : `${files} files on ${all.length} links`)
      // Five links, every value of every key.
      const five = ['default', 'hw=RNGD', 'q=QWEN3', 'all four filters', 'an unknown value beside a known one (same address)']
      /** @type {unknown[]} */
      const bad5 = []
      let n5 = 0
      // The files expected, from the old page's own list per link (tooling task 2b; the round's Codex code review #12: a
      // tile missing was skipped, and 240 of 360 passed): the runs CSV under every value, and a first tile of each kind
      // the old page offers on that link. Each one missing is a failure, and the count must be exactly this.
      let want5 = 0
      for (const name of five) {
        const link = /** @type {{ name: string, new: string }} */ (all.find((l) => l.name === name))
        const ref = refOf(link)
        const values = [...TILE.map((v) => ({ psort: v })), ...TILE.map((v) => ({ msort: v })), ...RUN.map((v) => ({ rsort: v }))]
        const kinds = /** @type {const} */ (['platform', 'model']).filter((kind) => (manifest.links.find((l) => l.name === ref)?.files ?? []).some((f) => f.kind === kind))
        want5 += values.length * (1 + kinds.length)
        for (const v of values) {
          const hash = withSort(link.new, v)
          await openDataNew(page, app.base, hash)
          const r = await download(page, () => page.locator('main [data-data-csv]').click(), { settle: 150 })
          n5++
          if (sha(r.bytes) !== oldFile(manifest, ref, 'runs', '').sha256) bad5.push({ name, v, kind: 'runs' })
          for (const kind of kinds) {
            await chooseDataTab(page, kind)
            // Read at once, as the pass over every link does: a tile not drawn is not waited for.
            const first = (await page.locator(`main [data-data-tab-panel="${kind}"] [data-tile]`).evaluateAll((bs) => bs.map((b) => b.getAttribute('data-tile'))))[0] ?? null
            if (!first) {
              bad5.push({ name, v, kind, missing: 'no tile drawn where the old page offers files' })
              continue
            }
            const f = await download(page, () => tile(page, kind, first).click(), { settle: 150 })
            n5++
            if (sha(f.bytes) !== oldFile(manifest, ref, kind, first).sha256) bad5.push({ name, v, kind, key: first })
          }
        }
      }
      verdict('sortfiles on five links, under every value of psort, msort and rsort (24): the runs CSV and the first platform and model tile drawn, each byte-equal to the old page\'s',
        bad5.length === 0 && n5 === want5 && want5 >= 5 * 24 * 2, bad5.length ? bad5.slice(0, 8) : `${n5} of ${want5} files`)
      await close(page)
    }
  } catch (e) {
    verdict('the checks ran to their end', false, e instanceof Error ? e.message : String(e))
  }
  if (errors.length) verdict('no page threw', false, errors)
  // A run that ran nothing is the runner's failure, not a check's (tooling task 2, Codex #4 of 1b): a diagnostic.
  if (ran === 0) {
    failed++
    printDiagnostic('at least one check ran', 'none ran')
  }
  console.log(failed ? `\nFAIL: ${failed} of ${ran} checks` : `\nALL PASS: ${ran} checks`)
  return failed ? 1 : 0
})
