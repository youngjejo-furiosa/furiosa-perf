/// <reference lib="dom" />
// The old RNGD vs GPU page's facts for every link of tests/links/summary.txt (slice 5 plan, task 1; D105). Later tasks'
// parity reads them through the exports below.
//
// It serves the old viewer's reference site (.local/site-old, from `npm run site:old`) on its fixed port, opens each
// link's old address in headless Chrome and reads, from the page itself, what it shows and what it worked out on the
// way (scripts/summary-old.page.js): the settings it applied and every control's value and options; the runs it loaded;
// each model's count per side and every run evaluated at it, with its value (also for models it dropped); the ranked
// list before and after Show, each side's run, unrounded value, bound and count, the per-batch and single-value ratios;
// each batch's readings; the bar lengths, notes, value and multiple texts; the tiles, the pick and the per-batch chart;
// the title, caption, how-line and key; the "more" step and the empty lines. Every worked-out fact is checked against
// what the page captured or shows; a failed check fails the run (exit 1). So does a link list that is not the fixed
// one, and, on a run of every link, a case of the plan's gate that no link shows.
//
// A link whose name holds "{featured=<file>}" is read with featured.json answered by tests/links/summary-featured/<file>
// (Codex #17: an RNGD version's own list, an explicit empty one), on the old page and, from task 6, on the new one.
//
//   node scripts/summary-old.mjs                    every link
//   node scripts/summary-old.mjs embedding          only links whose name or addresses contain "embedding"
//   node scripts/summary-old.mjs --names a,b        only the links named exactly a and b
//   node scripts/summary-old.mjs --json out.json    also write every fact as JSON
//   node scripts/summary-old.mjs --shots dir        also a full-page picture of each old address at 1440 px
//
// The server and the browser are closed on every exit. The live portal plays no part.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, PORTAL, run, serve, SITE_OLD } from './harness.mjs'

export const PORT_OLD = 5183
export const SUMMARY_LINKS = join(PORTAL, 'tests', 'links', 'summary.txt')
export const FEATURED_DIR = join(PORTAL, 'tests', 'links', 'summary-featured')
const PAGE_CODE = join(PORTAL, 'scripts', 'summary-old.page.js')
// The number of links in tests/links/summary.txt: a link dropped or added by accident fails every reader of the list.
export const SUMMARY_LINK_COUNT = 126

/** @typedef {{ name: string, old: string, new: string, featured: string | null }} SummaryLink */
/** @typedef {Record<string, any>} Facts */

/** The links of tests/links/summary.txt ("name | old address | new address"; "//" starts a comment). @returns {SummaryLink[]} */
export function readSummaryLinks(file = SUMMARY_LINKS) {
  const links = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('//')).map((line) => {
    const parts = line.split(' | ')
    if (parts.length !== 3) throw new Error(`${file}: not "name | old | new": ${line}`)
    const [name, old, now] = /** @type {[string, string, string]} */ (parts.map((p) => p.trim()))
    if (!old.startsWith('#summary') || !now.startsWith('#summary')) throw new Error(`${file}: not a #summary address: ${line}`)
    const f = /\{featured=([\w.-]+)\}/.exec(name)
    if (f && !existsSync(join(FEATURED_DIR, /** @type {string} */ (f[1])))) throw new Error(`${file}: no ${f[1]} in ${FEATURED_DIR}`)
    return { name, old, new: now, featured: f ? /** @type {string} */ (f[1]) : null }
  })
  const names = links.map((l) => l.name)
  const twice = names.filter((n, i) => names.indexOf(n) !== i)
  if (twice.length) throw new Error(`${file}: a name used twice: ${twice.join(', ')}`)
  return links
}

/** A page with the in-page reader loaded before the old viewer's scripts. @param {import('playwright-core').Browser} browser */
export async function summaryOldPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript({ path: PAGE_CODE })
  return page
}

/**
 * Opens an address on a site in a fresh document (nothing carried over), featured.json answered by the link's own
 * file where it names one, and waits for the page to be drawn. Shared with the new page's readers.
 * @param {import('playwright-core').Page} page @param {string} base @param {string} hash @param {string | null} [featured]
 * @param {() => boolean} [ready] true once the page is drawn
 */
export async function openSummary(page, base, hash, featured = null, ready = OLD_READY) {
  await page.unroute('**/featured.json')
  if (featured) await page.route('**/featured.json', (route) => route.fulfill({ path: join(FEATURED_DIR, featured), contentType: 'application/json' }))
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(ready, null, { timeout: 15000 })
}
const OLD_READY = () => {
  const app = document.getElementById('app')
  if (!app) return false
  if (app.querySelector('.with-side .side-main > section.panel, .with-side .side-main > .status')) return true
  const status = app.querySelector(':scope > .status')
  return !!status && !/Loading/.test(status.textContent ?? '')
}

