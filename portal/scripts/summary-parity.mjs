/// <reference lib="dom" />
// RNGD vs GPU in the new app against the old page (slice 5): the part of `npm run parity -- --only summary`. Both sites
// are served by parity.mjs (old 5183, new 5184) from the same data folder.
//
// Each later task of the slice adds its comparison to COMPARISONS (task 4: the settings resolved, the runs loaded and
// each model's two run IDs; task 5: every fact of plan section 3 worked out by the domain modules; tasks 6 to 8: the
// page itself), reading the old page with scripts/summary-old.mjs. Task 1 (the plan's Codex review, #12 and #14, as
// portal-orch called them) set up the suite: a suite that compares no fact fails, so `--only summary` cannot pass by
// comparing nothing, and neither can a run whose filter leaves no link.
//
// The old page is read live for every link, once per address (a comparison that needs another address, such as the
// second oracle of D100 (5), reads that too). The domain modules are loaded through Vite with no server and no port, as
// scripts/explorer-best.mjs does, and given the new site's index, featured list and run files.
//
// Task 9 joins the suite to the full `npm run parity` (parity.mjs runs it with Run details and Explorer), with a fixed
// link count (SUMMARY_LINK_COUNT: a link dropped or skipped fails), and makes ACCEPTED below the one list of accepted
// differences: every difference a comparison accepts must carry a reason on that list, or it fails; each is printed
// under its link with its id as it is found, and again at the end, entry by entry, with its reason, where it was decided
// and every link it was seen on. On a run of every link, each entry the list says a link shows must be seen at least
// once; the entries no link can show say which test holds them. NOT_COMPARED lists what is by design not a fact.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { FactRecord, recordingModule, saveAsked, withBands } from './fact-record.mjs'
import { failedAssertion, PORTAL, printDiagnostic, SITE_NEW } from './harness.mjs'
import { runOut } from './run-out.mjs'
import { CASES, facts5, FEATURED_DIR, readSummaryLinks, readSummaryOld, SUMMARY_LINK_COUNT, summaryOldPage } from './summary-old.mjs'
import { drawnShow, expectedFeaturedLine, expectedShowDrawn, expectedStep, showValues } from './show-facts.mjs'
import { readSummaryNew } from './summary-page.mjs'

/** @typedef {import('./summary-old.mjs').SummaryLink} SummaryLink */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: string }} Found */
/**
 * What a comparison is given beside the link: the old page's facts for an address (read once), the new site's data, and
 * the portal's modules.
 * @typedef {{
 *   oldFacts: (address: string, featured: string | null) => Promise<Record<string, any>>,
 *   readOld: (address: string, featured: string | null) => Promise<Record<string, any>>,
 *   newFacts: (address: string, featured: string | null) => Promise<import('./summary-page.mjs').DrawnSummary>,
 *   load: (path: string) => Promise<Record<string, any>>,
 *   index: any, featured: (link: SummaryLink) => any, file: (id: string) => any, settingsOf: (address: string) => Record<string, string>,
 *   hardware: string[], runOf: (id: string) => any,
 * }} Context
 */
/**
 * One comparison of the suite: for a link, the facts it compared and the differences it found. A difference with
 * `accepted` (its reason) is printed and does not fail the run, if the reason is on the list (acceptedList, task 9). On a
 * run of every link each entry of that list a link can show must be seen at least once, so a change the page is meant to
 * make cannot quietly go back to the old page's way (which would compare equal) and still pass (task 5's rule).
 * @typedef {{ name: string, compare: (o: { browser: import('playwright-core').Browser, oldBase: string, newBase: string, link: SummaryLink, ctx: Context }) => Promise<Tallied> }} Comparison
 */
/**
 * What a comparison gives (feedback round 1 task 3): the facts counted, the differences found, and every fact compared
 * in order, for the record (fact-record.mjs's TallyFact). A fact with a difference carries it as `found`, the same object
 * as in `found`, with the difference's own two values.
 * @typedef {{ counted: number, found: Found[], facts: import('./fact-record.mjs').TallyFact[] }} Tallied
 */

/**
 * A comparison's tally: `fact` compares one fact, equal to the old value or, where a listed change applies, to the old
 * value after it (accepted); `differ` records one whose difference the caller worked out (none: the same); `add` takes
 * in another comparison's tally; `done` gives the three. The same rule as rank-facts.testing.ts's rankTally.
 */
export function pageTally() {
  /** @type {Found[]} */
  const found = []
  /** @type {import('./fact-record.mjs').TallyFact[]} */
  const facts = []
  let counted = 0
  const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) => JSON.stringify(a) === JSON.stringify(b)
  /** @param {string} name @param {unknown} was @param {unknown} is @param {Found | undefined} d */
  const differ = (name, was, is, d) => {
    counted++
    if (d) found.push(d)
    facts.push(d ? { fact: name, old: d.old, new: d.new, found: d, counted: true } : { fact: name, old: was, new: is, counted: true })
  }
  // `required` (feedback round 1 task 8): where the listed difference applies, the page must show it, so the old page's
  // way fails too, as Releases' comparator does (the round plan, section 3). From task 12 it is the default, so every
  // listed difference is required, the older ones (D100, B2, F11, one batch) too; `false` would let the old way pass
  // silently, and no call passes it.
  /** @type {(fact: string, was: unknown, is: unknown, changed?: { to: unknown, reason: string }, required?: boolean) => void} */
  const fact = (name, was, is, changed, required = true) =>
    differ(
      name,
      was,
      is,
      required && changed && !same(changed.to, is)
        ? { fact: name, old: changed.to, new: is }
        : same(was, is) ? undefined : changed && same(changed.to, is) ? { fact: name, old: was, new: is, accepted: changed.reason } : { fact: name, old: changed ? changed.to : was, new: is },
    )
  /** @param {Tallied} r */
  const add = (r) => {
    counted += r.counted
    found.push(...r.found)
    facts.push(...r.facts)
  }
  return { fact, differ, add, done: () => /** @type {Tallied} */ ({ counted, found, facts }) }
}

/**
 * A tally with each difference passed through `f`, in `found` and in `facts` alike, and each fact's name through `name`
 * (the pooling oracle's acceptances and names below).
 * @param {Tallied} t @param {(d: Found) => Found} f @param {(name: string) => string} [name]
 * @returns {Tallied}
 */
function mapTally(t, f, name = (n) => n) {
  /** @type {Map<Found, Found>} */
  const to = new Map(t.found.map((d) => [d, f(d)]))
  return {
    counted: t.counted,
    found: t.found.map((d) => /** @type {Found} */ (to.get(d))),
    facts: t.facts.map((x) => {
      const d = x.found && to.get(x.found)
      return d ? { ...x, fact: name(x.fact), old: d.old, new: d.new, found: d } : { ...x, fact: name(x.fact) }
    }),
  }
}

/** Two tallies one after the other. @param {Tallied} a @param {Tallied} b @returns {Tallied} */
const joinTally = (a, b) => ({ counted: a.counted + b.counted, found: [...a.found, ...b.found], facts: [...a.facts, ...b.facts] })

// D100 (5): why the new page's Devices differ from the old page's on these addresses.
const POOLING_BEST = 'D100 (5): dev=best on Embedding or Rerank applies Same as RNGD, the option the control shows; the old page scored by the shown metric (D90)'
// D100 (1): the shared hardware names, applied to the old page's text before every comparison (renamedOld). Task 9
// prints each name so renamed, once per link it is renamed on.
const REASON_NAMES = 'D100 (1), D87: hardware is written by the portal\'s shared names ("RTX PRO 6000", "H100 80GB HBM3"); the old page wrote the data\'s spelling ("RTX-PRO-6000"); the old text is renamed before it is compared'
// D100 (2): the multiple's colour (task 7 compared it as a role, silently; task 9 lists it).
const REASON_TONE = 'D100 (2), D95: the multiple, in a column of its own, is in the text colour from 1× and muted below 1× (a dash in the text colour); the old page wrote it in the accent red from 1× and plain below (designer, 14 Dec: no red)'
// Layout B2 (the plan's "Layout change from the designer", 14 Dec; B2 plan question 9).
const REASON_B2 = 'Layout B2, option A (decisions 14 Dec; slice 5 plan, "Layout change from the designer"): the column holds what is compared, so the old View group is not a column card; its Metric and Show sit on the result panel\'s bar'
// One batch (task 8, kit candidate K54; task 9 adds the links).
const REASON_ONE = 'One batch (task 8; kit 0.1.0, candidate K54): the kit names the two bars by series under them and draws no legend; the batch and its multiple are said in the per-batch line under the chart'

