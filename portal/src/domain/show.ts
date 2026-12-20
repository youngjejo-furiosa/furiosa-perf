// Show and "more" (D94): how many ranked models a list shows, best first, so a meeting can stop at the strong ones; and
// the button that shows the next step (common.js:397-417). Shared by RNGD vs GPU and, in slice 6, Releases.
//
// Feedback round 1 (F17, F18): two questions, two controls. "Models" (Featured, All) says which list; "Show" (Top 10,
// 20, 50, All models), drawn only while Models is All, says how many of it. The address is unchanged: `show` still
// holds featured, 10, 20, 50 or all, and every old link opens as before. Featured stays the hand-picked watch list and
// the default; it has no step button, since a step from it led to another list. Where it hides every ranked model, the
// empty line keeps one button, "Show all models" (Codex #14 on the round's plan).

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

// Every value the address's `show` can be set to from the page, as the old Show select listed them (common.js:404-407):
// "Featured models" only with a featured list, then Top 10, 20, 50 and "All models". Models and Show together offer
// exactly these values; a value outside them writes nothing (the pages' selectPatch).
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

// Which list Show draws from (F17): the featured list, or every model ranked (Top N and All).
export function listOf(show: Show): 'featured' | 'all' {
  return show === 'featured' ? 'featured' : 'all'
}

// The Models chips (F17), drawn only with a featured list. Each writes its value to `show`: All writes `all`, the
// value the old "more" from Featured wrote.
export function listChoices(): readonly { value: 'featured' | 'all'; label: string }[] {
  return [
    { value: 'featured', label: 'Featured' },
    { value: 'all', label: 'All' },
  ]
}

// The Show select while Models is All, or alone with no featured list (F17): Top 10, 20, 50 and "All models".
export function rowChoices(): readonly { value: string; label: string }[] {
  return [...SHOW_STEPS.map((n) => ({ value: String(n), label: `Top ${n}` })), { value: 'all', label: 'All models' }]
}

// The "more" button while Top N hides rows: the next of 10, 20 and 50 above what is shown and below the total, else
// every model. Its value is what it writes to `show`. Undefined when all are shown (common.js:413-417), and under
// Featured (F17).
export function moreStep(shown: number, total: number, show: Show): { value: string; text: string } | undefined {
  if (shown >= total || show === 'featured') return undefined
  const next = SHOW_STEPS.find((n) => n > shown && n < total)
  return {
    value: next === undefined ? 'all' : String(next),
    text: `Show ${next === undefined ? `all ${total}` : `top ${next}`} · ${total - shown} more`,
  }
}

export const SHOW_ALL_MODELS = 'Show all models'

// The one button a ranked list or its empty line draws: the "more" step under Top N; under Featured none, except where
// Featured hides every ranked model, when the empty line keeps "Show all models", writing `all` (F17; Codex #14). A
// ranking with nothing in it has none.
export function stepOf(shown: number, total: number, show: Show): { value: string; text: string } | undefined {
  if (show === 'featured') return shown === 0 && total > 0 ? { value: 'all', text: SHOW_ALL_MODELS } : undefined
  return moreStep(shown, total, show)
}

// What Featured holds, as the panel's description while Models is Featured (F18): the featured shown of every one
// ranked. `unit` is what the page ranks: models (RNGD vs GPU), or rows, a model at each device count (Releases; Codex
// #16 on the round's plan), so the count is the page's own. The fuller line waits for Jongwook (question 4).
export function featuredLine(shown: number, total: number, unit: 'model' | 'row' = 'model'): string {
  return `${shown} featured ${unit}${shown === 1 ? '' : 's'} of ${total} ranked.`
}

// Whether the Show select is drawn on a result panel's bar (F17): not while Models is Featured. One rule, which
// ModelsAndShow draws by, for RNGD vs GPU and Releases (feedback round 1 code review #14: it was written twice, used only
// by tests, while the block decided on its own).
export function showDrawn(models: { value: string } | undefined): boolean {
  return models?.value !== 'featured'
}
