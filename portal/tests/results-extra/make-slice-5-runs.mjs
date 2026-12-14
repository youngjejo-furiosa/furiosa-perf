// Writes the hand-made runs the RNGD vs GPU page's slice 5 needs (slice 5 plan, task 1; D103, D104), in the results
// layout the other hand-made runs here use: <kind>/<platform>/<task>/extra--<model>[--variant|--<name>]/{run.json,
// <point>/record.json}.
//
//   node tests/results-extra/make-slice-5-runs.mjs      (from portal/; rewrites only the extra--s5-* folders)
//
// Slice 2's runs come from make-explorer-runs.mjs (it removes only extra--explorer-* folders), slice 3's from
// make-slice-3-runs.mjs (extra--s3-*) and slice 4's from make-slice-4-runs.mjs (extra--s4-*); this script removes only
// extra--s5-* folders, under baseline/ and scenario/, for every task, so none of the four touches another's runs.
//
// Each model is one case the reference data lacks; the comment on each says which (D104's table, or the plan's Codex
// review of 14 Dec, "Codex N"). The exact values are read back from the old page by scripts/summary-old.mjs, never from
// this file. Standard library only; the same input gives the same bytes.
//
// What the site does with a run, and so what a fixture can set (furiosa_perf/reporting/site.py):
//  - The index lists runs sorted by ID, and an ID starts with "<hw>_<n>[-<layout>]_": a layout run of a hardware and
//    count ("RNGD_4-tp2-dp2_…") always sorts before its plain run ("RNGD_4_…"), since "-" sorts before "_". So a
//    fixture cannot put a layout run after its plain run in the pool (plan, builder question 2): D91's "the last
//    wins" with the layout run last stays a unit test, and here the plain run is always the later one.
//  - A run's points are its record files in path order, then sorted by concurrency (stable). A second record at one
//    concurrency goes in a folder named "<point>_2", which sorts after "<point>" ("/" before "_"): the first record is
//    the one the per-batch chart reads, the second the one the ranking reads (Codex 4).
//
// Text counts stay within ×1, ×2, ×4 and ×8, as slices 3 and 4 kept them (slice 2's checks pin RNGD's count row); only
// Embedding adds ×16, on the GPU side, for the nearest count by ratio.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PREFIX = 'extra--s5-'
const KINDS = ['baseline', 'scenario']
const CONCS = [1, 2, 4, 8, 16, 32, 64]
// 8-card server power, kW, as the old viewer has it (common.js:145), to place the toy curve near a target.
const SERVER_KW = { RNGD: 3.0, 'RTX-PRO-6000': 6.5, 'H100-80GB-HBM3': 10.2 }
const WATTS = { RNGD: 150, 'RTX-PRO-6000': 550, 'H100-80GB-HBM3': 700 }
const HARDWARE = { RNGD: 'RNGD', 'RTX-PRO-6000': 'RTX', 'H100-80GB-HBM3': 'H100' }
// When each release was measured (started, UTC); a run may name its own date (a second measurement).
const STARTED = {
  '2026.4.0': '2026-11-24T03:00:00+00:00',
  '0.11.0': '2026-10-01T03:00:00+00:00',
  '0.12.0': '2026-11-25T03:00:00+00:00',
}

/**
 * @typedef {keyof typeof SERVER_KW} Hw
 * @typedef {{ hw: Hw, n: number, layout?: string, ver: keyof typeof STARTED }} Platform
 * @typedef {{ conc: number, tpu: number, power?: number | null, again?: true }} Row
 *   power: mean_power as recorded (W), else measured; again: a second record at this concurrency (folder "<point>_2")
 * @typedef {{ isl: number, osl: number, target?: number, rows?: Row[] }} Shape
 * @typedef {{ isl: number, batch: number, concs: number[], rate: number, latency: number }} PoolShape
 *   rate: Total TPS at concurrency 1 (embedding) or pairs/s at concurrency 1 (rerank); latency: E2EL p50 at
 *   concurrency 1, in seconds
 * @typedef {{ platform: Platform, task: 'text', shapes: Shape[], kind?: 'scenario', variant?: Record<string, unknown>,
 *   started?: string, folder?: string }} TextSpec
 * @typedef {{ platform: Platform, task: 'embedding' | 'rerank', shapes: PoolShape[] }} PoolSpec
 * @typedef {TextSpec | PoolSpec} RunSpec
 */

