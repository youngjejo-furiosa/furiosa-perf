/// <reference lib="dom" />
// Releases' pictures for the design review (slice 6 §6; plan releases-7-11 §7, task 10): every state of the page at
// 1440 and at 375 px, the old page at 1440 for the same address as the reference (for an arrows state, the old page
// by Total at the address without `view`, as parity holds it), into one folder with an INDEX.md. Run by
// `npm run shots -- --only s6` (scripts/shots.mjs) against the assembled sites, the six set's on its own; on its own,
// against the Vite dev server on 5181 (harness.mjs explorerApp) for the main set. Pictures only: it checks nothing.
// The 2× crops and measurement sheets come from `npm run measure` (scripts/measure.mjs, Releases' regions), copied in
// under crops/ and listed in the index.
//
// Each state is <state>-1440.png and <state>-375.png: the whole page on the tall window (harness.mjs fullShot), or the
// window only where the state is a moment (the note open, loading). The old page is old-<state>-1440.png.
//
//   node scripts/releases-shots.mjs --out <dir> [--base <url>] [--old <url>] [--six <url> --six-old <url> | --six-sites]
//                                   [--crops <dir>] [--only default,arrows]
// --six-sites serves the six set's assembled sites itself (`npm run site:six` and `site:six-old` first): the new one on
// 5182, the old one on 5181 (the dev server's port; `npm run shots` starts no dev server).
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, run, serve } from './harness.mjs'
import { oldSite, openReleasesOld, releasesOldPage } from './releases-old.mjs'
import { NEW_READY } from './releases-page.mjs'
import { newSite } from './releases-parity.mjs'

/** @typedef {import('playwright-core').Page} Page */
/**
 * A state: its name, the set it is on, the address, what it shows, a route set before the page opens, what to do once
 * drawn, whether only the window is pictured, and the old page's address (none: it cannot show it).
 * @typedef {{ name: string, set?: 'six', hash: string, shows: string, route?: (page: Page) => Promise<void>, act?: (page: Page) => Promise<void>, window?: boolean, old?: string | false, ready?: 'head' }} State
 */

