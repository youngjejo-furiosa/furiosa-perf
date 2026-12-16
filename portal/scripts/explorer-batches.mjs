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
//            selected. Slice 3, task 2: the selection is `b` in the address, written with a replace, so it survives a
//            reload and the history never grows (it said "the address does not change" in slice 2)
//   copy     (part 2) "copy all metrics" (on the Batches bar since F16) with a row selected: the text handed to the clipboard and read back from it
//            equals shownCopyText (run here through the dev server); independently, its first three lines are the
//            chart's head as shown, and each raw value, formatted, is the cell the table shows for that metric; the
//            label reads "Copied", then "Copy all metrics" again
//   links    (part 2; slice 3 task 9, Codex 1) each run name in the column heads opens the run drawer on that run at the
//            shape shown; the drawer's "Open full run page" opens Run details for that run on the shape shown; Back
//            returns to the drawer as it was, and Back again closes it, on the same model and shape
//
//
//   bar      (part 3; layout B2 task 8, L15, Codex #20 and #21 on the B2 plan) Batches as in B, with two runs, six runs
//            and a failed batch at 1440: the chips, "More" and "Export CSV" on one toolbar ("Batches controls"), first
//            in the card, none of them in the head or the content; the head is the title and, while the table follows
//            Y, the follow line; the table as wide as the card's content box; "Batch", the head row's rule and every
//            body row's rule start on the title's left edge; the chips, "More" and "Export CSV" share a bottom edge
//            (all to 0.5 px). A custom Y: "More" names the custom metric, pressed; a chip still writes `table` with a
//            replace. At 375: the chips scroll sideways inside their own box, the page is no wider than the window;
//            from the keyboard the arrows bring each chip into view with its whole ring (not cut on any side by the
//            box that scrolls, the first chip at scroll 0 included: B2 task 9), Enter picks one (a replace), Tab
//            reaches "More", then "Export CSV", each in view. At 1440 the same ring, on all four sides, for each chip.
//   standin  (part 3, Codex #20) the cards before Batches has a model, each on its own path: the first load (every run
//            file held), a refresh (Pick runs… with a third run ticked while its file is held) and a failed file (503).
//            Loading and refreshing: the bar, the table's metric pressed, "Export CSV" disabled, no table; a chip
//            picked then writes `table` (a replace) and the table opens on it; the bar does not move when the table
//            arrives. Failed: the bar with its chips, no "Export CSV" (the chart's failed card has no Export either).
//
//   still    (part 4; feedback round 1 task 7, F16, Codex #18 on the round's plan) at 1440 and 375, nothing in the
//            Batches card moves, to the pixel (every element's box and every piece of text's, the bar's and the table's,
//            equal to 0.01 px, and the main area's scroll): selecting a row, changing it, clearing it, "Copy all metrics" turning to "Copied"
//            and back after its moment. "Copy all metrics" is disabled with its reason with no row, and its tooltip
//            names the batch with one. "Copied" never outlives what it copied: a copy whose clipboard write lands
//            after the row changed (even back to the row it was pressed on), or after the comparison changed at the
//            same batch, shows nothing; a success
//            shown goes as soon as the comparison changes (server power, the same batch); and it does not come back
//            when the row is selected again
//
//   node scripts/explorer-batches.mjs                every check
//   node scripts/explorer-batches.mjs --only still   one part (swatch, slo, two, three, still)
//   node scripts/explorer-batches.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-batches.mjs --shots dir    also the pictures: the SLO line's four cases at 1440 px (the
//                                                    panel at 2x, and the page), and part 2's states at 1440 and 375
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, readBasis, run } from './harness.mjs'


// The cases of the pictures: [file, address, what the line under the table must say where written out by hand].
// The swatch check's pages: slice 2's three, and one where a run has no drawable curve (Codex 16): RNGD records no
// power column, so on Output TPS / W it has no line, and its swatch must still be its series' colour. And Across
// releases with five releases, four of them in one shade (slice 3, task 5). And Image + text with its text-only lines
// (slice 4 task 9): those lines are painted, so they count in the paint order, but have no column and no swatch.
export const SWATCH_HASHES = [
  '#explorer',
  '#explorer?model=explorer-best-layout&counts=best',
  '#explorer?model=no-client-command',
  '#explorer?model=explorer-closest&y=tpw',
  '#explorer?model=s3-releases&view=releases',
  '#explorer?task=image-text&model=s4-image',
  '#explorer?task=image-text&model=s4-image&view=releases',
]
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
      // Its words; the narrow no-break space between a number and its unit read as a space (B2 task 6).
      slo: (document.querySelector('[data-batches-slo]')?.textContent ?? '').replace(/\u202F/g, ' '),
      failed: document.querySelector('[data-batches-failed]')?.textContent ?? null,
    }
  })
}

