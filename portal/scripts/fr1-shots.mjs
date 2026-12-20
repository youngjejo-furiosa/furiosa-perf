/// <reference lib="dom" />
// Pictures for designer feedback round 1 (the round's plan, section 7): each state the round changes, at 1440x1000 as
// a true first screen and as a tall-window picture (F25: harness.mjs tallWindow, the window as tall as the longer
// region plus the bar, or the document before the app layout), and at 375 px. Task 1 takes them on the build before
// the round ("before"); task 12 takes them again ("after") and pairs the two in INDEX.md.
//
// The app layout's own states add the column at its end and the main area at its end, and first screens at 1440x800
// and 1280x720.
//
//   node scripts/fr1-shots.mjs [--out <dir>] [--base <url>] [--only <name part>]
//       <dir> defaults to .local/shots/fr1/before; the site is .local/site-new on 5187 unless --base names one.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { launch, openNote, PORTAL, regionsInPage, run, serve, SITE_NEW, tallWindow } from './harness.mjs'

const PORT = 5187
const RUN = 'RNGD_4_furiosa-llm_2026.4.0--baseline--embedding--bge-m3--202611030300'

/** @typedef {import('playwright-core').Page} Page */
/**
 * @typedef {{ name: string, change: string, hash: string, what: string, before?: (page: Page) => Promise<void>,
 *   layout?: boolean, sizes?: ('first' | 'tall' | 'narrow')[], keep?: boolean }} Shot
 * keep: what `before` opened is closed by a scroll that moves it (the method note, F13), so at 375 the picture is the
 * window where `before` left it, not the whole page from the top.
 */

/** Opens a fold in the column if it is closed. @param {string} name */
const openFold = (name) => async (/** @type {Page} */ page) => {
  const b = page.locator('.side-page-column, [data-region="column"]').first().getByRole('button', { name, exact: true })
  if ((await b.count()) && (await b.first().getAttribute('aria-expanded')) === 'false') {
    await b.first().click()
    await page.waitForTimeout(600)
  }
}
/** Opens "How this is calculated" where it is a fold or a button. From task 5 it is a floating panel (F13), opened by a
 *  press (pinned) or by the pointer resting on it (hover): harness.mjs openNote. @param {'press' | 'hover'} how */
const noteBy = (how) => async (/** @type {Page} */ page) => {
  if (await page.locator('[data-method-note]').count()) return openNote(page, how)
  const b = page.getByRole('button', { name: /How this is calculated/ }).first()
  if ((await b.count()) && (await b.getAttribute('aria-expanded')) === 'false') {
    await b.click()
    await page.waitForTimeout(500)
  }
}
const pressNote = noteBy('press')

