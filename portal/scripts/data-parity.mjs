/// <reference lib="dom" />
// Data in the new app against the old page (slice 7): the part of `npm run parity -- --only data`. Both sites are
// served by parity.mjs (old 5183, new 5184) from the same data folder.
//
// For every link of tests/links/data.txt (scripts/data-old.mjs: a fixed count), the old page is read live at the old
// address (its reader's own checks must hold, or the run fails) and the new page at the new address, and what each
// shows is compared (D123: no facts blob; the new page is read as drawn, through its markers data-control, data-total,
// data-data-filters and data-data-csv). Files are compared with the old page's files that scripts/data-old.mjs kept
// (.local/parity/data-old/, by identity and SHA-256; the reference must be of the same site).
//
// Each comparison and each accepted difference says from which task of the slice it holds (the plan's Codex review,
// #19): COMPARISONS whose `from` is at most DATA_TASK run, and every one of them must compare facts on every link;
// DIFFERENCES whose `from` is at most DATA_TASK may be accepted, and on a run of every link each of those a link can
// show must be seen at least once. A difference accepted with a reason off the list, or one not yet switched on, fails.
// Task 8 sets DATA_TASK to the last task, so the full list then holds.
//
// Task 5: the page's head, its filters (each select's label, the option it shows, its value and its options, the
// search's label, text and placeholder, the button) and the four totals with Failed points' colour; and the runs CSV
// "Download CSV" saves (moved forward from task 6, so that searching then downloading is checked with the search, #10).
// Task 6: the runs table: its panel's title, the heads, every row in order by run id, each cell's words, the tone of
// the Failed cell, both links (words, address, download) and the line for no rows; the caption.
// Task 7: the download tiles: each panel's presence, title and line, each tile's kind, raw key, name and line, in order;
// and every tile's file on every link, each click saving exactly one file (a page-wide count, the plan's Codex review,
// #2), held by identity (the link, the kind, the raw key: #3) to the old page's name, anchor name and bytes.
// Feedback round 1 task 10 (F20, F21): the tiles and the table are on three tabs of one panel, "Download by", and the
// kit keeps the two panels not shown in the document, hidden. The page is read one tab at a time (readDataNew): each
// tab chosen by its trigger, checked as the one selected with its panel the one shown, and read in that panel only;
// the tile files are clicked the same way, tab by tab (the round plan's Codex review, #19). The panel, its tabs and the
// arrival are facts of their own, under two listed differences ("Download by tabs", "no rows on each tab"); D125 (7)
// went. The record follows through a proved map (the task's report).
// Feedback round 1 task 11 (F22, F23): each tile tab has a "Sort by" above its line and the Run tab's heads sort; with no
// key every order is the old page's, which the comparisons above already hold link by link. Each tab's sort control on
// arrival is a fact of its own, under the listed difference "Data sorting"; the tile tabs' lines say "on the Run tab"
// where the old ones said "shown below" ("Run tab wording"). The record follows through a proved map.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { DATA_LINK_COUNT, dataOldPage, oldFile, oldFileBytes, readDataLinks, readDataOld, readDataOldManifest, sameIdentities } from './data-old.mjs'
import { FactRecord, saveAsked, tally } from './fact-record.mjs'
import { download, failedAssertion, PORTAL, printDiagnostic, recordSaves, SITE_OLD } from './harness.mjs'
import { runOut } from './run-out.mjs'

/** @typedef {import('./data-old.mjs').DataLink} DataLink */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: string }} Found */

// The task of the slice whose comparisons and differences are switched on (#19). Task 8 raised it to the last task that
// adds to parity (DATA_LAST_TASK): every comparison and every listed difference is on, and a full run fails if one is not.
export const DATA_LAST_TASK = 8
export const DATA_TASK = 8

/**
 * The accepted differences from the old page (D125, and the calls made since), one list. A difference found on a link
 * is accepted only under an id on this list; any other fails the run.
 * - `shown: 'link'`: some link of tests/links/data.txt shows it, and a run of every link must see it at least once.
 * - `held`: no reference link can show it (the reference data never reaches it, or it is behaviour, not a fact on the
 *   page); the named file must hold the named test or check, word for word, or the run fails.
 * @type {{ id: string, from: number, reason: string, decided: string, shown?: 'link', held?: { file: string, has: string }[] }[]}
 */
export const DIFFERENCES = [
  { id: 'D125 (1) names', from: 5, decided: 'D111, D125 (1); slice 5 call 2', shown: 'link', reason: 'hardware is written by the portal\'s shared names ("RTX PRO 6000", "H100 80GB HBM3") in the filter, the table and the platform tiles; the address, the CSV cells and the file names keep the raw value' },
  { id: 'D125 (2) tasks', from: 5, decided: 'D111, D112, D125 (2)', shown: 'link', reason: 'the Task filter and the table name the portal\'s four tasks ("Image + text"), the others by raw id; the Task list puts the portal\'s four first in their order, and the Hardware list is in family order (RNGD, H100, H200, RTX, other), where the old lists were in code-unit order of the raw values' },
  { id: 'D125 (3) unknown', from: 5, decided: 'D110, D125 (3); map:59', shown: 'link', reason: 'a filter value no run has (D110) reads as All: the select says All, nothing is filtered by it and the files follow; the old page showed All over no rows. The new page equals the old page at the fallback address, and the key stays in the address' },
  { id: 'D125 (4) colour', from: 5, decided: 'D114, D125 (4)', shown: 'link', reason: 'Failed points has no colour (the kit Stat cannot tint a value, and the designer pulled accents back); the old page tinted it orange even at 0. In the table, a Failed cell above 0 is in the text colour, where the old one was orange; at 0 it is dimmed on both' },
  { id: 'D125 (5) plurals', from: 7, decided: 'D115, D125 (5); portal-orch\'s call after tasks 3-4 (15 Dec): correct plurals in every count', shown: 'link', reason: 'one run and one point are written "1 run" and "1 point"; the old page wrote "1 runs" and "1 points". No reference tile has one point, so "1 point" is held by src/domain/data/page.test.ts' },
  { id: 'D125 (6) no rows', from: 6, decided: 'D116, D125 (6)', shown: 'link', reason: 'with no rows the table\'s head stays and one line under it says "No run matches these filters."; the old page showed a bare head' },
  // D125 (7), "the table sits in a panel titled 'Runs'", went with feedback round 1 task 10: the table sits on the Run
  // tab with no title of its own, as on the old page ('Download by tabs').
  { id: 'D125 (8) kw_', from: 6, decided: 'D117, D125 (8); slice 1', shown: 'link', reason: '"Details" carries the kw_ keys of the address to the run\'s page; the old link carried only the id' },
  // Feedback round 1 task 10 (F20, F21; Q9): on from the round's first run, after the slice's last task (8).
  { id: 'Download by tabs', from: 8, decided: 'F20, F21; the designer\'s answer to question 9, 15 Dec; feedback round 1 task 10', shown: 'link', reason: 'the tiles and the table are one raised panel titled "Download by" with three tabs, Platform, Model and Run (its tab list named "Download by"), where the old page drew "Download by platform", "Download by model" and the table one under another; each tab\'s name stands for its old panel\'s title, the tile groups and the table keep their names, and the old lines head the tile tabs. One tab is shown at a time: the one the address names (`by`), Platform on every old link, so the model tiles and the table are one press away' },
  { id: 'no rows on each tab', from: 8, decided: 'F20; feedback round 1 task 10', shown: 'link', reason: 'with no rows the panel and its tabs stay, and the Platform and Model tabs say "No run matches these filters." under their line, as the Run tab says it under the table\'s head; the old page drew no tile panel' },
  // Feedback round 1 task 11 (F22; portal-orch's call, 17 Dec, on the wording): on from the round's first run.
  { id: 'Data sorting', from: 8, decided: 'F22, F23; the designer\'s words, 15 Dec ("a good sorting system per tab"); Q11 taken; feedback round 1 task 11', shown: 'link', reason: 'each tile tab has a "Sort by" above its line (a bar named "Platform order" or "Model order"; Hardware or Name, Most runs, Most points, Newest run), and the Run tab\'s heads Kind to Variant (not Server flags) are buttons that sort; the old page had no sort. With no psort, msort or rsort in the address, which no old link holds, Sort by reads the default, no head says aria-sort, and every order is the old page\'s' },
  { id: 'Run tab wording', from: 8, decided: 'portal-orch\'s call, 17 Dec (decisions.md, task 10); feedback round 1 task 11', shown: 'link', reason: 'the tile tabs\' lines say a tile\'s file holds every point of its runs "on the Run tab", where the old panels said "shown below": since task 10 the runs are on the Run tab, not below. The rest of each line is the old page\'s' },
  { id: 'filter card', from: 5, decided: 'D107, plan question 14', shown: 'link', reason: 'the filters sit on one raised card under the head, its bar named "Filters", not beside the title; "Download CSV" is an outline button at the row\'s end, not filled with the accent red' },
  { id: 'capitals', from: 8, decided: 'D113, D116 ("the kit sets them in capitals")', shown: 'link', reason: 'the totals\' labels and the table\'s heads are set in the kit\'s capitals (the Stat\'s label, the Table\'s head); the words are the old page\'s, which set them in sentence case' },
  { id: 'en locale', from: 5, decided: 'slice 7 plan, Codex review #18 (portal-orch: keep \'en\', list it)', held: [{ file: 'src/domain/data/filters.test.ts', has: "it('Äther before Zulu, on a browser whose language sorts it after'" }], reason: 'names are ordered as English orders them (localeCompare with \'en\') on every browser, in the table, the tiles and the Hardware list; the old page used the reader\'s own language. On the reference the two orders are the same' },
  { id: 'D118 (1) guarded cell', from: 5, decided: 'D118 (1); the portal\'s formula guard (14 Dec)', held: [{ file: 'src/domain/data/csv.test.ts', has: "it('(1) a text cell with a guarded start gains an apostrophe; nothing else changes'" }], reason: 'in every CSV, a text cell starting with =, +, -, @, a tab or a CR gains an apostrophe, so a spreadsheet does not read it as a formula; a number never does. The old page wrote it bare. No reference or known real file reaches it' },
  { id: 'D118 (2) CR quoted', from: 5, decided: 'D118 (2)', held: [{ file: 'src/domain/data/csv.test.ts', has: "it('(2) a cell holding a CR alone is quoted (the old page quoted only on a quote, comma or LF)'" }], reason: 'a cell holding a CR (and no quote, comma or LF) is quoted; the old page quoted only on a quote, comma or LF. No reference file reaches it' },
  { id: 'D118 (3) head quoted', from: 5, decided: 'D118 (3)', held: [{ file: 'src/domain/data/csv.test.ts', has: "it('(3) a column name holding a comma, quote or line break is quoted; one with a guarded start gains an apostrophe'" }], reason: 'in a points CSV, a column name holding a comma, a quote or a line break is quoted; the old page wrote the head bare. No reference or known real column reaches it' },
  { id: 'header guard', from: 5, decided: 'slice 7 task 4 (Codex #14): the head goes through the cell rule', held: [{ file: 'src/domain/data/csv.test.ts', has: "it('the head: each name is a text cell, guarded and quoted like one (D118, Codex #14)'" }], reason: 'in a points CSV, a column name starting with =, +, -, @, a tab or a CR gains an apostrophe, as a text cell does; the old page wrote it bare. A name of digits only ("10") stays as written. No reference or known real column reaches it' },
  { id: 'Models separator', from: 5, decided: 'D113', held: [{ file: 'src/domain/data/page.test.ts', has: "it('one count formatter, toLocaleString(\"en-US\"), Models included from 1,000 (D125)'" }], reason: 'Models is written with a thousands separator from 1,000, as the other three totals are; the old page wrote it bare. The reference has 48 models' },
  { id: 'tile runs separator', from: 7, decided: 'slice 7 task 9 (Codex code review #4), for the designer: one count formatter, as D113 for the totals', held: [{ file: 'src/domain/data/page.test.ts', has: "it('a tile\\'s run count with a thousands separator from 1,000, as its points (the old page wrote it bare)'" }], reason: 'a tile writes its run count with a thousands separator from 1,000 runs ("1,000 runs"), as its points and the four totals; the old page wrote the run count bare ("1000 runs"). The reference\'s largest tile has 81 runs' },
  { id: 'empty value', from: 5, decided: 'slice 7 task 3, for the designer', held: [{ file: 'src/domain/data/filters.test.ts', has: "it('an empty kind, task or hardware in the data: no option for it; its run is shown under All'" }], reason: 'a run whose kind, task or hardware is empty gets no option of its own, and is shown under All; the old page offered a second blank option that chose every run anyway. No reference run has one' },
  { id: 'All removes', from: 5, decided: 'D109, plan question 8', held: [{ file: 'scripts/data-checks.mjs', has: "verdict('address each control replaces the address, changes only its key (decoded), survives a reload; \"All\" and an emptied search remove their key'" }], reason: '"All" and an emptied search remove their key from the address; the old page wrote it empty (kind=). Both read as All' },
  { id: 'clear at once', from: 5, decided: 'D109', held: [{ file: 'scripts/data-checks.mjs', has: "verdict('clear deleting the last character by keyboard writes nothing until Enter" }], reason: 'the search field\'s own clear button applies at once; the old page applied it when the field was left' },
  { id: 'focus', from: 5, decided: 'D109', held: [{ file: 'scripts/data-checks.mjs', has: "verdict('focus stays on the control that changed" }], reason: 'focus stays on the control that changed; the old page drew the page again and lost it' },
  { id: 'busy tile', from: 7, decided: 'D120; the plan\'s Codex review, #15 and #17', held: [{ file: 'scripts/data-checks.mjs', has: "verdict('held the tile clicked by keyboard is busy" }, { file: 'scripts/data-checks.mjs', has: 'verdict(`refused a run file ' }], reason: 'a tile shows it is preparing its file ("Preparing…"), a status line announces it and the save, and a failed run file says so in a toast naming the run; the old page showed nothing while it loaded and nothing on failure' },
  { id: 'names', from: 6, decided: 'the plan\'s Codex review, #16 and #17', held: [{ file: 'scripts/data-checks.mjs', has: 'verdict(`table ${hash} at ${width}: named "Runs" (#16)' }, { file: 'scripts/data-checks.mjs', has: "verdict('names every tile" }], reason: 'for assistive technology only: the table and its scroll box are named "Runs", Model is each row\'s header, each Details and JSON link is named with its run id ("Details, <run id>"), and each tile group is named by its panel\'s title; the old page\'s links were all named "Details" and "JSON". The words seen are the same' },
]

