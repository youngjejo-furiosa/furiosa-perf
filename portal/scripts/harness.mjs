/// <reference lib="dom" />
// What `npm run parity` and `npm run shots` share: static servers on fixed ports for the two site folders, one
// headless Chrome, and a stop that closes all of them, also when a script fails or is interrupted.
//
// The servers are Node's own http module, in this process, so nothing outlives the script: a port already taken is
// an error (no other port is tried, as Vite's strictPort), and every server and the browser are closed by `stop`.
//
// Tooling task 1 (process speed plan, change 4's first part, and reports/fr1-edge-blind.md section 4): every port given
// to `serve` is moved by PORTAL_PORT_OFFSET (ports.mjs), and `serve` refuses an assembled site that is not this build of
// this source (gate-lib.mjs siteStaleness), so a failed build can no longer leave a check testing the code before it.
import { spawnSync } from 'node:child_process'
import { chmodSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { conditionsLine, diagnosticLine, exitWhenFlushed, siteStaleness, verdictIdLine } from './gate-lib.mjs'
import { PORTS, shifted } from './ports.mjs'
import { runOut } from './run-out.mjs'

export const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// The old viewer's reference site (`npm run site:old`) and the new app assembled beside the same data (`npm run site`).
export const SITE_OLD = join(PORTAL, '.local', 'site-old')
export const SITE_NEW = join(PORTAL, '.local', 'site-new')

/** @type {Record<string, string>} */
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.otf': 'font/otf',
  '.woff2': 'font/woff2',
}

/** @type {(() => Promise<void>)[]} */
const stops = []
let stopping = false
let interrupted = false

/** Closes everything started through this module, newest first. Safe to call more than once. */
export async function stop() {
  if (stopping) return
  stopping = true
  for (const close of stops.reverse()) {
    try {
      await close()
    } catch {
      // Keep closing the rest.
    }
  }
}

for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
  process.on(signal, () => {
    console.error(`\n${signal}: stopping servers and browser`)
    interrupted = true
    void stop().then(() => process.exit(130))
  })
}

/**
 * Serves a folder on 127.0.0.1:<port>, the port moved by PORTAL_PORT_OFFSET (ports.mjs). Fails if the port is taken,
 * and refuses a site `npm run site` assembled that is stale: dist/ older than the source, or the site not dist's
 * newest build (gate-lib.mjs siteStaleness).
 * @param {string} folder
 * @param {number} fixedPort one of the fixed ports (ports.mjs PORTS)
 * @param {{ refuse?: RegExp }} [options] paths answered with 404, e.g. /^\/data\// for a site whose data is missing
 * @returns {Promise<string>} the base address, ending in "/"
 */
export async function serve(folder, fixedPort, options = {}) {
  if (!existsSync(join(folder, 'index.html'))) throw new Error(`no index.html in ${folder}`)
  const stale = siteStaleness(PORTAL, folder)
  if (stale) throw new Error(stale)
  const port = shifted(fixedPort)
  const server = createServer((req, res) => {
    let path = '/'
    try {
      path = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/')
    } catch {
      path = ''
    }
    if (path.endsWith('/')) path += 'index.html'
    const file = resolve(folder, `.${path}`)
    let found = false
    try {
      found = !options.refuse?.test(path) && file.startsWith(folder + sep) && statSync(file).isFile()
    } catch {
      found = false
    }
    if (!found) {
      res.writeHead(404, { 'Content-Type': 'text/plain' })
      res.end('Not found')
      return
    }
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' })
    createReadStream(file).pipe(res)
  })
  await new Promise((done, fail) => {
    server.once('error', (/** @type {NodeJS.ErrnoException} */ e) =>
      fail(e.code === 'EADDRINUSE' ? new Error(`port ${port} is taken; is a server from an earlier run still up?`) : e),
    )
    server.listen(port, '127.0.0.1', () => done(undefined))
  })
  stops.push(
    () =>
      new Promise((done) => {
        server.closeAllConnections()
        server.close(() => done())
      }),
  )
  return `http://127.0.0.1:${port}/`
}

/**
 * One headless Chrome (the installed one, as every earlier check used), closed by `stop`.
 *
 * Overlay scroll bars by default, on every machine (feedback round 1, overlay and 720 report). Every saved record and
 * baseline was made under them. On macOS every Chrome follows the system's "Show scroll bars", and its default,
 * Automatic, switches to classic scroll bars while a mouse is attached. Playwright's `--hide-scrollbars` hides them,
 * but the kit's viewports keep `scrollbar-gutter: stable`, and headless Chrome then still takes the classic bar's room
 * (11 px): the chart card read 997 px for 1,008 and RNGD vs GPU's record moved on its measured widths, depending on
 * what was plugged in. So on macOS this Chrome is started through a wrapper that passes the per-process default
 * `-AppleShowScrollBars WhenScrolling`: overlay scroll bars for this Chrome only, with no system or Chrome setting
 * changed. That overlay took effect is measured here (`stableGutter`, 0 px), and `launch` throws if not, so a record
 * can't silently change with the machine.
 *
 * `classicScrollbars`: scroll bars as Windows draws them, and macOS with a mouse: always shown, taking room beside
 * the content. Playwright starts headless Chrome with `--hide-scrollbars`, so that switch is left out. That is enough
 * on Windows and Linux, but not on macOS, where the system's setting decides (B2 task 2 found four checks failing on
 * unchanged code for that reason). So on macOS the wrapper passes `-AppleShowScrollBars Always` instead. Playwright
 * refuses a bare `-Key Value` pair among its `args` (it reads one as a page to open), hence the wrapper, written to a
 * temporary folder and removed by `stop` (B2 task 3).
 *
 * Whether classic scroll bars took effect is still for the check to measure (a scrolling box's gutter): a Chrome found
 * elsewhere than macOS's usual place, or `PORTAL_CHROME` naming the wrong file, gives no wrapper, and a check that
 * needs classic scroll bars then prints SKIP with its reason (slice 5 task 2; B2 task 3).
 *
 * Every window gets `WINDOW_ROOM` px below its viewport (`withWindowRoom`): see there.
 * @param {{ classicScrollbars?: boolean }} [options]
 */
export async function launch(options = {}) {
  const classic = !!options.classicScrollbars
  /** @type {import('playwright-core').LaunchOptions} */
  const how = { channel: 'chrome', headless: true }
  if (classic) how.ignoreDefaultArgs = ['--hide-scrollbars']
  const chrome = process.env.PORTAL_CHROME ?? MAC_CHROME
  if (process.platform === 'darwin' && existsSync(chrome)) {
    const folder = mkdtempSync(join(tmpdir(), classic ? 'portal-classic-chrome-' : 'portal-overlay-chrome-'))
    stops.push(async () => rmSync(folder, { recursive: true, force: true }))
    const wrapper = join(folder, 'chrome')
    writeFileSync(wrapper, (classic ? classicChromeWrapper : overlayChromeWrapper)(chrome))
    chmodSync(wrapper, 0o755)
    delete how.channel
    how.executablePath = wrapper
  }
  const browser = await chromium.launch(how)
  stops.push(() => browser.close())
  const roomy = withWindowRoom(browser)
  if (!classic) {
    const gutter = await stableGutter(roomy)
    if (gutter !== 0)
      throw new Error(`overlay scroll bars could not be forced: a stable scroll bar gutter of ${gutter} px, where every saved record has 0 (see harness.mjs launch)`)
  }
  return roomy
}

// The room each headless window gets below its viewport. Chrome 159's headless window keeps 87 px of it for the
// browser's own bars on macOS; 200 leaves a margin for other platforms and versions.
export const WINDOW_ROOM = 200

/**
 * Headless Chrome (159, macOS) lays a window out with room for the browser's own bars at its top, as a headed window
 * does, so the page's real view is 87 px shorter than the window. Playwright sizes a headless window exactly to the
 * viewport (it adds the bars' room only when headed) and emulates the viewport's size on top. The page is drawn at the
 * full viewport, but a wheel is routed by the browser against the real view: in the viewport's bottom 87 px it often
 * reaches no nested scroller, so a region there takes no wheel, on about half the pages (feedback round 1,
 * wheel-drawer report: a plain page with one scrolling box shows it on every page; a headed Chrome never does).
 *
 * So each window is made `WINDOW_ROOM` px taller than its viewport whenever Playwright sizes it: when a page opens and
 * after `setViewportSize`. What the page sees (its viewport, `innerHeight`, pictures) is still the emulated size.
 * @param {import('playwright-core').Browser} browser
 */
export function withWindowRoom(browser) {
  /** @param {import('playwright-core').Page} page */
  const roomy = async (page) => {
    const size = page.viewportSize()
    if (!size) return
    const cdp = await page.context().newCDPSession(page)
    try {
      const { windowId } = await cdp.send('Browser.getWindowForTarget')
      await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: size.width, height: size.height + WINDOW_ROOM } })
    } finally {
      await cdp.detach().catch(() => undefined)
    }
  }
  /** @param {import('playwright-core').Page} page */
  const fitted = async (page) => {
    const set = page.setViewportSize.bind(page)
    page.setViewportSize = async (size) => {
      await set(size)
      await roomy(page)
    }
    await roomy(page)
    return page
  }
  const newContext = browser.newContext.bind(browser)
  // Playwright's own `browser.newPage` goes through `this.newContext`, so it is covered too.
  browser.newContext = async (options) => {
    const context = await newContext(options)
    const newPage = context.newPage.bind(context)
    context.newPage = async () => fitted(await newPage())
    return context
  }
  return browser
}

