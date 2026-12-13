// How the number code reads a recorded value (D14, Codex 10). Slice 1 keeps every point field as recorded, so a
// cell may be a number, text, true or false, null (the point lacks it) or absent (the run lacks the column). There
// are two ways to read one, as the old viewer had, and every formula says which it uses.
import type { Value } from '../data/types'

// Arithmetic: the value as the old JavaScript's `a / b` and `v > 0` read it (explorer.js:9-18, common.js:37), so
// a null cell counts as 0, an absent column is not a number, numeric text is its number and true is 1.
export function num(v: Value | undefined): number {
  return Number(v)
}

// No arithmetic: a value shown as recorded (TTFT, TPOT, a total as measured). Only a recorded number is a value;
// null and an absent column are a dash in the table and no point on the chart, as on the old page
// (explorer.js:350, common.js:259).
// Decided where the old page is silent: text, true and false are no value either. The old chart plotted numeric
// text and true as numbers, and its table then threw on them (fmt calls toFixed on the text, common.js:265), so
// the old page has no result to keep; slice 1's formatNumber already writes a dash for them.
export function measured(v: Value | undefined): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

// The result of arithmetic as a value: NaN and the infinities are no value, a dash in the table and no point on
// the chart, as the old `isFinite` and `fmt` treat them (explorer.js:350, common.js:259).
export function finite(v: number): number | null {
  return Number.isFinite(v) ? v : null
}
