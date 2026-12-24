// The power of an 8-card server and of a rack, which the efficiency metrics divide by.
import type { Patch, RawSettings } from '../settings/types'
import { NARROW_NBSP } from './format'
import { family, type Family } from './platforms'

export type PowerFamily = 'rngd' | 'rtx' | 'h100' | 'h200'

// kW of a standard 8-card server: RNGD and RTX PRO 6000 as in the published efficiency chart; H100 and H200 assumed
// 10.2 kW (HGX) until there is an official figure (common.js:143-145).
export const SERVER_KW: Readonly<Record<PowerFamily, number>> = { rngd: 3.0, rtx: 6.5, h100: 10.2, h200: 10.2 }
export const FAMILY_NAME: Readonly<Record<PowerFamily, string>> = {
  rngd: 'RNGD',
  rtx: 'RTX PRO 6000',
  h100: 'H100',
  h200: 'H200',
}
// kW of a rack filled with whole servers (common.js:203).
export const RACK_KW = 15

// The server power of a hardware, in kW; undefined when there is none.
export type ServerPower = (hw: string) => number | undefined

// A family's server power: the address's kw_<family> when it reads as a number above zero, else the default
// (common.js:148). The old rule reads kw_other too, which gives hardware of no known family a power; kept.
function familyPower(settings: RawSettings, f: Family): number | undefined {
  const o = Number(settings[`kw_${f}`])
  return o > 0 ? o : (SERVER_KW as Readonly<Record<string, number>>)[f]
}

// Server power by hardware, read once from the address (common.js:148-149).
export function serverPower(settings: RawSettings): ServerPower {
  return (hw) => familyPower(settings, family(hw))
}

// Whether a hardware's server power is the address's own figure, typed or in a link, and not the default, whatever it is.
export const powerGiven = (settings: RawSettings, hw: string): boolean => Number(settings[`kw_${family(hw)}`]) > 0

// Rack power: the address's `rack` when it reads as a number above zero, else 15 kW (explorer.js:453, summary.js:13).
export function rackPower(settings: RawSettings): number {
  const o = Number(settings.rack)
  return o > 0 ? o : RACK_KW
}

// The families with a server power to set, in the old order; H100 and H200 are placeholder figures (common.js:144).
export const POWER_FAMILIES: readonly PowerFamily[] = ['rngd', 'rtx', 'h100', 'h200']
const PLACEHOLDER: ReadonlySet<PowerFamily> = new Set(['h100', 'h200'])

export interface PowerFigures {
  server: readonly { family: PowerFamily; name: string; kw: number; placeholder: boolean }[]
  rack: number
}

// Every figure in use: each family's server power and the rack power, read from the address by the old rules.
export function powerFigures(settings: RawSettings): PowerFigures {
  return {
    server: POWER_FAMILIES.map((f) => ({
      family: f,
      name: FAMILY_NAME[f],
      kw: familyPower(settings, f) as number,
      placeholder: PLACEHOLDER.has(f),
    })),
    rack: rackPower(settings),
  }
}

// What a server power field writes (common.js:466): a value above zero, else the key goes and the default shows. The
// figure the address already holds writes nothing; the default, typed, is a figure given, so it is written (Codex on layout
// task 5).
export function powerPatch(settings: RawSettings, f: PowerFamily, kw: number | null): Patch | undefined {
  const key = `kw_${f}`
  const valid = kw !== null && kw > 0
  if (valid ? kw === Number(settings[key]) : !Object.hasOwn(settings, key)) return undefined
  return { [key]: valid ? kw : null }
}

// What the rack power field writes (D62), as a server power field (common.js:464-467): a value above zero, else the
// key goes and 15 kW shows.
export function rackPatch(settings: RawSettings, kw: number | null): Patch | undefined {
  const valid = kw !== null && kw > 0
  if (valid ? kw === Number(settings.rack) : !Object.hasOwn(settings, 'rack')) return undefined
  return { rack: valid ? kw : null }
}

// ---- the "Server power" card (RNGD vs GPU, D99; lifted for Releases, slice 6 D146) ----------------------------------
// Always open (feedback round 1, F11; designer, 15 Dec: "I don't understand why Power and Cost panel should be a
// dropdown"): no closed line, and nothing that opens it by itself. Each field shows its figure followed by "kW".

export interface PowerField {
  family: PowerFamily
  name: string
  kw: number
  /** H100 and H200: placeholder figures (common.js:144). */
  placeholder: boolean
}
export interface PowerCard {
  title: string
  fields: readonly PowerField[]
}

// The server power card, for a metric that divides by server power: a field for each family the caller names, in its
// order, with the figure the page computes with. The caller resolves which families are in use (Codex #16 on the
// slice 6 plan): RNGD vs GPU names RNGD and the compared GPU's family where that has a default figure (summary.js:49),
// so none, one or two; Releases names RNGD alone. No family, no card.
export function powerCard(families: readonly PowerFamily[], settings: RawSettings): PowerCard | undefined {
  if (!families.length) return undefined
  const figures = powerFigures(settings).server
  return {
    // portal-orch's call for slice 5 task 8: no unit in the title; each figure says kW.
    title: 'Server power',
    fields: families.map((f): PowerField => {
      const fig = figures.find((x) => x.family === f)
      return { family: f, name: FAMILY_NAME[f], kw: fig?.kw ?? SERVER_KW[f], placeholder: fig?.placeholder ?? false }
    }),
  }
}

// ---- Explorer's "Server power" control on the chart bar (layout plan, task 1) ----------------------------------------
// One button whose face says the figures in use, and a popover that edits them. Drawn only where the page uses server
// power (explorer/setting-use.ts), for the hardware drawn; rack power is in it only while the rack chart is on.

export interface PowerControl {
  fields: readonly PowerField[]
  // The rack's figure, while the rack chart uses it.
  rack: number | undefined
  // The button's words after its name: "RNGD: 3 kW, RTX PRO 6000: 6.5 kW, rack: 15 kW", a ":" between a name that can end
  // in a number and its figure (Codex on layout task 4, L7).
  face: string
  // The face with the rack in it, whether or not it is used: the button keeps this width, so it holds still when the
  // rack chart is switched.
  widest: string
  // What assistive technology reads on the button.
  said: string
  // Which figures are placeholders, where one is listed.
  note: string | undefined
}

// The families of the hardware drawn, each once, in the old order. Hardware of no known family has no figure to set.
export function powerFamilies(hw: readonly string[]): PowerFamily[] {
  const drawn = new Set<Family>(hw.map(family))
  return POWER_FAMILIES.filter((f) => drawn.has(f))
}

// A figure as JavaScript writes it, every digit kept (the field shows the same), held to its unit.
export const kwText = (kw: number) => `${kw}${NARROW_NBSP}kW`
const PLACEHOLDER_NOTE = `H100 and H200 are placeholder figures (${kwText(SERVER_KW.h100)}, an HGX server) until there is an official one.`

export function powerControl(families: readonly PowerFamily[], rackUsed: boolean, figures: PowerFigures): PowerControl | undefined {
  const fields = figures.server.filter((f) => families.includes(f.family))
  if (!fields.length && !rackUsed) return undefined
  const servers = fields.map((f) => `${f.name}: ${kwText(f.kw)}`)
  const widest = [...servers, `rack: ${kwText(figures.rack)}`].join(', ')
  const face = rackUsed ? widest : servers.join(', ')
  return {
    fields,
    rack: rackUsed ? figures.rack : undefined,
    face,
    widest,
    said: `Server power, ${face}`,
    note: fields.some((f) => f.placeholder) ? PLACEHOLDER_NOTE : undefined,
  }
}
