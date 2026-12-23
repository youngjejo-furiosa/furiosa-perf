// Writes the second, small reference set the Releases page's checks read (slice 6 plan, D147; task 1), in the results
// layout the hand-made runs in tests/results-extra use: baseline/<platform>/text/six--<model>/{run.json,
// <point>/record.json}. It is built into its own old and new site (`npm run site:six-old`, `npm run site:six`), never
// into the main ones, so Explorer's, RNGD vs GPU's and Data's saved records stay as they are: a new RNGD release in
// the main set would change RNGD vs GPU's option lists and defaults on every link and Data's files.
//
//   node tests/results-six/make-six-runs.mjs      (from portal/; rewrites baseline/ here and nothing else)
//
// What the set holds, each case the main set lacks (D147, and the plan's Codex review of 15 Dec, "Codex N"):
//  - one model on six releases at ×8, 2026.4.0 and 2026.5.0b0, b1, b3, b4, b5 (real data's shape), with a step inside
//    the ±2% band, gains, and a regression in the newest release: the sentinel the six set's readers look for;
//  - one model at ×4 and ×8 (two rows, two tiles, the `model|n` pick), whose two Totals on "Users at SLO" are equal to
//    the last bit (a tie at one model and two counts);
//  - two models with equal Totals (ordered by name, against index order);
//  - a 45-character model name;
//  - an unknown server flag (shown raw), a flag dropped between releases and turned on again;
//  - a release left out of a row before "previous" (a value of 0 at the SLO), and rows that skip releases, so a step
//    is taken against a release that is not the column before (Codex 2);
//  - opposing Totals (about 2× and 0.5×), an intermediate excursion past the newest value, equal endpoints and two
//    coincident intermediate values (Codex 4 and 9: the arrows' geometry);
//  - a per-batch chart of one batch;
//  - per-batch cases (Codex 7): a batch recorded twice (the chart reads the first, the ranking the last), readings not
//    above zero (Output TPS / W with no power), two releases with no shared batch (the single-value fallback), and three
//    releases whose steps share fewer batches than their Total, so Total is not the product of the steps;
//  - 22 models on two releases, so Top 10 and Top 20 are steps of Show;
//  - its own featured.json, a list for 2026.5.0b5, the newest RNGD version (the main set has only "default");
//  - Embedding and Rerank's cases the main set lacks (slice 8, D165), in POOLING below: three runs of one hardware at
//    one request, a failed point between two measured ones, missed load, a row truncated in part, a failed point
//    carrying a mark, a failed point with no reason, a row failed whole, an uneven concurrency set, a doubled record,
//    an older measurement of a run, and a model with one run; and what each query point was sent at (task 6b): a rate of
//    one request per user, another rate, none ("inf", or a command without the option), or nothing recorded, with a chart
//    of each and one that mixes a run at a rate with one without; and `s8-mixed`, a mix RNGD vs GPU can show too. The
//    RNGD runs use the six releases above and the counts ×4 and ×8 only, and Releases reads generation runs alone, so its options and columns do not move.
// The exact values are read back from the old page by scripts/releases-old.mjs, never from this file. Standard library
// only; the same input gives the same bytes.
//
// What the site does with a run (furiosa_perf/reporting/site.py), as make-slice-5-runs.mjs explains: the index lists
// runs sorted by ID ("<hw>_<n>[-<layout>]_<backend>_<ver>--<kind>--<task>--<model>--<date>"), so "RNGD_4_…" comes
// before "RNGD_8_…" and, at one platform, "s6-tie-Z" before "s6-tie-a"; a second record at one concurrency goes in a
// folder "<point>_2", read after the first. Server flags are the command's --enable*, --experimental* and --disable*
// switches.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const CONCS = [1, 2, 4, 8, 16, 32, 64]
const SERVER_KW = 3.0 // RNGD's 8-card server power, kW (common.js:145)
const WATTS = 150
// The releases, oldest first: when each was measured (started, UTC), and the server flags every run of it was given.
const RELEASES = {
  '2026.4.0': { started: '2026-09-15T03:00:00+00:00', flags: ['--enable-overlap-scheduling'] },
  '2026.5.0b0': { started: '2026-10-06T03:00:00+00:00', flags: ['--enable-overlap-scheduling', '--experimental-enable-npu-sampling'] },
  // npu-sampling dropped; chunked prefill (a flag the old page has no label for, so it shows it raw) from b3.
  '2026.5.0b1': { started: '2026-10-20T03:00:00+00:00', flags: ['--enable-overlap-scheduling'] },
  '2026.5.0b3': { started: '2026-11-03T03:00:00+00:00', flags: ['--enable-overlap-scheduling', '--enable-chunked-prefill'] },
  '2026.5.0b4': { started: '2026-11-17T03:00:00+00:00', flags: ['--enable-overlap-scheduling', '--enable-chunked-prefill'] },
  '2026.5.0b5': { started: '2026-12-01T03:00:00+00:00', flags: ['--enable-overlap-scheduling', '--enable-chunked-prefill', '--experimental-enable-npu-sampling'] },
}

