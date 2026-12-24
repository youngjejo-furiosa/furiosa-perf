// For tests and checks only: where the arrows view's marks belong, worked out on its own from the old page's values
// (plan review Codex #9). It reads what the old page held for each row shown (releases.js:44-74, as task 1's reader
// captured it: the releases that measured the row and each one's value) and places every mark by D141's rule, written
// out again here in other terms: base-10 logs, the extent as the largest |log10| of any mark, a release's multiple as
// its value over the first measured one. It shares no code with arrows.ts, grid.ts or band.ts, so a fault in what the
// renderer is given (a linear scale, a tick from rounded steps, a tick pulled onto the shaft) cannot also be here.
// Task 8's check turns these shares into pixels on the drawn track and compares.

/** A row as the old page held it: the releases that measured it, oldest first, and each one's value. */
export interface OracleRow {
  key: string
  measured: readonly string[]
  values: Readonly<Record<string, number>>
}

export interface OraclePlaces {
  /** log10 of the furthest multiple either way: the track runs from -extent to +extent. */
  extent: number
  /** The strip from 0.98× to 1.02×, as shares of the track (0 to 100). */
  strip: { from: number; to: number }
  rows: {
    key: string
    /** 1×, the dot. */
    dot: number
    /** The newest release that measured the row, the arrow's head. */
    head: number
    /** Each release between, oldest first, with its multiple over the first. */
    between: { version: string; k: number; at: number }[]
  }[]
}

// D141: the axis always covers 0.9× to 1/0.9×.
const LEAST = Math.log10(1 / 0.9)

// `every`: all the rows ranked, whose marks set the extent; the rows placed can be fewer (Featured, or a search).
export function oraclePlaces(rows: readonly OracleRow[], higher: boolean, band = 0.02, every: readonly OracleRow[] = rows): OraclePlaces {
  const multiplesOf = (list: readonly OracleRow[]) => list.map((r) => {
    const base = r.values[r.measured[0] as string] as number
    return r.measured.map((v) => {
      const x = r.values[v] as number
      return { version: v, k: higher ? x / base : base / x }
    })
  })
  const multiples = multiplesOf(rows)
  let extent = LEAST
  for (const list of multiplesOf(every)) for (const m of list) extent = Math.max(extent, Math.abs(Math.log10(m.k)))
  const share = (k: number) => ((Math.log10(k) + extent) / (2 * extent)) * 100
  return {
    extent,
    strip: { from: share(1 - band), to: share(1 + band) },
    rows: rows.map((r, i) => {
      const list = multiples[i] as { version: string; k: number }[]
      const last = list[list.length - 1] as { k: number }
      return {
        key: r.key,
        dot: share(1),
        head: share(last.k),
        between: list.slice(1, -1).map((m) => ({ version: m.version, k: m.k, at: share(m.k) })),
      }
    }),
  }
}
