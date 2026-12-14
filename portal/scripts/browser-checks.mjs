/// <reference lib="dom" />
// `npm run checks`: what only a browser can show, on the assembled site (.local/site-new; the npm script builds and
// assembles it first). Each check prints PASS or FAIL with what it saw; exit 1 if any fails. Its own server on a
// fixed port and one headless Chrome, both closed on every exit.
//
// The five fixes from the Codex review of slice 1 (task 8), each of which once went red here:
//   1b  a failed index load is asked for again when the address changes, and nothing is fetched twice otherwise
//   1c  "Copied" belongs to the command that was copied, not to the batch shown after it
//   1d  a page that throws while drawing leaves the shell up, says "Could not load the data", and the next address
//       draws its page again
//   3b  the Shape list has a name
//   4b  a model ID with no break opportunity does not widen the page at 375 px
// The page tabs in the bar (bar v2):
//   tabs-reach  with no page current (Run details) the tabs are still one tab stop, at 1440 and at 375 px
//   tabs-fit    nothing is wider than the window at 375 px, on a page and on Run details
//   tabs-open   picking a tab goes to its page with a new history entry, keeping kw_ keys, and Back returns
//   tabs-keys   the arrow keys and End open pages along the list, and only the selected tab is a tab stop after
//   tabs-once   one set of tabs reaches assistive technology at each width
// The underline tabs' shape (bar v3):
//   tabs-shape  each tab fills the bar (the row under it below 720 px) from top to bottom edge; the current tab's
//               underline lies on that bottom edge, over the one hairline there; a focused tab's ring shows whole
//   tabs-row-ring  at 375 px the row's scroll area, a tab stop of its own, shows its whole ring: not off the window's
//               sides, not under the bar
//
// Explorer (slice 2, plan task 10), on the same assembled site:
//   explorer-journey  one visit through every control of the column and Batches, each set from the page: a view, Model,
//               Shape, a count and a count shortcut add one history entry each, everything else (Task, SLO, Y, X, the
//               Batches metric, server power) adds none; after a reload every setting is still there (the address,
//               the resolved facts, the fields); then Back undoes the five steps one at a time, in reverse order
//   explorer-one-multiple  on every address of tests/links/explorer.txt, the arrow's number and the header's multiple
//               are the same text wherever both show (and on SLO changes made from the field)
//   explorer-keyboard-main  from the chart bar's first control, Tab reaches the bar's controls (Y axis · metric, X
//               axis, Y scale, Rack chart, "More") and its Export menu's button (chart controls placement, option A,
//               14 Dec), the header's run links, "Export CSV" (slice 4 task 11), the Batches metric chips, the
//               "More" menu, the column heads' run links and every batch row in document order, each with a visible
//               ring; Enter selects a row, and Tab then reaches "Copy all metrics", whose Enter copies; the menu opens
//               and picks from the keyboard
//   explorer-narrow  at 375 px, eight Explorer states (a row selected on four; Pick runs… with its list and a stale
//               ID's warning) are no wider than the window
//   The checks of tasks 5 to 9, each its own script run against this site (--base), so `npm run checks` holds them all:
//   explorer-layout   scripts/explorer-layout.mjs: the default view with no click and "Across releases" with one;
//               Task, Model, Shape, SLO, counts, shortcuts and server power through a reload and Back; the column's
//               keyboard order with rings; nothing wider than the window at 375 px; a disabled chip skipped and
//               explained; rack power (Codex 11); Compare's rows on every link
//   explorer-batches  scripts/explorer-batches.mjs: swatch equals line in the column heads, the SLO in words with no rule,
//               the chips and "More", the follow rule, selection, "copy all metrics", the column-head links, 375 px
//   explorer-chart    scripts/explorer-chart.mjs --only guide,hover,swatch,links: guide, arrow and number one by one,
//               the read-out between two batches, swatch equals line, the header's run links
//   explorer-views    scripts/explorer-views.mjs (slice 3): Across releases on every link drawn, its releases in order in
//               the chart's input and in Batches, the guide only where a curve reaches the SLO, no arrow or number,
//               the old reader's figures, the colour line, line 2 word for word, Best per side's winner as the newest
//   explorer-drawer   scripts/explorer-drawer.mjs (slice 3 task 9): the run drawer: the slice's own journey in the three
//               views; closing by button, Esc and a click outside, opened in the visit and from a pasted link, after
//               a reload; Back and Forward; one Esc with the switcher open; below the bar; not dimmed; focus kept in it
//               and returned; Copy inside it; Cmd-click to a new tab; a run not on the chart; the switcher's swatches
//   explorer-resolved scripts/explorer-resolved.mjs --only visit,runs,embed: the index and each run file fetched once
//               over a whole visit, late and failed run files (Codex 22), #embed to Text (Codex 15)
//   explorer-options  scripts/explorer-options.mjs (slice 4 task 3): Chart options: the fold, its closed row, the rows
//               fitting the column, Y scale and Scale through a reload with no Back step, a row that does not apply
//               (disabled, skipped by Tab, its reason its description), scale kept when Y changes, the log axis read
//               from the drawing (Codex 11), 375 px with the fold open; the rack chart and rack power (task 5); the
//               formula panel (task 7); task 12: every option and field of the slice through a reload with no Back step,
//               375 px with the fold, the rack chart, the formula panel and the Export menu all open, and Tab order with a
//               ring through the fold, its rows, rack power, Export, the formula's fields and Export CSV
//   explorer-image    scripts/explorer-image.mjs (slice 4 task 9): Image + text: one click draws the default pair with
//               its text-only lines; the three text-only modes through a reload with no Back step, and by keyboard;
//               the three views, a selected batch and the drawer; the changed-option run ticked and named; Best per
//               side from cold with the Text files held back (Codex 1); a Pick runs… tick keeping what is drawn while
//               its Text file loads; 375 px
//   explorer-export   scripts/explorer-export.mjs (slice 4 task 11): Export: the kit drawing's shape the copy relies on; the
//               menu's four items by pointer and keyboard, focus back on Export; the SVG (parses, the screen's three
//               lines, the lines' strokes, no var() or currentColor) and the PNG (2×, not flat); one size at 1440, 900
//               and 375 (Codex 12); the two CSV entry points and their cells; Copy link opened fresh; a refused or
//               absent clipboard; the toast by keyboard; disabled while files load and while a third tick loads
//               (Codex 14); the off-screen copy inert (Codex 17); every release named in the five-release file;
//               task 12: the picture items off where nothing is drawn (a log axis with no value above zero among them),
//               the exact-runs link with D77's keys opened fresh, and the slice's own gate on eight addresses, read off
//               the downloaded SVG and PNG
//
//   npm run checks                         every check
//   npm run checks -- 1c                   only the checks whose name starts with "1c"
//   npm run checks -- explorer-layout --only views   one Explorer script, with its own arguments
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { linkLines } from './explorer-old.mjs'
import { launch, PORTAL, run, serve, SITE_NEW } from './harness.mjs'

