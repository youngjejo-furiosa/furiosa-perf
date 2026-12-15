/// <reference lib="dom" />
// What `npm run parity` and `npm run shots` share: static servers on fixed ports for the two site folders, one
// headless Chrome, and a stop that closes all of them, also when a script fails or is interrupted.
//
// The servers are Node's own http module, in this process, so nothing outlives the script: a port already taken is
// an error (no other port is tried, as Vite's strictPort), and every server and the browser are closed by `stop`.
import { chmodSync, createReadStream, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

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
 * Serves a folder on 127.0.0.1:<port>. Fails if the port is taken.
 * @param {string} folder
 * @param {number} port
 * @param {{ refuse?: RegExp }} [options] paths answered with 404, e.g. /^\/data\// for a site whose data is missing
 * @returns {Promise<string>} the base address, ending in "/"
 */
export async function serve(folder, port, options = {}) {
  if (!existsSync(join(folder, 'index.html'))) throw new Error(`no index.html in ${folder}`)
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
 * `classicScrollbars`: scroll bars as Windows draws them, and macOS with a mouse: always shown, taking room beside
 * the content. Playwright starts headless Chrome with `--hide-scrollbars`, so that switch is left out. That is enough
 * on Windows and Linux, but not on macOS: there every Chrome follows the system's "Show scroll bars", and its default,
 * Automatic, draws overlay scroll bars (no room taken) while no mouse is attached (B2 task 2 found four checks failing
 * on unchanged code for that reason). So on macOS this Chrome is started through a wrapper that passes the
 * per-process default `-AppleShowScrollBars Always`: classic scroll bars for this Chrome only, with no system or
 * Chrome setting changed. Playwright refuses a bare `-Key Value` pair among its `args` (it reads one as a page to
 * open), hence the wrapper, written to a temporary folder and removed by `stop` (B2 task 3).
 *
 * Whether classic scroll bars took effect is still for the check to measure (a scrolling box's gutter): a Chrome found
 * elsewhere than macOS's usual place, or `PORTAL_CHROME` naming the wrong file, gives no wrapper, and a check that
 * needs classic scroll bars then prints SKIP with its reason (slice 5 task 2; B2 task 3).
 * @param {{ classicScrollbars?: boolean }} [options]
 */
export async function launch(options = {}) {
  /** @type {import('playwright-core').LaunchOptions} */
  const how = { channel: 'chrome', headless: true }
  if (options.classicScrollbars) {
    how.ignoreDefaultArgs = ['--hide-scrollbars']
    const chrome = process.env.PORTAL_CHROME ?? MAC_CHROME
    if (process.platform === 'darwin' && existsSync(chrome)) {
      const folder = mkdtempSync(join(tmpdir(), 'portal-classic-chrome-'))
      stops.push(async () => rmSync(folder, { recursive: true, force: true }))
      const wrapper = join(folder, 'chrome')
      writeFileSync(wrapper, classicChromeWrapper(chrome))
      chmodSync(wrapper, 0o755)
      delete how.channel
      how.executablePath = wrapper
    }
  }
  const browser = await chromium.launch(how)
  stops.push(() => browser.close())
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
  return `#!/bin/sh\nexec '${chrome.replaceAll("'", "'\\''")}' "$@" -AppleShowScrollBars Always\n`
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
    code = 1
  } finally {
    await stop()
  }
  process.exit(interrupted ? 130 : code)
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
  return { base: 'http://127.0.0.1:5181/', load: (path) => dev.ssrLoadModule(path), served: 'dev' }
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
      out += m ? `. The multiple on the chart compares ${m[1]} with ${m[2]}` : t
      skipping = true
      continue
    }
    out += p.text
  }
  return out
}

/**
 * Line 1 as this check works it out from what the page resolved (the plan's Codex review, #5): model · task · shape,
 * the task by its chip's name and an image shape as the Shape control names it ("768/1024 · 512² image").
 * @param {{ model?: string, task?: string, shape?: string }} r
 */
export function lineOneOf(r) {
  const task = { text: 'Text', 'image-text': 'Image + text', embedding: 'Embedding', rerank: 'Rerank' }[r.task ?? ''] ?? r.task
  let shape = r.shape
  if (shape !== undefined) {
    const [pair = '', img = ''] = shape.split('#')[0]?.split('@') ?? []
    const m = /^(\d+)x(\d+)$/.exec(img)
    shape = img ? `${pair} · ${m ? (m[1] === m[2] ? `${m[1]}²` : `${m[1]}×${m[2]}`) : img} image` : pair
  }
  return [r.model, task, shape].filter((x) => x !== undefined && x !== '').join(' · ')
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

const SCALED = ' · per 8-card server'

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
  else if (drawn.resolved.scale === '8card' && !title.endsWith(SCALED)) say('title', title, `a title ending "${SCALED}" (the page scales)`)
  else if (drawn.resolved.scale !== '8card' && title.endsWith(SCALED)) say('title', title, 'no per 8-card server (the page does not scale)')
  if (plainSpaces(drawn.lines[0] ?? '') !== blob.lines[0]) say('line 1 under the title', drawn.lines[0] ?? null, blob.lines[0])
  const one = lineOneOf(drawn.resolved)
  if (one !== blob.lines[0]) out.push(`line 1, as worked out from the address: ${JSON.stringify(one)}, the blob's ${JSON.stringify(blob.lines[0])}`)
  if (plainSpaces(drawn.headText) !== `${title}${blob.lines[0]}`) out.push(`the head holds more than the title and line 1: ${JSON.stringify(drawn.headText)}`)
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
      headText: header?.textContent ?? '',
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
 * The window height for a tall picture or measure (F25): the bar plus the longer region; with no regions, the document.
 * Rounded up, and never more than `cap` (Chrome's pictures stop near 16,384 px).
 * @param {{ bar: number, regions: readonly number[], document: number }} m
 * @param {number} [cap]
 */
export function tallHeight(m, cap = 16000) {
  const h = m.regions.length ? m.bar + Math.max(...m.regions) : m.document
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
      const regions = r.mainIsDocument ? [] : [r.main, r.column].filter(Boolean).map((e) => e.scrollHeight)
      return { bar: r.bar ? r.bar.getBoundingClientRect().height : 0, regions, document: document.documentElement.scrollHeight }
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
 * The height a whole-page picture of the page needs (F25): the bar plus the longer region, or the document's height
 * when the page has no regions (below 60rem, and the old viewer).
 * @param {import('playwright-core').Page} page
 */
export async function wholeHeight(page) {
  const m = await page.evaluate(`(() => {
    const r = (${regionsInPage.toString()})()
    const regions = r.mainIsDocument ? [] : [r.main, r.column].filter(Boolean).map((e) => e.scrollHeight)
    return { bar: r.bar ? r.bar.getBoundingClientRect().height : 0, regions, document: document.documentElement.scrollHeight }
  })()`)
  return tallHeight(/** @type {any} */ (m), Infinity)
}
