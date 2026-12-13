// The sample the Pick runs… rules' tests read (slice 3, plan task 6): the run files of the models the Pick runs… links
// tick, and the old Explorer's facts for those links, so the tests' expected lists, leads and multiples come from the
// old page (task 1's facts), not from a hand reading. The whole index is the Across releases sample's
// (explorer-releases.sample.json, task 4), written from the same reference site; this script checks the two agree.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 3 --json .local/logs/s3-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-picks.sample.json:
//   generated   the index stamp the facts were read on (checked against the releases sample's)
//   files       the run files (rows only) of every Text run of the models below
//   links       for each slice 3 link that is not an Across releases link: its name, old and new addresses, and what the
//               old page did with it (explorer-old.page.js): the runs it lists for ticking, in its order, each with
//               whether it was ticked (`candidates`, explorer.js:271-289); the runs it drew (`shown`); the RNGD run its
//               multiple is read from (`lead`, explorer.js:357); `vs` as asked and the run it is read against
//               (`against`, explorer.js:358); the multiple, unrounded and as written, and the "not measured" sentence
//
//   node scripts/explorer-samples-s3-picks.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's3-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-picks.sample.json')
const RELEASES = join(PORTAL, 'src', 'data', 'samples', 'explorer-releases.sample.json')

/** @type {{ explorer: { link: { name: string, old: string, new: string }, old: Record<string, any>, releasesExpected?: unknown }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, model: string, task: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const releases = JSON.parse(readFileSync(RELEASES, 'utf8'))
if (releases.index.generated !== index.generated || releases.index.runs.length !== index.runs.length) {
  throw new Error(`the releases sample (${releases.index.generated}, ${releases.index.runs.length} runs) is not of this site (${index.generated}, ${index.runs.length} runs)`)
}

const picks = facts.explorer.filter((f) => !f.releasesExpected)
if (!picks.length) throw new Error(`no Pick runs… link in ${FACTS}`)
const models = new Set(picks.map((f) => f.old.model))

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of index.runs.filter((x) => models.has(x.model) && x.task === 'text')) {
  if (releases.files[r.id]) continue // already in the releases sample
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

const links = picks.map((f) => ({
  name: f.link.name,
  old: f.link.old,
  new: f.link.new,
  model: f.old.model,
  shape: f.old.shape,
  x: f.old.x,
  y: f.old.y,
  candidates: f.old.candidates,
  shown: f.old.shown,
  lead: f.old.lead ?? null,
  vsAsked: f.old.vsAsked ?? null,
  against: f.old.against ?? null,
  multiple: f.old.multiple ?? null,
  multipleText: f.old.multipleText ?? null,
  notMeasured: f.old.notMeasured ?? null,
}))

writeFileSync(OUT, JSON.stringify({ generated: index.generated, files, links }) + '\n')
console.log(`${Object.keys(files).length} run files (besides the releases sample's), ${links.length} Pick runs… links -> ${OUT}`)
