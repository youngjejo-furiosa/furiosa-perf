// A tile picked from a row of tiles (slice 6 D146): RNGD vs GPU's model tiles, and Releases' tiles of a model and a
// count. The tile is picked, keyed and found again (focus after "more") by its id; its title is what it shows. RNGD vs
// GPU gives the model as both; Releases gives `model|n` as the id, so one model can have two tiles.
export interface PickTile {
  id: string
  title: string
  line: string
  /** F29: the figure the tile is ranked by, drawn as its last line in the shared row figure, with the rows' colour rule
   *  (dimmed: below 1×, from the ratio, Codex #1). Optional (Codex #9): Releases keeps Total at the end of `line` until
   *  its task 9. */
  figure?: { shown: string; dimmed: boolean }
  /** The picked tile: drawn selected, and said pressed (aria-pressed; Codex #23 on the slice 5 plan). */
  pressed: boolean
}
