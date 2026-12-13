// Writes the hand-made text runs Explorer's slice 3 needs (slice 3 plan, task 1; D50), in the results layout the other
// hand-made runs here use: baseline/<platform>/text/extra--<model>[--<date>]/{run.json, i<isl>-o<osl>-c<conc>/record.json}.
//
//   node tests/results-extra/make-slice-3-runs.mjs      (from portal/; rewrites only the extra--s3-* folders)
//
// Slice 2's runs come from make-explorer-runs.mjs, which removes only extra--explorer-* folders; this script removes only
// extra--s3-* folders, so neither touches the other's runs and slice 2's bytes stay as they are.
//
// Each model is one group of states the fixtures lack; the comment on each says which (and which Codex finding of
// 13 Dec it serves). Numbers come from the same toy curve as slice 2's, tpu(c) = min(cap, 20 * sqrt(c0 / c)), with c0
// chosen so that a run's TPS per kW at SLO 20 lands near a target. The exact values are read back from the old viewer
// by scripts/explorer-old.mjs, never from this file. Standard library only; the same input gives the same bytes.
import { mkdirSync, rmSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'baseline')
const PREFIX = 'extra--s3-'
const CONCS = [1, 2, 4, 8, 16, 32, 64]
// 8-card server power, kW, as the old viewer has it (common.js:145), to place the toy curve near a target. MI300X has
// no figure there (family "other"): 8 is used only to shape its curve; the pages draw no TPS per kW for it (Codex 16).
const SERVER_KW = { RNGD: 3.0, 'RTX-PRO-6000': 6.5, 'RTX-4090': 6.5, 'H100-80GB-HBM3': 10.2, H200: 10.2, MI300X: 8.0 }
const WATTS = { RNGD: 150, 'RTX-PRO-6000': 550, 'RTX-4090': 450, 'H100-80GB-HBM3': 700, H200: 700, MI300X: 750 }
// The `hardware` field of run.json; the site reads `hardware_product` first (site.py load_run).
const HARDWARE = { RNGD: 'RNGD', 'RTX-PRO-6000': 'RTX', 'RTX-4090': 'RTX', 'H100-80GB-HBM3': 'H100', H200: 'H200', MI300X: 'MI300X' }
// When each release was measured (started, UTC); a run may name its own date (a second measurement).
const STARTED = {
  '2026.2.0': '2026-07-14T03:00:00+00:00',
  '2026.3.0b1': '2026-08-04T03:00:00+00:00',
  '2026.3.0b3': '2026-08-25T03:00:00+00:00',
  '2026.3.0': '2026-09-15T03:00:00+00:00',
  '2026.4.0': '2026-11-24T03:00:00+00:00',
  '0.11.0': '2026-10-01T03:00:00+00:00',
  '0.12.0': '2026-11-25T03:00:00+00:00',
}

/**
 * A platform: hardware product, device count, layout, backend version.
 * @typedef {keyof typeof SERVER_KW} Hw
 * @typedef {{ hw: Hw, n: number, layout?: string, ver: keyof typeof STARTED }} Platform
 * @typedef {{ conc: number, tpu: number, fail?: string | true }} Row   fail: true = failed, no reason
 * @typedef {{ platform: Platform, rows?: Row[], target?: number, edits?: Record<number, Partial<Row>>,
 *   variant?: Record<string, unknown>, started?: string, noCommand?: number[] | 'all' }} RunSpec
 *   variant: the run's --server-arg options (a changed-option run); started: another measurement's date;
 *   noCommand: batches whose record.json keeps no client command ('all': none does)
 */

/** TPS per user at each batch, for a run whose TPS per kW at SLO 20 should land near `target`. */
function curve(/** @type {Platform} */ p, /** @type {number} */ target) {
  const c0 = (target * p.n * SERVER_KW[p.hw]) / 160 // at tpu = 20: out = 20 c0, TPS per kW = out / n * 8 / kW
  return CONCS.map((conc) => {
    const cap = 45 - 0.5 * Math.log2(conc) // falls a little at small batches, so no two batches share an x
    return { conc, tpu: Math.round(Math.min(cap, 20 * Math.sqrt(c0 / conc)) * 100) / 100 }
  })
}
/** Explicit speeds per user, one per batch of CONCS. */
const speeds = (/** @type {number[]} */ tpus) => tpus.map((tpu, i) => ({ conc: /** @type {number} */ (CONCS[i]), tpu }))

