/// <reference lib="dom" />
// The scroll checks (feedback round 1, F26; task 1 ports them from the scroll investigation's loops,
// .local/review/scroll/loops/, and reports/scroll-investigation.md in the orchestration folder). What the designer
// reported on 15 Dec: the column's end hidden at the page top, the wheel stopping at the column's edge, and the
// controls jumping when a setting changes the column's or the page's length. The round's gates (plan section 6) are
// these checks passing. On the build before the round each part that measures a reported fault goes red, and prints
// the report's figure beside the one it measured (a FIGURE line, not counted as a verdict).
//
// The regions are found through harness.mjs regionsInPage: the column's and the main area's scrolling elements, marked
// data-region from task 2, the column's ScrollArea and the document before. So one check reads both layouts.
//
// Parts (all by default; --only fit,jump picks some):
//   fit     at 60rem and wider: the document does not scroll; the column's end is inside the window with the main
//           main area at its start (report: 65.6 px hidden on Explorer at three sizes); at the main area's end the
//           column's top is not under the bar (report: 32 px under it).
//           fallback finds (main h1); on a column page the title in a strip across both sides, in neither region, 32 px
//           under the bar at the column's edge, both regions level under it; on RNGD vs GPU the title and its band of
//           settings in that strip, over the one region (layout plan, task 4); on Data and Run details first in the main
//           area; and each region's visible box inside the window, its end inside the box (Codex #6)
//   title   (F30 A) on a column page the title does not move while the scenario or the run files load (Codex #8), at
//           1440x1000, 1280x720 and 1920x1080; it is at the same x on every page; legacy #embed keeps a visible heading
//           (Codex #3)
//   fade    (F30, the designer's pick) each region's top edge fades its content out while the region is scrolled away
//           from its top, and only then: a mask on the viewport as tall as the kit token, read in pixels (the top row
//           shows only the backdrop, nothing changes under the band)
//   wheel   the wheel over the column alone reaches the column's end; over the column it moves nothing else (green
//           before the round too: the kit's `contain`); over the main area it reaches the main area's end and leaves the
//           column where it is
//   fold    nothing folds in the column (feedback round 1 task 3, F11): on each of the report's fold scenarios (Power
//           and cost closing, 454 px; Server power closing at the page end, 80 px; Power and cost opening, the 25 px
//           wobble) the column has no fold control to press; Server power is drawn with every field and its "kW" (on
//           Explorer, where it is on the chart bar since the layout plan's task 1, the column has no such group); and
//           with the column at its end, nothing in the column moves for 900 ms (sampled every frame)
//   jump    a click in the column (or a choice on the bar) moves nothing that the reader did not move: the clicked
//           control, the column's scroll and the main area's, sampled every frame for 900 ms (Codex #7), each within
//           1 px. Each scenario first proves its own fixture (Codex #8): the target is in view and is what the pointer
//           hits, the click changed the address or the control, and the content really got shorter, by enough that a
//           scroll box would clamp. The report's scenarios (284, 454, 195, 80 px; the 25 px wobble) run while the fold
//           they need exists; the unfolded column's scenarios run on every build. From task 4 (F9) each unfolded
//           scenario also reads the hold: the region keeps its length while its view still shows content (data-held),
//           the held space cannot be scrolled into, it goes as the reader scrolls back up, and it is never a gap at the
//           scroll's start. Data: a search that empties the list near the top holds (nothing moves); deep in the list
//           it lets go and shows the end of the new content (Codex #6, #10). An open Select in a held column stays
//           open when content under it gets shorter (kit K27)
//   load    (F10) Explorer at main scroll 400, files held 600 ms, "Across releases": while the files are held the main area
//           keeps its scroll (report: 400 -> 203, 197 px), the chart and Batches cards keep their heights (report: 672
//           -> 633 and 563 -> 328) and the Batches heading stays where it was (Codex #7)
//   tab     Tab through the column's controls (RNGD vs GPU: its band's) from the page top: the document never moves (report: 0 -> 477, and back
//           on the next Tab), and each focused control is whole inside its region. From task 11a: Shift+Tab back up,
//           and a control placed 24 px under a region's top, each brought into view clear of the top fade's band
//   keys    focus on the body: Page Down, Space, End, Home, Shift+Space and Page Up scroll the main area; from the bar's
//           page tab, Page Down scrolls it and the page stays (F7; Codex #12)
//   back    Back returns each region's scroll, measured nonzero before (F8; Codex #5): Data's main area after "Details";
//           Explorer's column and main area after the Data tab; Releases' main area, its table drawn, after the Data
//           tab (Releases task 7)
//   narrow  below 60rem (375 and 959 px): one vertical scroller, nothing wider than the window, and the wheel over
//           every nested surface (the column, each scroll area) moves the document: no dead zone (Codex #4)
//   edge    a mouse click on a Select whose trigger sits at a region's edge opens its list, and choosing an option
//           with the mouse closes it with focus back on the trigger; nothing scrolls at either step, under overlay and
//           classic scroll bars (feedback round 1, overlay and 720 report). The reported case first: RNGD vs GPU at
//           1280x720 with the Metric trigger 2 px inside the main area's top edge, inside
//           the region's scroll padding (F7), where the report found it; from task 12 placed by scrolling to that
//           offset, not by a window height (decisions.md, task 9 entry). Then the Metric trigger and the
//           column's first Select (Releases', which still has one) placed 2 px inside the region's top edge and 8 px under it (partly hidden), clicked on
//           their visible part. Red on kit 0.1.2 without the portal's stand-in (select-focus.ts, removed with kit 0.1.3,
//           which keeps focus on the trigger itself: K74): the kit put focus back with a plain focus(), which scrolled
//           the trigger to the padding (14 or 24 px). The click is a reader's (a pointer press at a point):
//           Playwright's locator.click scrolls its target into view first, which no mouse does. Every frame is sampled
//           from the press until 700 ms after the click has completed, with no gap over 100 ms (Codex #16 of tooling
//           1b, #24 of tooling 2), and the list's state and focus are read only after that. Where nothing moved but the
//           frames were too far apart to say so, the place is tried again on a fresh page, three times at most, and then
//           its verdict is SKIP, not sampled: never a pass, and never FAIL, which means a fault was seen
//
//   node scripts/scroll-checks.mjs                        serves .local/site-new on 5187 (npm run site first)
//   node scripts/scroll-checks.mjs --base <url>           an app already served there (npm run checks passes this)
//   node scripts/scroll-checks.mjs --only jump --scenario ex-pick-back
//   node scripts/scroll-checks.mjs --css '<css>'          a style added to every page: a planted fault, or a control
//                                                         that removes one (the report's overscroll-behavior: auto)
//   node scripts/scroll-checks.mjs --gated                only the parts the round's gates hold by now (GATES,
//                                                         ROUND_TASK): what `npm run checks` runs
//   node scripts/scroll-checks.mjs --classic              every part under classic scroll bars (launchClassic) instead
//                                                         of overlay ones (a probe: the records and gates are overlay's)
import { sampledOutcome } from './gate-lib.mjs'
import { launch, launchClassic, printDiagnostic, printVerdict, regionsInPage, run, serve, SITE_NEW } from './harness.mjs'

const PORT = 5187
const PARTS = ['fit', 'title', 'fade', 'wheel', 'fold', 'jump', 'load', 'tab', 'keys', 'back', 'narrow', 'edge']
// The round's task each part is a gate from (plan section 5: the parts task 2 names from task 2 on, every part from
// task 4 on). `keys` holds before the round (the document is the main area) and must keep holding, so from task 1.
// Each task that switches a part on raises ROUND_TASK; `npm run checks` runs `--gated`.
// Task 3 switches on `fold`: the report's fold scenarios (454 and 80 px, the 25 px wobble) can no longer be set up,
// because nothing folds. `tab` (on from task 2) now runs through Server power's fields, always
// open, so it holds the Tab-through-the-column jump (0 -> 477 on the fold's button) on every column page.
// Task 11 (F30 A, the designer's pick of 17 Dec) switches on `title` and `fade`, and rewrites `fit`'s title verdict.
const GATES = /** @type {Record<string, number>} */ ({ keys: 1, fit: 2, tab: 2, wheel: 2, back: 2, narrow: 2, fold: 3, jump: 4, load: 4, edge: 4, title: 11, fade: 11 })
const ROUND_TASK = 11
// The gate's windows and pages (plan section 5, task 2): every page at three desktop sizes, a Run details link among them.
const RUN = '#run?id=' + encodeURIComponent('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300')
const SIZES = /** @type {[number, number][]} */ ([[1440, 1000], [1440, 800], [1280, 720]])
const ROUTES = ['explorer', 'summary', 'releases', 'data', RUN.slice(1)]
const COLUMN_ROUTES = ['explorer', 'releases']
// Its settings are a band under its title, not a column (layout plan, task 4): the band stands still with the title, and
// the main area under them is its one region.
const BAND_ROUTE = 'summary'
const routeName = (/** @type {string} */ r) => (r.startsWith('run?') ? 'run' : r)

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').Locator} Locator */
/**
 * @typedef {{ doc: number, docMax: number, colTop: number | null, colBottom: number | null, colHidden: number | null,
 *   col: number | null, colMax: number | null, colClient: number | null, colEnd: number | null, main: number, mainMax: number,
 *   mainEnd: number, barBottom: number, hash: string, region: boolean, target: number | null, t?: number }} State
 */

// In the page: the regions (harness.mjs), and one reading of every scroller. `colEnd` and `mainEnd` are where the
// region's content ends, from its text and controls only, so a hold (an empty space kept at the end) does not count.
const INIT = `
window.__regions = ${regionsInPage.toString()};
window.__snap = function () {
  const r = window.__regions();
  const c = r.columnBox ? r.columnBox.getBoundingClientRect() : null;
  const de = document.documentElement;
  const round = (x) => (x === null || x === undefined ? null : Math.round(x * 10) / 10);
  const LEAF = 'button, input, select, textarea, label, p, h1, h2, h3, li, td, th, [role="radio"], [role="tab"], [role="combobox"], svg';
  const endOf = (box, top, scrolled) => {
    let end = 0;
    for (const el of box.querySelectorAll(LEAF)) {
      const b = el.getBoundingClientRect();
      if (b.height === 0 && b.width === 0) continue;
      end = Math.max(end, b.bottom - top + scrolled);
    }
    return round(end);
  };
  const col = r.column;
  const colRect = col ? col.getBoundingClientRect() : null;
  const mainBox = r.mainIsDocument ? (document.querySelector('.side-page-main') || document.querySelector('main') || document.body) : r.main;
  const mainTop = r.mainIsDocument ? 0 : r.main.getBoundingClientRect().top;
  const t = document.querySelector('[data-sc-target]');
  return {
    doc: round(scrollY), docMax: de.scrollHeight - innerHeight,
    colTop: round(c && c.top), colBottom: round(c && c.bottom), colHidden: c ? round(Math.max(0, c.bottom - innerHeight)) : null,
    col: col ? round(col.scrollTop) : null, colMax: col ? col.scrollHeight - col.clientHeight : null, colClient: col ? col.clientHeight : null,
    colEnd: col && colRect ? endOf(col, colRect.top, col.scrollTop) : null,
    main: round(r.mainIsDocument ? scrollY : r.main.scrollTop),
    mainMax: r.mainIsDocument ? de.scrollHeight - innerHeight : r.main.scrollHeight - r.main.clientHeight,
    mainEnd: endOf(mainBox, mainTop, r.mainIsDocument ? scrollY : r.main.scrollTop),
    barBottom: r.bar ? r.bar.getBoundingClientRect().bottom : 0, hash: location.hash, region: !r.mainIsDocument,
    target: t && t.isConnected ? round(t.getBoundingClientRect().top) : null,
  };
};
`

/** @param {number} a @param {number} b */
const near = (a, b) => Math.abs(a - b) <= 1
const r1 = (/** @type {number} */ x) => Math.round(x * 10) / 10

