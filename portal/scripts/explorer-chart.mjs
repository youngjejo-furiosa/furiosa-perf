/// <reference lib="dom" />
// Explorer's curve in the browser (slice 2, plan task 7): the parts `npm run checks` runs. Served locally: the new app
// on the Vite dev server (port 5181, strictPort), or with --base the assembled site; the old viewer's reference site
// (.local/site-old, port 5183) only for --shots. The live portal plays no part. Exit 1 on any FAIL.
//
//   guide    Codex 18, the three marks one by one: a latency metric, a side not measured, an SLO no curve reaches,
//            two nearly equal curves (the number without the arrow), X as Concurrency
//   hover    the read-out with the pointer between two measured batches: on TPS / User the values are the curves'
//            straight-line values there and the multiples show; on Concurrency and on a latency metric they do not
//            (answer 4, Codex 19)
//   swatch   each line's computed stroke, and its name's colour, equal swatchColor of its series, resolved in the page
//   onepoint a curve of one point is drawn as a ring: one kit marker in its colour, inside the chart (EX-48)
//   links    (task 8; slice 3 task 9, Codex 1) each run name in the caption under the chart (B2 task 7; the head's
//            until then) opens the run drawer on that run at the shape shown, and adds one history entry; the drawer's
//            "Open full run page" opens Run details for that run on the shape shown, and its back link returns to
//            Explorer on the same model, task and shape
//   caption  (B2 task 7, L10, L11; the plan's Codex review #4-#9, #16) on every link of tests/links/explorer.txt and on
//            the Concurrency links: the head is the chart's Y axis title over line 1 and nothing else, one line each at
//            1440 px; the caption is what was compared, its figure exactly where the chart shows no number, every run
//            of line 2 a link in order to this very address with the drawer on that run, then line 3 word for word
//            (harness.mjs basisDiffers); counted per view, failing at 0. Under line 1, the method note (feedback round
//            1 task 6, F14): one row, its lines the page's facts' (data-method-facts), on every link
//   note     (feedback round 1 task 6) the method note in the chart's head: harness.mjs noteChecks, as on RNGD vs GPU and
//            Releases (14 verdicts); and the head as high with the note open as closed, at 1440 and 375
//
// Retired in slice 4 task 3: the parts "points", "arrow" and "head", which compared every link's plotted points,
// arrow and basis lines with the old Explorer. Since slice 3 they read the header's run links by `id` while those links
// open the drawer (`drawer`), so "head" failed on every link, also on the committed slice 3 tree; `npm run checks` never
// ran them. `npm run parity` (explorer-parity.mjs compareExplorer) compares every one of those facts on every link of
// slices 2, 3 and 4, and more strictly: each (run, batch, x, y), the multiple in the header and at the arrow against the
// old arrow, the arrow's number against the header's, the ratio handed to the chart, the SLO guide, the side not
// measured, each header link's target (the drawer on the same run and shape), the measured dates and "data as of".
//
//   node scripts/explorer-chart.mjs                  every check
//   node scripts/explorer-chart.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-chart.mjs --shots dir      also the pictures of plan task 7 at 1440 px
//   node scripts/explorer-chart.mjs --basis-shots dir  also the pictures of plan task 8 at 1440 px
//   node scripts/explorer-chart.mjs --only hover     only the checks named, comma-separated
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { partsAsked } from './gate-lib.mjs'
import { explorerApp, fullShot, launch, noteChecks, openNote, printVerdict, readBasis, run, serve, SITE_OLD } from './harness.mjs'
import { oldPage, PORT_OLD, readLinks, readOld } from './explorer-old.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {{ run: string, name: string, color: string, points: [number, number, number][] }} FactSeries */
/** @typedef {{ series: FactSeries[], multiple: number | null, callout?: { at: number, against?: string, ratio?: Record<string, number> }, hideRatio: boolean }} ChartFacts */

// The caption's run links under the chart (B2 task 7, L11): what is clicked.
const CAPTION_LINKS = '[data-chart-caption] [data-caption="compared"] a'

/**
 * The basis lines: lines 1-3 and the multiple from the basis blob (B2 task 2, harness.mjs readBasis), the level-2
 * heading and the caption's run links as drawn (the links are clicked), and what the head and the caption draw that is
 * not the blob's (`differs`).
 * @param {Page} page
 */