/**
 * @typedef {keyof typeof RELEASES} Ver
 * @typedef {{ conc: number, tpu: number, power?: number | null, again?: true }} Row
 *   power: mean_power as recorded (W), else worked out; again: a second record at this concurrency (folder "<point>_2")
 * @typedef {{ n: number, ver: Ver, rows: Row[] }} RunSpec  every run is RNGD Text at 1024/1024
 */

/** TPS per user at each batch, for a run whose TPS per kW at SLO 20 should land near `target` (as make-slice-5-runs). */
function curve(/** @type {number} */ n, /** @type {number} */ target, concs = CONCS) {
  const c0 = (target * n * SERVER_KW) / 160
  return concs.map((conc) => {
    const cap = 45 - 0.5 * Math.log2(conc)
    return { conc, tpu: Math.round(Math.min(cap, 20 * Math.sqrt(c0 / conc)) * 100) / 100 }
  })
}
/** Explicit speeds per user, one per batch of `concs`. */
const speeds = (/** @type {number[]} */ tpus, concs = CONCS) => tpus.map((tpu, i) => ({ conc: /** @type {number} */ (concs[i]), tpu }))
/** Speeds that stay above any SLO up to 20 at every batch, so the SLO metrics are lower bounds read at the top batch. */
const fast = (/** @type {number} */ top, lift = 0) => CONCS.filter((c) => c <= top).map((conc) => ({ conc, tpu: Math.round((45 + lift - 2 * Math.log2(conc)) * 100) / 100 }))
/** One run per release, each at ×n near its target TPS per kW. @param {number} n @param {Partial<Record<Ver, number>>} targets */
const releases = (n, targets) => /** @type {RunSpec[]} */ (Object.entries(targets).map(([ver, t]) => ({ n, ver, rows: curve(n, /** @type {number} */ (t)) })))