/** @type {Shot[]} */
const SHOTS = [
  // The app layout (F1-F6).
  ...['explorer', 'summary', 'releases', 'data'].map((route) => ({ name: `layout-${route}`, change: 'The app layout (F1-F6)', hash: route, what: `#${route}, as it opens`, layout: true })),
  { name: 'layout-run', change: 'The app layout (F1-F6)', hash: `run?id=${encodeURIComponent(RUN)}`, what: 'a run page', layout: true },
  // Always open (F11).
  // openFold does nothing once nothing folds (F11, task 3 on): the "after" set shows the cards as they always are.
  { name: 'open-explorer-column', change: 'Always open (F11)', hash: 'explorer', what: "Explorer's column whole, Power and cost opened", before: openFold('Power and cost') },
  { name: 'open-summary-power', change: 'Always open (F11)', hash: 'summary', what: 'RNGD vs GPU with Server power opened', before: openFold('Server power') },
  { name: 'open-releases-power', change: 'Always open (F11)', hash: 'releases', what: 'Releases with Server power opened', before: openFold('Server power') },
  { name: 'open-summary-changed', change: 'Always open (F11)', hash: 'summary?kw_rngd=4', what: 'RNGD vs GPU with a changed server power figure (kw_rngd=4)' },
  // The note (F13, F14).
  { name: 'note-summary-closed', change: 'The note (F13, F14)', hash: 'summary', what: 'RNGD vs GPU ranked, the note closed' },
  { name: 'note-summary-open', change: 'The note (F13, F14)', hash: 'summary', what: 'RNGD vs GPU ranked, the note open', before: pressNote, keep: true },
  { name: 'note-summary-batch-open', change: 'The note (F13, F14)', hash: 'summary?metric=tps&pick=Qwen3.6-27B-FP8', what: 'RNGD vs GPU per batch, the note open', before: pressNote, keep: true },
  { name: 'note-explorer', change: 'The note (F13, F14)', hash: 'explorer', what: "Explorer's chart head: no note before the round; from task 6 the note, closed, under line 1" },
  { name: 'note-explorer-open', change: 'The note (F13, F14)', hash: 'explorer', what: "Explorer's note open (pressed): the old page's folded description", before: pressNote, keep: true },
  { name: 'note-explorer-hover', change: 'The note (F13, F14)', hash: 'explorer', what: "Explorer's note open by the pointer resting on it", before: noteBy('hover'), keep: true },
  { name: 'note-explorer-rack-open', change: 'The note (F13, F14)', hash: 'explorer?rackview=show&y=out&scale=8card', what: "Explorer's longest note open: Output TPS per 8-card server with the rack chart", before: pressNote, keep: true },
  { name: 'note-releases-open', change: 'The note (F13, F14)', hash: 'releases', what: 'Releases, the note open', before: pressNote, keep: true },
  { name: 'note-summary-hover', change: 'The note (F13, F14)', hash: 'summary', what: 'RNGD vs GPU ranked, the note open by the pointer resting on it', before: noteBy('hover'), keep: true },
  { name: 'note-releases-closed', change: 'The note (F13, F14)', hash: 'releases', what: 'Releases, the note closed' },
  { name: 'note-releases-hover', change: 'The note (F13, F14)', hash: 'releases', what: 'Releases, the note open by the pointer resting on it', before: noteBy('hover'), keep: true },
  // "More" (F15).
  { name: 'more-tps-kw', change: '"More" (F15)', hash: 'explorer?y=tps_kw', what: 'Explorer on TPS per kW: the chart bar' },
  {
    name: 'more-output-open',
    change: '"More" (F15)',
    hash: 'explorer?y=out',
    what: 'Explorer on Output TPS, "More" open',
    before: async (page) => {
      await page.getByRole('button', { name: /^More/ }).first().click()
      await page.waitForTimeout(400)
    },
  },
  // Batches (F16).
  { name: 'batches-none', change: 'Batches (F16)', hash: 'explorer', what: 'Batches, no row selected' },
  { name: 'batches-selected', change: 'Batches (F16)', hash: 'explorer?b=32', what: 'Batches, a row selected' },
  {
    name: 'batches-copied',
    change: 'Batches (F16)',
    hash: 'explorer?b=32',
    what: 'Batches, "Copied" after "Copy all metrics"',
    before: async (page) => {
      await page.getByRole('button', { name: /Copy all metrics/ }).first().click()
      await page.waitForTimeout(250)
    },
  },
  // Featured and All (F17, F18).
  { name: 'featured', change: 'Featured and All (F17, F18)', hash: 'summary', what: 'Featured, the default' },
  { name: 'featured-all', change: 'Featured and All (F17, F18)', hash: 'summary?show=all', what: 'All models' },
  { name: 'featured-top10', change: 'Featured and All (F17, F18)', hash: 'summary?show=10', what: 'Top 10 with its step button' },
  { name: 'featured-hides-all', change: 'Featured and All (F17, F18)', hash: 'summary?gpu=hw%3AMI300X&metric=tps', what: 'Featured, none ranked (MI300X, TPS)' },
  { name: 'featured-none-list', change: 'Featured and All (F17, F18)', hash: 'summary?task=embedding', what: 'a task with no featured list (Embedding)' },
  // Model names (F19).
  { name: 'names-rows', change: 'Model names (F19)', hash: 'summary?show=all', what: 'ranked rows' },
  { name: 'names-tiles', change: 'Model names (F19)', hash: 'summary?metric=tps&pick=Qwen3.6-27B-FP8', what: 'tiles (per batch)' },
  // Data (F20-F22). From task 12 each tab is opened by its address (`by`, F21; task 10), not by scrolling to a panel:
  // the before set (task 1, one long page) scrolled to the model tiles and to the table, which are now tabs. The names
  // stay, so before and after pair; the new states (a Sort by list open, the table sorted by Points, no rows on each
  // tab) have no before.
  { name: 'data-platform', change: 'Data (F20-F22)', hash: 'data', what: 'Data: the Platform tab (the default)' },
  { name: 'data-model', change: 'Data (F20-F22)', hash: 'data?by=model', what: 'Data: the Model tab (before the round: the model tiles, scrolled to)' },
  { name: 'data-runs', change: 'Data (F20-F22)', hash: 'data?by=run', what: 'Data: the Run tab (before the round: the runs table, scrolled to)' },
  {
    name: 'data-sort-open',
    change: 'Data (F20-F22)',
    hash: 'data',
    what: 'Data: the Platform tab, its Sort by list open',
    keep: true,
    before: async (page) => {
      await page.getByRole('combobox', { name: 'Sort by' }).first().click()
      await page.waitForTimeout(400)
    },
  },
  { name: 'data-runs-points', change: 'Data (F20-F22)', hash: 'data?by=run&rsort=-points', what: 'Data: the Run tab sorted by Points, largest first' },
  { name: 'data-empty', change: 'Data (F20-F22)', hash: 'data?q=zzzz-no-run', what: 'Data with no rows: the Platform tab' },
  { name: 'data-empty-model', change: 'Data (F20-F22)', hash: 'data?q=zzzz-no-run&by=model', what: 'Data with no rows: the Model tab' },
  { name: 'data-empty-run', change: 'Data (F20-F22)', hash: 'data?q=zzzz-no-run&by=run', what: 'Data with no rows: the Run tab' },
]

