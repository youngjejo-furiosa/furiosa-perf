/// <reference lib="dom" />
// Slice 8's pictures (plan task 7): every state of Embedding and Rerank in Explorer at 1440 and at 375 px, into one
// folder with an INDEX.md. Run by `npm run shots -- --only s8` (scripts/shots.mjs) against the assembled sites (`npm run
// site:six` first for the six set's); on its own, against the Vite dev server on 5181 (harness.mjs explorerApp), with
// the six set's states only where --six gives its address. Pictures only: it checks nothing.
//
// Each state is <state>-1440.png and <state>-375.png, at scale 1: the whole page, or the window only where the state is
// a moment (a list open, a tooltip, the drawer), with what it is about brought into the window. The old view's pictures
// are in the orchestration folder (research/slice-8/shots, old-*).
//
//   node scripts/pooling-shots.mjs --out <dir> [--base <url>] [--six <url> | --six-sites] [--widths 375] [--crops <dir>] [--only embedding,rerank]
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, PORTAL, run, serve } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {{ id: string, model: string, hw: string, n: number, date: string }} IndexRun */
/**
 * A state: its name, the address (or how to write it from the site's index), what it shows, a route set before the page
 * opens, what to do once drawn, and whether only the window is pictured.
 * @typedef {{ name: string, set?: 'six', hash: string | ((runs: IndexRun[]) => string), shows: string, route?: (page: Page) => Promise<void>, act?: (page: Page) => Promise<void>, window?: boolean, ready?: 'head' }} State
 */

const E = '#explorer?task=embedding'
const R = '#explorer?task=rerank'
const S8 = `${E}&model=s8-embed`
const RATES = `${E}&model=s8-rates`

const centre = async (/** @type {Page} */ page, /** @type {string} */ selector) => {
  await page.locator(selector).first().evaluate((e) => e.scrollIntoView({ block: 'center', inline: 'center' }))
  await page.waitForTimeout(250)
}
const cell = (/** @type {number} */ len, /** @type {number} */ conc) => `[data-pool-grid] tr[data-len="${len}"] [data-conc="${conc}"] [tabindex="0"]`
/** A cell's tooltip, by keyboard: the focus, and so the ring. */
const tip = (/** @type {number} */ len, /** @type {number} */ conc) => async (/** @type {Page} */ page) => {
  await centre(page, cell(len, conc))
  await page.locator(cell(len, conc)).focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  await page.waitForTimeout(400)
}
/** The drawer, on the first run of the caption, or on the run whose ID starts with `run`. */
const drawer = async (/** @type {Page} */ page, run = '') => {
  await page.locator(`[data-chart-caption] [data-pool-run${run && `^="${run}"`}] a`).first().click()
  await page.waitForFunction(() => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open))
  await page.waitForTimeout(500)
}
const list = (/** @type {string} */ name) => async (/** @type {Page} */ page) => {
  const trigger = page.getByRole('combobox', { name, exact: true })
  await trigger.evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(250)
  await trigger.click()
  await page.getByRole('listbox', { name, exact: true }).getByRole('option').first().waitFor({ state: 'visible' })
  await page.waitForTimeout(300)
}
const table = (/** @type {string} */ hw, /** @type {number} */ n, /** @type {string} */ model) => (/** @type {IndexRun[]} */ runs) => encodeURIComponent(runs.find((r) => r.model === model && r.hw.startsWith(hw) && r.n === n)?.id ?? 'none')
const toGrid = (/** @type {Page} */ page) => centre(page, '[data-pool-grid]')
/** Three RNGD runs and three RTX PRO 6000: every run of s8-embed but the older measurement and H100's. */
const six = (/** @type {IndexRun[]} */ runs) => encodeURIComponent(runs.filter((r) => r.model === 's8-embed' && !r.hw.startsWith('H100') && !r.date.startsWith('2026-11-28')).map((r) => r.id).join('~'))
const older = (/** @type {IndexRun[]} */ runs) => encodeURIComponent(`${runs.find((r) => r.model === 's8-embed' && r.date.startsWith('2026-11-28'))?.id}~${runs.find((r) => r.model === 's8-one')?.id}~not-a-run`)

