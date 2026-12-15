// The sample the Releases rules' tests read (slice 6 plan, tasks 3 and 4): both reference sets' indexes and featured
// lists, the six set's run files, and, for every link of tests/links/releases.txt, what the old page settled on and
// worked out, as task 1's reader captured it from the page (D148). The main set's run files are the metric list's
// sample's (summary-metrics.sample.json), which holds every run this sample names, so they are not held twice.
//
// It reads the two reference sites (.local/site-old and .local/site-six-old) and the facts a full run of
// `node scripts/releases-old.mjs` saved (.local/parity/releases-old.<set>.json), and writes
// src/data/samples/releases.sample.json:
//   sets.<set>   runs       the index, in its order, with every field the page reads (no `source`, a path)
//                featured   the site's featured.json
//                files      six only: every run file of the index, points only (cols and rows; no details)
//   links        per link, in the list's order: set, name, old and new address, its tags, and
//                  s         the old page's settings (an index into settings)
//                  failure   the old page's failure line, or null
//                  loaded    the runs it loaded, in order (an index into lists: indexes into the set's runs), or null
//                  evaluated every run it evaluated, an index into evaluations
//                  g         what the grid rules worked out (an index into grids), or null
//   lists        each distinct list of loaded runs
//   evaluations  each distinct list of evaluated runs: [run, points at the shape, v or null, ge, kept]
//   settings     each distinct settings line (releases.js:16-33): tasks, task, devs, dev as kept, applied and shown,
//                shapes, shape, metrics, metric and whether it is the list's own, sort likewise and as shown,
//                show, featured and the version it is for, slo, rackKw, serverKw, uses, higher, point
//   grids        each distinct result (releases.js:41-109): versions; heads [version, short, month, flags,
//                added labels]; rows, each ranked row before Show (r: an index into rows); the order before and
//                after Show (row keys); total; shown; more; empty; dropped (keys); counts [version, up, down,
//                compared]; texts: per shown row key, each cell's value text by version
//   rows         each distinct ranked row: key, model, n, measured; cells [version, run, v, ge]; steps [version,
//                previous, value, class, text]; total [value, class, text, first, last]
// and, for task 5 (the words, the per-batch body and the controls), per link:
//                  w         the panel's words as drawn: title, caption, how, and how's three parts (an index into words)
//                  pb        the per-batch body, or null (an index into perBatch): tiles [key, model, n, line, Total,
//                            Total's text]; pick; heading [name, sub]; series [version, name, run], oldest first; groups
//                            [conc, values by series, their texts, ratio, multiple]; legend; axis titles; empty
//                  c         every control as shown, by group (an index into controls)
//
//   node scripts/releases-samples-s6.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL } from './harness.mjs'
import { readReleasesLinks, savedFacts } from './releases-old.mjs'
import { SETS } from './site-sets.mjs'

const OUT = join(PORTAL, 'src', 'data', 'samples', 'releases.sample.json')
const KEEP = ['id', 'kind', 'task', 'model', 'model_id', 'hw', 'n', 'layout', 'backend', 'ver', 'date', 'flags', 'variant', 'num_points', 'failed', 'shapes']

/** An index into a table that holds each distinct value once. @param {any[]} table @param {Map<string, number>} seen @param {unknown} v */
const intern = (table, seen, v) => {
  const key = JSON.stringify(v)
  if (!seen.has(key)) seen.set(key, table.push(v) - 1)
  return /** @type {number} */ (seen.get(key))
}

/** @type {Record<string, any>} */
const sets = {}
/** @type {Record<string, Map<string, number>>} */
const runAt = {}
for (const set of /** @type {const} */ (['main', 'six'])) {
  const site = join(PORTAL, SETS[set].old)
  const index = JSON.parse(readFileSync(join(site, 'data', 'index.json'), 'utf8'))
  const runs = index.runs.map((/** @type {any} */ r) => Object.fromEntries(KEEP.map((k) => [k, r[k]])))
  runAt[set] = new Map(runs.map((/** @type {any} */ r, /** @type {number} */ i) => [r.id, i]))
  sets[set] = { generated: index.generated, runs, featured: JSON.parse(readFileSync(join(site, 'featured.json'), 'utf8')) }
  if (set === 'six') {
    /** @type {Record<string, any>} */
    const files = {}
    for (const r of runs) {
      const f = JSON.parse(readFileSync(join(site, 'data', 'runs', `${r.id}.json`), 'utf8'))
      files[r.id] = { cols: f.cols, rows: f.rows }
    }
    sets[set].files = files
  }
}

