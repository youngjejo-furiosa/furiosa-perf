import type { LoadedRun, Point, RawPoint, RunFile, Value } from './types'

// JavaScript's `v > 0` and `a / b` on the recorded values, as the old viewer computes them: for a number, a string,
// a boolean, null or undefined, comparing with a number first turns the value into a number exactly as Number() does.
const above0 = (v: Value | undefined) => Number(v) > 0

// One point of a run, with the fields the pages use; `raw` keeps every recorded value (common.js:23-40).
export function toPoint(raw: RawPoint): Point {
  const out = raw['Output Throughput(tok/s)']
  const total = raw['Total Throughput(tok/s)']
  const seq = raw['Sequence Throughput(seq/s)']
  // Embedding and rerank points have no output tokens.
  const generates = above0(raw['Output Tokens'])
  return {
    isl: raw['Input Tokens'],
    osl: raw['Output Tokens'],
    conc: raw['Concurrent'],
    out,
    total,
    // image-text: the image sent with every request, e.g. 512x512
    image: raw['Image'] || '',
    // embedding: texts per request; rerank: documents per query
    batch: raw['Inputs per Request'] || 1,
    // embedding: texts/s; rerank: query-document pairs/s
    seq,
    // tokens the server counted per text or pair: below the ISL when it truncated
    tokText: above0(total) && above0(seq) ? Number(total) / Number(seq) : null,
    reqps: raw['Request Throughput(req/s)'],
    e2el50: raw['Median E2EL(s)'],
    e2el99: raw['P99 E2EL(s)'],
    duration: raw['active_s'],
    ttft50: raw['Median TTFT(s)'],
    ttft99: raw['P99 TTFT(s)'],
    tpot50: raw['Median TPOT(ms)'],
    tpot99: raw['P99 TPOT(ms)'],
    power: raw['mean_power'],
    // Results of the presets judge each point (ok); older ones only tell a failed point by no throughput. A point
    // that completed no request measured nothing whatever it says (rerank past the model's length). A null ok cell
    // is not ok; a run with no ok column is judged by its throughput.
    ok:
      (raw['ok'] === undefined || !!raw['ok']) &&
      raw['completed'] !== 0 &&
      (generates ? above0(out) : above0(total) || above0(seq)),
    raw,
  }
}

// A run file as written, {cols, rows, details}, back into points: each row read by column position (common.js:46-48).
export function decodeRunFile(file: RunFile): LoadedRun {
  return {
    points: file.rows.map((row) => toPoint(Object.fromEntries(file.cols.map((col, i) => [col, row[i]])))),
    details: file.details || {},
  }
}
