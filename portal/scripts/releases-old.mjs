/// <reference lib="dom" />
// The old Releases page's facts for every link of tests/links/releases.txt (slice 6 plan, task 1; D147, D148). Later
// tasks' parity and Node comparisons read them through the exports below and the saved facts.
//
// Two reference sets (scripts/site-sets.mjs): `main`, the reference data every suite reads (.local/site-old), and
// `six`, tests/results-six alone (.local/site-six-old), which only this suite reads. Each link names its set. Each set
// is read in a process of its own (plan review Codex #5): its server on the old site's fixed port and its browser are
// started and closed there, so the second pass never meets the first pass's port or cleanup, and its exit code is
// passed on. The folder served must hold its own set's data, and the six set's sentinel run (Codex #6).
//
// For one render the in-page reader (scripts/releases-old.page.js) reads what the page shows and what it worked out:
// every control's value and options; the runs it loaded and each run's value at the shape; the rows before and after
// Show, each release's run, unrounded value and bound, **each step with the release it is taken against** (Codex #2),
// its band class (D134) and the old tint beside it, Total with its first and last; the heads (short name, month,
// flags added, colours); every cell's texts and colours; the counts per release (D137); the tiles, the pick and the
// per-batch chart's series, runs, batches, values and multiples; the title, caption, how-line and key; the "more"
// step; the empty lines, or the failure line. Every worked-out fact is checked against what the page captured or
// shows; a failed check fails the run (exit 1). So does a link list that is not the fixed one, a link on the wrong
// set's site, and, on a run of every link, a case of the plan's gate that no link shows.
//
// A link's name may carry a tag (plan review Codex #12, which separates the three kinds of old link):
//   {old-fails}  the old page is expected to fail at this address (metric=constructor throws); the failure is read
//   {fallback}   the old address is the page's fallback, beside the new page at the asked address. Its evidence: the
//                link of the same set whose new address is the same and has no tag is read too, and the old page
//                there shows the same rows, order and figures as at the fallback (or fails, if that link is
//                {old-fails}). Word differences between the two (dev=04's caption) are printed, not failed.
//   {arrows}     a new address in the arrows view (view=arrows), beside the old page at the same address without
//                `view` and ranked by Total, as the arrows always are (portal-orch's call on plan review Codex #8): the
//                old address drops `view` and `sort`. The old page has no arrows; the rows, order and figures are read.
//
//   node scripts/releases-old.mjs                    every link of both sets, each set in its own process
//   node scripts/releases-old.mjs --set six          one set, in this process
//   node scripts/releases-old.mjs abs                only links whose name or addresses contain "abs" (both sets)
//   node scripts/releases-old.mjs --names 'a;b'      only the links named exactly a and b (names hold commas, so ";")
//   node scripts/releases-old.mjs --shots dir        also a full-page picture of each old address at 1440 px
//
// A run of every link saves each set's facts as .local/parity/releases-old.<set>.json for later tasks. The server and
// the browser are closed on every exit. The live portal plays no part.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { launch, PORTAL, run, serve } from './harness.mjs'
import { SETS, sentinelHolds, setOfIndex } from './site-sets.mjs'

export const PORT_OLD = 5183
export const RELEASES_LINKS = join(PORTAL, 'tests', 'links', 'releases.txt')
const PAGE_CODE = join(PORTAL, 'scripts', 'releases-old.page.js')
// The number of links of each set in tests/links/releases.txt: a link dropped or added by accident fails every reader.
export const RELEASES_LINK_COUNT = /** @type {const} */ ({ main: 85, six: 31 })
/** Where a run of every link saves each set's facts. @param {import('./site-sets.mjs').SetName} set */
export const savedFacts = (set) => join(PORTAL, '.local', 'parity', `releases-old.${set}.json`)

/** @typedef {import('./site-sets.mjs').SetName} SetName */
/** @typedef {{ set: SetName, name: string, old: string, new: string, fallback: boolean, oldFails: boolean, arrows: boolean }} ReleasesLink */
/** @typedef {Record<string, any>} Facts */