const SETTINGS = ['tasks', 'task', 'devs', 'dev', 'devApplied', 'devShown', 'shapes', 'shape', 'metrics', 'metric', 'metricOwn', 'sort', 'sortOwn', 'sortShown', 'show', 'featured', 'newestVer', 'slo', 'rackKw', 'serverKw', 'uses', 'higher', 'point']
/** @type {any[]} */ const settings = []
/** @type {any[]} */ const grids = []
/** @type {any[]} */ const rows = []
/** @type {any[]} */ const lists = []
/** @type {any[]} */ const evaluations = []
/** @type {any[]} */ const words = []
/** @type {any[]} */ const perBatch = []
/** @type {any[]} */ const controls = []
const seen = { settings: new Map(), grids: new Map(), rows: new Map(), lists: new Map(), evaluations: new Map(), words: new Map(), perBatch: new Map(), controls: new Map() }

const links = readReleasesLinks()
/** @type {Record<string, Record<string, any>>} */
const facts = { main: JSON.parse(readFileSync(savedFacts('main'), 'utf8')), six: JSON.parse(readFileSync(savedFacts('six'), 'utf8')) }

const out = links.map((link) => {
  const saved = facts[link.set]?.[link.name]
  if (!saved) throw new Error(`no saved facts for "${link.name}"; run \`node scripts/releases-old.mjs\``)
  if (saved.link.old !== link.old || saved.link.new !== link.new) throw new Error(`the saved facts of "${link.name}" are for other addresses`)
  const f = saved.facts
  const run = (/** @type {string} */ id) => {
    const i = runAt[link.set]?.get(id)
    if (i === undefined) throw new Error(`run ${id} is not in the ${link.set} index`)
    return i
  }
  const s = intern(settings, seen.settings, Object.fromEntries(SETTINGS.map((k) => [k, f.settings?.[k] ?? null])))
  let g = null
  if (f.ranked) {
    const shown = new Map((f.rows ?? []).map((/** @type {any} */ r) => [r.key, r]))
    const grid = {
      versions: f.versions,
      heads: f.heads.map((/** @type {any} */ h) => [h.version, h.short, h.month, h.flags, h.addedLabels]),
      rows: f.ranked.map((/** @type {any} */ r) =>
        intern(rows, seen.rows, {
          key: r.key,
          model: r.model,
          n: r.n,
          measured: r.measured,
          cells: Object.entries(r.cells).map(([v, c]) => [v, run(/** @type {any} */ (c).run), /** @type {any} */ (c).v, /** @type {any} */ (c).ge]),
          steps: r.steps.map((/** @type {any} */ x) => [x.version, x.previous, x.value, x.class, x.text]),
          total: [r.total.value, r.total.class, r.total.text, r.total.first, r.total.last],
        }),
      ),
      order: f.order,
      total: f.total,
      shown: f.shownCount,
      more: f.more ?? null,
      empty: f.empty ?? null,
      dropped: (f.dropped ?? []).map((/** @type {any} */ d) => d.key),
      counts: f.counts.map((/** @type {any} */ c) => [c.version, c.up, c.down, c.compared]),
      texts: Object.fromEntries(
        [...shown].map(([key, r]) => [key, Object.fromEntries(r.cells.filter((/** @type {any} */ c) => c.run).map((/** @type {any} */ c) => [c.version, c.text]))]),
      ),
    }
    g = intern(grids, seen.grids, grid)
  }
  const w = f.words ? intern(words, seen.words, { title: f.words.title, caption: f.words.caption, how: f.words.how, parts: f.words.parts }) : null
  const p = f.perBatch
  const pb = p
    ? intern(perBatch, seen.perBatch, {
        tiles: p.tiles.map((/** @type {any} */ t) => [t.key, t.model, t.n, t.line, t.total, t.totalText]),
        pick: p.pick ?? null,
        heading: p.heading ? [p.heading.name, p.heading.sub] : null,
        series: (p.series ?? []).map((/** @type {any} */ x) => [x.version, x.name, run(x.run)]),
        groups: (p.groups ?? []).map((/** @type {any} */ x) => [x.conc, x.values, x.texts, x.ratio, x.multiple]),
        legend: p.legend ?? null,
        axis: p.axis ?? null,
        empty: p.empty ?? null,
      })
    : null
  const c = f.shown?.groups ? intern(controls, seen.controls, f.shown.groups) : null
  return {
    set: link.set,
    name: link.name,
    old: link.old,
    new: link.new,
    tags: { fallback: link.fallback, oldFails: link.oldFails, arrows: link.arrows },
    s,
    failure: f.failure ?? null,
    loaded: f.loaded ? intern(lists, seen.lists, f.loaded.map(run)) : null,
    evaluated: intern(evaluations, seen.evaluations, (f.evaluated ?? []).map((/** @type {any} */ e) => [run(e.run), e.points, e.value ? e.value.v : null, e.value ? e.value.ge : false, e.kept])),
    g,
    w,
    pb,
    c,
  }
})

writeFileSync(OUT, JSON.stringify({ sets, links: out, settings, lists, evaluations, grids, rows, words, perBatch, controls }) + '\n')
console.log(
  `wrote ${OUT}: ${out.length} links, ${settings.length} settings, ${grids.length} grids, ${rows.length} rows, ${words.length} words, ${perBatch.length} per-batch bodies, ${controls.length} control sets`,
)