/** The old address with dev=match: the second oracle for an address asking Best per side on a pooling task (Codex #9). @param {string} address */
function atMatch(address) {
  const at = address.indexOf('?')
  const q = new URLSearchParams(at < 0 ? '' : address.slice(at + 1))
  q.set('dev', 'match')
  return `${at < 0 ? address : address.slice(0, at)}?${q}`
}

/**
 * A page as read, less the server power fold's open state and closed line (feedback round 1 task 3, F11): the reader's
 * `power` keeps its title and fields (from task 3 the reader also reads whether every field is drawn and each unit,
 * which the page comparison compares as facts of their own); the blob's `controls.power` keeps its title and each field's family, name, figure
 * and placeholder flag. Every other key keeps its place, so a page read with no fold to take away gives the same JSON.
 * @param {any} d
 */
export function lessFold(d) {
  const blobPower = d.blob?.controls?.power
  return {
    ...d,
    power: d.power && { title: d.power.title, fields: d.power.fields },
    blob: blobPower
      ? {
          ...d.blob,
          controls: {
            ...d.blob.controls,
            power: { title: blobPower.title, fields: blobPower.fields.map((/** @type {any} */ f) => ({ family: f.family, name: f.name, kw: f.kw, placeholder: f.placeholder })) },
          },
        }
      : d.blob,
  }
}

/**
 * A page as read, less what feedback round 1 task 8 changes (F17, F18): Models and Show on the bar (read and in the
 * blob), the step button (read and in the blob), and the Featured line (the panel's description, and the blob's
 * `featured`). Every other key keeps its place, so this line holds the rest of the page to its digest while those
 * change. Applied over lessFold.
 * @param {any} d
 */
export function lessShow(d) {
  /** @param {any} o @param {readonly string[]} keys */
  const without = (o, keys) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k))) : o)
  const blob = d.blob && without(d.blob, ['more', 'featured'])
  if (blob?.controls) blob.controls = without(blob.controls, ['show', 'models'])
  return {
    ...without(d, ['more']),
    blob,
    bar: (d.bar ?? []).filter((/** @type {any} */ c) => c.label !== 'Show' && c.label !== 'Models'),
    panel: without(d.panel, ['description']),
  }
}

/**
 * A page as read, less the ranked rows' notes (feedback round 1 task 11c, F28: drawn without their leading dot). Every
 * other key keeps its place, the rows' model names included, so a page with no ranked rows gives the same JSON.
 * @param {any} d
 */
export function lessNotes(d) {
  return d.ranked ? { ...d, ranked: { ...d.ranked, rows: d.ranked.rows.map((/** @type {any} */ r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'notes'))) } } : d
}

/**
 * What rank.ts worked out (newRankFacts), less the step button (feedback round 1 task 8, F17): the line that holds the
 * rest while the step under Featured changes.
 * @param {any} r
 */
export function lessStep(r) {
  return Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'more'))
}

/** @type {Comparison[]} */
export const COMPARISONS = [
  {
    // Task 4: the settings the page settles on, the runs it loads, each model's count per side, every run evaluated at
    // its count with its value, and each model's two runs (state.ts, pick.ts), against the old page (summary.js:5-89).
    name: 'which runs are compared (task 4)',
    async compare({ link, ctx }) {
      const { oldPickFacts, newPickFacts, comparePickFacts, asksPoolingBest, poolingBestAccepted } = await ctx.load('/src/domain/summary/pick-facts.testing.ts')
      const settings = ctx.settingsOf(link.new)
      const now = newPickFacts(ctx.index, ctx.featured(link), settings, ctx.file)
      const old = oldPickFacts(await ctx.oldFacts(link.old, link.featured))
      const first = comparePickFacts(old, now, ctx.hardware)
      if (!asksPoolingBest(settings, now)) return first
      // D90, D100 (5), Codex #9: the new page must equal the old page at dev=match, and may differ from the old page at
      // the address itself only where the old page applied Best per side there.
      const oracle = oldPickFacts(await ctx.oldFacts(atMatch(link.old), link.featured))
      const second = comparePickFacts(oracle, now, ctx.hardware)
      const accepted = old.settings.dev === 'best' && poolingBestAccepted(old, now)
      return joinTally(
        mapTally(first, (f) => (accepted ? { ...f, accepted: POOLING_BEST } : f)),
        mapTally(second, (f) => ({ ...f, fact: `${f.fact}, against the old page at dev=match` }), (n) => `${n}, against the old page at dev=match`),
      )
    },
  },
  {
    // Task 5: the ranking, the bars and the words worked out by rank.ts, batches.ts and words.ts against the old page:
    // the order, each side's value and bound, the ratios, Show and "more", the bar scale and lengths, each row's notes,
    // values, multiple with its mark and colour, the tiles, the pick and the picked heading, the per-batch groups with
    // their labels, the series, legend and axis titles, the title, caption, method and key, and the empty lines (plan
    // section 3; the slice's gate). Numbers within 1e-9, text after D87's renaming; D100's differences are accepted
    // with their reason, each fact once per link.
    name: 'ranking, bars and words (task 5)',
    async compare({ link, ctx }) {
      const { oldRankFacts, newRankFacts, compareRankFacts, asksPoolingBest, poolingBestApplied } = await ctx.load('/src/domain/summary/rank-facts.testing.ts')
      const settings = ctx.settingsOf(link.new)
      const now = newRankFacts(ctx.index, ctx.featured(link), settings, ctx.file)
      const old = oldRankFacts(await ctx.oldFacts(link.old, link.featured))
      const first = compareRankFacts(old, now, ctx.hardware, ctx.runOf)
      // D90, D100 (5), Codex #9: Best per side asked on Embedding or Rerank. The new page must equal the old page at
      // dev=match, and may differ from the old page at the address itself only where the old page applied Best per side
      // while its control read "Same as RNGD".
      if (!asksPoolingBest(settings, now)) return first
      const oracle = oldRankFacts(await ctx.oldFacts(atMatch(link.old), link.featured))
      const second = compareRankFacts(oracle, now, ctx.hardware, ctx.runOf)
      const accepted = poolingBestApplied(old) && now.context.dev === 'match'
      return joinTally(
        mapTally(first, (f) => (accepted && !f.accepted ? { ...f, accepted: POOLING_BEST } : f)),
        mapTally(second, (f) => ({ ...f, fact: `${f.fact}, against the old page at dev=match` }), (n) => `${n}, against the old page at dev=match`),
      )
    },
  },
  {
    // Task 6: the page itself, as drawn on the new site, against the old page as drawn: the column's cards; every control
    // with its label, the value it shows, its value and its options (the option lists from the page's blob, which
    // summary-checks.mjs holds to the lists the kit draws); SLO, Rack power and server power shown exactly where the old
    // page showed them, with their figures (feedback round 1 task 3: the card always open, the old closed line's figures
    // in its fields with "kW"); the panel's title, caption and method as
    // drawn (comparePanelWords, the same rules as task 5's); the empty lines; the ranked total; and the blob's rows (D105)
    // against the old rows: model, both runs, the ratio and both bar lengths. Task 7 adds Show on the bar, the "more"
    // button, the nothing-ranked line with it, and the ranked bars as drawn (compareRankedBars). Task 8 adds the tiles and
    // the per-batch chart as drawn and as the keyboard reads it (compareBatchBars).
    name: 'the page: controls, words, states, the ranked bars, the tiles and the per-batch chart (tasks 6 to 8)',
    async compare({ link, ctx }) {
      const { oldRankFacts, comparePanelWords, emptyLine, seriesName, REASONS } = await ctx.load('/src/domain/summary/rank-facts.testing.ts')
      const { renamedOld } = await ctx.load('/src/domain/summary/pick-facts.testing.ts')
      const { labelsInFull } = await ctx.load('/src/domain/batch-chart.ts')
      const { formatNumber } = await ctx.load('/src/domain/format.ts')
      const old = await ctx.oldFacts(link.old, link.featured)
      const drawn = await ctx.newFacts(link.new, link.featured)
      const settings = ctx.settingsOf(link.new)
      const poolingTask = ['embedding', 'rerank'].includes(drawn.blob.controls?.task?.value)
      // D90, D100 (5), Codex #9: Best per side asked on Embedding or Rerank. The controls read the same on both pages
      // ("Same as RNGD"); what was compared is held to the old page at dev=match.
      const oldAt = settings.dev === 'best' && poolingTask ? await ctx.oldFacts(atMatch(link.old), link.featured) : old
      return comparePage(old, oldAt, drawn, {
        hardware: ctx.hardware,
        oldRankFacts,
        comparePanelWords,
        rn: (/** @type {string} */ t) => renamedOld(t, ctx.hardware),
        name: (/** @type {string} */ id) => seriesName(ctx.runOf(id)),
        fmt: formatNumber,
        labelsInFull,
        reasons: REASONS,
        emptyLine,
      })
    },
  },
]

