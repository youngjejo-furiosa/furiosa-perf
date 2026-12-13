/// <reference lib="dom" />
// The old Explorer's facts for every link of tests/links/explorer.txt (slice 2, plan task 1; task 10's parity reads
// them through the exports below).
//
// It serves the old viewer's reference site (.local/site-old, from `npm run site:old`) on its fixed port, opens each
// link's old address in headless Chrome and reads, from the page itself, the facts of plan section 3: tasks, models,
// shapes, axes, SLO, server and rack power, the runs drawn and their links, every plotted (run, batch, x, y) as the
// chart and its hover read-out hold them, unformatted (Codex 1), the multiple (as drawn, and unrounded) or the
// "not measured" sentence, Summary's value at the SLO for each run, and the Batches table for every metric (cells as
// shown, a failed cell with its reason). The in-page part is scripts/explorer-old.page.js.
//
// For every link whose new address draws a pair, it also works out that pair from the index and the designer's
// answers (Codex 2) and checks that the old address ticks exactly those two runs; a mismatch fails the run (exit 1).
// The server and the browser are closed on every exit. The live portal plays no part.
//
//   node scripts/explorer-old.mjs                 every link
//   node scripts/explorer-old.mjs same-count      only links whose name or addresses contain "same-count"
//   node scripts/explorer-old.mjs --json out.json also write every fact as JSON
//   node scripts/explorer-old.mjs --shots dir     also a full-page picture of each old address at 1440 px
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, PORTAL, run, serve, SITE_OLD } from './harness.mjs'

export const PORT_OLD = 5183
export const LINKS = join(PORTAL, 'tests', 'links', 'explorer.txt')
const PAGE_CODE = join(PORTAL, 'scripts', 'explorer-old.page.js')

/**
 * @typedef {{ name: string, old: string, new: string }} Link
 * @typedef {Record<string, any>} Facts
 * @typedef {{ task: string, model?: string, shape?: string, shortcut?: string, slo?: number, rngd?: string | null,
 *   rtx?: string | null, rngdVersion?: string | null, rngdCounts?: number[], rtxVersion?: string | null,
 *   rtxCounts?: number[], scores?: Record<string, number | null>, note?: string }} Expected
 */

/** The links of tests/links/explorer.txt. @returns {Link[]} */
export function readLinks(file = LINKS) {
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('//'))
    .map((line) => {
      const parts = line.split(' | ')
      if (parts.length !== 3) throw new Error(`${file}: not "name | old | new": ${line}`)
      const [name, old, now] = /** @type {[string, string, string]} */ (parts.map((p) => p.trim()))
      return { name, old, new: now }
    })
}

/** The page and settings of an address. @param {string} hash */
export function parseAddress(hash) {
  const [page = '', query = ''] = hash.replace(/^#/, '').split('?')
  return { page, settings: Object.fromEntries(new URLSearchParams(query)) }
}

/** A page with the in-page reader loaded before the old viewer's scripts. @param {import('playwright-core').Browser} browser */
export async function oldPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript({ path: PAGE_CODE })
  return page
}

/** Opens an address on the old site with nothing carried over from the last one (server power is). */
async function open(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(() => {
    const app = document.getElementById('app')
    return !!app && !!app.querySelector('.explorer, .status, .tiles')
  }, null, { timeout: 15000 })
}

/** The old Explorer's facts for an address. @returns {Promise<Facts>} */
export async function readOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await open(page, base, hash)
  return page.evaluate(() => /** @type {any} */ (window).__explorerOld.facts())
}

/** The pair the new page must draw for a new address, from the index and the designer's answers. @returns {Promise<Expected>} */
export async function expectedPair(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ newHash) {
  // Opened on the old site at the new address, so its kw_ keys are what Summary's reader uses for Best per side.
  await open(page, base, newHash)
  const s = parseAddress(newHash).settings
  const asked = { task: s.task, model: s.model, scen: s.scen, counts: s.counts, rn: s.rn ? +s.rn : undefined, gn: s.gn ? +s.gn : undefined, slo: s.slo ? +s.slo : undefined }
  return page.evaluate((a) => /** @type {any} */ (window).__explorerOld.expected(a), asked)
}

/**
 * The old RNGD vs GPU page with Devices "Best per side" (slice 2, task 4; Codex 4): every model shown (`show=all`), one
 * RNGD platform, RTX PRO 6000 at its newest version per model, TPS per kW, at one shape and SLO. Returns the settings
 * the page applied, each row's "×n" per side, and each model's candidate runs as Summary picks them.
 * @param {{ scen: string, rngd: string, slo: number, kw?: Record<string, string> }} at
 * @returns {Promise<{ settings: Record<string, string | null>, rows: { model: string, rngdText: string, gpuText: string, rngd: number | null, gpu: number | null }[], pools: Record<string, string[]> }>}
 */
