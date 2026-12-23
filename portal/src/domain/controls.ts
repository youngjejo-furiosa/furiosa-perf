// The controls a page draws from its domain module (slice 7 D122): what a select shows and offers, for the shared
// selects (blocks/control-select.tsx in a column, ViewBarControl on a bar). RNGD vs GPU, Data and Releases build these.
import type { Patch } from '../settings/types'

// One option: the raw value a choice reports and writes, and the words it shows.
export interface Choice {
  readonly value: string
  readonly label: string
}

// A labelled select. `key` is what a choice is reported with (the address key, as a rule). `value` is the option shown;
// '' is a value like any other (Data's "All", D109), and with no options it is what a control with nothing to choose
// holds (RNGD vs GPU's RNGD with no platform at the shape), drawn disabled and reading "None".
export interface SelectControl<K extends string = string> {
  key: K
  label: string
  value: string
  options: readonly Choice[]
}

// A number field in a page's column (slice 6 D146, lifted from RNGD vs GPU for Releases): an SLO or a Rack power, the
// figure the page computes with as its value.
export interface NumberControl<K extends string = string> {
  key: K
  label: string
  // Written after the field, and said as its description: "kW".
  unit?: string
  value: number
}

// What a number field writes (D83; common.js:466): a value above zero, else the key goes and the default shows.
export function numberPatch(key: string, value: number | null): Patch {
  return { [key]: value !== null && value > 0 ? value : null }
}