// The page's own listed differences (D100 (1), D99): each is seen on some link of a full run.
export const PAGE_REASONS = {
  labels: 'D100 (1): the shared field labels (D87): "Shape · ISL / OSL", "SLO · tok/s per user"; the server power card titled "Server power" (portal-orch, task 8; each figure says kW)',
  open: 'F11 (feedback round 1 task 3; designer, 15 Dec, question 3): nothing folds; the Server power card is always open, each figure in its field followed by "kW", where the old page closed its fold to one line unless a figure differed',
  models: 'F17 (feedback round 1 task 8; the designer, 15 Dec): two questions, two controls: "Models" as chips (Featured, All) with a featured list, and "Show" (Top 10, Top 20, Top 50, All models) only while Models is All; the old page had one Show select whose "Featured models" sat among the counts. The values written are the old ones',
  featured: 'F18 (feedback round 1 task 8; question 4): while Models is Featured the panel\'s description counts what Featured holds, "5 featured models of 32 ranked."; the old page said nothing of it. The fuller line waits for Jongwook',
}
// Feedback round 1 task 8: the facts F17 and F18 add, and the two step facts they rename (the record's map lists each).
export const SHOW_FACTS = {
  drawn: 'show: drawn as Models (Featured, All) and Show (Top 10, 20, 50, All models; only while Models is All): labels, the choice shown, the options (F17)',
  values: 'show: the values Models and Show write together, in the old select\'s order (F17)',
  words: 'the step button\'s words: "more" under Top N as before; none under Featured, or "Show all models" where it hides every ranked model (F17)',
  writes: 'the Show the step button writes (F17)',
  line: 'the Featured line: the panel\'s description while Models is Featured, the featured shown of every one ranked (F18)',
}
// The old closed line's figures each with "kW", as the fields now show them: "RNGD 3 · RTX PRO 6000 6.5" → "RNGD 3 kW ·
// RTX PRO 6000 6.5 kW".
const withUnits = (/** @type {string} */ line) => line.split(' · ').map((item) => `${item} kW`).join(' · ')
// D87: the old labels and the shared ones.
const SHARED_LABEL = /** @type {Record<string, string>} */ ({
  'ISL / OSL': 'Shape · ISL / OSL',
  'ISL · request': 'Shape · ISL · request',
  'SLO · tok/s/user': 'SLO · tok/s per user',
  '8-card server power · kW': 'Server power',
})

/**
 * The page against the old page for one link. `old` is the old page at the link's address (its controls); `oldAt` the
 * old page the comparison is held to (the dev=match pair for Best per side on a pooling task, else `old`).
 * @param {Record<string, any>} old @param {Record<string, any>} oldAt @param {import('./summary-page.mjs').DrawnSummary} drawn
 * @param {PageHelpers} h
 * @returns {Tallied}
 */