export async function readSummaryBest(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, at) {
  const q = new URLSearchParams({ task: 'text', scen: at.scen, rngd: at.rngd, gpu: 'hw:RTX-PRO-6000', dev: 'best', metric: 'tpkw', show: 'all', slo: String(at.slo), ...at.kw })
  await page.goto('about:blank')
  await page.goto(`${base}#summary?${q}`)
  await page.waitForFunction(() => !!document.querySelector('#app .panel, #app .status'), null, { timeout: 15000 })
  return page.evaluate(() => /** @type {any} */ (window).__explorerOld.summary())
}

/** Numbers as the old page writes them, by its own fmt; the page must be on the old site. @param {number[]} values */
export async function formatOld(/** @type {import('playwright-core').Page} */ page, values) {
  return /** @type {Promise<string[]>} */ (page.evaluate((v) => /** @type {any} */ (window).__explorerOld.format(v), values))
}

/**
 * Whether the new address draws a pair, and if so whether the old address shows exactly that pair.
 * D18 as settled in task 3 (Codex 12): an `on` opens "Pick runs…" (slice 3) when the old page applied it, that is when
 * a tick names a run it lists for this model at this shape; no pair is checked there. A tick of another shape or a
 * stale id leaves the default view, whose pair is checked. (The old page's facts are for the old address, which
 * equals the new one on every link with ticks in its new address.)
 * @param {Link} link @param {Facts} old @param {Expected} expected @param {{ id: string, model: string }[]} index
 * @returns {{ checked: boolean, ok: boolean, line: string }}
 */
export function checkPair(link, old, expected, index) {
  const neu = parseAddress(link.new)
  if (neu.page !== 'explorer' || expected.task !== 'text') return { checked: false, ok: true, line: `new page: ${neu.page}, task ${expected.task}; no pair in slice 2` }
  const ticks = (neu.settings.on ?? '').split('~').filter(Boolean)
  if (ticks.some((id) => (old.candidates ?? []).some((/** @type {{ id: string }} */ c) => c.id === id)))
    return { checked: false, ok: true, line: 'new page: "Pick runs…" (a tick the old page applied, D18); drawn in slice 3, no pair checked' }
  const want = [expected.rngd, expected.rtx].filter((x) => typeof x === 'string')
  const problems = []
  if (old.model !== expected.model) problems.push(`old model ${old.model} is not ${expected.model}`)
  if (old.shape !== expected.shape) problems.push(`old shape ${old.shape} is not ${expected.shape}`)
  // The old page applies its ticks only when one names a run it lists for this model and shape (explorer.js:302);
  // otherwise it draws its own defaults, which must then include the pair.
  const asked = (parseAddress(link.old).settings.on ?? '').split('~').filter(Boolean)
  const oldOn = asked.some((id) => old.candidates.some((/** @type {{ id: string }} */ c) => c.id === id)) ? asked : []
  if (oldOn.length) {
    const same = oldOn.length === want.length && want.every((id) => oldOn.includes(id))
    if (!same) problems.push(`old address ticks ${oldOn.join(', ')}; expected ${want.join(', ')}`)
    const vs = parseAddress(link.old).settings.vs
    if (expected.rtx && vs !== expected.rtx) problems.push(`old address vs=${vs}; expected ${expected.rtx}`)
    if (!want.every((id) => old.shown.includes(id))) problems.push(`old page draws ${old.shown.join(', ')}`)
  } else if (!want.every((id) => old.shown.includes(id))) {
    problems.push(`old page's default draws ${old.shown.join(', ')}, without ${want.filter((id) => !old.shown.includes(id)).join(', ')}`)
  }
  const pairText = `${expected.shortcut}: ${expected.rngd ?? 'no RNGD run'} vs ${expected.rtx ?? 'no RTX PRO 6000 run'}`
  const how = oldOn.length ? 'the old address ticks exactly these' : 'both are among the old default\'s runs'
  return { checked: true, ok: problems.length === 0, line: problems.length ? `MISMATCH ${pairText}: ${problems.join('; ')}` : `${pairText}; ${how}` }
}

// ---- printing ---------------------------------------------------------------------------------------------------

const list = (/** @type {unknown[] | null | undefined} */ xs) => (xs ? xs.join(', ') : '—')
const short = (/** @type {string} */ id) => id.replace(/--baseline--text--/, ' ').replace(/--\d{12}$/, '')

