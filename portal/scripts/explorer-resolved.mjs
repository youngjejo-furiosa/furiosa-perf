/// <reference lib="dom" />
// What Explorer resolves from an address, against the old Explorer (slice 2, plan task 3; task 10 folds it into
// `npm run parity`). Served locally: the old viewer's reference site (.local/site-old) on its fixed port, and the new
// app on the Vite dev server (port 5181, strictPort), started and stopped by this script. The live portal plays no
// part. Exit 1 on any difference not listed in ACCEPTED, or any failed check.
//
// 1. For every link of tests/links/explorer.txt it opens the old address on the old page (scripts/explorer-old.mjs)
//    and both the old and the new address on the new page, each as a fresh visit, and compares the task, the tasks
//    offered, the model, the model list (as a set), the shapes, the shape, X, Y and the SLO. On the old address it
//    also checks the view: "Pick runs…" exactly when the old page applied the link's ticks (D18, Codex 12).
// 2. One visit through every new address by changing the hash, then Back through all of them: data/index.json is
//    fetched once, and each run file once.
// 3. Codex 22: an address change that keeps the same run files shows no loading placeholder; a late run file of an earlier
//    model does not replace the current one; a failed run file is asked for again on the next address.
// 4. Codex 15: from #embed?task=text, choosing Text leaves the alias and survives a reload; an old #embed link still
//    opens Embedding.
//
//   node scripts/explorer-resolved.mjs                every link and check
//   node scripts/explorer-resolved.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-resolved.mjs --shots dir    also pictures of a few states at 1440 px
//   node scripts/explorer-resolved.mjs --only embed   only the parts named (links, visit, runs, embed), comma-separated
import { join, resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import { explorerApp, launch, run, serve, SITE_OLD } from './harness.mjs'
import { oldPage, parseAddress, PORT_OLD, readLinks, readOld } from './explorer-old.mjs'

// The chart drawn (plan task 7): the chart panel's blob holding the kit's chart, not its loading placeholder.
const DRAWN = '[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy])'
/** The chart panel's blob: what the chart was given. @param {Page} page */
const chartFacts = async (page) => JSON.parse((await page.locator('[data-resolved] [data-facts]').getAttribute('data-facts')) ?? '{}')

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {Record<string, any>} Facts */

// The differences the new page is meant to have, each with its reason. Each holds only for the exact case named.
const ACCEPTED = [
  {
    fact: 'y',
    reason: 'Custom Y (the formula panel) is slice 4; until then y=custom draws the default metric, TPS per kW (D13)',
    holds: (/** @type {any} */ old, /** @type {any} */ now) => old === 'custom' && now === 'tps_kw',
  },
]

/** The new page's resolved facts for an address, as a fresh visit. @param {Page} page @param {string} base @param {string} hash */
async function readNew(page, base, hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(
    () => !!document.querySelector('[data-resolved]') || !!document.querySelector('main')?.textContent?.includes('No fixed-length generation results.'),
    null,
    { timeout: 15000 },
  )
  const blob = await page.locator('[data-resolved]').getAttribute('data-resolved')
  return blob === null ? null : JSON.parse(blob)
}

/** @param {Facts} old @param {Facts} now @returns {{ fact: string, old: unknown, now: unknown, reason?: string }[]} */
function compare(old, now) {
  const sameList = (/** @type {unknown[]} */ a, /** @type {unknown[]} */ b) => JSON.stringify(a) === JSON.stringify(b)
  const sameSet = (/** @type {unknown[]} */ a, /** @type {unknown[]} */ b) => a.length === b.length && a.every((x) => b.includes(x))
  /** @type {[string, unknown, unknown, boolean][]} */
  const facts = [
    ['tasks', old.tasks, now.tasks, sameList(old.tasks, now.tasks)],
    ['task', old.task, now.task, old.task === now.task],
  ]
  // The old Embedding and Rerank page (embed.js) is slice 8's: only the task is compared there.
  if (old.models) {
    facts.push(
      ['model', old.model, now.model, old.model === now.model],
      ['models (as a set)', old.models.length, now.models.length, sameSet(old.models, now.models)],
      ['shapes', old.shapes.map((/** @type {{ value: string }} */ s) => s.value), now.shapes, sameList(old.shapes.map((/** @type {{ value: string }} */ s) => s.value), now.shapes)],
      ['shape', old.shape, now.shape, old.shape === now.shape],
      ['x', old.x, now.x, old.x === now.x],
      ['y', old.y, now.y, old.y === now.y],
      // The SLO the old page uses: explorer.js:260 (the facts' tpsPerKwAtSloSlo is that rule, read in the page).
      ['slo', old.tpsPerKwAtSloSlo, now.slo, old.tpsPerKwAtSloSlo === now.slo],
    )
  }
  return facts
    .filter(([, , , same]) => !same)
    .map(([fact, o, n]) => {
      const accepted = ACCEPTED.find((a) => a.fact === fact && a.holds(o, n))
      return { fact, old: o, now: n, reason: accepted?.reason }
    })
}

async function main() {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',') : ['links', 'visit', 'runs', 'embed']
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
    const newBase = app.base
    const oldBase = parts.includes('links') ? await serve(SITE_OLD, PORT_OLD) : ''
    const browser = await launch()
    const shot = async (/** @type {Page} */ page, /** @type {string} */ name) => {
      if (shots) await page.screenshot({ path: join(shots, `${name}.png`), fullPage: true })
    }

    // ---- 1. every link ------------------------------------------------------------------------------------------
    const links = readLinks()
    const old = await oldPage(browser)
    const neu = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    /** @type {string[]} */
    const errors = []
    neu.on('pageerror', (e) => errors.push(e.message))
    let differences = 0
    let accepted = 0
    for (const [i, link] of parts.includes('links') ? links.entries() : []) {
      const oldFacts = await readOld(old, oldBase, link.old)
      console.log(`\n== ${i + 1}. ${link.name}`)
      for (const [which, hash] of [['old address', link.old], ['new address', link.new]]) {
        const now = await readNew(neu, newBase, hash)
        if (now === null) {
          differences++
          console.log(`  ${which}: DIFFERENT, the new page resolved nothing`)
          continue
        }
        const diffs = compare(oldFacts, now)
        const bad = diffs.filter((d) => !d.reason)
        differences += bad.length
        accepted += diffs.length - bad.length
        const said = oldFacts.models
          ? `${now.task} · ${now.model} · ${now.shape} · x ${now.x} · y ${now.y} · SLO ${now.slo} · view ${now.view}`
          : `${now.task} (old: ${oldFacts.task}) · view ${now.view}`
        console.log(`  ${which}: ${bad.length ? 'DIFFERENT' : 'same'} — ${said}`)
        for (const d of diffs) console.log(`    ${d.reason ? 'accepted' : 'DIFFERENT'} ${d.fact}: old ${JSON.stringify(d.old)}, new ${JSON.stringify(d.now)}${d.reason ? ` (${d.reason})` : ''}`)
        // D18: an old link opens "Pick runs…" exactly when the old page applied its ticks.
        if (which === 'old address' && oldFacts.candidates) {
          const on = (parseAddress(link.old).settings.on ?? '').split('~').filter(Boolean)
          const applied = on.some((id) => oldFacts.candidates.some((/** @type {{ id: string }} */ c) => c.id === id))
          const want = applied ? 'runs' : 'vs'
          if (now.view !== want) {
            differences++
            console.log(`    DIFFERENT view: ${now.view}, expected ${want} (old page ${applied ? 'applied' : 'ignored'} the ticks)`)
          }
        }
      }
    }
    if (parts.includes('links')) verdict('every link: task, model, shape, axes and SLO equal the old page\'s', differences === 0 && errors.length === 0, `${links.length} links × 2 addresses; ${differences} unexpected differences, ${accepted} accepted; page errors: ${errors.length ? errors.join(' / ') : 'none'}`)
    await old.close()
    await neu.close()

    // ---- 2. one visit, every address --------------------------------------------------------------------------
    if (parts.includes('visit')) try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      /** @type {string[]} */
      const asked = []
      page.on('request', (r) => {
        const path = new URL(r.url()).pathname
        if (path.startsWith('/data/') || path === '/featured.json') asked.push(path)
      })
      let loads = 0
      page.on('load', () => loads++)
      await page.goto(newBase + '#explorer')
      await page.waitForSelector(DRAWN)
      const hashes = links.map((l) => l.new).filter((h) => h !== '#explorer')
      for (const hash of hashes) {
        await page.evaluate((h) => (location.hash = h), hash)
        await page.waitForFunction(() => {
          const el = document.querySelector('[data-resolved]')
          return !!el && !el.querySelector('[aria-busy="true"]')
        })
        await page.waitForTimeout(150)
      }
      for (let i = 0; i < hashes.length; i++) {
        await page.goBack()
        await page.waitForTimeout(60)
      }
      await page.waitForFunction(() => !document.querySelector('[data-resolved] [aria-busy="true"]'))
      await page.waitForTimeout(300)
      /** @type {Record<string, number>} */
      const counts = {}
      for (const a of asked) counts[a] = (counts[a] ?? 0) + 1
      const files = Object.entries(counts).filter(([p]) => p.startsWith('/data/runs/'))
      const index = counts['/data/index.json'] ?? 0
      const twice = files.filter(([, n]) => n !== 1)
      verdict(
        'one visit through every address and Back again: the index once, each run file once',
        loads === 1 && index === 1 && files.length > 0 && twice.length === 0,
        `page loads ${loads}; ${hashes.length + 1} addresses, then ${hashes.length} Backs; index.json ${index}; featured.json ${counts['/featured.json'] ?? 0}; ${files.length} run files, ${files.filter(([, n]) => n === 1).length} fetched once, more than once: ${twice.map(([p, n]) => `${p} ×${n}`).join(', ') || 'none'}`,
      )
      await page.close()
    } catch (e) {
      verdict('one visit', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- 3. useRuns (Codex 22) ----------------------------------------------------------------------------------
    if (parts.includes('runs')) try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      await page.goto(newBase + '#explorer')
      await page.waitForSelector(DRAWN)
      await page.evaluate(() => {
        const w = /** @type {any} */ (window)
        w.__sawLoading = false
        new MutationObserver(() => {
          if (document.querySelector('main [aria-busy="true"]')) w.__sawLoading = true
        }).observe(document.body, { subtree: true, childList: true, attributes: true })
      })
      for (const h of ['#explorer?y=out', '#explorer?y=out&x=conc', '#explorer?slo=30&table=tpot99']) {
        await page.evaluate((x) => (location.hash = x), h)
        await page.waitForFunction((x) => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').slo !== undefined && location.hash === x, h)
        await page.waitForTimeout(100)
      }
      const saw = await page.evaluate(() => /** @type {any} */ (window).__sawLoading)
      const drawn = (await chartFacts(page)).series?.length ?? 0
      verdict('an address that keeps the same run files draws them with no loading placeholder between', !saw && drawn > 0, { sawLoading: saw, seriesDrawn: drawn })
      await page.close()
    } catch (e) {
      verdict('no Loading between', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }
    if (parts.includes('runs')) try {
      // A late answer: gemma's RNGD ×4 file is held 2.5 s; the reader moves to another model meanwhile.
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      const HELD = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300'
      let released = false
      await page.route(`**/data/runs/${encodeURIComponent(HELD)}.json`, async (route) => {
        await new Promise((done) => setTimeout(done, 2500))
        released = true
        await route.continue()
      })
      await page.goto(newBase + '#explorer')
      await page.waitForSelector('[data-resolved]')
      await page.evaluate(() => (location.hash = '#explorer?model=explorer-closest'))
      await page.waitForSelector(DRAWN)
      const before = JSON.stringify(await chartFacts(page))
      const heldAtFirstRead = !released
      await page.waitForTimeout(3000)
      const after = await chartFacts(page)
      const model = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}').model
      const drawn = (after.series ?? []).map((/** @type {{ run: string, points: unknown[] }} */ x) => `${x.run}: ${x.points.length} points`)
      verdict(
        'a late run file of the earlier model does not replace the current model\'s runs',
        // The first read must come while the earlier file is still held, and the chart must draw the current
        // model's pair, each run from its own file's points (a late gemma file standing for it leaves none).
        heldAtFirstRead && released && before === JSON.stringify(after) && model === 'explorer-closest' &&
          drawn.length === 2 && (after.series ?? []).every((/** @type {{ run: string, points: unknown[] }} */ x) => x.run.includes('--explorer-closest--') && x.points.length > 0),
        { heldAtFirstRead, released, model, unchanged: before === JSON.stringify(after), drawn },
      )
      await page.close()
    } catch (e) {
      verdict('late run file', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }
    if (parts.includes('runs')) try {
      // A failed file: the first ask for one explorer-closest file answers 503; the next address asks again.
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      const FAILS = 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--explorer-closest--202611250300'
      let asks = 0
      await page.route(`**/data/runs/${encodeURIComponent(FAILS)}.json`, async (route) => {
        asks++
        if (asks === 1) await route.fulfill({ status: 503, body: 'down' })
        else await route.continue()
      })
      await page.goto(newBase + '#explorer?model=explorer-closest')
      await page.waitForFunction(() => document.querySelector('main')?.textContent?.includes('Could not load the data'))
      const failedText = (await page.locator('main [role="alert"]').first().innerText()).trim()
      await shot(page, 'failed-run-file')
      await page.evaluate(() => (location.hash = '#explorer?model=explorer-closest&y=out'))
      await page.waitForFunction(() => location.hash.endsWith('y=out') && !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]), main [role="alert"]'))
      await page.waitForTimeout(500)
      const gone = !(await page.locator('main').innerText()).includes('Could not load the data')
      verdict('a failed run file is shown, and asked for again on the next address', asks === 2 && gone && failedText.includes(`${FAILS}: HTTP 503`), { failedText, asks, failureGone: gone })
      await page.close()
    } catch (e) {
      verdict('failed run file', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }

    // ---- 4. #embed -> Text (Codex 15) ---------------------------------------------------------------------------
    if (parts.includes('embed')) try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      const resolved = async () => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
      await page.goto(newBase + '#embed?task=text')
      await page.waitForSelector('[data-resolved]')
      const first = await resolved()
      const lengthBefore = await page.evaluate(() => history.length)
      await shot(page, 'embed-before')
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      // Not a wait that throws: if the address never leaves #embed, the verdict says so.
      await page.waitForFunction(() => location.hash.startsWith('#explorer'), null, { timeout: 3000 }).catch(() => undefined)
      await page.waitForTimeout(300)
      const chosen = { hash: await page.evaluate(() => location.hash), task: (await resolved()).task, history: await page.evaluate(() => history.length) }
      const current = await page.locator('[aria-selected="true"]').allInnerTexts()
      await shot(page, 'embed-text-chosen')
      await page.reload()
      await page.waitForSelector('[data-resolved]')
      await page.waitForTimeout(300)
      const reloaded = { hash: await page.evaluate(() => location.hash), task: (await resolved()).task }
      await shot(page, 'embed-text-reloaded')
      await page.goto('about:blank')
      await page.goto(newBase + '#embed?model=nope')
      await page.waitForSelector('[data-resolved]')
      const inbound = { hash: await page.evaluate(() => location.hash), task: (await resolved()).task }
      verdict(
        'from #embed?task=text, Text leaves the alias (one replace) and survives a reload; an old #embed link opens Embedding',
        first.task === 'embedding' && chosen.hash === '#explorer?task=text' && chosen.task === 'text' && chosen.history === lengthBefore &&
          reloaded.hash === '#explorer?task=text' && reloaded.task === 'text' && inbound.task === 'embedding' && inbound.hash === '#embed?model=nope',
        { before: first.task, chosen, currentTab: current, reloaded, inbound },
      )
      await page.close()
    } catch (e) {
      verdict('#embed to Text', false, `threw: ${e instanceof Error ? e.message.split('\n')[0] : e}`)
    }
    if (shots) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
      for (const [name, hash] of [['default', '#explorer'], ['image-text', '#explorer?task=image-text'], ['pick-runs-old-link', links.find((l) => l.name.startsWith('the default pair'))?.old ?? '#explorer']]) {
        await page.goto('about:blank')
        await page.goto(newBase + hash)
        await page.waitForSelector('[data-resolved]')
        await page.waitForTimeout(300)
        await shot(page, name)
      }
      await page.close()
    }
  } finally {
    await dev.close()
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
}

await run(main)
