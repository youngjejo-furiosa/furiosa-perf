/// <reference lib="dom" />
// Image + text in the browser (slice 4, plan task 9; D66-D69, D80): the task drawn as Text is, each run with its
// text-only line. Run by `npm run checks` against the assembled site; on its own, against the Vite dev server on 5181
// (harness.mjs explorerApp). Exit 1 on any FAIL.
//
//   click     from a fresh #explorer one click on "Image + text" draws its default pair, each run with its text-only
//             line after the runs, the line about them under the chart, the image tokens in line 3; no Back step
//   modes     the Text-only run select, in Compare since 14 Dec (chart controls placement, option A), works: "Same
//             text length", "Hide" and "Same total length" each chosen by pointer replace the address (no Back step;
//             the default removes the key), survive a reload and draw as chosen (the shapes the lines are drawn at,
//             none with Hide); reached by Tab from the last count row and chosen by keyboard, with a ring
//   views     slice 3's own gate on Image + text: Across releases draws every release with its text-only line; Pick
//             runs… ticks a run (a history entry, Back undoes it); a selected batch writes `b`; the drawer opens from
//             a Batches head on the image run (never a Text run), and Esc closes it
//   option    the changed-option run (max_soft_tokens=1120) can be ticked in Pick runs…, and is named by its option in
//             its row, its line, its text-only line and line 3 ("RNGD ×4 · max_soft_tokens=1120: 1120")
//   cold      Codex 1, task 8's list: under Best per side, from cold, with every Text file held back: the page waits
//             (the chart's placeholder, no line drawn without its paler line); once they are in, every winner with a
//             Text run has its line. In the comparison and in Across releases
//   keep      task 8's list: in Pick runs…, a tick of a run whose Text file is held back, beside a run with none: the
//             line already drawn stays (the chart busy, never the placeholder); then the new run and its paler line
//             join. And a tick beside runs that have Text files: their paler lines stay while the new one loads
//   narrow    at 375 px, the default and the text-only run's list open: nothing wider than the window
//
//   node scripts/explorer-image.mjs [--base <url>] [--only click,modes] [--shots dir]
//   --shots also takes task 9's pictures (1440 and 375), and, with --old, the old page on the default (served on 5183).
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { partsAsked } from './gate-lib.mjs'
import { explorerApp, fullShot, launch, printVerdict, readBasis, run, serve, SITE_OLD } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */
/**
 * @typedef {{ hash: string, length: number, q: Record<string, string>, runs: string[],
 *   lines: { of: string, shape: string | null, exact: boolean, name: string, points: number }[], tokens: Record<string, number> | null,
 *   paths: number, busy: string | null, placeholder: boolean, notes: { kind: string | undefined, text: string }[], three: string,
 *   heads: string[], main: string, differs: string[] }} Seen
 */