// ---- the fact record (feedback round 1 task 1; the round plan's Codex review, #3, as portal-orch called it) ----------
// The suite printed only counts and differences, so a comparison that compared one row twice and skipped another could
// print the same. A full run (every link, no filter) now writes every fact each comparison compares, link by link: its
// name, its outcome (same, accepted:<id> or DIFFERENT) and the digest of both values it held together, then the
// comparison's count line (fact-record.mjs). PARITY_RECORD_SAVE=1 saves it as DATA_RECORD_BASE; every later full run
// diffs the latest with it line for line and fails on any difference. A task that changes a fact proves it through
// scripts/record-rename.mjs --prove.
export const DATA_RECORD_BASE = join(PORTAL, '.local', 'parity', 'data-facts.txt')
export const DATA_RECORD_LATEST = runOut(PORTAL, join(PORTAL, '.local', 'parity', 'data-facts.latest.txt'))

/**
 * One comparison: for a link, the facts it compared and the differences it found.
 * @typedef {{ name: string, from: number, compare: (o: { link: DataLink, ctx: Context }) => Promise<{ counted: number, found: Found[], facts: import('./fact-record.mjs').TallyFact[] }> }} Comparison
 * @typedef {{
 *   old: (address: string) => Promise<Record<string, any>>,
 *   now: (address: string) => Promise<Record<string, any>>,
 *   runsFile: (address: string) => Promise<{ name: string, anchor: string | null, bytes: Buffer }>,
 *   tileFiles: (address: string) => Promise<{ files: { kind: 'platform' | 'model', key: string, name: string, anchor: string | null, bytes: Buffer }[], clicks: number, saved: number }>,
 *   pairOf: (link: DataLink) => DataLink | undefined,
 *   manifest: import('./data-old.mjs').DataOldManifest,
 *   lib: Record<string, any>,
 * }} Context
 */

const A = Object.fromEntries(DIFFERENCES.map((d) => [d.id, d.id]))

/**
 * The one fact a comparison compares when the old page drew no page. @param {ReturnType<typeof tally>} t
 * @param {Record<string, any>} old @param {Record<string, any>} now
 */
function drewNot(t, old, now) {
  t.count('the old page drew the page', old.status, now.title, { fact: 'the old page drew the page', old: old.status, new: now.title })
  return t.done()
}

/** The new page's facts, read in the page once it is drawn (D123). */
const READ_NEW = () => {
  const main = /** @type {HTMLElement} */ (document.querySelector('main'))
  const t = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '').trim() : null)
  const failed = main.querySelector('[role="alert"]')
  const loading = !!main.querySelector('[data-slot="spinner"], .ui-spinner')
  const card = main.querySelector('[data-data-filters]')
  const bar = card?.querySelector('[role="toolbar"]')
  const labelOf = (/** @type {Element} */ el) => t(document.querySelector(`label[for="${CSS.escape(el.id)}"]`))
  const controls = [...(bar?.querySelectorAll('[data-control]') ?? [])].map((el) => {
    const key = /** @type {HTMLElement} */ (el).dataset.control
    if (el.tagName === 'BUTTON') {
      const list = document.getElementById(el.getAttribute('aria-controls') ?? '')
      const opts = [...(list?.querySelectorAll('[role="option"]') ?? [])]
      const chosen = opts.filter((o) => o.getAttribute('aria-selected') === 'true')
      return {
        kind: 'select', key, label: labelOf(el), listLabel: list?.getAttribute('aria-label') ?? null, shown: t(el),
        value: chosen.length === 1 ? /** @type {HTMLElement} */ (chosen[0]).dataset.value : null, chosen: chosen.length,
        options: opts.map((o) => ({ value: /** @type {HTMLElement} */ (o).dataset.value, label: t(o) })),
      }
    }
    const input = /** @type {HTMLInputElement} */ (el)
    return { kind: 'search', key, label: labelOf(el), type: input.type, value: input.value, placeholder: input.placeholder }
  })
  const totals = [...main.querySelectorAll('[data-total]')].map((s) => {
    const v = s.querySelector('.ui-stat-value')
    // The colour the value's words are drawn in: of every element in it that holds text (a tint may sit on an inner one).
    const inks = v ? [...new Set([v, ...v.querySelectorAll('*')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && (c.textContent ?? '').trim())).map((e) => getComputedStyle(e).color))] : []
    const label = s.querySelector('.ui-stat-label')
    return { key: /** @type {HTMLElement} */ (s).dataset.total, label: t(label), labelCase: label ? getComputedStyle(label).textTransform : null, value: t(v), color: inks.join(' ') || null }
  })
  return {
    address: location.hash,
    title: t(main.querySelector('h1')),
    failed: t(failed),
    loading,
    filters: card ? { toolbar: bar?.getAttribute('aria-label') ?? null, raised: card.getAttribute('data-variant'), button: card.querySelector('[data-data-csv]')?.getAttribute('data-variant') ?? null } : null,
    controls,
    button: t(card?.querySelector('[data-data-csv]')),
    totals,
  }
}