async function main() {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args.splice(onlyAt, 2)[1] ?? '').split(',') : undefined
  const only = (/** @type {string} */ part) => parts === undefined || parts.includes(part)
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
    const { shownPoints } = await dev.ssrLoadModule('/src/domain/explorer/shown.ts')
    const { buildBatches, batchesSloText } = await dev.ssrLoadModule('/src/domain/explorer/batches.ts')
    const { findMetric } = await dev.ssrLoadModule('/src/domain/metrics.ts')
    const { serverPower } = await dev.ssrLoadModule('/src/domain/server-power.ts')
    const browser = await launch()
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))

    // swatch: each head's swatch against its run's line, matched by run ID, not by path index (Codex 16). The kit
    // paints no path for a series with no point, and puts brand series first, then paints its list in reverse (brand on
    // top): the IDs in paint order are worked out from the chart's blob, and the number of paths must equal theirs
    // before any stroke is read. A run with no drawable curve has no stroke; its swatch must still be the colour the
    // blob gives its series (swatchColor), as every other swatch must.
    for (const hash of only('swatch') ? SWATCH_HASHES : []) {
      await openBatches(page, base + hash)
      const seen = await page.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
        /** @type {{ series: { run: string, color: string, brand: boolean, points: unknown[], textOnly?: unknown }[] }} */
        const facts = JSON.parse(host.dataset.facts ?? '{}')
        // Every line is painted, text-only ones too (D69); only runs have a column and a swatch.
        const drawable = facts.series.filter((s) => s.points.length > 0)
        const runs = facts.series.filter((s) => !s.textOnly)
        const painted = [...drawable.filter((s) => s.brand), ...drawable.filter((s) => !s.brand)].reverse().map((s) => s.run)
        const paths = [...host.querySelectorAll('svg .ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke)
        const strokeOf = paths.length === painted.length ? Object.fromEntries(painted.map((id, k) => [id, paths[k]])) : {}
        const probe = document.createElement('span')
        host.append(probe)
        const colourOf = Object.fromEntries(
          facts.series.map((s) => {
            probe.style.color = s.color
            return [s.run, getComputedStyle(probe).color]
          }),
        )
        probe.remove()
        const heads = [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')]
        return {
          expected: runs.map((s) => s.run),
          textOnly: facts.series.length - runs.length,
          heads: heads.map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? ''),
          paths: paths.length,
          drawable: drawable.length,
          columns: heads.map((th) => {
            const run = /** @type {HTMLElement} */ (th).dataset.run ?? ''
            const sw = th.querySelector('.series-swatch')
            const box = sw?.getBoundingClientRect()
            return {
              run: run.slice(0, 40),
              drawn: drawable.some((s) => s.run === run),
              swatch: sw ? getComputedStyle(sw).backgroundColor : null,
              want: colourOf[run] ?? null,
              size: box ? `${box.width}x${box.height}` : null,
              stroke: strokeOf[run] ?? null,
            }
          }),
        }
      })
      const ok =
        seen.columns.length > 0 &&
        JSON.stringify(seen.heads) === JSON.stringify(seen.expected) &&
        seen.paths === seen.drawable &&
        seen.columns.every((s) => s.swatch !== null && s.swatch === s.want && s.size !== '0x0' && (s.drawn ? s.stroke === s.swatch : s.stroke === null))
      verdict(`Batches swatch equals line, by run ID, ${hash}`, ok, seen)
    }

    // slo: the rule and the line, against batches.ts on the same runs.
    for (const [file, hash, written] of only('slo') ? CASES : []) {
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
      // The runs the table shows, in its order, as the resolver hands them (shown.ts).
      const drawn = { runs: seen.runs.map(runOf).filter(Boolean) }
      const loaded = new Map(shown.map((s) => [s.id, s.loaded]))
      const model = buildBatches(shownPoints(drawn, loaded, resolved.shape), findMetric(resolved.table), resolved.tableFollows, resolved.slo, {
        serverPower: serverPower({}),
        // The scale the page resolved (D56; slice 4 task 2).
        scale: resolved.scale ?? 'measured',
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
        await fullShot(page, { path: join(shots, `${file}-1440-page.png`) })
        console.log(`picture ${file}: line "${seen.slo}"; rule ${JSON.stringify(seen.ruled)}; failed ${JSON.stringify(seen.failed)}`)
      }
    }
    if (only('two')) await partTwo({ browser, base, dev, verdict, shots })
    if (only('three')) await partThree({ browser, base, verdict, shots })
    if (only('still')) await partFour({ browser, base, verdict })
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
  const start = await state(page)
  const hash0 = start.hash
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
  // A reload keeps the selected row: it is in the address.
  await page.reload()
  await page.waitForSelector('table[aria-label^="Batches"] tbody tr[aria-selected="true"]', { timeout: 5000 }).catch(() => {})
  const reloaded = await state(page)
  await page.locator('tr[data-batch="64"] th button').click()
  const cleared = await state(page)
  const pressed = await page.locator('tbody th button[aria-pressed="true"]').count()
  const r = /** @type {{ focused: boolean, visible: boolean, shadow: string }} */ (ring)
  const len0 = start.history
  verdict('a row is selected from the keyboard (ring shown), by a click on a cell, and cleared by its button; the address carries it as b with a replace, a reload keeps it, and no Back step is added',
    r.focused && r.visible && r.shadow !== 'none' && !/transparent|rgba\(0, 0, 0, 0\)/.test(r.shadow.split(' 0px')[0] ?? '') &&
    JSON.stringify(byKey.selected) === '[32]' && JSON.stringify(byClick.selected) === '[64]' && JSON.stringify(reloaded.selected) === '[64]' &&
    cleared.selected.length === 0 && pressed === 0 &&
    byKey.hash === `${hash0}?b=32` && byClick.hash === `${hash0}?b=64` && reloaded.hash === `${hash0}?b=64` && cleared.hash === hash0 &&
    [byKey.history, byClick.history, reloaded.history, cleared.history].every((n) => n === len0),
    { ring, byKey: byKey.selected, byClick: byClick.selected, reloaded: reloaded.selected, cleared: cleared.selected, hash: [hash0, byKey.hash, byClick.hash, reloaded.hash, cleared.hash], history: [start.history, byKey.history, byClick.history, reloaded.history, cleared.history] })

  // copy
  const { readExplorer, resolveScenario } = await dev.ssrLoadModule('/src/domain/explorer/state.ts')
  const { compareOf } = await dev.ssrLoadModule('/src/domain/explorer/compare.ts')
  const { shownCopyText } = await dev.ssrLoadModule('/src/pages/explorer/explorer-page.tsx')
  const { resolveShown } = await dev.ssrLoadModule('/src/domain/explorer/shown.ts')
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
    // On the Batches bar since F16; its label as shown is its innerText (the other label is held hidden for width).
    const copyButton = page.getByRole('toolbar', { name: 'Batches controls' }).locator('[data-copy-all]')
    await copyButton.click()
    await page.waitForFunction(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-copy-all]'))?.innerText.trim() === 'Copied')
    if (shots) await card(page).screenshot({ path: join(shots, `${file}-copied-1440.png`) })
    const got = await page.evaluate(async () => ({ read: await navigator.clipboard.readText(), // @ts-ignore
      handed: window.__handed.at(-1) }))
    const settings = Object.fromEntries(new URLSearchParams(hash.split('?')[1] ?? ''))
    const s = resolveScenario(index, featured, readExplorer(settings))
    const ctx = { serverPower: serverPower(settings), scale: s.scale }
    const compare = compareOf(index, s, readExplorer(settings), undefined, ctx)
    const shown = resolveShown(index, s, readExplorer(settings), compare)
    const loaded = new Map()
    for (const run of shown.runs) loaded.set(run.id, decodeRunFile(await (await fetch(`${base}data/runs/${encodeURIComponent(run.id)}.json`)).json()))
    const want = shownCopyText(s, shown, compare, loaded, index.generated, ctx)(conc)
    // Independently of copyRowText: the three basis lines (the blob on the chart's host, B2 task 2; the head as drawn
    // must be the blob's), and each value against the table's own cell for that metric.
    const basis = await readBasis(page)
    const head = basis ? [...basis.lines] : ['', '', '']
    const headDiffers = basis?.differs ?? ['no chart']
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
    const label = (await copyButton.innerText()).trim()
    verdict(`copy all metrics, ${hash} b${conc}: read back equals shownCopyText; head as shown; every value is the table’s cell; "Copied" then back`,
      got.read === want && got.handed === want && JSON.stringify(lines.slice(0, 3)) === JSON.stringify(head) && headDiffers.length === 0 && cellsOk.every((c) => c.ok) && label === 'Copy all metrics',
      { lines: lines.length, head: lines.slice(0, 4), headDiffers, bad: cellsOk.filter((c) => !c.ok), label })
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
      await page.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
      const drawerFacts = () => page.evaluate(() => JSON.parse(document.querySelector('dialog.run-drawer[open]')?.getAttribute('data-drawer') ?? 'null'))
      const drawer = await drawerFacts()
      await page.locator('dialog.run-drawer').getByRole('link', { name: 'Open full run page' }).click()
      await page.waitForFunction(() => location.hash.startsWith('#run'))
      const at = new URLSearchParams(page.url().split('#run?')[1] ?? '')
      await page.goBack()
      await page.waitForSelector('dialog.run-drawer[open][data-drawer]', { timeout: 10000 })
      const returned = await drawerFacts()
      await page.goBack()
      await page.waitForFunction(() => !document.querySelector('dialog.run-drawer[open]') && !location.hash.includes('drawer='))
      await page.waitForSelector('[data-resolved]')
      const back = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      const one =
        drawer?.run === runs[i] && drawer?.shape === resolved.shape && JSON.stringify(returned) === JSON.stringify(drawer) &&
        at.get('id') === runs[i] && at.get('scen') === resolved.shape && back.model === resolved.model && back.shape === resolved.shape
      ok &&= one
      seen.push({ drawer: drawer?.run?.slice(0, 30), id: at.get('id')?.slice(0, 30), scen: at.get('scen'), returned: returned?.run === drawer?.run, back: [back.model, back.shape] })
    }
    verdict(`column-head run links open the drawer on that run; its link opens Run details on the shape shown; Back returns to the drawer, Back again closes it, ${hash}`, ok, seen)
  }

  if (shots) {
    await openBatches(page, base + '#explorer?model=explorer-same-count&table=ttft99')
    await page.locator('tr[data-batch="64"] th button').click()
    await page.evaluate(() => scrollTo(0, 0))
    await fullShot(page, { path: join(shots, 'page-more-failed-selected-1440.png') })
    await card(page).screenshot({ path: join(shots, 'more-failed-selected-1440.png') })
    const narrow = await context.newPage()
    await narrow.setViewportSize({ width: 375, height: 800 })
    await openBatches(narrow, base + '#explorer')
    await narrow.locator('tr[data-batch="32"] th button').click()
    // A click can scroll the page; a full-page picture taken then draws the sticky bar where the scroll left it.
    await narrow.evaluate(() => scrollTo(0, 0))
    await fullShot(narrow, { path: join(shots, 'page-375.png') })
    await card(narrow).screenshot({ path: join(shots, 'batches-selected-375.png') })
    const wide = await narrow.evaluate(() => document.documentElement.scrollWidth)
    verdict('at 375 px the page is no wider than the window, with a row selected', wide <= 375, { scrollWidth: wide })
    await narrow.close()
  }
  verdict('no page error (part 2)', errors.length === 0, errors)
  await context.close()
}

