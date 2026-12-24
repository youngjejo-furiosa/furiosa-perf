/// <reference lib="dom" />
// Explorer's layout and its control groups in the browser (slice 2, plan tasks 5 and 6; task 10 folds it into
// `npm run checks`). The app runs on the Vite dev server (port 5181, strictPort), started and stopped by this
// script, with its data from the reference site (.local/site-old). The live portal plays no part. Exit 1 on any FAIL.
//
//   address   Task, Model, Shape and SLO each survive a reload; Model and Shape add a history entry and Back undoes
//             each; Task and SLO replace the address
//   sticky    with a tall test block put in the main column (a fixture makes it scroll far: Codex 23), the wheel over
//             the main area scrolls the main area's region, the control column stays where it is under the bar (from task
//             11a, at the bottom of the title's strip, F30 A), and the
//             document does not scroll (the app layout, feedback round 1 F1-F2; was: the column sticks)
//   scrolls   in a short window the column scrolls by itself, inside the window, and its region is then a named tab stop
//   keyboard  Tab reaches every control of the column, in order, each with a visible ring, then the chart bar's
//             (chart controls placement, option A, 14 Dec: Metric, X axis, Y scale, Rack chart, Server power, Export; layout plan, task 1);
//             the Task chips move with the arrows and Space picks; the model list is used with typing, the arrows and
//             Enter; Compare's view switch is one stop, and all four arrows choose the view they move to, wrapping,
//             each a history entry, Tab then leaving it (B2 task 5; Codex #2)
//   narrow    at 375 px nothing is wider than the window; every group open (feedback round 1, F11), and with Server power's
//             popover open on the chart bar; the Task row stays inside its card's border (B2 task 4; how far it runs into the padding is printed)
//   whole     at 1440 px every chip, field and title of the column shows whole: no box that clips (the scroll area)
//             cuts any of it
//   taskrow   the Task row (four chips that do not wrap, K8) at the column's side padding: no chip cut by any box
//             that clips, and the column's scroll area does not scroll sideways; prints how far the row runs past
//             the other controls' right edge (designer, 12 Dec: 16 px sides if it fits). Under overlay and under
//             classic scroll bars, each measured to be in effect, at 1440×900 and 1440×2000 (slice 5 task 2); the box
//             the row sits in is as wide under classic as under overlay (Codex #19); classic scroll bars are forced
//             by harness.mjs's launch, and where they still cannot be, the classic lines print SKIP (B2 task 3)
//   fold      nothing folds in the column (feedback round 1, F11; designer, 15 Dec): every group is a level-2 title and
//             its controls, no button and no caret. The groups are two, Model and scenario and Compare: server power is
//             on the chart bar (layout plan, task 1), its fields there each followed by "kW" and in the accessibility
//             tree while its popover is open
//   cards     the column in layout B2 (L5, L7; B2 task 4): a card per group, the kit's default Card at
//             --ui-color-surface-muted, 32 px apart, padded 24 px (overlay scroll bars), each title 16 px with its first
//             field 16 px under it, the fields 24 px apart (Compare's count rows too, ControlStack); the area has no
//             fill or border, and its padding is the region's frame (feedback round 1, F2)
//   switch    Compare's view switch (L8; B2 task 5): it and each of its rows at the same place in all three views, one
//             line each, the settings 24 px under it at the same place; pressing the chosen row again writes nothing
//             (Codex #3); arrows out of Pick runs… and back in, one history entry each, walked by Back and Forward;
//             Chrome reads it as a radio group named "View" (the arrows themselves: keyboard)
//   runlist   Pick runs… (L9): hardware folds 24 px apart, rows 8 px, the list's own parts 24 px
// Task 6 (Compare, Chart and server power; Chart is the chart bar since 14 Dec, server power is on it too):
//   views     from a fresh #explorer one click on "Across releases" selects it, writes `view` with a history entry,
//             draws every release of the default model at its count (the chart's lines and the Batches columns, each
//             in the order the old address ticks them, newest first: slice 3 task 5), survives a reload, and Back
//             returns to "vs RTX PRO 6000"; a count picked in the RNGD row changes the releases drawn, and Back
//             undoes it
//   shortcuts a shortcut sets both count rows (Best per side to resolveCompare's counts), adds a history entry, and
//             Back undoes it; clicking the active shortcut changes nothing and it stays on (decision 8, Codex 17)
//   hand      a count picked by hand writes counts=hand with both counts, leaves neither shortcut pressed, survives a
//             reload, and Back undoes it
//   picks     (layout plan, task 1) picking what is already shown is a pick: the shape shown, picked, stays over a change
//             of model; the device count shown, pressed, is written with both counts, with no Back step and nothing on
//             the page moving, a second press writes nothing, and it stays over a change of model
//             (under Best per side it writes nothing where that would draw another run, and no line under the rows
//             appears or goes with a press, with one count in the address or a count swapped)
//   disabled  a count chip the side lacks cannot be chosen by pointer or keyboard (the arrows skip it), and Chrome's
//             accessibility tree gives its row the reason as its description
//   power     a server power typed here replaces the address with kw_<family>, shows in its field, and is in
//             the next page's address (the RNGD vs GPU tab); emptied, the key goes and the default shows
//   rack      rack power shows 15 kW by default, an override above zero, else 15 (equal to the old page's figure on
//             every rack link), a working field in Server power's popover while the rack chart is on (Codex 11, D62)
//   counts    for every link of tests/links/explorer.txt, the Compare group shows resolveCompare's shortcut, rows,
//             available chips, pressed counts and notes (compare.ts, loaded through this script's Vite server)
//
//   node scripts/explorer-layout.mjs                every check
//   node scripts/explorer-layout.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-layout.mjs --shots dir    also the pictures (1440 page, column at 2x, 375 page)
//   node scripts/explorer-layout.mjs --only sticky  only the checks named, comma-separated
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { linkLines, readLinks } from './explorer-old.mjs'
import { partsAsked } from './gate-lib.mjs'
import { checksSummary, explorerApp, fullShot, launch, openPower, PORTAL, printVerdict, readBasis, run, SITE_OLD } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

