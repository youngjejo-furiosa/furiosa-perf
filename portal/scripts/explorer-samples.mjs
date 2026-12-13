// The samples the number code's tests read (slice 2, plan task 2): small copies of the reference site's run files and
// the old Explorer's facts for them, so the tests' expected values come from the old page, not from a hand
// calculation.
//
// It reads the reference site (.local/site-old, from `npm run site:old`) and the old facts that
// `node scripts/explorer-old.mjs --json .local/logs/s2-task-1-explorer-old.json` wrote, and writes:
//   src/data/samples/explorer-index.sample.json   the index entries of the models the facts draw, and of one model
//                                                 with a run whose server options changed (the pool's filter)
//   src/data/samples/explorer-runs.sample.json    those runs' files, rows only (no details)
//   src/data/samples/explorer-old.sample.json     the old facts of the links that draw a pair, trimmed
//   src/data/samples/explorer-scenario.sample.json  the whole index (run summaries), featured.json, and what the old
//                                                 page resolved for every link: tasks, model list, shapes, axes, SLO,
//                                                 its candidate runs and the ones it drew (slice 2, task 3); and the
//                                                 pair the new view must draw, worked out on the old page from the
//                                                 index and the designer's answers, with Summary's scores for Best
//                                                 per side (explorer-old.page.js `expected`; slice 2, task 4)
//
// Each run's `source` is cut to the part under the results root, as slice 1's samples are: the site writes it as an
// absolute path on the machine that built it.
//
//   node scripts/explorer-samples.mjs [facts.json]
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { PORTAL, SITE_OLD } from './harness.mjs'

const FACTS = process.argv[2] ?? join(PORTAL, '.local', 'logs', 's2-task-1-explorer-old.json')
const OUT = join(PORTAL, 'src', 'data', 'samples')
// The models whose runs the facts draw, and Qwen3.6-27B-FP8 for its run with changed server options.
const MODELS = new Set([
  'gemma-4-31B-it-FP8-block',
  'explorer-same-count',
  'explorer-closest',
  'explorer-older-count',
  'explorer-best-layout',
  'explorer-slo-edges',
  'explorer-short-shapes',
  'no-client-command',
  'Qwen3.6-27B-FP8',
])

/** @type {{ link: { name: string, old: string, new: string }, old: Record<string, any>, expected?: Record<string, any> }[]} */
const facts = JSON.parse(readFileSync(FACTS, 'utf8'))
/** @type {{ generated: string, runs: { id: string, model: string, task: string, source: string }[] }} */
const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))

const short = (/** @type {string} */ src) => src.replace(/^.*?\/(results|results-extra)\//, '$1/')
const runs = index.runs.filter((r) => MODELS.has(r.model) && r.task === 'text').map((r) => ({ ...r, source: short(r.source) }))
writeFileSync(join(OUT, 'explorer-index.sample.json'), JSON.stringify({ generated: index.generated, runs }) + '\n')

/** @type {Record<string, { cols: string[], rows: unknown[][] }>} */
const files = {}
for (const r of runs) {
  if (r.model === 'Qwen3.6-27B-FP8') continue
  const file = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'runs', `${r.id}.json`), 'utf8'))
  files[r.id] = { cols: file.cols, rows: file.rows }
}
writeFileSync(join(OUT, 'explorer-runs.sample.json'), JSON.stringify(files) + '\n')

