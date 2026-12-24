/// <reference lib="dom" />
// Releases in the new app against the old page (slice 6, from task 6): the part of `npm run parity -- --only releases`.
//
// Two reference sets (scripts/site-sets.mjs), each compared in a process of its own (plan review Codex #5, as task 1's
// reader): `main` serves .local/site-old on 5183 and .local/site-new on 5184; `six` serves .local/site-six-old and
// .local/site-six-new on the same two ports, only once the first pass has closed them. Each folder must hold its own
// set's data, and the six set's its sentinel (Codex #6). parity.mjs runs this script after its other suites, with its
// own servers stopped.
//
// For every link of tests/links/releases.txt (a fixed count per set, RELEASES_LINK_COUNT), the old page is read live at
// the old address with task 1's reader (its own checks must hold, or the run fails) and the new page at the new address
// (scripts/releases-page.mjs: the blob and the page as drawn), and compareReleasesPage holds them together. Task 6
// compares the page's controls, head, words and states (the plan's task 6 gate):
//   - the one title, the state (ready, no RNGD results), no failure and no spinner left;
//   - the column's cards; which controls show, in order (SLO, Rack power and server power with their metric, the view
//     switch with the at-SLO metrics); each select's label, the value it shows, its value and its options (the lists
//     from the blob, which releases-checks.mjs holds to the lists the kit draws), whether it can be chosen and what
//     describes it; the Task chips; the number fields' figures; the server power card's title, that it is open (F11),
//     the old closed line's figure in its field with "kW", and the field; the view switch;
//   - the panel's title, the caption's first line, the old method sentences, and the lines the portal adds after them;
//   - the empty lines (D143), the "more" button and the Show it writes.
// Task 10 compares the body against the old page, fact by fact, each fact its own verdict ("Releases <set>: <link>:
// <fact>", under CHECKS_VERDICT_IDS=1): the table (rows before and after Show by key, each cell's run by exact id, the
// unrounded values, bounds, steps and Total at 12 significant digits, each step's class from the old unrounded step
// against the band, its glyph, rule and spoken words, the heads, the counts from the old rows before Show), the
// arrows (the old Total order, Total, each tick's release and multiple over the first) and the per-batch body (the
// tiles, their lines and Total, the pick, the heading, the series by run newest first, every batch's readings and
// multiple). The caption's and method's added lines are written here from the old capture, in this script's own
// copy of the portal's wording. Each link carries one coverage fact, the count of what its body's facts were given
// against what the old capture holds, and a full run holds the links per body to the old capture's counts.
// Tags (task 1): a {fallback} link holds the new page at the asked address to the old page at the fallback; an
// {old-fails} link's old page failed, and the new page falls back (D149 (14)); an {arrows} link holds the arrows view
// to the old page at the address without `view` and `sort`.
//
// DIFFERENCES is the one list of accepted differences: a difference a comparison accepts must carry a reason on it,
// and each is printed under its link and again at the end, with the links it was seen on. A run of every link of both
// sets must see each entry at least once. The other suites' saved records are untouched: this suite reads only its own
// links, and the six set only its own sites.
//
//   node scripts/releases-parity.mjs              both sets, each in its own process (the worst exit code wins)
//   node scripts/releases-parity.mjs --set six    one set, in this process
//   node scripts/releases-parity.mjs abs          only links whose name or addresses contain "abs" (both sets)
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FactRecord, saveAsked, tally } from './fact-record.mjs'
import { failedAssertion, launch, PORTAL, printDiagnostic, run, serve } from './harness.mjs'
import { exitWhenFlushed } from './gate-lib.mjs'
import { runOut } from './run-out.mjs'
import { oldSite, readReleasesLinks, readReleasesOld, RELEASES_LINK_COUNT, releasesOldPage } from './releases-old.mjs'
import { readReleasesNew } from './releases-page.mjs'
import { drawnShow, expectedFeaturedLine, expectedShowDrawn, expectedStep, showValues } from './show-facts.mjs'
import { SETS, sentinelHolds, setOfIndex } from './site-sets.mjs'

/** @typedef {import('./releases-old.mjs').ReleasesLink} ReleasesLink */
/** @typedef {import('./site-sets.mjs').SetName} SetName */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: string }} Found */

const PORT_OLD = 5183
const PORT_NEW = 5184

// ---- the accepted differences (D149, as task 6 meets them) -----------------------------------------------------------
export const REASONS = {
  view: 'D129, D140, D149 (4): the view switch "View" (Table, Arrows) at the bar\'s end for the three at-SLO metrics, and `view` in the address; in the arrows view Sort by is fixed on Total, drawn disabled, its reason describing it (portal-orch\'s call on plan review Codex #8). The old page had one view',
  dev04: 'D131, D149 (7): `dev=04` reads as ×4 everywhere: Devices shows "RNGD ×4" and the caption says "RNGD ×4."; the old page filtered to ×4 while its select said "All device counts" and its caption "RNGD ×04."',
  featured: 'D143, D149 (8): Featured hiding every ranked row says "No featured model was measured on two or more releases for this selection."; the old page said no model was',
  names: 'D149 (11): the shared names and labels: Task as chips; "Shape · ISL / OSL"; "SLO · tok/s per user"; the server power card titled "Server power"',
  open: 'F11 (feedback round 1 task 3; designer, 15 Dec, question 3): nothing folds; the Server power card is always open, its figure in its field followed by "kW", where the old page closed its fold to one line unless the figure differed',
  b2: 'D128, D149 (12): layout B2: the column holds what is compared (RNGD, Scenario); the old View group\'s Metric, Sort by and Show sit on the result panel\'s bar',
  sentences: 'D144, D149 (13): the portal\'s added sentences: the caption\'s second line; in the method note, after the old "≥" sentence on an SLO metric, "A figure between two ≥ values compares the two lower bounds.", and each body\'s own lines after the old ones; in the arrows view the old table sentences give way to "Total = first measured → latest." and the arrows\' own',
  inherited: 'D129, D149 (14): an inherited name falls back: at metric=constructor the old page failed ("M.f is not a function"); the new page shows TPS per kW, as the old page at the fallback address does',
  tile: 'D142, D149 (9): each tile shows Total as its figure, on a line of its own in the row figure, under the line "RNGD ×4 · 2.0, 3.0, 4.0"; the old tile showed the model and that line only (common.js pickTiles)',
  sortGlyph: 'D149 (5): no sort glyph in the heads; under Latest release the old page marked the newest head "4.0 ▼", and the order is said in the table\'s description instead (Codex #17)',
  chart: 'D142, D149 (10): the per-batch chart draws the newest release first (the brand series, the older ones grey, the legend as the key), and the method note says the multiple is in each batch\'s label, where the old one said "above each batch" (portal-orch\'s call, 15 Dec; Releases task 9)',
  models: 'F17 (feedback round 1 task 8; the designer, 15 Dec): two questions, two controls: "Models" as chips (Featured, All) with a featured list, and "Show" (Top 10, Top 20, Top 50, All models) only while Models is All; the old page had one Show select whose "Featured models" sat among the counts. The values written are the old ones',
  step: 'F17 (feedback round 1 task 8): no step button under Featured, since "Show all 13 · 8 more" led from the hand-picked list to another list; where Featured hides every ranked row, the line keeps one button, "Show all models", writing show=all (Codex #14). Under Top N the step is as before',
  tableA: 'Table A (layout plan task 6; the user, 24 Dec): a release\'s head is its version and "Sep 2026", its flags in one line above the table; no rule beside a worse step; a change is read against ±2% as written, to two decimals, where the old page read it unrounded; Total\'s range is written with "to"',
  line: 'F18 (feedback round 1 task 8; question 4): while Models is Featured the panel\'s description counts what Featured holds in rows, a model at each device count, "5 featured rows of 13 ranked." (Codex #16); the old page said nothing of it',
}
// Feedback round 1 task 8: the facts F17 and F18 add, and the two step facts they rename (the record's map lists each).
export const SHOW_FACTS = {
  drawn: 'show: drawn as Models (Featured, All) and Show (Top 10, 20, 50, All models; only while Models is All): labels, the choice shown, the options (F17)',
  values: 'show: the values Models and Show write together, in the old select\'s order (F17)',
  words: 'the step button\'s words: "more" under Top N as before; none under Featured, or "Show all models" where it hides every ranked row (F17)',
  writes: 'the Show the step button writes (F17)',
  line: 'the Featured line: the panel\'s description while Models is Featured, the featured rows shown of every row ranked (F18)',
}
/** @type {{ id: string, reason: string, decided: string }[]} */
export const DIFFERENCES = [
  { id: 'D149 (4) view', reason: REASONS.view, decided: 'D129, D140; plan review Codex #8 (portal-orch)' },
  { id: 'D149 (7) dev=04', reason: REASONS.dev04, decided: 'D131' },
  { id: 'D149 (8) featured hides all', reason: REASONS.featured, decided: 'D143; plan question 10' },
  { id: 'D149 (11) names', reason: REASONS.names, decided: 'D149 (11); slice 5 D87, D99' },
  { id: 'D149 (12) B2', reason: REASONS.b2, decided: 'D128; decisions.md 14 Dec (layout B2, option A)' },
  { id: 'D149 (13) sentences', reason: REASONS.sentences, decided: 'D144' },
  { id: 'D149 (14) inherited names', reason: REASONS.inherited, decided: 'D129; plan review Codex #12' },
  { id: 'D149 (5) no sort glyph', reason: REASONS.sortGlyph, decided: 'D149 (5); plan review Codex #8 and #17 (only Total is marked sorted)' },
  { id: 'D149 (9) tile Total', reason: REASONS.tile, decided: 'D142, D149 (9); portal-orch\'s Q1, 21 Dec (Releases task 9)' },
  { id: 'D149 (10) per-batch chart', reason: REASONS.chart, decided: 'D142, D149 (10); portal-orch\'s call, 15 Dec (the multiple in the batch label)' },
  { id: 'F11 always open', reason: REASONS.open, decided: 'F11; the designer\'s answer to question 3, 15 Dec; feedback round 1 task 3 (the closed line\'s "kW" was D149 (11)\'s)' },
  { id: 'F17 Models and Show', reason: REASONS.models, decided: 'F17; question 5 (Show not drawn under Featured), taken by portal-orch; feedback round 1 task 8' },
  { id: 'F17 no step under Featured', reason: REASONS.step, decided: 'F17; plan review Codex #14 (the empty line keeps "Show all models"); feedback round 1 task 8' },
  { id: 'Table A', reason: REASONS.tableA, decided: 'the user, 24 Dec; model-controls-build-plan.md, Table A' },
  { id: 'F18 the Featured line', reason: REASONS.line, decided: 'F18; question 4, taken by portal-orch; plan review Codex #16 (rows); feedback round 1 task 8' },
]

