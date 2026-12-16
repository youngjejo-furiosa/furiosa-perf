/// <reference lib="dom" />
// Slice 4's pictures for the design review (plan task 12; builder brief "Design review"): every state of this slice's
// UI at 1440 and at 375 px, into one folder. Run by `npm run shots` (scripts/shots.mjs) against the assembled site; on
// its own, against the Vite dev server on 5181 (harness.mjs explorerApp). Pictures only: it checks nothing.
//
// Each state is named <state>-1440.png and <state>-375.png. At 1440 a state of the column is the column alone, at 2x;
// every other state is the whole page (or the window, for a menu or a toast). At 375 every state is the whole page.
//
//   chart options   closed; open with every row applying (Image + text, Y as Output TPS); open with disabled rows
//                   (Text, TPS per kW: Scale and the text-only run greyed with their reasons)
//   rack chart      the default pair; a bound ("≥"); both figures bounds; a bar of no users
//   formula panel   valid (every parameter); broken; a parameter empty
//   Image + text    the text-only lines on (the default) and off (overlay=off)
//   Export menu     open with every item enabled; open with the picture items disabled (nothing drawn); open while
//                   the run files load
//   toasts          "Link copied"; "Could not copy the link"; "Could not make the picture"
//   extra (1440)    the rest of plan section 6's list: a log axis; Output TPS per 8-card server at unequal counts; the
//                   rack chart over five releases and with nothing to draw; Image + text at the same text length; the
//                   larger image with its nearest-shape sentence; and, with --old <url>, the old Explorer on the same
//                   Image + text address
//
//   node scripts/explorer-s4-shots.mjs --out <dir> [--base <url>] [--old <url>] [--only rack,formula]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readLinks } from './explorer-old.mjs'
import { explorerApp, fullShot, launch, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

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
  const only = arg('--only')
  const oldBase = arg('--old')
  const parts = only ? only.split(',') : ['options', 'rack', 'formula', 'image', 'menu', 'toast', 'extra']
  const app = await explorerApp(args)
  const browser = await launch()
  const LINK = Object.fromEntries(readLinks(undefined, { slice: 4 }).map((x) => [x.name, x.new]))
  const byName = (/** @type {string} */ part) => {
    const hit = Object.entries(LINK).find(([n]) => n.includes(part))
    if (!hit) throw new Error(`no slice 4 link named like "${part}"`)
    return hit[1]
  }
  /** @type {string[]} */
  const made = []

  /**
   * A fresh window at a width, its clipboard kept, refused, or absent; the page opened and settled.
   * @param {string} hash @param {number} width
   * @param {{ clipboard?: 'keep' | 'refuse', scale?: number, height?: number, wait?: boolean, setup?: (page: Page) => Promise<void> }} [o]
   */
  const open = async (hash, width, o = {}) => {
    const ctx = await browser.newContext({ viewport: { width, height: o.height ?? (width === 375 ? 812 : 1000) }, deviceScaleFactor: o.scale ?? 1, acceptDownloads: true })
    await ctx.addInitScript((mode) => {
      if (!navigator.clipboard) return
      navigator.clipboard.writeText = () => (mode === 'refuse' ? Promise.reject(new DOMException('refused', 'NotAllowedError')) : Promise.resolve())
    }, o.clipboard ?? 'keep')
    const page = await ctx.newPage()
    if (o.setup) await o.setup(page)
    await page.goto(app.base + hash)
    if (o.wait !== false) {
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !document.querySelector('[data-facts][aria-busy="true"]'), null, { timeout: 15000 })
      if (/[?&]rackview=show/.test(hash)) await page.waitForFunction(() => !!document.querySelector('[data-rack]:not([aria-busy]) [data-slot="bar-chart"] svg, [data-rack] [data-rack-empty]'), null, { timeout: 15000 })
      await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    }
    // The pointer away from the page, and the kit's fades finished.
    await page.mouse.move(width - 2, 2)
    await page.waitForTimeout(500)
    return page
  }
  const close = (/** @type {Page} */ page) => page.context().close()
  /** @param {Page} page @param {string} name @param {'page' | 'window' | 'column'} what */
  const shot = async (page, name, what = 'page') => {
    const path = join(out, name)
    if (what === 'column') await page.locator('.side-page-column').screenshot({ path })
    else if (what === 'page') await fullShot(page, { path })
    else await page.screenshot({ path })
    made.push(name)
    console.log(`  ${name}`)
  }
  // Since 14 Dec (chart controls placement, option A) the options are on the chart bar: "unfolding" opens its "More".
  const openFold = async (/** @type {Page} */ page) => {
    const t = page.getByRole('toolbar', { name: 'Chart controls' }).getByRole('button', { name: 'More', exact: true })
    await t.scrollIntoViewIfNeeded()
    if ((await t.getAttribute('aria-expanded')) !== 'true') await t.click()
    await page.waitForTimeout(500)
  }
  const openMenu = async (/** @type {Page} */ page) => {
    const b = page.getByRole('button', { name: 'Export', exact: true })
    await b.scrollIntoViewIfNeeded()
    await page.waitForTimeout(200)
    if ((await b.getAttribute('aria-expanded')) !== 'true') await b.click()
    await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
    await page.waitForTimeout(500)
  }
  const menuItem = (/** @type {Page} */ page, /** @type {string} */ name) => page.getByRole('menu', { name: 'Export' }).getByRole('menuitem', { name, exact: true })
  const toastShown = async (/** @type {Page} */ page, /** @type {string} */ title) => {
    await page.waitForFunction((t) => [...document.querySelectorAll('[data-slot="toast-title"]')].some((e) => e.textContent === t), title, { timeout: 8000 })
    await page.waitForTimeout(500)
  }

  for (const width of [1440, 375]) {
    const w = String(width)
    const scale = width === 1440 ? 2 : 1

    if (parts.includes('options')) {
      for (const [name, hash, unfold] of /** @type {[string, string, boolean][]} */ ([
        ['options-closed', '#explorer', false],
        ['options-open', '#explorer?task=image-text&model=s4-image&y=out', true],
        // ('options-open-disabled-rows' went with feedback round 1, F15: "More" is not drawn where Scale does not
        // apply, so there is no menu of disabled rows to picture.)
      ])) {
        // The options are on the chart bar since 14 Dec: the window, with "More" open where asked.
        const page = await open(hash, width, width === 1440 ? { scale } : {})
        if (unfold) await openFold(page)
        await shot(page, `${name}-${w}.png`, unfold && width === 375 ? 'window' : 'page')
        await close(page)
      }
    }

    if (parts.includes('rack')) {
      for (const [name, hash] of [
        ['rack-default', '#explorer?rackview=show'],
        ['rack-bound', byName('H100 ×1 has one measured batch')],
        ['rack-both-bounds', byName('both figures are bounds')],
        ['rack-no-users', byName('a bar of zero users')],
      ]) {
        const page = await open(hash, width)
        await shot(page, `${name}-${w}.png`)
        await close(page)
      }
    }

    if (parts.includes('formula')) {
      for (const [name, hash] of [
        ['formula-valid', '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1'],
        ['formula-broken', '#explorer?y=custom&fy=out+%2F+%28n+*+8&p.a.RNGD.4=3&p.a.RTX-PRO-6000.2=6.5'],
        ['formula-empty-parameter', '#explorer?y=custom&p.a.RNGD.4=3'],
      ]) {
        const page = await open(hash, width)
        await shot(page, `${name}-${w}.png`)
        await close(page)
      }
    }

    if (parts.includes('image')) {
      for (const [name, hash] of [
        ['image-text-lines-on', '#explorer?task=image-text&model=s4-image'],
        ['image-text-lines-off', '#explorer?task=image-text&model=s4-image&overlay=off'],
      ]) {
        const page = await open(hash, width)
        await shot(page, `${name}-${w}.png`)
        await close(page)
      }
    }

    if (parts.includes('menu')) {
      let page = await open('#explorer', width)
      await openMenu(page)
      await shot(page, `menu-open-enabled-${w}.png`, 'window')
      await close(page)
      page = await open('#explorer?y=custom', width)
      await openMenu(page)
      await shot(page, `menu-open-disabled-nothing-drawn-${w}.png`, 'window')
      await close(page)
      // While the run files load: every run file held back until the picture is taken.
      /** @type {(() => void)[]} */
      const held = []
      page = await open('#explorer', width, { wait: false, setup: async (p) => {
        await p.route('**/data/runs/*.json', (route) => new Promise((done) => held.push(() => done(route.continue()))))
      } })
      await page.waitForSelector('[data-resolved]', { timeout: 15000 })
      await openMenu(page)
      await shot(page, `menu-open-disabled-loading-${w}.png`, 'window')
      for (const h of held.splice(0)) h()
      await close(page)
    }

    if (parts.includes('toast')) {
      let page = await open('#explorer', width)
      await openMenu(page)
      await menuItem(page, 'Copy link').click()
      await toastShown(page, 'Link copied')
      await shot(page, `toast-link-copied-${w}.png`, 'window')
      await close(page)
      page = await open('#explorer', width, { clipboard: 'refuse' })
      await openMenu(page)
      await menuItem(page, 'Copy link').click()
      await toastShown(page, 'Could not copy the link')
      await shot(page, `toast-copy-failed-${w}.png`, 'window')
      await close(page)
      // A picture that cannot be made: the canvas refuses to give the PNG its bytes.
      page = await open('#explorer', width)
      await page.evaluate(() => {
        HTMLCanvasElement.prototype.toBlob = function (cb) {
          cb(null)
        }
      })
      await openMenu(page)
      await menuItem(page, 'Chart as PNG').click()
      await toastShown(page, 'Could not make the picture')
      await shot(page, `toast-picture-failed-${w}.png`, 'window')
      await close(page)
    }
  }
  if (parts.includes('extra')) {
    // Nothing to draw: MI300X alone, a hardware with no server power (RTX 4090 takes RTX PRO 6000's, so it has a bar).
    const odd = [encodeURIComponent('MI300X_1_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300')]
    for (const [name, hash] of [
      ['log-axis-tps-kw', '#explorer?yscale=log'],
      ['output-tps-per-8-card-unequal-counts', '#explorer?y=out&scale=8card'],
      ['rack-five-releases', byName('rackview=show with every release ticked')],
      ['rack-nothing-to-draw', `#explorer?model=s3-odd-hardware&scen=1024%2F1024&view=runs&on=${odd.join('~')}&y=out&rackview=show`],
      ['image-text-same-text-length', '#explorer?task=image-text&model=s4-image&overlay=text'],
      ['image-text-larger-image-nearest', byName('the larger image (1024²)')],
    ]) {
      const page = await open(hash, 1440)
      await shot(page, `${name}-1440.png`)
      await close(page)
    }
    if (oldBase) {
      const old = browser.newPage({ viewport: { width: 1440, height: 1000 } })
      const p = await old
      const want = readLinks(undefined, { slice: 4 }).find((x) => x.name.startsWith("s4-image's default"))
      if (want) {
        await p.goto(oldBase + want.old)
        await p.waitForTimeout(2500)
        await p.screenshot({ path: join(out, 'old-image-text-lines-on-1440.png'), fullPage: true })
        made.push('old-image-text-lines-on-1440.png')
        console.log('  old-image-text-lines-on-1440.png')
      }
      await p.close()
    }
  }
  console.log(`\n${made.length} pictures in ${out}`)
  return 0
})