/** The old page's facts for an address. @returns {Promise<Facts>} */
export async function readSummaryOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash, featured = /** @type {string | null} */ (null)) {
  await openSummary(page, base, hash, featured)
  return page.evaluate(() => /** @type {any} */ (window).__summaryOld.facts())
}

// ---- the plan's gate for this reader: each case shown by some link --------------------------------------------------
/** @type {{ name: string, holds: (f: Facts) => boolean }[]} */
export const CASES = [
  { name: 'a multiple marked "≥"', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.bound === '≥') },
  { name: 'a multiple marked "≤"', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.bound === '≤') },
  { name: 'both sides bounds, the multiple unmarked', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.rngd.ge && r.gpu.ge && r.ratio !== null && r.bound === '') },
  { name: 'a row with no multiple', holds: (f) => !f.settings?.point && (f.rows ?? []).some((/** @type {any} */ r) => r.ratio === null) },
  { name: 'two rows capped at 88 %', holds: (f) => (f.rows ?? []).filter((/** @type {any} */ r) => r.capped && r.bars.rngd === 88).length >= 2 },
  { name: 'a "faster" multiple', holds: (f) => JSON.stringify([f.rows?.map((/** @type {any} */ r) => r.multiple), f.perBatch?.groups.map((/** @type {any} */ g) => g.multiple)]).includes('faster') },
  { name: 'a "slower" multiple', holds: (f) => JSON.stringify([f.rows?.map((/** @type {any} */ r) => r.multiple), f.perBatch?.groups.map((/** @type {any} */ g) => g.multiple)]).includes('slower') },
  { name: '"No RNGD results for this task."', holds: (f) => f.empty === 'No RNGD results for this task.' },
  { name: '"No RNGD points for this task and ISL/OSL."', holds: (f) => f.empty === 'No RNGD points for this task and ISL/OSL.' },
  { name: 'featured shown with none of them ranked, and a "more" button', holds: (f) => f.settings?.show === 'featured' && f.shownCount === 0 && f.total > 0 && !!f.more },
  { name: 'a per-batch metric falling back to the single-value ratio', holds: (f) => (f.pairs ?? []).some((/** @type {any} */ p) => p.perBatch === null && p.single !== null) },
  { name: 'a batch measured twice, the chart and the ranking reading different records', holds: (f) => (f.facts5?.twice ?? 0) > 0 },
  { name: 'a shared batch left out of the ratio (a value not above zero)', holds: (f) => (f.pairs ?? []).some((/** @type {any} */ p) => p.batches.some((/** @type {any} */ b) => b.shared && !b.used)) },
  { name: 'equal multiples, ordered by name', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r, /** @type {number} */ i, /** @type {any[]} */ a) => i > 0 && r.ratio !== null && r.ratio === a[i - 1].ratio && a[i - 1].model.localeCompare(r.model) < 0) },
  { name: 'a model dropped because its count came from a run without the shape', holds: (f) => (f.evaluated ?? []).some((/** @type {any} */ e) => e.model === 's5-other-shape' && e.side === 'rngd' && e.value === null) },
  { name: 'a later run with no value leaving the earlier one ranked', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.model === 's5-null-last' && /tp2-dp2/.test(r.rngd.run)) },
  { name: 'a later run with a value of zero replacing the earlier one', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.model === 's5-zero-last' && !/tp2-dp2/.test(r.rngd.run) && r.ratio === null) },
  { name: 'Devices "Best per side" applied on Embedding while the control reads "Same as RNGD"', holds: (f) => f.settings?.task === 'embedding' && f.settings.dev === 'best' && f.settings.devShown === 'match' },
  { name: 'an Embedding model at a count picked by ratio', holds: (f) => f.settings?.task === 'embedding' && (f.rows ?? []).some((/** @type {any} */ r) => r.model === 's5-embed') },
  { name: 'an explicit empty featured list', holds: (f) => f.settings?.task === 'text' && f.settings.featured.length === 0 },
  { name: 'an older-version note', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.notes.some((/** @type {any} */ n) => /^· vLLM/.test(n.text))) },
  { name: 'a nearest-count note', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.notes.some((/** @type {any} */ n) => /not measured$/.test(n.text))) },
  // Slice 5 task 9 (task 8 found none): the picked model's chart has one batch.
  { name: 'a per-batch chart of one batch', holds: (f) => f.perBatch?.groups?.length === 1 },
]

