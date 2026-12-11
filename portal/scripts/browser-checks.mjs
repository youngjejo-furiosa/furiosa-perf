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
//   npm run checks            every check
//   npm run checks -- 1c      only the checks whose name starts with "1c"
import { launch, run, serve, SITE_NEW } from './harness.mjs'

const PORT = 5187
const TEXT = 'H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300'
const OTHER = 'RNGD_4_furiosa-llm_2026.4.0--baseline--embedding--bge-m3--202611030300'
const runLink = (/** @type {string} */ id, extra = '') => `#run?id=${encodeURIComponent(id)}${extra}`
const only = process.argv[2]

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

  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
