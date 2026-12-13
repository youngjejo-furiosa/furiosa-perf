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
//      the multiple: the unrounded figure within TOLERANCE, the header's and the arrow's text against the old arrow's,
//      and the ratio the portal hands the chart (callout.ratio) equal to its own figure (Codex 3: the visible number
//      cannot tell the portal's ratio from the kit's own);
//      the "not measured" side; the server power fields and the server power sentence; rack power (Codex 11: equal to
//      the old field where it shows, and 15 kW, an override above zero, else 15 on every link);
//      each run link's target (header and Batches column heads);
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
// Accepted differences are listed one by one in ACCEPTED, each holding only for the exact case named; differences
// that are by design and not compared are listed in NOT_COMPARED. Anything else fails the run.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE_OLD, sourceModules } from './harness.mjs'
import { expectedPair, expectedReleases, formatOld, oldPage, parseAddress, readAtSloTpsUser, readDrawerLinks, readLinks, readOld, readReleases, readRunOld, readSummaryBest, releasesComparable } from './explorer-old.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').Browser} Browser */
/** @typedef {import('./explorer-old.mjs').Link} Link */
/** @typedef {Record<string, any>} Facts */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: Accepted }} Found */
/** @typedef {{ id: string, reason: string, link?: string, compared?: false }} Accepted */

// Both pages compute each value with the same JavaScript arithmetic, so equality is expected; the tolerance only
// absorbs a different order of operations: 1e-9 of the value (absolute under 1).
export const TOLERANCE = 1e-9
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

// ---- the accepted differences ---------------------------------------------------------------------------------
// Each is named by an id and holds only for the exact difference its caller checks. The links each one names are those
// of tests/links/explorer.txt (with the link that shows it, where one does).
/** @type {Record<string, Accepted>} */
const A = {
  modelOrder: {
    id: 'model list order',
    reason:
      'The model list is featured models first, then family by family (D28, K9); the old list was by name. Compared as a set.',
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
      "A run's name in the header and in a Batches head opens the run drawer (D45; slice 3 task 9): its link is the page's own address with drawer=<run>, and the drawer's \"Open full run page\" goes to Run details on that run and the shape shown. The old legend linked straight to Run details. Compared: the drawer's run is the old link's run, and the old link's shape is the shape the page shows (explorer-drawer.mjs follows the drawer to Run details in the browser).",
  },
  header: {
    compared: false,
    id: "the header's wording",
    reason:
      'The old page had a caption and a "× RNGD vs" select; the new page has the three basis lines (D25). Only their figures are compared: the multiple, the side not measured, the run names, the dates and the server power.',
  },
  scale8: {
    id: 'scale=8card not applied',
    reason:
      'Chart options are slice 4 (task 3): on scale=8card the new page draws and tabulates Output TPS, Total TPS and Power as measured. Checked exactly: each plotted y times 8 / devices is the old y, and the multiple and those three tables equal the old page\'s on the paired link without scale (1.8× where the old page reads 0.9×).',
    link: 'Output TPS per 8-card server (scale=8card, not built in slice 2); paired with "Output TPS as measured, counts differ"',
  },
  layoutWinner: {
    id: 'a winning layout run',
    reason:
      'Best per side scores every run, layouts included, and draws the winner with its layout named (answer 6, Codex 5); the old RNGD vs GPU page printed the plain run\'s value under that count. The counts are equal.',
    link: 'Best per side scores layout runs too: RNGD ×4 tp2-dp2; RTX ×1 and ×2 tie, so ×1 (Codex 5)',
  },
  customY: {
    id: 'Custom Y not built',
    reason: 'The formula panel is slice 4 (D13): y=custom draws TPS per kW, with its multiple and its table; the old custom Y, its table and its (absent) multiple are not compared.',
    link: 'GPU y = 0 at the SLO: no arrow and no sentence (custom Y, not built: the new page draws TPS per kW)',
  },
  oldDefault: {
    id: 'old links with no tick that applies',
    reason:
      'The old page drew RNGD with every GPU\'s nearest run and no GPU picked for a multiple; the new view draws RNGD against RTX PRO 6000 only (D18, plan section 7). Compared on the runs the new page draws; the old extra runs, the old missing multiple and the extra server power figures are accepted.',
    link: 'fresh, the old page\'s own default; a ticked run of this model with no points at this shape; a ticked run id that no longer exists',
  },
  concHeader: {
    id: 'the multiple on X as Concurrency',
    reason: 'The header keeps the multiple read on TPS / User when X is Concurrency (decision 3); the old page and the arrow give none there.',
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
      'Line 2 reads "RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, …" (D37, D38, slice 3 task 4); the old caption named nothing. Compared instead: each version named is a link that opens the drawer on the drawn run of that version; the Batches heads are compared in full.',
    link: 'five releases at ×4, two of them pre-releases (b1, b3); 2026.3.0b3 does not reach SLO 20; 2026.3.0 and 2026.4.0 nearly coincide',
  },
  releaseChange: {
    id: 'release change figures where the old Explorer had no figure',
    reason:
      'The old Explorer never divides one RNGD run by another (plan section 3). Each figure is compared, unrounded and as written at two decimals (question 2), with the old page\'s own reader (yAtX) on the old page\'s own plotted points, read with x=tps_user (Codex 6), and, where the runs, predecessor and ends are the same and both readers give a value (Codex 5), with the old Releases page\'s step and total.',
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
    reason: 'The kit draws no SLO guide where no curve has a value (SLO 1, SLO 500); the old chart stretched its axis to the SLO. The header says it (task 7, plan question 7).',
    link: 'SLO below every measured speed per user; SLO above every measured speed per user',
  },
}