/**
 * The room a scroll bar takes in this browser: a box that always shows one, measured on a blank page. 0 under overlay
 * (and hidden) scroll bars, more under classic ones.
 * @param {import('playwright-core').Browser} browser
 */
export async function scrollbarGutter(browser) {
  const page = await browser.newPage()
  try {
    await page.setContent('<div style="inline-size:100px;block-size:50px;overflow:scroll"></div>')
    return await page.evaluate(() => {
      const box = /** @type {HTMLElement} */ (document.querySelector('div'))
      return box.offsetWidth - box.clientWidth
    })
  } finally {
    await page.close()
  }
}

/**
 * The room the kit's viewports keep for a scroll bar (`scrollbar-gutter: stable`), measured on a blank page: 0 under
 * overlay scroll bars, the classic bar's width under classic ones, even when Playwright's `--hide-scrollbars` hides
 * the bar itself (which `scrollbarGutter` then reads as 0).
 * @param {import('playwright-core').Browser} browser
 */
export async function stableGutter(browser) {
  const page = await browser.newPage()
  try {
    await page.setContent('<div style="inline-size:100px;block-size:50px;overflow:auto;scrollbar-gutter:stable"><div style="block-size:200px"></div></div>')
    return await page.evaluate(() => {
      const box = /** @type {HTMLElement} */ (document.querySelector('div'))
      return box.offsetWidth - box.clientWidth
    })
  } finally {
    await page.close()
  }
}

/**
 * For a tool run with --classic: classic scroll bars, measured in effect, or an error (B2 task 3). A sheet or probe
 * record that says "classic" when the gutter is 0 would be an overlay one under the wrong name.
 */
export async function launchClassic() {
  const browser = await launch({ classicScrollbars: true })
  const gutter = await scrollbarGutter(browser)
  if (gutter === 0) throw new Error('--classic: classic scroll bars could not be forced on this machine (a gutter of 0 px; see harness.mjs launch)')
  return browser
}

// Where Playwright's `channel: 'chrome'` finds Chrome on macOS.
const MAC_CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

/**
 * The wrapper `launch` starts on macOS for classic scroll bars: the given Chrome, every argument Playwright passes,
 * then the per-process default that makes macOS draw classic scroll bars in it.
 * @param {string} chrome
 */
export function classicChromeWrapper(chrome) {
  return chromeWrapper(chrome, 'Always')
}

/**
 * The wrapper `launch` starts on macOS by default: the same, with the per-process default that makes macOS draw
 * overlay scroll bars in it whatever the system's setting and whatever is plugged in.
 * @param {string} chrome
 */
export function overlayChromeWrapper(chrome) {
  return chromeWrapper(chrome, 'WhenScrolling')
}

/**
 * @param {string} chrome
 * @param {'Always' | 'WhenScrolling'} show
 */
function chromeWrapper(chrome, show) {
  return `#!/bin/sh\nexec '${chrome.replaceAll("'", "'\\''")}' "$@" -AppleShowScrollBars ${show}\n`
}

/**
 * One verdict as every check prints it: "PASS  ", "FAIL  " or "SKIP  ", its name, ": " and what it saw. Under
 * CHECKS_VERDICT_IDS=1 (browser-checks.mjs sets it for the scripts it runs) the verdict's identity follows on a line of
 * its own (gate-lib.mjs verdictIdLine), which the verdict list is made of, since a name may hold ": " itself
 * (tooling task 1b, Codex #3).
 * @param {'PASS' | 'FAIL' | 'SKIP'} status @param {string} name @param {unknown} saw
 */
