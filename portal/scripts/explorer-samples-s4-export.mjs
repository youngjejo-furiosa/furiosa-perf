// The sample the export rules' tests read (slice 4, plan task 10): the whole reference index and its featured list, so
// a test resolves each slice 4 link's scenario from its new address as the page does, and the old Explorer's file
// names for those links (task 1's facts: EXPORTS, explorer.js:447-449 and :485-486, read in the old page), so the
// expected names come from the old page, not from a hand reading.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 4 --json .local/logs/s4-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-export.sample.json:
//   generated   the index stamp the facts were read on
//   featured    the site's featured.json
//   runs        every index entry, `source` cut to the part under the results root
//   links       for each slice 4 link: its name, old and new addresses, and what the old page would name its files:
//               `main`, the curve's file as EXPORTS held it; `both`, the curve and rack file's, as EXPORTS held it
//               while the rack chart was shown, else as the old code works it out (`bothDrawn` says which); and the
//               old Batches metric's key, which the CSV's name carries
//
//   node scripts/explorer-samples-s4-export.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's4-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-export.sample.json')

/** @type {{ explorer: { link: { name: string, old: string, new: string }, old: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))

const s4 = facts.explorer.filter((f) => f.old.slice4)
if (!s4.length) throw new Error(`no slice 4 link in ${FACTS}`)

const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const runs = index.runs.map((r) => ({ ...r, source: short(r.source) }))

const links = s4.map((f) => {
  const x = f.old.slice4
  const main = x.exports?.main?.file
  if (typeof main !== 'string' || main !== x.fileExpected.main) throw new Error(`${f.link.name}: the old main file name is not as worked out`)
  const drawn = typeof x.exports?.both?.file === 'string'
  if (drawn && x.exports.both.file !== x.fileExpected.both) throw new Error(`${f.link.name}: the old combined file name is not as worked out`)
  return {
    name: f.link.name,
    old: f.link.old,
    new: f.link.new,
    main,
    both: drawn ? x.exports.both.file : x.fileExpected.both,
    bothDrawn: drawn,
    batchesKey: x.batchesMetric.key,
  }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, featured, runs, links }) + '\n')
console.log(`${runs.length} runs, ${links.length} slice 4 links (${links.filter((l) => l.bothDrawn).length} with the rack chart drawn) -> ${OUT}`)