async function readHead(page) {
  const drawn = await page.evaluate((sel) => {
    const card = /** @type {HTMLElement} */ (document.querySelector('[data-facts]')?.closest('[data-slot="card"]'))
    return {
      level: card.querySelector('[data-slot="card-title"] h2') ? 2 : null,
      links: [...card.querySelectorAll(sel)].map((a) => ({ text: a.textContent ?? '', href: a.getAttribute('href') ?? '' })),
    }
  }, CAPTION_LINKS)
  const basis = await readBasis(page)
  return {
    title: basis?.lines[0] ?? null,
    level: drawn.level,
    two: basis?.lines[1] ?? '',
    three: basis?.lines[2] ?? '',
    multiple: basis?.multiple ?? null,
    links: drawn.links,
    differs: basis?.differs ?? ['no chart'],
  }
}

/** Opens an address as a fresh visit and waits for the drawn chart (not the placeholder). @param {Page} page */
async function openChart(page, /** @type {string} */ url) {
  await page.goto('about:blank')
  await page.goto(url)
  const drawn = await page
    .waitForFunction(
      () =>
        !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
        !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]') ||
        /No fixed-length/.test(document.querySelector('main')?.textContent ?? ''),
      null,
      { timeout: 15000 },
    )
    .then(() => page.locator('[data-facts]').count())
  // The kit lays the chart out again once its fonts are in: wait for that.
  if (drawn) await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
  return drawn > 0
}

/** The chart's blob and what its SVG shows of the SLO. @param {Page} page */
async function readChart(page) {
  return page.evaluate(() => {
    const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
    const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
    const all = (/** @type {string} */ sel) => [...svg.querySelectorAll(sel)]
    return {
      facts: /** @type {any} */ (JSON.parse(host.dataset.facts ?? '{}')),
      guides: all('.ui-pareto-chart-guide').length,
      arrows: all('.ui-pareto-chart-arrow').length,
      numbers: all('.ui-pareto-chart-multiplier').map((t) => t.textContent),
      aria: svg.getAttribute('aria-label') ?? '',
    }
  })
}

