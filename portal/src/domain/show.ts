// Show and "more" (D94): how many ranked models a list shows, best first, so a meeting can stop at the strong ones; and
// the button that shows the next step (common.js:397-417). Shared by RNGD vs GPU and, in slice 6, Releases.

// The hand-picked featured models, ten, twenty or fifty from the top, or every model.
export type Show = 'featured' | 10 | 20 | 50 | 'all'

export const SHOW_STEPS = [10, 20, 50] as const

// What Show is, from the address's `show` and the featured list in use (common.js:400-403). The value is read as a
// number first, as the old `+st.show` did, so "010", "10.0" and "1e1" are Top 10 (Codex 17, 18). "all", or no featured
// list (none for the version, an explicit empty one, or a pooling task), is every model; anything else is the
// featured list.
export function showOf(asked: string | undefined, featured: readonly string[]): Show {
  const n = Number(asked)
  const step = SHOW_STEPS.find((s) => s === n)
  if (step !== undefined) return step
  return asked === 'all' || !featured.length ? 'all' : 'featured'
}

// The Show select's options: "Featured models" only with a featured list, then Top 10, 20, 50 and "All models"
// (common.js:404-407). The value written to the address is the option's value.
export function showChoices(featured: readonly string[]): readonly { value: string; label: string }[] {
  return [
    ...(featured.length ? [{ value: 'featured', label: 'Featured models' }] : []),
    ...SHOW_STEPS.map((n) => ({ value: String(n), label: `Top ${n}` })),
    { value: 'all', label: 'All models' },
  ]
}

// The rows Show keeps of a ranked list (best first): the featured models in ranked order, the first N, or all
// (common.js:409-412). A new list; the one given is left as it is.
export function applyShow<T extends { model: string }>(ranked: readonly T[], show: Show, featured: readonly string[]): T[] {
  if (show === 'featured') return ranked.filter((x) => featured.includes(x.model))
  if (show === 'all') return ranked.slice()
  return ranked.slice(0, show)
}

// The "more" button while rows are hidden: the next of 10, 20 and 50 above what is shown and below the total, else
// every model; under featured always every model. Its value is what it writes to `show`. Undefined when all are shown
// (common.js:413-417).
export function moreStep(shown: number, total: number, show: Show): { value: string; text: string } | undefined {
  if (shown >= total) return undefined
  const next = show === 'featured' ? undefined : SHOW_STEPS.find((n) => n > shown && n < total)
  return {
    value: next === undefined ? 'all' : String(next),
    text: `Show ${next === undefined ? `all ${total}` : `top ${next}`} · ${total - shown} more`,
  }
}