// The pool the old page drew from for a model (its candidate runs), from the links that open on that model's default.
/** @type {Record<string, { shape: string, ids: string[] }>} */
const pools = {}
for (const f of facts) {
  if (f.old.page === 'explorer' && f.old.task === 'text' && f.old.model && !pools[f.old.model] && f.old.candidates)
    pools[f.old.model] = { shape: f.old.shape, ids: f.old.candidates.map((/** @type {{ id: string }} */ c) => c.id) }
}
// Only links of the old Explorer that draw a ticked pair or a lone run (not the old default of every GPU, not the
// custom Y, not links whose ticks the new page opens in "Pick runs…"); the facts the number code computes, nothing
// about the page. A Batches table is kept once per pair, shape and setting that changes its values.
const seen = new Set()
const kept = facts
  .filter((f) => f.old.page === 'explorer' && f.old.task === 'text' && (f.old.curves ?? []).length)
  .filter((f) => f.old.address !== '#explorer' && f.old.y !== 'custom' && !/ticked/.test(f.link.name))
  .map((f) => {
    const o = f.old
    const query = new URLSearchParams(f.link.old.split('?')[1] ?? '')
    /** @type {Record<string, { rows: { batch: number, cells: { text: string, failed?: string }[] }[] }>} */
    const batches = {}
    const kw = [...query].filter(([k]) => k.startsWith('kw_') || k === 'scale').join('&')
    const key = [o.shown.join('~'), o.shape, kw].join('|')
    const keepBatches = !seen.has(key)
    seen.add(key)
    for (const [metric, table] of keepBatches ? Object.entries(o.batches ?? {}) : []) {
      batches[metric] = {
        rows: table.rows.map((/** @type {{ batch: string, cells: { text: string, failed?: string }[] }} */ row) => ({
          batch: Number(row.batch.slice(1)),
          cells: row.cells,
        })),
      }
    }
    return {
      name: f.link.name,
      settings: Object.fromEntries([...query].filter(([k]) => k !== 'on' && k !== 'vs')),
      model: o.model,
      shapes: o.shapes.map((/** @type {{ value: string }} */ s) => s.value),
      shape: o.shape,
      x: o.x,
      y: o.y,
      slo: o.tpsPerKwAtSloSlo,
      shown: o.shown,
      vs: o.vs,
      curves: o.curves.map((/** @type {{ run: string, points: [string, number, number, number][] }} */ c) => ({
        run: c.run,
        points: c.points.map(([, batch, x, y]) => [batch, x, y]),
      })),
      multiple: o.multiple ?? null,
      multipleText: o.multipleText ?? null,
      notMeasured: o.notMeasured ?? null,
      tpsPerKwAtSlo: o.tpsPerKwAtSlo,
      serverPower: o.serverPower,
      rackShown: o.rackShown ?? null,
      batches,
    }
  })
writeFileSync(join(OUT, 'explorer-old.sample.json'), JSON.stringify({ pools, links: kept }) + '\n')
// What the old page resolved for every link (slice 2, task 3): the scenario tests compare resolveScenario with it.
const featured = JSON.parse(readFileSync(join(SITE_OLD, 'featured.json'), 'utf8'))
const resolved = facts.map((f) => {
  const o = f.old
  return {
    name: f.link.name,
    old: f.link.old,
    new: f.link.new,
    page: o.page,
    tasks: o.tasks,
    task: o.task,
    // Only on the generation Explorer (Text, Image + text); Embedding and Rerank are embed.js's page.
    ...(o.models
      ? {
          models: o.models,
          model: o.model,
          shapes: o.shapes.map((/** @type {{ value: string }} */ s) => s.value),
          shape: o.shape,
          x: o.x,
          y: o.y,
          slo: o.tpsPerKwAtSloSlo,
          candidates: o.candidates.map((/** @type {{ id: string }} */ c) => c.id),
          ticked: o.candidates.filter((/** @type {{ ticked: boolean }} */ c) => c.ticked).map((/** @type {{ id: string }} */ c) => c.id),
          shown: o.shown,
        }
      : {}),
    // The pair of the new address, for the Compare rules' tests (task 4); only where the new page is Text.
    ...(f.expected?.task === 'text' && f.expected.model
      ? {
          expected: {
            shortcut: f.expected.shortcut,
            rngd: f.expected.rngd,
            rtx: f.expected.rtx,
            rngdVersion: f.expected.rngdVersion,
            rngdCounts: f.expected.rngdCounts,
            rtxVersion: f.expected.rtxVersion,
            rtxCounts: f.expected.rtxCounts,
            ...(f.expected.scores ? { scores: f.expected.scores } : {}),
          },
        }
      : {}),
  }
})
const whole = { generated: index.generated, runs: index.runs.map((r) => ({ ...r, source: short(r.source) })) }
writeFileSync(join(OUT, 'explorer-scenario.sample.json'), JSON.stringify({ featured, index: whole, links: resolved }) + '\n')
console.log(`${runs.length} index entries, ${Object.keys(files).length} run files, ${kept.length} links -> ${OUT}`)