export function comparePage(old, oldAt, drawn, h) {
  const { fact, add, done } = pageTally()
  const label = (/** @type {string} */ l) => (Object.hasOwn(SHARED_LABEL, l) ? { to: SHARED_LABEL[l], reason: PAGE_REASONS.labels } : undefined)
  const groups = /** @type {any[]} */ (old.shown?.groups ?? [])
  // The column holds what is compared; the old View group's Metric and Show are on the panel's bar (option A, layout B2).
  const titles = groups.map((g) => g.title)
  fact("the column's cards", titles, drawn.cards, { to: titles.filter((t) => t !== 'View'), reason: REASON_B2 })
  const oldControls = groups.flatMap((g) => g.controls)
  const blob = drawn.blob.controls ?? {}
  /** @param {string} key */
  const drawnOf = (key) =>
    key === 'task' ? drawn.controls.find((c) => c.kind === 'chips')
      : key === 'scen' ? drawn.controls.find((c) => c.label.startsWith('Shape'))
      : key === 'metric' ? drawn.bar.find((c) => c.label === 'Metric')
      : key === 'show' ? drawn.bar.find((c) => c.label === 'Show')
      : key === 'slo' ? drawn.controls.find((c) => c.label.startsWith('SLO'))
      : key === 'rack' ? drawn.controls.find((c) => c.label.startsWith('Rack power'))
      : drawn.controls.find((c) => c.key === key)
  /** @param {string} key */
  const blobOf = (key) => (key === 'task' ? blob.task : key === 'scen' ? blob.shape : key === 'metric' ? blob.metric : key === 'show' ? blob.show : (blob.compare ?? []).find((/** @type {any} */ c) => c.key === key))
  // Which controls each page shows, in order (server power is its own card; Metric and Show are on the panel's bar).
  const keysOf = (/** @type {any[]} */ cs) => cs.map((c) => (c.kind === 'server power' ? 'server power' : c.key))
  const shownKeys = [
    ...drawn.controls.map((c) => (c.kind === 'chips' ? 'task' : c.key ?? (c.label.startsWith('Shape') ? 'scen' : c.label.startsWith('SLO') ? 'slo' : c.label.startsWith('Rack') ? 'rack' : c.label))),
    ...(drawn.power ? ['server power'] : []),
    // Models and Show stand together for the old Show (F17): one key however many of the two are drawn.
    ...drawn.bar.map((c) => (c.label === 'Metric' ? 'metric' : c.label === 'Show' || c.label === 'Models' ? 'show' : c.label)).filter((k, i, all) => k !== 'show' || all.indexOf('show') === i),
  ]
  const order = ['rngd', 'gpu', 'dev', 'task', 'scen', 'slo', 'rack', 'server power', 'metric', 'show']
  fact('the controls shown, SLO, Rack power and server power only for their metrics (summary.js:43-51)', keysOf(oldControls).sort((a, b) => order.indexOf(a) - order.indexOf(b)), shownKeys)
  for (const c of oldControls) {
    if (c.kind === 'select' && c.key === 'show') {
      // F17: the old Show select is drawn as Models and Show. Its value, as the controls hold it, is as before; the values
      // the two write together are the old select's; how they are drawn is the listed difference.
      const options = c.options.map((/** @type {any} */ o) => ({ value: o.value, label: h.rn(o.label) }))
      const shown = options.find((/** @type {any} */ o) => o.value === c.value)?.label ?? ''
      fact(SHOW_FACTS.drawn, { label: c.label, shown, options: options.map((/** @type {any} */ o) => [o.value, o.label]) }, drawnShow(drawn.bar, blob), { to: expectedShowDrawn({ label: c.label, value: c.value, shown, options }), reason: PAGE_REASONS.models }, true)
      fact(`${c.key}: the value`, c.value, blobOf(c.key)?.value)
      fact(SHOW_FACTS.values, options.map((/** @type {any} */ o) => o.value), showValues(blob))
    } else if (c.kind === 'select') {
      const d = drawnOf(c.key)
      const b = blobOf(c.key)
      const shownLabel = c.options.find((/** @type {any} */ o) => o.value === c.value)?.label ?? ''
      fact(`${c.key}: the label`, c.label, d?.label, label(c.label))
      fact(`${c.key}: the value shown`, h.rn(shownLabel) || 'None', d?.shown)
      fact(`${c.key}: the value`, c.value, b?.value)
      fact(`${c.key}: the options, values and words`, c.options.map((/** @type {any} */ o) => [o.value, h.rn(o.label)]), b?.options.map((/** @type {any} */ o) => [o.value, o.label]))
      if (c.key === 'task') fact('task: the chips drawn', c.options.map((/** @type {any} */ o) => o.label), d?.options)
    } else if (c.kind === 'number') {
      const d = drawnOf(c.key)
      fact(`${c.key}: the label`, c.label, d?.label, label(c.label))
      fact(`${c.key}: the figure`, c.value, d?.shown)
    } else if (c.kind === 'server power') {
      const p = drawn.power
      fact('server power: the title', c.title, p?.title, label(c.title))
      // Feedback round 1 task 3 (F11): nothing folds. The old page's fold opened by itself only when a figure differed
      // (common.js:156); the card is always open, every field drawn. Where the old fold was closed, its one line's
      // figures are each in a field, followed by "kW" (the line's figures as Explorer's line wrote them, withUnits).
      fact('server power: open, every field drawn (F11: always; the old page opened it by itself when a figure differed, common.js:156)', c.open, p?.open ?? null, { to: true, reason: PAGE_REASONS.open })
      if (!c.open)
        fact(
          'server power: the old closed line\'s figures, each in its field followed by "kW" (F11)',
          withUnits(c.line.replace(/ ✎ Edit$/, '')),
          p ? p.fields.map((f, i) => `${f.label} ${f.value} ${p.units[i] ?? ''}`.trim()).join(' · ') : null,
        )
      fact('server power: each field\'s name and figure', c.fields.map((/** @type {any} */ f) => [f.label, f.value]), p?.fields.map((f) => [f.label, f.value]))
    }
  }

  // What was compared: held to `oldAt`.
  const o = h.oldRankFacts(oldAt)
  const empty = drawn.mainEmpty ?? drawn.panel?.empty ?? null
  const line_ = h.emptyLine(o, empty)
  fact('the empty line ("No RNGD results for this task." or "No RNGD points for this task and ISL/OSL.", in the panel)', oldAt.empty ?? null, empty, line_ === undefined ? undefined : { to: line_, reason: h.reasons.empty })
  // With no RNGD platform at the shape the old page drew no panel, so no words; the new panel keeps its bar and title
  // (Metric stays where a reader can reach it), and only its line is compared.
  const words = drawn.panel && drawn.blob.state !== 'no-results' ? { title: drawn.panel.title, caption: drawn.panel.caption ?? '', method: drawn.panel.method } : null
  const w = h.comparePanelWords(o, words, h.hardware, false)
  add(w)
  // Task 7: the "more" button, under the ranked bars, the body line or the nothing-ranked line (D94, D101; Codex #17).
  // Feedback round 1 task 8 (F17): under Featured no step, but "Show all models" where Featured hid every ranked model.
  const oldMore = oldAt.shown?.panel?.more ?? null
  const featured = oldControls.some((/** @type {any} */ c) => c.key === 'show' && c.value === 'featured')
  const step = featured && oldMore ? { to: expectedStep(oldMore, true, o.rows.length), reason: h.reasons.step } : undefined
  fact(SHOW_FACTS.words, oldMore?.text ?? null, drawn.more, step && { to: step.to?.text ?? null, reason: step.reason }, true)
  fact(SHOW_FACTS.writes, oldMore?.value ?? null, drawn.blob.more?.value ?? null, step && { to: step.to?.value ?? null, reason: step.reason }, true)
  // F18: the Featured line, while Models is Featured and something is ranked.
  const line = expectedFeaturedLine(featured, o.rows.length, oldAt.total ?? null, 'model')
  fact(SHOW_FACTS.line, null, drawn.panel?.description ?? null, line === null ? undefined : { to: line, reason: PAGE_REASONS.featured }, true)
  if (oldAt.empty) {
    // Task 10, Codex code review 8: beside the empty line nothing else is drawn or held, so an earlier result left on
    // screen is caught (both empty states; "more" is compared above).
    fact('beside the empty line: no ranked bars, no tiles, no chart', { ranked: false, tiles: 0, chart: false }, {
      ranked: !!drawn.ranked,
      tiles: drawn.perBatch?.tiles.length ?? 0,
      chart: !!drawn.perBatch && (drawn.perBatch.readings.length > 0 || drawn.perBatch.barsDrawn > 0),
    })
    fact("beside the empty line: the blob holds no rows and no per-batch body", { rows: 0, perBatch: null }, { rows: (drawn.blob.rows ?? []).length, perBatch: drawn.blob.perBatch ?? null })
    return done()
  }
  fact('the ranked total', oldAt.total, drawn.blob.total)
  if (o.context.point) {
    const r = compareBatchBars(oldAt, o, drawn, h)
    add(r)
  } else if (o.rows.length) {
    const r = compareRankedBars(oldAt, o, drawn, h)
    add(r)
  } else fact('no ranked bars where nothing is shown', null, drawn.ranked)
  // The blob's rows (D105): the rows Show keeps, each with both runs, the ratio and the bars.
  const byModel = new Map(o.ranked.map((/** @type {any} */ x) => [x.model, x]))
  // Task 10, Codex code review 10: every D105 field of each side (run, count, unrounded value, bound flag), the ratio
  // and both bars, numbers within 1e-9 (relative) rather than rounded to 9 digits.
  const sideOf = (/** @type {any} */ x) => (x ? [x.run, x.n, x.v, x.ge] : null)
  const wasRows = o.rows.map((/** @type {any} */ r) => [r.model, sideOf(byModel.get(r.model)?.rngd), sideOf(byModel.get(r.model)?.gpu), byModel.get(r.model)?.ratio ?? null, r.bars])
  const isRows = (drawn.blob.rows ?? []).map((/** @type {any} */ r) => [r.model, sideOf(r.rngd), sideOf(r.gpu), r.ratio, [r.bars.rngd, r.bars.gpu]])
  fact("the blob's rows: model, each side's run, count, value and bound flag, the ratio and both bars (D105; within 1e-9)", wasRows, near(wasRows, isRows) ? wasRows : isRows)
  return done()
}
/**
 * Task 7: the ranked bars as drawn against the old page's (summary.js:100-128) for a link whose metric is one of the
 * three at SLO: the rows in order with their names, notes, multiple (with its mark, as said in words, and its colour
 * role), both values (as seen, and as said with their side, count and bound), and both bars' lengths as laid out,
 * against the old widths as written and against the blob; the table's name and the key (D95, D100 (2), (3), (9), (10);
 * Codex #22).
 * @param {Record<string, any>} oldAt @param {any} o oldRankFacts(oldAt) @param {import('./summary-page.mjs').DrawnSummary} drawn
 * @param {{ rn: (t: string) => string }} h
 * @returns {Tallied}
 */
export function compareRankedBars(oldAt, o, drawn, h) {
  const { fact, differ, done } = pageTally()
  /** Lengths within 0.02 percentage points (layout rounds to a 64th of a pixel). @param {string} name @param {number[]} want @param {number[]} got */
  const near = (name, want, got) => {
    const ok = want.length === got.length && want.every((x, i) => Math.abs(x - /** @type {number} */ (got[i])) <= 0.02)
    differ(name, want, got, ok ? undefined : { fact: name, old: want, new: got })
  }
  const t = drawn.ranked
  const rows = /** @type {any[]} */ (oldAt.shown?.rows ?? [])
  fact('the ranked bars are drawn: a table named by the title (D95)', o.words?.title ?? null, t?.label ?? null)
  if (!t) return done()
  fact('the key in the bars\' head: RNGD, then the GPU compared (D100 (3))', (o.words?.key ?? []).map(h.rn), t.key)
  fact('the rows: the models in order', rows.map((r) => r.model), t.rows.map((r) => r.model))
  const gpuName = h.rn(o.context.gpuHardware ?? 'GPU')
  /** What a screen reader says for a value: its side, count and bound (Codex #22), from the old value text. */
  const said = (/** @type {string} */ name, /** @type {string} */ text) => {
    const m = /^(≥?)(.*?)\s+×(\d+)$/.exec(text)
    return m ? `${name} ×${m[3]}: ${m[2] === '—' ? 'no value' : `${m[1] ? 'at least ' : ''}${m[2]}`}` : text
  }
  for (const [i, r] of rows.entries()) {
    const n = t.rows[i]
    const blobRow = (drawn.blob.rows ?? [])[i]
    const at = `ranked row ${i + 1} (${r.model})`
    // F28 (feedback round 1 task 11c): drawn on a line of their own under the name, each without the old page's
    // leading "· ". A listed difference, required: a note drawn with its dot fails. A row with no note is compared as
    // before.
    const notes = r.notes.map((/** @type {any} */ x) => h.rn(x.text))
    fact(`${at}: the notes after the name (D97)`, notes, n?.notes, notes.length ? { to: notes.map((/** @type {string} */ x) => x.replace(/^· /, '')), reason: REASON_NO_DOT } : undefined, true)
    fact(`${at}: the multiple with its mark`, r.multiple, n?.multiple, r.multiple === null ? { to: '—', reason: REASON_DASH } : undefined)
    fact(
      `${at}: the multiple said in words ("≥" at least, "≤" at most; none: "no multiple")`,
      r.multiple === null ? 'no multiple' : r.multiple.replace(/^≥/, 'at least ').replace(/^≤/, 'at most '),
      n?.multipleSaid,
    )
    fact(
      `${at}: the multiple's colour, read from computed style`,
      r.accent === true ? 'accent' : r.accent === false ? 'plain' : 'none',
      n?.tone,
      { to: r.accent === false ? 'muted' : 'text', reason: REASON_TONE },
    )
    const values = [r.rngd, r.gpu].map((/** @type {string} */ v) => v.replace('  ×', ' ×'))
    fact(`${at}: both values with their "≥" and count`, [r.rngd, r.gpu], n?.values, { to: values, reason: REASON_SPACE })
    fact(`${at}: both values said with their side, count and bound`, [said('RNGD', values[0]), said(gpuName, values[1])], n?.said)
    near(`${at}: both bars' lengths as laid out, against the old widths as written (within 0.02 %)`, [r.bars.rngd, r.bars.gpu], n ? [n.bars.rngd, n.bars.gpu] : [])
    near(`${at}: both bars' lengths as laid out, against the blob (within 0.02 %)`, blobRow ? [blobRow.bars.rngd, blobRow.bars.gpu] : [], n ? [n.bars.rngd, n.bars.gpu] : [])
  }
  return done()
}
/**
 * @typedef {{
 *   hardware: string[], oldRankFacts: (f: any) => any,
 *   comparePanelWords: (o: any, n: any, h: string[], key: boolean) => Tallied,
 *   rn: (t: string) => string, name: (runId: string) => string, fmt: (v: number) => string,
 *   emptyLine: (old: any, got: string | null) => string | undefined,
 *   labelsInFull: (drawn: { x: string, text: string }[], labels: string[]) => boolean, reasons: Record<string, string>,
 * }} PageHelpers
 */