/** Facts no single check covers: batches measured twice where the chart and the ranking read different records. @param {Facts} f */
export function facts5(f) {
  let twice = 0
  for (const p of f.pairs ?? []) {
    if (!f.perBatch || f.perBatch.pick !== p.model) continue
    for (const g of f.perBatch.groups) {
      const b = p.batches.find((/** @type {any} */ x) => x.conc === g.conc)
      if (b && b.rngd !== null && g.rngd !== null && b.rngd !== g.rngd) twice++
    }
  }
  return { twice }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  await run(async () => {
    if (!existsSync(join(SITE_OLD, 'data', 'index.json'))) throw new Error(`no reference site at ${SITE_OLD}; run \`npm run site:old\``)
    const args = process.argv.slice(2)
    const take = (/** @type {string} */ flag) => (args.indexOf(flag) >= 0 ? args.splice(args.indexOf(flag), 2)[1] : undefined)
    const json = take('--json')
    const shots = take('--shots')
    const names = take('--names')?.split(',')
    const filter = args[0]
    const all = readSummaryLinks()
    let bad = 0
    if (all.length !== SUMMARY_LINK_COUNT) {
      console.log(`FAIL  ${SUMMARY_LINKS} holds ${all.length} links, not ${SUMMARY_LINK_COUNT}`)
      bad++
    }
    const links = all.filter((l) => (!filter || `${l.name} ${l.old} ${l.new}`.includes(filter)) && (!names || names.includes(l.name)))
    if (!links.length) throw new Error('no link to read')
    const base = await serve(SITE_OLD, PORT_OLD)
    const browser = await launch()
    const page = await summaryOldPage(browser)
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    if (shots) mkdirSync(shots, { recursive: true })
    /** @type {Record<string, Facts>} */
    const out = {}
    /** @type {Map<string, string>} */
    const seen = new Map()
    for (const link of links) {
      const f = await readSummaryOld(page, base, link.old, link.featured)
      f.facts5 = facts5(f)
      out[link.name] = { link, facts: f }
      const failed = f.checks.filter((/** @type {any} */ c) => !c.ok)
      const s = f.settings
      const body = f.empty ? `"${f.empty}"` : s.point ? `${f.shownCount} tiles of ${f.total}, pick ${f.perBatch?.pick ?? '—'}, ${f.perBatch?.groups.length ?? 0} batches` : `${f.rows.length} rows of ${f.total}`
      console.log(`${failed.length ? 'FAIL' : 'ok  '}  ${link.name}\n        ${s.task} ${s.shape} · ${s.rngd ?? '—'} vs ${s.gpu} · dev ${s.dev}${s.devShown !== String(s.dev) ? ` (shown ${s.devShown})` : ''} · ${s.metric} · show ${s.show} · ${body}${f.more ? ` · "${f.more.text}"` : ''} · ${f.checks.length} checks`)
      for (const c of failed) console.log(`   ${c.fact}\n     worked: ${JSON.stringify(c.worked)?.slice(0, 400)}\n     other:  ${JSON.stringify(c.other)?.slice(0, 400)}`)
      bad += failed.length
      for (const c of CASES) if (!seen.has(c.name) && c.holds(f)) seen.set(c.name, link.name)
      if (shots) await page.screenshot({ path: join(shots, `old-${link.name.replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '')}-1440.png`), fullPage: true })
    }
    console.log(`\n${links.length} links read; ${Object.values(out).reduce((n, x) => n + x.facts.checks.length, 0)} checks of the reader against the page`)
    if (!filter && !names) {
      console.log('\nCases the plan asks the links to show (task 1 gate, D104, Codex #1, #4, #8, #9, #17):')
      for (const c of CASES) {
        console.log(`  ${seen.has(c.name) ? 'shown' : 'NONE '}  ${c.name}${seen.has(c.name) ? `: ${seen.get(c.name)}` : ''}`)
        if (!seen.has(c.name)) bad++
      }
    }
    if (errors.length) console.log(`\nErrors thrown by the old page:\n  ${errors.join('\n  ')}`)
    bad += errors.length
    if (json) {
      writeFileSync(json, JSON.stringify(out, null, 1))
      console.log(`facts -> ${json}`)
    }
    console.log(bad ? `\nFAIL: ${bad} failed checks or missing cases` : '\nPASS: every link read, every check holds')
    return bad ? 1 : 0
  })
}