async function main() {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const parts = partsAsked(args, ['guide', 'hover', 'swatch', 'onepoint', 'links', 'caption', 'note'])
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }

  // The dev server on 5181, or with --base the assembled site `npm run checks` serves (harness.mjs explorerApp).
  const app = await explorerApp(args)
  const dev = { ssrLoadModule: app.load, close: async () => {} }
  try {
    const base = app.base
    const { formatNumber } = await dev.ssrLoadModule('/src/domain/format.ts')
    const { valueAt } = await dev.ssrLoadModule('/src/domain/slo.ts')
    const browser = await launch()
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    /** @type {string[]} */
    const errors = []
    /** @type {string[]} */
    const warnings = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'warning' && m.text().includes('ParetoChart')) warnings.push(m.text())
    })

    // ---- guide, arrow and number, one by one (Codex 18) --------------------------------------------------------
    if (parts.includes('guide')) {
      /** @type {[string, string, { guides: number, arrows: number, numbers: string[] | 'task2' }][]} */
      const cases = [
        ['a latency metric: no guide, no arrow, no number', '#explorer?y=ttft50', { guides: 0, arrows: 0, numbers: [] }],
        ['Total TPS: no guide (the old page gave no multiple for it)', '#explorer?y=total', { guides: 0, arrows: 0, numbers: [] }],
        ['a side not measured at the SLO (RNGD has no power column, Output TPS / W): the guide alone', '#explorer?model=explorer-closest&y=tpw', { guides: 1, arrows: 0, numbers: [] }],
        ['an SLO no curve reaches (500): nothing', '#explorer?slo=500', { guides: 0, arrows: 0, numbers: [] }],
        ['two nearly equal curves (SLO 76): the guide and the number, no arrow', '#explorer?slo=76', { guides: 1, arrows: 0, numbers: 'task2' }],
        ['X as Concurrency: no guide, no arrow, no number', '#explorer?x=conc', { guides: 0, arrows: 0, numbers: [] }],
        ['the default pair at SLO 20: the guide, the arrow and the portal\'s figure', '#explorer', { guides: 1, arrows: 1, numbers: 'task2' }],
        // The curves are 7.2 px apart at 81.4 (the kit's layout, .local/s2-task-7/arrow-gap.mjs): under its 16 px the
        // kit keeps the number and leaves the arrow out.
        ['an SLO that is not a whole number (81.4): the portal\'s figure; the curves too close for an arrow (plan question 12)', '#explorer?counts=hand&rn=8&gn=2&slo=81.4', { guides: 1, arrows: 0, numbers: 'task2' }],
      ]
      for (const [name, hash, want] of cases) {
        await openChart(page, base + hash)
        const now = await readChart(page)
        const numbers = want.numbers === 'task2' ? [now.facts.multiple === null ? 'none' : `${now.facts.multiple.toFixed(1)}×`] : want.numbers
        const ok = now.guides === want.guides && now.arrows === want.arrows && JSON.stringify(now.numbers) === JSON.stringify(numbers)
        verdict(name, ok, { hash, guides: now.guides, arrows: now.arrows, numbers: now.numbers, multiple: now.facts.multiple, callout: now.facts.callout })
        if (shots && hash === '#explorer?slo=500') await fullShot(page, { path: join(shots, 'slo-unreached-1440.png') })
        if (shots && hash === '#explorer?slo=76') await fullShot(page, { path: join(shots, 'nearly-equal-1440.png') })
      }
    }

    // ---- hover read-out between two points (Codex 19, answer 4) ------------------------------------------------
    if (parts.includes('hover'))
      for (const [name, hash, multiples] of /** @type {[string, string, boolean][]} */ ([
        ['TPS / User: the values between two batches, and the multiple', '#explorer', true],
        ['Concurrency: the values between two batches, no multiple', '#explorer?x=conc', false],
        ['a latency metric: no multiple', '#explorer?y=ttft50', false],
      ])) {
        await openChart(page, base + hash)
        const facts = /** @type {ChartFacts} */ ((await readChart(page)).facts)
        const rngd = /** @type {FactSeries} */ (facts.series[0])
        // Midway between the RNGD curve's b16 and b32 in x.
        const at = (/** @type {number} */ b) => /** @type {[number, number, number]} */ (rngd.points.find((p) => p[0] === b))
        const target = (at(16)[1] + at(32)[1]) / 2
        // Pixel of an x value, from two x ticks (the kit places both with the same scale).
        const geo = await page.evaluate(() => {
          const svg = /** @type {SVGSVGElement} */ (document.querySelector('[data-facts] svg'))
          const ticks = [...svg.querySelectorAll('.ui-pareto-chart-tick')].filter((t) => t.getAttribute('y') === svg.querySelector('.ui-pareto-chart-tick')?.getAttribute('y'))
          const r = svg.getBoundingClientRect()
          return { left: r.left, top: r.top, height: r.height, ticks: ticks.map((t) => [Number((t.textContent ?? '').replace(/,/g, '')), Number(t.getAttribute('x'))]) }
        })
        const [[v0, x0], [v1, x1]] = /** @type {[number, number][]} */ (geo.ticks.slice(0, 2))
        const perUnit = (x1 - x0) / (v1 - v0)
        const px = Math.round(x0 + (target - v0) * perUnit)
        await page.mouse.move(geo.left + px, geo.top + geo.height / 2)
        await page.waitForSelector('[data-facts] .ui-pareto-chart-card', { state: 'visible', timeout: 3000 })
        const card = await page.evaluate(() => {
          const c = /** @type {HTMLElement} */ (document.querySelector('[data-facts] .ui-pareto-chart-card'))
          const rows = [...c.querySelectorAll('.ui-chart-card-rows > .ui-chart-card-row, .ui-pareto-chart-card-rows > .ui-pareto-chart-card-row')]
          return {
            title: c.querySelector('.ui-pareto-chart-card-title')?.textContent,
            rows: rows.map((r) => ({
              name: r.querySelector('[class*="card-row-name"]')?.textContent,
              note: r.querySelector('[class*="card-note"]')?.textContent,
              value: r.querySelector('[class*="card-value"]')?.textContent,
            })),
            ratio: c.querySelector('.ui-pareto-chart-card-ratio')?.textContent ?? null,
          }
        })
        // What the read-out must say at the pointer's x: each curve's straight-line value (the old rule, valueAt).
        const xRead = (px - x0) / perUnit + v0
        const want = facts.series.map((s) => formatNumber(valueAt(s.points.map(([conc, x, y]) => ({ conc, x, y })), xRead)))
        const values = card.rows.map((r) => r.value)
        const between = card.rows[0]?.note === 'b16–b32'
        const ok = JSON.stringify(values) === JSON.stringify(want) && between && (card.ratio !== null) === multiples
        verdict(`hover, ${name}`, ok, { hash, x: Number(xRead.toFixed(3)), title: card.title, rows: card.rows, expected: want, ratio: card.ratio })
        if (shots) await page.screenshot({ path: join(shots, `hover-${hash === '#explorer' ? 'tps-user' : hash.includes('conc') ? 'conc' : 'latency'}-1440.png`) })
      }

    // ---- swatch against line (D24), matched by run ID (Codex 16) -------------------------------------------------
    // The kit paints no path for a series with no point and puts brand series first, then paints its list in reverse
    // (brand on top): the IDs in paint order come from the blob, and the number of paths must equal theirs before any
    // stroke is read. A series with no drawable curve has no stroke, and its colour is still the one the blob gives it.
    if (parts.includes('swatch'))
      // Image + text (slice 4 task 9): a text-only line has no swatch, but it is a line, so its stroke and its name's
      // colour must still be the colour the blob gives it (its run's, second shade).
      for (const hash of ['#explorer', '#explorer?model=explorer-best-layout&counts=best', '#explorer?model=no-client-command', '#explorer?model=explorer-closest&y=tpw', '#explorer?model=s3-releases&view=releases', '#explorer?task=image-text&model=s4-image', '#explorer?task=image-text&model=s4-image&view=releases']) {
        await openChart(page, base + hash)
        const seen = await page.evaluate(() => {
          const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
          /** @type {{ series: { run: string, name: string, color: string, brand: boolean, points: unknown[] }[] }} */
          const facts = JSON.parse(host.dataset.facts ?? '{}')
          const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
          // Resolve each swatch colour where the chart sits, as a swatch would be.
          const probe = document.createElement('span')
          host.append(probe)
          const resolved = facts.series.map((s) => {
            probe.style.color = s.color
            return getComputedStyle(probe).color
          })
          probe.remove()
          const drawable = facts.series.filter((s) => s.points.length > 0)
          const painted = [...drawable.filter((s) => s.brand), ...drawable.filter((s) => !s.brand)].reverse().map((s) => s.run)
          const paths = [...svg.querySelectorAll('.ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke)
          const strokeOf = paths.length === painted.length ? Object.fromEntries(painted.map((id, k) => [id, paths[k]])) : {}
          const names = Object.fromEntries(
            [...svg.querySelectorAll('.ui-pareto-chart-name, [class*="legend-name"]')].map((t) => [t.textContent, getComputedStyle(t).fill]),
          )
          const series = facts.series.map((s, i) => ({
            run: s.run.slice(0, 40),
            name: s.name,
            drawn: s.points.length > 0,
            swatch: resolved[i],
            stroke: strokeOf[s.run] ?? null,
            nameColour: names[s.name] ?? null,
          }))
          return { paths: paths.length, drawable: drawable.length, series }
        })
        const ok =
          seen.series.length > 0 &&
          seen.paths === seen.drawable &&
          seen.series.every((s) =>
            s.drawn ? s.swatch === s.stroke && s.swatch === s.nameColour : s.stroke === null && (s.nameColour === null || s.nameColour === s.swatch),
          )
        verdict(`swatch equals line, by run ID, ${hash}`, ok, seen)
      }

    // ---- a curve of one point (EX-48) --------------------------------------------------------------------------------
    // The old Explorer drew a run with one measured batch as a ring (explorer.js:385). Here the kit draws a marker for
    // each point of a curve (ParetoChart's `markers`), so a curve of one point is a ring and never nothing: on this
    // model RTX ×2 has one OK batch and RNGD seven (tests/links/explorer.txt).
    if (parts.includes('onepoint')) {
      const hash = '#explorer?model=explorer-slo-edges'
      await openChart(page, base + hash)
      const seen = await page.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
        /** @type {{ series: { name: string, color: string, points: unknown[] }[] }} */
        const facts = JSON.parse(host.dataset.facts ?? '{}')
        const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
        const probe = document.createElement('span')
        host.append(probe)
        const colourOf = (/** @type {string} */ c) => {
          probe.style.color = c
          return getComputedStyle(probe).color
        }
        const box = svg.getBoundingClientRect()
        const markers = [...svg.querySelectorAll('circle.ui-pareto-chart-marker')].map((c) => {
          const r = c.getBoundingClientRect()
          const cs = getComputedStyle(c)
          return { fill: cs.fill, ring: cs.stroke, ringWidth: parseFloat(cs.strokeWidth), size: r.width, inside: r.left >= box.left && r.right <= box.right && r.top >= box.top && r.bottom <= box.bottom }
        })
        const lone = facts.series.filter((s) => s.points.length === 1).map((s) => {
          const colour = colourOf(s.color)
          return { name: s.name, colour, markers: markers.filter((m) => m.fill === colour) }
        })
        probe.remove()
        return { series: facts.series.map((s) => `${s.name}: ${s.points.length}`), lone }
      })
      const ok = seen.lone.length > 0 && seen.lone.every((s) => s.markers.length === 1 && s.markers.every((m) => m.size > 0 && m.inside && m.ringWidth > 0))
      verdict(`a curve of one point is drawn as a ring, a kit marker in its colour inside the chart, ${hash} (EX-48)`, ok, seen)
    }

    // ---- run names in the head open the drawer, its link Run details, and that page's back link returns (task 8;
    // slice 3 task 9: a run name opens the drawer, Codex 1) ------------------------------------------------------------
    if (parts.includes('links'))
      for (const hash of ['#explorer', '#explorer?scen=2048%2F128', '#explorer?model=explorer-best-layout&counts=best']) {
        await openChart(page, base + hash)
        const want = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
        const head = await readHead(page)
        /** @type {unknown[]} */
        const seen = []
        let ok = head.links.length === 2 && head.differs.length === 0
        for (const [i, a] of head.links.entries()) {
          if (i > 0) await openChart(page, base + hash)
          // A browser keeps at most 50 entries, and this page has made many by now: a new entry is counted on a tab
          // of its own, opened at this address.
          const tab = await browser.newPage({ viewport: { width: 1440, height: 900 } })
          await openChart(tab, base + hash)
          const entries = await tab.evaluate(() => history.length)
          await tab.locator(CAPTION_LINKS).nth(i).click()
          await tab.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
          const added = (await tab.evaluate(() => history.length)) - entries
          await tab.close()
          await page.locator(CAPTION_LINKS).nth(i).click()
          await page.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
          const drawer = await page.evaluate(() => ({ facts: JSON.parse(document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer') ?? 'null') }))
          const id = new URLSearchParams(a.href.split('?')[1] ?? '').get('drawer')
          const drawerOk = drawer.facts?.run === id && drawer.facts?.shape === want.shape && added === 1
          await page.locator('dialog.run-drawer').getByRole('link', { name: 'Open full run page' }).click()
          await page.waitForFunction(() => /RUN DETAILS/i.test(document.querySelector('h1')?.textContent ?? '') && !!document.querySelector('a[href^="#explorer"]'), null, { timeout: 10000 })
          const at = new URLSearchParams(page.url().split('#run?')[1] ?? '')
          const shapeShown = await page.evaluate(() => document.querySelector('[data-slot="select-trigger"]')?.textContent ?? null)
          const back = page.locator('a[href^="#explorer"]').first()
          const backText = await back.textContent()
          await back.click()
          await page.waitForSelector('[data-resolved]', { timeout: 10000 })
          const after = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
          const runOk = at.get('id') === id && at.get('scen') === want.shape && (shapeShown ?? '').includes(want.shape)
          const backOk = after.model === want.model && after.task === want.task && after.shape === want.shape
          ok &&= drawerOk && runOk && backOk
          seen.push({ run: a.text, drawer: { run: drawer.facts?.run?.slice(0, 40), shape: drawer.facts?.shape, added }, opened: { id: at.get('id')?.slice(0, 40), scen: at.get('scen'), shapeShown }, back: backText, returned: { model: after.model, task: after.task, shape: after.shape } })
        }
        verdict(`run links in the caption open the drawer on that run and shape; its link opens Run details on the shape shown, and back returns; the head and caption draw the basis blob, ${hash}`, ok, head.differs.length ? { differs: head.differs, seen } : seen)
      }

    // ---- the head and the caption on every link (B2 task 7) --------------------------------------------------------
    if (parts.includes('caption')) {
      // Every Explorer link of every slice, and the Concurrency ones: those in the file, and X as Concurrency added to
      // one link of each view (with three runs in Pick runs…), plus the two SLOs where the kit leaves the arrow out, and a
      // log axis that leaves RNGD's values of zero off, where the kit draws no number at all (B2 task 9, Codex code #1).
      const file = readLinks(undefined, { slice: 'all' }).map((l) => l.new)
      const extra = [
        '#explorer?y=custom&fy=4-n&yscale=log',
        '#explorer?x=conc', '#explorer?slo=76', '#explorer?counts=hand&rn=8&gn=2&slo=81.4', '#explorer?y=out&scale=8card', '#explorer?y=out&scale=8card&x=conc',
        '#explorer?model=s3-releases&view=releases&x=conc', '#explorer?model=s3-picks&view=runs&x=conc&on=RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7EH100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300',
      ]
      const hashes = [...new Set([...file, ...extra])]
      /** @type {string[]} */
      const bad = []
      /** @type {Record<string, number>} */
      const byView = {}
      let numbers = 0, kept = 0, conc = 0, anchors = 0, none = 0, notes = 0
      for (const hash of hashes) {
        if (!(await openChart(page, base + hash))) {
          none++
          continue
        }
        const basis = await readBasis(page)
        if (!basis) {
          none++
          continue
        }
        const say = (/** @type {string} */ what) => bad.push(`${hash.slice(0, 90)}: ${what}`)
        for (const d of basis.differs) say(d)
        byView[basis.drawn.view] = (byView[basis.drawn.view] ?? 0) + 1
        if (basis.drawn.numbers.length) numbers++
        else if (basis.drawn.figures.length) kept++
        if (/[?&]x=conc(&|$)/.test(hash)) conc++
        // One title and one line at 1440 (the prototype measured 48.8 px): each fits on one line.
        const lines = await page.evaluate(() => {
          const header = document.querySelector('[data-facts]')?.closest('[data-slot="card"]')?.querySelector('[data-slot="card-header"]')
          const rows = (/** @type {Element | null | undefined} */ e) => (e ? new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size : 0)
          const h2 = header?.querySelector('h2')
          const range = document.createRange()
          if (h2) range.selectNodeContents(h2)
          // The title and line 1 from the head's top to line 1's end: the method note under them (feedback round 1
          // task 6, F14) is measured on its own, one row.
          const sub = header?.querySelector('[data-basis="1"]')?.parentElement
          const note = header?.querySelector('[data-method-note]')
          return {
            title: h2 ? new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size : 0,
            sub: rows(header?.querySelector('[data-basis="1"]')),
            height: header && sub ? sub.getBoundingClientRect().bottom - header.getBoundingClientRect().top : 0,
            // The rows the trigger's words are laid out on (each text node's line boxes; the icon beside them is no row).
            noteRows: (() => {
              if (!note) return 0
              const walk = document.createTreeWalker(note, NodeFilter.SHOW_TEXT)
              const tops = new Set()
              for (let t = walk.nextNode(); t; t = walk.nextNode()) {
                const r = document.createRange()
                r.selectNodeContents(t)
                for (const x of r.getClientRects()) if (x.width > 0) tops.add(Math.round(x.top))
              }
              return tops.size
            })(),
            noteBelow: !!note && !!sub && note.getBoundingClientRect().top >= sub.getBoundingClientRect().bottom - 0.5,
          }
        })
        if (lines.title !== 1 || lines.sub > 1 || lines.height > 52) say(`the head is not one title and one line: ${JSON.stringify(lines)}`)
        if (lines.noteRows !== 1 || !lines.noteBelow) say(`the method note is not one row under line 1: ${JSON.stringify(lines)}`)
        // The note on every link (F14): its lines, as the panel holds them while closed, are the page's facts' lines
        // (data-method-facts, basis.ts methodLines), the first naming the model and the shape line 1 names.
        const note = await page.evaluate(() => {
          const norm = (/** @type {string} */ t) => t.replace(/[\u00A0\u202F]/g, ' ')
          const host = document.querySelector('[data-facts]')
          return {
            facts: JSON.parse(host?.getAttribute('data-method-facts') ?? 'null'),
            lines: [...document.querySelectorAll('[data-method-lines] .method-note-body > *')].map((l) => norm(l.textContent ?? '')),
            notes: document.querySelectorAll('[data-method-note]').length,
          }
        })
        const [model = '', , ...rest] = (basis.lines[0] ?? '').split(', ')
        // In a sentence the lengths say what they are: "768/1024 ISL/OSL with a 512² image".
        const shape = rest.join(', ').replace(/^\d\S*/, '$& ISL/OSL')
        if (note.notes !== 1 || !Array.isArray(note.facts) || JSON.stringify(note.lines) !== JSON.stringify(note.facts) || note.lines[0] !== `${model}, ${shape}.`)
          say(`the method note: ${JSON.stringify(note)}`)
        else notes++
        // Each caption link opens this very address with the drawer on its run, every key kept (Codex #9).
        const here = await page.evaluate(() => location.hash)
        const patched = (/** @type {string} */ id) => {
          const [p, q = ''] = here.split('?')
          const keys = new URLSearchParams(q)
          keys.set('drawer', id)
          return JSON.stringify([p, [...keys].sort()])
        }
        const asWritten = (/** @type {string} */ href) => JSON.stringify([href.split('?')[0], [...new URLSearchParams(href.split('?')[1] ?? '')].sort()])
        basis.drawn.runs.forEach((a, i) => {
          const id = basis.runs[i]?.runId ?? ''
          if (asWritten(a.href) !== patched(id)) say(`caption link ${i + 1} "${a.text}" opens ${a.href}, want ${here} with drawer=${id.slice(0, 40)}…`)
          anchors++
        })
      }
      const counted = ['vs', 'releases', 'runs'].every((v) => (byView[v] ?? 0) > 0) && numbers > 0 && kept > 0 && conc > 0 && anchors > 0 && notes === hashes.length - none
      verdict(`caption: on every Explorer link and the Concurrency links, the head is the Y axis's title over line 1, one line each, then the method note, one row, its lines the page's facts' (F14); the caption is what was compared, its figure exactly where the chart shows no number, its run links line 2's to this address with the drawer, then line 3`,
        bad.length === 0 && counted,
        bad.length ? bad.slice(0, 40) : { addresses: hashes.length, noChart: none, byView, numberOnChart: numbers, figureInCaption: kept, concurrency: conc, links: anchors, notes })
    }

    // ---- the method note (feedback round 1 task 6, F14; F13 and Codex #11 through the shared checks) -------------------
    if (parts.includes('note')) {
      const READY = () => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !!document.querySelector('[data-method-note]')
      await noteChecks({
        browser,
        base,
        ready: READY,
        hash: '#explorer',
        scrollHash: '#explorer',
        // The default note (three lines) fits a 375x170 window; the rack chart's, at 8-card scale, does not.
        shortHash: '#explorer?rackview=show&y=out&scale=8card',
        // The stop after the panel is the chart, which owns Esc while its read-out shows (below): one Tab further.
        tabsOnward: 1,
        field: 'SLO (tok/s per user)',
        lines: async (p) => JSON.parse((await p.getAttribute('[data-facts]', 'data-method-facts')) ?? '[]'),
        verdict,
        errors,
      })
      // Esc on the chart (diagnosed in task 6): with the note pinned and focus moved on by Tab to the chart, whose focus
      // shows its keyboard read-out, the first Esc is the chart's (the kit's reading hides and consumes it); the second
      // closes the note where focus is. Focus never moves; the address never changes.
      {
        const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        p.on('pageerror', (e) => errors.push(e.message))
        await p.goto(base + '#explorer')
        await p.waitForFunction(READY, null, { timeout: 20000 })
        await p.waitForTimeout(300)
        const at = () => p.evaluate(() => ({ open: document.querySelector('[data-method-note]')?.getAttribute('aria-expanded'), focus: document.activeElement?.getAttribute('role') ?? '', inChart: !!document.activeElement?.closest('[data-facts]'), reading: [...document.querySelectorAll('[data-facts] .ui-pareto-chart-card')].some((c) => c.checkVisibility({ visibilityProperty: true, opacityProperty: true })), hash: location.hash }))
        await p.locator('[data-method-note]').focus()
        await p.keyboard.press('Enter')
        await p.waitForTimeout(250)
        await p.keyboard.press('Tab')
        await p.keyboard.press('Tab')
        await p.waitForTimeout(200)
        const onChart = await at()
        await p.keyboard.press('Escape')
        await p.waitForTimeout(300)
        const first = await at()
        await p.keyboard.press('Escape')
        await p.waitForTimeout(300)
        const second = await at()
        verdict('note with focus on the chart after a pinned note: the first Esc hides the chart\'s read-out and leaves the note; the second closes the note; focus stays on the chart, the address unchanged',
          onChart.open === 'true' && onChart.inChart && onChart.reading && first.open === 'true' && !first.reading && first.inChart && second.open === 'false' && second.inChart && second.hash === onChart.hash,
          { onChart, first, second })
        await p.close()
      }
      // The gate: the chart card's head is as high with the note open as closed, by hover and by a press, at 1440 and
      // 375 (the panel is in the top layer), and the rack chart's longer note too.
      /** @type {unknown[]} */
      const heights = []
      for (const [width, hash] of /** @type {[number, string][]} */ ([[1440, '#explorer'], [375, '#explorer'], [1440, '#explorer?rackview=show&y=out&scale=8card']])) {
        for (const how of /** @type {const} */ (['hover', 'press'])) {
          const p = await browser.newPage({ viewport: { width, height: 1000 } })
          p.on('pageerror', (e) => errors.push(e.message))
          await p.goto(base + hash)
          await p.waitForFunction(READY, null, { timeout: 20000 })
          await p.waitForTimeout(300)
          const head = () => p.evaluate(() => document.querySelector('[data-facts]')?.closest('[data-slot="card"]')?.querySelector('[data-slot="card-header"]')?.getBoundingClientRect().height ?? -1)
          const closed = await head()
          await openNote(p, how)
          const open = await head()
          const lines = await p.evaluate(() => document.querySelectorAll('[data-method-lines] .method-note-body > *').length)
          heights.push({ width, hash, how, closed, open, lines })
          await p.close()
        }
      }
      verdict('note the chart card\'s head is as high with the note open (hover, press) as closed, at 1440 and 375, also with the rack chart\'s longer note', heights.every((h) => /** @type {any} */ (h).closed > 0 && /** @type {any} */ (h).closed === /** @type {any} */ (h).open), heights)
    }

    const basisShots = args.indexOf('--basis-shots') >= 0 ? resolve(args[args.indexOf('--basis-shots') + 1] ?? '') : undefined
    if (basisShots) {
      mkdirSync(basisShots, { recursive: true })
      for (const [file, hash] of [
        ['default-pair-1440.png', '#explorer'],
        ['not-measured-1440.png', '#explorer?model=explorer-slo-edges'],
        ['counts-differ-output-tps-1440.png', '#explorer?y=out'],
        ['no-rtx-run-1440.png', '#explorer?model=no-client-command'],
        ['layout-winner-1440.png', '#explorer?model=explorer-best-layout&counts=best'],
      ]) {
        await openChart(page, base + hash)
        const card = page.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]')
        await card.screenshot({ path: join(basisShots, file) })
        console.log(`picture ${file}: ${JSON.stringify(await readHead(page))}`)
      }
    }

    verdict('no page error; ParetoChart warnings listed', errors.length === 0, { errors, warnings: [...new Set(warnings)] })

    if (shots) {
      for (const [file, hash] of [
        ['default-pair-1440.png', '#explorer'],
        ['x-concurrency-1440.png', '#explorer?x=conc'],
        ['latency-ttft50-1440.png', '#explorer?y=ttft50'],
        ['out-of-order-slo-81-4-1440.png', '#explorer?counts=hand&rn=8&gn=2&slo=81.4'],
      ]) {
        await openChart(page, base + hash)
        await fullShot(page, { path: join(shots, file) })
      }
      const narrow = await browser.newPage({ viewport: { width: 375, height: 900 } })
      await openChart(narrow, base + '#explorer')
      await fullShot(narrow, { path: join(shots, 'default-pair-375.png') })
      await narrow.close()
      const old = await oldPage(browser)
      const oldBase = await serve(SITE_OLD, PORT_OLD)
      const pair = readLinks().find((l) => l.name.startsWith('the default pair'))
      if (pair) {
        await readOld(old, oldBase, pair.old)
        await old.screenshot({ path: join(shots, 'old-default-pair-1440.png'), fullPage: true })
      }
      await old.close()
    }
  } finally {
    await dev.close()
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
}

await run(main)