/**
 * Task 8: the tiles and the per-batch chart as drawn, against the old page's (summary.js:106-112, common.js:336-368,
 * :453), for a link whose metric has a per-batch reading. The tiles: names in order, lines (D87's names), one pressed,
 * the old page's checked one, each a button (Codex #23). The picked heading and its line (Codex #21). The chart as the
 * keyboard reads it, batch by batch (Codex #7): the batches in order, each band's label lines, its bars (one per value,
 * none for a gap), the values written over them where the kit writes any, and the sentence it announces, every value in
 * the old page's format; the legend and the axis titles as drawn. The per-batch line exactly when the labels are not
 * drawn in full. The blob's groups against the old ones (what the chart is given, D105).
 * @param {Record<string, any>} oldAt @param {any} o oldRankFacts(oldAt) @param {import('./summary-page.mjs').DrawnSummary} drawn
 * @param {PageHelpers} h
 * @returns {Tallied}
 */
export function compareBatchBars(oldAt, o, drawn, h) {
  const { fact, done } = pageTally()
  const old = o.perBatch
  const d = drawn.perBatch
  const blob = drawn.blob.perBatch ?? null
  fact('the per-batch body is drawn exactly where the old page drew its tiles', !!old, !!d && d.tiles.length > 0)
  if (!old || !d) return done()
  const tiles = /** @type {any[]} */ (oldAt.shown?.tiles ?? [])
  fact('the tiles: a group named "Models"', 'Models', d.group)
  fact('the tiles: the models in order', tiles.map((t) => t.name), d.tiles.map((t) => t.model))
  fact('the tiles: each line (D87\'s names)', tiles.map((t) => h.rn(t.sub)), d.tiles.map((t) => t.line))
  fact('the tiles: each a button; the old page\'s checked tile pressed, the others not (Codex #23)', tiles.map((t) => [true, t.on && t.checked ? 'true' : 'false']), d.tiles.map((t) => [t.button, t.pressed]))
  fact('the picked heading: the model, then its comparison line (Codex #21)', [old.heading[0], h.rn(old.heading[1])], [d.heading, d.comparison])
  fact('"No measured batches."', old.empty, d.empty)
  if (old.empty) return done()
  const names = old.series.map((/** @type {any} */ x) => h.name(x.run))
  const groups = /** @type {any[]} */ (old.groups)
  // The labels and the names the new page writes: each listed (D100 (3), (4)).
  const labels = groups.map((g) => (g.multiple === null ? g.label : `${g.label} · ${g.multiple}`))
  const why = `${h.reasons.label}; ${h.reasons.series}`
  fact("the chart's legend: the two series", old.legend, d.legend, groups.length > 1 ? { to: names, reason: h.reasons.legend } : { to: [], reason: REASON_ONE })
  // The kit draws the category axis's title before the value axis's.
  fact('the axis titles, in capitals', [...old.axis].sort(), [...d.axis].sort())
  fact('the batches the keyboard reads, in order (a batch with no value on either side left out)', groups.map((g) => `b${g.conc}`), d.readings.map((r) => /^(b\d+)/.exec(r.said)?.[1] ?? r.said))
  const hidden = d.readings.every((r) => r.values.length === 0)
  /** @type {Map<number, (string | null)[]>} */
  const oldText = new Map((oldAt.perBatch?.groups ?? []).map((/** @type {any} */ g) => [g.conc, g.text]))
  fact("every batch has the old page's own text of its values", groups.map((g) => [g.conc, true]), groups.map((g) => [g.conc, Array.isArray(oldText.get(g.conc))]))
  if (!hidden) valuesOverBars.compared++
  for (const [i, g] of groups.entries()) {
    const r = d.readings[i]
    const at = `b${g.conc}`
    // Each value as the old page wrote it (its own fmt, read by the old reader: Codex code review 9), not through the
    // portal's formatNumber, which the chart itself uses.
    const text = /** @type {(string | null)[]} */ (oldText.get(g.conc) ?? [null, null])
    const vals = text.filter((v) => v !== null)
    const said = (/** @type {string} */ label, /** @type {string[]} */ n) => `${label}: ${n[0]} ${text[0] ?? 'no value'}, ${n[1]} ${text[1] ?? 'no value'}.`
    fact(`${at}: what the chart says at this batch, every value in the old page's format, a gap "no value" (Codex #7)`, said(g.label, old.series.map((/** @type {any} */ x) => x.name)), r?.said, { to: said(labels[i], names), reason: why })
    fact(`${at}: a bar per value, none for a gap (not a zero)`, (g.rngd === null ? 0 : 1) + (g.gpu === null ? 0 : 1), r?.bars)
    if (!hidden) fact(`${at}: the values written over its bars`, vals, r?.values)
    if (groups.length > 1) fact(`${at}: its label as drawn, its lines joined (the multiple in it, question 10)`, g.label, r?.label.join(' '), { to: labels[i], reason: h.reasons.label })
    else fact(`${at}: what is drawn under its bars, its lines joined (one batch: the two series' names)`, g.label, r?.label.join(' '), { to: names.join(' '), reason: REASON_ONE })
  }
  // The per-batch line, exactly when the chart does not draw every label in full (Codex #5, #6).
  const inFull = h.labelsInFull(d.labels, labels)
  fact('the per-batch line: drawn exactly when the labels are not drawn in full, listing every batch', inFull ? null : `Per batch: ${labels.join('; ')}.`, d.line)
  // The blob: what the chart is given (D105), against the old groups.
  fact(
    "the blob's per-batch groups: batch, both values, the ratio (D105)",
    groups.map((g) => [g.conc, round(g.rngd), round(g.gpu), round(g.ratio)]),
    (blob?.groups ?? []).map((/** @type {any} */ g) => [g.conc, round(g.rngd), round(g.gpu), round(g.ratio)]),
  )
  fact("the blob's picked model and its two runs", [old.pick, ...old.series.map((/** @type {any} */ x) => x.run)], [blob?.pick, ...(blob?.series ?? []).map((/** @type {any} */ x) => x.run)])
  return done()
}
const REASON_SPACE = 'D100 (10): one space, not two, between a value and its count'
const REASON_DASH = 'D100 (9): a dash where a row has no multiple (question 13)'
const REASON_NO_DOT = 'F28 (feedback round 1 task 11c; the designer, 16 Dec: the bullet "isn\'t so necessary"): a row\'s notes sit on a line of their own under the name, each without the "· " the old page wrote before it; two notes keep " · " between them'

// ---- the accepted differences: one list (task 9) -----------------------------------------------------------------
// Every difference from the old page that a comparison accepts, gathered from the plan's D100 and the reports of tasks 1
// to 8: its id, its reason (the text the comparison attaches, so a reason not on this list fails), where it was decided,
// and `shown`: 'link' when some link of the list shows it (a run of every link must see it), or the test that holds it
// when no link can. A reason the comparisons write as two joined by "; " counts for each.
/**
 * @typedef {{ id: string, reason: string, decided: string, shown: 'link' | string }} Listed
 * @param {Record<string, string>} REASONS rank-facts.testing.ts's reasons (task 5)
 * @returns {Listed[]}
 */