export function printVerdict(status, name, saw) {
  console.log(`${status}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  if (process.env['CHECKS_VERDICT_IDS'] === '1') console.log(verdictIdLine(status, name))
}

/**
 * A runner's or the machine's own failure, not a check's (tooling task 2; the Codex review of tooling task 1b, #4, #13,
 * #14): "none ran", a pass that crashed, a server that could not bind. Printed as a FAIL line for a reader (or the
 * `line` given, e.g. parity's DIFFERENT), and under CHECKS_VERDICT_IDS=1 a diagnostic's machine line (gate-lib.mjs
 * diagnosticLine), which makes a planted run prove nothing (verdictOf).
 * @param {string} name @param {unknown} saw @param {string} [line] the reader's line, when not `FAIL  name: saw`
 */
export function printDiagnostic(name, saw, line) {
  console.log(line ?? `FAIL  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  if (process.env['CHECKS_VERDICT_IDS'] === '1') console.log(diagnosticLine(name))
}

/**
 * The identity of a parity assertion that failed (tooling task 2, #14): parity prints its own DIFFERENT lines as it
 * always did; under CHECKS_VERDICT_IDS=1 this marks one as an assertion, which is what a planted run must reach.
 * @param {string} name
 */
export function failedAssertion(name) {
  if (process.env['CHECKS_VERDICT_IDS'] === '1') console.log(verdictIdLine('FAIL', name))
}

/**
 * A check script's verdict lines counted: lines starting PASS, FAIL or SKIP followed by two spaces, as every check
 * prints them. A SKIP is a check that could not run here; it is never a pass, so its lines are kept to be listed.
 * @param {readonly string[]} lines
 */
export function tallyLines(lines) {
  const t = { pass: 0, fail: 0, skip: 0, skipped: /** @type {string[]} */ ([]) }
  for (const line of lines) {
    if (line.startsWith('PASS  ')) t.pass++
    else if (line.startsWith('FAIL  ')) t.fail++
    else if (line.startsWith('SKIP  ')) {
      t.skip++
      t.skipped.push(line)
    }
  }
  return t
}

/**
 * The last lines of `npm run checks`. "ALL PASS" only when nothing failed and nothing was skipped; every skipped check
 * is listed, with the script it came from, so a SKIP cannot be read as a pass.
 * @param {number} failed
 * @param {readonly { script: string, line: string }[]} skipped
 */
export function checksSummary(failed, skipped) {
  const list = skipped.map((s) => `\n  ${s.script}: ${s.line}`).join('')
  const skips = `${skipped.length} SKIPPED (not checked, not passed):${list}`
  if (failed) return `${failed} FAILED${skipped.length ? `\n${skips}` : ''}`
  return skipped.length ? `NO FAILURES, BUT ${skips}` : 'ALL PASS'
}

/**
 * Runs `main`, then stops everything whatever happened. Exits with main's code, or 1 if it threw.
 * @param {() => Promise<number>} main
 */
export async function run(main) {
  let code = 1
  try {
    code = await main()
  } catch (e) {
    // After Ctrl-C the closed browser makes the script throw; that is not news.
    if (!interrupted) console.error(e instanceof Error ? (e.stack ?? e.message) : e)
    // A throw is no check's verdict (a port taken, a bad argument, a page that never drew): a diagnostic (tooling 2, #13, #14).
    if (!interrupted && process.env['CHECKS_VERDICT_IDS'] === '1') console.log(diagnosticLine(`threw: ${String(e instanceof Error ? e.message : e).split('\n')[0]}`))
    code = 1
  } finally {
    await stop()
  }
  // Not a bare process.exit(): output still queued for a pipe, the diagnostic above among it, would be cut off
  // (tooling task 2b, Codex #23 of tooling 2).
  await exitWhenFlushed(interrupted ? 130 : code)
}

/**
 * The portal's own modules (src/…), loaded through Vite in middleware mode: no server and no port. Closed by `stop`.
 * @returns {Promise<(path: string) => Promise<Record<string, any>>>}
 */
export async function sourceModules() {
  const { createServer } = await import('vite')
  const vite = await createServer({
    configFile: join(PORTAL, 'vite.config.ts'),
    root: PORTAL,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  stops.push(() => vite.close())
  return (path) => vite.ssrLoadModule(path)
}

/**
 * The new app for the Explorer check scripts (slice 2): with `--base <url>` in the arguments, an app already served
 * there (`npm run checks` serves the assembled site and passes its address); otherwise the Vite dev server on 5181
 * (strictPort), started here. Either way `load` reads the portal's own modules, and `stop` closes what was started.
 * @param {string[]} args the script's arguments; `--base <url>` is taken out of them
 * @returns {Promise<{ base: string, load: (path: string) => Promise<Record<string, any>>, served: 'site' | 'dev' }>}
 */
export async function explorerApp(args) {
  const at = args.indexOf('--base')
  if (at >= 0) {
    const base = args[at + 1]
    if (!base) throw new Error('--base needs an address')
    args.splice(at, 2)
    return { base: base.endsWith('/') ? base : `${base}/`, load: await sourceModules(), served: 'site' }
  }
  const { createServer } = await import('vite')
  const dev = await createServer({ configFile: join(PORTAL, 'vite.config.ts'), root: PORTAL, logLevel: 'warn' })
  stops.push(() => dev.close())
  await dev.listen()
  return { base: `http://127.0.0.1:${shifted(PORTS.dev)}/`, load: (path) => dev.ssrLoadModule(path), served: 'dev' }
}

// ---- saved files (slice 7 task 1; the slice 7 plan's D122, and its Codex review, #1, #2 and #19) --------------------
// A step that saves files is run with a ledger of every download the page starts, set up before the step: the browser's
// files, each read in full once the browser has finished it (Download.path waits for that), in the order saved. The
// step must save exactly the count asked for: a second file saved by a double handler, or none, fails it. A page that
// loaded recordSaves as an init script also gives the name each clicked anchor asked for (its `download` attribute),
// kept apart from the name the browser gave the file, since the browser cleans a name on its own (Codex #1).

/**
 * Init script (page.addInitScript or context.addInitScript): records every anchor with a `download` attribute that is
 * clicked, by a script (`a.click()`, attached or not, as the old viewer and the portal's save() both do) or by a
 * person (a trusted click on a link such as the old page's "JSON"), into window.__saves: { download, href, how }.
 */
export function recordSaves() {
  const w = /** @type {any} */ (window)
  if (w.__saves) return
  /** @type {{ download: string, href: string, how: 'script' | 'click' }[]} */
  const saves = []
  w.__saves = saves
  const click = HTMLAnchorElement.prototype.click
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download')) saves.push({ download: this.getAttribute('download') ?? '', href: this.href, how: 'script' })
    return click.call(this)
  }
  document.addEventListener(
    'click',
    (e) => {
      if (!e.isTrusted) return
      const a = e.target instanceof Element ? e.target.closest('a[download]') : null
      if (a) saves.push({ download: a.getAttribute('download') ?? '', href: /** @type {HTMLAnchorElement} */ (a).href, how: 'click' })
    },
    true,
  )
}

/**
 * Runs a step and returns every file it saved. Fails unless exactly `count` files were saved by the time the step is
 * done, they have arrived and `settle` ms more have passed with none further, and each finished downloading.
 * @param {import('playwright-core').Page} page
 * @param {() => Promise<unknown>} act
 * @param {{ count?: number, timeout?: number, settle?: number }} [options] count 1, timeout 15 s, settle 300 ms by default
 * @returns {Promise<{ files: { name: string, bytes: Buffer }[], anchors: string[] | null }>} anchors: the `download`
 *   attribute of each anchor clicked during the step, null on a page without recordSaves
 */
export async function downloads(page, act, options = {}) {
  const want = options.count ?? 1
  /** @type {import('playwright-core').Download[]} */
  const got = []
  const on = (/** @type {import('playwright-core').Download} */ d) => void got.push(d)
  const before = await page.evaluate(() => /** @type {any} */ (window).__saves?.length ?? null)
  page.on('download', on)
  try {
    await act()
    const until = Date.now() + (options.timeout ?? 15000)
    while (got.length < want && Date.now() < until) await page.waitForTimeout(20)
    await page.waitForTimeout(options.settle ?? 300)
  } finally {
    page.off('download', on)
  }
  const names = got.map((d) => d.suggestedFilename())
  if (got.length !== want) throw new Error(`${got.length} files saved, want ${want}${names.length ? `: ${names.join(', ')}` : ''}`)
  const files = []
  for (const d of got) {
    const failure = await d.failure()
    if (failure) throw new Error(`${d.suggestedFilename()}: ${failure}`)
    files.push({ name: d.suggestedFilename(), bytes: readFileSync(await d.path()) })
  }
  /** @type {string[] | null} */
  const anchors = before === null ? null : await page.evaluate((n) => /** @type {any} */ (window).__saves.slice(n).map((/** @type {{ download: string }} */ s) => s.download), before)
  return { files, anchors }
}

/**
 * Runs a step that saves one file and returns it: its name as the browser gave it, its bytes, and the name the clicked
 * anchor asked for (null on a page without recordSaves). Fails on no file, more than one, or more than one anchor.
 * @param {import('playwright-core').Page} page
 * @param {() => Promise<unknown>} act
 * @param {{ timeout?: number, settle?: number }} [options]
 * @returns {Promise<{ name: string, bytes: Buffer, anchor: string | null }>}
 */
export async function download(page, act, options = {}) {
  const { files, anchors } = await downloads(page, act, { ...options, count: 1 })
  const file = /** @type {{ name: string, bytes: Buffer }} */ (files[0])
  if (anchors && anchors.length !== 1) throw new Error(`${file.name}: ${anchors.length} anchors clicked for one file: ${anchors.join(', ')}`)
  return { ...file, anchor: anchors ? (anchors[0] ?? null) : null }
}

// ---- the test conditions (tooling task 1; process speed plan, change 1) ---------------------------------------------

/**
 * The conditions every check runs under, as one line (gate-lib.mjs conditionsLine): Chrome's version, the system's
 * scroll bar setting, the gutter under the forced overlay and classic scroll bars, and the window a 1440×900 page gets.
 * @param {import('playwright-core').Browser} browser one from `launch()`
 */
export async function testConditions(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  /** @type {{ outer: [number, number], inner: [number, number], dpr: number }} */
  let w
  try {
    w = await page.evaluate(() => ({ outer: /** @type {[number, number]} */ ([outerWidth, outerHeight]), inner: /** @type {[number, number]} */ ([innerWidth, innerHeight]), dpr: devicePixelRatio }))
  } finally {
    await page.close()
  }
  const overlay = await stableGutter(browser)
  /** @type {number | string} */
  let classic
  try {
    const c = await launch({ classicScrollbars: true })
    classic = await scrollbarGutter(c)
    await c.close()
  } catch (e) {
    classic = `not measured (${e instanceof Error ? e.message : e})`
  }
  const system = process.platform === 'darwin' ? spawnSync('defaults', ['read', '-g', 'AppleShowScrollBars'], { encoding: 'utf8' }).stdout?.trim() || 'Automatic (not set)' : 'n/a'
  return conditionsLine({ chrome: browser.version(), platform: `${process.platform} ${process.arch}`, node: process.version, system, overlay, classic, window: { outer: w.outer, inner: w.inner }, dpr: w.dpr })
}

/**
 * At the start of a full run: prints the test conditions line and writes it beside the run's records as
 * conditions.latest.txt. Against conditions.txt (written when none is saved, or when the run saves its records) a
 * difference is printed as a NOTE, so a changed machine is one line to read before any red is diagnosed. It fails nothing.
 * @param {import('playwright-core').Browser} browser @param {string} folder @param {boolean} save
 */
export async function noteConditions(browser, folder, save) {
  const line = await testConditions(browser)
  console.log(line)
  mkdirSync(folder, { recursive: true })
  const latest = runOut(PORTAL, join(folder, 'conditions.latest.txt'))
  mkdirSync(dirname(latest), { recursive: true })
  writeFileSync(latest, `${line}\n`)
  const savedFile = join(folder, 'conditions.txt')
  const saved = existsSync(savedFile) ? readFileSync(savedFile, 'utf8').trim() : null
  if (saved === null || save) writeFileSync(savedFile, `${line}\n`)
  else if (saved !== line) console.log(`NOTE  the test conditions differ from those saved with the records (${savedFile}):\n   saved: ${saved}\n   now:   ${line}`)
}

/** The site folders both scripts need, or a message saying how to make them. */
export function needSites() {
  if (!existsSync(join(SITE_OLD, 'data', 'index.json'))) throw new Error(`no reference site at ${SITE_OLD}; run \`npm run site:old\``)
  if (!existsSync(join(SITE_NEW, 'index.html'))) throw new Error(`no assembled site at ${SITE_NEW}; run \`npm run site\``)
}

// ---- the basis blob (B2 task 2, plan L13), the head and the caption (B2 task 7, L10, L11) -------------------------
// The chart's host carries the three basis lines as parts (`data-basis-lines`, beside `data-facts`): exactly what every
// export repeats. Every check and the parity reader read lines 1-3, line 2's figures and its runs from here. What the
// page draws of them is checked against the blob (`differs`), so every sentence that moved keeps a visible check (the
// plan's Codex review, #7-#9): the head is the Y metric as the chart's axis writes it over line 1; the caption under
// the chart is what was compared, worked out here from line 2's parts (captionWords), then line 3 word for word.

/** @typedef {{ kind: 'text', text: string } | { kind: 'run', runId: string, text: string } | { kind: 'multiple', text: string, value: number }} BasisPart */
/** @typedef {{ lines: [string, string, string], figures: string[], multiple: string | null, runs: { runId: string, text: string }[], parts: [BasisPart[], BasisPart[], BasisPart[]] }} BasisLines */
/**
 * What the page draws: the head's title, its whole text, its links and figures; `lines` are line 1 under the title, the
 * caption's first line (what was compared) and its second (line 3); the caption's figures and run links; the chart's
 * numbers (`.ui-pareto-chart-multiplier`), its Y axis title as the kit wrote it and whether it is log; the view (the
 * chart's blob); and what the page resolved (model, task, shape, scale), for line 1 and the title.
 * @typedef {{ title: string, headText: string, headLinks: number, headFigures: number, lines: string[], figures: string[], runs: { text: string, href: string }[], numbers: string[], yAxisTitle: string | null, yLog: boolean, view: string, resolved: { model?: string, task?: string, shape?: string, scale?: string }, hidden?: string[] }} DrawnHead
 */

/** @param {unknown} p @returns {p is BasisPart} */
const isPart = (p) => {
  if (typeof p !== 'object' || p === null) return false
  const q = /** @type {Record<string, unknown>} */ (p)
  if (typeof q.text !== 'string') return false
  return q.kind === 'text' || (q.kind === 'run' && typeof q.runId === 'string') || (q.kind === 'multiple' && typeof q.value === 'number')
}

/**
 * The blob read: each line's parts joined; line 2's figures, the first of them as "the multiple"; line 2's runs; the
 * parts themselves. Null with no blob, or one that is not three lines of parts.
 * @param {string | null | undefined} raw the attribute's text
 * @returns {BasisLines | null}
 */
export function basisOf(raw) {
  if (!raw) return null
  /** @type {unknown} */
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!Array.isArray(parsed) || parsed.length !== 3 || !parsed.every((l) => Array.isArray(l) && l.every(isPart))) return null
  const [one, two, three] = /** @type {[BasisPart[], BasisPart[], BasisPart[]]} */ (parsed)
  const join = (/** @type {BasisPart[]} */ parts) => parts.map((p) => p.text).join('')
  const figures = two.filter((p) => p.kind === 'multiple').map((p) => p.text)
  return {
    lines: [join(one), join(two), join(three)],
    figures,
    multiple: figures[0] ?? null,
    runs: two.flatMap((p) => (p.kind === 'run' ? [{ runId: p.runId, text: p.text }] : [])),
    parts: [one, two, three],
  }
}

const PER_USER = ' tok/s per user'

/**
 * The caption's first line as this check works it out from line 2's parts (B2 L11), by patterns of its own: basis.ts
 * writes it from the structure, so the two must agree. Where the chart shows the multiple's number (`numberShown`), the
 * figure goes with its words, from " → " to "… tok/s per user"; with more runs, "X against Y → …" becomes "The multiple
 * on the chart compares X with Y". Across releases the chart shows no number: the figures stay and the metric's words
 * go (", in tokens per second per kW at 20 tok/s per user" → ", at 20 tok/s per user"). Otherwise line 2 as written.
 * @param {readonly BasisPart[]} parts line 2
 * @param {boolean} numberShown
 * @param {string} view
 */
export function captionWords(parts, numberShown, view) {
  if (view === 'releases') return parts.map((p) => (p.kind === 'text' ? p.text.replace(/^, in .+? at (\S+ tok\/s per user)/, ', at $1') : p.text)).join('')
  if (!numberShown) return parts.map((p) => p.text).join('')
  let out = ''
  let skipping = false
  for (const p of parts) {
    if (skipping) {
      const at = p.kind === 'text' ? p.text.indexOf(PER_USER) : -1
      if (at >= 0) {
        out += p.text.slice(at + PER_USER.length)
        skipping = false
      }
      continue
    }
    if (p.kind === 'text' && p.text.endsWith(' → ')) {
      const t = p.text.slice(0, -' → '.length)
      const m = /^\. (.+) against (.+)$/.exec(t)
      out += m ? `. The multiple on the chart compares ${m[1]} with ${m[2]?.replace(/,$/, '')}` : t
      skipping = true
      continue
    }
    out += p.text
  }
  return out
}

/**
 * Line 1 as this check works it out from what the page resolved (the plan's Codex review, #5): model, task, shape,
 * the task by its chip's name and an image shape as the Shape control names it ("768/1024 with a 512² image").
 * @param {{ model?: string, task?: string, shape?: string }} r
 */
export function lineOneOf(r) {
  const task = { text: 'Text', 'image-text': 'Image + text', embedding: 'Embedding', rerank: 'Rerank' }[r.task ?? ''] ?? r.task
  let shape = r.shape
  if (shape !== undefined) {
    const [pair = '', img = ''] = shape.split('#')[0]?.split('@') ?? []
    const m = /^(\d+)x(\d+)$/.exec(img)
    shape = img ? `${pair} with a ${m ? (m[1] === m[2] ? `${m[1]}²` : `${m[1]}×${m[2]}`) : img} image` : pair
  }
  return [r.model, task, shape].filter((x) => x !== undefined && x !== '').join(', ')
}

/**
 * An axis title as the kit's chart writes it (frame.js axisTitle): upper case but for "kW", with a log axis's words.
 * @param {string} title
 * @param {boolean} [log]
 */
export function kitCase(title, log = false) {
  const t = log ? `${title}, log scale` : title
  return t.split(/(kW)/).map((part) => (part === 'kW' ? part : part.toUpperCase())).join('')
}

/**
 * Page text with the narrow no-break space that joins a number and its unit read as a plain space (B2 task 6): for a
 * reader that compares the words a page draws with words written elsewhere (the blob, the old page, a rule worked out
 * here). That the space is narrow is checked apart (unitGaps, `explorer-units`).
 * @param {string} text
 */
export const plainSpaces = (text) => text.replace(/ /g, ' ')

/** The run a link opens: the drawer's run on Explorer, else Run details' `id`. @param {string} href */
const runOfHref = (href) => {
  const q = new URLSearchParams(href.split('?')[1] ?? '')
  return q.get('drawer') ?? q.get('id')
}

// In a scaled total's title, before its unit where it writes one: "Power per 8-card server (W)".
const SCALED = ' per 8-card server'

/**
 * What the page draws that is not the blob's, one entry per fault: empty when the head is the chart's Y axis title over
 * line 1 and nothing else, and the caption is what was compared (captionWords), its figures exactly where the chart
 * shows none, every run of line 2 linked in order to its run, then line 3 word for word.
 * @param {BasisLines | null} blob
 * @param {DrawnHead} drawn
 * @returns {string[]}
 */
export function basisDiffers(blob, drawn) {
  if (!blob) return ['no basis blob on the chart']
  /** @type {string[]} */
  const out = []
  const shown = drawn.numbers.length > 0 && drawn.view !== 'releases'
  const say = (/** @type {string} */ what, /** @type {unknown} */ seen, /** @type {unknown} */ want) => out.push(`${what}: drawn ${JSON.stringify(seen)}, want ${JSON.stringify(want)}`)
  // The head (L10): the title, as the chart's Y axis writes it, and line 1 under it; nothing else, no link, no figure.
  const title = drawn.title
  if (!title || (drawn.yAxisTitle !== null && kitCase(title, drawn.yLog) !== drawn.yAxisTitle)) say('title', title, `the Y axis's ${JSON.stringify(drawn.yAxisTitle)}`)
  else if (drawn.resolved.scale === '8card' && !title.includes(SCALED)) say('title', title, `a title with "${SCALED}" (the page scales)`)
  else if (drawn.resolved.scale !== '8card' && title.includes(SCALED)) say('title', title, 'no per 8-card server (the page does not scale)')
  if (plainSpaces(drawn.lines[0] ?? '') !== blob.lines[0]) say('line 1 under the title', drawn.lines[0] ?? null, blob.lines[0])
  const one = lineOneOf(drawn.resolved)
  if (one !== blob.lines[0]) out.push(`line 1, as worked out from the address: ${JSON.stringify(one)}, the blob's ${JSON.stringify(blob.lines[0])}`)
  if (plainSpaces(drawn.headText) !== `${title}${blob.lines[0]}`) out.push(`the head holds more than the title, line 1 and the method note: ${JSON.stringify(drawn.headText)}`)
  if (drawn.headLinks || drawn.headFigures) out.push(`the head has ${drawn.headLinks} links and ${drawn.headFigures} figures`)
  // The caption (L11): what was compared, then line 3.
  const compared = captionWords(blob.parts[1], shown, drawn.view)
  if (plainSpaces(drawn.lines[1] ?? '') !== compared) say('caption line 1', drawn.lines[1] ?? null, compared)
  const figures = shown ? [] : blob.figures
  if (JSON.stringify(drawn.figures) !== JSON.stringify(figures))
    out.push(`caption figures: drawn ${JSON.stringify(drawn.figures)}, want ${JSON.stringify(figures)} (the chart shows ${JSON.stringify(drawn.numbers)})`)
  if (shown && JSON.stringify(drawn.numbers) !== JSON.stringify(blob.figures)) say("the chart's number", drawn.numbers, `line 2's ${JSON.stringify(blob.figures)}`)
  const links = drawn.runs.map((a) => ({ runId: runOfHref(a.href), text: a.text }))
  if (JSON.stringify(links) !== JSON.stringify(blob.runs)) say('caption run links', links, blob.runs)
  if (plainSpaces(drawn.lines[2] ?? '') !== blob.lines[2]) say('caption line 2 (line 3)', drawn.lines[2] ?? null, blob.lines[2])
  // Words in the page but not seen (B2 task 9, Codex code review #4): every part above must be seen as well as there.
  if (drawn.hidden?.length) out.push(`not seen on the page: ${drawn.hidden.join(', ')}`)
  return out
}

/**
 * In the page: the blob on the chart's host, the head and the caption as drawn in its card, the chart's numbers and Y
 * axis title. Self-contained, for page.evaluate.
 * @returns {{ blob: string | null, drawn: DrawnHead } | null} null with no chart host
 */
export function basisInPage() {
  const host = document.querySelector('[data-facts]')
  if (!host) return null
  const card = host.closest('[data-slot="card"]')
  const header = card?.querySelector('[data-slot="card-header"]')
  const caption = card?.querySelector('[data-chart-caption]')
  const compared = caption?.querySelector('[data-caption="compared"]')
  const svg = host.querySelector('svg')
  const titles = [...(svg?.querySelectorAll('.ui-pareto-chart-axis-title') ?? [])]
  /** @type {any} */
  let facts = {}
  try {
    facts = JSON.parse(host.getAttribute('data-facts') ?? '{}')
  } catch {}
  /** @type {any} */
  let resolved = {}
  try {
    resolved = JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}') ?? {}
  } catch {}
  // Seen, not only there (B2 task 9, Codex code review #4): rendered, with a size, not hidden by visibility or opacity.
  const seen = (/** @type {Element | null | undefined} */ e) => {
    if (!e) return true
    const r = e.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  }
  const hidden = [
    ...(/** @type {[string, Element | null | undefined][]} */ ([
      ['the title', header?.querySelector('[data-slot="card-title"] h2')],
      ['line 1 under the title', header?.querySelector('[data-basis="1"]')],
      ['caption line 1', compared],
      ['caption line 2 (line 3)', caption?.querySelector('[data-basis="3"]')],
    ])),
    ...[...(compared?.querySelectorAll('[data-basis-multiple]') ?? [])].map((e, i) => /** @type {[string, Element]} */ ([`caption figure ${i + 1}`, e])),
    ...[...(compared?.querySelectorAll('a') ?? [])].map((e, i) => /** @type {[string, Element]} */ ([`caption run link ${i + 1}`, e])),
  ]
    .filter(([, e]) => e && (e.textContent ?? '').trim() !== '' && !seen(e))
    .map(([name]) => name)
  return {
    blob: host.getAttribute('data-basis-lines'),
    drawn: {
      title: header?.querySelector('[data-slot="card-title"] h2')?.textContent ?? '',
      // The method note under line 1 (feedback round 1 task 6, F14) is the note's, checked by noteChecks and parity:
      // the head's own words are the rest.
      headText: (() => {
        const copy = /** @type {Element | undefined} */ (header?.cloneNode(true))
        copy?.querySelectorAll('.method-note').forEach((n) => n.remove())
        return copy?.textContent ?? ''
      })(),
      headLinks: header?.querySelectorAll('a').length ?? 0,
      headFigures: header?.querySelectorAll('[data-basis-multiple]').length ?? 0,
      lines: [header?.querySelector('[data-basis="1"]')?.textContent ?? '', compared?.textContent ?? '', caption?.querySelector('[data-basis="3"]')?.textContent ?? ''],
      figures: [...(compared?.querySelectorAll('[data-basis-multiple]') ?? [])].map((m) => m.textContent ?? ''),
      runs: [...(compared?.querySelectorAll('a') ?? [])].map((a) => ({ text: a.textContent ?? '', href: a.getAttribute('href') ?? '' })),
      // The chart's numbers that are seen: a multiplier hidden by a style is no number on the chart.
      numbers: [...(svg?.querySelectorAll('.ui-pareto-chart-multiplier') ?? [])].filter((t) => seen(t)).map((t) => t.textContent ?? ''),
      // The X axis's title comes first, then the Y axis's (the kit's frame-parts.js); none on a placeholder.
      yAxisTitle: titles.length === 2 ? (titles[1]?.textContent ?? null) : null,
      yLog: facts.yScale === 'log',
      view: facts.view ?? '',
      resolved: { model: resolved.model, task: resolved.task, shape: resolved.shape, scale: resolved.scale },
      hidden,
    },
  }
}

