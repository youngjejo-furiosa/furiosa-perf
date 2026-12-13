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
// Slice 3 (plan task 1). The link list has two parts: slice 2's links, then, after the line "// @slice 3", slice 3's.
// `readLinks()` returns slice 2's alone unless asked, so slice 2's parity and checks read the same links and the same
// number of facts as before (Codex 1). For every link the facts now also hold the runs drawn in order (`shown`), the
// run the old multiple is read from (`lead`) and the run it is read against (`against`), and each drawn curve's value
// at the SLO by the old page's own yAtX (`atSlo`); where X is Concurrency that reading is taken again with x=tps_user
// (`atSloTpsUser`, Codex 6). For each slice 3 link whose new page is "Across releases" (view=releases) it works out the
// runs that view must draw from the index and the designer's answers and checks that the old address ticks exactly
// those (as Codex 2 for the pair), and reads the old Releases page's row for that model, count and shape (each cell,
// step and total, as shown and unrounded, with the run behind each cell: Codex 5). For each link of
// tests/links/drawer.txt it reads the old Run details page (run line, server command and flags, the batch whose command
// is shown and that command, the command stored for the exact batch asked, the environment; Codex 7).
//
//   node scripts/explorer-old.mjs                 every link of both slices, then the drawer links
//   node scripts/explorer-old.mjs --slice 2       slice 2's links only (as before slice 3); --slice 3: slice 3's and the drawer links;
//                                                 --slice 4: slice 4's links only
//   node scripts/explorer-old.mjs same-count      only links whose name or addresses contain "same-count"
//   node scripts/explorer-old.mjs --json out.json also write every fact as JSON
//   node scripts/explorer-old.mjs --shots dir     also a full-page picture of each old address at 1440 px
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, PORTAL, run, serve, SITE_OLD } from './harness.mjs'

export const PORT_OLD = 5183
export const LINKS = join(PORTAL, 'tests', 'links', 'explorer.txt')
export const DRAWER_LINKS = join(PORTAL, 'tests', 'links', 'drawer.txt')
const PAGE_CODE = join(PORTAL, 'scripts', 'explorer-old.page.js')
// The lines that start slice 3's and slice 4's parts of a link list; everything before the first is slice 2's.
const SLICE_3 = '// @slice 3'
const SLICE_4 = '// @slice 4'

/**
 * @typedef {{ name: string, old: string, new: string, slice?: 2 | 3 | 4 }} Link   slice: absent on a link made up in a script
 * @typedef {Record<string, any>} Facts
 * @typedef {{ task: string, model?: string, shape?: string, shortcut?: string, slo?: number, rngd?: string | null,
 *   rtx?: string | null, rngdVersion?: string | null, rngdCounts?: number[], rtxVersion?: string | null,
 *   rtxCounts?: number[], scores?: Record<string, number | null>, note?: string }} Expected
 */

/**
 * The link lines of a list, each with the slice it belongs to: slice 2 above the line "// @slice 3", slice 3 below it,
 * slice 4 below the line "// @slice 4".
 * @param {string} file @returns {{ line: string, slice: 2 | 3 | 4 }[]}
 */
export function linkLines(file = LINKS) {
  /** @type {2 | 3 | 4} */
  let slice = 2
  /** @type {{ line: string, slice: 2 | 3 | 4 }[]} */
  const out = []
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (line.trim() === SLICE_3) slice = 3
    else if (line.trim() === SLICE_4) slice = 4
    else if (line.trim() && !line.startsWith('//')) out.push({ line, slice })
  }
  return out
}

/**
 * The links of tests/links/explorer.txt (or another list in its form). Slice 2's alone by default, so what slice 2's
 * scripts read does not change when slice 3 adds links (Codex 1); `{ slice: 3 }` for slice 3's, `{ slice: 4 }` for
 * slice 4's, `{ slice: 'all' }` for every slice.
 * @param {string} [file] @param {{ slice?: 2 | 3 | 4 | 'all' }} [options] @returns {Link[]}
 */