export function acceptedList(REASONS) {
  return [
    { id: 'D100 (1) names', reason: REASON_NAMES, decided: 'D87, question 2; tasks 4 to 8 rename the old text', shown: 'link' },
    { id: 'D100 (1) labels', reason: PAGE_REASONS.labels, decided: 'D87; task 6; portal-orch for task 8 (the fold\'s title)', shown: 'link' },
    { id: 'D100 (2) colour', reason: REASON_TONE, decided: 'D95, D100 (2); the designer, 14 Dec; task 7', shown: 'link' },
    { id: 'D100 (3) lower is better', reason: REASONS.lower, decided: 'D96, D100 (3); Codex #21; task 5', shown: 'link' },
    { id: 'D100 (3) series names', reason: REASONS.series, decided: 'D96, D100 (3), question 11; task 5', shown: 'link' },
    { id: 'D100 (3), (4) legend', reason: REASONS.legend, decided: 'D96, D100 (3) and (4), question 11; task 5', shown: 'link' },
    { id: 'D100 (4) batch label', reason: REASONS.label, decided: 'D96, D100 (4), question 10; task 5', shown: 'link' },
    { id: 'D100 (5) dev=best', reason: POOLING_BEST, decided: 'D90, D100 (5), question 4; Codex #9; task 4', shown: 'link' },
    { id: 'D100 (6) default GPU', reason: 'D100 (6), D89: the default GPU is RTX PRO 6000 when it measured the shape, where the old page took the first RTX card (question 5)', decided: 'D89, question 5; task 4', shown: 'unit test: src/domain/summary/state.test.ts (D89, another RTX card newer than RTX PRO 6000); no fixture has one (D104)' },
    { id: 'D100 (7) hover hints', reason: REASONS.hints, decided: 'D97, D100 (7); task 5', shown: 'link' },
    { id: 'D100 (8) kw_other', reason: REASONS.kwOther, decided: 'D98, D100 (8); task 5', shown: 'link' },
    { id: 'D100 (9) dash', reason: REASONS.dash, decided: 'D100 (9), question 13; tasks 5 and 7', shown: 'link' },
    { id: 'D100 (10) one space', reason: REASONS.space, decided: 'D100 (10); task 5', shown: 'link' },
    { id: 'method sentence', reason: REASONS.method, decided: 'task 5\'s open item; portal-orch, 14 Dec; task 6', shown: 'link' },
    { id: 'always open', reason: PAGE_REASONS.open, decided: 'F11; the designer\'s answer to question 3, 15 Dec; feedback round 1 task 3 (it replaces "server power line", D99, D100 (8))', shown: 'link' },
    { id: 'layout B2', reason: REASON_B2, decided: 'decisions 14 Dec (option A, layout B2); B2 plan question 9; task 6', shown: 'link' },
    { id: 'one batch', reason: REASON_ONE, decided: 'task 8 (kit candidate K54); task 9 adds the links', shown: 'link' },
    { id: 'F17 Models and Show', reason: PAGE_REASONS.models, decided: 'F17; question 5 (Show not drawn under Featured), taken by portal-orch; feedback round 1 task 8', shown: 'link' },
    { id: 'F17 no step under Featured', reason: REASONS.step, decided: 'F17; plan review Codex #14 (the empty line keeps "Show all models"); feedback round 1 task 8', shown: 'link' },
    { id: 'server power by name', reason: REASONS.servers, decided: 'Codex on layout task 4, L2 and L7; portal-orch, 24 Dec', shown: 'link' },
    { id: 'Best per side with no server power', reason: REASONS.noPower, decided: 'Codex on layout task 4, L5; portal-orch, 24 Dec', shown: 'unit test: src/domain/summary/words.test.ts' },
    { id: 'a borrowed server power', reason: REASONS.borrowed, decided: 'Codex on layout task 4, L2; portal-orch, 24 Dec', shown: 'link' },
    { id: 'the empty line', reason: REASONS.empty, decided: 'Codex on layout task 3, #6; portal-orch, 24 Dec; layout task 4', shown: 'link' },
    { id: 'F18 the Featured line', reason: PAGE_REASONS.featured, decided: 'F18; question 4 (only the count line ships), taken by portal-orch; feedback round 1 task 8', shown: 'link' },
    { id: 'F28 no dot', reason: REASON_NO_DOT, decided: 'F28 (the round plan\'s addendum, 16 Dec; its Codex review, #2); feedback round 1 task 11c', shown: 'link' },
  ]
}
// What is by design not a fact, so no comparison can see it; printed at the end of every run.
export const NOT_COMPARED = [
  ['D100 (3) the key\'s place', 'The two-colour key heads the bars\' column in the table (D95); the old page drew it over the list. Its words are compared ("the key in the bars\' head"), not its place.'],
  ['the values in a column of their own', 'Task 7: the two values sit in a column at the bars\' right, so every track has one length; the prototype had them in the bars\' cell. Values and bar lengths are compared, not the column.'],
  ['D100 (8) no accent on a changed server power', 'The old page coloured a changed figure in the fold; the new card does not (D99). The figures, the card being open, and the old closed line\'s figures in its fields are compared; colours in the column are not read.'],
  ['no RNGD result: the panel stays', 'Task 6: with no RNGD platform at the shape the old page drew no panel; the new one keeps its bar (Metric) and title. Only the line "No RNGD results for this task." is compared.'],
  ['the old pages mix layouts (the user, 24 Dec)', 'At a count with several layouts the old page drew the last run in the index, whatever its layout; the new one draws the default where it has a value and names any other. src/domain/summary/links.test.ts lists each difference: Best per side on explorer-best-layout, and the names of s5-null-last and s3-releases-layout. This run knows neither, so it reports them.'],
  ['no GPU at the shape', 'Task 4: the old page set Compare with to "hw:undefined"; the new one selects none. No link reaches it: src/domain/summary/state.test.ts.'],
]

/** Whether a reason is one on the list, or several joined by "; ". @param {string} reason @param {string[]} reasons @returns {string[] | null} the parts */
export function listedParts(reason, reasons) {
  if (reasons.includes(reason)) return [reason]
  for (const r of reasons) {
    if (!reason.startsWith(`${r}; `)) continue
    const rest = listedParts(reason.slice(r.length + 2), reasons)
    if (rest) return [r, ...rest]
  }
  return null
}

// Numbers to 9 significant digits: Chrome and Node differ in the last digit of geometric means (task 3).
const round = (/** @type {number | null | undefined} */ x) => (typeof x === 'number' ? Number(x.toPrecision(9)) : x ?? null)

/**
 * Task 10 (Codex code review 10): the gate's tolerance itself. Equal in shape, every number within 1e-9 of the other
 * (relative to the larger, or absolute below 1), every other value equal.
 * @param {unknown} a @param {unknown} b @returns {boolean}
 */
export function near(a, b) {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => near(x, b[i]))
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort()
    const kb = Object.keys(b).sort()
    return near(ka, kb) && ka.every((k) => near(/** @type {any} */ (a)[k], /** @type {any} */ (b)[k]))
  }
  return a === b
}

/** Task 10 (Codex code review 9): how many per-batch links had values written over their bars, compared. */
const valuesOverBars = { compared: 0 }

/**
 * The hardware names in the old page's drawn text (`shown`, option values and run IDs left out) that the shared names
 * (D87) spell otherwise: [old spelling, shared name], each once.
 * @param {Record<string, any>} old @param {string[]} hardware @param {(t: string, h: string[]) => string} rename
 * @returns {[string, string][]}
 */
export function renamesIn(old, hardware, rename) {
  /** @type {string[]} */
  const texts = []
  const walk = (/** @type {unknown} */ v, /** @type {string} */ key) => {
    if (typeof v === 'string') {
      if (!['value', 'run', 'id', 'href'].includes(key)) texts.push(v)
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, key))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k)
  }
  walk(old.shown, '')
  /** @type {[string, string][]} */
  const out = []
  for (const hw of hardware) {
    const shared = rename(hw, hardware)
    if (shared !== hw && texts.some((t) => t.includes(hw) && rename(t, hardware) !== t)) out.push([hw, shared])
  }
  return out
}