/** TPS per user at each batch, for a run whose TPS per kW at SLO 20 should land near `target` (slices 2 to 4). */
function curve(/** @type {Platform} */ p, /** @type {number} */ target, concs = CONCS) {
  const c0 = (target * p.n * SERVER_KW[p.hw]) / 160
  return concs.map((conc) => {
    const cap = 45 - 0.5 * Math.log2(conc)
    return { conc, tpu: Math.round(Math.min(cap, 20 * Math.sqrt(c0 / conc)) * 100) / 100 }
  })
}
/** Explicit speeds per user, one per batch of CONCS. */
const speeds = (/** @type {number[]} */ tpus) => tpus.map((tpu, i) => ({ conc: /** @type {number} */ (CONCS[i]), tpu }))

const RNGD = (/** @type {number} */ n, layout = '') => /** @type {Platform} */ ({ hw: 'RNGD', n, layout, ver: '2026.4.0' })
const RTX = (/** @type {number} */ n) => /** @type {Platform} */ ({ hw: 'RTX-PRO-6000', n, ver: '0.12.0' })
const H100 = (/** @type {number} */ n, /** @type {'0.11.0' | '0.12.0'} */ ver) => /** @type {Platform} */ ({ hw: 'H100-80GB-HBM3', n, ver })
const AT = (/** @type {number} */ target, isl = 1024, osl = 1024) => ({ isl, osl, target })