/** @type {Record<string, RunSpec[]>} */
const MODELS = {
  // The sentinel: six releases at ×8. Steps about 1.005 (inside the band), 1.14, 1.009, 1.12, then 0.90, a regression
  // in the newest release.
  's6-six': releases(8, { '2026.4.0': 200, '2026.5.0b0': 201, '2026.5.0b1': 230, '2026.5.0b3': 232, '2026.5.0b4': 260, '2026.5.0b5': 234 }),
  // Two counts of one model, each on three releases, every batch above the SLO: on "Users at SLO" each value is the top
  // batch × 8 ÷ devices, so both Totals are 64 over 32, exactly 2.
  's6-two-counts': [
    { n: 4, ver: '2026.4.0', rows: fast(32) },
    { n: 4, ver: '2026.5.0b3', rows: fast(32, 2) },
    { n: 4, ver: '2026.5.0b5', rows: fast(64, 1) },
    { n: 8, ver: '2026.5.0b1', rows: fast(32) },
    { n: 8, ver: '2026.5.0b4', rows: fast(64, -1) },
    { n: 8, ver: '2026.5.0b5', rows: fast(64, 1) },
  ],
  // Measured alike, so every figure is equal to the last bit; by name "s6-tie-a" comes first, by index "s6-tie-Z".
  's6-tie-Z': releases(8, { '2026.5.0b4': 210, '2026.5.0b5': 231 }),
  's6-tie-a': releases(8, { '2026.5.0b4': 210, '2026.5.0b5': 231 }),
  's6-long-model-name-for-wrapping-release-cells': releases(8, { '2026.5.0b3': 200, '2026.5.0b4': 210, '2026.5.0b5': 205 }),
  // Up 1.5× and back down: the b0 tick lies past the newest value (Codex 4, 9).
  's6-excursion': releases(8, { '2026.4.0': 200, '2026.5.0b0': 300, '2026.5.0b1': 220 }),
  // Opposing Totals, about 2× and 0.5×.
  's6-up': releases(8, { '2026.4.0': 150, '2026.5.0b5': 300 }),
  's6-down': releases(8, { '2026.4.0': 300, '2026.5.0b5': 150 }),
  // Down and back to the same curve: Total exactly 1, a dip between; b1's step is against 4.0, b5's against b1.
  's6-round-trip': releases(8, { '2026.4.0': 200, '2026.5.0b1': 150, '2026.5.0b5': 200 }),
  // b1 and b3 measured alike: two ticks at one place, a step of exactly 1 between them.
  's6-same-ticks': releases(8, { '2026.4.0': 200, '2026.5.0b1': 240, '2026.5.0b3': 240, '2026.5.0b5': 260 }),
  // b1 never reaches 20 tok/s per user: TPS per kW at SLO 20 is 0, so b1 is left out of the row and b3's step is
  // against 4.0. On a per-batch metric b1 has values.
  's6-zero': [
    ...releases(8, { '2026.4.0': 200, '2026.5.0b3': 220 }),
    { n: 8, ver: '2026.5.0b1', rows: speeds([19, 18, 17, 15, 12, 9, 6]) },
  ],
  // Codex 7, three releases. 4.0 recorded b16 twice, the second twice as fast: the chart reads the first, the ranking
  // the last. b3 did not measure b64, so both steps are over six batches while Total (4.0 to b5) is over all seven:
  // Total is not the product of the steps. b5 recorded no power at b1 and b2, so on Output TPS / W those batches form
  // no pair.
  's6-batches': [
    {
      n: 8,
      ver: '2026.4.0',
      rows: [...curve(8, 200), { conc: 16, tpu: Math.round((/** @type {Row} */ (curve(8, 200)[4])).tpu * 2 * 100) / 100, again: true }],
    },
    { n: 8, ver: '2026.5.0b3', rows: curve(8, 200).slice(0, 6).map((r) => ({ ...r, tpu: Math.round(r.tpu * 1.05 * 100) / 100 })) },
    {
      n: 8,
      ver: '2026.5.0b5',
      rows: curve(8, 200).map((r, i) => ({ ...r, tpu: Math.round(r.tpu * (i < 2 ? 1.02 : i === 4 ? 1.5 : 1.3) * 100) / 100, ...(i < 2 ? { power: 0 } : {}) })),
    },
  ],
  // A per-batch chart of one batch: both releases measured b1 alone (an SLO value is then a lower bound).
  's6-one-batch': [
    { n: 8, ver: '2026.5.0b4', rows: [{ conc: 1, tpu: 40 }] },
    { n: 8, ver: '2026.5.0b5', rows: [{ conc: 1, tpu: 42 }] },
  ],
  // Codex 7: two releases with no shared batch; a per-batch multiple falls back to the single values.
  's6-disjoint': [
    { n: 8, ver: '2026.4.0', rows: curve(8, 200, [1, 4, 16]) },
    { n: 8, ver: '2026.5.0b5', rows: curve(8, 220, [2, 8, 32]) },
  ],
}
// 22 models on b4 and b5, b5 from 0.86× to 1.11× of b4: with the rest, more than 20 rows.
for (let i = 0; i < 22; i++) {
  MODELS[`s6-pair-${String(i + 1).padStart(2, '0')}`] = releases(8, { '2026.5.0b4': 200, '2026.5.0b5': Math.round(200 * (0.86 + 0.012 * i) * 10) / 10 })
}