// D149 (11): the old labels and the shared ones.
const SHARED_LABEL = /** @type {Record<string, string>} */ ({ 'ISL / OSL': 'Shape · ISL / OSL', 'ISL · request': 'Shape · ISL · request', 'SLO · tok/s/user': 'SLO · tok/s per user', '8-card server power · kW': 'Server power' })
const NONE_RANKED = 'No RNGD model was measured on two or more releases for this selection.'
const NONE_FEATURED = 'No featured model was measured on two or more releases for this selection.'
// Text as read on the new page: a narrow no-break space and a no-break space read as a space.
const norm = (/** @type {string} */ x) => x.replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
/** The decoded query of an address. @param {string} address */
const queryOf = (address) => Object.fromEntries(new URLSearchParams(address.split('?').slice(1).join('?')))

/**
 * The page as drawn against the old page as drawn, for one link (the plan's task 6 gate). `old` is task 1's reader's
 * facts at the link's old address; `now` the new page at its new address (releases-page.mjs).
 * @param {Record<string, any>} old @param {import('./releases-page.mjs').DrawnReleases} now @param {ReleasesLink} link
 * @param {{ bounds: string, sortFixed: string }} h the bounds sentence (words.ts) and Sort by's reason (page.ts)
 * @returns {{ counted: number, found: Found[], facts: import('./fact-record.mjs').TallyFact[] }}
 */
