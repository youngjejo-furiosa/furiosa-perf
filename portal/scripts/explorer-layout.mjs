/// <reference lib="dom" />
// Explorer's layout and its control groups in the browser (slice 2, plan tasks 5 and 6; task 10 folds it into
// `npm run checks`). The app runs on the Vite dev server (port 5181, strictPort), started and stopped by this
// script, with its data from the reference site (.local/site-old). The live portal plays no part. Exit 1 on any FAIL.
//
//   address   Task, Model, Shape and SLO each survive a reload; Model and Shape add a history entry and Back undoes
//             each; Task and SLO replace the address
//   sticky    with a tall test block put in the main column (the main column holds only titles until Batches, so a
//             fixture makes it scroll: Codex 23), the control column stays under the bar while the main column moves
//   scrolls   in a short window the column scrolls by itself, and its scroll area is then a named tab stop
//   keyboard  Tab reaches every control of the column, in order, each with a visible ring, then the chart bar's
//             (chart controls placement, option A, 14 Dec: Y axis · metric, X axis, Y scale, Rack chart, More, Export);
//             the Task chips move with the arrows and Space picks; the model list is used with typing, the arrows and
//             Enter
//   narrow    at 375 px nothing is wider than the window; Power and cost starts closed, the other groups open
//   whole     at 1440 px every chip, field and title of the column shows whole: no box that clips (the folded
//             group's content clip, the scroll area) cuts any of it
//   taskrow   the Task row (four chips that do not wrap, K8) at the column's side padding: no chip cut by any box
//             that clips, and the column's scroll area does not scroll sideways; prints how far the row runs past
//             the other controls' right edge (designer, 12 Dec: 16 px sides if it fits). Under overlay and under
//             classic scroll bars, each measured to be in effect, at 1440×900 and 1440×2000 (slice 5 task 2)
//   fold      of the groups, only Power and cost folds (designer, 12 Dec): closed at first, its values on the closed
//             row; it opens and closes by pointer and by keyboard (Enter, Space); the other two groups are a title and
//             their controls, with no fold control; its open state is kept when the reader leaves the page and comes
//             back. The column has no other fold since the Chart group and its Chart options fold became the chart bar
//             (chart controls placement, option A, 14 Dec; the bar is checked by explorer-options.mjs)
// Task 6 (Compare, Chart, Power and cost; Chart is the chart bar since 14 Dec):
//   views     from a fresh #explorer one click on "Across releases" selects it, writes `view` with a history entry,
//             draws every release of the default model at its count (the chart's lines and the Batches columns, each
//             in the order the old address ticks them, newest first: slice 3 task 5), survives a reload, and Back
//             returns to "vs RTX PRO 6000"; a count picked in the RNGD row changes the releases drawn, and Back
//             undoes it
//   shortcuts a shortcut sets both count rows (Best per side to resolveCompare's counts), adds a history entry, and
//             Back undoes it; clicking the active shortcut changes nothing and it stays on (decision 8, Codex 17)
//   hand      a count picked by hand writes counts=hand with both counts, leaves neither shortcut pressed, survives a
//             reload, and Back undoes it
//   disabled  a count chip the side lacks cannot be chosen by pointer or keyboard (the arrows skip it), and Chrome's
//             accessibility tree gives its row the reason as its description
//   power     a server power typed here replaces the address with kw_<family>, shows on the closed group, and is in
//             the next page's address (the RNGD vs GPU tab); emptied, the key goes and the default shows
//   rack      rack power shows 15 kW by default, an override above zero, else 15 (equal to the old page's figure on
//             every rack link), disabled, with its reason as its description (Codex 11)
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
import { explorerApp, launch, PORTAL, run, SITE_OLD } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