// Embedding and Rerank (slice 8, D165). Each run: its platform, when it was measured, and its shapes: a length, a
// request (texts, or documents per query), the concurrencies, a rate (pairs/s on Rerank and texts/s on Embedding at one
// in flight, when sent closed loop) and E2EL p50 at one in flight. `sent`: how a query point's requests were sent: at one
// request per user a second unless given (the preset since 13 Nov 2026), else at the rates given by concurrency (one it
// leaves out: per user; 'inf': the option given, and no rate), or 'closed' (the command has no such option, the preset
// before), or 'unrecorded' (no command was kept). Per concurrency a shape may mark a point: failed
// (with its reason, or none), RPS achieved below the RPS sent (missed), truncated by the server to some tokens per text,
// or recorded twice (folder "<point>_2").
/**
 * @typedef {{ failed?: true, zero?: true, reason?: string, missed?: number, tokens?: number, again?: true }} PoolMark
 *   zero: recorded ok with nothing completed, as real rerank points past the model's length were (failed, site.py _failed)
 * @typedef {{ isl: number, batch: number, concs: number[], rate: number, latency: number, marks?: Record<number, PoolMark>, sent?: 'closed' | 'unrecorded' | Record<number, number | 'inf'> }} PoolShape
 * @typedef {{ hw: 'RNGD' | 'RTX-PRO-6000' | 'H100-80GB-HBM3', n: number, ver: string, started: string, folder?: string, shapes: PoolShape[] }} PoolRun
 */
