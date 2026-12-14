// The sample the tests of which runs RNGD vs GPU compares read (slice 5, plan task 4): the reference site's index as the
// page reads it, its featured list, and, for every link of tests/links/summary.txt, what the old page settled on and
// which runs it compared, as task 1's reader captured them from the page (D105). The run files are the metric list's
// sample's (summary-metrics.sample.json, task 3), so they are not held twice.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/summary-old.mjs --json .local/logs/s5-task-4-summary-old.json` wrote, and writes
// src/data/samples/summary-pick.sample.json:
//   generated   the index stamp
//   runs        every run of the index, in its order, with the fields the page reads to choose runs (no `source`)
//   featured    the site's featured.json
//   links       per link: its name, the new address, the featured file it names, and the index of its case
//   models      every model name a case names, once
//   lists       each distinct list a settings line holds (tasks, shapes, options, counts, metrics, featured), once
//   settings    each distinct settings line the old page settled on (summary.js:5-39): the task, shapes, platforms and
//               option lists, Devices applied and as the control shows it, the metric, featured, Show, SLO, rack power
//               and the server power families; a list is an index into lists
//   labels      each distinct set of the RNGD, Compare with and Devices options' labels, as the old page wrote them
//   cases       what the old page worked out, once per distinct result (summary.js:53-86):
//                 s, l       its settings and labels (indexes)
//                 empty      the page said "No RNGD results for this task."
//                 loaded     the runs it loaded, in order (indexes into runs)
//                 counts     each model's count per side: [model, rngd, gpu], null where a side has none
//                 evaluated  every run it evaluated at its count, in pool order: [run, v, ge], or [run] where the metric
//                            gave nothing; v to 12 significant digits (compared within 1e-9). The side and count are the
//                            run's own (its hardware, its n), which the reader's own checks confirm
//                 ranked     each model with a value on both sides: [rngd run, gpu run]
//                 dropped    each model with a side missing: [model, has rngd, has gpu]
//
//   node scripts/summary-samples-s5-pick.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'
import { readSummaryLinks } from './summary-old.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's5-task-4-summary-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'summary-pick.sample.json')

/** @type {Record<string, { link: { name: string }, facts: Record<string, any> }>} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: Record<string, any>[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))

const KEEP = ['id', 'kind', 'task', 'model', 'hw', 'n', 'layout', 'backend', 'ver', 'date', 'variant', 'shapes']
const runs = index.runs.map((r) => Object.fromEntries(KEEP.map((k) => [k, r[k]])))
const runIndex = new Map(runs.map((r, i) => [r.id, i]))
const at = (/** @type {string} */ id) => {
  const i = runIndex.get(id)
  if (i === undefined) throw new Error(`run ${id} is not in the site's index`)
  return i
}

const SETTINGS = ['tasks', 'task', 'shapes', 'shape', 'slo', 'rackKw', 'rngdOptions', 'rngd', 'gpuOptions', 'gpu', 'gpuHw', 'counts', 'dev', 'devShown', 'metrics', 'metric', 'featured', 'show', 'powerFamilies']

/** An index into a table that holds each distinct value once. @param {any[]} table @param {Map<string, number>} seen @param {unknown} v */
const intern = (table, seen, v) => {
  const key = JSON.stringify(v)
  if (!seen.has(key)) seen.set(key, table.push(v) - 1)
  return /** @type {number} */ (seen.get(key))
}
/** @type {string[]} */ const models = []
/** @type {any[]} */ const lists = []
/** @type {any[]} */ const settings = []
/** @type {any[]} */ const labels = []
/** @type {any[]} */ const cases = []
const seen = { lists: new Map(), models: new Map(), settings: new Map(), labels: new Map(), cases: new Map() }
const model = (/** @type {string} */ m) => intern(models, seen.models, m)

// An evaluated run's side and count are its own: RNGD hardware on the RNGD side, the run's n. Checked, not assumed.
const own = (/** @type {any} */ e) => {
  const i = at(e.run)
  const r = runs[i]
  if (e.side !== (/RNGD/.test(r.hw) ? 'rngd' : 'gpu') || e.n !== r.n) throw new Error(`evaluated run ${e.run}: side ${e.side} ×${e.n} is not its own`)
  return i
}

/** What the old page settled on and compared, for one link. @param {Record<string, any>} f */
function caseOf(f) {
  const s = f.settings
  const controls = (f.shown?.groups ?? []).flatMap((/** @type {any} */ g) => g.controls)
  const l = Object.fromEntries(['rngd', 'gpu', 'dev'].map((k) => [k, (controls.find((/** @type {any} */ c) => c.key === k)?.options ?? []).map((/** @type {any} */ o) => o.label)]))
  return {
    s: intern(settings, seen.settings, Object.fromEntries(SETTINGS.map((k) => [k, s[k] === undefined ? null : Array.isArray(s[k]) ? intern(lists, seen.lists, s[k]) : s[k]]))),
    l: intern(labels, seen.labels, l),
    empty: f.empty === 'No RNGD results for this task.',
    loaded: (f.loaded ?? []).map(at),
    counts: Object.entries(f.counts ?? {}).map(([m, c]) => [model(m), c.r ?? null, c.g ?? null]),
    evaluated: (f.evaluated ?? []).map((/** @type {any} */ e) => [own(e), ...(e.value ? [e.value.v === null ? null : Number(e.value.v.toPrecision(12)), e.value.ge] : [])]),
    ranked: (f.ranked ?? []).map((/** @type {any} */ x) => [at(x.rngd.run), at(x.gpu.run)]),
    dropped: (f.dropped ?? []).map((/** @type {any} */ d) => [model(d.model), d.rngd, d.gpu]),
  }
}

const links = readSummaryLinks()
const out = links.map((link) => {
  const f = facts[link.name]?.facts
  if (!f) throw new Error(`no facts for "${link.name}" in ${FACTS}; read every link`)
  return { name: link.name, address: link.new, featured: link.featured, case: intern(cases, seen.cases, caseOf(f)) }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runs, featured, models, lists, settings, labels, links: out, cases }) + '\n')
console.log(`${runs.length} runs, ${out.length} links, ${cases.length} distinct cases -> ${OUT}`)
