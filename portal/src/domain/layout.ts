// A run's layout, how its model is split over the cards ("tp2-dp2"; '' for the default). Explorer and Data draw every
// layout; RNGD vs GPU and Releases show the default setup and name any other after its count (the user, 24 Dec). Pure.

/** A count as the pages write it, and the layout where it isn't the default: "×4", "×4 tp2-dp2". */
export const countLabel = (n: number, layout?: string): string => `×${n}${layout ? ` ${layout}` : ''}`

/** The default layout before any other, then by name: the order Explorer picks a count's run in (explorer/compare.ts). */
export const byLayout = (a: string | undefined, b: string | undefined): number => Number(!!a) - Number(!!b) || (a || '').localeCompare(b || '')