const RNGD = (/** @type {Platform['ver']} */ ver, /** @type {number} */ n, layout = '') => /** @type {Platform} */ ({ hw: 'RNGD', n, layout, ver })
const GPU = (/** @type {Hw} */ hw, /** @type {number} */ n, /** @type {Platform['ver']} */ ver = '0.12.0') => /** @type {Platform} */ ({ hw, n, ver })
const RTX = (/** @type {number} */ n) => GPU('RTX-PRO-6000', n)
// A curve that never reaches 20 TPS per user: Summary's reader gives 0 there, so the old Releases page drops the
// release (releases.js:46, Codex 5), and Explorer's reader finds no value.
const BELOW_SLO = speeds([19, 18, 16.5, 14, 11, 8, 5])

/** @type {Record<string, RunSpec[]>} */
const MODELS = {
  // Across releases, the main case (D36-D39): five RNGD releases at ×4, two of them pre-releases (b1, b3), so version
  // order is not text order (2026.3.0b1 < 2026.3.0b3 < 2026.3.0). 2026.3.0b3's curve does not reach SLO 20: Explorer
  // has no value for it, and the old Releases page drops it (a zero-valued release, Codex 5). 2026.3.0 and 2026.4.0
  // nearly coincide (about 1.01×). The count row offers the newest release's counts: ×4 (five releases, the default
  // under Same count) and ×8 (one release; Best per side picks it, so the shortcuts give different counts; four
  // releases of the task have no ×8 run: "the three newest named, then and 1 earlier release"). The task's releases
  // are 2026.2.0 to 2026.4.0 with both pre-releases.
  // No count here (or in any model below) is outside the ×1, ×2, ×4 and ×8 the fixtures already have for RNGD and
  // RTX PRO 6000: the count rows offer every count of the task (D20), and slice 2's checks pin that row.
  's3-releases': [
    { platform: RNGD('2026.2.0', 4), target: 200 },
    { platform: RNGD('2026.3.0b1', 4), target: 222 },
    { platform: RNGD('2026.3.0b3', 4), rows: BELOW_SLO },
    { platform: RNGD('2026.3.0', 4), target: 250 },
    { platform: RNGD('2026.4.0', 4), target: 252 },
    { platform: RNGD('2026.4.0', 8), target: 285 },
    { platform: RTX(2), target: 130 },
  ],
  // Across releases with two releases, both measured at the SLO: one change figure.
  's3-releases-two': [
    { platform: RNGD('2026.3.0', 4), target: 230 },
    { platform: RNGD('2026.4.0', 4), target: 245 },
    { platform: RTX(2), target: 130 },
  ],
  // Across releases with layouts (Codex 5). 2026.2.0 has only a layout run at ×4 (slice 2's answer 6 draws the first
  // layout where a count has no plain run). 2026.3.0 has a plain run that does not reach SLO 20 and a layout run that
  // does: D36 draws the plain run (no change figure "from" 2026.3.0: the previous release was not measured at the
  // SLO), while the old Releases page skips the plain run's zero and fills 2026.3.0's cell from the layout run.
  's3-releases-layout': [
    { platform: RNGD('2026.2.0', 4, 'tp2-dp2'), target: 190 },
    { platform: RNGD('2026.3.0', 4), rows: BELOW_SLO },
    { platform: RNGD('2026.3.0', 4, 'tp2-dp2'), target: 240 },
    { platform: RNGD('2026.4.0', 4), target: 260 },
    { platform: RTX(2), target: 130 },
  ],
  // The newest release is not measured at the SLO by Explorer's reader, which needs two points, while Summary's reader
  // gives a value (Codex 5): its one OK batch, b8, is exactly at 20 TPS per user; every other batch failed.
  's3-releases-one-point': [
    { platform: RNGD('2026.3.0', 4), target: 220 },
    {
      platform: RNGD('2026.4.0', 4),
      rows: speeds([44, 38, 30, 20, 13, 8, 4]).map((r) => (r.conc === 8 ? r : { ...r, fail: 'more than 5% of requests failed' })),
    },
    { platform: RTX(2), target: 130 },
  ],
  // Pick runs… (D40-D44). Four hardware: RNGD, H100, H200 and RTX PRO 6000, with H100 ×1 and RTX PRO 6000 ×2 apart at
  // the SLO, so a reference that is the second GPU in list order gives another multiple than the first (Codex 14).
  // RNGD ×2 is only on 2026.3.0: ticked with ×4 on 2026.4.0, the lead is an older release at a smaller count.
  // RNGD ×4 on 2026.4.0 is measured twice, on 10 and 24 Nov: the older run stays in the index and leaves the pool, and
  // the two have the same name (Codex 15). At ×4 on 2026.4.0 there is also a layout run (tp2-dp2) and a changed-option
  // run with the same layout (max-num-seqs=64): the layout pair has the same hardware, count, layout and version
  // (Codex 15). The changed-option run's ID sorts before the plain ×4 run in the index, but the old list puts it after
  // (explorer.js:249-252, 276: the pool first, then the changed-option runs, then a stable sort), and its throughput
  // differs, so ticking those two tells the old lead from an index-order one (Codex 9).
  's3-picks': [
    { platform: RNGD('2026.3.0', 2), target: 180 },
    { platform: RNGD('2026.4.0', 4), target: 240, started: '2026-11-10T03:00:00+00:00' },
    { platform: RNGD('2026.4.0', 4), target: 260 },
    { platform: RNGD('2026.4.0', 4, 'tp2-dp2'), target: 300 },
    { platform: RNGD('2026.4.0', 4, 'tp2-dp2'), target: 330, variant: { 'max-num-seqs': 64 } },
    { platform: GPU('H100-80GB-HBM3', 1), target: 85 },
    { platform: GPU('H200', 1), target: 105 },
    { platform: RTX(1), target: 120 },
    { platform: RTX(2), target: 140 },
  ],
  // Hardware named as written (D48): an RTX card that is not RTX PRO 6000 (RTX 4090, on an older vLLM, so the "rtx"
  // family's newest version here is still RTX PRO 6000's) and a hardware of no known family (MI300X). MI300X has no
  // server power, so it has no TPS per kW curve: ticked, it draws nothing on that metric (Codex 16).
  's3-odd-hardware': [
    { platform: RNGD('2026.4.0', 4), target: 250 },
    { platform: RTX(2), target: 130 },
    { platform: GPU('RTX-4090', 1, '0.11.0'), target: 70 },
    { platform: GPU('MI300X', 1), target: 110 },
  ],
  // Commands for the drawer (Codex 7): RNGD ×4 recorded a client command for b1-b32 but not for b64, which has its
  // numbers; RTX PRO 6000 ×2 recorded no client command at any batch.
  's3-commands': [
    { platform: RNGD('2026.4.0', 4), target: 250, noCommand: [64] },
    { platform: RTX(2), target: 130, noCommand: 'all' },
  ],
}