await run(async () => {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const parts = partsAsked(args, ['address', 'sticky', 'scrolls', 'keyboard', 'narrow', 'whole', 'taskrow', 'fold', 'cards', 'switch', 'runlist', 'views', 'shortcuts', 'hand', 'picks', 'disabled', 'power', 'rack', 'releasesbest', 'swap', 'counts'])
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  // A check that could not run here: never a pass. `npm run checks` lists every SKIP at its end (B2 task 3).
  /** @type {(name: string, reason: string) => void} */
  const skip = (name, reason) => {
    const line = `SKIP  ${name}: ${reason}`
    skipped.push({ script: 'explorer-layout', line })
    printVerdict('SKIP', name, reason)
  }
  /** @type {{ script: string, line: string }[]} */
  const skipped = []

  // The dev server on 5181, or with --base the assembled site `npm run checks` serves (harness.mjs explorerApp).
  const app = await explorerApp(args)
  const dev = { ssrLoadModule: app.load, close: async () => {} }
  try {
    const base = app.base
    const browser = await launch()
    /** @type {string[]} */
    const errors = []
    const open = async (/** @type {string} */ hash, width = 1440, height = 900, scale = 1) => {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(base + hash)
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(300)
      return page
    }
    /** @param {Page} page */
    const resolved = async (page) => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
    /** @param {Page} page */
    const at = (page) => page.evaluate(() => ({ hash: location.hash, length: history.length }))
    /** @param {Page} page */
    const reload = async (page) => {
      await page.reload()
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(300)
      return resolved(page)
    }
    /** @param {Page} page */
    const back_ = async (page) => {
      await page.goBack()
      await page.waitForTimeout(300)
      return page.evaluate(() => ({
        hash: location.hash,
        view: JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').view,
        checked: /** @type {HTMLElement | null} */ (document.querySelector('.compare-group-views [role="radio"][aria-checked="true"]'))?.dataset.value,
      }))
    }
    /** @param {Page} page */
    const back = async (page) => {
      await page.goBack()
      await page.waitForTimeout(300)
      return resolved(page)
    }

    // ---- address ----------------------------------------------------------------------------------------------
    if (parts.includes('address')) try {
      const page = await open('#explorer')
      const first = await at(page)

      // Task: replaces; survives a reload. Image + text is drawn (slice 4 task 9): its default pair, each run with its
      // text-only line (D69). Embedding opens its own view (slice 8 task 2): the chart card, headed by its metric.
      const chartIn = () => page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
      const drawnNow = () => page.evaluate(() => {
        const f = JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{"series":[]}')
        return { runs: f.series.filter((/** @type {any} */ x) => !x.textOnly).map((/** @type {any} */ x) => x.run), lines: f.series.filter((/** @type {any} */ x) => x.textOnly).map((/** @type {any} */ x) => x.textOnly.of) }
      })
      await page.getByRole('radio', { name: 'Image + text', exact: true }).click()
      await page.waitForFunction(() => location.hash.includes('task=image-text'))
      await chartIn()
      const task = await at(page)
      const imageDrawn = await drawnNow()
      const taskReloaded = (await reload(page)).task
      await chartIn()
      const imageReloaded = await drawnNow()
      const imageMain = (await page.locator('.side-page-main').innerText()).trim()
      verdict('Task replaces the address and survives a reload; on Image + text the default pair is drawn, each run with its text-only line',
        task.length === first.length && taskReloaded === 'image-text' && imageDrawn.runs.length === 2 && JSON.stringify(imageDrawn.lines) === JSON.stringify(imageDrawn.runs) &&
          JSON.stringify(imageReloaded) === JSON.stringify(imageDrawn) && !/is not rebuilt yet/.test(imageMain),
        { hash: task.hash, historyAdded: task.length - first.length, reloaded: taskReloaded, drawn: imageDrawn, afterReload: imageReloaded })
      await page.getByRole('radio', { name: 'Embedding', exact: true }).click()
      await page.waitForFunction(() => location.hash.includes('task=embedding'))
      await page.waitForFunction(() => !!document.querySelector('[data-pool-chart="ready"]'), null, { timeout: 15000 })
      const embedMain = await page.evaluate(() => ({
        text: document.querySelector('.side-page-main')?.textContent ?? '',
        title: document.querySelector('.side-page-main h2')?.textContent ?? '',
        task: JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').task,
      }))
      verdict('Embedding opens its own view in the main column (the chart card headed by its metric), not a "not rebuilt" line',
        embedMain.task === 'embedding' && embedMain.title === 'E2EL p50 (s)' && !/is not rebuilt yet/.test(embedMain.text), embedMain)
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      await page.waitForFunction(() => location.hash.includes('task=text'))

      // Model: a new entry; survives a reload; Back undoes it.
      const before = await resolved(page)
      const target = before.models.find((/** @type {string} */ m) => m !== before.model && m.startsWith('Qwen'))
      const beforeModel = await at(page)
      const input = page.getByRole('combobox', { name: 'Model' })
      await input.click()
      await input.fill(target.slice(0, 6))
      await page.getByRole('option', { name: target, exact: true }).click()
      await page.waitForFunction((m) => location.hash.includes(`model=${encodeURIComponent(m)}`), target)
      await page.waitForTimeout(200)
      const model = await at(page)
      const shownInField = await input.inputValue()
      // After a pick by pointer, a search typed from the keyboard and left with Tab gives way to the chosen model's
      // name again (Codex, task 11: a pointer press in the list was remembered past the pick).
      await input.focus()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('gem')
      await page.keyboard.press('Tab')
      await page.waitForTimeout(200)
      const afterSearchLeft = { field: await input.inputValue(), model: (await resolved(page)).model }
      verdict('after a pick by pointer, a search left by Tab shows the chosen model again',
        afterSearchLeft.field === target && afterSearchLeft.model === target, { picked: target, ...afterSearchLeft })
      const modelReloaded = (await reload(page)).model
      const fieldAfterReload = await page.getByRole('combobox', { name: 'Model' }).inputValue()
      const modelBack = (await back(page)).model
      const fieldAfterBack = await page.getByRole('combobox', { name: 'Model' }).inputValue()
      verdict('Model adds a history entry, survives a reload, and Back undoes it; the field shows the model',
        model.length === beforeModel.length + 1 && modelReloaded === target && shownInField === target &&
          fieldAfterReload === target && modelBack === before.model && fieldAfterBack === before.model,
        { picked: target, historyAdded: model.length - beforeModel.length, shownInField, modelReloaded, fieldAfterReload, modelBack, fieldAfterBack })
      await page.goForward()
      await page.waitForTimeout(300)

      // Shape: a new entry; survives a reload; Back undoes it.
      const s0 = await resolved(page)
      const otherShape = s0.shapes.find((/** @type {string} */ s) => s !== s0.shape)
      const beforeShape = await at(page)
      await page.getByRole('combobox', { name: 'Shape (ISL / OSL)' }).click()
      await page.getByRole('option', { name: otherShape, exact: true }).click()
      await page.waitForFunction((s) => location.hash.includes(`scen=${encodeURIComponent(s)}`), otherShape)
      await page.waitForTimeout(200)
      const shape = await at(page)
      const shapeReloaded = (await reload(page)).shape
      const shapeBack = (await back(page)).shape
      verdict('Shape adds a history entry, survives a reload, and Back undoes it',
        shape.length === beforeShape.length + 1 && shapeReloaded === otherShape && shapeBack === s0.shape,
        { picked: otherShape, historyAdded: shape.length - beforeShape.length, shapeReloaded, shapeBack, from: s0.shape })
      await page.goForward()
      await page.waitForTimeout(300)

      // SLO: replaces; survives a reload; an emptied field goes back to 20.
      const beforeSlo = await at(page)
      const slo = page.getByRole('spinbutton', { name: 'SLO (tok/s per user)' })
      await slo.fill('35')
      await slo.press('Enter')
      await page.waitForFunction(() => location.hash.includes('slo=35'))
      const sloAt = await at(page)
      const sloReloaded = (await reload(page)).slo
      const sloField = page.getByRole('spinbutton', { name: 'SLO (tok/s per user)' })
      const shownSlo = await sloField.inputValue()
      await sloField.fill('')
      await sloField.press('Enter')
      await page.waitForTimeout(300)
      const emptied = { slo: (await resolved(page)).slo, field: await sloField.inputValue(), hash: (await at(page)).hash }
      // As the old page (explorer.js:260, common.js:466): a figure above zero is kept, below 1 too; 0 or below drops
      // the key and the default 20 shows. The field does not clamp to 1 (task 11, beside the server power polish).
      /** @param {string} text */
      const sloTyped = async (text) => {
        await sloField.fill('35')
        await sloField.press('Enter')
        await page.waitForFunction(() => location.hash.includes('slo=35'))
        await sloField.fill(text)
        await sloField.press('Enter')
        await page.waitForTimeout(300)
        return { slo: (await resolved(page)).slo, field: await sloField.inputValue(), hash: (await at(page)).hash }
      }
      const sloZero = await sloTyped('0')
      const sloHalf = await sloTyped('0.5')
      verdict('SLO replaces the address and survives a reload; emptied or 0, it shows the default 20; 0.5 is kept, as on the old page',
        sloAt.length === beforeSlo.length && sloReloaded === 35 && shownSlo === '35' && emptied.slo === 20 && emptied.field === '20' && !emptied.hash.includes('slo=') &&
          sloZero.slo === 20 && sloZero.field === '20' && !sloZero.hash.includes('slo=') &&
          sloHalf.slo === 0.5 && sloHalf.field === '0.5' && sloHalf.hash.includes('slo=0.5'),
        { historyAdded: sloAt.length - beforeSlo.length, sloReloaded, shownSlo, emptied, sloZero, sloHalf })
      await page.close()
    } catch (e) {
      verdict('address', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- sticky -----------------------------------------------------------------------------------------------
    // Feedback round 1 (F1, F2): the column no longer sticks in a scrolling page; the page never scrolls, and the main
    // area is a region of its own beside it. The check keeps its name and fixture.
    if (parts.includes('sticky')) try {
      const page = await open('#explorer')
      // The test fixture: a 3000 px block at the end of the main column, so the main area can scroll far.
      await page.evaluate(() => {
        const tall = document.createElement('div')
        tall.dataset.testTall = ''
        tall.style.blockSize = '3000px'
        document.querySelector('.side-page-main')?.append(tall)
      })
      const boxes = () => page.evaluate(() => {
        const box = (/** @type {string} */ s) => document.querySelector(s)?.getBoundingClientRect()
        const bar = document.querySelector('.ui-navbar')?.getBoundingClientRect()
        const main = /** @type {HTMLElement | null} */ (document.querySelector('[data-region="main"]'))
        return { scrollY: scrollY, documentScrolls: document.documentElement.scrollHeight - innerHeight, mainScroll: main?.scrollTop, bar: bar?.bottom, strip: box('.side-page-strip')?.bottom, column: box('.side-page-column')?.top, columnBottom: box('.side-page-column')?.bottom, main: box('.side-page-main')?.top, height: innerHeight }
      })
      const top = await boxes()
      await page.mouse.move(1000, 600)
      await page.mouse.wheel(0, 1500)
      await page.waitForTimeout(400)
      const down = await boxes()
      await shot(page, 'sticky-scrolled-1440')
      verdict('the column stays under the bar while the main area scrolls by itself; the document does not scroll (with a tall test block)',
        down.scrollY === 0 && down.documentScrolls <= 0 && (down.mainScroll ?? 0) > 1000 && down.main !== undefined && top.main !== undefined && down.main < top.main - 1000 &&
          // From task 11a (F30 A) the title's strip lies between the bar and the column: the column starts at the strip's
          // bottom, under the bar.
          down.column === down.strip && (down.column ?? 0) >= (down.bar ?? 1e9) && down.column === top.column && (down.columnBottom ?? 1e9) <= down.height,
        { top, down })
      await page.close()
    } catch (e) {
      verdict('sticky', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- scrolls ----------------------------------------------------------------------------------------------
    if (parts.includes('scrolls')) try {
      const page = await open('#explorer', 1440, 420)
      const area = page.locator('[data-region="column"]')
      const facts = await area.evaluate((el) => ({
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        tabIndex: el.tabIndex,
        name: el.getAttribute('aria-label'),
        columnBottom: el.closest('.side-page-column')?.getBoundingClientRect().bottom,
        height: innerHeight,
      }))
      await area.hover()
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(300)
      const scrolled = await area.evaluate((el) => el.scrollTop)
      verdict('in a short window the column scrolls by itself, inside the window, as a named tab stop',
        facts.scrollHeight > facts.clientHeight && scrolled > 0 && facts.tabIndex === 0 && facts.name === 'Controls' &&
          (facts.columnBottom ?? 1e9) <= facts.height,
        { ...facts, scrolled })
      await shot(page, 'short-window-scrolled-1440')
      await page.close()
    } catch (e) {
      verdict('scrolls', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- keyboard ---------------------------------------------------------------------------------------------
    if (parts.includes('keyboard')) try {
      const page = await open('#explorer')
      // Start just before the column: the bar's current page tab (feedback round 1: the title is now in the main area,
      // after the column).
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first().focus()
      /** @type {{ what: string, ring: boolean, inColumn: boolean, region: boolean }[]} */
      const stops = []
      // Past the column, the chart bar's six stops on TPS per kW (and nothing else first).
      let after = 0
      for (let i = 0; i < 50; i++) {
        await page.keyboard.press('Tab')
        // The kit's rings fade in (box-shadow transitions): read each once it has.
        await page.waitForTimeout(300)
        const stop = await page.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const css = getComputedStyle(el)
          // The ring: the kit's focus shadow or an outline, on the element or (a scroll area's viewport) its root.
          const ringOf = (/** @type {Element | null} */ e) => {
            if (!e) return false
            const c = getComputedStyle(e)
            // A transparent shadow (the ring's start, or a shadow at rest) is no ring.
            return (c.boxShadow !== 'none' && c.boxShadow !== '' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) ||
              (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)')
          }
          // A field in a frame (NumberField) has its ring on the frame; a scroll area's on its root; a region's (the app
          // layout's column and main area, feedback round 1) inside its root, drawn by the root's ::after.
          const regionRing = (/** @type {Element | null} */ e) => !!e && /inset/.test(getComputedStyle(e, '::after').boxShadow)
          const ring = ringOf(el) || (el.classList.contains('ui-scroll-area-viewport') && (ringOf(el.parentElement) || regionRing(el.parentElement))) || ringOf(el.closest('.ui-input-group'))
          const byIds = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent ?? '').join(' ').trim()
          const name = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || byIds || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || ''
          return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.trim(), ring, inColumn: !!el.closest('.side-page-column'), region: el.hasAttribute('data-region'), focusVisible: el.matches(':focus-visible'), css: css.boxShadow.slice(0, 40) }
        })
        stops.push(stop)
        // The main area itself is a stop while it overflows (the app layout): not one of the bar's stops.
        if (!stop.inColumn && !stop.region && ++after === 6) break
      }
      // A list a control opened on focus (the combobox does) is closed by Tab; nothing else is expected to open.
      const inColumn = stops.filter((s) => s.inColumn)
      // Model and scenario and Compare are plain titles (no fold control, so no stop of their own). Since 14 Dec the
      // Chart group's controls are on the chart bar, the next stops after the column.
      const want = ['radio Text', 'combobox Model', 'combobox Shape (ISL / OSL)', 'spinbutton SLO (tok/s per user)',
        'radio vs RTX PRO 6000', 'radio Same count', 'radio ×4', 'radio ×2']
      const is = (/** @type {string} */ what, /** @type {string} */ w) => what === w
      const reached = want.every((w) => inColumn.some((s) => is(s.what, w)))
      const order = want.map((w) => inColumn.findIndex((s) => is(s.what, w)))
      const titleStops = inColumn.filter((s) => /^button (Model and scenario|Compare|Chart)$/.test(s.what))
      const chartStops = inColumn.filter((s) => /^combobox Metric|X axis|TPS \/ User|Chart options|Y scale|Rack chart|^radio (On|Off)$|^switch |^button Server power|^button Export|^spinbutton (RNGD|RTX PRO 6000|H100|H200|Rack power)$/.test(s.what))
      // The column ends with Compare's second count row.
      const lastIsCount = inColumn.at(-1)?.what === 'radio ×2'
      // The view switch is one stop, its chosen row (L8): Tab enters it once and leaves it.
      const viewStops = inColumn.filter((s) => /^radio (vs RTX PRO 6000|Across releases|Pick runs…)$/.test(s.what))
      verdict('Tab reaches every control of the column in order, each with a visible ring; the view switch one stop; no stop on a group title (nothing folds, F11); no chart control and no power in the column; the RTX PRO 6000 count the last stop',
        reached && order.every((n, i) => i === 0 || n > (order[i - 1] ?? -1)) && inColumn.every((s) => s.ring) && viewStops.length === 1 && titleStops.length === 0 && chartStops.length === 0 && lastIsCount,
        inColumn.map((s) => `${s.what}${s.ring ? '' : ' (NO RING)'}`).join(' | '))
      // Then the chart bar, in order, each with a ring (the chips' names are their pressed chip's words; the rack chart's
      // switch is named by its label, F27, Codex #7; Server power by its words and the figures in use).
      const barWant = ['combobox Metric', 'radio TPS / User', 'radio Linear', 'switch Rack chart', 'button Server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW', 'button Export']
      const outside = stops.filter((s) => !s.inColumn && !s.region)
      const mainStop = stops.filter((s) => !s.inColumn && s.region)
      verdict('after the column (and the main area itself, a stop with its ring while it overflows), Tab reaches the chart bar: Metric, X axis, Y scale, Rack chart, Server power, Export, in order, each with a visible ring',
        outside.map((s) => s.what.replace(/\u202F/g, ' ')).join(' | ') === barWant.join(' | ') && outside.every((s) => s.ring) && mainStop.every((s) => s.ring),
        [...mainStop, ...outside].map((s) => `${s.what}${s.ring ? '' : ' (NO RING)'}`).join(' | '))

      // The Task chips: the arrows move, Space picks.
      await page.getByRole('radio', { name: 'Text', exact: true }).focus()
      await page.keyboard.press('ArrowRight')
      const moved = await page.evaluate(() => document.activeElement?.textContent)
      await shot(page, 'focus-task-chip', '.side-page-column')
      await page.keyboard.press('Space')
      await page.waitForFunction(() => location.hash.includes('task=image-text'))
      await page.getByRole('radio', { name: 'Image + text', exact: true }).focus()
      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('Space')
      await page.waitForFunction(() => location.hash.includes('task=text'))
      verdict('the Task chips move with the arrows and Space picks', moved === 'Image + text', { moved })

      // Compare's view switch (L8; Codex #2 on the B2 plan): all four arrows choose the view they move to, wrapping,
      // as a radio group's do. After every key: focus, the one row checked, the view the page resolves, the address,
      // and one history entry per view chosen (plan question 9). Then Tab leaves the group.
      const view = page.getByRole('radiogroup', { name: 'View', exact: true })
      await view.getByRole('radio', { name: 'vs RTX PRO 6000', exact: true }).focus()
      // The kit's ring fades in (a box-shadow transition): read it once it has.
      await page.waitForTimeout(400)
      // A ring: an outline of some width in a colour that shows, or a box shadow that is not transparent.
      const ring = await page.evaluate(() => {
        const c = getComputedStyle(/** @type {Element} */ (document.activeElement))
        const outline = c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)'
        const shadow = c.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)
        return { focusVisible: document.activeElement?.matches(':focus-visible'), shows: outline || shadow, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` }
      })
      const walkStart = await at(page)
      /** @type {{ key: string, focused: string | undefined, checked: string[], view: string, hash: string, length: number }[]} */
      const walk = []
      const keys = ['ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowUp']
      for (const key of keys) {
        await page.keyboard.press(key)
        await page.waitForTimeout(250)
        walk.push(await page.evaluate((k) => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const group = document.querySelector('[role="radiogroup"][aria-label="View"]')
          return {
            key: k,
            focused: group?.contains(el) ? el.textContent ?? undefined : undefined,
            checked: [...(group?.querySelectorAll('[role="radio"][aria-checked="true"]') ?? [])].map((r) => r.textContent ?? ''),
            view: JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').view,
            hash: location.hash,
            length: history.length,
          }
        }, key))
      }
      await shot(page, 'focus-view-switch', '.side-page-column')
      const NAMES = /** @type {Record<string, string>} */ ({ vs: 'vs RTX PRO 6000', releases: 'Across releases', runs: 'Pick runs…' })
      const wantViews = ['releases', 'runs', 'vs', 'runs', 'releases', 'vs']
      const walked = walk.every((w, i) => {
        const v = wantViews[i] ?? ''
        const inHash = v === 'vs' ? !/view=/.test(w.hash) || w.hash.includes('view=vs') : w.hash.includes(`view=${v}`)
        return w.focused === NAMES[v] && w.checked.join() === NAMES[v] && w.view === v && inHash && w.length === walkStart.length + i + 1
      })
      // Tab from the switch leaves it: the next stop is outside the group (on vs: the Same count shortcut).
      await page.keyboard.press('Tab')
      const leftTo = await page.evaluate(() => {
        const el = /** @type {HTMLElement} */ (document.activeElement)
        return { inSwitch: !!el.closest('[role="radiogroup"][aria-label="View"]'), what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${el.textContent?.trim().slice(0, 30)}` }
      })
      verdict('Compare’s view switch: all four arrows choose the view they move to, wrapping, with a ring; each choice one history entry; Tab then leaves the switch',
        walked && ring.focusVisible === true && ring.shows && !leftTo.inSwitch && leftTo.what === 'radio Same count',
        { ring, leftTo, walk: walk.map((w) => `${w.key} → ${w.focused} [${w.checked.join()}] ${w.view} +${w.length - walkStart.length} ${w.hash.replace(/^.*\?/, '')}`) })

      // Server power, on the chart bar (layout plan, task 1): with the rack chart on, Enter on its button opens it, and Tab
      // goes on through the fields of the hardware drawn and then rack power (D62), each with a ring.
      await page.goto(base + '#explorer?rackview=show')
      await page.waitForSelector('[data-control="power"]')
      await page.waitForTimeout(400)
      await page.locator('[data-control="power"]').focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      /** @type {{ what: string, ring: boolean }[]} */
      const powerStops = []
      for (let i = 0; i < 8; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(60)
        const stop = await page.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const frame = el.closest('.ui-input-group') ?? el.parentElement
          const ringOf = (/** @type {Element | null} */ e) => {
            if (!e) return false
            const c = getComputedStyle(e)
            return (c.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) ||
              (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)')
          }
          const label = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.getAttribute('aria-label') || el.textContent?.trim() || ''
          return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${label}`, ring: ringOf(el) || ringOf(frame), inPower: !!el.closest('[role="dialog"]') }
        })
        if (!stop.inPower) break
        powerStops.push(stop)
      }
      const fieldsReached = ['RNGD', 'RTX PRO 6000', 'Rack power'].map((n) => powerStops.findIndex((x) => x.what === `spinbutton ${n}`))
      verdict('Server power opened by Enter: Tab reaches the server power fields of the hardware drawn and then rack power, in order, each with a ring (D62)',
        powerStops.length === 3 && fieldsReached.every((n, i) => n >= 0 && (i === 0 || n > (fieldsReached[i - 1] ?? -1))) && powerStops.every((x) => x.ring),
        powerStops.map((x) => `${x.what}${x.ring ? '' : ' (NO RING)'}`).join(' | '))

      // The model list: type, arrow, Enter; Escape and Tab leave the field showing the chosen model.
      const input = page.getByRole('combobox', { name: 'Model' })
      await input.focus()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('llama')
      await page.waitForTimeout(150)
      const offered = await page.getByRole('option').allInnerTexts()
      await shot(page, 'model-list-typed-1440')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      const chosen = (await resolved(page)).model
      await input.focus()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('qw')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Tab')
      await page.waitForTimeout(200)
      const left = await input.inputValue()
      verdict('the model list: typing filters, the arrows and Enter pick; leaving without a pick shows the chosen model again',
        offered.length > 0 && offered.every((o) => /llama/i.test(o)) && chosen === offered[1] && left === chosen,
        { offered, chosen, fieldAfterLeaving: left })
      await page.close()
    } catch (e) {
      verdict('keyboard', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- narrow -----------------------------------------------------------------------------------------------
    if (parts.includes('narrow')) try {
      const page = await open('#explorer', 375, 800)
      const facts = await page.evaluate(() => {
        const wide = [...document.querySelectorAll('body *')]
          .filter((e) => {
            const r = e.getBoundingClientRect()
            // Inside a box that scrolls sideways on purpose is not wider than the window: the page tabs' row, and the
            // kit's table box (Batches, task 9), which scrolls its table and is a named tab stop while it does. The box
            // itself is still checked.
            const scroller = e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
            return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5) && !scroller && getComputedStyle(e).visibility !== 'hidden'
          })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`)
        // Nothing folds in the column (F11): no group is a Collapsible (Pick runs…'s list folds its hardware, a list
        // inside Compare, not shown on this link).
        const states = [...document.querySelectorAll('.side-page-column .control-groups-card > [data-slot="collapsible"], .side-page-column .control-groups-card [data-slot="card-header"] [aria-expanded]')].map((e) => e.getAttribute('data-state') ?? e.getAttribute('aria-expanded'))
        const titles = [...document.querySelectorAll('.side-page-column h2')].map((h) => h.textContent?.trim().slice(0, 18))
        // The Task row against its card (B2 task 4, the plan's gate): its last chip inside the card's content box.
        const label = [...document.querySelectorAll('.side-page-column label')].find((l) => l.textContent === 'Task')
        const row = document.querySelector(`[aria-labelledby="${label?.id}"]`)
        const card = /** @type {HTMLElement | null | undefined} */ (row?.closest('[data-slot="card"]'))
        const last = [...(row?.querySelectorAll('[role="radio"]') ?? [])].at(-1)?.getBoundingClientRect()
        const cb = card?.getBoundingClientRect()
        const contentRight = card && cb ? cb.left + card.clientLeft + card.clientWidth - parseFloat(getComputedStyle(card).paddingRight) : 0
        const borderRight = cb ? cb.right - (card?.clientLeft ?? 0) : 0
        const v = /** @type {HTMLElement | null} */ (document.querySelector('.side-page-column [data-slot="scroll-area-viewport"]'))
        const task = { lastChipRight: +(last?.right ?? 0).toFixed(1), contentRight: +contentRight.toFixed(1), borderRight: +borderRight.toFixed(1), intoPadding: +((last?.right ?? 0) - contentRight).toFixed(1), gutter: v ? v.offsetWidth - v.clientWidth : null }
        return { scrollWidth: document.documentElement.scrollWidth, width: innerWidth, wide, states, titles, task }
      })
      await shot(page, 'page-375')
      // The plan's gate: the row stays inside its card's border. It may run into the card's side padding (K8: four
      // chips that do not wrap, 295 px, in a narrower card); how far is printed (contentRight).
      verdict('at 375 px nothing is wider than the window; every group open, nothing to fold (F11); the Task row inside its card\'s border',
        facts.scrollWidth <= facts.width && facts.wide.length === 0 && facts.states.length === 0 &&
          facts.titles.length === 2 && facts.task.lastChipRight > 0 && facts.task.lastChipRight <= facts.task.borderRight + 0.5, facts)
      // Server power's popover, on the chart bar: its fields and their "kW" inside the window too.
      await openPower(page)
      await page.waitForTimeout(300)
      const allWide = await page.evaluate(() => ({
        fields: [...document.querySelectorAll('[role="dialog"][aria-label="Server power"] .ui-field')].filter((f) => f.checkVisibility()).length,
        scrollWidth: document.documentElement.scrollWidth,
        wider: [...document.querySelectorAll('.side-page-column *, [role="toolbar"][aria-label="Chart controls"] *')]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5) })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${e.textContent?.trim().slice(0, 20)}"`),
      }))
      await shot(page, 'page-375-power-open')
      verdict('at 375 px, with Server power open, its fields and their "kW", nothing in the column or on the chart bar is wider than the window', allWide.fields === 2 && allWide.wider.length === 0 && allWide.scrollWidth <= 375, allWide)
      await page.close()
    } catch (e) {
      verdict('narrow', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- whole ------------------------------------------------------------------------------------------------
    if (parts.includes('whole')) try {
      const page = await open('#explorer')
      const cutNow = () => page.evaluate(() => {
        const controls = [...document.querySelectorAll('.side-page-column :is([role="radio"], input, button, label)')]
        return controls.flatMap((el) => {
          const r = el.getBoundingClientRect()
          if (r.width === 0) return []
          const clipped = []
          for (let a = el.parentElement; a; a = a.parentElement) {
            const c = getComputedStyle(a)
            if (c.overflowX === 'visible' && c.overflowY === 'visible') continue
            const b = a.getBoundingClientRect()
            if (r.left < b.left - 0.5 || r.right > b.right + 0.5) clipped.push(`${[...a.classList].join('.')} ${b.left.toFixed(1)}–${b.right.toFixed(1)}`)
          }
          return clipped.length ? [`${el.getAttribute('role') ?? el.tagName.toLowerCase()} "${el.textContent?.trim() || el.getAttribute('aria-label') || ''}" ${r.left.toFixed(1)}–${r.right.toFixed(1)} cut by ${clipped.join(', ')}`] : []
        })
      })
      // Every group is open (F11), so every control of the column is on the page.
      const cut = await cutNow()
      verdict('every control of the column shows whole at 1440 px, every group open (nothing cut by a clipping box)', cut.length === 0, cut.length ? cut : 'none cut')
      await page.close()
    } catch (e) {
      verdict('whole', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }


    // ---- taskrow ----------------------------------------------------------------------------------------------
    // The Task row's four chips do not wrap (K8). At the column's side padding: is any chip cut by a box that clips,
    // and does the column's scroll area scroll sideways? The numbers are printed for the report.
    //
    // Under both kinds of scroll bar (slice 5 task 2). The kit's scroll area keeps a scroll bar's room whether or not
    // the column overflows (scrollbar-gutter: stable). Overlay scroll bars (macOS with a trackpad) take no room; classic
    // ones (Windows; macOS with a mouse) take it beside the content, inside the column's box. Each is set up for the
    // page, and the check first measures that it took: a gutter of 0 under overlay, more under classic. Each at
    // 1440×900, where the column scrolls (its scroll bar shown), and at 1440×2000, where it does not (the room still
    // kept). A chip counts as cut when it runs past the inside of a clipping box's scroll bar, not only past its border
    // box.
    //
    // The row sits inside its box's content, padding included, under both kinds (B2 task 3: the 352 px column, L7). The
    // content keeps its width (Codex #19, B2 task 3): the padding rule gives up the classic scroll bar's room from
    // the sides, so the box the Task row sits in (its card's content box; the column's body until B2 task 4) is as
    // wide under classic scroll bars as under overlay ones, at each height. Without the rule it is the gutter
    // narrower. The sides are then reduced on purpose (half the gutter each), which the 24 px card padding gate
    // must allow for; the line prints them.
    //
    // Classic scroll bars are forced by harness.mjs's launch (on macOS through a per-process default). If the gutter
    // still measures 0, they could not be forced on this machine: both classic lines print SKIP with the reason, and
    // count as neither a pass nor a fail (B2 task 3).
    if (parts.includes('taskrow')) try {
      const classic = await launch({ classicScrollbars: true })
      /** @type {Map<number, number>} */
      const overlayContent = new Map()
      for (const [kind, maker] of /** @type {const} */ ([['overlay', browser], ['classic', classic]])) {
        for (const height of [900, 2000]) {
          const ctx = await maker.newContext({ viewport: { width: 1440, height }, isMobile: kind === 'overlay' })
          const page = await ctx.newPage()
          page.on('pageerror', (e) => errors.push(e.message))
          await page.goto(base + '#explorer')
          await page.waitForSelector('[data-resolved] .side-page')
          await page.waitForTimeout(300)
          const m = await page.evaluate(() => {
            // The scroll bar kind in effect: the room a scroll bar takes in a box that always shows one. Hidden scroll
            // bars (Playwright's default) take none, as overlay ones do, so this tells classic ones from both.
            const probe = document.createElement('div')
            probe.style.cssText = 'position:absolute;inline-size:100px;block-size:50px;overflow:scroll'
            document.body.append(probe)
            const probeGutter = probe.offsetWidth - probe.clientWidth
            probe.remove()
            const label = [...document.querySelectorAll('.side-page-column label')].find((l) => l.textContent === 'Task')
            const row = /** @type {HTMLElement} */ (document.querySelector(`[aria-labelledby="${label?.id}"]`))
            const body = /** @type {HTMLElement} */ (document.querySelector('.control-groups-body'))
            const viewport = /** @type {HTMLElement} */ (document.querySelector('.side-page-column .ui-scroll-area-viewport'))
            // The padded box the row sits in: its card (B2 task 4).
            const padded = /** @type {HTMLElement} */ (row.closest('.ui-card') ?? body)
            const bc = getComputedStyle(padded)
            const b = padded.getBoundingClientRect()
            const contentLeft = b.left + padded.clientLeft + parseFloat(bc.paddingLeft)
            const contentRight = b.left + padded.clientLeft + padded.clientWidth - parseFloat(bc.paddingRight)
            const chips = [...row.querySelectorAll('[role="radio"]')]
            // A clipping box's inside: its border box less its borders and its scroll bar.
            const inside = (/** @type {Element} */ a) => {
              const box = a.getBoundingClientRect()
              const left = box.left + a.clientLeft
              return { left, right: left + a.clientWidth }
            }
            const cut = chips.flatMap((chip) => {
              const r = chip.getBoundingClientRect()
              const by = []
              for (let a = chip.parentElement; a; a = a.parentElement) {
                const c = getComputedStyle(a)
                if (c.overflowX === 'visible' && c.overflowY === 'visible') continue
                const box = inside(a)
                if (r.left < box.left - 0.5 || r.right > box.right + 0.5) by.push(`${[...a.classList].join('.')} ${box.left.toFixed(1)}–${box.right.toFixed(1)}`)
              }
              return by.length ? [`"${chip.textContent}" ${r.left.toFixed(1)}–${r.right.toFixed(1)} cut by ${by.join(', ')}`] : []
            })
            const rowRect = row.getBoundingClientRect()
            const last = chips.at(-1)?.getBoundingClientRect()
            const model = document.querySelector('.side-page-column [role="combobox"]')?.closest('.ui-input-group, .ui-input, [data-slot="combobox"]')?.getBoundingClientRect()
            return {
              probeGutter,
              gutter: viewport.offsetWidth - viewport.clientWidth,
              columnScrolls: viewport.scrollHeight > viewport.clientHeight,
              padded: [...padded.classList].join('.'),
              sidePadding: `${bc.paddingLeft} ${bc.paddingRight}`,
              contentWidth: +(contentRight - contentLeft).toFixed(2),
              contentRight: +contentRight.toFixed(1),
              rowRight: +rowRect.right.toFixed(1),
              lastChipRight: +(last?.right ?? 0).toFixed(1),
              overhang: +((last?.right ?? 0) - contentRight).toFixed(1),
              modelFieldRight: model ? +model.right.toFixed(1) : undefined,
              viewportInsideRight: +inside(viewport).right.toFixed(1),
              viewportScrollWidth: viewport.scrollWidth,
              viewportClientWidth: viewport.clientWidth,
              chipWidths: chips.map((c) => +c.getBoundingClientRect().width.toFixed(1)),
              cut,
            }
          })
          const took = kind === 'overlay' ? m.probeGutter === 0 : m.probeGutter > 0
          const inEffect = `${kind} scroll bars are in effect at 1440×${height} (a gutter of ${m.probeGutter} px)`
          const rowName = `the Task row under ${kind} scroll bars at 1440×${height} (the column ${m.columnScrolls ? 'scrolls' : 'does not scroll'}), ${m.sidePadding} sides: no chip cut, the row inside its box's content, the column does not scroll sideways, the content as wide as under overlay scroll bars`
          if (kind === 'classic' && !took) {
            const why = `classic scroll bars could not be forced on this machine: a scroll box measures a gutter of 0 px (harness.mjs launch; ${process.platform === 'darwin' ? 'is Chrome at its usual place, or PORTAL_CHROME set to it?' : `no wrapper on ${process.platform}`})`
            skip(inEffect, why)
            skip(rowName, why)
            await ctx.close()
            continue
          }
          verdict(inEffect, took, { probeGutter: m.probeGutter })
          if (kind === 'overlay') overlayContent.set(height, m.contentWidth)
          const want = overlayContent.get(height)
          const sameWidth = want !== undefined && Math.abs(m.contentWidth - want) <= 0.5
          verdict(
            rowName,
            took && sameWidth && m.lastChipRight <= m.contentRight + 0.5 && m.cut.length === 0 && m.viewportScrollWidth <= m.viewportClientWidth && m.lastChipRight <= m.viewportInsideRight,
            { ...m, overlayContentWidth: want },
          )
          await ctx.close()
        }
      }
    } catch (e) {
      verdict('taskrow', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- fold -------------------------------------------------------------------------------------------------
    // Feedback round 1 task 3 (F11; designer, 15 Dec: "I don't understand why Power and Cost panel should be a
    // dropdown"): nothing folds in the column. Every group is a level-2 title and its controls, with no button and no
    // caret, and it stays so after the reader leaves the page and comes back. Power and cost is no longer a group (layout
    // plan, task 1): its fields are in Server power's popover on the chart bar, each figure followed by "kW".
    if (parts.includes('fold')) try {
      const page = await open('#explorer')
      const state = () => page.evaluate(() => {
        const column = document.querySelector('.side-page-column')
        // Fold controls: whatever shows and hides a part of the column in place. A control that opens a list (the
        // model, shape and Y fields) says so with aria-haspopup or is a combobox, and is not one.
        const folds = [...(column?.querySelectorAll('[aria-expanded]:not([aria-haspopup]):not([role="combobox"])') ?? [])]
          .map((b) => `${b.textContent?.trim().slice(0, 14)}=${b.getAttribute('aria-expanded')}`)
        const titles = [...(column?.querySelectorAll('h2') ?? [])].map((h) => ({ title: h.textContent, button: !!h.querySelector('button'), caret: !!h.querySelector('svg') }))
        const card = document.querySelector('[role="dialog"][aria-label="Server power"]')
        const rows = [...(card?.querySelectorAll('.ui-field') ?? [])].map((f) => {
          const input = f.querySelector('input')
          const b = input?.getBoundingClientRect()
          return { label: f.querySelector('label')?.textContent, unit: f.querySelector('.server-power-unit')?.textContent, shown: !!b && b.height > 0 && !!input?.checkVisibility() && !f.closest('[inert]') }
        })
        return { folds, titles, rows, collapsibles: card?.querySelectorAll('[data-slot^="collapsible"]').length ?? -1 }
      })
      // Chrome's accessibility tree, with Server power open: its dialog by name, every field in the tree.
      const tree = async () => {
        const cdp = await page.context().newCDPSession(page)
        const { nodes } = await cdp.send('Accessibility.getFullAXTree')
        await cdp.detach()
        const shown = nodes.filter((n) => !n.ignored)
        return {
          dialog: shown.some((n) => n.role?.value === 'dialog' && n.name?.value === 'Server power'),
          fields: ['RNGD', 'RTX PRO 6000', 'H100', 'H200', 'Rack power'].filter((name) => shown.some((n) => n.role?.value === 'spinbutton' && n.name?.value === name)),
        }
      }
      /** @typedef {Awaited<ReturnType<typeof state>>} FoldState */
      const closed = await state()
      await openPower(page)
      const first = { ...(await state()), tree: await tree() }
      // Kept for the visit: leave for another page and come back.
      await page.evaluate(() => { location.hash = '#summary' })
      await page.waitForTimeout(400)
      await page.evaluate(() => { location.hash = '#explorer' })
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(400)
      const returned = await state()
      await openPower(page)
      const back = await state()
      const ROWS = 'RNGD kW|RTX PRO 6000 kW'
      const isOpen = (/** @type {FoldState} */ x) =>
        x.folds.length === 0 && x.collapsibles === 0 && x.rows.map((r) => `${r.label} ${r.unit}`).join('|') === ROWS && x.rows.every((r) => r.shown)
      verdict('nothing folds in the column (F11): no fold control, at first and after the reader comes back; Server power\'s fields, the hardware drawn, each figure followed by "kW", drawn while it is open only',
        isOpen(first) && isOpen(back) && [closed, returned].every((x) => x.folds.length === 0 && x.collapsibles === 0 && x.rows.every((r) => !r.shown)),
        { closed: closed.rows, first: { folds: first.folds, rows: first.rows }, back: { folds: back.folds, rows: back.rows } })
      verdict('every group is a level-2 title and its controls, with no button and no caret (F11): Model and scenario and Compare; Server power is a named dialog on the chart bar, its fields in the accessibility tree while it is open',
        first.titles.map((t) => t.title).join('|') === 'Model and scenario|Compare' && first.titles.every((t) => !t.button && !t.caret) &&
          first.tree.dialog && first.tree.fields.join('|') === 'RNGD|RTX PRO 6000',
        { titles: first.titles, tree: first.tree })
      await page.close()
      if (shots) {
        const sharp = await open('#explorer', 1440, 1000, 2)
        await openPower(sharp)
        await sharp.waitForTimeout(300)
        await shot(sharp, 'power-open-1440-2x')
        await sharp.close()
      }
    } catch (e) {
      verdict('fold', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- cards (B2 task 4) ---------------------------------------------------------------------------------------
    // Under overlay scroll bars (isMobile, as taskrow), so the cards' side padding is the full 24 px; taskrow checks
    // what classic ones take from it.
    if (parts.includes('cards')) try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, isMobile: true })
      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(base + '#explorer')
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(400)
      const measure = () => page.evaluate(() => {
        const col = /** @type {Element} */ (document.querySelector('.side-page-column'))
        const area = /** @type {Element} */ (col.querySelector('.control-groups'))
        const body = /** @type {Element} */ (col.querySelector('.control-groups-body'))
        const r = (/** @type {Element} */ e) => e.getBoundingClientRect()
        const probe = document.createElement('span')
        probe.style.color = 'var(--ui-color-surface-muted)'
        col.append(probe)
        const muted = getComputedStyle(probe).color
        probe.remove()
        const shown = (/** @type {Element} */ e) => r(e).height > 0 && e.checkVisibility({ visibilityProperty: true })
        const gaps = (/** @type {Element[]} */ xs) => xs.slice(1).map((x, i) => +(r(x).top - r(/** @type {Element} */ (xs[i])).bottom).toFixed(1))
        const cards = [...col.querySelectorAll('[data-slot="card"]')]
        return {
          gutter: (() => { const v = /** @type {HTMLElement} */ (col.querySelector('[data-slot="scroll-area-viewport"]')); return v.offsetWidth - v.clientWidth })(),
          // The area's own padding is the region's frame (feedback round 1, F2): 32 px under the bar and at the column's end,
          // the frame's side on the left (24 px, or more once the content is at its 1392 px cap), none on the right.
          area: { fill: getComputedStyle(area).backgroundColor, border: getComputedStyle(area).borderTopWidth, padding: getComputedStyle(body).padding, frame: `32px 0px 32px ${Math.max(24, (innerWidth - 1392) / 2)}px` },
          muted,
          between: gaps(cards),
          cards: cards.map((c) => {
            const cs = getComputedStyle(c)
            const h2 = /** @type {Element} */ (c.querySelector('h2'))
            // The title row: the card's title part. On the folded card the heading holds the trigger, whose ring room
            // (4 px each way, given back by its margins) makes the heading's own box taller than its row.
            const row = /** @type {Element} */ (c.querySelector('[data-slot="card-title"]'))
            // The group's own fields, and Compare's count rows (ControlStack): every stack of fields in the card.
            const stacks = [...c.querySelectorAll('.control-groups-fields')].filter(shown)
            const first = stacks[0] ? [...stacks[0].children].find(shown) : undefined
            return {
              title: h2.textContent,
              variant: c.getAttribute('data-variant'),
              fill: cs.backgroundColor,
              padding: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
              titleSize: getComputedStyle(h2).fontSize,
              titleTop: +(r(row).top - r(c).top - c.clientTop).toFixed(1),
              titleToField: first ? +(r(first).top - r(row).bottom).toFixed(1) : null,
              fieldGaps: stacks.map((st) => gaps([...st.children].filter(shown))),
              // The last field to the card's bottom edge, inside its border: the card's bottom padding as drawn.
              lastToEdge: stacks[0] ? +(r(c).bottom - c.clientTop - Math.max(...stacks.map((st) => r(st).bottom))).toFixed(1) : null,
            }
          }),
        }
      })
      const closed = await measure()
      await ctx.close()
      const plain = closed.cards
      const every24 = (/** @type {number[][]} */ g) => g.length > 0 && g.every((xs) => xs.every((x) => x === 24))
      const ok = closed.gutter === 0 && closed.cards.length === 2 &&
        closed.area.fill === 'rgba(0, 0, 0, 0)' && closed.area.border === '0px' && closed.area.padding === closed.area.frame &&
        closed.between.join() === '32' &&
        closed.cards.every((c) => c.variant === 'default' && c.fill === closed.muted && c.padding === '24px 24px 24px 24px' && c.titleSize === '16px' && c.titleTop === 24) &&
        plain.every((c) => c.titleToField === 16 && every24(c.fieldGaps) && c.lastToEdge === 24) &&
        // Compare holds three stacks on vs: the card's own, the group's (the switch, then its settings: B2 task 5) and
        // the count rows.
        (plain[1]?.fieldGaps.length ?? 0) >= 3 && (plain[1]?.fieldGaps[1]?.length ?? 0) >= 1 && (plain[1]?.fieldGaps[2]?.length ?? 0) >= 2
      verdict('the column in B2: two cards, the kit default at surface-muted, 32 px apart, padded 24 px, 16 px titles 16 px over the first field, fields 24 px apart (count rows too); the area bare',
        ok, { closed })
    } catch (e) {
      verdict('cards', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- switch (B2 task 5) ---------------------------------------------------------------------------------------
    // Compare's view switch (L8). Measured in each view at 1440 × 1000 under overlay scroll bars, from the Compare
    // card's top: the switch's top and bottom, each row's top, and the settings' top. Then, on Pick runs… with ticks
    // and a reference: pressing the chosen row again (click, Space, Enter) writes nothing (Codex #3); an arrow out of
    // Pick runs… and one back into it each add one entry, and the way back in ticks the runs the chart drew; Back and
    // Forward walk those entries, the first Back to the exact address it started from. Then Chrome's accessibility tree:
    // a radio group named "View" of three radios, the chosen one checked (plan question 10).
    const PICKS_AT = '#explorer?model=s3-picks&scen=1024%2F1024&view=runs&on=RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7EH200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
    if (parts.includes('switch')) try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, isMobile: true })
      /** @type {Record<string, unknown>} */
      const places = {}
      for (const [v, q] of [['vs', ''], ['releases', '?view=releases'], ['runs', '?view=runs']]) {
        const page = await ctx.newPage()
        page.on('pageerror', (e) => errors.push(e.message))
        await page.goto(base + '#explorer' + q)
        await page.waitForSelector('[data-resolved] .side-page')
        await page.waitForTimeout(400)
        places[v] = await page.evaluate(() => {
          const sw = /** @type {Element} */ (document.querySelector('[role="radiogroup"][aria-label="View"]'))
          const card = /** @type {Element} */ (sw.closest('[data-slot="card"]'))
          const top = card.getBoundingClientRect().top
          const y = (/** @type {Element | null} */ e) => (e ? +(e.getBoundingClientRect().top - top).toFixed(1) : null)
          const settings = document.querySelector('.compare-group-settings')
          return {
            top: y(sw),
            bottom: +(sw.getBoundingClientRect().bottom - top).toFixed(1),
            rows: [...sw.querySelectorAll('[role="radio"]')].map((r) => `${r.textContent} ${y(r)}`),
            settings: y(settings),
            // The settings' first part: the Device counts row, the RNGD row or the run list's heading.
            first: y(settings?.querySelector('[data-slot="field"], h3') ?? null),
            inSwitch: sw.querySelectorAll('[data-slot="toggle-group"], .run-list, [data-slot="field"]').length,
            secondLines: sw.querySelectorAll('[data-slot="item-description"], [aria-describedby]').length,
          }
        })
        await page.close()
      }
      const [pv, pr, pp] = /** @type {{ top: number, bottom: number, rows: string[], settings: number, first: number, inSwitch: number, secondLines: number }[]} */ (['vs', 'releases', 'runs'].map((v) => places[v]))
      const same = !!pv && !!pr && !!pp && [pr, pp].every((p) => p.top === pv.top && p.bottom === pv.bottom && p.rows.join() === pv.rows.join() && p.settings === pv.settings && p.first === pv.first)
      verdict('the switch and each of its rows at the same place in all three views, one line each; the settings start at the same place, 24 px under it, outside it',
        same && pv.settings - pv.bottom === 24 && [pv, pr, pp].every((p) => p.inSwitch === 0 && p.secondLines === 0), places)

      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(base + PICKS_AT)
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
      await page.waitForTimeout(300)
      const sw = page.getByRole('radiogroup', { name: 'View', exact: true })
      const runsRow = sw.getByRole('radio', { name: 'Pick runs…', exact: true })
      const start = await at(page)
      const startDrawn = (await resolved(page)).drawn
      /** @type {Record<string, { hash: string, length: number }>} */
      const again = {}
      await runsRow.click()
      await page.waitForTimeout(300)
      again.click = await at(page)
      await runsRow.focus()
      await page.keyboard.press('Space')
      await page.waitForTimeout(300)
      again.space = await at(page)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      again.enter = await at(page)
      const stillChecked = await runsRow.getAttribute('aria-checked')
      const nothing = Object.values(again).every((a) => a.hash === start.hash && a.length === start.length) && stillChecked === 'true' &&
        JSON.stringify((await resolved(page)).drawn) === JSON.stringify(startDrawn)
      verdict('pressing the chosen "Pick runs…" again (click, Space, Enter) writes nothing: the same address and history, the same runs ticked (Codex #3)',
        nothing, { start: start.hash.replace(/^.*\?/, ''), again, stillChecked, startDrawn })

      // Out by an arrow (Down from the last row wraps to "vs RTX PRO 6000"), then back in by an arrow (Up wraps).
      await runsRow.focus()
      await page.keyboard.press('ArrowDown')
      await page.waitForFunction(() => !location.hash.includes('view=runs'), null, { timeout: 5000 })
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
      await page.waitForTimeout(300)
      const out = await at(page)
      const vsDrawn = await page.evaluate(() => /** @type {{ series: { run: string }[] }} */ (JSON.parse(/** @type {HTMLElement} */ (document.querySelector('[data-facts]')).dataset.facts ?? '{}')).series.map((x) => x.run))
      await page.keyboard.press('ArrowUp')
      await page.waitForFunction(() => location.hash.includes('view=runs'), null, { timeout: 5000 })
      await page.waitForTimeout(300)
      const back_in = await at(page)
      const inDrawn = (await resolved(page)).drawn
      const outQ = new URLSearchParams(out.hash.split('?')[1] ?? '')
      const inQ = new URLSearchParams(back_in.hash.split('?')[1] ?? '')
      const arrows = out.length === start.length + 1 && back_in.length === start.length + 2 && !outQ.has('on') && !outQ.has('vs') &&
        (inQ.get('on') ?? '').split('~').join() === vsDrawn.join() && JSON.stringify(inDrawn) === JSON.stringify(vsDrawn)
      // Back twice, then Forward twice.
      /** @type {{ hash: string, checked: string | undefined }[]} */
      const steps = []
      for (const go of ['back', 'back', 'forward', 'forward']) {
        if (go === 'back') await page.goBack()
        else await page.goForward()
        await page.waitForTimeout(400)
        steps.push(await page.evaluate(() => ({
          hash: location.hash,
          checked: /** @type {HTMLElement | null} */ (document.querySelector('[role="radiogroup"][aria-label="View"] [aria-checked="true"]'))?.dataset.value,
        })))
      }
      const wantSteps = [[out.hash, 'vs'], [start.hash, 'runs'], [out.hash, 'vs'], [back_in.hash, 'runs']]
      const walked = steps.every((st, i) => st.hash === wantSteps[i]?.[0] && st.checked === wantSteps[i]?.[1])
      verdict('arrows out of Pick runs… and back in: one entry each, the way in ticks the runs the chart drew; Back and Forward walk them, the first Back to the exact address with its ticks and reference',
        arrows && walked, { out: out.hash.replace(/^.*\?/, ''), vsDrawn, in: back_in.hash.replace(/^.*\?/, ''), inDrawn, added: [out.length - start.length, back_in.length - start.length], steps: steps.map((st) => `${st.checked} ${st.hash.replace(/^.*\?/, '').slice(0, 60)}`) })

      // What assistive technology gets.
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      await cdp.detach()
      const group = nodes.find((n) => n.role?.value === 'radiogroup' && n.name?.value === 'View')
      const radios = nodes.filter((n) => n.parentId === group?.nodeId && n.role?.value === 'radio')
        .map((n) => `${n.name?.value}${n.properties?.some((pr) => pr.name === 'checked' && pr.value.value === 'true') ? ' (checked)' : ''}`)
      verdict('Chrome reads the switch as a radio group named "View" of three radios named by their rows, the chosen one checked (question 10)',
        !!group && radios.join() === 'vs RTX PRO 6000,Across releases,Pick runs… (checked)', { group: group?.name?.value, radios })
      await ctx.close()
    } catch (e) {
      verdict('switch', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- runlist (B2 task 5) --------------------------------------------------------------------------------------
    // Pick runs…' list (L9; designer, 14 Dec: "more spacing in pick runs between devices"): the hardware folds 24 px
    // apart, a fold's rows 8 px apart, and the list's own parts (its heading, Newest only, the folds, Reference run,
    // the copy button) 24 px apart. With two folds open and two closed, as the list opens on this link.
    if (parts.includes('runlist')) try {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, isMobile: true })
      const page = await ctx.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      await page.goto(base + PICKS_AT)
      await page.waitForSelector('.run-list')
      await page.waitForTimeout(600)
      const m = await page.evaluate(() => {
        const r = (/** @type {Element} */ e) => e.getBoundingClientRect()
        const gaps = (/** @type {Element[]} */ xs) => xs.slice(1).map((x, i) => +(r(x).top - r(/** @type {Element} */ (xs[i])).bottom).toFixed(1))
        const list = /** @type {Element} */ (document.querySelector('.run-list'))
        const groups = [...list.querySelectorAll('.run-list-group')]
        return {
          parts: gaps([...list.children].filter((c) => r(c).height > 0)),
          groups: gaps(groups),
          rows: groups.filter((g) => g.getAttribute('data-state') === 'open').map((g) => gaps([...g.querySelectorAll('[data-run]')])),
          open: groups.map((g) => g.getAttribute('data-state')),
        }
      })
      await ctx.close()
      verdict('Pick runs…: hardware folds 24 px apart, a fold\'s rows 8 px apart, the list\'s own parts 24 px apart',
        m.groups.length >= 3 && m.groups.every((g) => g === 24) && m.rows.flat().length >= 3 && m.rows.flat().every((x) => x === 8) &&
          m.parts.length >= 4 && m.parts.every((g) => g === 24),
        m)
    } catch (e) {
      verdict('runlist', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- task 6: Compare, Chart, server power ----------------------------------------------------------------
    const { compareOf } = await dev.ssrLoadModule('/src/domain/explorer/compare.ts')
    const { readExplorer, resolveScenario } = await dev.ssrLoadModule('/src/domain/explorer/state.ts')
    const { serverPower } = await dev.ssrLoadModule('/src/domain/server-power.ts')
    const { decodeRunFile } = await dev.ssrLoadModule('/src/data/point.ts')
    const { hashCodec } = await dev.ssrLoadModule('/src/settings/codec.ts')
    const { readOldLink } = await dev.ssrLoadModule('/src/settings/old-links.ts')
    const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
    const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))
    /** @type {Map<string, any>} */
    const files = new Map()
    const file = (/** @type {string} */ id) => {
      if (!files.has(id)) files.set(id, decodeRunFile(JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${id}.json`), 'utf8'))))
      return files.get(id)
    }
    // What the page should show for an address: compareOf with every run file it asks for (so Best per side is picked).
    const expectedAt = (/** @type {string} */ hash) => {
      const raw = hashCodec.read({ hash, search: '' })
      const { settings } = readOldLink(raw.page, raw.settings)
      const asked = readExplorer(settings)
      const s = resolveScenario(index, featured, asked)
      const ctx = { serverPower: serverPower(settings), scale: s.scale }
      const first = compareOf(index, s, asked, undefined, ctx)
      const loaded = new Map((first?.toLoad ?? []).map((/** @type {string} */ id) => [id, file(id)]))
      return { view: s.view, model: compareOf(index, s, asked, loaded, ctx) }
    }
    // The Compare group as the page draws it: the checked view, and each chip row's label, chips and note.
    /** @param {Page} page */
    const compareShown = (page) => page.evaluate(() => {
      // The view: the switch's chosen row. The chip rows: the chosen view's settings, under the switch (L8).
      const checked = /** @type {HTMLElement | null} */ (document.querySelector('.compare-group-views [role="radio"][aria-checked="true"]'))
      const rows = [...document.querySelectorAll('.compare-group-settings [data-slot="toggle-group"]')].map((g) => {
        const text = (/** @type {string | null} */ ids) => (ids ?? '').split(' ').map((i) => document.getElementById(i)?.innerText ?? '').join(' ').trim()
        return {
          label: text(g.getAttribute('aria-labelledby')),
          note: text(g.getAttribute('aria-describedby')) || undefined,
          chips: [...g.querySelectorAll('button')].map((b) => ({
            text: b.textContent ?? '',
            pressed: b.getAttribute('aria-checked') === 'true',
            disabled: /** @type {HTMLButtonElement} */ (b).disabled,
          })),
        }
      })
      return { view: checked?.dataset.value, rows }
    })
    /** @param {Page} page */
    const pressedCounts = async (page) => {
      const shown = await compareShown(page)
      const of = (/** @type {string} */ label) => shown.rows.find((r) => r.label === label)?.chips.find((c) => c.pressed)?.text
      return { shortcut: of('Device counts'), rngd: of('RNGD'), rtx: of('RTX PRO 6000') }
    }
    /** @param {Page} page @param {string} what */
    const waitHash = (page, what) => page.waitForFunction((w) => location.hash.includes(w), what, { timeout: 5000 })
    /** @param {Page} page */
    const mainText = async (page) => (await page.locator('.side-page-main').innerText()).trim()

    // ---- views --------------------------------------------------------------------------------------------------
    // The runs Across releases must draw, from slice 3's links (tests/links/explorer.txt): the old address ticks every
    // release's run at the count, newest first (task 1). Read from the link list, not from the app's rules.
    const ticked = (/** @type {string} */ part) => {
      const found = readLinks(undefined, { slice: 3 }).filter((l) => l.name.includes(part))
      if (found.length !== 1) throw new Error(`${found.length} slice 3 links named like "${part}"`)
      return (new URLSearchParams(found[0]?.old.split('?')[1] ?? '').get('on') ?? '').split('~')
    }
    /** The runs drawn once the files are in: the chart's lines (its blob) and the Batches columns, each in order. @param {Page} page */
    const drawnRuns = async (page) => {
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !!document.querySelector('table[aria-label^="Batches"]'), null, { timeout: 15000 })
      return page.evaluate(() => ({
        chart: /** @type {{ series: { run: string }[] }} */ (JSON.parse(/** @type {HTMLElement} */ (document.querySelector('[data-facts]')).dataset.facts ?? '{}')).series.map((x) => x.run),
        batches: [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? ''),
      }))
    }
    if (parts.includes('views')) try {
      const page = await open('#explorer')
      const first = await at(page)
      const before = (await compareShown(page)).view
      await shot(page, 'view-vs-1440')
      // One click on the switch's row.
      await page.getByRole('radiogroup', { name: 'View', exact: true }).getByRole('radio', { name: 'Across releases', exact: true }).click()
      await waitHash(page, 'view=releases')
      const drawn = await drawnRuns(page)
      const clicked = await at(page)
      const shown = await compareShown(page)
      const main = await mainText(page)
      await shot(page, 'view-releases-1440')
      const want = ticked('three releases (gemma')
      const reloaded = (await reload(page)).view
      const back = await back_(page)
      verdict('one click on "Across releases" selects it, writes view with a history entry, draws every release of the default model at its count, in order in the chart and in Batches; survives a reload; Back returns',
        before === 'vs' && shown.view === 'releases' && clicked.length === first.length + 1 && !/is not rebuilt yet/.test(main) &&
          JSON.stringify(drawn.chart) === JSON.stringify(want) && JSON.stringify(drawn.batches) === JSON.stringify(want) &&
          shown.rows.map((r) => r.label).join() === 'RNGD' && reloaded === 'releases' && back.view === 'vs' && back.hash === '#explorer' && back.checked === 'vs',
        { before, after: shown.view, hash: clicked.hash, historyAdded: clicked.length - first.length, drawn, want, rows: shown.rows.map((r) => r.label), reloaded, back })
      // The count row: ×8 on s3-releases draws its one release; Back returns to the five at ×4.
      const five = await open('#explorer?model=s3-releases&view=releases')
      const at4 = await drawnRuns(five)
      const before8 = await at(five)
      await five.locator('.compare-group-counts').getByRole('radio', { name: '×8', exact: true }).click()
      await waitHash(five, 'rn=8')
      await five.waitForTimeout(300)
      const at8 = await drawnRuns(five)
      const after8 = await at(five)
      await five.goBack()
      await five.waitForTimeout(300)
      const backTo4 = await drawnRuns(five)
      const [want4, want8] = [ticked('five releases at ×4'), ticked('the count row picks ×8')]
      verdict('the RNGD count row changes the releases drawn (×4: five, ×8: one), with a history entry Back undoes',
        JSON.stringify(at4) === JSON.stringify({ chart: want4, batches: want4 }) && JSON.stringify(at8) === JSON.stringify({ chart: want8, batches: want8 }) &&
          after8.length === before8.length + 1 && JSON.stringify(backTo4) === JSON.stringify(at4),
        { at4: at4.chart.length, at8, hash: after8.hash, added: after8.length - before8.length, backTo4: backTo4.chart.length })
      await five.close()
      await page.getByRole('radiogroup', { name: 'View', exact: true }).getByRole('radio', { name: 'Pick runs…', exact: true }).click()
      await waitHash(page, 'view=runs')
      await page.waitForTimeout(300)
      const runs = await compareShown(page)
      const picked = await drawnRuns(page)
      await shot(page, 'view-runs-1440')
      // Slice 3 task 7 draws Pick runs… (Codex 1): the run list under its row, no count rows, a chart, not "not rebuilt".
      const list = await page.evaluate(() => !!document.querySelector('.compare-group-settings .run-list'))
      verdict('"Pick runs…" selected: the run list under it and no count rows; the chart and Batches drawn, not "not rebuilt"',
        runs.view === 'runs' && runs.rows.length === 0 && list && !/is not rebuilt yet/.test(await mainText(page)) && picked.chart.length > 0 &&
          JSON.stringify(picked.chart) === JSON.stringify(picked.batches),
        { view: runs.view, rows: runs.rows.length, list, picked })
      await page.close()
    } catch (e) {
      verdict('views', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- shortcuts ----------------------------------------------------------------------------------------------
    if (parts.includes('shortcuts')) try {
      // At 2x, in a window tall enough for the whole column: the pictures are of the column.
      const page = await open('#explorer', 1440, 1800, 2)
      const start = await at(page)
      const fresh = await pressedCounts(page)
      await shot(page, 'shortcut-same-1440-2x', '.side-page-column')
      await page.getByRole('radio', { name: 'Best count by TPS per kW', exact: true }).click()
      await waitHash(page, 'counts=best')
      // Best per side picks once every candidate's file is loaded.
      await page.waitForFunction(() => [...document.querySelectorAll('.compare-group-settings [data-slot="toggle-group"]')].slice(1).every((g) => g.querySelector('[aria-checked="true"]')), null, { timeout: 5000 })
      const best = await pressedCounts(page)
      const bestAt = await at(page)
      const want = expectedAt(bestAt.hash).model
      await shot(page, 'shortcut-best-1440-2x', '.side-page-column')
      verdict('Best per side sets both count rows to resolveCompare’s counts, with a history entry',
        best.shortcut === 'Best count by TPS per kW' && best.rngd === `×${want.rngd?.n}` && best.rtx === `×${want.rtx?.n}` && bestAt.length === start.length + 1,
        { fresh, best, want: [want.rngd?.n, want.rtx?.n], historyAdded: bestAt.length - start.length })
      await page.getByRole('radio', { name: 'Same count', exact: true }).click()
      await waitHash(page, 'counts=same')
      await page.waitForTimeout(200)
      const same = await pressedCounts(page)
      const sameAt = await at(page)
      // The active shortcut clicked again: the kit sends "", nothing changes, the shortcut stays on.
      await page.getByRole('radio', { name: 'Same count', exact: true }).click()
      await page.waitForTimeout(300)
      const again = await pressedCounts(page)
      const againAt = await at(page)
      verdict('Same count sets both rows (RNGD ×4, RTX PRO 6000 ×2, the closest); clicking it again changes nothing and it stays on',
        same.shortcut === 'Same count' && same.rngd === '×4' && same.rtx === '×2' && sameAt.length === bestAt.length + 1 &&
          againAt.hash === sameAt.hash && againAt.length === sameAt.length && JSON.stringify(again) === JSON.stringify(same),
        { same, again, hash: againAt.hash, historyAddedByRepeat: againAt.length - sameAt.length })
      const back1 = await back_(page)
      const back2 = await back_(page)
      verdict('Back undoes each shortcut, one step each', back1.hash.includes('counts=best') && back2.hash === '#explorer', { back1: back1.hash, back2: back2.hash })
      await page.close()
    } catch (e) {
      verdict('shortcuts', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- hand ---------------------------------------------------------------------------------------------------
    if (parts.includes('hand')) try {
      // At 2x, in a window tall enough for the whole column: the pictures are of the column.
      const page = await open('#explorer', 1440, 1800, 2)
      const start = await at(page)
      await page.getByRole('radiogroup', { name: 'RNGD', exact: true }).getByRole('radio', { name: '×8', exact: true }).click()
      await waitHash(page, 'counts=hand')
      await page.waitForTimeout(200)
      const picked = await pressedCounts(page)
      const pickedAt = await at(page)
      await shot(page, 'hand-pick-1440-2x', '.side-page-column')
      const reloadedAt = (await reload(page), await at(page))
      const reloaded = await pressedCounts(page)
      const back = await back_(page)
      const backCounts = await pressedCounts(page)
      verdict('a hand pick writes both counts, leaves neither shortcut pressed, survives a reload; Back undoes it',
        pickedAt.hash.includes('counts=hand&rn=8&gn=2') && pickedAt.length === start.length + 1 &&
          picked.shortcut === undefined && picked.rngd === '×8' && picked.rtx === '×2' &&
          reloadedAt.hash === pickedAt.hash && JSON.stringify(reloaded) === JSON.stringify(picked) &&
          back.hash === '#explorer' && backCounts.shortcut === 'Same count' && backCounts.rngd === '×4',
        { hash: pickedAt.hash, historyAdded: pickedAt.length - start.length, picked, reloaded, back: back.hash, backCounts })
      await page.close()
    } catch (e) {
      verdict('hand', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- picks (layout plan, task 1) ------------------------------------------------------------------------------
    // The user's rule: what a reader picks always wins, and picking what is already shown is a pick. It never changes what
    // is drawn.
    if (parts.includes('picks')) try {
      const chooseModel = async (/** @type {Page} */ page, /** @type {string} */ id) => {
        const input = page.getByRole('combobox', { name: 'Model' })
        await input.click()
        await input.fill(id)
        await page.getByRole('option', { name: id, exact: true }).click()
        await page.waitForFunction((m) => location.hash.includes(`model=${m}`), id, { timeout: 5000 }).catch(() => {})
        await page.waitForTimeout(500)
      }
      const shapeOf = (/** @type {Page} */ page) => page.getByRole('combobox', { name: 'Shape (ISL / OSL)' }).locator('[data-slot="select-value"]').textContent()
      const NEXT = 'Qwen3.6-27B-FP8'
      // Without the pick, the next model draws its own shape: that is what the pick must stop.
      const plain = await open('#explorer?model=explorer-short-shapes')
      const drawn = await shapeOf(plain)
      await chooseModel(plain, NEXT)
      const unpicked = await shapeOf(plain)
      await plain.close()
      const page = await open('#explorer?model=explorer-short-shapes')
      const start = await at(page)
      await page.getByRole('combobox', { name: 'Shape (ISL / OSL)' }).click()
      await page.getByRole('option', { selected: true }).click()
      await page.waitForTimeout(300)
      const picked = await at(page)
      await chooseModel(page, NEXT)
      const kept = await shapeOf(page)
      const after = await resolved(page)
      await page.close()
      verdict('picks the shape already shown, picked in the list, is written with no Back step and stays when the model changes; not picked, the next model draws its own',
        drawn === '128/128' && unpicked !== drawn && kept === drawn && /scen=128%2F128/.test(picked.hash) && picked.length === start.length && after.model === NEXT,
        { drawn, unpicked, picked: picked.hash, historyAdded: picked.length - start.length, kept, model: after.model })

      // Device count (the user's rule): RTX PRO 6000 ×2 is drawn; pressed, it is a pick.
      const count = await open('#explorer?model=explorer-closest', 1440, 1800)
      const boxes = (/** @type {Page} */ on = count) => on.evaluate(() => [...document.querySelectorAll('.side-page *')]
        .filter((e) => !(e instanceof SVGElement)).map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName} ${b.left.toFixed(2)} ${b.top.toFixed(2)} ${b.width.toFixed(2)} ${b.height.toFixed(2)}` }))
      const before = { ...(await at(count)), counts: await pressedCounts(count), boxes: await boxes() }
      const two = count.getByRole('radiogroup', { name: 'RTX PRO 6000', exact: true }).getByRole('radio', { name: '×2', exact: true })
      await two.click()
      await count.waitForTimeout(500)
      const pressed = { ...(await at(count)), counts: await pressedCounts(count), boxes: await boxes() }
      await two.click()
      await count.waitForTimeout(300)
      const again = { ...(await at(count)), counts: await pressedCounts(count) }
      const moved = before.boxes.flatMap((b, i) => (b === pressed.boxes[i] ? [] : [`${b} → ${pressed.boxes[i]}`]))
      await chooseModel(count, 'explorer-same-count')
      const stays = await pressedCounts(count)
      await count.close()
      const other = await open('#explorer?model=explorer-closest')
      await chooseModel(other, 'explorer-same-count')
      const free = await pressedCounts(other)
      await other.close()
      verdict('picks the device count already shown, pressed, writes counts=hand and both counts as drawn, with no Back step and nothing on the page moving; pressed again it writes nothing; it stays when the model changes, where without it the next model draws its own',
        before.counts.rtx === '×2' && /counts=hand/.test(pressed.hash) && pressed.hash.includes(`rn=${before.counts.rngd?.slice(1)}&gn=2`) && pressed.length === before.length &&
          before.boxes.length > 100 && before.boxes.length === pressed.boxes.length && moved.length === 0 && pressed.counts.rtx === '×2' && pressed.counts.rngd === before.counts.rngd &&
          again.hash === pressed.hash && again.length === before.length && again.counts.rtx === '×2' && stays.rtx === '×2' && free.rtx !== '×2',
        { before: before.counts, pressed: { hash: pressed.hash, counts: pressed.counts }, boxes: before.boxes.length, moved: moved.slice(0, 5), again: again.hash, stays, free })

      // The count shown, pressed, on either row: the same runs drawn, the same lines under the rows, no box moved.
      /** @param {string} hash @param {string} side @param {(p: Page) => Promise<unknown>} [ready] @param {number} [drawn] how many runs are drawn */
      const pressShown = async (hash, side, ready, drawn = 2) => {
        const p = await open(hash, 1440, 1800)
        await ready?.(p)
        const look = async () => ({
          hash: (await at(p)).hash, length: (await at(p)).length, counts: await pressedCounts(p), boxes: await boxes(p),
          runs: await p.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').series?.map((/** @type {any} */ s) => s.run)),
          column: await p.locator('.side-page-column').innerText(),
        })
        const was = await look()
        await p.getByRole('radiogroup', { name: side, exact: true }).locator('[aria-checked="true"]').click()
        await p.waitForTimeout(500)
        const now = await look()
        await p.close()
        const still = was.runs?.length === drawn && JSON.stringify(now.runs) === JSON.stringify(was.runs) && now.column === was.column && was.boxes.length > 100 && JSON.stringify(now.boxes) === JSON.stringify(was.boxes) && now.length === was.length
        return { side, still, was, now }
      }
      const saw = (/** @type {Awaited<ReturnType<typeof pressShown>>[]} */ xs) => xs.map(({ side, still, was, now }) => ({ side, still, from: was.hash, to: now.hash, counts: [was.counts, now.counts], runs: [was.runs, now.runs] }))
      const scored = (/** @type {Page} */ p) => p.waitForFunction(() => [...document.querySelectorAll('.compare-group-settings [data-slot="toggle-group"]')].slice(1).every((g) => g.querySelector('[aria-checked="true"]')), null, { timeout: 5000 })
      const best = [await pressShown('#explorer?model=explorer-best-layout&counts=best', 'RNGD', scored), await pressShown('#explorer?model=explorer-best-layout&counts=best', 'RTX PRO 6000', scored)]
      verdict('picks under Best per side, where a run with its own layout is drawn, the count shown, pressed on either row, writes nothing: the same two runs stay drawn and nothing moves',
        best.every((x) => x.still && x.now.hash === x.was.hash && x.was.runs.some((/** @type {string} */ r) => r.startsWith('RNGD_4-tp2-dp2_'))), saw(best))
      const G = 'gemma-4-31B-it-FP8-block'
      const swapped = (/** @type {string} */ to) => (/** @type {Page} */ p) => waitHash(p, to).then(() => p.waitForTimeout(300))
      const half = [
        { ...(await pressShown(`#explorer?model=${G}&counts=hand&rn=8`, 'RTX PRO 6000')), line: 'The closest to ×8 is ×2' },
        { ...(await pressShown(`#explorer?model=${G}&counts=hand&gn=2`, 'RNGD')), line: 'The closest to ×4 is ×2' },
        { ...(await pressShown(`#explorer?model=${G}&counts=hand&rn=16`, 'RTX PRO 6000', swapped('rn=8'))), line: 'No run at ×16; ×8 is shown' },
        { ...(await pressShown(`#explorer?model=${G}&counts=hand&gn=4`, 'RNGD', swapped('gn=2'))), line: 'No run at ×4; ×2 is shown' },
      ]
      // RTX PRO 6000 has no run: the press leaves its count in the address (Codex on task 3, #1), and RNGD's swap is still said.
      const alone = { ...(await pressShown('#explorer?model=no-client-command&counts=hand&rn=8&gn=2', 'RNGD', swapped('rn=4'), 1)), line: 'No run at ×8; ×4 is shown' }
      const lone = await pressShown('#explorer?model=no-client-command&counts=hand&rn=4&gn=1', 'RNGD', undefined, 1)
      verdict('picks with one count in the address, the count shown on the other row, pressed, writes both and moves nothing: the line on the closest count, or on the count swapped, is there before and after, on either side',
        half.every((x) => x.still && x.was.column.includes(x.line) && /rn=\d/.test(x.now.hash) && /gn=\d/.test(x.now.hash) && x.now.hash !== x.was.hash) && alone.still && alone.was.column.includes(alone.line) && /rn=4/.test(alone.now.hash) && /gn=2/.test(alone.now.hash), [...half, alone].map((x) => ({ line: x.line, there: x.was.column.includes(x.line), ...saw([x])[0] })))
      verdict('picks the count shown, pressed beside a side that has no run: that side\'s count in the address stays (Codex on task 3, #1)', lone.still && /rn=4/.test(lone.now.hash) && /gn=1/.test(lone.now.hash), saw([lone]))
    } catch (e) {
      verdict('picks', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- disabled -----------------------------------------------------------------------------------------------
    if (parts.includes('disabled')) try {
      // At 2x, in a window tall enough for the whole column: the pictures are of the column.
      const page = await open('#explorer', 1440, 1800, 2)
      const start = await at(page)
      const rngd = page.getByRole('radiogroup', { name: 'RNGD', exact: true })
      const x1 = rngd.getByRole('radio', { name: '×1', exact: true })
      // Pointer: a forced click on the disabled chip.
      await x1.click({ force: true })
      await page.waitForTimeout(300)
      const afterClick = await at(page)
      // Keyboard: from the pressed ×4, the arrows go round the chips that can be chosen only.
      await rngd.getByRole('radio', { name: '×4', exact: true }).focus()
      /** @type {string[]} */
      const focused = []
      for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'Home', 'ArrowLeft']) {
        await page.keyboard.press(key)
        await page.waitForTimeout(60)
        focused.push(await page.evaluate(() => document.activeElement?.textContent ?? ''))
      }
      await page.keyboard.press('Escape')
      const afterKeys = await at(page)
      // What assistive technology gets: Chrome's accessibility tree for the RNGD row and its chips.
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const groupNode = nodes.find((n) => n.role?.value === 'radiogroup' && n.name?.value === 'RNGD')
      const chipNodes = nodes.filter((n) => groupNode?.childIds?.includes(n.nodeId) || n.parentId === groupNode?.nodeId)
      const chips = chipNodes.filter((n) => n.role?.value === 'radio').map((n) => `${n.name?.value}${n.properties?.some((p) => p.name === 'disabled' && p.value.value) ? ' (disabled)' : ''}`)
      await cdp.detach()
      await rngd.getByRole('radio', { name: '×4', exact: true }).focus()
      await shot(page, 'disabled-chips-1440-2x', '.side-page-column')
      verdict('a disabled chip cannot be chosen by pointer or keyboard, and its row is described by the reason',
        afterClick.hash === start.hash && afterClick.length === start.length && afterKeys.hash === start.hash &&
          focused.every((f) => f === '×4' || f === '×8') &&
          groupNode?.description?.value === 'No run at ×1 or ×2 for this model and shape' &&
          chips.join() === '×1 (disabled),×2 (disabled),×4,×8',
        { afterClick: afterClick.hash, focused, description: groupNode?.description?.value, chips })
      await page.close()
    } catch (e) {
      verdict('disabled', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- power --------------------------------------------------------------------------------------------------
    if (parts.includes('power')) try {
      // At 2x, in a window tall enough for the whole column: the pictures are of the column.
      const page = await open('#explorer', 1440, 1800, 2)
      // Server power, on the chart bar (layout plan, task 1): the RNGD field shows the figure in use, "kW" after it.
      await openPower(page)
      await shot(page, 'power-field-1440-2x')
      const rngdRow = async () =>
        page.getByRole('spinbutton', { name: 'RNGD', exact: true }).evaluate((el) => `${/** @type {HTMLInputElement} */ (el).value} ${el.closest('.ui-field')?.querySelector('.server-power-unit')?.textContent ?? ''}`)
      const shownFirst = await rngdRow()
      const start = await at(page)
      const field = page.getByRole('spinbutton', { name: 'RNGD', exact: true })
      await field.fill('4')
      await field.press('Enter')
      await waitHash(page, 'kw_rngd=4')
      const typed = await at(page)
      const shownTyped = await rngdRow()
      await shot(page, 'power-changed-1440-2x')
      // The next page: the RNGD vs GPU tab.
      await page.getByRole('tab', { name: 'RNGD vs GPU' }).click()
      await page.waitForFunction(() => location.hash.startsWith('#summary'))
      const next = await at(page)
      await page.goBack()
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(300)
      // Emptied: the key goes, the default shows.
      await openPower(page)
      const again = page.getByRole('spinbutton', { name: 'RNGD', exact: true })
      await again.fill('')
      await again.press('Enter')
      await page.waitForTimeout(300)
      const emptied = { hash: (await at(page)).hash, field: await again.inputValue() }
      // 0 or a negative figure typed: the key goes and the default shows, as the old page dropped it (common.js:466),
      // rather than the field clamping it to 0.1 (task 11 polish).
      /** @param {string} text */
      const typeIn = async (text) => {
        await again.fill('5')
        await again.press('Enter')
        await waitHash(page, 'kw_rngd=5')
        await again.fill(text)
        await again.press('Enter')
        await page.waitForTimeout(300)
        return { hash: (await at(page)).hash, field: await again.inputValue() }
      }
      const zero = await typeIn('0')
      const negative = await typeIn('-2')
      // With no key yet, the address has nothing to change: the field still goes back to the default.
      await again.fill('0')
      await again.press('Enter')
      await page.waitForTimeout(300)
      const fromDefault = { hash: (await at(page)).hash, field: await again.inputValue() }
      verdict('server power replaces the address with kw_rngd, shows in its field with "kW" (F11), is in the next page’s address; emptied, 0 or below zero, the key goes and the default shows',
        typed.length === start.length && typed.hash.includes('kw_rngd=4') && shownTyped === '4 kW' && shownFirst === '3 kW' &&
          next.hash.startsWith('#summary') && next.hash.includes('kw_rngd=4') && !emptied.hash.includes('kw_rngd') && emptied.field === '3' &&
          [zero, negative, fromDefault].every((r) => !r.hash.includes('kw_rngd') && r.field === '3'),
        { first: shownFirst, typed: typed.hash, historyAdded: typed.length - start.length, shownTyped, next: next.hash, emptied, zero, negative, fromDefault })
      await page.close()
      // The fields show the figures the page computes with, at every digit the address gives (the old inputs held
      // the full value, common.js:157-158, :284-285); the kit's default format stops at three decimals (Codex, task 11).
      const fine = await open('#explorer?slo=20.12345&kw_rngd=3.12345&kw_rtx=0.0001', 1440, 1800)
      await openPower(fine)
      const shown = {
        slo: await fine.getByRole('spinbutton', { name: 'SLO (tok/s per user)' }).inputValue(),
        rngd: await fine.getByRole('spinbutton', { name: 'RNGD', exact: true }).inputValue(),
        rtx: await fine.getByRole('spinbutton', { name: 'RTX PRO 6000', exact: true }).inputValue(),
      }
      verdict('the SLO and server power fields show every digit of the figure in use',
        shown.slo === '20.12345' && shown.rngd === '3.12345' && shown.rtx === '0.0001', shown)
      await fine.close()
    } catch (e) {
      verdict('power', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- rack ---------------------------------------------------------------------------------------------------
    if (parts.includes('rack')) try {
      // The old page's rack figure for each rack link (task 1's facts), and the same links on the new page.
      const old = JSON.parse(readFileSync(join(PORTAL, 'src', 'data', 'samples', 'explorer-old.sample.json'), 'utf8'))
      const lines = linkLines().filter((l) => l.slice === 2).map((l) => l.line) // slice 2's links only (Codex 1 of slice 3)
      const newOf = new Map(lines.map((l) => l.split(' | ')).map(([name, , hash]) => [name?.trim(), hash?.trim()]))
      /** @type {{ name: string, hash: string, want: number }[]} */
      const cases = old.links.filter((/** @type {any} */ l) => l.rackShown !== null).map((/** @type {any} */ l) => ({ name: l.name, hash: newOf.get(l.name) ?? '', want: Number(l.rackShown) }))
      cases.push({ name: 'rack=0', hash: '#explorer?rack=0', want: 15 })
      const seen = []
      for (const c of cases) {
        // Rack power is listed in Server power while the rack chart is on (layout plan, task 1), "kW" after the figure.
        const page = await open(/rackview=show/.test(c.hash) ? c.hash : `${c.hash}&rackview=show`)
        await openPower(page)
        const f = await page.getByRole('spinbutton', { name: 'Rack power' }).evaluate((el) => ({
          value: /** @type {HTMLInputElement} */ (el).value,
          disabled: /** @type {HTMLInputElement} */ (el).disabled,
          why: (el.getAttribute('aria-describedby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent).join(' '),
        }))
        seen.push({ name: c.name, want: c.want, ...f, ok: Number(f.value) === c.want && !f.disabled && f.why === 'kW' })
        await page.close()
      }
      verdict('rack power: 15 kW by default, an override above zero, else 15, equal to the old page; a working field in Server power, while the rack chart is on (Codex 11, D62)',
        cases.length >= 5 && seen.every((x) => x.ok), seen.map((x) => `${x.name}: ${x.value} (old ${x.want})${x.ok ? '' : ` NOT OK ${JSON.stringify(x)}`}`))
    } catch (e) {
      verdict('rack', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- counts -------------------------------------------------------------------------------------------------
    // ---- a hand-picked count the model lacks: nearest drawn, address rewritten, note kept (designer, 13 Dec) -----
    if (parts.includes('swap')) try {
      const G = 'gemma-4-31B-it-FP8-block'
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/$/, '') })
      await context.addInitScript(() => {
        if (!navigator.clipboard) return
        const w = navigator.clipboard.writeText.bind(navigator.clipboard)
        // @ts-ignore
        window.__handed = []
        navigator.clipboard.writeText = (t) => {
          // @ts-ignore
          window.__handed.push(t)
          return w(t)
        }
      })
      const page = await context.newPage()
      page.on('pageerror', (e) => errors.push(e.message))
      // Line 2 from the basis blob (B2 task 2); the head as drawn must be the blob's (`differs`, checked below).
      const view = async () => {
        const basis = await readBasis(page)
        const seen = await page.evaluate(() => {
          const notes = [...document.querySelectorAll('.side-page-column [data-slot="field-description"], .side-page-column [data-slot="field-error"]')].map((e) => e.textContent ?? '')
          return {
            hash: location.hash,
            length: history.length,
            column: document.querySelector('.side-page-column')?.textContent ?? '',
            notes,
          }
        })
        return { ...seen, two: basis?.lines[1] ?? '', differs: basis?.differs ?? ['no chart'] }
      }
      const settle = async () => {
        await page.waitForSelector('[data-resolved] .side-page')
        await page.waitForTimeout(600)
      }
      await page.goto(base + '#explorer')
      await settle()
      const start = await view()
      // Asked: RNGD ×16, which gemma lacks (×4, ×8): ×8 is drawn and the address says so, with no Back step.
      await page.evaluate((g) => { location.hash = `#explorer?model=${g}&counts=hand&rn=16&gn=2` }, G)
      await page.waitForFunction(() => /rn=8/.test(location.hash), null, { timeout: 5000 }).catch(() => {})
      await settle()
      const swapped = await view()
      // "Copy all metrics" on b32 carries the note in its basis lines (the button on the Batches bar since F16).
      await page.locator('tr[data-batch="32"] button').first().click()
      await page.getByRole('toolbar', { name: 'Batches controls' }).getByRole('button', { name: 'Copy all metrics', exact: true }).click()
      await page.waitForTimeout(300)
      // @ts-ignore
      const copied = await page.evaluate(() => window.__handed.at(-1) ?? '')
      await shot(page, 'swap-rn16-1440')
      // The next change by the reader drops the note.
      const slo = page.getByRole('spinbutton', { name: 'SLO (tok/s per user)' })
      await slo.fill('25')
      await slo.press('Enter')
      await page.waitForFunction(() => /slo=25/.test(location.hash))
      await page.waitForTimeout(400)
      const changed = await view()
      // Back: the swap added no step, and SLO replaces (D17), so one Back returns to #explorer.
      await page.goBack()
      await settle()
      const back1 = await view()
      // The rewritten link, opened again: nothing is swapped, so no note.
      await page.goto(base + swapped.hash)
      await page.reload()
      await settle()
      const reloaded = await view()
      const once = (/** @type {string} */ t, /** @type {RegExp} */ re) => (t.match(re) ?? []).length
      verdict('a hand-picked count the model lacks: the nearest is drawn, the address rewritten to it with no Back step; the note in line 2, the column and the copy, until the next change; none on reload',
        /rn=8/.test(swapped.hash) && /gn=2/.test(swapped.hash) && swapped.length === start.length + 1 &&
          swapped.two.startsWith('RNGD ×8 (×16 not measured), furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2, vLLM 0.12.0') &&
          swapped.column.includes('No run at ×16; ×8 is shown') && once(swapped.two, /not measured\)/g) === 1 &&
          copied.split('\n')[1]?.startsWith('RNGD ×8 (×16 not measured), furiosa-llm 2026.4.0') === true &&
          !changed.two.includes('not measured)') && !changed.column.includes('×16') &&
          back1.hash === '#explorer' &&
          !reloaded.two.includes('not measured)') && !reloaded.column.includes('×16') &&
          [swapped, changed, reloaded].every((v) => v.differs.length === 0),
        { differs: [swapped, changed, reloaded].flatMap((v) => v.differs), start: start.length, swapped: { hash: swapped.hash, length: swapped.length, two: swapped.two, notes: swapped.notes }, copied: copied.split('\n')[1], changed: changed.two, back1: back1.hash, reloaded: { two: reloaded.two, hasNote: reloaded.column.includes('×16') } })

      // Both sides swapped: both said.
      await page.goto(base + `#explorer?model=${G}&counts=hand&rn=16&gn=4`)
      await page.waitForFunction(() => /rn=8/.test(location.hash) && /gn=2/.test(location.hash), null, { timeout: 5000 }).catch(() => {})
      await settle()
      const both = await view()
      await shot(page, 'swap-both-1440')
      verdict('both sides swapped: both rewritten and both said',
        /rn=8/.test(both.hash) && /gn=2/.test(both.hash) &&
          both.two.startsWith('RNGD ×8 (×16 not measured), furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 (×4 not measured), vLLM 0.12.0') && both.differs.length === 0,
        { hash: both.hash, two: both.two, differs: both.differs })

      // Back to the previous model brings back that entry's own counts: gemma ×8 vs ×1, then a model lacking ×8.
      await page.goto(base + `#explorer?model=${G}&counts=hand&rn=8&gn=1`)
      await settle()
      const first = await view()
      const input = page.getByRole('combobox', { name: 'Model' })
      await input.click()
      await input.fill('explorer-older')
      await page.getByRole('option', { name: 'explorer-older-count', exact: true }).click()
      await page.waitForFunction(() => /model=explorer-older-count/.test(location.hash) && /rn=4/.test(location.hash), null, { timeout: 5000 }).catch(() => {})
      await settle()
      const other = await view()
      await page.goBack()
      await settle()
      const returned = await view()
      const drawn = await resolved(page)
      verdict('a model change that swaps rewrites only its own entry; Back returns to the previous model with its own counts',
        /model=explorer-older-count/.test(other.hash) && /rn=4/.test(other.hash) && other.length === first.length + 1 && other.two.includes('(×8 not measured)') &&
          returned.hash === first.hash && returned.two.startsWith('RNGD ×8, furiosa-llm 2026.4.0 vs RTX PRO 6000 ×1') && drawn.model === G &&
          [other, returned].every((v) => v.differs.length === 0),
        { differs: [other, returned].flatMap((v) => v.differs), first: first.hash, other: { hash: other.hash, added: other.length - first.length, two: other.two }, returned: { hash: returned.hash, two: returned.two } })
      await context.close()
    } catch (e) {
      verdict('swap', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- Best per side under Across releases (Codex, task 11) ----------------------------------------------------
    if (parts.includes('releasesbest')) try {
      // Across releases still shows the RNGD count row. Under Best per side it keeps the count the scores pick, and
      // a count picked there writes both counts (the RTX one as Best per side drew it), so the way back draws it.
      const page = await open('#explorer?model=explorer-best-layout&counts=best')
      const pressed = () => page.evaluate(() => [...document.querySelectorAll('.compare-group-counts [data-slot="toggle-group"]')]
        .map((g) => [...g.querySelectorAll('[aria-checked="true"]')].map((c) => c.textContent).join()))
      await page.waitForFunction(() => document.querySelectorAll('.compare-group-counts [data-slot="toggle-group"] [aria-checked="true"]').length >= 2, null, { timeout: 5000 }).catch(() => {})
      const onVs = await pressed()
      await page.getByRole('radio', { name: /Across releases/ }).click()
      await page.waitForFunction(() => location.hash.includes('view=releases'))
      await page.waitForFunction(() => document.querySelectorAll('.compare-group-counts [data-slot="toggle-group"] [aria-checked="true"]').length >= 1, null, { timeout: 5000 }).catch(() => {})
      const onReleases = await pressed()
      await page.locator('.compare-group-counts').getByRole('radio', { name: '×8', exact: true }).click()
      await page.waitForTimeout(300)
      const written = (await at(page)).hash
      verdict('Best per side under Across releases keeps the RNGD count; a count picked there writes both counts',
        onVs.join('|') === 'Best count by TPS per kW|×4|×1' && onReleases.join('|') === '×4' && /counts=hand/.test(written) && /rn=8/.test(written) && /gn=1/.test(written),
        { onVs, onReleases, written })
      await page.close()
    } catch (e) {
      verdict('releasesbest', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    if (parts.includes('counts')) try {
      const lines = linkLines().filter((l) => l.slice === 2).map((l) => l.line) // slice 2's links only (Codex 1 of slice 3)
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      page.on('pageerror', (e) => errors.push(e.message))
      /** @type {string[]} */
      const wrong = []
      let compared = 0
      for (const line of lines) {
        const [name = '', , hash = ''] = line.split(' | ').map((x) => x.trim())
        const want = expectedAt(hash)
        const rowsWanted = want.model === undefined ? [] : want.view === 'vs' ? ['shortcut', 'rngd', 'rtx'] : want.view === 'releases' ? ['rngd'] : []
        await page.goto(base + hash)
        await page.waitForSelector('[data-resolved] .side-page')
        // Best per side picks once its files are loaded.
        if (want.model?.shortcut === 'best' && (want.model.rngd || want.model.rtx))
          await page.waitForFunction(() => document.querySelectorAll('.compare-group-settings [data-slot="toggle-group"] [aria-checked="true"]').length >= 2, null, { timeout: 5000 }).catch(() => {})
        await page.waitForTimeout(150)
        const shown = await compareShown(page)
        /** @type {string[]} */
        const expectRows = []
        /** @type {any[]} */
        const expectShown = []
        const rowOf = (/** @type {any} */ r) => ({
          label: r.label,
          note: [r.reason, r.note].filter(Boolean).join('\n') || undefined,
          chips: r.chips.map((/** @type {any} */ c) => ({ text: `×${c.n}`, pressed: c.n === r.picked, disabled: !c.available })),
        })
        for (const r of rowsWanted) {
          expectRows.push(r)
          if (r === 'shortcut') {
            const sc = want.model.shortcut
            expectShown.push({ label: 'Device counts', note: undefined, chips: [{ text: 'Same count', pressed: sc === 'same', disabled: false }, { text: 'Best count by TPS per kW', pressed: sc === 'best', disabled: false }] })
          } else expectShown.push(rowOf(want.model.rows[r === 'rngd' ? 0 : 1]))
        }
        // Embedding and Rerank (slice 8 task 2, D154): Compare holds their run list, with no view switch and no rows.
        const task = await page.evaluate(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').task)
        const pooled = task === 'embedding' || task === 'rerank'
        const a = JSON.stringify({ view: shown.view, rows: shown.rows })
        const b = JSON.stringify(pooled ? { view: undefined, rows: [] } : { view: want.view, rows: expectShown })
        compared++
        if (a !== b) wrong.push(`${name}\n      page: ${a}\n      want: ${b}`)
      }
      await page.close()
      verdict(`for every link (${compared}), the Compare group shows resolveCompare’s view, shortcut, rows, chips, pressed counts and notes`,
        wrong.length === 0 && compared === lines.length, wrong.length ? wrong : `${compared} links, all equal`)
    } catch (e) {
      verdict('counts', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- pictures ---------------------------------------------------------------------------------------------
    if (shots) {
      const page = await open('#explorer')
      await shot(page, 'page-1440')
      await page.close()
      const sharp = await open('#explorer', 1440, 900, 2)
      await shot(sharp, 'column-1440-2x', '.side-page-column')
      await sharp.close()
      // The Y axis list open: its group headings, the rule and "Cost (TCO) or custom…" (choosable from slice 4 task 7).
      const list = await open('#explorer', 1440, 1400)
      await list.getByRole('combobox', { name: 'Metric' }).click()
      await list.waitForTimeout(400)
      await shot(list, 'y-list-open-1440')
      await list.getByRole('listbox', { name: 'Metric' }).evaluate((el) => {
        for (let e = /** @type {Element | null} */ (el); e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1) { e.scrollTop = e.scrollHeight; break }
      })
      await list.waitForTimeout(200)
      await shot(list, 'y-list-end-1440')
      await list.close()
      const other = await open('#explorer?task=image-text')
      await shot(other, 'image-text-1440')
      await other.close()
    }
    verdict('no page errors', errors.length === 0, errors.join(' / ') || 'none')

    /** @param {Page} page @param {string} name @param {string} [selector] @param {number} [scale] */
    async function shot(page, name, selector, scale) {
      if (!shots) return
      const path = join(shots, `${name}.png`)
      if (selector && scale) await page.locator(selector).screenshot({ path, scale: 'device' })
      else if (selector) await page.locator(selector).screenshot({ path })
      else {
        const full = !/^(sticky|model-list|short-window|y-list)/.test(name)
        // A click can scroll the page (a radio into view); a full-page picture taken then draws the sticky bar where
        // the scroll left it. Full-page pictures start from the top.
        if (full) await page.evaluate(() => scrollTo(0, 0))
        if (full) await fullShot(page, { path })
        else await page.screenshot({ path })
      }
    }
  } finally {
    await dev.close()
  }
  console.log(`\n${checksSummary(failed, skipped)}`)
  return failed ? 1 : 0
})
