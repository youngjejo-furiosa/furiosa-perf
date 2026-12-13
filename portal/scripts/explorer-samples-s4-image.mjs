// The sample the Image + text rules' tests read (slice 4, plan task 8): the index entries and run files of the models
// the Image + text links draw, and the old Explorer's facts for those links, so the tests' expected image tokens, Text
// runs, shapes, "exact", names, sentences and text-only points come from the old page (task 1's facts, read with the
// old code copied from explorer.js:267-270, :328-342 and :436-441 and checked there against the chart drawn), not from
// a hand reading.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/explorer-old.mjs --slice 4 --json .local/logs/s4-task-1-explorer-old.json` wrote, and writes
// src/data/samples/explorer-image.sample.json:
//   generated   the index stamp the facts were read on
//   runs        the index entries of every run of the links' models (Text and Image + text, every kind), `source` cut
//               to the part under the results root: the Text pool a text-only run is found in, and Best per side's
//               candidates
//   files       the files of every Image + text run of those models and of every Text run a link drew a text-only
//               line from, rows only
//   links       for each Image + text link: its name, old and new addresses, the old address's settings, and what the
//               old page did with it: the shape, X, Y, the runs it drew in its order (`shown`), the run its header
//               multiple is read from (`lead`) and against (`against`), the asked `overlay`, and the Image + text
//               facts (explorer-old.page.js facts4): each listed run's image tokens, each text-only curve (its run, the
//               Text run, the target, the shape, whether exact, its name and points, unrounded), the sentences about
//               them, and the legend's text-only entries
//
//   node scripts/explorer-samples-s4-image.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's4-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'explorer-image.sample.json')

/** @type {{ explorer: { link: { name: string, old: string, new: string }, old: Record<string, any> }[] }} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, source: string, model: string, task: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))

const images = facts.explorer.filter((f) => f.old.task === 'image-text' && f.old.slice4)
if (!images.length) throw new Error(`no Image + text link in ${FACTS}`)

const models = new Set(images.map((f) => f.old.model))
const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const runs = index.runs.filter((r) => models.has(r.model) && (r.task === 'text' || r.task === 'image-text')).map((r) => ({ ...r, source: short(r.source) }))

const textRuns = new Set(images.flatMap((f) => f.old.slice4.textOnly.map((/** @type {{ textRun: string }} */ t) => t.textRun)))
const withFile = runs.filter((r) => r.task === 'image-text' || textRuns.has(r.id))
for (const id of new Set(images.flatMap((f) => f.old.shown))) {
  if (!withFile.some((r) => r.id === id)) throw new Error(`a drawn run is not in the site's index: ${id}`)
}
for (const id of textRuns) if (!withFile.some((r) => r.id === id)) throw new Error(`a Text run is not in the site's index: ${id}`)

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of withFile) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}

const links = images.map((f) => {
  const o = f.old
  const s4 = o.slice4
  return {
    name: f.link.name,
    old: f.link.old,
    new: f.link.new,
    settings: Object.fromEntries(new URLSearchParams(f.link.old.split('?')[1] ?? '')),
    model: o.model,
    shape: o.shape,
    x: o.x,
    y: o.y,
    shown: o.shown,
    lead: o.lead ?? null,
    against: o.against ?? null,
    overlay: s4.asked.overlay ?? null,
    imageTokens: s4.imageTokens.map((/** @type {{ run: string, value: number | null }} */ t) => ({ run: t.run, value: t.value })),
    textOnly: s4.textOnly,
    textOnlyNote: s4.textOnlyNote,
    legendTextOnly: s4.legendTextOnly,
  }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runs, files, links }) + '\n')
console.log(`${runs.length} runs (${Object.keys(files).length} files), ${links.length} Image + text links -> ${OUT}`)
