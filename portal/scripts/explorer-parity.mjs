/// <reference lib="dom" />
// Explorer in the new app against the old Explorer (slice 2, plan task 10): the part of `npm run parity` that runs
// after Run details' links. Both sites are served by parity.mjs (old 5183, new 5184) from the same data folder.
//
// 1. Every link of tests/links/explorer.txt. The old address is read on the old page (scripts/explorer-old.mjs, its
//    numbers raw from HOVER.curves and DATA, its text as shown); the new address on the new page, as a fresh visit,
//    once per Batches metric. Compared, before any formatting where a number is compared (Codex 1):
//      task and tasks; model, and the model list as a set; the shape list in order and the shape picked; X, Y, SLO;
//      the Batches metric the table shows; the view (D18: "Pick runs…" exactly where the old page applied the ticks);
//      the runs drawn, and each one's hardware, count, backend and version as both pages write them;
//      every plotted (run, batch, x, y), within TOLERANCE;
//      the multiple: the unrounded figure within TOLERANCE, basis line 2's and the arrow's text against the old arrow's,
//      and the ratio the portal hands the chart (callout.ratio) equal to its own figure (Codex 3: the visible number
//      cannot tell the portal's ratio from the kit's own);
//      the "not measured" side; the server power fields and the server power sentence; rack power (Codex 11: equal to
//      the old field where it shows, and 15 kW, an override above zero, else 15 on every link);
//      each run link's target (the caption under the chart, B2 task 7, and the Batches column heads);
//      for each of the nine metrics, every Batches row and cell (an old greyed cell must be "failed", and the line
//      under the table must give the old cell's reason);
//      the measured dates and "data as of", against data/index.json.
//    The old address is also opened on the new page: the same task, model, shape, axes, SLO and server power, and the
//    view rule (old links, D18, Codex 12).
// 2. The fresh default (Codex 2): the new page opened with no settings must draw the model, shape and runs worked out
//    on their own terms, from the index and the designer's answers 1 and 6 (explorer-old.page.js `expected`, which
//    uses the old helpers D19 adopts, not the portal's code), and pinned below for this reference site. Only then are
//    those two runs ticked on the old page (on=A~B&vs=B) and every fact of 1 compared.
// 3. Best per side: for every Text model, at three settings, the counts the new page draws under counts=best equal the
//    "×n" the old RNGD vs GPU page prints with Devices "Best per side", where both pages choose from the same runs
//    (Codex 4), and the pair worked out on the old page from the index and answer 6 (Codex 5).
//
// 4. Slice 3 (task 10): every link after "// @slice 3" as in 1, plus compareSlice3: a chart wherever the old page drew a
//    run (Codex 20); the lead and the run read against; the order of the chart's input and of Batches' heads, each on
//    its own (Codex 20); for Across releases, the releases in order as worked out from the index (explorer-old.page.js
//    expectedReleases), the chart's visible names, no arrow or number, and each change figure, unrounded and as written,
//    against the old page's own reader on its own points at TPS / User (Codex 6) and, where comparable (Codex 5), the old
//    Releases page's step and total; for Pick runs…, the multiple against an RNGD reference by the old reader, the
//    warning for IDs that cannot be drawn, and the list against the old list.
// 5. The drawer links (tests/links/drawer.txt): the drawer opens exactly when its run is drawn (D45); its run, shape and
//    batch shown; the server command, its copy and its flags, the batch shown's own command (the one stored for that
//    exact shape and batch, Codex 7) or that none was recorded, and each environment value, against the old Run details
//    page; and its numbers, every metric, against the old Batches cell of that run and batch (TPS / User against the
//    old plotted value, written by the old page's fmt).
//
// 6. Slice 4 (task 2; Codex 19): the links after "// @slice 4" that task 2 switches on, the Scale links: each
//    scale=8card link and its pair without scale (the same old address with "&scale=8card" taken out), and
//    scale=8card with Y as TPS per kW. Each is compared as in 1, with nothing accepted for the scale, plus compareScale:
//    the scale applied, against the old Scale control (absent where it does not apply: as measured); the scale the
//    address asks, kept where it does not apply (Codex 7); the Y axis title, against the old one word for word; for
//    every metric the old table offers, whether it is named per 8-card server; and the old caption's scaling sentence
//    against line 2's. A count of facts per metric and pair must be above zero, or the run fails. Later tasks add the
//    rest of slice 4's links as they switch them on.
//    Task 3 (Codex 11, 19) adds the Y scale links (yscale=log on TPS per kW and on TTFT p50; the one on a custom
//    formula waits for task 7), each compared as in 1 plus compareYScale: the Y scale applied, in the blob and the
//    address, against the old Y scale control; a log axis on both, read from the drawings (the old page's log grid,
//    and the new y ticks placed by their logarithm, not by their value); and the Y axis title, the old one followed by
//    the kit's words. Each must have facts compared.
//
// 7. Slice 4 task 5 (Codex 19): the rack links, every slice 4 link with rackview=show (Image + text's two from task 9),
//    and each with kw_other, rack chart on or off. Each is compared as a slice 3 link (1 and 4), plus compareRack: the rack
//    column shown; its SLO and rack power; every bar's users, servers, users per server, bound and server power,
//    unrounded, against the old functions' bars, in chart order; the order drawn; the values at the bars' ends as
//    written; each bar's servers and users per server in its name; the line in place of the bars; the multiple against
//    the old bars (and the old rack line where it reads the same pair). Line 3 must name a kw_other power (Codex 16).
//    Each link must have facts compared, and all 19 must be there.
//
// 8. Slice 4 task 7 (Codex 19): the custom Y links, every slice 4 link with y=custom or table=custom, the one on a log
//    axis included. Each is compared as a slice 3 link (1 and 4: its points, its multiple, every Batches cell, the
//    custom table under its name among them), plus compareCustom: the panel shown; its Name and Formula fields; the
//    validity line against the old one (the old message word for word); the parameters, and the names a formula may
//    use; one row per hardware and count, each field's key and value; the sentence under the table; the Batches metric
//    and its name; the Y axis title; the chart's words when nothing is drawn. The log link adds compareYScale. Each link
//    must have facts compared, and all of them must be there. Slice 2's custom link (part 1) is compared in full too.
//
// 9. Slice 4 task 9 (Codex 19): the Image + text links, every slice 4 link with task=image-text, the two with the rack
//    chart on among them (compared with compareRack too, in part 7). Each is compared as a slice 3 link (1 and 4: the
//    runs drawn, their points, the multiple, every Batches cell), plus compareImage: each text-only line, matched by the
//    run it belongs to: its Text run, its shape, the ISL aimed at, whether the match is exact, its name from "text only"
//    on, and every plotted (batch, x, y); no text-only line the old page lacks; each run's image tokens, in the blob and
//    in line 3; the line under the chart against the old sentences, reworded. Each link must have facts compared, and
//    all 16 must be there.
//
// B2 task 2 (plan L13): the three basis lines, line 2's figures and its multiple are read from the basis blob on the
// chart's host (`data-basis-lines`, harness.mjs readBasis), so every value digested is what it was. B2 task 7 (L10, L11):
// the head is the Y metric over line 1 and the caption under the chart holds what was compared and line 3, so the run
// names (their words, the words after them, their links) are read from the caption, and six facts whose names stated a
// place on the screen are renamed (scripts/record-rename.mjs, the task's report). What the page draws is checked against
// the blob on every page read: the title against the chart's Y axis, line 1 against the address, the caption's words,
// figures and links against line 2, line 3 word for word (harness.mjs basisDiffers). A fact only where it is not
// (BASIS_CHECKED counts the pages), so a passing record holds no line for it.
//
// Accepted differences are listed one by one in ACCEPTED, each holding only for the exact case named; differences
// that are by design and not compared are listed in NOT_COMPARED. Anything else fails the run.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { failedAssertion, PORTAL, readBasis, SITE_OLD, sourceModules } from './harness.mjs'
import { runOut } from './run-out.mjs'
import { saveAsked } from './fact-record.mjs'
import { expectedPair, expectedReleases, formatOld, oldPage, parseAddress, readAtSloTpsUser, readDrawerLinks, readLinks, readOld, readOld4, readReleases, readRunOld, readSummaryBest, releasesComparable } from './explorer-old.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').Browser} Browser */
/** @typedef {import('./explorer-old.mjs').Link} Link */
/** @typedef {Record<string, any>} Facts */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: Accepted }} Found */
/** @typedef {{ id: string, reason: string, link?: string, compared?: false }} Accepted */

// Both pages compute each value with the same JavaScript arithmetic, so equality is expected; the tolerance only
// absorbs a different order of operations: 1e-9 of the value (absolute under 1).
export const TOLERANCE = 1e-9

// ---- the fact record (slice 5 task 1; the plan's Codex review, #14) -------------------------------------------------
// A count can stay the same while one fact is dropped and another added, so a full, unfiltered run also writes every
// fact it compared, one line each, in the order compared: the comparison it belongs to, the fact, its outcome (same,
// accepted:<id>, or DIFFERENT), and a short digest of the old and the new value. Plus one line per comparison with its
// count. The run is sequential, so the order is fixed; values are digested, not written, to keep the file small.
// The latest record is RECORD_LATEST. Once RECORD_BASE exists (slice 5 task 1 saved it, with PARITY_RECORD_SAVE=1),
// every full run diffs the two line for line and fails on any difference: Explorer's facts stay those of task 1.
export const RECORD_DIR = join(PORTAL, '.local', 'parity')
export const RECORD_BASE = join(RECORD_DIR, 'explorer-facts.txt')
export const RECORD_LATEST = runOut(PORTAL, join(RECORD_DIR, 'explorer-facts.latest.txt'))
/** @type {{ lines: string[], pending: string[] }} */
const RECORD = { lines: [], pending: [] }
// The day the reference site was built ("data as of", and the file's lines that repeat it) changes with every
// `npm run site:old`; it is written as "<site day>" before digesting, so a rebuild on another day keeps the record.
/** @type {{ siteDay: string | null }} */
const MASK = { siteDay: null }
const digest = (/** @type {unknown} */ v) => {
  const text = JSON.stringify(v) ?? 'undefined'
  return createHash('sha1').update(MASK.siteDay ? text.split(MASK.siteDay).join('<site day>') : text).digest('hex').slice(0, 12)
}
const oneLine = (/** @type {unknown} */ s) => String(s).replace(/[\t\n]+/g, ' ')
/** One fact compared, held until its comparison is reported. @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
function noteFact(fact, o, n, same, accepted) {
  RECORD.pending.push(`${oneLine(fact)}\t${same ? 'same' : accepted ? `accepted:${accepted.id}` : 'DIFFERENT'}\t${digest(o)}\t${digest(n)}`)
}
/** The facts held so far, under the comparison's name, with its count. @param {string} name @param {number} counted @param {Found[]} found */
function flushFacts(name, counted, found) {
  const head = oneLine(name)
  // A comparison that counts its facts without the per-fact helper (checks listed by hand): its differences.
  const extra = RECORD.pending.length === counted ? [] : found.map((x) => `${oneLine(x.fact)}\t${x.accepted ? `accepted:${x.accepted.id}` : 'DIFFERENT'}\t${digest(x.old)}\t${digest(x.new)}`)
  RECORD.lines.push(`${head}\t# ${counted} facts, ${found.filter((x) => x.accepted).length} accepted, ${found.filter((x) => !x.accepted).length} different`)
  for (const l of [...RECORD.pending, ...extra]) RECORD.lines.push(`${head}\t${l}`)
  RECORD.pending = []
}
/**
 * Writes the latest record and diffs it with the saved one, line for line: the differing lines (none without a saved
 * record). PARITY_RECORD_SAVE=1 makes the latest record the saved one.
 * @returns {{ saved: boolean, base: boolean, lines: number, diff: string[] }}
 */
function writeRecord() {
  mkdirSync(RECORD_DIR, { recursive: true })
  mkdirSync(dirname(RECORD_LATEST), { recursive: true })
  if (RECORD.pending.length) flushFacts('(facts with no comparison named)', RECORD.pending.length, [])
  const text = RECORD.lines.join('\n') + '\n'
  writeFileSync(RECORD_LATEST, text)
  if (saveAsked(process.env)) {
    writeFileSync(RECORD_BASE, text)
    return { saved: true, base: true, lines: RECORD.lines.length, diff: [] }
  }
  if (!existsSync(RECORD_BASE)) return { saved: false, base: false, lines: RECORD.lines.length, diff: [] }
  const base = readFileSync(RECORD_BASE, 'utf8').split('\n')
  const now = text.split('\n')
  /** @type {string[]} */
  const diff = []
  for (let i = 0; i < Math.max(base.length, now.length); i++) {
    if (base[i] !== now[i]) diff.push(`line ${i + 1}\n     saved:  ${base[i] ?? '(none)'}\n     latest: ${now[i] ?? '(none)'}`)
  }
  return { saved: false, base: true, lines: RECORD.lines.length, diff }
}
// B2 tasks 2 and 7: how many pages, and pages beside a saved file, had their head and caption checked against the basis
// blob; a full run that checked none fails (the check adds a fact only when they are not the blob's, so the record cannot
// show it ran).
const BASIS_CHECKED = { heads: 0, files: 0 }
const close = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(b))

// The fresh default on this reference site, as decisions 1 and 6 give it: the first featured model, 1024/1024, RNGD at
// the smallest count of its newest release with the plain run (×4, not ×4 tp2-dp2), RTX PRO 6000 at the nearest count
// by difference (×2). Checked against the old page's working-out too; a change of reference data changes this line.
const FRESH_DEFAULT = {
  model: 'gemma-4-31B-it-FP8-block',
  shape: '1024/1024',
  rngd: 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300',
  rtx: 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--gemma-4-31B-it-FP8-block--202611100300',
}

// Feedback round 1 task 6 (F14): the new fact each compared page gains, listed as new in the task's record map, and the
// renamings it reads the old fold through (loaded from the portal's sources in explorerParity).
export const NOTE_FACT = "the method note: the old page's folded description, whole, in the portal's names (F14)"
/** @type {{ inPortalWords: (old: string) => string }} */
/** The old viewer's default server power per family (common.js SERVER_KW, "rngd" → "3"), read from the old site once. */
let oldServerKw = /** @type {Record<string, string> | null} */ (null)
const OLD_SERVER_KW = () => {
  if (oldServerKw) return oldServerKw
  const m = /const SERVER_KW = \{([^}]*)\}/.exec(readFileSync(join(SITE_OLD, 'common.js'), 'utf8'))
  if (!m) throw new Error(`no SERVER_KW in ${join(SITE_OLD, 'common.js')}`)
  oldServerKw = Object.fromEntries([...(m[1] ?? '').matchAll(/(\w+): ([\d.]+)/g)].map((x) => [x[1] ?? '', String(Number(x[2]))]))
  return oldServerKw
}

/** The note's renamings and the portal's hardware names, loaded from src/ when the comparison starts. @type {{ inPortalWords: (t: string) => string, hardwareLabel: (hw: string) => string, family: (hw: string) => string }} */
const NOTE_WORDS = { inPortalWords: () => { throw new Error('the note\'s renamings are not loaded') }, hardwareLabel: () => { throw new Error('not loaded') }, family: () => { throw new Error('not loaded') } }

/**
 * Whether a method note whose runs drawn differ from the old page's by an accepted difference says what those runs say
 * (tooling task 2b; the round's Codex code review #5). Expected from the runs drawn, in chart order, as the reference
 * index has them, and the old note:
 *   - the runs sentence (the one after "ISL/OSL."): one entry per run drawn, in order, each "<hardware> ×<count>[ <layout>]
 *     · …" with the run's version in it;
 *   - the server power sentence: present where the old note has one; the families of the runs drawn that have a power
 *     (a known family; another hardware only with kw_other), each once, in run order, each with the old note's figure
 *     for it, else the old page's own server power field for that family (`fields`, "RNGD" → "3"), or kw_other's for
 *     another hardware;
 *   - every other sentence word for word.
 * `want` is the old note in the portal's words (with kw_other's hardware added); `is` the new note.
 * @param {string} want @param {string} is @param {readonly { hw: string, n: number, layout?: string, ver: string }[]} runs
 * @param {{ hardwareLabel: (hw: string) => string, family: (hw: string) => string }} names the portal's renamings
 * @param {number} kwOther the address's kw_other (0 when none)
 * @param {Record<string, string>} [fields] the old page's server power fields by family name
 */
export function noteFollowsRuns(want, is, runs, names, kwOther, fields = {}) {
  const RUNS = /^(.*? ISL\/OSL\.) (.*?\.)(?= Per-device throughput| Output TPS, Total TPS| Servers per rack|$)/
  const POWER = /(Per-device throughput scaled to 8-card server power, )([^.]*(?:\.\d[^.]*)*)\./
  const mask = (/** @type {string} */ t) => t.replace(RUNS, '$1').replace(POWER, '$1….')
  if (mask(want) !== mask(is)) return false
  const sentence = RUNS.exec(is)?.[2]
  if (sentence === undefined || !runs.length) return false
  const entries = sentence.replace(/\.$/, '').split(', ')
  if (entries.length !== runs.length) return false
  const named = runs.every((r, k) => {
    const e = entries[k] ?? ''
    return e.startsWith(`${names.hardwareLabel(r.hw)} ×${r.n}${r.layout ? ` ${r.layout}` : ''} · `) && e.split(' · ').slice(1).some((part) => part.endsWith(` ${r.ver}`))
  })
  if (!named) return false
  const pairs = (/** @type {string} */ t) => [...(POWER.exec(t)?.[2] ?? '').matchAll(/([^,]+?): ([\d.]+) kW/g)].map((m) => /** @type {[string, string]} */ ([(m[1] ?? '').trim(), m[2] ?? '']))
  const FAMILY = /** @type {Record<string, string>} */ ({ rngd: 'RNGD', rtx: 'RTX PRO 6000', h100: 'H100', h200: 'H200' })
  const old = new Map(pairs(want))
  const hasPower = POWER.test(want)
  if (!hasPower) return !POWER.test(is)
  /** @type {[string, string][]} */
  const expected = []
  for (const r of runs) {
    const f = names.family(r.hw)
    const name = FAMILY[f] ?? (kwOther > 0 ? names.hardwareLabel(r.hw) : undefined)
    if (name === undefined || expected.some(([n]) => n === name)) continue
    const field = fields[name]
    const figure = FAMILY[f] ? (old.get(name) ?? (field === undefined ? undefined : String(Number(field)))) : String(kwOther)
    if (figure === undefined) return false
    expected.push([name, figure])
  }
  const said = pairs(is)
  // The whole sentence, so nothing unparsed can pass: "garbage." names no family and fails here.
  return expected.length > 0 && POWER.exec(is)?.[2] === said.map(([n, v]) => `${n}: ${v} kW`).join(', ') && JSON.stringify(said) === JSON.stringify(expected)
}

