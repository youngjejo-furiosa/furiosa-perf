// Writes the hand-made text runs Explorer's slice 2 needs (plan task 1), in the results layout the other hand-made
// runs here use: baseline/<platform>/text/extra--<model>/{run.json, i<isl>-o<osl>-c<conc>/record.json}.
//
//   node tests/results-extra/make-explorer-runs.mjs      (from portal/; rewrites only the extra--explorer-* folders)
//
// Each model is one state the fixtures lack; the comment on each says which. Numbers come from one toy curve,
// tpu(c) = min(cap, 20 * sqrt(c0 / c)), where c0 is chosen so that a run's TPS per kW at SLO 20 lands near a target;
// the exact values are read back from the old viewer by scripts/explorer-old.mjs, never from this file.
// Standard library only; the same input gives the same bytes.
import { mkdirSync, rmSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'baseline')
const CONCS = [1, 2, 4, 8, 16, 32, 64]
const SERVER_KW = { RNGD: 3.0, 'RTX-PRO-6000': 6.5 }
const WATTS = { RNGD: 150, 'RTX-PRO-6000': 550 }
const STARTED = {
  '2026.3.0': '2026-09-15T03:00:00+00:00',
  '2026.4.0': '2026-11-24T03:00:00+00:00',
  '0.12.0': '2026-11-25T03:00:00+00:00',
}

/**
 * A platform: hardware product, device count, layout, backend version.
 * @typedef {{ hw: 'RNGD' | 'RTX-PRO-6000', n: number, layout?: string, ver: string }} Platform
 * @typedef {{ conc: number, tpu: number, fail?: string | true, totalNull?: boolean }} Row   fail: true = failed, no reason
 * @typedef {{ platform: Platform, shapes?: [number, number][], rows?: Row[], target?: number, noPower?: boolean, edits?: Record<number, Partial<Row>> }} RunSpec
 */

/** TPS per user at each batch, for a run whose TPS per kW at SLO 20 should land near `target`. */
function curve(/** @type {Platform} */ p, /** @type {number} */ target) {
  const c0 = (target * p.n * SERVER_KW[p.hw]) / 160 // at tpu = 20: out = 20 c0, TPS per kW = out / n * 8 / kW
  return CONCS.map((conc) => {
    const cap = 45 - 0.5 * Math.log2(conc) // falls a little at small batches, so no two batches share an x
    return { conc, tpu: Math.round(Math.min(cap, 20 * Math.sqrt(c0 / conc)) * 100) / 100 }
  })
}

const RNGD_3 = (/** @type {number} */ n) => /** @type {Platform} */ ({ hw: 'RNGD', n, ver: '2026.3.0' })
const RNGD_4 = (/** @type {number} */ n, layout = '') => /** @type {Platform} */ ({ hw: 'RNGD', n, layout, ver: '2026.4.0' })
const RTX = (/** @type {number} */ n) => /** @type {Platform} */ ({ hw: 'RTX-PRO-6000', n, ver: '0.12.0' })