/** The facts as lines of text. @param {Facts} f @returns {string[]} */
export function factLines(f) {
  const out = []
  out.push(`page ${f.page} · task ${f.task} (of ${list(f.tasks)})`)
  if (f.status !== undefined || !f.models) {
    out.push(`not the generation Explorer${f.status ? `: ${f.status}` : ''}`)
    return out
  }
  out.push(`model ${f.model} (${f.models.length} offered: ${list(f.models)})`)
  out.push(`shape ${f.shape}, "${f.shapeLabel}" (${list(f.shapes.map((/** @type {any} */ s) => `${s.value} "${s.label}"`))})`)
  out.push(`x ${f.x} · y ${f.y} "${f.yLabel}"${f.scale ? ` · scale ${f.scale}` : ''} · SLO shown ${f.sloShown ?? '—'}`)
  out.push(`server power ${Object.entries(f.serverPower).map(([k, v]) => `${k} ${v}`).join(', ') || '— (not shown)'} · rack power ${f.rackShown ?? '— (not shown)'}`)
  out.push(`candidates ${f.candidates.length}: ${f.candidates.map((/** @type {any} */ c) => `${c.ticked ? '[x]' : '[ ]'} ${short(c.id)}`).join('; ')}`)
  out.push(`drawn ${list(f.shown)}`)
  out.push(`× RNGD vs ${f.vs ?? '— (not shown)'}`)
  for (const l of f.runLinks) out.push(`run link "${l.text}" -> ${l.href}`)
  out.push(`multiple ${f.multipleText ?? '—'}${f.multiple !== undefined ? ` (unrounded ${f.multiple}, ${f.multipleRuns.map(short).join(' ÷ ')})` : ''}`)
  out.push(`not measured ${f.notMeasured ?? '—'}`)
  out.push(`server power sentence ${f.serverPowerSentence ?? '—'}`)
  out.push(`caption ${f.caption ?? '—'}`)
  out.push(`Summary's tpsPerKwAtSlo at ${f.tpsPerKwAtSloSlo}: ${Object.entries(f.tpsPerKwAtSlo).map(([id, v]) => `${short(id)} ${v === null ? 'null' : JSON.stringify(v)}`).join('; ')}`)
  for (const c of f.curves) {
    out.push(`curve "${c.label}" ${c.run}: ${c.points.length} points (run, batch, x, y)`)
    for (const p of c.points) out.push(`  (${short(p[0])}, ${p[1]}, ${p[2]}, ${p[3]})`)
  }
  out.push(`Batches: the table follows ${f.tableMetric}; columns ${list(f.batches[f.tableMetric]?.columns)}`)
  for (const [k, t] of Object.entries(f.batches)) {
    const rows = /** @type {any[]} */ (t.rows).map((r) => `${r.batch} ${r.cells.map((/** @type {any} */ c) => (c.failed !== undefined ? `${c.text} [failed: ${c.failed}]` : c.text)).join(' | ')}`)
    out.push(`  ${k} "${t.title}": ${rows.join(' · ')}`)
  }
  return out
}

// ---- the run ----------------------------------------------------------------------------------------------------

async function main() {
  const args = process.argv.slice(2)
  const option = (/** @type {string} */ name) => {
    const i = args.indexOf(name)
    if (i < 0) return undefined
    const v = args[i + 1]
    args.splice(i, 2)
    return v
  }
  const jsonOut = option('--json')
  const shots = option('--shots')
  const filter = args[0]
  const links = readLinks().filter((l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter))
  /** @type {{ id: string, model: string }[]} */
  const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8')).runs
  const base = await serve(SITE_OLD, PORT_OLD)
  const browser = await launch()
  const page = await oldPage(browser)
  /** @type {string[]} */
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (shots) mkdirSync(resolve(shots), { recursive: true })
  const all = []
  let failed = 0
  let checked = 0
  for (const [i, link] of links.entries()) {
    console.log(`\n== ${i + 1}. ${link.name}\nold ${link.old}\nnew ${link.new}`)
    errors.length = 0
    const facts = await readOld(page, base, link.old)
    if (shots) await page.screenshot({ path: join(resolve(shots), `${String(i + 1).padStart(2, '0')}.png`), fullPage: true })
    for (const line of factLines(facts)) console.log(line)
    const expected = await expectedPair(page, base, link.new)
    const pair = checkPair(link, facts, expected, index)
    if (pair.checked) checked++
    console.log(`expected pair (index + designer's answers): ${pair.line}`)
    if (expected.scores) console.log(`  Best per side scores: ${Object.entries(expected.scores).map(([id, v]) => `${short(id)} ${v}`).join('; ')}`)
    if (errors.length) console.log(`page errors: ${errors.join(' / ')}`)
    if (!pair.ok || errors.length) failed++
    all.push({ link, old: facts, expected, pair })
  }
  if (jsonOut) writeFileSync(resolve(jsonOut), JSON.stringify(all, null, 1))
  console.log(`\n${links.length} links read; ${checked} pairs checked against the index and the designer's answers; ${failed} failed`)
  return failed ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run(main)
