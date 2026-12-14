// The sample the tests of RNGD vs GPU's ranking, bars and words read (slice 5, plan task 5): for every link of
// tests/links/summary.txt, what the old page ranked, drew and wrote, as task 1's reader captured and checked it from the
// page (D105): the ranked list before Show with each side's count, unrounded value and bound and the three ratios, the
// rows after Show with their notes, value texts, multiple, bound, colour, bar lengths and tile line, the "more" step, the
// bar scale, the per-batch body (pick, heading, series, groups, legend, axis titles, empty line), the title, caption,
// how-line and key, and the empty lines. Run IDs are indexes into the reference index's runs, in its order (the same
// list as summary-pick.sample.json's `runs`, which the tests expand them with).
//
// It reads the reference site's index (.local/site-old, from `npm run site:old`) and the facts that
// `node scripts/summary-old.mjs --json .local/logs/s5-task-5-summary-old.json` wrote, and writes
// src/data/samples/summary-rank.sample.json:
//   generated, runCount   the index's stamp and its number of runs, which the tests check against the pick sample's
//   links                 per link: its name, the new address, the featured file it names, and the index of its case
//   strings               every text once (model names, notes, value texts, multiples, tiles, words)
//   cases                 each distinct result once, compact (see caseOf); what task 5 compares and nothing else.
//                         Numbers to 12 significant digits, compared within 1e-9
//
//   node scripts/summary-samples-s5-rank.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'
import { readSummaryLinks } from './summary-old.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's5-task-5-summary-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples', 'summary-rank.sample.json')

/** @type {Record<string, { facts: Record<string, any> }>} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
const runIndex = new Map(index.runs.map((r, i) => [r.id, i]))
const at = (/** @type {string} */ id) => {
  const i = runIndex.get(id)
  if (i === undefined) throw new Error(`run ${id} is not in the site's index`)
  return i
}
// Numbers to 12 significant digits (compared within 1e-9); strings once each, as indexes into `strings`.
const num = (/** @type {number | null} */ v) => (typeof v === 'number' ? Number(v.toPrecision(12)) : v)
/** @type {string[]} */
const strings = []
const stringAt = new Map()
const str = (/** @type {string | null} */ t) => {
  if (t === null || t === undefined) return null
  if (!stringAt.has(t)) stringAt.set(t, strings.push(t) - 1)
  return stringAt.get(t)
}
const side = (/** @type {any} */ x) => [at(x.run), x.n, num(x.v), x.ge ? 1 : 0]

const SETTINGS = ['task', 'shape', 'slo', 'rackKw', 'rngd', 'gpu', 'gpuHw', 'dev', 'devShown', 'metric', 'higher', 'point', 'uses', 'show', 'serverKw']

/**
 * What task 5 compares of one link's facts, compact: run IDs as indexes into the index's runs, strings into `strings`.
 *   ranked  [model, ...rngd side, ...gpu side, perBatch, single, ratio], a side being [run, n, v, ge]
 *   rows    [model, notes [[text, hint]], rngd text, gpu text, multiple, bound, accent, rngd bar, gpu bar, tile]
 * @param {Record<string, any>} f
 */
function caseOf(f) {
  const s = f.settings
  const pb = f.perBatch
  return {
    settings: Object.fromEntries(SETTINGS.map((k) => [k, s[k] === undefined ? null : s[k]])),
    empty: f.empty ?? null,
    ranked: (f.ranked ?? []).map((/** @type {any} */ x) => [str(x.model), ...side(x.rngd), ...side(x.gpu), num(x.perBatch), num(x.single), num(x.ratio)]),
    total: f.total ?? null,
    shownCount: f.shownCount ?? null,
    more: f.more ?? null,
    scale: f.scale ? [num(f.scale.maxRatio), num(f.scale.gpuLen)] : null,
    rows: (f.rows ?? []).map((/** @type {any} */ r) => [
      str(r.model), r.notes.map((/** @type {any} */ n) => [str(n.text), str(n.hint)]), str(r.rngd.text), str(r.gpu.text),
      str(r.multiple), str(r.bound), r.accent, num(r.bars.rngd), num(r.bars.gpu), str(r.tile),
    ]),
    words: f.words ? [str(f.words.title), str(f.words.caption), str(f.words.how), str(f.words.parts.servers), f.words.key.map(str)] : null,
    perBatch: pb
      ? {
          pick: str(pb.pick), heading: [str(pb.heading.name), str(pb.heading.sub)],
          series: pb.series.map((/** @type {any} */ x) => [str(x.name), at(x.run)]),
          groups: pb.groups.map((/** @type {any} */ g) => [g.conc, num(g.rngd), num(g.gpu), num(g.ratio), str(g.multiple)]),
          legend: pb.legend.map(str), axis: pb.axis.map(str), empty: str(pb.empty),
        }
      : null,
  }
}

const cases = /** @type {any[]} */ ([])
const seen = new Map()
const links = readSummaryLinks().map((link) => {
  const f = facts[link.name]?.facts
  if (!f) throw new Error(`no facts for "${link.name}" in ${FACTS}; read every link`)
  const c = caseOf(f)
  const key = JSON.stringify(c)
  if (!seen.has(key)) seen.set(key, cases.push(c) - 1)
  return { name: link.name, address: link.new, featured: link.featured, case: seen.get(key) }
})

writeFileSync(OUT, JSON.stringify({ generated: index.generated, runCount: index.runs.length, links, strings, cases }) + '\n')
console.log(`${links.length} links, ${cases.length} distinct cases -> ${OUT}`)