// ---- "Download by" (feedback round 1 task 10; F20, F21; the round plan's Codex review, #19 and #20) ------------------
// The tiles and the table sit on three tabs of one panel. The kit keeps the two panels not shown in the document,
// hidden, so the page is read one tab at a time: each tab chosen by its trigger, as a reader would, its being the one
// tab selected and its panel the one shown checked, and only that panel read (READ_TAB). The arrival (the address, the
// tab selected and the panel shown) is read before any tab is chosen, since choosing one replaces the address.
/** @typedef {'platform' | 'model' | 'run'} DataTab */
/** @type {readonly DataTab[]} */
export const DATA_TABS = ['platform', 'model', 'run']

/** The panel and its tabs as they are now: the card's title, each tab list's name, each tab and each panel. */
const READ_TABS = () => {
  const main = /** @type {HTMLElement} */ (document.querySelector('main'))
  const tabs = main.querySelector('[data-data-tabs]')
  const card = tabs?.closest('.ui-card')
  const t = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '').trim() : null)
  const panels = [...main.querySelectorAll('[data-data-tab-panel]')]
  return {
    address: location.hash,
    drawn: !!tabs,
    title: t(card?.querySelector('h2')),
    headings: [...(card?.querySelectorAll('h1, h2, h3') ?? [])].map((h) => t(h)),
    raised: card?.getAttribute('data-variant') ?? null,
    lists: [...(tabs?.querySelectorAll('[role="tablist"]') ?? [])].map((l) => ({ name: l.getAttribute('aria-label'), variant: l.getAttribute('data-variant') })),
    tabs: [...(tabs?.querySelectorAll('[role="tab"]') ?? [])].map((b) => ({
      value: b.getAttribute('data-data-tab'),
      name: t(b),
      selected: b.getAttribute('aria-selected') === 'true',
      stop: /** @type {HTMLElement} */ (b).tabIndex === 0,
      controls: b.getAttribute('aria-controls'),
    })),
    // A panel is shown when the browser draws it (checkVisibility: nothing hides it or an ancestor), whatever its
    // attributes say, so a panel marked hidden but drawn anyway is seen; one not drawn must be marked hidden too.
    shown: panels.filter((p) => p.checkVisibility()).map((p) => ({ value: p.getAttribute('data-data-tab-panel'), id: p.id, role: p.getAttribute('role'), hidden: /** @type {HTMLElement} */ (p).hidden })),
    unmarked: panels.filter((p) => !p.checkVisibility() && !(/** @type {HTMLElement} */ (p).hidden)).map((p) => p.getAttribute('data-data-tab-panel')),
  }
}

/** One tab's panel, read inside it only: a tile tab's line, group and tiles, or the Run tab's table and caption. */
const READ_TAB = (/** @type {string} */ value) => {
  const panel = /** @type {HTMLElement | null} */ (document.querySelector(`main [data-data-tab-panel="${value}"]`))
  if (!panel || !panel.checkVisibility()) return { value, shown: false }
  const t = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '').trim() : null)
  const noRows = t(panel.querySelector(':scope [data-data-no-rows]'))
  if (value !== 'run') {
    // The download tiles (task 7): the tab's line (the old panel's), the group's name, each tile's raw key, name, line
    // and whether it is busy, in order; the line for no rows.
    const g = panel.querySelector('[data-data-tiles]')
    // Its Sort by (round 1 task 11): the bar's name, the select's label, the words shown, the orders offered and chosen.
    const bar = panel.querySelector('[data-data-sort]')
    const trig = bar?.querySelector('[role="combobox"]')
    const list = trig ? document.getElementById(trig.getAttribute('aria-controls') ?? '') : null
    const opts = [...(list?.querySelectorAll('[role="option"]') ?? [])]
    return {
      value,
      shown: true,
      line: t(panel.querySelector('.data-tab-line:not([data-data-no-rows])')),
      sort: bar
        ? {
            kind: bar.getAttribute('data-data-sort'),
            bar: bar.querySelector('[role="toolbar"]')?.getAttribute('aria-label') ?? null,
            label: trig ? t(document.querySelector(`label[for="${CSS.escape(trig.id)}"]`)) : null,
            shown: t(trig),
            options: opts.map((o) => t(o)),
            chosen: opts.filter((o) => o.getAttribute('aria-selected') === 'true').map((o) => t(o)),
            before: !!(bar.compareDocumentPosition(panel.querySelector('.data-tab-line') ?? bar) & Node.DOCUMENT_POSITION_FOLLOWING),
          }
        : null,
      noRows,
      tiles: g
        ? {
            kind: g.getAttribute('data-data-tiles'),
            group: g.getAttribute('aria-label'),
            tiles: [...g.querySelectorAll('[data-tile]')].map((b) => ({
              key: b.getAttribute('data-tile'),
              name: t(b.querySelector('[data-slot="item-title"]')),
              line: t(b.querySelector('[data-slot="item-description"]')),
              busy: b.getAttribute('aria-busy'),
            })),
          }
        : null,
    }
  }
  // The runs table (task 6): a heading of its own (none since task 10: the tab names it), the heads, the rows, the line
  // for no rows, the caption. Each cell's textContent as it is (the old reader's too). The Failed cell's tone: the
  // colour of the row's Kind cell (the text colour), the kit's muted colour (read from a probe), or the colour itself.
  const table = panel.querySelector('table[data-data-runs]')
  let probe = null
  if (table) {
    const p = document.createElement('span')
    p.style.color = 'var(--ui-color-foreground-muted)'
    table.parentElement?.appendChild(p)
    probe = getComputedStyle(p).color
    p.remove()
  }
  const tone = (/** @type {Element} */ cell, /** @type {Element} */ text) => {
    const c = getComputedStyle(cell).color
    return c === getComputedStyle(text).color ? 'text' : c === probe ? 'muted' : c
  }
  return {
    value,
    shown: true,
    runs: table
      ? {
          title: t(panel.querySelector('h2')),
          name: table.getAttribute('aria-label'),
          heads: [...table.querySelectorAll('thead th')].map((th) => th.textContent),
          headCase: [...table.querySelectorAll('thead th')].map((th) => getComputedStyle(th).textTransform),
          // Round 1 task 11: each head's sort button (its column), what it says to assistive technology and its mark.
          sorts: [...table.querySelectorAll('thead th')].map((th) => ({ button: th.querySelector('button[data-sort-column]')?.getAttribute('data-sort-column') ?? null, aria: th.getAttribute('aria-sort'), mark: th.getAttribute('data-sort') })),
          rows: [...table.querySelectorAll('tbody tr[data-run-id]')].map((tr) => {
            const cells = /** @type {HTMLTableRowElement} */ (tr).cells
            return {
              id: /** @type {HTMLElement} */ (tr).dataset.runId,
              cells: [...cells].slice(0, 10).map((c) => c.textContent),
              failed: tone(/** @type {Element} */ (cells[7]), /** @type {Element} */ (cells[0])),
              links: [...(cells[10]?.querySelectorAll('a') ?? [])].map((a) => ({ text: a.textContent, href: a.getAttribute('href'), download: a.hasAttribute('download') ? a.getAttribute('download') : null })),
              lastCell: cells[10]?.textContent ?? null,
            }
          }),
          noRows: t(table.querySelector('[data-data-no-rows]')),
          caption: t(panel.querySelector('[data-data-caption]')),
        }
      : null,
  }
}

/**
 * Chooses a tab of "Download by" by its trigger (a click, as a reader would) and waits until it is the tab selected and
 * its panel is shown. Returns the panel and its tabs as they then are.
 * @param {import('playwright-core').Page} page @param {DataTab} value
 */
export async function chooseDataTab(page, value) {
  await page.locator(`main [data-data-tabs] [role="tablist"] [role="tab"][data-data-tab="${value}"]`).click()
  await page.waitForFunction((v) => {
    const tab = document.querySelector(`main [role="tab"][data-data-tab="${v}"]`)
    const panel = /** @type {HTMLElement | null} */ (document.querySelector(`main [data-data-tab-panel="${v}"]`))
    return tab?.getAttribute('aria-selected') === 'true' && !!panel && panel.checkVisibility()
  }, value, { timeout: 5000 })
  return page.evaluate(READ_TABS)
}

/**
 * The tab a reader sees: what choosing it showed, and what was read in its panel. `ok`: it was the one tab selected,
 * the list's one tab stop, and its panel the one shown, the panel its tab controls.
 * @param {ReturnType<typeof READ_TABS>} after @param {DataTab} value
 */