// ---- the accepted differences ---------------------------------------------------------------------------------
// Each is named by an id and holds only for the exact difference its caller checks. The links each one names are those
// of tests/links/explorer.txt (with the link that shows it, where one does).
/** @type {Record<string, Accepted>} */
const A = {
  modelOrder: {
    id: 'model list order',
    reason:
      'The model list is featured models first, then family by family (D28, K9); the old list was by name. Compared as a set.',
    link: 'every link: the model list is read on each',
  },
  failed: {
    id: '"failed" in place of a greyed value',
    reason:
      'A failed batch reads "failed" and its reason is in the line under the table (D26; a tooltip may not be the only copy). The old page showed the value greyed with the reason as a hover title. The reason is compared.',
    link: 'same count ×4 vs ×4; RTX ×4 has a failed batch with a reason (b64)',
  },
  kwKeys: {
    id: 'kw_ keys in run links',
    reason:
      "A run link carries the address's kw_ (server power) keys, as slice 1's links and back link do (settings store's hrefFor); the old legend's link left them out. Without them the targets are equal.",
    link: 'server power changed for both sides',
  },
  drawerLink: {
    id: 'run names open the run drawer',
    reason:
      "A run's name in the caption under the chart (the header's until B2 task 7) and in a Batches head opens the run drawer (D45; slice 3 task 9): its link is the page's own address with drawer=<run>, and the drawer's \"Open full run page\" goes to Run details on that run and the shape shown. The old legend linked straight to Run details. Compared: the drawer's run is the old link's run, and the old link's shape is the shape the page shows (explorer-drawer.mjs follows the drawer to Run details in the browser).",
    link: 'every link: each run name in the caption and each Batches head',
  },
  header: {
    compared: false,
    id: "the header's wording",
    reason:
      'The old page had a caption and a "× RNGD vs" select; the new page has the three basis lines (D25), drawn since B2 task 7 as the Y metric\'s title over line 1 and a caption under the chart. Only their figures are compared: the multiple, the side not measured, the run names, the dates and the server power.',
    link: 'every link',
  },
  layoutWinner: {
    id: 'a winning layout run',
    reason:
      'Best per side scores every run, layouts included, and draws the winner with its layout named (answer 6, Codex 5); the old RNGD vs GPU page printed the plain run\'s value under that count. The counts are equal.',
    link: 'Best per side scores layout runs too: RNGD ×4 tp2-dp2; RTX ×1 and ×2 tie, so ×1 (Codex 5)',
  },
  oldDefault: {
    id: 'old links with no tick that applies',
    reason:
      'The old page drew RNGD with every GPU\'s nearest run and no GPU picked for a multiple; the new view draws RNGD against RTX PRO 6000 only (D18, plan section 7). Compared on the runs the new page draws; the old extra runs, the old missing multiple and the extra server power figures are accepted.',
    link: 'fresh, the old page\'s own default; a ticked run of this model with no points at this shape; a ticked run id that no longer exists',
  },
  concHeader: {
    id: 'the multiple on X as Concurrency',
    reason: 'Basis line 2 and the caption keep the multiple read on TPS / User when X is Concurrency (decision 3; B2 L11: the caption writes the figure wherever the chart shows none); the old page and the arrow give none there.',
    link: 'X as concurrency: no multiple',
  },
  // ---- slice 3 (task 10): every difference tasks 1-9 recorded for this list, each with its reason and link -------
  hwGroups: {
    id: 'column and legend order by hardware group',
    reason:
      'Pick runs… groups runs by hardware (D40): RTX 4090 is a group of its own, not one of RTX PRO 6000\'s runs, and groups keep the order in which the old list first names them (slice 3 tasks 1, 6). The old list sorted by family, so two hardware of one family could interleave. Compared: the new order is the old order grouped by hardware; within a group the old order holds.',
    link: 'RTX 4090 and MI300X ticked with RNGD and RTX PRO 6000; MI300X has no server power, so no TPS per kW curve',
  },
  releasesGuide: {
    id: 'a guide at the SLO in Across releases',
    reason:
      'Across releases draws the SLO as a guide with no arrow and no number where a curve reaches it on TPS / User (D38); the old address ticks the releases with no vs, so the old chart drew none. No arrow and no number on the chart are compared.',
    link: 'five releases at ×4, two of them pre-releases (b1, b3); 2026.3.0b3 does not reach SLO 20; 2026.3.0 and 2026.4.0 nearly coincide',
  },
  releasesNames: {
    id: 'Across releases names releases, not runs, in line 2',
    reason:
      'Line 2 reads "RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, …" (D37, D38, slice 3 task 4), and the caption under the chart names the same releases (B2 L11); the old caption named nothing. Compared instead: each version named in the caption is a link that opens the drawer on the drawn run of that version; the Batches heads are compared in full.',
    link: 'five releases at ×4, two of them pre-releases (b1, b3); 2026.3.0b3 does not reach SLO 20; 2026.3.0 and 2026.4.0 nearly coincide',
  },
  releaseChange: {
    id: 'release change figures where the old Explorer had no figure',
    reason:
      'The old Explorer never divides one RNGD run by another (plan section 3). Basis line 2 and the caption under the chart (B2 L11) write them. Each figure is compared, unrounded and as written at two decimals (question 2), with the old page\'s own reader (yAtX) on the old page\'s own plotted points, read with x=tps_user (Codex 6), and, where the runs, predecessor and ends are the same and both readers give a value (Codex 5), with the old Releases page\'s step and total.',
    link: 'five releases at ×4, …; X as Concurrency: the change figures still read at 20 tok/s per user (Codex 6)',
  },
  remeasured: {
    id: 'a run measured again still drawn from its ID',
    reason:
      'Pick runs… looks each ticked ID up in the whole site index, so a run the site has since measured again is drawn as it was (D43); the old page listed only the newest of each measurement and dropped the older one silently. Its points, multiple, server power and Batches column have no old counterpart; the rest of the page is compared.',
    link: 'the same measurement twice (10 and 24 Nov), both ticked; only the older measurement ticked, with RTX PRO 6000 ×2 (D43)',
  },
  namesApart: {
    id: 'names that tell runs apart',
    reason:
      'Where two shown runs would read alike, a run\'s name gains the measured day (D47, Codex 15, slice 3 task 3); the old legend named both "RNGD ×4 furiosa-llm 2026.4.0". Compared: the new words are the old words plus "measured <the run\'s day>".',
    link: 'the same measurement twice (10 and 24 Nov), both ticked: the old page drops the older silently (D43, Codex 15)',
  },
  goneWarning: {
    id: 'the warning for an ID the old page dropped silently',
    reason:
      'A ticked ID that cannot be drawn is named in a warning above the chart, with why (D43); the old page dropped it silently. Compared: every ticked ID not in the site index is named, and no other.',
    link: 'one stale ID among good ones (D43)',
  },
  rngdReference: {
    id: 'a reference that is an RNGD run',
    reason:
      'The run a multiple is read against may be another RNGD run (D42); the old page offered GPU runs only, so it drew no arrow and no guide. Compared: the figure equals the old page\'s own reader on the old page\'s points, lead over reference.',
    link: 'vs names an RNGD run: the old page has none (D42 allows it)',
  },
  newestOnly: {
    id: '"Newest only" hides older versions in the list',
    reason:
      'The list starts with "Newest only" on (D40, Codex 10): for each hardware, count, layout and backend only the newest version shows, and a ticked run is never hidden; newest=off shows them all. The old list showed every version. Compared: every row shown is a run the old list lists, in the old order within its hardware, and each run hidden has a newer one shown.',
    link: 'the fixtures: four hardware, an older RNGD release at ×4 against ×8 on 2026.4.0',
  },
  guideRange: {
    id: 'no SLO guide outside the measured range',
    reason: 'The kit draws no SLO guide where no curve has a value (SLO 1, SLO 500); the old chart stretched its axis to the SLO. Line 2 says it, and the caption under the chart (task 7, plan question 7; B2 L11).',
    link: 'SLO below every measured speed per user; SLO above every measured speed per user',
  },
  // ---- feedback round 1 task 6 (F14): the method note --------------------------------------------------------------
  noteRuns: {
    id: 'the method note names the runs the new page draws',
    reason:
      'The note names the runs drawn (F14), and where the runs drawn differ from the old page\'s by an accepted difference (old links with no tick that applies; a run measured again), its runs sentence, and the families its server power sentence names, follow the runs drawn. Compared: every other sentence of the note equals the old fold\'s, word for word after the renamings; each family named on both sides has the same figure; and the runs drawn are compared, and accepted, on their own.',
    link: "fresh, the old page's own default; the same measurement twice (10 and 24 Nov)",
  },
  noteKwOther: {
    id: 'the method note names a kw_other server power',
    reason:
      'The note\'s server power sentence names hardware of no known family by its own name and kw_other figure, as line 3 does (Codex 16; portal-orch\'s call, slice 4 task 5); the old fold left it out (explorer.js:434). Compared: the rest of the note word for word, and the figure named is the address\'s kw_other.',
    link: 'MI300X with kw_other=4, the rack chart off',
  },
  // ---- slice 4 (task 5): the rack chart, and the server power line 3 names -----------------------------------------
  kwOther: {
    id: 'a kw_other server power named in line 3',
    reason:
      'Line 3 names the server power of hardware of no known family by its own name ("MI300X 4 kW") wherever the curve or the rack bars use it, with the rack chart on or off (Codex 16; portal-orch\'s call, slice 4 task 5). The old caption left such hardware out of its server power figures (explorer.js:434). Compared: the figure named is the address\'s kw_other, and the known families\' figures equal the old caption\'s.',
    link: 'MI300X with kw_other=4: a bar from that power; MI300X with kw_other=4, the rack chart off',
  },
  rackGuideRange: {
    id: 'no SLO guide where no curve reaches the SLO, with the rack chart on',
    reason:
      'With the rack chart on, the old page drew its SLO guide on TPS / User whatever the curves, stretching X to the SLO where every run is below it (explorer.js:361-362); the kit draws a guide only at an X that some one curve spans, from below the SLO to above it (Codex 8, slice 4 task 4). So no guide where every run is below the SLO, or where each curve lies wholly on one side of it (a run still above it at its largest batch, beside one never at it). The rack column\'s heading names the SLO, and its bars and its line are compared.',
    link: 'every run below SLO 100 (Codex 8); a "≥" bar and a bar of zero users; both figures are bounds',
  },
  rackBarOrder: {
    id: 'the rack bars drawn with the full-red bar first',
    reason:
      'The kit draws its one brand bar first, and the brand bar is the newest RNGD release drawn (Codex 10, slice 4 task 4). Where that run is not first in chart order (Pick runs… with an older RNGD run ticked above a newer one), the bars\' order differs from the old page\'s. Compared: the bars in chart order are the old page\'s in its order, and the order drawn is that order with the brand bar moved first.',
    link: 'none of the rack links has this case; the rule is held by rack.test.ts (toBarSeries, rackFacts)',
  },
  rackPair: {
    id: 'the rack multiple read against the header\'s run',
    reason:
      'The rack multiple compares line 2\'s two runs, the run the multiple is read from and the run it is read against (D61, question 10); the old page compared its first RNGD bar with the best GPU bar. Compared: the figure equals the old bars\' users, lead over the run read against.',
    link: 'rackview=show with three hardware ticked; MI300X with kw_other=4',
  },
  rackAtLeast: {
    id: '"at least" where only the RNGD figure is a lower bound',
    reason: 'The rack multiple says "at least" when only the lead\'s figure is a bound, as the old RNGD vs GPU page does (summary.js:119, question 11); the old rack column printed a plain figure there. The figure is compared.',
    link: 'none of the rack links has this case (task 5 counts 0); the rule is held by rack.test.ts (the rack multiple\'s bounds)',
  },
  rackBothBounds: {
    id: 'no rack multiple when both figures are lower bounds',
    reason: 'When both figures are bounds the data supports no multiple, and the line says so (question 11); the old rack column printed "≤" and a figure. The bars are compared.',
    link: 'both figures are bounds; RTX PRO 6000 ×2\'s b64 failed and b32 meets the SLO, still a bound (Codex 9)',
  },
}

// ---- slice 4 (task 7): the custom Y ---------------------------------------------------------------------------
Object.assign(A, {
  customGuide: {
    id: 'no SLO guide on a custom chart that draws nothing',
    reason:
      'Where the custom Y draws no point (a parameter missing, a broken formula, or nothing above zero on a log axis), the old chart still drew its SLO guide on the empty plot; the kit draws a guide only where a curve reaches the SLO. The chart says why it is empty instead (slice 4 task 7).',
    link: 'y=custom with no parameter filled; a broken formula; a formula that gives zero or less everywhere, with yscale=log',
  },
  paramNote: {
    id: 'the sentence under the parameter table says "run"',
    reason:
      'The old panel wrote "A series with an empty parameter is left out. The formula and parameters are kept in the link."; the new one says "A run with an empty parameter is left out. The formula and its parameters are kept in the link.", as the page says "run" everywhere else (D65; portal-orch\'s call, slice 4 task 1).',
    link: 'every custom Y link whose formula has a parameter',
  },
  logNonPositive: {
    id: 'a custom series with no value above zero on a log axis',
    reason:
      'With yscale=log and every value at or below zero, the old chart fell back to linear ticks from 0 to 1 with the linear title, and every point fell below its bottom, so nothing showed (explorer.js:363-368); the kit keeps a log axis (0.5 to 2), adds ", LOG SCALE" to the title, leaves every point off and writes how many under the plot (D57; Codex 11). Both charts are empty. The plotted values handed to the chart, the Batches cells and the basis lines are compared as on any link.',
    link: 'a formula that gives zero or less everywhere, with yscale=log (Codex 11)',
  },
})

// By design and not compared at all: listed so the run says so.
const NOT_COMPARED = [
  {
    id: 'the tick values of a log axis',
    reason:
      'Slice 4 task 3 (D57): the kit picks its own log ticks (1, 2, 5 in each decade, as many as fit the drawing\'s height); the old chart drew one grid line per 1, 2, 5 from 10 to 10,000. Both axes are compared as log axes, read from each drawing (compareYScale), and the plotted values are compared.',
  },
  {
    id: 'a value of zero or less left off a log axis',
    reason:
      'D57: on a log axis the kit leaves a value of zero or less off and says how many under the plot ("1 point not shown: …"); the old page drew such a point at the bottom of its axis. The values handed to the chart are compared as on any link; what the kit draws and says is checked in the browser (explorer-options.mjs log, s4-formula Power at 0 W). The custom series with no value above zero is an accepted difference of its own, below.',
  },
  {
    id: 'no rings at the SLO',
    reason:
      'With the rack chart on, the old chart ringed each curve where it crosses the SLO (the points the rack chart reads); the kit\'s chart cannot mark a point (D59; a kit ask for task 13). The users read there are compared as the rack bars\' figures.',
  },
  {
    id: 'the rack column\'s look and words',
    reason:
      'Slice 4 task 5 (D59, D60): the old column had "Rack capacity at SLO 20", an inline rack power field, upright bars with a fade for a bound, "srv" under each bar and "RNGD vs" for its line; the new one has a level-3 heading, two lines, rows named with their servers and users per server, and a note. Compared: the SLO and rack power the column names, every bar\'s users, servers, users per server, bound and server power, the values at the bars\' ends as written, each bar\'s servers and users per server in its name, the multiple, and the line in place of the bars when there is none. The fills are checked by rack.test.ts against the lines\' identities.',
  },
  {
    id: 'curve smoothing and joining order',
    reason:
      'The kit draws a monotone curve joined in x order; the old chart drew a clamped Catmull–Rom joined in batch order (Codex 20, plan question 3). The measured points are compared, not the path.',
  },
  {
    id: 'no SLO mark in the Batches table',
    reason:
      'Not a difference: the old table drew none (explorer.js:415-418, one plain row per batch), and the new one draws none (designer, 12 Dec; explorer-batches.mjs checks every cell edge). The rows and cells are compared.',
  },
  // Slice 3 (task 10): differences tasks 1-9 recorded that parity does not compare, with where each is checked.
  {
    id: 'a tick adds a history entry',
    reason:
      'A tick, an untick and the choice of reference each add a history entry, so Back undoes them one step each (D35, Codex 10); the old page replaced the entry. Checked in the browser: explorer-views.mjs picks-history; parity reads fresh visits.',
  },
  {
    id: 'an empty selection shows "No run ticked."',
    reason:
      'Unticking the last run writes view=runs with an empty on, and the page says "No run ticked." (Codex 3, portal-orch\'s call); the old page went back to its defaults on an empty on. No link here ends empty; checked by run-list and store tests and explorer-views.mjs picks-history.',
  },
  {
    id: 'a vs that names no ticked run is cleared on the first edit',
    reason:
      'The old page left such a vs in the address (slice 3 task 6). Both pages draw no multiple for it, which parity compares ("vs names a run that is not ticked"); the address after an edit is checked by run-list tests.',
  },
  {
    id: 'two shades per hardware, not a dash per version',
    reason:
      'The old chart styled curves by SDK version, count and variant (dashes); the kit has two shades per hardware at 0.1.0, the newest release in full colour (D39, K2, Codex 10), and a line under the chart names the lines that share one. Colours are checked by the swatch checks, not here.',
  },
  {
    id: 'the hover read-out gives a ratio for every other line',
    reason:
      'With a reference, the kit\'s hover card computes a ratio against every rival (Codex 14, slice 3 task 7); the old read-out had none. Not read by parity; on the UX list.',
  },
  {
    id: 'the drawer: what has no old page',
    reason:
      'The drawer (D45, D46) is new. Its run, shape, batch, server command, flags, benchmark command of the batch shown, environment and numbers are compared with the old Run details and the old Batches below; its title, stepper and switcher are not.',
  },
  {
    id: 'Embedding and Rerank',
    reason: 'Not rebuilt (D13): only the task and the tasks offered are compared. "Pick runs…" is drawn from slice 3 task 7 and Image + text from slice 4 task 9, each compared in full, as any drawn view.',
  },
  {
    id: 'a text-only line paler, not dotted',
    reason:
      'The old chart drew a text-only line dotted in its run\'s colour; the kit has no dash for a line (K2), so it is drawn in its run\'s second shade (D69). Its run, Text run, shape, "exact", name and points are compared (compareImage); its colour by the swatch checks.',
  },
  {
    id: 'image tokens not in the run list',
    reason:
      'The old run list wrote each run\'s image tokens in its label ("· 280 image tokens"); the new page loads only the runs it draws (D29), so it names them in line 3 for the runs drawn (D67, question 9). Each drawn run\'s figure is compared against the old one.',
  },
]

// ---- slice 4 (task 9): Image + text -------------------------------------------------------------------------------
Object.assign(A, {
  textOnlyWords: {
    id: 'the line about the text-only lines, reworded',
    reason:
      'The old sentences (explorer.js:436-441) are kept, reworded to what is drawn (D69): "Dotted:" reads "Paler lines:" (the kit has no dash, K2), and "No text-only run of these servers to overlay." reads "…to draw.". Compared word for word after that rewording.',
    link: 'every Image + text link that draws a text-only line or says why there is none',
  },
  imageTokenNames: {
    id: 'image tokens after a run\'s name',
    reason:
      'The old legend wrote a run\'s image tokens after its name ("RNGD ×4 furiosa-llm 2026.4.0 · 280 image tok"); the new page names them once, in line 3 ("image tokens per request: RNGD ×4 280", D67). Compared without them, once the old figure equals the one in the chart\'s blob.',
    link: 'every Image + text link with a run that recorded the prompt-token counter',
  },
  noCounterOnce: {
    id: 'a run with no prompt-token counter named once',
    reason:
      'Under "Same total length" the old page named a run with no prompt-token counter twice: among the nearest shapes ("1024/1024 for 768") and in the sentence that it falls back to the same text length. The new page names it only in the second (portal-orch\'s call, slice 4 task 1). Compared word for word with that entry left out.',
    link: 'H100 ×1 recorded no prompt-token counter: no image tokens, the same text length',
  },
})

// ---- slice 4 (task 12): the picture's file -----------------------------------------------------------------------
Object.assign(A, {
  fileWords: {
    id: 'the basis lines in place of the old file\'s title, subtitle and legend',
    reason:
      'The old file had a title ("Token Throughput per Kilowatt"), a subtitle ("gemma-4-31B-it-FP8-block · ISL 1024 / OSL 1024 · text") and a legend with the vendor ("FURIOSA RNGD ×4", "furiosa-llm 2026.4.0"); the new picture holds the three basis lines over the chart, in the page\'s words (D25, D72). Compared: everything the old file said is in the new file\'s words: the metric as the page\'s Y axis names it (a custom one by its own name), the model, the shape, the image, the task, each legend entry\'s hardware and count, backend, version and option, and with the rack chart its rack power and SLO; the file\'s three lines equal the screen\'s.',
    link: 'every slice 4 link whose chart draws a point or a bar',
  },
  oneRackFile: {
    id: 'one picture of both charts with the rack chart on',
    reason:
      'With the rack chart on, the old page offered three files: the curve, the rack chart and both side by side; the new menu saves one picture of both, as the panel shows them (D72, question 3). Its name is the old combined file\'s, compared; the curve alone is the same address with the rack chart off.',
    link: 'every rackview=show link (18)',
  },
  noEmptyPicture: {
    id: 'no picture of a chart that draws nothing',
    reason:
      'The old page saved a picture of an empty plot; the new Export menu greys "Chart as PNG" and "Chart as SVG" while nothing is drawn and says why ("No measured point to draw.", D71, slice 4 tasks 10 and 11). Compared: the picture is offered exactly where the chart draws a point or a bar.',
    link: 'y=custom with no parameter filled; a broken formula; a formula that gives zero or less everywhere, with yscale=log; y=custom&table=power with the default parameter empty',
  },
})

// The old sentences reworded as D69 words them (A.textOnlyWords).
const reworded = (/** @type {string} */ old) => old.trim().replace(/^Dotted: /, 'Paler lines: ').replace(/ to overlay\.$/, ' to draw.')

/**
 * The Image + text facts of one link (D66-D69, D80; slice 4 task 9): the text-only lines the old page worked out
 * (explorer-old.page.js facts4 `textOnly`, matched to its chart's curves), each run's image tokens and the old
 * sentences, against the new chart's blob, line 3 and the line under the chart.
 * @param {Facts} old4 @param {Facts} now @returns {{ found: Found[], counted: number }}
 */
function compareImage(old4, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  const f = now.chart?.facts
  if (!f) {
    fact('a chart on Image + text', 'a chart', 'none', false)
    return { found, counted }
  }
  /** @type {any[]} */
  const series = f.series
  const runs = series.filter((x) => !x.textOnly).map((x) => x.run)
  const lines = series.filter((x) => x.textOnly)
  const short = (/** @type {string} */ id) => id.split('--')[0] ?? id
  // The lines drawn: one for each run drawn whose old text-only curve has points, in the runs' order (D69).
  const oldLines = (old4.textOnly ?? []).filter((/** @type {any} */ t) => t.points.length > 0 && runs.includes(t.of))
  fact('text-only lines: the runs they belong to, in order', oldLines.map((/** @type {any} */ t) => t.of), lines.map((x) => x.textOnly.of), sameList(oldLines.map((/** @type {any} */ t) => t.of), lines.map((x) => x.textOnly.of)))
  fact('text-only lines come after every run drawn', 'after', series.findIndex((x) => x.textOnly) < 0 || series.slice(series.findIndex((x) => x.textOnly)).every((x) => x.textOnly) ? 'after' : 'among', series.findIndex((x) => x.textOnly) < 0 || series.slice(series.findIndex((x) => x.textOnly)).every((x) => x.textOnly))
  for (const t of oldLines) {
    const n = lines.find((x) => x.textOnly.of === t.of)
    if (!n) continue
    const who = `text-only line of ${short(t.of)}`
    fact(`${who}: its Text run`, t.textRun, n.textOnly.textRun, t.textRun === n.textOnly.textRun)
    fact(`${who}: its shape`, t.shape, n.textOnly.shape, t.shape === n.textOnly.shape)
    fact(`${who}: the ISL aimed at`, t.target, n.textOnly.target, t.target === n.textOnly.target)
    fact(`${who}: exact (within 10 %)`, t.exact, n.textOnly.exact, t.exact === n.textOnly.exact)
    fact(`${who}: its chart ID, keyed by its run (Codex 2)`, `text-only:${t.of}`, n.run, n.run === `text-only:${t.of}`)
    const from = (/** @type {string} */ name) => name.slice(name.indexOf('text only'))
    fact(`${who}: its name from "text only" on`, from(t.name), from(n.name), from(t.name) === from(n.name))
    const op = t.points.map((/** @type {number[]} */ [, b, x, y]) => [b, x, y])
    fact(`${who}: batches plotted`, op.map((/** @type {number[]} */ p) => p[0]), n.points.map((/** @type {number[]} */ p) => p[0]), sameList(op.map((/** @type {number[]} */ p) => p[0]), n.points.map((/** @type {number[]} */ p) => p[0])))
    if (op.length === n.points.length) {
      fact(`${who}: x plotted`, op.map((/** @type {number[]} */ p) => p[1]), n.points.map((/** @type {number[]} */ p) => p[1]), n.points.every((/** @type {number[]} */ p, /** @type {number} */ i) => close(p[1] ?? NaN, op[i][1])))
      fact(`${who}: y plotted`, op.map((/** @type {number[]} */ p) => p[2]), n.points.map((/** @type {number[]} */ p) => p[2]), n.points.every((/** @type {number[]} */ p, /** @type {number} */ i) => close(p[2] ?? NaN, op[i][2])))
    }
  }
  // A run drawn whose text-only run has no point at the shape found, or no Text run: no line on either page.
  for (const t of (old4.textOnly ?? []).filter((/** @type {any} */ t) => t.points.length === 0 && runs.includes(t.of)))
    fact(`no text-only line for ${short(t.of)} (no point at ${t.shape ?? 'any shape'})`, 'none', lines.some((x) => x.textOnly.of === t.of) ? 'a line' : 'none', !lines.some((x) => x.textOnly.of === t.of))
  // Each run's image tokens (D67): the old figure, in the blob and in line 3.
  // Line 3's part, up to the next part (D70's order: the formula, the server power, the rack power) or its end; a run's
  // name may hold " · " itself ("RNGD ×4 · max_soft_tokens=560: 560").
  const part = (/image tokens per request: (.*?)(?: · (?:y = |server power: |rack power: )|$)/.exec(now.head?.three ?? '')?.[1] ?? '').trim()
  const entries = part ? part.split(', ') : []
  let named = 0
  for (const id of runs) {
    const o = (old4.imageTokens ?? []).find((/** @type {any} */ x) => x.run === id)?.value ?? null
    const n = f.imageTokens?.[id] ?? null
    fact(`image tokens of ${short(id)}`, o, n, o === n)
    if (o !== null) {
      named++
      fact(`image tokens of ${short(id)} in line 3`, o, part, entries.some((e) => e.endsWith(` ${o}`)))
    }
  }
  fact('line 3 names the image tokens of the runs that have them, and no others', named, entries.length, named === entries.length)
  // The line under the chart: the old sentences, reworded (D69).
  const old = /** @type {string} */ (old4.textOnlyNote ?? '')
  const shown = now.notes?.find((/** @type {{ kind: string }} */ x) => x.kind === 'text-only')?.text ?? ''
  const want = reworded(old)
  // A run with no counter named once (portal-orch's call): its entry left out of the nearest shapes.
  const noCounter = oldLines.filter((/** @type {any} */ t) => t.imageTokens === null).map((/** @type {any} */ t) => `${t.shape} for ${t.target}`)
  const once = want
    .replace(/Where the text preset has no row at that length, the nearest one is drawn: ([^.]*)\. ?/, (_, list) => {
      const left = list.split(', ').filter((/** @type {string} */ e) => !noCounter.includes(e))
      return left.length ? `Where the text preset has no row at that length, the nearest one is drawn: ${left.join(', ')}. ` : ''
    })
    .trim()
  const same = shown === old.trim()
  fact('the line about the text-only lines (the old sentences, reworded)', old.trim(), shown, same,
    same ? undefined : shown === want && want !== '' ? A.textOnlyWords : noCounter.length && shown === once ? A.noCounterOnce : undefined)
  return { found, counted }
}

