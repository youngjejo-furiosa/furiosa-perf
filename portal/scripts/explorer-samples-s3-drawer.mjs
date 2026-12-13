// The sample the run drawer's rules' tests read (slice 3, plan task 8): for each drawer link (tests/links/drawer.txt),
// its run's row of the index and its whole run file, details included, and what the old Run details page showed for
// the same run, shape and batch (task 1's facts), so the tests' expected commands, flags and environment come from
// the old page, not from a hand reading.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 3 --json .local/logs/s3-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-drawer.sample.json:
//   generated   the index stamp the facts were read on (checked against the releases sample's)
//   runs        the index rows of the links' runs
//   files       those runs' files, details included
//   links       for each drawer link: its name, old and new addresses, and the old page's facts (explorer-old.page.js
//               readRunOld): the run, shape and asked batch; the run line; the server command as shown and as copied,
//               and its flags; the batch whose command the old page shows and that command; the command stored for the
//               exact shape and batch asked (Codex 7); its notes; and the environment as listed
//
// Each run's `source` is cut to the part under the results root, as the releases sample's are: the reference site
// records where it read each run on this machine, and the sample is committed.
//
//   node scripts/explorer-samples-s3-drawer.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's3-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-drawer.sample.json')
const RELEASES = join(PORTAL, 'src', 'data', 'samples', 'explorer-releases.sample.json')

/** @type {{ drawer: { link: { name: string, old: string, new: string }, old: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const releases = JSON.parse(readFileSync(RELEASES, 'utf8'))
if (releases.index.generated !== index.generated || releases.index.runs.length !== index.runs.length) {
  throw new Error(`the releases sample (${releases.index.generated}, ${releases.index.runs.length} runs) is not of this site (${index.generated}, ${index.runs.length} runs)`)
}
if (!facts.drawer?.length) throw new Error(`no drawer link in ${FACTS}`)

const short = (/** @type {string} */ src) => {
  const cut = src.replace(/^.*?\/(results|results-extra)\//, '$1/')
  if (/^(?:\/|~|[A-Za-z]:)/.test(cut) || cut.split(/[\\/]/).includes('..')) throw new Error(`no results root in the source ${cut}`)
  return cut
}
const ids = [...new Set(facts.drawer.map((d) => d.old.id))]
const runs = ids.map((id) => {
  const r = index.runs.find((x) => x.id === id)
  if (!r) throw new Error(`${id} is not in the reference site's index`)
  return { ...r, source: short(r.source) }
})
/** @type {Record<string, unknown>} */
const files = {}
for (const id of ids) files[id] = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${id}.json`), 'utf8'))

const links = facts.drawer.map((d) => {
  if (!d.old.found) throw new Error(`the old page found no run for "${d.link.name}"`)
  const o = d.old
  return {
    name: d.link.name,
    old: d.link.old,
    new: d.link.new,
    id: o.id,
    scen: o.scen,
    asked: o.asked ?? null,
    line: o.line,
    server: o.server ?? null,
    serverCopy: o.serverCopy ?? null,
    serverMissing: o.serverMissing ?? null,
    flags: o.flags,
    batches: o.batches,
    picked: o.picked ?? null,
    pickedCommand: o.pickedCommand ?? null,
    exact: o.exact ?? null,
    notes: o.notes,
    environment: o.environment,
    environmentMissing: o.environmentMissing ?? null,
  }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runs, files, links }) + '\n')
console.log(`${runs.length} runs, ${links.length} drawer links -> ${OUT}`)
