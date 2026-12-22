/// <reference lib="dom" />
// `npm run shots`: the pictures of plan section 5, into .local/shots/final/, from the same local sites as
// `npm run parity` (the npm script builds and assembles the new site first). Each picture is at 1440 px wide unless
// its name says otherwise. Servers and browser are closed on every exit. The live portal plays no part.
//
// Servers: the old viewer's site, the new site, and the new site again with its data/ folder refused (for the failed
// data load), each on its own fixed port.
//
// Explorer (slice 2, plan section 6, "Pictures the orchestrator looks at"), named explorer-*: at 1440 px the fresh
// default view and the old Explorer with the same two runs ticked; Best per side; hand-picked unequal counts on Output
// TPS; X as Concurrency; a latency metric; an SLO one curve does not reach; a model with no RTX PRO 6000 run; the
// column at 2x with greyed chips and their reason; "Across releases" chosen; Power and cost (always open); the model
// list open with a search; Batches with a "more" metric, a failed batch and a selected row; another task chosen;
// loading and a failed load. One at 375 px, full page.
//
// Slice 3 (plan section 6, task 10): Across releases with three and five releases and the old Explorer with the same
// runs ticked; one release; a release not measured at the SLO; Pick runs… straight after the click from the default
// view; six runs across four hardware (with the line that names lines sharing a colour); nothing ticked; the warning
// for a missing run; the list at 2x with "Newest only" on and off; the drawer over the default pair with a batch
// selected, with the switcher open over five releases, on a failed batch, on a run with no recorded command; one of
// the drawer at 375 px. The views' and the drawer's pictures are taken by their check scripts' own picture options
// (explorer-views.mjs --shots and --shots-picks, explorer-drawer.mjs --shots), run here against the new site.
//
// Slice 4 (plan task 12), into .local/shots/s4-final/: scripts/explorer-s4-shots.mjs (every state of Chart options,
// the rack chart, the formula panel, Image + text, the Export menu and the toasts at 1440 and 375 px, and the rest of
// plan section 6's list at 1440, the old Explorer beside Image + text among them), and the eight addresses of the
// slice's own gate exported as SVG and PNG by explorer-export.mjs --only gate, into s4-final/gate/.
//
// Slice 5 (plan task 9), into .local/shots/s5-final/: scripts/summary-shots.mjs (every state of RNGD vs GPU at 1440 and
// 375 px, the old page at 1440 for the same address, the ranked-bars prototype's pictures, and INDEX.md, which also lists
// the 2× crops and measurement sheets `npm run measure` wrote under .local/review/s5-final/, copied in beside them).
//
// Slice 7 (plan task 8), into .local/shots/s7-final/: scripts/data-shots.mjs (every state of the Data page at 1440 and
// 375 px, the old page at 1440 for the same address, and INDEX.md, which also lists the 2× crops and measurement sheets
// `npm run measure` wrote under .local/review/s7-final/, copied in beside them).
//
// Slice 6 (Releases task 10), into .local/shots/s6-final/: scripts/releases-shots.mjs (every state of Releases at 1440
// and 375 px, the six set's from its own sites, the old page at 1440 for the same address, and INDEX.md, which also lists
// the 2× crops and measurement sheets `npm run measure` wrote under .local/review/s6-final/, copied in beside them).
//
// Slice 8 (plan task 7), into .local/shots/s8-final/: scripts/pooling-shots.mjs (every state of Embedding and Rerank at
// 1440 and 375 px, the six set's from its own site, and INDEX.md, with the 2× crops and measurement sheets `npm run
// measure` wrote under .local/review/s8-final/ copied in beside them).
//
//   npm run shots                  every slice's pictures
//   npm run shots -- --only s5     slice 5's alone (or s6, s7, s8: that slice's alone)
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { readLinks } from './explorer-old.mjs'
import { fullShot, launch, needSites, PORTAL, run, serve, SITE_NEW, SITE_OLD } from './harness.mjs'