// ---- the fact record (slice 7 task 1; the slice 7 plan's Codex review, #7, as portal-orch called it) ----------------
// The suite's count of facts and its differences can stay the same while a compared value or the coverage changes, so a
// full run (every link, no filter) also writes, link by link and comparison by comparison: the digest of every value a
// comparison was given (the old page's facts, the new page as drawn, each new…Facts result of the domain modules), each
// difference with its outcome (DIFFERENT, or accepted with its ids) and the digests of both sides, and the count line.
// PARITY_RECORD_SAVE=1 saves it as SUMMARY_RECORD_BASE (slice 7 task 1 saved it at a82638e); every later full run
// diffs the latest with it line for line and fails on any difference, as Explorer's record does.
export const SUMMARY_RECORD_BASE = join(PORTAL, '.local', 'parity', 'summary-facts.txt')
export const SUMMARY_RECORD_LATEST = runOut(PORTAL, join(PORTAL, '.local', 'parity', 'summary-facts.latest.txt'))

/**
 * Runs the RNGD vs GPU comparison. Prints as it goes; returns the number of unexpected differences, plus one when no
 * fact was compared at all, or when the link list is not the fixed one.
 * @param {{ browser: import('playwright-core').Browser, oldBase: string, newBase: string, filter?: string }} o
 */