/** The links of tests/links/releases.txt ("set | name | old address | new address"; "//" starts a comment). @returns {ReleasesLink[]} */
export function readReleasesLinks(file = RELEASES_LINKS) {
  const links = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('//')).map((line) => {
    const parts = line.split(' | ')
    if (parts.length !== 4) throw new Error(`${file}: not "set | name | old | new": ${line}`)
    const [set, name, old, now] = /** @type {[string, string, string, string]} */ (parts.map((p) => p.trim()))
    if (set !== 'main' && set !== 'six') throw new Error(`${file}: the set is "main" or "six", not "${set}": ${line}`)
    if (!old.startsWith('#releases') || !now.startsWith('#releases')) throw new Error(`${file}: not a #releases address: ${line}`)
    const fallback = name.includes('{fallback}')
    const oldFails = name.includes('{old-fails}')
    const arrows = name.includes('{arrows}')
    if (+fallback + +oldFails + +arrows > 1) throw new Error(`${file}: a link has one tag at most: ${line}`)
    if ((fallback || arrows) === (old === now)) throw new Error(`${file}: a {fallback} or {arrows} link, and only those, has two different addresses: ${line}`)
    if (arrows !== /[?&]view=arrows(&|$)/.test(now)) throw new Error(`${file}: an {arrows} link, and only one, asks the new page for view=arrows: ${line}`)
    if (arrows) {
      const q = new URLSearchParams(now.split('?')[1] ?? '')
      q.delete('view')
      q.delete('sort')
      const want = q.toString() ? `#releases?${q}` : '#releases'
      if (old !== want) throw new Error(`${file}: an {arrows} link's old address is its new one without view and sort (${want}): ${line}`)
    }
    return { set: /** @type {SetName} */ (set), name, old, new: now, fallback, oldFails, arrows }
  })
  const names = links.map((l) => l.name)
  const twice = names.filter((n, i) => names.indexOf(n) !== i)
  if (twice.length) throw new Error(`${file}: a name used twice: ${twice.join(', ')}`)
  for (const l of links.filter((x) => x.fallback)) {
    if (!links.some((x) => x.set === l.set && !x.fallback && x.new === l.new)) throw new Error(`${file}: the {fallback} link "${l.name}" has no link at its asked address (${l.new}) to stand for it`)
  }
  return links
}

/** The folder of a set's old site, checked to hold that set's data (and the six set's sentinel). @param {SetName} set */
export function oldSite(set) {
  const folder = join(PORTAL, SETS[set].old)
  const index = join(folder, 'data', 'index.json')
  if (!existsSync(index)) throw new Error(`no ${set} reference site at ${folder}; run \`npm run ${set === 'six' ? 'site:six-old' : 'site:old'}\``)
  const runs = JSON.parse(readFileSync(index, 'utf8')).runs ?? []
  const found = setOfIndex(runs)
  if (found !== set) throw new Error(`${folder} holds the ${found} set's data, not the ${set} set's`)
  if (set === 'six' && !sentinelHolds(runs)) throw new Error(`${folder} lacks the six set's sentinel (s6-six at ×8 on six releases)`)
  return folder
}

/** A page with the in-page reader loaded before the old viewer's scripts. @param {import('playwright-core').Browser} browser */
export async function releasesOldPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await page.addInitScript({ path: PAGE_CODE })
  return page
}

/** Opens an address in a fresh document (nothing carried over) and waits for the page to be drawn. */
export async function openReleasesOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(() => {
    const app = document.getElementById('app')
    if (!app) return false
    if (app.querySelector('.with-side .side-main > section.panel, .with-side .side-main > .status')) return true
    const status = app.querySelector(':scope > .status')
    return !!status && !/Loading/.test(status.textContent ?? '')
  }, null, { timeout: 15000 })
}

/** The old page's facts for an address. @returns {Promise<Facts>} */
export async function readReleasesOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await openReleasesOld(page, base, hash)
  return page.evaluate(() => /** @type {any} */ (window).__releasesOld.facts())
}