// ---- part 3: Batches as in B (layout B2 task 8) ------------------------------------------------------------------

const P_PICKS = 'model=s3-picks&scen=1024%2F1024'
const P_RNGD = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300'
const P_H100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
const P_RTX = 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300'
const picksOf = (/** @type {string[]} */ ids) => `#explorer?${P_PICKS}&view=runs&on=${ids.map(encodeURIComponent).join('~')}&vs=${encodeURIComponent(P_RTX)}`
// Pick runs… with six runs (B2 task 7's picks-six).
export const SIX_RUNS = picksOf([
  'RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300',
  P_RNGD,
  'RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300',
  P_H100,
  'H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300',
  P_RTX,
])
export const FAILED_BATCH = '#explorer?model=explorer-same-count'
const CUSTOM = '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1'

/**
 * The Batches card as laid out: its bar, head and table, measured. Text edges are the text's own (a Range), not the
 * box's, so a cell's padding shows.
 * @param {Page} page
 */
export async function batchesLayout(page) {
  return page.evaluate(() => {
    const h2 = [...document.querySelectorAll('[data-slot="card"] h2')].find((h) => h.textContent === 'Batches')
    const card = /** @type {HTMLElement | null} */ (h2?.closest('[data-slot="card"]') ?? null)
    if (!h2 || !card) return null
    const textBox = (/** @type {Node | null | undefined} */ n) => {
      const t = n && [...n.childNodes].find((c) => c.nodeType === 3 && (c.textContent ?? '').trim() !== '')
      if (!t) return null
      const r = document.createRange()
      r.selectNodeContents(t)
      return r.getBoundingClientRect()
    }
    const cs = getComputedStyle(card)
    const cr = card.getBoundingClientRect()
    const content = {
      left: cr.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
      right: cr.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight),
    }
    const first = card.firstElementChild
    const toolbars = [...card.querySelectorAll('[role="toolbar"]')]
    const bar = toolbars.find((t) => t.getAttribute('aria-label') === 'Batches controls') ?? null
    const head = card.querySelector('[data-slot="card-header"]')
    const body = card.querySelector('[data-slot="card-content"]')
    const group = bar?.querySelector('[role="radiogroup"]') ?? null
    const more = /** @type {HTMLElement | null} */ (bar?.querySelector('.batches-more') ?? null)
    const csv = /** @type {HTMLButtonElement | null} */ ([...card.querySelectorAll('button')].find((b) => b.textContent === 'Export CSV') ?? null)
    const table = card.querySelector('table')
    const batch = table?.querySelector('thead th')
    const rows = table ? [...table.querySelectorAll('tr')] : []
    const pressed = group?.querySelector('[role="radio"][aria-checked="true"]')
    const r = (/** @type {Element | null | undefined} */ e) => (e ? e.getBoundingClientRect() : null)
    return {
      // The bar: one toolbar, the card's first child's, holding the chips, "More" and "Export CSV".
      toolbars: toolbars.length,
      barFirst: !!(bar && first && first.contains(bar) && first.classList.contains('panel-bar')),
      inBar: { chips: !!group, more: !!more, csv: !!(csv && bar?.contains(csv)), metric: bar?.querySelector('label')?.textContent ?? null },
      // Nothing of the bar in the head or the content.
      strays: [...(head ? [head] : []), ...(body ? [body] : [])].flatMap((e) => [...e.querySelectorAll('[role="radiogroup"], .batches-more, button')].filter((b) => b.matches('[role="radiogroup"], .batches-more') || b.textContent === 'Export CSV').map((b) => b.textContent?.slice(0, 20))),
      headWords: [...(head?.querySelectorAll('h2, [data-slot="card-description"]') ?? [])].map((e) => e.textContent),
      pressed: pressed?.textContent ?? null,
      pressedDisabled: pressed ? pressed.hasAttribute('disabled') || pressed.getAttribute('aria-disabled') === 'true' || pressed.hasAttribute('data-disabled') : null,
      moreText: more?.textContent ?? null,
      moreActive: more?.hasAttribute('data-active') ?? null,
      csvDisabled: csv?.disabled ?? null,
      content,
      table: table ? { left: r(table)?.left, right: r(table)?.right, width: r(table)?.width } : null,
      title: textBox(h2)?.left ?? null,
      batch: textBox(batch)?.left ?? null,
      // Each row's rule: its box's left edge, where its bottom border starts (border-collapse: the cells share it).
      rules: rows.map((tr) => tr.getBoundingClientRect().left),
      bottoms: { chips: r(group)?.bottom ?? null, more: r(more)?.bottom ?? null, csv: r(csv)?.bottom ?? null },
      barTop: r(bar)?.top ?? null,
      cardTop: cr.top,
      hasTable: !!table,
      runs: table ? table.querySelectorAll('thead th[data-run]').length : 0,
    }
  })
}