// By design and not compared at all: listed so the run says so.
const NOT_COMPARED = [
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
    id: 'Embedding and Rerank, Image + text',
    reason: 'Not rebuilt (D13): only the task, the tasks offered and (for Image + text) the scenario are compared. "Pick runs…" is drawn from slice 3 task 7 and compared in full, as any drawn view.',
  },
]

// ---- reading the new page ----------------------------------------------------------------------------------------

/** Opens an address in a fresh document; waits for the chart, or for the line saying why there is none. @param {Page} page */
async function openNew(page, /** @type {string} */ url) {
  await page.goto('about:blank')
  await page.goto(url)
  await page.waitForFunction(
    () =>
      !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
      (!!document.querySelector('[data-resolved]') && /is not rebuilt yet/.test(document.querySelector('main')?.textContent ?? '')) ||
      /No fixed-length/.test(document.querySelector('main')?.textContent ?? ''),
    null,
    { timeout: 15000 },
  ).catch(async (e) => {
    // Slice 3 (Codex 20): Batches drawn but no chart is a fact the comparison reports, not a failure to read.
    if (!(await page.evaluate(() => !!document.querySelector('[data-resolved] table.batches-table')))) throw e
  })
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
    const line = (/** @type {number} */ n) => /** @type {HTMLElement | null | undefined} */ (card?.querySelector(`[data-basis="${n}"]`))
    // A run named in line 2: the link's text, and the text after it up to " vs " or the line's end (" · furiosa-llm 2026.4.0").
    const two = line(2)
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
          }
        : null,
      head: card
        ? {
            title: card.querySelector('[data-slot="card-title"] h2')?.textContent ?? null,
            two: two?.textContent ?? '',
            three: line(3)?.textContent ?? '',
            multiple: two?.querySelector('[data-basis-multiple]')?.textContent ?? null,
            figures: [...(two?.querySelectorAll('[data-basis-multiple]') ?? [])].map((m) => m.textContent ?? ''),
            named,
          }
        : null,
      // Slice 3: the chart's visible line names (on the lines, or the legend the kit falls back to), the warning for
      // ticked runs that cannot be drawn, and the Pick runs… list (every row, folded or not).
      drawnChart: !!host?.querySelector('[data-slot="pareto-chart"] svg'),
      names: [...(svg?.querySelectorAll('.ui-pareto-chart-name, [class*="legend-name"]') ?? [])].map((t) => t.textContent ?? ''),
      gone: [...document.querySelectorAll('main [data-slot="alert"]')].map((a) => a.textContent ?? '').join(' '),
      list: [...document.querySelectorAll('.run-list [data-run]')].map((row) => ({
        run: /** @type {HTMLElement} */ (row).dataset.run ?? '',
        checked: !!(/** @type {HTMLInputElement | null} */ (row.querySelector('input[type="checkbox"]'))?.checked),
      })),
    }
  })
  // Power and cost: opened, its fields read (the summary on the closed row is checked against them).
  /** @type {{ summary: string, fields: Record<string, string>, rack: string | null }} */
  let power = { summary: '', fields: {}, rack: null }
  const fold = page.getByRole('button', { name: /^Power and cost/ })
  if ((await fold.count()) === 1) {
    const summary = (await fold.textContent()) ?? ''
    if ((await fold.getAttribute('aria-expanded')) !== 'true') await fold.click()
    await page.waitForFunction(() => [...document.querySelectorAll('label')].some((l) => l.textContent === 'Rack power · kW'), null, { timeout: 5000 })
    power = await page.evaluate((summaryText) => {
      /** @type {Record<string, string>} */
      const fields = {}
      let rack = null
      for (const label of document.querySelectorAll('label')) {
        const input = /** @type {HTMLInputElement | null} */ (label.htmlFor ? document.getElementById(label.htmlFor) : null)
        if (!input || input.tagName !== 'INPUT') continue
        if (label.textContent === 'Rack power · kW') rack = input.value
        else if (['RNGD', 'RTX PRO 6000', 'H100', 'H200'].includes(label.textContent ?? '')) fields[label.textContent ?? ''] = input.value
      }
      return { summary: summaryText, fields, rack }
    }, summary)
  }
  return { ...basics, power }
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
        (label) => document.querySelector('table.batches-table')?.getAttribute('aria-label') === `Batches · ${label}` || /No run to show/.test(document.querySelector('main')?.textContent ?? ''),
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
// "RNGD 3 kW, RTX PRO 6000 6.5 kW" anywhere in a text, as name → figure.
const powerPairs = (/** @type {string | null | undefined} */ text) =>
  Object.fromEntries([...(text ?? '').matchAll(/(RNGD|RTX PRO 6000|H100|H200) ([\d.]+) kW/g)].map((m) => [m[1], m[2]]))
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
 * @param {{ name: string, newHash: string, index: { runs: { id: string, n: number, date: string | null }[], generated: string },
 *   paired?: Facts, view: string, s3?: Slice3Context }} ctx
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
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  const r = now.resolved
  const name = ctx.name
  const oldDefault = name.startsWith('fresh,') || name.startsWith('a ticked run of this model with no points') || name.startsWith('a ticked run id that no longer exists')
  const custom = old.y === 'custom'
  const scale8 = old.scale === '8card'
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
  fact('y', old.y, r.y, old.y === r.y, custom && r.y === 'tps_kw' ? A.customY : undefined)
  // The SLO the old page uses (explorer.js:260), read in the page by the same rule as its Summary reader.
  fact('slo', old.tpsPerKwAtSloSlo, r.slo, old.tpsPerKwAtSloSlo === r.slo)
  fact('Batches metric', old.tableMetric, r.table, old.tableMetric === r.table, custom && r.table === 'tps_kw' ? A.customY : undefined)
  fact('view', ctx.view, r.view, ctx.view === r.view)

  // Rack power (Codex 11): the old field where it shows, and the old rule on every address (15, or a rack above zero).
  const askedRack = Number(parseAddress(ctx.newHash).settings.rack)
  const wantRack = String(askedRack > 0 ? askedRack : 15)
  fact('rack power (the old rule: 15 kW, or a rack above zero)', wantRack, now.power.rack, now.power.rack === wantRack)
  if (old.rackShown !== null && old.rackShown !== undefined) fact('rack power (old field)', old.rackShown, now.power.rack, Number(old.rackShown) === Number(now.power.rack))
  fact('Power and cost: closed row equals its fields', now.power.summary, now.power.fields, Object.entries(now.power.fields).every(([n, v]) => now.power.summary.includes(`${n} ${v} kW`)) && now.power.summary.includes(`Rack power: ${now.power.rack} kW`))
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
  /** @type {{ series: { run: string, name: string, points: [number, number, number][] }[], multiple: number | null, lead?: string, against?: string, callout?: { at: number, against?: string, ratio?: Record<string, number> } }} */
  const f = now.chart.facts
  const newRuns = f.series.map((s) => s.run)
  const runN = (/** @type {string} */ id) => ctx.index.runs.find((x) => x.id === id)?.n ?? NaN

  // The runs drawn.
  const runsSame = sameSet(newRuns, old.shown)
  const s3 = ctx.s3
  const extraRemeasured = !!s3 && old.shown.every((/** @type {string} */ id) => newRuns.includes(id)) && newRuns.filter((id) => !old.shown.includes(id)).every((id) => s3.remeasured(id))
  fact('runs drawn', old.shown, newRuns, runsSame, !runsSame && oldDefault && newRuns.every((id) => old.shown.includes(id)) ? A.oldDefault : !runsSame && extraRemeasured ? A.remeasured : undefined)
  // Each run's hardware, count, layout, backend and version: the old legend's words against the new header's and the
  // Batches column head's.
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
    fact(`run ${i + 1}: a swapped hand-picked count said in the header (13 Dec)`, noteWanted, noteShown, noteWanted === noteShown)
    const headWords = named ? identity(`${named.text.replace(SWAP, '')} ${named.after}`) : null
    // Codex 15: a name gains the measured day where two shown runs would read alike (slice 3 task 3).
    const apart = (/** @type {string | null} */ words) => !!s3 && words === `${identity(o.text)} measured ${s3.dayOf(id)}`
    // Across releases names releases in line 2, not runs: compared in compareSlice3.
    if (ctx.view !== 'releases') fact(`run ${i + 1}: hardware, count, backend, version (header)`, identity(o.text), headWords, identity(o.text) === headWords, apart(headWords) ? A.namesApart : undefined)
    const col = now.batches[r.table]?.columns?.find((/** @type {{ run: string }} */ c) => c.run === id)
    const colWords = col ? identity(`${col.name} ${col.sub}`) : null
    fact(`run ${i + 1}: hardware, count, backend, version (Batches head)`, identity(o.text), colWords, identity(o.text) === colWords, apart(colWords) ? A.namesApart : undefined)
    // Where each run's link leads: the old legend's target, plus (accepted) the address's kw_ keys.
    const kwAsked = Object.fromEntries(Object.entries(parseAddress(ctx.newHash).settings).filter(([k]) => k.startsWith('kw_')))
    for (const [where, href] of /** @type {const} */ ([['header', named?.href ?? ''], ['Batches head', col?.href ?? '']])) {
      if (where === 'header' && ctx.view === 'releases') continue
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

  // Every plotted point, unrounded (Codex 1): batch exactly, x and y within the tolerance.
  for (const s of f.series) {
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
    // scale=8card, not applied: each new y times 8 / devices must be the old y exactly (within the tolerance).
    const y8 = scale8 && s.points.every((p, i) => close((p[2] * 8) / runN(s.run), op[i][2]))
    fact(`y plotted, ${s.name}`, op.map((/** @type {number[]} */ p) => p[2]), s.points.map((p) => p[2]), yOk, custom ? A.customY : y8 ? A.scale8 : undefined)
  }

  // The multiple. Old: the arrow's text and its unrounded figure (yAtX on the plotted values). New: the blob's
  // unrounded figure, the header's text, the arrow's text, and the ratio handed to the chart (Codex 3).
  const pairedText = ctx.paired?.multipleText ?? null
  const text = f.multiple === null ? null : `${f.multiple.toFixed(1)}×`
  const headText = now.head.multiple
  const arrowText = now.chart.numbers.length ? now.chart.numbers.join(' ') : null
  /** @param {string | null} n */
  const multipleAccepted = (n) =>
    oldDefault && old.multipleText === null ? A.oldDefault
    : s3?.rngdReference && old.multipleText === null ? A.rngdReference
    : s3 && s3.remeasured(f.lead ?? '') && !old.shown.includes(f.lead) && old.multipleText === null ? A.remeasured
    : custom ? A.customY
    : scale8 && n === pairedText ? A.scale8
    : undefined
  if (ctx.view !== 'releases') fact('multiple, header', old.multipleText, headText, headText === old.multipleText, multipleAccepted(headText) ?? (r.x === 'conc' && headText === text && old.multipleText === null ? A.concHeader : undefined))
  fact('multiple, arrow', old.multipleText, arrowText, arrowText === old.multipleText, multipleAccepted(arrowText))
  if (typeof old.multiple === 'number' && f.multiple !== null && !scale8) fact('multiple, unrounded', old.multiple, f.multiple, close(f.multiple, old.multiple))
  // One multiple: wherever both show, the arrow's number is the header's.
  if (arrowText !== null && headText !== null) fact('the arrow\'s number is the header\'s', headText, arrowText, headText === arrowText)
  // The ratio handed to the chart is the portal's figure (Codex 3): present whenever the chart writes a number, and
  // whenever there is a multiple on TPS / User for a metric that has one.
  const ratio = f.callout?.ratio?.[String(f.callout.at)]
  if (arrowText !== null || (f.multiple !== null && r.x === 'tps_user')) fact('callout.ratio is the portal\'s multiple', f.multiple, ratio ?? null, ratio !== undefined && ratio === f.multiple)
  // The side not measured.
  const oldSide = old.notMeasured ? (/multiplier: RNGD was not measured/.test(old.notMeasured) ? 'RNGD' : 'the other run') : null
  const said = /No multiple: (.*?) was not measured at ([\d.]+) tok\/s per user\./.exec(now.head.two)
  const newSide = said ? ((said[1] ?? '').startsWith('RNGD') ? 'RNGD' : 'the other run') : null
  fact('side not measured at the SLO', oldSide, newSide, oldSide === newSide && (!said || Number(said[2]) === old.tpsPerKwAtSloSlo), custom ? A.customY : undefined)
  // The SLO guide where the old page drew one (its SLO field shows, on TPS / User).
  const oldGuide = old.sloShown !== null && old.x === 'tps_user'
  const guideAccepted = oldDefault ? A.oldDefault : r.slo === 1 || r.slo === 500 ? A.guideRange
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
  fact('server power sentence', oldPower, newPower, powerSame, !powerSame && oldDefault && subset ? A.oldDefault : custom ? A.customY : remeasuredPower ? A.remeasured : undefined)

  // Batches: every metric, every row, every cell; an old greyed cell must be "failed" with the old title as reason.
  for (const [k, t] of Object.entries(/** @type {Record<string, { columns: string[], rows: { batch: string, cells: { text: string, failed?: string }[] }[] }>} */ (old.batches))) {
    if (k === 'custom') {
      fact('Batches custom', 'the old custom table', 'not built', false, A.customY)
      continue
    }
    const nt = now.batches[k]
    if (!nt) {
      fact(`Batches ${k}`, 'a table', 'none', false)
      continue
    }
    // Old columns are in the old legend's order (both iterate the runs shown, explorer.js:409, 430); the column head
    // names hardware, count, backend and version, without a layout.
    const oldCol = (/** @type {string} */ id) => {
      const i = old.runLinks.findIndex((/** @type {{ href: string }} */ l) => target(l.href).rest.id === id)
      const words = identity((old.runLinks[i]?.text ?? '').replace(/ tp\d+-dp\d+/, ''))
      return i >= 0 && identity((t.columns[i] ?? '').replace(/^●\s*/, '')) === words ? i : -1
    }
    const pairedTable = scale8 && ['out', 'total', 'power'].includes(k) ? ctx.paired?.batches?.[k] : undefined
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
        if (pairedTable) {
          const pc = pairedTable.rows.find((/** @type {{ batch: string }} */ x) => x.batch === row.batch)?.cells[oi]
          fact(where, cell.text, value, cell.text === value, value === pc?.text && pc?.failed === undefined ? A.scale8 : undefined)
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
    if (!same) found.push({ fact, old: o, new: n, accepted })
  }
  // The warning for ticked IDs that cannot be drawn (D43): every ID of `on` that is not on the site is named, and no
  // ID that is drawn.
  const ticked = (c.asked.on ?? '').split('~').filter(Boolean)
  for (const id of ticked.filter((x) => !c.onSite(x))) fact(`the warning names ${id.slice(0, 32)}…`, 'dropped silently', now.gone.includes(id) ? 'named' : 'not named', false, now.gone.includes(id) ? A.goneWarning : undefined)
  const f = now.chart?.facts
  if (!f) return { found, counted }
  /** @type {string[]} */
  const series = f.series.map((/** @type {{ run: string }} */ x) => x.run)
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
    fact('the chart\'s visible names are the versions, each once (D38)', [...versions].sort(), [...now.names].sort(), sameList([...versions].sort(), [...now.names].sort()))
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
    if (!same) found.push({ fact: `old address: ${fact}`, old: o, new: n, accepted })
  }
  if (!r) return { found: [{ fact: 'old address: resolved', old: 'the old page', new: 'nothing', accepted: undefined }], counted: 1 }
  fact('task', old.task, r.task, old.task === r.task)
  if (!old.models) return { found, counted }
  fact('model', old.model, r.model, old.model === r.model)
  fact('shape', old.shape, r.shape, old.shape === r.shape)
  fact('x', old.x, r.x, old.x === r.x)
  fact('y', old.y, r.y, old.y === r.y, old.y === 'custom' && r.y === 'tps_kw' ? A.customY : undefined)
  fact('slo', old.tpsPerKwAtSloSlo, r.slo, old.tpsPerKwAtSloSlo === r.slo)
  fact('view', view, r.view, view === r.view)
  for (const [key, value] of Object.entries(/** @type {Record<string, string>} */ (old.serverPower ?? {}))) {
    const family = FAMILY_OF_KEY[key] ?? key
    fact(`server power ${family}`, value, now.power.fields[family], Number(value) === Number(now.power.fields[family]))
  }
  return { found, counted }
}