export function tabShown(after, value) {
  const sel = after.tabs.filter((x) => x.selected)
  const shown = after.shown.map((p) => p.value)
  const own = after.tabs.find((x) => x.value === value)
  return {
    selected: sel.map((x) => x.value),
    stops: after.tabs.filter((x) => x.stop).map((x) => x.value),
    shown,
    controls: !!own && after.shown.length === 1 && after.shown[0]?.id === own.controls && after.shown[0]?.role === 'tabpanel' && !after.shown[0]?.hidden && after.unmarked.length === 0,
  }
}
const NEW_READY = () => !!document.querySelector('main [data-total]') || /Could not load the data/.test(document.querySelector('main')?.textContent ?? '')

/** Opens the new page at an address, fresh, and waits for it to be drawn. @param {import('playwright-core').Page} page @param {string} base @param {string} hash */
export async function openDataNew(page, base, hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(NEW_READY, null, { timeout: 15000 })
}
/**
 * The new page's facts at an address: its head, filters and totals; then "Download by" as it is on arrival, and each tab
 * chosen in turn by its trigger and read in its own panel only (#19). `panels` holds the tile tabs that have tiles, in
 * order, as the old page's tile panels; `runs` the Run tab's table.
 * @param {import('playwright-core').Page} page @param {string} base @param {string} hash
 */
export async function readDataNew(page, base, hash) {
  await openDataNew(page, base, hash)
  const head = await page.evaluate(READ_NEW)
  const arrival = await page.evaluate(READ_TABS)
  /** @type {Record<string, any>} */
  const tabs = {}
  if (arrival.drawn)
    for (const value of DATA_TABS) {
      const after = await chooseDataTab(page, value)
      tabs[value] = { ...tabShown(after, value), read: await page.evaluate(READ_TAB, value) }
    }
  const panels = (['platform', 'model']).flatMap((k) => {
    const r = tabs[k]?.read
    return r?.shown && r.tiles ? [{ ...r.tiles, line: r.line }] : []
  })
  return {
    ...head,
    panels,
    runs: tabs.run?.read?.shown ? tabs.run.read.runs : null,
    download: arrival.drawn ? { arrival: { address: arrival.address, ...tabShown(arrival, 'platform') }, title: arrival.title, headings: arrival.headings, raised: arrival.raised, lists: arrival.lists, names: arrival.tabs.map((x) => [x.value, x.name]), tabs } : null,
  }
}

/** Each listed difference a found fact carries. @param {Found} f @param {string} id */
const accept = (f, id) => ({ ...f, accepted: id })