/**
 * The focused element in a sideways chip box: its name, the box's scroll, whether it is whole in view and whether its
 * ring shows whole inside the box that clips it (B2 tasks 8 and 9). @param {Page} p
 */
const focusedChip = (p) =>
  p.evaluate(() => {
    const e = /** @type {HTMLElement} */ (document.activeElement)
    // The nearest scroll area's viewport that is a box: below 60rem the app layout's main area is set aside
    // (display: contents; feedback round 1, F5) and clips nothing.
    let v = /** @type {Element} */ (document.documentElement)
    for (let p = e.closest('[data-slot="scroll-area-viewport"]'); p; p = p.parentElement?.closest('[data-slot="scroll-area-viewport"]') ?? null)
      if (getComputedStyle(p).display !== 'contents') {
        v = p
        break
      }
    const b = e.getBoundingClientRect()
    const box = v === document.documentElement ? { left: 0, right: innerWidth } : v.getBoundingClientRect()
    const cs = getComputedStyle(e)
    // The ring (the kit's 3 px shadow) must fit inside the box that clips it, on all four sides of the chip: the
    // scrolling viewport clips, not the area around it (B2 task 8), and at scroll 0 the first chip's left ring
    // met the viewport's left edge and was cut there (B2 task 9).
    const spread = Number(/([\d.]+)px\s*$/.exec(cs.boxShadow)?.[1] ?? 0)
    const clip = v === document.documentElement ? { top: 0, bottom: innerHeight, left: 0, right: innerWidth } : v.getBoundingClientRect()
    const ringRoom = b.top - spread >= clip.top - 0.5 && b.bottom + spread <= clip.bottom + 0.5 && b.left - spread >= clip.left - 0.5 && b.right + spread <= clip.right + 0.5
    return { name: (e.textContent ?? '').trim(), scrollLeft: v === document.documentElement ? null : v.scrollLeft, inView: b.left >= box.left - 0.5 && b.right <= box.right + 0.5 && b.right <= innerWidth + 0.5, ring: e.matches(':focus-visible') && cs.boxShadow !== 'none' && ringRoom }
  })

/**
 * Part 3: Batches as in B, the bar and the stand-ins (B2 task 8).
 * @param {{ browser: import('playwright-core').Browser, base: string, verdict: (n: string, ok: boolean, saw: unknown) => void, shots: string | undefined }} o
 */