const GPU_STARTED = { '0.11.0': '2026-10-01T03:00:00+00:00', '0.12.0': '2026-11-25T03:00:00+00:00' }
const POOL_WATTS = { RNGD: 150, 'RTX-PRO-6000': 550, 'H100-80GB-HBM3': 700 }
const POOL_HARDWARE = { RNGD: 'RNGD', 'RTX-PRO-6000': 'RTX', 'H100-80GB-HBM3': 'H100' }
const ALL_CONCS = [1, 2, 4, 8, 16, 32, 64]
const LIMIT = "The input is longer than the model's limit."
/** @param {string} ver */
const rngd = (n, ver, shapes, started = RELEASES[/** @type {Ver} */ (ver)].started, folder) => ({ hw: /** @type {const} */ ('RNGD'), n, ver, started, folder, shapes })
const gpu = (hw, n, ver, shapes) => ({ hw, n, ver, started: GPU_STARTED[/** @type {keyof typeof GPU_STARTED} */ (ver)], shapes })
/** @type {Record<string, { task: 'embedding' | 'rerank', runs: PoolRun[] }>} */
const POOLING = {
  's8-embed': {
    task: 'embedding',
    runs: [
      // The newest measurement at RNGD ×4: four lengths at one text, two at sixteen. At 512 the point at 8 in flight
      // failed between two measured ones; at 128, 4 in flight is recorded twice; at 8192 the server truncated from 4
      // in flight on (4916, then 4915 tokens per text), and the point at 64 failed carrying the truncation.
      rngd(4, '2026.5.0b5', [
        { isl: 128, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.002, marks: { 4: { again: true } } },
        { isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.0035, marks: { 8: { failed: true, reason: 'Server returned HTTP 503 during the run.' } } },
        { isl: 2048, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.009 },
        {
          isl: 8192,
          batch: 1,
          concs: ALL_CONCS,
          rate: 0,
          latency: 0.03,
          marks: { 4: { tokens: 4916 }, 8: { tokens: 4915 }, 16: { tokens: 4915 }, 32: { tokens: 4915 }, 64: { tokens: 4915, failed: true, reason: 'Timed out after 600 s.' } },
        },
        { isl: 512, batch: 16, concs: [1, 4, 16, 64], rate: 5200, latency: 0.08 },
        { isl: 2048, batch: 16, concs: [1, 4, 16, 64], rate: 1500, latency: 0.3 },
      ]),
      // The same platform measured three days before: an older measurement, listed only when an exact link names it.
      rngd(4, '2026.5.0b5', [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.0037 }], '2026-11-28T03:00:00+00:00', 'earlier'),
      // Three runs of RNGD at one request: ×4 and ×8 at the newest release, ×4 at the one before.
      rngd(8, '2026.5.0b5', [{ isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.003 }]),
      rngd(4, '2026.5.0b4', [{ isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.004 }]),
      // RTX PRO 6000 ×1: missed load at 32 and 64 in flight (0.7 and 0.5 of the RPS sent); a failed point with no
      // reason at 2048, sixteen texts, 64 in flight.
      gpu('RTX-PRO-6000', 1, '0.12.0', [
        { isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.003, marks: { 32: { missed: 0.7 }, 64: { missed: 0.5 } } },
        { isl: 2048, batch: 16, concs: [1, 4, 16, 64], rate: 1100, latency: 0.35, marks: { 64: { failed: true } } },
      ]),
      // An uneven concurrency set.
      gpu('RTX-PRO-6000', 2, '0.12.0', [{ isl: 512, batch: 1, concs: [1, 3, 8, 24, 64], rate: 0, latency: 0.0028 }]),
      gpu('RTX-PRO-6000', 1, '0.11.0', [{ isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.0034 }]),
      // H100 ×1: its 8192 row failed whole, every point for one reason.
      gpu('H100-80GB-HBM3', 1, '0.12.0', [
        { isl: 512, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.0026 },
        { isl: 8192, batch: 1, concs: ALL_CONCS, rate: 0, latency: 0.03, marks: Object.fromEntries(ALL_CONCS.map((c) => [c, { failed: true, reason: LIMIT }])) },
      ]),
    ],
  },
  // A model with one run, measured at 256 and 1024 only: no 512, so the length shown by default is the first.
  's8-one': { task: 'embedding', runs: [rngd(4, '2026.5.0b5', [256, 1024].map((isl) => ({ isl, batch: 1, concs: [1, 4, 16], rate: 0, latency: 0.002 * (isl / 256) })))] },
  // What a query point was sent at (task 6b), a chart for each length. 512: RNGD ×4 and RTX PRO 6000 ×1 at one request per
  // user beside H100 ×1 with no rate, whose RPS is far from its concurrency: the chart that mixes the two. 1024: RNGD ×8 at
  // rates that are not its concurrency: 12 of 20 answered at 4 in flight (missed, though 12 is over 4), and 10 of 10 at 16
  // and at 64 (met, though 10 is under both). 2048: RNGD ×4 at a rate beside RTX PRO 6000 ×2, whose commands were not kept,
  // with RPS under its concurrency at 64. 4096: one run whose point at 64 was sent at "inf". 8192: H100 ×1 alone, no rate,
  // with RPS under its concurrency at 64.
  's8-rates': {
    task: 'embedding',
    runs: [
      rngd(4, '2026.5.0b5', [
        { isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.0035 },
        { isl: 2048, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.009 },
        { isl: 4096, batch: 1, concs: [1, 4, 16, 64], rate: 2.5, latency: 0.016, sent: { 64: 'inf' } },
      ]),
      rngd(8, '2026.5.0b5', [{ isl: 1024, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.004, sent: { 1: 0.5, 4: 20, 16: 10, 64: 10 }, marks: { 4: { missed: 0.6 } } }]),
      gpu('RTX-PRO-6000', 1, '0.12.0', [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.003, marks: { 64: { missed: 0.8 } } }]),
      gpu('RTX-PRO-6000', 2, '0.12.0', [{ isl: 2048, batch: 1, concs: [1, 4, 16, 64], rate: 2.6, latency: 0.38, sent: 'unrecorded' }]),
      gpu('H100-80GB-HBM3', 1, '0.12.0', [
        { isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 310, latency: 0.0032, sent: 'closed' },
        { isl: 8192, batch: 1, concs: [1, 4, 16, 64], rate: 2.4, latency: 0.42, sent: 'closed' },
      ]),
    ],
  },
  // Runs sent at a rate beside runs sent without one, on a pair RNGD vs GPU compares too (s8-rates' RNGD ×8 has no points at
  // 512, so that page drops it). 512: RNGD ×4 and RTX PRO 6000 ×1 at a rate, H100 ×1 and an earlier measurement of the same
  // RNGD platform, which only an exact link lists, without one. 2048: RNGD ×4 at a rate but for its point at 64, sent at
  // "inf"; RTX PRO 6000 ×1 at a rate; H100 ×1 without one. At four and sixteen texts none has a rate, so nothing mixes; four
  // texts were measured at 2048 alone, so its length by default is not the one the other requests open at.
  's8-mixed': {
    task: 'embedding',
    runs: [
      rngd(4, '2026.5.0b5', [
        { isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.0036 },
        { isl: 2048, batch: 1, concs: [1, 4, 16, 64], rate: 6, latency: 0.0092, sent: { 64: 'inf' } },
        { isl: 2048, batch: 4, concs: [1, 4, 16], rate: 340, latency: 0.047 },
        { isl: 512, batch: 16, concs: [1, 4, 16, 64], rate: 5000, latency: 0.082 },
      ]),
      rngd(4, '2026.5.0b5', [{ isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 290, latency: 0.0038, sent: 'closed' }], '2026-11-08T03:00:00+00:00', 'earlier'),
      gpu('RTX-PRO-6000', 1, '0.12.0', [
        { isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.0031 },
        { isl: 2048, batch: 1, concs: [1, 4, 16, 64], rate: 0, latency: 0.0084 },
        { isl: 2048, batch: 4, concs: [1, 4, 16], rate: 280, latency: 0.052 },
        { isl: 512, batch: 16, concs: [1, 4, 16, 64], rate: 4100, latency: 0.09 },
      ]),
      gpu('H100-80GB-HBM3', 1, '0.12.0', [
        { isl: 512, batch: 1, concs: [1, 4, 16, 64], rate: 320, latency: 0.0033, sent: 'closed' },
        { isl: 2048, batch: 1, concs: [1, 4, 16, 64], rate: 90, latency: 0.0105, sent: 'closed' },
        { isl: 2048, batch: 4, concs: [1, 4, 16], rate: 370, latency: 0.041 },
        { isl: 512, batch: 16, concs: [1, 4, 16, 64], rate: 5400, latency: 0.075 },
      ]),
    ],
  },
  's8-rerank': {
    task: 'rerank',
    runs: [
      // At 4096 the server completed nothing at any concurrency (recorded ok, 0 completed: failed, site.py _failed).
      rngd(4, '2026.5.0b5', [
        { isl: 256, batch: 10, concs: [1, 4, 16], rate: 260, latency: 0.05 },
        { isl: 512, batch: 10, concs: [1, 4, 16], rate: 210, latency: 0.07 },
        { isl: 4096, batch: 10, concs: [1, 4, 16], rate: 0, latency: 0, marks: Object.fromEntries([1, 4, 16].map((c) => [c, { zero: true }])) },
        { isl: 512, batch: 50, concs: [1, 4, 16], rate: 230, latency: 0.3 },
      ]),
      gpu('RTX-PRO-6000', 1, '0.12.0', [256, 512, 1024].map((isl) => ({ isl, batch: 10, concs: [1, 4, 16], rate: (80 * 512) / isl, latency: (0.11 * isl) / 512 }))),
      gpu('H100-80GB-HBM3', 1, '0.12.0', [{ isl: 1024, batch: 10, concs: [1, 4, 16], rate: 70, latency: 0.15 }]),
    ],
  },
}