/** @type {Record<string, RunSpec[]>} */
const MODELS = {
  // D104, D91: a count picked from a run without the shape. RNGD ×8 measured only 128/128; RNGD ×4 and RTX PRO 6000 ×8
  // and ×4 measured 1024/1024. Counts are collected from every RNGD run, whatever its shape (summary.js:59), so "Same as
  // RNGD" at 1024/1024 takes RNGD ×8 (its largest count the GPU also measured), which has no point there: the model
  // drops. With dev=4 it is ranked.
  's5-other-shape': [
    { platform: RNGD(8), task: 'text', shapes: [AT(230, 128, 128)] },
    { platform: RNGD(4), task: 'text', shapes: [AT(220), AT(240, 128, 128)] },
    { platform: RTX(8), task: 'text', shapes: [AT(110)] },
    { platform: RTX(4), task: 'text', shapes: [AT(105)] },
  ],
  // Codex 1: a later run whose metric is null leaves the earlier result in place. RNGD ×4 tp2-dp2 measured 1024/1024;
  // the plain RNGD ×4 run, later in the pool, measured only 128/128, so its metric at 1024/1024 is null and the layout
  // run's value is the one ranked.
  's5-null-last': [
    { platform: RNGD(4, 'tp2-dp2'), task: 'text', shapes: [AT(210)] },
    { platform: RNGD(4), task: 'text', shapes: [AT(200, 128, 128)] },
    { platform: RTX(4), task: 'text', shapes: [AT(100)] },
  ],
  // Codex 1: a result of zero is a result. The plain RNGD ×4 run, later in the pool, never reaches SLO 20 (TPS per kW
  // gives { v: 0 }, users 0), so it replaces the layout run's value: the row has no multiple on the SLO metrics. On
  // Output TPS the plain run's peak is the value.
  's5-zero-last': [
    { platform: RNGD(4, 'tp2-dp2'), task: 'text', shapes: [AT(215)] },
    { platform: RNGD(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: speeds([19, 18, 17, 15, 12, 9, 6]) }] },
    { platform: RTX(4), task: 'text', shapes: [AT(100)] },
  ],
  // D104: a point metric whose two runs share no batch. RNGD ×4 measured b1, b4, b16, b64; RTX PRO 6000 ×4 b2, b8, b32.
  // The per-batch ratio has no pair, so the single-value ratio is ranked (summary.js:92-93). The batch-1 metrics drop
  // the model (the GPU has no b1).
  's5-no-shared-batch': [
    { platform: RNGD(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: curve(RNGD(4), 210, [1, 4, 16, 64]) }] },
    { platform: RTX(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: curve(RTX(4), 100, [2, 8, 32]) }] },
  ],
  // Codex 4: a repeated concurrency, and pairs that are not both above zero. RNGD ×4 recorded b8 twice, the second
  // time 30 % faster: the per-batch chart reads the first record (common.js:338), the ranking the last
  // (Object.fromEntries, common.js:443). RNGD's power is recorded as 0 at b1 and b2 and missing (null) at b4, so on
  // Output TPS / W those batches have no value and only b8 to b32 form pairs.
  's5-batch-pairs': [
    {
      platform: RNGD(4),
      task: 'text',
      shapes: [{
        isl: 1024,
        osl: 1024,
        rows: [
          ...curve(RNGD(4), 220).map((r) => (r.conc <= 2 ? { ...r, power: 0 } : r.conc === 4 ? { ...r, power: null } : r)),
          { conc: 8, tpu: Math.round((/** @type {Row} */ (curve(RNGD(4), 220)[3])).tpu * 1.3 * 100) / 100, again: /** @type {true} */ (true) },
        ],
      }],
    },
    { platform: RTX(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: curve(RTX(4), 100, [1, 2, 4, 8, 16, 32]) }] },
  ],
  // Codex 4: no usable pair, so the fallback. RNGD ×4 recorded power only at b64, which the GPU did not measure: every
  // shared batch lacks RNGD's Output TPS / W, the per-batch ratio is null, and the peak values are ranked.
  's5-no-pairs': [
    { platform: RNGD(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: curve(RNGD(4), 205).map((r) => (r.conc === 64 ? r : { ...r, power: 0 })) }] },
    { platform: RTX(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: curve(RTX(4), 100, [1, 2, 4, 8, 16, 32]) }] },
  ],
  // Codex 4: equal multiples sort by name (summary.js:96, localeCompare). The two models are measured alike, so every
  // ratio is equal to the last bit. The index lists "s5-tie-Z" first (IDs sort "Z" before "a"); by name "s5-tie-a" comes
  // first, so the order shown is the name order only if the tie is broken by name.
  's5-tie-Z': [
    { platform: RNGD(4), task: 'text', shapes: [AT(225)] },
    { platform: RTX(4), task: 'text', shapes: [AT(100)] },
  ],
  's5-tie-a': [
    { platform: RNGD(4), task: 'text', shapes: [AT(225)] },
    { platform: RTX(4), task: 'text', shapes: [AT(100)] },
  ],
  // Codex 8: under "H100 · newest per model" each model's version is chosen before a count asked by hand. H100 0.12.0
  // measured ×8, 0.11.0 ×4. With dev=4 the newest version, 0.12.0, has no ×4 run: the model drops (0.11.0 is not
  // brought back). With "Same as RNGD": RNGD ×8 against H100 ×8.
  's5-newest-ver': [
    { platform: RNGD(8), task: 'text', shapes: [AT(230)] },
    { platform: RNGD(4), task: 'text', shapes: [AT(220)] },
    { platform: H100(8, '0.12.0'), task: 'text', shapes: [AT(90)] },
    { platform: H100(4, '0.11.0'), task: 'text', shapes: [AT(80)] },
  ],
  // Codex 8: the newest version per model is the newest that measured the shape (summary.js:55-57). H100 0.12.0 ×4
  // measured only 128/128; 0.11.0 ×4 measured 1024/1024. At 1024/1024 "H100 · newest per model" draws 0.11.0, with the
  // older-version note; at 128/128, 0.12.0. The exact platform H100 0.12.0 is not filtered by shape: its run is in the
  // pool at 1024/1024 with no point there, and the model drops.
  's5-newest-shape': [
    { platform: RNGD(4), task: 'text', shapes: [AT(210), AT(230, 128, 128)] },
    { platform: H100(4, '0.12.0'), task: 'text', shapes: [AT(95, 128, 128)] },
    { platform: H100(4, '0.11.0'), task: 'text', shapes: [AT(85)] },
  ],
  // Codex 8: variants and other kinds are left out before the newest of each measurement is kept. RNGD ×4 was measured
  // twice as configured (the newer run, 22 Nov, is the one compared), and later still with a server option changed
  // (a variant) and as a run of another kind (scenario), each much faster: neither may replace the baseline. Every date
  // is before the reference data's newest (25 Nov), so "data as of" on every page stays as it was.
  's5-dedup': [
    { platform: RNGD(4), task: 'text', shapes: [AT(170)], started: '2026-11-18T03:00:00+00:00', folder: 'first' },
    { platform: RNGD(4), task: 'text', shapes: [AT(200)], started: '2026-11-22T03:00:00+00:00' },
    { platform: RNGD(4), task: 'text', shapes: [AT(320)], started: '2026-11-23T03:00:00+00:00', variant: { 'max-num-seqs': 32 } },
    { platform: RNGD(4), task: 'text', shapes: [AT(340)], started: '2026-11-23T03:00:00+00:00', kind: 'scenario' },
    { platform: RTX(4), task: 'text', shapes: [AT(100)] },
  ],
  // D104: Embedding with several counts on both sides (the reference data has one per side). At 512/0#1 RNGD measured
  // ×2, ×4 and ×8, RTX PRO 6000 ×1 and ×16: no count is shared, so "Same as RNGD" takes RNGD's largest, ×8, against the
  // GPU's count nearest by ratio, ×16 (nearest by difference would be ×1; summary.js:70-71). dev=best, which the old
  // page applies on Embedding by the shown metric (summary.js:73-77), takes the highest value even of a latency.
  // RTX PRO 6000 ×1 also measured 256/0#4, which no RNGD run did: at that shape the page says "No RNGD results for this
  // task." RTX PRO 6000 ×2 measured only 512/0#16.
  's5-embed': [
    { platform: RNGD(2), task: 'embedding', shapes: [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 30000, latency: 0.004 }, { isl: 512, batch: 16, concs: [1, 4, 16], rate: 52000, latency: 0.09 }] },
    { platform: RNGD(4), task: 'embedding', shapes: [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 52000, latency: 0.0035 }, { isl: 512, batch: 16, concs: [1, 4, 16], rate: 90000, latency: 0.08 }] },
    { platform: RNGD(8), task: 'embedding', shapes: [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 80000, latency: 0.0045 }] },
    { platform: RTX(1), task: 'embedding', shapes: [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 26000, latency: 0.003 }, { isl: 256, batch: 4, concs: [1, 4, 16], rate: 21000, latency: 0.006 }] },
    { platform: RTX(2), task: 'embedding', shapes: [{ isl: 512, batch: 16, concs: [1, 4, 16], rate: 70000, latency: 0.07 }] },
    { platform: RTX(16), task: 'embedding', shapes: [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 150000, latency: 0.0028 }] },
  ],
  // Rerank with several counts on both sides (Codex 9). "Same as RNGD" takes ×2 on both sides (RNGD's largest count the
  // GPU also measured); dev=best takes RNGD ×4 and RTX PRO 6000 ×2, so the same-address link and the one read at
  // "Same as RNGD" differ.
  's5-rerank': [
    { platform: RNGD(2), task: 'rerank', shapes: [{ isl: 512, batch: 10, concs: [1, 4, 16], rate: 120, latency: 0.09 }] },
    { platform: RNGD(4), task: 'rerank', shapes: [{ isl: 512, batch: 10, concs: [1, 4, 16], rate: 210, latency: 0.07 }] },
    { platform: RTX(1), task: 'rerank', shapes: [{ isl: 512, batch: 10, concs: [1, 4, 16], rate: 80, latency: 0.11 }] },
    { platform: RTX(2), task: 'rerank', shapes: [{ isl: 512, batch: 10, concs: [1, 4, 16], rate: 150, latency: 0.08 }] },
  ],
  // Slice 5 task 9: a per-batch chart of one batch, compared with the old page (task 8 found no reference link with
  // one). Both sides measured only b1, at 128/0#1, which only bge-m3 also measured and no link read before, so the other
  // links keep their models; and Embedding, which Explorer does not draw (D13), leaves Explorer's fact record as it is.
  's5-one-batch': [
    { platform: RNGD(4), task: 'embedding', shapes: [{ isl: 128, batch: 1, concs: [1], rate: 24000, latency: 0.002 }] },
    { platform: RTX(1), task: 'embedding', shapes: [{ isl: 128, batch: 1, concs: [1], rate: 20000, latency: 0.0021 }] },
  ],
}