export function compareReleasesPage(old, now, link, h) {
  const t = tally()
  const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) => JSON.stringify(a) === JSON.stringify(b)
  // A fact the page must show as the old page did; or, where a listed difference applies (`changed`), as that entry
  // says, and only so: the old page's way is then a difference too, so a change the page is meant to make cannot go
  // back to the old way and pass.
  /** @type {(fact: string, was: unknown, is: unknown, changed?: { to: unknown, reason: string }) => void} */
  const fact = (name, was, is, changed) => {
    const want = changed ? changed.to : was
    t.count(name, was, is, !same(want, is) ? { fact: name, old: want, new: is } : changed && !same(was, is) ? { fact: name, old: was, new: is, accepted: changed.reason } : undefined)
  }
  const blob = now.blob ?? {}
  fact('the page\'s one level-1 title', ['Releases'], now.h1)
  fact('no page failure', null, now.failed)

  // An inherited metric name: the old page failed; the new page falls back to TPS per kW (D149 (14)).
  if (old.failure) {
    fact(
      'the old page failed; the new page draws TPS per kW, ready',
      { failure: old.failure },
      { state: blob.state ?? null, metric: blob.controls?.metric?.value ?? null, failed: now.panel?.failed ?? null },
      link.oldFails ? { to: { state: 'ready', metric: 'tpkw', failed: null }, reason: REASONS.inherited } : undefined,
    )
    return t.done()
  }

  const asked = queryOf(link.new)
  const settings = old.settings ?? {}
  const offered = !settings.point
  const arrows = offered && asked.view === 'arrows'
  const groups = /** @type {any[]} */ (old.shown?.groups ?? [])
  const oldControls = groups.flatMap((g) => g.controls)
  const label = (/** @type {string} */ l) => (Object.hasOwn(SHARED_LABEL, l) ? { to: SHARED_LABEL[l], reason: REASONS.names } : undefined)

  // ---- the state ---------------------------------------------------------------------------------------------------
  const noResults = old.shown?.status === 'No RNGD results.'
  fact('the state (D145)', noResults ? 'no-results' : 'ready', blob.state)
  fact('nothing failed and nothing still loading in the panel', { failed: null, spinner: false }, { failed: now.panel?.failed ?? null, spinner: now.panel?.spinner ?? false })
  fact('the body stands for its view (D140)', settings.point ? 'per-batch' : arrows ? 'arrows' : 'table', now.panel?.view ?? null)

  // ---- the column and the bar --------------------------------------------------------------------------------------
  const titles = groups.map((g) => g.title)
  fact("the column's cards", titles, now.cards, { to: titles.filter((t) => t !== 'View'), reason: REASONS.b2 })
  // Models and Show stand together for the old Show (F17): one key however many of the two are drawn.
  const keyOf = (/** @type {import('./releases-page.mjs').DrawnControl} */ c) =>
    c.label === 'Models' ? 'show' : c.kind === 'chips' ? 'task' : c.label === 'Devices' ? 'dev' : c.label.startsWith('Shape') ? 'scen' : c.label.startsWith('SLO') ? 'slo' : c.label.startsWith('Rack power') ? 'rack' : c.label === 'Metric' ? 'metric' : c.label === 'Sort by' ? 'sort' : c.label === 'Show' ? 'show' : c.label
  const oldKeys = oldControls.map((c) => (c.kind === 'server power' ? 'server power' : c.key))
  const newKeys = [...now.controls.map(keyOf), ...(now.power ? ['server power'] : []), ...now.bar.map(keyOf).filter((k, i, all) => k !== 'show' || all.indexOf('show') === i), ...(now.view ? ['view'] : [])]
  fact('the controls shown, in order: SLO, Rack power and server power only for their metrics (releases.js:34-37); the view switch only for the at-SLO metrics', oldKeys, newKeys, offered ? { to: [...oldKeys, 'view'], reason: REASONS.view } : undefined)
  // Show's select, not the Models chips, answers for `show` where a drawn control is read (F17; drawnShow reads both).
  const drawnOf = (/** @type {string} */ key) => [...now.controls, ...now.bar].find((c) => keyOf(c) === key && c.label !== 'Models')
  const blobOf = (/** @type {string} */ key) => (key === 'scen' ? blob.controls?.shape : blob.controls?.[key])
  // dev=04 (D131): the old page at an address asking a count by another spelling showed "All device counts".
  const devOld = oldControls.find((c) => c.key === 'dev')
  const askedDev = settings.asked?.dev
  const devValues = (devOld?.options ?? []).map((/** @type {any} */ o) => o.value)
  const dev04 = askedDev !== undefined && !devValues.includes(askedDev) && devValues.includes(String(Number(askedDev))) ? String(Number(askedDev)) : undefined
  for (const c of oldControls) {
    if (c.kind === 'select' && c.key === 'show') {
      // F17: the old Show select is drawn as Models and Show. Its value, as the controls hold it, is as before; the values
      // the two write together are the old select's; how they are drawn is the listed difference.
      const d = drawnOf(c.key)
      const options = c.options.map((/** @type {any} */ o) => ({ value: o.value, label: o.label }))
      fact(SHOW_FACTS.drawn, { label: c.label, shown: c.selected, options: options.map((/** @type {any} */ o) => [o.value, o.label]) }, drawnShow(now.bar, blob.controls), { to: expectedShowDrawn({ label: c.label, value: c.value, shown: c.selected, options }), reason: REASONS.models })
      fact(`${c.key}: the value`, c.value, blobOf(c.key)?.value ?? null)
      fact(SHOW_FACTS.values, options.map((/** @type {any} */ o) => o.value), showValues(blob.controls))
      // Show's select, where drawn, can be chosen; under Featured it is not drawn, and the Models chips are (F17).
      fact(`${c.key}: can be chosen, and what describes it`, { enabled: true, described: null }, { enabled: !d?.disabled, described: d?.described ?? null })
    } else if (c.kind === 'select') {
      const d = drawnOf(c.key)
      const b = blobOf(c.key)
      fact(`${c.key}: the label`, c.label, d?.label, label(c.label))
      const shownChange = c.key === 'dev' && dev04 ? { to: c.options.find((/** @type {any} */ o) => o.value === dev04)?.label, reason: REASONS.dev04 } : undefined
      fact(`${c.key}: the value shown`, c.selected, d?.shown ?? null, shownChange)
      fact(`${c.key}: the value`, c.value, b?.value ?? null, c.key === 'dev' && dev04 ? { to: dev04, reason: REASONS.dev04 } : undefined)
      fact(`${c.key}: the options, values and words`, c.options.map((/** @type {any} */ o) => [o.value, o.label]), (b?.options ?? []).map((/** @type {any} */ o) => [o.value, o.label]))
      if (c.key === 'task') {
        fact('task: drawn as chips (D149 (11))', 'select', d?.kind ?? null, { to: 'chips', reason: REASONS.names })
        fact('task: the chips drawn, in order', c.options.map((/** @type {any} */ o) => o.label), d?.options ?? null)
      } else {
        // Every select can be chosen, but Sort by in the arrows view: fixed on Total, its reason describing it.
        const fixed = c.key === 'sort' && arrows
        fact(`${c.key}: can be chosen, and what describes it`, { enabled: true, described: null }, { enabled: !d?.disabled, described: d?.described ?? null }, fixed ? { to: { enabled: false, described: h.sortFixed }, reason: REASONS.view } : undefined)
      }
    } else if (c.kind === 'number') {
      const d = drawnOf(c.key)
      fact(`${c.key}: the label`, c.label, d?.label, label(c.label))
      fact(`${c.key}: the figure`, c.value, d?.shown ?? null)
    } else if (c.kind === 'server power') {
      const p = now.power
      fact('server power: the title', c.title, p?.title ?? null, label(c.title))
      // Feedback round 1 task 3 (F11): nothing folds. The old fold opened by itself only when the figure differed
      // (common.js:156); the card is always open, its field drawn. Where the old fold was closed, its one line's figure
      // is in the field, followed by "kW".
      fact('server power: open, every field drawn (F11: always; the old page opened it by itself when the figure differed, common.js:156)', c.open, p?.open ?? null, { to: true, reason: REASONS.open })
      if (!c.open)
        fact(
          'server power: the old closed line\'s figure, in its field followed by "kW" (F11)',
          c.line.replace(/ ✎ Edit$/, '').split(' · ').map((/** @type {string} */ x) => `${x} kW`).join(' · '),
          p ? p.fields.map((f, i) => `${f.label} ${f.value} ${p.units[i] ?? ''}`.trim()).join(' · ') : null,
        )
      fact("server power: the field's name and figure", c.fields.map((/** @type {any} */ f) => [f.label, f.value]), (p?.fields ?? []).map((f) => [f.label, f.value]))
    }
  }
  const wantView = offered ? { label: 'View', options: ['Table', 'Arrows'], pressed: [arrows ? 'Arrows' : 'Table'] } : null
  fact("the view switch at the bar's end, pressed on the view the address asks (D129, D140)", null, now.view, wantView ? { to: wantView, reason: REASONS.view } : undefined)

  // ---- the head, the caption and the method ------------------------------------------------------------------------
  const words = old.words
  const panel = now.panel
  if (!words) {
    // No RNGD results: the old page drew no panel; the new panel keeps its bar and title, with no method and no caption.
    fact('with no RNGD results, no method and no caption', { method: [], caption: [] }, { method: panel?.method ?? [], caption: panel?.caption ?? [] })
  } else {
    fact('the title', words.title, panel ? norm(panel.title) : null)
    fact("the caption's first line", words.caption, panel?.caption[0] ?? null, dev04 ? { to: words.caption.replace(/RNGD ×[^ ]+\./, `RNGD ×${dev04}.`), reason: REASONS.dev04 } : undefined)
    // Releases task 10 (plan review Codex #9): the lines the portal adds are written here, from the old capture (its
    // heads, its series, the metric's direction) and this comparator's own copy of the wording, never from the blob.
    const captionAdded = addedCaption(old, arrows).map(norm)
    fact(FACT.caption, [], (panel?.caption ?? []).slice(1), captionAdded.length ? { to: captionAdded, reason: REASONS.sentences } : undefined)
    // The old sentences, word for word: the metric's, the table's or per-batch's, the "≥" one; the portal's bounds
    // sentence after it on an SLO metric; in the arrows view the table's give way to the arrows' (D144); on a per-batch
    // metric "the multiple above each batch" is "in each batch's label" (D149 (10); Releases task 9).
    const slo = !!settings.uses?.slo
    const bounds = slo ? ` ${h.bounds}` : ''
    const p = words.parts ?? {}
    const first = arrows ? `${p.metricHow} Total = first measured → latest.${p.bound}${bounds}` : `${words.how}${bounds}`
    const reworded = settings.point ? first.replace(OLD_PER_BATCH_PHRASE, NEW_PER_BATCH_PHRASE) : first
    fact(FACT.method, words.how, panel?.method[0] ?? null, reworded !== words.how ? { to: reworded, reason: reworded !== first ? REASONS.chart : REASONS.sentences } : undefined)
    const methodAdded = addedMethod(old, arrows).map(norm)
    fact(FACT.methodAdded, [], (panel?.method ?? []).slice(1), methodAdded.length ? { to: methodAdded, reason: REASONS.sentences } : undefined)
  }

  // ---- the empty lines, "more", the body line ----------------------------------------------------------------------
  const oldEmpty = old.empty ?? null
  const hidesAll = oldEmpty === NONE_RANKED && old.total > 0 && old.shownCount === 0
  fact('the empty line ("No RNGD results.", "No RNGD model was measured…"; D143)', oldEmpty, panel?.empty ?? null, hidesAll ? { to: NONE_FEATURED, reason: REASONS.featured } : undefined)
  // F17: under Featured no step, but "Show all models" where Featured hid every ranked row. F18: the Featured line,
  // counting rows (a model at each device count) as the old page grouped them (Codex #16).
  const featured = oldControls.some((/** @type {any} */ c) => c.key === 'show' && c.value === 'featured')
  const step = featured && old.more ? expectedStep(old.more, true, old.shownCount) : undefined
  const stepChange = (/** @type {'text' | 'value'} */ k) => (featured && old.more ? { to: step?.[k] ?? null, reason: REASONS.step } : undefined)
  fact(SHOW_FACTS.words, old.more?.text ?? null, now.more, stepChange('text'))
  fact(SHOW_FACTS.writes, old.more?.value ?? null, blob.more?.value ?? null, stepChange('value'))
  const line = expectedFeaturedLine(featured, old.shownCount ?? 0, old.total ?? null, 'row')
  fact(SHOW_FACTS.line, null, panel?.description ?? null, line === null ? undefined : { to: line, reason: REASONS.line })
  // The body, against the old page (Releases task 10, which takes the parity parts of tasks 7 to 9): the table, the
  // arrows or the per-batch body, with the one coverage fact of the body this link asks for.
  const kind = settings.point ? 'per-batch' : arrows ? 'arrows' : 'table'
  if (kind === 'table') compareTable(old, now, fact)
  else if (kind === 'arrows') compareArrows(old, now, fact)
  else comparePerBatch(old, now, fact)
  return t.done()
}

