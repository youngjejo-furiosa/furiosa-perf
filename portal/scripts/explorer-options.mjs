/// <reference lib="dom" />
// Chart options in the browser (slice 4, plan tasks 3 and 5; D53-D62), and since 14 Dec the chart bar that holds them
// (chart controls placement, option A): Y scale as chips and the rack chart as a switch (feedback round 1, F27) on the
// bar, Scale in its "More" menu, the
// text-only run in Compare on Image + text; the rack chart on the page and rack power as a working field. Run by
// `npm run checks` against the assembled site; on its own, against the Vite dev server on 5181 (harness.mjs
// explorerApp). Exit 1 on any FAIL.
//
//   bar       the chart bar is the chart card's first part (in Panel's own box), above its title with no rule under it
//             and the head 24 px under it (layout B2, L10), named "Chart
//             controls": Y axis · metric, X axis, Y scale, Rack chart, "More", then Export at its end; the column holds
//             no chart control; on Output TPS "More" opens by pointer, Enter and Space and closes with Esc, focus back on it, and
//             opening it writes nothing to the address; the bar is not sticky (it moves with the page)
//   panels    (layout B2 task 3, L2-L4, L7) on the default view and with the formula panel: every card of the main column
//             is the kit's default Card, its fill computing to --ui-color-surface-muted, its title a level-2 heading at
//             16 px; no rule in a card's bar or head; the plot has no fill of its own and a marker's ring is its card's
//             fill; the column is 352 px and the chart card 1,008 px at 1440
//   fit       at 1440 the bar is one row, its items level on their bottom edge, nothing in it cut; on Image + text the
//             text-only run's Select fits the column. Prints whether the bar is one row at 1280 too (not a check)
//   address   Log, Linear, Per 8-card server and As measured each replace the address (no Back step), the default
//             removes its key, and each survives a reload, drawn as chosen
//   more      (feedback round 1, F15) "More" is drawn exactly where Scale applies: Output TPS, Total TPS and Power, on
//             each of the ten Y entries opened with scale=8card, Scale live in it, the asked value kept everywhere;
//             nothing else on the bar moves when it comes or goes (every other control's box, Output TPS against TPS
//             per kW); a press on the Scale group's name keeps focus in the menu and Esc then closes it (K47)
//   disabled  Scale where it does not apply (TPS per kW): since F15 no "More", no Scale row and no reason drawn, the
//             asked value kept in the address and the page's facts; Tab along the bar goes Y scale, Rack chart,
//             Export. The text-only run on Text: not drawn, its asked value kept in the address
//   keep      with Output TPS per 8-card server, choosing TPS per kW takes "More" away and keeps `scale=8card` in the
//             address and the facts, after a reload too; choosing Output TPS again draws it per 8-card server
//   log       Codex 11, read from the drawing: on TPS per kW and on TTFT p50, the y ticks are placed by their logarithm
//             (and on linear by their value), the axis title ends with the kit's words; the blob's points, the
//             multiple, the header's line 2 and the arrow's number equal the linear chart's; a point at zero is left
//             off and the kit's note says how many
//   narrow    at 375 px with "More" open, nothing is wider than the window
//   switch    (feedback round 1, task 11b, F27) the rack chart is a switch named "Rack chart" (its label, tied to it) and
//             no radio group of that name; a click, Space, Enter and a press on the label each flip it; on writes
//             rackview=show and off removes the key, each replacing the address (no Back step), and each is kept on a
//             reload; rackview=hide and an unknown value open off and stay as written; after a flip by keyboard focus
//             stays on the switch with its ring (Codex #12: the ring is required after keyboard activation only); Tab
//             along the bar goes Y scale, Rack chart, then "More" or Export (Codex #7, by accessible name); at 1440 the
//             label's top equals "Y scale"'s and the switch's middle the chips' middle, to 0.5 px, and no bar control
//             moves when it flips; at 375 the item is whole and nothing is wider than the window
//   rack      (task 5) one click on the switch turns the rack chart on with no Back step, and it survives a reload; the
//             rack column beside the curve at 1440, its bars in the blob; changing the SLO and typing a rack power each
//             change the bars and add no Back step, and the typed rack power shows in its field with "kW" (F11);
//             with X as Concurrency the rack column stays and the curve has no guide; on TPS / User with a latency the
//             guide is drawn (D59); the rack switch and the rack power field reached and used by keyboard, with a ring
//   names     (task 5) at 1440, on every rack link of tests/links/explorer.txt (Image + text's two from task 9), no bar's
//             name is cut short
//   racknarrow (task 5) at 375 px with the rack chart on: the rack column under the curve, nothing wider than the window
//   formula   (task 7; D63-D65) "Cost (TCO) or custom…" chosen from the Y list (no Back step) shows the panel with the
//             default formula and an empty chart that says why; typing a parameter and Tab draws its run; a broken
//             formula's message follows what is typed, and once written the chart draws nothing and says why; the name,
//             the formula and the parameters survive a reload and add no Back step; Enter then a blur writes once; the
//             panel's fields in order by keyboard, each with a ring, the chart's Y reachable; each parameter field named
//             by its parameter, hardware and count, and the validity line the formula field's description (Codex 17)
//   sci       (task 7; Codex 5) a parameter typed, pasted and blurred as 1e3, 1e-3, 0, -4 and 0.123456 is written as
//             its number (1e3 never 13) and shown so after a reload; a link holding 1e3 shows 1e3 and draws 1000
//   draft     (task 7; Codex 18) change the shape (a new entry), type a formula, press Back with the field still
//             focused, then leave the field: the entry Back landed on keeps its own address and formula; Forward finds
//             the shape's entry unchanged too; the draft is written nowhere
//   rackdraft (task 13; the slice's code review, finding 4) as `draft`, for rack power, a kit NumberField: change the
//             shape (a new entry), type a rack power, press Back with the field still focused, then leave the field: the
//             entry Back landed on keeps its own address and rack power; Forward finds the shape's entry unchanged too;
//             typed and left on its own entry, it is written there
//   slodraft  (follow-up, 14 Dec) as `rackdraft`, for the SLO field
//   powerdraft (follow-up, 14 Dec) as `rackdraft`, for the RNGD and the RTX PRO 6000 server power fields
//   formulanarrow (task 7) at 375 px with the formula panel shown: nothing wider than the window
//   persist   (task 12) every option and field of this slice, set from the page in one visit (Y scale, the rack chart,
//             Scale, the text-only run, rack power; then Name, Formula and a parameter): no Back step for any; after a
//             reload each is shown as set and is in the address
//   allnarrow (task 12) at 375 px with the rack chart on, the formula panel shown and the Export menu open, all at
//             once: nothing wider than the window, the text the kit draws inside its charts included (K40)
//   keyorder  (task 12; the chart bar, 14 Dec) Tab from the text-only run's Select reaches, in this order and each with
//             a visible ring: that Select, rack power, the bar's Y axis · metric, X axis, Y scale, Rack chart, "More"
//             and Export (Scale, inside "More", is no Tab stop), the formula's Name, Formula and parameter fields, then
//             the Batches bar: its first chip, "More" (named for the custom metric) and "Export CSV" (B2 task 8)
//
//   node scripts/explorer-options.mjs [--base <url>] [--only fold,log] [--shots dir]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, printVerdict, readBasis, run } from './harness.mjs'
import { readLinks } from './explorer-old.mjs'

/** @typedef {import('playwright-core').Page} Page */

const SCALE_REASON = 'Does not apply: used with Output TPS, Total TPS and Power'
// What describes the rack power field: its unit, then the note under Power and cost's rows (feedback round 1, F11).
const RACK_WHY = 'kW Rack power is used by the rack capacity chart.'
const LOG_WORDS = ', LOG SCALE'
const FORMULA_TITLE = 'Cost (TCO) or custom metric'
const CUSTOM_ENTRY = 'Cost (TCO) or custom…'
const NEED_PARAMS = 'Enter every parameter to draw this metric'
const FIX_FORMULA = 'Correct the formula to draw this metric'