// ---- the plan's gate for this reader: each case shown by some link, each named -----------------------------------
/** @param {Facts} f @returns {any[]} */ const steps = (f) => (f.ranked ?? []).flatMap((/** @type {any} */ r) => r.steps.map((/** @type {any} */ s) => ({ ...s, row: r })))
/** @param {Facts} f */ const point = (f) => !!f.settings?.point
/** @param {Facts} f */ const grid = (f) => !point(f) && !!f.rows?.length
/** Rows with equal sort keys next to each other in the order before Show. @param {Facts} f @returns {any[][]} */
const tiedPairs = (f) => (f.ranked ?? []).map((/** @type {any} */ r, /** @type {number} */ i, /** @type {any[]} */ a) => [a[i - 1], r]).slice(1).filter((/** @type {any[]} */ [a, b]) => a.total.value === b.total.value)
/** A per-batch row whose picked chart reads a batch's first record where the ranking reads its last (Codex #7). @param {Facts} f */
const readTwice = (f) => {
  if (!f.perBatch) return 0
  const row = (f.ranked ?? []).find((/** @type {any} */ r) => r.key === f.perBatch.pick)
  if (!row) return 0
  return f.perBatch.groups.filter((/** @type {any} */ g) => {
    const b = (row.total.detail.batches ?? []).find((/** @type {any} */ x) => x.conc === g.conc)
    return b && g.values[0] !== null && b.older !== g.values[0]
  }).length
}