// ---- the body (Releases task 10) ---------------------------------------------------------------------------------------
// The facts' names, shared by the comparisons and the record's map (.local/s6/t10/*.map.json).
export const FACT = {
  caption: "the caption's lines after the first (D144), written from the old capture",
  method: "the method's first line: the old sentences, the per-batch multiple's place reworded (D149 (10))",
  methodAdded: "the method's lines after the first (D144), written from this comparator's own wording",
  coverage: { table: 'the table compared on this link', arrows: 'the arrows compared on this link', 'per-batch': 'the per-batch body compared on this link' },
}
// The fact each body's coverage fact stands for, by name: one on every link but an {old-fails} one.
export const COVERAGE_FACTS = Object.values(FACT.coverage)
// The bodies each set's links draw, worked out from the old capture (plan §1, recounted at task 10): a run of every
// link must meet each body's coverage fact exactly this often.
export const BODY_COUNT = /** @type {const} */ ({ main: { table: 56, arrows: 5, 'per-batch': 23 }, six: { table: 14, arrows: 5, 'per-batch': 12 } })
const OLD_PER_BATCH_PHRASE = 'the multiple above each batch is'
const NEW_PER_BATCH_PHRASE = "the multiple in each batch's label is"
// The band (D134) and how a step reads (D135), this comparator's own copy: the class from the old step as written, to two
// decimals (24 Dec). Every metric the table draws is higher-is-better.
const BAND = { low: 0.98, high: 1.02 }
const classOf = (/** @type {number} */ step) => {
  const k = Number(step.toFixed(2))
  return k > BAND.high ? 'up' : k < BAND.low ? 'down' : 'inside'
}
/** Total's range as the new page writes it. @param {string} span */
const rangeOf = (span) => span.replace(' → ', ' to ')
/** A release's month as the new page writes it: "2026-07" is "Jul 2026". @param {string} month */
const monthOf = (month) => {
  const [year, m] = month.split('-')
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${year}`
}
const GLYPH = /** @type {Record<string, string>} */ ({ up: '▲', down: '▼', inside: '' })
const WORD = /** @type {Record<string, string>} */ ({ up: 'better than', down: 'worse than', inside: 'about the same as' })
// Where a per-batch metric reads a run with no batch both releases measured (run-metrics.ts' `read`, copied).
const READ_AT = /** @type {Record<string, string>} */ ({ tps: 'the peak', total: 'the peak', out: 'the peak', tpw: 'the peak', tpu: 'batch 1', tpot: 'batch 1', ttft: 'batch 1' })
/** A number as recorded: 12 significant digits, so a last-digit wobble cannot change a digest (plan §3). */
const r12 = (/** @type {number | null | undefined} */ x) => (typeof x === 'number' && Number.isFinite(x) ? Number(x.toPrecision(12)) : (x ?? null))

/**
 * The caption's lines after the first, as the portal must write them, from the old capture: the table's key with the
 * old heads' releases, the arrows' line, the per-batch body's multiple from the old series (newest over oldest), and
 * "Lower is better." for a lower-is-better metric (D144, D149 (6), (10)). None where no row is shown.
 * @param {Record<string, any>} old @param {boolean} arrows @returns {string[]}
 */
export function addedCaption(old, arrows) {
  const s = old.settings ?? {}
  const releases = (old.heads ?? []).length ? ` furiosa-llm releases ${old.heads.map((/** @type {any} */ h) => h.version).join(', ')}.` : ''
  if (s.point) {
    const series = old.perBatch?.series ?? []
    if (!series.length) return []
    return [`Each batch's multiple is ${series.at(-1).version} over ${series[0].version}.${s.higher ? '' : ' Lower is better.'}`]
  }
  if (!(old.rows ?? []).length) return []
  return [arrows ? `Each arrow runs from the first release that measured the model to the newest.${releases}` : `▲ better, ▼ worse than the previous release that measured the model.${releases}`]
}

/**
 * The method's lines after the first, as the portal must write them: this comparator's own copy of each body's words.
 * @param {Record<string, any>} old @param {boolean} arrows @returns {string[]}
 */
export function addedMethod(old, arrows) {
  const s = old.settings ?? {}
  if (s.point) {
    return [
      `Tiles follow Sort by; the figure on each tile is the newest release over the first, the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at ${READ_AT[s.metric] ?? '?'} where there is no such batch.`,
    ]
  }
  if (arrows) {
    return [
      'Each arrow runs from a dot at 1×, the first release that measured the model, to its head at Total, the newest release over the first; ' +
        'a tick marks each release between, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
        'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is shared by the rows shown. ' +
        'The light strip is ±2% around 1×, a convention, not a measured noise level. ' +
        'Rows are ordered by Total, highest first, whatever Sort by says; Sort by orders the table.',
    ]
  }
  return [
    'A figure within ±2% of 1× is muted; past that it is marked ▲ (better) or ▼ (worse), and a worse one has a rule beside its cell. ' +
      'The 2% is a convention, not a measured noise level. ' +
      '“Models better ▲ / worse ▼ than the previous release” counts the ▲ and ▼ of each release over every row of this selection, including rows Show hides.',
  ]
}

/** @typedef {(name: string, was: unknown, is: unknown, changed?: { to: unknown, reason: string }) => void} FactFn */

/** A row's name as said: the model with its count ("Qwen, RNGD ×4"; plan review Codex #17). @param {any} r */
const saidRow = (r) => `${r.model}, RNGD ×${r.n}`
/** A head's name as the old page wrote it. @param {any[]} heads */
const headName = (heads) => (/** @type {string} */ v) => heads.find((h) => h.version === v)?.short ?? v

/**
 * The table against the old page, on a table link (plan §4 step C's gate, task 10): rows, cells, steps, Total, heads
 * and counts; numbers within 1e-9 (recorded to 12 significant digits) and as drawn; the class worked out from the old
 * unrounded step, never read from the old tint; and its coverage.
 * @param {Record<string, any>} old @param {import('./releases-page.mjs').DrawnReleases} now @param {FactFn} fact
 */
