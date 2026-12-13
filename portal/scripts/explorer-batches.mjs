/// <reference lib="dom" />
// Explorer's Batches in the browser (slice 2, plan task 9; task 10 folds it into `npm run checks`). The new app on the
// Vite dev server (port 5181, strictPort), started and stopped here; the live portal plays no part. Exit 1 on any FAIL.
//
//   swatch   every Batches column head has a swatch (none missing: Codex 23), and its computed colour equals the
//            computed stroke of that run's line in the chart (D24, Codex 16)
//   slo      the SLO in words only (decision 5; designer, 12 Dec: no rule in the table): on each case, no table cell
//            has a bottom border other than the row's own hairline, and the line under the table equals what
//            batches.ts gives for the same runs, read here through the dev server; the x-order case (Gemma RNGD ×8 at
//            81.4) is also written out by hand
//
//   chips    (part 2) picking a chip changes the table's metric and writes `table`, replacing the address; the chart's
//            blob is unchanged; the "more" menu picks a metric, closes, and its button names it with the pressed look
//            of a chip (computed fill equal to a pressed chip's)
//   follow   (part 2) with no metric picked, changing Y through the Chart group's own select moves the table and the
//            follow line shows; after a pick, changing Y leaves the table and the line is gone
//   select   (part 2) the batch button selects its row from the keyboard (Tab, Enter) with a visible ring; a click on a
//            value cell selects that row; pressing the selected one's button again clears it; one row at most is
//            selected, and the address does not change
//   copy     (part 2) "copy all metrics" on the selected row: the text handed to the clipboard and read back from it
//            equals pairCopyText (run here through the dev server); independently, its first three lines are the
//            chart's head as shown, and each raw value, formatted, is the cell the table shows for that metric; the
//            label reads "Copied", then "Copy all metrics" again
//   links    (part 2) each run name in the column heads opens Run details for that run on the shape shown, and Back
//            returns to Explorer with the same model and shape
//
//   node scripts/explorer-batches.mjs                every check
//   node scripts/explorer-batches.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-batches.mjs --shots dir    also the pictures: the SLO line's four cases at 1440 px (the
//                                                    panel at 2x, and the page), and part 2's states at 1440 and 375
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, launch, run } from './harness.mjs'


// The cases of the pictures: [file, address, what the line under the table must say where written out by hand].
const CASES = /** @type {const} */ ([
  ['default-pair-slo-20', '#explorer', undefined],
  ['x-order-slo-81-4', '#explorer?counts=hand&rn=8&gn=2&slo=81.4', 'SLO 81.4 tok/s per user: RNGD ×8 between b4 and b8 · RTX PRO 6000 ×2 between b1 and b2'],
  ['exact-hit-slo-20', '#explorer?model=explorer-slo-edges', 'SLO 20 tok/s per user: RNGD ×4 at b8 · RTX PRO 6000 ×2 has one batch only'],
  ['slo-unreached-500', '#explorer?slo=500', 'SLO 500 tok/s per user: RNGD ×4 below it at every batch · RTX PRO 6000 ×2 below it at every batch'],
])

/** @typedef {import('playwright-core').Page} Page */

/** Opens an address and waits for the chart and the Batches table. @param {Page} page @param {string} url */
async function openBatches(page, url) {
  await page.goto('about:blank')
  await page.goto(url)
  await page.waitForFunction(
    () => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !!document.querySelector('[data-batches-slo]'),
    null,
    { timeout: 15000 },
  )
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
}