const r4 = (/** @type {number} */ v) => Math.round(v * 1e4) / 1e4
const r3 = (/** @type {number} */ v) => Math.round(v * 1e3) / 1e3

/** One Text point's summary, in the columns the results tree records (as make-slice-4-runs.mjs writes them). */
function textSummary(/** @type {Platform} */ p, /** @type {Shape} */ shape, /** @type {Row} */ row, /** @type {number} */ c0) {
  const { isl, osl } = shape
  const { conc, tpu } = row
  const out = r3(tpu * conc)
  const ttft = 0.05 * (1 + (conc / c0) ** 2)
  const watts = Math.round(WATTS[p.hw] * p.n * (0.5 + 0.5 * Math.min(1, conc / (2 * c0))) * 10) / 10
  return {
    'Input Tokens': isl,
    'Output Tokens': osl,
    Concurrent: conc,
    'Output Throughput(tok/s)': out,
    'Total Throughput(tok/s)': r3((out * (isl + osl)) / osl),
    'Request Throughput(req/s)': r4(out / osl),
    'Median TTFT(s)': r4(ttft),
    'P99 TTFT(s)': r4(ttft * 1.8),
    'Median TPOT(ms)': r3(1000 / tpu),
    'P99 TPOT(ms)': r3((1000 / tpu) * 1.3),
    'Median E2EL(s)': r3(ttft + osl / tpu),
    'P99 E2EL(s)': r3((ttft + osl / tpu) * 1.5),
    mean_power: row.power === undefined ? watts : row.power,
    active_s: 60 + conc * 0.5,
    completed: 4 * conc + 8,
    ok: true,
  }
}