/** @type {Record<string, RunSpec[]>} */
const MODELS = {
  // The design's main state: the same count on both sides (RNGD ×4, RTX PRO 6000 ×4), plus RTX PRO 6000 ×2.
  // RTX ×4 has a failed batch with a reason (b64); RTX ×2 has a failed batch with no reason (b64) and an OK batch
  // whose Total TPS is null (b8: a dash in the table, no point on a Total TPS curve; Codex 10).
  'explorer-same-count': [
    { platform: RNGD_4(4), target: 300 },
    { platform: RTX(4), target: 150, edits: { 64: { fail: 'more than 5% of requests failed' } } },
    { platform: RTX(2), target: 140, edits: { 8: { totalNull: true }, 64: { fail: true } } },
  ],
  // The two "closest" rules differ: RNGD ×4 against RTX ×2 and ×8. By difference (old Explorer) ×2; by ratio,
  // ties to the larger (RNGD vs GPU) ×8. The RNGD run records no power column at all (Output TPS / W is empty).
  'explorer-closest': [
    { platform: RNGD_4(4), target: 250, noPower: true },
    { platform: RTX(2), target: 120 },
    { platform: RTX(8), target: 110 },
  ],
  // The newest RNGD release (2026.4.0) lacks a count an older one has: 2026.3.0 has ×4 and ×8, 2026.4.0 only ×4.
  // RTX PRO 6000 ×4 is measured at 2048/128 only, so at 1024/1024 it is not a candidate, and a link ticking it
  // at 1024/1024 ticks a run with no points there (Codex 12, a tick at another shape).
  'explorer-older-count': [
    { platform: RNGD_3(4), target: 200 },
    { platform: RNGD_3(8), target: 230 },
    { platform: RNGD_4(4), target: 260 },
    { platform: RTX(2), target: 120 },
    { platform: RTX(4), target: 130, shapes: [[2048, 128]] },
  ],
  // Best per side must score layouts too (Codex 5): RNGD ×4 plain about 80, ×4 tp2-dp2 about 120, ×8 about 100 TPS
  // per kW at SLO 20, so scoring every run picks ×4 tp2-dp2 and taking the plain run per count first picks ×8.
  // RTX PRO 6000 ×1 and ×2 tie exactly (×2 is ×1 at twice the batch), so the tie goes to the smaller count.
  'explorer-best-layout': [
    { platform: RNGD_4(4), target: 80 },
    { platform: RNGD_4(4, 'tp2-dp2'), target: 120 },
    { platform: RNGD_4(8), target: 100 },
    { platform: RTX(1), target: 50 },
    { platform: RTX(2), rows: curve(RTX(1), 50).map((r) => ({ conc: r.conc * 2, tpu: r.tpu })) },
  ],
  // SLO boundaries (Codex 6). RNGD ×4 has b8 exactly at 20 TPS per user, among others. RTX ×2 has one OK batch,
  // b8, exactly at 20; every other batch failed. The old Explorer finds no value on a one-point curve, while the
  // Summary reader (tpsPerKwAtSlo) returns that point's value.
  'explorer-slo-edges': [
    {
      platform: RNGD_4(4),
      rows: [40, 36, 28, 20, 14, 9, 5].map((tpu, i) => ({ conc: /** @type {number} */ (CONCS[i]), tpu })),
    },
    {
      platform: RTX(2),
      rows: [44, 38, 30, 20, 13, 8, 4].map((tpu, i) => ({
        conc: /** @type {number} */ (CONCS[i]),
        tpu,
        ...(CONCS[i] === 8 ? {} : { fail: 'more than 5% of requests failed' }),
      })),
    },
  ],
  // No 1024/1024 at all: the shape falls back to the first in order, 128/128 (Codex 14).
  'explorer-short-shapes': [
    { platform: RNGD_4(4), target: 220, shapes: [[128, 128], [2048, 128]] },
    { platform: RTX(2), target: 110, shapes: [[128, 128], [2048, 128]] },
  ],
}

const r4 = (/** @type {number} */ v) => Math.round(v * 1e4) / 1e4
const r3 = (/** @type {number} */ v) => Math.round(v * 1e3) / 1e3

/** One point's summary, in the columns the results tree records. */
function summary(/** @type {RunSpec} */ spec, /** @type {Row} */ row, /** @type {number} */ isl, /** @type {number} */ osl, /** @type {number} */ c0) {
  const { platform: p } = spec
  const { conc, tpu } = row
  const failed = row.fail !== undefined
  const out = failed ? 0 : tpu * conc
  const ttft = 0.05 * (1 + (conc / c0) ** 2)
  /** @type {Record<string, unknown>} */
  const s = {
    'Input Tokens': isl,
    'Output Tokens': osl,
    Concurrent: conc,
    'Output Throughput(tok/s)': out,
    'Total Throughput(tok/s)': row.totalNull ? null : r3((out * (isl + osl)) / osl),
    'Request Throughput(req/s)': r4(out / osl),
    'Median TTFT(s)': r4(ttft),
    'P99 TTFT(s)': r4(ttft * 1.8),
    'Median TPOT(ms)': r3(1000 / tpu),
    'P99 TPOT(ms)': r3((1000 / tpu) * 1.3),
    'Median E2EL(s)': r3(ttft + osl / tpu),
    'P99 E2EL(s)': r3((ttft + osl / tpu) * 1.5),
    mean_power: Math.round(WATTS[p.hw] * p.n * (0.5 + 0.5 * Math.min(1, conc / (2 * c0))) * 10) / 10,
    active_s: 60 + conc * 0.5,
    completed: failed ? 0 : 4 * conc + 8,
    ok: !failed,
  }
  if (spec.noPower) delete s.mean_power
  if (typeof row.fail === 'string') s.fail_reason = row.fail
  return s
}

