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
//   - the empty lines (D143), the "more" button and the Show it writes, and the body's one line until tasks 7 to 9.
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
  body: 'Plan task 6: until tasks 7 to 9 draw the table, the arrows and the tiles, the body is one line, the rows ranked before Show ("13 rows ranked.")',
  models: 'F17 (feedback round 1 task 8; the designer, 15 Dec): two questions, two controls: "Models" as chips (Featured, All) with a featured list, and "Show" (Top 10, Top 20, Top 50, All models) only while Models is All; the old page had one Show select whose "Featured models" sat among the counts. The values written are the old ones',
  step: 'F17 (feedback round 1 task 8): no step button under Featured, since "Show all 13 · 8 more" led from the hand-picked list to another list; where Featured hides every ranked row, the line keeps one button, "Show all models", writing show=all (Codex #14). Under Top N the step is as before',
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
  { id: 'T6 body line', reason: REASONS.body, decided: 'plan task 6 ("the body, for now, a count of rows")' },
  { id: 'F11 always open', reason: REASONS.open, decided: 'F11; the designer\'s answer to question 3, 15 Dec; feedback round 1 task 3 (the closed line\'s "kW" was D149 (11)\'s)' },
  { id: 'F17 Models and Show', reason: REASONS.models, decided: 'F17; question 5 (Show not drawn under Featured), taken by portal-orch; feedback round 1 task 8' },
  { id: 'F17 no step under Featured', reason: REASONS.step, decided: 'F17; plan review Codex #14 (the empty line keeps "Show all models"); feedback round 1 task 8' },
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
    const added = (/** @type {string[] | undefined} */ lines) => (lines ?? []).slice(1).map(norm)
    const captionAdded = added(blob.words?.caption)
    fact("the caption's lines after the first (D144)", [], (panel?.caption ?? []).slice(1), captionAdded.length ? { to: captionAdded, reason: REASONS.sentences } : undefined)
    // The old sentences, word for word: the metric's, the table's or per-batch's, the "≥" one; the portal's bounds
    // sentence after it on an SLO metric; in the arrows view the table's give way to the arrows' (D144).
    const slo = !!settings.uses?.slo
    const bounds = slo ? ` ${h.bounds}` : ''
    const p = words.parts ?? {}
    const first = arrows ? `${p.metricHow} Total = first measured → latest.${p.bound}${bounds}` : `${words.how}${bounds}`
    fact('the method\'s first line: the old sentences', words.how, panel?.method[0] ?? null, first !== words.how ? { to: first, reason: REASONS.sentences } : undefined)
    const methodAdded = added(blob.words?.method)
    fact("the method's lines after the first (D144)", [], (panel?.method ?? []).slice(1), methodAdded.length ? { to: methodAdded, reason: REASONS.sentences } : undefined)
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
  const ranked = oldEmpty === null ? `${old.total} ${old.total === 1 ? 'row' : 'rows'} ranked.` : null
  fact('the body line until tasks 7 to 9: the rows ranked, before Show', null, panel?.body ?? null, ranked ? { to: ranked, reason: REASONS.body } : undefined)
  return t.done()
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
      if (unexpected.length) failedAssertion(`Releases ${set}: ${link.name}`)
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