const r4 = (/** @type {number} */ v) => Math.round(v * 1e4) / 1e4
const r3 = (/** @type {number} */ v) => Math.round(v * 1e3) / 1e3

/** One Text point's summary, in the columns the results tree records (as make-slice-5-runs.mjs writes them). */
function textSummary(/** @type {number} */ n, /** @type {Row} */ row, /** @type {number} */ c0) {
  const isl = 1024
  const osl = 1024
  const { conc, tpu } = row
  const out = r3(tpu * conc)
  const ttft = 0.05 * (1 + (conc / c0) ** 2)
  const watts = Math.round(WATTS * n * (0.5 + 0.5 * Math.min(1, conc / (2 * c0))) * 10) / 10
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

/**
 * The rate a point was sent at: a number of requests a second, 'inf' where the option says so, null where none was set or
 * the command wasn't kept.
 * @param {'embedding' | 'rerank'} task @param {PoolShape} s @param {number} conc
 */
function sentAt(task, s, conc) {
  if (task !== 'embedding' || s.batch !== 1 || s.sent === 'closed' || s.sent === 'unrecorded') return null
  return s.sent?.[conc] ?? conc
}

/**
 * One Embedding or Rerank point's summary, in the columns the reference data's bge runs record (as make-slice-5-runs.mjs
 * writes them). A point sent at a rate (Embedding at one text per request, sentAt) answers that rate, or a share of it
 * where the load was missed. Otherwise sent closed loop, the rate growing with concurrency and levelling off. A truncated
 * point counts fewer tokens per text than the length.
 * @param {'embedding' | 'rerank'} task @param {PoolRun} run @param {PoolShape} s @param {number} conc @param {PoolMark} mark
 */
function poolPoint(task, run, s, conc, mark) {
  const sent = sentAt(task, s, conc)
  const gain = Math.min(conc, 1 + 3 * Math.log2(conc))
  const reqps = typeof sent === 'number' ? sent * (mark.missed ?? 1) : (s.rate * gain) / s.batch
  const seq = reqps * s.batch
  const tokens = mark.tokens ?? s.isl
  const latency = s.latency * (1 + 0.15 * Math.log2(conc))
  // A point that failed whole measured nothing; one that failed carrying a truncation recorded its counts first.
  const none = (mark.failed && mark.tokens === undefined) || mark.zero === true
  return {
    'Input Tokens': s.isl,
    'Output Tokens': 0,
    Concurrent: conc,
    'Inputs per Request': s.batch,
    'Output Throughput(tok/s)': 0,
    'Total Throughput(tok/s)': none || task === 'rerank' ? 0 : r3(seq * tokens),
    'Sequence Throughput(seq/s)': none ? 0 : r3(seq),
    'Request Throughput(req/s)': none ? 0 : r3(reqps),
    'Median E2EL(s)': none ? null : r4(latency),
    'P99 E2EL(s)': none ? null : r4(latency * 1.7),
    active_s: mark.missed ? r3(30 / mark.missed) : 30.0,
    completed: none ? 0 : mark.failed ? 37 : 100,
    ok: !mark.failed,
    ...(mark.reason ? { fail_reason: mark.reason } : {}),
    mean_power: Math.round(POOL_WATTS[run.hw] * run.n * 0.8 * 10) / 10,
  }
}

function write(/** @type {string} */ path, /** @type {unknown} */ data) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n')
}