/** One Embedding or Rerank point's summary, in the columns the reference data's bge runs record. */
function poolSummary(/** @type {'embedding' | 'rerank'} */ task, /** @type {Platform} */ p, /** @type {PoolShape} */ s, /** @type {number} */ conc) {
  // Throughput grows with concurrency and levels off; latency grows slowly.
  const gain = Math.min(conc, 1 + 3 * Math.log2(conc))
  const rate = s.rate * gain
  const latency = s.latency * (1 + 0.15 * Math.log2(conc))
  // Embedding: tokens/s counted by the server, texts/s; rerank: no token count, pairs/s.
  const total = task === 'embedding' ? r3(rate) : 0
  const seq = task === 'embedding' ? r3(rate / s.isl) : r3(rate)
  return {
    'Input Tokens': s.isl,
    'Output Tokens': 0,
    Concurrent: conc,
    'Inputs per Request': s.batch,
    'Output Throughput(tok/s)': 0,
    'Total Throughput(tok/s)': total,
    'Sequence Throughput(seq/s)': seq,
    'Request Throughput(req/s)': r3(seq / s.batch),
    'Median E2EL(s)': r4(latency),
    'P99 E2EL(s)': r4(latency * 1.7),
    active_s: 30.0,
    completed: 100,
    ok: true,
    mean_power: Math.round(WATTS[p.hw] * p.n * 0.8 * 10) / 10,
  }
}

const isRngd = (/** @type {Platform} */ p) => p.hw === 'RNGD'
const platformDir = (/** @type {Platform} */ p) => `${p.hw}_${p.n}${p.layout ? `-${p.layout}` : ''}_${isRngd(p) ? 'furiosa-llm' : 'vllm'}_${p.ver}`

function write(/** @type {string} */ path, /** @type {unknown} */ data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
}

// Remove what an earlier run of this script wrote, and nothing else: extra--s5-* folders, any kind, any task.
for (const kind of KINDS) {
  let platforms = []
  try {
    platforms = readdirSync(join(HERE, kind))
  } catch {
    continue
  }
  for (const platform of platforms) {
    let tasks = []
    try {
      tasks = readdirSync(join(HERE, kind, platform))
    } catch {
      continue
    }
    for (const task of tasks) {
      let models = []
      try {
        models = readdirSync(join(HERE, kind, platform, task))
      } catch {
        continue
      }
      for (const m of models) if (m.startsWith(PREFIX)) rmSync(join(HERE, kind, platform, task, m), { recursive: true })
    }
  }
}

