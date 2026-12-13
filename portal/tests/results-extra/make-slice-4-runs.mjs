// Writes the hand-made runs Explorer's slice 4 needs (slice 4 plan, task 1; D79), in the results layout the other
// hand-made runs here use: baseline/<platform>/<task>/extra--<model>[--variant]/{run.json, i<isl>-o<osl>-c<conc>[-img<WxH>]/record.json}.
//
//   node tests/results-extra/make-slice-4-runs.mjs      (from portal/; rewrites only the extra--s4-* folders)
//
// Slice 2's runs come from make-explorer-runs.mjs (it removes only extra--explorer-* folders) and slice 3's from
// make-slice-3-runs.mjs (only extra--s3-*); this script removes only extra--s4-* folders, under text/ and image-text/,
// so none of the three touches another's runs.
//
// Each model is one group of states the fixtures lack; the comment on each says which (and which finding of the plan's
// Codex review of 13 Dec it serves, "Codex N"). Numbers come from the same toy curve as slices 2 and 3,
// tpu(c) = min(cap, 20 * sqrt(c0 / c)), or from speeds written out per batch. The exact values are read back from the
// old viewer by scripts/explorer-old.mjs, never from this file. Standard library only; the same input gives the same bytes.
//
// Counts stay within ×1, ×2, ×4 and ×8 for Text: the count rows offer every count of the task (D20), and slice 2's
// checks pin RNGD's row to those four (slice 3 task 1 report).
import { mkdirSync, rmSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'baseline')
const PREFIX = 'extra--s4-'
const TASKS = ['text', 'image-text']
const CONCS = [1, 2, 4, 8, 16, 32, 64]
// 8-card server power, kW, as the old viewer has it (common.js:145), to place the toy curve near a target.
const SERVER_KW = { RNGD: 3.0, 'RTX-PRO-6000': 6.5, 'H100-80GB-HBM3': 10.2, H200: 10.2 }
const WATTS = { RNGD: 150, 'RTX-PRO-6000': 550, 'H100-80GB-HBM3': 700, H200: 700 }
// The `hardware` field of run.json; the site reads `hardware_product` first (site.py load_run).
const HARDWARE = { RNGD: 'RNGD', 'RTX-PRO-6000': 'RTX', 'H100-80GB-HBM3': 'H100', H200: 'H200' }
// When each release was measured (started, UTC).
const STARTED = {
  '2026.2.0': '2026-07-14T03:00:00+00:00',
  '2026.3.0': '2026-09-15T03:00:00+00:00',
  '2026.4.0': '2026-11-24T03:00:00+00:00',
  '0.12.0': '2026-11-25T03:00:00+00:00',
}
// The image-token budget of gemma-4's processor, as the fixtures' changed-option run passes it (--server-arg).
const BUDGET = (/** @type {number} */ n) => ({ 'mm-processor-kwargs': { image: { max_soft_tokens: n } } })

/**
 * @typedef {keyof typeof SERVER_KW} Hw
 * @typedef {{ hw: Hw, n: number, layout?: string, ver: keyof typeof STARTED }} Platform
 * @typedef {{ conc: number, tpu: number, fail?: string | true }} Row   fail: true = failed, no reason
 * @typedef {{ isl: number, osl: number, image?: string, target?: number, rows?: Row[], imageTokens?: number }} Shape
 *   image: "WxH" (an Image + text shape); imageTokens: what the server's prompt-token counter adds per request
 *   over the text length (explorer.js:267-270), absent on a run with no counter
 * @typedef {{ platform: Platform, task: 'text' | 'image-text', shapes: Shape[], variant?: Record<string, unknown>,
 *   counter?: false, power?: 'null' | 'absent' | 'zero-b1' }} RunSpec
 *   counter: false = the run recorded no server prompt-token counter; power: how mean_power is recorded
 *   (null at every batch; no column at all; 0 at b1 and measured elsewhere), else measured at every batch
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
const GPU = (/** @type {Hw} */ hw, /** @type {number} */ n) => /** @type {Platform} */ ({ hw, n, ver: '0.12.0' })
const RTX = (/** @type {number} */ n) => GPU('RTX-PRO-6000', n)

