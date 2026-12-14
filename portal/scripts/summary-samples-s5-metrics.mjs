// The sample the RNGD vs GPU metric list's tests read (slice 5, plan task 3): every run of the reference site with its
// points, and what the old page itself worked out on the links of tests/links/summary.txt, so the tests compare the new
// metric list, ratio and multiple with the old functions on every fixture run and, beside that, with the numbers the old
// page used (task 1's reader captured them from the page, D105).
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/summary-old.mjs --json .local/logs/s5-task-3-summary-old.json` wrote, and writes
// src/data/samples/summary-metrics.sample.json:
//   generated   the index stamp
//   runs        every run of the index: the fields the metric list and the ratio read (no `source`)
//   files       every run's file, rows only
//   settings    each setting that changes a number, once: the task, shape, metric, SLO, rack power and the kw_ keys a
//               link asked for, with the first link's name
//   ranked      each model the old page ranked on some link, once per setting: the setting's index; each side's run (an
//               index into runs), count, unrounded value and bound; the per-batch ratio, the single-value ratio and the
//               ratio the page sorted by (summary.js:89-96)
//   evaluated   every run the old page evaluated at its count, once per setting: [setting, run, value or null]
//               (summary.js:80-86)
//
//   node scripts/summary-samples-s5-metrics.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's5-task-3-summary-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'summary-metrics.sample.json')

/** @type {Record<string, { link: { name: string }, facts: Record<string, any> }>} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: Record<string, any>[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))

const KEEP = ['id', 'kind', 'task', 'model', 'hw', 'n', 'layout', 'backend', 'ver', 'variant', 'shapes']
const runs = index.runs.map((r) => Object.fromEntries(KEEP.map((k) => [k, r[k]])))

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of runs) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

/** The setting that changes a value: task, shape, metric, SLO, rack power and the kw_ keys the link asked for. */
function setting(/** @type {Record<string, any>} */ s) {
  const kw = Object.fromEntries(Object.entries(s.asked ?? {}).filter(([k]) => k.startsWith('kw_')))
  return { task: s.task, shape: s.shape, metric: s.metric, slo: s.slo, rackKw: s.rackKw, kw }
}

const runIndex = new Map(runs.map((r, i) => [r.id, i]))
const runAt = (/** @type {string} */ id) => {
  const i = runIndex.get(id)
  if (i === undefined) throw new Error(`run ${id} is not in the site's index`)
  return i
}
/** @type {Record<string, any>[]} */
const settings = []
const settingIndex = new Map()
const settingAt = (/** @type {Record<string, any>} */ at, /** @type {string} */ name) => {
  const key = JSON.stringify(at)
  if (!settingIndex.has(key)) settingIndex.set(key, settings.push({ link: name, ...at }) - 1)
  return settingIndex.get(key)
}
const side = (/** @type {{ run: string, n: number, v: number | null, ge: boolean }} */ x) => ({ run: runAt(x.run), n: x.n, v: x.v, ge: x.ge })

const ranked = new Map()
const evaluated = new Map()
let links = 0
for (const { link, facts: f } of Object.values(facts)) {
  if (!f.settings?.shape) continue
  links++
  const at = settingAt(setting(f.settings), link.name)
  for (const x of f.ranked ?? []) {
    const key = JSON.stringify([at, x.rngd.run, x.gpu.run])
    if (!ranked.has(key))
      ranked.set(key, { at, model: x.model, rngd: side(x.rngd), gpu: side(x.gpu), perBatch: x.perBatch, single: x.single, ratio: x.ratio })
  }
  for (const x of f.evaluated ?? []) {
    const key = JSON.stringify([at, x.run])
    if (!evaluated.has(key)) evaluated.set(key, [at, runAt(x.run), x.value])
  }
}
if (!ranked.size || !evaluated.size) throw new Error(`no ranked or evaluated rows in ${FACTS}`)

writeFileSync(
  OUT,
  JSON.stringify({ generated: index.generated, runs, files, settings, ranked: [...ranked.values()], evaluated: [...evaluated.values()] }) + '\n',
)
console.log(`${runs.length} runs, ${settings.length} settings, ${ranked.size} ranked pairs and ${evaluated.size} evaluated runs from ${links} links -> ${OUT}`)
