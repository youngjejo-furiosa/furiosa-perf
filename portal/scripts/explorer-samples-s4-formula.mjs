// The sample the formula's rules' tests read (slice 4, plan task 6): the run files of the runs the custom Y links draw,
// and the old Explorer's facts for those links, so the tests' expected values come from the old page (task 1's facts:
// the points it plotted, its Batches cells on the custom metric, its formula panel), not from a hand reading.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 4 --json .local/logs/s4-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-formula.sample.json:
//   generated   the index stamp the facts were read on
//   runs        the index entries of every run a custom link draws, `source` cut to the part under the results root
//   files       those runs' files, rows only
//   links       for each link with y=custom or table=custom: its name, old and new addresses, the old address's
//               settings, and what the old page did with it: the shape, X and Y, the runs it listed as shown in its
//               order, the points it plotted per run ([batch, x, y], unrounded), its Batches metric (key, tile,
//               heading), its Batches cells on the custom metric as written, and its formula panel (explorer-old.page.js
//               facts4: name, formula, validity line, parameters, rows with their keys and values)
//
//   node scripts/explorer-samples-s4-formula.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's4-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-formula.sample.json')

/** @type {{ explorer: { link: { name: string, old: string, new: string }, old: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))

const settingsOf = (/** @type {string} */ address) => Object.fromEntries(new URLSearchParams(address.split('?')[1] ?? ''))
const custom = facts.explorer.filter((f) => {
  const s = settingsOf(f.link.old)
  return s.y === 'custom' || s.table === 'custom'
})
if (!custom.length) throw new Error(`no custom Y link in ${FACTS}`)

const ids = new Set(custom.flatMap((f) => f.old.shown))
const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const runs = index.runs.filter((r) => ids.has(r.id)).map((r) => ({ ...r, source: short(r.source) }))
if (runs.length !== ids.size) throw new Error(`${ids.size - runs.length} drawn runs are not in the site's index`)

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of runs) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

const links = custom.map((f) => {
  const o = f.old
  /** @type {Record<string, [number, number, number][]>} */
  const plotted = {}
  for (const c of o.curves ?? []) plotted[c.run] = c.points.map((/** @type {any[]} */ p) => [p[1], p[2], p[3]])
  const table = o.batches?.custom
  return {
    name: f.link.name,
    old: f.link.old,
    new: f.link.new,
    settings: settingsOf(f.link.old),
    shape: o.shape,
    x: o.x,
    y: o.y,
    shown: o.shown,
    plotted,
    batchesMetric: o.slice4.batchesMetric,
    batchesCustom: table ? table.rows.map((/** @type {any} */ r) => ({ batch: r.batch, cells: r.cells.map((/** @type {any} */ c) => c.text) })) : null,
    formula: o.slice4.formula ?? null,
  }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runs, files, links }) + '\n')
console.log(`${runs.length} runs, ${links.length} custom Y links -> ${OUT}`)