const NO_LINES = /** @type {BasisLines} */ ({ lines: ['', '', ''], figures: [], multiple: null, runs: [], parts: [[], [], []] })

/**
 * The chart's basis lines from its blob, with the head and the caption as drawn and what they draw that is not the
 * blob's. Null with no chart on the page. A page with no blob reads as three empty lines, and `differs` says so.
 * @param {import('playwright-core').Page} page
 * @returns {Promise<(BasisLines & { drawn: DrawnHead, differs: string[] }) | null>}
 */
export async function readBasis(page) {
  const seen = await page.evaluate(basisInPage)
  if (!seen) return null
  const blob = basisOf(seen.blob)
  return { ...(blob ?? NO_LINES), drawn: seen.drawn, differs: basisDiffers(blob, seen.drawn) }
}

// ---- a number and its unit (B2 task 6) ------------------------------------------------------------------------------
// On the screen a figure and its unit are one word, joined by a narrow no-break space (U+202F), as the kit's guide asks
// of a FieldValue: the line never breaks between "10.2" and "kW". This is the check's own reading, written apart from
// the app's joinUnits (src/domain/format.ts), so a wrong rule there cannot pass here by agreeing with itself.
const UNITS = 'kW|W|ms|s|tok\\/s|TPS\\/kW|TPS\\/W|TPS'
// Spaces only: a line break in a page's rendered text (innerText) is a block's end, never a wrapped line.
const GAP = new RegExp(`([\\d][\\d.,]*)([^\\S\\n\\r]+)(${UNITS})(?![\\p{L}\\p{N}])`, 'gu')
const JOINED = new RegExp(`\\d\\u202F(?:${UNITS})(?![\\p{L}\\p{N}])`, 'gu')