let runs = 0
let points = 0
for (const [name, specs] of Object.entries(MODELS)) {
  const modelId = `extra/${name}`
  for (const spec of specs) {
    const p = spec.platform
    const rngd = isRngd(p)
    const backend = rngd ? 'furiosa-llm' : 'vllm'
    const text = spec.task === 'text' ? /** @type {TextSpec} */ (spec) : null
    const kind = text?.kind ?? 'baseline'
    const started = text?.started ?? /** @type {string} */ (STARTED[p.ver])
    const folder = `extra--${name}${text?.variant ? '--variant' : ''}${text?.kind ? `--${text.kind}` : ''}${text?.folder ? `--${text.folder}` : ''}`
    const dir = join(HERE, kind, platformDir(p), spec.task, folder)
    const layoutArgs = p.layout === 'tp2-dp2' ? ' --tensor-parallel-size 2 --data-parallel-size 2' : ''
    const variantArgs = Object.entries(text?.variant ?? {}).map(([k, v]) => ` --${k} ${JSON.stringify(v)}`).join('')
    const command = rngd
      ? `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${p.n - 1}${layoutArgs} --enable-overlap-scheduling${variantArgs}`
      : `vllm serve ${modelId} --host 0.0.0.0 --port 8000 --tensor-parallel-size ${p.n}${variantArgs}`
    let count = 0
    /** @type {{ point: string, options: Record<string, unknown>, summary: Record<string, unknown> }[]} */
    const records = []
    if (text) {
      for (const shape of text.shapes) {
        const c0 = ((shape.target ?? 100) * p.n * SERVER_KW[p.hw]) / 160
        const rows = shape.rows ?? curve(p, /** @type {number} */ (shape.target))
        for (const row of rows) {
          const point = `i${shape.isl}-o${shape.osl}-c${row.conc}${row.again ? '_2' : ''}`
          const options = { 'random-input-len': shape.isl, 'random-output-len': shape.osl, 'max-concurrency': row.conc, 'num-prompts': Math.max(16, 4 * row.conc) }
          records.push({ point, options, summary: textSummary(p, shape, row, c0) })
        }
      }
    } else {
      const pool = /** @type {PoolSpec} */ (spec)
      for (const s of pool.shapes) {
        for (const conc of s.concs) {
          const point = `i${s.isl}-b${s.batch}-c${conc}`
          const options = { 'random-input-len': s.isl, 'random-batch-size': s.batch, 'max-concurrency': conc, 'num-prompts': Math.max(16, 4 * conc) }
          records.push({ point, options, summary: poolSummary(pool.task, p, s, conc) })
        }
      }
    }
    for (const r of records) {
      write(join(dir, r.point, 'record.json'), {
        model: modelId,
        hardware_product: p.hw,
        backend_version: p.ver,
        point: r.options,
        command:
          `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
          Object.entries(r.options).map(([k, v]) => `--${k} ${v}`).join(' ') +
          ` --save-result --result-dir /home/bench/results/${kind}/${platformDir(p)}/${spec.task}/${folder}/${r.point}`,
        ok: true,
        summary: r.summary,
      })
      points++
      count++
    }
    write(join(dir, 'run.json'), {
      kind,
      task: spec.task,
      model: modelId,
      hardware: HARDWARE[p.hw],
      hardware_product: p.hw,
      num_devices: p.n,
      layout: p.layout ?? '',
      backend,
      backend_version: p.ver,
      ...(text?.variant ? { variant: text.variant } : {}),
      status: 'complete',
      started,
      finished: started.replace('T03:', 'T05:'),
      client: 'vllm-bench',
      environment: {
        host: rngd
          ? { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'AMD EPYC 9354 32-Core Processor', memory_gb: 1024 }
          : { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'Intel Xeon Platinum 8480+', memory_gb: 2048 },
        devices: { count: p.n, product: p.hw, driver: rngd ? p.ver : '575.57.08', power_limit_w: rngd ? null : WATTS[p.hw] },
      },
      server: { backend, model: modelId, port: 8000, command },
      num_points: count,
      num_invalid: 0,
    })
    runs++
  }
}
console.log(`make-slice-5-runs: ${runs} runs, ${points} points under ${HERE}`)
