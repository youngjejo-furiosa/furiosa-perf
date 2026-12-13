// The sample the Across releases rules' tests read (slice 3, plan task 4): the reference site's whole index, the run
// files of the models the Across releases links draw, and the old pages' facts for those links, so the tests' expected
// figures come from the old pages (task 1's facts), not from a hand calculation. Slice 2's samples are left as they are.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 3 --json .local/logs/s3-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-releases.sample.json:
//   featured, index   featured.json and every run summary of the site (the task's releases are read across models)
//   files             the run files (rows only) of every Text run of the models below
//   links             for each Across releases link: its name and new address; the runs the view must draw and the
//                     task's releases with no such run (explorer-old.page.js `expectedReleases`); each drawn run's
//                     value at the SLO by the old Explorer's own reader on what it plotted, and the same at TPS / User
//                     where the link's X is Concurrency (Codex 6); the old Releases row and whether it is comparable
//                     (Codex 5)
//
// Each run's `source` is cut to the part under the results root, as the other samples are.
//
//   node scripts/explorer-samples-s3.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's3-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-releases.sample.json')

/** @type {{ explorer: { link: { name: string, new: string }, old: Record<string, any>, releasesExpected?: Record<string, any>, releases?: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, model: string, task: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))

const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const releaseLinks = facts.explorer.filter((f) => f.releasesExpected)
if (!releaseLinks.length) throw new Error(`no Across releases link in ${FACTS}`)
const models = new Set(releaseLinks.map((f) => f.releasesExpected?.model))

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of index.runs.filter((x) => models.has(x.model) && x.task === 'text')) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

const values = (/** @type {any} */ a) => (a ? { x: a.x, y: a.y, slo: a.slo, values: a.values.map((/** @type {any} */ v) => ({ run: v.run, value: v.value })) } : null)
const links = releaseLinks.map((f) => {
  const e = /** @type {Record<string, any>} */ (f.releasesExpected)
  const rel = f.releases
  return {
    name: f.link.name,
    new: f.link.new,
    expected: { shortcut: e.shortcut, count: e.count, runs: e.runs, versions: e.versions, missing: e.missing },
    atSlo: values(f.old.atSlo),
    atSloTpsUser: values(f.old.atSloTpsUser),
    releases: rel
      ? {
          cells: rel.raw.cells.map((/** @type {any} */ c) => ({ version: c.version, run: c.run, value: c.value, step: c.step, previous: c.previous })),
          first: rel.raw.first,
          last: rel.raw.last,
          total: rel.raw.total,
          texts: rel.raw.texts,
          comparable: rel.comparable,
        }
      : null,
  }
})

const whole = { generated: index.generated, runs: index.runs.map((r) => ({ ...r, source: short(r.source) })) }
writeFileSync(OUT, JSON.stringify({ featured, index: whole, files, links }) + '\n')
console.log(`${whole.runs.length} index entries, ${Object.keys(files).length} run files, ${links.length} Across releases links -> ${OUT}`)