export function readLinks(file = LINKS, options = {}) {
  const want = options.slice ?? 2
  return linkLines(file)
    .filter((l) => want === 'all' || l.slice === want)
    .map(({ line, slice }) => {
      const parts = line.split(' | ')
      if (parts.length !== 3) throw new Error(`${file}: not "name | old | new": ${line}`)
      const [name, old, now] = /** @type {[string, string, string]} */ (parts.map((p) => p.trim()))
      return { name, old, new: now, slice }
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

/**
 * The pair the new page must draw for a new address, from the index and the designer's answers. `imageText` (slice 4):
 * Image + text by the same rules (D66); without it an Image + text address gets "not built", as in slices 2 and 3.
 * @param {{ imageText?: boolean }} [options] @returns {Promise<Expected>}
 */
export async function expectedPair(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ newHash, options = {}) {
  // Opened on the old site at the new address, so its kw_ keys are what Summary's reader uses for Best per side.
  await open(page, base, newHash)
  const s = parseAddress(newHash).settings
  const asked = { task: s.task, model: s.model, scen: s.scen, counts: s.counts, rn: s.rn ? +s.rn : undefined, gn: s.gn ? +s.gn : undefined, slo: s.slo ? +s.slo : undefined, ...(options.imageText ? { imageText: true } : {}) }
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
  // A slice 4 link may draw an Image + text pair (D66); slices 2 and 3 check Text pairs only.
  const pairTasks = link.slice === 4 ? ['text', 'image-text'] : ['text']
  if (neu.page !== 'explorer' || !pairTasks.includes(expected.task)) return { checked: false, ok: true, line: `new page: ${neu.page}, task ${expected.task}; no pair in slice 2` }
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

// ---- slice 3 ----------------------------------------------------------------------------------------------------

/** An address with some settings replaced, in the old viewer's encoding. @param {string} hash @param {Record<string, string>} patch */
export function withSettings(hash, patch) {
  const { page, settings } = parseAddress(hash)
  const q = new URLSearchParams({ ...settings, ...patch }).toString()
  return `#${page}${q ? `?${q}` : ''}`
}

/**
 * Each drawn run's value at the SLO by the old page's yAtX, read with X as TPS / User whatever the address's X
 * (Codex 6): the same ticks, Y, server power and SLO, only x=tps_user. The chart facts keep the address's own X.
 * @returns {Promise<Facts | null>}
 */
export async function readAtSloTpsUser(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await open(page, base, withSettings(hash, { x: 'tps_user' }))
  return page.evaluate(async () => {
    await /** @type {any} */ (window).render()
    return /** @type {any} */ (window).__explorerOld.atSlo()
  })
}

/**
 * The old Releases page's row for one model, RNGD count and shape (Codex 5): TPS per kW at the SLO, every model shown,
 * the address's server power for RNGD. See explorer-old.page.js `releases`.
 * @param {{ model: string, n: number, scen: string, slo: number, kwRngd?: string }} at
 * @returns {Promise<Facts>}
 */
export async function readReleases(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, at) {
  const q = new URLSearchParams({ task: 'text', dev: String(at.n), scen: at.scen, metric: 'tpkw', slo: String(at.slo), show: 'all', ...(at.kwRngd ? { kw_rngd: at.kwRngd } : {}) })
  await page.goto('about:blank')
  await page.goto(`${base}#releases?${q}`)
  await page.waitForFunction(() => !!document.querySelector('#app .panel, #app .status'), null, { timeout: 15000 })
  return page.evaluate((a) => /** @type {any} */ (window).__explorerOld.releases(a), { model: at.model, n: at.n })
}

/** The runs "Across releases" must draw for a new address, from the index and the designer's answers. @param {{ imageText?: boolean }} [options] @returns {Promise<Facts>} */
export async function expectedReleases(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ newHash, options = {}) {
  await open(page, base, newHash)
  const s = parseAddress(newHash).settings
  const asked = { task: s.task, model: s.model, scen: s.scen, counts: s.counts, rn: s.rn ? +s.rn : undefined, gn: s.gn ? +s.gn : undefined, slo: s.slo ? +s.slo : undefined, ...(options.imageText ? { imageText: true } : {}) }
  return page.evaluate((a) => /** @type {any} */ (window).__explorerOld.expectedReleases(a), asked)
}

/** What the old Run details page shows for an address (#run?id=…&scen=…&b=…). @returns {Promise<Facts>} */
export async function readRunOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(() => !!document.querySelector('#app .run-page, #app .status'), null, { timeout: 15000 })
  return page.evaluate(() => /** @type {any} */ (window).__explorerOld.run())
}

/**
 * A slice 3 link's own check, the counterpart of checkPair. "Across releases" (view=releases): the old address ticks
 * exactly the runs the view must draw, newest first, with no `vs`, and the old page draws them in that order.
 * "Pick runs…" with no `on` (D41): the old address ticks the default pair with the RTX PRO 6000 run as `vs`. Any other
 * link: at least one tick is one the old page applies (else it drew its own defaults and the link shows nothing of
 * slice 3), and the ticks it ignored are named.
 * @param {Link} link @param {Facts} old @param {{ releases?: Facts, pair?: Expected }} expected
 * @returns {{ ok: boolean, line: string }}
 */
export function checkSlice3(link, old, expected) {
  const neu = parseAddress(link.new).settings
  const oldSet = parseAddress(link.old).settings
  const asked = (oldSet.on ?? '').split('~').filter(Boolean)
  const listed = new Set((old.candidates ?? []).map((/** @type {{ id: string }} */ c) => c.id))
  if (neu.view === 'releases') {
    const r = expected.releases ?? {}
    const want = /** @type {string[]} */ (r.runs ?? [])
    const problems = []
    if (asked.join('~') !== want.join('~')) problems.push(`old address ticks ${asked.map(short).join(', ') || 'nothing'}; expected ${want.map(short).join(', ')}`)
    if (oldSet.vs !== undefined) problems.push(`old address has vs=${oldSet.vs}`)
    if ((old.shown ?? []).join('~') !== want.join('~')) problems.push(`old page draws ${(old.shown ?? []).map(short).join(', ')}`)
    const text = `releases at ×${r.count} (${r.shortcut}): ${want.length} runs, ${(r.versions ?? []).join(', ')}; the task's releases with no such run: ${(r.missing ?? []).join(', ') || 'none'}`
    return { ok: problems.length === 0, line: problems.length ? `MISMATCH ${text}: ${problems.join('; ')}` : `${text}; the old address ticks exactly these, newest first` }
  }
  if (neu.view === 'runs' && neu.on === undefined) {
    const want = [expected.pair?.rngd, expected.pair?.rtx].filter((x) => typeof x === 'string')
    const ok = asked.join('~') === want.join('~') && oldSet.vs === expected.pair?.rtx
    return { ok, line: `${ok ? '' : 'MISMATCH '}"Pick runs…" with no on (D41): the default pair ${want.map(short).join(' vs ')}, reference ${short(expected.pair?.rtx ?? '—')}` }
  }
  const applied = asked.filter((id) => listed.has(id))
  const ignored = asked.filter((id) => !listed.has(id))
  return {
    ok: applied.length > 0,
    line: `${applied.length ? '' : 'MISMATCH no tick applies: '}"Pick runs…": ${applied.length} of ${asked.length} ticks are runs the old page lists${ignored.length ? `; not in its list, dropped silently: ${ignored.join(', ')}` : ''}`,
  }
}

/**
 * Where the old Releases page's figures can stand for Across releases' change figures (Codex 5): only on TPS per kW,
 * and only where both pages use the same runs and both readers give a value. "From the previous release": the newest
 * and the previous release drawn fill the newest's cell and its predecessor on the Releases row. "Since the first":
 * the first and the newest drawn are the row's first and last. Explorer's values are read at TPS / User (Codex 6).
 * @param {Facts} want the view's runs (expectedReleases) @param {Facts | null | undefined} atSlo @param {Facts} rel
 * @returns {{ step: string, total: string }}
 */
export function releasesComparable(want, atSlo, rel) {
  if (atSlo?.y !== 'tps_kw') return { step: `no: Y is ${atSlo?.y}, Releases reads TPS per kW`, total: `no: Y is ${atSlo?.y}` }
  const runs = /** @type {string[]} */ (want.runs ?? [])
  const value = (/** @type {string | undefined} */ id) => atSlo.values.find((/** @type {any} */ v) => v.run === id)?.value ?? null
  const cell = (/** @type {string} */ ver) => rel.raw.cells.find((/** @type {any} */ c) => c.version === ver)
  const verOf = (/** @type {string} */ id) => /_([^_]+)--baseline--/.exec(id)?.[1] ?? ''
  const why = (/** @type {string[]} */ reasons) => (reasons.length ? `no: ${reasons.join('; ')}` : 'yes')
  const [newest, previous] = runs
  const oldest = runs[runs.length - 1]
  if (!newest) return { step: 'no: no run drawn', total: 'no: no run drawn' }
  const n = cell(verOf(newest))
  /** @type {string[]} */
  const step = []
  if (!previous) step.push('one release drawn')
  else {
    const p = cell(verOf(previous))
    if (!n || n.run !== newest) step.push(`Releases fills ${verOf(newest)} from ${n ? n.run : 'nothing'}`)
    if (!p || p.run !== previous) step.push(`Releases fills ${verOf(previous)} from ${p ? p.run : 'nothing (left out)'}`)
    if (n && n.previous !== verOf(previous)) step.push(`Releases' previous of ${verOf(newest)} is ${n.previous}`)
    if (value(newest) === null || value(previous) === null) step.push(`Explorer's reader has no value for ${[newest, previous].filter((id) => value(id) === null).map(verOf).join(' and ')}`)
  }
  /** @type {string[]} */
  const total = []
  if (runs.length < 2) total.push('one release drawn')
  else {
    const o = cell(verOf(oldest))
    if (rel.raw.first !== verOf(oldest) || !o || o.run !== oldest) total.push(`Releases' first is ${rel.raw.first} (${o ? o.run : '—'}), the first drawn ${verOf(oldest)}`)
    if (rel.raw.last !== verOf(newest) || !n || n.run !== newest) total.push(`Releases' last is ${rel.raw.last}`)
    if (value(newest) === null || value(oldest) === null) total.push(`Explorer's reader has no value for ${[newest, oldest].filter((id) => value(id) === null).map(verOf).join(' and ')}`)
  }
  return { step: why(step), total: why(total) }
}

/**
 * The reader's own checks on a slice 3 link's facts, so a wrong reading fails rather than prints (each went red on a
 * planted fault, slice 3 task 1 report):
 * - the lead equals the RNGD run of the old arrow, where the old page drew one;
 * - the reading at TPS / User was taken with x=tps_user, on the same runs in the same order (Codex 6);
 * - the Releases row computed by the page's own loop, written as the page writes it, equals the row shown: every
 *   cell, step and total, and no shown value missing from the computed row; no row where one release has a value (Codex 5).
 * @param {Facts} f @param {Facts | undefined} rel @returns {string[]} the problems
 */
export function selfCheck(f, rel) {
  const problems = []
  if (f.multipleRuns && f.multipleRuns[0] !== f.lead) problems.push(`lead ${f.lead} is not the arrow's RNGD run ${f.multipleRuns[0]}`)
  if (f.atSloTpsUser) {
    const a = f.atSloTpsUser
    if (a.x !== 'tps_user') problems.push(`the TPS / User reading has x ${a.x}`)
    if (a.values.map((/** @type {any} */ v) => v.run).join('~') !== (f.shown ?? []).join('~')) problems.push('the TPS / User reading draws other runs')
  }
  if (rel) {
    const shortVer = (/** @type {string} */ v) => v.replace(/^\d{4}\./, '')
    const cells = rel.shown ? rel.shown.cells : []
    // The page shows no row for a model measured on one release only (releases.js:72).
    if (rel.shown) rel.raw.cells.forEach((/** @type {any} */ c, /** @type {number} */ i) => {
      const shown = cells.find((/** @type {any} */ x) => x.version === shortVer(c.version))
      if (!shown) problems.push(`Releases: no column ${c.version} shown`)
      else {
        if (shown.text !== rel.raw.texts.cells[i]) problems.push(`Releases ${c.version}: shown ${shown.text}, computed ${rel.raw.texts.cells[i]}`)
        if (shown.step !== rel.raw.texts.steps[i]) problems.push(`Releases ${c.version} step: shown "${shown.step}", computed "${rel.raw.texts.steps[i]}"`)
      }
    })
    for (const x of cells) if (x.text !== '—' && !rel.raw.cells.some((/** @type {any} */ c) => shortVer(c.version) === x.version)) problems.push(`Releases ${x.version}: shown ${x.text}, not computed`)
    if (rel.shown && rel.shown.total !== rel.raw.texts.total) problems.push(`Releases total: shown ${rel.shown.total}, computed ${rel.raw.texts.total}`)
    if (!rel.shown && rel.raw.cells.length > 1) problems.push('Releases: a row was computed but none is shown')
  }
  return problems
}

/**
 * The links of tests/links/drawer.txt: a name, the old Run details address (#run?id=…&scen=…&b=…), the new Explorer
 * address with `drawer` and `b`. @returns {Link[]}
 */
export function readDrawerLinks(file = DRAWER_LINKS) {
  return readLinks(file, { slice: 'all' })
}

/** A drawer link's own check: both addresses name one run, shape and batch, and the run is on the site. @param {Link} link @param {Facts} run */
export function checkDrawer(link, run) {
  const old = parseAddress(link.old).settings
  const neu = parseAddress(link.new).settings
  const problems = []
  if (!run.found) problems.push(`no run ${old.id} on the old site`)
  if (neu.drawer !== old.id) problems.push(`new drawer=${neu.drawer}, old id=${old.id}`)
  if ((neu.b ?? null) !== (old.b ?? null)) problems.push(`new b=${neu.b}, old b=${old.b}`)
  if (run.found && (neu.scen ?? run.scen) !== run.scen) problems.push(`new scen=${neu.scen}, old shape ${run.scen}`)
  return { ok: problems.length === 0, line: problems.length ? `MISMATCH ${problems.join('; ')}` : 'one run, shape and batch in both addresses' }
}

// ---- slice 4 ----------------------------------------------------------------------------------------------------

/** Slice 4's facts for the address the page is on (explorer-old.page.js `facts4`), read after `readOld`. @returns {Promise<Facts>} */
export async function readOld4(/** @type {import('playwright-core').Page} */ page) {
  return page.evaluate(() => /** @type {any} */ (window).__explorerOld.facts4())
}

/**
 * The reader's own checks on a slice 4 link's facts, so a wrong reading fails rather than prints (each went red on a
 * planted fault, slice 4 task 1 report): what was worked out again from the old page's globals or its copied lines
 * must equal what the page shows.
 * - Rack bars: with the rack chart shown, each bar's figure and "N srv × M", written by the old fmt, equal the bars
 *   drawn, in order; the rack line's figure equals the old line's; with no bar, the page says so.
 * - Text-only runs: each one drawn has its points on the chart (none left unmatched), each legend entry equals its name,
 *   and the sentences are in the caption.
 * - Image tokens: each run's figure is in its label in the old run list, and a run with none has no figure there.
 * - Formula: the panel shows the old parser's message or "✓ valid", one code per parameter, and one field per parameter
 *   and hardware × count, keyed p.<name>.<hardware>.<count>.
 * - File names: the curve's (and with the rack chart the combined and rack files') name worked out again equals EXPORTS'.
 * @param {Facts} f the facts of `readOld` @param {Facts} s4 the facts of `readOld4` @returns {string[]} the problems
 */
export function selfCheck4(f, s4) {
  const problems = []
  const rack = s4.rack
  if (rack.shown) {
    const page = rack.page
    if (!page) problems.push('rack chart: no rack column on the page')
    else {
      const withBar = rack.bars.filter((/** @type {any} */ b) => !b.none)
      if (!withBar.length && !page.status) problems.push('rack chart: no bar and no status line')
      if (rack.texts.map((/** @type {any} */ t) => t.value).join(' | ') !== page.values.join(' | ')) problems.push(`rack bars: worked out ${rack.texts.map((/** @type {any} */ t) => t.value).join(' | ')}, drawn ${page.values.join(' | ')}`)
      if (rack.texts.map((/** @type {any} */ t) => t.servers).join(' | ') !== page.servers.join(' | ')) problems.push(`rack servers: worked out ${rack.texts.map((/** @type {any} */ t) => t.servers).join(' | ')}, drawn ${page.servers.join(' | ')}`)
      if ((rack.multiple?.text ?? null) !== (page.lineValue ?? null)) problems.push(`rack line: worked out ${rack.multiple?.text ?? 'none'}, shown ${page.lineValue ?? 'none'}`)
    }
  }
  if (s4.textOnlyUnmatched) problems.push(`${s4.textOnlyUnmatched} text-only curve(s) on the chart match no text-only run worked out`)
  for (const t of s4.textOnly) if (t.shape && !t.points.length && f.curves.some((/** @type {any} */ c) => c.run === t.of)) {
    // A text-only run with a shape is drawn wherever its run has a curve on this Y.
    problems.push(`text-only run of ${short(t.of)} (${t.shape}) has no curve on the chart`)
  }
  if (s4.legendTextOnly.join(' | ') !== s4.legendExpected.join(' | ')) problems.push(`text-only legend: shown ${s4.legendTextOnly.join(' | ') || 'none'}, worked out ${s4.legendExpected.join(' | ') || 'none'}`)
  // The sentences as the caption shows them: from "Dotted:" (or "No text-only run…") to the next part of the caption
  // (the formula, the missing multiple, the rack chart's server power or its "≥" line, explorer.js:303-304, 380).
  const cap = s4.captionShort ?? ''
  const at = cap.search(/Dotted: |No text-only run of these servers/)
  const shownNote = at < 0 ? '' : /** @type {string} */ (cap.slice(at).split(/ (?=y = |No RNGD vs |8-card server power: |≥ = lower bound\.)/)[0])
  if (shownNote !== s4.textOnlyNote.trim()) problems.push(`text-only sentences: shown "${shownNote}", worked out "${s4.textOnlyNote.trim()}"`)
  for (const t of s4.imageTokens) {
    if (t.label !== t.shown) problems.push(`run list: ${short(t.run)} shown "${t.shown}", worked out "${t.label}"`)
  }
  if (s4.formula) {
    const fm = s4.formula
    const want = fm.compiled.error ?? '✓ valid'
    if (fm.validity !== want) problems.push(`formula: shown "${fm.validity}", the old parser says "${want}"`)
    if (fm.params.join(',') !== fm.compiled.params.join(',')) problems.push(`formula parameters: shown ${fm.params.join(',')}, parsed ${fm.compiled.params.join(',')}`)
    for (const row of fm.rows) {
      const keys = row.fields.map((/** @type {any} */ x) => x.key)
      const m = /^(.*) ×(\d+)$/.exec(row.label)
      if (keys.length !== fm.params.length || !keys.every((/** @type {string} */ k, /** @type {number} */ i) => k.startsWith(`p.${fm.params[i]}.`) && k.endsWith(`.${m?.[2]}`))) problems.push(`formula row ${row.label}: fields ${keys.join(', ')}`)
    }
  }
  const ex = s4.exports
  if (ex.main?.file !== s4.fileExpected.main) problems.push(`file name: EXPORTS ${ex.main?.file}, worked out ${s4.fileExpected.main}`)
  if (rack.shown && ex.both?.file !== s4.fileExpected.both) problems.push(`combined file name: EXPORTS ${ex.both?.file}, worked out ${s4.fileExpected.both}`)
  if (rack.shown && ex.rack?.file !== s4.fileExpected.rack) problems.push(`rack file name: EXPORTS ${ex.rack?.file}, worked out ${s4.fileExpected.rack}`)
  return problems
}

/** Slice 4's facts as lines. @param {Facts} s */
export function facts4Lines(s) {
  const out = []
  const a = s.asked
  out.push(`asked: ${Object.entries(a).filter(([, v]) => v !== null).map(([k, v]) => `${k}=${v}`).join(' ') || 'none of this slice\'s keys'}`)
  const c = s.controls
  out.push(`old controls: Y scale ${c.yscale} · Scale ${c.scale ?? '— (not shown)'} · Rack capacity ${c.rackview} · rack power ${c.rack ?? '— (not shown)'} · Text-only run ${c.overlay ?? '— (not shown)'}`)
  if (c.overlayOptions) out.push(`  Text-only run offers ${c.overlayOptions.map((/** @type {any} */ o) => `${o.value} "${o.label}"`).join(', ')}`)
  if (s.axes) out.push(`axes: x ticks ${s.axes.xTicks.join(' ')} · y ticks ${s.axes.yTicks.join(' ')} · titles ${s.axes.titles.join(' / ')} · log grid lines ${s.axes.logGrid} · SLO guide ${s.axes.sloGuide ? `yes, "${s.axes.sloLabel}"` : 'no'} · rings at the SLO ${s.axes.rings}`)
  const r = s.rack
  out.push(`rack chart ${r.shown ? 'shown' : 'not shown'} · SLO ${r.slo} · rack ${r.rackKw} kW`)
  for (const b of r.bars) out.push(`  bar ${short(b.run)}: ${b.none ? 'none (no server power or no result)' : `users ${b.users}${b.ge ? ' (≥, a bound)' : ''} = ${b.servers} servers × ${b.perServer} per server (server ${b.kw} kW)`}`)
  out.push(`  old rack line: ${r.multiple ? `${r.multiple.text} (unrounded ${r.multiple.value}, ${short(r.multiple.of)} ÷ ${short(r.multiple.over)}${r.multiple.overBound ? ', the GPU figure a bound' : ''})` : '— (none)'}`)
  if (r.shown && r.page) out.push(`  on the page: "${r.page.heading}" · line ${r.page.line ? `"${r.page.line}"` : '—'} · bars ${r.page.values.map((/** @type {string} */ v, /** @type {number} */ i) => `${r.page.names[i]} ${v} (${r.page.servers[i]})`).join('; ') || '—'}${r.page.status ? ` · "${r.page.status}"` : ''}`)
  out.push(`image tokens: ${s.imageTokens.filter((/** @type {any} */ t) => t.value !== null || /image-text/.test(t.run)).map((/** @type {any} */ t) => `${short(t.run)} ${t.value ?? 'none'}`).join('; ') || '— (not Image + text)'}`)
  for (const t of s.textOnly) {
    out.push(`text-only of ${short(t.of)}: Text run ${short(t.textRun)} · shape ${t.shape ?? '—'} for ${t.target} · ${t.exact ? 'exact' : 'not exact (nearest)'} · image tokens ${t.imageTokens ?? 'none'} · "${t.name}" · ${t.points.length} points`)
    for (const p of t.points) out.push(`  (${short(p[0])}, ${p[1]}, ${p[2]}, ${p[3]})`)
  }
  if (s.textOnlyNote) out.push(`text-only sentences:${s.textOnlyNote}`)
  if (s.formula) {
    const fm = s.formula
    out.push(`formula panel: name "${fm.name}" · y = ${fm.formula} · "${fm.validity}" · parameters ${fm.params.join(', ') || 'none'}`)
    for (const row of fm.rows) out.push(`  ${row.label}: ${row.fields.map((/** @type {any} */ x) => `${x.key}=${x.value === '' ? '(empty)' : x.value}`).join(' ')}`)
    if (fm.caption) out.push(`  "${fm.caption}"`)
  }
  out.push(`Batches metric ${s.batchesMetric.key} · tile "${s.batchesMetric.tile}" · heading "${s.batchesMetric.heading}" · tiles ${s.batchesTiles.map((/** @type {any} */ t) => `${t.key} "${t.label}"${t.sub ? ` (${t.sub})` : ''}`).join(', ')}`)
  for (const [k, e] of Object.entries(s.exports)) {
    if (!e) continue
    out.push(`old file ${k}: "${e.file}" · title "${e.title}" · subtitle "${e.subtitle}" · ${e.w}×${e.h}`)
    if (e.legend.length) out.push(`  legend: ${e.legend.map((/** @type {any} */ l) => `${l.name} · ${l.ver}`).join('; ')}`)
  }
  return out
}

// ---- printing ---------------------------------------------------------------------------------------------------

const list =(/** @type {unknown[] | null | undefined} */ xs) => (xs ? xs.join(', ') : '—')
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
  // Slice 3's facts.
  out.push(`drawn in order: ${(f.shown ?? []).map(short).join(' · ') || '—'}`)
  out.push(`multiple read from (lead): ${f.lead ? short(f.lead) : '— (no RNGD run drawn)'} · against: ${f.against ? short(f.against) : `— (vs ${f.vsAsked === null ? 'not set' : `${short(f.vsAsked)}, not a drawn GPU run`})`}`)
  out.push(...atSloLines('at the SLO', f.atSlo))
  if (f.atSloTpsUser) out.push(...atSloLines('at the SLO with x=tps_user (Codex 6)', f.atSloTpsUser))
  return out
}

/** @param {string} title @param {Facts | null | undefined} a */
function atSloLines(title, a) {
  if (!a) return [`${title}: —`]
  return [
    `${title} ${a.slo} (x ${a.x}, y ${a.y}), yAtX on the plotted points:`,
    ...a.values.map((/** @type {any} */ v) => `  ${short(v.run)}: ${v.curve ? `${v.value === null ? 'null (not measured at the SLO)' : v.value} (${v.points} points)` : 'no curve on this Y'}`),
  ]
}

/** The old Releases page's row as lines. @param {Facts} r */
export function releaseLines(r) {
  const out = [`old Releases page (${Object.entries(r.settings).filter(([, v]) => v !== null).map(([k, v]) => `${k} ${v}`).join(', ')}):`]
  if (!r.shown) out.push('  no row for this model and count (measured on one release only, or none)')
  else out.push(`  shown: ${r.shown.cells.map((/** @type {any} */ c) => `${c.version} ${c.text}${c.step ? ` (${c.step})` : ''}`).join(' · ')} · total ${r.shown.total} (${r.shown.span})`)
  for (const c of r.raw.cells) out.push(`  ${c.version}: ${c.value}${c.bound ? ' (a bound)' : ''} from ${short(c.run)}${c.step === null ? '' : `; step over ${c.previous} ${c.step}`}`)
  for (const d of r.raw.dropped) out.push(`  ${d.version}: left out (${d.value === null ? 'no value' : `value ${JSON.stringify(d.value)}`}) ${short(d.run)}`)
  out.push(`  total ${r.raw.first} → ${r.raw.last}: ${r.raw.total ?? '—'}`)
  return out
}

/** The old Run details page's facts as lines. @param {Facts} r */
export function runLines(r) {
  if (!r.found) return [`old Run details: ${r.status ?? 'no such run'}`]
  return [
    `old Run details: ${r.title} · ${r.line}`,
    `  shape ${r.scen} · asked b${r.asked ?? '—'} · batches ${r.batches.map((/** @type {any} */ b) => `b${b.conc}${b.ok ? '' : ' (failed)'}${b.command ? '' : ' (no command)'}`).join(', ')}`,
    `  server ${r.serverCopy ?? r.serverMissing} · flags ${r.flags.join(' ') || '—'}`,
    `  command shown: ${r.picked === null ? '— (none recorded)' : `b${r.picked}: ${r.pickedCommand}`}`,
    `  command stored for the exact batch asked: ${r.exact === null ? '— (no batch asked)' : `${r.exact.key}: ${r.exact.command ?? 'none (Codex 7: the page shows another batch\'s)'}`}`,
    ...(r.notes.length ? [`  notes: ${r.notes.join(' / ')}`] : []),
    `  environment: ${r.environment.length ? r.environment.map((/** @type {any} */ e) => `${e.key}=${e.value.replace(/\s+/g, ' ')}`).join('; ') : r.environmentMissing}`,
  ]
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
  const sliceArg = option('--slice')
  const slice = sliceArg === '2' ? 2 : sliceArg === '3' ? 3 : sliceArg === '4' ? 4 : 'all'
  const filter = args[0]
  const match = (/** @type {Link} */ l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter)
  const links = readLinks(LINKS, { slice }).filter(match)
  const drawerLinks = slice === 2 || slice === 4 ? [] : readDrawerLinks().filter(match)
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
  let checked3 = 0
  let checked4 = 0
  for (const [i, link] of links.entries()) {
    console.log(`\n== ${i + 1}. [slice ${link.slice}] ${link.name}\nold ${link.old}\nnew ${link.new}`)
    errors.length = 0
    const facts = await readOld(page, base, link.old)
    // Slice 4's facts are read beside the earlier ones, on the same address, so those stay as they were.
    if (link.slice === 4 && facts.models) facts.slice4 = await readOld4(page)
    if (shots) await page.screenshot({ path: join(resolve(shots), `${String(i + 1).padStart(2, '0')}.png`), fullPage: true })
    if ((link.slice === 3 || link.slice === 4) && facts.models && facts.x !== 'tps_user') facts.atSloTpsUser = await readAtSloTpsUser(page, base, link.old)
    for (const line of factLines(facts)) console.log(line)
    if (facts.slice4) for (const line of facts4Lines(facts.slice4)) console.log(line)
    const expected = await expectedPair(page, base, link.new, { imageText: link.slice === 4 })
    if (link.slice === 2) {
      const pair = checkPair(link, facts, expected, index)
      if (pair.checked) checked++
      console.log(`expected pair (index + designer's answers): ${pair.line}`)
      if (expected.scores) console.log(`  Best per side scores: ${Object.entries(expected.scores).map(([id, v]) => `${short(id)} ${v}`).join('; ')}`)
      if (errors.length) console.log(`page errors: ${errors.join(' / ')}`)
      if (!pair.ok || errors.length) failed++
      all.push({ link, old: facts, expected, pair })
      continue
    }
    if (link.slice === 4) {
      // Slice 4: the view's runs checked as slices 2 and 3 check theirs, Image + text by the same rules (D66); then
      // the reader's own checks of slice 3 and slice 4.
      const view4 = parseAddress(link.new).settings.view
      const set4 = parseAddress(link.new).settings
      /** @type {{ releases?: Facts, pair?: Expected }} */
      const want4 = { pair: expected }
      if (view4 === 'releases') want4.releases = await expectedReleases(page, base, link.new, { imageText: true })
      const own = (view4 ?? 'vs') === 'vs' && set4.on === undefined ? checkPair(link, facts, expected, index) : checkSlice3(link, facts, want4)
      // A slice 4 link that opens the default view always has a pair to check (Text or Image + text).
      if ('checked' in own && !own.checked) Object.assign(own, { ok: false, line: `MISMATCH no pair checked: ${own.line}` })
      checked4++
      console.log(`slice 4 check (index + designer's answers): ${own.line}`)
      const self = [...selfCheck(facts, undefined), ...(facts.slice4 ? selfCheck4(facts, facts.slice4) : ['no slice 4 facts (not the generation Explorer)'])]
      console.log(`reader's own checks: ${self.length ? `FAIL ${self.join('; ')}` : 'pass'}`)
      if (errors.length) console.log(`page errors: ${errors.join(' / ')}`)
      if (!own.ok || self.length || errors.length) failed++
      all.push({ link, old: facts, expected, releasesExpected: want4.releases, check: own })
      continue
    }
    // Slice 3: the view's own runs, checked against the index and the designer's answers; the old Releases row.
    const view = parseAddress(link.new).settings.view
    /** @type {{ releases?: Facts, pair?: Expected }} */
    const want = { pair: expected }
    /** @type {Facts | undefined} */
    let releases
    if (view === 'releases') {
      want.releases = await expectedReleases(page, base, link.new)
      if (want.releases.count !== null && facts.shape) {
        const kwRngd = parseAddress(link.old).settings.kw_rngd
        releases = await readReleases(page, base, { model: facts.model, n: want.releases.count, scen: facts.shape, slo: facts.atSlo?.slo ?? 20, ...(kwRngd ? { kwRngd } : {}) })
        for (const line of releaseLines(releases)) console.log(line)
        const comparable = releasesComparable(want.releases, facts.atSloTpsUser ?? facts.atSlo, releases)
        console.log(`  comparable with Across releases (Codex 5): from the previous release ${comparable.step}; since the first ${comparable.total}`)
        releases.comparable = comparable
      }
    }
    // A slice 3 link whose new page is the default view ("vs RTX PRO 6000") is checked as slice 2's are.
    const neuSet = parseAddress(link.new).settings
    const own = (view ?? 'vs') === 'vs' && neuSet.on === undefined ? checkPair(link, facts, expected, index) : checkSlice3(link, facts, want)
    checked3++
    console.log(`slice 3 check (index + designer's answers): ${own.line}`)
    const self = selfCheck(facts, releases)
    console.log(`reader's own checks: ${self.length ? `FAIL ${self.join('; ')}` : 'pass'}`)
    if (errors.length) console.log(`page errors: ${errors.join(' / ')}`)
    if (!own.ok || self.length || errors.length) failed++
    all.push({ link, old: facts, expected, releasesExpected: want.releases, releases, check: own })
  }
  /** @type {unknown[]} */
  const drawers = []
  for (const [i, link] of drawerLinks.entries()) {
    console.log(`\n== drawer ${i + 1}. ${link.name}\nold ${link.old}\nnew ${link.new}`)
    errors.length = 0
    const facts = await readRunOld(page, base, link.old)
    for (const line of runLines(facts)) console.log(line)
    const own = checkDrawer(link, facts)
    console.log(`drawer link check: ${own.line}`)
    if (errors.length) console.log(`page errors: ${errors.join(' / ')}`)
    if (!own.ok || errors.length) failed++
    drawers.push({ link, old: facts, check: own })
  }
  // With --slice 2 the JSON keeps slice 2's form (an array), which scripts/explorer-samples.mjs reads.
  if (jsonOut) writeFileSync(resolve(jsonOut), JSON.stringify(slice === 2 ? all : { explorer: all, drawer: drawers }, null, 1))
  console.log(
    `\n${links.length} Explorer links read (${links.filter((l) => l.slice === 2).length} of slice 2, ${links.filter((l) => l.slice === 3).length} of slice 3, ${links.filter((l) => l.slice === 4).length} of slice 4)` +
      `; ${checked} pairs, ${checked3} slice 3 views and ${checked4} slice 4 views checked against the index and the designer's answers; ${drawerLinks.length} drawer links read; ${failed} failed`,
  )
  return failed ? 1 : 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run(main)