// This folder is the six set's alone: its results tree is rewritten whole.
rmSync(join(HERE, 'baseline'), { recursive: true, force: true })

let runs = 0
let points = 0
for (const [name, specs] of Object.entries(MODELS)) {
  const modelId = `six/${name}`
  for (const spec of specs) {
    const { n, ver } = spec
    const { started, flags } = RELEASES[ver]
    const platform = `RNGD_${n}_furiosa-llm_${ver}`
    const folder = `six--${name}`
    const dir = join(HERE, 'baseline', platform, 'text', folder)
    const command = `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${n - 1} ${flags.join(' ')}`
    const c0 = (200 * n * SERVER_KW) / 160
    let count = 0
    for (const row of spec.rows) {
      const point = `i1024-o1024-c${row.conc}${row.again ? '_2' : ''}`
      const options = { 'random-input-len': 1024, 'random-output-len': 1024, 'max-concurrency': row.conc, 'num-prompts': Math.max(16, 4 * row.conc) }
      write(join(dir, point, 'record.json'), {
        model: modelId,
        hardware_product: 'RNGD',
        backend_version: ver,
        point: options,
        command:
          `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
          Object.entries(options).map(([k, v]) => `--${k} ${v}`).join(' ') +
          ` --save-result --result-dir /home/bench/results/baseline/${platform}/text/${folder}/${point}`,
        ok: true,
        summary: textSummary(n, row, c0),
      })
      points++
      count++
    }
    write(join(dir, 'run.json'), {
      kind: 'baseline',
      task: 'text',
      model: modelId,
      hardware: 'RNGD',
      hardware_product: 'RNGD',
      num_devices: n,
      layout: '',
      backend: 'furiosa-llm',
      backend_version: ver,
      status: 'complete',
      started,
      finished: started.replace('T03:', 'T05:'),
      client: 'vllm-bench',
      environment: {
        host: { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'AMD EPYC 9354 32-Core Processor', memory_gb: 1024 },
        devices: { count: n, product: 'RNGD', driver: ver, power_limit_w: null },
      },
      server: { backend: 'furiosa-llm', model: modelId, port: 8000, command },
      num_points: count,
      num_invalid: 0,
    })
    runs++
  }
}
for (const [name, { task, runs: specs }] of Object.entries(POOLING)) {
  const modelId = `six/${name}`
  for (const run of specs) {
    const isRngd = run.hw === 'RNGD'
    const backend = isRngd ? 'furiosa-llm' : 'vllm'
    const platform = `${run.hw}_${run.n}_${backend}_${run.ver}`
    const folder = `six--${name}${run.folder ? `--${run.folder}` : ''}`
    const dir = join(HERE, 'baseline', platform, task, folder)
    const flags = isRngd ? RELEASES[/** @type {Ver} */ (run.ver)].flags.join(' ') : ''
    const command = isRngd
      ? `furiosa-llm serve ${modelId} --host 0.0.0.0 --port 8000 --devices npu:0-${run.n - 1} ${flags}`
      : `vllm serve ${modelId} --host 0.0.0.0 --port 8000 --tensor-parallel-size ${run.n}`
    let count = 0
    let invalid = 0
    for (const shape of run.shapes) {
      for (const conc of shape.concs) {
        const mark = shape.marks?.[conc] ?? {}
        for (const again of mark.again ? [false, true] : [false]) {
          const sent = sentAt(task, shape, conc)
          const point = `i${shape.isl}-b${shape.batch}-c${conc}${again ? '_2' : ''}`
          const options = { 'random-input-len': shape.isl, 'random-batch-size': shape.batch, 'max-concurrency': conc, 'num-prompts': Math.max(16, 4 * conc), ...(sent === null ? {} : { 'request-rate': sent }) }
          // The second record of a doubled point measured a little faster: the grid reads the first (common.js:338).
          const summary = poolPoint(task, run, again ? { ...shape, rate: shape.rate * 1.1, latency: shape.latency * 0.9 } : shape, conc, mark)
          write(join(dir, point, 'record.json'), {
            model: modelId,
            hardware_product: run.hw,
            backend_version: run.ver,
            point: options,
            ...(shape.sent === 'unrecorded'
              ? {}
              : {
                  command:
                    `vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model ${modelId} --dataset-name random ` +
                    Object.entries(options).map(([k, v]) => `--${k} ${v}`).join(' ') +
                    ` --save-result --result-dir /home/bench/results/baseline/${platform}/${task}/${folder}/${point}`,
                }),
            ok: !mark.failed,
            summary,
          })
          points++
          count++
          if (mark.failed || mark.zero) invalid++
        }
      }
    }
    write(join(dir, 'run.json'), {
      kind: 'baseline',
      task,
      model: modelId,
      hardware: POOL_HARDWARE[run.hw],
      hardware_product: run.hw,
      num_devices: run.n,
      layout: '',
      backend,
      backend_version: run.ver,
      status: 'complete',
      started: run.started,
      finished: run.started.replace('T03:', 'T05:'),
      client: 'vllm-bench',
      environment: {
        host: isRngd
          ? { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'AMD EPYC 9354 32-Core Processor', memory_gb: 1024 }
          : { os: 'Ubuntu 22.04.5 LTS', kernel: '5.15.0-131-generic', python: '3.12.3', cpu: 'Intel Xeon Platinum 8480+', memory_gb: 2048 },
        devices: { count: run.n, product: run.hw, driver: isRngd ? run.ver : '575.57.08', power_limit_w: isRngd ? null : POOL_WATTS[run.hw] },
      },
      server: { backend, model: modelId, port: 8000, command },
      num_points: count,
      num_invalid: invalid,
    })
    runs++
  }
}
console.log(`make-six-runs: ${runs} runs, ${points} points under ${HERE}`)