/**
 * Every number and unit in a page's rendered text that is not joined by U+202F (a plain space or a wide no-break
 * space), and every U+202F that joins no number to a unit. Empty when every figure is whole.
 * @param {string} text
 * @returns {{ what: string, seen: string }[]}
 */
export function unitGaps(text) {
  /** @type {{ what: string, seen: string }[]} */
  const out = []
  for (const m of text.matchAll(GAP)) {
    const sep = m[2] ?? ''
    if (sep === '\u202F') continue
    const what = sep.includes('\u00A0') ? 'wide no-break space' : 'plain space'
    out.push({ what, seen: m[0] })
  }
  const joined = new Set([...text.matchAll(JOINED)].map((m) => (m.index ?? 0) + 1))
  for (const m of text.matchAll(/(\S*)\u202F(\S*)/gu)) {
    const at = (m.index ?? 0) + (m[1] ?? '').length
    if (!joined.has(at)) out.push({ what: 'narrow no-break space not before a unit', seen: m[0] })
  }
  return out
}

// ---- the regions and the tall window (feedback round 1 task 1; the round's plan, F25 and Codex review #5) ---------
// From task 2 the page never scrolls at 60rem and wider: the column and the main area are regions, each the kit
// ScrollArea's own viewport, marked data-region="column" | "main". Before that (and below 60rem) the main area is the
// document and the column is SidePage's ScrollArea. Every check finds them through `regionsInPage`, so one check reads
// both layouts. A marker put on the ScrollArea's outer box rather than its viewport is followed down to the viewport
// (Codex #5: the kit spreads props on the outer box; the viewport is what scrolls).

/**
 * In the page: the column's and the main area's scrolling elements, and the box the column is drawn in.
 * @returns {{ column: HTMLElement | null, columnBox: HTMLElement | null, main: HTMLElement, mainIsDocument: boolean, bar: HTMLElement | null }}
 */
export function regionsInPage() {
  const viewportOf = (/** @type {Element | null} */ el) => {
    if (!(el instanceof HTMLElement)) return null
    if (el.matches('[data-slot="scroll-area"]')) return /** @type {HTMLElement | null} */ (el.querySelector(':scope > [data-slot="scroll-area-viewport"]'))
    return el
  }
  const col = viewportOf(document.querySelector('[data-region="column"]')) ?? /** @type {HTMLElement | null} */ (document.querySelector('.side-page-column [data-slot="scroll-area-viewport"]'))
  // Below 60rem the regions are switched off and the document scrolls (F5, styles.css): the marked main area is then
  // no scroller (on a column page it is not even a box), so the main area is the document.
  const marked = matchMedia('(width >= 60rem)').matches ? viewportOf(document.querySelector('[data-region="main"]')) : null
  const main = marked ?? /** @type {HTMLElement} */ (document.scrollingElement ?? document.documentElement)
  const columnBox = /** @type {HTMLElement | null} */ (col?.closest('.side-page-column') ?? col)
  return { column: col, columnBox, main, mainIsDocument: !marked, bar: document.querySelector('[data-slot="navbar"], .ui-navbar') }
}

/**
 * The window height for a tall picture or measure (F25): where the regions start plus the longer region; with no
 * regions, the document. The regions start at `top`: the bar's bottom, or under the title's strip on a column page (F30
 * A); with no `top`, at the bar's bottom. Rounded up, and never more than `cap` (Chrome's pictures stop near 16,384 px).
 * @param {{ bar: number, top?: number, regions: readonly number[], document: number }} m
 * @param {number} [cap]
 */
export function tallHeight(m, cap = 16000) {
  const h = m.regions.length ? (m.top ?? m.bar) + Math.max(...m.regions) : m.document
  return Math.min(cap, Math.ceil(h))
}

/**
 * Makes the page's window as tall as `tallHeight` says, measuring again until it holds (a region's height can depend on
 * the window's). Returns the height set and whether it held.
 * @param {import('playwright-core').Page} page @param {{ cap?: number }} [o]
 * @returns {Promise<{ height: number, held: boolean }>}
 */
export async function tallWindow(page, o = {}) {
  const width = page.viewportSize()?.width ?? 1440
  let height = page.viewportSize()?.height ?? 1000
  for (let i = 0; i < 5; i++) {
    const m = await page.evaluate(`(() => {
      const r = (${regionsInPage.toString()})()
      const boxes = r.mainIsDocument ? [] : [r.main, r.column].filter(Boolean)
      const regions = boxes.map((e) => e.scrollHeight)
      const bar = r.bar ? r.bar.getBoundingClientRect().height : 0
      return { bar, top: Math.max(bar, ...boxes.map((e) => e.getBoundingClientRect().top)), regions, document: document.documentElement.scrollHeight }
    })()`)
    const want = tallHeight(/** @type {any} */ (m), o.cap)
    if (want === height) return { height, held: true }
    height = want
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(undefined)))))
    await page.waitForTimeout(150)
  }
  return { height, held: false }
}

/**
 * A picture of the whole page (F25): the window made as tall as the page (tallWindow: the bar plus the longer region at
 * 60rem and wider, the document below), the picture taken, and the window put back. In the app layout a full-page
 * capture shows one window only, since the document never scrolls. `options` are the screenshot's (a clip is relative
 * to the tall window). Putting the window back lets a region's scroll fall back to its start.
 * @param {import('playwright-core').Page} page @param {import('playwright-core').PageScreenshotOptions} options
 */
