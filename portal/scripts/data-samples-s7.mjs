// The sample the Data page's rule tests read (slice 7, plan tasks 3 and 4): the reference site's index as the page reads
// it, and what the old Data page showed and saved on every link of tests/links/data.txt, as task 1's reader captured it
// from the page itself (scripts/data-old.mjs). The tests hold the new rules to these facts, and to the old data.js run in
// Node beside them (old-viewer.testing.ts, oldData), so they still stand when the old viewer leaves the repository.
//
// It reads the reference site (.local/site-old, from `npm run site:old`), the reference task 1's reader kept
// (.local/parity/data-old/facts.json and manifest.json, from `node scripts/data-old.mjs`), and the metric list's sample
// (summary-metrics.sample.json, whose run files the tests reuse), and writes src/data/samples/data-page.sample.json:
//   generated   the index stamp, which the reference's manifest must name too
//   runs        every run of the index, in its order, with the fields the page and its CSVs read (no `source`)
//   runFiles    the run files the metric list's sample lacks (cols and rows); every other run's file there is checked to
//               be the site's, so the two samples give every run's points
//   words       the old page's fixed words: title, control labels, search label and placeholder, button, totals'
//               labels, both panels' titles and lines, table heads and caption (the same on every link, checked)
//   options     each select's options as the old page offered them, [value, label] (the same on every link, checked)
//   rows        per run (by index): the old page's row for it, [10 cells, Failed colour, Details address, JSON address,
//               JSON download]; the same on every link that shows it (checked)
//   csvs        each distinct file the old page saved: [name, anchor name, size, lines, SHA-256]
//   links       per link: its name, old and new addresses, and what the old page showed at the old address: each
//               select's value and shown text, the search text, the four totals and the Failed points colour, the
//               panels with each tile's [key, name, line], the filtered runs in index order and the table's rows in
//               its order (indexes into runs), and every file it saved, [kind, raw key, index into csvs], in click order
//
//   node scripts/data-samples-s7.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'
import { DATA_OLD_DIR, readDataLinks } from './data-old.mjs'

const OUT = join(PORTAL, 'src', 'data', 'samples', 'data-page.sample.json')
const METRICS = join(PORTAL, 'src', 'data', 'samples', 'summary-metrics.sample.json')

const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const facts = JSON.parse(readFileSync(join(DATA_OLD_DIR, 'facts.json'), 'utf8'))
const manifest = JSON.parse(readFileSync(join(DATA_OLD_DIR, 'manifest.json'), 'utf8'))
const metrics = JSON.parse(readFileSync(METRICS, 'utf8'))
if (manifest.site !== index.generated) throw new Error(`the reference (${manifest.site}) is not of this site (${index.generated}): run node scripts/data-old.mjs`)

const KEEP = ['id', 'kind', 'task', 'model', 'model_id', 'hw', 'n', 'layout', 'backend', 'ver', 'date', 'flags', 'variant', 'num_points', 'failed']
const runs = index.runs.map((/** @type {any} */ r) => Object.fromEntries(KEEP.map((k) => [k, r[k]])))
const at = new Map(runs.map((/** @type {any} */ r, /** @type {number} */ i) => [r.id, i]))
const ix = (/** @type {string} */ id) => {
  const i = at.get(id)
  if (i === undefined) throw new Error(`run ${id} is not in the index`)
  return i
}

// Run files: the metric list's sample holds each one it has as the site's file; the rest go here.
/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const runFiles = {}
for (const r of runs) {
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  const mine = { cols: file.cols, rows: file.rows }
  const there = metrics.files[r.id]
  if (!there) runFiles[r.id] = mine
  else if (JSON.stringify(there) !== JSON.stringify(mine)) throw new Error(`${r.id}: the metric list's sample holds another file: regenerate it first`)
}

/** One value the same on every link, or fail. */
function same(/** @type {string} */ what, /** @type {any} */ was, /** @type {any} */ now) {
  if (was !== undefined && JSON.stringify(was) !== JSON.stringify(now)) throw new Error(`${what} differs between links`)
  return now
}

/** @type {any} */
let words
/** @type {any} */
let options
/** @type {(any[] | null)[]} */
const rows = runs.map(() => null)
/** @type {any[][]} */
const csvs = []
const csvAt = new Map()

const links = readDataLinks().map((link) => {
  const f = facts[link.name]
  if (!f || f.link.old !== link.old || f.link.new !== link.new) throw new Error(`${link.name}: no facts for this link; run node scripts/data-old.mjs`)
  const s = f.facts.shown
  const selects = s.controls.filter((/** @type {any} */ c) => c.kind === 'select')
  const search = s.controls.find((/** @type {any} */ c) => c.kind === 'search')
  words = same('the words', words, {
    title: s.title,
    labels: selects.map((/** @type {any} */ c) => c.label),
    search: { label: search.label, placeholder: search.placeholder },
    button: s.button,
    totals: s.totals.map((/** @type {any} */ t) => t.label),
    heads: s.heads,
    caption: s.caption,
    // A panel is drawn only with a tile, so its words are taken where it shows.
    ...(words?.panels ? { panels: words.panels } : {}),
  })
  if (s.panels.length) {
    const panels = Object.fromEntries(s.panels.map((/** @type {any} */ p) => [p.tiles[0].kind, { title: p.title, line: p.line }]))
    words.panels = same('the panels\' words', words.panels, { ...words.panels, ...panels })
  }
  options = same('the options', options, Object.fromEntries(selects.map((/** @type {any} */ c) => [c.key, c.options.map((/** @type {any} */ o) => [o.value, o.label])])))
  for (const r of s.rows) {
    const [details, json] = r.links
    rows[ix(r.id)] = same(`the row of ${r.id}`, rows[ix(r.id)] ?? undefined, [
      ...r.cells, r.failedColor === 'var(--fail)' ? 'fail' : r.failedColor === 'var(--faint)' ? 'faint' : r.failedColor,
      details.href, json.href, json.download,
    ])
  }
  const files = manifest.links.find((/** @type {any} */ l) => l.name === link.name)?.files
  if (!files) throw new Error(`${link.name}: no files in the reference`)
  return {
    ...link,
    values: selects.map((/** @type {any} */ c) => [c.value, c.shown]),
    search: search.value,
    totals: s.totals.map((/** @type {any} */ t) => t.value),
    failedColour: s.totals[3].color,
    panels: s.panels.map((/** @type {any} */ p) => ({ kind: p.tiles[0].kind, tiles: p.tiles.map((/** @type {any} */ t) => [t.key, t.name, t.line]) })),
    filtered: f.facts.worked.filtered.map(ix),
    sorted: s.rows.map((/** @type {any} */ r) => ix(r.id)),
    csvs: files.map((/** @type {any} */ x) => {
      const id = `${x.sha256} ${x.name} ${x.anchor}`
      if (!csvAt.has(id)) {
        csvAt.set(id, csvs.length)
        csvs.push([x.name, x.anchor, x.size, x.lines, x.sha256])
      }
      return [x.kind, x.key, csvAt.get(id)]
    }),
  }
})

const sample = { generated: index.generated, runs, runFiles, words, options, rows, csvs, links }
writeFileSync(OUT, JSON.stringify(sample) + '\n')
console.log(`${OUT.slice(PORTAL.length + 1)}: ${runs.length} runs, ${Object.keys(runFiles).length} run files, ${links.length} links, ${csvs.length} files, ${JSON.stringify(sample).length} bytes`)