/** @type {{ set: SetName, name: string, holds: (f: Facts) => boolean }[]} */
export const CASES = [
  // The digest's §7, "Cases seen on the old page", on the main set.
  { set: 'main', name: 'the default: featured rows of more, a "Show all" step, four release columns', holds: (f) => f.settings?.asked && !Object.keys(f.settings.asked).length && f.settings.show === 'featured' && f.shownCount < f.total && /^Show all /.test(f.more?.text ?? '') && f.versions.length === 4 },
  { set: 'main', name: 'flags in the heads: +overlap first, +npu-sampling later', holds: (f) => grid(f) && f.heads[0]?.addedLabels.includes('+overlap') && f.heads.slice(1).some((/** @type {any} */ h) => h.addedLabels.includes('+npu-sampling')) },
  { set: 'main', name: 'the newest head in the title colour, the others muted', holds: (f) => grid(f) && f.heads.at(-1).colour === 'var(--title)' && f.heads.slice(0, -1).every((/** @type {any} */ h) => h.colour === 'var(--muted)') },
  { set: 'main', name: 'Sort by Latest release: ▼ on the newest head, none on Total', holds: (f) => grid(f) && f.settings.sort === 'latest' && f.heads.at(-1).mark === ' ▼' && f.totalHead === 'Total' },
  { set: 'main', name: 'Sort by Biggest change: a row below 1× first', holds: (f) => f.settings?.sort === 'abs' && f.ranked?.[0]?.total.value < 1 },
  { set: 'main', name: 'a release left out of a row before "previous" (its value is 0)', holds: (f) => (f.evaluated ?? []).some((/** @type {any} */ e) => e.value && e.value.v === 0 && (f.ranked ?? []).some((/** @type {any} */ r) => r.runModel === e.model && r.runN === e.n && !r.measured.includes(e.version) && r.measured[0] < e.version)) },
  { set: 'main', name: 'a step taken against a release that is not the column before (Codex #2)', holds: (f) => steps(f).some((s) => s.previous !== s.columnBefore) },
  { set: 'main', name: 'five release columns with a grey and a red step', holds: (f) => grid(f) && f.versions.length === 5 && steps(f).some((s) => s.tintSide === 'grey') && steps(f).some((s) => s.tintSide === 'red') },
  { set: 'main', name: 'steps of every band class: inside, up and down', holds: (f) => grid(f) && ['inside', 'up', 'down'].every((c) => steps(f).some((s) => s.class === c)) },
  { set: 'main', name: 'the old tint in red, in grey and none', holds: (f) => grid(f) && ['red', 'grey', 'none'].every((c) => steps(f).some((s) => s.tintSide === c)) },
  { set: 'main', name: 'cells marked "≥"', holds: (f) => grid(f) && f.rows.some((/** @type {any} */ r) => r.cells.some((/** @type {any} */ c) => c.ge)) },
  { set: 'main', name: 'a step between two "≥" values', holds: (f) => grid(f) && steps(f).some((s) => s.row.cells[s.version].ge && s.row.cells[s.previous].ge) },
  { set: 'main', name: 'Total from a first release that is not the oldest column', holds: (f) => grid(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.total.first !== f.versions[0]) },
  { set: 'main', name: 'a plain and a layout run at one count and release, the last in index order filling the cell', holds: (f) => (f.ranked ?? []).some((/** @type {any} */ r) => r.measured.some((/** @type {string} */ v) => {
    const same = (f.evaluated ?? []).filter((/** @type {any} */ e) => e.kept && e.model === r.runModel && e.n === r.runN && e.version === v)
    return same.length > 1 && same.some((/** @type {any} */ e) => e.layout) && r.cells[v].run === same.at(-1).run
  })) },
  { set: 'main', name: 'featured shown with every ranked row hidden, and a "more" button', holds: (f) => f.settings?.show === 'featured' && f.shownCount === 0 && f.total > 0 && !!f.more },
  { set: 'main', name: 'Show Top 10 with a "Show all" step', holds: (f) => f.settings?.show === 10 && f.more?.value === 'all' },
  { set: 'main', name: 'a per-batch metric: tiles and the picked model\'s chart', holds: (f) => point(f) && (f.perBatch?.tiles.length ?? 0) > 1 && (f.perBatch?.groups.length ?? 0) > 1 },
  { set: 'main', name: 'a lower-is-better per-batch multiple written "faster"', holds: (f) => (f.perBatch?.groups ?? []).some((/** @type {any} */ g) => /faster$/.test(g.multiple ?? '')) },
  { set: 'main', name: 'a pick not among the tiles, so the first tile', holds: (f) => !!f.settings?.asked?.pick && !!f.perBatch && f.perBatch.pick !== f.settings.asked.pick },
  { set: 'main', name: 'a per-batch chart with a multiple on one batch only', holds: (f) => (f.perBatch?.groups.length ?? 0) > 1 && f.perBatch.groups.filter((/** @type {any} */ g) => g.ratio !== null).length === 1 },
  { set: 'main', name: 'a per-batch chart of five series', holds: (f) => f.perBatch?.series.length === 5 },
  { set: 'main', name: 'dev=04: the rows at ×4, the select on "All device counts", the caption "RNGD ×04."', holds: (f) => f.settings?.asked?.dev === '04' && f.settings.devShown === 'all' && (f.ranked ?? []).length > 0 && f.ranked.every((/** @type {any} */ r) => r.n === 4) && /RNGD ×04\./.test(f.words?.caption ?? '') },
  { set: 'main', name: 'task=embedding showing Text', holds: (f) => f.settings?.asked?.task === 'embedding' && f.settings.task === 'text' },
  { set: 'main', name: 'a release dated before the one it follows', holds: (f) => grid(f) && f.heads.some((/** @type {any} */ h, /** @type {number} */ i) => i > 0 && h.date < f.heads[i - 1].date) },
  { set: 'main', name: 'the old page failing on an inherited metric name (Codex #12)', holds: (f) => /M\.f is not a function/.test(f.failure ?? '') },
  { set: 'main', name: 'an inherited sort name ordering by Total, the select on "Total" (Codex #12)', holds: (f) => f.settings?.asked?.sort === 'toString' && f.settings.sort === 'toString' && f.settings.sortShown === 'total' && !!f.ranked?.length },
  { set: 'main', name: '"No RNGD model was measured on two or more releases for this selection." with nothing ranked', holds: (f) => !!f.empty && f.total === 0 },
  { set: 'main', name: 'Image + text rows', holds: (f) => f.settings?.task === 'image-text' && !!f.ranked?.length },
  { set: 'main', name: 'Users per rack: a step of 1.00× between two bounds', holds: (f) => f.settings?.metric === 'rack' && steps(f).some((s) => s.text === '1.00×' && s.row.cells[s.version].ge && s.row.cells[s.previous].ge) },
  { set: 'main', name: 'the server power fold open on its own (kw_rngd not 3)', holds: (f) => (f.shown?.groups ?? []).some((/** @type {any} */ g) => g.controls.some((/** @type {any} */ c) => c.kind === 'server power' && c.open && c.changed.length)) },
  // The six set (D147; plan review Codex #4, #7, #9, #17).
  { set: 'six', name: 'six release columns, the sentinel row on all six', holds: (f) => grid(f) && f.versions.length === 6 && (f.ranked ?? []).some((/** @type {any} */ r) => r.measured.length === 6) },
  { set: 'six', name: 'a regression in the newest release', holds: (f) => grid(f) && steps(f).some((s) => s.version === f.versions.at(-1) && s.class === 'down') },
  { set: 'six', name: 'a step inside ±2% that is not exactly 1', holds: (f) => grid(f) && steps(f).some((s) => s.class === 'inside' && s.value !== 1) },
  { set: 'six', name: 'one model at ×4 and ×8: two rows (Codex #17)', holds: (f) => grid(f) && f.rows.some((/** @type {any} */ r, /** @type {number} */ i) => f.rows.some((/** @type {any} */ q, /** @type {number} */ j) => i !== j && q.model === r.model && q.n !== r.n)) },
  { set: 'six', name: 'one model at ×4 and ×8: two tiles', holds: (f) => (f.perBatch?.tiles ?? []).some((/** @type {any} */ t, /** @type {number} */ i, /** @type {any[]} */ a) => a.some((u, j) => i !== j && u.model === t.model)) },
  { set: 'six', name: 'a pick of model|n kept (encoded in the address)', holds: (f) => /\|/.test(f.settings?.asked?.pick ?? '') && f.perBatch?.pick === f.settings.asked.pick && /%7C/i.test(f.address) },
  { set: 'six', name: 'equal Totals ordered by name, not by index', holds: (f) => tiedPairs(f).some(([a, b]) => a.model !== b.model && a.model.localeCompare(b.model) < 0 && a.cells[a.measured[0]].run > b.cells[b.measured[0]].run) },
  { set: 'six', name: 'equal Totals at one model and two counts, kept in index order', holds: (f) => tiedPairs(f).some(([a, b]) => a.model === b.model && a.n < b.n) },
  { set: 'six', name: 'a 45-character model name', holds: (f) => (f.rows ?? []).some((/** @type {any} */ r) => r.model.length === 45) },
  { set: 'six', name: 'an unknown server flag shown raw', holds: (f) => grid(f) && f.heads.some((/** @type {any} */ h) => h.addedLabels.some((/** @type {string} */ l) => !['+overlap', '+npu-sampling'].includes(l))) },
  { set: 'six', name: 'a flag dropped between releases and turned on again', holds: (f) => grid(f) && f.heads.some((/** @type {any} */ h, /** @type {number} */ i) => i > 1 && h.added.some((/** @type {string} */ x) => f.heads.slice(0, i - 1).some((/** @type {any} */ p) => p.flags.includes(x)))) },
  { set: 'six', name: 'Show Top 10 with a "Show top 20" step', holds: (f) => f.settings?.show === 10 && f.more?.value === '20' },
  { set: 'six', name: 'Show Top 20 with a "Show all" step past 20 rows', holds: (f) => f.settings?.show === 20 && f.more?.value === 'all' && f.total > 20 },
  { set: 'six', name: 'a featured list of the newest RNGD version', holds: (f) => f.settings?.newestVer === '2026.5.0b5' && (f.settings.featured ?? []).includes('s6-six') },
  { set: 'six', name: 'opposing Totals in one view, about 2× and 0.5× (Codex #4)', holds: (f) => grid(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.total.value > 1.8) && (f.ranked ?? []).some((/** @type {any} */ r) => r.total.value < 0.55) },
  { set: 'six', name: 'an intermediate release outside the span from 1× to Total (Codex #4, #9)', holds: (f) => grid(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.measured.slice(1, -1).some((/** @type {string} */ v) => {
    const k = r.cells[v].v / r.cells[r.measured[0]].v
    return k > Math.max(1, r.total.value) * 1.1 || k < Math.min(1, r.total.value) / 1.1
  })) },
  { set: 'six', name: 'equal endpoints: Total exactly 1 with a release between (Codex #9)', holds: (f) => grid(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.total.value === 1 && r.measured.length > 2) },
  { set: 'six', name: 'two releases between the endpoints measured alike (coincident ticks, Codex #9)', holds: (f) => grid(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.measured.slice(1, -1).some((/** @type {string} */ v, /** @type {number} */ i, /** @type {string[]} */ a) => i > 0 && r.cells[v].v === r.cells[/** @type {string} */ (a[i - 1])].v)) },
  { set: 'six', name: 'per-batch: a batch recorded twice, the chart reading the first and the ranking the last (Codex #7)', holds: (f) => readTwice(f) > 0 },
  { set: 'six', name: 'per-batch: a shared batch left out of a ratio, a reading not above zero (Codex #7)', holds: (f) => point(f) && steps(f).some((s) => (s.detail.batches ?? []).some((/** @type {any} */ b) => b.shared && !b.used)) },
  { set: 'six', name: 'per-batch: two releases with no shared batch, the single-value fallback (Codex #7)', holds: (f) => point(f) && steps(f).some((s) => s.detail.perBatch === null) },
  { set: 'six', name: 'per-batch: Total not the product of the steps (Codex #7)', holds: (f) => point(f) && (f.ranked ?? []).some((/** @type {any} */ r) => r.steps.length > 1 && Math.abs(r.steps.reduce((/** @type {number} */ p, /** @type {any} */ s) => p * s.value, 1) / r.total.value - 1) > 1e-6) },
  { set: 'six', name: 'per-batch: a chart of six series', holds: (f) => f.perBatch?.series.length === 6 },
  { set: 'six', name: 'per-batch: a chart of one batch', holds: (f) => f.perBatch?.groups.length === 1 },
]

