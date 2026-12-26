// The list of a ranked result (layout plan, task 3): the rows Featured or All keeps, narrowed by the search, and the line
// under the search that says how many. Shared by RNGD vs GPU, which ranks models, and Releases, which ranks rows, a model
// at each device count. Pure.
//
// The line counts one thing, rows: the first number is the rows shown, the total is the rows All shows, and "N more in All"
// is the rest of those the search finds, so the three agree (Codex on layout task 4, L1). Under Featured with a search the
// total is the featured rows, since the button beside it counts those outside. A row can be listed with no multiple (a pair
// whose two runs were sent differently, or a side with no value): it is counted as the rows are, and the line then says how
// many of the rows shown are unranked: "19 of 56 models, 1 unranked". The line and that button are one line on a phone in
// every state, so the words are short, and beside an unranked count they leave out "match".
import type { Patch } from '../settings/types'
import type { Show } from './show'

export interface ModelListInput<R> {
  /** Every row listed, best first, before Show and the search. */
  ranked: readonly R[]
  featured: readonly string[]
  show: Show
  /** The search as typed. */
  q: string
  /** Whether a row has a place in the ranking; every row without it. */
  counts?: (row: R) => boolean
}

export interface ModelListView<R> {
  rows: readonly R[]
  /** The line under the search; '' with nothing ranked, where the result's own line says so. */
  count: string
  /** The rows All adds, and the button that goes there; under Featured, while searching or where it holds none. */
  inAll: { count: number; text: string } | undefined
  /** Why no row is shown; undefined while one is. */
  empty: 'none-ranked' | 'no-featured' | 'no-featured-match' | 'no-match' | undefined
}

// Part of the name, in any case, as Explorer's model picker and Data's search match; the spaces around it aside.
const wanted = (q: string) => q.trim().toLowerCase()

export function modelList<R extends { model: string }>({ ranked, featured, show, q, counts = () => true }: ModelListInput<R>, unit: 'model' | 'row'): ModelListView<R> {
  const text = wanted(q)
  const found = ranked.filter((r) => r.model.toLowerCase().includes(text))
  const listed = (rows: readonly R[]) => (show === 'featured' ? rows.filter((r) => featured.includes(r.model)) : [...rows])
  const rows = listed(found)
  if (!ranked.length) return { rows, count: '', inAll: undefined, empty: 'none-ranked' }
  const more = found.length - rows.length
  const inAll = more > 0 && (text !== '' || !rows.length) ? { count: more, text: `${more} more in All` } : undefined
  if (!rows.length) {
    if (text === '') return { rows, count: `0 of ${units(ranked.length, unit)}${ranked.some(counts) ? '' : ', none ranked'}`, inAll, empty: 'no-featured' }
    return inAll ? { rows, count: `No featured ${unit} matches`, inAll, empty: 'no-featured-match' } : { rows, count: `No ${unit} matches`, inAll, empty: 'no-match' }
  }
  const shown = rows.length
  const none = rows.filter((r) => !counts(r)).length
  const ofFeatured = show === 'featured' && text !== ''
  const matches = text === '' ? '' : shown === 1 ? ' matches' : ' match'
  const of = ofFeatured ? `${shown} of ${listed(ranked).length} featured` : show === 'all' && text === '' ? units(shown, unit) : `${shown} of ${units(ranked.length, unit)}`
  // Of a search that finds unranked rows alone, how many it finds.
  const alone = text === '' ? of : `${ofFeatured ? `${shown} featured` : units(shown, unit)}${matches}`
  const count = none === shown ? `${alone}, ${none === 1 ? 'unranked' : 'none ranked'}` : `${of}${none ? `, ${none} unranked` : matches}`
  return { rows, count, inAll, empty: undefined }
}

// What typing writes: the text as it is, so the field shows what was typed; an emptied one takes the key away. The page
// replaces the address, so the letters typed are never one step of Back each (A10).
export function searchPatch(q: string): Patch {
  return { q: q === '' ? null : q }
}

/** The search and its line in a page's facts blob. */
export interface ListFacts {
  q: string
  count: string
  inAll: { count: number; text: string } | null
  empty: string | null
}
export function listFacts(q: string, view: Omit<ModelListView<unknown>, 'rows'>): ListFacts {
  return { q, count: view.count, inAll: view.inAll ?? null, empty: view.empty ?? null }
}

const units = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`
