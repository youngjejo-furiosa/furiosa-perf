/// <reference lib="dom" />
// `npm run shots`: the pictures of plan section 5, into .local/shots/final/, from the same local sites as
// `npm run parity` (the npm script builds and assembles the new site first). Each picture is at 1440 px wide unless
// its name says otherwise. Servers and browser are closed on every exit. The live portal plays no part.
//
// Servers: the old viewer's site, the new site, and the new site again with its data/ folder refused (for the failed
// data load), each on its own fixed port.
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { launch, needSites, PORTAL, run, serve, SITE_NEW, SITE_OLD } from './harness.mjs'

const PORT_OLD = 5183
const PORT_NEW = 5184
const PORT_NO_DATA = 5185
const OUT = join(PORTAL, '.local', 'shots', 'final')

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
    await page.screenshot({ ...options, path })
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
  ]
  const onDisk = new Set(readdirSync(OUT))
  const absent = expected.filter((name) => !onDisk.has(name))
  console.log(absent.length ? `\nFAIL: not made: ${absent.join(', ')}` : `\n${made.length} pictures in ${OUT}`)
  return absent.length ? 1 : 0
})