const RUN_FILE = (/** @type {URL} */ url) => /\/data\/runs\//.test(url.pathname)
/** The method note opened by a click (it stays: F13), the window pictured with it. @param {Page} page */
const openNote = async (page) => {
  await page.locator('[data-method-note]').first().click()
  await page.waitForTimeout(500)
}
const arrows = (/** @type {string} */ hash) => hash.replace(/[?&]view=arrows/, '').replace(/[?&]sort=[^&]*/, '').replace(/^#releases&/, '#releases?')

/** @type {State[]} */
const STATES = [
  { name: 'default', hash: '#releases', shows: 'The default: TPS per kW, Featured, the table by Total, the counts row first' },
  { name: 'show-all', hash: '#releases?show=all', shows: 'Models: All, Show: All models: every ranked row' },
  { name: 'sort-latest', hash: '#releases?sort=latest&show=all', shows: 'Sort by Latest release, every row: rows ordered by the newest step, rows with none last' },
  { name: 'slo-1', hash: '#releases?slo=1', shows: 'SLO 1 tok/s per user' },
  { name: 'step-top10', hash: '#releases?show=10', shows: 'Top 10: the step button under the table' },
  { name: 'server-power', hash: '#releases?kw_rngd=5', shows: 'Server power changed: RNGD 5 kW' },
  { name: 'arrows', hash: '#releases?view=arrows', shows: 'The arrows, Featured', old: '#releases' },
  { name: 'arrows-show-all', hash: '#releases?show=all&view=arrows', shows: 'The arrows, every row', old: '#releases?show=all' },
  { name: 'arrows-sort-latest', hash: '#releases?sort=latest&show=all&view=arrows', shows: 'The arrows asked with Sort by Latest release: Sort by disabled and the order by Total', old: '#releases?show=all' },
  { name: 'arrows-slo-1', hash: '#releases?slo=1&show=all&view=arrows', shows: 'The arrows at SLO 1', old: '#releases?slo=1&show=all' },
  { name: 'perbatch', hash: '#releases?metric=tps', shows: 'A per-batch metric (Output TPS): the tiles and the first tile charted, two series' },
  { name: 'perbatch-five', hash: '#releases?metric=tpot&show=all&pick=s3-releases%7C4', shows: 'Five series, a lower-is-better metric (TPOT)' },
  { name: 'perbatch-lower', hash: '#releases?metric=tpot', shows: 'A lower-is-better per-batch metric: "Lower is better." in the caption' },
  { name: 'perbatch-one-point', hash: '#releases?metric=tps&show=all&pick=s3-releases-one-point%7C4', shows: 'A multiple on one batch only' },
  { name: 'empty-none-ranked', hash: '#releases?dev=2', shows: 'The empty line: "No RNGD model was measured on two or more releases for this selection."' },
  { name: 'empty-featured', hash: '#releases?task=image-text', shows: 'Featured hides every ranked row: "No featured model was measured on two or more releases for this selection."' },
  { name: 'note-table', hash: '#releases?show=10', shows: 'The method note open on the table (a click pins it)', window: true, act: openNote, old: false },
  { name: 'note-arrows', hash: '#releases?show=10&view=arrows', shows: 'The method note open on the arrows', window: true, act: openNote, old: false },
  { name: 'note-perbatch', hash: '#releases?metric=tps', shows: 'The method note open on a per-batch metric', window: true, act: openNote, old: false },
  {
    name: 'loading', hash: '#releases', shows: 'Run files loading: the column, the bar and head, the spinner, no result', window: true, old: false, ready: 'head',
    route: async (page) => {
      await page.route(RUN_FILE, () => new Promise(() => {}))
    },
  },
  {
    name: 'failed-file', hash: '#releases', shows: 'A run file refused (HTTP 503): the failure line in the panel; the column works', old: false, ready: 'head',
    route: async (page) => {
      let first = true
      await page.route(RUN_FILE, (r) => {
        if (first) {
          first = false
          return r.fulfill({ status: 503, body: '' })
        }
        return r.continue()
      })
    },
  },
  { name: 'six-default', set: 'six', hash: '#releases?show=all', shows: 'Six releases, every row: the table at its widest (D139)' },
  { name: 'six-arrows', set: 'six', hash: '#releases?show=all&view=arrows', shows: 'Six releases as arrows', old: '#releases?show=all' },
  { name: 'six-perbatch-six', set: 'six', hash: '#releases?metric=tps&pick=s6-six%7C8', shows: 'A per-batch metric with six series' },
  { name: 'six-one-batch', set: 'six', hash: '#releases?metric=tps&show=all&pick=s6-one-batch%7C8', shows: 'A model with one batch: a chart of one batch, no legend' },
  { name: 'six-two-tiles', set: 'six', hash: '#releases?metric=tps&show=all&pick=s6-two-counts%7C8', shows: 'Two tiles of one model (RNGD ×4 and ×8), the ×8 picked' },
  { name: 'six-pick-nope', set: 'six', hash: '#releases?metric=tps&pick=nope', shows: '`pick=nope`: the first tile picked' },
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
  const sixSites = args.includes('--six-sites')
  if (sixSites) args.splice(args.indexOf('--six-sites'), 1)
  const sixBase = sixSites ? await serve(newSite('six'), 5182) : arg('--six')
  const sixOld = sixSites ? await serve(oldSite('six'), 5181) : arg('--six-old')
  const crops = arg('--crops')
  const only = arg('--only')?.split(',')
  const unknown = (only ?? []).filter((n) => !STATES.some((s) => s.name === n))
  if (unknown.length) throw new Error(`--only takes ${STATES.map((s) => s.name).join(', ')}; got ${unknown.join(', ')}`)
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {{ state: State, files: string[] }[]} */
  const made = []
  /** @type {string[]} */
  const skipped = []
  for (const state of STATES.filter((s) => !only || only.includes(s.name))) {
    const base = state.set === 'six' ? sixBase : app.base
    if (!base) {
      skipped.push(`${state.name} (no --six)`)
      continue
    }
    const files = []
    for (const width of [1440, 375]) {
      const context = await browser.newContext({ viewport: { width, height: width === 1440 ? 1000 : 800 } })
      const page = await context.newPage()
      if (state.route) await state.route(page)
      await page.goto(base + state.hash)
      if (state.ready === 'head') {
        await page.waitForSelector('main h1', { timeout: 20000 })
        await page.waitForTimeout(1500)
      } else {
        await page.waitForFunction(NEW_READY, null, { timeout: 20000 })
        await page.waitForTimeout(400)
      }
      await page.evaluate(() => document.fonts.ready)
      await page.mouse.move(width - 2, 2)
      if (state.act) await state.act(page)
      await page.waitForTimeout(450)
      const file = `${state.name}-${width}.png`
      if (state.window) await page.screenshot({ path: join(out, file) })
      else await fullShot(page, { path: join(out, file) })
      files.push(file)
      await context.close()
    }
    const old = state.set === 'six' ? sixOld : oldBase
    if (old && state.old !== false) {
      const page = await releasesOldPage(browser)
      await page.setViewportSize({ width: 1440, height: 1000 })
      await openReleasesOld(page, old, state.old ?? arrows(state.hash))
      await page.waitForTimeout(600)
      const file = `old-${state.name}-1440.png`
      await page.screenshot({ path: join(out, file), fullPage: true })
      files.push(file)
      await page.close()
    }
    made.push({ state, files })
    console.log(`  ${files.join(', ')}`)
  }
  /** @type {{ job: string, files: string[] }[]} */
  const cropJobs = []
  if (crops && existsSync(crops)) {
    for (const job of readdirSync(crops, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
      cpSync(join(crops, job), join(out, 'crops', job), { recursive: true })
      cropJobs.push({ job, files: readdirSync(join(crops, job)).sort() })
    }
  }
  if (!only) writeFileSync(join(out, 'INDEX.md'), indexText(made, cropJobs, !!oldBase, skipped))
  console.log(`${made.reduce((n, m) => n + m.files.length, 0)} pictures and ${cropJobs.length} crop folders in ${out}${skipped.length ? `; not made: ${skipped.join(', ')}` : ''}`)
  return 0
})

/**
 * The folder's index: every state with its address, what it shows and its files; the crops; what is not pictured.
 * @param {{ state: State, files: string[] }[]} made @param {{ job: string, files: string[] }[]} cropJobs @param {boolean} old @param {string[]} skipped
 */
function indexText(made, cropJobs, old, skipped) {
  return [
    '# Releases, slice 6 (tasks 7 to 10): pictures for the design review',
    '',
    'Made by `npm run shots -- --only s6` (scripts/releases-shots.mjs) from the assembled sites (`.local/site-new`, and `.local/site-six-new` for the six set) and the old viewer\'s reference sites, headless Chrome, scale 1. Each state is the whole page at 1440 and at 375 px wide on the tall window, or the window only where the state is a moment (the note open, loading). `old-<state>-1440.png` is the old page at the same address (for an arrows state, at the address without `view` and `sort`, by Total), the whole page at 1440: the reference. The 2× crops and measurement sheets are under `crops/`, from `npm run measure`.',
    '',
    '## States',
    '',
    '| State | Set | Address | What it shows | Pictures |',
    '|---|---|---|---|---|',
    ...made.map((m) => `| ${m.state.name} | ${m.state.set ?? 'main'} | \`${m.state.hash}\` | ${m.state.shows.replace(/\|/g, '\\|')} | ${m.files.map((f) => `\`${f}\``).join(', ')} |`),
    '',
    old ? 'The old page is pictured for every state a fresh load of its address shows: not the note open, loading or the failed file.' : 'The old page was not given (`--old`), so it is not pictured.',
    ...(skipped.length ? ['', `Not made: ${skipped.join(', ')}.`] : []),
    '',
    '## Crops (2×) and measurements',
    '',
    ...(cropJobs.length
      ? cropJobs.map((c) => `- \`crops/${c.job}/\`: ${c.files.filter((f) => f.endsWith('.png')).map((f) => `\`${f}\``).join(', ')}${c.files.includes('measurements.md') ? '; `measurements.md`' : ''}`)
      : ['None given (`--crops`).']),
    '',
    '## Not pictured',
    '',
    '- The table in the other theme: the portal has one theme (dark); there is no other to picture.',
    '- "No RNGD results.": no reference address shows it (it needs an index with no RNGD generation run); its words are held by the unit tests (`state.test.ts`, `grid.test.ts`).',
    '- Hover on a tile or a step, and the chart read-out: not pictured; their states are checked by `releases-checks.mjs`.',
    '',
  ].join('\n')
}