export async function fullShot(page, options) {
  const size = page.viewportSize()
  await tallWindow(page)
  try {
    return await page.screenshot({ ...options, fullPage: false })
  } finally {
    if (size) await page.setViewportSize(size)
  }
}

/**
 * The height a whole-page picture of the page needs (F25): where the regions start (under the bar, or under the title's
 * strip, F30 A) plus the longer region, or the document's height
 * when the page has no regions (below 60rem, and the old viewer).
 * @param {import('playwright-core').Page} page
 */
export async function wholeHeight(page) {
  const m = await page.evaluate(`(() => {
    const r = (${regionsInPage.toString()})()
    const boxes = r.mainIsDocument ? [] : [r.main, r.column].filter(Boolean)
    const regions = boxes.map((e) => e.scrollHeight)
    const bar = r.bar ? r.bar.getBoundingClientRect().height : 0
    return { bar, top: Math.max(bar, ...boxes.map((e) => e.getBoundingClientRect().top)), regions, document: document.documentElement.scrollHeight }
  })()`)
  return tallHeight(/** @type {any} */ (m), Infinity)
}

// ---- the method note (feedback round 1 task 5; the round's plan, F13, and Codex review #11) ------------------------
// "How this is calculated" is the kit's Popover with hover added by the portal (src/shell/method-note.tsx). One helper
// checks it the same way on every page that draws it (RNGD vs GPU, Releases; Explorer from task 6), by pointer,
// keyboard and touch. The trigger is marked data-method-note, its panel data-method-lines.

/**
 * In the page: the note's state as a reader meets it. Each line's text is the rendered text (innerText) while the panel
 * shows, and the text a parity reader reads (textContent) either way.
 * @returns {{ expanded: string | null, shown: boolean, focus: string, inNote: boolean, hash: string, rendered: string[], text: string[], panel: { left: number, right: number, top: number, bottom: number, width: number } | null, scroll: { top: number, height: number, client: number } | null }}
 */
export function noteInPage() {
  const trigger = document.querySelector('[data-method-note]')
  const panel = /** @type {HTMLElement | null} */ (document.querySelector('[data-method-lines]'))
  const shown = !!panel && panel.matches(':popover-open') && panel.checkVisibility({ visibilityProperty: true })
  const lines = [...(panel?.querySelectorAll('.method-note-body > *') ?? [])]
  const norm = (/** @type {string} */ s) => s.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
  const at = /** @type {HTMLElement | null} */ (document.activeElement)
  const focus = !at || at === document.body ? 'body' : at === trigger ? 'trigger' : at === panel ? 'panel' : `${at.getAttribute('role') ?? at.tagName.toLowerCase()} ${at.getAttribute('aria-label') ?? (at.id && document.querySelector(`label[for="${at.id}"]`)?.textContent) ?? ''}`.trim()
  const r = panel?.getBoundingClientRect()
  return {
    expanded: trigger?.getAttribute('aria-expanded') ?? null,
    shown,
    focus,
    inNote: !!at && !!trigger?.parentElement?.contains(at),
    hash: location.hash,
    rendered: shown ? lines.map((l) => norm(/** @type {HTMLElement} */ (l).innerText)) : [],
    text: lines.map((l) => norm(l.textContent ?? '')),
    panel: shown && r ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width } : null,
    scroll: shown && panel ? { top: panel.scrollTop, height: panel.scrollHeight, client: panel.clientHeight } : null,
  }
}

/**
 * In the page: every element's box outside the note's panel, and every scroller's position, to show that opening the
 * note moves nothing on the page.
 */
export function boxesInPage() {
  const panel = document.querySelector('[data-method-lines]')
  const out = []
  for (const el of document.body.querySelectorAll('*')) {
    if (panel && (el === panel || panel.contains(el))) continue
    const r = el.getBoundingClientRect()
    if (r.width === 0 && r.height === 0) continue
    out.push(`${Math.round(r.left * 2) / 2},${Math.round(r.top * 2) / 2},${Math.round(r.width * 2) / 2},${Math.round(r.height * 2) / 2}`)
  }
  const scrolls = [document.scrollingElement, ...document.querySelectorAll('[data-slot="scroll-area-viewport"]')].map((e) => (e ? `${e.scrollTop},${e.scrollLeft}` : ''))
  return { boxes: out, scrolls }
}

/**
 * Opens the method note the way a reader does, for a check or a picture that needs it open: the trigger brought into
 * view first and left to settle, since a scroll that moves the trigger closes the panel (the kit's rule) and a click
 * that scrolls its target first would close what it opened; then a press (pinned) or the pointer resting on it
 * (hover). Throws if it didn't open.
 * @param {import('playwright-core').Page} page @param {'press' | 'hover'} [how]
 */
export async function openNote(page, how = 'press') {
  const trigger = page.locator('[data-method-note]').first()
  await trigger.scrollIntoViewIfNeeded()
  await page.waitForTimeout(250)
  const b = await trigger.boundingBox()
  if (!b) throw new Error('openNote: the note has no box')
  if (how === 'press') await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
  else await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
  await page.waitForTimeout(450)
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') throw new Error(`openNote: the note did not open by ${how}`)
}

/**
 * The method note's checks on one page (F13; Codex #11). Each verdict is named `note …`.
 * - pointer: closed at first; a 150 ms rest opens it (not sooner, and focus does not move); it stays while the pointer
 *   crosses into the panel and rests there; leaving closes it after 300 ms; a press while it is open by hover pins it,
 *   and the pointer leaving then doesn't close it; a second press closes it; a click pins it; a press outside closes
 *   it; a scroll that moves the trigger closes it (the kit's rule), where the main area scrolls;
 * - keyboard: Enter and Space each open it with focus kept on the trigger; Tab then reaches the panel, named, showing
 *   the lines; Esc from the panel or the trigger closes it and puts focus on the trigger;
 * - Esc elsewhere: with focus in a number field and the note open by hover, Esc closes it, focus stays in the field and
 *   the address is unchanged; the same after tabbing on from a pinned note;
 * - touch: a tap opens it and it stays (question 12: whether a hover comes first is reported); a tap outside closes
 *   it; two taps open and close it;
 * - nothing moves: every element's box outside the panel, and every scroller, equal before and after opening;
 * - the lines: the panel shows, line by line, what the parity readers read, and what the page's facts hold;
 * - 375: the panel is inside the window and no wider than the window less 32 px; a note made to scroll in a short
 *   window scrolls by keyboard from the panel, and Esc then puts focus on the trigger;
 * - never in the address.
 * @param {{ prefix?: string, atEnd?: boolean, fieldRole?: 'radio' | 'combobox', browser: import('playwright-core').Browser, base: string, ready: () => boolean, hash: string, scrollHash: string, shortHash?: string, tabsOnward?: number, field: string, lines: (page: import('playwright-core').Page) => Promise<string[]>, verdict: (name: string, ok: boolean, saw: unknown) => void, errors: string[] }} o
 *   prefix (Releases task 10): put after "note " in every verdict's name, e.g. "note arrows: …"; none keeps the names;
 *   atEnd (layout plan, task 4): the note is at the far end of a bar, so its panel shares that end;
 *   fieldRole (Releases task 10): the field's role where the page has no number field (it is focused, not clicked);
 *   hash: the page to check; scrollHash: one whose main area scrolls at 1440x1000; field: the name of a number field
 *   (spinbutton) on the page; lines: the method lines the page's facts hold; shortHash (feedback round 1 task 6): one
 *   whose note is taller than a 375x170 window, where the hash's isn't (Explorer's default note fits); tabsOnward
 *   (task 6): more Tabs past the panel before the second Esc, where the next stop owns Esc (Explorer's chart closes
 *   its own read-out first; explorer-chart.mjs checks that order)
 */