// The Image + text links of slice 4 (Codex 19): every slice 4 link with task=image-text.
/** @param {Link[]} all @returns {{ link: Link, key: string }[]} */
export function imageLinks(all) {
  return all.filter((l) => /[?&]task=image-text(&|$)/.test(l.new)).map((link) => ({ link, key: link.name }))
}
// Task 9's Image + text links (Codex 19), the two with the rack chart among them.
export const IMAGE_LINK_COUNT = 16

// ---- reading the new page ----------------------------------------------------------------------------------------

/** Opens an address in a fresh document; waits for the chart, or for the line saying why there is none. @param {Page} page */
async function openNew(page, /** @type {string} */ url) {
  await page.goto('about:blank')
  await page.goto(url)
  await page.waitForFunction(
    () =>
      !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
      (!!document.querySelector('[data-resolved]') && !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]')) ||
      /No fixed-length/.test(document.querySelector('main')?.textContent ?? ''),
    null,
    { timeout: 15000 },
  ).catch(async (e) => {
    // Slice 3 (Codex 20): Batches drawn but no chart is a fact the comparison reports, not a failure to read.
    if (!(await page.evaluate(() => !!document.querySelector('[data-resolved] table.batches-table')))) throw e
  })
  // The rack column, while the rack chart is on (slice 4 task 5): its bars drawn, or the line in place of them.
  if (/[?&]rackview=show/.test(url))
    await page.waitForFunction(() => !!document.querySelector('[data-rack]:not([aria-busy]) [data-slot="bar-chart"] svg, [data-rack] [data-rack-empty]'), null, { timeout: 15000 }).catch(() => {})
  // The kit lays the chart out again once its fonts are in.
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
}

/** What the page resolved, the chart's blob, the head, the SLO marks of the chart, and the Power and cost fields. @param {Page} page */
async function readNewBasics(page) {
  const basics = await page.evaluate(() => {
    const resolved = document.querySelector('[data-resolved]')
    const host = /** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))
    const svg = host?.querySelector('svg')
    const card = host?.closest('[data-slot="card"]')
    // A run named in the caption's first line (B2 task 7, L11; line 2's runs, in its order): the link's text, and the
    // text after it up to " vs " or the line's end (" · furiosa-llm 2026.4.0").
    const two = card?.querySelector('[data-chart-caption] [data-caption="compared"]')
    const named = [...(two?.querySelectorAll('a') ?? [])].map((a) => {
      let after = ''
      for (let n = a.nextSibling; n && n.nodeName !== 'A'; n = n.nextSibling) after += n.textContent ?? ''
      return { text: a.textContent ?? '', after: (/^ · (.*?)(?: vs | → |\. |\.$|$)/.exec(after)?.[1] ?? '').trim(), href: a.getAttribute('href') ?? '' }
    })
    return {
      resolved: resolved ? JSON.parse(resolved.getAttribute('data-resolved') ?? 'null') : null,
      main: document.querySelector('main')?.textContent ?? '',
      chart: host
        ? {
            facts: JSON.parse(host.dataset.facts ?? '{}'),
            guides: svg?.querySelectorAll('.ui-pareto-chart-guide').length ?? 0,
            arrows: svg?.querySelectorAll('.ui-pareto-chart-arrow').length ?? 0,
            numbers: [...(svg?.querySelectorAll('.ui-pareto-chart-multiplier') ?? [])].map((t) => t.textContent),
            // The X and Y axis titles as the kit writes them (slice 4).
            axisTitles: [...(svg?.querySelectorAll('.ui-pareto-chart-axis-title') ?? [])].map((t) => t.textContent ?? ''),
            // The y ticks as drawn: each one's value and the baseline it sits at (slice 4 task 3, Codex 11).
            yTicks: [...(svg?.querySelectorAll('.ui-pareto-chart-tick[text-anchor="end"]') ?? [])].map((t) => ({
              at: Number(t.getAttribute('y')),
              value: Number((t.textContent ?? '').replace(/,/g, '')),
            })),
          }
        : null,
      // The caption's run links (lines 1-3, the figures and the multiple are the blob's: readBasis below).
      head: card ? { named } : null,
      // Slice 3: the chart's visible line names (on the lines, or the legend the kit falls back to), the warning for
      // ticked runs that cannot be drawn, and the Pick runs… list (every row, folded or not).
      drawnChart: !!host?.querySelector('[data-slot="pareto-chart"] svg'),
      names: [...(svg?.querySelectorAll('.ui-pareto-chart-name, [class*="legend-name"]') ?? [])].map((t) => t.textContent ?? ''),
      gone: [...document.querySelectorAll('main [data-slot="alert"]')].map((a) => a.textContent ?? '').join(' '),
      // Slice 4 task 5: the rack column (D59, D80): its blob, heading, lines, the line in place of the bars, and the
      // bars' names and values as the kit wrote them.
      rack: (() => {
        const col = /** @type {HTMLElement | null} */ (document.querySelector('[data-rack]'))
        if (!col) return null
        // The narrow no-break space each number and its unit are joined by on the page, read as a space (B2 task 6):
        // the words are compared here, the space by browser-checks' explorer-units.
        const words = (/** @type {string} */ t) => t.replace(/\u202F/g, ' ')
        return {
          facts: JSON.parse(col.dataset.rack ?? 'null'),
          heading: words(col.querySelector('h3')?.textContent ?? '') || null,
          lines: [...col.querySelectorAll('[data-rack-line]')].map((l) => words(l.textContent ?? '')),
          empty: words(col.querySelector('[data-rack-empty]')?.textContent ?? '') || null,
          labels: [...col.querySelectorAll('.ui-bar-chart-label')].map((t) => t.textContent ?? ''),
          values: [...col.querySelectorAll('.ui-bar-chart-value')].map((t) => t.textContent ?? ''),
        }
      })(),
      // Slice 4 task 7: the formula panel (D65) as the reader sees it, and the chart's words when it draws nothing.
      formula: (() => {
        const card = [...document.querySelectorAll('[data-slot="card"]')].find((c) => c.querySelector('h2')?.textContent === 'Cost (TCO) or custom metric')
        if (!card) return null
        const field = (/** @type {string} */ label) => {
          const l = [...card.querySelectorAll('label')].find((x) => x.textContent === label)
          return /** @type {HTMLInputElement | null} */ (l?.htmlFor ? document.getElementById(l.htmlFor) : null)?.value ?? null
        }
        const group = (/** @type {string} */ label) => {
          const item = [...card.querySelectorAll('dt')].find((d) => d.textContent === label)?.parentElement
          return [...(item?.querySelectorAll('dd code') ?? [])].map((c) => c.textContent ?? '')
        }
        return {
          name: field('Name'),
          formula: field('Formula · y ='),
          validity: card.querySelector('[data-formula-validity]')?.textContent ?? null,
          params: group('Parameters'),
          pointValues: group('Point values'),
          functions: group('Functions'),
          heads: [...card.querySelectorAll('thead th')].map((t) => t.textContent ?? ''),
          rows: [...card.querySelectorAll('tr[data-params]')].map((tr) => ({
            label: tr.querySelector('td')?.textContent ?? '',
            fields: [...tr.querySelectorAll('input[data-param]')].map((i) => ({ key: i.getAttribute('data-param') ?? '', value: /** @type {HTMLInputElement} */ (i).value, name: i.getAttribute('aria-label') ?? '' })),
          })),
          note: card.querySelector('.formula-panel-note')?.textContent ?? null,
        }
      })(),
      chartEmpty: svg?.querySelector('.ui-pareto-chart-empty')?.textContent ?? null,
      // Feedback round 1 task 6 (F14): the method note's lines as its panel holds them, closed (textContent), each
      // number's narrow no-break space read as a space; none where no note is drawn.
      method: [...(card?.querySelectorAll('[data-method-lines] .method-note-body > *') ?? [])].map((l) => (l.textContent ?? '').replace(/[\u00A0\u202F]/g, ' ')),
      // Slice 4 task 9: the lines under the chart, each with its kind (the text-only line, the colour line).
      notes: [...(card?.querySelectorAll('[data-chart-note]') ?? [])].map((n) => ({ kind: /** @type {HTMLElement} */ (n).dataset.chartNote ?? '', text: n.textContent ?? '' })),
      list: [...document.querySelectorAll('.run-list [data-run]')].map((row) => ({
        run: /** @type {HTMLElement} */ (row).dataset.run ?? '',
        checked: !!(/** @type {HTMLInputElement | null} */ (row.querySelector('input[type="checkbox"]'))?.checked),
      })),
    }
  })
  // The basis lines (B2 task 2, plan L13): read from the blob on the chart's host, each line's parts joined, so every
  // value digested is the string or list it was. What the head and the caption draw must be the blob's (B2 task 7,
  // `basisDiffers`, compared in compareExplorer: a fact only when it is not, so the record stays as it was).
  const basis = await readBasis(page)
  const head = basics.head && basis ? { title: basis.lines[0], two: basis.lines[1], three: basis.lines[2], multiple: basis.multiple, figures: basis.figures, named: basics.head.named } : null
  const basisDiffers = basics.head && basis ? basis.differs : []
  // Power and cost (feedback round 1 task 3, F11): a plain card, always open; nothing to open first. Its rows read as
  // drawn: each label, its field's figure and the unit after it, and whether every row is drawn (none hidden in a
  // closed fold); the server figures and rack power from their fields (the round plan's Codex review, #2: the figures
  // keep their own comparisons, read without the fold).
  /** @type {{ open: boolean, rows: { label: string, value: string, unit: string }[], fields: Record<string, string>, rack: string | null }} */
  const power = await page.evaluate(() => {
    const card = document.querySelector('.control-groups-card[data-group="power"]')
    const rows = [...(card?.querySelectorAll('.ui-field') ?? [])].flatMap((f) => {
      const label = f.querySelector('label')
      const input = /** @type {HTMLInputElement | null} */ (label?.htmlFor ? document.getElementById(label.htmlFor) : null)
      return label && input && input.tagName === 'INPUT' ? [{ label: label.textContent ?? '', value: input.value, unit: f.querySelector('.server-power-unit')?.textContent ?? '', drawn: f.checkVisibility() && !f.closest('[inert]') }] : []
    })
    /** @type {Record<string, string>} */
    const fields = {}
    for (const r of rows) if (['RNGD', 'RTX PRO 6000', 'H100', 'H200'].includes(r.label)) fields[r.label] = r.value
    return {
      open: rows.length > 0 && rows.every((r) => r.drawn),
      rows: rows.map(({ label, value, unit }) => ({ label, value, unit })),
      fields,
      rack: rows.find((r) => r.label === 'Rack power')?.value ?? null,
    }
  })
  return { ...basics, head, basisDiffers, power }
}

/** The Batches table as shown: columns (run, name, sub, link), rows (batch, cells), and the line of failed batches. @param {Page} page */
async function readBatches(page) {
  return page.evaluate(() => {
    const table = document.querySelector('table.batches-table')
    if (!table) return null
    return {
      label: table.getAttribute('aria-label'),
      columns: [...table.querySelectorAll('thead th[data-run]')].map((th) => ({
        run: th.getAttribute('data-run') ?? '',
        name: th.querySelector('a')?.textContent ?? '',
        sub: th.querySelector('.batches-sub')?.textContent ?? '',
        href: th.querySelector('a')?.getAttribute('href') ?? '',
      })),
      rows: [...table.querySelectorAll('tbody tr[data-batch]')].map((tr) => ({
        batch: tr.querySelector('th')?.textContent ?? '',
        cells: [...tr.querySelectorAll('td.batches-num')].map((td) => td.textContent ?? ''),
      })),
      failed: document.querySelector('[data-batches-failed]')?.textContent ?? null,
      // Slice 4: the metric chips by metric, and the "More" button, as the reader sees them.
      chips: Object.fromEntries(
        [...(table.closest('[data-slot="card"]')?.querySelectorAll('[data-slot="toggle-group-item"][data-value]') ?? [])].map((b) => [b.getAttribute('data-value') ?? '', b.textContent ?? '']),
      ),
      more: table.closest('[data-slot="card"]')?.querySelector('.batches-more')?.textContent ?? null,
    }
  })
}

/**
 * The new page at an address: basics, and the Batches table for each metric (set through the address's `table` key,
 * which replaces the address and changes nothing else).
 * @param {Page} page @param {string} base @param {string} hash @param {{ id: string, label: string }[] | null} metrics
 */
async function readNew(page, base, hash, metrics) {
  await openNew(page, base + hash)
  const basics = await readNewBasics(page)
  /** @type {Record<string, any>} */
  const batches = {}
  if (metrics && basics.chart) {
    for (const m of metrics) {
      await page.evaluate((id) => {
        const [p, q = ''] = location.hash.split('?')
        const s = new URLSearchParams(q)
        s.set('table', id)
        location.hash = `${p}?${s}`
      }, m.id)
      await page.waitForFunction(
        // A total read per 8-card server is named so (D56; slice 4 task 2).
        (label) =>
          [`Batches · ${label}`, `Batches · ${label} · per 8-card server`].includes(document.querySelector('table.batches-table')?.getAttribute('aria-label') ?? '') ||
          /No run to show/.test(document.querySelector('main')?.textContent ?? ''),
        m.label,
        { timeout: 5000 },
      )
      batches[m.id] = await readBatches(page)
    }
  }
  return { ...basics, batches }
}

// ---- comparing ---------------------------------------------------------------------------------------------------

const sameList = (/** @type {unknown} */ a, /** @type {unknown} */ b) => JSON.stringify(a) === JSON.stringify(b)
const sameSet = (/** @type {unknown[]} */ a, /** @type {unknown[]} */ b) => a.length === b.length && a.every((x) => b.includes(x))
// "FURIOSA RNGD ×4 tp2-dp2 furiosa-llm 2026.4.0" (old legend) and "RNGD ×4 tp2-dp2" + "furiosa-llm 2026.4.0" (new): the
// hardware, count, layout, backend and version, in words, without the vendor.
// The old legend's image tokens after a run's name on Image + text (explorer.js:273, :432).
const IMAGE_TOK = / · (\d+) image tok$/
const identity = (/** @type {string} */ s) => s.replace(/ · /g, ' ').replace(/^(FURIOSA|NVIDIA) /, '').replace(/\s+/g, ' ').trim()
// The settings of a link's target, kw_ keys apart.
const target = (/** @type {string} */ href) => {
  const all = [...new URLSearchParams(href.split('?')[1] ?? '')]
  return {
    page: href.split('?')[0],
    rest: Object.fromEntries(all.filter(([k]) => !k.startsWith('kw_'))),
    kw: Object.fromEntries(all.filter(([k]) => k.startsWith('kw_'))),
  }
}
// "RNGD 3 kW, RTX PRO 6000 6.5 kW" anywhere in a text, or with a ":" after each name (Codex on layout task 4, L7), as name → figure.
const powerPairs = (/** @type {string | null | undefined} */ text) =>
  Object.fromEntries([...(text ?? '').matchAll(/(RNGD|RTX PRO 6000|H100|H200):? ([\d.]+) kW/g)].map((m) => [m[1], m[2]]))
const FAMILY_OF_KEY = /** @type {Record<string, string>} */ ({ kw_rngd: 'RNGD', kw_rtx: 'RTX PRO 6000', kw_h100: 'H100', kw_h200: 'H200' })
// "3 Nov 2026": a stamp's UTC day by the platform's date formatting, not basis.ts's (a stamp with no offset is UTC).
const ukDay = (/** @type {string | null} */ stamp) => {
  if (!stamp) return null
  const t = Date.parse(/T[^Z+-]*$/.test(stamp) ? `${stamp}Z` : stamp)
  // Node's en-GB short month for September is "Sept"; the page writes "Sep", as every other month's three letters.
  return Number.isNaN(t) ? null : new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).replace('Sept', 'Sep')
}
// The failed batches in the line under the table: run name → batch → reason. "RTX PRO 6000 ×4 failed at b1, b2 and
// b64: more than 5% of requests failed."
const failedIn = (/** @type {string | null} */ line) => {
  /** @type {Record<string, Record<string, string>>} */
  const out = {}
  for (const m of (line ?? '').matchAll(/(?:^|\. )(.+?) failed at ((?:b\d+(?:, | and )?)+): (.+?)\.(?= [^ ]+ ×| ?$)/g)) {
    const [, name = '', list = '', reason = ''] = m
    for (const b of list.split(/, | and /)) (out[name] ??= {})[b] = reason
  }
  return out
}
// The failure line's entry for a Batches column: by its name, or by a name told apart from the others (D47: "RNGD ×4
// · 2026.4.0" for the column "RNGD ×4" whose second line is "furiosa-llm 2026.4.0").
const failedOf = (/** @type {Record<string, Record<string, string>>} */ fails, /** @type {{ name: string, sub: string }} */ col) => {
  if (fails[col.name]) return fails[col.name]
  const words = identity(`${col.name} ${col.sub}`).split(' ')
  const key = Object.keys(fails).find((k) => k.startsWith(col.name) && identity(k).split(' ').every((w) => words.includes(w)))
  return key ? fails[key] : undefined
}

/**
 * Compares one old page with one new page. `ctx` carries the link and the facts the precise accepted rules need.
 * @param {Facts} old @param {Facts} now
 * @param {{ name: string, newHash: string, index: { runs: { id: string, n: number, date: string | null, hw?: string }[], generated: string },
 *   view: string, s3?: Slice3Context }} ctx
 * @returns {{ found: Found[], counted: number, notes: string[] }}
 */