const METRICS = /** @type {const} */ ([['reqps', 'RPS'], ['e2el50', 'E2EL p50 (s)'], ['e2el99', 'E2EL p99 (s)'], ['duration', 'Run duration (s)']])

/** @type {State[]} */
const STATES = [
  // Task 2: the page, its defaults and its states.
  { name: 'embedding', hash: E, shows: 'Embedding by default: E2EL p50 (s), ISL 512, 1 text / request' },
  { name: 'rerank', hash: R, shows: 'Rerank by default: Pairs / s, ISL 512, 10 documents / query' },
  { name: 'none-ticked', hash: `${R}&view=runs&on=`, shows: '"No run ticked." in the chart and in the grid' },
  { name: 'stale-ticks', set: 'six', hash: (runs) => `${S8}&view=runs&on=${older(runs)}`, shows: 'An exact link: an older measurement drawn, a run of another model and one not on the site named above the chart' },
  { name: 'embed-alias', hash: '#embed?model=nope', shows: 'The old #embed address: the Explorer tab marked' },
  { name: 'loading', hash: E, shows: 'The run files held back', ready: 'head', route: async (page) => { await page.route('**/data/runs/**', () => new Promise(() => {})) } },
  { name: 'failed-load', hash: E, shows: 'The run files refused (HTTP 503)', ready: 'head', route: async (page) => { await page.route('**/data/runs/**', (route) => route.fulfill({ status: 503, body: 'down' })) } },
  { name: 'model-list', hash: E, shows: 'The Model list open', window: true, act: async (page) => {
    await page.getByRole('combobox', { name: 'Model' }).click()
    await page.waitForTimeout(400)
  } },
  { name: 'request-list', hash: R, shows: 'Rerank\'s Request list open', window: true, act: list('Request') },
  { name: 'length-list', hash: E, shows: 'The Input length list open', window: true, act: list('Input length') },
  // Task 3: the chart.
  ...METRICS.map(([y, label]) => ({ name: `embedding-${y}`, hash: `${E}&y=${y}`, shows: `Embedding, ${label}` })),
  { name: 'embedding-tok', hash: `${E}&y=tok`, shows: 'Embedding, Total TPS' },
  { name: 'rerank-tok', hash: `${R}&y=tok`, shows: 'Rerank, Total TPS' },
  ...METRICS.map(([y, label]) => ({ name: `rerank-${y}`, hash: `${R}&y=${y}`, shows: `Rerank, ${label}` })),
  { name: 'metric-list', hash: E, shows: 'The Metric list open', window: true, act: list('Metric') },
  { name: 'indexing', hash: `${E}&batch=16`, shows: 'Indexing, 16 texts / request: Total TPS by default' },
  { name: 'length-8192', hash: `${E}&len=8192`, shows: 'ISL 8192: texts cut by the server' },
  { name: 'all-failed', hash: `${R}&len=4096`, shows: 'Every run failed at this input length, with the one reason' },
  { name: 'limit', hash: `${E}&y=e2el50&eslo=0.02`, shows: 'E2EL p50 with a limit of 0.02 s' },
  { name: 'limit-duration', hash: `${E}&y=duration&eslo=100`, shows: 'Run duration with a limit of 100 s' },
  { name: 'readout', hash: E, shows: 'The read-out, by keyboard', window: true, act: async (page) => {
    await centre(page, '[data-pool-chart]')
    await page.locator('[data-pool-chart] [data-slot="pareto-chart"] svg').focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
  } },
  { name: 'method-note', hash: E, shows: '"How this is calculated" open', window: true, act: async (page) => {
    await centre(page, '[data-method-note]')
    await page.locator('[data-method-note]').first().click()
    await page.waitForTimeout(500)
  } },
  { name: 'six-runs', set: 'six', hash: (runs) => `${S8}&view=runs&on=${six(runs)}`, shows: 'Three RNGD runs and three RTX PRO 6000 runs; b8 failed between two measured points' },
  { name: 'overlap', hash: `${E}&y=reqps&model=s5-embed`, shows: 'Runs with the same RPS: the sentence that their lines overlap' },
  { name: 'one-run', set: 'six', hash: `${E}&model=s8-one`, shows: 'A model with one run, not measured at 512: no multiple' },
  // Task 4: the grid.
  { name: 'grid-gpu', hash: (runs) => `${E}&table=${table('RTX', 1, 'bge-m3')(runs)}`, shows: 'A GPU\'s grid', window: true, act: toGrid },
  { name: 'grid-missed', set: 'six', hash: (runs) => `${RATES}&table=${table('RTX', 1, 's8-rates')(runs)}`, shows: 'A run that did not keep up with its request rate at b64 (the grid scrolled to it)', window: true, act: (page) => centre(page, cell(512, 64)) },
  { name: 'grid-failed-row', set: 'six', hash: (runs) => `${S8}&table=${table('H100', 1, 's8-embed')(runs)}`, shows: 'A row that failed whole', window: true, act: toGrid },
  { name: 'grid-scrolled', hash: E, shows: 'The grid scrolled to its last column', window: true, act: async (page) => {
    await toGrid(page)
    await page.locator('[data-pool-grid] [data-slot="table-container"]').evaluate((e) => { e.scrollLeft = e.scrollWidth })
    await page.waitForTimeout(300)
  } },
  { name: 'run-list-open', hash: E, shows: 'The Run list open, each run with its line\'s swatch', window: true, act: list('Run') },
  { name: 'tip-plain', hash: E, shows: 'A plain cell\'s figures, by keyboard', window: true, act: tip(512, 32) },
  { name: 'tip-last-column', hash: E, shows: 'The last column\'s figures, by keyboard', window: true, act: tip(128, 64) },
  { name: 'tip-missed', set: 'six', hash: (runs) => `${RATES}&table=${table('RTX', 1, 's8-rates')(runs)}`, shows: 'A missed-load cell\'s figures', window: true, act: tip(512, 64) },
  { name: 'tip-failed', set: 'six', hash: S8, shows: 'A failed cell\'s figures', window: true, act: tip(512, 8) },
  // Tasks 5 and 6b: the drawer.
  { name: 'drawer-query', hash: `${E}&b=32`, shows: 'The drawer on a query point', window: true, act: (page) => drawer(page) },
  { name: 'drawer-indexing', hash: `${E}&batch=16&b=4`, shows: 'The drawer on an indexing point', window: true, act: (page) => drawer(page) },
  { name: 'drawer-rerank', hash: `${R}&b=4`, shows: 'The drawer on a Rerank point', window: true, act: (page) => drawer(page) },
  { name: 'drawer-failed', hash: `${R}&len=4096&b=4`, shows: 'The drawer on a failed point', window: true, act: (page) => drawer(page) },
  { name: 'rated', set: 'six', hash: `${RATES}&len=1024`, shows: 'A run sent at rates that are not its concurrency' },
  { name: 'drawer-rated', set: 'six', hash: `${RATES}&len=1024&b=4`, shows: 'A point that did not keep up with its request rate', window: true, act: (page) => drawer(page, 'RNGD_8') },
  { name: 'drawer-no-rate', set: 'six', hash: `${RATES}&len=8192&b=64`, shows: 'A point sent without a rate: nothing said of one', window: true, act: (page) => drawer(page, 'H100') },
  { name: 'rate-mixed', set: 'six', hash: `${RATES}&len=512`, shows: 'Runs with a rate beside one without' },
  // Task 6: downloads.
  { name: 'export-menu', hash: E, shows: 'The Export menu open', window: true, act: async (page) => {
    await centre(page, '[role="toolbar"][aria-label="Chart controls"]')
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
    await page.waitForTimeout(300)
  } },
  { name: 'export-menu-no-picture', hash: `${R}&len=4096`, shows: 'The Export menu with every point failed: the table alone', window: true, act: async (page) => {
    await centre(page, '[role="toolbar"][aria-label="Chart controls"]')
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
    await page.waitForTimeout(300)
  } },
]

