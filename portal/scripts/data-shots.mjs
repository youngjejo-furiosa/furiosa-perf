/// <reference lib="dom" />
// Slice 7's pictures for the design review (plan task 8, section 6 "Pictures"; builder brief "Design review"): every
// state of the Data page at 1440 and at 375 px, the old page at 1440 for the same address as the reference, into one
// folder with an INDEX.md. Run by `npm run shots -- --only s7` (scripts/shots.mjs) against the assembled site; on its
// own, against the Vite dev server on 5181 (harness.mjs explorerApp). Pictures only: it checks nothing. The 2× crops
// and the measurement sheets come from `npm run measure` (scripts/measure.mjs, regions filters, totals, tiles, runs),
// copied in under crops/ and listed in the index.
//
// Feedback round 1 task 10 (F20): the tiles and the table are on the tabs of "Download by"; each tab is a state of its
// own at its address (`by=model`, `by=run`), with the default, a filtered state and no rows on each, and the tab
// focused by keyboard. The old page ignores `by`, so a tab state has no old picture.
//
// Each state is <state>-1440.png and <state>-375.png (a page taller than 12,000 px in parts, <state>-375-1.png, …): the whole page (the window first scrolled to the top, so the sticky
// bar is drawn where it belongs), or the window only where the state is a moment (a list open, a draft typed, a tile
// busy, a toast shown). The old page is old-<state>-1440.png, the whole page, where a fresh load of the same address
// shows it. There is no prototype or Figma frame for this page (plan section 6).
//
//   node scripts/data-shots.mjs --out <dir> [--base <url>] [--old <url>] [--crops <dir>] [--only default,no-rows]
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { openDataOld } from './data-old.mjs'
import { explorerApp, fullShot, launch, run, wholeHeight } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */
/**
 * A state: its name, the address, what it shows, a route set before the page opens, what to do once drawn, whether
 * only the window is pictured, and whether the old page has the same picture (false: it cannot show it).
 * @typedef {{ name: string, hash: string, shows: string, route?: (page: Page) => Promise<void>, act?: (page: Page) => Promise<void>, window?: boolean, old?: false, ready?: 'head' }} State
 */

// bge-m3's run files: its tile's build waits on them (held) or fails on them (refused).
const BGE = (/** @type {string} */ url) => url.includes('--bge-m3--')
// The tallest full-page capture taken in one piece (Chrome's limit is 16,384 px).
const PART = 12000
// The runs table's head brought into the window (feedback round 1 task 11).
const toHeads = async (/** @type {Page} */ page) => {
  // The sorted head where there is one, so at 375 the table's box scrolls sideways to it.
  await page.evaluate(() => (document.querySelector('main [data-data-runs] thead th[data-sort]') ?? document.querySelector('main [data-data-runs] thead'))?.scrollIntoView({ block: 'center', inline: 'center' }))
  await page.waitForTimeout(300)
}
const tileOf = (/** @type {Page} */ page) => page.locator('main [data-data-tab-panel="model"] [data-data-tiles="model"] [data-tile="bge-m3"]')