function compareExplorer(old, now, ctx) {
  /** @type {Found[]} */
  const found = []
  /** @type {string[]} */
  const notes = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted | undefined} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  const r = now.resolved
  const name = ctx.name
  const oldDefault = name.startsWith('fresh,') || name.startsWith('a ticked run of this model with no points') || name.startsWith('a ticked run id that no longer exists')
  if (!r) {
    fact('resolved', 'the old page', 'nothing resolved', false)
    return { found, counted, notes }
  }
  fact('tasks', old.tasks, r.tasks, sameList(old.tasks, r.tasks))
  fact('task', old.task, r.task, old.task === r.task)
  // The old Embedding and Rerank page (embed.js) is slice 8's: only the task is compared there.
  if (!old.models) {
    notes.push('Embedding/Rerank page: task only (not rebuilt)')
    return { found, counted, notes }
  }
  const setOk = sameSet(old.models, r.models)
  fact('models (as a set)', old.models.length, r.models.length, setOk)
  if (setOk && !sameList(old.models, r.models)) fact('model order', 'by name', 'featured first, then by family', false, A.modelOrder)
  fact('model', old.model, r.model, old.model === r.model)
  const oldShapes = old.shapes.map((/** @type {{ value: string }} */ s) => s.value)
  fact('shapes', oldShapes, r.shapes, sameList(oldShapes, r.shapes))
  fact('shape', old.shape, r.shape, old.shape === r.shape)
  fact('x', old.x, r.x, old.x === r.x)
  fact('y', old.y, r.y, old.y === r.y)
  // The SLO the old page uses (explorer.js:260), read in the page by the same rule as its Summary reader.
  fact('slo', old.tpsPerKwAtSloSlo, r.slo, old.tpsPerKwAtSloSlo === r.slo)
  fact('Batches metric', old.tableMetric, r.table, old.tableMetric === r.table)
  fact('view', ctx.view, r.view, ctx.view === r.view)

  // Rack power (Codex 11): the old field where it shows, and the old rule on every address (15, or a rack above zero).
  const askedRack = Number(parseAddress(ctx.newHash).settings.rack)
  const wantRack = String(askedRack > 0 ? askedRack : 15)
  fact('rack power (the old rule: 15 kW, or a rack above zero)', wantRack, now.power.rack, now.power.rack === wantRack)
  if (old.rackShown !== null && old.rackShown !== undefined) fact('rack power (old field)', old.rackShown, now.power.rack, Number(old.rackShown) === Number(now.power.rack))
  // Power and cost always open (feedback round 1 task 3, F11; the round plan's Codex review, #2): it replaces the closed
  // line's fact, which the fold took with it. The rows as F11 sets them: the four server rows in the fields' order, then
  // rack power, each figure followed by "kW", every row drawn. The figures themselves are compared above (rack power)
  // and below (each server power field the old page shows).
  const wantRows = { open: true, rows: ['RNGD', 'RTX PRO 6000', 'H100', 'H200', 'Rack power'].map((label) => `${label}: kW`) }
  const isRows = { open: now.power.open, rows: now.power.rows.map((/** @type {{ label: string, unit: string }} */ r) => `${r.label}: ${r.unit}`) }
  fact('Power and cost: always open, four server rows then rack power, each figure followed by "kW" (F11)', wantRows, isRows, JSON.stringify(wantRows) === JSON.stringify(isRows))
  // Server power: every field the old page shows has the same figure in the new one.
  for (const [key, value] of Object.entries(/** @type {Record<string, string>} */ (old.serverPower ?? {}))) {
    const family = FAMILY_OF_KEY[key] ?? key
    fact(`server power ${family}`, value, now.power.fields[family], Number(value) === Number(now.power.fields[family]))
  }

  // Codex 20: a chart wherever the old page drew a run (slice 3; slice 2's links keep their note).
  if (ctx.s3 && (old.shown ?? []).length > 0) fact('a chart is drawn (Codex 20)', 'a chart', now.drawnChart ? 'a chart' : 'none', now.drawnChart)
  if (!now.chart) {
    notes.push(`no chart on the new page: ${(/([^.]*is not rebuilt yet\.)/.exec(now.main) ?? [])[1] ?? 'nothing drawn'}`)
    return { found, counted, notes }
  }
  // B2 task 2: the lines are read from the blob. The visible check beside it (the plan's Codex review, #4-#9; task 7):
  // the head and the caption as drawn are the blob's, as harness.mjs basisDiffers says: the title is the chart's Y axis,
  // line 1 the address's, the caption line 2's words with its figure exactly where the chart shows none, its run links
  // line 2's in order, line 3 word for word. Counted only when it is not, so a passing record is unchanged.
  if (now.head) BASIS_CHECKED.heads++
  if (now.basisDiffers.length) fact('the head and the caption as drawn are the basis lines\' blob (B2 task 7)', 'the blob', now.basisDiffers, false)
  /** @type {{ series: { run: string, name: string, points: [number, number, number][] }[], multiple: number | null, lead?: string, against?: string, callout?: { at: number, against?: string, ratio?: Record<string, number> } }} */
  const f = now.chart.facts
  // The text-only lines (D69, slice 4 task 9) are not runs drawn: compareImage compares them.
  const runSeries = f.series.filter((s) => !(/** @type {any} */ (s).textOnly))
  const newRuns = runSeries.map((s) => s.run)
  const runN = (/** @type {string} */ id) => ctx.index.runs.find((x) => x.id === id)?.n ?? NaN

  // The runs drawn.
  const runsSame = sameSet(newRuns, old.shown)
  const s3 = ctx.s3
  const extraRemeasured = !!s3 && old.shown.every((/** @type {string} */ id) => newRuns.includes(id)) && newRuns.filter((id) => !old.shown.includes(id)).every((id) => s3.remeasured(id))
  fact('runs drawn', old.shown, newRuns, runsSame, !runsSame && oldDefault && newRuns.every((id) => old.shown.includes(id)) ? A.oldDefault : !runsSame && extraRemeasured ? A.remeasured : undefined)
  // Each run's hardware, count, layout, backend and version: the old legend's words against the new caption's (B2 task
  // 7; the header's until then) and the Batches column head's.
  const oldLink = (/** @type {string} */ id) => old.runLinks.find((/** @type {{ href: string }} */ l) => target(l.href).rest.id === id)
  for (const [i, id] of newRuns.entries()) {
    const o = oldLink(id)
    if (!o) continue
    const named = now.head.named[i]
    // A hand-picked count the model lacks is drawn as the nearest and said with the run, "RNGD ×8 (×16 not measured)"
    // (designer, 13 Dec): the note is checked on its own against the count the link asked for, then left out of the
    // run's words. No note where nothing was swapped.
    const SWAP = / \(×(\d+) not measured\)/
    const askedAll = parseAddress(ctx.newHash).settings
    const handAsked = askedAll.counts === 'hand' ? askedAll[id.startsWith('RNGD') ? 'rn' : 'gn'] : undefined
    const noteWanted = handAsked !== undefined && Number(handAsked) !== runN(id) ? String(Number(handAsked)) : 'none'
    const noteShown = SWAP.exec(named?.text ?? '')?.[1] ?? 'none'
    fact(`run ${i + 1}: a swapped hand-picked count said in the caption (13 Dec)`, noteWanted, noteShown, noteWanted === noteShown)
    const headWords = named ? identity(`${named.text.replace(SWAP, '')} ${named.after}`) : null
    // Image + text (slice 4 task 9): the old legend ended a run's name with its image tokens ("· 280 image tok"); the
    // new page names them in line 3 (D67). Compared without them, once the figure is the blob's (A.imageTokenNames).
    const oldTok = IMAGE_TOK.exec(o.text)
    const tokSame = !oldTok || Number(oldTok[1]) === (/** @type {any} */ (f).imageTokens?.[id] ?? null)
    const oldText = o.text.replace(IMAGE_TOK, '')
    // Codex 15: a name gains the measured day where two shown runs would read alike (slice 3 task 3).
    const apart = (/** @type {string | null} */ words) => !!s3 && words === `${identity(o.text)} measured ${s3.dayOf(id)}`
    // Across releases names releases in line 2, not runs: compared in compareSlice3.
    const tokAccepted = (/** @type {string | null} */ words) => (oldTok && tokSame && identity(oldText) === words ? A.imageTokenNames : undefined)
    if (ctx.view !== 'releases') fact(`run ${i + 1}: hardware, count, backend, version (caption)`, identity(o.text), headWords, identity(o.text) === headWords, apart(headWords) ? A.namesApart : tokAccepted(headWords))
    const col = now.batches[r.table]?.columns?.find((/** @type {{ run: string }} */ c) => c.run === id)
    const colWords = col ? identity(`${col.name} ${col.sub}`) : null
    fact(`run ${i + 1}: hardware, count, backend, version (Batches head)`, identity(o.text), colWords, identity(o.text) === colWords, apart(colWords) ? A.namesApart : tokAccepted(colWords))
    // Where each run's link leads: the old legend's target, plus (accepted) the address's kw_ keys.
    const kwAsked = Object.fromEntries(Object.entries(parseAddress(ctx.newHash).settings).filter(([k]) => k.startsWith('kw_')))
    for (const [where, href] of /** @type {const} */ ([['caption', named?.href ?? ''], ['Batches head', col?.href ?? '']])) {
      if (where === 'caption' && ctx.view === 'releases') continue
      const a = target(o.href), b = target(href)
      if (b.page === '#explorer' && b.rest.drawer !== undefined) {
        // Slice 3 task 9: the run's name opens the drawer on this page.
        const drawerSame = b.rest.drawer === a.rest.id && a.page === '#run' && a.rest.scen === now.resolved?.shape
        fact(`run ${i + 1} link (${where})`, o.href, href, false, drawerSame ? A.drawerLink : undefined)
        continue
      }
      const same = a.page === b.page && sameList(a.rest, b.rest)
      const kwOnly = same && sameList(a.kw, {}) && sameList(b.kw, kwAsked) && Object.keys(kwAsked).length > 0
      fact(`run ${i + 1} link (${where})`, o.href, href, same && sameList(a.kw, b.kw), kwOnly ? A.kwKeys : undefined)
    }
  }
  // The dates and "data as of", against the index.
  const datesPart = now.head.three.split(' · ')[0] ?? ''
  // Across releases writes more than two days as a span, oldest to newest (slice 3 task 4): its ends are compared.
  const stamps = newRuns.map((id) => ctx.index.runs.find((x) => x.id === id)?.date ?? null).filter((x) => x !== null).sort()
  const span = ctx.view === 'releases' && stamps.length > 2 ? [stamps[0], stamps[stamps.length - 1]] : null
  if (span) {
    const [a, b] = span.map((t) => ukDay(t) ?? '')
    const [da, ma, ya] = (a ?? '').split(' ')
    const want = ya === (b ?? '').split(' ')[2] ? `${da} ${ma} to ${b}` : `${a} to ${b}`
    fact('measured days, as a span (Across releases)', want, datesPart, datesPart.endsWith(want))
  } else
  for (const id of newRuns) {
    const day = ukDay(ctx.index.runs.find((x) => x.id === id)?.date ?? null)
    const [d, mon, year] = (day ?? '').split(' ')
    const ok = day ? datesPart.includes(`${d} ${mon}`) && datesPart.includes(String(year)) : /no date recorded|No date/.test(datesPart)
    fact(`measured date of ${id.slice(0, 24)}…`, day, datesPart, ok)
  }
  fact('data as of', ukDay(ctx.index.generated), now.head.three, now.head.three.includes(`data as of ${ukDay(ctx.index.generated)}`))

  // The method note (feedback round 1 task 6, F14; question 10): the old page's folded description, whole, in the
  // portal's names (src/domain/explorer/method-words.testing.ts inPortalWords), against the note's lines joined. Where
  // the runs drawn differ by an accepted difference, the runs sentence follows them and the rest must still be equal;
  // where kw_other names a hardware, that figure is the only addition.
  {
    const want = typeof old.folded === 'string' ? NOTE_WORDS.inPortalWords(old.folded) : null
    const is = now.method.length ? now.method.join(' ') : null
    const same = want === is
    /** @type {Accepted | undefined} */
    let accepted
    if (!same && want !== null && is !== null) {
      const runsAccepted = found.some((x) => x.fact === 'runs drawn' && (x.accepted === A.oldDefault || x.accepted === A.remeasured))
      const kw = Number(parseAddress(ctx.newHash).settings.kw_other)
      const others = newRuns.map((id) => ctx.index.runs.find((x) => x.id === id)?.hw ?? '').filter((hw) => hw && !/RNGD|RTX|H100|H200/.test(hw))
      const added = kw > 0 ? [...new Set(others.map((hw) => `, ${hw.replace(/-/g, ' ')}: ${kw} kW`))].join('') : ''
      const withOthers = added ? want.replace(/(Per-device throughput scaled to 8-card server power, [^.]*(?:\.\d[^.]*)*)\./, `$1${added}.`) : want
      if (added && withOthers === is) accepted = A.noteKwOther
      else if (runsAccepted) {
        // The runs sentence and the server power sentence follow the runs drawn (the accepted differences' own
        // reasons), each checked against what the runs drawn say in the reference index, not against the note itself
        // (tooling task 2b; the round's Codex code review #5: masked whole, any words passed); the rest is word for word.
        const drawn = /** @type {{ hw: string, n: number, layout?: string, ver: string }[]} */ (newRuns.map((id) => /** @type {any} */ (ctx.index.runs.find((x) => x.id === id))).filter((r) => r !== undefined))
        // Each family's server power where the old note does not name it: the old page's field when it shows one, else
        // the address's kw_<family>, else the old viewer's own default (its common.js SERVER_KW).
        const settings = /** @type {Record<string, string>} */ (parseAddress(ctx.newHash).settings)
        const fields = Object.fromEntries(
          Object.entries(FAMILY_OF_KEY).map(([k, family]) => [family, /** @type {Record<string, string>} */ (old.serverPower ?? {})[k] ?? settings[k] ?? OLD_SERVER_KW()[k.slice(3)]]).filter(([, v]) => v !== undefined),
        )
        if (drawn.length === newRuns.length && noteFollowsRuns(withOthers, is, drawn, NOTE_WORDS, kw, fields)) accepted = A.noteRuns
      }
    }
    fact(NOTE_FACT, want, is, same, accepted)
  }

  // Every plotted point, unrounded (Codex 1): batch exactly, x and y within the tolerance.
  for (const s of runSeries) {
    const o = old.curves.find((/** @type {{ run: string }} */ c) => c.run === s.run)
    // A run with no point to plot is no curve on either page (the old chart keeps only curves with points).
    if (!o) {
      fact(`points of ${s.name}`, 'no curve', s.points.length, s.points.length === 0, s3?.remeasured(s.run) && !old.shown.includes(s.run) ? A.remeasured : undefined)
      continue
    }
    const op = o.points.map((/** @type {[string, number, number, number]} */ [, b, x, y]) => [b, x, y])
    fact(`batches plotted, ${s.name}`, op.map((/** @type {number[]} */ p) => p[0]), s.points.map((p) => p[0]), sameList(op.map((/** @type {number[]} */ p) => p[0]), s.points.map((p) => p[0])))
    if (op.length !== s.points.length) continue
    const xOk = s.points.every((p, i) => close(p[1], op[i][1]))
    fact(`x plotted, ${s.name}`, op.map((/** @type {number[]} */ p) => p[1]), s.points.map((p) => p[1]), xOk)
    const yOk = s.points.every((p, i) => close(p[2], op[i][2]))
    fact(`y plotted, ${s.name}`, op.map((/** @type {number[]} */ p) => p[2]), s.points.map((p) => p[2]), yOk)
  }

  // The multiple. Old: the arrow's text and its unrounded figure (yAtX on the plotted values). New: the blob's
  // unrounded figure, basis line 2's text (every export's; the screen's caption writes it only where the chart shows
  // none, B2 task 7), the arrow's text, and the ratio handed to the chart (Codex 3).
  const text = f.multiple === null ? null : `${f.multiple.toFixed(1)}×`
  const headText = now.head.multiple
  const arrowText = now.chart.numbers.length ? now.chart.numbers.join(' ') : null
  /** @param {string | null} n */
  const multipleAccepted = (n) =>
    oldDefault && old.multipleText === null ? A.oldDefault
    : s3?.rngdReference && old.multipleText === null ? A.rngdReference
    : s3 && s3.remeasured(f.lead ?? '') && !old.shown.includes(f.lead) && old.multipleText === null ? A.remeasured
    : undefined
  if (ctx.view !== 'releases') fact('multiple, basis line 2', old.multipleText, headText, headText === old.multipleText, multipleAccepted(headText) ?? (r.x === 'conc' && headText === text && old.multipleText === null ? A.concHeader : undefined))
  fact('multiple, arrow', old.multipleText, arrowText, arrowText === old.multipleText, multipleAccepted(arrowText))
  if (typeof old.multiple === 'number' && f.multiple !== null) fact('multiple, unrounded', old.multiple, f.multiple, close(f.multiple, old.multiple))
  // One multiple: wherever both show, the arrow's number is basis line 2's.
  if (arrowText !== null && headText !== null) fact('the arrow\'s number is basis line 2\'s', headText, arrowText, headText === arrowText)
  // The ratio handed to the chart is the portal's figure (Codex 3): present whenever the chart writes a number, and
  // whenever there is a multiple on TPS / User for a metric that has one.
  const ratio = f.callout?.ratio?.[String(f.callout.at)]
  if (arrowText !== null || (f.multiple !== null && r.x === 'tps_user')) fact('callout.ratio is the portal\'s multiple', f.multiple, ratio ?? null, ratio !== undefined && ratio === f.multiple)
  // The side not measured.
  const oldSide = old.notMeasured ? (/multiplier: RNGD was not measured/.test(old.notMeasured) ? 'RNGD' : 'the other run') : null
  const said = /No multiple: (.*?) was not measured at ([\d.]+) tok\/s per user\./.exec(now.head.two)
  // On a custom Y the new line says why a measured run has no value (task 13): a parameter it lacks names the run; a
  // formula that does not read names none, where the old page named RNGD first, as when neither side has a value.
  const gap = /No multiple: (?:(the formula is not valid)|(.*?) has no value for parameters? )/.exec(now.head.two)
  const named = said ? said[1] : gap ? (gap[1] ? 'RNGD' : gap[2]) : undefined
  const newSide = named === undefined ? null : (named ?? '').startsWith('RNGD') ? 'RNGD' : 'the other run'
  fact('side not measured at the SLO', oldSide, newSide, oldSide === newSide && (!said || Number(said[2]) === old.tpsPerKwAtSloSlo), oldDefault && oldSide === null && old.multipleText === null ? A.oldDefault : undefined)
  // The SLO guide where the old page drew one (its SLO field shows, on TPS / User).
  const oldGuide = old.sloShown !== null && old.x === 'tps_user'
  // With the rack chart on, the old page stretched X to the SLO (Codex 8): no guide where no curve spans the SLO.
  const spans = f.series.some((x) => x.points.length > 0 && Math.min(...x.points.map((p) => p[1])) <= r.slo && Math.max(...x.points.map((p) => p[1])) >= r.slo)
  // A custom Y that draws nothing (a parameter missing, a broken formula, nothing above zero on a log axis): the old
  // chart drew its guide on an empty plot; the kit draws none without a curve (slice 4 task 7).
  const drawsNothing = r.y === 'custom' && f.series.every((x) => x.points.length === 0 || (/** @type {any} */ (f).yScale === 'log' && x.points.every((p) => !(p[2] > 0))))
  const guideAccepted = oldDefault ? A.oldDefault : r.slo === 1 || r.slo === 500 ? A.guideRange
    : drawsNothing && oldGuide && now.chart.guides === 0 ? A.customGuide
    : r.options?.rackview === 'show' && oldGuide && !spans && now.chart.guides === 0 ? A.rackGuideRange
    : ctx.view === 'releases' && !oldGuide ? A.releasesGuide
    : s3?.rngdReference && !oldGuide ? A.rngdReference
    : s3 && s3.remeasured(f.lead ?? '') && !old.shown.includes(f.lead) && !oldGuide ? A.remeasured
    : undefined
  fact('SLO guide', oldGuide, now.chart.guides > 0, oldGuide === now.chart.guides > 0, guideAccepted)
  // The server power sentence: the old caption's figures, against the header's line 3.
  const oldPower = powerPairs(old.serverPowerSentence)
  const newPower = powerPairs(now.head.three)
  const powerSame = sameList(oldPower, newPower)
  const subset = Object.entries(newPower).every(([k, v]) => oldPower[k] === v)
  const remeasuredPower = !!s3 && newRuns.some((id) => s3.remeasured(id) && !old.shown.includes(id)) && Object.entries(oldPower).every(([k, v]) => newPower[k] === v)
  fact('server power sentence', oldPower, newPower, powerSame, !powerSame && oldDefault && subset ? A.oldDefault : remeasuredPower ? A.remeasured : undefined)
  // Hardware of no known family given a power by kw_other (Codex 16; slice 4 task 5): line 3 names it, by its own name,
  // wherever the metric divides by server power or the rack chart reads it; the old caption never did.
  const otherKw = Number(parseAddress(ctx.newHash).settings.kw_other)
  const usesPower = r.y === 'tps_kw' || r.options?.rackview === 'show'
  const others = otherKw > 0 && usesPower
    ? [...new Set(newRuns.map((id) => /** @type {string | undefined} */ (ctx.index.runs.find((x) => x.id === id)?.hw)).filter((hw) => hw !== undefined && !/RNGD|H200|H100|RTX/.test(hw)))]
    : []
  for (const hw of /** @type {string[]} */ (others)) {
    const want = `${hw.replace(/-/g, ' ')} ${otherKw} kW`
    const inNew = ((now.head.three.split('server power: ')[1] ?? '').split(' · ')[0] ?? '').split(', ').includes(want)
    const inOld = (old.serverPowerSentence ?? '').includes(want)
    // The new page must name it; that the old caption did not is the accepted difference.
    fact(`server power of ${hw} (kw_other) named`, inOld ? want : 'not named', inNew ? want : 'not named', inNew && inOld, inNew ? A.kwOther : undefined)
  }

  // Batches: every metric, every row, every cell; an old greyed cell must be "failed" with the old title as reason.
  for (const [k, t] of Object.entries(/** @type {Record<string, { columns: string[], rows: { batch: string, cells: { text: string, failed?: string }[] }[] }>} */ (old.batches))) {
    const nt = now.batches[k]
    if (!nt) {
      fact(`Batches ${k}`, 'a table', 'none', false)
      continue
    }
    // Old columns are in the old legend's order (both iterate the runs shown, explorer.js:409, 430); the column head
    // names hardware, count, backend and version, without a layout.
    const oldCol = (/** @type {string} */ id) => {
      const i = old.runLinks.findIndex((/** @type {{ href: string }} */ l) => target(l.href).rest.id === id)
      // The old Batches head never carried the image tokens the old legend did (slice 4 task 9).
      const words = identity((old.runLinks[i]?.text ?? '').replace(IMAGE_TOK, '').replace(/ tp\d+-dp\d+/, ''))
      return i >= 0 && identity((t.columns[i] ?? '').replace(/^●\s*/, '')) === words ? i : -1
    }
    const newRows = nt.rows.map((/** @type {{ batch: string }} */ x) => x.batch)
    const oldRows = t.rows.map((x) => x.batch)
    // Old default links: the old table has a row for every batch any of its runs has; the new one for the pair's.
    const rowsOk = sameList(oldRows, newRows)
    fact(`Batches ${k}: rows`, oldRows, newRows, rowsOk, !rowsOk && oldDefault && newRows.every((/** @type {string} */ b) => oldRows.includes(b)) ? A.oldDefault : undefined)
    const fails = failedIn(nt.failed)
    for (const [j, col] of nt.columns.entries()) {
      const oi = oldCol(col.run)
      if (oi < 0) {
        fact(`Batches ${k}: column ${col.name}`, 'a column', 'not in the old table', false, s3?.remeasured(col.run) && !old.shown.includes(col.run) ? A.remeasured : undefined)
        continue
      }
      for (const [ri, row] of nt.rows.entries()) {
        const orow = t.rows.find((x) => x.batch === row.batch)
        const cell = orow?.cells[oi]
        const value = row.cells[j]
        const where = `Batches ${k}, ${col.name}, ${row.batch}`
        if (!cell) {
          fact(where, 'no row', value, false, oldDefault ? A.oldDefault : undefined)
          continue
        }
        if (cell.failed !== undefined) {
          const want = cell.failed === 'failed' ? 'no reason recorded' : cell.failed
          const got = failedOf(fails, col)?.[row.batch]
          fact(`${where} (failed)`, `${cell.text} [${cell.failed}]`, `${value} [${got}]`, false, value === 'failed' && got === want ? A.failed : undefined)
          continue
        }
        void ri
        fact(where, cell.text, value, cell.text === value)
      }
    }
  }
  return { found, counted, notes }
}

// ---- slice 3 (task 10) ---------------------------------------------------------------------------------------------

/**
 * What the slice 3 rules need beside the two pages, worked out from the site index and the old pages only.
 * @typedef {{ remeasured: (id: string) => boolean, dayOf: (id: string) => string | null, rngdReference: boolean,
 *   view: string, asked: Record<string, string>, expected?: Facts, releases?: Facts, atTpsUser?: Facts | null,
 *   onSite: (id: string) => boolean, run: (id: string) => any }} Slice3Context
 */

// The old viewer's version order (common.js:112-121): a pre-release before its release.
const verKey = (/** @type {string} */ v) => {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:(a|b|rc)(\d+))?/.exec(v) ?? []
  const pre = /** @type {Record<string, number>} */ ({ a: 0, b: 1, rc: 2 })[m[4] ?? '']
  return [+(m[1] ?? 0), +(m[2] ?? 0), +(m[3] ?? 0), pre === undefined ? 3 : pre, +(m[5] ?? 0)]
}
const cmpVer = (/** @type {string} */ a, /** @type {string} */ b) => {
  const x = verKey(a), y = verKey(b)
  for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return /** @type {number} */ (x[i]) - /** @type {number} */ (y[i])
  return 0
}
// D37: the metrics a change figure (and a multiple) is read for.
const WITH_FIGURE = ['tps_kw', 'out', 'tpw']
// Two decimals for the release change figures (question 2, taken), written independently of the portal's code.
const twoDecimals = (/** @type {number} */ v) => `${v.toFixed(2)}×`

/**
 * The slice 3 facts of one link: a chart wherever a run is drawn, the lead and the run read against, the order of the
 * chart's input and of Batches each on its own (Codex 20), Across releases' order from the index, its visible names and
 * its change figures, the multiple against an RNGD reference, the warning for IDs that cannot be drawn, and the list.
 * @param {Facts} old @param {Facts} now @param {Slice3Context} c
 * @returns {{ found: Found[], counted: number }}
 */