export function compareTable(old, now, fact) {
  const blob = now.blob ?? {}
  const drawn = now.panel?.result?.table ?? null
  const oldRows = /** @type {any[]} */ (old.rows ?? [])
  // Where the old page shows an empty line, no table is drawn: no heads and no counts row either.
  const heads = oldRows.length ? /** @type {any[]} */ (old.heads ?? []) : []
  const blobRows = /** @type {any[]} */ (blob.rows ?? [])
  const drawnRows = drawn?.rows ?? []
  const name = headName(heads)
  const n = { rows: 0, cells: 0, steps: 0, heads: 0, counts: 0 }
  fact('the table: the rows before Show, in order (by key)', old.order?.before ?? [], blob.order?.before ?? [])
  fact('the table: the rows drawn after Show, in order (by key)', oldRows.map((r) => r.key), drawnRows.map((r) => r.key))
  const rowFacts = oldRows.map((r, i) => {
    const b = blobRows[i] ?? {}
    const d = drawnRows[i] ?? /** @type {any} */ ({ cells: [] })
    const cells = heads.map((h) => {
      const o = r.cells.find((/** @type {any} */ c) => c.version === h.version) ?? {}
      const bc = (b.cells ?? []).find((/** @type {any} */ c) => c.version === h.version) ?? null
      const dc = (d.cells ?? []).find((/** @type {any} */ c) => c.version === h.version) ?? null
      const step = o.step ?? null
      const cls = step ? classOf(step.value) : null
      return {
        run: [o.run ?? null, bc?.run ?? null],
        value: [o.run ? [r12(o.v), !!o.ge] : null, bc ? [r12(bc.v), !!bc.ge] : null],
        text: [o.text ?? '—', dc?.value ?? null],
        step: [step ? [r12(step.value), step.previous] : null, bc?.step ? [r12(bc.step.k), bc.step.previous] : null],
        drawn: [step ? { text: step.text, change: cls, glyph: GLYPH[cls ?? 'inside'] } : null, dc?.step ? { text: dc.step.text, change: dc.step.change, glyph: dc.step.glyph } : null],
        said: [step ? `${step.text}, ${WORD[cls ?? 'inside']} ${name(step.previous)}` : null, dc?.step?.said ?? null],
      }
    })
    const tcls = classOf(r.total.value)
    return {
      said: [saidRow(r), d.said ?? null],
      count: [r.nText, d.count ?? null],
      cells,
      total: [[r12(r.total.value), r.total.first, r.total.last], b.total ? [r12(b.total.k), b.total.first, b.total.last] : null],
      totalDrawn: [{ change: tcls, glyph: GLYPH[tcls], text: r.total.text, span: rangeOf(r.total.span) }, d.total ? { change: d.total.change, glyph: d.total.glyph, text: d.total.text, span: d.total.span } : null],
    }
  })
  /** @param {(r: any) => [unknown, unknown]} pick */
  const pair = (pick) => /** @type {[unknown[], unknown[]]} */ ([rowFacts.map((r) => pick(r)[0]), rowFacts.map((r) => pick(r)[1])])
  /** @param {string} k */
  const cellPair = (k) => /** @type {[unknown[], unknown[]]} */ ([rowFacts.map((r) => r.cells.map((/** @type {any} */ c) => c[k][0])), rowFacts.map((r) => r.cells.map((/** @type {any} */ c) => c[k][1]))])
  // The coverage counts what each family's fact was given, where it is given (Codex #6): a fact left out, or given
  // fewer items, shows in the link's coverage fact.
  n.rows += rowFacts.length
  fact('the table: each row header, said with its count', ...pair((r) => r.said))
  fact('the table: the count beside each row', ...pair((r) => r.count))
  const runs = cellPair('run')
  n.cells += runs[0].flat().filter(Boolean).length
  fact("the table: each cell's run, by exact id (a dash where the row lacks the release)", ...runs)
  fact("the table: each cell's unrounded value and its bound flag (12 significant digits)", ...cellPair('value'))
  fact("the table: each cell's value as drawn", ...cellPair('text'))
  const steps = cellPair('step')
  n.steps += steps[0].flat().filter(Boolean).length
  fact("the table: each step's unrounded multiple and the previous release it is taken against (12 significant digits)", ...steps)
  fact("the table: each step as drawn: its text, its class from the old step as written against 0.98 and 1.02, and its glyph", ...cellPair('drawn'))
  fact("the table: each step's spoken words, naming the previous release that measured the row", ...cellPair('said'))
  fact('the table: Total, unrounded, with its first and last release (12 significant digits)', ...pair((r) => r.total))
  fact('the table: Total as drawn: its class, glyph, text and span', ...pair((r) => r.totalDrawn))
  const dHeads = drawn?.heads ?? []
  const headOf = (/** @type {any} */ h, /** @type {string} */ name) => ({ seen: [name, h.month, ...(h.addedLabels?.length ? [h.addedLabels.join(' ')] : [])].join(' '), said: h.version })
  const oldHeads = heads.map((h) => headOf(h, h.text))
  n.heads += oldHeads.length
  const lined = heads.map((h) => ({ seen: `${h.short} ${monthOf(h.month)}`, said: h.version }))
  fact('the table: the heads: name, month and flags added; said as the full release', oldHeads, dHeads.map((h) => ({ seen: h.seen, said: h.said })), { to: lined, reason: REASONS.tableA })
  // The flags, out of the heads: one line, each flag with the releases that turned it on, in the releases' order.
  /** @type {Map<string, string[]>} */
  const flags = new Map()
  for (const h of heads) for (const f of h.addedLabels ?? []) flags.set(f.replace(/^\+/, ''), [...(flags.get(f.replace(/^\+/, '')) ?? []), h.short])
  const said = (/** @type {string[]} */ xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0])
  fact('the table: the flags added, on one line', flags.size ? `Flags turned on: ${[...flags].map(([f, xs]) => `${f} in ${said(xs)}`).join(', ')}` : '', drawn?.flags ?? '')
  // The counts row (D137): each release's ▲ and ▼ over every row before Show, each step against its own previous
  // release, counted here from the old rows.
  const ranked = /** @type {any[]} */ (old.ranked ?? [])
  const counted = heads.map((h) => {
    const steps = ranked.flatMap((r) => (r.steps ?? []).filter((/** @type {any} */ x) => x.version === h.version))
    return steps.length ? `${steps.filter((x) => classOf(x.value) === 'up').length} ${steps.filter((x) => classOf(x.value) === 'down').length}` : ''
  })
  n.counts += counted.length
  fact("the table: each release's ▲ and ▼ counts, counted here from the old rows before Show", counted, drawn?.counts ?? [])
  coverage(fact, 'table', old, n)
}

/**
 * The arrows against the old page at the address without `view` and `sort` (plan §5's gate, task 10): the rows in the
 * old Total order, Total, and each tick's release and multiple over the first, from the old values.
 * @param {Record<string, any>} old @param {import('./releases-page.mjs').DrawnReleases} now @param {FactFn} fact
 */
export function compareArrows(old, now, fact) {
  const blob = now.blob ?? {}
  const drawnRows = now.panel?.result?.table?.rows ?? []
  const oldRows = /** @type {any[]} */ (old.rows ?? [])
  const blobRows = /** @type {any[]} */ (blob.rows ?? [])
  const arrowRows = /** @type {any[]} */ (blob.arrows?.rows ?? [])
  const higher = old.settings?.higher !== false
  const n = { rows: 0, ticks: 0 }
  fact('the arrows: the rows drawn after Show, in the old Total order (by key)', oldRows.map((r) => r.key), drawnRows.map((r) => r.key))
  const rows = oldRows.map((r, i) => {
    const v = (/** @type {string} */ x) => r.cells.find((/** @type {any} */ c) => c.version === x)?.v
    const first = r.measured[0]
    const ticks = r.measured.slice(1, -1).map((/** @type {string} */ x) => [x, r12(higher ? v(x) / v(first) : v(first) / v(x))])
    const b = blobRows[i]
    const a = arrowRows[i]
    const d = drawnRows[i]
    const tcls = classOf(r.total.value)
    return {
      said: [saidRow(r), d?.said ?? null],
      total: [[r12(r.total.value), r.total.first, r.total.last], b?.total ? [r12(b.total.k), b.total.first, b.total.last] : null],
      totalDrawn: [{ change: tcls, glyph: GLYPH[tcls], text: r.total.text, span: rangeOf(r.total.span) }, d?.total ? { change: d.total.change, glyph: d.total.glyph, text: d.total.text, span: d.total.span } : null],
      ticks: [ticks, a ? a.ticks.map((/** @type {any} */ x) => [x.version, r12(x.k)]) : null],
    }
  })
  /** @param {string} k */
  const pair = (k) => /** @type {[unknown[], unknown[]]} */ ([rows.map((r) => /** @type {any} */ (r)[k][0]), rows.map((r) => /** @type {any} */ (r)[k][1])])
  n.rows += rows.length
  fact('the arrows: each row header, said with its count', ...pair('said'))
  fact('the arrows: Total, unrounded, with its first and last release (12 significant digits)', ...pair('total'))
  fact('the arrows: Total as drawn: its class, glyph, text and span', ...pair('totalDrawn'))
  const ticks = pair('ticks')
  n.ticks += ticks[0].flat().length
  fact("the arrows: each tick's release and its multiple over the first release, from the old values (12 significant digits)", ...ticks)
  coverage(fact, 'arrows', old, n)
}