const PORT = 5187
const TEXT = 'H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300'
const OTHER = 'RNGD_4_furiosa-llm_2026.4.0--baseline--embedding--bge-m3--202611030300'
const runLink = (/** @type {string} */ id, extra = '') => `#run?id=${encodeURIComponent(id)}${extra}`
const [only, ...passed] = process.argv.slice(2)

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').Browser} Browser */

await run(async () => {
  const base = await serve(SITE_NEW, PORT)
  const browser = await launch()
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  }
  const wanted = (/** @type {string} */ name) => !only || name.startsWith(only)

  // A fresh window whose clipboard writes are kept in window.__copied, so a Copy can be read back.
  const fresh = async (width = 1440) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    await context.addInitScript(() => {
      Object.assign(window, { __copied: [] })
      if (navigator.clipboard) {
        navigator.clipboard.writeText = (t) => {
          /** @type {string[]} */ (/** @type {any} */ (window).__copied).push(t)
          return Promise.resolve()
        }
      }
    })
    return context.newPage()
  }
  const bodyText = (/** @type {Page} */ page) => page.evaluate(() => document.body.innerText)
  const around = (/** @type {string} */ text) => text.slice(text.indexOf('RUN DETAILS'), text.indexOf('RUN DETAILS') + 90)

  if (wanted('1b')) {
    const page = await fresh()
    let failIndex = true
    await page.route('**/data/index.json', (route) => (failIndex ? route.fulfill({ status: 503, body: 'down' }) : route.continue()))
    await page.goto(base + runLink(TEXT))
    await page.waitForFunction(() => document.body.innerText.includes('Could not load the data'))
    failIndex = false
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(1500)
    const t = await bodyText(page)
    verdict('1b a failed index is asked for again on the next address', t.includes('BAAI/bge-m3') && !t.includes('Could not load'), around(t))
    await page.context().close()
  }

  if (wanted('1b')) {
    // Asking again must cost nothing when nothing failed: the index once per visit, a run file once per run.
    const page = await fresh()
    /** @type {string[]} */
    const asked = []
    page.on('request', (r) => {
      if (r.url().includes('/data/')) asked.push(new URL(r.url()).pathname)
    })
    await page.goto(base + runLink(TEXT))
    await page.waitForSelector('tbody button')
    for (const b of ['b2', 'b4', 'b16']) {
      await page.getByRole('button', { name: b, exact: true }).click()
      await page.waitForFunction((n) => location.hash.endsWith('b=' + n), b.slice(1))
    }
    await page.evaluate(() => (location.hash = '#data'))
    await page.waitForTimeout(300)
    await page.goBack()
    await page.waitForSelector('tbody button')
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(800)
    const count = (/** @type {string} */ end) => asked.filter((a) => a.endsWith(end)).length
    const once = count('index.json') === 1 && count(`${encodeURIComponent(TEXT)}.json`) === 1 && count(`${encodeURIComponent(OTHER)}.json`) === 1
    verdict('1b nothing is fetched twice when nothing failed', once, asked.map((a) => a.replace(/^.*\/data\//, '')))
    await page.context().close()
  }

  if (wanted('1c')) {
    const page = await fresh()
    await page.goto(base + runLink(TEXT, '&scen=1024%2F1024&b=1'))
    await page.waitForSelector('tbody button')
    const client = page.getByRole('group', { name: 'Client command' })
    await client.getByRole('button').click()
    await page.waitForFunction(() => /** @type {any} */ (window).__copied.length === 1)
    await page.getByRole('button', { name: 'b16', exact: true }).click()
    await page.waitForFunction(() => location.hash.endsWith('b=16'))
    await page.waitForTimeout(50)
    const label = await client.getByRole('button').textContent()
    const status = await client.locator('[role="status"]').textContent()
    verdict('1c after a Copy, the next batch\'s button reads Copy', label === 'Copy' && status === '', { label, status })
    await page.context().close()
  }

  if (wanted('1d')) {
    const page = await fresh()
    // A run file whose commands are lists, not text: drawing it throws.
    await page.route(`**/data/runs/${encodeURIComponent(TEXT)}.json`, async (route) => {
      const response = await route.fetch()
      const body = await response.json()
      for (const key of Object.keys(body.details.commands)) body.details.commands[key] = ['vllm', 'bench', 'serve']
      await route.fulfill({ response, json: body })
    })
    await page.goto(base + runLink(TEXT, '&scen=128%2F128'))
    await page.waitForTimeout(1500)
    const t = await bodyText(page)
    const navs = await page.locator('nav[aria-label="Pages"]').count()
    verdict('1d a page that throws leaves the shell up and says so', navs > 0 && t.includes('Could not load the data'), { navs, text: t.slice(0, 120) })
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(1500)
    const after = await bodyText(page)
    verdict('1d the next address draws its page again', after.includes('BAAI/bge-m3') && !after.includes('Could not load'), around(after))
    await page.context().close()
  }

  if (wanted('3b')) {
    const page = await fresh()
    await page.goto(base + runLink(TEXT))
    await page.locator('[role="combobox"]').click()
    await page.waitForSelector('[role="listbox"] [role="option"]', { state: 'visible' })
    const cdp = await page.context().newCDPSession(page)
    const { nodes } = await cdp.send('Accessibility.getFullAXTree')
    const box = nodes.find((n) => n.role?.value === 'listbox' && !n.ignored)
    const name = box?.name?.value ?? ''
    verdict('3b the Shape list has a name', name === 'Shape', { name })
    await page.context().close()
  }

  if (wanted('4b')) {
    const page = await fresh(375)
    await page.goto(base + runLink(TEXT))
    await page.waitForSelector('.page-head-data')
    const r = await page.evaluate(() => {
      const p = /** @type {HTMLElement} */ (document.querySelector('.page-head-data'))
      // The model ID is the first line of the head's data: make it 100 characters with no break opportunity.
      if (p.firstChild) p.firstChild.textContent = 'W'.repeat(100)
      return { pageWidth: document.documentElement.scrollWidth, window: innerWidth }
    })
    verdict('4b a long model ID stays inside 375 px', r.pageWidth <= r.window, r)
    await page.context().close()
  }

  if (wanted('tabs-reach')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT))
      await page.waitForSelector('main h1')
      // Tab from the top of the page until a tab or the back link has focus.
      /** @type {string[]} */
      const stops = []
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab')
        const at = await page.evaluate(() => {
          const e = document.activeElement
          return e ? `${e.getAttribute('role') ?? e.tagName.toLowerCase()}:${(e.textContent ?? '').trim().slice(0, 20)}` : ''
        })
        stops.push(at)
        if (at.startsWith('tab:') || at.includes('Explorer') && at.startsWith('a:')) break
      }
      const ring = await page.evaluate(() => {
        const e = document.activeElement
        return e?.getAttribute('role') === 'tab' && e.matches(':focus-visible') ? getComputedStyle(e).boxShadow : null
      })
      verdict(`tabs-reach Tab reaches the page tabs on Run details at ${width} px, with a focus ring`, stops.some((s) => s.startsWith('tab:')) && !!ring && ring !== 'none', { stops, ring })
      await page.context().close()
    }
  }

  if (wanted('tabs-fit')) {
    const page = await fresh(375)
    for (const hash of ['#explorer', runLink(TEXT)]) {
      await page.goto(base + hash)
      await page.waitForSelector('main h1')
      await page.waitForTimeout(300)
      const r = await page.evaluate(() => ({ pageWidth: document.documentElement.scrollWidth, window: innerWidth }))
      verdict(`tabs-fit nothing is wider than 375 px on ${hash.slice(0, 12)}`, r.pageWidth <= r.window, r)
    }
    await page.context().close()
  }

  if (wanted('tabs-open')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT, '&kw_rngd=15'))
      await page.waitForSelector('main h1')
      const before = await page.evaluate(() => history.length)
      await page.getByRole('tab', { name: 'Releases' }).click()
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Releases')
      const there = await page.evaluate(() => ({ hash: location.hash, entries: history.length }))
      const selected = await page.getByRole('tab', { selected: true }).textContent()
      await page.goBack()
      await page.waitForFunction(() => location.hash.startsWith('#run'))
      const back = await page.evaluate(() => location.hash)
      const ok = there.hash === '#releases?kw_rngd=15' && there.entries === before + 1 && selected === 'Releases' && back.startsWith('#run?id=')
      verdict(`tabs-open picking a tab opens its page with a new entry, and Back returns, at ${width} px`, ok, { there, selected, back })
      await page.context().close()
    }
  }

  if (wanted('tabs-keys')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT))
      await page.waitForSelector('main h1')
      const before = await page.evaluate(() => history.length)
      await page.getByRole('tab', { name: 'RNGD vs GPU' }).focus()
      await page.keyboard.press('ArrowRight')
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Explorer')
      await page.keyboard.press('End')
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Data')
      const r = await page.evaluate(() => {
        const shown = [...document.querySelectorAll('nav[aria-label="Pages"]')].find((n) => getComputedStyle(n).display !== 'none')
        const tabs = [...(shown?.querySelectorAll('[role="tab"]') ?? [])]
        return {
          hash: location.hash.split('?')[0],
          focused: document.activeElement?.textContent,
          inTabOrder: tabs.filter((t) => /** @type {HTMLElement} */ (t).tabIndex === 0).map((t) => t.textContent),
          entries: history.length,
        }
      })
      // One new entry for each page the keys opened, as a link per page would add.
      const ok = r.hash === '#data' && r.focused === 'Data' && r.inTabOrder.join() === 'Data' && r.entries === before + 2
      verdict(`tabs-keys the arrow keys and End open pages along the list, one tab stop after, at ${width} px`, ok, r)
      await page.context().close()
    }
  }

  if (wanted('tabs-once')) {
    for (const width of [1440, 719, 375]) {
      const page = await fresh(width)
      await page.goto(base + '#explorer')
      await page.waitForSelector('main h1')
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const seen = nodes.filter((n) => !n.ignored)
      const lists = seen.filter((n) => n.role?.value === 'tablist').length
      const tabs = seen.filter((n) => n.role?.value === 'tab').map((n) => n.name?.value)
      const navs = seen.filter((n) => n.role?.value === 'navigation').map((n) => n.name?.value)
      verdict(`tabs-once one set of tabs reaches assistive technology at ${width} px`, lists === 1 && tabs.length === 5 && navs.length === 1, { navs, lists, tabs })
      await page.context().close()
    }
  }

  if (wanted('tabs-shape')) {
    // Only for the underline variant; the segmented one keeps the kit's own shape.
    for (const width of [1440, 375])
      for (const hash of ['#explorer', runLink(TEXT)]) {
        const page = await fresh(width)
        await page.goto(base + hash)
        await page.waitForSelector('main h1')
        await page.waitForTimeout(300)
        const variant = await page.evaluate(() => document.querySelector('[role="tablist"]')?.getAttribute('data-variant'))
        if (variant !== 'underline') {
          await page.context().close()
          continue
        }
        // Keyboard focus on the first tab (Run details) or the selected one (Explorer), as a person would reach it.
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press('Tab')
          if (await page.evaluate(() => document.activeElement?.getAttribute('role') === 'tab')) break
        }
        await page.waitForTimeout(250)
        const r = await page.evaluate(() => {
          const nav = /** @type {HTMLElement} */ ([...document.querySelectorAll('nav[aria-label="Pages"]')].find((n) => getComputedStyle(n).display !== 'none'))
          // The holder whose bottom edge the tabs stand on: the bar at 1440, the row at 375.
          const holder = /** @type {HTMLElement} */ (nav.classList.contains('portal-nav-row') ? nav : nav.closest('header'))
          const hb = holder.getBoundingClientRect()
          const list = /** @type {HTMLElement} */ (nav.querySelector('[role="tablist"]'))
          // Every element from the holder down to the list: how many draw a bottom line (one hairline, not two).
          const chain = []
          for (let e = /** @type {HTMLElement | null} */ (list); e && e !== holder.parentElement; e = e.parentElement) chain.push(e)
          const lines = chain.filter((e) => parseFloat(getComputedStyle(e).borderBottomWidth) > 0).length
          const tabs = [...nav.querySelectorAll('[role="tab"]')]
          // Gap from the holder's top to each tab's top, and from each tab's bottom to the holder's bottom (the hairline).
          const fill = tabs.map((t) => {
            const b = t.getBoundingClientRect()
            return [+(b.top - hb.top).toFixed(1), +(hb.bottom - b.bottom).toFixed(1)]
          })
          const lit = tabs
            // A transparent underline computes with alpha 0: the colour value ends in ", 0)".
            .filter((t) => !getComputedStyle(t, '::after').backgroundColor.endsWith(', 0)'))
            .map((t) => {
              const b = t.getBoundingClientRect()
              const after = getComputedStyle(t, '::after')
              const bottom = b.bottom - parseFloat(after.bottom)
              return { tab: t.textContent, offEdge: +(hb.bottom - bottom).toFixed(1), height: after.height, colour: after.backgroundColor === getComputedStyle(t).color }
            })
          // The focused tab's ring, against what can show it: the window, and the row's scroll area at 375.
          const f = /** @type {HTMLElement} */ (document.activeElement)
          const shadow = getComputedStyle(f).boxShadow
          const spread = shadow.includes('inset') ? 0 : Math.max(0, ...[...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => +m[1]).slice(3, 4))
          const fb = f.getBoundingClientRect()
          const ring = { top: fb.top - spread, bottom: fb.bottom + spread, left: fb.left - spread, right: fb.right + spread }
          const clip = f.closest('.ui-scroll-area')?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight, left: 0, right: innerWidth }
          const whole = ring.top >= Math.max(0, clip.top) - 0.5 && ring.bottom <= clip.bottom + 0.5 && ring.left >= clip.left - 0.5 && ring.right <= clip.right + 0.5
          return { holderHeight: hb.height, lines, fill, lit, focused: f.textContent, focusVisible: f.matches(':focus-visible'), shadow, ringWhole: whole }
        })
        const current = hash === '#explorer'
        const full = r.fill.every(([top, bottom]) => Math.abs(top) <= 0.5 && Math.abs(bottom - 1) <= 0.5)
        const underline = current
          ? r.lit.length === 1 && r.lit[0].tab === 'Explorer' && Math.abs(r.lit[0].offEdge) <= 0.5 && r.lit[0].height === '1px' && r.lit[0].colour
          : r.lit.length === 0
        const ok = full && r.lines === 1 && underline && r.focusVisible && r.ringWhole
        verdict(`tabs-shape full-height tabs, underline on the edge, one hairline, whole ring, ${hash.slice(0, 9)} at ${width} px`, ok, r)
        await page.context().close()
      }
  }

  if (wanted('tabs-row-ring')) {
    const page = await fresh(375)
    await page.goto(base + '#explorer')
    await page.waitForSelector('main h1')
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate(() => document.activeElement?.getAttribute('role') === 'region')) break
    }
    await page.waitForTimeout(250)
    const r = await page.evaluate(() => {
      const area = /** @type {HTMLElement} */ (document.activeElement?.parentElement)
      const shadow = getComputedStyle(area).boxShadow
      const spread = shadow.includes('inset') || shadow === 'none' ? 0 : Math.max(0, ...[...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => +m[1]).slice(3, 4))
      const b = area.getBoundingClientRect()
      const barBottom = /** @type {HTMLElement} */ (document.querySelector('header')).getBoundingClientRect().bottom
      const ring = { top: b.top - spread, left: b.left - spread, right: b.right + spread }
      return { focused: document.activeElement?.getAttribute('role'), shadow, ring, barBottom, window: innerWidth }
    })
    const ok = r.focused === 'region' && r.shadow !== 'none' && r.ring.top >= r.barBottom - 0.5 && r.ring.left >= -0.5 && r.ring.right <= r.window + 0.5
    verdict('tabs-row-ring the row\'s scroll area shows its whole focus ring at 375 px', ok, r)
    await page.context().close()
  }

  // ---- Explorer (slice 2, task 10) ---------------------------------------------------------------------------------

  // The Explorer page, opened fresh, once the chart is drawn (or the line saying why there is none).
  const explorer = async (/** @type {string} */ hash, width = 1440) => {
    const page = await fresh(width)
    await page.goto(base + hash)
    await page.waitForFunction(
      () =>
        !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
        /is not rebuilt yet/.test(document.querySelector('main')?.textContent ?? ''),
      null,
      { timeout: 15000 },
    )
    await page.waitForTimeout(200)
    return page
  }
  const resolvedOf = async (/** @type {Page} */ page) => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(() => !document.querySelector('[data-resolved] [aria-busy="true"]'), null, { timeout: 15000 })
    await page.waitForTimeout(250)
  }
  /** What the page holds: the address, what it resolved, and the Power and cost fields. @param {Page} page */
  const holds = async (page) => {
    const r = await resolvedOf(page)
    // Power and cost's fields (whether the group is open is kept for the visit only, D27: opened here if closed).
    const fold = page.getByRole('button', { name: /^Power and cost/ })
    if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click()
    await page.getByRole('spinbutton', { name: 'Rack power · kW' }).waitFor()
    const power = await page.evaluate(() =>
      [...document.querySelectorAll('label')].flatMap((l) => {
        const input = /** @type {HTMLInputElement | null} */ (l.htmlFor ? document.getElementById(l.htmlFor) : null)
        return input?.tagName === 'INPUT' && input.type !== 'radio' ? [`${l.textContent} ${input.value}`] : []
      }),
    )
    return { hash: await page.evaluate(() => location.hash), resolved: r, power }
  }

  if (wanted('explorer-journey')) {
    const page = await explorer('#explorer')
    /** @type {{ step: string, push: boolean, added: number, hash: string }[]} */
    const steps = []
    let length = await page.evaluate(() => history.length)
    /** @param {string} step @param {boolean} push @param {() => Promise<void>} act */
    const step = async (step, push, act) => {
      const before = await page.evaluate(() => location.hash)
      await act()
      await page.waitForFunction((h) => location.hash !== h, before, { timeout: 5000 })
      await settle(page)
      const now = await page.evaluate(() => ({ hash: location.hash, length: history.length }))
      steps.push({ step, push, added: now.length - length, hash: now.hash })
      length = now.length
    }
    try {
      await step('Task: Image + text', false, () => page.getByRole('radio', { name: 'Image + text', exact: true }).click())
      await step('Task: Text', false, () => page.getByRole('radio', { name: 'Text', exact: true }).click())
      await step('SLO 25', false, async () => {
        const slo = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
        await slo.fill('25')
        await slo.press('Enter')
      })
      await step('Y: Output TPS', false, async () => {
        const y = page.getByRole('combobox', { name: 'Y axis · metric' })
        // A click that scrolls the column would close the list the kit opens: scrolled into view first.
        await y.scrollIntoViewIfNeeded()
        await y.click()
        await page.getByRole('option', { name: 'Output TPS', exact: true }).click()
      })
      await step('X: Concurrency', false, () => page.getByRole('radiogroup', { name: 'X axis' }).getByRole('radio', { name: 'Concurrency', exact: true }).click())
      await step('Batches metric: TPOT p50', false, () => page.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { name: 'TPOT p50', exact: true }).click())
      await step('server power RNGD 4', false, async () => {
        await page.getByRole('button', { name: /^Power and cost/ }).click()
        const field = page.getByRole('spinbutton', { name: 'RNGD', exact: true })
        await field.fill('4')
        await field.press('Enter')
      })
      await step('Shape: 2048/128', true, async () => {
        const shape = page.getByRole('combobox', { name: 'Shape · ISL / OSL' })
        await shape.scrollIntoViewIfNeeded()
        await shape.click()
        await page.getByRole('option', { name: '2048/128', exact: true }).click()
      })
      await step('Model: explorer-same-count', true, async () => {
        const input = page.getByRole('combobox', { name: 'Model' })
        await input.scrollIntoViewIfNeeded()
        await input.click()
        await input.fill('explorer-same')
        await page.getByRole('option', { name: 'explorer-same-count', exact: true }).click()
      })
      await step('shortcut: Best per side', true, () => page.getByRole('radio', { name: 'Best per side · TPS/kW', exact: true }).click())
      await step('count: RTX PRO 6000 ×2', true, () => page.getByRole('radiogroup', { name: 'RTX PRO 6000', exact: true }).getByRole('radio', { name: '×2', exact: true }).click())
      await step('view: Across releases', true, () => page.locator('.compare-group-views label').filter({ hasText: 'Across releases' }).click())
      const end = await holds(page)
      // Reload: every setting is still there.
      await page.reload()
      await page.waitForSelector('[data-resolved] .side-page')
      await settle(page)
      const reloaded = await holds(page)
      const survives = JSON.stringify(reloaded) === JSON.stringify(end)
      // Back: one step per push, in reverse order; each lands on the address before that step.
      const pushes = steps.map((x, i) => ({ ...x, before: i ? steps[i - 1]?.hash : '' })).filter((x) => x.push).reverse()
      /** @type {{ step: string, want: string | undefined, got: string }[]} */
      const backs = []
      for (const p of pushes) {
        await page.goBack()
        await page.waitForTimeout(350)
        backs.push({ step: p.step, want: p.before, got: await page.evaluate(() => location.hash) })
      }
      const historyOk = steps.every((x) => x.added === (x.push ? 1 : 0))
      const backOk = backs.every((b) => b.want === b.got)
      verdict('explorer-journey a view, Model, Shape, a count and a shortcut add one history entry each, nothing else adds one; every setting survives a reload; Back undoes the five one at a time',
        historyOk && survives && backOk && pushes.length === 5,
        { steps: steps.map((x) => `${x.step}: +${x.added}${x.push ? ' (push)' : ''}`), reloaded: survives ? 'same' : { end, reloaded }, backs: backs.map((b) => `${b.step}: ${b.want === b.got ? 'undone' : `NOT UNDONE (want ${b.want}, got ${b.got})`}`) })
    } catch (e) {
      verdict('explorer-journey', false, { threw: e instanceof Error ? e.message.split('\n')[0] : String(e), steps })
    }
    await page.context().close()
  }

  if (wanted('explorer-one-multiple')) {
    const lines = linkLines().filter((l) => l.slice === 2).map((l) => l.line) // slice 2's links only (Codex 1 of slice 3)
    const hashes = [...new Set(lines.map((l) => (l.split(' | ')[2] ?? '').trim()))]
    /** @type {string[]} */
    const bad = []
    let both = 0
    const read = (/** @type {Page} */ page) =>
      page.evaluate(() => {
        const svg = document.querySelector('[data-facts] svg')
        const arrow = [...(svg?.querySelectorAll('.ui-pareto-chart-multiplier') ?? [])].map((t) => t.textContent).join(' ') || null
        const head = document.querySelector('[data-basis="2"] [data-basis-multiple]')?.textContent ?? null
        return { arrow, head }
      })
    const page = await fresh()
    for (const hash of hashes) {
      await page.goto('about:blank')
      await page.goto(base + hash)
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') || /is not rebuilt yet|No fixed-length/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 15000 })
      await page.waitForTimeout(100)
      const seen = await read(page)
      if (seen.arrow !== null && seen.head !== null) both++
      if (seen.arrow !== null && seen.arrow !== seen.head) bad.push(`${hash}: arrow ${seen.arrow}, header ${seen.head}`)
    }
    // SLO changes made from the field, on the default pair: the two move together.
    await page.goto('about:blank')
    await page.goto(base + '#explorer')
    await page.waitForSelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg')
    for (const slo of ['30', '45.5', '60', '76']) {
      const field = page.getByRole('spinbutton', { name: 'SLO · tok/s per user' })
      await field.fill(slo)
      await field.press('Enter')
      await page.waitForFunction((v) => location.hash.includes(`slo=${v}`), slo)
      await page.waitForTimeout(300)
      const seen = await read(page)
      if (seen.arrow !== null && seen.head !== null) both++
      if (seen.arrow !== null && seen.arrow !== seen.head) bad.push(`SLO ${slo}: arrow ${seen.arrow}, header ${seen.head}`)
    }
    verdict('explorer-one-multiple the arrow\'s number is the header\'s wherever both show', bad.length === 0 && both >= 20, { addresses: hashes.length + 4, bothShown: both, different: bad })
    await page.context().close()
  }

  if (wanted('explorer-keyboard-main')) {
    const page = await explorer('#explorer')
    try {
      // What Tab must reach, in document order, from the chart bar's first control (chart controls placement, option
      // A, 14 Dec: the bar sits above the chart's title, Export at its end).
      // The metric chips are one tab stop: the pressed chip; so is each chip row of the bar.
      const chip = await page.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { checked: true }).evaluate((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`)
      const want = await page.evaluate((pressed) => {
        const name = (/** @type {Element} */ e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`
        // The bar's stops: the Y list's button, each chip row's pressed chip, "More", and Export at its end.
        const bar = [...(document.querySelector('[role="toolbar"][aria-label="Chart controls"]')?.querySelectorAll('[data-slot="select-trigger"], [role="radio"][aria-checked="true"], [data-slot="dropdown-menu-trigger"]') ?? [])].map(name)
        const head = [...document.querySelectorAll('[data-basis="2"] a')].map(name)
        // Slice 4 task 11: "Export CSV" in Batches' head, after its panel's lines in document order.
        const exportCsv = [...document.querySelectorAll('button')].filter((b) => b.textContent === 'Export CSV').map(name)
        const more = [...document.querySelectorAll('.batches-more')].map(name)
        const cols = [...document.querySelectorAll('table.batches-table thead th[data-run] a')].map(name)
        const rows = [...document.querySelectorAll('table.batches-table tbody th button')].map(name)
        return [...bar, ...head, ...exportCsv, pressed, ...more, ...cols, ...rows]
      }, chip)
      await page.getByRole('combobox', { name: 'Y axis · metric' }).focus()
      await page.keyboard.press('Shift+Tab')
      /** @type {{ name: string, ring: boolean }[]} */
      const reached = []
      for (let i = 0; i < want.length + 12 && reached.length < 80; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(60)
        const f = await page.evaluate(() => {
          const e = /** @type {HTMLElement | null} */ (document.activeElement)
          if (!e) return null
          const cs = getComputedStyle(e)
          const ring = e.matches(':focus-visible') && ((cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\)/.test(cs.boxShadow)))
          return { name: `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`, ring, inChart: !!e.closest('[data-facts]') }
        })
        if (f && !f.inChart) reached.push({ name: f.name, ring: f.ring })
        if (f?.name === want.at(-1)) break
      }
      // Each wanted element reached in order, each with its ring; nothing else in between.
      const names = reached.map((r) => r.name)
      const inOrder = JSON.stringify(names) === JSON.stringify(want)
      const rings = reached.every((r) => r.ring)
      // Enter on b32 selects its row; Tab then reaches "Copy all metrics", with its ring; Enter copies.
      const b32 = page.locator('table.batches-table tbody th button', { hasText: /^b32$/ })
      await b32.focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(200)
      const selected = await page.locator('tr[data-batch="32"]').getAttribute('data-state')
      await page.keyboard.press('Tab')
      await page.waitForTimeout(150)
      const copy = await page.evaluate(() => {
        const e = /** @type {HTMLElement} */ (document.activeElement)
        const cs = getComputedStyle(e)
        return { name: (e.textContent ?? '').trim(), ring: e.matches(':focus-visible') && (cs.outlineStyle !== 'none' || cs.boxShadow !== 'none') }
      })
      await page.keyboard.press('Enter')
      await page.waitForTimeout(150)
      const copied = await page.evaluate(() => /** @type {any} */ (window).__copied.length)
      // The "More" menu from the keyboard: Enter opens it, the arrows move, Enter picks.
      await page.locator('.batches-more').focus()
      await page.keyboard.press('Enter')
      await page.getByRole('menu').waitFor({ timeout: 3000 })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => /[?&]table=/.test(location.hash), null, { timeout: 3000 })
      const picked = new URLSearchParams(page.url().split('?')[1] ?? '').get('table')
      const ok = inOrder && rings && selected === 'selected' && copy.name === 'Copy all metrics' && copy.ring && copied === 1 && !!picked
      verdict('explorer-keyboard-main Tab reaches the chart bar\'s controls and Export, the run links, Export CSV, the Batches chips, More, the column links and every batch row in order, each with a ring; a row selects and copies from the keyboard; More picks',
        ok, { inOrder, want, reached: inOrder ? `${reached.length} in order` : reached, rings: rings ? 'all' : reached.filter((r) => !r.ring).map((r) => r.name), selected, copy, copied, picked })
    } catch (e) {
      verdict('explorer-keyboard-main', false, { threw: e instanceof Error ? e.message.split('\n')[0] : String(e) })
    }
    await page.context().close()
  }

  if (wanted('explorer-narrow')) {
    /** @type {{ hash: string, select?: number, width: number, wide: string[] }[]} */
    const seen = []
    for (const [hash, select] of /** @type {[string, number | undefined][]} */ ([
      ['#explorer', 32],
      ['#explorer?model=explorer-same-count&counts=hand&rn=4&gn=2&table=ttft99', 64],
      ['#explorer?model=no-client-command', undefined],
      ['#explorer?x=conc&y=out', undefined],
      ['#explorer?view=releases', undefined],
      ['#explorer?model=s3-releases&view=releases', 8],
      ['#explorer?task=image-text', undefined],
      // Pick runs… (slice 3 task 7): the list under its row, six runs ticked, a stale ID's warning above the chart.
      ['#explorer?model=s3-picks&view=runs&newest=off&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300~RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300~RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--max-num-seqs-64--202611240300~H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300~RNGD_4_furiosa-llm_2026.1.0--baseline--text--s3-picks--202601010300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300', 8],
    ])) {
      const page = await explorer(hash, 375)
      if (select !== undefined) {
        await page.locator(`tr[data-batch="${select}"] th button`).click()
        await page.waitForTimeout(200)
      }
      // The page's width, and what pokes past the window outside a box that scrolls sideways by design (the kit's
      // table box, a chip row's scroll area, the bar's tab row).
      const r = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('main *')]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.ui-scroll-area, [data-slot="table-container"], .ui-table-container'))
          .slice(0, 5)
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }))
      seen.push({ hash, select, ...r })
      await page.context().close()
    }
    verdict('explorer-narrow at 375 px no Explorer page is wider than the window (a row selected where named)', seen.every((x) => x.width <= 375), seen)
  }

  // The scripts of tasks 5 to 9, run against this site. Each prints its own PASS and FAIL lines.
  /** @type {[string, string, string[]][]} */
  const scripts = [
    ['explorer-layout', 'explorer-layout.mjs', []],
    ['explorer-batches', 'explorer-batches.mjs', []],
    ['explorer-chart', 'explorer-chart.mjs', ['--only', 'guide,hover,swatch,links']],
    ['explorer-resolved', 'explorer-resolved.mjs', ['--only', 'visit,runs,embed']],
    ['explorer-views', 'explorer-views.mjs', []],
    ['explorer-drawer', 'explorer-drawer.mjs', []],
    ['explorer-options', 'explorer-options.mjs', []],
    ['explorer-image', 'explorer-image.mjs', []],
    ['explorer-export', 'explorer-export.mjs', []],
  ]
  for (const [name, file, defaults] of scripts) {
    if (!wanted(name)) continue
    const own = only === name && passed.length ? passed : defaults
    console.log(`\n---- ${name}: node scripts/${file} ${own.join(' ')} --base ${base}`)
    const lines = { pass: 0, fail: 0 }
    const code = await new Promise((done) => {
      const child = spawn(process.execPath, [join(PORTAL, 'scripts', file), ...own, '--base', base], { cwd: PORTAL, stdio: ['ignore', 'pipe', 'inherit'] })
      // Whole lines only, each indented, so the script's own PASS and FAIL lines can be counted.
      let rest = ''
      const take = (/** @type {string} */ line) => {
        console.log(`  | ${line}`)
        if (line.startsWith('PASS')) lines.pass++
        if (line.startsWith('FAIL')) lines.fail++
      }
      child.stdout.on('data', (/** @type {Buffer} */ chunk) => {
        const all = (rest + chunk.toString()).split('\n')
        rest = all.pop() ?? ''
        for (const line of all) take(line)
      })
      child.on('close', (c) => {
        if (rest) take(rest)
        done(c)
      })
    })
    verdict(`${name} (scripts/${file}${own.length ? ` ${own.join(' ')}` : ''})`, code === 0 && lines.fail === 0 && lines.pass > 0, `${lines.pass} PASS, ${lines.fail} FAIL, exit ${code}`)
  }

  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