/** The figures a {fallback} link's evidence compares: what the old page ranks and draws, not its words. @param {Facts} f */
const figures = (f) => ({ ranked: f.ranked, order: f.order, counts: f.counts, rows: f.rows?.map((/** @type {any} */ r) => ({ ...r, total: { ...r.total } })), tiles: f.perBatch?.tiles, series: f.perBatch?.series, groups: f.perBatch?.groups, more: f.more, empty: f.empty })

/** Reads one set's links in this process. @param {SetName} set @param {{ filter?: string, names?: string[], shots?: string }} o */
async function readSet(set, o) {
  const all = readReleasesLinks()
  let bad = 0
  const mine = all.filter((l) => l.set === set)
  if (mine.length !== RELEASES_LINK_COUNT[set]) {
    console.log(`FAIL  ${RELEASES_LINKS} holds ${mine.length} ${set} links, not ${RELEASES_LINK_COUNT[set]}`)
    bad++
  }
  const unknown = (o.names ?? []).filter((n) => !all.some((l) => l.name === n))
  if (unknown.length) throw new Error(`--names: no link is named ${unknown.map((n) => `"${n}"`).join(', ')}`)
  const every = !o.filter && !o.names
  const links = mine.filter((l) => (!o.filter || `${l.name} ${l.old} ${l.new}`.includes(o.filter)) && (!o.names || o.names.includes(l.name)))
  if (!links.length) {
    console.log(`(${set}: no link to read)`)
    return bad
  }
  const folder = oldSite(set)
  console.log(`== the ${set} set: ${links.length} links, old site ${folder.slice(PORTAL.length + 1)} on ${PORT_OLD}`)
  const base = await serve(folder, PORT_OLD)
  const browser = await launch()
  const page = await releasesOldPage(browser)
  /** @type {string[]} */
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  if (o.shots) mkdirSync(o.shots, { recursive: true })
  /** @type {Record<string, { link: ReleasesLink, facts: Facts }>} */
  const out = {}
  /** @type {Map<string, string>} */
  const seen = new Map()
  for (const link of links) {
    const f = await readReleasesOld(page, base, link.old)
    out[link.name] = { link, facts: f }
    const failed = f.checks.filter((/** @type {any} */ c) => !c.ok)
    if (link.oldFails !== !!f.failure) failed.push({ fact: link.oldFails ? 'the old page was expected to fail here ({old-fails})' : 'the old page failed', worked: link.oldFails, other: f.failure ?? null })
    const s = f.settings
    const body = f.failure ? `fails: "${f.failure}"` : f.empty ? `"${f.empty}"` : s.point
      ? `${f.shownCount} tiles of ${f.total}, pick ${f.perBatch?.pick ?? '—'}, ${f.perBatch?.series.length ?? 0} series, ${f.perBatch?.groups.length ?? 0} batches`
      : `${f.rows.length} rows of ${f.total}, ${f.versions.length} releases, counts ${f.counts.map((/** @type {any} */ c) => `${c.up}/${c.down}`).join(' ')}`
    console.log(`${failed.length ? 'FAIL' : 'ok  '}  ${link.name}\n        ${s.task} ${s.shape ?? '—'} · dev ${s.dev}${s.devShown !== String(s.dev) ? ` (shown ${s.devShown})` : ''} · ${s.metric} · ${s.sort} · show ${s.show} · ${body}${f.more ? ` · "${f.more.text}"` : ''} · ${f.checks.length} checks`)
    for (const c of failed) console.log(`   ${c.fact}\n     worked: ${JSON.stringify(c.worked)?.slice(0, 400)}\n     other:  ${JSON.stringify(c.other)?.slice(0, 400)}`)
    bad += failed.length
    for (const c of CASES) if (c.set === set && !seen.has(c.name) && c.holds(f)) seen.set(c.name, link.name)
    if (o.shots) await page.screenshot({ path: join(o.shots, `old-${set}-${link.name.replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '')}-1440.png`), fullPage: true })
  }
  console.log(`\n${links.length} ${set} links read; ${Object.values(out).reduce((n, x) => n + x.facts.checks.length, 0)} checks of the reader against the page`)

  // The {fallback} links' evidence (Codex #12), where both links were read.
  for (const l of links.filter((x) => x.fallback)) {
    const at = links.find((x) => !x.fallback && x.new === l.new)
    if (!at) {
      console.log(`  (not read together: "${l.name}" and the link at ${l.new})`)
      continue
    }
    const a = /** @type {Facts} */ (out[at.name]?.facts)
    const b = /** @type {Facts} */ (out[l.name]?.facts)
    if (at.oldFails) {
      const ok = !!a.failure && !b.failure
      console.log(`${ok ? 'ok  ' : 'FAIL'}  fallback "${l.name}": the old page fails at ${at.old} and draws at ${l.old}`)
      if (!ok) bad++
      continue
    }
    const ok = JSON.stringify(figures(a)) === JSON.stringify(figures(b))
    const words = ['title', 'caption', 'how'].filter((k) => a.words?.[k] !== b.words?.[k]).map((k) => `${k}: "${a.words?.[k]}" at the asked address, "${b.words?.[k]}" at the fallback`)
    const controls = JSON.stringify(a.shown?.groups) === JSON.stringify(b.shown?.groups) ? [] : ['the column\'s controls differ']
    console.log(`${ok ? 'ok  ' : 'FAIL'}  fallback "${l.name}": the old page at ${at.old} draws the same rows, order and figures as at ${l.old}${[...words, ...controls].map((w) => `\n        differs in ${w}`).join('')}`)
    if (!ok) bad++
  }

  if (every) {
    console.log(`\nCases the plan asks the ${set} links to show (task 1 gate; digest §7, D147, plan review Codex #2, #4, #7, #9, #12, #17):`)
    for (const c of CASES.filter((x) => x.set === set)) {
      console.log(`  ${seen.has(c.name) ? 'shown' : 'NONE '}  ${c.name}${seen.has(c.name) ? `: ${seen.get(c.name)}` : ''}`)
      if (!seen.has(c.name)) bad++
    }
    mkdirSync(join(PORTAL, '.local', 'parity'), { recursive: true })
    writeFileSync(savedFacts(set), JSON.stringify(out, null, 1))
    console.log(`facts -> ${savedFacts(set).slice(PORTAL.length + 1)}`)
  }
  const expected = links.filter((l) => l.oldFails).length
  const thrown = errors.filter((e) => !/M\.f is not a function/.test(e))
  if (errors.length - thrown.length > expected) thrown.push(`${errors.length - thrown.length} "M.f is not a function" for ${expected} {old-fails} links`)
  if (thrown.length) console.log(`\nErrors thrown by the old page:\n  ${thrown.join('\n  ')}`)
  bad += thrown.length
  return bad
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const take = (/** @type {string} */ flag) => (args.indexOf(flag) >= 0 ? args.splice(args.indexOf(flag), 2)[1] : undefined)
  const set = take('--set')
  if (set === undefined) {
    // Each set in a process of its own, one after the other; the worst exit code is this run's.
    let code = 0
    for (const s of /** @type {SetName[]} */ (['main', 'six'])) {
      const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--set', s, ...args], { stdio: 'inherit' })
      const c = child.status ?? 1
      if (c) console.log(`\nFAIL: the ${s} set's pass exited ${c}${child.signal ? ` (${child.signal})` : ''}`)
      code = Math.max(code, c)
    }
    console.log(code ? '\nFAIL: see the set above' : '\nPASS: both sets read, every check holds')
    process.exit(code)
  }
  if (set !== 'main' && set !== 'six') {
    console.error(`--set is "main" or "six", not "${set}"`)
    process.exit(1)
  }
  await run(async () => {
    const shots = take('--shots')
    const names = take('--names')?.split(';')
    const filter = args[0]
    const bad = await readSet(set, { filter, names, shots })
    console.log(bad ? `\nFAIL (${set}): ${bad} failed checks, wrong counts or missing cases` : `\nPASS (${set}): every link read, every check holds`)
    return bad ? 1 : 0
  })
}