/**
 * The per-batch body against the old page (plan §6's gate, task 10): the tiles (id, title, order, line and figure),
 * the pick and its heading, the series newest first with each run by exact id, and every batch's readings and
 * multiple, unrounded and as the old fmt writes them.
 * @param {Record<string, any>} old @param {import('./releases-page.mjs').DrawnReleases} now @param {FactFn} fact
 */
export function comparePerBatch(old, now, fact) {
  const blob = now.blob ?? {}
  const o = old.perBatch ?? null
  const b = blob.perBatch ?? null
  const tiles = /** @type {any[]} */ (o?.tiles ?? [])
  const drawn = now.panel?.result?.tiles ?? []
  const n = { tiles: 0, series: 0, batches: 0 }
  n.tiles += tiles.length
  fact('the per-batch body: the tiles, in order: id and title', tiles.map((x) => [x.key, x.model]), drawn.map((x) => [x.id, x.title]))
  fact(
    "the per-batch body: each tile's line, and Total as its figure (D149 (9); the old tile drew no Total, common.js pickTiles)",
    tiles.map((x) => ({ line: x.line, figure: null })),
    drawn.map((x) => ({ line: x.line, figure: x.figure })),
    tiles.length ? { to: tiles.map((x) => ({ line: x.line, figure: x.totalText })), reason: REASONS.tile } : undefined,
  )
  fact('the per-batch body: the tile picked, drawn pressed, and charted', { pressed: o?.pick ?? null, charted: o?.pick ?? null }, { pressed: drawn.filter((x) => x.pressed).map((x) => x.id).join(' ') || null, charted: b?.pick ?? null })
  fact('the per-batch body: the picked heading, its model and line', o ? [o.heading.name, o.heading.sub] : null, b ? [b.heading.model, b.heading.comparison] : null)
  const series = /** @type {any[]} */ (o?.series ?? [])
  n.series += series.length
  fact(
    'the per-batch body: the series, each release with its run by exact id, newest first (D149 (10))',
    series.map((x) => [x.version, x.run]),
    (b?.series ?? []).map((/** @type {any} */ x) => [x.id, x.run]),
    series.length ? { to: [...series].reverse().map((x) => [x.version, x.run]), reason: REASONS.chart } : undefined,
  )
  const groups = /** @type {any[]} */ (o?.groups ?? [])
  const bGroups = /** @type {any[]} */ (b?.groups ?? [])
  const pairs = groups.map((g, i) => {
    const x = bGroups[i]
    return {
      values: [[g.conc, [...g.values].reverse().map(r12)], x ? [x.conc, x.values.map(r12)] : null],
      texts: [[g.conc, [...g.texts].reverse()], x ? [x.conc, x.texts] : null],
      multiple: [[g.conc, r12(g.ratio), g.multiple ?? null], x ? [x.conc, r12(x.ratio), x.multiple ?? null] : null],
    }
  })
  /** @param {'values' | 'texts' | 'multiple'} k */
  const pair = (k) => /** @type {[unknown[], unknown[]]} */ ([pairs.map((p) => p[k][0]), [...pairs.map((p) => p[k][1]), ...bGroups.slice(pairs.length).map((x) => [x.conc])]])
  const values = pair('values')
  n.batches += values[0].length
  fact("the per-batch body: each batch's readings, newest first, unrounded (12 significant digits)", ...values)
  fact("the per-batch body: each batch's readings as the old fmt writes them, newest first", ...pair('texts'))
  fact("the per-batch body: each batch's multiple, the newest over the oldest, unrounded and as written", ...pair('multiple'))
  coverage(fact, 'per-batch', old, n)
}

/**
 * A body's coverage fact (plan §4 step B, Codex #6): how many of each family this comparator compared on the link,
 * against the numbers worked out from the old capture alone. An empty selection expects none.
 * @param {FactFn} fact @param {'table' | 'arrows' | 'per-batch'} kind @param {Record<string, any>} old @param {Record<string, number>} compared
 */
function coverage(fact, kind, old, compared) {
  const rows = /** @type {any[]} */ (old.rows ?? [])
  const heads = rows.length ? /** @type {any[]} */ (old.heads ?? []) : []
  const cells = rows.flatMap((r) => r.cells ?? [])
  const pb = old.perBatch ?? null
  const expected =
    kind === 'table'
      ? { rows: rows.length, cells: cells.filter((c) => c.run).length, steps: cells.filter((c) => c.step).length, heads: heads.length, counts: heads.length }
      : kind === 'arrows'
        ? { rows: rows.length, ticks: rows.reduce((k, r) => k + Math.max(0, r.measured.length - 2), 0) }
        : { tiles: pb?.tiles.length ?? 0, series: pb?.series.length ?? 0, batches: pb?.groups.length ?? 0 }
  fact(FACT.coverage[kind], expected, compared)
}

// ---- one set, in this process ----------------------------------------------------------------------------------------
// ---- the fact record (feedback round 1 task 1; the round plan's Codex review, #3, as portal-orch called it) ------------
// A full run of a set (no filter) writes every fact compared on each link: its name, its outcome (same, accepted:<id> or
// DIFFERENT) and the digest of the old page's value and the new page's, then the link's count line (fact-record.mjs),
// one record per set. PARITY_RECORD_SAVE=1 saves it; every later full run diffs the latest with it line for line and
// fails on any difference. A task that changes a fact proves it through scripts/record-rename.mjs --prove.
/** @param {SetName} set */
export const releasesRecord = (set) => ({
  base: join(PORTAL, '.local', 'parity', `releases-facts.${set}.txt`),
  latest: runOut(PORTAL, join(PORTAL, '.local', 'parity', `releases-facts.${set}.latest.txt`)),
})

/** Where a set's pass leaves what its parent prints and checks. @param {SetName} set */
const tallyFile = (set) => runOut(PORTAL, join(PORTAL, '.local', 'parity', `releases-parity.${set}.json`))

/** The folder of a set's new site, checked to hold that set's data (and the six set's sentinel). @param {SetName} set */
export function newSite(set) {
  const folder = join(PORTAL, SETS[set].new)
  const index = join(folder, 'data', 'index.json')
  if (!existsSync(join(folder, 'index.html')) || !existsSync(index)) throw new Error(`no ${set} new site at ${folder}; run \`npm run ${set === 'six' ? 'site:six' : 'site'}\``)
  const runs = JSON.parse(readFileSync(index, 'utf8')).runs ?? []
  const found = setOfIndex(runs)
  if (found !== set) throw new Error(`${folder} holds the ${found} set's data, not the ${set} set's`)
  if (set === 'six' && !sentinelHolds(runs)) throw new Error(`${folder} lacks the six set's sentinel (s6-six at ×8 on six releases)`)
  return folder
}

/**
 * Compares one set's links. Prints as it goes; returns the number of unexpected differences, failed reader checks,
 * page errors and wrong counts.
 * @param {SetName} set @param {{ filter?: string }} o
 */