async function partThree({ browser, base, verdict, shots }) {
  const near = (/** @type {number | null | undefined} */ a, /** @type {number | null | undefined} */ b) => a != null && b != null && Math.abs(a - b) <= 0.5
  const FOLLOW = 'Follows the chart’s Y axis until you pick a metric.'
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = /** @type {string[]} */ ([])
  page.on('pageerror', (e) => errors.push(e.message))

  // bar, at 1440: two runs, six runs, a failed batch.
  for (const [name, hash, runs] of /** @type {const} */ ([['two runs', '#explorer', 2], ['six runs', SIX_RUNS, 6], ['a failed batch', FAILED_BATCH, 2]])) {
    await openBatches(page, base + hash)
    await card(page).scrollIntoViewIfNeeded()
    const m = await batchesLayout(page)
    if (!m) {
      verdict(`bar ${name}: the Batches card`, false, 'no card')
      continue
    }
    const placed = m.toolbars === 1 && m.barFirst && m.inBar.chips && m.inBar.more && m.inBar.csv && m.inBar.metric === 'Metric' && m.strays.length === 0
    const headOk = JSON.stringify(m.headWords) === JSON.stringify(['Batches', FOLLOW])
    const widthOk = m.table !== null && near(m.table.left, m.content.left) && near(m.table.right, m.content.right)
    const edgeOk = near(m.batch, m.title) && m.rules.length > 1 && m.rules.every((x) => near(x, m.title))
    const bottomOk = near(m.bottoms.chips, m.bottoms.csv) && near(m.bottoms.more, m.bottoms.csv)
    const metricOk = m.pressed === 'TPS per kW' && m.pressedDisabled === false && m.moreText === 'More' && m.moreActive === false && m.csvDisabled === false && m.runs === runs
    verdict(`bar ${name} at 1440 (${hash.slice(0, 40)}): chips, More and Export CSV on the card's one bar, first in it; head = title + follow line; table = the card's content width; "Batch" and every rule on the title's edge; chips, More and Export CSV share a bottom edge (0.5 px)`,
      placed && headOk && widthOk && edgeOk && bottomOk && metricOk,
      { placed, headOk, widthOk, edgeOk, bottomOk, metricOk, title: m.title, batch: m.batch, rules: [...new Set(m.rules.map((x) => Math.round(x * 10) / 10))], content: m.content, table: m.table, bottoms: m.bottoms, strays: m.strays, head: m.headWords, pressed: m.pressed, more: m.moreText, runs: m.runs })
    if (shots) {
      const sharp = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
      await openBatches(sharp, base + hash)
      await card(sharp).scrollIntoViewIfNeeded()
      await card(sharp).screenshot({ path: join(shots, `batches-${name.replace(/ /g, '-')}-1440.png`) })
      await sharp.close()
    }
  }

  // bar, a custom Y: "More" names the custom metric; a chip still writes table, replacing.
  {
    await openBatches(page, base + CUSTOM)
    const m = await batchesLayout(page)
    const before = await state(page)
    await page.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { name: 'Output TPS', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('table[aria-label="Batches · Output TPS"]'))
    const after = await state(page)
    await page.locator('.batches-more').click()
    await page.getByRole('menuitemradio', { name: 'Tokens per dollar', exact: true }).click()
    await page.waitForFunction(() => /[?&]table=custom/.test(location.hash))
    const back = await batchesLayout(page)
    verdict('bar a custom Y: "More" names the custom metric, pressed, no chip pressed; a chip writes table=out with a replace; the custom metric picked again from "More"',
      m?.moreText === 'Tokens per dollar' && m.moreActive === true && m.pressed === null && /table=out/.test(after.hash) && after.history === before.history && after.facts === before.facts &&
        back?.moreText === 'Tokens per dollar' && back.moreActive === true,
      { more: m?.moreText, active: m?.moreActive, pressed: m?.pressed, hash: after.hash, history: [before.history, after.history], back: back?.moreText })
  }

  // bar at 375: the chips scroll sideways in their own box; the keyboard brings each into view.
  {
    const narrow = await context.newPage()
    await narrow.setViewportSize({ width: 375, height: 800 })
    await openBatches(narrow, base + '#explorer')
    await card(narrow).scrollIntoViewIfNeeded()
    const wide = await narrow.evaluate(() => {
      const v = /** @type {HTMLElement | null} */ (document.querySelector('[role="toolbar"][aria-label="Batches controls"] [data-slot="scroll-area-viewport"]'))
      return { page: document.documentElement.scrollWidth, scrolls: v ? v.scrollWidth > v.clientWidth + 1 : null, box: v ? [v.clientWidth, v.scrollWidth] : null }
    })
    const before = await state(narrow)
    const group = narrow.getByRole('radiogroup', { name: 'Metric' })
    await group.getByRole('radio', { checked: true }).focus()
    // Reached as a keyboard reader does: from the stop before it.
    await narrow.keyboard.press('Shift+Tab')
    await narrow.keyboard.press('Tab')
    /** @type {{ name: string, scrollLeft: number | null, inView: boolean, ring: boolean }[]} */
    const stops = []
    const where = () => focusedChip(narrow)
    stops.push(await where())
    for (let k = 0; k < 4; k++) {
      await narrow.keyboard.press('ArrowRight')
      await narrow.waitForTimeout(80)
      stops.push(await where())
    }
    await narrow.keyboard.press('Enter')
    await narrow.waitForFunction(() => document.querySelector('table[aria-label="Batches · Power"]'), null, { timeout: 5000 }).catch(() => {})
    const picked = await state(narrow)
    await narrow.keyboard.press('Tab')
    await narrow.waitForTimeout(80)
    stops.push(await where())
    await narrow.keyboard.press('Tab')
    await narrow.waitForTimeout(80)
    stops.push(await where())
    const names = stops.map((x) => x.name)
    const ok =
      wide.page <= 375 && wide.scrolls === true &&
      JSON.stringify(names) === JSON.stringify(['TPS per kW', 'Output TPS', 'TTFT p50', 'TPOT p50', 'Power', 'More', 'Export CSV']) &&
      stops[0].scrollLeft === 0 && stops.every((x) => x.inView && x.ring) && picked.table === 'Power' && /table=power/.test(picked.hash) && picked.history === before.history
    verdict('bar at 375: the chips scroll sideways in their own box and the page does not; Tab reaches the pressed chip, the arrows bring each chip into view with its ring, Enter picks Power (a replace), Tab reaches More, then Export CSV, each in view',
      ok, { wide, stops, table: picked.table, hash: picked.hash, history: [before.history, picked.history] })
    if (shots) {
      const sharp = await browser.newPage({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 2 })
      for (const [name, hash] of /** @type {const} */ ([['two-runs', '#explorer'], ['six-runs', SIX_RUNS], ['a-failed-batch', FAILED_BATCH]])) {
        await openBatches(sharp, base + hash)
        await card(sharp).scrollIntoViewIfNeeded()
        await card(sharp).screenshot({ path: join(shots, `batches-${name}-375.png`) })
      }
      await sharp.close()
    }
    await narrow.close()
  }

  // bar at 1440 (B2 task 9): the row fits, but its box still clips; each chip's ring is whole on all four sides from
  // the keyboard, the first one at scroll 0 among them.
  {
    const wide = await context.newPage()
    await openBatches(wide, base + '#explorer')
    await card(wide).scrollIntoViewIfNeeded()
    await wide.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { checked: true }).focus()
    await wide.keyboard.press('Shift+Tab')
    await wide.keyboard.press('Tab')
    const stops = [await focusedChip(wide)]
    for (let k = 0; k < 4; k++) {
      await wide.keyboard.press('ArrowRight')
      await wide.waitForTimeout(80)
      stops.push(await focusedChip(wide))
    }
    const names = stops.map((x) => x.name)
    verdict('bar at 1440: from the keyboard each chip shows its whole ring inside its box, the first at scroll 0 among them',
      JSON.stringify(names) === JSON.stringify(['TPS per kW', 'Output TPS', 'TTFT p50', 'TPOT p50', 'Power']) && stops[0].scrollLeft === 0 && stops.every((x) => x.inView && x.ring),
      { stops })
    if (shots) {
      const sharp = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 })
      await openBatches(sharp, base + '#explorer')
      await card(sharp).scrollIntoViewIfNeeded()
      await sharp.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { checked: true }).focus()
      await sharp.keyboard.press('Shift+Tab')
      await sharp.keyboard.press('Tab')
      await sharp.waitForTimeout(300)
      // 12 px round the bar: the ring lies outside the bar's own box, so a crop to that box would cut it anyway.
      const r = await sharp.locator('[role="toolbar"][aria-label="Batches controls"]').boundingBox()
      if (r) await sharp.screenshot({ path: join(shots, 'ring-first-chip-1440.png'), clip: { x: r.x - 12, y: r.y - 12, width: 420, height: r.height + 24 } })
      await sharp.close()
    }
    await wide.close()
  }

  // standin: the first load, every run file held.
  /** @param {Page} p */
  const standIn = (p) =>
    p.evaluate(() => {
      const h2 = [...document.querySelectorAll('[data-slot="card"] h2')].find((h) => h.textContent === 'Batches')
      const c = h2?.closest('[data-slot="card"]')
      const bar = c?.querySelector('[role="toolbar"][aria-label="Batches controls"]')
      const csv = /** @type {HTMLButtonElement | null} */ ([...(c?.querySelectorAll('button') ?? [])].find((b) => b.textContent === 'Export CSV') ?? null)
      return {
        card: !!c,
        bar: !!bar,
        barFirst: !!(bar && c?.firstElementChild?.contains(bar)),
        pressed: bar?.querySelector('[role="radio"][aria-checked="true"]')?.textContent ?? null,
        more: bar?.querySelector('.batches-more')?.textContent ?? null,
        csv: csv ? { disabled: csv.disabled, inBar: !!bar?.contains(csv) } : null,
        table: !!c?.querySelector('table'),
        follow: (c?.textContent ?? '').includes('Follows the chart’s Y axis until you pick a metric.'),
        barTop: bar ? bar.getBoundingClientRect().top - (c?.getBoundingClientRect().top ?? 0) : null,
      }
    })
  {
    const p = await context.newPage()
    /** @type {(() => void)[]} */
    const held = []
    let hold = true
    await p.route('**/data/runs/*.json', (route) => (hold ? new Promise((done) => held.push(() => done(route.continue().catch(() => {})))) : route.continue()))
    await p.goto(base + '#explorer?table=out')
    await p.waitForFunction(() => [...document.querySelectorAll('[data-slot="card"] h2')].some((h) => h.textContent === 'Batches'), null, { timeout: 15000 })
    await p.waitForTimeout(300)
    const loading = await standIn(p)
    const before = await state(p)
    // A chip picked while the files load: the table opens on it.
    await p.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { name: 'TTFT p50', exact: true }).click({ timeout: 3000 }).catch(() => {})
    await p.waitForFunction(() => /[?&]table=ttft50/.test(location.hash), null, { timeout: 5000 }).catch(() => {})
    const picked = await state(p)
    const stillLoading = await standIn(p)
    // The chip clicked keeps keyboard focus when the table arrives: one card, never remounted (B2 task 9, Codex code
    // review #2: the stand-in used to be replaced, and focus fell to the page).
    await p.evaluate(() => { /** @type {any} */ (window).__chip = document.activeElement })
    hold = false
    for (const go of held.splice(0)) go()
    await p.waitForSelector('table[aria-label="Batches · TTFT p50"]', { timeout: 15000 }).catch(() => {})
    const drawn = await standIn(p)
    const focus = await p.evaluate(() => {
      const chip = /** @type {any} */ (window).__chip
      return { kept: document.activeElement === chip && !!chip?.isConnected, was: (chip?.textContent ?? '').trim(), now: document.activeElement?.tagName }
    })
    const ok = focus.kept && focus.was === 'TTFT p50' && loading.card && loading.bar && loading.barFirst && loading.pressed === 'Output TPS' && loading.more === 'More' && loading.csv?.disabled === true && loading.csv.inBar && !loading.table && !loading.follow &&
      /table=ttft50/.test(picked.hash) && picked.history === before.history && stillLoading.pressed === 'TTFT p50' && !stillLoading.table &&
      drawn.table && drawn.pressed === 'TTFT p50' && drawn.csv?.disabled === false && near(drawn.barTop, loading.barTop)
    verdict('standin the first load (every run file held): the Batches card has its bar, the table\'s metric pressed, Export CSV disabled, no table; a chip picked then writes table (a replace) and the table opens on it, the chip keeping focus; the bar does not move when the table arrives',
      ok, { loading, picked: picked.hash, history: [before.history, picked.history], stillLoading: stillLoading.pressed, drawn, focus })
    await p.close()
  }

  // standin: the files held, then failing; a chip focused while they load keeps focus when the card turns to the
  // failed one (B2 task 9, Codex code review #2).
  {
    const p = await context.newPage()
    /** @type {import('playwright-core').Route[]} */
    const held = []
    await p.route('**/data/runs/*.json', (route) => {
      held.push(route)
    })
    await p.goto(base + '#explorer')
    await p.waitForFunction(() => [...document.querySelectorAll('[data-slot="card"] h2')].some((h) => h.textContent === 'Batches'), null, { timeout: 15000 })
    await p.waitForTimeout(300)
    await p.getByRole('radiogroup', { name: 'Metric' }).getByRole('radio', { name: 'TTFT p50', exact: true }).focus()
    await p.evaluate(() => { /** @type {any} */ (window).__chip = document.activeElement })
    for (const r of held.splice(0)) await r.fulfill({ status: 503, body: 'down' }).catch(() => {})
    await p.waitForFunction(() => /HTTP 503/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(300)
    const failed = await standIn(p)
    const focus = await p.evaluate(() => {
      const chip = /** @type {any} */ (window).__chip
      return { kept: document.activeElement === chip && !!chip?.isConnected, was: (chip?.textContent ?? '').trim(), now: document.activeElement?.tagName }
    })
    verdict('standin the files held, then failing: a chip focused while they load keeps focus as the card turns to the failed one (no Export CSV)',
      focus.kept && focus.was === 'TTFT p50' && failed.bar && failed.csv === null && !failed.table, { focus, failed })
    await p.close()
  }

  // standin: a refresh, Pick runs… with a third run ticked while its file is held.
  {
    const p = await context.newPage()
    await openBatches(p, base + picksOf([P_RNGD, P_RTX]))
    /** @type {(() => void) | undefined} */
    let release
    await p.route(`**/data/runs/${encodeURIComponent(P_H100)}.json`, (route) => new Promise((done) => (release = () => done(route.continue()))))
    await p.evaluate((h) => (location.hash = h), picksOf([P_RNGD, P_H100, P_RTX]))
    await p.waitForFunction(() => document.querySelector('[data-facts]')?.getAttribute('aria-busy') === 'true', null, { timeout: 5000 }).catch(() => {})
    await p.waitForTimeout(200)
    const refreshing = await standIn(p)
    if (shots) {
      const h2 = p.locator('[data-slot="card"]', { has: p.locator('h2', { hasText: /^Batches$/ }) })
      await h2.scrollIntoViewIfNeeded()
      await h2.screenshot({ path: join(shots, 'batches-refreshing-1440.png') })
    }
    // The columns by run (B2 task 9, Codex code review #6): the two drawn while the third file is held, then all three.
    const columns = () => p.evaluate(() => [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => th.getAttribute('data-run') ?? ''))
    const during = await columns()
    release?.()
    const arrived = await p
      .waitForFunction(() => document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]').length === 3, null, { timeout: 15000 })
      .then(() => true, () => false)
    const drawn = await standIn(p)
    const after = await columns()
    const sorted = (/** @type {string[]} */ ids) => JSON.stringify([...ids].sort())
    const ok = refreshing.bar && refreshing.barFirst && refreshing.pressed === 'TPS per kW' && refreshing.csv?.disabled === true && refreshing.csv.inBar && refreshing.follow &&
      sorted(during) === sorted([P_RNGD, P_RTX]) && arrived && sorted(after) === sorted([P_RNGD, P_H100, P_RTX]) &&
      drawn.table && drawn.csv?.disabled === false && near(drawn.barTop, refreshing.barTop)
    verdict('standin a refresh (a third run ticked while its file is held): the bar stays, the metric pressed, Export CSV disabled, the two drawn runs\' columns kept; the three runs\' columns arrive, and the bar does not move', ok, { refreshing, drawn, during, after, arrived })
    await p.close()
  }

  // standin: a failed run file.
  {
    const p = await context.newPage()
    await p.route('**/data/runs/*.json', (route) => route.fulfill({ status: 503, body: 'down' }))
    await p.goto(base + '#explorer')
    await p.waitForFunction(() => /HTTP 503/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(200)
    const failed = await standIn(p)
    const chart = await p.evaluate(() => {
      const bar = document.querySelector('[role="toolbar"][aria-label="Chart controls"]')
      return { bar: !!bar, exportMenu: !!bar && [...bar.querySelectorAll('button')].some((b) => (b.textContent ?? '').trim() === 'Export') }
    })
    if (shots) {
      const h2 = p.locator('[data-slot="card"]', { has: p.locator('h2', { hasText: /^Batches$/ }) })
      await h2.scrollIntoViewIfNeeded()
      await h2.screenshot({ path: join(shots, 'batches-failed-file-1440.png') })
    }
    verdict('standin a failed run file: the Batches card keeps its bar and chips, the metric pressed, no Export CSV and no table, as the chart\'s failed card keeps its bar without Export',
      failed.bar && failed.barFirst && failed.pressed === 'TPS per kW' && failed.csv === null && !failed.table && chart.bar && !chart.exportMenu, { failed, chart })
    await p.close()
  }
  verdict('no page error (part 3)', errors.length === 0, errors)
  await context.close()
}

// ---- part 4: nothing in the card moves (feedback round 1 task 7, F16; Codex #18) ------------------------------------

/**
 * Every element's box in the Batches card, in document order, and the main area's scroll: what must not move. The
 * floating parts (a tooltip's bubble, a menu's panel) are not the card's layout and are left out.
 * @param {Page} page
 */
const cardBoxes = (page) =>
  page.evaluate(() => {
    const bar = document.querySelector('[role="toolbar"][aria-label="Batches controls"]')
    const c = bar?.closest('[data-slot="card"]')
    if (!c) return null
    const main = document.querySelector('[data-region="main"]')
    const boxes = [c, ...c.querySelectorAll('*')]
      .filter((e) => !e.closest('[role="tooltip"], [role="menu"]'))
      .map((e) => {
        const r = e.getBoundingClientRect()
        return { what: `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? `.${e.className.split(' ').join('.')}` : ''}`, box: [r.left, r.top, r.width, r.height] }
      })
    // And every piece of text drawn, where it is drawn (a value pushed along inside a cell of the same size moves
    // too). Left out: the copy button's own labels (which of the two shows is the point of it; the button's box and
    // both labels' boxes are held above) and the words out of sight for assistive technology (its description and
    // status, whose words follow the selection; their boxes are held above).
    const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT)
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const parent = t.parentElement
      if (!parent || parent.closest('[role="tooltip"], [role="menu"], .batches-copy-labels, .batches-hidden') || !(t.textContent ?? '').trim()) continue
      const range = document.createRange()
      range.selectNodeContents(t)
      const r = range.getBoundingClientRect()
      boxes.push({ what: `text "${(t.textContent ?? '').trim().slice(0, 20)}"`, box: [r.left, r.top, r.width, r.height] })
    }
    return { boxes, scroll: main ? main.scrollTop : document.scrollingElement?.scrollTop ?? 0 }
  })