export async function noteChecks(o) {
  const { browser, base } = o
  // Releases task 10 (plan §7): a prefix, so the checks can run once per body without a name appearing twice. With
  // none the names are as before ("note …"), so RNGD vs GPU's and Explorer's saved verdicts keep theirs.
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = o.prefix ? (name, ok, saw) => o.verdict(name.replace(/^note /, `note ${o.prefix}: `), ok, saw) : o.verdict
  /** @param {string} hash @param {{ width?: number, height?: number, touch?: boolean }} [at] */
  const open = async (hash, at = {}) => {
    const context = await browser.newContext({ viewport: { width: at.width ?? 1440, height: at.height ?? 1000 }, hasTouch: !!at.touch })
    const page = await context.newPage()
    page.on('pageerror', (e) => o.errors.push(e.message))
    await page.goto(base + hash)
    await page.waitForFunction(o.ready, null, { timeout: 20000 })
    await page.waitForTimeout(300)
    return page
  }
  /** @param {import('playwright-core').Page} page */
  const note = (page) => page.evaluate(noteInPage)
  /** @param {import('playwright-core').Page} page */
  const centre = async (page, selector = '[data-method-note]') => {
    const b = await page.locator(selector).first().boundingBox()
    if (!b) throw new Error(`${selector}: no box`)
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, box: b }
  }
  // A place to send the pointer away to: the right end of the trigger's row, inside the panel's head, nothing there; for a
  // note at that end (`atEnd`), just before it.
  /** @param {import('playwright-core').Page} page */
  const away = async (page) => {
    const t = await centre(page)
    return { x: o.atEnd ? t.box.x - 80 : (page.viewportSize()?.width ?? 1440) - 48, y: t.y }
  }
  const close = (/** @type {import('playwright-core').Page} */ page) => page.context().close()

  // ---- pointer --------------------------------------------------------------------------------------------------
  {
    const page = await open(o.hash)
    const first = await note(page)
    await page.mouse.move(5, 5)
    // The rest is timed on the page's own clock, held still (tooling task 1b, Codex #8). Timed in real time, a busy
    // machine read a note planted to open after 120 ms as 168 ms and passed it: the page's timers ran late, so "not
    // sooner than 140 ms" could not see an early timer under the lanes' load. Playwright's clock is installed and paused
    // once the page is drawn; the pointer arrives, the clock is moved on by 60 ms, then to 139 ms, and the page is given
    // real time to draw whatever those timers did (the clock stays still meanwhile, so nothing more can fire): the note
    // must still be closed. Then on to 399 ms: it must be open, so it opened before 400 ms (the original bound, "after <
    // 400"; tooling task 2, Codex #8 of 1b: moved on to exactly 400, a note planted to open at 400 ms passed). Load can
    // only delay what the page draws, never move a timer that is not due across the 139 ms line. The clock then runs on
    // with real time for the rest of the checks.
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 1000)
    const t = await centre(page)
    await page.mouse.move(t.x, t.y)
    const expanded = () => page.getAttribute('[data-method-note]', 'aria-expanded')
    await page.clock.runFor(60)
    await page.waitForTimeout(300)
    const at60 = await expanded()
    await page.clock.runFor(79)
    await page.waitForTimeout(600)
    const at139 = await expanded()
    await page.clock.runFor(260)
    await page.waitForFunction(() => document.querySelector('[data-method-note]')?.getAttribute('aria-expanded') === 'true', null, { timeout: 3000 }).catch(() => {})
    const at399 = await expanded()
    await page.clock.resume()
    await page.waitForTimeout(300)
    const rested = await note(page)
    verdict('note closed at first; a 150 ms rest of the pointer opens it, not sooner, and focus does not move', first.expanded === 'false' && !first.shown && at60 === 'false' && at139 === 'false' && at399 === 'true' && rested.expanded === 'true' && rested.shown && rested.focus === 'body', { first: first.expanded, at60, at139, at399, rested: rested.expanded, focus: rested.focus, clock: 'paused, moved on by hand' })
    // Placed under the icon and the words, its edge on the icon's, which is the card's content edge (the trigger's box
    // reaches 8 px further out, room for its ring).
    if (o.atEnd) {
      // At the far end of a bar: the panel ends where the words do, which is the bar's end.
      const end = await page.evaluate(() => {
        const words = document.createRange()
        words.selectNodeContents(/** @type {Element} */ (document.querySelector('[data-method-note]')))
        return { words: words.getBoundingClientRect().right, bar: document.querySelector('[data-method-note]')?.closest('[role="toolbar"]')?.getBoundingClientRect().right ?? -1 }
      })
      verdict('note the open panel sits under the trigger, its end on the words\' and the bar\'s', !!rested.panel && Math.abs(rested.panel.right - end.words) < 0.6 && Math.abs(end.words - end.bar) < 0.6 && rested.panel.top > t.box.y, { panel: rested.panel?.right, ...end })
    } else {
    const edge = await page.evaluate(() => ({ icon: document.querySelector('[data-method-note] svg')?.getBoundingClientRect().left ?? -1, title: document.querySelector('[data-method-note]')?.closest('[data-slot="card-header"]')?.querySelector('h2')?.getBoundingClientRect().left ?? -1 }))
    verdict('note the open panel sits under the trigger, its edge on the icon\'s and the title\'s (the card\'s content edge)', !!rested.panel && Math.abs(rested.panel.left - edge.icon) < 0.6 && Math.abs(edge.icon - edge.title) < 0.6 && rested.panel.top > t.box.y, { panel: rested.panel?.left, icon: edge.icon, title: edge.title })
    }

    // Into the panel, in steps across the gap, and resting there.
    const p = await centre(page, '[data-method-lines]')
    await page.mouse.move(p.x, p.y, { steps: 12 })
    await page.waitForTimeout(700)
    const inPanel = await note(page)
    verdict('note stays open while the pointer crosses into the panel and rests there (700 ms)', inPanel.shown && inPanel.expanded === 'true', { shown: inPanel.shown })

    // Away: still open at 120 ms, closed by 700.
    const a = await away(page)
    await page.mouse.move(a.x, a.y, { steps: 4 })
    await page.waitForTimeout(120)
    const leaving = await note(page)
    await page.waitForTimeout(580)
    const left = await note(page)
    verdict('note leaving the trigger and the panel closes it after 300 ms (open at 120 ms, closed at 700)', leaving.shown && !left.shown && left.expanded === 'false', { at120: leaving.shown, at700: left.shown })

    // Hover open, then a press pins it; the pointer leaving doesn't close it; a second press closes it.
    await page.mouse.move(t.x, t.y)
    await page.waitForTimeout(400)
    const hovered = await note(page)
    await page.mouse.down()
    await page.mouse.up()
    await page.waitForTimeout(150)
    const pressed = await note(page)
    await page.mouse.move(a.x, a.y, { steps: 4 })
    await page.waitForTimeout(800)
    const pinned = await note(page)
    await page.mouse.move(t.x, t.y)
    await page.mouse.down()
    await page.mouse.up()
    await page.waitForTimeout(300)
    const again = await note(page)
    verdict('note a press while it is open by hover pins it (it does not close); the pointer leaving then leaves it open; a second press closes it', hovered.shown && pressed.shown && pinned.shown && pinned.expanded === 'true' && !again.shown && again.expanded === 'false', { hovered: hovered.shown, pressed: pressed.shown, pinnedAfterLeaving: pinned.shown, secondPress: again.shown })

    // A click from elsewhere pins it; a press outside closes it.
    await page.mouse.move(a.x, a.y)
    await page.waitForTimeout(500)
    await page.mouse.click(t.x, t.y)
    await page.mouse.move(a.x, a.y, { steps: 4 })
    await page.waitForTimeout(800)
    const clicked = await note(page)
    await page.mouse.click(a.x, a.y)
    await page.waitForTimeout(300)
    const outside = await note(page)
    verdict('note a click opens it and it stays when the pointer leaves; a press outside closes it; never in the address', clicked.shown && !outside.shown && [first, rested, pinned, clicked, outside].every((x) => x.hash === first.hash), { clicked: clicked.shown, outside: outside.shown, hash: outside.hash })
    await close(page)
  }

  // ---- a scroll that moves the trigger closes it (the kit's rule) -------------------------------------------------
  {
    // A short window, so the main area has room to scroll on every page.
    const page = await open(o.scrollHash, { height: 520 })
    const t = await centre(page)
    await page.mouse.click(t.x, t.y)
    await page.waitForTimeout(300)
    const opened = await note(page)
    const a = await away(page)
    await page.mouse.move(o.atEnd ? 60 : a.x, Math.min(a.y + 120, 500))
    await page.mouse.wheel(0, 200)
    await page.waitForTimeout(400)
    const MAIN = '[data-region="main"] [data-slot="scroll-area-viewport"], [data-region="main"][data-slot="scroll-area-viewport"]'
    const top = () => page.evaluate((sel) => document.querySelector(sel)?.scrollTop ?? -1, MAIN)
    // The wheel here sits in the window's bottom 87 px, where headless Chrome dropped wheels on about half the pages
    // until `launch` gave each window room below its viewport (feedback round 1, wheel-drawer report). It is the wheel
    // that must move the main area: no scripted scroll stands in for it.
    const by = 'wheel'
    const scrolled = await note(page)
    const moved = await top()
    verdict('note a scroll of the main area that moves the trigger closes it (1440x520)', opened.shown && moved > 0 && !scrolled.shown, { opened: opened.shown, mainScrolledTo: moved, by, after: scrolled.shown })
    await close(page)
  }

  // ---- keyboard ---------------------------------------------------------------------------------------------------
  {
    const page = await open(o.hash)
    const want = await o.lines(page)
    const closedText = (await note(page)).text
    /** @type {Record<string, unknown>} */
    const seen = {}
    for (const key of ['Enter', 'Space']) {
      await page.locator('[data-method-note]').focus()
      await page.keyboard.press(key)
      await page.waitForTimeout(300)
      const opened = await note(page)
      await page.keyboard.press('Tab')
      await page.waitForTimeout(150)
      const inPanel = await note(page)
      const name = await page.evaluate(() => {
        const at = document.activeElement
        return `${at?.getAttribute('role')} ${at?.getAttribute('aria-label')}`
      })
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      const escaped = await note(page)
      seen[key] = { opened: opened.shown, focusOnOpen: opened.focus, tabTo: inPanel.focus, name, stillShown: inPanel.shown, rendered: inPanel.rendered, afterEsc: escaped.shown, focusAfterEsc: escaped.focus }
    }
    // Esc from the trigger itself (opened by Enter, focus never left).
    await page.locator('[data-method-note]').focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const fromTrigger = await note(page)
    const ok = ['Enter', 'Space'].every((k) => {
      const s = /** @type {any} */ (seen[k])
      return s.opened && s.focusOnOpen === 'trigger' && s.tabTo === 'panel' && s.name === 'dialog How this is calculated' && s.stillShown && s.rendered.length > 0 && !s.afterEsc && s.focusAfterEsc === 'trigger'
    }) && !fromTrigger.shown && fromTrigger.focus === 'trigger'
    verdict('note Enter and Space each open it, focus kept on the trigger; Tab reaches the panel, a dialog named "How this is calculated", showing its lines; Esc from the panel or the trigger closes it and focuses the trigger', ok, { ...seen, fromTrigger: { shown: fromTrigger.shown, focus: fromTrigger.focus } })
    const rendered = /** @type {any} */ (seen.Enter).rendered
    const norm = (/** @type {string} */ s) => s.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
    verdict('note the panel shows, line by line, what the parity readers read and what the page\'s facts hold', want.length > 0 && JSON.stringify(rendered) === JSON.stringify(closedText) && JSON.stringify(rendered) === JSON.stringify(want.map(norm)), { shown: rendered, read: closedText, facts: want.map(norm) })
    await close(page)
  }

  // ---- Esc with focus elsewhere (Codex #11) -----------------------------------------------------------------------
  {
    const page = await open(o.hash)
    // A number field by default; where a body draws none (Releases' per-batch metrics), another named control, focused
    // (Releases task 10, plan §7).
    const field = page.getByRole(o.fieldRole ?? 'spinbutton', { name: o.field, exact: true })
    if (o.fieldRole) await field.focus()
    else await field.click()
    const before = await note(page)
    const t = await centre(page)
    await page.mouse.move(t.x, t.y)
    await page.waitForTimeout(450)
    const hovered = await note(page)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const escaped = await note(page)
    // A pinned note, then Tab on past the panel: Esc closes it where focus is.
    await page.locator('[data-method-note]').focus()
    await page.keyboard.press('Enter')
    await page.waitForTimeout(250)
    for (let k = 0; k < 2 + (o.tabsOnward ?? 0); k++) await page.keyboard.press('Tab')
    await page.waitForTimeout(150)
    const onward = await note(page)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const escaped2 = await note(page)
    verdict(
      `note Esc with focus outside the note closes it and leaves focus where it is: in a ${o.fieldRole ? `${o.fieldRole} (${o.field})` : 'number field'} with the note open by hover (the address unchanged), and on the control after a pinned note's panel`,
      !['body', 'trigger', 'panel'].includes(before.focus) && !before.inNote && hovered.shown && hovered.focus === before.focus && !escaped.shown && escaped.focus === before.focus && escaped.hash === before.hash &&
        onward.shown && !onward.inNote && onward.focus !== 'body' && !escaped2.shown && escaped2.focus === onward.focus,
      { field: before.focus, hovered: hovered.shown, afterEsc: { shown: escaped.shown, focus: escaped.focus, hashSame: escaped.hash === before.hash }, tabbedOnTo: onward.focus, afterEsc2: { shown: escaped2.shown, focus: escaped2.focus } },
    )
    await close(page)
  }

  // ---- touch (question 12) ----------------------------------------------------------------------------------------
  {
    const page = await open(o.hash, { touch: true })
    await page.evaluate(() => {
      const w = /** @type {any} */ (window)
      w.__events = []
      const t = /** @type {HTMLElement} */ (document.querySelector('[data-method-note]'))
      for (const type of ['pointerenter', 'pointerleave', 'pointerdown', 'click']) t.addEventListener(type, (e) => w.__events.push(`${type}${e instanceof PointerEvent ? `:${e.pointerType}` : ''}`))
    })
    const t = await centre(page)
    const a = await away(page)
    await page.touchscreen.tap(t.x, t.y)
    await page.waitForTimeout(700)
    const tapped = await note(page)
    const events = await page.evaluate(() => /** @type {any} */ (window).__events)
    await page.touchscreen.tap(a.x, a.y)
    await page.waitForTimeout(300)
    const outside = await note(page)
    await page.touchscreen.tap(t.x, t.y)
    await page.waitForTimeout(300)
    const again = await note(page)
    await page.touchscreen.tap(t.x, t.y)
    await page.waitForTimeout(300)
    const twice = await note(page)
    verdict('note a touch tap opens it and it stays (700 ms); a tap outside closes it; a second tap on the trigger closes it', tapped.shown && !outside.shown && again.shown && !twice.shown, { tapped: tapped.shown, events, outside: outside.shown, again: again.shown, twice: twice.shown })
    await close(page)
  }

  // ---- nothing moves when it opens --------------------------------------------------------------------------------
  {
    /** @type {unknown[]} */
    const seen = []
    for (const how of ['hover', 'press']) {
      const page = await open(o.hash)
      await page.mouse.move(5, 5)
      const before = await page.evaluate(boxesInPage)
      const t = await centre(page)
      if (how === 'hover') {
        await page.mouse.move(t.x, t.y)
        await page.waitForTimeout(500)
      } else {
        await page.locator('[data-method-note]').focus()
        await page.keyboard.press('Enter')
        await page.waitForTimeout(400)
      }
      const opened = await note(page)
      const after = await page.evaluate(boxesInPage)
      const moved = before.boxes.filter((b, i) => after.boxes[i] !== b).length
      // Focus by script shows the trigger's ring, which changes no box.
      seen.push({ how, shown: opened.shown, boxes: before.boxes.length, same: before.boxes.length === after.boxes.length, moved, scrolls: JSON.stringify(before.scrolls) === JSON.stringify(after.scrolls) })
      await close(page)
    }
    verdict('note nothing on the page moves when it opens, by hover or by Enter: every element\'s box outside the panel, and every scroller, equal before and after', seen.every((s) => /** @type {any} */ (s).shown && /** @type {any} */ (s).same && /** @type {any} */ (s).moved === 0 && /** @type {any} */ (s).scrolls), seen)
  }

  // ---- 375 --------------------------------------------------------------------------------------------------------
  {
    const page = await open(o.hash, { width: 375, height: 800 })
    await page.locator('[data-method-note]').scrollIntoViewIfNeeded()
    await page.waitForTimeout(200)
    const t = await centre(page)
    await page.mouse.click(t.x, t.y)
    await page.waitForTimeout(400)
    const opened = await note(page)
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    await close(page)
    const p = opened.panel
    verdict('note at 375 the panel is inside the window and no wider than the window less 32 px; the page no wider than the window', opened.shown && !!p && p.left >= 0 && p.right <= 375 && p.width <= 375 - 32 + 0.5 && width <= 375, { panel: p, pageWidth: width })

    // A short window (the notes are a few lines), so the panel scrolls inside itself (Codex #11): opened by keyboard, Tab to the panel, the arrow
    // and page keys scroll it, it stays open, and Esc puts focus on the trigger.
    const short = await open(o.shortHash ?? o.hash, { width: 375, height: 170 })
    await short.locator('[data-method-note]').focus()
    await short.keyboard.press('Enter')
    await short.waitForTimeout(300)
    await short.keyboard.press('Tab')
    await short.waitForTimeout(150)
    const inPanel = await note(short)
    await short.keyboard.press('PageDown')
    await short.keyboard.press('ArrowDown')
    await short.waitForTimeout(300)
    const scrolled = await note(short)
    await short.keyboard.press('Escape')
    await short.waitForTimeout(300)
    const escaped = await note(short)
    await close(short)
    verdict('note in a 375x170 window the panel scrolls inside itself: focused by Tab, scrolled by the keys while staying open; Esc then focuses the trigger', inPanel.focus === 'panel' && !!inPanel.scroll && inPanel.scroll.height > inPanel.scroll.client && !!scrolled.scroll && scrolled.scroll.top > 0 && scrolled.shown && !escaped.shown && escaped.focus === 'trigger', { focus: inPanel.focus, scroll: inPanel.scroll, after: scrolled.scroll, escaped: { shown: escaped.shown, focus: escaped.focus } })
  }
}

