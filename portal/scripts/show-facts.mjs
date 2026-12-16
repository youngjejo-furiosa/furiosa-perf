// The old page's one Show select and its "more" button as the new pages draw them (feedback round 1 task 8, F17, F18),
// for the parity of RNGD vs GPU (summary-parity.mjs) and Releases (releases-parity.mjs). Each expectation is worked out
// from the old page's own facts, apart from src/domain/show.ts, so the comparison does not take the page's rules on
// trust: Models (Featured, All) with a featured list; Show (Top 10, 20, 50, All models) only while Models is All, or
// alone with no featured list; no step under Featured but "Show all models" where Featured hides every ranked row; and
// the count line "5 featured models of 32 ranked." while Models is Featured.

/** @typedef {{ value: string, label: string }} Option */
/** @typedef {{ label: string, shown: string, options: string[] } | null} DrawnModels */
/** @typedef {{ label: string, shown: string, options: string[][] } | null} DrawnShow */

const MODELS = { label: 'Models', options: ['Featured', 'All'] }

/**
 * The old select (its label, value, the words it showed and its options) as Models and Show.
 * @param {{ label: string, value: string, shown: string, options: readonly Option[] }} old
 * @returns {{ models: DrawnModels, show: DrawnShow }}
 */
export function expectedShowDrawn(old) {
  const listed = old.options.some((o) => o.value === 'featured')
  const featured = listed && old.value === 'featured'
  return {
    models: listed ? { label: MODELS.label, shown: featured ? 'Featured' : 'All', options: [...MODELS.options] } : null,
    show: featured ? null : { label: old.label, shown: old.shown, options: old.options.filter((o) => o.value !== 'featured').map((o) => [o.value, o.label]) },
  }
}

/**
 * What the new page draws: the chips and the select as read from the bar, the select's options from the blob (the
 * kit's Select draws its list only once opened). What is not drawn is null.
 * @param {readonly { label: string, shown: string, kind: string, options?: string[] }[]} bar
 * @param {Record<string, any>} controls the blob's controls
 * @returns {{ models: DrawnModels, show: DrawnShow }}
 */
export function drawnShow(bar, controls) {
  const chips = bar.find((c) => c.label === 'Models' && c.kind === 'chips')
  const select = bar.find((c) => c.label === 'Show' && c.kind === 'select')
  return {
    models: chips ? { label: chips.label, shown: chips.shown, options: [...(chips.options ?? [])] } : null,
    show: select ? { label: select.label, shown: select.shown, options: (controls?.show?.options ?? []).map((/** @type {Option} */ o) => [o.value, o.label]) } : null,
  }
}

/**
 * Every value the two controls write together, in the old select's order: Models' Featured, then Show's (Models' All
 * writes `all`, which Show holds too).
 * @param {Record<string, any>} controls the blob's controls
 * @returns {string[]}
 */
export function showValues(controls) {
  const models = (controls?.models?.options ?? []).map((/** @type {Option} */ o) => o.value)
  const rows = (controls?.show?.options ?? []).map((/** @type {Option} */ o) => o.value)
  return [...new Set([...models.filter((/** @type {string} */ v) => v === 'featured'), ...rows, ...models])]
}

/**
 * The step button the new page draws, from the old page's: under Featured none, except "Show all models" where Featured
 * hid every ranked row (the old page drew its "more" there); otherwise the old step.
 * @param {{ value: string, text: string } | null} oldMore @param {boolean} featured @param {number} shownCount
 */
export function expectedStep(oldMore, featured, shownCount) {
  if (!featured) return oldMore
  return oldMore && shownCount === 0 ? { value: 'all', text: 'Show all models' } : null
}

/**
 * The count line while Models is Featured: the rows shown of the rows ranked, in the page's unit; none otherwise, and
 * none with nothing ranked.
 * @param {boolean} featured @param {number} shownCount @param {number | null} total @param {'model' | 'row'} unit
 */
export function expectedFeaturedLine(featured, shownCount, total, unit) {
  if (!featured || !total) return null
  return `${shownCount} featured ${unit}${shownCount === 1 ? '' : 's'} of ${total} ranked.`
}