await run(async () => {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',') : ['bar', 'panels', 'fit', 'address', 'more', 'disabled', 'keep', 'log', 'narrow', 'switch', 'rack', 'names', 'racknarrow', 'formula', 'sci', 'draft', 'rackdraft', 'slodraft', 'powerdraft', 'formulanarrow', 'persist', 'allnarrow', 'keyorder']
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {string[]} */
  const errors = []

  /** A fresh visit; waits for the chart drawn. @returns {Promise<Page>} */
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000, scale = 1) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale })
    page.on('pageerror', (e) => errors.push(`${hash}: ${e.message}`))
    await page.goto(app.base + hash)
    await drawn(page)
    return page
  }
  const drawn = async (/** @type {Page} */ page) => {
    await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
  }
  const settle = (/** @type {Page} */ page) => page.waitForTimeout(500)
  const query = (/** @type {Page} */ page) => page.evaluate(() => Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] ?? '')))
  const historyLength = (/** @type {Page} */ page) => page.evaluate(() => history.length)
  // The chart bar (chart controls placement, option A) and its "More" menu.
  const bar = (/** @type {Page} */ page) => page.getByRole('toolbar', { name: 'Chart controls' })
  const moreButton = (/** @type {Page} */ page) => bar(page).getByRole('button', { name: 'More', exact: true })
  const moreMenu = (/** @type {Page} */ page) => page.getByRole('menu', { name: 'More' })
  const moreOpen = (/** @type {Page} */ page) => page.evaluate(() => !!document.querySelector('[role="menu"][aria-label="More"]')?.matches(':popover-open'))
  const openMore = async (/** @type {Page} */ page) => {
    if ((await moreButton(page).getAttribute('aria-expanded')) !== 'true') await moreButton(page).click()
    await moreMenu(page).waitFor({ state: 'visible', timeout: 5000 })
    await settle(page)
  }
  const closeMore = async (/** @type {Page} */ page) => {
    if (await moreOpen(page)) await page.keyboard.press('Escape')
    await settle(page)
  }
  // Scale, chosen in "More"; the menu is closed again after.
  const pickScale = async (/** @type {Page} */ page, /** @type {string} */ name) => {
    await openMore(page)
    await moreMenu(page).getByRole('menuitemradio', { name, exact: true }).click()
    await drawn(page)
    await settle(page)
    await closeMore(page)
  }
  /**
   * What the chart's options show, wherever they are drawn: the bar's chip rows (Y scale) and switches (Rack chart, F27,
   * read as the chips were: "On" when checked, else "Off"), the groups of
   * its "More" menu (Scale; read whether the menu is open or not), and the text-only run's Select in Compare. Each with
   * its label, place, pressed or chosen value, whether it is disabled, and its reason.
   */
  const options = (/** @type {Page} */ page) =>
    page.evaluate(() => {
      const toolbar = document.querySelector('[role="toolbar"][aria-label="Chart controls"]')
      const menu = toolbar?.querySelector('[role="menu"][aria-label="More"]')
      /** @type {{ label: string, place: string, kind: string, value: string, disabled: boolean, note: string | null }[]} */
      const rows = []
      for (const f of toolbar?.querySelectorAll('[data-slot="field"]') ?? []) {
        const label = f.querySelector(':scope > label')?.textContent ?? ''
        const sw = /** @type {HTMLButtonElement | null} */ (f.querySelector('[role="switch"]'))
        if (sw) {
          rows.push({
            label,
            place: 'bar',
            kind: 'switch',
            value: sw.getAttribute('aria-checked') === 'true' ? 'On' : 'Off',
            disabled: sw.disabled,
            note: f.querySelector('[data-slot="field-description"]')?.textContent ?? null,
          })
          continue
        }
        const radios = [...f.querySelectorAll('[role="radio"]')]
        if (!radios.length || label === 'X axis') continue
        rows.push({
          label,
          place: 'bar',
          kind: 'chips',
          value: radios.find((r) => r.getAttribute('aria-checked') === 'true')?.textContent ?? '',
          disabled: radios.every((r) => /** @type {HTMLButtonElement} */ (r).disabled),
          note: f.querySelector('[data-slot="field-description"]')?.textContent ?? null,
        })
      }
      for (const group of menu?.querySelectorAll('[role="group"]') ?? []) {
        const items = [...group.querySelectorAll('[role="menuitemradio"]')]
        const why = items[0]?.getAttribute('aria-describedby')
        rows.push({
          label: document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent ?? '',
          place: 'more',
          kind: 'menu',
          value: items.find((r) => r.getAttribute('aria-checked') === 'true')?.textContent ?? '',
          disabled: items.length > 0 && items.every((r) => r.getAttribute('aria-disabled') === 'true'),
          note: why ? (document.getElementById(why)?.textContent ?? null) : null,
        })
      }
      const l = [...document.querySelectorAll('.side-page-column label')].find((x) => x.textContent === 'Text-only run')
      const select = l ? /** @type {HTMLButtonElement | null} */ (document.getElementById(l.getAttribute('for') ?? '')) : null
      if (l && select)
        rows.push({ label: 'Text-only run', place: 'compare', kind: 'select', value: select.querySelector('[data-slot="select-value"]')?.textContent ?? '', disabled: select.disabled, note: null })
      return { rows, menuOpen: !!menu?.matches(':popover-open') }
    })
  const rowOf = async (/** @type {Page} */ page, /** @type {string} */ label) => (await options(page)).rows.find((r) => r.label === label)

  try {
    // ---- bar -------------------------------------------------------------------------------------------------------
    if (parts.includes('bar')) {
      const page = await open('#explorer?y=out')
      const place = await page.evaluate(() => {
        const t = /** @type {HTMLElement} */ (document.querySelector('[role="toolbar"][aria-label="Chart controls"]'))
        const card = t.closest('[data-slot="card"]')
        const h2 = card?.querySelector('h2')
        const end = t.querySelector(':scope > .view-bar-end')
        const column = document.querySelector('.side-page-column')
        // Panel's box for the bar (B2): the card's first child, holding the toolbar and nothing else.
        const box = t.parentElement
        const header = card?.querySelector(':scope > [data-slot="card-header"]')
        return {
          inChartCard: !!card?.querySelector('[data-facts]'),
          first: !!box && card?.firstElementChild === box && box.classList.contains('panel-bar') && box.children.length === 1,
          // No rule between the bar and the head: the head follows the bar's box straight away, and nothing in the box
          // or the head is a separator.
          noRule: box?.nextElementSibling === header && ![box, header].some((e) => e?.querySelector('[data-slot="separator"], hr')),
          barToHead: header ? +(header.getBoundingClientRect().top - t.getBoundingClientRect().bottom).toFixed(1) : null,
          aboveTitle: !!h2 && t.getBoundingClientRect().bottom <= h2.getBoundingClientRect().top,
          along: [...t.querySelectorAll('label, [data-slot="dropdown-menu-trigger"]')].map((e) => (e.matches('label') ? e.textContent : `[${e.textContent}]`)),
          endIsExport: end?.querySelector('[data-slot="dropdown-menu-trigger"]')?.textContent === 'Export' && t.lastElementChild === end,
          columnHolds: ['Y axis · metric', 'X axis', 'Y scale', 'Rack chart', 'Chart options', 'Scale', 'Export'].filter((w) =>
            [...(column?.querySelectorAll('label, h2, button') ?? [])].some((e) => e.textContent?.trim() === w || e.textContent?.startsWith(`${w}`) && w === 'Chart options')),
          position: [getComputedStyle(t).position, getComputedStyle(/** @type {Element} */ (card)).position],
        }
      })
      const before = { q: await query(page), h: await historyLength(page) }
      await moreButton(page).click()
      await settle(page)
      const clickOpen = await moreOpen(page)
      await page.keyboard.press('Escape')
      await settle(page)
      const escClosed = !(await moreOpen(page))
      const focusBack = await page.evaluate(() => document.activeElement?.textContent === 'More')
      await moreButton(page).focus()
      await page.keyboard.press('Enter')
      await settle(page)
      const enterOpen = await moreOpen(page)
      await page.keyboard.press('Escape')
      await settle(page)
      await page.keyboard.press('Space')
      await settle(page)
      const spaceOpen = await moreOpen(page)
      await page.keyboard.press('Escape')
      await settle(page)
      const after = { q: await query(page), h: await historyLength(page) }
      // Not sticky: it moves with the main area (the app layout's region from feedback round 1; the page before).
      const top0 = await bar(page).evaluate((t) => t.getBoundingClientRect().top)
      await page.evaluate(() => (document.querySelector('[data-region="main"]') ?? document.scrollingElement)?.scrollBy(0, 300))
      await page.waitForTimeout(300)
      const top1 = await bar(page).evaluate((t) => t.getBoundingClientRect().top)
      await page.close()
      verdict('the chart bar: first in the chart card, above its title with no rule under it and the head 24 px under it; Y axis · metric, X axis, Y scale, Rack chart, More, Export at its end; the column holds no chart control; not sticky',
        place.inChartCard && place.first && place.noRule && place.barToHead !== null && Math.abs(place.barToHead - 24) <= 0.5 && place.aboveTitle && place.endIsExport && place.columnHolds.length === 0 &&
          place.along.join('|') === 'Y axis · metric|X axis|Y scale|Rack chart|[More]|[Export]' && Math.abs(top0 - top1 - 300) < 1,
        { ...place, moved: top0 - top1 })
      verdict('"More": pointer, Enter and Space open it, Esc closes it with focus back on its button; opening writes nothing to the address',
        clickOpen && escClosed && focusBack && enterOpen && spaceOpen && JSON.stringify(before) === JSON.stringify(after),
        { clickOpen, escClosed, focusBack, enterOpen, spaceOpen, address: [before, after] })
    }

    // ---- panels ----------------------------------------------------------------------------------------------------
    // B2 task 3. The fill wanted is the kit's token as this page resolves it, not a colour written here.
    if (parts.includes('panels')) {
      for (const [name, hash, titles] of /** @type {const} */ ([
        ['default view', '#explorer', 2],
        ['with the formula panel', '#explorer?y=custom&fy=a&p.a.RNGD.4=1e3&p.a.RTX-PRO-6000.2=1e-3', 3],
      ])) {
        const page = await open(hash)
        const m = await page.evaluate(() => {
          const resolve = (/** @type {string} */ token) => {
            const p = document.createElement('span')
            p.style.backgroundColor = `var(${token})`
            document.querySelector('.side-page-main')?.append(p)
            const c = getComputedStyle(p).backgroundColor
            p.remove()
            return c
          }
          const want = resolve('--ui-color-surface-muted')
          const clear = (/** @type {string} */ c) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c)
          const cards = [...document.querySelectorAll('.side-page-main [data-slot="card"]')].map((card) => {
            const h2 = card.querySelector('h2')
            const content = card.querySelector(':scope > [data-slot="card-content"]')
            // Every rule outside the card's content: its bar and its head (the menus' own separators, in their
            // lists, are not on the card).
            const rules = [...card.querySelectorAll('[data-slot="separator"], hr, [role="separator"]')].filter((r) => !content?.contains(r) && !r.closest('[role="menu"], [role="listbox"]'))
            const plot = card.querySelector('[data-slot="pareto-chart"] svg')
            /** @type {string[]} */
            const plotOwn = []
            for (let e = plot; e && e !== card; e = e.parentElement) {
              const c = getComputedStyle(e).backgroundColor
              if (!clear(c)) plotOwn.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${c}`)
            }
            const marker = card.querySelector('.ui-chart-marker')
            return {
              title: h2?.textContent?.slice(0, 40) ?? null,
              variant: card.getAttribute('data-variant'),
              fill: getComputedStyle(card).backgroundColor,
              titleSize: h2 ? getComputedStyle(h2).fontSize : null,
              level: h2 ? 2 : null,
              rules: rules.length,
              plotOwn,
              ring: marker ? getComputedStyle(marker).stroke : null,
              width: +card.getBoundingClientRect().width.toFixed(1),
            }
          })
          // The column's cards' track: the column's box less the frame's side its region keeps on the left (feedback round
          // 1, F2).
          const body = document.querySelector('.side-page-column .portal-column-body')
          const side = body ? parseFloat(getComputedStyle(body).paddingLeft) : 0
          return { want, cards, column: +((document.querySelector('.side-page-column')?.getBoundingClientRect().width ?? 0) - side).toFixed(1) }
        })
        await page.close()
        const chart = m.cards[0]
        const ok = m.cards.length === titles &&
          m.cards.every((c) => c.variant === 'default' && c.fill === m.want && c.titleSize === '16px' && c.rules === 0 && c.plotOwn.length === 0) &&
          !!chart && (name !== 'default view' || (chart.ring === m.want && chart.width === 1008)) && m.column === 352
        verdict(`the panels, ${name}: ${titles} raised cards (--ui-color-surface-muted), 16 px titles, no rule in a bar or head, no plot fill, ${name === 'default view' ? "a marker's ring the card's fill, the chart card 1,008 px, " : ''}the column 352 px`, ok, m)
      }
    }

    // ---- fit -------------------------------------------------------------------------------------------------------
    if (parts.includes('fit')) {
      const measure = (/** @type {Page} */ page) =>
        page.evaluate(() => {
          const t = /** @type {HTMLElement} */ (document.querySelector('[role="toolbar"][aria-label="Chart controls"]'))
          const items = [...t.children].filter((e) => !e.matches('[role="menu"]'))
          const bottoms = items.map((e) => Math.round(e.getBoundingClientRect().bottom))
          const cut = [...t.querySelectorAll('[data-slot="toggle-group"], [data-slot="select-trigger"], [data-slot="dropdown-menu-trigger"], [role="radio"], [role="switch"], label')]
            .filter((e) => e.scrollWidth > e.clientWidth + 0.5 || e.getBoundingClientRect().right > t.getBoundingClientRect().right + 0.5)
            .map((e) => e.textContent)
          return { rows: new Set(bottoms).size, bottoms, height: Math.round(t.getBoundingClientRect().height), cut }
        })
      const page = await open('#explorer?y=out')
      const wide = await measure(page)
      await page.close()
      const narrower = await open('#explorer?y=out', 1280, 1000)
      const at1280 = await measure(narrower)
      await narrower.close()
      verdict('at 1440 the chart bar is one row, its items level on their bottom edge, nothing in it cut', wide.rows === 1 && wide.cut.length === 0, wide)
      console.log(`      (not a check) at 1280 the bar is ${at1280.rows} row${at1280.rows === 1 ? '' : 's'}, ${at1280.height} px tall: ${JSON.stringify(at1280)}`)
      const image = await open('#explorer?task=image-text&model=s4-image')
      const m = await image.evaluate(() => {
        const l = [...document.querySelectorAll('.side-page-column label')].find((x) => x.textContent === 'Text-only run')
        const g = /** @type {HTMLElement | null} */ (l ? document.getElementById(l.getAttribute('for') ?? '') : null)
        // Its card's content edge, inside the card's padding (B2 task 4: the column's body has none).
        const card = /** @type {HTMLElement | null} */ (g?.closest('[data-slot="card"]') ?? null)
        const right = card ? card.getBoundingClientRect().left + card.clientLeft + card.clientWidth - parseFloat(getComputedStyle(card).paddingRight) : -Infinity
        return g ? { fits: g.scrollWidth <= g.clientWidth + 0.5 && g.getBoundingClientRect().right <= right + 0.5, width: Math.round(g.scrollWidth), room: Math.round(right - g.getBoundingClientRect().left) } : null
      })
      await image.close()
      verdict('on Image + text the text-only run is a Select in the column, and it fits the column', m?.fits === true, m)
    }

    // ---- address ---------------------------------------------------------------------------------------------------
    if (parts.includes('address')) {
      /** @type {unknown[]} */
      const seen = []
      let ok = true
      for (const [start, label, chip, key, value, title] of /** @type {const} */ ([
        ['#explorer', 'Y scale', 'Log', 'yscale', 'log', /, LOG SCALE$/],
        ['#explorer?y=out', 'Scale', 'Per 8-card server', 'scale', '8card', / · PER 8-CARD SERVER$/],
      ])) {
        const page = await open(start)
        const h0 = await historyLength(page)
        // Y scale on the bar; Scale in its "More" menu.
        if (label === 'Scale') await pickScale(page, chip)
        else {
          await page.getByRole('radiogroup', { name: label }).getByRole('radio', { name: chip, exact: true }).click()
          await drawn(page)
          await settle(page)
        }
        const q1 = await query(page)
        const h1 = await historyLength(page)
        await page.reload()
        await drawn(page)
        const reloaded = await rowOf(page, label)
        const yTitle = await page.evaluate(() => document.querySelectorAll('[data-facts] .ui-pareto-chart-axis-title')[1]?.textContent ?? '')
        const blob = await page.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}'))
        // The default chosen again removes the key, and adds no Back step either.
        const other = label === 'Y scale' ? 'Linear' : 'As measured'
        if (label === 'Scale') await pickScale(page, other)
        else {
          await page.getByRole('radiogroup', { name: label }).getByRole('radio', { name: other, exact: true }).click()
          await drawn(page)
          await settle(page)
        }
        const q2 = await query(page)
        const h2 = await historyLength(page)
        const one = q1[key] === value && h1 === h0 && reloaded?.value === chip && title.test(yTitle) &&
          (key === 'yscale' ? blob.yScale === 'log' : blob.scale === '8card') && !(key in q2) && h2 === h0
        ok &&= one
        seen.push({ start, chip, q1, history: [h0, h1, h2], reloaded: reloaded?.value, yTitle, blob: [blob.yScale, blob.scale], q2 })
        await page.close()
      }
      verdict('Log and Per 8-card server each replace the address (no Back step), survive a reload drawn as chosen, and the default chosen again removes the key', ok, seen)
    }

    // ---- more (feedback round 1, F15) -----------------------------------------------------------------------------
    // "More" is drawn exactly where Scale applies (dependsOn.deviceCount: Output TPS, Total TPS and Power), on every
    // entry of the Y list, each opened from its address; where it is drawn, Scale in it is live. Nothing else on the
    // bar moves when it comes or goes: every other control's box is the same on Output TPS as on TPS per kW.
    if (parts.includes('more')) {
      const ys = ['tps_kw', 'tpw', 'out', 'total', 'ttft50', 'ttft99', 'tpot50', 'tpot99', 'power', 'custom']
      const CUSTOM_Y = 'y=custom&fy=a&p.a.RNGD.4=1e3&p.a.RTX-PRO-6000.2=1e-3'
      /** @type {Record<string, unknown>} */
      const seen = {}
      /** @type {Record<string, { what: string, box: number[] }[]>} */
      const places = {}
      for (const y of ys) {
        const page = await open(`#explorer?${y === 'custom' ? CUSTOM_Y : `y=${y}`}&scale=8card`)
        const drawnMore = (await moreButton(page).count()) === 1
        const scale = drawnMore ? (await openMore(page), await rowOf(page, 'Scale')) : undefined
        if (drawnMore) await closeMore(page)
        const blob = await page.evaluate(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}'))
        seen[y] = { more: drawnMore, scale: scale ? { value: scale.value, disabled: scale.disabled } : null, asked: blob.options?.scale, q: (await query(page)).scale }
        if (y === 'out' || y === 'tps_kw')
          places[y] = await bar(page).evaluate((t) =>
            // Export is found by its words, wherever it is drawn.
            [...t.querySelectorAll('[data-slot="select-trigger"], [role="radiogroup"], [role="switch"], label'), ...[...t.querySelectorAll('[data-slot="dropdown-menu-trigger"]')].filter((e) => e.textContent === 'Export')].map((e) => {
              const r = e.getBoundingClientRect()
              // Named by its part, not its words (the Y trigger shows the metric, which differs on purpose).
              return { what: e.matches('label') ? `label ${e.textContent}` : `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, box: [r.left, r.top, r.width, r.height] }
            }),
          )
        await page.close()
      }
      const want = new Set(['out', 'total', 'power'])
      const rule = ys.every((y) => {
        const v = /** @type {{ more: boolean, scale: { value: string, disabled: boolean } | null, asked: string, q: string }} */ (seen[y])
        return v.more === want.has(y) && (!v.more || (v.scale?.value === 'Per 8-card server' && v.scale.disabled === false)) && v.asked === '8card' && v.q === '8card'
      })
      verdict('more "More" is drawn exactly on Output TPS, Total TPS and Power of the ten Y entries (custom included), Scale live in it; scale=8card asked and kept in the address on all ten (F15)', rule, seen)
      const a = places.out ?? []
      const b = places.tps_kw ?? []
      const still = a.length === 9 && a.length === b.length && a.every((x, i) => x.what === b[i]?.what && x.box.every((v, k) => Math.abs(v - (b[i]?.box[k] ?? NaN)) <= 0.01))
      verdict('more nothing else on the bar moves when "More" comes or goes: Y axis · metric, X axis, Y scale, Rack chart and Export in the same boxes on Output TPS and TPS per kW (0.01 px)', still, { out: a, tpsKw: b })
      // K47 (kit 0.1.3): a press on what cannot be chosen in the menu, here the Scale group's name, keeps the menu's
      // keys. On kit 0.1.2 it moved focus out of the menu to the page, where Esc no longer reached it, until a stand-in
      // in view-bar.tsx kept the press from moving focus; 0.1.3's panel takes that focus itself (its tabindex -1).
      {
        const page = await open('#explorer?y=out')
        await openMore(page)
        const name = await moreMenu(page).getByText('Scale', { exact: true }).boundingBox()
        if (name) await page.mouse.click(name.x + name.width / 2, name.y + name.height / 2)
        await settle(page)
        const pressed = { open: await moreOpen(page), focusInMenu: await page.evaluate(() => !!document.activeElement?.closest('[role="menu"][aria-label="More"]')) }
        await page.keyboard.press('Escape')
        await settle(page)
        const escaped = { open: await moreOpen(page), focus: await page.evaluate(() => document.activeElement?.textContent ?? null) }
        verdict('more a press on the Scale group\'s name in "More" keeps focus in the menu, and Esc then closes it with focus back on its button (K47)',
          !!name && pressed.open && pressed.focusInMenu && !escaped.open && escaped.focus === 'More', { pressedAt: name, pressed, escaped })
        await page.close()
      }
    }

    // ---- disabled --------------------------------------------------------------------------------------------------
    // Since feedback round 1 (F15) Scale where it does not apply is not drawn at all: no "More", no greyed group, no
    // reason on the page (Codex #17 on the round's plan: the visibility assertion migrated, the asked value checked on
    // its own). The asked value stays in the address and the page's facts.
    if (parts.includes('disabled')) {
      const page = await open('#explorer?scale=8card&overlay=text')
      const { rows } = await options(page)
      const q0 = await query(page)
      const shown = await page.evaluate((why) => ({ more: [...document.querySelectorAll('[role="toolbar"][aria-label="Chart controls"] [data-slot="dropdown-menu-trigger"]')].some((b) => b.textContent === 'More'), menu: !!document.querySelector('[role="menu"][aria-label="More"]'), reason: (document.body.textContent ?? '').includes(why) }), SCALE_REASON)
      const asked = await page.evaluate(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').options?.scale)
      // Tab along the bar: Y scale, Rack chart (a switch named by its label, F27), Export.
      await page.getByRole('radiogroup', { name: 'Y scale' }).getByRole('radio', { name: 'Linear', exact: true }).focus()
      /** @type {string[]} */
      const tabs = []
      for (let i = 0; i < 2; i++) {
        await page.keyboard.press('Tab')
        tabs.push(await page.evaluate(() => {
          const a = document.activeElement
          if (a?.getAttribute('role') === 'switch') return `switch ${(a.id && document.querySelector(`label[for="${a.id}"]`)?.textContent) || ''}`
          const group = a?.closest('[role="radiogroup"]')
          const name = group ? document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent ?? '' : ''
          return `${name ? `${name}: ` : ''}${a?.textContent?.trim() ?? ''}`
        }))
      }
      const q1 = await query(page)
      await page.close()
      verdict('Scale where it does not apply (TPS per kW, scale=8card): no "More", no Scale row and no reason drawn; scale=8card kept in the address and the page\'s facts; Tab along the bar goes Rack chart, Export (F15)',
        !shown.more && !shown.menu && !shown.reason && !rows.some((r) => r.label === 'Scale') && q0.scale === '8card' && q1.scale === '8card' && asked === '8card' && tabs.join(' | ') === 'switch Rack chart | Export',
        { shown, rows: rows.map((r) => r.label), q: [q0.scale, q1.scale], asked, tabs })
      verdict('the text-only run on Text: not drawn anywhere, its asked value kept in the address',
        !rows.some((r) => r.label === 'Text-only run') && q0.overlay === 'text' && q1.overlay === 'text', { rows: rows.map((r) => r.label), overlay: q1.overlay })
    }

    // ---- keep ------------------------------------------------------------------------------------------------------
    // The plan's gate for F15: scale=8card survives a metric change to one where Scale does not apply, and a reload
    // there; back on Output TPS it is drawn per 8-card server again, Scale live in "More".
    if (parts.includes('keep')) {
      const page = await open('#explorer?y=out&scale=8card')
      const pick = async (/** @type {string} */ name) => {
        await page.getByRole('combobox', { name: 'Y axis · metric' }).click()
        await page.getByRole('option', { name, exact: true }).click()
        await drawn(page)
        await settle(page)
      }
      const look = async () => ({
        q: await query(page),
        more: (await moreButton(page).count()) === 1,
        asked: await page.evaluate(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').options?.scale),
        title: await page.evaluate(() => document.querySelectorAll('[data-facts] .ui-pareto-chart-axis-title')[1]?.textContent ?? ''),
      })
      await pick('TPS per kW')
      const gone = await look()
      await page.reload()
      await drawn(page)
      await settle(page)
      const reloaded = await look()
      await pick('Output TPS')
      const back = { ...(await look()), row: (await openMore(page), await rowOf(page, 'Scale')) }
      await closeMore(page)
      await page.close()
      const kept = (/** @type {{ q: Record<string, string>, more: boolean, asked: string, title: string }} */ x) => x.q.scale === '8card' && (x.q.y ?? 'tps_kw') === 'tps_kw' && !x.more && x.asked === '8card' && !/8-CARD/.test(x.title)
      verdict('keep choosing TPS per kW takes "More" away and keeps scale=8card in the address and the facts, after a reload too; Output TPS again is drawn per 8-card server, Scale live in "More"',
        kept(gone) && kept(reloaded) && back.q.scale === '8card' && back.q.y === 'out' && back.more && back.row?.disabled === false && back.row.value === 'Per 8-card server' && / · PER 8-CARD SERVER$/.test(back.title),
        { gone, reloaded, back })
    }

    // ---- log (Codex 11) --------------------------------------------------------------------------------------------
    if (parts.includes('log')) {
      // What the drawing shows: the y ticks (value, baseline), the Y axis title, the arrow's number, the kit's note, and
      // the blob and line 2.
      // Line 2 from the basis blob (B2 task 2), and line 2 as drawn: both must be the same on log and on linear (the
      // plan's Codex review, #8: the visible comparison keeps a check of its own).
      const read = async (/** @type {Page} */ page) => {
        const basis = await readBasis(page)
        const seen = await page.evaluate(() => {
          const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
          const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
          const ticks = [...svg.querySelectorAll('.ui-pareto-chart-tick[text-anchor="end"]')].map((t) => ({ at: Number(t.getAttribute('y')), value: Number((t.textContent ?? '').replace(/,/g, '')) }))
          return {
            ticks,
            title: svg.querySelectorAll('.ui-pareto-chart-axis-title')[1]?.textContent ?? '',
            numbers: [...svg.querySelectorAll('.ui-pareto-chart-multiplier')].map((t) => t.textContent),
            note: svg.querySelector('.ui-pareto-chart-note')?.textContent ?? null,
            facts: JSON.parse(host.dataset.facts ?? '{}'),
          }
        })
        return { ...seen, two: basis?.lines[1] ?? '', twoDrawn: basis?.drawn.lines[1] ?? '', differs: basis?.differs ?? ['no chart'] }
      }
      // How far the ticks sit from a straight line in f(value), in px.
      const misfit = (/** @type {{ at: number, value: number }[]} */ t, /** @type {(v: number) => number} */ f) => {
        const a = t[0], b = t[t.length - 1]
        if (!a || !b || t.length < 3) return Infinity
        const per = (b.at - a.at) / (f(b.value) - f(a.value))
        return Math.max(...t.map((x) => Math.abs(a.at + (f(x.value) - f(a.value)) * per - x.at)))
      }
      for (const [name, y] of /** @type {const} */ ([['TPS per kW', ''], ['TTFT p50', 'y=ttft50&']])) {
        const linPage = await open(`#explorer?${y}`.replace(/[?&]$/, ''))
        const lin = await read(linPage)
        await linPage.close()
        const logPage = await open(`#explorer?${y}yscale=log`)
        const log = await read(logPage)
        if (shots) await logPage.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]').screenshot({ path: join(shots, `log-${y ? 'ttft50' : 'tps-kw'}-1440.png`) })
        await logPage.close()
        const placed = { log: [misfit(log.ticks, Math.log10), misfit(log.ticks, (v) => v)], linear: [misfit(lin.ticks, (v) => v), misfit(lin.ticks, Math.log10)] }
        const same = JSON.stringify(log.facts.series) === JSON.stringify(lin.facts.series) && log.facts.multiple === lin.facts.multiple &&
          JSON.stringify(log.facts.callout) === JSON.stringify(lin.facts.callout) && log.two === lin.two && log.twoDrawn === lin.twoDrawn &&
          log.differs.length === 0 && lin.differs.length === 0 && JSON.stringify(log.numbers) === JSON.stringify(lin.numbers)
        verdict(`log on ${name} (Codex 11): the y ticks placed by their logarithm, the title with the kit's words; on linear by their value; points, multiple, line 2 and the arrow as on linear`,
          placed.log[0] < 1 && placed.log[1] > 10 && placed.linear[0] < 1 && log.ticks.every((t) => t.value > 0) && log.title.endsWith(LOG_WORDS) && !lin.title.includes('LOG') &&
            log.facts.yScale === 'log' && lin.facts.yScale === 'linear' && same,
          { placed, logTicks: log.ticks.map((t) => t.value), linTicks: lin.ticks.map((t) => t.value), titles: [lin.title, log.title], numbers: [lin.numbers, log.numbers], same, differs: [...lin.differs, ...log.differs] })
      }
      // A point at zero (s4-formula: RTX PRO 6000 ×2 recorded 0 W at b1) is left off a log axis, and the kit says so.
      const page = await open('#explorer?model=s4-formula&y=power&yscale=log')
      const zero = await read(page)
      await page.close()
      const atOrBelow = zero.facts.series.flatMap((/** @type {{ points: number[][] }} */ s) => s.points.filter((p) => (p[2] ?? 1) <= 0)).length
      verdict('log with a point at zero: the kit leaves it off and its note under the plot says how many (D57)',
        atOrBelow > 0 && new RegExp(`^${atOrBelow} points? not shown`).test(zero.note ?? ''), { atOrBelow, note: zero.note })
    }

    // ---- narrow ----------------------------------------------------------------------------------------------------
    if (parts.includes('narrow')) {
      const page = await open('#explorer?y=out&scale=8card', 375, 800)
      await bar(page).scrollIntoViewIfNeeded()
      await openMore(page)
      const menuShown = await moreOpen(page)
      const r = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('body *')]
          .filter((e) => {
            const b = e.getBoundingClientRect()
            return b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5) && getComputedStyle(e).visibility !== 'hidden' &&
              !e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
          })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }))
      if (shots) await page.screenshot({ path: join(shots, 'more-open-375.png') })
      await page.close()
      verdict('at 375 px with "More" open, nothing is wider than the window', menuShown && r.width <= 375 && r.wide.length === 0, { menuShown, ...r })
    }

    // ---- rack (task 5) -------------------------------------------------------------------------------------------
    // What the rack column holds: its blob (D80), heading, lines, the bars' names as the kit drew them, and where it
    // sits against the curve.
    const rackOf = (/** @type {Page} */ page) =>
      page.evaluate(() => {
        const col = /** @type {HTMLElement | null} */ (document.querySelector('[data-rack]'))
        const curve = document.querySelector('[data-facts]')?.getBoundingClientRect()
        const box = col?.getBoundingClientRect()
        return {
          on: !!col,
          facts: col ? JSON.parse(col.dataset.rack ?? 'null') : null,
          // Words, with the narrow no-break space between a number and its unit read as a space (B2 task 6).
          heading: col ? (col.querySelector('h3')?.textContent ?? '').replace(/\u202F/g, ' ') : null,
          lines: [...(col?.querySelectorAll('[data-rack-line]') ?? [])].map((l) => (l.textContent ?? '').replace(/\u202F/g, ' ')),
          names: [...(col?.querySelectorAll('.ui-bar-chart-label') ?? [])].map((t) => t.textContent ?? ''),
          bars: col?.querySelectorAll('.ui-bar-chart-bar').length ?? 0,
          beside: !!(curve && box && box.left >= curve.right - 0.5 && Math.abs(box.top - curve.top) < 120),
          under: !!(curve && box && box.top >= curve.bottom - 0.5),
          guides: document.querySelectorAll('[data-facts] .ui-pareto-chart-guide').length,
        }
      })
    const waitRack = (/** @type {Page} */ page) =>
      page.waitForFunction(() => !!document.querySelector('[data-rack]:not([aria-busy]) [data-slot="bar-chart"] svg, [data-rack] [data-rack-empty]'), null, { timeout: 15000 })
    const barsOf = (/** @type {any} */ r) => JSON.stringify((r.facts?.bars ?? []).map((/** @type {any} */ b) => [b.run, b.users, b.servers, b.perServer, b.ge]))
    // ---- switch (feedback round 1, task 11b, F27) -----------------------------------------------------------------
    // The rack chart's on/off is the kit's Switch, named by its label. Read by role and accessible name, as a reader
    // meets it (the driver's getByRole computes the name), never by the kit's classes.
    if (parts.includes('switch')) {
      const sw = (/** @type {Page} */ page) => page.getByRole('switch', { name: 'Rack chart', exact: true })
      const isFocused = (/** @type {import('playwright-core').Locator} */ l) => l.evaluate((e) => e === document.activeElement).catch(() => false)
      // The switch as it stands: checked, focused, its keyboard ring (the kit's focus shadow, read once its transition
      // has run), and the address and history.
      const look = async (/** @type {Page} */ page) => {
        await page.waitForTimeout(400)
        const el = await sw(page).evaluate((e) => {
          const cs = getComputedStyle(e)
          return {
            checked: e.getAttribute('aria-checked'),
            focused: e === document.activeElement,
            visible: e.matches(':focus-visible'),
            ring: cs.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(cs.boxShadow),
          }
        })
        return { ...el, q: await query(page), h: await historyLength(page), rack: (await page.locator('[data-rack]').count()) === 1 }
      }
      const isOn = (/** @type {Awaited<ReturnType<typeof look>>} */ x) => x.checked === 'true' && x.q.rackview === 'show' && x.rack
      const isOff = (/** @type {Awaited<ReturnType<typeof look>>} */ x) => x.checked === 'false' && !('rackview' in x.q) && !x.rack

      // Role and name: one switch named "Rack chart", no radio group of that name, no "Off" or "On" on the bar.
      try {
        const page = await open('#explorer')
        const seen = {
          switches: await sw(page).count(),
          inBar: await bar(page).getByRole('switch').count(),
          radioGroup: await page.getByRole('radiogroup', { name: 'Rack chart' }).count(),
          words: await bar(page).evaluate((t) => [...t.querySelectorAll('*')].filter((e) => e.children.length === 0 && /^(On|Off)$/.test((e.textContent ?? '').trim())).length),
          // The label is the switch's own: a <label for> pointing at it (read in the bar, so an untied label reads false
          // and does not wait for a switch of that name).
          tied: await bar(page).evaluate((t) => {
            const l = [...t.querySelectorAll('label')].find((x) => x.textContent === 'Rack chart')
            const target = l?.htmlFor ? document.getElementById(l.htmlFor) : null
            return target?.getAttribute('role') === 'switch'
          }),
        }
        await page.close()
        verdict('switch the rack chart is one switch on the bar named "Rack chart" by its label, with no radio group of that name and no "Off" or "On" written (F27)',
          seen.switches === 1 && seen.inBar === 1 && seen.radioGroup === 0 && seen.words === 0 && seen.tied, seen)
      } catch (e) {
        verdict('switch role and name', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }

      // Each way to flip it, one after another on one page: a click, a press on the label, Space, Enter. On writes
      // rackview=show and off removes the key, each a replace (no Back step); after a flip by keyboard focus stays on
      // the switch with its ring (Codex #12: the ring is asked after keyboard activation only, so it is not read after
      // a pointer press). Each state is kept on a reload.
      try {
        const page = await open('#explorer')
        const s0 = await look(page)
        await sw(page).click()
        const byClick = await look(page)
        await page.locator('[role="toolbar"][aria-label="Chart controls"] label', { hasText: /^Rack chart$/ }).click()
        const byLabel = await look(page)
        await sw(page).focus()
        await page.keyboard.press('Space')
        const bySpace = await look(page)
        await page.reload()
        await drawn(page)
        const reloadedOn = await look(page)
        await sw(page).focus()
        await page.keyboard.press('Enter')
        const byEnter = await look(page)
        await page.reload()
        await drawn(page)
        const reloadedOff = await look(page)
        await page.close()
        const h = s0.h
        const flips = isOff(s0) && isOn(byClick) && isOff(byLabel) && isOn(bySpace) && isOff(byEnter) && [byClick, byLabel, bySpace, byEnter].every((x) => x.h === h)
        verdict('switch a click, a press on its label, Space and Enter each flip it: on writes rackview=show and draws the rack chart, off removes the key and the chart, each with no Back step',
          flips, { s0, byClick, byLabel, bySpace, byEnter })
        verdict('switch after a flip by Space or Enter, focus stays on the switch with its keyboard ring (Codex #12)',
          [bySpace, byEnter].every((x) => x.focused && x.visible && x.ring), { bySpace, byEnter })
        verdict('switch on and off are each kept on a reload', isOn(reloadedOn) && reloadedOn.h === h && isOff(reloadedOff), { reloadedOn, reloadedOff })
      } catch (e) {
        verdict('switch the four ways to flip it', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }

      // rackview=hide and an unknown value: off, and the address stays as written (nothing rewrites it).
      try {
        /** @type {Record<string, unknown>} */
        const seen = {}
        let ok = true
        for (const v of ['hide', 'sideways']) {
          const page = await open(`#explorer?rackview=${v}`)
          await page.waitForTimeout(800)
          const x = await look(page)
          await page.close()
          seen[v] = x
          ok &&= x.checked === 'false' && x.q.rackview === v && !x.rack
        }
        verdict('switch rackview=hide and an unknown value open off and stay as written in the address', ok, seen)
      } catch (e) {
        verdict('switch rackview=hide and an unknown value', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }

      // Tab along the bar (Codex #7, by accessible name): Y scale's chips, Rack chart, then Export on TPS per kW and
      // "More" on Output TPS.
      try {
        /** @type {Record<string, unknown>} */
        const seen = {}
        let ok = true
        for (const [y, next] of /** @type {const} */ ([['tps_kw', 'Export'], ['out', 'More']])) {
          const page = await open(`#explorer?y=${y}`)
          await page.getByRole('radiogroup', { name: 'Y scale', exact: true }).getByRole('radio', { name: 'Linear', exact: true }).focus()
          await page.keyboard.press('Tab')
          const one = await isFocused(sw(page))
          await page.keyboard.press('Tab')
          const two = await isFocused(bar(page).getByRole('button', { name: next, exact: true }))
          await page.keyboard.press('Shift+Tab')
          const back = await isFocused(sw(page))
          await page.keyboard.press('Shift+Tab')
          const yScale = await isFocused(page.getByRole('radiogroup', { name: 'Y scale', exact: true }).getByRole('radio', { checked: true }))
          await page.close()
          seen[y] = { rackChart: one, [next]: two, backToSwitch: back, backToYScale: yScale }
          ok &&= one && two && back && yScale
        }
        verdict('switch Tab along the bar goes Y scale, Rack chart, then Export (TPS per kW) or More (Output TPS), and Shift+Tab back, each found by its accessible name (Codex #7)', ok, seen)
      } catch (e) {
        verdict('switch Tab along the bar', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }

      // Where it sits, at 1440: its label level with "Y scale"'s, its middle with the chips' middle (0.5 px); and no
      // control on the bar moves when it flips (0.01 px), on TPS per kW and on Output TPS (with "More").
      try {
        const boxes = (/** @type {Page} */ page) =>
          bar(page).evaluate((t) => {
            const labelOf = (/** @type {string} */ w) => [...t.querySelectorAll('label')].find((l) => l.textContent === w)
            const r = (/** @type {Element | null | undefined} */ e) => {
              const b = e?.getBoundingClientRect()
              return b ? { top: b.top, mid: b.top + b.height / 2, box: [b.left, b.top, b.width, b.height] } : null
            }
            const yScaleLabel = labelOf('Y scale')
            const chips = t.querySelector(`[role="radiogroup"][aria-labelledby="${yScaleLabel?.id}"]`)
            const sw = t.querySelector('[role="switch"]')
            const all = [...t.querySelectorAll('[data-slot="select-trigger"], [role="radiogroup"], [role="switch"], label, [data-slot="dropdown-menu-trigger"]')].map((e) => ({
              what: e.matches('label') ? `label ${e.textContent}` : `${e.getAttribute('role') ?? e.getAttribute('data-slot')} ${e.getAttribute('aria-label') ?? (e.matches('[data-slot="dropdown-menu-trigger"]') ? e.textContent : '')}`,
              box: r(e)?.box,
            }))
            return { yScaleLabel: r(yScaleLabel), rackLabel: r(labelOf('Rack chart')), chips: r(chips), sw: r(sw), all }
          })
        /** @type {Record<string, unknown>} */
        const seen = {}
        let ok = true
        for (const y of ['tps_kw', 'out']) {
          const page = await open(`#explorer?y=${y}`)
          const off = await boxes(page)
          await sw(page).click()
          await waitRack(page)
          await page.waitForTimeout(400)
          const on = await boxes(page)
          await page.close()
          const level = !!off.yScaleLabel && !!off.rackLabel && Math.abs(off.yScaleLabel.top - off.rackLabel.top) <= 0.5
          const middle = !!off.chips && !!off.sw && Math.abs(off.chips.mid - off.sw.mid) <= 0.5
          const still = off.all.length > 0 && off.all.length === on.all.length && off.all.every((x, i) => x.what === on.all[i]?.what && (x.box ?? []).every((v, k) => Math.abs(v - (on.all[i]?.box?.[k] ?? NaN)) <= 0.01))
          seen[y] = { labelTops: [off.yScaleLabel?.top, off.rackLabel?.top], middles: [off.chips?.mid, off.sw?.mid], switchBox: off.sw?.box, still, controls: off.all.length }
          ok &&= level && middle && still
        }
        verdict('switch at 1440 its label\'s top equals "Y scale"\'s and its middle the chips\' middle (0.5 px); no bar control moves when it flips (0.01 px), on TPS per kW and Output TPS', ok, seen)
      } catch (e) {
        verdict('switch at 1440', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }

      // At 375: the item (label and switch) whole, inside the window and the bar, and nothing wider than the window,
      // off and on.
      try {
        /** @type {Record<string, unknown>} */
        const seen = {}
        let ok = true
        for (const hash of ['#explorer', '#explorer?y=out&rackview=show']) {
          const page = await open(hash, 375, 800)
          if (hash.includes('rackview=show')) await waitRack(page)
          await bar(page).scrollIntoViewIfNeeded()
          const m = await page.evaluate(() => {
            const t = /** @type {HTMLElement} */ (document.querySelector('[role="toolbar"][aria-label="Chart controls"]'))
            const s = /** @type {HTMLElement} */ (t.querySelector('[role="switch"]'))
            const item = /** @type {HTMLElement} */ (s.closest('[data-slot="field"]'))
            const label = item.querySelector(':scope > label')
            const tb = t.getBoundingClientRect()
            const inside = (/** @type {Element | null} */ e) => {
              const b = e?.getBoundingClientRect()
              return !!b && b.width > 0 && b.left >= Math.max(0, tb.left) - 0.5 && b.right <= Math.min(innerWidth, tb.right) + 0.5
            }
            return {
              whole: inside(item) && inside(s) && inside(label) && item.scrollWidth <= item.clientWidth + 0.5,
              oneItem: !!label && label.getAttribute('for') === s.id,
              // The label above the switch, in the same item: the item wraps as one.
              stacked: !!label && label.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 0.5,
              width: document.documentElement.scrollWidth,
              wide: [...document.querySelectorAll('body *')]
                .filter((e) => {
                  const b = e.getBoundingClientRect()
                  return b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5) && getComputedStyle(e).visibility !== 'hidden' &&
                    !e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
                })
                .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
            }
          })
          await page.close()
          seen[hash] = m
          ok &&= m.whole && m.oneItem && m.stacked && m.width <= 375 && m.wide.length === 0
        }
        verdict('switch at 375 the Rack chart item (label above switch) is whole inside the bar and the window, and nothing is wider than the window, off and on', ok, seen)
      } catch (e) {
        verdict('switch at 375', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`)
      }
    }

    if (parts.includes('rack')) {
      // One click switches it on, with no Back step; it survives a reload.
      const page = await open('#explorer')
      const off = await rackOf(page)
      const h0 = await historyLength(page)
      await page.getByRole('switch', { name: 'Rack chart', exact: true }).click()
      await waitRack(page)
      await settle(page)
      const on = { q: await query(page), h: await historyLength(page), rack: await rackOf(page) }
      await page.reload()
      await drawn(page)
      await waitRack(page)
      const reloaded = { q: await query(page), rack: await rackOf(page) }
      verdict('the rack chart: one click on its switch turns it on (rackview=show, no Back step), beside the curve at 1440 with its bars; it survives a reload',
        !off.on && on.q.rackview === 'show' && on.h === h0 && on.rack.on && on.rack.beside && on.rack.bars > 0 && (on.rack.facts?.bars ?? []).length === on.rack.bars &&
          on.rack.heading === 'Users per rack at 20 tok/s per user' && reloaded.q.rackview === 'show' && reloaded.rack.on && barsOf(reloaded.rack) === barsOf(on.rack),
        { off: off.on, q: on.q, history: [h0, on.h], beside: on.rack.beside, bars: on.rack.bars, heading: on.rack.heading, lines: on.rack.lines, reloaded: reloaded.q })

      // The SLO changes the bars, with a replace.
      const slo = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
      const hS = await historyLength(page)
      const before = await rackOf(page)
      await slo.fill('30')
      await slo.press('Enter')
      await page.waitForFunction(() => location.hash.includes('slo=30'))
      await waitRack(page)
      await settle(page)
      const at30 = { q: await query(page), h: await historyLength(page), rack: await rackOf(page) }
      verdict('changing the SLO changes the bars and the heading, and adds no Back step',
        at30.q.slo === '30' && at30.h === hS && at30.rack.facts?.slo === 30 && barsOf(at30.rack) !== barsOf(before) && at30.rack.heading === 'Users per rack at 30 tok/s per user',
        { q: at30.q, history: [hS, at30.h], before: barsOf(before), after: barsOf(at30.rack), heading: at30.rack.heading })

      // Rack power typed: the bars change, a replace, and its field (always open, F11) shows it with "kW".
      const field = page.getByRole('spinbutton', { name: 'Rack power' })
      const fieldState = await field.evaluate((el) => ({
        disabled: /** @type {HTMLInputElement} */ (el).disabled,
        why: (el.getAttribute('aria-describedby') ?? '').split(' ').map((i) => document.getElementById(i)?.textContent).join(' '),
      }))
      const hR = await historyLength(page)
      const at15 = await rackOf(page)
      await field.fill('20')
      await field.press('Enter')
      await page.waitForFunction(() => location.hash.includes('rack=20'))
      await waitRack(page)
      await settle(page)
      const at20 = { q: await query(page), h: await historyLength(page), rack: await rackOf(page) }
      // The row as drawn: the figure, then "kW" (F11).
      const closedRow = await field.evaluate((el) => `${/** @type {HTMLInputElement} */ (el).value} ${el.closest('.ui-field')?.querySelector('.server-power-unit')?.textContent ?? ''}`)
      // An emptied field removes the key: 15 again.
      await field.fill('')
      await field.press('Enter')
      await page.waitForFunction(() => !/[?&]rack=/.test(location.hash))
      await waitRack(page)
      await settle(page)
      const emptied = { q: await query(page), h: await historyLength(page), rack: await rackOf(page) }
      const servers = (/** @type {any} */ r) => (r.facts?.bars ?? []).map((/** @type {any} */ b) => b.servers)
      verdict('rack power is a working field (D62): typed, the bars change, no Back step, its field shows it with "kW" (F11); emptied, the key goes and 15 kW shows',
        !fieldState.disabled && fieldState.why === RACK_WHY && at20.q.rack === '20' && at20.h === hR && at20.rack.facts?.rackKw === 20 &&
          JSON.stringify(servers(at20.rack)) !== JSON.stringify(servers(at15)) && at20.rack.lines[0] === '20 kW rack, filled with whole 8-card servers' &&
          closedRow === '20 kW' && !('rack' in emptied.q) && emptied.h === hR && emptied.rack.facts?.rackKw === 15,
        { fieldState, q: at20.q, history: [hR, at20.h, emptied.h], servers: [servers(at15), servers(at20.rack)], line: at20.rack.lines[0], closedRow, emptied: emptied.q })
      await page.close()

      // X as Concurrency: the rack column stays, the curve has no guide. A latency on TPS / User: the guide is drawn.
      const conc = await open('#explorer?rackview=show&x=conc')
      await waitRack(conc)
      const c = await rackOf(conc)
      await conc.close()
      const lat = await open('#explorer?rackview=show&y=ttft50')
      await waitRack(lat)
      const l = await rackOf(lat)
      await lat.close()
      const latOff = await open('#explorer?y=ttft50')
      const lo = await rackOf(latOff)
      await latOff.close()
      verdict('with X as Concurrency the rack column stays and the curve has no guide; on TPS / User the guide is drawn with a latency while the rack chart is on (D59), and not with it off',
        c.on && c.bars > 0 && c.guides === 0 && l.on && l.guides > 0 && lo.guides === 0, { conc: { on: c.on, bars: c.bars, guides: c.guides }, latency: l.guides, latencyOff: lo.guides })

      // Keyboard: Tab from Y scale reaches the rack switch with a ring; Space turns it on (F27). In Power and cost,
      // Tab reaches rack power after the four server power fields; typing and Enter writes it.
      const kb = await open('#explorer')
      await kb.getByRole('radiogroup', { name: 'Y scale' }).getByRole('radio', { name: 'Linear', exact: true }).focus()
      await kb.keyboard.press('Tab')
      // The ring is drawn after a short transition, as explorer-layout's keyboard part waits for it.
      const ringOn = () => kb.waitForTimeout(200).then(() => kb.evaluate(() => {
        const el = /** @type {HTMLElement} */ (document.activeElement)
        const ring = (/** @type {Element | null} */ e) => {
          if (!e) return false
          const st = getComputedStyle(e)
          return (st.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(st.boxShadow)) || (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0 && st.outlineColor !== 'rgba(0, 0, 0, 0)')
        }
        const label = (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.textContent?.trim() || ''
        return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${label}`, ring: ring(el) || ring(el.closest('.ui-input-group') ?? el.parentElement), visible: el.matches(':focus-visible') }
      }))
      const rowStop = await ringOn()
      await kb.keyboard.press('Space')
      await waitRack(kb).catch(() => {})
      await settle(kb)
      const kq = await query(kb)
      await kb.getByRole('spinbutton', { name: 'H200' }).focus()
      await kb.keyboard.press('Tab')
      const fieldStop = await ringOn()
      await kb.keyboard.press('ControlOrMeta+a')
      await kb.keyboard.type('13')
      await kb.keyboard.press('Enter')
      await kb.waitForFunction(() => location.hash.includes('rack=13'), null, { timeout: 5000 }).catch(() => {})
      const kq2 = await query(kb)
      await kb.close()
      verdict('keyboard: Tab reaches the rack switch with a visible ring and Space turns it on; Tab from H200 reaches rack power with a ring, and typing and Enter writes it',
        rowStop.what === 'switch Rack chart' && rowStop.ring && rowStop.visible && kq.rackview === 'show' && fieldStop.what === 'spinbutton Rack power' && fieldStop.ring && kq2.rack === '13',
        { rowStop, q: kq, fieldStop, q2: kq2 })
    }

    // ---- names (task 5): no bar's name cut short at 1440 ---------------------------------------------------------
    if (parts.includes('names')) {
      // Image + text's two rack links too, since task 9 (Codex 1 on the build).
      const links = readLinks(undefined, { slice: 4 }).filter((x) => /[?&]rackview=show/.test(x.new))
      /** @type {unknown[]} */
      const cut = []
      for (const link of links) {
        const page = await open(link.new)
        await waitRack(page)
        await settle(page)
        const r = await rackOf(page)
        if (r.names.some((n) => n.endsWith('…'))) cut.push({ link: link.name, names: r.names })
        await page.close()
      }
      verdict('at 1440, on every rack link, every bar\'s name is drawn whole (none cut short with "…")', links.length >= 16 && cut.length === 0, { links: links.length, cut })
    }

    // ---- racknarrow (task 5) ---------------------------------------------------------------------------------------
    if (parts.includes('racknarrow')) {
      const page = await open('#explorer?rackview=show', 375, 800)
      await waitRack(page)
      const r = await rackOf(page)
      const wide = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('body *')]
          .filter((e) => {
            const b = e.getBoundingClientRect()
            return b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5) && getComputedStyle(e).visibility !== 'hidden' &&
              !e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
          })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }))
      if (shots) await fullShot(page, { path: join(shots, 'rack-375.png') })
      await page.close()
      verdict('at 375 px with the rack chart on: the rack column under the curve, nothing wider than the window',
        r.on && r.under && !r.beside && wide.width <= 375 && wide.wide.length === 0, { under: r.under, ...wide })
    }

    // ---- the formula panel (task 7) -------------------------------------------------------------------------------
    /** What the panel and the chart show: the fields' values, the validity line, the parameter fields, the chart's words and blob. */
    const panelOf = (/** @type {Page} */ page) =>
      page.evaluate((title) => {
        const card = [...document.querySelectorAll('[data-slot="card"]')].find((c) => c.querySelector('h2')?.textContent === title)
        const field = (/** @type {string} */ label) => {
          const l = [...(card?.querySelectorAll('label') ?? [])].find((x) => x.textContent === label)
          return /** @type {HTMLInputElement | null} */ (l?.htmlFor ? document.getElementById(l.htmlFor) : null)?.value ?? null
        }
        const host = /** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))
        const facts = JSON.parse(host?.dataset.facts ?? '{}')
        return {
          shown: !!card,
          name: field('Name'),
          formula: field('Formula · y ='),
          validity: card?.querySelector('[data-formula-validity]')?.textContent ?? null,
          params: [...(card?.querySelectorAll('input[data-param]') ?? [])].map((i) => [i.getAttribute('data-param'), /** @type {HTMLInputElement} */ (i).value]),
          chartText: host?.querySelector('[data-slot="pareto-chart"]')?.textContent ?? '',
          drawn: (facts.series ?? []).filter((/** @type {any} */ x) => x.points.length > 0).map((/** @type {any} */ x) => x.run.split('_')[0]),
          y: JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').y,
          axis: [...(host?.querySelectorAll('.ui-pareto-chart-axis-title') ?? [])].map((t) => t.textContent)[1] ?? null,
        }
      }, FORMULA_TITLE)
    const waitFacts = (/** @type {Page} */ page, /** @type {(f: any) => boolean} */ test) =>
      page.waitForFunction((src) => {
        const f = JSON.parse(/** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))?.dataset.facts ?? '{}')
        return new Function('f', `return (${src})(f)`)(f)
      }, test.toString(), { timeout: 5000 }).catch(() => {})
    const reloadDrawn = async (/** @type {Page} */ page) => {
      await page.reload()
      await drawn(page)
      await settle(page)
    }

    if (parts.includes('formula')) {
      const page = await open('#explorer')
      const h0 = await historyLength(page)
      // The Y list: "Cost (TCO) or custom…" is an entry like any other, chosen by pointer.
      // A click that scrolls the column would close the list the kit opens (K27): scrolled into view first.
      const yList = page.getByRole('combobox', { name: 'Y axis · metric' })
      await yList.scrollIntoViewIfNeeded()
      await yList.click()
      const entry = page.getByRole('option', { name: CUSTOM_ENTRY, exact: true })
      const entryDisabled = await entry.getAttribute('aria-disabled')
      await entry.click()
      await page.waitForFunction(() => location.hash.includes('y=custom'), null, { timeout: 5000 }).catch(() => {})
      await drawn(page)
      await settle(page)
      const chosen = { q: await query(page), h: await historyLength(page), p: await panelOf(page) }
      verdict('"Cost (TCO) or custom…" is chosen from the Y list by pointer, replacing the address (no Back step): the panel shows the default formula, and the empty chart says why',
        entryDisabled !== 'true' && chosen.q.y === 'custom' && chosen.h === h0 && chosen.p.shown && chosen.p.name === 'Custom' && chosen.p.formula === 'out / n * 8 / a' &&
          chosen.p.validity === 'The formula is valid.' && chosen.p.chartText.includes(NEED_PARAMS) && chosen.p.drawn.length === 0 && chosen.p.axis === 'CUSTOM',
        { entryDisabled, q: chosen.q, historyAdded: chosen.h - h0, panel: chosen.p })

      // A parameter typed, then Tab: written (a replace) and its run drawn.
      const rngd = page.getByRole('textbox', { name: 'a for RNGD ×4', exact: true })
      await rngd.click()
      await page.keyboard.type('3')
      const midEdit = await query(page)
      await page.keyboard.press('Tab')
      await waitFacts(page, (f) => f.series?.some((/** @type {any} */ x) => x.points.length > 0))
      await settle(page)
      const typed = { q: await query(page), h: await historyLength(page), p: await panelOf(page) }
      verdict('typing a parameter writes nothing until the field is left; Tab writes it with no Back step, and its run is drawn while the other still says nothing',
        midEdit['p.a.RNGD.4'] === undefined && typed.q['p.a.RNGD.4'] === '3' && typed.h === h0 && JSON.stringify(typed.p.drawn) === '["RNGD"]',
        { midEdit: midEdit['p.a.RNGD.4'] ?? null, q: typed.q, historyAdded: typed.h - h0, drawn: typed.p.drawn })

      // A broken formula: its message as it is typed, before it is written; Enter writes it; the chart draws nothing
      // and says why. Then a blur writes nothing more (Enter then blur, once).
      const formula = page.getByRole('textbox', { name: 'Formula · y =', exact: true })
      await formula.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('out / (n * 8')
      const typing = { p: await panelOf(page), q: await query(page) }
      await page.keyboard.press('Enter')
      await waitFacts(page, (f) => (f.series ?? []).every((/** @type {any} */ x) => x.points.length === 0))
      await settle(page)
      const afterEnter = await page.evaluate(() => location.hash)
      await page.keyboard.press('Tab')
      await settle(page)
      const broken = { p: await panelOf(page), q: await query(page), h: await historyLength(page), hash: await page.evaluate(() => location.hash) }
      verdict('a broken formula: the old message follows what is typed before it is written; Enter writes it as typed (no Back step) and a blur after writes nothing more; the chart draws nothing and says why',
        typing.p.validity === 'The formula is not valid: expected ) at the end' && typing.q.fy === undefined && broken.q.fy === 'out / (n * 8' &&
          broken.hash === afterEnter && broken.h === h0 && broken.p.drawn.length === 0 && broken.p.chartText.includes(FIX_FORMULA) && broken.p.validity === 'The formula is not valid: expected ) at the end',
        { typing: typing.p.validity, fyWhileTyping: typing.q.fy ?? null, q: broken.q, sameAfterBlur: broken.hash === afterEnter, historyAdded: broken.h - h0, chart: broken.p.chartText.slice(-60) })

      // Name and formula written, then a reload: everything as written, still no Back step.
      await formula.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('out * a')
      await page.keyboard.press('Tab')
      const name = page.getByRole('textbox', { name: 'Name', exact: true })
      await name.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('Tokens per dollar')
      await page.keyboard.press('Enter')
      await page.getByRole('textbox', { name: 'a for RTX PRO 6000 ×2', exact: true }).fill('6.5')
      await page.getByRole('textbox', { name: 'a for RTX PRO 6000 ×2', exact: true }).press('Enter')
      await settle(page)
      const written = { q: await query(page), h: await historyLength(page) }
      await reloadDrawn(page)
      const reloaded = { p: await panelOf(page), q: await query(page), h: await historyLength(page) }
      verdict('the name, the formula and the parameters survive a reload, and none added a Back step; the axis is named by the name',
        written.q.fname === 'Tokens per dollar' && written.q.fy === 'out * a' && written.q['p.a.RTX-PRO-6000.2'] === '6.5' && written.h === h0 &&
          reloaded.p.name === 'Tokens per dollar' && reloaded.p.formula === 'out * a' && JSON.stringify(reloaded.p.params) === JSON.stringify([['p.a.RNGD.4', '3'], ['p.a.RTX-PRO-6000.2', '6.5']]) &&
          reloaded.p.axis === 'TOKENS PER DOLLAR' && JSON.stringify(reloaded.p.drawn) === '["RNGD","RTX-PRO-6000"]' && reloaded.h === h0,
        { q: written.q, historyAdded: written.h - h0, reloaded: reloaded.p })

      // Keyboard: the panel's fields in order, each with a ring; and the chart's Y is reachable.
      const ring = () => page.waitForTimeout(200).then(() => page.evaluate(() => {
        const el = /** @type {HTMLElement} */ (document.activeElement)
        const st = getComputedStyle(el)
        const ringed = (st.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(st.boxShadow)) || (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0)
        const label = el.getAttribute('aria-label') ?? ((el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.textContent?.trim() || '')
        return { what: `${el.getAttribute('role') ?? el.tagName.toLowerCase()} ${label}`, ring: ringed, visible: el.matches(':focus-visible') }
      }))
      await name.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const stops = [await ring()]
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Tab')
        stops.push(await ring())
      }
      const yTrigger = page.getByRole('combobox', { name: 'Y axis · metric' })
      await yTrigger.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      const yStop = await ring()
      const want = ['input Name', 'input Formula · y =', 'input a for RNGD ×4', 'input a for RTX PRO 6000 ×2']
      verdict('keyboard: the panel’s Name, Formula and parameter fields in that order, each with a visible ring; the chart’s Y list reached with a ring',
        JSON.stringify(stops.map((x) => x.what)) === JSON.stringify(want) && stops.every((x) => x.ring && x.visible) && yStop.what.startsWith('combobox Y axis') && yStop.ring,
        { stops, yStop })

      // The accessibility tree (Codex 17): each parameter field named by its parameter, hardware and count; the
      // formula's field described by its validity line.
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = /** @type {{ nodes: any[] }} */ (await cdp.send('Accessibility.getFullAXTree'))
      const named = nodes.filter((n) => n.role?.value === 'textbox').map((n) => [n.name?.value ?? '', n.description?.value ?? ''])
      verdict('the accessibility tree names each parameter field by its parameter, hardware and count, and gives the formula field its validity line as its description (Codex 17)',
        named.some(([n]) => n === 'a for RNGD ×4') && named.some(([n]) => n === 'a for RTX PRO 6000 ×2') && named.some(([n, d]) => n === 'Formula · y =' && d === 'The formula is valid.'),
        named)
      await page.close()
    }

    // ---- sci (Codex 5): scientific notation and the other numbers a parameter takes ------------------------------
    if (parts.includes('sci')) {
      const page = await open('#explorer?y=custom&fy=out+*+a')
      const field = page.getByRole('textbox', { name: 'a for RNGD ×4', exact: true })
      /** @type {Record<string, unknown>} */
      const seen = {}
      for (const [text, want, how] of /** @type {const} */ ([['1e3', '1000', 'typed'], ['1e-3', '0.001', 'typed'], ['1e3', '1000', 'pasted'], ['0', '0', 'typed'], ['-4', '-4', 'typed'], ['0.123456', '0.123456', 'typed'], ['abc', '0.123456', 'typed']])) {
        await field.click()
        await page.keyboard.press('ControlOrMeta+a')
        if (how === 'pasted') await page.keyboard.insertText(text)
        else await page.keyboard.type(text)
        // Left by a click elsewhere: a blur.
        await page.locator('main h1').click()
        await settle(page)
        const q = await query(page)
        await reloadDrawn(page)
        const after = (await panelOf(page)).params.find(([k]) => k === 'p.a.RNGD.4')?.[1] ?? null
        seen[`${how} ${text}`] = { address: q['p.a.RNGD.4'] ?? null, afterReload: after, ok: q['p.a.RNGD.4'] === want && after === want }
      }
      await page.close()
      // A link holding 1e3: shown as written, read as 1000 (the curve is out × 1000).
      const link = await open('#explorer?y=custom&fy=a&p.a.RNGD.4=1e3&p.a.RTX-PRO-6000.2=1e-3')
      const lp = await panelOf(link)
      const ys = await link.evaluate(() => JSON.parse(/** @type {HTMLElement} */ (document.querySelector('[data-facts]')).dataset.facts ?? '{}').series.map((/** @type {any} */ x) => [...new Set(x.points.map((/** @type {number[]} */ p) => p[2]))]))
      await link.close()
      verdict('a parameter typed, pasted and blurred as 1e3, 1e-3, 0, -4 and 0.123456 is written as its number (1e3 never 13) and shown so after a reload; text that is no number writes nothing; a link holding 1e3 and 1e-3 shows them as written and draws 1000 and 0.001 (Codex 5)',
        Object.values(seen).every((x) => /** @type {any} */ (x).ok) && JSON.stringify(lp.params) === JSON.stringify([['p.a.RNGD.4', '1e3'], ['p.a.RTX-PRO-6000.2', '1e-3']]) && JSON.stringify(ys) === '[[1000],[0.001]]',
        { seen, link: lp.params, ys })
    }

    // ---- rackdraft, slodraft, powerdraft: a number field typed and not written, then Back -------------------------
    // Rack power (task 13), and the SLO and the server power fields (follow-up, 14 Dec): each a kit NumberField that
    // keeps what is typed until the field is left, also across a Back.
    const DRAFTS = [
      // Power and cost is always open (feedback round 1, F11): every field is typed into straight away.
      { part: 'rackdraft', name: 'Codex review finding 4: … a rack power', label: 'Rack power', typed: '25', key: 'rack' },
      { part: 'slodraft', name: 'follow-up 14 Dec: … the SLO', label: 'SLO · tok/s per user', typed: '35', key: 'slo' },
      { part: 'powerdraft', name: 'follow-up 14 Dec: … RNGD’s server power', label: 'RNGD', typed: '4.5', key: 'kw_rngd' },
      { part: 'powerdraft', name: 'follow-up 14 Dec: … RTX PRO 6000’s server power', label: 'RTX PRO 6000', typed: '7.5', key: 'kw_rtx' },
    ]
    for (const d of DRAFTS.filter((x) => parts.includes(x.part))) {
      const page = await open('#explorer')
      const start = await page.evaluate(() => location.hash)
      const s0 = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      const other = s0.shapes.find((/** @type {string} */ x) => x !== s0.shape)
      await page.getByRole('combobox', { name: 'Shape · ISL / OSL' }).click()
      await page.getByRole('option', { name: other, exact: true }).click()
      await page.waitForFunction((x) => location.hash.includes(`scen=${encodeURIComponent(x)}`), other)
      await drawn(page)
      await settle(page)
      const shaped = await page.evaluate(() => location.hash)
      const h1 = await historyLength(page)
      const field = page.getByRole('spinbutton', { name: d.label, exact: true })
      await field.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type(d.typed)
      // Back with the field still focused, then leave the field: a late blur.
      await page.evaluate(() => history.back())
      await page.waitForFunction((x) => location.hash === x, start, { timeout: 5000 }).catch(() => {})
      await settle(page)
      const focusedAfterBack = await page.evaluate(() => document.activeElement?.getAttribute('role') === 'spinbutton' || document.activeElement?.tagName === 'INPUT')
      await page.locator('main h1').click()
      await settle(page)
      const landed = await page.evaluate(() => location.hash)
      await page.goForward()
      await page.waitForFunction((x) => location.hash === x, shaped, { timeout: 5000 }).catch(() => {})
      await settle(page)
      const forward = { hash: await page.evaluate(() => location.hash), h: await historyLength(page) }
      // The same field typed and left on its own entry is written there (the fix must not stop a plain edit).
      await field.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type(d.typed)
      await page.locator('main h1').click()
      await settle(page)
      const kept = await query(page)
      await page.close()
      const has = (/** @type {string} */ h) => new URLSearchParams(h.split('?')[1] ?? '').has(d.key)
      verdict(`${d.name.replace('…', 'shape changed (a new entry),')} typed and not written, Back with the field focused, then the field left: Back’s entry keeps its own address; Forward finds the shape’s entry unchanged; ${d.typed} is written nowhere; typed and left on its own entry, it is written there`,
        landed === start && !has(landed) && forward.hash === shaped && !has(forward.hash) && forward.h === h1 && kept[d.key] === d.typed,
        { start, landed, shaped, forward: forward.hash, focusedAfterBack, historyChanged: forward.h - h1, kept: kept[d.key] ?? null })
    }

    // ---- draft (Codex 18): a formula typed and not written, then Back ----------------------------------------------
    if (parts.includes('draft')) {
      const page = await open('#explorer?y=custom&p.a.RNGD.4=3')
      const start = await page.evaluate(() => location.hash)
      const s0 = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      const other = s0.shapes.find((/** @type {string} */ x) => x !== s0.shape)
      await page.getByRole('combobox', { name: 'Shape · ISL / OSL' }).click()
      await page.getByRole('option', { name: other, exact: true }).click()
      await page.waitForFunction((x) => location.hash.includes(`scen=${encodeURIComponent(x)}`), other)
      await drawn(page)
      await settle(page)
      const shaped = await page.evaluate(() => location.hash)
      const h1 = await historyLength(page)
      const formula = page.getByRole('textbox', { name: 'Formula · y =', exact: true })
      await formula.click()
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.type('out * 2')
      // Back with the field still focused, then leave the field: a late blur.
      await page.evaluate(() => history.back())
      await page.waitForFunction((x) => location.hash === x, start, { timeout: 5000 }).catch(() => {})
      await settle(page)
      // The field is still focused after Back (so leaving it is a late blur), showing the address's formula again.
      const focusedAfterBack = await page.evaluate(() => {
        const el = /** @type {HTMLInputElement | null} */ (document.activeElement)
        const label = el?.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : null
        return label === 'Formula · y =' ? el?.value ?? null : null
      })
      await page.locator('main h1').click()
      await settle(page)
      const landed = { hash: await page.evaluate(() => location.hash), p: await panelOf(page) }
      await page.goForward()
      await page.waitForFunction((x) => location.hash === x, shaped, { timeout: 5000 }).catch(() => {})
      await settle(page)
      const forward = { hash: await page.evaluate(() => location.hash), p: await panelOf(page), h: await historyLength(page) }
      await page.close()
      verdict('Codex 18: shape changed (a new entry), a formula typed and not written, Back with the field focused, then the field left: Back’s entry keeps its own address and formula; Forward finds the shape’s entry unchanged; the draft is written nowhere',
        landed.hash === start && landed.p.formula === 'out / n * 8 / a' && forward.hash === shaped && forward.p.formula === 'out / n * 8 / a' && forward.h === h1 && focusedAfterBack === 'out / n * 8 / a',
        { start, landed: landed.hash, landedFormula: landed.p.formula, shaped, forward: forward.hash, forwardFormula: forward.p.formula, focusedAfterBack, historyChanged: forward.h - h1 })
    }

    // ---- formulanarrow ---------------------------------------------------------------------------------------------
    if (parts.includes('formulanarrow')) {
      const page = await open('#explorer?y=custom&fy=out+*+a+%2F+b&p.a.RNGD.4=3&p.a.RTX-PRO-6000.2=6.5', 375, 800)
      const p = await panelOf(page)
      const wide = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('body *')]
          .filter((e) => {
            const b = e.getBoundingClientRect()
            return b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5) && getComputedStyle(e).visibility !== 'hidden' &&
              !e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
          })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }))
      if (shots) {
        const card = page.locator('[data-formula-panel]').locator('xpath=ancestor::*[@data-slot="card"][1]')
        await card.scrollIntoViewIfNeeded()
        await fullShot(page, { path: join(shots, 'formula-375.png') })
      }
      await page.close()
      verdict('at 375 px with the formula panel shown (two parameters): nothing wider than the window', p.shown && wide.width <= 375 && wide.wide.length === 0, wide)
    }

    // ---- task 12 ---------------------------------------------------------------------------------------------------
    /** Elements wider than the window, outside the kit's own sideways scroll areas. */
    // With svg false, the page's own boxes; with svg true, what the kit draws inside its charts (since the pinned kit
    // wraps a long legend name, K40, chart text past the window fails `allnarrow`).
    const tooWide = (/** @type {Page} */ page, svg = false) =>
      page.evaluate((inSvg) => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('body *')]
          .filter((e) => (inSvg ? e.closest('svg') !== null : e.closest('svg') === null || e.tagName.toLowerCase() === 'svg'))
          .filter((e) => {
            const b = e.getBoundingClientRect()
            return b.width > 0 && (b.right > innerWidth + 0.5 || b.left < -0.5) && getComputedStyle(e).visibility !== 'hidden' &&
              !e.closest('[data-export-stage]') && !e.parentElement?.closest('.ui-scroll-area[data-orientation="horizontal"], .ui-table-container')
          })
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }), svg)
    const chip = (/** @type {Page} */ page, /** @type {string} */ group, /** @type {string} */ name) => page.getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true })

    if (parts.includes('persist')) {
      // The options and rack power, on Image + text with Y as Output TPS (so Scale and the text-only run both apply).
      const page = await open('#explorer?task=image-text&model=s4-image&y=out')
      const h0 = await historyLength(page)
      await chip(page, 'Y scale', 'Log').click()
      await settle(page)
      await page.getByRole('switch', { name: 'Rack chart', exact: true }).click()
      await settle(page)
      await pickScale(page, 'Per 8-card server')
      // The kit's Select closes on a scroll that moves its trigger (K27): scrolled into view first, opened again if shut.
      const overlay = page.getByRole('combobox', { name: 'Text-only run' })
      const option = page.getByRole('listbox', { name: 'Text-only run' }).getByRole('option', { name: 'Same text length', exact: true })
      for (let i = 0; i < 3; i++) {
        await overlay.scrollIntoViewIfNeeded()
        await page.waitForTimeout(200)
        await overlay.click()
        if (await option.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)) break
      }
      await option.click()
      await settle(page)
      const rack = page.getByRole('spinbutton', { name: 'Rack power' })
      await rack.fill('20')
      await rack.press('Enter')
      await page.waitForFunction(() => location.hash.includes('rack=20'))
      await settle(page)
      const h1 = await historyLength(page)
      const q1 = await query(page)
      await page.reload()
      await drawn(page)
      await settle(page)
      const rows = Object.fromEntries((await options(page)).rows.map((r) => [r.label, r.value]))
      const after = { q: await query(page), rows, yScale: await page.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').yScale), rackShown: (await page.locator('[data-rack]').count()) === 1 }
      const rackValue = await rack.inputValue()
      await page.close()
      const want = { yscale: 'log', rackview: 'show', scale: '8card', overlay: 'text', rack: '20' }
      const okOptions = h1 === h0 && Object.entries(want).every(([k, v]) => q1[k] === v && after.q[k] === v) &&
        rows['Y scale'] === 'Log' && rows['Rack chart'] === 'On' && rows['Scale'] === 'Per 8-card server' && rows['Text-only run'] === 'Same text length' &&
        after.yScale === 'log' && after.rackShown && rackValue === '20'
      verdict('persist the four options and rack power, set from the page: no Back step; after a reload each shows as set and is in the address', okOptions, { history: [h0, h1], q: q1, after, rackValue })

      // The formula's Name, Formula and a parameter.
      const f = await open('#explorer?y=custom&p.a.RNGD.4=3&p.a.RTX-PRO-6000.2=6.5')
      const g0 = await historyLength(f)
      const name = f.getByRole('textbox', { name: 'Name' })
      await name.fill('Tokens per dollar')
      await name.press('Tab')
      const formula = f.getByRole('textbox', { name: /^Formula/ })
      await formula.fill('out * a')
      await formula.press('Enter')
      await f.waitForFunction(() => location.hash.includes('fy='))
      const param = f.locator('input[data-param="p.a.RNGD.4"]')
      await param.fill('2')
      await param.press('Tab')
      await f.waitForFunction(() => location.hash.includes('p.a.RNGD.4=2'))
      await settle(f)
      const g1 = await historyLength(f)
      await f.reload()
      await drawn(f)
      await settle(f)
      const fq = await query(f)
      const shown = { name: await name.inputValue(), formula: await formula.inputValue(), param: await param.inputValue(), title: await f.evaluate(() => [...document.querySelectorAll('[data-facts] .ui-pareto-chart-axis-title')].map((t) => t.textContent)[1]) }
      await f.close()
      verdict('persist the formula\'s Name, Formula and a parameter, typed and left: no Back step; after a reload each shows as typed and is in the address',
        g1 === g0 && fq.fname === 'Tokens per dollar' && fq.fy === 'out * a' && fq['p.a.RNGD.4'] === '2' && shown.name === 'Tokens per dollar' && shown.formula === 'out * a' && shown.param === '2' && /TOKENS PER DOLLAR/i.test(shown.title ?? ''),
        { history: [g0, g1], q: fq, shown })
    }

    // One address with the rack chart on and the formula panel shown, Image + text so every option row applies but Scale.
    const ALL = '#explorer?task=image-text&model=s4-image&y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.4=1&rackview=show'

    if (parts.includes('allnarrow')) {
      const page = await open(ALL, 375, 800)
      const exportButton = page.getByRole('button', { name: 'Export', exact: true })
      await exportButton.scrollIntoViewIfNeeded()
      await exportButton.click()
      await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
      await settle(page)
      const seen = { ...(await tooWide(page, false)), textInChart: (await tooWide(page, true)).wide.filter((x) => /^(text|tspan)\./.test(x)), bar: (await bar(page).count()) === 1, rack: (await page.locator('[data-rack]').count()) === 1, panel: (await page.locator('[data-formula-panel]').count()) === 1, menu: await page.getByRole('menu', { name: 'Export' }).isVisible() }
      if (shots) await fullShot(page, { path: join(shots, 'all-open-375.png') })
      await page.close()
      verdict('allnarrow at 375 px with the rack chart on, the formula panel shown and the Export menu open: nothing wider than the window, chart text included (K40)', seen.bar && seen.rack && seen.panel && seen.menu && seen.width <= 375 && seen.wide.length === 0 && seen.textInChart.length === 0, seen)
    }

    if (parts.includes('keyorder')) {
      const page = await open(ALL, 1440, 1000)
      // From the keyboard, so the ring is the one a keyboard reader sees: focus one stop before the text-only run's
      // Select, then Tab.
      await page.getByRole('combobox', { name: 'Text-only run' }).focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      /** @type {{ what: string, ring: boolean }[]} */
      const stops = []
      const read = () =>
        page.evaluate(() => {
          const a = /** @type {HTMLElement | null} */ (document.activeElement)
          if (!a) return { what: '', ring: false }
          const cs = getComputedStyle(a)
          const label = a.getAttribute('aria-label') ?? (a.id ? document.querySelector(`label[for="${a.id}"]`)?.textContent : null) ?? (a.textContent ?? '').trim().slice(0, 40)
          const g = a.closest('[role="radiogroup"]')
          const group = g?.getAttribute('aria-label') ?? (document.getElementById(g?.getAttribute('aria-labelledby') ?? '')?.textContent || '')
          return { what: `${a.getAttribute('role') ?? a.tagName.toLowerCase()} ${group ? `${group}: ` : ''}${label}`, ring: (cs.outlineStyle !== 'none' && Number.parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none' }
        })
      stops.push(await read())
      for (let k = 0; k < 160; k++) {
        await page.keyboard.press('Tab')
        const st = await read()
        stops.push(st)
        if (/Export CSV/.test(st.what)) break
      }
      await page.close()
      // In this order, each with a ring.
      // A custom Y: Scale does not apply, so the chart bar has no "More" (feedback round 1, F15).
      const want = [/^combobox Text-only run/, /Rack power$/, /^combobox Y axis · metric/, /^radio (X axis: )?TPS \/ User$/, /^radio (Y scale: )?Linear$/, /^switch Rack chart$/, /^button Export$/, /^input Name$/, /^input Formula/, /^input a for RNGD ×4$/, /^input a for RTX PRO 6000 ×4$/,
        // The Batches bar (B2 task 8, L15; Codex #21): the table follows the custom Y, so no chip is pressed and the
        // first chip takes the group's stop; "More" names the custom metric; then "Export CSV" at the bar's end.
        /^radio Metric: TPS per kW$/, /^button (Metric: )?Tokens per dollar$/, /^button Export CSV$/]
      let at = 0
      /** @type {string[]} */
      const reached = []
      for (const st of stops) {
        const w = want[at]
        if (w && w.test(st.what)) {
          reached.push(`${st.what}${st.ring ? '' : ' (no ring)'}`)
          if (!st.ring) break
          at++
        }
      }
      const scaleReached = stops.some((st) => /^(radio|menuitemradio) (Scale: )?(As measured|Per 8-card server)$/.test(st.what) || /^button More$/.test(st.what))
      verdict('keyorder Tab from the text-only run reaches it, rack power, the bar\'s Y axis · metric, X axis, Y scale, Rack chart and Export (no "More" on a custom Y, F15; Scale never a stop), the formula\'s Name, Formula and a parameter, then the Batches bar\'s first chip, More (named for the custom metric) and Export CSV, in order, each with a ring', at === want.length && !scaleReached, { reached, scaleReached, stops: at === want.length ? stops.length : stops.map((x) => x.what) })
    }

    // ---- pictures (not checks) -------------------------------------------------------------------------------------
    if (shots) {
      // The chart card's head with "More" open, as the reader sees it.
      const head = async (/** @type {string} */ hash, /** @type {string} */ file) => {
        const page = await open(hash, 1440, 1000, 2)
        await openMore(page)
        await page.screenshot({ path: join(shots, file), clip: /** @type {any} */ (await page.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]').boundingBox()) })
        await page.close()
      }
      await head('#explorer?y=power', 'more-open-power-1440.png')
      await head('#explorer?y=out&scale=8card', 'more-open-out-scaled-1440.png')
      const page = await open('#explorer?yscale=log', 1440, 1000)
      await page.screenshot({ path: join(shots, 'page-log-tps-kw-1440.png') })
      await page.close()
      // Task 5: the chart panel with the rack chart on.
      const LINK = Object.fromEntries(readLinks(undefined, { slice: 4 }).map((x) => [x.name, x.new]))
      const byName = (/** @type {string} */ part) => Object.entries(LINK).find(([n]) => n.includes(part))?.[1] ?? ''
      for (const [file, hash] of [
        ['rack-default-pair-1440.png', '#explorer?rackview=show'],
        ['rack-bound-1440.png', byName('H100 ×1 has one measured batch')],
        ['rack-both-bounds-1440.png', byName('both figures are bounds')],
        ['rack-no-users-1440.png', byName('a bar of zero users')],
        ['rack-releases-1440.png', byName('every release ticked (five RNGD')],
      ]) {
        const p = await open(hash, 1440, 1000)
        await waitRack(p)
        await settle(p)
        await p.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]').screenshot({ path: join(shots, file) })
        await p.close()
      }
      // Task 7: the chart and the formula panel under it, from the chart's head to the panel's foot.
      for (const [file, hash] of [
        ['formula-default-1440.png', '#explorer?y=custom&p.a.RNGD.4=3&p.a.RTX-PRO-6000.2=6.5'],
        ['formula-broken-1440.png', '#explorer?y=custom&fy=out+%2F+%28n+*+8&p.a.RNGD.4=3&p.a.RTX-PRO-6000.2=6.5'],
        ['formula-empty-param-1440.png', '#explorer?y=custom&p.a.RNGD.4=3'],
        ['formula-log-1440.png', '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1&yscale=log'],
      ]) {
        const p = await open(hash, 1440, 1400)
        await settle(p)
        const chart = await p.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]').boundingBox()
        const panel = await p.locator('[data-formula-panel]').locator('xpath=ancestor::*[@data-slot="card"][1]').boundingBox()
        if (chart && panel) await fullShot(p, { path: join(shots, file), clip: { x: chart.x, y: chart.y, width: chart.width, height: panel.y + panel.height - chart.y } })
        await p.close()
      }
    }

    verdict('no page error', errors.length === 0, errors)
  } finally {
    // harness.mjs run() stops the browser and every server it started.
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
