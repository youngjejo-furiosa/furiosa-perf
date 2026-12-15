// A tile picked from a row of tiles (slice 6 D146): RNGD vs GPU's model tiles, and Releases' tiles of a model and a
// count. The tile is picked, keyed and found again (focus after "more") by its id; its title is what it shows. RNGD vs
// GPU gives the model as both; Releases gives `model|n` as the id, so one model can have two tiles.
export interface PickTile {
  id: string
  title: string
  line: string
  /** The picked tile: drawn selected, and said pressed (aria-pressed; Codex #23 on the slice 5 plan). */
  pressed: boolean
}