// ---- the run -------------------------------------------------------------------------------------------------------

/**
 * Runs the Explorer comparison. Prints as it goes; returns the number of unexpected differences and page errors.
 * @param {{ browser: Browser, oldBase: string, newBase: string, filter?: string, parts?: string[] }} o
 */
export async function explorerParity({ browser, oldBase, newBase, filter, parts = ['slice2', 'slice3', 'drawer'] }) {
  const load = await sourceModules()
  const { METRICS } = await load('/src/domain/metrics.ts')
  const { candidates } = await load('/src/domain/explorer/compare.ts')
  const { generationRuns } = await load('/src/domain/versions.ts')
  /** @type {{ id: string, label: string }[]} */
  const metrics = METRICS.filter((/** @type {{ built: boolean }} */ m) => m.built).map((/** @type {{ id: string, label: string }} */ m) => ({ id: m.id, label: m.label }))
  const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
  const match = (/** @type {Link} */ l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter)
  const links = parts.includes('slice2') ? readLinks().filter(match) : []
  const links3 = parts.includes('slice3') ? readLinks(undefined, { slice: 3 }).filter(match) : []

  const old = await oldPage(browser)
  const neu = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  /** @type {string[]} */
  const errors = []
  old.on('pageerror', (e) => errors.push(`old: ${e.message}`))
  neu.on('pageerror', (e) => errors.push(`new: ${e.message}`))
  /** @type {Map<Accepted, number>} */
  const acceptedCount = new Map()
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
    const bad = found.filter((x) => !x.accepted)
    for (const x of found) if (x.accepted) acceptedCount.set(x.accepted, (acceptedCount.get(x.accepted) ?? 0) + 1)
    console.log(`${bad.length ? 'DIFFERENT' : 'same     '}  ${name}  (${counted} facts${found.length - bad.length ? `, ${found.length - bad.length} accepted` : ''})`)
    for (const h of heads) console.log(`           ${h}`)
    for (const n of notes) console.log(`           ${n}`)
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
    // The paired link of scale=8card: the same old address without the scale (Codex 9).
    const paired = oldFacts.scale === '8card' ? await readOldCached(link.old.replace(/&scale=8card/, '')) : undefined
    const now = await readNew(neu, newBase, link.new, metrics)
    const view = applied(link.new) ? 'runs' : 'vs'
    const a = compareExplorer(oldFacts, now, { name: link.name, newHash: link.new, index, paired, view })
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

  /** A slice 3 link: as a slice 2 link, then its own facts (compareSlice3). @param {Link} link */
  const oneLink3 = async (link) => {
    const oldFacts = await readOldCached(link.old)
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
      expected = await expectedReleases(old, oldBase, link.new)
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
    const now = await readNew(neu, newBase, link.new, metrics)
    const a = compareExplorer(oldFacts, now, { name: link.name, newHash: link.new, index, view, s3 })
    const b = compareSlice3(oldFacts, now, s3)
    let found = a.found.concat(b.found)
    let counted = a.counted + b.counted
    if (link.old !== link.new) {
      const atOld = await readNew(neu, newBase, link.old, null)
      const c = compareOldAddress(oldFacts, atOld, listed(link.old) ? 'runs' : 'vs')
      found = found.concat(c.found)
      counted += c.counted
    }
    const r = now.resolved
    const heads = r ? [`${r.task} · ${r.model ?? '—'} · ${r.shape ?? '—'} · ${r.x}/${r.y} · SLO ${r.slo} · view ${r.view}${now.head ? ` · ${now.head.two}` : ''}`] : []
    report(link.name, found, counted, a.notes, heads)
  }

  if (links.length) console.log(`\nExplorer: ${links.length} links from tests/links/explorer.txt (old ${oldBase}, new ${newBase})\n`)
  for (const link of links) await oneLink(link)

  // ---- 4. slice 3's links (slice 3 task 10) ---------------------------------------------------------------------
  if (links3.length) console.log(`\nExplorer, slice 3: ${links3.length} links from tests/links/explorer.txt, after "// @slice 3"\n`)
  for (const link of links3) await oneLink3(link)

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
        if (theirs.join('~') !== ids.join('~')) own.push({ fact: 'the runs both pages choose from', old: theirs, new: ids })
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
      }
    }
    console.log(`  ${same} counts equal the old page's; listed, not compared:\n    ${listed.join('\n    ') || 'none'}`)
  }

  await old.close()
  await neu.close()
  console.log(`\nExplorer: ${compared} facts compared`)
  console.log('\nExplorer, accepted differences (do not fail the run):')
  for (const a of Object.values(A)) console.log(`  ${a.compared === false ? '   —  ' : `${String(acceptedCount.get(a) ?? 0).padStart(4)} ×`} ${a.id}: ${a.reason}${a.link ? `\n         link: ${a.link}` : ''}`)
  console.log('\nExplorer, by design and not compared:')
  for (const a of NOT_COMPARED) console.log(`         ${a.id}: ${a.reason}`)
  if (errors.length) console.log(`\nErrors thrown by a page:\n  ${errors.join('\n  ')}`)
  console.log(unexpected || errors.length ? `\nExplorer FAIL: ${unexpected} unexpected differences on ${failedLinks} comparisons${errors.length ? `, ${errors.length} page errors` : ''}` : '\nExplorer PASS: no unexpected difference')
  return unexpected + errors.length
}