function compareSlice3(old, now, c) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted | undefined} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  // The warning for ticked IDs that cannot be drawn (D43): every ID of `on` that is not on the site is named, and no
  // ID that is drawn.
  const ticked = (c.asked.on ?? '').split('~').filter(Boolean)
  for (const id of ticked.filter((x) => !c.onSite(x))) fact(`the warning names ${id.slice(0, 32)}…`, 'dropped silently', now.gone.includes(id) ? 'named' : 'not named', false, now.gone.includes(id) ? A.goneWarning : undefined)
  const f = now.chart?.facts
  if (!f) return { found, counted }
  /** @type {string[]} */
  // The runs drawn: the text-only lines are compared in compareImage (slice 4 task 9).
  const series = f.series.filter((/** @type {{ textOnly?: unknown }} */ x) => !x.textOnly).map((/** @type {{ run: string }} */ x) => x.run)
  const heads = (now.batches[now.resolved?.table]?.columns ?? []).map((/** @type {{ run: string }} */ x) => x.run)
  for (const id of ticked.filter((x) => c.onSite(x) && series.includes(x))) fact(`the warning does not name ${id.slice(0, 32)}…, which is drawn`, 'not named', now.gone.includes(id) ? 'named' : 'not named', !now.gone.includes(id))
  // Codex 20: the order of Batches' heads, on its own, equals the order of the chart's input.
  fact('Batches heads in the chart\'s order (Codex 20)', series, heads, sameList(series, heads))

  if (c.view === 'releases') {
    const want = /** @type {string[]} */ (c.expected?.runs ?? [])
    const verOf = (/** @type {string} */ id) => c.run(id)?.ver ?? '?'
    fact('releases in the chart\'s input, newest first, from the index (Codex 20)', want, series, sameList(want, series))
    fact('releases in the Batches heads, newest first, from the index (Codex 20)', want, heads, sameList(want, heads))
    fact('releases as the old page draws them, in order', old.shown, series, sameList(old.shown, series))
    const versions = want.map(verOf)
    // A text-only line's name (Image + text) is its version and " · text only …", compared in compareImage.
    const visible = now.names.filter((/** @type {string} */ n) => !/ · text only /.test(n))
    fact('the chart\'s visible names are the versions, each once (D38)', [...versions].sort(), [...visible].sort(), sameList([...versions].sort(), [...visible].sort()))
    fact('the lead is the newest release', want[0] ?? null, f.lead ?? null, (want[0] ?? null) === (f.lead ?? null))
    fact('no arrow and no number on the chart (D38)', 0, now.chart.arrows + now.chart.numbers.length, now.chart.arrows + now.chart.numbers.length === 0)
    // Line 2 names releases: each version named links to the drawer on the drawn run of that version.
    const named = /** @type {{ text: string, href: string }[]} */ (now.head?.named ?? [])
    const bad = named.filter((l) => {
      const id = new URLSearchParams(l.href.split('?')[1] ?? '').get('drawer') ?? ''
      const run = c.run(id)
      // One release: the run in full, "RNGD ×8 · furiosa-llm 2026.4.0, the only release …" (slice 3 tasks 4, 5).
      const whole = run && want.length === 1 ? `RNGD ×${run.n}${run.layout ? ` ${run.layout}` : ''} · furiosa-llm ${run.ver}` : null
      return !series.includes(id) || !run || (l.text !== (run.layout ? `${run.ver} (${run.layout})` : run.ver) && l.text !== whole)
    })
    fact('line 2 names releases, each a link to its run\'s drawer', 'run names', named.map((l) => l.text), false, named.length > 0 && bad.length === 0 ? A.releasesNames : undefined)
    // The change figures (D37): newest over previous, newest over first (three or more releases), read by the old
    // page's own yAtX on its own points at TPS / User (Codex 6), only for the metrics with a figure.
    const reading = c.atTpsUser ?? old.atSlo
    const valueOf = (/** @type {string | undefined} */ id) => (id === undefined ? null : (reading?.values ?? []).find((/** @type {{ run: string }} */ v) => v.run === id)?.value ?? null)
    const y = now.resolved?.y
    const [newest, previous] = want
    const first = want.length >= 3 ? want[want.length - 1] : undefined
    const ratio = (/** @type {string | undefined} */ other) => {
      const a = valueOf(newest), b = valueOf(other)
      return other !== undefined && WITH_FIGURE.includes(y) && a !== null && b !== null && b > 0 ? a / b : null
    }
    const wantFrom = ratio(previous), wantSince = ratio(first)
    // The difference itself, once per link: the old Explorer has no such figure (each figure is compared below).
    if (wantFrom !== null || wantSince !== null) fact('release change figures in line 2', 'none on the old Explorer', [wantFrom, wantSince], false, A.releaseChange)
    const gotFrom = f.changes?.fromPrevious ?? null, gotSince = f.changes?.sinceFirst ?? null
    const near = (/** @type {number | null} */ a, /** @type {number | null} */ b) => (a === null || b === null ? a === b : close(b, a))
    fact('change from the previous release, unrounded, by the old reader', wantFrom, gotFrom, near(wantFrom, gotFrom))
    fact('change since the first release, unrounded, by the old reader', wantSince, gotSince, near(wantSince, gotSince))
    const wantTexts = [wantFrom, wantSince].filter((v) => v !== null).map((v) => twoDecimals(/** @type {number} */ (v)))
    fact('change figures as written in line 2, two decimals', wantTexts, now.head?.figures ?? [], sameList(wantTexts, now.head?.figures ?? []))
    // A release the figure needed that was not measured at the SLO is named.
    for (const [other, v] of /** @type {const} */ ([[previous, wantFrom], [first, wantSince]])) {
      if (other === undefined || v !== null || !WITH_FIGURE.includes(y)) continue
      const missing = [newest, other].filter((id) => valueOf(id) === null).map((id) => verOf(/** @type {string} */ (id)))
      const said = missing.every((ver) => new RegExp(`${ver.replace(/\./g, '\\.')}[^.]*(was|were) not measured`).test(now.head?.two ?? '') || new RegExp(`(from|since) ${ver.replace(/\./g, '\\.')}[^:]*: it was not measured`).test(now.head?.two ?? ''))
      fact(`a release not measured at the SLO is named (${missing.join(', ')})`, missing, now.head?.two ?? '', said)
    }
    // The old Releases page, where its figures can stand for these (Codex 5): the same runs, predecessor and ends,
    // a value from both readers, on TPS per kW.
    const rel = c.releases
    if (rel?.comparable?.step === 'yes') {
      const cell = rel.raw.cells.find((/** @type {{ version: string }} */ x) => x.version === verOf(/** @type {string} */ (newest)))
      fact('change from the previous release, against the old Releases page\'s step (Codex 5)', cell?.step ?? null, gotFrom, near(cell?.step ?? null, gotFrom))
      if (cell?.step != null) fact('…as written, against the old Releases page', twoDecimals(cell.step), now.head?.figures?.[0] ?? null, twoDecimals(cell.step) === now.head?.figures?.[0])
    }
    if (rel?.comparable?.total === 'yes' && first !== undefined) {
      fact('change since the first release, against the old Releases page\'s total (Codex 5)', rel.raw.total, gotSince, near(rel.raw.total, gotSince))
    }
    return { found, counted }
  }

  // "vs RTX PRO 6000" and Pick runs…: the order, the lead, the run read against.
  const shownOld = /** @type {string[]} */ (old.shown)
  const drawnOldOnly = series.filter((id) => shownOld.includes(id))
  const hwOf = (/** @type {string} */ id) => c.run(id)?.hw ?? ''
  const groups = [...new Set(shownOld.map(hwOf))]
  const grouped = groups.flatMap((hw) => shownOld.filter((id) => hwOf(id) === hw))
  const orderSame = sameList(shownOld, drawnOldOnly)
  fact('the chart\'s input in the old order', shownOld, drawnOldOnly, orderSame, !orderSame && sameList(grouped, drawnOldOnly) ? A.hwGroups : undefined)
  const extra = series.filter((id) => !shownOld.includes(id))
  if (extra.length) fact('runs drawn that the old page dropped', [], extra, false, extra.every((id) => c.remeasured(id)) ? A.remeasured : undefined)
  const leadOld = old.lead ?? null
  fact('the run a multiple is read from (lead)', leadOld, f.lead ?? null, leadOld === (f.lead ?? null), leadOld === null && c.remeasured(f.lead ?? '') ? A.remeasured : undefined)
  const againstOld = old.against ?? null
  fact('the run it is read against', againstOld, f.against ?? null, againstOld === (f.against ?? null), c.rngdReference && againstOld === null && f.against === c.asked.vs ? A.rngdReference : undefined)
  if (c.rngdReference) {
    const reading = c.atTpsUser ?? old.atSlo
    const v = (/** @type {string} */ id) => (reading?.values ?? []).find((/** @type {{ run: string }} */ x) => x.run === id)?.value ?? null
    const a = v(f.lead), b = v(f.against)
    const want = a !== null && b !== null && b > 0 ? a / b : null
    fact('the multiple against an RNGD reference, by the old reader on its points', want, f.multiple, want === null ? f.multiple === null : f.multiple !== null && close(f.multiple, want))
  }
  // The list (D40): every row a run the old list lists (or an older measurement ticked), in the old order within its
  // hardware; each run the old list has and the new one hides has a newer one shown (Newest only); the ticks are the
  // runs drawn.
  if (c.view === 'runs') {
    /** @type {string[]} */
    const oldIds = (old.candidates ?? []).map((/** @type {{ id: string }} */ x) => x.id)
    /** @type {{ run: string, checked: boolean }[]} */
    const rows = now.list
    for (const row of rows.filter((x) => !oldIds.includes(x.run))) fact(`a list row the old list does not have: ${row.run.slice(0, 32)}…`, 'not listed', 'listed', false, c.remeasured(row.run) && row.checked ? A.remeasured : undefined)
    const inOld = rows.map((x) => x.run).filter((id) => oldIds.includes(id))
    const byHw = [...new Set(inOld.map(hwOf))]
    const orderOk = byHw.every((hw) => sameList(inOld.filter((id) => hwOf(id) === hw), oldIds.filter((id) => inOld.includes(id) && hwOf(id) === hw)))
    fact('the list in the old order within each hardware', oldIds, inOld, orderOk)
    const hidden = oldIds.filter((id) => !inOld.includes(id))
    const key = (/** @type {any} */ r) => `${r.hw}|${r.n}|${r.layout}|${r.backend}|${r.variant}`
    const covered = hidden.every((id) => {
      const r = c.run(id)
      return c.asked.newest !== 'off' && inOld.some((x) => key(c.run(x)) === key(r) && cmpVer(c.run(x).ver, r.ver) > 0)
    })
    if (hidden.length) fact(`runs the old list shows and Newest only hides (${hidden.length})`, hidden.length, 0, false, covered ? A.newestOnly : undefined)
    const tickedRows = rows.filter((x) => x.checked).map((x) => x.run)
    fact('the ticked rows are the runs drawn', [...series].sort(), [...tickedRows].sort(), sameList([...series].sort(), [...tickedRows].sort()))
  }
  return { found, counted }
}

/** The new page opened at an old address: what it resolved, against the old page's facts there. */
function compareOldAddress(/** @type {Facts} */ old, /** @type {Facts} */ now, /** @type {string} */ view) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  const r = now.resolved
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact: `old address: ${fact}`, old: o, new: n, accepted })
  }
  if (!r) return { found: [{ fact: 'old address: resolved', old: 'the old page', new: 'nothing', accepted: undefined }], counted: 1 }
  fact('task', old.task, r.task, old.task === r.task)
  if (!old.models) return { found, counted }
  fact('model', old.model, r.model, old.model === r.model)
  fact('shape', old.shape, r.shape, old.shape === r.shape)
  fact('x', old.x, r.x, old.x === r.x)
  fact('y', old.y, r.y, old.y === r.y)
  fact('slo', old.tpsPerKwAtSloSlo, r.slo, old.tpsPerKwAtSloSlo === r.slo)
  fact('view', view, r.view, view === r.view)
  for (const [key, value] of Object.entries(/** @type {Record<string, string>} */ (old.serverPower ?? {}))) {
    const family = FAMILY_OF_KEY[key] ?? key
    fact(`server power ${family}`, value, now.power.fields[family], Number(value) === Number(now.power.fields[family]))
  }
  return { found, counted }
}

// ---- slice 4 (task 2): Scale --------------------------------------------------------------------------------------

/**
 * The Scale facts of one link (D56; Codex 7, 19): the old page's own controls, axis title, Batches tiles and caption
 * (explorer-old.page.js facts4), against the new page's blob, axis title, Batches heads and line 2.
 * @param {Facts} old4 @param {Facts} oldFacts @param {Facts} now @returns {{ found: Found[], counted: number }}
 */
function compareScale(old4, oldFacts, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same */
  const fact = (fact, o, n, same) => {
    counted++
    noteFact(fact, o, n, same)
    if (!same) found.push({ fact, old: o, new: n })
  }
  const r = now.resolved ?? {}
  // The old Scale control shows only where it applies (explorer.js:507); hidden, the totals are as measured.
  const oldApplied = old4.controls?.scale ?? 'measured'
  fact('scale applied (the old Scale control)', oldApplied, r.scale, oldApplied === r.scale)
  const oldAsked = old4.asked?.scale ?? 'measured'
  const askedNew = r.options?.scale
  fact('scale asked, kept where it does not apply (Codex 7)', oldAsked === '8card' ? '8card' : 'measured', askedNew, (oldAsked === '8card' ? '8card' : 'measured') === askedNew)
  const oldTitle = old4.axes?.titles?.[1] ?? null
  const newTitle = now.chart?.axisTitles?.[1] ?? null
  fact('Y axis title', oldTitle, newTitle, oldTitle === newTitle)
  const PER = ' · per 8-card server'
  for (const tile of /** @type {{ key: string, label: string }[]} */ (old4.batchesTiles ?? [])) {
    if (tile.key === 'custom') continue
    const t = now.batches?.[tile.key]
    const o = tile.label.endsWith(PER)
    // The table's own name, and the chip (or, for a metric in "More", the menu's button while it shows it).
    for (const [where, label] of /** @type {const} */ ([['table', t?.label ?? null], ['chip', t ? (t.chips?.[tile.key] ?? t.more) : null]])) {
      const n = typeof label === 'string' && label.endsWith(PER)
      fact(`Batches ${tile.key}: named per 8-card server (${where})`, `${tile.label} (${o})`, `${label} (${n})`, o === n)
    }
  }
  const oldSays = /Scaled to an 8-card server \(× 8 ÷ devices\)\./.test(oldFacts.caption ?? '')
  const newSays = (now.head?.two ?? '').includes('Output TPS, Total TPS and Power are scaled to an 8-card server (× 8 ÷ devices).')
  fact('the scaling sentence (old caption, line 2)', oldSays, newSays, oldSays === newSays)
  return { found, counted }
}

// The Scale links of slice 4 (Codex 19): each scale=8card link, its pair (the same old address without the scale),
// and every other slice 4 link with scale in its address. The key names what each compares, for the count per metric
// and pair.
/** @param {Link[]} all @returns {{ link: Link, key: string }[]} */
export function scaleLinks(all) {
  const scaled = all.filter((l) => /[?&]scale=/.test(l.old) || /[?&]scale=/.test(l.new))
  const pairs = all.filter((l) => !scaled.includes(l) && scaled.some((x) => x.old.replace(/&scale=8card/, '') === l.old))
  return all
    .filter((l) => scaled.includes(l) || pairs.includes(l))
    .map((link) => {
      const q = parseAddress(link.new).settings
      return { link, key: `y=${q.y ?? 'tps_kw'}${q.table ? `&table=${q.table}` : ''}&scale=${q.scale ?? 'none'}` }
    })
}
// What task 2's parity must compare, each with facts (Codex 19): each total measured and per 8-card server, the scale
// asked with a Y it does not apply to, and Batches on Power while Y is Output TPS, both ways.
export const SCALE_KEYS = [
  'y=out&scale=8card', 'y=out&scale=none', 'y=total&scale=8card', 'y=total&scale=none', 'y=power&scale=8card', 'y=power&scale=none',
  'y=tps_kw&scale=8card', 'y=out&table=power&scale=8card', 'y=out&table=power&scale=none',
]

// ---- slice 4 (task 3): the Y scale --------------------------------------------------------------------------------

/** How far the ticks sit from a straight line in f(value), in px; Infinity when there are too few to tell. */
const misfit = (/** @type {{ at: number, value: number }[]} */ t, /** @type {(v: number) => number} */ f) => {
  const a = t[0], b = t[t.length - 1]
  if (!a || !b || t.length < 3 || !t.every((x) => Number.isFinite(f(x.value)))) return Infinity
  const per = (b.at - a.at) / (f(b.value) - f(a.value))
  return Math.max(...t.map((x) => Math.abs(a.at + (f(x.value) - f(a.value)) * per - x.at)))
}

/**
 * The Y scale facts of one link (D57; Codex 11, 19): the old Y scale control and log grid (explorer-old.page.js
 * facts4), against the new blob, address and drawing.
 * @param {Facts} old4 @param {Facts} now @returns {{ found: Found[], counted: number }}
 */
function compareYScale(old4, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same */
  const fact = (fact, o, n, same) => {
    counted++
    noteFact(fact, o, n, same)
    if (!same) found.push({ fact, old: o, new: n })
  }
  const oldScale = old4.controls?.yscale ?? 'linear'
  fact('Y scale applied (the old Y scale control, the blob)', oldScale, now.chart?.facts?.yScale, oldScale === now.chart?.facts?.yScale)
  fact('Y scale asked (the old Y scale control, the address)', oldScale, now.resolved?.options?.yscale, oldScale === now.resolved?.options?.yscale)
  // Read from the drawings (Codex 11): the old page's log grid; the new ticks placed by their logarithm and not by
  // their value.
  const ticks = /** @type {{ at: number, value: number }[]} */ (now.chart?.yTicks ?? [])
  const placed = { log: misfit(ticks, Math.log10), linear: misfit(ticks, (v) => v) }
  // The old page draws its grid lines whenever log is asked, also when it falls back to linear ticks for want of a
  // value above zero (explorer.js:366): a log axis is one with grid lines and no tick at or below zero (task 7).
  const oldLog = (old4.axes?.logGrid ?? 0) > 0 && (old4.axes?.yTicks ?? []).every((/** @type {string} */ t) => Number(t.replace(/,/g, '')) > 0)
  const newLog = placed.log < 1 && placed.linear > 10
  // The new value digested is what the fact asserts, not the drawing's size: whether the ticks lie on a log line and off
  // a linear one, and their values. The misfits themselves are px, and move whenever the chart's drawn height does (B2
  // task 3: the 352 px column makes the plot 958 × 383 in place of 990 × 394, and the linear misfit 143.5 px in place
  // of 148.6, with the same ticks and the same verdict).
  fact('a log y axis, as drawn (old log grid, new ticks placed by their logarithm)', oldLog, { log: placed.log < 1, linear: placed.linear > 10, ticks: ticks.map((t) => t.value) }, oldLog === newLog)
  const oldTitle = old4.axes?.titles?.[1] ?? null
  const newTitle = now.chart?.axisTitles?.[1] ?? null
  const want = oldTitle === null ? null : oldLog ? `${oldTitle}, LOG SCALE` : oldTitle
  fact('Y axis title (the old one, then the kit\'s words on a log axis)', want, newTitle, want === newTitle)
  return { found, counted }
}

// The Y scale links of slice 4 (Codex 19): every slice 4 link whose address asks a Y scale, but the one on a custom
// formula, which the custom Y part compares (task 7), with compareYScale too.
/** @param {Link[]} all @returns {{ link: Link, key: string }[]} */
export function yScaleLinks(all) {
  return all
    .filter((l) => /[?&]yscale=/.test(l.new) && !/[?&]y=custom/.test(l.new))
    .map((link) => {
      const q = parseAddress(link.new).settings
      return { link, key: `y=${q.y ?? 'tps_kw'}&yscale=${q.yscale}` }
    })
}
// What task 3's parity must compare, each with facts (Codex 19).
export const YSCALE_KEYS = ['y=tps_kw&yscale=log', 'y=ttft50&yscale=log']
// Task 5's rack links (Codex 19): the 16 Text links with the rack chart on, and the kw_other link with it off.
export const RACK_LINK_COUNT = 19

// ---- slice 4 (task 5): the rack chart ----------------------------------------------------------------------------

const plural = (/** @type {string} */ n, /** @type {string} */ one) => `${one}${n === '1' ? '' : 's'}`

/**
 * The rack chart's facts of one link (D58-D61; Codex 8, 9, 10, 16, 19): the old page's rack column and the bars the
 * old functions give (explorer-old.page.js facts4 `rack`), against the new rack column's blob (D80) and what it writes.
 * @param {Facts} old4 @param {Facts} now @returns {{ found: Found[], counted: number }}
 */
function compareRack(old4, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  const o = old4.rack ?? {}
  const nr = now.rack
  const f = nr?.facts
  fact('rack chart shown (rackview=show)', !!o.shown, !!nr, !!o.shown === !!nr)
  if (!o.shown || !f) return { found, counted }
  fact('rack: SLO read at', o.slo, f.slo, o.slo === f.slo)
  fact('rack: rack power', o.rackKw, f.rackKw, o.rackKw === f.rackKw)
  fact('rack: the heading names the SLO', `at ${o.slo} tok/s per user`, nr.heading, (nr.heading ?? '').endsWith(`at ${o.slo} tok/s per user`))
  fact('rack: the rack line names the rack power', `${o.rackKw} kW rack`, nr.lines[0] ?? null, (nr.lines[0] ?? '').startsWith(`${o.rackKw} kW rack`))
  // Every bar, unrounded (Codex 9): the runs with a bar and their order, then each one's figures.
  /** @type {{ run: string, none?: boolean, users: number, servers: number, perServer: number, ge: boolean, kw: number }[]} */
  const oldBars = (o.bars ?? []).filter((/** @type {{ none?: boolean }} */ b) => !b.none)
  /** @type {{ run: string, users: number, servers: number, perServer: number, ge: boolean, kw: number, brand: boolean }[]} */
  const newBars = f.bars ?? []
  fact('rack: the runs with a bar, in chart order', oldBars.map((b) => b.run), newBars.map((b) => b.run), sameList(oldBars.map((b) => b.run), newBars.map((b) => b.run)))
  for (const b of oldBars) {
    const n = newBars.find((x) => x.run === b.run)
    const at = `rack bar ${b.run.slice(0, 28)}…`
    if (!n) {
      fact(`${at}: a bar`, 'a bar', 'none', false)
      continue
    }
    fact(`${at}: users`, b.users, n.users, close(n.users, b.users))
    fact(`${at}: servers`, b.servers, n.servers, b.servers === n.servers)
    fact(`${at}: users per server`, b.perServer, n.perServer, close(n.perServer, b.perServer))
    fact(`${at}: bound`, b.ge, n.ge, b.ge === n.ge)
    fact(`${at}: server power`, b.kw, n.kw, b.kw === n.kw)
    // Its servers and users per server, as the old page wrote them under the bar ("5 srv × ≥ 128"), in the bar's name.
    const t = /^([\d,]+) srv × (≥ )?([\d.,]+)$/.exec((o.texts ?? [])[oldBars.indexOf(b)]?.servers ?? '')
    if (t) {
      const want = `${t[1]} ${plural(t[1] ?? '', 'server')} × ${t[2] ?? ''}${t[3]} ${plural(t[3] ?? '', 'user')}`
      fact(`${at}: servers and users per server in its name`, want, nr.labels.join(' '), nr.labels.join(' ').includes(want))
    }
  }
  // The order drawn: the chart order with the brand bar moved first (the kit's), else as the old page.
  const brandFirst = [...newBars.filter((b) => b.brand), ...newBars.filter((b) => !b.brand)].map((b) => b.run)
  const oldOrder = oldBars.map((b) => b.run)
  const orderSame = sameList(f.drawn, oldOrder)
  fact('rack: the order the bars are drawn', oldOrder, f.drawn, orderSame, !orderSame && sameList(f.drawn, brandFirst) && sameList(newBars.map((b) => b.run), oldOrder) ? A.rackBarOrder : undefined)
  // The values at the bars' ends, as written ("≥ 640"), as a set (the order is the fact above).
  const oldValues = [...(o.page?.values ?? [])].sort()
  const newValues = [...nr.values].sort()
  fact('rack: the values at the bars\' ends, as written', oldValues, newValues, sameList(oldValues, newValues))
  // Nothing to draw: the old status line, the new line in place of the bars.
  fact('rack: no bar to draw, said', !!o.page?.status, nr.empty !== null, !!o.page?.status === (nr.empty !== null))
  // The multiple (D61; questions 10, 11).
  const m = f.multiple
  const om = o.multiple
  const usersOf = (/** @type {string | null} */ id) => oldBars.find((b) => b.run === id)
  const lead = usersOf(f.lead), against = usersOf(f.against)
  const samePair = !!om && om.of === f.lead && om.over === f.against
  if (m.state === 'value') {
    const want = lead && against ? lead.users / against.users : null
    fact('rack multiple, unrounded (the old bars, lead over the run read against)', want, m.value, want !== null && close(m.value, want), samePair ? undefined : om || want !== null ? A.rackPair : undefined)
    if (samePair) {
      fact('rack multiple against the old rack line', om.value, m.value, close(m.value, om.value))
      const wantBound = om.overBound ? 'at-most' : null
      fact('rack multiple: its bound', wantBound, m.bound, wantBound === m.bound, m.bound === 'at-least' && wantBound === null ? A.rackAtLeast : undefined)
    } else if (om) fact('rack multiple: the pair', `${om.of} / ${om.over}`, `${f.lead} / ${f.against}`, false, A.rackPair)
    else fact('rack multiple where the old page had none', 'none', m.value, false)
  } else if (m.state === 'both-bounds') {
    const bothBound = !!lead?.ge && !!against?.ge
    fact('rack multiple: none, both figures bounds', om ? om.text : 'none', 'none', !om && bothBound, bothBound ? A.rackBothBounds : undefined)
  } else {
    // None: no pair, or the other run holds no user; the old page printed none where the GPU bar held no user.
    const noUsers = m.reason === 'no-users'
    const ok = !om || (!samePair && m.reason === 'no-pair')
    fact(`rack multiple: none (${m.reason})`, om ? om.text : 'none', 'none', !om, !ok ? undefined : om ? A.rackPair : undefined)
    if (noUsers) fact('rack multiple: the run read against holds no user', 0, against?.users ?? null, against?.users === 0)
  }
  return { found, counted }
}

