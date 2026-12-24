// RNGD vs GPU's multiple as text (D85, D86): two decimals, the designer's call of 14 Dec, and the old page's rules for
// the words and the bound mark. Explorer's one-decimal multipleText (slo.ts) is a different rule and stays as it is.

// Which way a multiple is a bound: RNGD's figure alone a lower bound makes the multiple at least that; the GPU's alone,
// at most that. Both or neither: no bound (summary.js:119). When both are bounds the old page writes the figure with no
// mark, and each value keeps its own "≥" (D86).
export type Bound = 'at-least' | 'at-most' | undefined

export function boundOf(rngdIsBound: boolean, gpuIsBound: boolean): Bound {
  if (gpuIsBound && !rngdIsBound) return 'at-most'
  if (rngdIsBound && !gpuIsBound) return 'at-least'
  return undefined
}

const MARK: Readonly<Record<Exclude<Bound, undefined>, string>> = { 'at-least': '≥', 'at-most': '≤' }

// A multiple k (above 1: RNGD better) as text, with its bound's mark before it: "2.64×", "≥2.98×". Where lower is
// better it reads "2.31× faster" or, below 1, "1.25× slower" (the inverse), and no word within 0.005 of 1, a change that
// rounds away (common.js:332-335, summary.js:119-121). A bound only comes from the SLO metrics, where higher is better;
// with "faster" or "slower" the mark would be written before the word's figure all the same, as the old page would.
export function comparisonMultipleText(k: number, higher: boolean, bound?: Bound): string {
  const { figure, word } = writtenMultiple(k, higher)
  return `${bound ? MARK[bound] : ''}${figure}×${word ? ` ${word}` : ''}`
}

// The figure as written, and the word after it, if any. Releases reads its ±2% limit on this figure (releases/band.ts).
export function writtenMultiple(k: number, higher: boolean): { figure: string; word: 'faster' | 'slower' | undefined } {
  if (higher || Math.abs(k - 1) < 0.005) return { figure: k.toFixed(2), word: undefined }
  return k >= 1 ? { figure: k.toFixed(2), word: 'faster' } : { figure: (1 / k).toFixed(2), word: 'slower' }
}