const r4 = (/** @type {number} */ v) => Math.round(v * 1e4) / 1e4
const r3 = (/** @type {number} */ v) => Math.round(v * 1e3) / 1e3

/** One point's summary, in the columns the results tree records (as make-explorer-runs.mjs writes them). */
function summary(/** @type {Platform} */ p, /** @type {Row} */ row, /** @type {number} */ isl, /** @type {number} */ osl, /** @type {number} */ c0) {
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
    'Total Throughput(tok/s)': r3((out * (isl + osl)) / osl),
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
  if (typeof row.fail === 'string') s.fail_reason = row.fail
  return s
}

const isRngd = (/** @type {Platform} */ p) => p.hw === 'RNGD'
const platformDir = (/** @type {Platform} */ p) => `${p.hw}_${p.n}${p.layout ? `-${p.layout}` : ''}_${isRngd(p) ? 'furiosa-llm' : 'vllm'}_${p.ver}`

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
  for (const m of models) if (m.startsWith(PREFIX)) rmSync(join(text, m), { recursive: true })
}

let runs = 0
let points = 0
for (const [name, specs] of Object.entries(MODELS)) {
  const modelId = `extra/${name}`
  for (const spec of specs) {
    const p = spec.platform
    const rngd = isRngd(p)
    const backend = rngd ? 'furiosa-llm' : 'vllm'
    const started = spec.started ?? /** @type {string} */ (STARTED[p.ver])
    // A second measurement of the same platform and model gets a folder of its own, named by its date.
    const folder = `extra--${name}${spec.variant ? '--variant' : ''}${spec.started ? `--${started.slice(0, 10)}` : ''}`
    const dir = join(ROOT, platformDir(p), 'text', folder)
    const c0 = ((spec.target ?? 100) * p.n * SERVER_KW[p.hw]) / 160
    const rows = (spec.rows ?? curve(p, /** @type {number} */ (spec.target))).map((r) => ({ ...r, ...spec.edits?.[r.conc] }))
    const [isl, osl] = [1024, 1024]
    const layoutArgs = p.layout === 'tp2-dp2' ? ' --tensor-parallel-size 2 --data-parallel-size 2' : ''
    const variantArgs = Object.entries(spec.variant ?? {}).map(([k, v]) => ` --${k} ${v}`).join('')
    const command = rngd
      ? `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${p.n - 1}${layoutArgs}${variantArgs} --enable-overlap-scheduling`
      : `vllm serve ${modelId} --host 0.0.0.0 --port 8000 --tensor-parallel-size ${p.n}${variantArgs}`
    let invalid = 0
    for (const row of rows) {
      const s = summary(p, row, isl, osl, c0)
      if (!s.ok) invalid++
      const point = `i${isl}-o${osl}-c${row.conc}`
      const options = { 'random-input-len': isl, 'random-output-len': osl, 'max-concurrency': row.conc, 'num-prompts': Math.max(16, 4 * row.conc) }
      const recorded = spec.noCommand !== 'all' && !spec.noCommand?.includes(row.conc)
      write(join(dir, point, 'record.json'), {
        model: modelId,
        hardware_product: p.hw,
        backend_version: p.ver,
        point: options,
        ...(recorded
          ? {
              command:
                `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
                Object.entries(options).map(([k, v]) => `--${k} ${v}`).join(' ') +
                ` --save-result --result-dir /home/bench/results/baseline/${platformDir(p)}/text/${folder}/${point}`,
            }
          : {}),
        ok: s.ok,
        summary: s,
      })
      points++
    }
    write(join(dir, 'run.json'), {
      kind: 'baseline',
      task: 'text',
      model: modelId,
      hardware: HARDWARE[p.hw],
      hardware_product: p.hw,
      num_devices: p.n,
      layout: p.layout ?? '',
      backend,
      backend_version: p.ver,
      ...(spec.variant ? { variant: spec.variant } : {}),
      status: 'complete',
      started,
      finished: started.replace('T03:', 'T05:'),
      client: 'vllm-bench',
      environment: {
        host: rngd
          ? { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'AMD EPYC 9354 32-Core Processor', memory_gb: 1024 }
          : { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'Intel Xeon Platinum 8480+', memory_gb: 2048 },
        devices: { count: p.n, product: p.hw, driver: rngd ? p.ver : p.hw === 'MI300X' ? '6.3.1' : '575.57.08', power_limit_w: rngd ? null : WATTS[p.hw] },
      },
      server: { backend, model: modelId, port: 8000, command },
      num_points: rows.length,
      num_invalid: invalid,
    })
    runs++
  }
}
console.log(`make-slice-3-runs: ${runs} runs, ${points} points under ${ROOT}`)