await run(async () => {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0
    ? (args[onlyAt + 1] ?? '').split(',')
    : ['address', 'sticky', 'scrolls', 'keyboard', 'narrow', 'whole', 'taskrow', 'fold', 'views', 'shortcuts', 'hand', 'disabled', 'power', 'rack', 'releasesbest', 'swap', 'counts']
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  }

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
        checked: /** @type {HTMLInputElement | null} */ (document.querySelector('.compare-group-views input[type="radio"]:checked'))?.value,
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
      // text-only line (D69). Embedding, not rebuilt, says so in the main column.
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
      await page.waitForTimeout(300)
      const embedLine = (await page.locator('.side-page-main').innerText()).trim()
      verdict('a task not rebuilt (Embedding) says so in the main column', embedLine === 'Embedding is not rebuilt yet.', embedLine)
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
      await page.getByRole('combobox', { name: 'Shape · ISL / OSL' }).click()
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
      const slo = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
      await slo.fill('35')
      await slo.press('Enter')
      await page.waitForFunction(() => location.hash.includes('slo=35'))
      const sloAt = await at(page)
      const sloReloaded = (await reload(page)).slo
      const sloField = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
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
    if (parts.includes('sticky')) try {
      const page = await open('#explorer')
      // The test fixture: a 3000 px block at the end of the main column, so the page can scroll.
      await page.evaluate(() => {
        const tall = document.createElement('div')
        tall.dataset.testTall = ''
        tall.style.blockSize = '3000px'
        document.querySelector('.side-page-main')?.append(tall)
      })
      const boxes = () => page.evaluate(() => {
        const box = (/** @type {string} */ s) => document.querySelector(s)?.getBoundingClientRect()
        const bar = document.querySelector('.ui-navbar')?.getBoundingClientRect()
        return { scrollY: scrollY, bar: bar?.bottom, column: box('.side-page-column')?.top, columnBottom: box('.side-page-column')?.bottom, main: box('.side-page-main')?.top, height: innerHeight }
      })
      const top = await boxes()
      await page.mouse.move(1000, 600)
      await page.mouse.wheel(0, 1500)
      await page.waitForTimeout(400)
      const down = await boxes()
      await shot(page, 'sticky-scrolled-1440')
      const gap = 16
      verdict('the column sticks under the bar while the main column scrolls (with a tall test block)',
        down.scrollY > 1000 && down.main !== undefined && top.main !== undefined && down.main < top.main - 1000 &&
          down.column === (down.bar ?? 0) + gap && (down.columnBottom ?? 1e9) <= down.height,
        { top, down })
      await page.close()
    } catch (e) {
      verdict('sticky', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- scrolls ----------------------------------------------------------------------------------------------
    if (parts.includes('scrolls')) try {
      const page = await open('#explorer', 1440, 420)
      // The column fits the window once it sticks: scroll the page to its end first.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(300)
      const area = page.locator('.side-page-column .ui-scroll-area-viewport')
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
      // Start just before the column: the page title.
      await page.locator('h1').evaluate((h) => {
        h.tabIndex = -1
        h.focus()
      })
      /** @type {{ what: string, ring: boolean, inColumn: boolean }[]} */
      const stops = []
      // Past the column, the chart bar's six stops (and nothing else first).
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
          // A field in a frame (NumberField) has its ring on the frame; a scroll area's on its root.
          const ring = ringOf(el) || (el.classList.contains('ui-scroll-area-viewport') && ringOf(el.parentElement)) || ringOf(el.closest('.ui-input-group'))
          const byIds = (el.getAttribute('aria-labelledby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent ?? '').join(' ').trim()
          const name = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || byIds || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || ''
          return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${name}`.trim(), ring, inColumn: !!el.closest('.side-page-column'), focusVisible: el.matches(':focus-visible'), css: css.boxShadow.slice(0, 40) }
        })
        stops.push(stop)
        if (!stop.inColumn && ++after === 6) break
      }
      // A list a control opened on focus (the combobox does) is closed by Tab; nothing else is expected to open.
      const inColumn = stops.filter((s) => s.inColumn)
      // Model and scenario and Compare are plain titles (no fold control, so no stop of their own). Since 14 Dec the
      // Chart group's controls are on the chart bar, the next stops after the column.
      const want = ['radio Text', 'combobox Model', 'combobox Shape · ISL / OSL', 'spinbutton SLO · tok/s per user',
        'input vs RTX PRO 6000', 'radio Same count', 'radio ×4', 'radio ×2', 'button Power and cost']
      // The closed Power and cost button's name also holds its values (the summary): its start is enough.
      const is = (/** @type {string} */ what, /** @type {string} */ w) => what === w || (w === 'button Power and cost' && what.startsWith(w))
      const reached = want.every((w) => inColumn.some((s) => is(s.what, w)))
      const order = want.map((w) => inColumn.findIndex((s) => is(s.what, w)))
      const titleStops = inColumn.filter((s) => /^button (Model and scenario|Compare|Chart)$/.test(s.what))
      const chartStops = inColumn.filter((s) => /Y axis|X axis|TPS \/ User|Chart options|Y scale|Rack|^button More|^button Export/.test(s.what))
      verdict('Tab reaches every control of the column in order, each with a visible ring; no stop on a plain group title; no chart control in the column',
        reached && order.every((n, i) => i === 0 || n > (order[i - 1] ?? -1)) && inColumn.every((s) => s.ring) && titleStops.length === 0 && chartStops.length === 0,
        inColumn.map((s) => `${s.what}${s.ring ? '' : ' (NO RING)'}`).join(' | '))
      // Then the chart bar, in order, each with a ring (the chips' names are their pressed chip's words).
      const barWant = ['combobox Y axis · metric', 'radio TPS / User', 'radio Linear', 'radio Off', 'button More', 'button Export']
      const outside = stops.filter((s) => !s.inColumn)
      verdict('after the column, Tab reaches the chart bar: Y axis · metric, X axis, Y scale, Rack chart, More, Export, in order, each with a visible ring',
        outside.map((s) => s.what).join(' | ') === barWant.join(' | ') && outside.every((s) => s.ring),
        outside.map((s) => `${s.what}${s.ring ? '' : ' (NO RING)'}`).join(' | '))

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

      // Compare's boxed radio rows: the arrows move between the three views, past the count chips between them, and
      // (native radios) pick as they move: each a history entry (plan question 9).
      await page.getByRole('radio', { name: 'vs RTX PRO 6000', exact: true }).focus()
      // The kit's ring fades in (a box-shadow transition): read it once it has.
      await page.waitForTimeout(400)
      // A ring: an outline of some width in a colour that shows, or a box shadow that is not transparent.
      const ring = await page.evaluate(() => {
        const c = getComputedStyle(/** @type {Element} */ (document.activeElement))
        const outline = c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== 'rgba(0, 0, 0, 0)'
        const shadow = c.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)
        return { focusVisible: document.activeElement?.matches(':focus-visible'), shows: outline || shadow, outline: `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}` }
      })
      /** @type {{ key: string, focused: string | undefined, checked: boolean, hash: string }[]} */
      const walk = []
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowUp']) {
        await page.keyboard.press(key)
        await page.waitForTimeout(200)
        walk.push(await page.evaluate((k) => {
          const el = /** @type {HTMLInputElement} */ (document.activeElement)
          const title = document.getElementById((el.getAttribute('aria-labelledby') ?? '').split(' ')[0] ?? '')?.textContent
          return { key: k, focused: title ?? undefined, checked: el.checked, hash: location.hash }
        }, key))
      }
      await shot(page, 'focus-view-radio', '.side-page-column')
      const wantWalk = ['Across releases', 'Pick runs…', 'Across releases', 'vs RTX PRO 6000']
      const wantView = ['view=releases', 'view=runs', 'view=releases', 'view=vs']
      verdict('Compare’s radio rows move with the arrows past the count chips, each with a ring; the view follows',
        walk.every((w, i) => w.focused === wantWalk[i] && w.checked && w.hash.includes(wantView[i] ?? '')) &&
          ring.focusVisible === true && ring.shows,
        { ring, walk: walk.map((w) => `${w.key} → ${w.focused}${w.checked ? ' (checked)' : ''} ${w.hash.replace(/^.*\?/, '')}`) })

      // Power and cost, opened: Tab goes through the four server power fields and then rack power, a working field
      // since slice 4 task 5 (D62), each with a ring.
      await page.getByRole('button', { name: /^Power and cost/ }).click()
      await page.waitForTimeout(400)
      await page.getByRole('button', { name: 'Power and cost', exact: true }).focus()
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
          return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${label}`, ring: ringOf(el) || ringOf(frame), inColumn: !!el.closest('.side-page-column') }
        })
        if (!stop.inColumn) break
        powerStops.push(stop)
      }
      const fieldsReached = ['RNGD', 'RTX PRO 6000', 'H100', 'H200', 'Rack power · kW'].map((n) => powerStops.findIndex((x) => x.what === `spinbutton ${n}`))
      verdict('Power and cost: Tab reaches the four server power fields and then rack power, in order, each with a ring (D62)',
        fieldsReached.every((n, i) => n >= 0 && (i === 0 || n > (fieldsReached[i - 1] ?? -1))) && powerStops.every((x) => x.ring),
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
        const states = [...document.querySelectorAll('.side-page-column .ui-accordion-item')].map((e) => e.getAttribute('data-state'))
        const titles = [...document.querySelectorAll('.side-page-column h2')].map((h) => h.textContent?.trim().slice(0, 18))
        return { scrollWidth: document.documentElement.scrollWidth, width: innerWidth, wide, states, titles }
      })
      await shot(page, 'page-375')
      verdict('at 375 px nothing is wider than the window; Power and cost starts closed, the other groups open',
        facts.scrollWidth <= facts.width && facts.wide.length === 0 && facts.states.length === 1 && facts.states[0] === 'closed' &&
          facts.titles.length === 3, facts)
      // Power and cost opened at 375, so every control of the column is on the page.
      await page.getByRole('button', { name: /^Power and cost/ }).click()
      await page.waitForTimeout(400)
      const allWide = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        wider: [...document.querySelectorAll('.side-page-column *')]
          .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5) })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${e.textContent?.trim().slice(0, 20)}"`),
      }))
      await shot(page, 'page-375-all-open')
      verdict('at 375 px, Power and cost opened too, nothing in the column is wider than the window', allWide.wider.length === 0 && allWide.scrollWidth <= 375, allWide)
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
      const cut = await cutNow()
      // Power and cost opened too, so every group's controls are on the page.
      await page.getByRole('button', { name: /^Power and cost/ }).click()
      await page.waitForTimeout(500)
      cut.push(...(await cutNow()))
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
    if (parts.includes('taskrow')) try {
      const classic = await launch({ classicScrollbars: true })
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
            const bc = getComputedStyle(body)
            const b = body.getBoundingClientRect()
            const contentRight = b.right - parseFloat(bc.paddingRight)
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
              sidePadding: `${bc.paddingLeft} ${bc.paddingRight}`,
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
          verdict(`${kind} scroll bars are in effect at 1440×${height} (a gutter of ${m.probeGutter} px)`, took, { probeGutter: m.probeGutter })
          verdict(
            `the Task row under ${kind} scroll bars at 1440×${height} (the column ${m.columnScrolls ? 'scrolls' : 'does not scroll'}), ${m.sidePadding} sides: no chip cut, the column does not scroll sideways`,
            took && m.cut.length === 0 && m.viewportScrollWidth <= m.viewportClientWidth && m.lastChipRight <= m.viewportInsideRight,
            m,
          )
          await ctx.close()
        }
      }
    } catch (e) {
      verdict('taskrow', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- fold -------------------------------------------------------------------------------------------------
    if (parts.includes('fold')) try {
      const page = await open('#explorer')
      const state = () => page.evaluate(() => {
        const column = document.querySelector('.side-page-column')
        // Fold controls: whatever shows and hides a part of the column in place. A control that opens a list (the
        // model, shape and Y fields) says so with aria-haspopup or is a combobox, and is not one.
        const folds = [...(column?.querySelectorAll('[aria-expanded]:not([aria-haspopup]):not([role="combobox"])') ?? [])]
          .map((b) => `${b.textContent?.trim().slice(0, 14)}=${b.getAttribute('aria-expanded')}`)
        const plain = [...(column?.querySelectorAll('h2') ?? [])].slice(0, 2).map((h) => ({
          title: h.textContent,
          button: !!h.querySelector('button'),
          caret: !!h.querySelector('svg'),
        }))
        // The RNGD server power field, inside the folded group: shown only while it is open.
        const label = [...(column?.querySelectorAll('.ui-accordion-content label') ?? [])].find((l) => l.textContent === 'RNGD')
        const rnGd = document.getElementById(label?.getAttribute('for') ?? '')
        const field = rnGd?.getBoundingClientRect()
        return {
          folds,
          plain,
          trigger: column?.querySelector('.ui-accordion-trigger')?.textContent,
          fieldShown: !!rnGd && !!field && field.height > 0 && getComputedStyle(rnGd).visibility === 'visible',
        }
      })
      const first = await state()
      const trigger = page.getByRole('button', { name: /^Power and cost/ })
      await trigger.click()
      await page.waitForTimeout(500)
      const clickOpen = await state()
      await trigger.click()
      await page.waitForTimeout(500)
      const clickClosed = await state()
      await trigger.focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(500)
      const enterOpen = await state()
      await page.keyboard.press('Space')
      await page.waitForTimeout(500)
      const spaceClosed = await state()
      await page.keyboard.press('Space')
      await page.waitForTimeout(500)
      const spaceOpen = await state()
      // Kept for the visit: leave for another page and come back.
      await page.evaluate(() => { location.hash = '#summary' })
      await page.waitForTimeout(400)
      await page.evaluate(() => { location.hash = '#explorer' })
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(400)
      const back = await state()
      // One fold again since the chart bar (14 Dec): Power and cost. Chart options, slice 4's fold inside Chart, left
      // the column with the Chart group.
      const powerFold = (/** @type {typeof first} */ s) => s.folds.filter((f) => f.startsWith('Power and cos'))
      const foldsOk = (/** @type {typeof first} */ s, /** @type {string} */ open) =>
        s.folds.length === 1 && powerFold(s).length === 1 && powerFold(s)[0]?.endsWith(`=${open}`)
      const closed = (/** @type {typeof first} */ s) => foldsOk(s, 'false') && !s.fieldShown &&
        /Server power: RNGD 3 kW/.test(s.trigger ?? '') && /Rack power: 15 kW/.test(s.trigger ?? '')
      const opened = (/** @type {typeof first} */ s) => foldsOk(s, 'true') && s.fieldShown &&
        !/Server power:/.test(s.trigger ?? '')
      verdict('Power and cost: closed at first with its values on the closed row; pointer and keyboard (Enter, Space) open and close it; kept when the reader comes back',
        closed(first) && opened(clickOpen) && closed(clickClosed) && opened(enterOpen) && closed(spaceClosed) && opened(spaceOpen) && opened(back),
        { first, clickOpen: clickOpen.folds, clickClosed: clickClosed.folds, enterOpen: enterOpen.folds, spaceClosed: spaceClosed.folds, spaceOpen: spaceOpen.folds, back: back.folds })
      verdict('Model and scenario and Compare: a title and their controls, with no fold control (no button, no caret)',
        first.plain.length === 2 && first.plain.every((p) => !p.button && !p.caret) &&
          first.plain.map((p) => p.title).join('|') === 'Model and scenario|Compare',
        first.plain)
      await page.close()
      if (shots) {
        const sharp = await open('#explorer', 1440, 1800, 2)
        await sharp.getByRole('button', { name: /^Power and cost/ }).click()
        await sharp.waitForTimeout(500)
        await shot(sharp, 'power-open-1440-2x', '.side-page-column')
        await sharp.close()
      }
    } catch (e) {
      verdict('fold', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- task 6: Compare, Chart, Power and cost ----------------------------------------------------------------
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
      const group = document.querySelector('.compare-group-views')
      const checked = /** @type {HTMLInputElement | null} */ (group?.querySelector('input[type="radio"]:checked'))
      const rows = [...(group?.querySelectorAll('[data-slot="toggle-group"]') ?? [])].map((g) => {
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
      return { view: checked?.value, rows }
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
      // One click on the row's title: the row is the radio's label.
      await page.locator('.compare-group-views label').filter({ hasText: 'Across releases' }).click()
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
      await page.locator('.compare-group-views label').filter({ hasText: 'Pick runs…' }).click()
      await waitHash(page, 'view=runs')
      await page.waitForTimeout(300)
      const runs = await compareShown(page)
      const picked = await drawnRuns(page)
      await shot(page, 'view-runs-1440')
      // Slice 3 task 7 draws Pick runs… (Codex 1): the run list under its row, no count rows, a chart, not "not rebuilt".
      const list = await page.evaluate(() => !!document.querySelector('.compare-group-views .run-list'))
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
      await page.getByRole('radio', { name: 'Best per side · TPS/kW', exact: true }).click()
      await waitHash(page, 'counts=best')
      // Best per side picks once every candidate's file is loaded.
      await page.waitForFunction(() => [...document.querySelectorAll('.compare-group-views [data-slot="toggle-group"]')].slice(1).every((g) => g.querySelector('[aria-checked="true"]')), null, { timeout: 5000 })
      const best = await pressedCounts(page)
      const bestAt = await at(page)
      const want = expectedAt(bestAt.hash).model
      await shot(page, 'shortcut-best-1440-2x', '.side-page-column')
      verdict('Best per side sets both count rows to resolveCompare’s counts, with a history entry',
        best.shortcut === 'Best per side · TPS/kW' && best.rngd === `×${want.rngd?.n}` && best.rtx === `×${want.rtx?.n}` && bestAt.length === start.length + 1,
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
      await shot(page, 'power-closed-1440-2x', '.side-page-column')
      const closedName = await page.getByRole('button', { name: /^Power and cost/ }).innerText()
      await page.getByRole('button', { name: /^Power and cost/ }).click()
      await page.waitForTimeout(500)
      await shot(page, 'power-open-1440-2x', '.side-page-column')
      const start = await at(page)
      const field = page.getByRole('spinbutton', { name: 'RNGD', exact: true })
      await field.fill('4')
      await field.press('Enter')
      await waitHash(page, 'kw_rngd=4')
      const typed = await at(page)
      await page.getByRole('button', { name: 'Power and cost', exact: true }).click()
      await page.waitForTimeout(500)
      const summary = await page.getByRole('button', { name: /^Power and cost/ }).innerText()
      await shot(page, 'power-closed-changed-1440-2x', '.side-page-column')
      // The next page: the RNGD vs GPU tab.
      await page.getByRole('tab', { name: 'RNGD vs GPU' }).click()
      await page.waitForFunction(() => location.hash.startsWith('#summary'))
      const next = await at(page)
      await page.goBack()
      await page.waitForSelector('[data-resolved] .side-page')
      await page.waitForTimeout(300)
      // Emptied: the key goes, the default shows.
      await page.getByRole('button', { name: /^Power and cost/ }).click()
      await page.waitForTimeout(500)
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
      verdict('server power replaces the address with kw_rngd, shows on the closed group, is in the next page’s address; emptied, 0 or below zero, the key goes and the default shows',
        typed.length === start.length && typed.hash.includes('kw_rngd=4') && /RNGD 4 kW/.test(summary) && /RNGD 3 kW/.test(closedName) &&
          next.hash.startsWith('#summary') && next.hash.includes('kw_rngd=4') && !emptied.hash.includes('kw_rngd') && emptied.field === '3' &&
          [zero, negative, fromDefault].every((r) => !r.hash.includes('kw_rngd') && r.field === '3'),
        { closed: closedName.replace(/\n/g, ' / '), typed: typed.hash, historyAdded: typed.length - start.length, summary: summary.replace(/\n/g, ' / '), next: next.hash, emptied, zero, negative, fromDefault })
      await page.close()
      // The fields show the figures the page computes with, at every digit the address gives (the old inputs held
      // the full value, common.js:157-158, :284-285); the kit's default format stops at three decimals (Codex, task 11).
      const fine = await open('#explorer?slo=20.12345&kw_rngd=3.12345&kw_rtx=0.0001', 1440, 1800)
      await fine.getByRole('button', { name: /^Power and cost/ }).click()
      await fine.waitForTimeout(500)
      const shown = {
        slo: await fine.getByRole('spinbutton', { name: 'SLO · tok/s per user' }).inputValue(),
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
        const page = await open(c.hash)
        await page.getByRole('button', { name: /^Power and cost/ }).click()
        await page.waitForTimeout(400)
        const f = await page.getByRole('spinbutton', { name: 'Rack power · kW' }).evaluate((el) => ({
          value: /** @type {HTMLInputElement} */ (el).value,
          disabled: /** @type {HTMLInputElement} */ (el).disabled,
          why: (el.getAttribute('aria-describedby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent).join(' '),
        }))
        const summary = await page.getByRole('button', { name: 'Power and cost', exact: true }).count()
        seen.push({ name: c.name, want: c.want, ...f, ok: Number(f.value) === c.want && !f.disabled && f.why === 'Used by the rack capacity chart.' && summary === 1 })
        await page.close()
      }
      verdict('rack power: 15 kW by default, an override above zero, else 15, equal to the old page; a working field saying what uses it (Codex 11, D62)',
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
      const view = () => page.evaluate(() => {
        const notes = [...document.querySelectorAll('.side-page-column [data-slot="field-description"], .side-page-column [data-slot="field-error"]')].map((e) => e.textContent ?? '')
        return {
          hash: location.hash,
          length: history.length,
          two: document.querySelector('[data-basis="2"]')?.textContent ?? '',
          column: document.querySelector('.side-page-column')?.textContent ?? '',
          notes,
        }
      })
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
      // "Copy all metrics" on b32 carries the note in its basis lines.
      await page.locator('tr[data-batch="32"] button').first().click()
      await page.locator('tr[data-batch="32"]').getByRole('button', { name: /Copy all metrics/ }).click()
      await page.waitForTimeout(300)
      // @ts-ignore
      const copied = await page.evaluate(() => window.__handed.at(-1) ?? '')
      await shot(page, 'swap-rn16-1440')
      // The next change by the reader drops the note.
      const slo = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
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
          swapped.two.startsWith('RNGD ×8 (×16 not measured) · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 · vLLM 0.12.0') &&
          swapped.column.includes('No run at ×16; ×8 is shown') && once(swapped.two, /not measured\)/g) === 1 &&
          copied.split('\n')[1]?.startsWith('RNGD ×8 (×16 not measured) · furiosa-llm 2026.4.0') === true &&
          !changed.two.includes('not measured)') && !changed.column.includes('×16') &&
          back1.hash === '#explorer' &&
          !reloaded.two.includes('not measured)') && !reloaded.column.includes('×16'),
        { start: start.length, swapped: { hash: swapped.hash, length: swapped.length, two: swapped.two, notes: swapped.notes }, copied: copied.split('\n')[1], changed: changed.two, back1: back1.hash, reloaded: { two: reloaded.two, hasNote: reloaded.column.includes('×16') } })

      // Both sides swapped: both said.
      await page.goto(base + `#explorer?model=${G}&counts=hand&rn=16&gn=4`)
      await page.waitForFunction(() => /rn=8/.test(location.hash) && /gn=2/.test(location.hash), null, { timeout: 5000 }).catch(() => {})
      await settle()
      const both = await view()
      await shot(page, 'swap-both-1440')
      verdict('both sides swapped: both rewritten and both said',
        /rn=8/.test(both.hash) && /gn=2/.test(both.hash) &&
          both.two.startsWith('RNGD ×8 (×16 not measured) · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×2 (×4 not measured) · vLLM 0.12.0'),
        { hash: both.hash, two: both.two })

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
          returned.hash === first.hash && returned.two.startsWith('RNGD ×8 · furiosa-llm 2026.4.0 vs RTX PRO 6000 ×1') && drawn.model === G,
        { first: first.hash, other: { hash: other.hash, added: other.length - first.length, two: other.two }, returned: { hash: returned.hash, two: returned.two } })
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
        onVs.join('|') === 'Best per side · TPS/kW|×4|×1' && onReleases.join('|') === '×4' && /counts=hand/.test(written) && /rn=8/.test(written) && /gn=1/.test(written),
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
          await page.waitForFunction(() => document.querySelectorAll('.compare-group-views [data-slot="toggle-group"] [aria-checked="true"]').length >= 2, null, { timeout: 5000 }).catch(() => {})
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
            expectShown.push({ label: 'Device counts', note: undefined, chips: [{ text: 'Same count', pressed: sc === 'same', disabled: false }, { text: 'Best per side · TPS/kW', pressed: sc === 'best', disabled: false }] })
          } else expectShown.push(rowOf(want.model.rows[r === 'rngd' ? 0 : 1]))
        }
        const a = JSON.stringify({ view: shown.view, rows: shown.rows })
        const b = JSON.stringify({ view: want.view, rows: expectShown })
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
      await list.getByRole('combobox', { name: 'Y axis · metric' }).click()
      await list.waitForTimeout(400)
      await shot(list, 'y-list-open-1440')
      await list.getByRole('listbox', { name: 'Y axis · metric' }).evaluate((el) => {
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
        await page.screenshot({ path, fullPage: full })
      }
    }
  } finally {
    await dev.close()
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
})