// ---- Explorer's chart bar --------------------------------------------------------------------------------------------

/**
 * Opens Explorer's Server power popover on the chart bar, if it is not open (layout plan, task 1): its fields are drawn
 * only while it is. It closes on Escape, on a press outside and on a scroll that moves its button.
 * @param {import('playwright-core').Page} page
 */
export async function openPower(page) {
  const button = page.locator('[role="toolbar"][aria-label="Chart controls"] [data-control="power"]')
  if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
  await page.getByRole('dialog', { name: 'Server power' }).waitFor({ state: 'visible', timeout: 5000 })
}

/**
 * In the page: every "·" a reader sees or hears (the designer, 22 Dec; layout plan task 2): the title, each text, each
 * spoken name, description and tooltip, each field's value, and what a style writes. Each as "where: words".
 * @returns {string[]}
 */
export function dotsInPage() {
  /** @type {Set<string>} */
  const dots = new Set()
  const say = (/** @type {string} */ where, /** @type {string | null | undefined} */ words) => {
    if (words && /[·•∙⋅‧・]/.test(words)) dots.add(`${where}: ${words.trim().slice(0, 120)}`)
  }
  say('the page title', document.title)
  for (const e of document.body.querySelectorAll('*')) {
    if (e.matches('script, style')) continue
    const tag = e.tagName.toLowerCase()
    for (const n of e.childNodes) if (n.nodeType === 3) say(`${tag} text`, n.textContent)
    for (const a of e.attributes) if (/^(aria-(?!labelledby|describedby|controls|owns)|title$|alt$|placeholder$|value$|label$)/.test(a.name)) say(`${tag} ${a.name}`, a.value)
    if (e instanceof HTMLInputElement) say('input value', e.value)
    for (const part of ['::before', '::after']) say(`${tag} ${part}`, getComputedStyle(e, part).content)
  }
  return [...dots]
}