/** The boxes that differ between two readings (0.01 px), and whether the count or scroll changed. */
const moved = (/** @type {Awaited<ReturnType<typeof cardBoxes>>} */ a, /** @type {Awaited<ReturnType<typeof cardBoxes>>} */ b) => {
  if (!a || !b) return ['no card']
  /** @type {string[]} */
  const out = []
  if (a.boxes.length !== b.boxes.length) out.push(`elements ${a.boxes.length} -> ${b.boxes.length}`)
  if (Math.abs(a.scroll - b.scroll) > 0.01) out.push(`scroll ${a.scroll} -> ${b.scroll}`)
  a.boxes.forEach((x, i) => {
    const y = b.boxes[i]
    if (!y || x.what !== y.what) out.push(`#${i} ${x.what} -> ${y?.what}`)
    else if (x.box.some((v, k) => Math.abs(v - (y.box[k] ?? NaN)) > 0.01)) out.push(`#${i} ${x.what} ${x.box.map((v) => v.toFixed(2)).join(',')} -> ${y.box.map((v) => v.toFixed(2)).join(',')}`)
  })
  return out
}

/**
 * Part 4 (F16; Codex #18): selecting, changing and clearing a row, and "Copied" coming and going, move nothing in the
 * card; the button's reason, tooltip and "Copied" belong to what it would copy now.
 * @param {{ browser: import('playwright-core').Browser, base: string, verdict: (n: string, ok: boolean, saw: unknown) => void }} o
 */
