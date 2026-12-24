// Show (D94; layout plan, task 3): which models a ranked list holds, the hand-picked featured ones or every one ranked
// (common.js:397-403). Shared by RNGD vs GPU and Releases, and drawn as one switch beside the search
// (blocks/model-search.tsx); the rows, the search and the count are model-list.ts's. The address's `show` holds
// `featured` or `all`. The old page also had Top 10, 20 and 50: they are gone, since the search finds a model at any
// place in the ranking, and a link that asks for one opens as a link with no `show` does.

export type Show = 'featured' | 'all'

// From the address's `show` and the featured list in use: "all", or no featured list (none for the version, an explicit
// empty one, or a pooling task), is every model; anything else is the featured list.
export function showOf(asked: string | undefined, featured: readonly string[]): Show {
  return asked === 'all' || !featured.length ? 'all' : 'featured'
}

const CHOICES: readonly { value: Show; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'all', label: 'All' },
]
// The switch's choices, which are the values the page writes to `show`; none without a featured list, where every model
// is shown and there is nothing to choose.
export function showChoices(featured: readonly string[]): readonly { value: Show; label: string }[] {
  return featured.length ? CHOICES : []
}