async function compareSet(set, o) {
  const all = readReleasesLinks().filter((l) => l.set === set)
  const links = all.filter((l) => !o.filter || `${l.name} ${l.old} ${l.new}`.includes(o.filter))
  let bad = 0
  console.log(`\nReleases, the ${set} set: ${links.length} of ${all.length} links from tests/links/releases.txt`)
  if (all.length !== RELEASES_LINK_COUNT[set]) {
    console.log(`DIFFERENT  the ${set} set holds its fixed count of links\n     old: ${RELEASES_LINK_COUNT[set]}\n     new: ${all.length}`)
    failedAssertion(`the ${set} set holds its fixed count of links`)
    bad++
  }
  if (!links.length) {
    // A filter that keeps none of this set's links: nothing served, nothing compared here (the parent fails when no
    // set compared a link).
    mkdirSync(dirname(tallyFile(set)), { recursive: true })
    writeFileSync(tallyFile(set), JSON.stringify({ set, filter: o.filter ?? null, links: 0, facts: 0, bad, seen: {} }, null, 1))
    console.log(`(the ${set} set: no link to compare)`)
    return bad
  }
  const oldBase = await serve(oldSite(set), PORT_OLD)
  const newBase = await serve(newSite(set), PORT_NEW)
  console.log(`old page ${oldBase} (${SETS[set].old})\nnew page ${newBase} (${SETS[set].new})`)
  const { createServer } = await import('vite')
  const vite = await createServer({ configFile: false, root: PORTAL, logLevel: 'warn', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] } })
  const browser = await launch()
  /** @type {string[]} */
  const errors = []
  let compared = 0
  let linksCompared = 0
  /** @type {Record<string, { facts: number, links: string[] }>} by id */
  const seen = {}
  /** @type {{ link: string, covered: string[], oldFails: boolean }[]} */
  const coverageSeen = []
  try {
    const { BOUNDS_COMPARED } = await vite.ssrLoadModule('/src/domain/releases/words.ts')
    const { SORT_FIXED } = await vite.ssrLoadModule('/src/domain/releases/page.ts')
    const h = { bounds: BOUNDS_COMPARED, sortFixed: SORT_FIXED }
    const reasons = DIFFERENCES.map((d) => d.reason)
    const idOf = new Map(DIFFERENCES.map((d) => [d.reason, d.id]))
    const index = JSON.parse(readFileSync(join(newSite(set), 'data', 'index.json'), 'utf8'))
    const record = new FactRecord({ ...releasesRecord(set), masks: index.generated ? [[index.generated, '<generated>']] : [] })
    const oldPage = await releasesOldPage(browser)
    const newPage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    oldPage.on('pageerror', (e) => errors.push(`old page: ${e.message}`))
    newPage.on('pageerror', (e) => errors.push(`new page: ${e.message}`))
    for (const link of links) {
      const old = await readReleasesOld(oldPage, oldBase, link.old)
      const failedChecks = (old.checks ?? []).filter((/** @type {any} */ c) => !c.ok)
      const now = await readReleasesNew(newPage, newBase, link.new)
      const result = compareReleasesPage(old, now, link, h)
      const { counted, found } = result
      record.facts(link.name, 'the page', result, (f) => {
        const id = f.accepted ? idOf.get(f.accepted) : undefined
        return id ? `accepted:${id}` : f.accepted ? 'DIFFERENT, accepted with a reason not on the list' : 'DIFFERENT'
      })
      compared += counted
      linksCompared++
      const offList = found.filter((f) => f.accepted && !reasons.includes(f.accepted))
      const unexpected = found.filter((f) => !f.accepted || offList.includes(f))
      console.log(`${unexpected.length || failedChecks.length || !counted ? 'DIFFERENT' : 'same     '}  ${link.name}  (${counted} facts${found.length > unexpected.length ? `, ${found.length - unexpected.length} accepted` : ''})`)
      // Releases task 10 (plan §4 step B): the link's own identity is the wrapper; each unexpected fact has its own,
      // so a plant is judged on the fact it names, not on any difference on the same link.
      for (const id of factIdentities(set, link.name, unexpected)) failedAssertion(id)
      const covered = result.facts.filter((f) => COVERAGE_FACTS.includes(f.fact)).map((f) => f.fact)
      coverageSeen.push({ link: link.name, covered, oldFails: link.oldFails })
      for (const f of found) {
        const id = f.accepted ? idOf.get(f.accepted) : undefined
        console.log(`   ${id ? `accepted [${id}]: ` : f.accepted ? 'DIFFERENT, accepted with a reason not on the list: ' : ''}${f.fact}\n     old: ${JSON.stringify(f.old)?.slice(0, 500)}\n     new: ${JSON.stringify(f.new)?.slice(0, 500)}`)
        if (id) {
          const e = (seen[id] ??= { facts: 0, links: [] })
          e.facts++
          if (!e.links.includes(link.name)) e.links.push(link.name)
        }
      }
      for (const c of failedChecks) {
        console.log(`   DIFFERENT  the old reader's check holds on the old page: ${c.fact}\n     worked: ${JSON.stringify(c.worked)?.slice(0, 300)}\n     page:   ${JSON.stringify(c.other)?.slice(0, 300)}`)
        failedAssertion(`the old reader's check holds on the old page: ${c.fact}`)
      }
      if (!counted) {
        console.log('   DIFFERENT  the link compares at least one fact')
        failedAssertion('the link compares at least one fact')
      }
      bad += unexpected.length + failedChecks.length + (counted ? 0 : 1)
    }
    await oldPage.close()
    await newPage.close()
    if (!o.filter) {
      const r = record.write(saveAsked(process.env))
      console.log(`\nReleases, the ${set} set's fact record: ${r.lines} lines -> ${releasesRecord(set).latest}`)
      if (r.saved) console.log(`  saved as the record later runs must equal: ${releasesRecord(set).base}`)
      else if (!r.base) {
        console.log(`DIFFERENT  the ${set} set's fact record is diffed with a saved one\n     old: ${releasesRecord(set).base}\n     new: none saved (PARITY_RECORD_SAVE=1 saves one)`)
        failedAssertion(`the ${set} set's fact record is diffed with a saved one`)
        bad++
      } else if (r.diff.length) {
        console.log(`DIFFERENT  the ${set} set's fact record equals the saved one line for line (${releasesRecord(set).base})\n   ${r.diff.length} lines differ:`)
        failedAssertion(`the ${set} set's fact record equals the saved one line for line (${releasesRecord(set).base})`)
        for (const d of r.diff.slice(0, process.env.PARITY_ALL ? r.diff.length : 20)) console.log(`   ${d}`)
        bad++
      } else console.log(`  equal line for line to the saved record (${releasesRecord(set).base})`)
    }
  } finally {
    await vite.close()
  }
  // The old page throws on an {old-fails} link, once each; anything else thrown fails.
  const expectedThrows = links.filter((l) => l.oldFails).length
  const thrown = errors.filter((e) => !/^old page: M\.f is not a function/.test(e))
  if (errors.length - thrown.length > expectedThrows) thrown.push(`${errors.length - thrown.length} "M.f is not a function" for ${expectedThrows} {old-fails} links`)
  if (thrown.length) console.log(`\nErrors thrown by the old or the new page:\n  ${thrown.join('\n  ')}`)
  bad += thrown.length
  if (!o.filter && linksCompared !== RELEASES_LINK_COUNT[set]) {
    console.log(`DIFFERENT  a run of every link compares every ${set} link\n     old: ${RELEASES_LINK_COUNT[set]}\n     new: ${linksCompared}`)
    failedAssertion(`a run of every link compares every ${set} link`)
    bad++
  }
  // Releases task 10 (plan §4 step B, Codex #6): on a run of every link, each link but an {old-fails} one carries
  // exactly one body's coverage fact, and the set meets each body as often as the old capture says.
  if (!o.filter) {
    const c = coverageCount(coverageSeen)
    const name = `Releases ${set}: every link carries exactly one body's coverage fact, the bodies as the old capture counts them`
    const want = { ...BODY_COUNT[set], twice: [], none: [] }
    if (JSON.stringify(c) !== JSON.stringify(want)) {
      console.log(`DIFFERENT  ${name}\n     old: ${JSON.stringify(want)}\n     new: ${JSON.stringify(c)}`)
      failedAssertion(name)
      bad++
    } else console.log(`same       ${name}: ${JSON.stringify(c)}`)
  }
  if (compared === 0) {
    console.log(`DIFFERENT  the ${set} set compares at least one fact`)
    failedAssertion(`the ${set} set compares at least one fact`)
    bad++
  }
  mkdirSync(dirname(tallyFile(set)), { recursive: true })
  writeFileSync(tallyFile(set), JSON.stringify({ set, filter: o.filter ?? null, links: linksCompared, facts: compared, bad, seen }, null, 1))
  console.log(`\nReleases, the ${set} set: ${compared} facts compared on ${linksCompared} links${bad ? `; ${bad} unexpected differences, failed checks or wrong counts` : ''}`)
  return bad
}