export async function summaryParity({ browser, oldBase, newBase, filter }) {
  const all = readSummaryLinks()
  const links = all.filter((l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter))
  console.log(`\nRNGD vs GPU: ${links.length} of ${all.length} links from tests/links/summary.txt; ${COMPARISONS.length} comparisons`)
  let bad = 0
  if (all.length !== SUMMARY_LINK_COUNT) {
    console.log(`DIFFERENT  the link list holds ${SUMMARY_LINK_COUNT} links\n     old: ${SUMMARY_LINK_COUNT}\n     new: ${all.length}`)
    failedAssertion(`the link list holds ${SUMMARY_LINK_COUNT} links`)
    bad++
  }
  // A filter that keeps no link: the reader's selection is empty and nothing can be compared, so no coverage assertion
  // is asked; the runner says so as a diagnostic (tooling task 2b, the Codex review of tooling task 2, #19).
  if (filter && !links.length) {
    printDiagnostic('a filter that keeps at least one RNGD vs GPU link', '', `DIFFERENT  RNGD vs GPU compares at least one fact\n     no link matched "${filter}"`)
    return bad + 1
  }
  const vite = await createServer({
    configFile: false,
    root: PORTAL,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const page = await summaryOldPage(browser)
  const newPage = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  /** @type {string[]} */
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  newPage.on('pageerror', (e) => errors.push(`new page: ${e.message}`))
  let compared = 0
  /** @type {{ address: string, failed: any[] }[]} the old reader's own checks that failed */
  const readerFailures = []
  /** @type {Map<string, string>} each case of the old reader's list, and the first address showing it */
  const casesSeen = new Map()
  /** @type {Map<string, { facts: number, links: Map<string, number> }>} by id */
  const seen = new Map()
  /** @type {Map<string, number>} links each comparison ran on */
  const ran = new Map()
  try {
    const loadModule = (/** @type {string} */ path) => vite.ssrLoadModule(path)
    const { decodeRunFile } = await loadModule('/src/data/point.ts')
    const { hashCodec } = await loadModule('/src/settings/codec.ts')
    const index = JSON.parse(readFileSync(join(SITE_NEW, 'data', 'index.json'), 'utf8'))
    // The record (slice 7 task 1): what the link and the comparison running now were given.
    const record = new FactRecord({ base: SUMMARY_RECORD_BASE, latest: SUMMARY_RECORD_LATEST, masks: [[index.generated, '<generated>']] })
    const at = { link: '', comparison: '' }
    const load = async (/** @type {string} */ path) =>
      recordingModule(await loadModule(path), (name, v) => {
        record.value(at.link, `${at.comparison}: ${name}`, v)
        // Feedback round 1 task 8 (F17): the ranking less the step button, which holds the rest while the step changes.
        if (name === 'newRankFacts') record.value(at.link, `${at.comparison}: ${name}, less the step button`, lessStep(v))
      })
    const siteFeatured = JSON.parse(readFileSync(join(SITE_NEW, 'featured.json'), 'utf8'))
    const runById = new Map(index.runs.map((/** @type {any} */ r) => [r.id, r]))
    /** @type {Map<string, any>} */
    const files = new Map()
    /** @type {Map<string, Promise<Record<string, any>>>} */
    const read = new Map()
    /** @type {Context} */
    const ctx = {
      load,
      index,
      hardware: [...new Set(index.runs.map((/** @type {any} */ r) => r.hw))],
      runOf: (id) => runById.get(id),
      featured: (link) => (link.featured ? JSON.parse(readFileSync(join(FEATURED_DIR, link.featured), 'utf8')) : siteFeatured),
      file(id) {
        if (!files.has(id)) files.set(id, decodeRunFile(JSON.parse(readFileSync(join(SITE_NEW, 'data', 'runs', `${id}.json`), 'utf8'))))
        return files.get(id)
      },
      // What location.hash gives for the address, read by the portal's codec, as the page reads it.
      settingsOf: (address) => hashCodec.read({ hash: new URL(`https://portal.invalid/${address}`).hash, search: '' }).settings,
      newFacts: async (address, featured) => {
        const drawn = await readSummaryNew(newPage, newBase, address, featured)
        // The per-batch chart's labels by band, not position (withBands: their x depends on when the chart is read).
        const kept = drawn.perBatch ? { ...drawn, perBatch: { ...drawn.perBatch, labels: withBands(drawn.perBatch.labels) } } : drawn
        record.value(at.link, `${at.comparison}: new page ${address}${featured ? ` {featured=${featured}}` : ''}`, kept)
        // The same page less what feedback round 1 task 3 takes away (F11; the round plan's Codex review, #1): the server
        // power fold's open state and closed line, as read and as the blob gives them. This line holds everything else
        // on the page to its digest while the whole page's line above changes with the fold.
        record.value(at.link, `${at.comparison}: new page ${address}${featured ? ` {featured=${featured}}` : ''}, less the fold's state and line`, lessFold(kept))
        // Feedback round 1 task 8 (F17, F18): less Models and Show, the step button and the Featured line too.
        record.value(at.link, `${at.comparison}: new page ${address}${featured ? ` {featured=${featured}}` : ''}, less the fold, Models and Show, the step and the Featured line`, lessShow(lessFold(kept)))
        // Feedback round 1 task 11c (F28): the whole page less the ranked rows' notes, which lose their leading dot. This
        // line holds everything else on the page, the model names included (Codex #2), to its digest while the three
        // lines above change with the notes.
        record.value(at.link, `${at.comparison}: new page ${address}${featured ? ` {featured=${featured}}` : ''}, less the rows' notes`, lessNotes(kept))
        return drawn
      },
      async oldFacts(address, featured) {
        const f = await this.readOld(address, featured)
        record.value(at.link, `${at.comparison}: old page ${address}${featured ? ` {featured=${featured}}` : ''}`, f)
        return f
      },
      readOld(address, featured) {
        const key = `${address} ${featured ?? ''}`
        // Task 10, Codex code review 7: the reader checks its own worked facts against the old page's drawing (hover
        // texts, widths, the chart); a check that fails there fails this run too, as it does `summary-old.mjs`.
        if (!read.has(key))
          read.set(
            key,
            readSummaryOld(page, oldBase, address, featured).then((f) => {
              const failed = Array.isArray(f.checks) ? f.checks.filter((/** @type {any} */ c) => !c.ok) : [{ fact: 'the reader gave no checks' }]
              if (failed.length) readerFailures.push({ address, failed })
              f.facts5 = facts5(f)
              for (const c of CASES) if (!casesSeen.has(c.name) && c.holds(f)) casesSeen.set(c.name, address)
              return f
            }),
          )
        return /** @type {Promise<Record<string, any>>} */ (read.get(key))
      },
    }
    const { REASONS } = await load('/src/domain/summary/rank-facts.testing.ts')
    const { renamedOld } = await load('/src/domain/summary/pick-facts.testing.ts')
    const list = acceptedList(REASONS)
    const reasons = list.map((x) => x.reason)
    // Every reason the comparisons can write is on the list (a reason left off would fail only where it is used).
    for (const r of [...Object.values(REASONS), ...Object.values(PAGE_REASONS), POOLING_BEST, REASON_SPACE, REASON_DASH, REASON_NO_DOT, REASON_NAMES, REASON_TONE, REASON_B2, REASON_ONE]) {
      if (reasons.includes(/** @type {string} */ (r))) continue
      console.log(`DIFFERENT  every reason a comparison writes is on the list of accepted differences\n     old: on the list\n     new: ${r}`)
      failedAssertion(`every reason a comparison writes is on the list of accepted differences`)
      bad++
    }
    const idOf = new Map(list.map((x) => [x.reason, x.id]))
    /** Counts a difference under each listed reason it carries. @param {string} id @param {string} link */
    const note = (id, link) => {
      const e = seen.get(id) ?? { facts: 0, links: new Map() }
      e.facts++
      e.links.set(link, (e.links.get(link) ?? 0) + 1)
      seen.set(id, e)
    }
    for (const link of links) {
      at.link = link.name
      for (const c of COMPARISONS) {
        at.comparison = c.name
        const tallied = await c.compare({ browser, oldBase, newBase, link, ctx })
        const { counted, found } = tallied
        compared += counted
        // The record lists every fact (feedback round 1 task 3): the facts listed must be the ones counted, and their
        // differences exactly those found, in order.
        const listed = tallied.facts.filter((x) => x.found).map((x) => x.found)
        if (tallied.facts.filter((x) => x.counted).length !== counted || listed.length !== found.length || listed.some((x, i) => x !== found[i])) {
          console.log(`DIFFERENT  ${c.name}: ${link.name}: every fact compared is listed for the record\n     old: ${counted} facts, ${found.length} differences\n     new: ${tallied.facts.length} listed, ${listed.length} with a difference`)
          failedAssertion(`${c.name}: ${link.name}: every fact compared is listed for the record`)
          bad++
        }
        ran.set(c.name, (ran.get(c.name) ?? 0) + 1)
        // A difference accepted with a reason that is not on the list is not accepted.
        const checked = found.map((x) => {
          const parts = x.accepted ? listedParts(x.accepted, reasons) : null
          return { ...x, parts, offList: !!x.accepted && !parts }
        })
        const unexpected = checked.filter((x) => !x.parts)
        // Every fact, "same" or the outcome of its difference (fact-record.mjs's facts()).
        const outcome = new Map(checked.map((x, i) => [found[i], x.parts ? `accepted:${x.parts.map((r) => idOf.get(r)).join(',')}` : x.offList ? `DIFFERENT, off the list: ${x.accepted}` : 'DIFFERENT']))
        record.facts(link.name, c.name, tallied, (f) => outcome.get(f) ?? 'DIFFERENT')
        console.log(`${unexpected.length ? 'DIFFERENT' : 'same     '}  ${c.name}: ${link.name}  (${counted} facts${found.length > unexpected.length ? `, ${found.length - unexpected.length} accepted` : ''})`)
        if (unexpected.length) failedAssertion(`RNGD vs GPU ${c.name}: ${link.name}`)
        for (const x of checked) {
          const tag = x.parts ? `accepted [${x.parts.map((r) => idOf.get(r)).join(', ')}]: ` : x.offList ? 'DIFFERENT, accepted with a reason not on the list: ' : ''
          console.log(`   ${tag}${x.fact}\n     old: ${JSON.stringify(x.old)?.slice(0, 600)}\n     new: ${JSON.stringify(x.new)?.slice(0, 600)}${x.offList ? `\n     reason: ${x.accepted}` : ''}`)
          for (const r of x.parts ?? []) note(/** @type {string} */ (idOf.get(r)), link.name)
        }
        bad += unexpected.length
      }
      // D100 (1): each hardware name the old page's text spelt otherwise, renamed before comparing.
      at.comparison = 'renamed'
      for (const [raw, shared] of renamesIn(await ctx.readOld(link.old, link.featured), ctx.hardware, renamedOld)) {
        console.log(`   accepted [D100 (1) names]: the old page's "${raw}" read as "${shared}"`)
        note('D100 (1) names', link.name)
        record.head(link.name, 'renamed', `${raw} -> ${shared}`)
      }
    }
    // Every comparison ran on every link the filter kept; on a run of every link, that is the fixed count.
    for (const c of COMPARISONS) {
      if (ran.get(c.name) === links.length) continue
      console.log(`DIFFERENT  ${c.name} compares every link\n     old: ${links.length}\n     new: ${ran.get(c.name) ?? 0}`)
      failedAssertion(`${c.name} compares every link`)
      bad++
    }
    for (const r of readerFailures) {
      for (const c of r.failed) {
        console.log(`DIFFERENT  the old reader's check holds on the old page: ${r.address}\n     fact: ${c.fact}\n     worked: ${JSON.stringify(c.worked)?.slice(0, 300)}\n     page:   ${JSON.stringify(c.other)?.slice(0, 300)}`)
        failedAssertion(`the old reader's check holds on the old page: ${r.address}`)
      }
      bad += r.failed.length
    }
    if (!filter) {
      // The cases the plan asks the links to show (the reader's list, task 1's gate), now held in the full run too.
      for (const c of CASES) {
        if (casesSeen.has(c.name)) continue
        console.log(`DIFFERENT  a link shows the case: ${c.name}\n     old: shown\n     new: on no link`)
        failedAssertion(`a link shows the case: ${c.name}`)
        bad++
      }
      if (valuesOverBars.compared === 0) {
        console.log('DIFFERENT  the values written over the bars are compared on some link\n     old: at least one\n     new: none')
        failedAssertion('the values written over the bars are compared on some link')
        bad++
      }
      for (const x of list) {
        if (x.shown !== 'link' || seen.has(x.id)) continue
        console.log(`DIFFERENT  an accepted difference the list says a link shows is seen on some link\n     old: ${x.id}: ${x.reason}\n     new: on no link`)
        failedAssertion(`an accepted difference the list says a link shows is seen on some link`)
        bad++
      }
    }
    // Slice 7 task 1 (Codex #7): a full run writes the record and holds it to the saved one, line for line.
    if (!filter) {
      const r = record.write(saveAsked(process.env))
      console.log(`\nRNGD vs GPU fact record: ${r.lines} lines -> ${SUMMARY_RECORD_LATEST}`)
      if (r.saved) console.log(`  saved as the record later runs must equal: ${SUMMARY_RECORD_BASE}`)
      else if (!r.base) {
        console.log(`DIFFERENT  RNGD vs GPU's fact record is diffed with a saved one\n     old: ${SUMMARY_RECORD_BASE}\n     new: none saved (PARITY_RECORD_SAVE=1 saves one)`)
        failedAssertion(`RNGD vs GPU's fact record is diffed with a saved one`)
        bad++
      } else if (r.diff.length) {
        console.log(`DIFFERENT  RNGD vs GPU's fact record equals the saved one line for line (${SUMMARY_RECORD_BASE})\n   ${r.diff.length} lines differ:`)
        failedAssertion(`RNGD vs GPU's fact record equals the saved one line for line (${SUMMARY_RECORD_BASE})`)
        for (const d of r.diff.slice(0, process.env.PARITY_ALL ? r.diff.length : 20)) console.log(`   ${d}`)
        bad++
      } else console.log(`  equal line for line to the saved record (${SUMMARY_RECORD_BASE})`)
    }
    console.log('\nRNGD vs GPU, accepted differences one by one (each with its reason, where it was decided, and the links it is seen on):')
    for (const x of list) {
      const e = seen.get(x.id)
      console.log(`  ${String(e?.facts ?? 0).padStart(5)} × ${x.id}: ${x.reason}\n          decided: ${x.decided}`)
      if (x.shown !== 'link') console.log(`          no link shows it; held by ${x.shown}`)
      for (const [name, n] of e?.links ?? []) console.log(`          link: ${name}${n > 1 ? ` (${n} facts)` : ''}`)
    }
    console.log('\nRNGD vs GPU, by design and not compared:')
    for (const [id, why] of NOT_COMPARED) console.log(`          ${id}: ${why}`)
  } finally {
    await page.close()
    await newPage.close()
    await vite.close()
  }
  if (errors.length) {
    console.log(`\nErrors thrown by the old or the new page:\n  ${errors.join('\n  ')}`)
    bad += errors.length
  }
  console.log(`\nRNGD vs GPU: ${compared} facts compared on ${links.length} links; ${[...seen.values()].reduce((n, e) => n + e.facts, 0)} accepted differences, each listed above`)
  if (compared === 0) {
    console.log(`DIFFERENT  RNGD vs GPU compares at least one fact\n     ${COMPARISONS.length ? 'no link matched the filter' : 'no comparison is built yet (tasks 4 to 9 add them)'}`)
    failedAssertion(`RNGD vs GPU compares at least one fact`)
    bad++
  }
  console.log(bad ? `\nRNGD vs GPU FAIL: ${bad} unexpected differences or missing comparisons` : '\nRNGD vs GPU PASS: no unexpected difference')
  return bad
}
