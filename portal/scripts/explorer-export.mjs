/// <reference lib="dom" />
// Export on the page (slice 4, plan task 11; D71-D76): the Export menu, Batches' "Export CSV", the files they save and
// the toasts. Every file is caught as the browser downloads it and read back. Run by `npm run checks` against the
// assembled site; on its own, against the Vite dev server on 5181 (harness.mjs explorerApp). Exit 1 on any FAIL.
//
//   guard     the kit's drawing has the shape the copy relies on (export/copy-drawing.ts DRAWING, read from the source):
//             one chart svg with a curve, one bar svg with a bar on the rack chart
//   menu      on the default view each of the four items works by pointer and by keyboard (Enter, the arrows), the
//             menu is named "Export", and focus is back on the Export button after each; the button shows a ring
//   svg       the SVG parses, its three lines are the screen's character for character, one curve per line drawn with
//             the stroke its line has on the page, no var( or currentColor anywhere; drawn alone in a blank page. The
//             chart bar above the title (chart controls placement, option A, 14 Dec) is not in it: none of its words
//   png       the PNG is twice the picture's size each way, and not one flat colour; made also when the theme's font
//             files are missing
//   size      the picture has one size at 1440, 900 and 375 px windows, with and without the rack chart (Codex 12)
//   csv       "Table as CSV" and "Export CSV" save the same bytes; the cells are the table's, unrounded: each equal to
//             the chart blob's value and, rounded, to the cell shown; a failed batch "failed"
//   csvpower  (follow-up, 14 Dec; portal-orch) with Batches on TPS per kW under a Y that divides by no server power,
//             the CSV's line 3 names the server power in use, which the screen's does not; lines 1 and 2 are the screen's
//   link      Copy link copies the address, absolute; opened fresh it draws the same page; in Pick runs… the link to
//             these exact runs; "Link copied" is said in a polite toast
//   blocked   a clipboard that refuses, and a page with no clipboard, say so in a toast
//   toast     the toast is reached from the keyboard and its Dismiss works by Enter; focus stays on Export meanwhile
//   loading   while the run files load the three file items are disabled and the menu says why; "Export CSV" is
//             disabled. Codex 14: in Pick runs…, while a third ticked run loads, the same; nothing is saved by a click
//             then; once it is in, the files hold three runs
//   inert     Codex 17: while a picture is being made (its font files held back), the copy off the screen is inert and
//             hidden: Tab never lands in it, and the chart is named once in the accessibility tree
//   releases  every drawn release's version is in the text of the five-release file (legend or lines), SVG and PNG
//   rack      the rack file holds the rack column's heading, lines, note and one bar per run
//   empty     (task 12) where the chart draws nothing (a parameter missing; every value at or below zero on a log
//             axis, which the kit leaves off), the two picture items are disabled and the menu says "No measured point to
//             draw."; the CSV item is not
//   exact     (task 12; D77) "Copy link to these exact runs" writes this slice's keys, defaults included: yscale,
//             scale, rackview, rack, overlay on Image + text, fy and fname when Y is custom (and its parameters); opened
//             fresh in another window it draws the same runs, points, options, rack bars, formula and parameters
//   race      (task 13; the slice's code review, finding 2) a picture asked for on Output TPS, then Y changed to Power
//             while it waits (document.fonts.ready held): no file is saved whose words say one chart and whose drawing
//             shows the other; the picture is either refused with its toast or wholly of one chart
//   gate      (task 12) the slice's own gate (plan section 6) on eight addresses: the fresh default, Best per side,
//             Across releases with three releases, Pick runs… with four runs and a reference, the rack chart, a custom
//             formula with parameters, Image + text with its text-only lines, Output TPS per 8-card server. The SVG and
//             the PNG are saved as the reader saves them; the SVG, read on its own, names the model, task and shape;
//             every run's hardware and count, backend and version; the multiple or change with the SLO it was read at,
//             or why there is none; every run's day (Across releases: its first and last) and "data as of"; and what
//             the figures depend on (server power, rack power, the formula and its parameters, image tokens, the
//             scaling). Its three lines equal the screen's, character for character. The PNG is twice its size and not
//             one colour; with --shots both are kept for the orchestrator to read without the page
//   pooling   (slice 8 task 6; D162) Embedding and Rerank: seven views saved each way. The picture's head, conditions,
//             legend, line colours and notes are the page's, no control's words in it; the E2EL limit's line, the portal's
//             own drawing, is in it at its value by the file's own ticks, and no picture is saved without it; the CSV's
//             cells are the served file's (source-oracle.testing.ts); the names; when each item is off and why; one
//             picture at 1440 and 375; Copy link; no "·"
//
//   node scripts/explorer-export.mjs [--base <url>] [--only menu,svg] [--shots dir]
//   --shots also saves task 11's pictures and the exported files into dir.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { partsAsked } from './gate-lib.mjs'
import { explorerApp, fullShot, launch, printVerdict, readBasis, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').BrowserContext} Context */

const PICKS = 'model=s3-picks&scen=1024%2F1024'
const P_RNGD = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300'
const P_H100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
const P_RTX = 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300'
/** One CSV row's cells: a cell with a comma in it (a run's name) is quoted, a quote inside it doubled. @param {string} line @returns {string[]} */
const csvCells = (line) => [...line.matchAll(/(?<=^|,)(?:"((?:[^"]|"")*)"|([^,]*))(?=,|$)/g)].map((m) => (m[1] === undefined ? (m[2] ?? '') : m[1].replace(/""/g, '"')))
const picks = (/** @type {string[]} */ ids) => `#explorer?${PICKS}&view=runs&on=${ids.map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(P_RTX)}`
const RELEASES = '#explorer?model=s3-releases&view=releases'
const RACK = '#explorer?rackview=show'
const CUSTOM = '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1'
const FAILED = '#explorer?model=explorer-same-count'
const FIVE_TTFT = '#explorer?model=s3-releases&view=releases&table=ttft50'
// The slice's own gate (task 12): eight addresses, each with the words its figures depend on.
const P4 = ['RNGD_4_furiosa-llm_2026.4.0', 'RNGD_2_furiosa-llm_2026.3.0', 'H100-80GB-HBM3_1_vllm_0.12.0', 'RTX-PRO-6000_2_vllm_0.12.0'].map((r) => `${r}--baseline--text--s3-picks--${r.startsWith('RNGD_2') ? '202609150300' : r.startsWith('RNGD') ? '202611240300' : '202611250300'}`)
// Task 12, D77: two Pick runs… addresses with this slice's keys away from their defaults.
const I4 = (/** @type {string} */ r) => `${r}--baseline--image-text--s4-image--${r.startsWith('RNGD') ? '202611240300' : '202611250300'}`
const EXACT = [
  { name: 'text', hash: `#explorer?${PICKS}&view=runs&on=${[P_RNGD, P_H100, P_RTX].map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(P_RTX)}&y=out&scale=8card&yscale=log&rackview=show&rack=13`, keys: { yscale: 'log', scale: '8card', rackview: 'show', rack: '13' }, absent: ['overlay', 'fy', 'fname'] },
  { name: 'image-custom', hash: `#explorer?task=image-text&model=s4-image&view=runs&on=${[I4('RNGD_4_furiosa-llm_2026.4.0'), I4('RTX-PRO-6000_4_vllm_0.12.0')].map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(I4('RTX-PRO-6000_4_vllm_0.12.0'))}&overlay=text&y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.4=1`, keys: { overlay: 'text', fy: 'out * a', fname: 'Tokens per dollar', 'p.a.RNGD.4': '2', 'p.a.RTX-PRO-6000.4': '1', yscale: 'linear', scale: 'measured', rackview: 'hide', rack: '15' }, absent: [] },
  // Every key of this slice absent from the address: the link writes each default (overlay on Image + text, and the
  // default formula and its name while Y is custom), so it cannot change if a default does.
  { name: 'image-defaults', hash: `#explorer?task=image-text&model=s4-image&view=runs&on=${[I4('RNGD_4_furiosa-llm_2026.4.0'), I4('RTX-PRO-6000_4_vllm_0.12.0')].map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(I4('RTX-PRO-6000_4_vllm_0.12.0'))}&y=custom&p.a.RNGD.4=3&p.a.RTX-PRO-6000.4=6.5`, keys: { overlay: 'total', fy: 'out / n * 8 / a', fname: 'Custom', yscale: 'linear', scale: 'measured', rackview: 'hide', rack: '15' }, absent: [] },
]
/** @type {{ name: string, hash: string, musts: string[], view?: string }[]} */
const GATE = [
  { name: '1-default', hash: '#explorer', musts: ['Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.'] },
  { name: '2-best-per-side', hash: '#explorer?counts=best', musts: ['Server power:'] },
  { name: '3-across-releases-three', hash: '#explorer?view=releases', musts: ['Server power:'], view: 'releases' },
  { name: '4-pick-runs-four-reference', hash: `#explorer?${PICKS}&view=runs&on=${P4.map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(P4[3] ?? '')}`, musts: ['Server power:'] },
  { name: '5-rack-chart', hash: '#explorer?rackview=show&rack=13', musts: ['Rack power: 13 kW.', 'Server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.', 'Users per rack at 20 tok/s per user', '13 kW rack'] },
  { name: '6-custom-formula', hash: CUSTOM, musts: ['Tokens per dollar', 'Formula: y = out * a.', 'Parameter a: RNGD ×4 = 2, RTX PRO 6000 ×2 = 1.'] },
  { name: '7-image-text', hash: '#explorer?task=image-text&model=s4-image', musts: ['768/1024 with a 512² image', 'Image tokens per request: RNGD ×4: 280; RTX PRO 6000 ×4: 276.', 'Paler lines:', 'text only'] },
  { name: '8-output-tps-per-8-card', hash: '#explorer?y=out&scale=8card', musts: ['per 8-card server', 'Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).'] },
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
  const shotsArg = arg('--shots')
  const shots = shotsArg ? resolve(shotsArg) : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const parts = partsAsked(args, ['guard', 'menu', 'svg', 'png', 'size', 'csv', 'csvpower', 'link', 'blocked', 'toast', 'loading', 'inert', 'releases', 'rack', 'empty', 'exact', 'race', 'gate', 'pooling'])
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  const app = await explorerApp(args)
  const { DRAWING } = await app.load('/src/export/copy-drawing.ts')
  const browser = await launch()
  /** @type {string[]} */
  const errors = []

  /** A fresh window, its clipboard writes kept in window.__copied (or refused, or absent). */
  const context = async (width = 1440, clipboard = /** @type {'keep' | 'refuse' | 'none'} */ ('keep')) => {
    const ctx = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true })
    await ctx.addInitScript((mode) => {
      Object.assign(window, { __copied: [] })
      if (mode === 'none') Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
      else if (navigator.clipboard)
        navigator.clipboard.writeText = (t) => {
          if (mode === 'refuse') return Promise.reject(new DOMException('refused', 'NotAllowedError'))
          const kept = /** @type {string[]} */ (/** @type {any} */ (window).__copied)
          kept.push(t)
          return Promise.resolve()
        }
    }, clipboard)
    return ctx
  }
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !document.querySelector('[data-facts][aria-busy="true"]'), null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(300)
  }
  /** @returns {Promise<Page>} */
  const open = async (/** @type {string} */ hash, width = 1440, clipboard = /** @type {'keep' | 'refuse' | 'none'} */ ('keep'), wait = true) => {
    const ctx = await context(width, clipboard)
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`${hash.slice(0, 60)}: ${e.message}`))
    await page.goto(app.base + hash)
    if (wait) await settle(page)
    return page
  }
  const close = (/** @type {Page} */ page) => page.context().close()
  const trigger = (/** @type {Page} */ page) => page.getByRole('button', { name: 'Export', exact: true })
  const item = (/** @type {Page} */ page, /** @type {string} */ name) => page.getByRole('menu', { name: 'Export' }).getByRole('menuitem', { name, exact: true })
  const openMenu = async (/** @type {Page} */ page) => {
    await trigger(page).scrollIntoViewIfNeeded()
    if ((await trigger(page).getAttribute('aria-expanded')) !== 'true') await trigger(page).click()
    await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
  }
  /**
   * The file a step saves, caught as it downloads.
   * @returns {Promise<{ name: string, bytes: Buffer }>}
   */
  const catchFile = async (/** @type {Page} */ page, /** @type {() => Promise<unknown>} */ act, timeout = 15000) => {
    const [d] = await Promise.all([page.waitForEvent('download', { timeout }), act()])
    const path = await d.path()
    return { name: d.suggestedFilename(), bytes: readFileSync(path) }
  }
  const viaMenu = (/** @type {Page} */ page, /** @type {string} */ name) => catchFile(page, async () => {
    await openMenu(page)
    await item(page, name).click()
  })
  const keep = (/** @type {string} */ name, /** @type {Buffer} */ bytes) => shots && writeFileSync(join(shots, name), bytes)
  const shot = async (/** @type {Page} */ page, /** @type {string} */ name, full = false) => {
    if (!shots) return
    // The menu and the toasts fade in: picture them once they have.
    await page.waitForTimeout(500)
    if (full) await fullShot(page, { path: join(shots, name) })
    else await page.screenshot({ path: join(shots, name) })
  }
  const pngSize = (/** @type {Buffer} */ b) => ({ w: b.readUInt32BE(16), h: b.readUInt32BE(20) })
  const svgSize = (/** @type {string} */ s) => {
    const m = /<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/.exec(s)
    return { w: Number(m?.[1]), h: Number(m?.[2]) }
  }
  /** The text of an SVG file, read back in a blank page: every line's text, the basis lines, the curves' strokes. */
  const readSvg = async (/** @type {string} */ svg) => {
    const page = await browser.newPage()
    const got = await page.evaluate((s) => {
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
      const error = doc.querySelector('parsererror')?.textContent ?? null
      const texts = [...doc.querySelectorAll('text')].map((t) => t.textContent ?? '')
      const lines = [1, 2, 3].map((n) => doc.querySelector(`text[data-line="${n}"]`)?.textContent ?? '')
      const curves = [...doc.querySelectorAll('[data-chart="curve"] .ui-pareto-chart-curve')].map((p) => /** @type {SVGElement} */ (p).style.stroke)
      const bars = doc.querySelectorAll('[data-chart="rack"] .ui-bar-chart-bar').length
      return { error, texts, lines, curves, bars, rack: [...doc.querySelectorAll('text[data-rack]')].map((t) => t.textContent ?? ''), notes: [...doc.querySelectorAll('text[data-note]')].map((t) => t.textContent ?? '') }
    }, svg)
    await page.close()
    return got
  }
  /**
   * What the page shows: the three basis lines (from the blob on the chart's host, B2 task 2) with line 2's figures,
   * what the head draws that is not the blob's (`differs`), each curve's stroke, the chart's blob.
   */
  const screen = async (/** @type {Page} */ page) => {
    const basis = await readBasis(page)
    const seen = await page.evaluate(() => {
      const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
      return {
        curves: [...host.querySelectorAll('.ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke),
        facts: JSON.parse(host.dataset.facts ?? '{}'),
        resolved: document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '',
        notes: [...document.querySelectorAll('[data-chart-note]')].map((n) => n.textContent ?? ''),
      }
    })
    return { ...seen, lines: basis ? [...basis.lines] : ['', '', ''], figures: basis?.figures ?? [], differs: basis?.differs ?? ['no chart'] }
  }
  const focused = (/** @type {Page} */ page) => page.evaluate(() => {
    const a = document.activeElement
    return a ? `${a.tagName.toLowerCase()}${a.getAttribute('role') ? `[${a.getAttribute('role')}]` : ''} ${(a.textContent ?? '').trim().slice(0, 30)}` : ''
  })
  const toasts = (/** @type {Page} */ page) => page.evaluate(() => [...document.querySelectorAll('[data-slot="toast"]')].map((t) => ({
    title: t.querySelector('[data-slot="toast-title"]')?.textContent ?? '',
    description: t.querySelector('[data-slot="toast-description"]')?.textContent ?? '',
    live: t.closest('[aria-live]')?.getAttribute('aria-live') ?? null,
  })))
  const waitToast = (/** @type {Page} */ page, /** @type {string} */ title) =>
    page.waitForFunction((t) => [...document.querySelectorAll('[data-slot="toast-title"]')].some((e) => e.textContent === t), title, { timeout: 5000 }).then(() => true, () => false)

  if (parts.includes('guard')) {
    for (const [hash, kinds] of /** @type {[string, ('curve' | 'bars')[]][]} */ ([['#explorer', ['curve']], [RACK, ['curve', 'bars']]])) {
      const page = await open(hash)
      const seen = await page.evaluate(([d, ks]) => ks.map((k) => {
        const svgs = document.querySelectorAll(d[k].svg)
        return { kind: k, svgs: svgs.length, marks: svgs[0]?.querySelectorAll(d[k].mark).length ?? 0, width: Number(svgs[0]?.getAttribute('width') ?? 0) }
      }), /** @type {const} */ ([DRAWING, kinds]))
      verdict(`guard ${hash}: the kit's drawing has the shape the copy relies on (${kinds.join(', ')})`, seen.every((s) => s.svgs === 1 && s.marks > 0 && s.width > 0), seen)
      await close(page)
    }
  }

  if (parts.includes('menu')) {
    const page = await open('#explorer')
    await openMenu(page)
    const items = await page.getByRole('menu', { name: 'Export' }).getByRole('menuitem').allTextContents()
    await shot(page, 'menu-open-1440.png')
    await page.keyboard.press('Escape')
    verdict('menu the menu is named "Export" and holds the four items in order, none disabled', JSON.stringify(items) === JSON.stringify(['Chart as PNG', 'Chart as SVG', 'Table as CSV', 'Copy link']) && (await page.locator('[role="menuitem"][aria-disabled]').count()) === 0, items)
    // By pointer.
    /** @type {Record<string, unknown>} */
    const pointer = {}
    for (const [name, ext] of [['Chart as PNG', '.png'], ['Chart as SVG', '.svg'], ['Table as CSV', '.csv']]) {
      const f = await viaMenu(page, name)
      await page.waitForTimeout(200)
      pointer[name] = { file: f.name, ok: f.name.endsWith(ext) && f.bytes.length > 100, focus: await focused(page) }
    }
    await openMenu(page)
    await item(page, 'Copy link').click()
    const copied = await waitToast(page, 'Link copied')
    pointer['Copy link'] = { toast: copied, copied: await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1)), focus: await focused(page) }
    const onButton = (/** @type {any} */ v) => /^button Export$/.test(v.focus)
    verdict('menu by pointer: PNG, SVG and CSV each save their file, Copy link says "Link copied"; focus is back on Export after each', Object.values(pointer).every((v) => onButton(v) && (/** @type {any} */ (v).ok ?? /** @type {any} */ (v).toast)), pointer)
    // By keyboard: focus the button, open with Enter, move with the arrows, choose with Enter.
    /** @type {Record<string, unknown>} */
    const keys = {}
    const names = ['Chart as PNG', 'Chart as SVG', 'Table as CSV', 'Copy link']
    for (const [at, name] of names.entries()) {
      await trigger(page).focus()
      const ring = await page.evaluate(() => {
        const cs = getComputedStyle(/** @type {Element} */ (document.activeElement))
        return { outline: cs.outlineStyle !== 'none' && Number.parseFloat(cs.outlineWidth) > 0, shadow: cs.boxShadow !== 'none' }
      })
      const act = async () => {
        await page.keyboard.press('Enter')
        await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
        for (let k = 0; k < at; k++) await page.keyboard.press('ArrowDown')
        const on = await focused(page)
        await page.keyboard.press('Enter')
        return on
      }
      if (name === 'Copy link') {
        const before = await page.evaluate(() => /** @type {any} */ (window).__copied.length)
        const on = await act()
        await page.waitForTimeout(300)
        keys[name] = { on, ok: (await page.evaluate(() => /** @type {any} */ (window).__copied.length)) === before + 1, focus: await focused(page), ring }
      } else {
        let on = ''
        const f = await catchFile(page, async () => (on = await act()))
        await page.waitForTimeout(200)
        keys[name] = { on, ok: f.bytes.length > 100, file: f.name, focus: await focused(page), ring }
      }
    }
    verdict('menu by keyboard: Enter opens, the arrows reach each item, Enter runs it; focus is back on Export, with a ring', Object.entries(keys).every(([n, v]) => /** @type {any} */ (v).ok && onButton(v) && /** @type {any} */ (v).on.includes(n) && (/** @type {any} */ (v).ring.outline || /** @type {any} */ (v).ring.shadow)), keys)
    await trigger(page).focus()
    await shot(page, 'export-focus-1440.png')
    await close(page)
  }

  if (parts.includes('svg') || parts.includes('png')) {
    const page = await open('#explorer')
    const seen = await screen(page)
    const svgFile = await viaMenu(page, 'Chart as SVG')
    const svg = svgFile.bytes.toString('utf8')
    keep('export-default.svg', svgFile.bytes)
    if (parts.includes('svg')) {
      const r = await readSvg(svg)
      verdict('svg the file parses', r.error === null && svg.startsWith('<?xml'), { error: r.error, name: svgFile.name })
      verdict('svg its three lines are the page\'s (the basis blob\'s, which the head draws), character for character', JSON.stringify(r.lines) === JSON.stringify(seen.lines) && seen.differs.length === 0, { file: r.lines, screen: seen.lines, differs: seen.differs })
      verdict('svg one curve per line drawn, each with the stroke its line has on the page', r.curves.length === seen.curves.length && r.curves.length >= 2 && r.curves.every((c, i) => c === seen.curves[i]), { file: r.curves, screen: seen.curves })
      const paints = svg.match(/var\(|currentcolor/gi) ?? []
      verdict('svg no var( and no currentColor anywhere in the file', paints.length === 0, { found: paints.length })
      // The exported block is the title, its lines, the curve and the rack chart: the bar above them stays out.
      const words = [...svg.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, '')).join('\n')
      const barWords = ['Chart controls', 'Metric', 'X axis', 'Y scale', 'Rack chart', 'Server power', 'More', 'Export']
      // Line 3 has a sentence "Server power: …" of its own; the bar's label stands without the colon.
      const inFile = barWords.filter((w) => words.replaceAll('Server power: ', '').includes(w))
      verdict('svg the chart bar is not in the picture: none of its words in the file\'s text', words.length > 0 && inFile.length === 0, { inFile, words: words.split('\n').length })
      // Drawn alone in a blank page, for the builder to look at.
      const blank = await browser.newPage({ viewport: { width: 1000, height: 700 } })
      await blank.setContent(`<!doctype html><body style="margin:0;background:#fff">${svg.replace(/^<\?xml[^>]*>\s*/, '')}</body>`)
      await blank.waitForTimeout(300)
      if (shots) await blank.screenshot({ path: join(shots, 'export-default-svg-blank-page.png') })
      await blank.close()
    }
    if (parts.includes('png')) {
      const png = await viaMenu(page, 'Chart as PNG')
      keep('export-default.png', png.bytes)
      const ps = pngSize(png.bytes)
      const ss = svgSize(svg)
      verdict('png twice the picture\'s size each way', ps.w === 2 * ss.w && ps.h === 2 * ss.h && ss.w === 960, { png: ps, svg: ss })
      const colours = await page.evaluate(async (b64) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
        const c = new OffscreenCanvas(bmp.width, bmp.height)
        const ctx = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext('2d'))
        ctx.drawImage(bmp, 0, 0)
        const d = ctx.getImageData(0, 0, bmp.width, bmp.height).data
        const set = new Set()
        for (let i = 0; i < d.length; i += 4 * 97) set.add(`${d[i]},${d[i + 1]},${d[i + 2]}`)
        return set.size
      }, png.bytes.toString('base64'))
      verdict('png not one flat colour', colours > 20, { colours })
      // A site whose theme names font files it does not hold (theme.css without fonts/): the PNG is still made, in the
      // fallback lettering.
      const bare = await open('#explorer')
      await bare.route('**/theme/fonts/*', (route) => route.fulfill({ status: 404, body: 'Not found' }))
      const without = await viaMenu(bare, 'Chart as PNG').catch((e) => ({ name: String(e).split('\n')[0], bytes: Buffer.alloc(0) }))
      keep('export-default-no-font-files.png', without.bytes)
      verdict('png with the theme\'s font files missing, the PNG is still made, the same size', without.bytes.length > 0 && JSON.stringify(pngSize(without.bytes)) === JSON.stringify(ps), { name: without.name })
      await close(bare)
    }
    await close(page)
  }

  if (parts.includes('size')) {
    /** @type {Record<string, unknown>} */
    const sizes = {}
    for (const hash of ['#explorer', RACK]) {
      for (const width of [1440, 900, 375]) {
        const page = await open(hash, width)
        const none = { name: 'no file', bytes: Buffer.alloc(32) }
        const s = await viaMenu(page, 'Chart as SVG').catch(() => none)
        const p = await viaMenu(page, 'Chart as PNG').catch(() => none)
        sizes[`${hash} @${width}`] = { svg: svgSize(s.bytes.toString('utf8')), png: pngSize(p.bytes) }
        if (width === 375 && hash === '#explorer') {
          keep('export-default-at-375.png', p.bytes)
          await openMenu(page)
          await shot(page, 'menu-open-375.png')
          await page.keyboard.press('Escape')
        }
        await close(page)
      }
    }
    const same = (/** @type {string} */ hash) => {
      const all = [1440, 900, 375].map((w) => JSON.stringify(sizes[`${hash} @${w}`]))
      return all.every((x) => x === all[0])
    }
    const at = (/** @type {string} */ k) => /** @type {any} */ (sizes[k])
    verdict('size one picture size at 1440, 900 and 375 px windows: the curve 960 wide, with the rack chart 1472; the PNG twice that (Codex 12)', same('#explorer') && same(RACK) && at('#explorer @1440').svg.w === 960 && at(`${RACK} @1440`).svg.w === 1472 && at(`${RACK} @375`).png.w === 2944, sizes)
  }

  if (parts.includes('csv')) {
    for (const hash of ['#explorer', FAILED, FIVE_TTFT, '#explorer?y=out&scale=8card']) {
      const page = await open(hash)
      const seen = await screen(page)
      const viaItem = await viaMenu(page, 'Table as CSV')
      const viaButton = await catchFile(page, () => page.getByRole('button', { name: 'Export CSV' }).click())
      if (hash === '#explorer') keep('export-default.csv', viaItem.bytes)
      verdict(`csv ${hash}: "Table as CSV" and "Export CSV" save the same file, with a byte-order mark`, viaItem.bytes.equals(viaButton.bytes) && viaItem.name === viaButton.name && viaItem.bytes[0] === 0xef, { item: viaItem.name, button: viaButton.name })
      const table = await page.evaluate(() => {
        const t = /** @type {HTMLTableElement} */ (document.querySelector('table[aria-label^="Batches"]'))
        return {
          runs: [...t.querySelectorAll('thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? ''),
          rows: [...t.querySelectorAll('tbody tr[data-batch]')].map((tr) => ({ conc: Number(/** @type {HTMLElement} */ (tr).dataset.batch), cells: [...tr.querySelectorAll('td.batches-num')].map((td) => td.textContent ?? '') })),
          follows: !!document.querySelector('[data-resolved]') && JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').tableFollows,
        }
      })
      const rows = viaItem.bytes.toString('utf8').replace(/^﻿/, '').split('\r\n').map(csvCells)
      const head = rows.findIndex((r) => r[0] === 'Batch')
      const body = rows.slice(head + 1, head + 1 + table.rows.length)
      /** @type {unknown[]} */
      const bad = []
      let unrounded = 0
      table.rows.forEach((r, i) => {
        const row = body[i] ?? []
        if (Number(row[0]) !== r.conc) bad.push({ batch: r.conc, csv: row[0] })
        r.cells.forEach((text, j) => {
          const v = row[j + 1] ?? ''
          if (text === '—' || text === 'failed') {
            if (v !== (text === 'failed' ? 'failed' : '')) bad.push({ batch: r.conc, run: j, text, v })
            return
          }
          const n = Number(v)
          const shown = Number(text.replace(/,/g, ''))
          const decimals = (text.split('.')[1] ?? '').length
          if (!(Math.abs(n - shown) <= 0.5 * 10 ** -decimals + 1e-9)) bad.push({ batch: r.conc, run: j, text, v })
          if (v.replace(/^-/, '') !== text.replace(/,/g, '')) unrounded++
          // While the table follows the chart's Y, each value is the chart blob's own, unrounded.
          if (table.follows) {
            const series = seen.facts.series.find((/** @type {any} */ s) => s.run === table.runs[j])
            const p = series?.points.find((/** @type {any} */ q) => q[0] === r.conc)
            if (p && String(p[2]) !== v) bad.push({ batch: r.conc, run: j, blob: p[2], v })
          }
        })
      })
      verdict(`csv ${hash}: one row per batch and one column per run, as the table; each value rounds to the cell shown, unrounded in the file${table.follows ? ', and equals the chart blob\'s' : ''}`, bad.length === 0 && unrounded > 0 && (hash !== FAILED || table.rows.some((r) => r.cells.includes('failed'))) && body.length === table.rows.length && rows[head]?.length === table.runs.length + 1, { bad: bad.slice(0, 5), unrounded, rows: table.rows.length, failed: table.rows.some((r) => r.cells.includes('failed')) })
      await close(page)
    }
  }

  if (parts.includes('csvpower')) {
    // Portal-orch, 14 Dec: a CSV forwarded with no message says the server power its values rest on. Batches on TPS per
    // kW under a chart of Output TPS (which divides by none): line 3 of the file names the server power in use, the
    // screen's does not; lines 1 and 2 are the screen's. On a table metric that divides by none, no server power.
    const unquote = (/** @type {string} */ c) => (c.startsWith('"') ? c.slice(1, -1).replace(/""/g, '"') : c)
    for (const [hash, power] of /** @type {const} */ ([
      ['#explorer?y=out&table=tps_kw&kw_rngd=4', 'Server power: RNGD 4 kW, RTX PRO 6000 6.5 kW.'],
      ['#explorer?y=ttft50&table=tps_kw&kw_rtx=7', 'Server power: RNGD 3 kW, RTX PRO 6000 7 kW.'],
      ['#explorer?y=out&table=tpw', undefined],
    ])) {
      const page = await open(hash)
      const seen = await screen(page)
      const file = (await viaMenu(page, 'Table as CSV')).bytes.toString('utf8').replace(/^\uFEFF/, '').split('\r\n').slice(0, 4).map(unquote)
      const ok = seen.differs.length === 0 && file[0] === seen.lines[0] && file[1] === seen.lines[1] && !/server power/i.test(seen.lines[2]) &&
        (power === undefined ? file[2] === seen.lines[2] : file[2] === `${seen.lines[2]} ${power}`)
      verdict(`csvpower ${hash}: line 3 of the CSV ${power ? `ends "${power}", which the screen's line 3 does not say` : 'names no server power, as the screen'}; lines 1 and 2 are the screen's`, ok, { file: file.slice(0, 4), screen: seen.lines, differs: seen.differs })
      await close(page)
    }
  }

  if (parts.includes('link')) {
    for (const hash of ['#explorer?rackview=show&y=out&scale=8card', picks([P_RNGD, P_H100, P_RTX])]) {
      const page = await open(hash)
      const before = await screen(page)
      await openMenu(page)
      await item(page, 'Copy link').click()
      const said = await waitToast(page, 'Link copied')
      const t = await toasts(page)
      const link = await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1))
      if (hash === '#explorer?rackview=show&y=out&scale=8card') await shot(page, 'toast-link-copied-1440.png')
      const absolute = typeof link === 'string' && /^https?:\/\//.test(link)
      const fresh = await open(absolute ? new URL(link).hash : '#explorer')
      const after = await screen(fresh)
      const exact = hash.includes('view=runs') ? await page.evaluate(() => {
        // The run list's own "Copy link to these exact runs" writes the same address.
        return /** @type {any} */ (window).__copied.length
      }) : 0
      let same = JSON.stringify(after.facts) === JSON.stringify(before.facts) && after.resolved === before.resolved && JSON.stringify(after.lines) === JSON.stringify(before.lines) && before.differs.length === 0 && after.differs.length === 0
      if (hash.includes('view=runs')) {
        await page.getByRole('button', { name: /Copy link to these exact runs/ }).click()
        await page.waitForTimeout(300)
        const theirs = await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1))
        same = same && theirs === link
      }
      verdict(`link ${hash.slice(0, 50)}…: Copy link copies the absolute address${hash.includes('view=runs') ? ' (the exact-runs link)' : ''}; opened fresh it draws the same page; "Link copied" in a polite toast`, absolute && link.startsWith(app.base) && same && said && t.some((x) => x.title === 'Link copied' && x.live === 'polite'), { link: link.slice(0, 90), same, toasts: t, exact })
      await close(fresh)
      await close(page)
    }
  }

  if (parts.includes('blocked')) {
    for (const mode of /** @type {const} */ (['refuse', 'none'])) {
      const page = await open('#explorer', 1440, mode)
      await openMenu(page)
      await item(page, 'Copy link').click()
      const said = await waitToast(page, 'Could not copy the link')
      const t = await toasts(page)
      if (mode === 'refuse') {
        await shot(page, 'toast-copy-failed-1440.png')
        const narrow = await open('#explorer', 375, 'refuse')
        await openMenu(narrow)
        await item(narrow, 'Copy link').click()
        await waitToast(narrow, 'Could not copy the link')
        await shot(narrow, 'toast-copy-failed-375.png')
        await close(narrow)
      }
      verdict(`blocked a clipboard ${mode === 'refuse' ? 'that refuses' : 'the page does not have'}: the failure toast, assertive, says to copy the address from the address bar`, said && t.some((x) => x.description === 'Copy the address from the address bar.' && x.live === 'assertive'), t)
      await close(page)
    }
  }

  if (parts.includes('toast')) {
    const page = await open('#explorer')
    await trigger(page).focus()
    await page.keyboard.press('Enter')
    await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await waitToast(page, 'Link copied')
    const focusAfter = await focused(page)
    // The toast comes after the page in the tab order: one Tab from the page's last control reaches its Dismiss.
    await page.evaluate(() => {
      const last = /** @type {HTMLElement | undefined} */ ([...document.querySelectorAll('main a[href], main button:not([disabled]), main [tabindex="0"]')].at(-1))
      last?.focus()
    })
    await page.keyboard.press('Tab')
    const onDismiss = await page.evaluate(() => {
      const a = document.activeElement
      return !!a?.closest('[data-slot="toast"]') && a.getAttribute('aria-label') === 'Dismiss'
    })
    const ring = await page.evaluate(() => {
      const cs = getComputedStyle(/** @type {Element} */ (document.activeElement))
      return cs.outlineStyle !== 'none' || cs.boxShadow !== 'none'
    })
    await shot(page, 'toast-dismiss-focus-1440.png')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(300)
    const left = (await toasts(page)).length
    verdict('toast Copy link from the keyboard leaves focus on Export; the toast\'s Dismiss is reached by the keyboard, with a ring, and Enter closes it', /^button Export$/.test(focusAfter) && onDismiss && ring && left === 0, { focusAfter, onDismiss, ring, left })
    await close(page)
  }

  if (parts.includes('loading')) {
    // Cold, with every run file held back.
    {
      const ctx = await context(1440)
      const page = await ctx.newPage()
      /** @type {(() => void)[]} */
      const held = []
      await page.route('**/data/runs/*.json', (route) => new Promise((done) => held.push(() => done(route.continue()))))
      await page.goto(`${app.base}#explorer`)
      await trigger(page).waitFor()
      await openMenu(page)
      const seen = await page.evaluate(() => ({
        disabled: [...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map((i) => `${i.textContent}${i.getAttribute('aria-disabled') ? ' (disabled)' : ''}`),
        why: document.querySelector('[data-export-why]')?.textContent ?? null,
        described: [...document.querySelectorAll('[role="menuitem"][aria-disabled]')].every((i) => document.getElementById(i.getAttribute('aria-describedby') ?? '')?.textContent === document.querySelector('[data-export-why]')?.textContent),
      }))
      await shot(page, 'menu-disabled-loading-1440.png')
      verdict('loading while the run files load: PNG, SVG and CSV disabled, Copy link not; the menu says why, read with each disabled item', JSON.stringify(seen.disabled) === JSON.stringify(['Chart as PNG (disabled)', 'Chart as SVG (disabled)', 'Table as CSV (disabled)', 'Copy link']) && seen.why === 'Waiting for the run files.' && seen.described, seen)
      await page.keyboard.press('Escape')
      for (const h of held.splice(0)) h()
      await settle(page)
      await openMenu(page)
      const after = await page.locator('[role="menuitem"][aria-disabled]').count()
      verdict('loading once the files are in, every item can run and the line is gone', after === 0 && (await page.locator('[data-export-why]').count()) === 0, { disabled: after })
      await page.keyboard.press('Escape')
      await ctx.close()
    }
    // At 375, the same.
    {
      const ctx = await context(375)
      const page = await ctx.newPage()
      await page.route('**/data/runs/*.json', () => {})
      await page.goto(`${app.base}#explorer`)
      await trigger(page).waitFor()
      await openMenu(page)
      await shot(page, 'menu-disabled-loading-375.png')
      await ctx.close()
    }
    // Codex 14: Pick runs… with two runs drawn; a third ticked while its file is held back.
    {
      const page = await open(picks([P_RNGD, P_RTX]))
      /** @type {(() => void) | undefined} */
      let release
      await page.route(`**/data/runs/${encodeURIComponent(P_H100)}.json`, (route) => new Promise((done) => (release = () => done(route.continue()))))
      await page.evaluate((h) => (location.hash = h), picks([P_RNGD, P_H100, P_RTX]))
      await page.waitForFunction(() => document.querySelector('[data-facts]')?.getAttribute('aria-busy') === 'true', null, { timeout: 5000 })
      await openMenu(page)
      const seen = await page.evaluate(() => ({
        disabled: [...document.querySelectorAll('[role="menu"] [role="menuitem"][aria-disabled]')].map((i) => i.textContent),
        why: document.querySelector('[data-export-why]')?.textContent ?? null,
        button: /** @type {HTMLButtonElement | null} */ ([...document.querySelectorAll('button')].find((b) => b.textContent === 'Export CSV'))?.disabled ?? null,
      }))
      // Clicks on the disabled items and the button save nothing.
      let saved = 0
      page.on('download', () => saved++)
      for (const name of ['Chart as PNG', 'Chart as SVG', 'Table as CSV']) {
        await openMenu(page)
        await item(page, name).click({ force: true })
      }
      await page.getByRole('button', { name: 'Export CSV' }).click({ force: true })
      await page.waitForTimeout(1500)
      verdict('loading Codex 14: while a third ticked run loads, PNG, SVG and CSV are disabled and the menu says why; "Export CSV" is disabled; clicks save nothing', JSON.stringify(seen.disabled) === JSON.stringify(['Chart as PNG', 'Chart as SVG', 'Table as CSV']) && seen.why === 'Waiting for the run files.' && seen.button === true && saved === 0, { ...seen, saved })
      await page.keyboard.press('Escape').catch(() => {})
      release?.()
      await settle(page)
      const svg = (await viaMenu(page, 'Chart as SVG')).bytes.toString('utf8')
      const csv = (await catchFile(page, () => page.getByRole('button', { name: 'Export CSV' }).click())).bytes.toString('utf8')
      const r = await readSvg(svg)
      const head = csv.split('\r\n').find((l) => l.startsWith('Batch,')) ?? ''
      verdict('loading Codex 14: once the third file is in, the picture draws three curves and line 2 names H100; the CSV has three run columns', r.curves.length === 3 && r.lines[1].includes('H100') && csvCells(head).length === 4, { curves: r.curves.length, head })
      await close(page)
    }
  }

  if (parts.includes('race')) {
    const page = await open('#explorer?y=out')
    /** The texts of the chart on the page. */
    const chartTexts = () => page.evaluate(() => [...document.querySelectorAll('[data-facts] svg.ui-pareto-chart-svg text')].map((t) => t.textContent ?? ''))
    const before = await chartTexts()
    await page.evaluate(() => {
      const w = /** @type {any} */ (window)
      w.__hold = new Promise((r) => (w.__release = r))
      Object.defineProperty(document.fonts, 'ready', { configurable: true, get: () => w.__hold.then(() => document.fonts) })
      // Every toast title said, kept: a toast closes before the wait for a download that never comes is over.
      w.__said = []
      new MutationObserver(() => {
        for (const t of document.querySelectorAll('[data-slot="toast-title"]')) if (!w.__said.includes(t.textContent)) w.__said.push(t.textContent)
      }).observe(document.body, { subtree: true, childList: true, characterData: true })
    })
    const saved = page
      .waitForEvent('download', { timeout: 10000 })
      .then(async (d) => ({ name: d.suggestedFilename(), text: readFileSync(await d.path(), 'utf8') }))
      .catch(() => null)
    await openMenu(page)
    await item(page, 'Chart as SVG').click()
    // While the picture waits: another Y, as a reader might choose it.
    await page.evaluate(() => {
      location.hash = location.hash.replace('y=out', 'y=power')
    })
    await page.waitForFunction(() => /"y":"power"/.test(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? ''), null, { timeout: 10000 })
    await page.waitForTimeout(1500)
    const after = await chartTexts()
    await page.evaluate(() => /** @type {any} */ (window).__release())
    const file = await saved
    await page.waitForTimeout(500)
    const said = /** @type {string[]} */ (await page.evaluate(() => /** @type {any} */ (window).__said))
    await close(page)
    // The axis title of each chart: the longest text one chart has and the other has not.
    const longest = (/** @type {string[]} */ xs) => xs.reduce((a, b) => (b.length > a.length ? b : a), '')
    const outTitle = longest(before.filter((t) => !after.includes(t)))
    const powerTitle = longest(after.filter((t) => !before.includes(t)))
    const r = file ? await readSvg(file.text) : undefined
    const has = (/** @type {string} */ t) => !!r && r.texts.includes(t)
    const ofOne = file === null ? said.includes('Could not make the picture') : (/_out_vs_/.test(file.name) && has(outTitle) && !has(powerTitle)) || (/_power_vs_/.test(file.name) && has(powerTitle) && !has(outTitle))
    verdict('race: Y changed from Output TPS to Power while the picture waits: no file whose name and lines say one chart and whose drawing shows the other', !!outTitle && !!powerTitle && ofOne, { file: file?.name ?? null, outTitle, powerTitle, hasOut: has(outTitle), hasPower: has(powerTitle), toasts: said })
  }

  if (parts.includes('inert')) {
    const page = await open('#explorer')
    /** @type {(() => void)[]} */
    const held = []
    await page.route('**/theme/fonts/*', (route) => new Promise((done) => held.push(() => done(route.continue()))))
    await page.evaluate(() => {
      // How many frames the kit's chart took to reach the file's width off the screen (question 1).
      new MutationObserver((ms) => {
        for (const m of ms) if (m.type === 'attributes' && m.attributeName === 'data-frames') /** @type {any} */ (window).__frames = /** @type {HTMLElement} */ (m.target).dataset.frames
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-frames'] })
    })
    const download = page.waitForEvent('download', { timeout: 20000 })
    await openMenu(page)
    await item(page, 'Chart as PNG').click()
    await page.waitForSelector('[data-export-stage] svg', { timeout: 5000 })
    await page.waitForFunction(() => /** @type {any} */ (window).__frames !== undefined, null, { timeout: 5000 })
    const stage = await page.evaluate(() => {
      const s = /** @type {HTMLElement} */ (document.querySelector('[data-export-stage]'))
      const r = s.getBoundingClientRect()
      return { inert: s.inert, hidden: s.getAttribute('aria-hidden'), offScreen: r.right <= 0, svgTab: s.querySelector('svg')?.getAttribute('tabindex') }
    })
    /** @type {string[]} */
    const landed = []
    await trigger(page).focus()
    for (let k = 0; k < 60; k++) {
      await page.keyboard.press('Tab')
      const inStage = await page.evaluate(() => !!document.activeElement?.closest('[data-export-stage]'))
      if (inStage) landed.push(await focused(page))
    }
    const tree = await page.locator('body').ariaSnapshot()
    const named = (tree.match(/img "Tokens per second \(TPS\) per kW by /g) ?? []).length
    const stillThere = (await page.locator('[data-export-stage]').count()) === 1
    verdict('inert Codex 17: while a picture is made the copy off the screen is inert, hidden and off the screen; 60 Tabs never land in it; the chart is named once in the accessibility tree', stage.inert && stage.hidden === 'true' && stage.offScreen && landed.length === 0 && named === 1 && stillThere, { ...stage, landed, named, stillThere })
    for (const h of held.splice(0)) h()
    const d = await download
    const frames = await page.evaluate(() => /** @type {any} */ (window).__frames)
    verdict('inert once the font files are in, the PNG is saved and the copy is gone', !!(await d.path()) && (await page.locator('[data-export-stage]').count()) === 0, { file: d.suggestedFilename(), frames })
    await close(page)
  }

  if (parts.includes('releases')) {
    const page = await open(RELEASES)
    const seen = await screen(page)
    const versions = seen.facts.series.map((/** @type {any} */ s) => s.name)
    const svg = (await viaMenu(page, 'Chart as SVG')).bytes.toString('utf8')
    const png = await viaMenu(page, 'Chart as PNG')
    keep('export-releases-five.png', png.bytes)
    keep('export-releases-five.svg', Buffer.from(svg))
    const r = await readSvg(svg)
    const text = r.texts.join('\n')
    const missing = versions.filter((/** @type {string} */ v) => !text.includes(v))
    verdict('releases every drawn release\'s version is in the five-release file\'s text (legend or lines)', versions.length === 5 && missing.length === 0, { versions, missing })
    // And in the copied drawing itself (its legend or the names on its lines), so each line can be told by its name.
    const drawn = await page.evaluate(async (s) => {
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
      return [...doc.querySelectorAll('[data-chart="curve"] text')].map((t) => t.textContent ?? '')
    }, svg)
    const unnamed = versions.filter((/** @type {string} */ v) => !drawn.includes(v))
    verdict('releases each version is a name in the copied chart itself (its legend or a line\'s name)', versions.length === 5 && unnamed.length === 0, { unnamed })
    await close(page)
  }

  if (parts.includes('rack')) {
    for (const hash of [RACK, `${RELEASES}&rackview=show`]) {
      const page = await open(hash)
      const rack = await page.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-rack]'))
        // The screen's words, its narrow no-break spaces read as spaces (B2 task 6): the file keeps plain ones (L12).
        const words = (/** @type {string} */ t) => t.replace(/\u202F/g, ' ')
        return { facts: JSON.parse(host.dataset.rack ?? '{}'), heading: words(host.querySelector('h3')?.textContent ?? ''), lines: [...host.querySelectorAll('[data-rack-line]')].map((l) => words(l.textContent ?? '')), note: words(host.querySelector('[data-rack-note]')?.textContent ?? '') }
      })
      const svgFile = await viaMenu(page, 'Chart as SVG')
      const png = await viaMenu(page, 'Chart as PNG')
      if (hash === RACK) keep('export-rack.png', png.bytes)
      else {
        keep('export-releases-five-rack.png', png.bytes)
        keep('export-releases-five-rack.svg', svgFile.bytes)
      }
      const r = await readSvg(svgFile.bytes.toString('utf8'))
      const want = [rack.heading, ...rack.lines, rack.note]
      verdict(`rack ${hash}: the file holds the rack column's heading, lines and note, and one bar per run; its name says the rack chart`, JSON.stringify(r.rack) === JSON.stringify(want) && r.bars === rack.facts.bars.length && /_and_rack_slo/.test(svgFile.name), { file: r.rack, bars: r.bars, want: rack.facts.bars.length, name: svgFile.name })
      await close(page)
    }
    const page = await open(CUSTOM)
    const png = await viaMenu(page, 'Chart as PNG')
    keep('export-custom.png', png.bytes)
    await close(page)
  }

  if (parts.includes('empty')) {
    for (const hash of ['#explorer?y=custom', '#explorer?y=custom&fy=0+-+out&yscale=log']) {
      const page = await open(hash)
      await openMenu(page)
      const seen = await page.evaluate(() => ({
        items: Object.fromEntries([...document.querySelectorAll('[role="menu"] [role="menuitem"]')].map((i) => [i.textContent ?? '', i.hasAttribute('data-disabled') || i.getAttribute('aria-disabled') === 'true'])),
        why: document.querySelector('[data-export-why]')?.textContent ?? null,
        curves: document.querySelectorAll('[data-facts] .ui-pareto-chart-curve').length,
      }))
      await page.keyboard.press('Escape')
      await close(page)
      verdict(`empty ${hash}: the kit draws no curve; "Chart as PNG" and "Chart as SVG" are disabled with "No measured point to draw."; "Table as CSV" is not`, seen.curves === 0 && seen.items['Chart as PNG'] === true && seen.items['Chart as SVG'] === true && seen.items['Table as CSV'] === false && seen.why === 'No measured point to draw.', seen)
    }
    // Task 13 (the slice's code review, finding 3): with the rack chart on, a curve the kit leaves off a log axis keeps
    // the picture items, and the picture is made: the rack bars, no curve.
    {
      const hash = '#explorer?y=custom&fy=0+-+out&yscale=log&rackview=show'
      const page = await open(hash)
      /** @type {{ name: string, bytes: Buffer } | undefined} */
      let svgFile
      try {
        svgFile = await viaMenu(page, 'Chart as SVG')
      } catch {
        svgFile = undefined
      }
      const r = svgFile ? await readSvg(svgFile.bytes.toString('utf8')) : undefined
      await close(page)
      verdict(`empty ${hash}: no curve on the log axis, but the rack bars: "Chart as SVG" saves a picture with the bars and no curve`, !!r && r.error === null && r.bars === 2 && r.curves.length === 0, { name: svgFile?.name ?? null, bars: r?.bars ?? null, curves: r?.curves.length ?? null, error: r?.error })
    }
  }

  if (parts.includes('exact')) {
    /**
     * What decides the drawing, as the page shows it: the blob, the rack column, the four options, the formula panel;
     * lines 2 and 3 from the basis blob (B2 task 2), and what the head draws that is not the blob's.
     */
    const state = async (/** @type {Page} */ p) => {
      const basis = await readBasis(p)
      const seen = await p.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
        const r = JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}')
        const formula = [...document.querySelectorAll('[data-slot="card"]')].find((c) => c.querySelector('h2')?.textContent === 'Cost (TCO) or custom metric')
        return {
          facts: host.dataset.facts,
          rack: document.querySelector('[data-rack]')?.getAttribute('data-rack') ?? null,
          resolved: [r.task, r.model, r.shape, r.view, r.x, r.y, r.slo, r.scale, JSON.stringify(r.options)],
          formula: formula ? [...formula.querySelectorAll('input')].map((i) => /** @type {HTMLInputElement} */ (i).value) : null,
        }
      })
      return { ...seen, lines: basis ? basis.lines.slice(1) : ['', ''], differs: basis?.differs ?? ['no chart'] }
    }
    for (const c of EXACT) {
      const page = await open(c.hash)
      const before = await state(page)
      await page.locator('.run-list').getByRole('button', { name: 'Copy link to these exact runs' }).click()
      await page.waitForTimeout(300)
      const link = /** @type {string} */ (await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1) ?? ''))
      await close(page)
      const keys = new URLSearchParams(link.split('#')[1]?.split('?')[1] ?? '')
      const wrong = Object.entries(c.keys).filter(([k, v]) => keys.get(k) !== v).map(([k, v]) => `${k}: ${keys.get(k)} (want ${v})`)
      const extra = c.absent.filter((k) => keys.has(k))
      const fresh = await open(link.startsWith('http') ? link.slice(app.base.length) : link)
      const after = await state(fresh)
      await close(fresh)
      const same = JSON.stringify(after) === JSON.stringify(before) && before.differs.length === 0
      verdict(`exact ${c.name}: the exact-runs link carries D77's keys, defaults included, and opened fresh draws the same runs, points, options, rack bars, formula and parameters`, link.startsWith(app.base) && wrong.length === 0 && extra.length === 0 && same, { link: link.slice(app.base.length, app.base.length + 120), wrong, extra, same, ...(same ? {} : { before, after }) })
    }
  }

  if (parts.includes('gate')) {
    const { measuredDay } = await app.load('/src/domain/explorer/basis.ts')
    const { hardwareLabel, variantShort } = await app.load('/src/domain/explorer/series.ts')
    const { backendLabel } = await app.load('/src/domain/platforms.ts')
    const { TASKS } = await app.load('/src/domain/scenario.ts')
    const { shapeLabel } = await app.load('/src/data/shapes.ts')
    const dir = shots ? join(shots, 'gate') : undefined
    if (dir) mkdirSync(dir, { recursive: true })
    for (const g of GATE) {
      const page = await open(g.hash)
      const seen = await screen(page)
      const index = await page.evaluate(() => fetch('data/index.json').then((r) => r.json()))
      const resolved = JSON.parse(seen.resolved || '{}')
      const figures = seen.figures
      const svgFile = await viaMenu(page, 'Chart as SVG')
      const png = await viaMenu(page, 'Chart as PNG')
      if (dir) {
        writeFileSync(join(dir, `${g.name}.svg`), svgFile.bytes)
        writeFileSync(join(dir, `${g.name}.png`), png.bytes)
      }
      const svg = svgFile.bytes.toString('utf8')
      const r = await readSvg(svg)
      const words = r.texts.join('\n')
      /** @type {string[]} */
      const missing = []
      const must = (/** @type {string} */ w, /** @type {string} */ why) => words.includes(w) || missing.push(`${why}: ${w}`)
      // What: model, task, shape.
      must(resolved.model, 'model')
      must(TASKS.find((/** @type {{ id: string }} */ t) => t.id === resolved.task)?.label ?? `task ${resolved.task}`, 'task')
      must(shapeLabel(resolved.shape, resolved.task), 'shape')
      // Which runs: each drawn run's hardware and count, backend, version (and option), from the site index.
      const runs = seen.facts.series.filter((/** @type {any} */ x) => !x.textOnly).map((/** @type {any} */ x) => index.runs.find((/** @type {any} */ y) => y.id === x.run))
      if (runs.length < 2 || runs.some((/** @type {any} */ x) => !x)) missing.push(`runs drawn: ${runs.length}`)
      for (const x of runs.filter(Boolean)) {
        must(`${hardwareLabel(x.hw)} ×${x.n}`, 'hardware and count')
        must(backendLabel(x.backend), 'backend')
        must(x.ver, 'version')
        if (x.variant) must(variantShort(x.variant), 'option')
      }
      // The multiple or change, with the SLO it was read at, or why there is none.
      const slo = resolved.slo
      if (figures.length) {
        for (const f of figures) must(f, 'the multiple or change as on screen')
        must(`at ${slo} tok/s per user`, 'the SLO it was read at')
      } else if (!/No multiple|No change|not measured/.test(words)) missing.push('why there is no multiple')
      // When: every run's day (Across releases with more than two days: its first and last), and "data as of".
      const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      const days = runs.filter(Boolean).map((/** @type {any} */ x) => measuredDay(x.date)).filter(Boolean)
      const key = (/** @type {any} */ d) => d.year * 10000 + MONTHS.indexOf(d.month) * 100 + d.day
      const sorted = [...days].sort((a, b) => key(a) - key(b))
      const named = g.view === 'releases' && new Set(days.map(key)).size > 2 ? [sorted[0], sorted.at(-1)] : days
      for (const d of named) if (!new RegExp(`measured [^.]*\\b${d.day} ${d.month}`).test(words)) missing.push(`the day ${d.day} ${d.month}`)
      if (!/Data as of \d+ \w{3} \d{4}\./.test(words)) missing.push('data as of')
      for (const w of g.musts) must(w, 'what the figures depend on')
      const lines = JSON.stringify(r.lines) === JSON.stringify(seen.lines) && seen.differs.length === 0
      const ps = pngSize(png.bytes), ss = svgSize(svg)
      const flat = await page.evaluate(async (b64) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
        const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
        const c = new OffscreenCanvas(bmp.width, bmp.height)
        const ctx = /** @type {OffscreenCanvasRenderingContext2D} */ (c.getContext('2d'))
        ctx.drawImage(bmp, 0, 0)
        const d = ctx.getImageData(0, 0, bmp.width, bmp.height).data
        const set = new Set()
        for (let i = 0; i < d.length; i += 4 * 97) set.add(`${d[i]},${d[i + 1]},${d[i + 2]}`)
        return set.size <= 20
      }, png.bytes.toString('base64'))
      const pngOk = ps.w === 2 * ss.w && ps.h === 2 * ss.h && !flat
      verdict(`gate ${g.name}: the SVG alone says what was compared, on which release and when; its three lines are the screen's; the PNG is twice its size and not flat`, r.error === null && missing.length === 0 && lines && pngOk, { file: svgFile.name, png: png.name, missing, lines: lines ? 'equal' : { file: r.lines, screen: seen.lines, differs: seen.differs }, size: { svg: ss, png: ps, flat } })
      await close(page)
    }
  }

  if (parts.includes('pooling')) {
    const oracle = await app.load('/src/domain/source-oracle.testing.ts')
    const generated = (await (await fetch(new URL('data/index.json', app.base))).json()).generated
    const day = new Date(generated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    const unquote = (/** @type {string} */ c) => (c.startsWith('"') ? c.slice(1, -1).replace(/""/g, '"') : c)
    const settlePool = async (/** @type {Page} */ page) => {
      await page.waitForFunction(() => !!document.querySelector('[data-pool-facts] [data-slot="pareto-chart"]:not([aria-busy])') && !document.querySelector('[data-pool-chart][aria-busy="true"]'), null, { timeout: 15000 })
      await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
      await page.waitForTimeout(300)
    }
    const openPool = async (/** @type {string} */ hash, width = 1440) => {
      const page = await open(hash, width, 'keep', false)
      await settlePool(page)
      return page
    }
    const menuState = (/** @type {Page} */ page) => page.evaluate(() => ({
      items: [...document.querySelectorAll('[role="menu"][aria-label="Export"] [role="menuitem"]')].map((i) => `${i.textContent}${i.getAttribute('aria-disabled') ? ' (disabled)' : ''}`),
      why: document.querySelector('[data-export-why]')?.textContent ?? null,
      button: /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-control="csv"]'))?.disabled ?? null,
    }))
    /** What the page shows of what a picture must hold. */
    const shown = (/** @type {Page} */ page) => page.evaluate(() => {
      const chart = /** @type {HTMLElement} */ (document.querySelector('[data-pool-chart]'))
      const card = /** @type {Element} */ (chart.closest('[data-slot="card"]'))
      const said = (/** @type {string} */ sel) => card.querySelector(sel)?.textContent ?? ''
      const rule = chart.querySelector('.limit-line-rule')
      const dress = rule && getComputedStyle(rule)
      const grid = JSON.parse(document.querySelector('[data-grid-facts]')?.getAttribute('data-grid-facts') ?? 'null')
      return {
        facts: JSON.parse(chart.dataset.poolFacts ?? 'null'),
        grid,
        run: document.querySelector('[data-control="table"] [data-slot="select-value"]')?.textContent ?? '',
        head: [said('h2'), said('[data-basis="1"]')],
        conditions: `${said('[data-caption="runs"]')} ${said('[data-caption="dates"]')}`,
        colour: said('[data-chart-note="colour"]'),
        overlap: said('[data-chart-note="overlap"] > span'),
        curves: [...chart.querySelectorAll('.ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke),
        dress: dress ? { stroke: dress.stroke, width: dress.strokeWidth, dash: dress.strokeDasharray } : null,
        words: [...document.querySelectorAll('[role="toolbar"][aria-label="Chart controls"] :is(label, button)')].map((e) => (e.textContent ?? '').trim()).filter((w) => w !== ''),
      }
    })
    /** The limit's line in a file, and where the file's own ticks put its value, in the drawing's px. */
    const limitIn = async (/** @type {string} */ svg) => {
      const page = await browser.newPage()
      const got = await page.evaluate((s) => {
        const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
        const drawings = [...doc.querySelectorAll('[data-chart="curve"] > svg')]
        const kit = /** @type {Element} */ (drawings.find((d) => d.querySelector('.ui-pareto-chart-tick')))
        const own = drawings.filter((d) => d !== kit)
        const rule = own[0]?.querySelector('.limit-line-rule')
        const at = (/** @type {Element} */ d) => ['x', 'y', 'width', 'height', 'viewBox'].map((a) => d.getAttribute(a)).join(' ')
        const m = /^M ([\d.]+) ([\d.]+) L ([\d.]+) ([\d.]+)$/.exec(rule?.getAttribute('d') ?? '')
        const ticks = [...kit.querySelectorAll('.ui-pareto-chart-tick[text-anchor="end"]')].map((t) => ({ v: Number((t.textContent ?? '').replace(/,/g, '')), y: Number(t.getAttribute('y')) }))
        // The straight line through every tick (least squares), moved so that zero is on the axis line.
        const mv = ticks.reduce((a, t) => a + t.v, 0) / ticks.length
        const my = ticks.reduce((a, t) => a + t.y, 0) / ticks.length
        const slope = ticks.reduce((a, t) => a + (t.v - mv) * (t.y - my), 0) / ticks.reduce((a, t) => a + (t.v - mv) ** 2, 0)
        const level = [...kit.querySelectorAll('.ui-pareto-chart-axis')][1]
        const css = rule && /** @type {SVGElement} */ (rule).style
        return {
          count: own.length,
          under: own.length === 1 && drawings[0] === own[0],
          samePlace: own.length === 1 && at(/** @type {Element} */ (own[0])) === at(kit),
          line: m && { y: Number(m[2]), level: m[2] === m[4], left: Number(m[1]), right: Number(m[3]) },
          plot: { left: Number(level?.getAttribute('x')) + 1, right: Number(level?.getAttribute('x')) + Number(level?.getAttribute('width')), bottom: Number(level?.getAttribute('y')) },
          slope,
          dress: css ? { stroke: css.stroke, width: css.strokeWidth, dash: css.strokeDasharray } : null,
          words: own[0]?.querySelector('text')?.textContent ?? null,
        }
      }, svg)
      await page.close()
      return got
    }
    const E = '#explorer?task=embedding'
    const R = '#explorer?task=rerank'
    /** @type {{ name: string, hash: string, file: string, limit?: number }[]} */
    const STATES = [
      { name: 'embedding', hash: E, file: 'bge-m3_embedding_isl512_b1_e2el50_vs_conc' },
      { name: 'embedding-tok', hash: `${E}&y=tok`, file: 'bge-m3_embedding_isl512_b1_tok_vs_conc' },
      { name: 'embedding-limit', hash: `${E}&y=e2el50&eslo=0.02`, file: 'bge-m3_embedding_isl512_b1_e2el50_vs_conc', limit: 0.02 },
      { name: 'embedding-indexing-limit-high', hash: `${E}&batch=16&len=8192&y=e2el99&eslo=50`, file: 'bge-m3_embedding_isl8192_b16_e2el99_vs_conc', limit: 50 },
      { name: 'embedding-rps', hash: `${E}&y=reqps&eslo=0.02`, file: 'bge-m3_embedding_isl512_b1_reqps_vs_conc' },
      { name: 'embedding-many', hash: `${E}&model=s5-embed`, file: 's5-embed_embedding_isl512_b1_e2el50_vs_conc' },
      { name: 'embedding-many-tok', hash: `${E}&model=s5-embed&y=tok`, file: 's5-embed_embedding_isl512_b1_tok_vs_conc' },
      { name: 'rerank', hash: R, file: 'bge-reranker-v2-m3_rerank_isl512_b10_seq_vs_conc' },
      { name: 'rerank-limit', hash: `${R}&y=duration&eslo=20`, file: 'bge-reranker-v2-m3_rerank_isl512_b10_duration_vs_conc', limit: 20 },
    ]
    /** @type {Record<string, string[]>} */
    const bad = { picture: [], limit: [], names: [], csv: [], dots: [] }
    const count = { pictures: 0, curves: 0, limits: 0, furthest: 0, cells: 0, failed: 0, said: 0, others: 0 }
    const dots = (/** @type {string} */ where, /** @type {string} */ words) => words.includes('·') && bad.dots?.push(`${where}: ${words.slice(Math.max(0, words.indexOf('·') - 30), words.indexOf('·') + 30)}`)
    /** The CSV against the served file of the grid's run. */
    const csvIs = async (/** @type {string} */ name, /** @type {Awaited<ReturnType<typeof shown>>} */ seen, /** @type {Buffer} */ bytes) => {
      const text = bytes.toString('utf8')
      dots(`${name}.csv`, text)
      const rows = text.replace(/^\uFEFF/, '').split('\r\n')
      const g = seen.grid
      const file = await (await fetch(new URL(`data/runs/${encodeURIComponent(g.run)}.json`, app.base))).json()
      if (unquote(rows[1] ?? '') !== seen.run || !new RegExp(`^Run measured \\d+ \\w+ \\d{4}\\. Data as of ${day}\\.$`).test(rows[2] ?? '')) bad.csv?.push(`${name}: names ${rows.slice(1, 3).join(' / ')}, the grid's run is ${seen.run}`)
      const got = oracle.poolCsvFaults(text, file, { task: seen.facts.task, batch: g.batch, y: g.y, lens: g.rows.map((/** @type {{ len: number }} */ r) => r.len), concs: g.concs })
      for (const f of got.faults) bad.csv?.push(`${name}: ${f}`)
      count.cells += got.cells
      count.failed += got.failed
      count.said += got.said
    }
    for (const s of STATES) {
      const page = await openPool(s.hash)
      const seen = await shown(page)
      const svgFile = await viaMenu(page, 'Chart as SVG')
      const pngFile = await viaMenu(page, 'Chart as PNG')
      const csvItem = await viaMenu(page, 'Table as CSV')
      const csvButton = await catchFile(page, () => page.getByRole('button', { name: 'Export CSV' }).click())
      keep(`pooling-${s.name}.svg`, svgFile.bytes)
      keep(`pooling-${s.name}.png`, pngFile.bytes)
      keep(`pooling-${s.name}.csv`, csvItem.bytes)
      const svg = svgFile.bytes.toString('utf8')
      const r = await readSvg(svg)
      const named = [svgFile.name, pngFile.name, csvItem.name, csvButton.name]
      if (JSON.stringify(named) !== JSON.stringify([`${s.file}.svg`, `${s.file}.png`, `${s.file}.csv`, `${s.file}.csv`])) bad.names?.push(`${s.name}: ${named.join(', ')}`)
      // The picture: the head, the runs and dates, the lines under the chart, the legend, each line in its colour.
      // A run with no point at this request has its name in the legend and no line, as on the page (s5-embed's RTX PRO 6000 ×2).
      const lines = [...seen.head, `${seen.conditions}${s.limit === undefined ? '' : ` E2EL limit ${s.limit} s.`}`]
      const notes = [seen.colour.replace(/ The read-out names each line\.$/, ''), seen.overlap].filter((n) => n !== '')
      const words = r.texts.join('\n')
      const unnamed = seen.facts.series.map((/** @type {{ name: string }} */ x) => x.name).filter((/** @type {string} */ n) => !r.texts.slice(3).some((t) => t.includes(n)))
      const controls = seen.words.filter((w) => w !== seen.head[0] && !lines.join(' ').includes(w) && r.texts.some((t) => t.trim() === w))
      const paints = svg.match(/var\(|currentcolor/gi) ?? []
      const [ps, ss] = [pngSize(pngFile.bytes), svgSize(svg)]
      if (r.error !== null || !/Runs? measured .*Data as of /.test(r.lines[2]) || JSON.stringify(r.lines) !== JSON.stringify(lines) || JSON.stringify(r.notes) !== JSON.stringify(notes) || unnamed.length || controls.length || paints.length) bad.picture?.push(`${s.name}: ${JSON.stringify({ error: r.error, lines: r.lines, page: lines, notes: r.notes, pageNotes: notes, unnamed, controls, paints: paints.length })}`)
      if (JSON.stringify(r.curves) !== JSON.stringify(seen.curves) || r.curves.length !== seen.facts.series.filter((/** @type {{ points: unknown[] }} */ x) => x.points.length).length) bad.picture?.push(`${s.name} lines: ${JSON.stringify(r.curves)}, the page's ${JSON.stringify(seen.curves)}`)
      if (ss.w !== 960 || ps.w !== 2 * ss.w || ps.h !== 2 * ss.h) bad.picture?.push(`${s.name}: png ${JSON.stringify(ps)}, svg ${JSON.stringify(ss)}`)
      count.pictures++
      count.curves += r.curves.length
      dots(`${s.name}.svg`, svg)
      dots(`${s.name} names`, named.join(' '))
      // The limit.
      const l = await limitIn(svg)
      if (s.limit === undefined) {
        if (l.count || /limit/i.test(words)) bad.limit?.push(`${s.name}: a limit drawn or named where none applies (${l.count})`)
      } else {
        const off = l.line ? Math.abs(l.line.y - (l.plot.bottom + l.slope * s.limit)) : Number.POSITIVE_INFINITY
        const across = l.line && l.line.level && Math.abs(l.line.left - l.plot.left) < 0.5 && Math.abs(l.line.right - l.plot.right) < 0.5
        if (!(off <= 0.5) || !across || !l.under || !l.samePlace || JSON.stringify(l.dress) !== JSON.stringify(seen.dress) || seen.dress === null || (l.words !== null && l.words !== `E2EL limit ${s.limit} s`)) bad.limit?.push(`${s.name}: ${JSON.stringify({ off, ...l, page: seen.dress })}`)
        count.limits++
        count.furthest = Math.max(count.furthest, off)
      }
      // The CSV, both ways.
      if (!csvItem.bytes.equals(csvButton.bytes) || csvItem.bytes[0] !== 0xef) bad.csv?.push(`${s.name}: the menu's file and the button's differ`)
      await csvIs(s.name, seen, csvItem.bytes)
      // Another run chosen for the grid, by the Run select: both controls save that run's table.
      const other = seen.facts.series.map((/** @type {{ run: string }} */ x) => x.run).find((/** @type {string} */ id) => id !== seen.grid.run)
      const select = page.getByRole('combobox', { name: 'Run', exact: true })
      await select.click()
      await page.locator(`[role="listbox"][aria-label="Run"] [data-value="${other}"]`).click()
      await page.waitForFunction((id) => JSON.parse(document.querySelector('[data-grid-facts]')?.getAttribute('data-grid-facts') ?? 'null')?.run === id, other)
      const then = await shown(page)
      const [byMenu, byButton] = [await viaMenu(page, 'Table as CSV'), await catchFile(page, () => page.getByRole('button', { name: 'Export CSV' }).click())]
      if (byMenu.bytes.equals(csvItem.bytes)) bad.csv?.push(`${s.name}: the file is the same for another run`)
      if (byMenu.name !== csvItem.name || byButton.name !== csvItem.name) bad.names?.push(`${s.name}, another run: ${byMenu.name}, ${byButton.name}`)
      await csvIs(`${s.name}, another run, the menu`, then, byMenu.bytes)
      await csvIs(`${s.name}, another run, the button`, then, byButton.bytes)
      count.others++
      await close(page)
    }
    verdict('pooling each picture holds the head, the runs with their dates and the data\'s, the legend, each line in its colour on the page and the lines under the chart, and none of the bar\'s words; the PNG is twice its size', !bad.picture?.length, bad.picture?.length ? bad.picture : count)
    verdict('pooling the E2EL limit is in the picture: its line where the file\'s own ticks put it (0.5 px), under the runs\' lines, dressed as on the page, its value in the conditions; none where it does not apply', !bad.limit?.length && count.limits === 3, bad.limit?.length ? bad.limit : { limits: count.limits, furthest: count.furthest })
    verdict('pooling every file is named by model, task, input length, request and metric', !bad.names?.length, bad.names?.length ? bad.names : STATES.map((s) => s.file))

    // Every point failed at a length, on another run's grid; and no run ticked. The table alone, then neither.
    {
      const page = await openPool(`${R}&len=4096`)
      await openMenu(page)
      const whole = await menuState(page)
      dots('the menu', JSON.stringify(whole))
      await shot(page, 'pooling-menu-no-picture-1440.png')
      const csv = await viaMenu(page, 'Table as CSV')
      await csvIs('rerank-failed', await shown(page), csv.bytes)
      await close(page)
      const none = await open(`${R}&view=runs&on=`, 1440, 'keep', false)
      await trigger(none).waitFor()
      await openMenu(none)
      const unticked = await menuState(none)
      await close(none)
      // Cold, with every run file held back; a click then saves nothing.
      const ctx = await context(1440)
      const cold = await ctx.newPage()
      /** @type {(() => void)[]} */
      const held = []
      await cold.route('**/data/runs/*.json', (route) => new Promise((done) => held.push(() => done(route.continue()))))
      let saved = 0
      cold.on('download', () => saved++)
      await cold.goto(app.base + E)
      await trigger(cold).waitFor()
      await openMenu(cold)
      const waiting = await menuState(cold)
      await item(cold, 'Chart as PNG').click({ force: true })
      await cold.keyboard.press('Escape')
      await cold.getByRole('button', { name: 'Export CSV' }).click({ force: true })
      await cold.waitForTimeout(500)
      for (const h of held.splice(0)) h()
      await settlePool(cold)
      await openMenu(cold)
      const after = await menuState(cold)
      await shot(cold, 'pooling-menu-1440.png')
      await ctx.close()
      const [P, S, T, C] = ['Chart as PNG', 'Chart as SVG', 'Table as CSV', 'Copy link']
      const off = (/** @type {string | undefined} */ x) => `${x} (disabled)`
      const is = (/** @type {unknown} */ a, /** @type {unknown} */ b) => JSON.stringify(a) === JSON.stringify(b)
      verdict('pooling while the run files load no file can be saved, with no run ticked none either, with every point failed the table alone; the menu says why, and "Export CSV" follows it',
        is(waiting, { items: [off(P), off(S), off(T), C], why: 'Waiting for the run files.', button: true }) && saved === 0 && is(after, { items: [P, S, T, C], why: null, button: false }) &&
          is(unticked, { items: [off(P), off(S), off(T), C], why: 'No run is drawn.', button: true }) && is(whole, { items: [off(P), off(S), T, C], why: 'No measured point to draw.', button: false }), { waiting, saved, after, unticked, whole })
    }
    verdict('pooling "Table as CSV" and "Export CSV" save the same file: every length and concurrency of the grid\'s run, each value the served file\'s, unrounded, "failed" for a failed point, with each reason and cut under them', !bad.csv?.length && count.failed > 0 && count.said > 0 && count.others === STATES.length, bad.csv?.length ? bad.csv.slice(0, 8) : count)

    // A limit whose line is not placed: no picture, and the page says so.
    {
      const page = await openPool(`${E}&y=e2el50&eslo=0.02`)
      await page.evaluate(() => {
        new MutationObserver(() => document.querySelector('[data-export-stage] .limit-line[data-placed]')?.removeAttribute('data-placed')).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-placed'] })
      })
      let saved = 0
      page.on('download', () => saved++)
      await openMenu(page)
      await item(page, 'Chart as SVG').click()
      const told = await waitToast(page, 'Could not make the picture')
      await page.waitForTimeout(300)
      verdict('pooling with a limit set and its line not placed, no picture is saved, and a toast says it could not be made', told && saved === 0, { told, saved })
      await close(page)
    }

    // One picture at every window, a phone's too, where the page itself has no room for the limit's words.
    {
      /** @type {Record<string, unknown>} */
      const sizes = {}
      /** @type {Buffer[]} */
      const files = []
      for (const width of [1440, 375]) {
        const page = await openPool(`${E}&y=e2el50&eslo=0.02`, width)
        const f = await viaMenu(page, 'Chart as PNG')
        files.push(f.bytes)
        sizes[width] = pngSize(f.bytes)
        await close(page)
      }
      verdict('pooling one picture at 1440 and 375 px windows, byte for byte, the limit in it', files[0]?.equals(/** @type {Buffer} */ (files[1])) === true, sizes)
    }

    // Copy link: these exact runs, on the same view.
    {
      const page = await openPool(`${E}&batch=16&len=2048&y=e2el50&eslo=0.5`)
      const before = await shown(page)
      await openMenu(page)
      await item(page, 'Copy link').click()
      const told = await waitToast(page, 'Link copied')
      const link = await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1))
      await close(page)
      const fresh = await openPool(typeof link === 'string' && link.startsWith(app.base) ? new URL(link).hash : E)
      const again = await shown(fresh)
      await close(fresh)
      verdict('pooling Copy link copies the link to these exact runs; opened fresh it draws the same chart and grid', told && new URL(link).hash.includes('on=') && JSON.stringify([again.facts, again.grid]) === JSON.stringify([before.facts, before.grid]), { link: String(link).slice(0, 160) })
    }
    verdict('pooling no "·" in a file, its name or the menu', !bad.dots?.length, bad.dots?.length ? bad.dots : { files: count.pictures * 3 + 1 })
  }

  verdict('no page error', errors.length === 0, errors)
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
