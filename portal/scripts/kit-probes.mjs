/// <reference lib="dom" />
// What the pinned kit does for a reader, where 0.1.0 fell short (kit 0.1.2 strategy, task U0). Seven probes, each
// saying what should be true; on kit 0.1.0 each fails for its known reason, and kit 0.1.2's changelog says it fixed
// each. Once they pass they stay as checks: a kit release that undoes a fix fails here.
//
//   number     `1e2` typed into Rack power writes 100 (0.1.0: 12; K41), and "6,5" typed into RNGD's server power
//              writes 6.5 (0.1.0: 65; K55). Two verdicts
//   legend     at 375 px no legend name passes its chart's edge: Pick runs… with six runs, Image + text with its
//              text-only lines, and the rack chart with the formula panel (K40)
//   empty      at 375 px the chart's empty words stay inside the chart and clear of its ticks, `#explorer?y=custom` (K42)
//   ring       the run drawer opened from the keyboard: the focused panel's outline is the kit's ring colour, 2 px,
//              not the browser's own ring (K34)
//   controls   no tab names a panel that isn't there: the page tabs on Explorer and Run details, and Data's tabs (K25)
//   pointer    a Select opened from the keyboard under a resting pointer keeps the chosen option active, not the one
//              under the pointer (K26; .local/shape-picker-hover.mjs)
//
//   node scripts/kit-probes.mjs                 every probe, on the Vite dev server (5181)
//   node scripts/kit-probes.mjs --base <url>    against a site already served (`npm run checks` passes it once the
//                                               probes are in checks-list.mjs: added with the kit bump, as on 0.1.0
//                                               they fail by design)
//   node scripts/kit-probes.mjs --only ring     only the probes named, comma-separated
import { partsAsked } from './gate-lib.mjs'
import { explorerApp, launch, openPower, printVerdict, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PICKS =
  '#explorer?model=s3-picks&view=runs&newest=off&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300~RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300~RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--max-num-seqs-64--202611240300~H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300~RNGD_4_furiosa-llm_2026.1.0--baseline--text--s3-picks--202601010300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300&b=8'
const IMAGE = '#explorer?task=image-text'
const RACK = '#explorer?task=image-text&model=s4-image&y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.4=1&rackview=show'
// A run with eight shapes, so the Shape list is long enough to open under the pointer; and a Text run for Run details.
const MANY = 'H100-80GB-HBM3_1_vllm_0.11.0--baseline--embedding--bge-m3--202610010300'
const TEXT_RUN = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300'

async function main() {
  const args = process.argv.slice(2)
  const parts = partsAsked(args, ['number', 'legend', 'empty', 'ring', 'controls', 'pointer'])
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {string[]} */
  const errors = []
  const open = async (/** @type {string} */ hash, width = 1440, height = 900) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(`${hash}: ${e.message}`))
    await page.goto(app.base + hash)
    return page
  }
  const drawn = async (/** @type {Page} */ page) => {
    await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(400)
  }

  // ---- number: a kit NumberField reads 1e2 and a lone decimal comma ---------------------------------------------------
  if (parts.includes('number')) {
    for (const [label, typed, key, want, ask] of /** @type {const} */ ([
      ['Rack power', '1e2', 'rack', '100', 'K41'],
      ['RNGD', '6,5', 'kw_rngd', '6.5', 'K55'],
    ])) {
      // Both fields are in Server power's popover on the chart bar, rack power while the rack chart is on.
      const page = await open('#explorer?rackview=show')
      await drawn(page)
      const before = await page.evaluate(() => location.hash)
      await openPower(page)
      const field = page.getByRole('spinbutton', { name: label, exact: true })
      await field.fill(typed)
      await field.press('Enter')
      await page.waitForFunction((b) => location.hash !== b, before, { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(300)
      const written = await page.evaluate((k) => new URLSearchParams(location.hash.split('?')[1] ?? '').get(k), key)
      await page.close()
      verdict(`number "${typed}" typed into ${label === 'RNGD' ? "RNGD's server power" : label} and left with Enter writes ${key}=${want} (${ask})`, written === want, { typed, written })
    }
  }

  // ---- legend: at 375 px every legend name inside its chart ---------------------------------------------------------
  if (parts.includes('legend')) {
    /** @type {Record<string, unknown>} */
    const seen = {}
    let names = 0
    for (const [what, hash] of [['Pick runs… with six runs', PICKS], ['Image + text with its text-only lines', IMAGE], ['the rack chart and the formula panel', RACK]]) {
      const page = await open(/** @type {string} */ (hash), 375, 812)
      await drawn(page)
      if (hash === RACK) await page.waitForFunction(() => !!document.querySelector('[data-rack] [data-slot="bar-chart"] svg'), null, { timeout: 15000 })
      await page.waitForTimeout(300)
      const r = await page.evaluate(() =>
        [...document.querySelectorAll('svg [class*="-legend-name"]')].map((t) => {
          const svg = /** @type {SVGSVGElement} */ (t.closest('svg')).getBoundingClientRect()
          const b = t.getBoundingClientRect()
          return { name: t.textContent ?? '', past: Math.round(Math.max(b.right - svg.right, svg.left - b.left) * 10) / 10 }
        }),
      )
      await page.close()
      names += r.length
      seen[/** @type {string} */ (what)] = { names: r.length, past: r.filter((x) => x.past > 0.5) }
    }
    const ok = names > 0 && Object.values(seen).every((s) => /** @type {any} */ (s).names > 0 && /** @type {any} */ (s).past.length === 0)
    verdict('legend at 375 px no legend name passes its chart\'s edge: Pick runs… with six runs, Image + text with its text-only lines, the rack chart (K40)', ok, seen)
  }

  // ---- empty: at 375 px the empty words inside the chart, clear of the ticks ----------------------------------------
  if (parts.includes('empty')) {
    const page = await open('#explorer?y=custom', 375, 812)
    await drawn(page)
    const r = await page.evaluate(() => {
      const empty = document.querySelector('[data-facts] svg .ui-pareto-chart-empty')
      if (!empty) return null
      const svg = /** @type {SVGSVGElement} */ (empty.closest('svg')).getBoundingClientRect()
      const b = empty.getBoundingClientRect()
      const hit = (/** @type {DOMRect} */ a, /** @type {DOMRect} */ c) => a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom
      const ticks = [...(empty.closest('svg')?.querySelectorAll('text[class*="-tick"]') ?? [])]
      return {
        text: empty.textContent,
        inside: b.left >= svg.left - 0.5 && b.right <= svg.right + 0.5,
        box: [Math.round(b.left), Math.round(b.right)],
        chart: [Math.round(svg.left), Math.round(svg.right)],
        ticks: ticks.length,
        overTicks: ticks.filter((t) => hit(b, t.getBoundingClientRect())).map((t) => t.textContent),
      }
    })
    await page.close()
    verdict('empty at 375 px the chart\'s empty words (#explorer?y=custom) stay inside the chart and clear of its ticks (K42)', !!r && r.inside && r.overTicks.length === 0, r)
  }

  // ---- ring: the drawer opened from the keyboard shows the kit's ring -----------------------------------------------
  if (parts.includes('ring')) {
    const page = await open('#explorer')
    await drawn(page)
    await page.mouse.move(1, 899)
    await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('[data-chart-caption] [data-caption="compared"] a')).focus({ preventScroll: true }))
    await page.keyboard.press('Enter')
    await page.waitForFunction(() => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open), null, { timeout: 10000 })
    await page.waitForTimeout(600)
    const r = await page.evaluate(() => {
      const a = /** @type {HTMLElement | null} */ (document.activeElement)
      const s = a ? getComputedStyle(a) : null
      // The kit's ring colour, resolved by the browser as a colour, as the outline's is.
      const probe = document.createElement('span')
      probe.style.color = 'var(--ui-color-focus-ring)'
      a?.appendChild(probe)
      const ring = getComputedStyle(probe).color
      probe.remove()
      return {
        focused: a ? `${a.tagName.toLowerCase()}.${[...a.classList].join('.')}` : null,
        inDrawer: !!a?.closest('dialog.run-drawer'),
        outline: s ? { style: s.outlineStyle, width: s.outlineWidth, color: s.outlineColor, offset: s.outlineOffset } : null,
        ring,
      }
    })
    await page.close()
    const o = r.outline
    verdict('ring the run drawer opened from the keyboard: focus in the drawer, its outline the kit\'s ring colour, solid, 2 px, not the browser\'s own ring (K34)',
      r.inDrawer && !!o && o.style === 'solid' && o.width === '2px' && o.color === r.ring, r)
  }

  // ---- controls: every tab's aria-controls names an element that is there -------------------------------------------
  if (parts.includes('controls')) {
    /** @type {Record<string, unknown>} */
    const seen = {}
    let tabs = 0
    for (const hash of ['#explorer', `#run?id=${TEXT_RUN}`, '#data']) {
      const page = await open(hash)
      await page.waitForSelector('[role="tab"]')
      if (hash === '#data') await page.waitForSelector('[role="tablist"][aria-label="Download by"]', { timeout: 15000 })
      await page.waitForTimeout(400)
      const r = await page.evaluate(() =>
        [...document.querySelectorAll('[role="tab"]')].map((t) => ({ tab: t.textContent, controls: t.getAttribute('aria-controls') })).map((t) => ({ ...t, there: t.controls === null || !!document.getElementById(t.controls) })),
      )
      await page.close()
      tabs += r.length
      seen[hash.split('?')[0] ?? hash] = { tabs: r.length, missing: r.filter((t) => !t.there).map((t) => `${t.tab} → ${t.controls}`) }
    }
    verdict('controls no tab names a panel that isn\'t there: the page tabs on Explorer and Run details, and Data\'s tabs (K25)', tabs > 0 && Object.values(seen).every((s) => /** @type {any} */ (s).missing.length === 0), seen)
  }

  // ---- pointer: a Select opened by keys under a resting pointer keeps the keys' option -------------------------------
  if (parts.includes('pointer')) {
    /** @type {unknown[]} */
    const seen = []
    for (let i = 0; i < 2; i++) {
      const page = await open(`#run?id=${MANY}`)
      await page.waitForSelector('[role="combobox"]', { timeout: 15000 })
      const t = page.getByRole('combobox', { name: 'Shape' })
      await t.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await page.waitForTimeout(200)
      const box = await t.boundingBox()
      // Where the list will open: under the trigger, a few options down.
      if (box) await page.mouse.move(box.x + 100, box.y + box.height + 150)
      const chosen = (await t.textContent())?.trim() ?? ''
      await t.focus()
      await page.keyboard.press('Enter')
      await page.waitForSelector('[role="listbox"][data-state="open"]')
      await page.waitForTimeout(300)
      const active = await page.evaluate(() => {
        const trigger = document.querySelector('[role="combobox"][aria-expanded="true"]')
        const id = trigger?.getAttribute('aria-activedescendant')
        return id ? (document.getElementById(id)?.textContent?.trim() ?? null) : null
      })
      const under = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[role="option"]')?.textContent?.trim() ?? null, { x: (box?.x ?? 0) + 100, y: (box?.y ?? 0) + (box?.height ?? 0) + 150 })
      await page.close()
      seen.push({ chosen, active, under })
    }
    verdict('pointer a Select opened from the keyboard under a resting pointer keeps the chosen option active, not the one under the pointer (Run details\' Shape, twice; K26)',
      seen.every((s) => { const x = /** @type {{ chosen: string, active: string | null, under: string | null }} */ (s); return !!x.active && x.active === x.chosen && x.under !== null && x.under !== x.chosen }), seen)
  }

  verdict('no page error in the probes', errors.length === 0, errors)
  return failed ? 1 : 0
}

await run(main)