// The rack links of slice 4 (Codex 19): every slice 4 link with the rack chart on, Image + text's two included (task
// 9), and every one whose address gives kw_other (the server power line 3 names, rack chart on or off).
/** @param {Link[]} all @returns {{ link: Link, key: string }[]} */
export function rackLinks(all) {
  return all
    .filter((l) => /[?&]rackview=show/.test(l.new) || /[?&]kw_other=/.test(l.new))
    .map((link) => ({ link, key: link.name }))
}

// ---- slice 4 (task 7): the custom Y --------------------------------------------------------------------------------

// The words of the new panel where the old page had its own (explorer.js:489-499).
const VALID = 'The formula is valid.'
const NOT_VALID = 'The formula is not valid: '
const NEED_PARAMS = 'Enter every parameter to draw this metric'
const FIX_FORMULA = 'Correct the formula to draw this metric'

/**
 * The formula panel's facts of one link (D63-D65; Codex 5, 17, 19): the old panel as shown and the old parser's own
 * result (explorer-old.page.js facts4 `formula`), the old Batches tiles and the old axis title, against the new panel,
 * Batches and chart.
 * @param {Facts} old4 @param {Facts} oldFacts @param {Facts} now @returns {{ found: Found[], counted: number }}
 */
function compareCustom(old4, oldFacts, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  const o = old4.formula
  const n = now.formula
  fact('formula panel shown (y=custom)', !!o, !!n, !!o === !!n)
  // The Batches metric and its name: the old tile and heading, against the new table's name (Codex 6).
  const bm = old4.batchesMetric ?? {}
  const label = now.batches?.[now.resolved?.table]?.label ?? null
  fact('Batches metric (the old tile)', bm.key, now.resolved?.table, bm.key === now.resolved?.table)
  // The custom metric by its name; the others' names are compared with their tables (compareExplorer).
  if (bm.key === 'custom') fact('Batches metric named (the old heading)', bm.heading, label, label === `Batches · ${bm.heading}`)
  // The custom tile offered exactly while Y is custom (explorer.js:413).
  const oldOffers = (old4.batchesTiles ?? []).some((/** @type {{ key: string }} */ t) => t.key === 'custom')
  fact('the custom metric offered in Batches (only while Y is custom)', oldOffers, now.batches?.custom !== undefined, oldOffers === (now.batches?.custom !== undefined))
  // Picked, it is a "More" metric: the menu's button names it, as the old tile did (Codex 6).
  if (now.batches?.custom) {
    const tile = (old4.batchesTiles ?? []).find((/** @type {{ key: string }} */ t) => t.key === 'custom')?.label ?? null
    fact('the custom metric in "More", under its name', tile, now.batches.custom.more, now.batches.custom.more === tile)
  }
  if (!o || !n) return { found, counted }
  fact('Name field', o.name, n.name, o.name === n.name)
  fact('Formula field', o.formula, n.formula, o.formula === n.formula)
  // The validity line: the old "✓ valid" or the old message, word for word after the new words before it.
  const oldValid = o.validityClass === 'ok'
  const want = oldValid ? VALID : `${NOT_VALID}${o.validity}`
  fact('validity line (the old message word for word)', o.validity, n.validity, n.validity === want && oldValid === (o.compiled?.error === null))
  fact('parameters (the old parser\'s, in order)', o.compiled?.params, n.params, sameList(o.params, n.params) && sameList(o.compiled?.params, n.params))
  // The names a formula may use: the old chips' codes (the point values, then the functions in one code).
  fact('point values and functions offered', o.pointValues, [...n.pointValues, n.functions.join(' ')], sameList(o.pointValues, [...n.pointValues, n.functions.join(' ')]))
  // One row per hardware and count drawn, each field's key and value as the address holds it.
  // The old row named the vendor ("FURIOSA RNGD ×4"); the new one the hardware as everywhere else ("RNGD ×4").
  const rowsOld = (o.rows ?? []).map((/** @type {any} */ r) => ({ label: identity(r.label), fields: r.fields }))
  const rowsNew = n.rows.map((/** @type {any} */ r) => ({ label: r.label, fields: r.fields.map((/** @type {any} */ f) => ({ key: f.key, value: f.value })) }))
  fact('parameter rows: hardware × count, each field\'s key and value', rowsOld, rowsNew, sameList(rowsOld, rowsNew))
  // Each field named by its parameter, hardware and count (Codex 17).
  /** @type {[string, string][]} */
  const names = n.rows.flatMap((/** @type {any} */ r) => r.fields.map((/** @type {any} */ f) => [f.name, `${f.key.split('.')[1]} for ${r.label}`]))
  fact('each parameter field named by its parameter, hardware and count (Codex 17)', names.map((x) => x[1]), names.map((x) => x[0]), names.every(([a, b]) => a === b))
  // The sentence under the table: the old one, in the page's words (portal-orch's call at task 1: "run").
  const noteSame = o.caption === n.note
  fact('the sentence under the parameter table', o.caption, n.note, noteSame,
    !noteSame && o.caption === 'A series with an empty parameter is left out. The formula and parameters are kept in the link.' && n.note === 'A run with an empty parameter is left out. The formula and its parameters are kept in the link.' ? A.paramNote : undefined)
  // The Y axis title: the old one (the name), the kit's words after it on a log axis.
  const oldTitle = old4.axes?.titles?.[1] ?? null
  const newTitle = now.chart?.axisTitles?.[1] ?? null
  const log = now.chart?.facts?.yScale === 'log'
  fact('Y axis title (the name, then the kit\'s words on a log axis)', oldTitle, newTitle, newTitle === (log ? `${oldTitle}, LOG SCALE` : oldTitle))
  // Nothing drawn: the new chart says why. The old page drew an empty chart with no words of its own.
  const oldCurves = (oldFacts.curves ?? []).length
  if (oldCurves === 0 && !log) {
    const why = o.compiled?.error !== null ? FIX_FORMULA : NEED_PARAMS
    fact('nothing drawn: the chart says why', 'no curve', now.chartEmpty, now.chartEmpty === why)
  }
  return { found, counted }
}

// The custom Y links of slice 4 (Codex 19): every slice 4 link with y=custom or table=custom, the log one included.
/** @param {Link[]} all @returns {{ link: Link, key: string }[]} */
export function customLinks(all) {
  return all.filter((l) => /[?&](y|table)=custom(&|$)/.test(l.new)).map((link) => ({ link, key: link.name }))
}
// Task 7's custom links (Codex 19).
export const CUSTOM_LINK_COUNT = 14

// ---- slice 4 (task 12): the four options as the old controls show them, and the picture's file ----------------------

/**
 * Opens the address fresh and reads what a reader of it sees: the four chart options wherever they are drawn (each
 * one's value as shown, and whether it is disabled), then the picture saved by Export → "Chart as SVG": its file name
 * and every word it holds, its three lines beside the screen's. Where the item is disabled, the menu's reason instead.
 *
 * The options moved on 14 Dec (chart controls placement, option A): they were the four rows of the Chart options
 * fold in the column; now Y scale and the rack chart are chips on the chart bar, Scale is a group in the bar's "More"
 * menu, and the text-only run is a Select in Compare, drawn on Image + text only. Where a control is changed, not what
 * it holds, so the reader changed and the facts did not: it reads the bar's chip rows in the bar's order, opens "More"
 * by its button and reads its groups, then the text-only run, and gives them the fold's names ("Rack chart" is read
 * as "Rack capacity chart"); a text-only run that is not drawn is read as the fold's disabled row (it applied nowhere
 * else). The fact record is identical line for line (portal/.local/parity/explorer-facts.txt).
 *
 * Feedback round 1 task 7 (F15; Codex #17 on the round's plan): "More" is drawn only where Scale applies. Where it is
 * not drawn, Scale is read as the fold's disabled row, as the text-only run is, so the four rows stay accounted for;
 * whether "More" is drawn is read on its own (`moreDrawn`), and compareOptions' visibility fact is replaced by one
 * that requires "More" drawn, with Scale live in it, exactly where the old control showed (a listed replacement, proved
 * with record-rename.mjs --prove). The asked value is compared on its own by compareScale ("scale asked, kept where it
 * does not apply") from the page's facts.
 * @param {Page} page @param {string} base @param {string} hash
 */
async function readOptionsAndFile(page, base, hash) {
  await openNew(page, base + hash)
  await page.waitForFunction(() => !!document.querySelector('[role="toolbar"][aria-label="Chart controls"]'), null, { timeout: 5000 }).catch(() => {})
  // "More" opened through its button, as a reader opens it, so a menu that cannot be opened reads as no Scale.
  const more = page.getByRole('toolbar', { name: 'Chart controls' }).getByRole('button', { name: 'More', exact: true })
  let menuShown = false
  const moreDrawn = (await more.count()) === 1
  if (moreDrawn) {
    await more.click()
    menuShown = await page.getByRole('menu', { name: 'More' }).waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false)
  }
  /** @type {{ label: string, value: string, disabled: boolean }[]} */
  const rows = await page.evaluate((shown) => {
    const bar = document.querySelector('[role="toolbar"][aria-label="Chart controls"]')
    if (!bar) return []
    // The fold's names for the controls as the bar names them now.
    const OLD = /** @type {Record<string, string>} */ ({ 'Y scale': 'Y scale', 'Rack chart': 'Rack capacity chart' })
    /** @type {{ label: string, value: string, disabled: boolean }[]} */
    const out = []
    // The bar's chip rows and switches, in the order the bar draws them; Y axis · metric and X axis are not chart
    // options. A row the fold had not is kept under its own name, so the order fact then differs. A switch (the rack
    // chart since feedback round 1 task 11b, F27) is read as the chips it replaced: "On" when aria-checked is true,
    // "Off" otherwise, disabled from the button, so the facts are unchanged.
    for (const field of bar.querySelectorAll('[data-slot="field"]')) {
      const label = field.querySelector(':scope > label')?.textContent ?? ''
      const sw = /** @type {HTMLButtonElement | null} */ (field.querySelector('[role="switch"]'))
      if (sw) {
        out.push({ label: OLD[label] ?? label, value: sw.getAttribute('aria-checked') === 'true' ? 'On' : 'Off', disabled: sw.disabled })
        continue
      }
      const radios = [...field.querySelectorAll('[role="radio"]')]
      if (!radios.length || label === 'X axis') continue
      out.push({
        label: OLD[label] ?? label,
        value: radios.find((r) => r.getAttribute('aria-checked') === 'true')?.textContent ?? '',
        disabled: radios.every((r) => /** @type {HTMLButtonElement} */ (r).disabled),
      })
    }
    // The open "More" menu's groups, in its order. "More" not drawn (F15): Scale as the fold's disabled row.
    const menu = bar.querySelector('[role="menu"][aria-label="More"]')
    if (shown && menu?.matches(':popover-open'))
      for (const group of menu.querySelectorAll('[role="group"]')) {
        const items = [...group.querySelectorAll('[role="menuitemradio"]')]
        out.push({
          label: document.getElementById(group.getAttribute('aria-labelledby') ?? '')?.textContent ?? '',
          value: items.find((r) => r.getAttribute('aria-checked') === 'true')?.textContent ?? '',
          disabled: items.length > 0 && items.every((r) => r.getAttribute('aria-disabled') === 'true'),
        })
      }
    else if (![...bar.querySelectorAll('[data-slot="dropdown-menu-trigger"]')].some((b) => b.textContent === 'More')) out.push({ label: 'Scale', value: '', disabled: true })
    // The text-only run's Select in the column; not drawn (any task but Image + text): the fold's disabled row.
    const l = [...document.querySelectorAll('.side-page-column label')].find((x) => x.textContent === 'Text-only run')
    const trigger = l ? /** @type {HTMLButtonElement | null} */ (document.getElementById(l.getAttribute('for') ?? '')) : null
    out.push(trigger ? { label: 'Text-only run', value: trigger.querySelector('[data-slot="select-value"]')?.textContent ?? '', disabled: trigger.disabled } : { label: 'Text-only run', value: '', disabled: true })
    return out
  }, menuShown)
  if (menuShown) await page.keyboard.press('Escape')
  // As before the move, the chart's late layout is let finish before the menu is opened.
  await page.waitForTimeout(500)
  // The page's three basis lines, from the blob (B2 task 2), and what the head draws that is not the blob's.
  const basis = await readBasis(page)
  const screen = basis ? [...basis.lines] : ['', '', '']
  const screenDiffers = basis ? basis.differs : []
  const button = page.getByRole('button', { name: 'Export', exact: true })
  /** @type {{ name: string, words: string, lines: string[] } | null} */
  let file = null
  let why = null
  if ((await button.count()) === 1) {
    const menu = page.getByRole('menu', { name: 'Export' })
    const svgItem = menu.getByRole('menuitem', { name: 'Chart as SVG', exact: true })
    // Opened, and opened again if a late layout closed it before the item could be read.
    for (let tries = 0; tries < 3; tries++) {
      if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
      await menu.waitFor({ state: 'visible', timeout: 5000 })
      await page.waitForTimeout(250)
      if (await svgItem.isVisible()) break
    }
    if ((await svgItem.getAttribute('aria-disabled')) === 'true' || (await svgItem.getAttribute('data-disabled')) !== null) {
      why = (await menu.locator('[data-export-why]').allTextContents()).join(' ')
      await page.keyboard.press('Escape')
    } else {
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), svgItem.click({ timeout: 5000 }).catch(() => null)])
      if (!d) {
        const toasts = await page.evaluate(() => [...document.querySelectorAll('[data-slot="toast"]')].map((t) => t.textContent ?? '').join(' | '))
        return { rows, moreDrawn, screen, screenDiffers, file: null, why: `no download (${toasts || 'no toast'})`, csv: await readCsv(page) }
      }
      const svg = readFileSync(/** @type {string} */ (await d.path()), 'utf8')
      const read = await page.evaluate((s) => {
        const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
        return {
          error: doc.querySelector('parsererror')?.textContent ?? null,
          words: [...doc.querySelectorAll('text')].map((t) => t.textContent ?? '').join('\n'),
          lines: [1, 2, 3].map((n) => doc.querySelector(`text[data-line="${n}"]`)?.textContent ?? ''),
        }
      }, svg)
      file = { name: d.suggestedFilename(), words: read.error ? '' : read.words, lines: read.lines }
    }
  }
  return { rows, moreDrawn, screen, screenDiffers, file, why, csv: await readCsv(page) }
}

/**
 * "Table as CSV", as the reader saves it: its name, its "Batches: …" line, and the table's name on screen; null where
 * the item is disabled. @param {Page} page
 */
async function readCsv(page) {
  const button = page.getByRole('button', { name: 'Export', exact: true })
  const menu = page.getByRole('menu', { name: 'Export' })
  const item = menu.getByRole('menuitem', { name: 'Table as CSV', exact: true })
  for (let tries = 0; tries < 3; tries++) {
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click()
    await menu.waitFor({ state: 'visible', timeout: 5000 })
    await page.waitForTimeout(250)
    if (await item.isVisible()) break
  }
  if ((await item.getAttribute('aria-disabled')) === 'true' || (await item.getAttribute('data-disabled')) !== null) {
    await page.keyboard.press('Escape')
    return null
  }
  const table = await page.evaluate(() => document.querySelector('table.batches-table')?.getAttribute('aria-label') ?? null)
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), item.click({ timeout: 5000 }).catch(() => null)])
  if (!d) return { name: null, metric: null, table }
  const text = readFileSync(/** @type {string} */ (await d.path()), 'utf8').replace(/^\uFEFF/, '')
  const metric = text.split(/\r?\n/).find((l) => /^"?Batches: /.test(l))?.replace(/^"|"$/g, '').replace(/^Batches: /, '') ?? null
  return { name: d.suggestedFilename(), metric, table }
}

// The old Text-only run select's labels (explorer.js:505) and the new ones (options.ts), by value.
const OVERLAY_WORDS = /** @type {Record<string, string>} */ ({ total: 'Same total length', text: 'Same text length', off: 'Hide' })

/**
 * The four chart options as the old controls show them (D52-D55), against the rows readOptionsAndFile gathers from
 * where the new page draws them (the chart bar, its "More" menu, Compare; the fold's rows until 14 Dec): Y scale and the rack chart always; Scale and the text-only run applied exactly where the old page showed the
 * control, each with the value it showed; rack power where the old field showed (slice 4 task 12).
 * @param {Facts} old4 @param {Awaited<ReturnType<typeof readOptionsAndFile>>} seen @param {Facts} now
 */
function compareOptions(old4, seen, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same */
  const fact = (fact, o, n, same) => {
    counted++
    noteFact(fact, o, n, same)
    if (!same) found.push({ fact, old: o, new: n })
  }
  const c = old4.controls ?? {}
  const row = (/** @type {string} */ label) => seen.rows.find((r) => r.label === label)
  fact('Chart options: the four rows, in order', ['Y scale', 'Rack capacity chart', 'Scale', 'Text-only run'], seen.rows.map((r) => r.label), sameList(['Y scale', 'Rack capacity chart', 'Scale', 'Text-only run'], seen.rows.map((r) => r.label)))
  const y = row('Y scale')
  const oldY = c.yscale === 'log' ? 'Log' : 'Linear'
  fact('Y scale (the old control)', oldY, y, y?.value === oldY && !y.disabled)
  const r = row('Rack capacity chart')
  const oldR = c.rackview === 'show' ? 'On' : 'Off'
  fact('Rack capacity chart (the old control)', oldR, r, r?.value === oldR && !r.disabled)
  // The old page hid Scale where it does not apply; since feedback round 1 (F15) the new page draws "More", and Scale
  // in it, only there too (D55's greyed group is gone). Replaces "Scale applies exactly where the old control showed"
  // (Codex #17): "More" must be drawn exactly where the old control showed, and Scale live in it wherever it is.
  const s = row('Scale')
  const oldS = c.scale === null || c.scale === undefined ? null : c.scale === '8card' ? 'Per 8-card server' : 'As measured'
  const nowS = { more: seen.moreDrawn, live: !!(seen.moreDrawn && s && !s.disabled) }
  fact('Scale: "More" drawn, with Scale live in it, exactly where the old control showed (F15)', oldS !== null, nowS, (oldS !== null) === nowS.more && nowS.more === nowS.live)
  if (oldS !== null) fact('Scale (the old control)', oldS, s?.value, s?.value === oldS)
  const t = row('Text-only run')
  const oldT = c.overlay === null || c.overlay === undefined ? null : OVERLAY_WORDS[c.overlay]
  fact('Text-only run applies exactly where the old control showed', oldT !== null, t && !t.disabled, (oldT !== null) === !!(t && !t.disabled))
  if (oldT !== null) fact('Text-only run (the old control)', oldT, t?.value, t?.value === oldT)
  // Rack power: the old field showed only with the rack chart on (explorer.js:458).
  if (c.rack !== null && c.rack !== undefined) fact('rack power (the old field)', c.rack, now.power?.rack, Number(c.rack) === Number(now.power?.rack || 15))
  return { found, counted }
}

/**
 * The picture's file against the old page's file (D72, D76; plan task 12): its name; and that its words hold
 * everything the old file said: the title's metric, the model, the shape (and image), the task, each legend entry's
 * hardware, count, backend, version and option, and with the rack chart its SLO and rack power. The old file's own
 * wording is replaced by the three basis lines (A.fileWords); with the rack chart on, the new page offers one picture
 * of both charts where the old offered three files (A.oneRackFile). The three lines in the file equal the screen's.
 * @param {Facts} old4 @param {Awaited<ReturnType<typeof readOptionsAndFile>>} seen @param {Facts} now
 */
function compareExport(old4, seen, now) {
  /** @type {Found[]} */
  const found = []
  let counted = 0
  /** @param {string} fact @param {unknown} o @param {unknown} n @param {boolean} same @param {Accepted} [accepted] */
  const fact = (fact, o, n, same, accepted) => {
    counted++
    noteFact(fact, o, n, same, accepted)
    if (!same || accepted) found.push({ fact, old: o, new: n, accepted })
  }
  const e = old4.exports ?? {}
  const rack = !!now.rack
  const old = rack ? e.both : e.main
  // A point the kit draws: any on a linear axis, one above zero on a log axis (D57).
  const log = now.chart?.facts?.yScale === 'log'
  const drawsAnything = (now.chart?.facts?.series ?? []).some((/** @type {any} */ x) => x.points.some((/** @type {number[]} */ p) => !log || (p[2] ?? 0) > 0)) || (now.rack?.facts?.bars ?? []).length > 0
  // The old page saved a picture of an empty chart too; the new menu greys its items and says why (D71, Codex 14).
  fact('a picture can be saved exactly where the chart draws a point or a bar', drawsAnything, seen.file ? 'saved' : `disabled: ${seen.why}`, drawsAnything === !!seen.file, !drawsAnything && !seen.file ? A.noEmptyPicture : undefined)
  // The CSV (D74, D76): named by the old page's base and the old table's metric, and its "Batches:" line names the
  // metric the table shows (the CSV holds no old file to compare beyond that; its cells are checked in the browser).
  const bm = old4.batchesMetric?.key
  // The old curve file's name less its "_<Y key>_vs_<X key>" (Y keys hold "_": tps_kw, tps_user).
  const tail = `_${now.resolved?.y}_vs_${now.resolved?.x}`
  const main = e.main?.file ?? ''
  const base = main.endsWith(tail) ? main.slice(0, -tail.length) : `${main} (no ${tail})`
  const csv = seen.csv
  if (bm && csv) {
    fact('CSV file name (D76: the old base and the old table\'s metric)', `${base}_${bm}_batches.csv`, csv.name, csv.name === `${base}_${bm}_batches.csv`)
    const shown = (csv.table ?? '').replace(/^Batches · /, '')
    // The file adds the unit where the name has none, as "copy all metrics" does ("Power (W)").
    const m = csv.metric ?? ''
    fact('CSV: its metric is the table\'s', shown, m, !!shown && (m === shown || m.replace(/ \([^)]*\)/, '') === shown))
  } else fact('CSV saved where Batches shows a table', !!bm, !!csv, !bm || !!csv)
  // B2 task 2: `screen` is the blob's; the head as drawn must be the blob's too (a fact only when it is not).
  if (seen.screen.some((/** @type {string} */ l) => l !== '')) BASIS_CHECKED.files++
  if (seen.screenDiffers.length) fact('the head and the caption as drawn are the basis lines\' blob, at the file (B2 task 7)', 'the blob', seen.screenDiffers, false)
  if (!seen.file || !old) return { found, counted }
  const f = seen.file
  fact('file name (D76)', `${old.file}.svg`, f.name, f.name === `${old.file}.svg`)
  if (rack) fact('one picture of both charts with the rack chart on', [e.main?.file, e.rack?.file, e.both?.file], f.name, true, A.oneRackFile)
  fact('the three lines in the file are the page\'s basis lines', seen.screen, f.lines, sameList(seen.screen, f.lines))
  const words = f.words
  const lower = words.toLowerCase()
  // The old file's own words (title, subtitle, legend) are not the new file's: the basis lines carry them (D25, D72).
  fact('the old title, subtitle and legend, word for word', [old.title, old.subtitle], 'the three basis lines', true, A.fileWords)
  // The title's metric: the old title names it ("Token Throughput per Kilowatt", "Tokens per dollar", "… · per 8-card
  // server"); the new file names it as the page's Y axis does, and a custom metric by its own name.
  const yKey = now.resolved?.y
  const yTitle = now.chart?.axisTitles?.[1] ?? ''
  const metricTitle = (old.title ?? '').split(' → ')[0]
  if (yKey === 'custom') fact('the metric (the old title, a custom name)', metricTitle, words.includes(metricTitle), lower.includes(metricTitle.toLowerCase()))
  else fact('the metric (the Y axis title the page shows)', metricTitle, yTitle, !!yTitle && lower.includes(yTitle.toLowerCase().replace(/, log scale$/, '')))
  if (/per 8-card server/.test(metricTitle)) fact('the metric per 8-card server', metricTitle, lower.includes('per 8-card server'), lower.includes('per 8-card server'))
  // The subtitle: model, shape, image, task.
  const sub = /^(.*?) · ISL (\d+) \/ OSL (\d+)(?: · (\S+ image))? · (.*)$/.exec(old.subtitle ?? '')
  if (!sub) fact('the old subtitle read', old.subtitle, null, false)
  else {
    const [, model, isl, osl, image, task] = sub
    fact('model', model, words.includes(model), words.includes(model))
    fact('shape', `${isl}/${osl}`, words.includes(`${isl}/${osl}`), words.includes(`${isl}/${osl}`))
    if (image) fact('image', image, words.includes(image), words.includes(image))
    fact('task', task, lower.includes(task.toLowerCase()), lower.includes(task.toLowerCase()))
  }
  // Each legend entry: "FURIOSA RNGD ×4" and "furiosa-llm 2026.4.0 · max_soft_tokens=560", without the vendor.
  for (const l of /** @type {{ name: string, ver: string }[]} */ (old.legend ?? [])) {
    const name = l.name.replace(IMAGE_TOK, '').replace(/^(FURIOSA|NVIDIA|AMD) /, '')
    fact(`legend entry ${l.name}: its hardware and count`, name, words.includes(name), words.includes(name))
    // Across releases names the backend once ("across 5 furiosa-llm releases") and each version on its line.
    for (const part of l.ver.split(' · ').flatMap((x) => (/^max_soft_tokens=|=/.test(x) ? [x] : x.split(' ')))) fact(`legend entry ${l.name}: ${part}`, part, words.includes(part), words.includes(part))
  }
  // With the rack chart: "→ users per 15 kW rack at SLO 20".
  const r = / → users per ([\d.]+) kW rack at SLO ([\d.]+)$/.exec(old.title ?? '')
  if (rack) {
    if (!r) fact('the old rack title read', old.title, null, false)
    else {
      fact('rack power', `${r[1]} kW`, words.includes(`${r[1]} kW rack`), words.includes(`${r[1]} kW rack`))
      fact('the SLO the rack figures are read at', `SLO ${r[2]}`, words.includes(`at ${r[2]} tok/s per user`), words.includes(`at ${r[2]} tok/s per user`))
    }
  }
  return { found, counted }
}

