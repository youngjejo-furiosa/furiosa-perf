// What `npm run parity` and `npm run shots` share: static servers on fixed ports for the two site folders, one
// headless Chrome, and a stop that closes all of them, also when a script fails or is interrupted.
//
// The servers are Node's own http module, in this process, so nothing outlives the script: a port already taken is
// an error (no other port is tried, as Vite's strictPort), and every server and the browser are closed by `stop`.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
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
 * the content. Playwright starts headless Chrome with `--hide-scrollbars`; without it this Chrome draws classic ones.
 * (Overlay scroll bars, which take no room, are a page's `isMobile` context.) A check that relies on either says so
 * by measuring a scrolling box's gutter (slice 5 task 2).
 * @param {{ classicScrollbars?: boolean }} [options]
 */
export async function launch(options = {}) {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    ...(options.classicScrollbars ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {}),
  })
  stops.push(() => browser.close())
  return browser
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

/** The site folders both scripts need, or a message saying how to make them. */
export function needSites() {
  if (!existsSync(join(SITE_OLD, 'data', 'index.json'))) throw new Error(`no reference site at ${SITE_OLD}; run \`npm run site:old\``)
  if (!existsSync(join(SITE_NEW, 'index.html'))) throw new Error(`no assembled site at ${SITE_NEW}; run \`npm run site\``)
}