// Image + text shapes: 768 text tokens and 1024 out, with a 512² or a 1024² image (the preset's two smaller images).
const IMG = (/** @type {string} */ image, /** @type {number} */ target, /** @type {number | undefined} */ imageTokens) => ({ isl: 768, osl: 1024, image, target, imageTokens })
// The text preset's rows at OSL 1024 a text-only run is drawn from (D68): 1024/1024 and 2048/1024.
const TEXT_ROWS = (/** @type {number} */ target) => [
  { isl: 1024, osl: 1024, target: target * 1.15 },
  { isl: 2048, osl: 1024, target: target * 0.95 },
]
/** An Image + text run and, unless `text: false`, its Text run (same hardware, count, layout, backend and version). */
function imagePair(/** @type {Platform} */ platform, /** @type {{ target: number, tok512?: number, tok1024?: number, counter?: false, text?: false | Shape[], only512?: true, variant?: Record<string, unknown> }} */ o) {
  /** @type {RunSpec[]} */
  const out = [{
    platform,
    task: 'image-text',
    shapes: [IMG('512x512', o.target, o.tok512), ...(o.only512 ? [] : [IMG('1024x1024', o.target * 0.8, o.tok1024)])],
    ...(o.counter === false ? { counter: /** @type {false} */ (false) } : {}),
    ...(o.variant ? { variant: o.variant } : {}),
  }]
  if (o.text !== false) out.push({ platform, task: 'text', shapes: o.text ?? TEXT_ROWS(o.target) })
  return out
}