const DRAWN = () => !!document.querySelector('[data-pool-chart="ready"] [data-slot="pareto-chart"]:not([aria-busy]) svg, [data-pool-chart="none"]')

await run(async () => {
  const args = process.argv.slice(2)
  const arg = (/** @type {string} */ name) => {
    const at = args.indexOf(name)
    if (at < 0) return undefined
    const v = args[at + 1]
    args.splice(at, 2)
    return v
  }
  const outArg = arg('--out')
  if (!outArg) throw new Error('--out <dir> is needed')
  const out = resolve(outArg)
  mkdirSync(out, { recursive: true })
  const sixSites = args.includes('--six-sites')
  if (sixSites) args.splice(args.indexOf('--six-sites'), 1)
  const sixBase = sixSites ? await serve(join(PORTAL, '.local', 'site-six-new'), 5182) : arg('--six')
  const widths = (arg('--widths') ?? '1440,375').split(',').map(Number)
  if (widths.some((w) => !Number.isInteger(w) || w < 320)) throw new Error('--widths takes widths in px, e.g. 1440,375')
  const crops = arg('--crops')
  const only = arg('--only')?.split(',')
  const unknown = (only ?? []).filter((n) => !STATES.some((s) => s.name === n))
  if (unknown.length) throw new Error(`--only takes ${STATES.map((s) => s.name).join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {Map<string, IndexRun[]>} */
  const indexes = new Map()
  const runsOf = async (/** @type {string} */ base) => {
    if (!indexes.has(base)) indexes.set(base, (await (await fetch(new URL('data/index.json', base))).json()).runs)
    return /** @type {IndexRun[]} */ (indexes.get(base))
  }
  /** @type {{ state: State, hash: string, files: string[] }[]} */
  const made = []
  /** @type {string[]} */
  const skipped = []
  for (const state of STATES.filter((s) => !only || only.includes(s.name))) {
    const base = state.set === 'six' ? sixBase : app.base
    if (!base) {
      skipped.push(`${state.name} (no --six)`)
      continue
    }
    const hash = typeof state.hash === 'string' ? state.hash : state.hash(await runsOf(base))
    const files = []
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: width >= 960 ? 1000 : 812 } })
      if (state.route) await state.route(page)
      await page.goto(base + hash)
      if (state.ready === 'head') await page.waitForSelector('main h1', { timeout: 20000 })
      else await page.waitForFunction(DRAWN, null, { timeout: 20000 })
      await page.evaluate(() => document.fonts.ready)
      await page.mouse.move(width - 2, 2)
      await page.waitForTimeout(state.ready === 'head' ? 1500 : 450)
      if (state.act) await state.act(page)
      const file = `${state.name}-${width}.png`
      if (state.window) await page.screenshot({ path: join(out, file) })
      else await fullShot(page, { path: join(out, file) })
      files.push(file)
      await page.close()
    }
    made.push({ state, hash, files })
    console.log(`  ${files.join(', ')}`)
  }
  // The 2× crops and measurement sheets of `npm run measure`, one folder per job.
  /** @type {string[]} */
  const jobs = []
  if (crops && existsSync(crops)) {
    for (const job of readdirSync(crops, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
      cpSync(join(crops, job), join(out, 'crops', job), { recursive: true })
      jobs.push(job)
    }
  }
  if (!only) {
    writeFileSync(join(out, 'INDEX.md'), [
      '# Embedding and Rerank, slice 8: pictures for the design review',
      '',
      `Made by \`npm run shots -- --only s8\` (scripts/pooling-shots.mjs) from the assembled sites, headless Chrome, scale 1, at ${widths.join(' and ')} px. "Window" pictures show one window, the rest the whole page.`,
      '',
      '| State | Address | What it shows | Pictures |',
      '|---|---|---|---|',
      ...made.map((m) => `| ${m.state.name} | ${m.state.set === 'six' ? 'six set, ' : ''}\`${decodeURIComponent(m.hash)}\` | ${m.state.shows}${m.state.window ? ' (window)' : ''} | ${m.files.map((f) => `\`${f}\``).join(', ')} |`),
      '',
      jobs.length ? `Crops (2×) and measurement sheets: ${jobs.map((j) => `\`crops/${j}/\``).join(', ')}.` : 'No crops: `npm run measure -- --job s8-final/<name> --page \'<address>\' --regions column,bar,head,chartcard,caption,grid --width 1440,375` writes them; `--crops` names where.',
      ...(skipped.length ? ['', `Not made: ${skipped.join(', ')}.`] : []),
      '',
    ].join('\n'))
  }
  console.log(`${made.reduce((n, m) => n + m.files.length, 0)} pictures and ${jobs.length} crop folders in ${out}${skipped.length ? `; not made: ${skipped.join(', ')}` : ''}`)
  return 0
})