async function partFour({ browser, base, verdict }) {
  const REASON = 'Select a batch to copy its metrics'
  const ABOUT = (/** @type {number} */ c) => `Every metric at b${c} for each run, tab-separated, after the three lines that describe the comparison`
  for (const [w, h] of /** @type {const} */ ([[1440, 1000], [375, 800]])) {
    const context = await browser.newContext({ viewport: { width: w, height: h } })
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base.replace(/\/$/, '') })
    // The clipboard's write can be held (window.__hold = ms) to land late, as a slow clipboard would.
    await context.addInitScript(() => {
      if (!navigator.clipboard) return
      const write = navigator.clipboard.writeText.bind(navigator.clipboard)
      navigator.clipboard.writeText = (t) => {
        const hold = /** @type {any} */ (window).__hold ?? 0
        return hold ? new Promise((done) => setTimeout(() => done(write(t)), hold)) : write(t)
      }
    })
    const page = await context.newPage()
    const errors = /** @type {string[]} */ ([])
    page.on('pageerror', (e) => errors.push(e.message))
    const copy = page.getByRole('toolbar', { name: 'Batches controls' }).locator('[data-copy-all]')
    const button = () =>
      copy.evaluate((e) => ({
        label: /** @type {HTMLElement} */ (e).innerText.trim(),
        disabled: /** @type {HTMLButtonElement} */ (e).disabled,
        about: document.getElementById(e.getAttribute('aria-describedby') ?? '')?.textContent ?? null,
        tip: e.closest('[data-slot="tooltip"]')?.querySelector('[role="tooltip"]')?.textContent ?? null,
        width: e.getBoundingClientRect().width,
      }))
    const settle = () => page.waitForTimeout(250)
    const clickCell = async (/** @type {number} */ c) => {
      await page.locator(`tr[data-batch="${c}"] td`).first().click()
      await settle()
    }
    // The pointer is put away from the card before each reading, so no hover look differs.
    const read = async () => {
      await page.mouse.move(w - 2, 2)
      await page.waitForTimeout(250)
      return cardBoxes(page)
    }

    await openBatches(page, base + '#explorer')
    await page.locator('table[aria-label^="Batches"] tbody tr[data-batch="1"]').evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await settle()
    const none = await button()
    const r0 = await read()
    await clickCell(32)
    const b32 = await button()
    const r1 = await read()
    await clickCell(64)
    const r2 = await read()
    await page.locator('tr[data-batch="64"] th button').click()
    await settle()
    const r3 = await read()
    const steps = { select: moved(r0, r1), change: moved(r1, r2), clear: moved(r2, r3) }
    verdict(`still ${w}: selecting b32, changing to b64 and clearing move nothing in the Batches card (${r0?.boxes.length} boxes and texts, 0.01 px) or the main area's scroll`,
      Object.values(steps).every((m) => m.length === 0) && (r0?.boxes.length ?? 0) > 50, { steps, boxes: r0?.boxes.length })
    verdict(`still ${w}: "Copy all metrics" disabled with its reason and no row; with b32 its description and tooltip name the batch`,
      none.label === 'Copy all metrics' && none.disabled && none.about === REASON && none.tip === REASON &&
        b32.label === 'Copy all metrics' && !b32.disabled && b32.about === ABOUT(32) && b32.tip === ABOUT(32),
      { none, b32 })

    // "Copied" and back: nothing moves, the button keeps its width.
    await clickCell(32)
    const r4 = await read()
    await copy.click()
    await page.waitForFunction(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-copy-all]'))?.innerText.trim() === 'Copied', null, { timeout: 3000 }).catch(() => {})
    const on = await button()
    const r5 = await read()
    await page.waitForTimeout(1400)
    const off = await button()
    const r6 = await read()
    verdict(`still ${w}: "Copied" comes and goes after its moment; the button keeps its width and nothing in the card moves`,
      on.label === 'Copied' && off.label === 'Copy all metrics' && on.width === off.width && moved(r4, r5).length === 0 && moved(r5, r6).length === 0,
      { on: on.label, off: off.label, width: [on.width, off.width], toCopied: moved(r4, r5), back: moved(r5, r6) })

    // Stale success (Codex #18). 1: a write that lands after the row changed.
    await page.evaluate(() => { /** @type {any} */ (window).__hold = 600 })
    await copy.click()
    await clickCell(64)
    await page.waitForTimeout(900)
    const lateRow = await button()
    // Back on the row it was pressed on: still nothing.
    await clickCell(32)
    const backRow = await button()
    // A write that lands after the row changed and came back to the one it was pressed on: still nothing (the
    // selection changed in between).
    await page.evaluate(() => { /** @type {any} */ (window).__hold = 900 })
    await copy.click()
    await clickCell(64)
    await clickCell(32)
    await page.waitForTimeout(900)
    const roundTrip = await button()
    await page.evaluate(() => { /** @type {any} */ (window).__hold = 600 })
    // 2: a write that lands after the comparison changed at the same batch (server power, so the values change).
    await copy.click()
    await page.evaluate(() => { location.hash = location.hash.replace('#explorer?', '#explorer?kw_rngd=4&') })
    await page.waitForFunction(() => location.hash.includes('kw_rngd=4'))
    await page.waitForTimeout(900)
    const lateComparison = await button()
    // 3: a success shown, then the comparison changes at the same batch: it goes at once.
    await page.evaluate(() => { /** @type {any} */ (window).__hold = 0 })
    await copy.click()
    await page.waitForFunction(() => /** @type {HTMLElement | null} */ (document.querySelector('[data-copy-all]'))?.innerText.trim() === 'Copied', null, { timeout: 3000 }).catch(() => {})
    const shown = await button()
    await page.evaluate(() => { location.hash = location.hash.replace('kw_rngd=4', 'kw_rngd=5') })
    await page.waitForFunction(() => location.hash.includes('kw_rngd=5'))
    await page.waitForTimeout(150)
    const afterChange = await button()
    const selectedNow = await page.evaluate(() => [...document.querySelectorAll('table[aria-label^="Batches"] tbody tr[aria-selected="true"]')].map((tr) => /** @type {HTMLElement} */ (tr).dataset.batch))
    verdict(`still ${w}: "Copied" never outlives what it copied: a late write after the row changed, or after the comparison changed at b32, shows nothing; a success goes at once when the comparison changes; reselecting the row does not bring it back`,
      lateRow.label === 'Copy all metrics' && backRow.label === 'Copy all metrics' && roundTrip.label === 'Copy all metrics' && lateComparison.label === 'Copy all metrics' && shown.label === 'Copied' &&
        afterChange.label === 'Copy all metrics' && JSON.stringify(selectedNow) === '["32"]',
      { lateRow: lateRow.label, backRow: backRow.label, roundTrip: roundTrip.label, lateComparison: lateComparison.label, shown: shown.label, afterChange: afterChange.label, selectedNow })
    verdict(`still ${w}: no page error`, errors.length === 0, errors)
    await context.close()
  }
}

await run(main)