/** @type {Record<string, RunSpec[]>} */
const MODELS = {
  // Image + text, the main model (D66-D69). RNGD ×4 on three releases and RTX PRO 6000 at ×4 and ×2, each with the Text
  // run of the same hardware, count, layout, backend and version, at two image sizes; Same count draws ×4 vs ×4, the
  // same count on both sides, which the fixtures never have. Image tokens per request: 280 at 512² for RNGD (as gemma's
  // fixtures), 276 for RTX PRO 6000; at 1024², 1000 for RNGD (1768 → nearest 2048/1024, off by 280, more than 10 %: the
  // nearest-shape sentence) and about 1100 for RTX PRO 6000 (the old page reads 1101 from the counter's spread:
  // 1869 → 2048/1024, off by 179, within 10 %: exact).
  //  - RNGD ×4 2026.4.0 with a changed image-token budget (max_soft_tokens=1120, 512² only, as gemma's fixture variant):
  //    it resolves to the same Text run as the plain run, but at another Text shape: 768 + 1120 = 1888 → 2048/1024,
  //    where the plain run's 1048 → 1024/1024 (Codex 2: two image runs, one Text run, two shapes).
  //  - RNGD ×4 tp2-dp2 2026.4.0 with no tp2-dp2 Text run: a layout must match (explorer.js:330), so it has no text-only
  //    line, though the plain ×4 Text run exists. A plain and a layout run at one count: Same count draws the plain one.
  //  - RTX PRO 6000 ×2's Text run has no row at OSL 1024 within 10 % of either target (768 or 1044): only 2048/1024
  //    (and 128/128, another OSL), so both modes draw a nearest shape.
  //  - H100 ×1 recorded no server prompt-token counter: no image tokens, and "Same total length" falls back to the text length.
  //  - H200 ×1 has no Text run: no text-only line.
  's4-image': [
    ...imagePair(RNGD('2026.2.0', 4), { target: 120, tok512: 280, tok1024: 1000 }),
    ...imagePair(RNGD('2026.3.0', 4), { target: 135, tok512: 280, tok1024: 1000 }),
    ...imagePair(RNGD('2026.4.0', 4), { target: 150, tok512: 280, tok1024: 1000 }),
    ...imagePair(RNGD('2026.4.0', 4), { target: 140, tok512: 1120, only512: true, text: false, variant: BUDGET(1120) }),
    ...imagePair(RNGD('2026.4.0', 4, 'tp2-dp2'), { target: 165, tok512: 280, tok1024: 1000, text: false }),
    ...imagePair(RTX(4), { target: 80, tok512: 276, tok1024: 1100 }),
    ...imagePair(RTX(2), { target: 75, tok512: 276, tok1024: 1100, text: [{ isl: 2048, osl: 1024, target: 70 }, { isl: 128, osl: 128, target: 110 }] }),
    ...imagePair(GPU('H100-80GB-HBM3', 1), { target: 60, counter: false }),
    ...imagePair(GPU('H200', 1), { target: 70, tok512: 278, tok1024: 1050, text: false }),
  ],
  // Image + text where no server has a Text run: "No text-only run of these servers to overlay." (explorer.js:436).
  's4-image-notext': [
    ...imagePair(RNGD('2026.4.0', 4), { target: 150, tok512: 280, tok1024: 1000, text: false }),
    ...imagePair(RTX(2), { target: 75, tok512: 276, tok1024: 1100, text: false }),
  ],
  // The rack chart (D58-D61), the default pair: RNGD ×4's largest batch (b64) still meets SLO 20, so its figure is a
  // lower bound ("≥"); RTX PRO 6000 ×2 never meets it, so it holds zero users (a bar of zero) and there is no multiple.
  's4-rack': [
    { platform: RNGD('2026.4.0', 4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: speeds([45, 44, 43, 40, 34, 27, 21]) }] },
    { platform: RTX(2), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: speeds([19, 18, 16.5, 14, 11, 8, 5]) }] },
  ],
  // Both figures are lower bounds (D61: no multiple; the old page printed "≤"). RTX PRO 6000 ×2's b64 failed while its
  // b32 still meets SLO 20: the old reader takes the last successful batch, so the figure is still a bound (Codex 9).
  's4-rack-bounds': [
    { platform: RNGD('2026.4.0', 4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: speeds([45, 44, 42, 38, 33, 28, 23]) }] },
    {
      platform: RTX(2),
      task: 'text',
      shapes: [{ isl: 1024, osl: 1024, rows: speeds([40, 37, 33, 29, 26, 22, 3]).map((r) => (r.conc === 64 ? { ...r, fail: 'more than 5% of requests failed' } : r)) }],
    },
  ],
  // Users at the SLO read between batches: RNGD ×4 crosses SLO 20 once; RTX PRO 6000 ×4 crosses it twice, rising
  // between b1 and b2 and falling between b8 and b16 (the larger crossing is taken, common.js:176-182); H100 ×1 has one
  // measured batch (b16), above the SLO, so its figure is a bound at that batch.
  's4-rack-cross': [
    { platform: RNGD('2026.4.0', 4), task: 'text', shapes: [{ isl: 1024, osl: 1024, target: 250 }] },
    { platform: RTX(4), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: speeds([18, 22, 24, 21, 19, 15, 10]) }] },
    { platform: GPU('H100-80GB-HBM3', 1), task: 'text', shapes: [{ isl: 1024, osl: 1024, rows: [{ conc: 16, tpu: 25 }] }] },
  ],
  // The formula's point value `power` (Codex 4): RNGD ×4 recorded mean_power as null at every batch; RTX PRO 6000 ×2
  // recorded 0 at b1 and a measured power elsewhere; H100 ×1 has no power column at all. On the old page `power` gives
  // no point for null or absent, and 0 for zero; `power + 1` gives 1 for null (null + 1), nothing for absent (NaN).
  's4-formula': [
    { platform: RNGD('2026.4.0', 4), task: 'text', shapes: [{ isl: 1024, osl: 1024, target: 250 }], power: 'null' },
    { platform: RTX(2), task: 'text', shapes: [{ isl: 1024, osl: 1024, target: 130 }], power: 'zero-b1' },
    { platform: GPU('H100-80GB-HBM3', 1), task: 'text', shapes: [{ isl: 1024, osl: 1024, target: 85 }], power: 'absent' },
  ],
}

const r4 = (/** @type {number} */ v) => Math.round(v * 1e4) / 1e4
const r3 = (/** @type {number} */ v) => Math.round(v * 1e3) / 1e3
// A small spread of the prompt-token counter between batches, so its median is a median (explorer.js:268).
const JITTER = [0, 1.5, -1, 2, 0.5, -2, 1]