/** What the page shows of Batches: the column runs, the ruled cells, the two lines. @param {Page} page */
async function readBatches(page) {
  return page.evaluate(() => {
    const table = /** @type {HTMLTableElement} */ (document.querySelector('table[aria-label^="Batches"]'))
    const runs = [...table.querySelectorAll('thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? '')
    // Any cell whose bottom edge differs from the rows' own hairline (a rule, dashed or solid, would).
    const ruled = [...table.querySelectorAll('tbody tr')].flatMap((tr) =>
      [...tr.querySelectorAll('td')].flatMap((td, i) => {
        const cs = getComputedStyle(td)
        const edge = `${cs.borderBottomStyle} ${cs.borderBottomWidth}`
        return edge === 'solid 1px' || edge === 'none 0px' ? [] : [{ column: i, batch: Number(/** @type {HTMLElement} */ (tr).dataset.batch), edge }]
      }),
    )
    return {
      runs,
      ruled,
      slo: document.querySelector('[data-batches-slo]')?.textContent ?? '',
      failed: document.querySelector('[data-batches-failed]')?.textContent ?? null,
    }
  })
}

async function main() {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  }
  // The dev server on 5181, or with --base the assembled site `npm run checks` serves (harness.mjs explorerApp).
  const app = await explorerApp(args)
  const dev = { ssrLoadModule: app.load, close: async () => {} }
  try {
    const base = app.base
    // The rules the page uses, loaded here to work out what each case must show.
    const { decodeRunFile } = await dev.ssrLoadModule('/src/data/point.ts')
    const { pairShown } = await dev.ssrLoadModule('/src/domain/explorer/series.ts')
    const { buildBatches, batchesSloText } = await dev.ssrLoadModule('/src/domain/explorer/batches.ts')
    const { findMetric } = await dev.ssrLoadModule('/src/domain/metrics.ts')
    const { serverPower } = await dev.ssrLoadModule('/src/domain/server-power.ts')
    const browser = await launch()
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))

    // swatch: each head's swatch against its run's line.
    for (const hash of ['#explorer', '#explorer?model=explorer-best-layout&counts=best', '#explorer?model=no-client-command']) {
      await openBatches(page, base + hash)
      const seen = await page.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
        const facts = JSON.parse(host.dataset.facts ?? '{}')
        // The kit paints its list (brand first) in reverse, so the brand is on top.
        const strokes = [...host.querySelectorAll('svg .ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke).reverse()
        const strokeOf = Object.fromEntries(facts.series.map((/** @type {{ run: string }} */ s, /** @type {number} */ i) => [s.run, strokes[i]]))
        const heads = [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')]
        return heads.map((th) => {
          const run = /** @type {HTMLElement} */ (th).dataset.run ?? ''
          const sw = th.querySelector('.series-swatch')
          const box = sw?.getBoundingClientRect()
          return {
            run: run.slice(0, 40),
            swatch: sw ? getComputedStyle(sw).backgroundColor : null,
            size: box ? `${box.width}x${box.height}` : null,
            stroke: strokeOf[run] ?? null,
          }
        })
      })
      const ok = seen.length > 0 && seen.every((s) => s.swatch !== null && s.swatch === s.stroke && s.size !== '0x0')
      verdict(`Batches swatch equals line, ${hash}`, ok, seen)
    }

    // slo: the rule and the line, against batches.ts on the same runs.
    for (const [file, hash, written] of CASES) {
      await openBatches(page, base + hash)
      const seen = await readBatches(page)
      const resolved = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      const shown = []
      for (const id of seen.runs) {
        const res = await fetch(`${base}data/runs/${encodeURIComponent(id)}.json`)
        const loaded = decodeRunFile(await res.json())
        shown.push({ id, loaded })
      }
      const index = await (await fetch(`${base}data/index.json`)).json()
      const runOf = (/** @type {string} */ id) => index.runs.find((/** @type {{ id: string }} */ r) => r.id === id)
      const pair = { rngd: runOf(seen.runs[0] ?? ''), rtx: runOf(seen.runs[1] ?? '') }
      const loaded = new Map(shown.map((s) => [s.id, s.loaded]))
      const model = buildBatches(pairShown(pair, loaded, resolved.shape), findMetric(resolved.table), resolved.tableFollows, resolved.slo, {
        serverPower: serverPower({}),
        scale: 'measured',
      })
      const want = { ruled: [], slo: batchesSloText(model) }
      const got = { ruled: seen.ruled, slo: seen.slo }
      const ok = JSON.stringify(got) === JSON.stringify(want) && (written === undefined || seen.slo === written)
      verdict(`SLO in words, no rule, ${file} (${hash})`, ok, { seen, want })
      if (shots) {
        const sharp = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
        await openBatches(sharp, base + hash)
        const card = sharp.locator('table[aria-label^="Batches"]').locator('xpath=ancestor::*[@data-slot="card"][1]')
        await card.screenshot({ path: join(shots, `${file}-1440-2x.png`) })
        await sharp.close()
        await page.screenshot({ path: join(shots, `${file}-1440-page.png`), fullPage: true })
        console.log(`picture ${file}: line "${seen.slo}"; rule ${JSON.stringify(seen.ruled)}; failed ${JSON.stringify(seen.failed)}`)
      }
    }
    await partTwo({ browser, base, dev, verdict, shots })
    verdict('no page error', errors.length === 0, errors)
  } finally {
    await dev.close()
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
}


/** The Batches card. @param {Page} page */
const card = (page) => page.locator('table[aria-label^="Batches"]').locator('xpath=ancestor::*[@data-slot="card"][1]')
/** The table's metric, the follow line, the selected rows, the address. @param {Page} page */
async function state(page) {
  return page.evaluate(() => ({
    table: document.querySelector('table[aria-label^="Batches"]')?.getAttribute('aria-label')?.replace('Batches · ', ''),
    follows: (document.body.textContent ?? '').includes('Follows the chart’s Y axis until you pick a metric.'),
    selected: [...document.querySelectorAll('table[aria-label^="Batches"] tbody tr[aria-selected="true"]')].map((tr) => Number(/** @type {HTMLElement} */ (tr).dataset.batch)),
    hash: location.hash,
    history: history.length,
    facts: document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '',
  }))
}

/**
 * Part 2 of task 9: chips, "more", the follow rule, selection, copy, links.
 * @param {{ browser: import('playwright-core').Browser, base: string, dev: { ssrLoadModule: (path: string) => Promise<Record<string, any>> }, verdict: (n: string, ok: boolean, saw: unknown) => void, shots: string | undefined }} o
 */
async function partTwo({ browser, base, dev, verdict, shots }) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/$/, '') })
  // What the page hands the clipboard, recorded as well as read back.
  await context.addInitScript(() => {
    // about:blank has no clipboard.
    if (!navigator.clipboard) return
    const w = navigator.clipboard.writeText.bind(navigator.clipboard)
    // @ts-ignore
    window.__handed = []
    navigator.clipboard.writeText = (t) => {
      // @ts-ignore
      window.__handed.push(t)
      return w(t)
    }
  })
  const page = await context.newPage()
  const errors = /** @type {string[]} */ ([])
  page.on('pageerror', (e) => errors.push(e.message))
  const metricGroup = () => page.getByRole('radiogroup', { name: 'Metric' })

  // chips
  await openBatches(page, base + '#explorer')
  const before = await state(page)
  await metricGroup().getByRole('radio', { name: 'Output TPS' }).click()
  await page.waitForFunction(() => document.querySelector('table[aria-label="Batches · Output TPS"]'))
  const afterChip = await state(page)
  verdict('a chip changes the table and writes table=out (replacing), not the chart', afterChip.table === 'Output TPS' && /table=out/.test(afterChip.hash) &&
    afterChip.history === before.history && afterChip.facts === before.facts && !afterChip.follows, { before: { ...before, facts: before.facts.length }, after: { ...afterChip, facts: afterChip.facts.length } })
  const more = page.locator('[data-slot="dropdown-menu-trigger"].batches-more')
  // The kit closes a menu when a scroll moves its trigger: scroll first, then picture the open menu without scrolling.
  await card(page).scrollIntoViewIfNeeded()
  await more.click()
  await page.getByRole('menuitemradio', { name: 'TTFT p99' }).waitFor()
  // The menu fades in and the caret turns: picture it once both are done.
  await page.waitForTimeout(500)
  if (shots) {
    const box = await card(page).boundingBox()
    if (box) await page.screenshot({ path: join(shots, 'more-menu-open-1440.png'), clip: { x: box.x, y: Math.max(0, box.y), width: box.width, height: Math.min(box.height, 900 - Math.max(0, box.y)) } })
  }
  await page.getByRole('menuitemradio', { name: 'TTFT p99' }).click()
  await page.waitForFunction(() => document.querySelector('table[aria-label="Batches · TTFT p99"]'))
  // Read the button's fill away from the pointer and after the kit's colour transition.
  await page.mouse.move(5, 5)
  await page.waitForTimeout(500)
  const afterMore = await state(page)
  const look = await page.evaluate(() => {
    const trigger = /** @type {HTMLElement} */ (document.querySelector('.batches-more'))
    // A pressed chip's fill: the kit's pressed role, resolved in the page.
    const probe = document.createElement('span')
    probe.style.backgroundColor = 'var(--ui-color-pressed)'
    trigger.parentElement?.append(probe)
    const pressed = getComputedStyle(probe).backgroundColor
    probe.remove()
    return { text: trigger.textContent, active: trigger.hasAttribute('data-active'), fill: getComputedStyle(trigger).backgroundColor, pressed, open: [...document.querySelectorAll('[role="menu"]')].some((m) => m.matches(':popover-open')),
      checked: [...(trigger.closest('[role="radiogroup"]')?.querySelectorAll('[data-slot="toggle-group-item"][aria-checked="true"]') ?? [])].length }
  })
  verdict('"more" picks TTFT p99: the menu closes, its button names the metric with a pressed chip’s fill, no chip pressed', afterMore.table === 'TTFT p99' && /table=ttft99/.test(afterMore.hash) &&
    look.text === 'TTFT p99' && look.active && look.fill === look.pressed && !look.open && look.checked === 0 && afterMore.facts === before.facts, { look, hash: afterMore.hash })
  if (shots) await card(page).screenshot({ path: join(shots, 'more-metric-ttft99-1440.png') })

  // follow: Y through the Chart group's own select
  // The Y select sits below the column's fold at 900 px: a click that scrolls the column would close its list (the kit
  // closes a list whose trigger a scroll moves), so it is scrolled into view first.
  const pickY = async (/** @type {string} */ name) => {
    const y = page.getByRole('combobox', { name: 'Y axis · metric' })
    await y.scrollIntoViewIfNeeded()
    await y.click()
    await page.getByRole('option', { name, exact: true }).click()
    await page.waitForFunction((n) => (document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '').includes(`"y":"${n}"`), name === 'Output TPS' ? 'out' : name === 'Power' ? 'power' : 'tps_kw')
  }
  await openBatches(page, base + '#explorer')
  const fresh = await state(page)
  await pickY('Output TPS')
  await page.waitForFunction(() => document.querySelector('table[aria-label="Batches · Output TPS"]'))
  const followed = await state(page)
  await metricGroup().getByRole('radio', { name: 'TPOT p50' }).click()
  await page.waitForFunction(() => document.querySelector('table[aria-label="Batches · TPOT p50"]'))
  await pickY('Power')
  await page.waitForTimeout(200)
  const stayed = await state(page)
  verdict('Y moves the table only while it follows (through the Y select)', fresh.table === 'TPS per kW' && fresh.follows && followed.table === 'Output TPS' && followed.follows &&
    stayed.table === 'TPOT p50' && !stayed.follows && /y=power/.test(stayed.hash), { fresh: [fresh.table, fresh.follows], followed: [followed.table, followed.follows], stayed: [stayed.table, stayed.follows, stayed.hash] })

  // select
  await openBatches(page, base + '#explorer')
  const hash0 = (await state(page)).hash
  const b32 = page.locator('tr[data-batch="32"] th button')
  await b32.focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Tab')
  const ring = await b32.evaluate((b) => new Promise((r) => setTimeout(() => r({ focused: document.activeElement === b, visible: b.matches(':focus-visible'), shadow: getComputedStyle(b).boxShadow }), 400)))
  await page.keyboard.press('Enter')
  const byKey = await state(page)
  if (shots) await card(page).screenshot({ path: join(shots, 'selected-keyboard-b32-1440.png') })
  await page.locator('tr[data-batch="64"] td').first().click()
  const byClick = await state(page)
  await page.locator('tr[data-batch="64"] th button').click()
  const cleared = await state(page)
  const pressed = await page.locator('tbody th button[aria-pressed="true"]').count()
  const r = /** @type {{ focused: boolean, visible: boolean, shadow: string }} */ (ring)
  verdict('a row is selected from the keyboard (ring shown), by a click on a cell, and cleared by its button; the address stays', r.focused && r.visible && r.shadow !== 'none' && !/transparent|rgba\(0, 0, 0, 0\)/.test(r.shadow.split(' 0px')[0] ?? '') &&
    JSON.stringify(byKey.selected) === '[32]' && JSON.stringify(byClick.selected) === '[64]' && cleared.selected.length === 0 && pressed === 0 && cleared.hash === hash0 && byKey.hash === hash0,
    { ring, byKey: byKey.selected, byClick: byClick.selected, cleared: cleared.selected, hash: [hash0, byKey.hash, cleared.hash] })

  // copy
  const { readExplorer, resolveScenario } = await dev.ssrLoadModule('/src/domain/explorer/state.ts')
  const { compareOf } = await dev.ssrLoadModule('/src/domain/explorer/compare.ts')
  const { pairCopyText } = await dev.ssrLoadModule('/src/pages/explorer/explorer-page.tsx')
  const { decodeRunFile } = await dev.ssrLoadModule('/src/data/point.ts')
  const { serverPower } = await dev.ssrLoadModule('/src/domain/server-power.ts')
  const { formatNumber } = await dev.ssrLoadModule('/src/domain/format.ts')
  const { METRICS } = await dev.ssrLoadModule('/src/domain/metrics.ts')
  const index = await (await fetch(`${base}data/index.json`)).json()
  const featured = await (await fetch(`${base}featured.json`)).json()
  for (const [file, hash, conc] of /** @type {const} */ ([['copy-default-b32', '#explorer', 32], ['copy-failed-b64', '#explorer?model=explorer-same-count', 64]])) {
    await openBatches(page, base + hash)
    await page.evaluate(() => navigator.clipboard.writeText('placeholder'))
    await page.locator(`tr[data-batch="${conc}"] th button`).click()
    const copyButton = page.locator(`tr[data-batch="${conc}"]`).getByRole('button', { name: /Copy all metrics|Copied/ })
    await copyButton.click()
    await page.waitForFunction(() => /Copied/.test(document.querySelector('tbody tr[aria-selected="true"]')?.textContent ?? ''))
    if (shots) await card(page).screenshot({ path: join(shots, `${file}-copied-1440.png`) })
    const got = await page.evaluate(async () => ({ read: await navigator.clipboard.readText(), // @ts-ignore
      handed: window.__handed.at(-1) }))
    const settings = Object.fromEntries(new URLSearchParams(hash.split('?')[1] ?? ''))
    const s = resolveScenario(index, featured, readExplorer(settings))
    const ctx = { serverPower: serverPower(settings), scale: 'measured' }
    const compare = compareOf(index, s, readExplorer(settings), undefined, ctx)
    const loaded = new Map()
    for (const run of [compare.rngd, compare.rtx]) if (run) loaded.set(run.id, decodeRunFile(await (await fetch(`${base}data/runs/${encodeURIComponent(run.id)}.json`)).json()))
    const want = pairCopyText(s, compare, loaded, index.generated, ctx)(conc)
    // Independently of copyRowText: the head as shown, and each value against the table's own cell for that metric.
    const head = await page.evaluate(() => [document.querySelector('[data-facts]')?.closest('[data-slot="card"]')?.querySelector('h2')?.textContent ?? '',
      ...[2, 3].map((n) => document.querySelector(`[data-basis="${n}"]`)?.textContent ?? '')])
    const lines = got.read.split('\n')
    const cellsOk = []
    for (const m of METRICS.filter((/** @type {{ built: boolean }} */ x) => x.built)) {
      if (m.chip) await metricGroup().getByRole('radio', { name: m.label, exact: true }).click()
      else {
        await page.locator('.batches-more').click()
        await page.getByRole('menuitemradio', { name: m.label, exact: true }).click()
      }
      await page.waitForFunction((l) => document.querySelector(`table[aria-label="Batches · ${l}"]`), m.label)
      const shown = await page.evaluate((c) => [...document.querySelectorAll(`tr[data-batch="${c}"] td.batches-num`)].map((td) => td.textContent), conc)
      const row = lines.find((l) => { const name = l.split('\t')[0] ?? ''; return name === m.label || name === `${m.label} (${m.unit})` })?.split('\t').slice(1) ?? []
      const asShown = row.map((v) => (v === 'failed' ? 'failed' : v === '' ? '—' : formatNumber(Number(v))))
      cellsOk.push({ metric: m.id, ok: JSON.stringify(asShown) === JSON.stringify(shown), asShown, shown })
    }
    await page.waitForTimeout(1400)
    const label = await page.locator(`tr[data-batch="${conc}"]`).getByRole('button', { name: /Copy all metrics|Copied/ }).textContent()
    verdict(`copy all metrics, ${hash} b${conc}: read back equals pairCopyText; head as shown; every value is the table’s cell; "Copied" then back`,
      got.read === want && got.handed === want && JSON.stringify(lines.slice(0, 3)) === JSON.stringify(head) && cellsOk.every((c) => c.ok) && label === 'Copy all metrics',
      { lines: lines.length, head: lines.slice(0, 4), bad: cellsOk.filter((c) => !c.ok), label })
    if (shots && conc === 64) {
      await page.goto(base + hash)
      await openBatches(page, base + hash)
      await page.locator(`tr[data-batch="${conc}"] th button`).click()
      await card(page).screenshot({ path: join(shots, 'failed-selected-b64-1440.png') })
      console.log(`copied text, ${hash} b${conc}:\n${got.read}`)
    }
  }

  // links
  for (const hash of ['#explorer', '#explorer?scen=2048%2F128']) {
    await openBatches(page, base + hash)
    const resolved = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
    const runs = await page.evaluate(() => [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run))
    const seen = []
    let ok = runs.length > 0
    for (let i = 0; i < runs.length; i++) {
      await openBatches(page, base + hash)
      await page.locator('table[aria-label^="Batches"] thead th[data-run] a').nth(i).click()
      await page.waitForFunction(() => location.hash.startsWith('#run'))
      const at = new URLSearchParams(page.url().split('#run?')[1] ?? '')
      await page.goBack()
      await page.waitForSelector('[data-resolved]')
      const back = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      const one = at.get('id') === runs[i] && at.get('scen') === resolved.shape && back.model === resolved.model && back.shape === resolved.shape
      ok &&= one
      seen.push({ id: at.get('id')?.slice(0, 30), scen: at.get('scen'), back: [back.model, back.shape] })
    }
    verdict(`column-head run links open Run details on the shape shown, Back returns, ${hash}`, ok, seen)
  }

  if (shots) {
    await openBatches(page, base + '#explorer?model=explorer-same-count&table=ttft99')
    await page.locator('tr[data-batch="64"] th button').click()
    await page.evaluate(() => scrollTo(0, 0))
    await page.screenshot({ path: join(shots, 'page-more-failed-selected-1440.png'), fullPage: true })
    await card(page).screenshot({ path: join(shots, 'more-failed-selected-1440.png') })
    const narrow = await context.newPage()
    await narrow.setViewportSize({ width: 375, height: 800 })
    await openBatches(narrow, base + '#explorer')
    await narrow.locator('tr[data-batch="32"] th button').click()
    // A click can scroll the page; a full-page picture taken then draws the sticky bar where the scroll left it.
    await narrow.evaluate(() => scrollTo(0, 0))
    await narrow.screenshot({ path: join(shots, 'page-375.png'), fullPage: true })
    await card(narrow).screenshot({ path: join(shots, 'batches-selected-375.png') })
    const wide = await narrow.evaluate(() => document.documentElement.scrollWidth)
    verdict('at 375 px the page is no wider than the window, with a row selected', wide <= 375, { scrollWidth: wide })
    await narrow.close()
  }
  verdict('no page error (part 2)', errors.length === 0, errors)
  await context.close()
}

await run(main)