const PORT_OLD = 5183
const PORT_NEW = 5184
const PORT_NO_DATA = 5185
const OUT = join(PORTAL, '.local', 'shots', 'final')
// Slice 4 (task 12): every state of this slice at 1440 and 375 px for the design review, and the eight exported files
// of the slice's own gate, in a folder of their own (its index file and the Figma reference are kept there).
const OUT_S4 = join(PORTAL, '.local', 'shots', 's4-final')
const OUT_S5 = join(PORTAL, '.local', 'shots', 's5-final')
const OUT_S7 = join(PORTAL, '.local', 'shots', 's7-final')
const OUT_S6 = join(PORTAL, '.local', 'shots', 's6-final')
const OUT_S8 = join(PORTAL, '.local', 'shots', 's8-final')
// The ranked-bars prototype's pictures (the designer's choice, 10 Dec) live outside the repo: PROTOTYPE_SHOTS names their
// folder (prototypes/ranked-bars/shots in the orchestration folder). Without it they are left out, and the index says so.
const PROTOTYPE = process.env.PROTOTYPE_SHOTS ?? ''

const TEXT_RUN = 'H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300'
const NO_CLIENT = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--no-client-command--202611200300'
const SOME_MISSING = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--some-commands-missing--202611210300'
const link = (/** @type {Record<string, string>} */ settings) => '#run?' + new URLSearchParams(settings).toString()
const ONE_RUN = link({ id: TEXT_RUN, scen: '1024/1024', b: '16' })

// A run page is ready when its last panel is drawn or it says why not; another page when its title is.
const RUN_READY = () =>
  [...document.querySelectorAll('h2')].some((h) => h.textContent === 'Environment') ||
  /No run|Could not load/.test(document.body.textContent ?? '')
const TITLE_READY = () => !!document.querySelector('h1')