/** One point's summary, in the columns the results tree records (as make-slice-3-runs.mjs writes them). */
function summary(/** @type {RunSpec} */ spec, /** @type {Shape} */ shape, /** @type {Row} */ row, /** @type {number} */ c0, /** @type {number} */ i) {
  const p = spec.platform
  const { isl, osl } = shape
  const { conc, tpu } = row
  const failed = row.fail !== undefined
  const out = failed ? 0 : r3(tpu * conc)
  const ttft = 0.05 * (1 + (conc / c0) ** 2) * (shape.image ? 1.4 : 1)
  const completed = failed ? 0 : 4 * conc + 8
  const active = 60 + conc * 0.5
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
  }
  const watts = Math.round(WATTS[p.hw] * p.n * (0.5 + 0.5 * Math.min(1, conc / (2 * c0))) * 10) / 10
  if (spec.power === 'null') s.mean_power = null
  else if (spec.power === 'zero-b1') s.mean_power = conc === 1 ? 0 : watts
  else if (spec.power !== 'absent') s.mean_power = watts
  s.active_s = active
  s.completed = completed
  s.ok = !failed
  if (typeof row.fail === 'string') s.fail_reason = row.fail
  if (shape.image) {
    s.Image = shape.image
    // The server's prompt tokens per second: (text + image tokens per request) × requests ÷ active seconds.
    if (spec.counter !== false && shape.imageTokens !== undefined && !failed)
      s.server_prompt_tps = r3(((isl + shape.imageTokens + /** @type {number} */ (JITTER[i % JITTER.length])) * completed) / active)
  }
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
  for (const task of TASKS) {
    const dir = join(ROOT, platform, task)
    let models = []
    try {
      models = readdirSync(dir)
    } catch {
      continue
    }
    for (const m of models) if (m.startsWith(PREFIX)) rmSync(join(dir, m), { recursive: true })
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
    const started = /** @type {string} */ (STARTED[p.ver])
    const folder = `extra--${name}${spec.variant ? '--variant' : ''}`
    const dir = join(ROOT, platformDir(p), spec.task, folder)
    const layoutArgs = p.layout === 'tp2-dp2' ? ' --tensor-parallel-size 2 --data-parallel-size 2' : ''
    const variantArgs = Object.entries(spec.variant ?? {}).map(([k, v]) => ` --${k} '${JSON.stringify(v)}'`).join('')
    const command = rngd
      ? `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${p.n - 1}${layoutArgs} --enable-overlap-scheduling${variantArgs}`
      : `vllm serve ${modelId} --host 0.0.0.0 --port 8000 --tensor-parallel-size ${p.n}${variantArgs}`
    let invalid = 0
    let count = 0
    for (const shape of spec.shapes) {
      const c0 = ((shape.target ?? 100) * p.n * SERVER_KW[p.hw]) / 160
      const rows = shape.rows ?? curve(p, /** @type {number} */ (shape.target))
      for (const [i, row] of rows.entries()) {
        const s = summary(spec, shape, row, c0, i)
        if (!s.ok) invalid++
        const point = `i${shape.isl}-o${shape.osl}-c${row.conc}${shape.image ? `-img${shape.image}` : ''}`
        const [w, h] = (shape.image ?? '').split('x')
        /** @type {Record<string, unknown>} */
        const options = { 'random-input-len': shape.isl, 'random-output-len': shape.osl, 'max-concurrency': row.conc, 'num-prompts': Math.max(16, 4 * row.conc) }
        if (shape.image) options['random-mm-bucket-config'] = `{(${w}, ${h}, 1): 1.0}`
        write(join(dir, point, 'record.json'), {
          model: modelId,
          hardware_product: p.hw,
          backend_version: p.ver,
          point: options,
          command:
            `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
            Object.entries(options).map(([k, v]) => (k === 'random-mm-bucket-config' ? `--${k} '${v}'` : `--${k} ${v}`)).join(' ') +
            ` --save-result --result-dir /home/bench/results/baseline/${platformDir(p)}/${spec.task}/${folder}/${point}`,
          ok: s.ok,
          summary: s,
        })
        points++
        count++
      }
    }
    write(join(dir, 'run.json'), {
      kind: 'baseline',
      task: spec.task,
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
        devices: { count: p.n, product: p.hw, driver: rngd ? p.ver : '575.57.08', power_limit_w: rngd ? null : WATTS[p.hw] },
      },
      server: { backend, model: modelId, port: 8000, command },
      num_points: count,
      num_invalid: invalid,
    })
    runs++
  }
}
console.log(`make-slice-4-runs: ${runs} runs, ${points} points under ${ROOT}`)