await run(async () => {
  const args = process.argv.slice(2)
  const take = (/** @type {string} */ flag) => {
    const at = args.indexOf(flag)
    return at >= 0 ? args.splice(at, 2)[1] : undefined
  }
  let base = take('--base')
  const onlyArg = take('--only')
  const scenarioArg = take('--scenario')
  const gated = args.includes('--gated')
  const classicAll = args.includes('--classic')
  const css = take('--css')
  const parts = onlyArg ? onlyArg.split(',') : gated ? PARTS.filter((p) => (GATES[p] ?? 99) <= ROUND_TASK) : PARTS
  const unknown = parts.filter((p) => !PARTS.includes(p))
  if (unknown.length) throw new Error(`--only takes ${PARTS.join(', ')}; got ${unknown.join(', ')}`)
  if (!base) base = await serve(SITE_NEW, PORT)
  if (!base.endsWith('/')) base += '/'
  const browser = classicAll ? await launchClassic() : await launch()

  let ran = 0
  let failed = 0
  let skipped = 0
  /** @type {{ what: string, measured: number, report: number }[]} */
  const figures = []
  /** @param {string} name @param {boolean} ok @param {unknown} saw */
  const verdict = (name, ok, saw) => {
    ran++
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  /** A measured figure beside the scroll investigation's. @param {string} what @param {number} measured @param {number} report */
  const figure = (what, measured, report) => {
    figures.push({ what, measured: r1(measured), report })
    console.log(`FIGURE  ${what}: measured ${r1(measured)}, report ${report}${near(measured, report) ? ' (within 1 px)' : ' (NOT within 1 px)'}`)
  }

  /**
   * A fresh window at a size, the address opened and drawn.
   * @param {string} hash @param {number} w @param {number} h @param {import('playwright-core').Browser} [maker] another browser
   */
  const open = async (hash, w, h, maker = browser) => {
    const context = await maker.newContext({ viewport: { width: w, height: h } })
    await context.addInitScript(INIT)
    const page = await context.newPage()
    await page.goto(`${base}#${hash}`)
    if (css) await page.addStyleTag({ content: css })
    await settle(page)
    return page
  }
  /** @param {Page} page */
  const settle = async (page) => {
    await page.waitForLoadState('networkidle')
    await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]') && !!document.querySelector('h1'), undefined, { timeout: 15000 }).catch(() => undefined)
    await page.waitForTimeout(400)
  }
  /** @param {Page} page @returns {Promise<State>} */
  const snap = (page) => page.evaluate(() => /** @type {any} */ (window).__snap())

  // Where the wheel goes: over the column (inside its visible part), or over the main area (beside the column).
  /** @param {Page} page @param {'column' | 'main'} where */
  const pointOver = (page, where) =>
    page.evaluate((where) => {
      const r = /** @type {any} */ (window).__regions()
      const bar = r.bar ? r.bar.getBoundingClientRect().bottom : 0
      if (where === 'column') {
        const c = r.columnBox.getBoundingClientRect()
        const top = Math.max(c.top, bar)
        const bottom = Math.min(c.bottom, innerHeight)
        return { x: c.left + Math.min(150, c.width / 2), y: Math.round(top + Math.min(250, (bottom - top) / 2)) }
      }
      if (!r.mainIsDocument) {
        const m = r.main.getBoundingClientRect()
        return { x: Math.round(m.left + m.width / 2), y: Math.round((Math.max(m.top, bar) + Math.min(m.bottom, innerHeight)) / 2) }
      }
      const c = r.columnBox ? r.columnBox.getBoundingClientRect() : null
      return { x: Math.round(c ? c.right + 300 : innerWidth / 2), y: Math.round(innerHeight / 2) }
    }, where)
  /** @param {Page} page @param {'column' | 'main'} where @param {number} dy @param {number} [times] */
  const wheel = async (page, where, dy, times = 1) => {
    const p = await pointOver(page, where)
    await page.mouse.move(p.x, p.y)
    for (let i = 0; i < times; i++) await page.mouse.wheel(0, dy)
    await page.waitForTimeout(350)
  }
  /**
   * Wheels a region to its end (setup). Over the main area the wheel is tried at several heights in turn, so a surface
   * that stops the wheel (the wheel part reports those) does not stop the setup.
   * @param {Page} page @param {'column' | 'main'} where
   */
  const toEnd = async (page, where) => {
    if (where === 'column') return wheel(page, where, 200, 60)
    for (const f of [0.5, 0.2, 0.8, 0.35, 0.65]) {
      const s = await snap(page)
      if (s.main >= s.mainMax - 1) return
      const p = await pointOver(page, 'main')
      const h = page.viewportSize()?.height ?? 1000
      await page.mouse.move(p.x, Math.round(80 + (h - 120) * f))
      for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 200)
      await page.waitForTimeout(350)
    }
  }
  /** A group's fold trigger by its name (Server power's), if the column still has a fold. @param {Page} page @param {string} name */
  const foldOf = async (page, name) => {
    const b = page.locator('[data-region="column"], .side-page-column').first().getByRole('button', { name, exact: true })
    return (await b.count()) && (await b.first().getAttribute('aria-expanded')) !== null ? b.first() : null
  }

  /**
   * The wheel over every nested surface (each kit scroll area in the main area, and the column when it is not a region
   * of its own: below 60rem it stacks in the page) must move the main scroller (Codex #4). Each surface is put at about
   * 300 px from the main area's top with room to scroll on (setup, by script), then wheeled once over its middle.
   * @param {Page} page @param {boolean} withColumn
   * @returns {Promise<{ dead: string[], live: string[] }>}
   */
  const deadZones = async (page, withColumn) => {
    const surfaces = await page.evaluate((withColumn) => {
      const r = /** @type {any} */ (window).__regions()
      const list = []
      if (withColumn && r.columnBox) list.push({ what: 'the column', i: -1 })
      ;[...document.querySelectorAll('[data-slot="scroll-area"]')].forEach((el, i) => {
        if (el.getClientRects().length === 0 || el.closest('[data-slot="navbar"], .ui-navbar') || el.querySelector('[data-region]') || el.matches('[data-region]')) return
        if (!withColumn && r.columnBox && r.columnBox.contains(el)) return
        list.push({ what: `scroll area ${i} (${el.getAttribute('data-orientation')}, "${el.querySelector('[aria-label]')?.getAttribute('aria-label') ?? el.getAttribute('aria-label') ?? ''}")`, i })
      })
      return list
    }, withColumn)
    /** @type {string[]} */
    const dead = []
    /** @type {string[]} */
    const live = []
    for (const sf of surfaces) {
      const p = await page.evaluate(({ i }) => {
        const r = /** @type {any} */ (window).__regions()
        const el = i < 0 ? r.columnBox : document.querySelectorAll('[data-slot="scroll-area"]')[i]
        const m = r.main
        const top = r.mainIsDocument ? 0 : m.getBoundingClientRect().top
        const max = r.mainIsDocument ? document.documentElement.scrollHeight - innerHeight : m.scrollHeight - m.clientHeight
        const at = r.mainIsDocument ? scrollY : m.scrollTop
        const want = Math.max(0, Math.min(at + el.getBoundingClientRect().top - top - 300, max - 200))
        if (r.mainIsDocument) window.scrollTo(0, want)
        else m.scrollTop = want
        const b = el.getBoundingClientRect()
        const y = Math.max(b.top + 10, Math.min(b.top + b.height / 2, innerHeight - 40))
        const x = b.left + Math.min(b.width / 2, 120)
        const hit = document.elementFromPoint(x, y)
        return { x, y, mine: !!hit && el.contains(hit), from: r.mainIsDocument ? scrollY : m.scrollTop }
      }, sf)
      if (!p.mine) continue
      await page.mouse.move(p.x, p.y)
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(350)
      const after = (await snap(page)).main
      ;(after > p.from ? live : dead).push(`${sf.what}: ${p.from} -> ${after}`)
    }
    return { dead, live }
  }

  /**
   * Samples every frame from just before `act` to 900 ms after it (Codex #7).
   * @param {Page} page @param {() => Promise<void>} act
   * @returns {Promise<{ before: State, samples: State[], after: State }>}
   */
  const sampled = async (page, act) => {
    await page.evaluate(() => {
      const w = /** @type {any} */ (window)
      w.__samples = []
      const t0 = performance.now()
      const tick = () => {
        w.__samples.push({ t: Math.round(performance.now() - t0), ...w.__snap() })
        if (performance.now() - t0 < 1300) requestAnimationFrame(tick)
      }
      tick()
    })
    await page.waitForTimeout(100)
    const before = await snap(page)
    await act()
    await page.waitForTimeout(1300)
    /** @type {State[]} */
    const samples = (await page.evaluate(() => /** @type {any} */ (window).__samples)).filter((/** @type {State} */ x) => (x.t ?? 0) >= 100)
    return { before, samples, after: /** @type {State} */ (samples[samples.length - 1]) }
  }

  /**
   * F9, after a shrink under a region (plan task 4's gate): it holds its length while its view still shows content
   * (data-held); the held space cannot be scrolled into (the end stays at the view's bottom); it goes once the reader
   * scrolls back up past it; and it never shows as a gap at the scroll's start.
   * @param {Page} page @param {string} label @param {'column' | 'main'} where
   */
  const holdChecks = async (page, label, where) => {
    const read = () =>
      page.evaluate((where) => {
        const r = /** @type {any} */ (window).__regions()
        const v = /** @type {HTMLElement} */ (where === 'column' ? r.column : r.main)
        const hold = v.querySelector(':scope > .portal-region-hold')
        const body = hold?.firstElementChild
        const vt = v.getBoundingClientRect().top
        const bb = body ? body.getBoundingClientRect() : null
        return {
          top: v.scrollTop, max: v.scrollHeight - v.clientHeight, client: v.clientHeight, held: v.hasAttribute('data-held'),
          natural: bb ? Math.round(bb.height * 10) / 10 : null,
          shows: bb && body ? Math.round(bb.bottom - parseFloat(getComputedStyle(body).paddingBlockEnd) - vt) : null,
          holdTop: hold ? hold.getBoundingClientRect().top - vt + v.scrollTop : null,
          bodyTop: bb ? bb.top - vt + v.scrollTop : null,
        }
      }, where)
    const first = await read()
    verdict(`${label}: the ${where} holds its length (data-held) and its view still shows content`, first.held && (first.shows ?? 0) >= first.client / 4, first)
    await wheel(page, where, 200, 3)
    const down = await read()
    verdict(`${label}: the held space cannot be scrolled into (the wheel down moves nothing; the end is the view's bottom)`, Math.abs(down.top - first.top) <= 1 && down.max - down.top <= 1, { before: first.top, after: down.top, max: down.max })
    let endAtBottom = true
    const steps = []
    let now = down
    for (let i = 0; i < 40 && now.held; i++) {
      await wheel(page, where, -60)
      now = await read()
      steps.push(`${now.top}/${now.max}${now.held ? ' held' : ''}`)
      if (now.held && now.max - now.top > 1) endAtBottom = false
    }
    const naturalMax = Math.max(0, Math.round((now.natural ?? 0) - now.client))
    verdict(`${label}: the held space goes as the reader scrolls back up past it`, endAtBottom && !now.held && Math.abs(now.max - naturalMax) <= 1, { steps, max: now.max, naturalMax })
    await wheel(page, where, -400, 20)
    const start = await read()
    verdict(`${label}: never a gap at the scroll's start`, start.top <= 0.5 && Math.abs(start.holdTop ?? 1) <= 0.5 && Math.abs(start.bodyTop ?? 1) <= 0.5, start)
  }

  // ---- fit ---------------------------------------------------------------------------------------------------------
  if (parts.includes('fit')) {
    /** @type {[string, number, number, number | null][]} route, w, h, the report's hidden figure */
    const cases = [
      ['explorer', 1440, 1000, 65.6],
      ['explorer', 1440, 800, 65.6],
      ['explorer', 1280, 720, 65.6],
    ]
    // Task 2's gate: every page at the three sizes (the report's cases above carry its figures).
    for (const route of ROUTES)
      for (const [w, h] of SIZES) if (!cases.some((c) => c[0] === route && c[1] === w && c[2] === h)) cases.push([route, w, h, null])
    for (const [route, w, h, report] of cases) {
      const page = await open(route, w, h)
      const label = `#${routeName(route)} ${w}x${h}`
      const s = await snap(page)
      verdict(`fit ${label}: the document does not scroll at 60rem and wider`, s.docMax <= 0, `the document scrolls ${s.docMax} px`)
      verdict(`fit ${label}: the main area is a region of its own (marked data-region="main" on the kit viewport)`, s.region, { region: s.region })
      // F30 A (the designer's pick of 17 Dec, replacing F4): on a column page the title is in a strip of its own across
      // both sides, in neither region, fixed under the bar: its top 32 px under the bar, at the frame's side (the
      // column's first card's left edge); both regions start under the strip, level, and the column's first card is
      // level with the main area's first panel. A page with one region (Data, Run details) keeps its head first in
      // the main area. One h1 on every page, and it is the one the drawer's focus fallback finds (`main h1`; Codex #5).
      const title = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__regions()
        const h1s = document.querySelectorAll('h1')
        const h1 = h1s[0]
        const at = (/** @type {Element | null | undefined} */ el, /** @type {'top' | 'left' | 'bottom'} */ k) => (el ? Math.round(el.getBoundingClientRect()[k] * 10) / 10 : null)
        const card = r.columnBox?.querySelector('[data-slot="card"]')
        const panel = document.querySelector('.side-page-main > *')
        const strip = document.querySelector('.band-page-strip')
        const band = document.querySelector('[data-setup]')
        const mainCard = document.querySelector('[data-region="main"] [data-slot="card"]')
        return {
          count: h1s.length, fallback: document.querySelector('main h1') === h1 && !!h1 && h1.getBoundingClientRect().height > 0,
          inMain: !!h1 && !r.mainIsDocument && r.main.contains(h1), inColumn: !!h1 && !!r.column?.contains(h1), inStrip: !!h1?.closest('.side-page-strip'),
          top: at(h1, 'top'), left: at(h1, 'left'), bottom: at(h1, 'bottom'), bar: at(r.bar, 'bottom'),
          card: at(card, 'top'), cardLeft: at(card, 'left'), panel: at(panel, 'top'),
          strip: at(strip, 'bottom'), inBand: !!strip && !!h1 && strip.contains(h1) && strip.contains(band), band: at(band, 'top'), bandLeft: at(band, 'left'), mainCard: at(mainCard, 'top'), mainCardLeft: at(mainCard, 'left'),
          colTop: at(r.column, 'top'), mainTop: r.mainIsDocument ? null : at(r.main, 'top'),
        }
      })
      verdict(`fit ${label}: one page title (h1), the one the drawer's focus fallback finds as main h1`, title.count === 1 && title.fallback, title)
      if (title.card !== null)
        verdict(
          `fit ${label}: the page title is in a strip across both sides (F30 A): in neither region, 32 px under the bar at the column's left edge, both regions starting under it, level, the first card level with the first panel`,
          title.inStrip && !title.inMain && !title.inColumn && title.top !== null && title.bar !== null && near(title.top, title.bar + 32) && title.left !== null && title.cardLeft !== null && near(title.left, title.cardLeft) &&
            title.colTop !== null && title.mainTop !== null && title.bottom !== null && near(title.colTop, title.mainTop) && title.colTop >= title.bottom - 0.5 && title.panel !== null && near(title.card, title.panel),
          title,
        )
      else if (route === BAND_ROUTE)
        verdict(
          `fit ${label}: the page title and the band of settings are in a strip over the main area, in no region: the title 32 px under the bar, the band under it, the card under both, the three level at the left (layout plan, task 4)`,
          title.inBand && !title.inMain && title.top !== null && title.bar !== null && near(title.top, title.bar + 32) && title.left !== null && title.bandLeft !== null && title.mainCardLeft !== null && near(title.left, title.bandLeft) && near(title.left, title.mainCardLeft) &&
            title.bottom !== null && title.band !== null && title.band >= title.bottom && title.strip !== null && title.mainTop !== null && near(title.strip, title.mainTop) && title.mainCard !== null && title.mainCard >= title.strip,
          title,
        )
      else verdict(`fit ${label}: the page title is first in the main area`, title.inMain, title)
      // Codex #6 of the addendum's review: each region's visible box (its viewport, what the reader sees of it) is inside
      // the window and clear of the bar, and at the region's end its last content is inside that box. A strip that took
      // its height from the regions' row without the row giving it back would push both ends below the window.
      {
        const cut = await page.evaluate(async () => {
          const r = /** @type {any} */ (window).__regions()
          const bar = r.bar ? r.bar.getBoundingClientRect().bottom : 0
          const LEAF = 'button, input, select, textarea, label, p, h1, h2, h3, li, td, th, [role="radio"], [role="tab"], [role="combobox"], svg'
          const out = []
          for (const [name, v] of /** @type {[string, HTMLElement | null][]} */ ([['column', r.column], ['main', r.mainIsDocument ? null : r.main]])) {
            if (!v) continue
            const was = v.scrollTop
            v.scrollTop = v.scrollHeight
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
            const b = v.getBoundingClientRect()
            let end = -Infinity
            for (const el of v.querySelectorAll(LEAF)) {
              const e = el.getBoundingClientRect()
              if (e.width === 0 && e.height === 0) continue
              end = Math.max(end, e.bottom)
            }
            out.push({ name, top: Math.round(b.top * 10) / 10, bottom: Math.round(b.bottom * 10) / 10, end: Math.round(end * 10) / 10, window: innerHeight, bar, ok: b.top >= bar - 0.5 && b.bottom <= innerHeight + 0.5 && end <= b.bottom + 0.5 })
            v.scrollTop = was
          }
          return out
        })
        verdict(`fit ${label}: each region's visible box is inside the window, under the bar, and at its end its last content is inside the box`, cut.length > 0 && cut.every((c) => c.ok), cut)
      }
      if (s.colHidden !== null) {
        verdict(`fit ${label}: the column's end is inside the window with the main area at its start`, s.colHidden <= 0.5, `${s.colHidden} px of the column below the window (column ${s.colTop} to ${s.colBottom}, window ${h})`)
        if (report !== null) figure(`fit ${label}: column end hidden below the window`, s.colHidden, report)
        // The main area at its end: the column's top no higher than the bar's bottom (report: 32 px under it).
        await toEnd(page, 'main')
        const e = await snap(page)
        const under = Math.max(0, r1((e.barBottom ?? 0) - (e.colTop ?? 0)))
        verdict(`fit ${label}: at the main area's end the column's top is not under the bar`, under <= 0.5, `the column's top ${e.colTop}, the bar's bottom ${e.barBottom}: ${under} px under it`)
        if (route === 'explorer' && w === 1440 && h === 1000) figure(`fit ${label}: the column's top under the bar at the main area's end`, under, 32)
      }
      await page.context().close()
    }
    // With a toast up, and while a picture is being made (the export's drawing is put off the screen to the left): the
    // document still has nothing to scroll, sampled every frame from the click until the file arrives.
    {
      const page = await open('explorer', 1440, 1000)
      await page.getByRole('button', { name: 'Export', exact: true }).click()
      await page.getByRole('menuitem', { name: 'Copy link' }).click()
      const toast = await page.waitForSelector('[data-slot="toast"]', { timeout: 3000 }).then(() => true, () => false)
      const s = await snap(page)
      verdict('fit #explorer 1440x1000, a toast up: the document does not scroll', toast && s.docMax <= 0, { toast, documentScrolls: s.docMax })
      await page.waitForTimeout(300)
      await page.evaluate(() => {
        const w = /** @type {any} */ (window)
        w.__docMax = []
        const t0 = performance.now()
        const tick = () => {
          w.__docMax.push({ max: document.documentElement.scrollHeight - innerHeight, stage: !!document.querySelector('[data-export-stage]') })
          if (performance.now() - t0 < 4000) requestAnimationFrame(tick)
        }
        tick()
      })
      await page.getByRole('button', { name: 'Export', exact: true }).click()
      const [file] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), page.getByRole('menuitem', { name: 'Chart as PNG' }).click()])
      const seen = /** @type {{ max: number, stage: boolean }[]} */ (await page.evaluate(() => /** @type {any} */ (window).__docMax))
      const during = seen.filter((x) => x.stage)
      verdict('fit #explorer 1440x1000, a picture being made: the document does not scroll at any frame', !!file && during.length > 0 && seen.every((x) => x.max <= 0), { file: !!file, framesWithTheDrawing: during.length, mostScroll: Math.max(...seen.map((x) => x.max)) })
      await page.context().close()
    }
  }

  // ---- wheel ---------------------------------------------------------------------------------------------------------
  if (parts.includes('wheel')) {
    for (const [route, w, h] of ROUTES.flatMap((r) => SIZES.map(([w, h]) => /** @type {[string, number, number]} */ ([r, w, h])))) {
      const label = `#${routeName(route)} ${w}x${h}`
      let page = await open(route, w, h)
      const s0 = await snap(page)
      if (s0.colTop !== null) {
        await wheel(page, 'column', 100, 30)
        const s1 = await snap(page)
        verdict(`wheel ${label}: the wheel over the column alone reaches its end, whole in the window`, (s1.col ?? 0) >= (s1.colMax ?? 0) - 1 && (s1.colHidden ?? 0) <= 0.5, `column ${s1.col}/${s1.colMax}, ${s1.colHidden} px still below the window`)
        if (route === 'explorer' && w === 1440) figure(`wheel ${label}: column end still hidden after 30 wheels over the column`, s1.colHidden ?? 0, 65.6)
        verdict(`wheel ${label}: the wheel over the column moves nothing else`, near(s1.main, s0.main) && near(s1.colTop ?? 0, s0.colTop ?? 0), `main ${s0.main} -> ${s1.main}, the column's box ${s0.colTop} -> ${s1.colTop}`)
      }
      await page.context().close()
      page = await open(route, w, h)
      const m0 = await snap(page)
      await toEnd(page, 'main')
      const m1 = await snap(page)
      verdict(`wheel ${label}: the wheel over the main area reaches its end`, m1.main >= m1.mainMax - 1, `main ${m1.main}/${m1.mainMax}`)
      if (m0.colTop !== null) verdict(`wheel ${label}: the wheel over the main area leaves the column where it is`, near(m1.colTop ?? 0, m0.colTop ?? 0) && near(m1.col ?? 0, m0.col ?? 0), `the column's box ${m0.colTop} -> ${m1.colTop}, its scroll ${m0.col} -> ${m1.col}`)
      await page.context().close()
      page = await open(route, w, h)
      // A reader's pointer can rest anywhere in a region, its last rows included: on this fresh page, one wheel 8 px
      // above the region's visible bottom edge moves each region that has room to scroll. Headless Chrome dropped
      // every wheel in the window's bottom 87 px on about half the pages until harness.mjs `launch` gave each window
      // room below its viewport (feedback round 1, wheel-drawer report); this is the verdict that went red on it.
      for (const which of /** @type {const} */ (['main', 'column'])) {
        const b = await page.evaluate((which) => {
          const r = /** @type {any} */ (window).__regions()
          const el = which === 'main' ? (r.mainIsDocument ? null : r.main) : r.column
          if (!el) return null
          const box = el.getBoundingClientRect()
          const x = Math.round(box.left + Math.min(box.width / 2, 150))
          const y = Math.round(Math.min(box.bottom, innerHeight) - 8)
          const hit = document.elementFromPoint(x, y)
          return { x, y, height: innerHeight, mine: !!hit && el.contains(hit), from: el.scrollTop, max: el.scrollHeight - el.clientHeight }
        }, which)
        if (!b || b.max < 1) continue
        await page.mouse.move(b.x, b.y)
        await page.mouse.wheel(0, 120)
        await page.waitForTimeout(350)
        const s = await snap(page)
        const after = (which === 'main' ? s.main : s.col) ?? 0
        verdict(`wheel ${label}: one wheel at the bottom row of the ${which === 'main' ? 'main area' : 'column'} (y ${b.y} of ${b.height}) moves it`, b.mine && after > b.from, `pointer over the region: ${b.mine}; ${which} ${b.from} -> ${after} of ${b.max}`)
        await page.evaluate((which) => {
          const r = /** @type {any} */ (window).__regions()
          const el = which === 'main' ? r.main : r.column
          if (el) el.scrollTop = 0
        }, which)
        await page.waitForTimeout(200)
      }
      // F6: each region keeps the kit's `contain` as shipped (no rule aims at it). In this layout its effect cannot be
      // seen headless: a region's wheel chains only to the document, which has nothing to scroll; so it is read here.
      const contain = await page.evaluate(() => [...document.querySelectorAll('[data-region]')].map((v) => `${v.getAttribute('data-region')} ${getComputedStyle(v).overscrollBehaviorY}`))
      verdict(`wheel ${label}: each region keeps the kit's overscroll containment (F6)`, contain.length > 0 && contain.every((x) => x.endsWith(' contain')), contain)
      const z = await deadZones(page, false)
      verdict(`wheel ${label}: the wheel over every scroll area in the main area moves the main area (no dead zone)`, z.dead.length === 0, z)
      await page.context().close()
    }
  }

  // ---- fold ----------------------------------------------------------------------------------------------------------
  if (parts.includes('fold')) {
    /** @type {[string, string, number, number, number][]} the report's scenario, route, w, h, its figure */
    const cases = [
      ['ex-power-close', 'explorer', 1440, 1000, 454],
      ['ex-power-open-wobble', 'explorer', 1440, 1000, 25],
      ['releases-power', 'releases', 1440, 1000, 0],
      ['ex-power-close-800', 'explorer', 1440, 800, 454],
    ]
    for (const [name, route, w, h, report] of cases) {
      const page = await open(route, w, h)
      const label = `fold ${name} (#${route} ${w}x${h})`
      try {
        const seen = await page.evaluate(() => {
          const column = /** @type {any} */ (window).__regions().columnBox
          // A fold control: whatever shows and hides a part of the column in place (a list's popup or a combobox is not
          // one). Pick runs…'s hardware groups are a list inside Compare, and not on these addresses.
          const folds = [...(column?.querySelectorAll('[aria-expanded]:not([aria-haspopup]):not([role="combobox"])') ?? [])].map((b) => (b.textContent ?? '').trim().slice(0, 20))
          const card = column?.querySelector('.control-groups-card[data-group="power"]')
          const rows = [...(card?.querySelectorAll('.ui-field') ?? [])].map((f) => ({
            label: f.querySelector('label')?.textContent ?? '',
            unit: f.querySelector('.server-power-unit')?.textContent ?? '',
            drawn: f.checkVisibility() && !f.closest('[inert]'),
          }))
          return { folds, titles: [...(column?.querySelectorAll('h2') ?? [])].map((h) => h.textContent), title: card?.querySelector('h2')?.textContent ?? null, rows }
        })
        verdict(`${label}: no fold control in the column (F11), so ${report ? `the report's ${report} px` : 'a fold jump'} cannot be set up`, seen.folds.length === 0 && (await foldOf(page, 'Server power')) === null, seen.folds)
        if (route === 'explorer') verdict(`${label}: the column is Model and scenario and Compare, with no power group (it is on the chart bar)`, seen.titles.join('|') === 'Model and scenario|Compare' && seen.title === null, seen)
        else verdict(`${label}: Server power drawn, every field shown with "kW" after its figure`, seen.title === 'Server power' && seen.rows.length > 0 && seen.rows.every((r) => r.drawn && r.unit === 'kW'), seen)
        // At the column's end, nothing in the column moves by itself: its scroll and its length, every frame for 900 ms.
        await toEnd(page, 'column')
        await page.evaluate(() => {
          const w = /** @type {any} */ (window)
          w.__samples = []
          const t0 = performance.now()
          const tick = () => {
            w.__samples.push(w.__snap())
            if (performance.now() - t0 < 900) requestAnimationFrame(tick)
          }
          tick()
        })
        await page.waitForTimeout(1000)
        /** @type {State[]} */
        const samples = await page.evaluate(() => /** @type {any} */ (window).__samples)
        const s0 = /** @type {State} */ (samples[0])
        const moved = Math.max(0, ...samples.map((x) => Math.max(Math.abs((x.col ?? 0) - (s0.col ?? 0)), Math.abs((x.colMax ?? 0) - (s0.colMax ?? 0)), Math.abs(x.main - s0.main))))
        verdict(`${label}: at the column's end nothing moves (its scroll, its length and the main area's, within 1 px at every frame for 900 ms)`, moved <= 1, { moved: r1(moved), col: s0.col, colMax: s0.colMax, frames: samples.length })
      } finally {
        await page.context().close()
      }
    }
  }

  // ---- jump ----------------------------------------------------------------------------------------------------------
  if (parts.includes('jump')) {
    /**
     * @typedef {{ name: string, route: string, vp: [number, number], fold: 'closed' | 'needed' | 'open', pre?: (page: Page, col: Locator) => Promise<void>,
     *   main: number | 'end', col: 'end' | 'near-end' | 0, target: (page: Page, col: Locator) => Locator, act?: (page: Page, at: { x: number, y: number }) => Promise<void>,
     *   changed: 'hash' | 'expanded', report?: { figure: number, of: 'target' | 'main' | 'colPeak' }, hold?: 'column' | 'main' }} Scenario
     */
    const radio = (/** @type {string | RegExp} */ name) => (/** @type {Page} */ _p, /** @type {Locator} */ col) => col.getByRole('radio', { name }).first()
    const button = (/** @type {string} */ name) => (/** @type {Page} */ _p, /** @type {Locator} */ col) => col.getByRole('button', { name, exact: true }).first()
    const openFold = (/** @type {string} */ name) => async (/** @type {Page} */ page) => {
      const f = await foldOf(page, name)
      if (f && (await f.getAttribute('aria-expanded')) === 'false') {
        await f.click()
        await page.waitForTimeout(600)
      }
    }
    const pick = async (/** @type {Page} */ page, /** @type {Locator} */ col) => {
      await col.getByRole('radio', { name: 'Pick runs…' }).first().click()
      await page.waitForTimeout(600)
    }
    // RNGD vs GPU: another Shape from the band, one whose table has fewer rows. Pressed where the pointer is (`at`), as a
    // reader's mouse does: Playwright's locator.click first scrolls its target into view, which no mouse does.
    const shorterShape = async (/** @type {Page} */ page, /** @type {{ x: number, y: number }} */ at) => {
      await page.mouse.click(at.x, at.y)
      await page.waitForTimeout(300)
      const b = await page.getByRole('option').filter({ hasText: '2048/128' }).first().boundingBox()
      if (!b) throw new Error('the Shape list drew no such option')
      await page.mouse.click(b.x + Math.min(20, b.width / 2), b.y + b.height / 2)
    }
    /** @type {Scenario[]} */
    const SCENARIOS = [
      // The report's (reports/scroll-investigation.md section 3), while their fold exists.
      { name: 'ex-pick-back', route: 'explorer', vp: [1440, 1000], fold: 'closed', pre: pick, main: 82, col: 'end', target: radio(/^vs /), changed: 'hash', report: { figure: 284, of: 'target' } },
      { name: 'ex-power-close', route: 'explorer', vp: [1440, 1000], fold: 'needed', pre: openFold('Power and cost'), main: 82, col: 'end', target: button('Power and cost'), changed: 'expanded', report: { figure: 454, of: 'target' } },
      { name: 'ex-releases-800', route: 'explorer', vp: [1440, 800], fold: 'closed', main: 82, col: 'end', target: radio('Across releases'), changed: 'hash', report: { figure: 195, of: 'target' } },
      { name: 'ex-power-open-wobble', route: 'explorer', vp: [1440, 1000], fold: 'needed', main: 82, col: 'end', target: button('Power and cost'), changed: 'expanded', report: { figure: 25, of: 'colPeak' } },
      // The unfolded column (Codex #8): the column
      // scrolled as far toward its end as still shows the control, so a shrink would clamp it.
      // Measured in task 1 on the build before the round: with Power and cost open, "Pick runs…" then "vs" (1440x1000,
      // 1440x800, 1280x720) and "Across releases" (1440x800, 1280x720) cannot clamp from any column scroll that still
      // shows the control (the content left below it is taller than the column's view), so they are not fixtures here.
      // Re-measured on the app layout (task 4, before the hold): ex-releases-open moves the radio 175 px (139 in the old
      // layout). "Across releases" and "Pick runs…" then "vs" at the other sizes still cannot clamp on the app layout
      // (probed in task 4: the content left below the control is taller than the column's view). Each is held (F9) and
      // then read for the hold itself (`hold`): the space kept, not scrolled into, gone on the way back up, and never a
      // gap at the start. RNGD vs GPU's three (Server power's card leaving its column) went with the column.
      { name: 'ex-releases-open', route: 'explorer', vp: [1440, 1000], fold: 'open', main: 82, col: 'near-end', target: radio('Across releases'), changed: 'hash', hold: 'column' },
      // RNGD vs GPU's band stands still, so a setting in it is in view with the table
      // scrolled 350 px: 2048/128's 8 rows then leave content on screen and 155 px less to scroll (layout plan, task 4).
      { name: 'su-shape-shorter', route: 'summary?show=all', vp: [1440, 800], fold: 'open', main: 350, col: 0, target: (p) => p.locator('[data-setup]').getByRole('combobox').filter({ hasText: '1024/1024' }).first(), act: shorterShape, changed: 'hash', hold: 'main' },
    ]
    for (const sc of SCENARIOS) {
      if (scenarioArg && sc.name !== scenarioArg) continue
      const page = await open(sc.route, sc.vp[0], sc.vp[1])
      const col = page.locator('[data-region="column"], .side-page-column').first()
      const label = `jump ${sc.name} (#${sc.route} ${sc.vp[0]}x${sc.vp[1]})`
      const foldName = 'Power and cost'
      const fold = await foldOf(page, foldName)
      if (sc.fold !== 'open' && !fold) {
        console.log(`NOTE  ${label}: no ${foldName} fold in the column (F11), so this scenario of the report no longer exists; the unfolded scenarios stand for it`)
        await page.context().close()
        continue
      }
      try {
        if (sc.pre) {
          await sc.pre(page, col)
          // The set-up clicks may have scrolled either region (a click brings its control into view): back to the start.
          await wheel(page, 'main', -400, 20)
          await wheel(page, 'column', -400, 10)
        }
        if (sc.main === 'end') await toEnd(page, 'main')
        else if (sc.main) await wheel(page, 'main', sc.main)
        if (sc.col !== 0) await toEnd(page, 'column')
        const target = sc.target(page, col)
        await target.evaluate((el) => el.setAttribute('data-sc-target', ''))
        // Near the end: wheel back up until the target is whole in its region's view and the window. Its region's view,
        // not only the window under the bar: from task 11a (F30 A) a control at the main area's end can sit under the
        // title's strip, between the bar and the region's top.
        const inView = () =>
          target.evaluate((el) => {
            const r = /** @type {any} */ (window).__regions()
            const b = el.getBoundingClientRect()
            const bar = r.bar ? r.bar.getBoundingClientRect().bottom : 0
            const v = r.column && r.column.contains(el) ? r.column.getBoundingClientRect() : !r.mainIsDocument && r.main.contains(el) ? r.main.getBoundingClientRect() : { top: bar, bottom: innerHeight }
            return b.height > 0 && b.top >= Math.max(v.top, bar) - 0.5 && b.bottom <= Math.min(v.bottom, innerHeight) + 0.5
          })
        const targetIn = await target.evaluate((el) => (/** @type {any} */ (window).__regions().column?.contains(el) ? 'column' : 'main'))
        for (let i = 0; i < 80 && !(await inView()); i++) await wheel(page, targetIn, -20)
        const visible = await inView()
        const tb = await target.boundingBox()
        if (!tb) throw new Error('the target has no box')
        const at = { x: tb.x + Math.min(20, tb.width / 2), y: tb.y + tb.height / 2 }
        const hit = await page.evaluate(({ x, y }) => {
          const e = document.elementFromPoint(x, y)
          const t = document.querySelector('[data-sc-target]')
          return !!e && !!t && (e === t || t.contains(e) || (e.contains(t) && e.tagName === 'LABEL'))
        }, at)
        const expanded = await target.getAttribute('aria-expanded')
        const checked = await target.getAttribute('aria-checked')
        // Sample every frame from just before the click to 900 ms after it.
        await page.evaluate(() => {
          const w = /** @type {any} */ (window)
          w.__samples = []
          const t0 = performance.now()
          const tick = () => {
            w.__samples.push({ t: Math.round(performance.now() - t0), ...w.__snap() })
            if (performance.now() - t0 < 1300) requestAnimationFrame(tick)
          }
          tick()
        })
        await page.waitForTimeout(100)
        const before = await snap(page)
        if (sc.act) await sc.act(page, at)
        else await page.mouse.click(at.x, at.y)
        await page.waitForTimeout(1300)
        /** @type {State[]} */
        const samples = (await page.evaluate(() => /** @type {any} */ (window).__samples)).filter((/** @type {State} */ s) => (s.t ?? 0) >= 100)
        const after = /** @type {State} */ (samples[samples.length - 1])
        const peak = (/** @type {(s: State) => number | null} */ f) => Math.max(0, ...samples.map((s) => Math.abs((f(s) ?? 0) - (f(before) ?? 0))))
        const moved = { target: peak((s) => s.target), col: peak((s) => s.col), main: peak((s) => s.main), colBox: peak((s) => s.colTop) }
        const final = { target: Math.abs((after.target ?? 0) - (before.target ?? 0)), main: Math.abs(after.main - before.main), col: Math.abs((after.col ?? 0) - (before.col ?? 0)) }
        // The fixture (Codex #8): in view, hit, the change made, the content shorter by enough to clamp.
        const nowExpanded = await page.locator('[data-sc-target]').first().getAttribute('aria-expanded').catch(() => null)
        const changed = sc.changed === 'hash' ? after.hash !== before.hash : nowExpanded !== expanded
        // Shorter by its text and controls (a hold keeps the scroll height), or by its scroll height (a fold that closes
        // keeps its fields laid out, clipped).
        const colShrink = r1(Math.max((before.colEnd ?? 0) - (after.colEnd ?? 0), (before.colMax ?? 0) - (after.colMax ?? 0)))
        const mainShrink = r1(Math.max(before.mainEnd - after.mainEnd, before.mainMax - after.mainMax))
        const clampCol = colShrink > 0 && (before.col ?? 0) > (before.colMax ?? 0) - colShrink + 0.5
        const clampMain = mainShrink > 0 && before.main > before.mainMax - mainShrink + 0.5
        const growing = sc.changed === 'expanded' && expanded === 'false'
        const fixtureOk = visible && hit && changed && (growing || clampCol || clampMain)
        verdict(`${label}: the fixture holds (the target in view and hit, the click took, the content got shorter by enough to clamp)`, fixtureOk, {
          visible, hit, changed, aria: { expanded, checked }, columnShorter: colShrink, mainShorter: mainShrink, wouldClamp: { column: clampCol, main: clampMain, grows: growing },
        })
        const ok = moved.target <= 1 && moved.col <= 1 && moved.main <= 1
        verdict(`${label}: nothing moves under the pointer (the target, the column's scroll, the main area's, each within 1 px at every frame)`, ok, {
          peak: { target: r1(moved.target), column: r1(moved.col), main: r1(moved.main), columnBox: r1(moved.colBox) },
          final: { target: r1(final.target), column: r1(final.col), main: r1(final.main) },
          before: { col: before.col, colMax: before.colMax, main: before.main, mainMax: before.mainMax },
          after: { col: after.col, colMax: after.colMax, main: after.main, mainMax: after.mainMax },
        })
        if (sc.report) {
          const m = sc.report.of === 'target' ? final.target : sc.report.of === 'main' ? final.main : moved.col
          figure(`${label}: ${sc.report.of === 'target' ? 'the clicked control moved' : sc.report.of === 'main' ? 'the main area (the page) moved' : "the column's scroll dipped"}`, m, sc.report.figure)
        }
        if (sc.hold) await holdChecks(page, label, sc.hold)
      } finally {
        await page.context().close()
      }
    }
  }

  // ---- jump: Data, a filter that empties the list (portal-orch's call on Codex #6 and #10) ------------------------------
  // The region holds its length only while what is on screen still has content. Near the top, with the search field in
  // view, a search that matches nothing leaves the filters and the empty panels on screen: held, nothing moves. Deep in
  // the list (3,000 px), the same result lies wholly above the scroll: the region lets go, and the browser shows the end of
  // the new content, never a view of only empty space. The deep change comes by the address (the field is far above:
  // typing in it would scroll it into view), as it would on Back or from another tab. Since round 1 task 10 the long list
  // is the Run tab's table (`by=run`): the Platform tab, shown on arrival, is too short to clamp.
  if (parts.includes('jump') && (!scenarioArg || scenarioArg.startsWith('data-'))) {
    const NOTHING = 'zzzz-no-such-run'
    for (const sc of [
      { name: 'data-empties-near', main: 120, vp: /** @type {[number, number]} */ ([1440, 1000]) },
      { name: 'data-empties-deep', main: 3000, vp: /** @type {[number, number]} */ ([1440, 1000]) },
    ]) {
      if (scenarioArg && sc.name !== scenarioArg) continue
      const page = await open('data?by=run', sc.vp[0], sc.vp[1])
      const label = `jump ${sc.name} (#data?by=run ${sc.vp[0]}x${sc.vp[1]})`
      try {
        const field = page.getByRole('searchbox', { name: 'Model or version' }).or(page.getByLabel('Model or version')).first()
        await field.evaluate((el) => el.setAttribute('data-sc-target', ''))
        await page.evaluate((to) => {
          const r = /** @type {any} */ (window).__regions()
          r.main.scrollTop = to
        }, sc.main)
        await page.waitForTimeout(300)
        const deep = sc.main > 1000
        const { before, samples, after } = await sampled(page, async () => {
          if (deep)
            await page.evaluate((q) => {
              history.replaceState(history.state, '', `#data?by=run&q=${q}`)
              window.dispatchEvent(new HashChangeEvent('hashchange'))
            }, NOTHING)
          else {
            const b = await field.boundingBox()
            if (!b) throw new Error('the search field has no box')
            await page.mouse.click(b.x + 20, b.y + b.height / 2)
            await page.keyboard.type(NOTHING)
            await page.keyboard.press('Enter')
          }
        })
        const shrink = r1(Math.max(before.mainEnd - after.mainEnd, before.mainMax - after.mainMax))
        const wouldClamp = shrink > 0 && before.main > before.mainMax - shrink + 0.5
        const empty = await page.evaluate(() => /** @type {any} */ (window).__regions().main.innerText.includes('No run matches'))
        verdict(`${label}: the fixture holds (the search took, nothing matches, the list got shorter by enough to clamp)`, after.hash.includes('q=zzzz') && empty && wouldClamp, { hash: after.hash, empty, mainShorter: shrink, before: { main: before.main, mainMax: before.mainMax } })
        const end = await page.evaluate(() => {
          const r = /** @type {any} */ (window).__regions()
          const v = r.main
          const body = v.querySelector(':scope > .portal-region-hold > *')
          const vt = v.getBoundingClientRect().top
          const bb = body.getBoundingClientRect()
          return { top: v.scrollTop, client: v.clientHeight, max: v.scrollHeight - v.clientHeight, natural: bb.height, held: v.hasAttribute('data-held'), shows: bb.bottom - parseFloat(getComputedStyle(body).paddingBlockEnd) - vt }
        })
        if (!deep) {
          const moved = { target: Math.max(0, ...samples.map((x) => Math.abs((x.target ?? 0) - (before.target ?? 0)))), main: Math.max(0, ...samples.map((x) => Math.abs(x.main - before.main))) }
          verdict(`${label}: nothing moves (the search field and the main area's scroll, within 1 px at every frame), and the view still shows content`, moved.target <= 1 && moved.main <= 1 && end.shows >= end.client / 4, { peak: moved, end })
        } else {
          const naturalMax = Math.max(0, Math.round(end.natural) - end.client)
          verdict(`${label}: the view is not left on empty space: the region lets go and shows the end of the new content`, !end.held && Math.abs(end.top - naturalMax) <= 1 && end.shows > 0, { end, naturalMax })
        }
      } finally {
        await page.context().close()
      }
    }
  }

  // ---- jump: an open Select is not closed by a hold (kit K27 watch, plan task 4) --------------------------------------
  // The kit's Select closes on any scroll that moves its trigger, so a hold that wrote the scroll would close it. Here a
  // Select in the column is open, with the column at its end, when content under it gets shorter (a late change: the
  // column's last card loses its last line, by a style; no reader can make a change while a list is open). Held, nothing
  // scrolls and the list stays open; let go, the browser clamps the column, which closes it.
  if (parts.includes('jump') && (!scenarioArg || scenarioArg === 'select-open')) {
    const page = await open('releases', 1280, 720)
    const label = 'jump select-open (#releases 1280x720)'
    try {
      await toEnd(page, 'column')
      const col = page.locator('[data-region="column"]').first()
      const trigger = col.getByRole('combobox').filter({ hasText: '1024/1024' }).first()
      const tb = await trigger.boundingBox()
      if (!tb) throw new Error('no Shape select in the column')
      await page.mouse.click(tb.x + 20, tb.y + tb.height / 2)
      await page.waitForTimeout(400)
      const open1 = await page.getByRole('listbox').first().isVisible().catch(() => false)
      const before = await snap(page)
      await page.addStyleTag({ content: '[data-region="column"] [data-slot="card"]:last-of-type [data-slot="card-content"] > * > :last-child { display: none !important }' })
      await page.waitForTimeout(800)
      const after = await snap(page)
      const open2 = await page.getByRole('listbox').first().isVisible().catch(() => false)
      const shrink = r1(Math.max((before.colEnd ?? 0) - (after.colEnd ?? 0), 0))
      verdict(`${label}: the fixture holds (the list opened, the column at its end got shorter)`, open1 && shrink > 1 && (before.col ?? 0) >= (before.colMax ?? 0) - 1, { open: open1, columnShorter: shrink, col: before.col, colMax: before.colMax })
      verdict(`${label}: the list stays open and the column does not move`, open2 && Math.abs((after.col ?? 0) - (before.col ?? 0)) <= 1, { open: open2, col: [before.col, after.col] })
      await page.keyboard.press('Escape')
    } finally {
      await page.context().close()
    }
  }

  // ---- load ----------------------------------------------------------------------------------------------------------
  // Tooling task 2b (the round's Codex code review #3 and #9): the files are held by interception, and each file the
  // page asks for is recorded with when it was asked for and let go, in the page's clock. The held interval is from the
  // input to the last file let go, measured from those records, not inferred from a changed address or a few samples:
  //   - Explorer: at least one file asked for after the input and held; the loading state seen (a busy panel); the main
  //     area's scroll compared both ways (up or down) from just before the input to the end of the held interval, the
  //     first 100 ms included; the sampling continuous over it (no gap over LOAD_MAX_GAP_MS);
  //   - RNGD vs GPU and Releases: every frame from the first file asked for to the last let go shows the panel busy
  //     (data-busy) and no shorter than it was drawn in full, not only the frames already marked busy.
  if (parts.includes('load')) {
    const HOLD = 600
    const LOAD_MAX_GAP_MS = 120
    /**
     * Holds every request the page makes for HOLD ms, and records the data files (data/…) asked for: when (the page's
     * clock) and when let go.
     * @param {Page} page
     * @returns {Promise<{ files: { url: string, at: number, released: number }[], pending: () => number }>}
     */
    const holdFiles = async (page) => {
      /** @type {{ url: string, at: number, released: number }[]} */
      const files = []
      let waiting = 0
      const now = () => page.evaluate(() => performance.now()).catch(() => NaN)
      await page.route('**/*', async (route) => {
        const url = route.request().url()
        const data = /\/data\//.test(new URL(url).pathname)
        waiting++
        const at = data ? await now() : NaN
        await new Promise((done) => setTimeout(done, HOLD))
        const released = data ? await now() : NaN
        if (data) files.push({ url: new URL(url).pathname, at, released })
        waiting--
        await route.continue().catch(() => undefined)
      })
      return { files, pending: () => waiting }
    }
    /** Waits until no request is held (the page has asked for everything it will), at least `min` ms. @param {() => number} pending @param {number} min */
    const settledAfter = async (pending, min) => {
      const began = Date.now()
      let quiet = 0
      while (Date.now() - began < 10_000) {
        await new Promise((done) => setTimeout(done, 100))
        quiet = pending() === 0 ? quiet + 100 : 0
        if (Date.now() - began >= min && quiet >= 300) return
      }
    }
    /** The largest gap between two samples in [from, to], and whether the samples reach both ends. @param {{ t: number }[]} ss @param {number} from @param {number} to */
    const coverage = (ss, from, to) => {
      const inside = ss.filter((x) => x.t >= from && x.t <= to)
      let gap = 0
      for (let i = 1; i < inside.length; i++) gap = Math.max(gap, (inside[i]?.t ?? 0) - (inside[i - 1]?.t ?? 0))
      const first = inside[0]?.t ?? Infinity
      const last = inside[inside.length - 1]?.t ?? -Infinity
      return { samples: inside.length, maxGapMs: Math.round(gap), startsMs: Math.round(first - from), endsMs: Math.round(to - last), covered: inside.length >= 5 && gap <= LOAD_MAX_GAP_MS && first - from <= LOAD_MAX_GAP_MS && to - last <= LOAD_MAX_GAP_MS }
    }

    const page = await open('explorer', 1440, 1000)
    await wheel(page, 'main', 400)
    const held = await holdFiles(page)
    await page.evaluate(() => {
      const w = /** @type {any} */ (window)
      const cards = () => {
        const all = [...document.querySelectorAll('[data-slot="card"]')]
        const chart = all.find((c) => c.querySelector('[data-basis-lines]'))
        const batches = all.find((c) => [...c.querySelectorAll('h2')].some((h) => h.textContent?.trim().startsWith('Batches')))
        const head = batches ? [...batches.querySelectorAll('h2')].find((h) => h.textContent?.trim().startsWith('Batches')) : null
        // The loading state: a panel kept while its view loads (data-busy, use-kept-height.ts) or marked busy (aria-busy).
        const busy = !!document.querySelector('main [data-busy], main [aria-busy="true"]')
        return { chart: chart ? chart.getBoundingClientRect().height : null, batches: batches ? batches.getBoundingClientRect().height : null, head: head ? head.getBoundingClientRect().top : null, busy }
      }
      w.__cards = cards
      w.__samples = []
      const tick = () => {
        w.__samples.push({ t: performance.now(), ...w.__snap(), ...cards() })
        if (!w.__stop) requestAnimationFrame(tick)
      }
      tick()
    })
    await page.waitForTimeout(100)
    // Just before the input: the place and sizes everything is compared with.
    const before = await page.evaluate(() => ({ t: performance.now(), .../** @type {any} */ (window).__snap(), .../** @type {any} */ (window).__cards() }))
    await page.locator('[data-region="column"], .side-page-column').first().getByRole('radio', { name: 'Across releases' }).first().click()
    await settledAfter(held.pending, 1200)
    await page.evaluate(() => { /** @type {any} */ (window).__stop = true })
    /** @type {(State & { t: number, chart: number | null, batches: number | null, head: number | null, busy: boolean })[]} */
    const samples = await page.evaluate(() => /** @type {any} */ (window).__samples)
    await page.unroute('**/*')
    const files = held.files.filter((f) => f.at >= before.t)
    const end = Math.max(...files.map((f) => f.released))
    const during = samples.filter((s) => s.t >= before.t && s.t <= end)
    const cover = coverage(samples, before.t, end)
    const last = /** @type {(typeof samples)[number]} */ (samples[samples.length - 1])
    const dip = Math.max(0, ...during.map((s) => Math.abs(s.main - before.main)))
    const chartLoss = Math.max(0, ...during.map((s) => (before.chart ?? 0) - (s.chart ?? 0)))
    const batchesLoss = Math.max(0, ...during.map((s) => (before.batches ?? 0) - (s.batches ?? 0)))
    const headMove = Math.max(0, ...during.map((s) => Math.abs((s.head ?? 0) - (before.head ?? 0))))
    const loaded = last.hash !== before.hash
    const busySeen = during.filter((s) => s.busy).length
    verdict('load the view switched, and the files were held while sampled', loaded && files.length > 0 && cover.covered, { hash: last.hash, filesHeld: files.length, heldMs: files.length ? Math.round(end - before.t) : null, ...cover })
    verdict('load while the files are held, Explorer shows it is loading (a busy panel)', busySeen > 0, { busySamples: busySeen, of: during.length })
    verdict('load while the files are held, the main area keeps its scroll', dip <= 1, `main ${before.main}, moved ${r1(dip)} at most while held (up or down, from just before the input), ${last.main} once loaded`)
    verdict('load while the files are held, the chart card keeps its height', chartLoss <= 1, `${before.chart} -> ${r1((before.chart ?? 0) - chartLoss)} at its lowest`)
    verdict('load while the files are held, the Batches card keeps its height', batchesLoss <= 1, `${before.batches} -> ${r1((before.batches ?? 0) - batchesLoss)} at its lowest`)
    verdict('load while the files are held, the Batches heading stays where it was', headMove <= 1, `moved ${r1(headMove)} px at most`)
    figure('load the main area (the page) jumped up while files were held', dip, 197)
    figure('load the chart card got shorter while files were held', chartLoss, 39)
    figure('load the Batches card got shorter while files were held', batchesLoss, 235)
    await page.context().close()

    // F10 on RNGD vs GPU's and Releases' result panels: a Shape change with the files held 600 ms. The panel is busy
    // (data-busy) while they load and never gets shorter than it was drawn in full. (Re-read for Releases task 7: the
    // panel drawn in full now holds the table, Featured's rows, not a one-line stand-in; the verdict is unchanged.)
    for (const route of ['summary', 'releases']) {
      const p2 = await open(route, 1440, 1000)
      const held2 = await holdFiles(p2)
      await p2.evaluate(() => {
        const w = /** @type {any} */ (window)
        w.__samples = []
        const tick = () => {
          const c = document.querySelector('[data-region="main"] [data-slot="card"]')
          w.__samples.push({ t: performance.now(), h: c ? c.getBoundingClientRect().height : null, busy: !!c && c.hasAttribute('data-busy') })
          if (!w.__stop) requestAnimationFrame(tick)
        }
        tick()
      })
      await p2.waitForTimeout(100)
      const shape = p2.locator('[data-region="column"] [role="combobox"], [data-setup] [role="combobox"]').filter({ hasText: '1024/1024' }).first()
      await shape.click()
      await p2.waitForTimeout(300)
      const options = await p2.getByRole('option').allInnerTexts()
      const asked = await p2.evaluate(() => performance.now())
      await p2.getByRole('option').nth(Math.max(0, options.findIndex((o) => !o.includes('1024/1024')))).click()
      await settledAfter(held2.pending, 1200)
      await p2.evaluate(() => { /** @type {any} */ (window).__stop = true })
      /** @type {{ t: number, h: number | null, busy: boolean }[]} */
      const ss = await p2.evaluate(() => /** @type {any} */ (window).__samples)
      await p2.unroute('**/*')
      const full = ss[0]?.h ?? 0
      const files2 = held2.files.filter((f) => f.at >= asked)
      // The loading interval, from the requests: the first file asked for to the last let go.
      const from = Math.min(...files2.map((f) => f.at))
      const to = Math.max(...files2.map((f) => f.released))
      const during2 = ss.filter((x) => x.t >= from && x.t <= to)
      const cover2 = coverage(ss, from, to)
      const notBusy = during2.filter((x) => !x.busy).length
      const loss = Math.max(0, ...during2.map((x) => full - (x.h ?? 0)))
      verdict(`load #${route}: while the files are held the result panel is busy and keeps its height`, files2.length > 0 && cover2.covered && notBusy === 0 && loss <= 1, { full: r1(full), filesHeld: files2.length, heldMs: files2.length ? Math.round(to - from) : null, samplesWhileHeld: during2.length, notBusyWhileHeld: notBusy, lowestWhileHeld: r1(full - loss), ...cover2, heights: [...new Set(ss.map((x) => `${r1(x.h ?? 0)}${x.busy ? ' busy' : ''}`))] })
      await p2.context().close()
    }
  }

  // ---- tab -----------------------------------------------------------------------------------------------------------
  if (parts.includes('tab')) {
    for (const [route, w, h] of [...COLUMN_ROUTES, BAND_ROUTE].flatMap((r) => SIZES.map(([w, h]) => /** @type {[string, number, number]} */ ([r, w, h])))) {
      const page = await open(route, w, h)
      const label = `#${route} ${w}x${h}`
      // The settings: the column, or RNGD vs GPU's band.
      const side = route === BAND_ROUTE ? 'band' : 'column'
      // From the column's first tab stop, Tab while focus stays in the column.
      const firstStop = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__regions()
        const box = r.columnBox ?? document.querySelector('[data-setup]')
        const el = [...box.querySelectorAll('button, input, select, textarea, [tabindex]')].find((e) => /** @type {HTMLElement} */ (e).tabIndex >= 0 && !(/** @type {any} */ (e).disabled) && e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]'))
        if (!(el instanceof HTMLElement)) return null
        el.focus({ preventScroll: true })
        return el.textContent?.trim().slice(0, 30) || el.getAttribute('aria-label')
      })
      const start = await snap(page)
      /** @type {{ at: string, inColumn: boolean, doc: number, main: number, col: number | null, whole: boolean }[]} */
      const steps = []
      const read = () =>
        page.evaluate(() => {
          const r = /** @type {any} */ (window).__regions()
          const a = /** @type {HTMLElement} */ (document.activeElement)
          const b = a.getBoundingClientRect()
          const region = r.column && r.column.contains(a) ? r.column.getBoundingClientRect() : { top: 0, bottom: innerHeight, left: 0, right: innerWidth }
          const bar = r.bar ? r.bar.getBoundingClientRect().bottom : 0
          // Whole with its ring (the kit's 3 px focus ring; Codex #13), except the region itself, whose ring is inside it:
          // the ring is shown (a focus shadow or an outline), and the control and its ring are inside the region and the
          // window across as well as down (tooling task 2b; the round's Codex code review #11: it measured room above and
          // below only, and never that a ring was there).
          const isRegion = a === r.column
          const ring = isRegion ? 0 : 3
          const cs = getComputedStyle(a)
          const ringShown = isRegion || cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0)
          const whole =
            ringShown &&
            b.top - ring >= Math.max(region.top, bar) - 0.5 && b.bottom + ring <= Math.min(region.bottom, innerHeight) + 0.5 &&
            b.left - ring >= Math.max(region.left, 0) - 0.5 && b.right + ring <= Math.min(region.right, innerWidth) + 0.5
          const self = a === r.column ? ' (the column itself)' : ''
          return { at: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 28) + self + (ringShown ? '' : ' (no ring)'), inColumn: !!(r.columnBox ?? document.querySelector('[data-setup]'))?.contains(a), doc: Math.round(scrollY), main: Math.round(r.mainIsDocument ? scrollY : r.main.scrollTop), col: r.column ? Math.round(r.column.scrollTop) : null, whole }
        })
      let s = await read()
      steps.push(s)
      for (let i = 0; i < 40 && s.inColumn; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(200)
        s = await read()
        steps.push(s)
      }
      // F30: back up the column with Shift+Tab, each control brought into view at the top. While the column is scrolled
      // its top band fades, so each focused control, with its ring, must sit under the band (the region's scroll
      // padding at the top is the band plus F7's room).
      /** @type {{ at: string, col: number, gap: number | null }[]} */
      const up = []
      for (let i = 0; i < 40; i++) {
        await page.keyboard.press('Shift+Tab')
        await page.waitForTimeout(200)
        const u = await page.evaluate(() => {
          const r = /** @type {any} */ (window).__regions()
          const a = /** @type {HTMLElement} */ (document.activeElement)
          if (!r.column || !r.column.contains(a) || a === r.column) return null
          const probe = document.createElement('div')
          probe.style.blockSize = 'var(--portal-region-fade)'
          r.column.append(probe)
          const band = probe.getBoundingClientRect().height
          probe.remove()
          const top = r.column.getBoundingClientRect().top
          return { at: (a.getAttribute('aria-label') || a.textContent || a.tagName).trim().slice(0, 28), col: Math.round(r.column.scrollTop), gap: r.column.hasAttribute('data-fade') ? Math.round((a.getBoundingClientRect().top - 3 - (top + band)) * 10) / 10 : null }
        })
        if (!u) break
        up.push(u)
      }
      const faded = up.filter((x) => x.gap !== null)
      if (faded.length === 0) console.log(`NOTE  tab ${label}: the column is never scrolled while Shift+Tab goes up it`)
      else verdict(`tab ${label}: Shift+Tab up the column: each control brought into view sits under the top fade's band, with its ring`, faded.every((x) => /** @type {number} */ (x.gap) >= -0.5), up.map((x) => `${x.at} col ${x.col}${x.gap === null ? '' : ` gap ${x.gap}`}`).join(' | '))
      // And placed: a control in each region set 24 px under the region's top, inside the band, then reached by
      // Shift+Tab from the stop after it. Chrome scrolls a focused control only when it is not whole inside the region
      // less its scroll padding, so this is the case the padding decides: under F7's 16 px alone the control would stay
      // where it is, in the band; it must leave the band, whole, with its ring.
      for (const where of /** @type {const} */ (['column', 'main'])) {
        const BAND_AT = 24
        const placeAt = () =>
          page.evaluate(({ where, at }) => {
            const r = /** @type {any} */ (window).__regions()
            const v = /** @type {HTMLElement} */ (where === 'column' ? r.column : r.main)
            const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-band]'))
            v.scrollTop += t.getBoundingClientRect().top - (v.getBoundingClientRect().top + at)
            return Math.round((t.getBoundingClientRect().top - v.getBoundingClientRect().top) * 10) / 10
          }, { where, at: BAND_AT })
        const picked = await page.evaluate((where) => {
          const r = /** @type {any} */ (window).__regions()
          const v = /** @type {HTMLElement | null} */ (where === 'column' ? r.column : r.mainIsDocument ? null : r.main)
          if (!v || v.scrollHeight - v.clientHeight < 200) return null
          const stops = [...v.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter((e) => /** @type {HTMLElement} */ (e).tabIndex >= 0 && !(/** @type {any} */ (e).disabled) && e.getClientRects().length > 0 && e !== v)
          const vt = v.getBoundingClientRect().top
          // A control, not a box that takes focus as a whole (a figure, a table): one under 60 px tall, that the region
          // can scroll to 24 px under its top.
          const t = /** @type {HTMLElement | undefined} */ (stops.find((e) => {
            const y = e.getBoundingClientRect().top - vt + v.scrollTop
            return y > 200 && y - 24 <= v.scrollHeight - v.clientHeight - 1 && e.getBoundingClientRect().height < 60
          }))
          if (!t) return null
          t.setAttribute('data-sc-band', '')
          t.focus({ preventScroll: true })
          return (t.getAttribute('aria-label') || t.textContent || t.tagName).trim().slice(0, 28)
        }, where)
        if (!picked) continue
        await page.keyboard.press('Tab')
        await page.waitForTimeout(200)
        const offset = await placeAt()
        await page.waitForTimeout(200)
        await page.keyboard.press('Shift+Tab')
        await page.waitForTimeout(300)
        const got = await page.evaluate((where) => {
          const r = /** @type {any} */ (window).__regions()
          const v = /** @type {HTMLElement} */ (where === 'column' ? r.column : r.main)
          const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-band]'))
          const probe = document.createElement('div')
          probe.style.blockSize = 'var(--portal-region-fade)'
          v.append(probe)
          const band = probe.getBoundingClientRect().height
          probe.remove()
          const top = v.getBoundingClientRect().top
          return { focused: document.activeElement === t, scrolled: Math.round(v.scrollTop), fade: v.hasAttribute('data-fade'), band, gap: Math.round((t.getBoundingClientRect().top - 3 - (top + band)) * 10) / 10 }
        }, where)
        await page.evaluate(() => document.querySelector('[data-sc-band]')?.removeAttribute('data-sc-band'))
        verdict(`tab ${label}: a control in the ${where === 'main' ? 'main area' : 'column'} ${BAND_AT} px under its top, reached by Shift+Tab, is brought out from under the top fade's band, whole with its ring`, Math.abs(offset - BAND_AT) <= 0.5 && got.focused && (!got.fade || got.gap >= -0.5), { picked, offset, ...got })
      }
      const docPeak = Math.max(...steps.map((x) => Math.abs(x.doc - start.doc)))
      const inColumn = steps.filter((x, i) => i < steps.length - 1)
      // The controls the settings hold, by what is drawn: each must have been a step, so a walk that visits none fails
      // (Codex on task 4, C11).
      const controls = await page.evaluate((side) => {
        const box = side === 'band' ? document.querySelector('[data-setup]') : /** @type {any} */ (window).__regions().columnBox
        return [...box.querySelectorAll('[role="combobox"]')].filter((e) => e.getClientRects().length > 0 && !e.closest('[aria-hidden="true"]')).map((e) => (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 28))
      }, side)
      const expectedStops = side === 'band' ? ['Task', 'Shape (ISL / OSL)', 'furiosa-llm', 'GPU', 'vLLM', 'Devices'] : controls
      const visited = controls.length > 0 && JSON.stringify(controls) === JSON.stringify(expectedStops) && expectedStops.every((c) => inColumn.some((x) => x.at === c)) && !steps.at(-1)?.inColumn
      verdict(`tab ${label}: Tab through the ${side} never moves the document`, docPeak <= 1 && visited, visited ? steps.map((x) => `${x.at} doc ${x.doc}`).join(' | ') : { controls, expectedStops, visited: inColumn.map((x) => x.at) })
      verdict(`tab ${label}: each focused control in the ${side} is whole inside its region, with its ring`, visited && inColumn.every((x) => x.whole), visited ? inColumn.filter((x) => !x.whole).map((x) => x.at) : { controls, expectedStops, visited: inColumn.map((x) => x.at) })
      // A region focused as a whole (the column's first stop, or the main area after the column, while each overflows)
      // shows its ring inside itself, whole in the window and clear of the bar (Codex #13): the kit's ring outside the
      // area would fall off the window's edge and under the bar.
      const rings = await page.evaluate(() => {
        const out = []
        for (const v of document.querySelectorAll('[data-region]')) {
          const root = /** @type {HTMLElement} */ (v.parentElement)
          if (/** @type {HTMLElement} */ (v).tabIndex !== 0) continue
          ;/** @type {HTMLElement} */ (v).focus({ focusVisible: true, preventScroll: true })
          const after = getComputedStyle(root, '::after')
          const b = root.getBoundingClientRect()
          const bar = document.querySelector('[data-slot="navbar"], .ui-navbar')?.getBoundingClientRect().bottom ?? 0
          out.push({ region: v.getAttribute('data-region'), focusVisible: v.matches(':focus-visible'), inset: /inset/.test(after.boxShadow) && after.content !== 'none', outside: getComputedStyle(root).boxShadow, inWindow: b.left >= 0 && b.right <= innerWidth + 0.5 && b.top >= bar - 0.5 && b.bottom <= innerHeight + 0.5 })
        }
        return out
      })
      if (rings.length === 0) console.log(`NOTE  tab ${label}: no region overflows here, so none is a tab stop of its own`)
      else verdict(`tab ${label}: a region focused as a whole draws its ring inside itself, whole in the window`, rings.every((x) => x.focusVisible && x.inset && x.inWindow && x.outside === 'none'), rings)
      verdict(`tab ${label}: (control) Tab between the ${side}'s first two stops, both in view, moves nothing`, (steps[1]?.doc ?? -1) === start.doc && (steps[1]?.col ?? 0) === (start.col ?? 0), { from: firstStop, to: steps[1]?.at })
      if (route === 'explorer') {
        figure(`tab ${label}: the document scrolled while tabbing through the column`, docPeak, 477)
        const back = steps.findIndex((x) => x.doc > 1)
        console.log(`        tabbing: ${back >= 0 ? `the document went 0 -> ${steps[back]?.doc} on "${steps[back]?.at}", then ${steps[back + 1]?.doc} on "${steps[back + 1]?.at}"` : 'the document never moved'}`)
      }
      await page.context().close()
    }
  }

  // ---- title (F30 A) -------------------------------------------------------------------------------------------------
  if (parts.includes('title')) {
    // Where the title is and whether it is seen: its box as cut by every ancestor that clips (Codex #3's lesson from
    // the F30 pictures: a visually hidden h1 still has a box of its own).
    const titleAt = (/** @type {Page} */ page) =>
      page.evaluate(() => {
        const h1s = document.querySelectorAll('h1')
        const h = h1s[0]
        if (!h) return { count: 0, x: null, top: null, seen: 0, text: null, inStrip: false }
        const b = h.getBoundingClientRect()
        let t = b.top, bo = b.bottom, l = b.left, ri = b.right
        for (let a = h.parentElement; a; a = a.parentElement) {
          const cs = getComputedStyle(a)
          if (cs.overflow !== 'visible' || cs.clipPath !== 'none') {
            const c = a.getBoundingClientRect()
            t = Math.max(t, c.top), bo = Math.min(bo, c.bottom), l = Math.max(l, c.left), ri = Math.min(ri, c.right)
          }
        }
        t = Math.max(t, 0), bo = Math.min(bo, innerHeight)
        const r1 = (/** @type {number} */ x) => Math.round(x * 10) / 10
        return { count: h1s.length, x: r1(b.left), top: r1(b.top), seen: r1(Math.max(0, bo - t) * (ri - l > 2 ? 1 : 0)), text: h.textContent, inStrip: !!h.closest('.side-page-strip') }
      })
    // The title does not move while a column page loads (Codex #8: both loading states). The scenario: the site's
    // index held, so the page draws its loading state (one region, the title first in it). The run files: the index
    // in, the runs held, so the column is drawn and the main area waits.
    for (const route of [...COLUMN_ROUTES, BAND_ROUTE]) {
      for (const [w, h] of /** @type {[number, number][]} */ ([[1440, 1000], [1280, 720], [1920, 1080]])) {
        for (const [state, held] of /** @type {const} */ ([['the scenario', /\/data\/index\.json$/], ['the run files', /\/data\/runs\//]])) {
          const context = await browser.newContext({ viewport: { width: w, height: h } })
          await context.addInitScript(INIT)
          const page = await context.newPage()
          /** @type {() => void} */
          let release = () => {}
          const gate = new Promise((done) => (release = () => done(undefined)))
          let asked = 0
          await page.route(held, async (r) => {
            asked++
            await gate
            await r.continue().catch(() => undefined)
          })
          await page.goto(`${base}#${route}`)
          await page.waitForTimeout(1200)
          const loading = { ...(await titleAt(page)), busy: await page.evaluate(() => /Loading/.test(document.body.textContent ?? '') || !!document.querySelector('[aria-busy="true"]')) }
          release()
          await settle(page)
          const ready = await titleAt(page)
          const label = `title #${route} ${w}x${h}, while ${state} load${state === 'the run files' ? '' : 's'}`
          verdict(`${label}: the fixture holds (the page was loading, the file asked for)`, asked > 0 && loading.busy, { asked, busy: loading.busy })
          verdict(`${label}: the title is seen, and does not move when the page is ready (x and top within 0.5 px)`, loading.seen > 2 && ready.seen > 2 && loading.x !== null && ready.x !== null && Math.abs(loading.x - ready.x) <= 0.5 && Math.abs((loading.top ?? 0) - (ready.top ?? 0)) <= 0.5 && loading.text === ready.text, { loading, ready })
          await context.close()
        }
      }
    }
    // The title's x is the same on every page (F30: at the frame's side), and a legacy #embed link, which selects no
    // tab, keeps a visible heading (Codex #3).
    for (const [w, h] of /** @type {[number, number][]} */ ([[1440, 1000], [1280, 720], [1920, 1080]])) {
      /** @type {Record<string, any>} */
      const at = {}
      for (const route of [...ROUTES, 'embed']) {
        const page = await open(route, w, h)
        at[routeName(route)] = await titleAt(page)
        await page.context().close()
      }
      const xs = Object.values(at).map((t) => t.x)
      verdict(`title ${w}x${h}: one h1 on every page, seen, at the same x on all five pages and #embed`, Object.values(at).every((t) => t.count === 1 && t.seen > 2) && xs.every((x) => x !== null && Math.abs(x - xs[0]) <= 0.5), at)
      verdict(`title ${w}x${h}: legacy #embed keeps a visible heading, in the strip (Codex #3)`, at.embed.seen > 2 && at.embed.inStrip && at.embed.text === 'Explorer', at.embed)
    }
  }

  // ---- fade (F30, the designer's pick: the regions' content eases out at their top edge) ----------------------------
  if (parts.includes('fade')) {
    // Two pictures of the region's top band, with the fade and with it switched off (the mask removed by a style), as
    // one page reads them: the band's first row (the region's top edge) shows only what is behind the region, one
    // colour; the band differs from the unfaded one where content passes under it; and from the band's height down the
    // two are the same.
    const reader = await browser.newPage()
    // At the edge, content may differ from the backdrop by this many levels at most (in the largest channel): the
    // mask's first row lets through about 1/64 of it.
    const EDGE_STEP = 5
    /** @param {Buffer} a @param {Buffer} b @param {number} band */
    const compare = (a, b, band) =>
      reader.evaluate(
        async ([a, b, band]) => {
          const load = (/** @type {string} */ src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src })
          const [x, y] = /** @type {HTMLImageElement[]} */ (await Promise.all([load(/** @type {string} */ (a)), load(/** @type {string} */ (b))]))
          const get = (/** @type {HTMLImageElement} */ im) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d')); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data }
          const p = get(x), q = get(y), W = x.width, H = x.height
          const px = (/** @type {Uint8ClampedArray} */ d, /** @type {number} */ i) => `${d[i]},${d[i + 1]},${d[i + 2]}`
          // How far a row's pixels stray from its commonest colour, in the largest channel step (0 to 255). The mask's first
          // row is not quite transparent (its middle is half a pixel into the ramp), so a step of a few levels remains.
          const row = (/** @type {Uint8ClampedArray} */ d, /** @type {number} */ yy) => {
            /** @type {Map<string, number>} */
            const n = new Map()
            for (let xx = 0; xx < W; xx++) { const k = px(d, (yy * W + xx) * 4); n.set(k, (n.get(k) ?? 0) + 1) }
            const mode = /** @type {string} */ ([...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]).split(',').map(Number)
            let spread = 0
            for (let xx = 0; xx < W; xx++) { const i = (yy * W + xx) * 4; spread = Math.max(spread, ...[0, 1, 2].map((c) => Math.abs(d[i + c] - (mode[c] ?? 0)))) }
            return spread
          }
          let inBand = 0, below = 0
          for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
            const i = (yy * W + xx) * 4
            if (p[i] !== q[i] || p[i + 1] !== q[i + 1] || p[i + 2] !== q[i + 2]) yy < /** @type {number} */ (band) ? inBand++ : below++
          }
          return { edgeSpread: row(p, 0), unfadedEdgeSpread: row(q, 0), inBand, below }
        },
        [`data:image/png;base64,${a.toString('base64')}`, `data:image/png;base64,${b.toString('base64')}`, band],
      )
    for (const route of ROUTES) {
      for (const [w, h] of /** @type {[number, number][]} */ ([[1440, 1000], [1280, 720]])) {
        for (const where of /** @type {const} */ (['column', 'main'])) {
          const page = await open(route, w, h)
          const label = `fade #${routeName(route)} ${w}x${h}, the ${where === 'main' ? 'main area' : 'column'}`
          const read = () =>
            page.evaluate((where) => {
              const r = /** @type {any} */ (window).__regions()
              const v = /** @type {HTMLElement | null} */ (where === 'main' ? (r.mainIsDocument ? null : r.main) : r.column)
              if (!v) return null
              const probe = document.createElement('div')
              probe.style.blockSize = 'var(--portal-region-fade)'
              v.append(probe)
              const band = probe.getBoundingClientRect().height
              probe.remove()
              const b = v.getBoundingClientRect()
              return { top: v.scrollTop, max: v.scrollHeight - v.clientHeight, fade: v.hasAttribute('data-fade'), mask: getComputedStyle(v).maskImage, band, box: { x: b.left, y: b.top, width: b.width, height: b.height } }
            }, where)
          const at0 = await read()
          if (!at0 || at0.max < 80) {
            console.log(`NOTE  ${label}: ${at0 ? `scrolls ${at0.max} px only` : 'no such region'}; nothing to fade`)
            await page.context().close()
            continue
          }
          verdict(`${label}: at its top, no fade (the first screen is unchanged)`, at0.top === 0 && !at0.fade && at0.mask === 'none', at0)
          // Partway, to where content lies under the band: the unfaded band's top row must stray from one colour.
          let now = at0
          /** @type {any} */
          let seen = null
          for (let step = 0; step < 12; step++) {
            await wheel(page, where, step === 0 ? 120 : 40)
            now = /** @type {NonNullable<typeof at0>} */ (await read())
            const clip = { x: now.box.x, y: now.box.y, width: Math.min(now.box.width, w - now.box.x), height: Math.round(now.band) + 12 }
            await page.mouse.move(0, 0)
            const faded = await page.screenshot({ clip })
            const off = await page.addStyleTag({ content: '.portal-region > [data-slot="scroll-area-viewport"][data-fade] { mask-image: none !important }' })
            const unfaded = await page.screenshot({ clip })
            await off.evaluate((el) => /** @type {Element} */ (el).remove())
            seen = { scrolled: now.top, ...(await compare(faded, unfaded, Math.round(now.band))) }
            if (seen.unfadedEdgeSpread > EDGE_STEP || now.top >= now.max - 1) break
          }
          verdict(`${label}: scrolled partway, the fade shows (data-fade, a mask on the viewport), ${Math.round(now.band)} px tall, a kit space token`, now.fade && /gradient/.test(now.mask) && [16, 24, 32].includes(Math.round(now.band)), { top: now.top, mask: now.mask, band: now.band })
          verdict(`${label}: the content under the band fades out: at the region's top edge only what is behind the region shows, and from the band's height down nothing changes`, !!seen && seen.unfadedEdgeSpread > EDGE_STEP && seen.edgeSpread <= EDGE_STEP && seen.inBand > 0 && seen.below === 0, seen)
          await wheel(page, where, -400, 12)
          const back = await read()
          verdict(`${label}: back at its top, the fade goes`, !!back && back.top === 0 && !back.fade && back.mask === 'none', back)
          await page.context().close()
        }
      }
    }
    await reader.close()
  }

  // ---- keys ----------------------------------------------------------------------------------------------------------
  if (parts.includes('keys')) {
    for (const route of ROUTES) {
      for (const [w, h] of /** @type {[number, number][]} */ ([[1440, 1000], [1280, 720]])) {
        const page = await open(route, w, h)
        const label = `#${routeName(route)} ${w}x${h}`
        const top = await snap(page)
        if (top.mainMax <= 0) {
          console.log(`NOTE  keys ${label}: the main area does not overflow here, so there is nothing for the keys to scroll`)
          await page.context().close()
          continue
        }
        await page.evaluate(() => /** @type {HTMLElement | null} */ (document.activeElement)?.blur())
        /** @type {[string, (a: number, b: number, max: number) => boolean][]} */
        const keys = [
          // A key that moves down holds when the main area moved down or was already at its end; up, likewise.
          ['PageDown', (a, b, max) => b > a || a >= max - 1],
          ['Space', (a, b, max) => b > a || a >= max - 1],
          ['End', (_a, b, max) => b >= max - 1],
          ['Shift+Space', (a, b) => b < a || a <= 1],
          ['PageUp', (a, b) => b < a || a <= 1],
          ['Home', (_a, b) => b <= 1],
        ]
        const seen = []
        let ok = true
        for (const [key, holds] of keys) {
          const a = await snap(page)
          await page.keyboard.press(key)
          await page.waitForTimeout(500)
          const b = await snap(page)
          const k = holds(a.main, b.main, b.mainMax) && b.doc === 0 && near(b.col ?? 0, a.col ?? 0)
          ok &&= k
          seen.push(`${key} ${a.main}->${b.main}${k ? '' : ' (no)'}`)
        }
        verdict(`keys ${label}: with focus on the body, the page keys scroll the main area (and nothing else)`, ok, seen.join(', '))
        // From the bar: the current page's tab focused, Page Down scrolls the main area and the page stays.
        const tab = page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first()
        if (await tab.count()) {
          await tab.focus()
          const a = await snap(page)
          await page.keyboard.press('PageDown')
          await page.waitForTimeout(500)
          const b = await snap(page)
          verdict(`keys ${label}: from the bar's current tab, Page Down scrolls the main area and stays on the page`, b.main > a.main && b.hash === a.hash, `main ${a.main} -> ${b.main}, ${a.hash} -> ${b.hash}`)
        }
        await page.context().close()
      }
    }
    // Codex #12: a key the focused control uses is left to it. On a page tab, End moves to the last tab and opens its page
    // (the kit's tabs) rather than scrolling; Space on a tab is the tab's.
    {
      const page = await open('explorer', 1440, 1000)
      const tab = page.locator('nav[aria-label="Pages"]:visible [role="tab"][aria-selected="true"]').first()
      await tab.focus()
      const a = await snap(page)
      await page.keyboard.press('End')
      await settle(page)
      const b = await snap(page)
      const focus = await page.evaluate(() => document.activeElement?.textContent?.trim())
      verdict('keys from a page tab: End is the tabs\' own (the last tab, Data, opens and takes focus), not a page key', b.hash.startsWith('#data') && focus === 'Data', { from: a.hash, to: b.hash, focus })
      await page.context().close()
    }
    // After a press on text in a region, Chrome sends the keys to that region unaided (task 1, question 1): the shell
    // does not take them to the main area.
    {
      const page = await open('explorer', 1280, 720)
      const p = await pointOver(page, 'column')
      const heading = await page.evaluate(() => {
        const h = /** @type {any} */ (window).__regions().columnBox.querySelector('h2')
        const b = h.getBoundingClientRect()
        return { x: b.left + 4, y: b.top + b.height / 2 }
      })
      await page.mouse.click(heading.x, heading.y)
      const a = await snap(page)
      await page.keyboard.press('PageDown')
      await page.waitForTimeout(500)
      const b = await snap(page)
      verdict('keys after a press on text in the column: Page Down scrolls the column (Chrome\'s own), not the main area', (b.col ?? 0) > (a.col ?? 0) && near(b.main, a.main), { column: `${a.col} -> ${b.col}`, main: `${a.main} -> ${b.main}`, pointer: p })
      await page.context().close()
    }
  }

  // ---- back ----------------------------------------------------------------------------------------------------------
  if (parts.includes('back')) {
    {
      // The runs table is on the Run tab (round 1 task 10).
      const page = await open('data?by=run', 1440, 1000)
      await wheel(page, 'main', 400, 8)
      // Into the runs table: as far as a visible "Details" link.
      for (let i = 0; i < 60; i++) {
        const shown = await page.evaluate(() => [...document.querySelectorAll('a')].some((a) => a.textContent?.trim() === 'Details' && a.getBoundingClientRect().top > 120 && a.getBoundingClientRect().bottom < innerHeight - 40))
        if (shown) break
        await wheel(page, 'main', 400)
      }
      const before = await snap(page)
      const pickAt = await page.evaluate(() => [...document.querySelectorAll('a')].findIndex((a) => a.textContent?.trim() === 'Details' && a.getBoundingClientRect().top > 120 && a.getBoundingClientRect().bottom < innerHeight - 40))
      await page.locator('a').nth(pickAt).click()
      await settle(page)
      const onRun = await snap(page)
      await page.goBack()
      await settle(page)
      await page.waitForTimeout(600)
      const back = await snap(page)
      verdict('back #data?by=run: the main area was scrolled before leaving (the measure needs a nonzero scroll)', before.main > 100, `main ${before.main}`)
      verdict('back #data?by=run -> Details -> Back: the main area\'s scroll is put back', near(back.main, before.main) && back.hash === before.hash, `main ${before.main} -> run page ${onRun.main} (${onRun.hash.slice(0, 20)}…) -> Back ${back.main}`)
      await page.context().close()
    }
    {
      const page = await open('explorer', 1440, 800)
      await wheel(page, 'column', 100, 2)
      await wheel(page, 'main', 300)
      const before = await snap(page)
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"]', { hasText: 'Data' }).first().click()
      await settle(page)
      await page.goBack()
      await settle(page)
      await page.waitForTimeout(600)
      const back = await snap(page)
      verdict('back #explorer: both regions were scrolled before leaving', before.main > 50 && (before.col ?? 0) > 50, `main ${before.main}, column ${before.col}`)
      verdict("back #explorer -> Data -> Back: the main area's scroll is put back", near(back.main, before.main), `main ${before.main} -> ${back.main}`)
      verdict("back #explorer -> Data -> Back: the column's scroll is put back", near(back.col ?? 0, before.col ?? 0), `column ${before.col} -> ${back.col}`)
      // F30: a region given back a scroll away from its top shows its top fade again.
      const fades = await page.evaluate(() => [...document.querySelectorAll('[data-region]')].map((v) => ({ region: v.getAttribute('data-region'), top: Math.round(v.scrollTop), fade: v.hasAttribute('data-fade') })))
      verdict('back #explorer -> Data -> Back: each region put back away from its top shows its top fade', fades.length === 2 && fades.every((f) => f.top > 0 && f.fade), fades)
      await page.context().close()
    }
    // Releases task 7, step B: the table makes Releases' main area tall enough to scroll; Back puts it back.
    {
      const page = await open('releases?show=all', 1440, 800)
      await wheel(page, 'main', 400, 3)
      const before = await snap(page)
      const table = await page.locator('[data-releases-result="table"] tbody tr').count()
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"]', { hasText: 'Data' }).first().click()
      await settle(page)
      await page.goBack()
      await settle(page)
      await page.waitForTimeout(600)
      const back = await snap(page)
      verdict('back #releases?show=all: the main area was scrolled before leaving, with the table drawn', before.main > 100 && table > 0, `main ${before.main}, ${table} table rows`)
      verdict("back #releases?show=all -> Data -> Back: the main area's scroll is put back", near(back.main, before.main) && back.hash === before.hash, `main ${before.main} -> ${back.main}`)
      await page.context().close()
    }
    // Forward, and the same address twice in the history (Codex #9): each entry keeps its own positions.
    {
      const page = await open('explorer', 1440, 800)
      await wheel(page, 'column', 100, 2)
      await wheel(page, 'main', 300)
      const first = await snap(page)
      const dataTab = page.locator('nav[aria-label="Pages"]:visible [role="tab"]', { hasText: 'Data' }).first()
      await dataTab.click()
      await settle(page)
      // Round 1 task 10: the Platform tab, shown on arrival, is too short to scroll 100 px at 800; the Run tab (chosen by
      // its trigger, which replaces the address and adds no entry) holds the long table.
      await page.locator('main [role="tab"][data-data-tab="run"]').click()
      await settle(page)
      await wheel(page, 'main', 400, 3)
      const data = await snap(page)
      await page.locator('nav[aria-label="Pages"]:visible [role="tab"]', { hasText: 'Explorer' }).first().click()
      await settle(page)
      const fresh = await snap(page)
      await wheel(page, 'main', 120)
      const second = await snap(page)
      const steps = []
      await page.goBack()
      await settle(page)
      await page.waitForTimeout(600)
      steps.push(['Back to Data', await snap(page), data])
      await page.goBack()
      await settle(page)
      await page.waitForTimeout(600)
      steps.push(['Back to the first Explorer', await snap(page), first])
      await page.goForward()
      await settle(page)
      await page.waitForTimeout(600)
      steps.push(['Forward to Data', await snap(page), data])
      await page.goForward()
      await settle(page)
      await page.waitForTimeout(600)
      steps.push(['Forward to the second Explorer', await snap(page), second])
      verdict('back the set-up: Data and both Explorer visits scrolled to different places; the second Explorer opened at its start', data.main > 100 && first.main > 100 && second.main > 50 && !near(second.main, first.main) && fresh.main === 0 && fresh.col === 0, { first: first.main, data: data.main, fresh: fresh.main, second: second.main })
      for (const [what, got, want] of /** @type {[string, State, State][]} */ (steps))
        verdict(`back ${what}: both regions put back (the same address twice keeps two places)`, got.hash === want.hash && near(got.main, want.main) && near(got.col ?? 0, want.col ?? 0), { main: `${want.main} -> ${got.main}`, column: `${want.col} -> ${got.col}`, hash: got.hash.slice(0, 30) })
      await page.context().close()
    }
    // A run page reached by a link in the main area (a Batches head's "Open full run page" path stands in: the drawer's
    // link), then Back; and the drawer: opened (a pushed, marked entry), Back closes it with focus on its opener, Forward
    // opens it again; the regions stay where they were throughout (Codex #9: memory with the drawer's own focus return).
    {
      const page = await open('explorer', 1440, 1000)
      await wheel(page, 'column', 100, 1)
      await toEnd(page, 'main')
      const before = await snap(page)
      const head = page.locator('table[aria-label^="Batches"] thead th[data-run] a').first()
      const opener = await head.evaluate((a) => a.closest('th')?.getAttribute('data-run'))
      await head.click()
      await page.waitForFunction(() => !!document.querySelector('dialog.run-drawer[open]'))
      await page.waitForTimeout(500)
      await page.goBack()
      await page.waitForFunction(() => !document.querySelector('dialog.run-drawer[open]'))
      await page.waitForTimeout(800)
      const closed = await snap(page)
      const focus = await page.evaluate(() => document.activeElement?.closest('th')?.getAttribute('data-run') ?? document.activeElement?.tagName)
      verdict('back the drawer: Back closes it, focus on its opener, both regions where they were', near(closed.main, before.main) && near(closed.col ?? 0, before.col ?? 0) && focus === opener, { main: `${before.main} -> ${closed.main}`, column: `${before.col} -> ${closed.col}`, focus, opener })
      await page.goForward()
      await page.waitForFunction(() => !!document.querySelector('dialog.run-drawer[open]'))
      await page.waitForTimeout(500)
      const reopened = await snap(page)
      verdict('back the drawer: Forward opens it again, both regions where they were', near(reopened.main, before.main) && near(reopened.col ?? 0, before.col ?? 0), { main: `${before.main} -> ${reopened.main}`, column: `${before.col} -> ${reopened.col}` })
      // The drawer's "Open full run page", then Back to the drawer's entry, then Back to the page.
      const full = page.locator('dialog.run-drawer a', { hasText: /full run page/i }).first()
      if (await full.count()) {
        await full.click()
        await settle(page)
        const onRun = await snap(page)
        await page.goBack()
        await settle(page)
        await page.waitForTimeout(800)
        const back = await snap(page)
        verdict('back the drawer -> the full run page -> Back: Explorer\'s regions where they were', onRun.hash.startsWith('#run') && near(back.main, before.main) && near(back.col ?? 0, before.col ?? 0), { run: onRun.hash.slice(0, 20), main: `${before.main} -> ${back.main}`, column: `${before.col} -> ${back.col}` })
      } else verdict('back the drawer has its "Open full run page" link', false, 'none found')
      await page.context().close()
    }
  }

  // ---- narrow --------------------------------------------------------------------------------------------------------
  if (parts.includes('narrow')) {
    for (const w of [375, 959]) {
      for (const route of ['explorer', 'summary', 'releases', 'data']) {
        const page = await open(route, w, 800)
        const label = `#${route} at ${w}`
        const shape = await page.evaluate(() => {
          const out = []
          for (const el of document.querySelectorAll('*')) {
            const cs = getComputedStyle(el)
            if (!/(auto|scroll)/.test(cs.overflowY) || el.getClientRects().length === 0) continue
            if (el.scrollHeight > el.clientHeight + 1) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')} ${el.clientHeight}/${el.scrollHeight}`)
          }
          return { scrollers: out, wide: document.documentElement.scrollWidth - innerWidth, docMax: document.documentElement.scrollHeight - innerHeight }
        })
        verdict(`narrow ${label}: the document is the one vertical scroller`, shape.scrollers.length === 0 && shape.docMax > 0, shape)
        verdict(`narrow ${label}: nothing wider than the window`, shape.wide <= 0, `${shape.wide} px wider`)
        // The column's cards end level with the main column's panel (F5; slice 6 task 6 saw them 11 px short at 375: the
        // room a classic scroll bar keeps, task 1 question 6), with the scroll bars this browser draws (printed).
        const level = await page.evaluate(() => {
          const card = document.querySelector('.side-page-column [data-slot="card"]')
          const panel = document.querySelector('.side-page-main [data-slot="card"]')
          const v = /** @type {HTMLElement | null} */ (document.querySelector('.side-page-column [data-slot="scroll-area-viewport"]'))
          if (!card || !panel) return null
          return { card: Math.round(card.getBoundingClientRect().right * 10) / 10, panel: Math.round(panel.getBoundingClientRect().right * 10) / 10, scrollBarRoom: v ? v.offsetWidth - v.clientWidth : null }
        })
        if (level) verdict(`narrow ${label}: the column's cards end level with the main column's panel`, near(level.card, level.panel), level)
        const { dead, live } = await deadZones(page, true)
        verdict(`narrow ${label}: the wheel over every nested surface moves the document (no dead zone)`, dead.length === 0, { dead, live })
        // The control: the wheel over the page title moves the document.
        await page.evaluate(() => window.scrollTo(0, 0))
        const t = await page.locator('h1').first().boundingBox()
        if (t) {
          await page.mouse.move(t.x + Math.min(t.width / 2, 100), t.y + t.height / 2)
          await page.mouse.wheel(0, 120)
          await page.waitForTimeout(350)
        }
        const moved = await page.evaluate(() => scrollY)
        verdict(`narrow ${label}: (control) the wheel over the page title moves the document`, moved > 0, `0 -> ${moved}`)
        await page.context().close()
      }
    }
  }

  // Below 60rem under classic scroll bars (Windows; macOS with a mouse): the room the kit keeps for a scroll bar is what
  // left the column's cards 11 px short at 375 (task 1, question 6), so the level check is repeated where that room
  // exists. Where classic scroll bars cannot be forced, a SKIP says so.
  if (parts.includes('narrow')) {
    /** @type {import('playwright-core').Browser | null} */
    let classic = null
    try {
      classic = await launchClassic()
    } catch (e) {
      printVerdict('SKIP', 'narrow under classic scroll bars', `${e instanceof Error ? e.message : e}`)
    }
    if (classic) {
      for (const w of [375, 959])
        for (const route of COLUMN_ROUTES) {
          const context = await classic.newContext({ viewport: { width: w, height: 800 } })
          const page = await context.newPage()
          await page.goto(`${base}#${route}`)
          if (css) await page.addStyleTag({ content: css })
          await settle(page)
          const level = await page.evaluate(() => {
            const card = document.querySelector('.side-page-column [data-slot="card"]')
            const panel = document.querySelector('.side-page-main [data-slot="card"]')
            const probe = document.createElement('div')
            probe.style.cssText = 'inline-size:100px;block-size:50px;overflow:scroll;position:absolute'
            document.body.append(probe)
            const bar = probe.offsetWidth - probe.clientWidth
            probe.remove()
            if (!card || !panel) return null
            return { card: Math.round(card.getBoundingClientRect().right * 10) / 10, panel: Math.round(panel.getBoundingClientRect().right * 10) / 10, classicScrollBar: bar }
          })
          if (level) verdict(`narrow #${route} at ${w}, classic scroll bars: the column's cards end level with the main column's panel`, level.classicScrollBar > 0 && near(level.card, level.panel), level)
          await context.close()
        }
      await classic.close()
    }
  }

  // ---- edge ----------------------------------------------------------------------------------------------------------
  // A Select at a region's edge opens on a reader's click, and choosing from it moves nothing (feedback round 1, overlay
  // and 720 report). Under classic scroll bars, RNGD vs GPU at 1280x720 with both regions at their end leaves the Metric
  // trigger 2 px under the main area's top edge, inside the 16 px scroll padding (F7). Playwright's locator.click
  // scrolled it 14 px into view before pressing, the scroll event came after the list had opened, and the kit Select
  // closed it. A pointer press scrolls nothing in Chrome, so the click here is one at a point, on the trigger's visible
  // part. Choosing an option then scrolled the region by the same 14 px (24 px partly under the edge): the kit's
  // return of focus to the trigger, until the portal's select-focus.ts and then kit 0.1.3 (K74).
  if (parts.includes('edge')) {
    // The largest gap allowed between two sampled frames from the press on (Codex #24 of tooling 2). Measured on the
    // real page: 140 edge samples in tooling task 2's serial, lanes and plant runs (load 5 to 13) had gaps of 17 to
    // 53 ms (median 18, the 60 Hz frame; 99th percentile 49), and task 12's runs are in its report. 100 ms is about
    // twice the largest seen, six frames: a region that moves and comes back within it is still seen at its far point
    // in most cases, and a stall of the sampler longer than it fails the coverage, not the page.
    const EDGE_MAX_GAP_MS = 100
    const EDGE_TRIES = 3
    /**
     * One try at a place: its set-up's verdict, then the two watched frame by frame (`cover`), then the choice's.
     * @typedef {{ name: string, ok: boolean, saw: unknown, cover?: { covered: boolean, pressAfterMs: number | null, maxGapMs: number } }} EdgeResult
     */
    /**
     * A place tried until each of its verdicts is settled (gate-lib.mjs sampledOutcome), EDGE_TRIES times at most, each
     * on a fresh page. A fault seen in any try fails.
     * @param {string} label @param {() => Promise<EdgeResult[]>} attempt
     */
    const edgePlace = async (label, attempt) => {
      /** @type {EdgeResult[][]} */
      const tries = []
      const outcome = (/** @type {number} */ i) => sampledOutcome(tries.map((t) => /** @type {EdgeResult} */ (t[i])).map((r) => ({ ok: r.ok, sampled: !r.cover || r.cover.covered })))
      const results = await attempt()
      tries.push(results)
      while (tries.length < EDGE_TRIES && results.some((_, i) => outcome(i) === 'SKIP')) tries.push(await attempt())
      results.forEach((first, i) => {
        const all = tries.map((t) => /** @type {EdgeResult} */ (t[i]))
        const status = outcome(i)
        if (status === 'SKIP') {
          skipped++
          printVerdict('SKIP', `${label}: ${first.name}`, `no fault seen, but not sampled well enough to say so in ${tries.length} tries (${EDGE_MAX_GAP_MS} ms between two frames allowed): ${JSON.stringify(all.map((r) => r.cover))}`)
          return
        }
        const shown = all.find((r) => !r.ok) ?? all[all.length - 1]
        verdict(`${label}: ${first.name}`, status === 'PASS', tries.length > 1 ? { tries: tries.length, saw: shown?.saw } : shown?.saw)
      })
    }
    /**
     * The three verdicts of a press that opens the list and of a choice made in it. A press the page never saw is a
     * fault of the check's, not a gap between frames, so it fails.
     * @param {Awaited<ReturnType<typeof pressAtEdge>>} r @param {Awaited<ReturnType<typeof chooseWithMouse>>} c
     * @returns {EdgeResult[]}
     */
    const edgeResults = (r, c) => [
      { name: 'the list opens and neither region scrolls (within 1 px at every frame)', ok: r.cover.pressAfterMs !== null && r.expanded === 'true' && r.listShown && r.moved <= 1, saw: r, cover: r.cover },
      { name: 'choosing an option with the mouse closes the list, focus back on the trigger, and neither region scrolls (within 1 px at every frame)', ok: c.cover.pressAfterMs !== null && c.chose && c.focusOnTrigger && c.moved <= 1, saw: c, cover: c.cover },
      { name: "the option chosen with the mouse is the trigger's value and the address's", ok: c.chose && c.committed, saw: { want: c.want, before: c.before, shown: c.shown, hash: c.hash } },
    ]
    /** @type {import('playwright-core').Browser | null} */
    let classic = null
    try {
      classic = classicAll ? browser : await launchClassic()
    } catch (e) {
      printVerdict('SKIP', 'edge under classic scroll bars', `${e instanceof Error ? e.message : e}`)
    }
    /**
     * Each region's scroll sampled every frame from now until 700 ms after the click has completed (the driver's
     * page.mouse.click has returned: clickDone marks it); `__edgeMoved` the most either moved from where it was now.
     * Coverage is counted from the next press on the page (a pointerdown, caught first, on the window), not from this
     * call (tooling task 2, Codex #16 of 1b): timed from here, a driver held up 750 ms under load before its click
     * sampled only the time before the click, and a click that scrolled the region 14 px read as 0. It ends 700 ms
     * after the click completed, not after the press (task 12, Codex #24 of tooling 2): ended 700 ms after the press, a
     * press held 750 ms before its release was not watched at the release, and the state read after it was read sooner
     * than 700 ms after the click. `__edgeCover` says what the samples cover: when the press came, when the click
     * completed, how many frames were sampled after the press, the last one's time and the largest gap between two
     * frames from the press on, so a verdict can show the whole window was sampled (edgeCovered).
     * @param {Page} page
     */
    const sampleRegions = (page) =>
      page.evaluate(() => {
        const w = /** @type {any} */ (window)
        const r = w.__regions()
        const read = () => ({ main: r.main.scrollTop, col: r.column ? r.column.scrollTop : 0 })
        const s0 = read()
        w.__edgeMoved = 0
        const c = (w.__edgeCover = { began: performance.now(), pressAt: /** @type {number | null} */ (null), clickDoneAt: /** @type {number | null} */ (null), after: 0, lastAt: 0, maxGap: 0, done: false })
        addEventListener('pointerdown', () => {
          if (c.pressAt === null) c.pressAt = performance.now()
        }, { capture: true, once: true })
        let previous = performance.now()
        const tick = () => {
          const now = performance.now()
          const s = read()
          w.__edgeMoved = Math.max(w.__edgeMoved, Math.abs(s.main - s0.main), Math.abs(s.col - s0.col))
          if (c.pressAt !== null && now >= c.pressAt) {
            c.after++
            c.maxGap = Math.max(c.maxGap, Math.round(now - Math.max(previous, c.pressAt)))
          }
          previous = now
          c.lastAt = now
          // Done 700 ms after the click completed, or 10 s after the start with no completed click (the verdict then
          // fails on coverage).
          if ((c.pressAt !== null && c.clickDoneAt !== null && now - c.clickDoneAt >= 700) || (c.clickDoneAt === null && now - c.began > 10000)) c.done = true
          else requestAnimationFrame(tick)
        }
        tick()
      })
    /** Marks, in the page's clock, that the driver's click has completed (its page.mouse.click returned). @param {Page} page */
    const clickDone = (page) =>
      page.evaluate(() => {
        const c = /** @type {any} */ (window).__edgeCover
        if (c && c.clickDoneAt === null) c.clickDoneAt = performance.now()
      })
    /**
     * Waits for the sampling to end, and reads what it covered: the press seen, the click completed, at least 10 frames
     * after the press, the last at 700 ms or more after the click completed, and no gap between two frames from the
     * press on longer than EDGE_MAX_GAP_MS. Only then is the page's state read (the callers read it after this).
     * @param {Page} page
     */
    const edgeCovered = async (page) => {
      await page.waitForFunction(() => /** @type {any} */ (window).__edgeCover?.done === true, null, { timeout: 15000 }).catch(() => {})
      return page.evaluate((maxGap) => {
        const c = /** @type {any} */ (window).__edgeCover
        const span = c.pressAt === null ? null : Math.round(c.lastAt - c.pressAt)
        const afterClick = c.clickDoneAt === null ? null : Math.round(c.lastAt - c.clickDoneAt)
        return {
          covered: c.pressAt !== null && c.after >= 10 && afterClick !== null && afterClick >= 700 && c.maxGap <= maxGap,
          pressAfterMs: c.pressAt === null ? null : Math.round(c.pressAt - c.began),
          clickAfterPressMs: c.pressAt === null || c.clickDoneAt === null ? null : Math.round(c.clickDoneAt - c.pressAt),
          framesAfter: c.after,
          spanAfterMs: span,
          afterClickMs: afterClick,
          maxGapMs: c.maxGap,
        }
      }, EDGE_MAX_GAP_MS)
    }
    /**
     * Choose the open list's second option with the mouse, as a reader does; read how far each region scrolled at any
     * frame up to 700 ms after, and where focus went (the kit puts it back on the trigger).
     * @param {Page} page
     */
    const chooseWithMouse = async (page) => {
      // No list open (the press before failed to open it): nothing to choose, and the verdict fails without waiting.
      // The option chosen is one the Select does not hold already (the second, unless it is the one chosen), so that the
      // choice can be seen to commit (tooling task 2b; the round's Codex code review #4: a list that closed without
      // committing passed).
      const options = page.getByRole('option')
      const count = await options.count()
      let pick = 1
      if (count > 1 && (await options.nth(1).getAttribute('aria-selected')) === 'true') {
        for (let k = 0; k < count; k++) if ((await options.nth(k).getAttribute('aria-selected')) !== 'true') {
          pick = k
          break
        }
      }
      const option = options.nth(pick)
      const b = count > pick ? await option.boundingBox() : null
      if (!b) return { chose: false, committed: false, moved: -1, focusOnTrigger: false, triggerOffset: null, want: null, before: null, shown: null, hash: null, cover: { covered: false, pressAfterMs: null, maxGapMs: 0 } }
      const want = (await option.innerText()).trim()
      const before = await page.evaluate(() => ({ hash: location.hash, shown: (document.querySelector('[data-sc-target]')?.textContent ?? '').trim() }))
      await sampleRegions(page)
      await page.mouse.click(b.x + Math.min(20, b.width / 2), b.y + b.height / 2)
      await clickDone(page)
      const cover = await edgeCovered(page)
      const after = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__regions()
        const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-target]'))
        const region = /** @type {HTMLElement} */ (r.column && r.column.contains(t) ? r.column : r.main)
        return {
          chose: t.getAttribute('aria-expanded') === 'false',
          moved: Math.round(/** @type {any} */ (window).__edgeMoved * 10) / 10,
          focusOnTrigger: document.activeElement === t,
          triggerOffset: Math.round((t.getBoundingClientRect().top - region.getBoundingClientRect().top) * 10) / 10,
          hash: location.hash,
          shown: (t.textContent ?? '').trim(),
        }
      })
      // Committed: the trigger now shows the option chosen, and the address changed (each of these Selects writes it).
      const committed = after.shown !== before.shown && after.shown.includes(want) && after.hash !== before.hash
      return { ...after, want, before, committed, cover }
    }
    /**
     * Click the marked trigger at the middle of what shows of it inside its region; read whether its list opened and
     * how far each region scrolled at any frame up to 700 ms after the press.
     * @param {Page} page
     */
    const pressAtEdge = async (page) => {
      const at = await page.evaluate(() => {
        const r = /** @type {any} */ (window).__regions()
        const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-target]'))
        const region = /** @type {HTMLElement} */ (r.column && r.column.contains(t) ? r.column : r.main)
        const v = region.getBoundingClientRect()
        const b = t.getBoundingClientRect()
        const top = Math.max(b.top, v.top)
        const bottom = Math.min(b.bottom, v.bottom)
        const x = Math.round(b.left + Math.min(20, b.width / 2))
        const y = (top + bottom) / 2
        const e = document.elementFromPoint(x, y)
        return { x, y, hit: !!e && (e === t || t.contains(e)), offsetTop: Math.round((b.top - v.top) * 10) / 10, offsetBottom: Math.round((v.bottom - b.bottom) * 10) / 10 }
      })
      await sampleRegions(page)
      await page.mouse.click(at.x, at.y)
      await clickDone(page)
      const cover = await edgeCovered(page)
      const after = await page.evaluate(() => {
        const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-target]'))
        const list = document.getElementById(t.getAttribute('aria-controls') ?? '')
        return { expanded: t.getAttribute('aria-expanded'), listShown: !!list && list.matches(':popover-open') && list.getBoundingClientRect().height > 0, moved: Math.round(/** @type {any} */ (window).__edgeMoved * 10) / 10 }
      })
      return { at, ...after, cover }
    }
    for (const [kind, maker] of /** @type {const} */ ([['overlay', classicAll ? null : browser], ['classic', classic]])) {
      if (!maker) continue
      // The reported case: RNGD vs GPU at the reported 1280x720, the Metric trigger 2 px inside the main area's top edge, where the overlay and 720 report found it
      // (+2.1 px): under the top fade's band and inside the scroll padding (36 px since task 11a, the band plus 4). Until
      // task 12 the trigger got there by a window height with both regions wheeled to their end (720, then 684 after
      // task 8, 721 after task 9, 787 after task 11a), which moved with every change to the page's length. From task 12
      // (decisions.md, task 9 entry) the main area is scrolled to the offset that puts the trigger there, whatever the
      // page's length, and the fixture verdict holds the place to 0.5 px under both kinds of scroll bar.
      {
        const label = `edge ${kind}: #summary 1280x720, Metric placed 2 px inside the main area's top edge (the reported place)`
        await edgePlace(label, async () => {
          const page = await open('summary', 1280, 720, maker)
          try {
            await page.getByRole('combobox', { name: 'Metric' }).first().evaluate((el) => el.setAttribute('data-sc-target', ''))
            const placed = await page.evaluate(() => {
              const r = /** @type {any} */ (window).__regions()
              const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-target]'))
              r.main.scrollTop += t.getBoundingClientRect().top - (r.main.getBoundingClientRect().top + 2)
              return { padding: parseFloat(getComputedStyle(r.main).scrollPaddingTop) || 0 }
            })
            await page.waitForTimeout(400)
            const r = await pressAtEdge(page)
            const c = await chooseWithMouse(page)
            return [
              { name: 'the fixture holds (placed within 0.5 px, inside the scroll padding, the trigger hit)', ok: r.at.hit && Math.abs(r.at.offsetTop - 2) <= 0.5 && r.at.offsetTop < placed.padding, saw: { ...r.at, ...placed } },
              ...edgeResults(r, c),
            ]
          } finally {
            await page.context().close()
          }
        })
      }
      // Placed: 2 px inside the region's top edge, and 8 px under it (partly hidden). A window low enough that both
      // regions have the room (1280x560, still at 60rem and wider). Placing is set-up, by script.
      for (const where of /** @type {const} */ (['main', 'column'])) {
        for (const offset of [2, -8]) {
          const what = where === 'main' ? 'Metric (the main area)' : "the column's first Select"
          const route = where === 'main' ? 'summary' : 'releases'
          const label = `edge ${kind}: #${route} 1280x560, ${what} ${offset >= 0 ? `${offset} px inside` : `${-offset} px under`} the region's top edge`
          await edgePlace(label, async () => {
            const page = await open(route, 1280, 560, maker)
            try {
              const trigger = where === 'main' ? page.getByRole('combobox', { name: 'Metric' }).first() : page.locator('[data-region="column"] [role="combobox"]').first()
              await trigger.evaluate((el) => el.setAttribute('data-sc-target', ''))
              await page.evaluate(({ where, offset }) => {
                const r = /** @type {any} */ (window).__regions()
                const region = where === 'main' ? r.main : r.column
                const t = /** @type {HTMLElement} */ (document.querySelector('[data-sc-target]'))
                region.scrollTop += t.getBoundingClientRect().top - (region.getBoundingClientRect().top + offset)
              }, { where, offset })
              await page.waitForTimeout(400)
              const r = await pressAtEdge(page)
              const c = await chooseWithMouse(page)
              return [
                { name: 'the fixture holds (placed within 0.5 px, the trigger hit)', ok: r.at.hit && Math.abs(r.at.offsetTop - offset) <= 0.5, saw: r.at },
                ...edgeResults(r, c),
              ]
            } finally {
              await page.context().close()
            }
          })
        }
      }
    }
    if (classic && classic !== browser) await classic.close()
  }

  if (figures.length) {
    const off = figures.filter((f) => !near(f.measured, f.report))
    console.log(`\nfigures: ${figures.length - off.length} of ${figures.length} within 1 px of the scroll investigation's${off.length ? `; not: ${off.map((f) => `${f.what} (${f.measured} vs ${f.report})`).join('; ')}` : ''}`)
  }
  // A run that ran nothing is the runner's failure, not a check's (tooling task 2, Codex #4 of 1b): a diagnostic.
  if (ran === 0) {
    failed++
    printDiagnostic('at least one check ran', 'none ran')
  }
  console.log(failed ? `\n${failed} FAILED of ${ran}` : skipped ? `\nNO FAILURES IN ${ran}, BUT ${skipped} NOT SAMPLED` : `\nALL ${ran} PASS`)
  return failed ? 1 : 0
})