await run(async () => {
  needSites()
  const OLD = await serve(SITE_OLD, PORT_OLD)
  const NEW = await serve(SITE_NEW, PORT_NEW)
  const NO_DATA = await serve(SITE_NEW, PORT_NO_DATA, { refuse: /^\/data\// })

  /** One slice's picture script, run as a child against the new and old sites, into a clean folder. @param {string} script @param {string} out @param {string[]} extra */
  const slice = async (script, out, extra, old = true) => {
    rmSync(out, { recursive: true, force: true })
    mkdirSync(out, { recursive: true })
    const r = await new Promise((done) => {
      const child = spawn(process.execPath, [join(PORTAL, 'scripts', script), '--base', NEW, ...(old ? ['--old', OLD] : []), '--out', out, ...extra], { cwd: PORTAL })
      let text = ''
      child.stdout.on('data', (/** @type {Buffer} */ b) => (text += b))
      child.stderr.on('data', (/** @type {Buffer} */ b) => (text += b))
      child.on('close', (code) => done({ code, out: text }))
    })
    console.log(/** @type {any} */ (r).out)
    if (/** @type {any} */ (r).code !== 0) throw new Error(`${script} pictures failed`)
    return 0
  }
  // Slice 5 (task 9).
  const s5 = () => slice('summary-shots.mjs', OUT_S5, [...(PROTOTYPE ? ['--prototype', PROTOTYPE] : []), '--crops', join(PORTAL, '.local', 'review', 's5-final')])
  // Slice 7 (task 8).
  const s7 = () => slice('data-shots.mjs', OUT_S7, ['--crops', join(PORTAL, '.local', 'review', 's7-final')])
  // Slice 6 (Releases task 10): the six set's sites served by the picture script itself (`npm run site:six` first).
  const s6 = () => slice('releases-shots.mjs', OUT_S6, ['--six-sites', '--crops', join(PORTAL, '.local', 'review', 's6-final')])
  // Slice 8 (task 7): the six set's site served by the picture script itself (`npm run site:six` first).
  const s8 = () => slice('pooling-shots.mjs', OUT_S8, ['--six-sites', '--crops', join(PORTAL, '.local', 'review', 's8-final')], false)
  const onlyAt = process.argv.indexOf('--only')
  if (onlyAt >= 0) {
    const which = process.argv[onlyAt + 1]
    if (which === 's5') return s5()
    if (which === 's7') return s7()
    if (which === 's6') return s6()
    if (which === 's8') return s8()
    throw new Error('--only takes s5, s6, s7 or s8')
  }
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })

  const browser = await launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  /** @type {string[]} */
  const made = []

  /**
   * Opens an address in a fresh document at a width, with the pointer away from the page, and waits for the page
   * to settle (the kit's colour fades take 200 ms).
   * @param {string} url
   * @param {{ width?: number, ready?: () => boolean }} [options]
   */
  async function open(url, { width = 1440, ready = RUN_READY } = {}) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('about:blank')
    await page.goto(url)
    await page.waitForFunction(ready, null, { timeout: 15000 })
    await page.mouse.move(width - 2, 898)
    await page.waitForTimeout(450)
  }
  /** @param {string} name @param {import('playwright-core').PageScreenshotOptions} [options] */
  async function shot(name, options = { fullPage: true }) {
    const path = join(OUT, name)
    // The whole page on the tall window (F25): in the app layout a full-page capture shows one window only.
    const { fullPage, ...rest } = options
    if (fullPage) await fullShot(page, { ...rest, path })
    else await page.screenshot({ ...rest, path })
    made.push(name)
    console.log(`  ${name}`)
  }
  // The bar: the header and, on narrow screens, the second row of links under it.
  async function bar() {
    const bottom = await page.evaluate(() =>
      Math.max(...[...document.querySelectorAll('header, nav')].map((e) => e.getBoundingClientRect().bottom)),
    )
    const width = page.viewportSize()?.width ?? 1440
    return { clip: { x: 0, y: 0, width, height: Math.ceil(bottom) + 16 } }
  }

  console.log(`old viewer ${OLD}, new app ${NEW}, new app without data/ ${NO_DATA}\nwriting ${OUT}:`)

  // The old Run details for one run, and the new one for the same link; the new one full page at 375 px.
  await open(OLD + ONE_RUN)
  await shot('old-run-details-1440.png')
  await open(NEW + ONE_RUN)
  await shot('new-run-details-1440.png')
  await open(NEW + ONE_RUN, { width: 375 })
  await shot('new-run-details-375.png')

  // A second shape with a middle batch picked.
  await open(NEW + link({ id: TEXT_RUN, scen: '2048/128', b: '16' }))
  await shot('second-shape-middle-batch-1440.png')

  // A run with no client command, and one with some missing.
  await open(NEW + link({ id: NO_CLIENT }))
  await shot('no-client-command-1440.png')
  await open(NEW + link({ id: SOME_MISSING }))
  await shot('some-commands-missing-1440.png')

  // An unknown run, and a failed data load.
  await open(NEW + link({ id: 'nope' }))
  await shot('unknown-run-1440.png')
  await open(NO_DATA + ONE_RUN)
  await shot('failed-data-load-1440.png')

  // The bar with a current page, the narrow second row, and Run details with no current link.
  await open(NEW + '#explorer', { ready: TITLE_READY })
  await shot('bar-current-page-1440.png', await bar())
  await open(NEW + '#explorer', { width: 375, ready: TITLE_READY })
  await shot('bar-narrow-second-row-375.png', await bar())
  await open(NEW + ONE_RUN)
  await shot('bar-run-details-no-current-1440.png', await bar())

  // A placeholder page.
  await open(NEW + '#explorer', { ready: TITLE_READY })
  await shot('placeholder-page-1440.png')

  // Keyboard focus on a batch row: Tab from the page's start until the b16 row's button has focus.
  await open(NEW + ONE_RUN)
  let reached = false
  for (let i = 0; i < 80 && !reached; i++) {
    await page.keyboard.press('Tab')
    reached = await page.evaluate(() => {
      const e = document.activeElement
      return !!e && e.tagName === 'BUTTON' && e.textContent === 'b16' && e.matches(':focus-visible')
    })
  }
  if (!reached) throw new Error('Tab never reached the b16 row with a visible focus')
  await page.waitForTimeout(300)
  await shot('focus-batch-row-1440.png', {})

  // ---- Explorer ---------------------------------------------------------------------------------------------------
  // On Embedding and Rerank (slice 8 task 2), the chart's stand-in once its files are in, or "No run ticked.".
  const DRAWN = () =>
    !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
    !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]')
  const explorer = { ready: DRAWN }
  /** The element's box, for a picture of part of the page. @param {string} selector */
  const box = async (selector) => {
    const b = await page.locator(selector).first().boundingBox()
    if (!b) throw new Error(`no ${selector}`)
    return { clip: { x: Math.floor(b.x), y: Math.floor(b.y), width: Math.ceil(b.width), height: Math.ceil(b.height) } }
  }
  const FRESH = {
    model: 'gemma-4-31B-it-FP8-block',
    rngd: 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300',
    rtx: 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--gemma-4-31B-it-FP8-block--202611100300',
  }

  await open(NEW + '#explorer', explorer)
  await shot('explorer-fresh-default-1440.png')
  // The old Explorer with the same two runs ticked, as parity compares it.
  const ticked = new URLSearchParams({ model: FRESH.model, scen: '1024/1024', on: `${FRESH.rngd}~${FRESH.rtx}`, vs: FRESH.rtx })
  await open(OLD + `#explorer?${ticked}`, { ready: () => !!document.querySelector('#app svg.chart') })
  await shot('explorer-old-same-two-runs-1440.png')
  await open(NEW + '#explorer?counts=best', explorer)
  await shot('explorer-best-per-side-1440.png')
  await open(NEW + '#explorer?model=explorer-same-count&counts=hand&rn=4&gn=2&y=out', explorer)
  await shot('explorer-hand-unequal-output-tps-1440.png')
  // Hand-picked counts the model lacks, both sides: the nearest drawn, the address rewritten, both swaps said in the
  // basis line and the column (designer, 13 Dec).
  await open(NEW + '#explorer?model=gemma-4-31B-it-FP8-block&counts=hand&rn=16&gn=4', explorer)
  await page.waitForFunction(() => /rn=8/.test(location.hash) && /gn=2/.test(location.hash), null, { timeout: 5000 })
  await page.waitForTimeout(300)
  await shot('explorer-swapped-hand-counts-1440.png')
  await open(NEW + '#explorer?x=conc', explorer)
  await shot('explorer-x-concurrency-1440.png')
  await open(NEW + '#explorer?y=ttft50', explorer)
  await shot('explorer-latency-ttft-p50-1440.png')
  // SLO 14: RTX PRO 6000 ×2 reaches down to 10.1 tok/s per user, RNGD ×4 only to 16.8.
  await open(NEW + '#explorer?slo=14', explorer)
  await shot('explorer-slo-one-curve-unreached-1440.png')
  await open(NEW + '#explorer?model=no-client-command', explorer)
  await shot('explorer-no-rtx-run-1440.png')

  // The column at 2x: RNGD lacks ×1 and ×2, RTX PRO 6000 ×4 and ×8 on the default model, so both rows have greyed chips.
  await page.setViewportSize({ width: 1440, height: 1400 })
  const sharp = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 2 })
  await sharp.goto(NEW + '#explorer')
  await sharp.waitForFunction(DRAWN, null, { timeout: 15000 })
  await sharp.mouse.move(1438, 1398)
  await sharp.waitForTimeout(450)
  await sharp.locator('.side-page-column').screenshot({ path: join(OUT, 'explorer-column-greyed-chips-2x.png') })
  made.push('explorer-column-greyed-chips-2x.png')
  console.log('  explorer-column-greyed-chips-2x.png')
  await sharp.close()

  await open(NEW + '#explorer?view=releases', explorer)
  await shot('explorer-across-releases-1440.png')

  // Power and cost, always open (feedback round 1, F11): the column.
  await open(NEW + '#explorer', explorer)
  await page.setViewportSize({ width: 1440, height: 1400 })
  await page.waitForTimeout(200)
  // The column scrolls by itself: scrolled to its end, so the open group shows whole.
  await page.evaluate(() => {
    for (const e of document.querySelectorAll('.side-page-column *')) if (e.scrollHeight > e.clientHeight + 1) e.scrollTop = e.scrollHeight
  })
  await page.waitForTimeout(250)
  await shot('explorer-power-cost-open-1440.png', await box('.side-page-column'))

  // The model list open, with "qwen" typed.
  await open(NEW + '#explorer', explorer)
  const model = page.getByRole('combobox', { name: 'Model' })
  await model.click()
  await model.fill('qwen')
  await page.waitForTimeout(450)
  await shot('explorer-model-list-search-1440.png', {})

  // Batches: TTFT p99 from "More", RTX PRO 6000 ×4's failed b64, b64 selected.
  await open(NEW + '#explorer?model=explorer-same-count&table=ttft99', explorer)
  await page.locator('tr[data-batch="64"] th button').click()
  await page.mouse.move(1438, 898)
  // The click scrolled the page; a full-page picture taken then draws the sticky bar where the scroll left it.
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForTimeout(450)
  await shot('explorer-batches-more-failed-selected-1440.png')

  // Embedding (slice 8 task 2: its own view, the chart's stand-in until task 3); Image + text is drawn from slice 4 task
  // 9, with its text-only lines.
  await open(NEW + '#explorer?task=embedding', explorer)
  await shot('explorer-other-task-1440.png')
  await open(NEW + '#explorer?task=image-text', explorer)
  await shot('explorer-image-text-1440.png')

  // Loading: the pair's run files held until the picture is taken.
  /** @type {(() => void)[]} */
  const held = []
  await page.route('**/data/runs/**', (route) => new Promise((go) => held.push(() => go(route.continue()))))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('about:blank')
  await page.goto(NEW + '#explorer')
  await page.waitForSelector('[data-facts] [aria-busy="true"]', { timeout: 15000 })
  await page.mouse.move(1438, 898)
  await page.waitForTimeout(450)
  await shot('explorer-loading-1440.png')
  for (const go of held) go()
  await page.unroute('**/data/runs/**')
  // A failed load: the site with its data/ folder refused.
  await open(NO_DATA + '#explorer', { ready: () => /Could not load/.test(document.body.textContent ?? '') })
  await shot('explorer-failed-load-1440.png')

  await open(NEW + '#explorer', { ...explorer, width: 375 })
  await shot('explorer-fresh-default-375.png')

  // ---- Slice 3 ------------------------------------------------------------------------------------------------------
  // The old Explorer with the releases ticked that Across releases draws (the old addresses of tests/links/explorer.txt).
  const s3links = readLinks(undefined, { slice: 3 })
  const oldOf = (/** @type {string} */ start) => {
    const l = s3links.find((x) => x.name.startsWith(start))
    if (!l) throw new Error(`no slice 3 link "${start}…"`)
    return l.old
  }
  const OLD_DRAWN = () => !!document.querySelector('#app svg.chart')
  await open(OLD + oldOf('five releases at ×4'), { ready: OLD_DRAWN })
  await shot('s3-old-five-releases-ticked-1440.png')
  await open(OLD + oldOf("the fixtures' three releases"), { ready: OLD_DRAWN })
  await shot('s3-old-three-releases-ticked-1440.png')
  // Pick runs… straight after the click from the default view: the chart as it was, the two runs ticked.
  await open(NEW + '#explorer', explorer)
  await page.getByRole('radio', { name: /^Pick runs/ }).click()
  await page.waitForSelector('.run-list')
  await page.waitForFunction(DRAWN, null, { timeout: 15000 })
  // The click scrolls the page; a full-page picture would draw the sticky bar where the window was (slice 2's note).
  await page.evaluate(() => scrollTo(0, 0))
  await page.mouse.move(1438, 898)
  await page.waitForTimeout(450)
  await shot('s3-picks-after-click-from-default-1440.png')
  // The views' and the drawer's pictures, by their own scripts.
  for (const [script, ...flags] of /** @type {string[][]} */ ([
    ['explorer-views.mjs', '--shots', OUT, '--shots-picks', OUT],
    ['explorer-drawer.mjs', '--shots', OUT],
  ])) {
    // Not spawnSync: this process serves the new site, and a blocked event loop would answer no request.
    const r = await new Promise((done) => {
      const child = spawn(process.execPath, [join(PORTAL, 'scripts', /** @type {string} */ (script)), '--base', NEW, '--only', 'none', ...flags], { cwd: PORTAL })
      let out = ''
      child.stdout.on('data', (/** @type {Buffer} */ b) => (out += b))
      child.stderr.on('data', (/** @type {Buffer} */ b) => (out += b))
      child.on('close', (code) => done({ code, out }))
    })
    if (/** @type {any} */ (r).code !== 0) throw new Error(`${script} pictures failed:\n${/** @type {any} */ (r).out}`)
    for (const f of readdirSync(OUT)) if (!made.includes(f)) made.push(f)
  }

  // Slice 4 (task 12).
  mkdirSync(OUT_S4, { recursive: true })
  for (const [script, ...flags] of /** @type {string[][]} */ ([
    ['explorer-s4-shots.mjs', '--out', OUT_S4, '--old', OLD],
    ['explorer-export.mjs', '--only', 'gate', '--shots', OUT_S4],
  ])) {
    const r = await new Promise((done) => {
      const child = spawn(process.execPath, [join(PORTAL, 'scripts', /** @type {string} */ (script)), '--base', NEW, ...flags], { cwd: PORTAL })
      let out = ''
      child.stdout.on('data', (/** @type {Buffer} */ b) => (out += b))
      child.stderr.on('data', (/** @type {Buffer} */ b) => (out += b))
      child.on('close', (code) => done({ code, out }))
    })
    if (/** @type {any} */ (r).code !== 0) throw new Error(`${script} pictures failed:\n${/** @type {any} */ (r).out}`)
  }
  const s4 = readdirSync(OUT_S4)
  const s4Gate = readdirSync(join(OUT_S4, 'gate'))
  const s4States = ['options-closed', 'options-open', 'options-open-disabled-rows', 'rack-default', 'rack-bound', 'rack-both-bounds', 'rack-no-users', 'formula-valid', 'formula-broken', 'formula-empty-parameter', 'image-text-lines-on', 'image-text-lines-off', 'menu-open-enabled', 'menu-open-disabled-nothing-drawn', 'menu-open-disabled-loading', 'toast-link-copied', 'toast-copy-failed', 'toast-picture-failed']
  const s4Absent = [
    ...s4States.flatMap((n) => [`${n}-1440.png`, `${n}-375.png`]),
    'log-axis-tps-kw-1440.png', 'output-tps-per-8-card-unequal-counts-1440.png', 'rack-five-releases-1440.png', 'rack-nothing-to-draw-1440.png', 'image-text-same-text-length-1440.png', 'image-text-larger-image-nearest-1440.png', 'old-image-text-lines-on-1440.png',
  ].filter((n) => !s4.includes(n))
  for (const n of ['1-default', '2-best-per-side', '3-across-releases-three', '4-pick-runs-four-reference', '5-rack-chart', '6-custom-formula', '7-image-text', '8-output-tps-per-8-card'])
    for (const ext of ['svg', 'png']) if (!s4Gate.includes(`${n}.${ext}`)) s4Absent.push(`gate/${n}.${ext}`)
  console.log(s4Absent.length ? `\nFAIL: slice 4 pictures not made: ${s4Absent.join(', ')}` : `\nslice 4: ${s4.filter((f) => f.endsWith('.png')).length} pictures and ${s4Gate.length} exported files in ${OUT_S4}`)

  const expected = [
    'old-run-details-1440.png',
    'new-run-details-1440.png',
    'new-run-details-375.png',
    'second-shape-middle-batch-1440.png',
    'no-client-command-1440.png',
    'some-commands-missing-1440.png',
    'unknown-run-1440.png',
    'failed-data-load-1440.png',
    'bar-current-page-1440.png',
    'bar-narrow-second-row-375.png',
    'bar-run-details-no-current-1440.png',
    'placeholder-page-1440.png',
    'focus-batch-row-1440.png',
    'explorer-fresh-default-1440.png',
    'explorer-old-same-two-runs-1440.png',
    'explorer-best-per-side-1440.png',
    'explorer-hand-unequal-output-tps-1440.png',
    'explorer-swapped-hand-counts-1440.png',
    'explorer-x-concurrency-1440.png',
    'explorer-latency-ttft-p50-1440.png',
    'explorer-slo-one-curve-unreached-1440.png',
    'explorer-no-rtx-run-1440.png',
    'explorer-column-greyed-chips-2x.png',
    'explorer-across-releases-1440.png',
    'explorer-power-cost-open-1440.png',
    'explorer-model-list-search-1440.png',
    'explorer-batches-more-failed-selected-1440.png',
    'explorer-other-task-1440.png',
    'explorer-image-text-1440.png',
    'explorer-loading-1440.png',
    'explorer-failed-load-1440.png',
    'explorer-fresh-default-375.png',
    // Slice 3.
    's3-old-five-releases-ticked-1440.png',
    's3-old-three-releases-ticked-1440.png',
    's3-picks-after-click-from-default-1440.png',
    'releases-five-1440.png',
    'releases-colour-line-panel-1440.png',
    'releases-two-1440.png',
    'releases-one-1440.png',
    'releases-not-reached-1440.png',
    'releases-default-three-1440.png',
    'releases-five-375.png',
    'picks-six-four-hardware-1440.png',
    'picks-newest-on-1440-2x.png',
    'picks-newest-off-1440-2x.png',
    'picks-stale-1440.png',
    'picks-none-1440.png',
    'picks-list-375.png',
    'drawer-default-b32-1440.png',
    'drawer-releases-five-switcher-1440.png',
    'drawer-failed-batch-1440.png',
    'drawer-no-command-1440.png',
    'drawer-default-b32-375.png',
  ]
  await s5()
  await s7()
  await s6()
  await s8()
  const onDisk = new Set(readdirSync(OUT))
  const absent = expected.filter((name) => !onDisk.has(name))
  console.log(absent.length ? `\nFAIL: not made: ${absent.join(', ')}` : `\n${made.length} pictures in ${OUT}`)
  return absent.length || s4Absent.length ? 1 : 0
})