/** @type {Comparison[]} */
export const COMPARISONS = [
  {
    // Task 5: the head, the filters and the totals, against the old page after D125's renaming. The unknown-value links
    // at the same address: the select says All on both; the new page's totals equal the old page's at the fallback.
    name: 'head, filters and totals (task 5)',
    from: 5,
    async compare({ link, ctx }) {
      const old = await ctx.old(link.old)
      const now = await ctx.now(link.new)
      const { hardwareLabel, taskName, compareHardware, tasksInOrder } = ctx.lib
      const t = tally()
      const same = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ n, /** @type {string | undefined} */ id = undefined) => t.same(fact, o, n, id)
      // A fact the new page must show as D125 renames it: anything but the renamed words differs, even the old words, so
      // a renaming that quietly goes back to the old page's way fails on the link itself. Equal to the renamed words and
      // not to the old ones, it is accepted with its reason.
      const renamed = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ want, /** @type {unknown} */ n, /** @type {string} */ id) =>
        t.count(fact, o, n, JSON.stringify(n) !== JSON.stringify(want) ? { fact: `${fact} (renamed by ${id}: ${JSON.stringify(want)})`, old: o, new: n } : JSON.stringify(want) !== JSON.stringify(o) ? { fact, old: o, new: n, accepted: id } : undefined)
      if (old.status !== undefined || !old.shown) return drewNot(t, old, now)
      same('title', old.shown.title, now.title)
      // The filter card (D107): the old page had its controls beside the title; the new page's are on one raised card.
      t.count(
        "the filters' place",
        'beside the title, the button filled',
        now.filters,
        JSON.stringify(now.filters) !== JSON.stringify({ toolbar: 'Filters', raised: 'default', button: 'outline' })
          ? { fact: 'the filters sit on one raised card, its bar named "Filters", "Download CSV" an outline button', old: 'beside the title', new: now.filters }
          : accept({ fact: 'the filters\' place', old: 'beside the title, the button filled', new: 'one raised card under the head, the button outline' }, A['filter card']),
      )
      same('the button', old.shown.button, now.button)
      const oldControls = old.shown.controls
      same('the controls, by key, in order', oldControls.map((/** @type {any} */ c) => c.key), now.controls.map((/** @type {any} */ c) => c.key))
      for (const o of oldControls) {
        const n = now.controls.find((/** @type {any} */ c) => c.key === o.key)
        if (!n) continue
        same(`${o.key}: label`, o.label, n.label)
        if (o.kind === 'search') {
          same('q: type, text and placeholder', { type: o.type, value: o.value, placeholder: o.placeholder }, { type: n.type, value: n.value, placeholder: n.placeholder })
          continue
        }
        // The names each value is shown by (D125 (1), (2)): the old page's raw words renamed by the portal's names.
        const rename = (/** @type {string} */ v, /** @type {string} */ words) => (v === '' ? words : o.key === 'hw' ? hardwareLabel(v) : o.key === 'dtask' ? taskName(v) : words)
        const why = o.key === 'hw' ? A['D125 (1) names'] : A['D125 (2) tasks']
        same(`${o.key}: the list is named by its label`, o.label, n.listLabel)
        same(`${o.key}: one option chosen`, 1, n.chosen)
        same(`${o.key}: the value chosen`, o.value, n.value)
        renamed(`${o.key}: the words shown`, o.shown, rename(o.value, o.shown), n.shown, why)
        // The values offered: the same set; each named as renamed; Task and Hardware in the order of D111.
        const values = (/** @type {any[]} */ os) => os.map((x) => x.value)
        same(`${o.key}: the values offered`, [...values(o.options)].sort(), [...values(n.options)].sort())
        for (const x of o.options) {
          const y = n.options.find((/** @type {any} */ z) => z.value === x.value)
          if (y) renamed(`${o.key}: the option ${JSON.stringify(x.value)}`, x.label, rename(x.value, x.label), y.label, why)
        }
        const raw = values(o.options).filter((v) => v !== '')
        const ruled = o.key === 'hw' ? [...raw].sort(compareHardware) : o.key === 'dtask' ? tasksInOrder(raw) : raw
        renamed(`${o.key}: the order of the values`, values(o.options), ['', ...ruled], values(n.options), A['D125 (2) tasks'])
      }
      // The totals: labels and values. An unknown value at the same address: the old page's at the fallback (D110).
      const pair = ctx.pairOf(link)
      const want = pair ? (await ctx.old(pair.old)).shown.totals : old.shown.totals
      for (const [i, o] of old.shown.totals.entries()) {
        const n = now.totals[i]
        same(`total ${o.label}: label`, o.label, n?.label)
        // The kit's capitals (D113): the words the old page's, set in capitals where the old page set none.
        t.count(
          `total ${o.label}: the label's case`,
          o.labelCase,
          n?.labelCase,
          o.labelCase !== 'none' || n?.labelCase !== 'uppercase' ? { fact: `total ${o.label}: the label's case`, old: o.labelCase, new: n?.labelCase } : accept({ fact: `total ${o.label}: the label's case`, old: o.labelCase, new: n.labelCase }, A.capitals),
        )
        if (pair) {
          const fallback = want[i]?.value
          t.count(
            `total ${o.label}: the old page's at the fallback`,
            { own: o.value, fallback },
            n?.value,
            n?.value !== fallback ? { fact: `total ${o.label}: the old page's at the fallback ${pair.old}`, old: fallback, new: n?.value } : o.value !== n.value ? accept({ fact: `total ${o.label}`, old: o.value, new: n.value }, A['D125 (3) unknown']) : undefined,
          )
        } else same(`total ${o.label}: value`, o.value, n?.value)
      }
      same('totals, by key', ['runs', 'points', 'models', 'failed'], now.totals.map((/** @type {any} */ x) => x.key))
      // Failed points' colour (D114): the old page tinted it; the new one is in the colour of the other three.
      const plain = now.totals.slice(0, 3).map((/** @type {any} */ x) => x.color)
      const oldTint = old.shown.totals[3]?.color
      t.count(
        'Failed points in the colour of the other totals',
        oldTint,
        { plain, failed: now.totals[3]?.color },
        new Set(plain).size !== 1 || now.totals[3]?.color !== plain[0] ? { fact: 'Failed points in the colour of the other totals', old: plain[0], new: now.totals[3]?.color } : oldTint ? accept({ fact: "Failed points' colour", old: oldTint, new: 'the other totals\' colour' }, A['D125 (4) colour']) : undefined,
      )
      return t.done()
    },
  },
  {
    // Task 6: the runs table against the old page's, after D125's renaming. The unknown-value links at the same address:
    // the new table equals the old page's at the fallback (D110), and the old page's own (no rows) is accepted as D125 (3).
    name: 'the runs table and its caption (task 6)',
    from: 6,
    async compare({ link, ctx }) {
      const old = await ctx.old(link.old)
      const now = await ctx.now(link.new)
      const t = tally()
      const same = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ n) => t.same(fact, o, n)
      if (old.status !== undefined || !old.shown) return drewNot(t, old, now)
      const runs = now.runs
      if (!runs) {
        t.count('the runs table is drawn', 'a table', null, { fact: 'the runs table is drawn', old: 'a table', new: null })
        return t.done()
      }
      const { hardwareLabel, taskName } = ctx.lib
      // Feedback round 1 task 10 (F20): the table is on the Run tab, chosen by its trigger, with no title of its own (the
      // tab names it), as the old table had none; it keeps its name, "Runs".
      const runTab = now.download?.tabs?.run
      const wantTab = { name: 'Run', selected: ['run'], stops: ['run'], shown: ['run'], controls: true }
      const gotTab = runTab ? { name: now.download.names.find((/** @type {string[]} */ x) => x[0] === 'run')?.[1] ?? null, selected: runTab.selected, stops: runTab.stops, shown: runTab.shown, controls: runTab.controls } : null
      t.count(
        "the table's tab: Run, chosen by its trigger, the one tab selected, its panel the one shown",
        'under the tiles, always shown',
        gotTab,
        JSON.stringify(gotTab) !== JSON.stringify(wantTab) ? { fact: "the table's tab: Run, chosen by its trigger, the one tab selected, its panel the one shown", old: wantTab, new: gotTab } : accept({ fact: "the table's tab", old: 'under the tiles, always shown', new: 'the Run tab' }, A['Download by tabs']),
      )
      same("the table's own title: none (the Run tab names it)", null, runs.title)
      same('the table is named "Runs"', 'Runs', runs.name)
      same('the heads', old.shown.heads, runs.heads)
      // The kit's capitals (D116): the heads' words the old page's, set in capitals where the old page set none.
      t.count(
        "the heads' case",
        old.shown.headCase,
        runs.headCase,
        !old.shown.headCase?.every((/** @type {string} */ c) => c === 'none') || runs.headCase.length !== old.shown.heads.length || !runs.headCase.every((/** @type {string} */ c) => c === 'uppercase')
          ? { fact: 'the heads\' case', old: old.shown.headCase, new: runs.headCase }
          : accept({ fact: 'the heads\' case', old: 'none', new: 'uppercase' }, A.capitals),
      )
      // Round 1 task 11 (F22): nine heads sort, Server flags and the links' head do not; with no rsort none is marked.
      const named = ctx.lib.readSorts(Object.fromEntries(new URLSearchParams(link.new.split('?').slice(1).join('?'))))
      const wantSorts = ['kind', 'task', 'model', 'hardware', 'backend', 'measured', 'points', 'failed', null, 'variant', null].map((button) => ({ button, aria: null, mark: null }))
      t.count(
        'the heads on arrival: Kind to Variant each a sort button (not Server flags), none sorted (no rsort)',
        'no sort',
        runs.sorts,
        named.run !== undefined || JSON.stringify(runs.sorts) !== JSON.stringify(wantSorts) ? { fact: 'the heads on arrival: Kind to Variant each a sort button (not Server flags), none sorted (no rsort)', old: wantSorts, new: runs.sorts } : accept({ fact: 'the heads sort', old: 'no sort', new: 'nine sort buttons, none sorted' }, A['Data sorting']),
      )
      same('the caption', old.shown.caption, runs.caption)
      // The rows: the old page's at this address, or at the fallback for an unknown value (D110).
      const pair = ctx.pairOf(link)
      const want = pair ? (await ctx.old(pair.old)).shown : old.shown
      if (pair) {
        const own = old.shown.rows.map((/** @type {any} */ r) => r.id)
        const fallback = want.rows.map((/** @type {any} */ r) => r.id)
        t.count('the rows at the same address', own, fallback, JSON.stringify(own) !== JSON.stringify(fallback) ? accept({ fact: 'the rows at the same address', old: `${old.shown.rows.length} rows`, new: `${runs.rows.length} rows, the old page's at ${pair.old}` }, A['D125 (3) unknown']) : undefined)
      }
      same(`the rows, by run id, in order${pair ? ` (the old page's at ${pair.old})` : ''}`, want.rows.map((/** @type {any} */ r) => r.id), runs.rows.map((/** @type {any} */ r) => r.id))
      // No rows: one line under the head (D125 (6)); the old page showed a bare head.
      t.count(
        'the line for no rows',
        want.rows.length,
        runs.noRows,
        want.rows.length === 0
          ? runs.noRows !== 'No run matches these filters.'
            ? { fact: 'no rows: the line under the head', old: null, new: runs.noRows }
            : accept({ fact: 'no rows: the line under the head', old: null, new: runs.noRows }, A['D125 (6) no rows'])
          : runs.noRows !== null
            ? { fact: 'rows: no line for no rows', old: null, new: runs.noRows }
            : undefined,
      )
      // Each row, by id: its cells after D125's renaming, the Failed cell's tone, its two links.
      const kw = Object.entries(Object.fromEntries(new URLSearchParams(link.new.split('?').slice(1).join('?')))).filter(([k]) => k.startsWith('kw_'))
      const hwOf = (/** @type {string} */ cell, /** @type {string} */ raw) => (cell.startsWith(`${raw} ×`) ? hardwareLabel(raw) + cell.slice(raw.length) : null)
      for (const o of want.rows) {
        const n = runs.rows.find((/** @type {any} */ r) => r.id === o.id)
        if (!n) continue
        const at = `row ${o.id}`
        // The raw hardware is the Hardware cell's first word on the old page.
        const raw = /** @type {string} */ (o.cells[3]).split(' ×')[0] ?? ''
        const cells = [...o.cells]
        cells[1] = taskName(o.cells[1])
        cells[3] = hwOf(o.cells[3], raw)
        for (const [i, c] of cells.entries()) {
          const head = old.shown.heads[i]
          t.count(
            `${at}: ${head}`,
            o.cells[i],
            n.cells[i],
            n.cells[i] !== c
              ? { fact: `${at}: ${head}${c !== o.cells[i] ? ` (renamed: ${JSON.stringify(c)})` : ''}`, old: o.cells[i], new: n.cells[i] }
              : c !== o.cells[i]
                ? accept({ fact: `${at}: ${head}`, old: o.cells[i], new: n.cells[i] }, i === 1 ? A['D125 (2) tasks'] : A['D125 (1) names'])
                : undefined,
          )
        }
        // The Failed cell (D114): above 0 the text colour, where the old was orange (D125 (4)); at 0 dimmed on both.
        const tone = o.failedColor === 'var(--fail)' ? 'text' : o.failedColor === 'var(--faint)' ? 'muted' : null
        t.count(
          `${at}: the Failed cell's tone`,
          o.failedColor,
          n.failed,
          n.failed !== tone
            ? { fact: `${at}: the Failed cell's tone`, old: o.failedColor, new: n.failed }
            : tone === 'text'
              ? accept({ fact: `${at}: the Failed cell's colour above 0`, old: o.failedColor, new: 'the text colour' }, A['D125 (4) colour'])
              : undefined,
        )
        same(`${at}: the last cell's words`, o.lastCell, n.lastCell)
        // The links: Details carries the address's kw_ keys (D125 (8)); JSON as the old one.
        const [od, oj] = o.links
        const [nd, nj] = n.links
        same(`${at}: two links`, o.links.length, n.links.length)
        same(`${at}: JSON`, oj, nj)
        // With kw_ keys, the address is compared decoded: its page, and its settings as a set (the store writes the
        // carried keys first). Without, word for word.
        const decoded = (/** @type {any} */ l) => {
          const [page = '', query = ''] = String(l?.href ?? '').replace(/^#/, '').split('?')
          return { ...l, href: [page, [...new URLSearchParams(query)].map(([k, v]) => `${k}=${v}`).sort()] }
        }
        const details = kw.length ? decoded({ ...od, href: `${od.href}&${new URLSearchParams(kw)}` }) : od
        t.count(
          `${at}: Details`,
          od,
          nd,
          JSON.stringify(kw.length ? decoded(nd) : nd) !== JSON.stringify(details)
            ? { fact: `${at}: Details${kw.length ? ' (with the kw_ keys, D125 (8))' : ''}`, old: od, new: nd }
            : kw.length
              ? accept({ fact: `${at}: Details`, old: od.href, new: nd.href }, A['D125 (8) kw_'])
              : undefined,
        )
      }
      return t.done()
    },
  },
  {
    // Task 5 (from task 6's plan; #10): "Download CSV" saves one file, named as the old page's, its bytes the old
    // page's for the link (by identity: the link, "runs"). The unknown-value links at the same address: the old page's
    // file at the fallback (D110).
    name: 'the runs CSV (task 5)',
    from: 5,
    async compare({ link, ctx }) {
      const f = await ctx.runsFile(link.new)
      const pair = ctx.pairOf(link)
      const ref = oldFile(ctx.manifest, (pair ?? link).name, 'runs', '')
      const sha = createHash('sha256').update(f.bytes).digest('hex')
      const t = tally()
      t.count('runs CSV: the name the browser gave it', ref.name, f.name, f.name !== ref.name ? { fact: 'runs CSV: the name the browser gave it', old: ref.name, new: f.name } : undefined)
      t.count('runs CSV: the name the page asked for', ref.anchor, f.anchor, f.anchor !== ref.anchor ? { fact: 'runs CSV: the name the page asked for', old: ref.anchor, new: f.anchor } : undefined)
      /** @type {Found | undefined} */
      let bytes
      if (sha !== ref.sha256) {
        const want = oldFileBytes(ref).toString('utf8')
        const got = f.bytes.toString('utf8')
        let at = 0
        while (at < want.length && want[at] === got[at]) at++
        bytes = { fact: `runs CSV: bytes${pair ? `, against the old page's at ${pair.old}` : ''} (first difference at ${at})`, old: `${ref.size} bytes: …${want.slice(at, at + 80)}`, new: `${f.bytes.length} bytes: …${got.slice(at, at + 80)}` }
      }
      t.count('runs CSV: bytes', ref.sha256, sha, bytes)
      if (pair) {
        const own = oldFile(ctx.manifest, link.name, 'runs', '')
        if (own.sha256 !== sha) t.extra('runs CSV at the same address', own.sha256, sha, accept({ fact: 'runs CSV at the same address', old: `${own.lines} lines`, new: `${f.bytes.toString('utf8').split('\n').length - 1} lines` }, A['D125 (3) unknown']))
      }
      return t.done()
    },
  },
  {
    // Task 7 (D115): the tile panels and their tiles against the old page's, after D125's renaming: the shared hardware
    // name in a platform tile's name (D125 (1)), "1 run" and "1 point" in a line (D125 (5)). The unknown-value links at
    // the same address: the old page's at the fallback (D110); its own (no panel) accepted as D125 (3).
    name: 'the download tiles (task 7)',
    from: 7,
    async compare({ link, ctx }) {
      const old = await ctx.old(link.old)
      const now = await ctx.now(link.new)
      const t = tally()
      const same = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ n) => t.same(fact, o, n)
      if (old.status !== undefined || !old.shown) return drewNot(t, old, now)
      const { hardwareLabel } = ctx.lib
      const pair = ctx.pairOf(link)
      const want = pair ? (await ctx.old(pair.old)).shown : old.shown
      const kinds = (/** @type {any[]} */ ps) => ps.map((p) => p.tiles[0]?.kind ?? p.kind)
      if (pair)
        t.count(
          'the tile panels at the same address',
          old.shown.panels,
          want.panels,
          JSON.stringify(old.shown.panels) !== JSON.stringify(want.panels) ? accept({ fact: 'the tile panels at the same address', old: `${old.shown.panels.length} panels`, new: `${now.panels.length} panels, the old page's at ${pair.old}` }, A['D125 (3) unknown']) : undefined,
        )
      same(`the tile panels, by kind, in order${pair ? ` (the old page's at ${pair.old})` : ''}`, kinds(want.panels), now.panels.map((/** @type {any} */ p) => p.kind))
      // Feedback round 1 task 10 (F20, F21; #19, #20): one panel "Download by", its tab list named by it, three tabs.
      const d = now.download
      const wantPanel = { title: 'Download by', headings: ['Download by'], raised: 'default', lists: [{ name: 'Download by', variant: 'underline' }], names: [['platform', 'Platform'], ['model', 'Model'], ['run', 'Run']] }
      const gotPanel = d ? { title: d.title, headings: d.headings, raised: d.raised, lists: d.lists, names: d.names } : null
      const oldTitles = old.shown.panels.map((/** @type {any} */ p) => p.title)
      t.count(
        '"Download by": one raised panel, its title the only heading, one tab list named by it, Platform, Model and Run in order',
        oldTitles,
        gotPanel,
        JSON.stringify(gotPanel) !== JSON.stringify(wantPanel) ? { fact: '"Download by": one raised panel, its title the only heading, one tab list named by it, Platform, Model and Run in order', old: wantPanel, new: gotPanel } : accept({ fact: '"Download by"', old: oldTitles, new: 'one panel, three tabs' }, A['Download by tabs']),
      )
      // On arrival (read before any tab is chosen, since choosing one replaces the address): the address as written, the
      // tab it names (none: Platform) selected alone, the list's one tab stop, its panel the one shown.
      const named = ctx.lib.readTab(Object.fromEntries(new URLSearchParams(link.new.split('?').slice(1).join('?'))))
      const wantArrival = { address: link.new, selected: [named], stops: [named], shown: [named], controls: true }
      t.count(
        '"Download by" on arrival: the address as written, the tab it names selected alone, its panel the one shown',
        'every panel shown',
        d?.arrival ?? null,
        JSON.stringify(d?.arrival ?? null) !== JSON.stringify(wantArrival) ? { fact: '"Download by" on arrival: the address as written, the tab it names selected alone, its panel the one shown', old: wantArrival, new: d?.arrival ?? null } : accept({ fact: '"Download by" on arrival', old: 'every panel shown', new: `the ${named} tab alone` }, A['Download by tabs']),
      )
      for (const kind of /** @type {const} */ (['platform', 'model'])) {
        const tab = d?.tabs?.[kind]
        const got = tab ? { selected: tab.selected, stops: tab.stops, shown: tab.shown, controls: tab.controls, read: tab.read.shown } : null
        const wanted = { selected: [kind], stops: [kind], shown: [kind], controls: true, read: true }
        t.count(
          `${kind}: the tab, chosen by its trigger: the one tab selected, its panel the one shown and read alone`,
          'always shown',
          got,
          JSON.stringify(got) !== JSON.stringify(wanted) ? { fact: `${kind}: the tab, chosen by its trigger: the one tab selected, its panel the one shown and read alone`, old: wanted, new: got } : accept({ fact: `${kind}: the tab`, old: 'always shown', new: 'chosen by its trigger' }, A['Download by tabs']),
        )
        // No rows (F20): where the old page drew no panel of this kind, the tab says so; with tiles, it does not.
        const noRows = tab?.read?.noRows ?? null
        if (!want.panels.some((/** @type {any} */ p) => (p.tiles[0]?.kind ?? p.kind) === kind))
          t.count(
            `${kind}: no tiles: the tab says "No run matches these filters."`,
            null,
            noRows,
            noRows !== 'No run matches these filters.' ? { fact: `${kind}: no tiles: the tab says "No run matches these filters."`, old: null, new: noRows } : accept({ fact: `${kind}: no tiles: the tab says so`, old: 'no panel', new: noRows }, A['no rows on each tab']),
          )
        else same(`${kind}: tiles: no line for no rows`, null, noRows)
        // Round 1 task 11 (F22): its Sort by, above its line, on the default (no psort or msort on any link).
        const sorts = ctx.lib.readSorts(Object.fromEntries(new URLSearchParams(link.new.split('?').slice(1).join('?'))))
        const orders = kind === 'platform' ? ['Hardware', 'Most runs', 'Most points', 'Newest run'] : ['Name', 'Most runs', 'Most points', 'Newest run']
        const wantSort = { kind, bar: kind === 'platform' ? 'Platform order' : 'Model order', label: 'Sort by', shown: orders[0], options: orders, chosen: [orders[0]], before: true }
        const gotSort = tab?.read?.sort ?? null
        t.count(
          `${kind}: Sort by on arrival: above the tab's line, on its bar, the default chosen, four orders`,
          'no sort',
          gotSort,
          sorts[kind] !== 'default' || JSON.stringify(gotSort) !== JSON.stringify(wantSort) ? { fact: `${kind}: Sort by on arrival: above the tab's line, on its bar, the default chosen, four orders`, old: wantSort, new: gotSort } : accept({ fact: `${kind}: Sort by`, old: 'no sort', new: `${orders[0]} of four` }, A['Data sorting']),
        )
      }
      // A renamed fact: the new page must show the renamed words; equal to them and not to the old ones, it is accepted.
      const renamed = (/** @type {string} */ fact, /** @type {unknown} */ o, /** @type {unknown} */ wanted, /** @type {unknown} */ n, /** @type {string} */ id) =>
        t.count(fact, o, n, JSON.stringify(n) !== JSON.stringify(wanted) ? { fact: `${fact} (renamed by ${id}: ${JSON.stringify(wanted)})`, old: o, new: n } : JSON.stringify(wanted) !== JSON.stringify(o) ? { fact, old: o, new: n, accepted: id } : undefined)
      for (const o of want.panels) {
        const kind = o.tiles[0]?.kind
        const n = now.panels.find((/** @type {any} */ p) => p.kind === kind)
        if (!n) continue
        // F20: the tab's name stands for the old panel's title; the old line heads the tab; the old title names the group.
        const tabName = d?.names.find((/** @type {string[]} */ x) => x[0] === kind)?.[1] ?? null
        const wantName = { 'Download by platform': 'Platform', 'Download by model': 'Model' }[/** @type {string} */ (o.title)] ?? null
        t.count(
          `${kind}: the tab's name, for the old panel's title`,
          o.title,
          tabName,
          tabName !== wantName || wantName === null ? { fact: `${kind}: the tab's name, for the old panel's title (${JSON.stringify(wantName)})`, old: o.title, new: tabName } : accept({ fact: `${kind}: the tab's name`, old: o.title, new: tabName }, A['Download by tabs']),
        )
        // Round 1 task 11: the old line, its runs "on the Run tab" for "shown below" (portal-orch's call, 17 Dec).
        const wantLine = typeof o.line === 'string' && o.line.split(' shown below').length === 2 ? o.line.replace(' shown below', ' on the Run tab') : null
        renamed(`${kind}: the tab's line, the old panel's, "on the Run tab" for "shown below"`, o.line, wantLine, n.line, A['Run tab wording'])
        same(`${kind}: the tiles are named by the old panel's title`, o.title, n.group)
        same(`${kind}: the tiles' raw keys, in order`, o.tiles.map((/** @type {any} */ x) => x.key), n.tiles.map((/** @type {any} */ x) => x.key))
        for (const ot of o.tiles) {
          const nt = n.tiles.find((/** @type {any} */ x) => x.key === ot.key)
          if (!nt) continue
          const at = `${kind} ${ot.key}`
          same(`${at}: not busy`, null, nt.busy)
          const hw = String(ot.key).split('|')[0] ?? ''
          const name = kind === 'platform' && ot.name.startsWith(`${hw} · `) ? hardwareLabel(hw) + ot.name.slice(hw.length) : ot.name
          renamed(`${at}: name`, ot.name, name, nt.name, A['D125 (1) names'])
          const line = ot.line.replace(/^1 runs · /, '1 run · ').replace(/ · 1 points · /, ' · 1 point · ')
          renamed(`${at}: line`, ot.line, line, nt.line, A['D125 (5) plurals'])
        }
      }
      return t.done()
    },
  },
  {
    // Task 7 (D119; the plan's Codex review, #2, #3): every tile clicked in turn, as a reader would; each click saves
    // exactly one file, and the page saves no other while the link is open; each file, by its identity (the link, the
    // kind, the raw key), has the old page's name, the name its anchor asked for and the old page's bytes, and every
    // identity the old page saved is saved once. The unknown-value links at the same address: the old page's files at the
    // fallback (D110); its own (none) accepted as D125 (3).
    name: 'the points CSVs (task 7)',
    from: 7,
    async compare({ link, ctx }) {
      const pair = ctx.pairOf(link)
      const ref = ctx.manifest.links.find((l) => l.name === (pair ?? link).name)
      const t = tally()
      if (!ref) {
        t.count("the old page's files are kept for the link", (pair ?? link).name, null, { fact: 'the old page\'s files are kept for the link', old: (pair ?? link).name, new: null })
        return t.done()
      }
      const want = ref.files.filter((f) => f.kind !== 'runs').map((f) => ({ kind: f.kind, key: f.key }))
      const { files, clicks, saved } = await ctx.tileFiles(link.new)
      t.count('files saved while the link was open: one per tile clicked, none more', clicks, saved, saved !== clicks ? { fact: 'files saved while the link was open: one per tile clicked, none more', old: clicks, new: saved } : undefined)
      const ids = sameIdentities(want, files)
      t.count(
        'one file for every tile the old page offered, none missing or extra',
        want,
        files.map((f) => ({ kind: f.kind, key: f.key })),
        ids.length ? { fact: `one file for every tile the old page offered${pair ? ` at ${pair.old}` : ''}, none missing or extra`, old: want.length, new: ids } : undefined,
      )
      for (const f of files) {
        const r = ref.files.find((x) => x.kind === f.kind && x.key === f.key)
        if (!r) continue
        const at = `${f.kind} ${f.key}`
        t.count(`${at}: the name the browser gave the file`, r.name, f.name, f.name !== r.name ? { fact: `${at}: the name the browser gave the file`, old: r.name, new: f.name } : undefined)
        t.count(`${at}: the name the page asked for`, r.anchor, f.anchor, f.anchor !== r.anchor ? { fact: `${at}: the name the page asked for`, old: r.anchor, new: f.anchor } : undefined)
        const sha = createHash('sha256').update(f.bytes).digest('hex')
        /** @type {Found | undefined} */
        let bytes
        if (sha !== r.sha256) {
          const wantText = oldFileBytes(r).toString('utf8')
          const got = f.bytes.toString('utf8')
          let i = 0
          while (i < wantText.length && wantText[i] === got[i]) i++
          bytes = { fact: `${at}: bytes${pair ? `, against the old page's at ${pair.old}` : ''} (first difference at ${i})`, old: `${r.size} bytes: …${wantText.slice(i, i + 80)}`, new: `${f.bytes.length} bytes: …${got.slice(i, i + 80)}` }
        }
        t.count(`${at}: bytes`, r.sha256, sha, bytes)
      }
      if (pair) {
        const own = ctx.manifest.links.find((l) => l.name === link.name)?.files.filter((f) => f.kind !== 'runs') ?? []
        t.count(
          'the points CSVs at the same address',
          own.length,
          want.length,
          own.length !== want.length ? accept({ fact: 'the points CSVs at the same address', old: `${own.length} files`, new: `${files.length} files, the old page's at ${pair.old}` }, A['D125 (3) unknown']) : undefined,
        )
      }
      return t.done()
    },
  },
]

/**
 * What is wrong with the list of differences itself, apart from what the links show: each entry either shown by a link
 * or held by a test or check that the named file holds word for word (never both, never neither); ids once each; and, at
 * the slice's last task (`last`, on a run of every link), every comparison and every difference switched on.
 * @param {typeof DIFFERENCES} list
 * @param {number} task
 * @param {number} [last]
 * @param {(file: string) => string} [read]
 * @returns {{ what: string, want: unknown, got: unknown }[]}
 */
export function listProblems(list, task, last, read = (file) => readFileSync(join(PORTAL, file), 'utf8')) {
  /** @type {{ what: string, want: unknown, got: unknown }[]} */
  const out = []
  const ids = list.map((d) => d.id)
  for (const id of new Set(ids)) if (ids.filter((x) => x === id).length > 1) out.push({ what: `each difference is listed once: ${id}`, want: 1, got: ids.filter((x) => x === id).length })
  for (const d of list) {
    const held = d.held ?? []
    if ((d.shown === 'link') === held.length > 0) out.push({ what: `a difference is shown by a link or held by a test, one of the two: ${d.id}`, want: 'one', got: { shown: d.shown ?? null, held: held.length } })
    for (const h of held) {
      let text = ''
      try {
        text = read(h.file)
      } catch {
        text = ''
      }
      if (!text.includes(h.has)) out.push({ what: `the test that holds a difference is there, word for word: ${d.id}`, want: `${h.file}: ${h.has}`, got: text ? 'not in the file' : 'no such file' })
    }
  }
  if (last !== undefined) {
    if (task !== last) out.push({ what: `the full list holds: DATA_TASK is the slice's last task (${last})`, want: last, got: task })
    for (const d of list) if (d.from > task) out.push({ what: `every listed difference is switched on: ${d.id}`, want: `from ≤ ${task}`, got: d.from })
    for (const c of COMPARISONS) if (c.from > task) out.push({ what: `every comparison is switched on: ${c.name}`, want: `from ≤ ${task}`, got: c.from })
  }
  return out
}

/**
 * Runs the comparisons switched on for this task on every link (or those matching `filter`), prints each difference
 * and each accepted one with its reason, and returns how many failed.
 * `tally`, when given, is filled with the links compared and the facts, for the full run's last line (parity.mjs).
 * @param {{ browser: import('playwright-core').Browser, oldBase: string, newBase: string, filter?: string, tally?: { links?: number, of?: number, facts?: number } }} o
 */
export async function dataParity({ browser, oldBase, newBase, filter, tally }) {
  const all = readDataLinks()
  const links = all.filter((l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter))
  const on = COMPARISONS.filter((c) => c.from <= DATA_TASK)
  const listed = DIFFERENCES.filter((d) => d.from <= DATA_TASK)
  console.log(`\nData: ${links.length} of ${all.length} links from tests/links/data.txt; task ${DATA_TASK}: ${on.length} comparisons, ${listed.length} of ${DIFFERENCES.length} differences switched on`)
  let bad = 0
  const fail = (/** @type {string} */ what, /** @type {unknown} */ o, /** @type {unknown} */ n) => {
    console.log(`DIFFERENT  ${what}\n     old: ${JSON.stringify(o)}\n     new: ${JSON.stringify(n)}`)
    failedAssertion(`${what}`)
    bad++
  }
  if (all.length !== DATA_LINK_COUNT) fail(`the link list holds ${DATA_LINK_COUNT} links`, DATA_LINK_COUNT, all.length)
  // A filter that keeps no link: the reader's selection is empty and nothing can be compared, so no coverage assertion
  // ("compares every link", "compares at least one fact") is asked; the runner says so as a diagnostic (tooling task
  // 2b, the Codex review of tooling task 2, #19).
  if (filter && !links.length) {
    printDiagnostic('a filter that keeps at least one Data link', '', `DIFFERENT  Data compares at least one fact\n     no link matched "${filter}"`)
    if (tally) Object.assign(tally, { links: 0, of: all.length, facts: 0 })
    return bad + 1
  }
  // The kept files are of this reference site (scripts/data-old.mjs writes its stamp).
  const manifest = readDataOldManifest()
  const stamp = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8')).generated
  if (manifest.site !== stamp) fail(`the old page's kept files are of this reference site (${SITE_OLD}); run node scripts/data-old.mjs`, stamp, manifest.site)
  const vite = await createServer({
    configFile: false, root: PORTAL, logLevel: 'warn', appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] },
  })
  const oldPage = await dataOldPage(browser)
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  await context.addInitScript(recordSaves)
  const newPage = await context.newPage()
  /** @type {string[]} */
  const errors = []
  oldPage.on('pageerror', (e) => errors.push(`old page: ${e.message}`))
  newPage.on('pageerror', (e) => errors.push(`new page: ${e.message}`))
  let compared = 0
  /** @type {Map<string, { facts: number, links: Map<string, number> }>} */
  const seen = new Map()
  /** @type {Map<string, number>} */
  const ran = new Map()
  /** @type {Map<string, number>} links on which a comparison compared no fact */
  const empty = new Map()
  try {
    const load = (/** @type {string} */ path) => vite.ssrLoadModule(path)
    const lib = { ...(await load('/src/domain/platforms.ts')), ...(await load('/src/domain/scenario.ts')), ...(await load('/src/domain/data/filters.ts')), ...(await load('/src/domain/data/sort.ts')) }
    /** @type {Map<string, Promise<Record<string, any>>>} */
    const olds = new Map()
    /** @type {Context} */
    const ctx = {
      lib,
      manifest,
      old(address) {
        if (!olds.has(address))
          olds.set(address, readDataOld(oldPage, oldBase, address).then((f) => {
            // The reader checks itself against data.js; a check that fails fails this run, as it fails data-old.mjs.
            for (const c of f.checks.filter((/** @type {any} */ x) => !x.ok)) fail(`the old reader's check holds on the old page at ${address}: ${c.fact}`, c.worked, c.other)
            return f
          }))
        return /** @type {Promise<Record<string, any>>} */ (olds.get(address))
      },
      now: (address) => readDataNew(newPage, newBase, address),
      async runsFile(address) {
        await openDataNew(newPage, newBase, address)
        // 1.5 s with no second file before the page is left (Codex code review #6): leaving it would cancel a late save.
        const f = await download(newPage, () => newPage.locator('main [data-data-csv]').click(), { settle: 1500 })
        wanted++
        return f
      },
      // Every tile of the page at an address clicked in turn, platforms then models as drawn; each click's one file,
      // and the count of every file the page saved while it was open (#2).
      // Feedback round 1 task 10 (#19): the tiles are on two tabs; each tab is chosen by its trigger, and only the tiles in
      // its panel, then shown, are counted and clicked.
      async tileFiles(address) {
        await openDataNew(newPage, newBase, address)
        /** @type {{ kind: 'platform' | 'model', key: string }[]} */
        const tiles = []
        let saved = 0
        const count = () => void saved++
        newPage.on('download', count)
        /** @type {{ kind: 'platform' | 'model', key: string, name: string, anchor: string | null, bytes: Buffer }[]} */
        const files = []
        try {
          for (const kind of /** @type {const} */ (['platform', 'model'])) {
            const after = tabShown(await chooseDataTab(newPage, kind), kind)
            if (!after.controls || after.shown.join() !== kind) throw new Error(`${address}: the ${kind} tab chosen, its panel is not the one shown: ${JSON.stringify(after)}`)
            const inPanel = `main [data-data-tab-panel="${kind}"] [data-data-tiles="${kind}"] [data-tile]`
            const keys = await newPage.evaluate((sel) => [...document.querySelectorAll(sel)].map((b) => /** @type {string} */ (b.getAttribute('data-tile'))), inPanel)
            for (const [i, key] of keys.entries()) {
              const t = { kind, key }
              tiles.push(t)
              const tile = newPage.locator(inPanel).nth(i)
              const f = await download(newPage, () => tile.click(), { settle: 150 }).catch(async (/** @type {Error} */ e) => {
                // Seen once in task 8 (a 30 s wait on one tile, late in a run; not reproduced in 600 clicks in a loop): say
                // what the tile and the point under its centre were, so a next time can be diagnosed.
                const state = await tile.evaluate((b) => {
                  const r = b.getBoundingClientRect()
                  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
                  return { busy: b.getAttribute('aria-busy'), disabled: b.getAttribute('aria-disabled'), top: Math.round(r.top), scrollY, under: top === b || b.contains(top) ? 'the tile' : top?.outerHTML.slice(0, 160) ?? null, toasts: document.querySelectorAll('[data-slot="toast"]').length }
                }).catch(() => null)
                throw new Error(`${address}: ${kind} tile ${i} (${key}) ${JSON.stringify(state)}: ${e.message}`)
              })
              files.push({ ...t, ...f })
            }
          }
          // A file saved late by the last click lands here: 1.5 s before the page is left, which would cancel it (Codex code
          // review #6). An earlier tile's late file lands in the next click's step, which then fails on two files.
          await newPage.waitForTimeout(1500)
        } finally {
          newPage.off('download', count)
        }
        wanted += files.length
        return { files, clicks: tiles.length, saved }
      },
      pairOf(link) {
        if (!link.name.endsWith('(same address)')) return undefined
        const stem = link.name.replace(' (same address)', '')
        return all.find((l) => l.name !== link.name && l.name.startsWith(`${stem}, against `))
      },
    }
    let pageSaves = 0
    let wanted = 0
    newPage.on('download', () => void pageSaves++)
    const ids = listed.map((d) => d.id)
    const record = new FactRecord({ base: DATA_RECORD_BASE, latest: DATA_RECORD_LATEST })
    for (const link of links) {
      for (const c of on) {
        const result = await c.compare({ link, ctx })
        const { counted, found } = result
        record.facts(link.name, c.name, result, (f) => (!f.accepted ? 'DIFFERENT' : ids.includes(f.accepted) ? `accepted:${f.accepted}` : `DIFFERENT, accepted as ${f.accepted}, not on the list`))
        compared += counted
        ran.set(c.name, (ran.get(c.name) ?? 0) + 1)
        if (counted === 0) empty.set(c.name, (empty.get(c.name) ?? 0) + 1)
        const unexpected = found.filter((f) => !f.accepted || !ids.includes(f.accepted))
        console.log(`${unexpected.length ? 'DIFFERENT' : 'same     '}  ${c.name}: ${link.name}  (${counted} facts${found.length > unexpected.length ? `, ${found.length - unexpected.length} accepted` : ''})`)
        if (unexpected.length) failedAssertion(`Data ${c.name}: ${link.name}`)
        for (const f of found) {
          const ok = !!f.accepted && ids.includes(f.accepted)
          const tag = ok ? `accepted [${f.accepted}]: ` : f.accepted ? `DIFFERENT, accepted as "${f.accepted}", which is not switched on for task ${DATA_TASK} or not on the list: ` : ''
          console.log(`   ${tag}${f.fact}\n     old: ${JSON.stringify(f.old)?.slice(0, 400)}\n     new: ${JSON.stringify(f.new)?.slice(0, 400)}`)
          if (ok) {
            const e = seen.get(/** @type {string} */ (f.accepted)) ?? { facts: 0, links: new Map() }
            e.facts++
            e.links.set(link.name, (e.links.get(link.name) ?? 0) + 1)
            seen.set(/** @type {string} */ (f.accepted), e)
          }
        }
        bad += unexpected.length
      }
    }
    // Slice 7 task 9, Codex code review #6: every file the new page saved in the whole run, a late one included, is one
    // a step asked for. A second save some time after a click would escape each step's own window.
    await newPage.waitForTimeout(1500)
    if (pageSaves !== wanted) fail('the new page saved only the files its steps asked for, over the whole run', wanted, pageSaves)
    // Every comparison switched on ran on every link and compared something there (#19).
    for (const c of on) {
      if (ran.get(c.name) !== links.length) fail(`${c.name} compares every link`, links.length, ran.get(c.name) ?? 0)
      if (empty.has(c.name)) fail(`${c.name} compares facts on every link`, 0, `${empty.get(c.name)} links with none`)
    }
    if (!filter) {
      for (const d of listed) if (d.shown === 'link' && !seen.has(d.id)) fail(`an accepted difference a link shows is seen on some link: ${d.id}`, 'seen', 'on no link')
    }
    for (const p of listProblems(DIFFERENCES, DATA_TASK, filter ? undefined : DATA_LAST_TASK)) fail(p.what, p.want, p.got)
    // A full run writes the record and holds it to the saved one, line for line (feedback round 1 task 1).
    if (!filter) {
      const r = record.write(saveAsked(process.env))
      console.log(`\nData fact record: ${r.lines} lines -> ${DATA_RECORD_LATEST}`)
      if (r.saved) console.log(`  saved as the record later runs must equal: ${DATA_RECORD_BASE}`)
      else if (!r.base) fail("Data's fact record is diffed with a saved one", DATA_RECORD_BASE, 'none saved (PARITY_RECORD_SAVE=1 saves one)')
      else if (r.diff.length) {
        fail(`Data's fact record equals the saved one line for line (${DATA_RECORD_BASE})`, 'equal', `${r.diff.length} lines differ`)
        for (const d of r.diff.slice(0, process.env.PARITY_ALL ? r.diff.length : 20)) console.log(`   ${d}`)
      } else console.log(`  equal line for line to the saved record (${DATA_RECORD_BASE})`)
    }
    console.log(`\nData, accepted differences one by one (task ${DATA_TASK}; each with its reason, where it was decided, and the links it is seen on or the test that holds it):`)
    for (const d of DIFFERENCES) {
      const e = seen.get(d.id)
      const state = d.from <= DATA_TASK ? '' : ` [from task ${d.from}]`
      console.log(`  ${String(e?.facts ?? 0).padStart(5)} × ${d.id}${state}: ${d.reason}\n          decided: ${d.decided}`)
      for (const h of d.held ?? []) console.log(`          no link shows it; held by ${h.file}: ${h.has.replace(/^(it|verdict)\(['`]/, '').replace(/['`]$/, '').slice(0, 110)}`)
      for (const [name, n] of e?.links ?? []) console.log(`          link: ${name}${n > 1 ? ` (${n} facts)` : ''}`)
    }
  } finally {
    await oldPage.context().close()
    await context.close()
    await vite.close()
  }
  if (errors.length) {
    console.log(`\nErrors thrown by the old or the new page:\n  ${errors.join('\n  ')}`)
    bad += errors.length
  }
  console.log(`\nData: ${compared} facts compared on ${links.length} links; ${[...seen.values()].reduce((n, e) => n + e.facts, 0)} accepted differences, each listed above`)
  if (tally) Object.assign(tally, { links: links.length, of: all.length, facts: compared })
  if (compared === 0) fail('Data compares at least one fact', 'at least one', links.length ? 'none' : 'no link matched the filter')
  console.log(bad ? `\nData FAIL: ${bad} unexpected differences or missing comparisons` : '\nData PASS: no unexpected difference')
  return bad
}
