// The sample the rack chart's rules' tests read (slice 4, plan task 4): the run files of the runs the rack links draw,
// and the old Explorer's rack facts for those links, so the tests' expected users, servers, users per server and bounds
// come from the old page (task 1's facts, read with the old usersPerRack and checked there against the bars drawn), not
// from a hand reading.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 4 --json .local/logs/s4-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-rack.sample.json:
//   generated   the index stamp the facts were read on
//   runs        the index entries of every run a rack link draws, `source` cut to the part under the results root
//   files       those runs' files, rows only
//   links       for each link with `rackview=show`: its name, old and new addresses, the old address's settings, and
//               what the old page did with it: the shape, X, the runs it drew in its order (`shown`), the run its header
//               multiple is read from (`lead`) and against (`against`), the SLO and rack power its rack column used, and
//               the rack facts (explorer-old.page.js facts4: one bar per run drawn, unrounded, null where the old
//               usersPerRack gave none; the old rack line, unrounded, with the two runs it read; the texts drawn)
//
//   node scripts/explorer-samples-s4-rack.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's4-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-rack.sample.json')

/** @type {{ explorer: { link: { name: string, old: string, new: string }, old: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))

const racks = facts.explorer.filter((f) => f.old.slice4?.rack?.shown)
if (!racks.length) throw new Error(`no rack link in ${FACTS}`)

const ids = new Set(racks.flatMap((f) => f.old.shown))
const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const runs = index.runs.filter((r) => ids.has(r.id)).map((r) => ({ ...r, source: short(r.source) }))
if (runs.length !== ids.size) throw new Error(`${ids.size - runs.length} drawn runs are not in the site's index`)

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of runs) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

const links = racks.map((f) => {
  const o = f.old
  const r = o.slice4.rack
  return {
    name: f.link.name,
    old: f.link.old,
    new: f.link.new,
    settings: Object.fromEntries(new URLSearchParams(f.link.old.split('?')[1] ?? '')),
    shape: o.shape,
    x: o.x,
    shown: o.shown,
    lead: o.lead ?? null,
    against: o.against ?? null,
    slo: r.slo,
    rackKw: r.rackKw,
    bars: r.bars,
    multiple: r.multiple ?? null,
    texts: r.texts,
  }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runs, files, links }) + '\n')
console.log(`${runs.length} runs, ${links.length} rack links -> ${OUT}`)