const platformDir = (/** @type {Platform} */ p) =>
  `${p.hw}_${p.n}${p.layout ? `-${p.layout}` : ''}_${p.hw === 'RNGD' ? 'furiosa-llm' : 'vllm'}_${p.ver}`

function write(/** @type {string} */ path, /** @type {unknown} */ data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
}

// Remove what an earlier run of this script wrote, and nothing else.
for (const platform of readdirSync(ROOT)) {
  const text = join(ROOT, platform, 'text')
  let models = []
  try {
    models = readdirSync(text)
  } catch {
    continue
  }
  for (const m of models) if (m.startsWith('extra--explorer-')) rmSync(join(text, m), { recursive: true })
}

let runs = 0
let points = 0
for (const [name, specs] of Object.entries(MODELS)) {
  const modelId = `extra/${name}`
  for (const spec of specs) {
    const p = spec.platform
    const rngd = p.hw === 'RNGD'
    const backend = rngd ? 'furiosa-llm' : 'vllm'
    const dir = join(ROOT, platformDir(p), 'text', `extra--${name}`)
    const c0 = ((spec.target ?? 100) * p.n * SERVER_KW[p.hw]) / 160
    const rows = (spec.rows ?? curve(p, /** @type {number} */ (spec.target))).map((r) => ({ ...r, ...spec.edits?.[r.conc] }))
    const shapes = spec.shapes ?? [[1024, 1024]]
    const layoutArgs = p.layout === 'tp2-dp2' ? ' --tensor-parallel-size 2 --data-parallel-size 2' : ''
    const command = rngd
      ? `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${p.n - 1}${layoutArgs} --enable-overlap-scheduling`
      : `vllm serve ${modelId} --host 0.0.0.0 --port 8000 --tensor-parallel-size ${p.n}`
    let invalid = 0
    for (const [isl, osl] of shapes) {
      for (const row of rows) {
        const s = summary(spec, row, isl, osl, c0)
        if (!s.ok) invalid++
        const point = `i${isl}-o${osl}-c${row.conc}`
        const options = { 'random-input-len': isl, 'random-output-len': osl, 'max-concurrency': row.conc, 'num-prompts': Math.max(16, 4 * row.conc) }
        write(join(dir, point, 'record.json'), {
          model: modelId,
          hardware_product: p.hw,
          backend_version: p.ver,
          point: options,
          command:
            `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
            Object.entries(options).map(([k, v]) => `--${k} ${v}`).join(' ') +
            ` --save-result --result-dir /home/bench/results/baseline/${platformDir(p)}/text/extra--${name}/${point}`,
          ok: s.ok,
          summary: s,
        })
        points++
      }
    }
    const started = /** @type {string} */ (STARTED[/** @type {keyof typeof STARTED} */ (p.ver)])
    write(join(dir, 'run.json'), {
      kind: 'baseline',
      task: 'text',
      model: modelId,
      hardware: rngd ? 'RNGD' : 'RTX',
      hardware_product: p.hw,
      num_devices: p.n,
      layout: p.layout ?? '',
      backend,
      backend_version: p.ver,
      status: 'complete',
      started,
      finished: started.replace('T03:', 'T05:'),
      client: 'vllm-bench',
      environment: {
        host: rngd
          ? { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'AMD EPYC 9354 32-Core Processor', memory_gb: 1024 }
          : { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'Intel Xeon Platinum 8480+', memory_gb: 2048 },
        devices: { count: p.n, product: p.hw, driver: rngd ? p.ver : '575.57.08', power_limit_w: rngd ? null : 550 },
      },
      server: { backend, model: modelId, port: 8000, command },
      num_points: rows.length * shapes.length,
      num_invalid: invalid,
    })
    runs++
  }
}
console.log(`make-explorer-runs: ${runs} runs, ${points} points under ${ROOT}`)