const RNGD = 'RNGD_4_furiosa-llm_2026.4.0--baseline--image-text--s4-image--202611240300'
const RTX = 'RTX-PRO-6000_4_vllm_0.12.0--baseline--image-text--s4-image--202611250300'
const H200 = 'H200_1_vllm_0.12.0--baseline--image-text--s4-image--202611250300'
const H100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--image-text--s4-image--202611250300'
const BUDGET = 'RNGD_4_furiosa-llm_2026.4.0--baseline--image-text--s4-image--mm-processor-kwargs-image-max_soft_tokens-1120---202611240300'
const S4 = '#explorer?task=image-text&model=s4-image'
const SHAPE = 'scen=768%2F1024%40512x512'
const picks = (/** @type {string[]} */ ids, vs = '') => `${S4}&${SHAPE}&view=runs&on=${ids.map(encodeURIComponent).join('~')}${vs ? `&vs=${encodeURIComponent(vs)}` : ''}`
const PALER = /^Paler lines: /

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
  // --old: the old viewer's reference site served here on 5183 (strict), for the picture of the old page.
  const oldAt = args.indexOf('--old')
  const withOld = oldAt >= 0
  if (withOld) args.splice(oldAt, 1)
  const whole = !args.includes('--only')
  const parts = partsAsked(args, ['click', 'modes', 'views', 'option', 'cold', 'keep', 'narrow'])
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

  const chartIn = (/** @type {Page} */ page) =>
    page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !document.querySelector('[data-facts][aria-busy="true"]'), null, { timeout: 15000 })
  const settle = async (/** @type {Page} */ page) => {
    await chartIn(page)
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(250)
  }
  /** A fresh page on an address, the chart drawn. */
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(`${hash.slice(0, 60)}: ${e.message}`))
    await page.goto(app.base + hash)
    await settle(page)
    return page
  }
  /**
   * What the page shows of Image + text: the runs and text-only lines in the blob, the notes, line 3 (from the basis
   * blob, B2 task 2) and what the head draws that is not the blob's, the address.
   * @returns {Promise<Seen>}
   */
  const read = async (/** @type {Page} */ page) => {
    const basis = await readBasis(page)
    const seen = await page.evaluate(() => {
      const host = /** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))
      const f = host ? JSON.parse(host.dataset.facts ?? '{"series":[]}') : { series: [] }
      return {
        hash: location.hash,
        length: history.length,
        q: Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] ?? '')),
        runs: f.series.filter((/** @type {any} */ s) => !s.textOnly).map((/** @type {any} */ s) => s.run),
        lines: f.series.filter((/** @type {any} */ s) => s.textOnly).map((/** @type {any} */ s) => ({ of: s.textOnly.of, shape: s.textOnly.shape, exact: s.textOnly.exact, name: s.name, points: s.points.length })),
        tokens: f.imageTokens ?? null,
        paths: host?.querySelectorAll('svg .ui-pareto-chart-curve').length ?? 0,
        busy: host?.getAttribute('aria-busy') ?? null,
        placeholder: !!host?.querySelector('[data-slot="pareto-chart"][aria-busy]'),
        notes: [...document.querySelectorAll('[data-chart-note]')].map((n) => ({ kind: /** @type {HTMLElement} */ (n).dataset.chartNote, text: n.textContent ?? '' })),
        heads: [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? ''),
        main: document.querySelector('main')?.textContent ?? '',
      }
    })
    return { ...seen, three: basis?.lines[2] ?? '', differs: basis?.differs ?? [] }
  }
  const select = (/** @type {Page} */ page) => page.getByRole('combobox', { name: 'Text-only run' })
  // The kit's Select closes on a scroll that moves its trigger, even one under way at the click (K27): the trigger is
  // scrolled into view first and the list opened again if it closed before an option could be picked.
  const choose = async (/** @type {Page} */ page, /** @type {string} */ label) => {
    const option = page.getByRole('listbox', { name: 'Text-only run' }).getByRole('option', { name: label, exact: true })
    for (let i = 0; i < 3; i++) {
      await select(page).scrollIntoViewIfNeeded()
      await page.waitForTimeout(200)
      await select(page).click()
      if (await option.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)) break
    }
    await option.click()
    await page.waitForTimeout(300)
    await settle(page)
  }
  // Every closed fold of the Pick runs… list opened, so every row can be ticked.
  const openFolds = async (/** @type {Page} */ page) => {
    const closed = page.locator('.run-list [data-slot="collapsible-trigger"][aria-expanded="false"]')
    for (let i = 0; i < 10 && (await closed.count()) > 0; i++) await closed.first().click()
    await page.waitForTimeout(400)
  }
  const wide = (/** @type {Page} */ page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth))
  /** @param {Page} page @param {string} name */
  const shot = async (page, name, full = true) => {
    if (!shots) return
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(300)
    if (full) await fullShot(page, { path: join(shots, `${name}.png`) })
    else await page.screenshot({ path: join(shots, `${name}.png`) })
    console.log(`  picture ${name}.png`)
  }

  try {
    // ---- click -------------------------------------------------------------------------------------------------
    if (parts.includes('click')) {
      const page = await open('#explorer')
      const before = await read(page)
      await page.getByRole('radio', { name: 'Image + text', exact: true }).click()
      await page.waitForFunction(() => location.hash.includes('task=image-text'))
      await settle(page)
      const r = await read(page)
      const ok =
        r.length === before.length && r.q.task === 'image-text' && r.runs.length === 2 && JSON.stringify(r.lines.map((l) => l.of)) === JSON.stringify(r.runs) &&
        r.lines.every((l) => l.points > 0) && r.paths === 4 && PALER.test(r.notes[0]?.text ?? '') && /image tokens per request: /.test(r.three) && r.differs.length === 0 &&
        JSON.stringify(r.heads) === JSON.stringify(r.runs) && !/is not rebuilt yet/.test(r.main)
      verdict('click: from a fresh #explorer one click on "Image + text" draws its default pair, each run with its text-only line, the line about them, the image tokens in line 3; no Back step',
        ok, { hash: r.hash, historyAdded: r.length - before.length, runs: r.runs, lines: r.lines, notes: r.notes, three: r.three, differs: r.differs })
      if (shots) await shot(page, 'image-text-default-1440')
      await page.close()
    }

    // ---- modes -------------------------------------------------------------------------------------------------
    if (parts.includes('modes')) {
      const page = await open(S4)
      const start = await read(page)
      /** @type {Record<string, unknown>} */
      const seen = { start: { q: start.q, lines: start.lines.map((l) => l.shape) } }
      let ok = start.lines.length === 2 && start.q.overlay === undefined
      for (const [label, value, shapes] of /** @type {const} */ ([
        ['Same text length', 'text', 2],
        ['Hide', 'off', 0],
        ['Same total length', undefined, 2],
      ])) {
        await choose(page, label)
        const r = await read(page)
        await page.reload()
        await settle(page)
        const back = await read(page)
        const shown = (await select(page).textContent()) ?? ''
        const good = r.q.overlay === value && r.length === start.length && r.lines.length === shapes && back.q.overlay === value && JSON.stringify(back.lines) === JSON.stringify(r.lines) && shown === label &&
          (value === 'off' ? r.notes.every((n) => n.kind !== 'text-only') : PALER.test(r.notes[0]?.text ?? ''))
        if (!good) ok = false
        seen[label] = { q: r.q.overlay ?? null, historyAdded: r.length - start.length, lines: r.lines.map((l) => `${l.shape}${l.exact ? '' : ' nearest'}`), reloaded: back.q.overlay ?? null, shown, note: r.notes[0]?.text.slice(0, 60) ?? null }
      }
      // "Same text length" draws the Text run at the text length; "Same total length" at text + image tokens.
      verdict('modes: each of the three choices replaces the address (the default removes the key), survives a reload and draws as chosen', ok, seen)
      // Keyboard: Tab from the last count row (RTX PRO 6000's) reaches the select, the next control in Compare, with a
      // ring; Enter opens it, the arrows move, Enter chooses.
      await page.getByRole('radiogroup', { name: 'RTX PRO 6000' }).getByRole('radio', { checked: true }).focus()
      await page.keyboard.press('Tab')
      await page.waitForTimeout(400)
      const ring = await page.evaluate(() => {
        const a = /** @type {HTMLElement} */ (document.activeElement)
        const c = getComputedStyle(a)
        return { what: a.getAttribute('role'), visible: a.matches(':focus-visible'), shows: (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0) || (c.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\) 0px 0px 0px 0px$/.test(c.boxShadow)) }
      })
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(400)
      await settle(page)
      const keyed = await read(page)
      verdict('modes: the select reached by keyboard with a ring, and a choice made from the keyboard is written',
        ring.what === 'combobox' && ring.shows && keyed.q.overlay === 'text', { ring, overlay: keyed.q.overlay ?? null })
      await page.close()
    }

    // ---- views -------------------------------------------------------------------------------------------------
    if (parts.includes('views')) {
      // Across releases: every release of RNGD ×4, each with its paler line.
      const rel = await open(`${S4}&view=releases`)
      const r = await read(rel)
      verdict('views: Across releases on Image + text draws every release, each with its text-only line, Batches one column per release',
        r.runs.length === 3 && JSON.stringify(r.lines.map((l) => l.of)) === JSON.stringify(r.runs) && JSON.stringify(r.heads) === JSON.stringify(r.runs) && r.notes.some((n) => n.kind === 'colour'),
        { runs: r.runs.map((x) => x.split('--')[0]), lines: r.lines.map((l) => l.shape), notes: r.notes.map((n) => n.kind) })
      if (shots) await shot(rel, 'image-text-releases-three-1440')
      await rel.close()

      // Pick runs…: a tick adds an entry; Back undoes it.
      const page = await open(picks([RNGD, RTX], RTX))
      const t0 = await read(page)
      await openFolds(page)
      await page.locator(`.run-list [data-run="${H200}"] label`).click()
      await page.waitForFunction(() => location.hash.includes('H200'))
      await settle(page)
      const t1 = await read(page)
      await page.goBack()
      await settle(page)
      const t2 = await read(page)
      verdict('views: Pick runs… on Image + text: a tick adds a history entry and draws the run (H200 ×1, no Text run, so no paler line); Back undoes it',
        t1.length === t0.length + 1 && t1.runs.includes(H200) && !t1.lines.some((l) => l.of === H200) && t1.lines.length === 2 && JSON.stringify(t2.runs) === JSON.stringify(t0.runs),
        { before: t0.runs.length, ticked: t1.runs.length, lines: t1.lines.length, back: t2.runs.length })

      // A selected batch: a row click writes b (replace).
      const row = page.locator('table[aria-label^="Batches"] tbody tr[data-batch="16"]')
      await row.click()
      await page.waitForTimeout(300)
      const sel = await read(page)
      verdict('views: a Batches row selected on Image + text writes b with no Back step', sel.q.b === '16' && sel.length === t2.length, { b: sel.q.b ?? null, historyAdded: sel.length - t2.length })

      // The drawer: from a Batches head, on the image run, never a Text run; Esc closes it.
      await page.locator('table[aria-label^="Batches"] thead th[data-run] a').first().click()
      await page.waitForFunction(() => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open), null, { timeout: 10000 })
      await page.waitForTimeout(400)
      const d = await page.evaluate(() => {
        const dlg = /** @type {HTMLDialogElement} */ (document.querySelector('dialog.run-drawer'))
        return { drawer: new URLSearchParams(location.hash.split('?')[1] ?? '').get('drawer'), facts: JSON.parse(dlg.dataset.drawer ?? 'null'), options: [...dlg.querySelectorAll('[role="option"]')].map((o) => /** @type {HTMLElement} */ (o).dataset.value) }
      })
      if (shots) await shot(page, 'image-text-drawer-1440', false)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(500)
      const closed = await page.evaluate(() => ({ open: !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open), drawer: new URLSearchParams(location.hash.split('?')[1] ?? '').get('drawer') }))
      verdict('views: the drawer opens on Image + text from a Batches head, on the image run (its task image-text), and Esc closes it',
        d.drawer === RNGD && !closed.open && closed.drawer === null && /image-text/.test(JSON.stringify(d.facts ?? {})) && !/--text--/.test(d.drawer ?? ''),
        { drawer: d.drawer?.split('--')[0] ?? null, task: /image-text/.test(JSON.stringify(d.facts ?? {})), closed })
      await page.close()
    }

    // ---- option ------------------------------------------------------------------------------------------------
    if (parts.includes('option')) {
      const page = await open(picks([RNGD, RTX], RTX))
      await openFolds(page)
      const row = page.locator(`.run-list [data-run="${BUDGET}"]`)
      const rowName = (await row.textContent()) ?? ''
      await row.locator('label').click()
      await page.waitForFunction(() => location.hash.includes('1120'))
      await settle(page)
      const r = await read(page)
      const line = r.lines.find((l) => l.of === BUDGET)
      verdict('option: the changed-option run is ticked in Pick runs… and named by its option: its row, its text-only line, line 3 with a colon before its figure',
        /max_soft_tokens=1120/.test(rowName) && r.runs.includes(BUDGET) && /max_soft_tokens=1120 · text only 2048\/1024/.test(line?.name ?? '') && / · max_soft_tokens=1120: 1120(,| ·)/.test(r.three) && r.differs.length === 0,
        { row: rowName, line: line?.name ?? null, three: r.three, differs: r.differs })
      await page.close()
    }

    // ---- cold --------------------------------------------------------------------------------------------------
    if (parts.includes('cold'))
      for (const [view, hash] of [['comparison', `${S4}&counts=best`], ['Across releases', `${S4}&counts=best&view=releases`]]) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        page.on('pageerror', (e) => errors.push(e.message))
        /** @type {() => void} */
        let release = () => {}
        const held = new Promise((done) => (release = () => done(undefined)))
        /** @type {string[]} */
        const heldIds = []
        await page.route('**/data/runs/*.json', async (route) => {
          const id = decodeURIComponent(route.request().url().split('/data/runs/')[1]?.replace(/\.json$/, '') ?? '')
          if (/--text--/.test(id)) {
            heldIds.push(id)
            await held
          }
          await route.continue()
        })
        await page.goto(app.base + hash)
        // Every image file is in and scored; the Text files asked for are held.
        await page.waitForFunction(() => !!document.querySelector('[data-resolved]'), null, { timeout: 15000 })
        await page.waitForTimeout(1500)
        const during = await read(page)
        release()
        await settle(page)
        const after = await read(page)
        const ok =
          heldIds.length > 0 && during.placeholder && during.runs.length === 0 && during.lines.length === 0 &&
          after.runs.length > 0 && after.lines.length === new Set(heldIds).size && after.lines.every((l) => after.runs.includes(l.of) && l.points > 0)
        verdict(`cold: Best per side, ${view}, from cold with every Text file held back: the chart's placeholder, no line drawn; once in, every winner with a Text run has its line`,
          ok, { held: heldIds.map((x) => x.split('--')[0]), during: { placeholder: during.placeholder, runs: during.runs.length, lines: during.lines.length }, after: { runs: after.runs.map((x) => x.split('--')[0]), lines: after.lines.map((l) => l.of.split('--')[0]) } })
        await page.close()
      }

    // ---- keep --------------------------------------------------------------------------------------------------
    if (parts.includes('keep')) {
      // H200 ×1 alone (no Text run, so no Text file on screen); tick RNGD ×4 with its Text file held back.
      for (const [name, start, tick, textOf, linesBefore] of /** @type {const} */ ([
        ['beside a run with no Text file', [H200], RNGD, 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s4-image--202611240300', 0],
        ['beside runs with their paler lines', [RNGD, H200], RTX, 'RTX-PRO-6000_4_vllm_0.12.0--baseline--text--s4-image--202611250300', 1],
      ])) {
        const page = await open(picks([...start]))
        const before = await read(page)
        /** @type {() => void} */
        let release = () => {}
        const held = new Promise((done) => (release = () => done(undefined)))
        await page.route(`**/data/runs/${encodeURIComponent(textOf)}.json`, async (route) => {
          await held
          await route.continue()
        })
        await openFolds(page)
        await page.locator(`.run-list [data-run="${tick}"] label`).click()
        await page.waitForFunction((t) => location.hash.includes(encodeURIComponent(t).slice(0, 20)), tick)
        await page.waitForTimeout(800)
        const during = await read(page)
        release()
        await settle(page)
        const after = await read(page)
        const ok =
          before.lines.length === linesBefore && !during.placeholder && during.busy === 'true' && during.paths >= before.paths &&
          before.runs.every((id) => during.runs.includes(id)) && before.lines.every((l) => during.lines.some((m) => m.of === l.of)) &&
          after.runs.includes(tick) && after.lines.some((l) => l.of === tick) && after.busy === null
        verdict(`keep: in Pick runs…, a tick whose Text file is held back, ${name}: what was drawn stays (busy, never the placeholder); then the run and its paler line join`,
          ok, { before: { runs: before.runs.length, lines: before.lines.length, paths: before.paths }, during: { runs: during.runs.length, lines: during.lines.length, paths: during.paths, busy: during.busy, placeholder: during.placeholder }, after: { runs: after.runs.length, lines: after.lines.length, busy: after.busy } })
        await page.close()
      }
    }

    // ---- narrow ------------------------------------------------------------------------------------------------
    if (parts.includes('narrow')) {
      const seen = []
      const page = await open('#explorer?task=image-text', 375, 800)
      seen.push({ what: 'default', width: await wide(page) })
      if (shots) await shot(page, 'image-text-default-375')
      await page.goto(app.base + S4)
      await settle(page)
      if (shots) await shot(page, 'image-text-lines-on-375')
      // The text-only run's list open (it is drawn by the kit, over the page).
      await select(page).scrollIntoViewIfNeeded()
      await select(page).click()
      const listOpen = await page.getByRole('listbox', { name: 'Text-only run' }).waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)
      // The list is a popover over the page: it adds no scroll width, so its own box and its options are measured.
      const list = await page.getByRole('listbox', { name: 'Text-only run' }).evaluate((l) => {
        const r = l.getBoundingClientRect()
        const cut = [...l.querySelectorAll('[role="option"]')].filter((o) => o.scrollWidth > o.clientWidth + 0.5 || o.getBoundingClientRect().right > innerWidth + 0.5).map((o) => o.textContent)
        return { left: Math.round(r.left), right: Math.round(r.right), inside: r.left >= -0.5 && r.right <= innerWidth + 0.5, cut }
      }).catch(() => null)
      seen.push({ what: 'text-only lines on, its list open', listOpen, list, width: list?.inside && list.cut.length === 0 ? await wide(page) : 9999 })
      await page.keyboard.press('Escape')
      verdict('narrow: at 375 px nothing is wider than the window on Image + text, default and with the text-only run\'s list open', seen.every((x) => x.width <= 375) && listOpen, seen)
      await page.close()
    }

    // ---- the pictures of task 9 (with --shots) -------------------------------------------------------------------
    if (shots && whole) {
      // The text-only lines on, the row that draws them in Compare.
      const on = await open(S4)
      await shot(on, 'image-text-lines-on-1440')
      // The column scrolls by itself at 1440: its own picture, scrolled to the Text-only run row.
      await on.evaluate(() => {
        const row = [...document.querySelectorAll('.side-page-column label')].find((l) => l.textContent === 'Text-only run')
        row?.scrollIntoView({ block: 'center' })
      })
      await on.waitForTimeout(300)
      await on.locator('.side-page-column').screenshot({ path: join(shots, 'image-text-lines-on-column-1440.png') })
      console.log('  picture image-text-lines-on-column-1440.png')
      await on.close()
      for (const [name, hash] of [
        ['image-text-same-text-length-1440', `${S4}&overlay=text`],
        ['image-text-hide-1440', `${S4}&overlay=off`],
        ['image-text-larger-image-nearest-1440', `${S4}&scen=768%2F1024%401024x1024`],
        ['image-text-no-counter-1440', picks([RNGD, H100], H100)],
        ['image-text-no-text-run-model-1440', '#explorer?task=image-text&model=s4-image-notext'],
        ['image-text-rack-chart-1440', `${S4}&rackview=show`],
      ]) {
        const page = await open(hash)
        if (/rackview=show/.test(hash)) await page.waitForFunction(() => !!document.querySelector('[data-rack]:not([aria-busy]) [data-slot="bar-chart"] svg, [data-rack] [data-rack-empty]'), null, { timeout: 15000 })
        await shot(page, name)
        await page.close()
      }
      if (withOld) {
        const oldBase = await serve(SITE_OLD, 5183)
        const old = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await old.goto(`${oldBase}#explorer?task=image-text`)
        await old.waitForSelector('svg.chart[data-chart="main"]', { timeout: 15000 })
        await old.waitForTimeout(800)
        await old.screenshot({ path: join(shots, 'old-image-text-default-1440.png'), fullPage: true })
        console.log('  picture old-image-text-default-1440.png')
        await old.close()
      }
    }
    verdict('no page errors', errors.length === 0, errors.join(' / ') || 'none')
  } catch (e) {
    verdict('explorer-image', false, { threw: e instanceof Error ? e.message.split('\n').slice(0, 3).join(' / ') : String(e) })
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