/** @type {State[]} */
const STATES = [
  { name: 'default', hash: '#data', shows: 'The default: every run (212); "Download by" on its Platform tab: the old line and 12 platform tiles' },
  { name: 'model', hash: '#data?by=model', shows: 'The Model tab: the old line and 48 model tiles', old: false },
  { name: 'run', hash: '#data?by=run', shows: 'The Run tab: the table of 212 rows and the caption', old: false },
  { name: 'kind-scenario', hash: '#data?kind=scenario', shows: 'Kind "scenario": the scenario runs only' },
  { name: 'filtered', hash: '#data?hw=RNGD&dtask=image-text', shows: 'Task "Image + text" and Hardware "RNGD": 8 runs, 98 points, 3 models; the Platform tab\'s tiles, "1 run" on one' },
  { name: 'filtered-model', hash: '#data?hw=RNGD&dtask=image-text&by=model', shows: 'The same filters on the Model tab: 3 model tiles', old: false },
  { name: 'filtered-run', hash: '#data?hw=RNGD&dtask=image-text&by=run', shows: 'The same filters on the Run tab: 8 rows, both variants holding quotes in the Variant column', old: false },
  { name: 'search', hash: '#data?q=2026.4', shows: 'The search "2026.4": the runs whose model or version holds it' },
  { name: 'no-rows', hash: '#data?q=zzz', shows: 'No rows: the totals at 0; the Platform tab\'s line, then "No run matches these filters."' },
  { name: 'no-rows-model', hash: '#data?q=zzz&by=model', shows: 'No rows on the Model tab: its line, then "No run matches these filters."', old: false },
  { name: 'no-rows-run', hash: '#data?q=zzz&by=run', shows: 'No rows on the Run tab: the table\'s head with "No run matches these filters.", the caption', old: false },
  {
    name: 'tab-focus', hash: '#data', shows: 'The Model tab chosen by keyboard (Tab from "Download CSV", then the right arrow): its ring, the Model tab shown', window: true, old: false,
    act: async (page) => {
      await page.locator('main [data-data-csv]').focus()
      await page.keyboard.press('Tab')
      await page.keyboard.press('ArrowRight')
      await page.waitForFunction(() => document.querySelector('main [data-data-tab-panel="model"]')?.checkVisibility() === true, null, { timeout: 5000 })
      await page.waitForTimeout(300)
    },
  },
  // Feedback round 1 task 11 (F22): each tab's order. The old page has no sort, so none has an old picture.
  { name: 'sort-platform-runs', hash: '#data?psort=runs', shows: 'The Platform tab sorted by Most runs: "Sort by" reads Most runs; the 81-run RNGD tile first', old: false },
  { name: 'sort-model-points', hash: '#data?by=model&msort=points', shows: 'The Model tab sorted by Most points: "Sort by" reads Most points', old: false },
  { name: 'sort-model-newest', hash: '#data?by=model&msort=newest', shows: 'The Model tab sorted by Newest run', old: false },
  {
    name: 'sort-list-open', hash: '#data?by=model', shows: 'The Model tab\'s "Sort by" list open, by pointer: Name ticked, then Most runs, Most points, Newest run', window: true, old: false,
    act: async (page) => {
      await page.locator('main [data-data-sort="model"] [role="combobox"]').click()
      await page.getByRole('listbox', { name: 'Sort by', exact: true }).waitFor({ state: 'visible' })
      await page.waitForTimeout(400)
    },
  },
  { name: 'run-heads', hash: '#data?by=run', shows: 'The Run tab at the default order: every sortable head with its two-way mark, none marked', window: true, old: false, act: toHeads },
  { name: 'run-points-desc', hash: '#data?by=run&rsort=-points', shows: 'The table sorted by Points, largest first (one press): the Points head in the text colour with a down arrow', window: true, old: false, act: toHeads },
  { name: 'run-points-asc', hash: '#data?by=run&rsort=points', shows: 'The table sorted by Points, smallest first (two presses): the up arrow', window: true, old: false, act: toHeads },
  { name: 'run-model-asc', hash: '#data?by=run&rsort=model', shows: 'The table sorted by Model, A to Z (one press): the up arrow after the words', window: true, old: false, act: toHeads },
  { name: 'run-measured-desc', hash: '#data?by=run&rsort=-measured', shows: 'The table sorted by Measured, newest first (one press)', window: true, old: false, act: toHeads },
  {
    name: 'run-head-focus', hash: '#data?by=run', shows: 'Failed\'s head pressed by keyboard (focused, Enter): the table sorted by Failed, largest first; focus and its ring stay on the head', window: true, old: false,
    act: async (page) => {
      await toHeads(page)
      await page.locator('main [data-sort-column="failed"]').focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => location.hash.includes('rsort=-failed'), null, { timeout: 5000 })
      await page.waitForTimeout(300)
    },
  },
  { name: 'unknown-value', hash: '#data?kind=nope', shows: 'An unknown Kind: it reads as All (D110) and the page is the default\'s; the old page showed All over no rows (its picture is the old page at this address)' },
  {
    name: 'select-open', hash: '#data', shows: 'The Hardware list open, by pointer: All ticked, the shared names in family order', window: true, old: false,
    act: async (page) => {
      await page.getByRole('combobox', { name: 'Hardware', exact: true }).click()
      await page.getByRole('listbox', { name: 'Hardware', exact: true }).waitFor({ state: 'visible' })
      await page.waitForTimeout(400)
    },
  },
  {
    name: 'search-draft', hash: '#data', shows: 'The search field focused with "qwen3" typed and not applied: the totals still every run\'s; the browser\'s clear ×', window: true, old: false,
    act: async (page) => {
      await page.locator('main [data-control="q"]').click()
      await page.keyboard.type('qwen3')
      await page.waitForTimeout(300)
    },
  },
  {
    name: 'busy-tile', hash: '#data?by=model', shows: 'bge-m3\'s tile pressed by keyboard while its run files are held: its line reads "Preparing…", the focus ring on it', window: true, old: false,
    route: async (page) => {
      await page.route('**/data/runs/*.json', (route) => (BGE(route.request().url()) ? new Promise(() => {}) : route.continue()))
    },
    act: async (page) => {
      await tileOf(page).scrollIntoViewIfNeeded()
      await tileOf(page).focus()
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => document.querySelector('main [data-data-tab-panel="model"] [data-tile="bge-m3"]')?.getAttribute('aria-busy') === 'true', null, { timeout: 10000 })
      await page.evaluate(() => document.querySelector('main [data-data-tab-panel="model"] [data-tile="bge-m3"]')?.scrollIntoView({ block: 'center' }))
      await page.waitForTimeout(300)
    },
  },
  {
    name: 'failed-toast', hash: '#data?by=model', shows: 'bge-m3\'s tile clicked with one of its run files refused (HTTP 503): the kit\'s error toast naming the run; nothing saved', window: true, old: false,
    route: async (page) => {
      await page.route('**/data/runs/*.json', (route) => (BGE(route.request().url()) ? route.fulfill({ status: 503, body: 'down' }) : route.continue()))
    },
    act: async (page) => {
      await tileOf(page).scrollIntoViewIfNeeded()
      await tileOf(page).click()
      await page.waitForFunction(() => document.querySelectorAll('[data-slot="toast"]').length > 0, null, { timeout: 10000 })
      await page.evaluate(() => document.querySelector('main [data-data-tab-panel="model"] [data-tile="bge-m3"]')?.scrollIntoView({ block: 'center' }))
      await page.waitForTimeout(500)
    },
  },
  {
    name: 'loading', hash: '#data', shows: 'The index held back: the head and the shared loading box, no controls', old: false, ready: 'head',
    route: async (page) => {
      await page.route('**/data/index.json', () => new Promise(() => {}))
    },
  },
  {
    name: 'failed', hash: '#data', shows: 'The index refused (HTTP 503): the head and the shared failure alert with the old words, no controls', old: false, ready: 'head',
    route: async (page) => {
      await page.route('**/data/index.json', (route) => route.fulfill({ status: 503, body: 'down' }))
    },
  },
]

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
  const oldBase = arg('--old')
  const crops = arg('--crops')
  const only = arg('--only')?.split(',')
  // A name --only gives must be a state, so a typo does not make no pictures.
  const unknown = (only ?? []).filter((n) => !STATES.some((s) => s.name === n))
  if (unknown.length) throw new Error(`--only takes ${STATES.map((s) => s.name).join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {{ state: State, files: string[] }[]} */
  const made = []
  for (const state of STATES.filter((s) => !only || only.includes(s.name))) {
    const files = []
    for (const width of [1440, 375]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 1000 : 800 }, acceptDownloads: true })
      const page = await context.newPage()
      if (state.route) await state.route(page)
      await page.goto(app.base + state.hash)
      if (state.ready === 'head') {
        await page.waitForSelector('main h1', { timeout: 20000 })
        await page.waitForTimeout(1200)
      } else {
        await page.waitForSelector('main [data-total]', { timeout: 20000 })
        await page.waitForTimeout(400)
      }
      await page.evaluate(() => document.fonts.ready)
      await page.mouse.move(width - 2, 2)
      if (state.act) await state.act(page)
      if (!state.window) await page.evaluate(() => scrollTo(0, 0))
      await page.waitForTimeout(450)
      // Chrome repeats the top of a page in a full-page capture taller than its limit (16,384 px; the default at 375 is
      // about 21,000): such a page is taken in parts of at most PART px, each cut from the full page.
      // The page's whole height (F25): at 60rem and wider the bar plus the main area's length, else the document's.
      const tall = state.window ? 0 : await wholeHeight(page)
      // Taller than a picture can hold: only below 60rem, where the document scrolls, so parts are cut from the page.
      if (tall > PART && !(await page.evaluate(() => !!document.querySelector('[data-region="main"]') && matchMedia('(width >= 60rem)').matches))) {
        for (let i = 0, top = 0; top < tall; i++, top += PART) {
          const file = `${state.name}-${width}-${i + 1}.png`
          await page.screenshot({ path: join(out, file), fullPage: true, clip: { x: 0, y: top, width, height: Math.min(PART, tall - top) } })
          files.push(file)
        }
      } else {
        const file = `${state.name}-${width}.png`
        if (state.window) await page.screenshot({ path: join(out, file) })
        else await fullShot(page, { path: join(out, file) })
        files.push(file)
      }
      await context.close()
    }
    if (oldBase && state.old !== false) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
      await openDataOld(page, oldBase, state.hash)
      await page.waitForTimeout(600)
      const file = `old-${state.name}-1440.png`
      await page.screenshot({ path: join(out, file), fullPage: true })
      files.push(file)
      await page.close()
    }
    made.push({ state, files })
    console.log(`  ${files.join(', ')}`)
  }
  // The 2× crops and measurement sheets of `npm run measure`, one folder per job.
  /** @type {{ job: string, files: string[] }[]} */
  const cropJobs = []
  if (crops && existsSync(crops)) {
    for (const job of readdirSync(crops, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
      cpSync(join(crops, job), join(out, 'crops', job), { recursive: true })
      cropJobs.push({ job, files: readdirSync(join(crops, job)).sort() })
    }
  }
  if (!only) writeFileSync(join(out, 'INDEX.md'), indexText(made, cropJobs, !!oldBase))
  console.log(`${made.reduce((n, m) => n + m.files.length, 0)} pictures and ${cropJobs.length} crop folders in ${out}`)
  return 0
})

/**
 * The folder's index: every state with its address, what it shows and its files; the crops; what is not pictured.
 * @param {{ state: State, files: string[] }[]} made @param {{ job: string, files: string[] }[]} cropJobs @param {boolean} old
 */
function indexText(made, cropJobs, old) {
  const lines = [
    '# Data, slice 7 and feedback round 1 task 10 (tabs): pictures for the design review',
    '',
    'Made by `npm run shots -- --only s7` (scripts/data-shots.mjs) from the assembled site (`.local/site-new`) and the old viewer\'s reference site (`.local/site-old`), headless Chrome, scale 1. Each state is the whole page at 1440 and at 375 px wide, or the window only where the state is a moment (a list open, a draft typed, a tile busy, a toast). `old-<state>-1440.png` is the old page at the same address, the whole page at 1440: the reference. There is no prototype or Figma frame for this page. The 2× crops and measurement sheets are under `crops/`, from `npm run measure`.',
    '',
    '## States',
    '',
    '| State | Address | What it shows | Pictures |',
    '|---|---|---|---|',
    ...made.map((m) => `| ${m.state.name} | \`${m.state.hash}\` | ${m.state.shows.replace(/\|/g, '\\|')} | ${m.files.map((f) => `\`${f}\``).join(', ')} |`),
    '',
    old
      ? 'The old page is pictured for every state that a fresh load of its address shows: not the open list (the old one is the browser\'s own), the typed draft, the busy tile and the toast (the old page had neither), loading or the failure.'
      : 'The old page was not given (`--old`), so it is not pictured.',
    '',
    '## Crops (2×) and measurements',
    '',
    ...(cropJobs.length
      ? cropJobs.flatMap((c) => [`- \`crops/${c.job}/\`: ${c.files.filter((f) => f.endsWith('.png')).map((f) => `\`${f}\``).join(', ')}${c.files.includes('measurements.md') ? '; `measurements.md`' : ''}`])
      : ['None: `npm run measure -- --job s7-final/<name> --page \'#data\' --ready \'main [data-total]\' --regions filters,totals,tiles,runs --width 1440,375` writes them; `--crops` names where.']),
    '',
    '## Not pictured',
    '',
    '- Hover: nothing on this page needs it. The tiles\' and links\' hover washes are not pictured.',
    '- Motion: the kit\'s colour fades, the list\'s and the toast\'s entrances; not pictured.',
    '- Focus: only the search field (search-draft), the busy tile (busy-tile) and a tab (tab-focus). Every stop\'s ring is checked by computed style in `data-checks.mjs` (keyboard, names, order, tabs).',
    '- Hover on a tab (the kit\'s muted underline): not pictured.',
    '- The `progress` pointer over a busy tile: a screenshot holds no pointer.',
    '',
  ]
  return lines.join('\n')
}