await run(async () => {
  const args = process.argv.slice(2)
  const take = (/** @type {string} */ flag) => {
    const at = args.indexOf(flag)
    return at >= 0 ? args.splice(at, 2)[1] : undefined
  }
  const out = take('--out') ?? join(PORTAL, '.local', 'shots', 'fr1', 'before')
  const only = take('--only')
  let base = take('--base') ?? (await serve(SITE_NEW, PORT))
  if (!base.endsWith('/')) base += '/'
  mkdirSync(out, { recursive: true })
  const browser = await launch()
  /** @type {string[]} */
  const index = [`# Feedback round 1 pictures (${out.endsWith('before') ? 'before' : 'after'})`, '', 'Each state at 1440x1000 (first screen, then the tall window) and at 375 px (the whole page).', '']
  let lastChange = ''
  const init = `window.__regions = ${regionsInPage.toString()};`

  /** @param {string} hash @param {number} w @param {number} h */
  const open = async (hash, w, h) => {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/$/, '') })
    await context.addInitScript(init)
    const page = await context.newPage()
    await page.goto(`${base}#${hash}`)
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(600)
    // No pointer resting on the page, no caret blinking.
    await page.mouse.move(0, 0)
    return page
  }
  /** @param {Page} page @param {string} file @param {boolean} [full] */
  const take1 = async (page, file, full = false) => {
    await page.screenshot({ path: join(out, file), fullPage: full, animations: 'disabled', caret: 'hide' })
    return file
  }
  /** @param {Page} page @param {'column' | 'main'} where */
  const toEnd = async (page, where) => {
    const p = await page.evaluate((where) => {
      const r = /** @type {any} */ (window).__regions()
      const box = where === 'column' ? r.columnBox : r.mainIsDocument ? null : r.main
      if (box) {
        const b = box.getBoundingClientRect()
        return { x: b.left + Math.min(150, b.width / 2), y: Math.max(b.top, 80) + 200 }
      }
      const c = r.columnBox ? r.columnBox.getBoundingClientRect() : null
      return { x: c ? c.right + 300 : innerWidth / 2, y: innerHeight / 2 }
    }, where)
    await page.mouse.move(p.x, p.y)
    for (let i = 0; i < 80; i++) await page.mouse.wheel(0, 300)
    await page.waitForTimeout(400)
    await page.mouse.move(0, 0)
  }

  for (const s of SHOTS) {
    if (only && !s.name.includes(only)) continue
    if (s.change !== lastChange) index.push('', `## ${s.change}`, '')
    lastChange = s.change
    /** @type {string[]} */
    const files = []
    // 1440x1000, the true first screen, then the tall window.
    let page = await open(s.hash, 1440, 1000)
    if (s.before) await s.before(page)
    files.push(await take1(page, `${s.name}-1440-first.png`))
    const tall = await tallWindow(page)
    files.push(await take1(page, `${s.name}-1440-tall.png`))
    await page.context().close()
    if (s.layout) {
      page = await open(s.hash, 1440, 1000)
      if (await page.evaluate(() => !!(/** @type {any} */ (window).__regions().columnBox))) {
        await toEnd(page, 'column')
        files.push(await take1(page, `${s.name}-1440-column-end.png`))
      }
      await toEnd(page, 'main')
      files.push(await take1(page, `${s.name}-1440-main-end.png`))
      await page.context().close()
      for (const [w, h] of [[1440, 800], [1280, 720]]) {
        page = await open(s.hash, w, h)
        files.push(await take1(page, `${s.name}-${w}x${h}-first.png`))
        await page.context().close()
      }
    }
    // 375: the whole page (one scroller below 60rem).
    page = await open(s.hash, 375, 800)
    if (s.before && s.keep) {
      await s.before(page)
      files.push(await take1(page, `${s.name}-375.png`))
    } else if (s.before) {
      await s.before(page)
      // A click scrolls its control into view; a whole-page picture taken from there draws the sticky bar part way down
      // the page (seen in task 1), so back to the top first.
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(300)
      files.push(await take1(page, `${s.name}-375.png`, true))
    } else files.push(await take1(page, `${s.name}-375.png`, true))
    await page.context().close()
    index.push(`- **${s.what}** (\`#${s.hash}\`; tall window ${tall.height} px${tall.held ? '' : ', not settled'}): ${files.map((f) => `\`${f}\``).join(', ')}`)
    console.log(`${s.name}: ${files.length} pictures`)
  }
  writeFileSync(join(out, 'INDEX.md'), `${index.join('\n')}\n`)
  console.log(`\n${out}/INDEX.md`)
  return 0
})