/**
 * The identities a link's unexpected differences fail under (Releases task 10; plan §4 step B): the link's own line,
 * the wrapper, then one per fact, `Releases <set>: <link>: <fact>`, each once. None when nothing is unexpected.
 * @param {string} set @param {string} link @param {readonly { fact: string }[]} unexpected @returns {string[]}
 */
export function factIdentities(set, link, unexpected) {
  if (!unexpected.length) return []
  return [`Releases ${set}: ${link}`, ...new Set(unexpected.map((f) => `Releases ${set}: ${link}: ${f.fact}`))]
}

/**
 * How many links carried each body's coverage fact, and the links with none or more than one ({old-fails} links
 * carry none and are not counted).
 * @param {readonly { link: string, covered: readonly string[], oldFails: boolean }[]} seen
 */
export function coverageCount(seen) {
  /** @type {Record<string, number>} */
  const by = { table: 0, arrows: 0, 'per-batch': 0 }
  const kinds = /** @type {[string, string][]} */ (Object.entries(FACT.coverage))
  /** @type {string[]} */
  const twice = []
  /** @type {string[]} */
  const none = []
  for (const s of seen) {
    if (s.oldFails) continue
    if (s.covered.length === 0) none.push(s.link)
    else if (s.covered.length > 1) twice.push(s.link)
    else {
      const k = kinds.find(([, f]) => f === s.covered[0])?.[0]
      if (k) by[k] = (by[k] ?? 0) + 1
    }
  }
  return { ...by, twice, none }
}

/**
 * What a set's pass in its own process tells the parent (tooling task 2b; the Codex review of tooling task 2, #27):
 * nothing when it exited 0; a real red when it exited 1 on its own, no signal, and left a tally of this set whose
 * `bad` count is the failures it found (its failed assertions printed their identities); anything else (a signal, a
 * crash, another exit code, no tally, or a tally with nothing bad in it) is the runner's failure, a diagnostic.
 * @param {SetName} set @param {{ status: number | null, signal: string | null }} child
 * @param {{ set?: unknown, bad?: unknown } | null} tally the set's tally as read after the pass, or null
 * @returns {{ name: string, line: string | null, diagnostic: boolean }}
 */
export function setPass(set, child, tally) {
  const name = `the ${set} set's pass passes`
  if (child.status === 0 && !child.signal) return { name, line: null, diagnostic: false }
  const line = `\nDIFFERENT  ${name}\n     old: exit 0\n     new: exit ${child.status}${child.signal ? ` (${child.signal})` : ''}`
  const completedRed = child.status === 1 && !child.signal && tally !== null && tally.set === set && typeof tally.bad === 'number' && tally.bad > 0
  return { name, line: completedRed ? `${line}, after comparing to its end: ${tally?.bad} failures named above` : line, diagnostic: !completedRed }
}

// ---- both sets, each in a process of its own --------------------------------------------------------------------------
/**
 * Runs both sets' passes, each in a child process with its own servers and browser, one after the other, the ports free
 * between them (Codex #5). Prints the accepted differences of both, entry by entry; on a run of every link, each entry
 * must have been seen, and each set must have compared its fixed count. Returns the number of problems.
 * @param {{ filter?: string }} [o]
 */
export function releasesParity(o = {}) {
  let bad = 0
  /** @type {{ set: SetName, links: number, facts: number, bad: number, seen: Record<string, { facts: number, links: string[] }> }[]} */
  const tallies = []
  for (const set of /** @type {SetName[]} */ (['main', 'six'])) {
    rmSync(tallyFile(set), { force: true })
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--set', set, ...(o.filter ? [o.filter] : [])], { stdio: 'inherit', cwd: PORTAL })
    /** @type {any} */
    let left = null
    try {
      left = existsSync(tallyFile(set)) ? JSON.parse(readFileSync(tallyFile(set), 'utf8')) : null
    } catch {
      left = null
    }
    const pass = setPass(set, { status: child.status, signal: child.signal }, left)
    if (pass.line) {
      // A crash, a signal or a missing tally is the runner's failure (a diagnostic); a pass that compared to its end
      // and counted its own failed assertions is a real red, already named by them (tooling 2b, Codex #27).
      if (pass.diagnostic) printDiagnostic(pass.name, '', pass.line)
      else console.log(pass.line)
      bad++
    }
    if (left) tallies.push(left)
    else {
      printDiagnostic(`the ${set} set's pass leaves its tally`, '', `DIFFERENT  the ${set} set's pass leaves its tally\n     new: none at ${tallyFile(set)}`)
      bad++
    }
  }
  console.log('\nReleases, accepted differences one by one (each with its reason, where it was decided, and the links it is seen on):')
  for (const d of DIFFERENCES) {
    const links = tallies.flatMap((t) => (t.seen[d.id]?.links ?? []).map((l) => `${t.set}: ${l}`))
    const facts = tallies.reduce((n, t) => n + (t.seen[d.id]?.facts ?? 0), 0)
    console.log(`  ${String(facts).padStart(5)} × ${d.id}: ${d.reason}\n          decided: ${d.decided}`)
    for (const l of links) console.log(`          link: ${l}`)
    if (!o.filter && facts === 0) {
      console.log(`DIFFERENT  an accepted difference is seen on some link\n     old: ${d.id}\n     new: on no link`)
      failedAssertion(`an accepted difference is seen on some link`)
      bad++
    }
  }
  const facts = tallies.reduce((n, t) => n + t.facts, 0)
  const links = tallies.reduce((n, t) => n + t.links, 0)
  // A filter that keeps no link of either set: the reader's selection is empty, so nothing was compared and nothing
  // could fail; that is the runner's word, not a failed coverage assertion (tooling 2b, Codex #19 of tooling 2).
  if (o.filter && tallies.length === 2 && links === 0) {
    printDiagnostic(`a filter that keeps at least one Releases link`, '', `DIFFERENT  Releases compares at least one fact\n     no link of either set matched "${o.filter}"`)
    bad++
  } else if (facts === 0) {
    console.log(`DIFFERENT  Releases compares at least one fact\n     ${o.filter ? `no link matched "${o.filter}"` : 'none compared'}`)
    failedAssertion(`Releases compares at least one fact`)
    bad++
  }
  console.log(`\nReleases: ${facts} facts compared on ${links} links (${tallies.map((t) => `${t.set} ${t.links} of ${RELEASES_LINK_COUNT[t.set]}`).join(', ')})`)
  console.log(bad ? `\nReleases FAIL: ${bad} problems, see above` : '\nReleases PASS: no unexpected difference')
  return { bad, facts, links }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const at = args.indexOf('--set')
  const set = at >= 0 ? args.splice(at, 2)[1] : undefined
  if (set === undefined) await exitWhenFlushed(releasesParity({ filter: args[0] }).bad ? 1 : 0)
  if (set !== 'main' && set !== 'six') {
    console.error(`--set is "main" or "six", not "${set}"`)
    process.exit(1)
  }
  await run(async () => ((await compareSet(set, { filter: args[0] })) ? 1 : 0))
}