// Slice 4 (task 12): every link after "// @slice 4", task 1's 57 and task 5's kw_other link with the rack chart off,
// must be compared, each with facts. And the whole comparison must not shrink: task 9 left 32,477 facts; task 12's
// options and files (picture and CSV) on the 58 slice 4 links bring it to 33,874. A run filtered to some links is not held to it.
export const SLICE4_LINK_COUNT = 58
export const EXPLORER_FACTS_MIN = 33874

// The Batches metrics read on the new page for a link: every built one, and the custom metric under its name while
// the address's Y is custom (Codex 6).
/** @param {{ id: string, label: string }[]} metrics @param {string} hash */
const metricsFor = (metrics, hash) => {
  const q = parseAddress(hash).settings
  return q.y === 'custom' ? [...metrics, { id: 'custom', label: q.fname || 'Custom' }] : metrics
}

// ---- the run -------------------------------------------------------------------------------------------------------

/**
 * Runs the Explorer comparison. Prints as it goes; returns the number of unexpected differences and page errors.
 * @param {{ browser: Browser, oldBase: string, newBase: string, filter?: string, parts?: string[] }} o
 */
export async function explorerParity({ browser, oldBase, newBase, filter, parts = ['slice2', 'slice3', 'drawer', 'slice4'] }) {
  const load = await sourceModules()
  const { METRICS } = await load('/src/domain/metrics.ts')
  const { candidates } = await load('/src/domain/explorer/compare.ts')
  const { generationRuns } = await load('/src/domain/versions.ts')
  NOTE_WORDS.inPortalWords = (await load('/src/domain/explorer/method-words.testing.ts')).inPortalWords
  const platforms = await load('/src/domain/platforms.ts')
  NOTE_WORDS.hardwareLabel = platforms.hardwareLabel
  NOTE_WORDS.family = platforms.family
  /** @type {{ id: string, label: string }[]} */
  const metrics = METRICS.filter((/** @type {{ built: boolean }} */ m) => m.built).map((/** @type {{ id: string, label: string }} */ m) => ({ id: m.id, label: m.label }))
  const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
  MASK.siteDay = ukDay(index.generated)
  const match = (/** @type {Link} */ l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter)
  const links = parts.includes('slice2') ? readLinks().filter(match) : []
  const links3 = parts.includes('slice3') ? readLinks(undefined, { slice: 3 }).filter(match) : []
  const links4 = parts.includes('slice4') ? scaleLinks(readLinks(undefined, { slice: 4 })).filter((x) => match(x.link)).map((x) => ({ ...x, kind: 'scale' })) : []
  const links4y = parts.includes('slice4') ? yScaleLinks(readLinks(undefined, { slice: 4 })).filter((x) => match(x.link)).map((x) => ({ ...x, kind: 'yscale' })) : []
  const links4r = parts.includes('slice4') ? rackLinks(readLinks(undefined, { slice: 4 })).filter((x) => match(x.link)) : []

  const old = await oldPage(browser)
  const neu = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  /** @type {string[]} */
  const errors = []
  old.on('pageerror', (e) => errors.push(`old: ${e.message}`))
  neu.on('pageerror', (e) => errors.push(`new: ${e.message}`))
  /** @type {Map<Accepted, number>} */
  const acceptedCount = new Map()
  // Slice 4 task 12: the facts compared per slice 4 link, by its name, whichever part compares it.
  /** @type {Map<string, number>} */
  const perSlice4 = new Map()
  /** The options and the picture's file of a slice 4 link, read in a fresh visit. @param {Facts} old4 @param {Link} link @param {Facts} now */
  const slice4Own = async (old4, link, now) => {
    const seen = await readOptionsAndFile(neu, newBase, link.new)
    const a = compareOptions(old4, seen, now)
    const b = compareExport(old4, seen, now)
    return { found: a.found.concat(b.found), counted: a.counted + b.counted }
  }
  let unexpected = 0
  let compared = 0
  let failedLinks = 0
  /** @type {Map<string, Facts>} */
  const oldCache = new Map()
  const readOldCached = async (/** @type {string} */ hash) => {
    if (!oldCache.has(hash)) oldCache.set(hash, await readOld(old, oldBase, hash))
    return /** @type {Facts} */ (oldCache.get(hash))
  }

  /** @param {string} name @param {Found[]} found @param {number} counted @param {string[]} notes @param {string[]} [heads] */
  const report = (name, found, counted, notes, heads = []) => {
    compared += counted
    flushFacts(name, counted, found)
    const bad = found.filter((x) => !x.accepted)
    for (const x of found) if (x.accepted) acceptedCount.set(x.accepted, (acceptedCount.get(x.accepted) ?? 0) + 1)
    console.log(`${bad.length ? 'DIFFERENT' : 'same     '}  ${name}  (${counted} facts${found.length - bad.length ? `, ${found.length - bad.length} accepted` : ''})`)
    if (bad.length) failedAssertion(`Explorer: ${name}`)
    for (const h of heads) console.log(`           ${h}`)
    for (const n of notes) console.log(`           ${n}`)
    // PARITY_ACCEPTED=1 also prints each accepted difference, by the id it is accepted under.
    if (process.env.PARITY_ACCEPTED) for (const x of found.filter((y) => y.accepted)) console.log(`   accepted (${x.accepted?.id}): ${x.fact}\n     old: ${JSON.stringify(x.old)?.slice(0, 200)}\n     new: ${JSON.stringify(x.new)?.slice(0, 200)}`)
    if (bad.length) {
      failedLinks++
      unexpected += bad.length
      // PARITY_ALL=1 prints every difference, not the first 12.
      const shown = process.env.PARITY_ALL ? bad.length : 12
      for (const x of bad.slice(0, shown)) console.log(`   ${x.fact}\n     old: ${JSON.stringify(x.old)}\n     new: ${JSON.stringify(x.new)}`)
      if (bad.length > shown) console.log(`   … and ${bad.length - shown} more`)
    }
  }

  /** One link, both addresses. @param {Link} link @param {string} [title] */
  const oneLink = async (link, title = link.name) => {
    const oldFacts = await readOldCached(link.old)
    // D18 as settled in task 3 (Codex 12): "Pick runs…" exactly where the old page applied a tick of the address.
    const applied = (/** @type {string} */ hash) => {
      const on = (parseAddress(hash).settings.on ?? '').split('~').filter(Boolean)
      return on.some((id) => (oldFacts.candidates ?? []).some((/** @type {{ id: string }} */ c) => c.id === id))
    }
    const now = await readNew(neu, newBase, link.new, metricsFor(metrics, link.new))
    const view = applied(link.new) ? 'runs' : 'vs'
    const a = compareExplorer(oldFacts, now, { name: link.name, newHash: link.new, index, view })
    /** @type {Found[]} */
    let found = a.found
    let counted = a.counted
    if (link.old !== link.new) {
      const atOld = await readNew(neu, newBase, link.old, null)
      const b = compareOldAddress(oldFacts, atOld, applied(link.old) ? 'runs' : 'vs')
      found = found.concat(b.found)
      counted += b.counted
    }
    const r = now.resolved
    const heads = r ? [`${r.task} · ${r.model ?? '—'} · ${r.shape ?? '—'} · ${r.x}/${r.y} · SLO ${r.slo} · view ${r.view}${now.head ? ` · ${now.head.two}` : ''}`] : []
    report(title, found, counted, a.notes, heads)
    return now
  }

  // Worked out from the site index alone, not from either page (slice 3).
  /** @type {Map<string, any>} */
  const runById = new Map(index.runs.map((/** @type {{ id: string }} */ x) => [x.id, x]))
  const measurementKey = (/** @type {any} */ x) => [x.kind, x.task, x.model, x.hw, x.n, x.layout, x.backend, x.ver, x.variant].join('|')
  // A run the site has since measured again: another run with the same measurement, dated later (site.py:67-79).
  const remeasured = (/** @type {string} */ id) => {
    const r = runById.get(id)
    return !!r && index.runs.some((/** @type {any} */ x) => x.id !== id && measurementKey(x) === measurementKey(r) && (x.date ?? '') > (r.date ?? ''))
  }

  /**
   * A slice 3 link: as a slice 2 link, then its own facts (compareSlice3). Slice 4's rack links (task 5) and custom Y
   * links (task 7) also read the old page's slice 4 facts right after it, and add compareRack's or compareCustom's (and
   * compareYScale's on a log axis). Returns the facts counted.
   * @param {Link} link @param {{ rack?: boolean, custom?: boolean, image?: boolean }} [o]
   */
  const oneLink3 = async (link, o = {}) => {
    const four = o.rack || o.custom || o.image
    const oldFacts = four ? await readOld(old, oldBase, link.old) : await readOldCached(link.old)
    const old4 = four ? await readOld4(old) : undefined
    const asked = parseAddress(link.new).settings
    const listed = (/** @type {string} */ hash) => (parseAddress(hash).settings.on ?? '').split('~').filter(Boolean).some((id) => (oldFacts.candidates ?? []).some((/** @type {{ id: string }} */ c) => c.id === id))
    const view = asked.view ?? (listed(link.new) ? 'runs' : 'vs')
    // Codex 6: on X as Concurrency, the old reading at the SLO is taken again with x=tps_user.
    const atTpsUser = oldFacts.models && oldFacts.x !== 'tps_user' ? await readAtSloTpsUser(old, oldBase, link.old) : null
    /** @type {Facts | undefined} */
    let expected
    /** @type {Facts | undefined} */
    let releases
    if (view === 'releases') {
      // Image + text by the same rules (D66; slice 4 task 9).
      expected = await expectedReleases(old, oldBase, link.new, { imageText: !!o.image })
      if (expected.count !== null && oldFacts.shape) {
        const kwRngd = parseAddress(link.old).settings.kw_rngd
        releases = await readReleases(old, oldBase, { model: oldFacts.model, n: expected.count, scen: oldFacts.shape, slo: oldFacts.atSlo?.slo ?? 20, ...(kwRngd ? { kwRngd } : {}) })
        releases.comparable = releasesComparable(expected, atTpsUser ?? oldFacts.atSlo, releases)
      }
    }
    const vsRun = asked.vs ? runById.get(asked.vs) : undefined
    /** @type {Slice3Context} */
    const s3 = {
      remeasured,
      dayOf: (id) => ukDay(runById.get(id)?.date ?? null),
      rngdReference: view === 'runs' && !!vsRun && /RNGD/.test(vsRun.hw) && (asked.on ?? '').split('~').includes(asked.vs ?? ''),
      view,
      asked,
      expected,
      releases,
      atTpsUser,
      onSite: (id) => runById.has(id),
      run: (id) => runById.get(id),
    }
    const now = await readNew(neu, newBase, link.new, metricsFor(metrics, link.new))
    const a = compareExplorer(oldFacts, now, { name: link.name, newHash: link.new, index, view, s3 })
    const b = compareSlice3(oldFacts, now, s3)
    let found = a.found.concat(b.found)
    let counted = a.counted + b.counted
    if (old4 && o.rack) {
      const c = compareRack(old4, now)
      found = found.concat(c.found)
      counted += c.counted
    }
    // Slice 4 task 9: the text-only lines, the image tokens and the line about them.
    if (old4 && o.image) {
      const c = compareImage(old4, now)
      found = found.concat(c.found)
      counted += c.counted
    }
    if (old4 && o.custom) {
      const c = compareCustom(old4, oldFacts, now)
      found = found.concat(c.found)
      counted += c.counted
      if (/[?&]yscale=/.test(link.new)) {
        const y = compareYScale(old4, now)
        // Codex 11: no value above zero, so the old chart fell back to a linear axis; the kit keeps log, empty.
        const nonPositive = (now.chart?.facts?.series ?? []).every((/** @type {any} */ x) => x.points.every((/** @type {number[]} */ p) => !(p[2] > 0)))
        found = found.concat(y.found.map((x) => (nonPositive && /a log y axis|Y axis title/.test(x.fact) ? { ...x, accepted: A.logNonPositive } : x)))
        counted += y.counted
      }
    }
    // Slice 4 task 12: on every slice 4 link, the options as the old controls show them, and the picture's file.
    if (old4) {
      const x = await slice4Own(old4, link, now)
      found = found.concat(x.found)
      counted += x.counted
      perSlice4.set(link.name, (perSlice4.get(link.name) ?? 0) + counted)
    }
    if (link.old !== link.new) {
      const atOld = await readNew(neu, newBase, link.old, null)
      const c = compareOldAddress(oldFacts, atOld, listed(link.old) ? 'runs' : 'vs')
      found = found.concat(c.found)
      counted += c.counted
    }
    const r = now.resolved
    const heads = r ? [`${r.task} · ${r.model ?? '—'} · ${r.shape ?? '—'} · ${r.x}/${r.y} · SLO ${r.slo} · view ${r.view}${now.head ? ` · ${now.head.two}` : ''}`] : []
    if (old4 && now.formula) heads.push(`formula: ${now.formula.name} · y = ${now.formula.formula} · ${now.formula.validity} · rows ${now.formula.rows.map((/** @type {any} */ x) => `${x.label} ${x.fields.map((/** @type {any} */ f) => `${f.key}=${f.value || '∅'}`).join(' ')}`).join(' | ') || 'none'}${now.chartEmpty ? ` · chart: ${now.chartEmpty}` : ''}`)
    if (old4 && o.image) heads.push(`text-only: ${(now.chart?.facts?.series ?? []).filter((/** @type {any} */ x) => x.textOnly).map((/** @type {any} */ x) => `${x.textOnly.shape}${x.textOnly.exact ? '' : ' (nearest)'}`).join(' | ') || 'none'} · image tokens ${JSON.stringify(now.chart?.facts?.imageTokens ?? {})}`)
    if (old4 && now.rack) heads.push(`rack: ${now.rack.heading} · ${now.rack.lines.join(' ')} · ${(now.rack.facts?.bars ?? []).map((/** @type {any} */ x) => `${x.ge ? '≥ ' : ''}${x.users.toFixed(1)}`).join(' | ') || now.rack.empty}`)
    report(link.name, found, counted, a.notes, heads)
    return counted
  }

  if (links.length) console.log(`\nExplorer: ${links.length} links from tests/links/explorer.txt (old ${oldBase}, new ${newBase})\n`)
  for (const link of links) await oneLink(link)

  // ---- 4. slice 3's links (slice 3 task 10) ---------------------------------------------------------------------
  if (links3.length) console.log(`\nExplorer, slice 3: ${links3.length} links from tests/links/explorer.txt, after "// @slice 3"\n`)
  for (const link of links3) await oneLink3(link)

  // ---- 6. slice 4's Scale links (slice 4 task 2; Codex 19) ----------------------------------------------------------
  if (links4.length || links4y.length)
    console.log(`\nExplorer, slice 4: ${links4.length} Scale links and ${links4y.length} Y scale links from tests/links/explorer.txt, after "// @slice 4"\n`)
  /** @type {Map<string, number>} */
  const perKey = new Map()
  for (const { link, key, kind } of [...links4, ...links4y]) {
    const oldFacts = await readOld(old, oldBase, link.old)
    const old4 = await readOld4(old)
    const listed = (/** @type {string} */ hash) => (parseAddress(hash).settings.on ?? '').split('~').filter(Boolean).some((id) => (oldFacts.candidates ?? []).some((/** @type {{ id: string }} */ c) => c.id === id))
    const now = await readNew(neu, newBase, link.new, metricsFor(metrics, link.new))
    const a = compareExplorer(oldFacts, now, { name: link.name, newHash: link.new, index, view: listed(link.new) ? 'runs' : 'vs' })
    const b = kind === 'scale' ? compareScale(old4, oldFacts, now) : compareYScale(old4, now)
    let found = a.found.concat(b.found)
    let counted = a.counted + b.counted
    // Slice 4 task 12: the options as the old controls show them, and the picture's file.
    const x = await slice4Own(old4, link, now)
    found = found.concat(x.found)
    counted += x.counted
    if (link.old !== link.new) {
      const atOld = await readNew(neu, newBase, link.old, null)
      const c = compareOldAddress(oldFacts, atOld, listed(link.old) ? 'runs' : 'vs')
      found = found.concat(c.found)
      counted += c.counted
    }
    perKey.set(key, (perKey.get(key) ?? 0) + counted)
    perSlice4.set(link.name, (perSlice4.get(link.name) ?? 0) + counted)
    const r = now.resolved
    const heads = r ? [`${key} · scale ${r.scale} (asked ${r.options?.scale}) · Y scale ${now.chart?.facts?.yScale ?? '—'} · Y title ${now.chart?.axisTitles?.[1] ?? '—'}${now.head ? ` · ${now.head.two}` : ''}`] : []
    report(link.name, found, counted, a.notes, heads)
  }
  // Codex 19: every metric and pair compared, with facts.
  if (parts.includes('slice4') && !filter) {
    const missing = SCALE_KEYS.filter((k) => !(perKey.get(k) ?? 0))
    console.log(`  Scale facts per metric and pair: ${SCALE_KEYS.map((k) => `${k} ${perKey.get(k) ?? 0}`).join(', ')}`)
    report('every Scale metric and pair has facts compared (Codex 19)', missing.map((k) => ({ fact: `facts for ${k}`, old: '> 0', new: 0 })), SCALE_KEYS.length, [])
    const missingY = YSCALE_KEYS.filter((k) => !(perKey.get(k) ?? 0))
    console.log(`  Y scale facts per link: ${YSCALE_KEYS.map((k) => `${k} ${perKey.get(k) ?? 0}`).join(', ')}`)
    report('every Y scale link has facts compared (Codex 19)', missingY.map((k) => ({ fact: `facts for ${k}`, old: '> 0', new: 0 })), YSCALE_KEYS.length, [])
  }

  // ---- 7. slice 4's rack links (slice 4 task 5; Codex 19) -----------------------------------------------------------
  if (links4r.length) console.log(`\nExplorer, slice 4: ${links4r.length} rack links from tests/links/explorer.txt, after "// @slice 4"\n`)
  /** @type {Map<string, number>} */
  const perRack = new Map()
  /** @type {Map<string, number>} */
  const perImage = new Map()
  const isImage = (/** @type {Link} */ l) => /[?&]task=image-text(&|$)/.test(l.new)
  for (const { link, key } of links4r) {
    const n = await oneLink3(link, { rack: true, image: isImage(link) })
    perRack.set(key, n)
    if (isImage(link)) perImage.set(key, n)
  }
  // Codex 19: every rack link compared, with facts.
  if (parts.includes('slice4') && !filter) {
    const missing = rackLinks(readLinks(undefined, { slice: 4 })).filter((x) => !(perRack.get(x.key) ?? 0))
    console.log(`  Rack facts per link: ${[...perRack].map(([k, n]) => `${n}`).join(', ')}`)
    report('every rack link has facts compared (Codex 19)', missing.map((x) => ({ fact: `facts for ${x.key}`, old: '> 0', new: 0 })), Math.max(perRack.size, 1), [])
    if (perRack.size < RACK_LINK_COUNT)
      report('the rack links are all there', [{ fact: 'rack links read', old: `${RACK_LINK_COUNT} or more`, new: perRack.size }], 1, [])
  }

  // ---- 8. slice 4's custom Y links (slice 4 task 7; Codex 19) --------------------------------------------------------
  const links4c = parts.includes('slice4') ? customLinks(readLinks(undefined, { slice: 4 })).filter((x) => match(x.link)) : []
  if (links4c.length) console.log(`\nExplorer, slice 4: ${links4c.length} custom Y links from tests/links/explorer.txt, after "// @slice 4"\n`)
  /** @type {Map<string, number>} */
  const perCustom = new Map()
  for (const { link, key } of links4c) perCustom.set(key, await oneLink3(link, { custom: true }))
  // Codex 19: every custom link compared, with facts, the log one among them.
  if (parts.includes('slice4') && !filter) {
    const missing = customLinks(readLinks(undefined, { slice: 4 })).filter((x) => !(perCustom.get(x.key) ?? 0))
    console.log(`  Custom Y facts per link: ${[...perCustom].map(([, n]) => `${n}`).join(', ')}`)
    report('every custom Y link has facts compared (Codex 19)', missing.map((x) => ({ fact: `facts for ${x.key}`, old: '> 0', new: 0 })), Math.max(perCustom.size, 1), [])
    const logLink = [...perCustom].filter(([k]) => /yscale=log/.test(customLinks(readLinks(undefined, { slice: 4 })).find((x) => x.key === k)?.link.new ?? ''))
    if (perCustom.size < CUSTOM_LINK_COUNT || logLink.length !== 1 || !(logLink[0]?.[1] ?? 0))
      report('the custom Y links are all there, the log one with facts', [{ fact: 'custom Y links read', old: `${CUSTOM_LINK_COUNT}, one on a log axis`, new: `${perCustom.size}, ${logLink.length} on a log axis` }], 1, [])
  }

  // ---- 9. slice 4's Image + text links (slice 4 task 9; Codex 19) ---------------------------------------------------
  // The two with the rack chart on were read in part 7, with compareImage too.
  const links4i = parts.includes('slice4') ? imageLinks(readLinks(undefined, { slice: 4 })).filter((x) => match(x.link) && !perImage.has(x.key)) : []
  if (links4i.length) console.log(`\nExplorer, slice 4: ${links4i.length} Image + text links from tests/links/explorer.txt, after "// @slice 4" (and ${perImage.size} with the rack chart, above)\n`)
  for (const { link, key } of links4i) perImage.set(key, await oneLink3(link, { image: true, rack: /[?&]rackview=show/.test(link.new) }))
  // Codex 19: every Image + text link compared, with facts.
  if (parts.includes('slice4') && !filter) {
    const missing = imageLinks(readLinks(undefined, { slice: 4 })).filter((x) => !(perImage.get(x.key) ?? 0))
    console.log(`  Image + text facts per link: ${[...perImage].map(([, n]) => `${n}`).join(', ')}`)
    report('every Image + text link has facts compared (Codex 19)', missing.map((x) => ({ fact: `facts for ${x.key}`, old: '> 0', new: 0 })), Math.max(perImage.size, 1), [])
    if (perImage.size < IMAGE_LINK_COUNT)
      report('the Image + text links are all there', [{ fact: 'Image + text links read', old: `${IMAGE_LINK_COUNT} or more`, new: perImage.size }], 1, [])
  }

  // Slice 4 task 12: every slice 4 link compared, each with facts, whichever part compares it.
  if (parts.includes('slice4') && !filter) {
    const all4 = readLinks(undefined, { slice: 4 })
    const missing = all4.filter((l) => !(perSlice4.get(l.name) ?? 0))
    console.log(`\n  Slice 4: ${perSlice4.size} of ${all4.length} links compared, ${[...perSlice4.values()].reduce((a, b) => a + b, 0)} facts`)
    report('every slice 4 link has facts compared (task 12)', missing.map((l) => ({ fact: `facts for ${l.name}`, old: '> 0', new: 0 })), Math.max(all4.length, 1), [])
    if (all4.length !== SLICE4_LINK_COUNT || perSlice4.size !== SLICE4_LINK_COUNT)
      report('the slice 4 links are all there (task 12)', [{ fact: 'slice 4 links listed and compared', old: SLICE4_LINK_COUNT, new: `${all4.length} listed, ${perSlice4.size} compared` }], 1, [])
  }

  // ---- 5. the drawer links (slice 3 task 10) -----------------------------------------------------------------------
  const drawerLinks = parts.includes('drawer') ? readDrawerLinks().filter(match) : []
  if (drawerLinks.length) console.log(`\nExplorer, the run drawer: ${drawerLinks.length} links from tests/links/drawer.txt, against the old Run details and the old Batches\n`)
  const { copyName } = drawerLinks.length ? await load('/src/domain/explorer/batches.ts') : { copyName: null }
  const drawerPage = drawerLinks.length ? await browser.newPage({ viewport: { width: 1440, height: 900 } }) : null
  if (drawerPage) {
    drawerPage.on('pageerror', (e) => errors.push(`new (drawer): ${e.message}`))
    // Every text the page hands the clipboard, in order (as Run details' parity records it).
    await drawerPage.addInitScript(() => {
      const clip = navigator.clipboard
      if (!clip) return
      const write = clip.writeText.bind(clip)
      /** @type {string[]} */
      const copied = []
      Object.assign(window, { __copied: copied })
      clip.writeText = (text) => {
        copied.push(text)
        return write(text).catch(() => {})
      }
    })
  }
  for (const link of drawerLinks) {
    const page = /** @type {Page} */ (drawerPage)
    const o = await readRunOld(old, oldBase, link.old)
    const asked = parseAddress(link.new).settings
    const id = asked.drawer ?? ''
    await page.goto('about:blank')
    await page.goto(newBase + link.new)
    await page.waitForFunction(() => !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
    const series = await page.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').series?.map((/** @type {{ run: string }} */ x) => x.run) ?? [])
    const drawn = series.includes(id)
    if (drawn) await page.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
    else await page.waitForTimeout(1500)
    /** @type {Found[]} */
    const found = []
    let counted = 0
    /** @param {string} name @param {unknown} a @param {unknown} b @param {boolean} same @param {Accepted} [accepted] */
    const fact = (name, a, b, same, accepted) => {
      counted++
      noteFact(name, a, b, same, accepted)
      if (!same) found.push({ fact: name, old: a, new: b, accepted })
    }
    const open = await page.evaluate(() => !!document.querySelector('dialog.run-drawer[open]'))
    // What the link is for, from the link list and not from the page (slice 3 task 11, Codex #8): every drawer link
    // names a run on its chart, but the one named as not on the chart. Without this a link whose run had dropped off
    // the chart would pass with the drawer closed, and its commands, environment and numbers would go unread.
    const meant = !/not on the chart/.test(link.name)
    fact('the drawer\'s run is on the chart exactly when the link list says so', meant, drawn, meant === drawn)
    fact('the drawer opens exactly when its run is on the chart (D45)', drawn, open, drawn === open)
    if (!open || !o.found) {
      report(link.name, found, counted, [`drawer ${open ? 'open' : 'closed'}; run ${drawn ? 'drawn' : 'not on the chart'}`])
      continue
    }
    // Environment: opened, as a reader would.
    await page.locator('dialog.run-drawer').getByRole('button', { name: 'Environment' }).click()
    await page.waitForTimeout(150)
    // Copy: each command block's button.
    for (const label of ['Server command', 'Client command']) {
      const button = page.locator(`dialog.run-drawer [role="group"][aria-label="${label}"] button`)
      if (await button.count()) await button.first().click()
      await page.waitForTimeout(50)
    }
    const d = await page.evaluate(() => {
      const dialog = /** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))
      const text = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '') : null)
      const section = (/** @type {string} */ name) => [...dialog.querySelectorAll('section')].find((x) => x.querySelector('h3')?.textContent === name) ?? null
      const server = section('Server'), bench = section('Benchmark')
      const env = [...dialog.querySelectorAll('[data-slot="collapsible"]')].find((x) => /Environment/.test(x.querySelector('h3')?.textContent ?? '')) ?? null
      const envList = env?.querySelector('[data-slot="metadata-list"]')
      return {
        facts: JSON.parse(dialog.dataset.drawer ?? 'null'),
        server: text(server?.querySelector('[aria-label="Server command"] pre')),
        serverEmpty: text(server?.querySelector('[data-slot="empty-description"]')),
        flags: [...(server?.querySelectorAll('code') ?? [])].map((c) => c.textContent),
        client: text(bench?.querySelector('[aria-label="Client command"] pre')),
        clientEmpty: text(bench?.querySelector('[data-slot="empty-description"]')),
        environment: envList ? [...envList.querySelectorAll(':scope > [data-slot="metadata-list-item"]')].map((item) => [item.querySelector('dt')?.textContent, item.querySelector('dd')?.textContent]) : [],
        environmentEmpty: text(env?.querySelector('[data-slot="empty-description"]')),
        numbers: Object.fromEntries([...dialog.querySelectorAll('[data-drawer-numbers] dt')].map((dt) => [(dt.textContent ?? '').trim(), (dt.nextElementSibling?.textContent ?? '').trim()])),
        failed: text(dialog.querySelector('[data-drawer-failed]')),
        copied: /** @type {string[]} */ (/** @type {any} */ (window).__copied ?? []),
      }
    })
    // The run, its shape, and the batch shown: the asked batch where the run measured it, else the batch Run details
    // would show (its first with a recorded command), else its first batch (slice 3 task 8, from the old page's facts).
    fact('run', o.id, d.facts?.run, o.id === d.facts?.run)
    fact('shape', o.scen, d.facts?.shape, o.scen === d.facts?.shape)
    /** @type {{ conc: number, ok: boolean, command: boolean }[]} */
    const batches = o.batches
    const measured = batches.map((b) => b.conc)
    const shown = o.asked !== null && measured.includes(o.asked) ? o.asked : (o.picked ?? measured[0] ?? null)
    fact('the batch shown', shown, d.facts?.batch, shown === d.facts?.batch)
    // The server command, as shown and as copied, and its flags.
    fact('server command', o.server, d.server, o.server === d.server)
    fact('server command copied', o.serverCopy, o.serverCopy === null ? null : (d.copied[0] ?? null), o.serverCopy === null || d.copied[0] === o.serverCopy)
    fact('server command not recorded', o.serverMissing, d.serverEmpty, o.serverMissing === d.serverEmpty)
    fact('feature flags', o.flags, d.flags, sameList(o.flags, d.flags))
    // The command of the batch shown: the one stored for that exact shape and batch (Codex 7), never another batch's.
    const want = shown === o.asked && o.exact ? o.exact.command : shown === o.picked ? o.pickedCommand : null
    const clientCopied = d.client === null ? null : (d.copied[o.serverCopy === null ? 0 : 1] ?? null)
    fact(`the command of b${shown}, as copied`, want, clientCopied, want === clientCopied)
    fact(`"No command was recorded for b${shown}." where it recorded none`, want === null, d.clientEmpty === `No command was recorded for b${shown}.`, (want === null) === (d.clientEmpty === `No command was recorded for b${shown}.`) && (want === null) === (d.client === null))
    // The environment, every value.
    /** @type {{ key: string, value: string }[]} */
    const env = o.environment
    fact('environment', env.map((e) => [e.key, e.value]), d.environment, sameList(env.map((e) => [e.key, e.value]), d.environment))
    fact('environment not recorded', o.environmentMissing, d.environmentEmpty, o.environmentMissing === d.environmentEmpty)
    // The numbers: the old Batches cell of this run at the batch shown, for every metric, on an old Explorer address
    // that ticks this run alone at its model and shape.
    const run = index.runs.find((/** @type {{ id: string }} */ x) => x.id === id)
    const ex = await readOldCached(`#explorer?${new URLSearchParams({ model: run.model, scen: o.scen, on: id })}`)
    const col = (ex.runLinks ?? []).findIndex((/** @type {{ href: string }} */ l) => new URLSearchParams(l.href.split('?')[1] ?? '').get('id') === id)
    const remeasuredRun = index.runs.some((/** @type {any} */ x) => x.id !== id && [x.kind, x.task, x.model, x.hw, x.n, x.layout, x.backend, x.ver, x.variant].join('|') === [run.kind, run.task, run.model, run.hw, run.n, run.layout, run.backend, run.ver, run.variant].join('|') && (x.date ?? '') > (run.date ?? ''))
    if (col < 0) {
      fact('numbers: the old Batches has a column for this run', 'a column', 'none', false, remeasuredRun ? A.remeasured : undefined)
    } else {
      const row = (/** @type {string} */ k) => ex.batches[k]?.rows.find((/** @type {{ batch: string }} */ x) => x.batch === `b${shown}`)
      const failedCell = row('tps_kw')?.cells[col]
      if (failedCell?.failed !== undefined) {
        const reason = failedCell.failed === 'failed' ? undefined : failedCell.failed
        const wantText = `b${shown} failed${reason === undefined ? '; no reason was recorded.' : `: ${reason}`}`
        fact('a failed batch: "failed" and the old reason', wantText, d.failed, wantText === d.failed)
      } else {
        for (const m of metrics) {
          const label = copyName(METRICS.find((/** @type {{ id: string }} */ x) => x.id === m.id))
          const cell = row(m.id)?.cells[col]
          fact(`number ${label}`, cell?.text ?? null, d.numbers[label] ?? null, (cell?.text ?? null) === (d.numbers[label] ?? null))
        }
        // A run with no TPS per kW curve (no server power, Codex 16) is read on the old Output TPS chart instead.
        const pointOf = (/** @type {Facts} */ facts) => (facts.curves ?? []).find((/** @type {{ run: string }} */ x) => x.run === id)?.points.find((/** @type {number[]} */ p) => p[1] === shown)
        let point = pointOf(ex)
        if (!point) point = pointOf(await readOldCached(`#explorer?${new URLSearchParams({ model: run.model, scen: o.scen, on: id, y: 'out' })}`))
        const x = point ? (await formatOld(old, [point[2]]))[0] : null
        fact('number TPS / User (the old plotted value, by the old fmt)', x, d.numbers['TPS / User'] ?? null, x === (d.numbers['TPS / User'] ?? null))
      }
    }
    report(link.name, found, counted, [`b${shown} of ${id.slice(0, 40)}…`])
  }
  if (drawerPage) await drawerPage.close()

  // ---- 2. the fresh default (Codex 2) ----------------------------------------------------------------------------
  if (parts.includes('slice2') && (!filter || 'fresh default'.includes(filter))) {
    console.log('\nThe fresh default:')
    const want = await expectedPair(old, oldBase, '#explorer')
    await openNew(neu, newBase + '#explorer')
    const seen = await readNewBasics(neu)
    const drawn = (seen.chart?.facts.series ?? []).map((/** @type {{ run: string }} */ s) => s.run)
    const r = seen.resolved ?? {}
    /** @type {Found[]} */
    const own = []
    const check = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ n) => {
      if (!sameList(o, n)) own.push({ fact, old: o, new: n })
    }
    // On its own terms: the index and the designer's answers, worked out on the old page with the helpers D19 adopts…
    check('model (index + answers)', want.model, r.model)
    check('shape (index + answers)', want.shape, r.shape)
    check('runs (index + answers 1 and 6)', [want.rngd, want.rtx], drawn)
    check('view and shortcut', ['vs', 'same'], [r.view, want.shortcut])
    // …and pinned for this reference site, so the working-out itself cannot drift with the code.
    check('model (pinned)', FRESH_DEFAULT.model, r.model)
    check('shape (pinned)', FRESH_DEFAULT.shape, r.shape)
    check('runs (pinned)', [FRESH_DEFAULT.rngd, FRESH_DEFAULT.rtx], drawn)
    report('fresh #explorer draws the expected model, shape and runs, on their own terms', own, 7, [`expected ${want.model} · ${want.shape} · ${want.rngd} vs ${want.rtx}`, `drawn    ${r.model} · ${r.shape} · ${drawn.join(' vs ')}`])
    // Only then: tick those two on the old page and compare every fact.
    if (!own.length) {
      const q = new URLSearchParams({ model: FRESH_DEFAULT.model, scen: FRESH_DEFAULT.shape, on: `${FRESH_DEFAULT.rngd}~${FRESH_DEFAULT.rtx}`, vs: FRESH_DEFAULT.rtx })
      await oneLink({ name: 'fresh default', old: `#explorer?${q}`, new: '#explorer' }, 'fresh #explorer against the old page with those two runs ticked (on=A~B&vs=B)')
    }
  }

  // ---- 3. Best per side against RNGD vs GPU (Codex 4, 5) -------------------------------------------------------
  if (parts.includes('slice2') && (!filter || 'best per side'.includes(filter))) {
    console.log('\nBest per side, against the old RNGD vs GPU page with Devices "Best per side":')
    /** @type {any[]} */
    const text = generationRuns(index).filter((/** @type {any} */ x) => x.task === 'text')
    const models = [...new Set(text.map((x) => x.model))].sort((a, b) => a.localeCompare(b))
    /** @type {Map<string, any>} */
    const summaries = new Map()
    let same = 0
    /** @type {string[]} */
    const listed = []
    /** @type {{ slo: number, kw: Record<string, string> }[]} */
    const settings = [{ slo: 20, kw: {} }, { slo: 15, kw: {} }, { slo: 20, kw: { kw_rngd: '6', kw_rtx: '1' } }]
    for (const at of settings) {
      for (const model of models) {
        const q = new URLSearchParams({ model, counts: 'best', ...(at.slo !== 20 ? { slo: String(at.slo) } : {}), ...at.kw })
        await openNew(neu, newBase + `#explorer?${q}`)
        const seen = await readNewBasics(neu)
        const shape = seen.resolved?.shape
        const series = /** @type {{ run: string }[]} */ (seen.chart?.facts.series ?? [])
        const byFamily = (/** @type {string} */ f) => {
          const id = series.map((s) => s.run).find((x) => (f === 'rngd' ? x.startsWith('RNGD') : x.startsWith('RTX-PRO-6000')))
          return id ? /** @type {any} */ (index.runs.find((/** @type {{ id: string }} */ x) => x.id === id)) : undefined
        }
        const mine = { rngd: byFamily('rngd'), rtx: byFamily('rtx') }
        const where = `SLO ${at.slo}${Object.keys(at.kw).length ? `, ${new URLSearchParams(at.kw)}` : ''}: ${model} @ ${shape}`
        /** @type {Found[]} */
        const own = []
        // The pair worked out on the old page from the index and answer 6 (Summary's scoring, layouts included).
        const want = await expectedPair(old, oldBase, `#explorer?${q}`)
        if (want.rngd !== (mine.rngd?.id ?? null) || want.rtx !== (mine.rtx?.id ?? null)) own.push({ fact: 'pair (index + answer 6)', old: [want.rngd, want.rtx], new: [mine.rngd?.id, mine.rtx?.id] })
        const c = candidates(text, model, shape)
        const ids = [...c.rngd, ...c.rtx].map((/** @type {{ id: string }} */ x) => x.id).sort()
        if (!c.rngd.length) {
          listed.push(`${where}: no RNGD run, not on RNGD vs GPU`)
          if (own.length) report(where, own, 1, [])
          continue
        }
        const r0 = c.rngd[0]
        const platform = `${r0.hw}|${r0.backend}|${r0.ver}`
        const key = `${shape}|${platform}|${at.slo}|${JSON.stringify(at.kw)}`
        if (!summaries.has(key)) summaries.set(key, await readSummaryBest(old, oldBase, { scen: shape ?? '', rngd: platform, slo: at.slo, kw: at.kw }))
        const sum = summaries.get(key)
        const theirs = [...(sum.pools[model] ?? [])].sort()
        const row = sum.rows.find((/** @type {{ model: string }} */ x) => x.model === model)
        // Slice 5 task 1 (D91): RNGD vs GPU collects RNGD's counts from every run of the RNGD platform, whatever its
        // shape (summary.js:59); Explorer only from runs at the shape. Where the old pool is Explorer's plus such runs
        // alone, the two pages do not choose from the same runs, so the counts are listed, not compared (Codex 4).
        const runOf = (/** @type {string} */ id) => /** @type {any} */ (index.runs.find((/** @type {{ id: string }} */ x) => x.id === id))
        const unshaped = theirs.filter((id) => !ids.includes(id))
        const d91 = unshaped.length > 0 && ids.every((id) => theirs.includes(id)) && unshaped.every((id) => { const r = runOf(id); return r && `${r.hw}|${r.backend}|${r.ver}` === platform && !(r.shapes ?? []).includes(shape) })
        if (d91) listed.push(`${where}: RNGD vs GPU also counts RNGD runs that did not measure this shape (D91, summary.js:59), not compared: ${unshaped.join(', ')}`)
        else if (theirs.join('~') !== ids.join('~')) own.push({ fact: 'the runs both pages choose from', old: theirs, new: ids })
        else if (!row) listed.push(`${where}: left out by RNGD vs GPU (${c.rtx.length ? 'no value on a side' : 'no RTX PRO 6000 run'})`)
        else {
          const counts = [row.rngd, row.gpu]
          const drawn = [mine.rngd?.n ?? null, mine.rtx?.n ?? null]
          if (!sameList(counts, drawn)) own.push({ fact: 'counts', old: `${row.rngdText} · ${row.gpuText}`, new: drawn })
          else same++
          if (mine.rngd?.layout) acceptedCount.set(A.layoutWinner, (acceptedCount.get(A.layoutWinner) ?? 0) + 1)
        }
        compared += 2
        if (own.length) report(where, own, 2, [])
        else {
          flushFacts(where, 2, [])
          RECORD.lines.push(`${oneLine(where)}\tcounts and their runs\tsame\t${digest([theirs, row ? [row.rngd, row.gpu] : null])}\t${digest(ids)}`)
        }
      }
    }
    console.log(`  ${same} counts equal the old page's; listed, not compared:\n    ${listed.join('\n    ') || 'none'}`)
  }

  await old.close()
  await neu.close()
  console.log(`\nExplorer: ${compared} facts compared`)
  // Slice 5 task 1 (Codex #14): a full run writes its fact record and diffs it with the saved one, line for line.
  const full = !filter && ['slice2', 'slice3', 'drawer', 'slice4'].every((p) => parts.includes(p))
  if (full) {
    const r = writeRecord()
    console.log(`Explorer fact record: ${r.lines} lines -> ${RECORD_LATEST}`)
    if (r.saved) console.log(`  saved as the record later runs must equal: ${RECORD_BASE}`)
    else if (!r.base) console.log(`  no saved record at ${RECORD_BASE} to diff with`)
    else if (r.diff.length) {
      console.log(`DIFFERENT  Explorer's fact record equals the saved one line for line (${RECORD_BASE})\n   ${r.diff.length} lines differ:`)
      failedAssertion(`Explorer's fact record equals the saved one line for line (${RECORD_BASE})`)
      for (const d of r.diff.slice(0, process.env.PARITY_ALL ? r.diff.length : 20)) console.log(`   ${d}`)
      unexpected++
      failedLinks++
    } else console.log(`  equal line for line to the saved record (${RECORD_BASE})`)
  }
  console.log(`Explorer: the head and the caption as drawn checked against the basis blob (B2 task 7) on ${BASIS_CHECKED.heads} pages and ${BASIS_CHECKED.files} file reads`)
  if (full && (BASIS_CHECKED.heads === 0 || BASIS_CHECKED.files === 0)) {
    console.log('DIFFERENT  the head and the caption as drawn are checked against the basis blob on some page and some file read (B2 task 7)')
    failedAssertion('the head and the caption as drawn are checked against the basis blob on some page and some file read (B2 task 7)')
    unexpected++
    failedLinks++
  }
  // Task 12: the whole comparison does not shrink (a filtered or partial run is not held to it).
  if (!filter && ['slice2', 'slice3', 'drawer', 'slice4'].every((p) => parts.includes(p)) && compared < EXPLORER_FACTS_MIN) {
    console.log(`DIFFERENT  Explorer compares at least ${EXPLORER_FACTS_MIN} facts (task 12's count)\n   facts compared\n     old: ${EXPLORER_FACTS_MIN}\n     new: ${compared}`)
    failedAssertion(`Explorer compares at least ${EXPLORER_FACTS_MIN} facts (task 12's count)`)
    unexpected++
    failedLinks++
  }
  // Task 12: every accepted difference is printed with its reason and a link that shows it (or says none does).
  const unlinked = Object.values(A).filter((a) => !a.id || !a.reason || !a.link)
  if (unlinked.length) {
    console.log(`DIFFERENT  every accepted difference has its reason and its link\n   ${unlinked.map((a) => a.id).join('\n   ')}`)
    failedAssertion(`every accepted difference has its reason and its link`)
    unexpected += unlinked.length
    failedLinks++
  }
  console.log('\nExplorer, accepted differences (do not fail the run):')
  for (const a of Object.values(A)) console.log(`  ${a.compared === false ? '   —  ' : `${String(acceptedCount.get(a) ?? 0).padStart(4)} ×`} ${a.id}: ${a.reason}${a.link ? `\n         link: ${a.link}` : ''}`)
  console.log('\nExplorer, by design and not compared:')
  for (const a of NOT_COMPARED) console.log(`         ${a.id}: ${a.reason}`)
  if (errors.length) console.log(`\nErrors thrown by a page:\n  ${errors.join('\n  ')}`)
  console.log(unexpected || errors.length ? `\nExplorer FAIL: ${unexpected} unexpected differences on ${failedLinks} comparisons${errors.length ? `, ${errors.length} page errors` : ''}` : '\nExplorer PASS: no unexpected difference')
  return unexpected + errors.length
}
