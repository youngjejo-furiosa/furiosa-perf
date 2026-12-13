// The power of an 8-card server and of a rack, which the efficiency metrics divide by.
import type { Patch, RawSettings } from '../settings/types'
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

// Rack power: the address's `rack` when it reads as a number above zero, else 15 kW (explorer.js:453, summary.js:13).
export function rackPower(settings: RawSettings): number {
  const o = Number(settings.rack)
  return o > 0 ? o : RACK_KW
}

// The families Power and cost lists, in the old order; H100 and H200 are placeholder figures (common.js:144).
export const POWER_FAMILIES: readonly PowerFamily[] = ['rngd', 'rtx', 'h100', 'h200']
const PLACEHOLDER: ReadonlySet<PowerFamily> = new Set(['h100', 'h200'])

export interface PowerFigures {
  server: readonly { family: PowerFamily; name: string; kw: number; placeholder: boolean }[]
  rack: number
}

// What Power and cost shows: each family's server power and the rack power, read from the address by the old rules.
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

// The closed group's two lines. Numbers as the old page wrote them: JavaScript's own, so 3 is "3" (common.js:159).
export function powerSummary(f: PowerFigures): readonly [string, string] {
  return [`Server power: ${f.server.map((x) => `${x.name} ${x.kw} kW`).join(' · ')}`, `Rack power: ${f.rack} kW`]
}

// What a server power field writes (common.js:466): a value above zero, else the key goes and the default shows. The
// figure already shown writes nothing.
export function powerPatch(settings: RawSettings, f: PowerFamily, kw: number | null): Patch | undefined {
  const key = `kw_${f}`
  const valid = kw !== null && kw > 0
  if (valid ? kw === familyPower(settings, f) : !Object.hasOwn(settings, key)) return undefined
  return { [key]: valid ? kw : null }
}

// What the rack power field writes (D62), as a server power field (common.js:464-467): a value above zero, else the
// key goes and 15 kW shows. The figure already shown writes nothing.
export function rackPatch(settings: RawSettings, kw: number | null): Patch | undefined {
  const valid = kw !== null && kw > 0
  if (valid ? kw === rackPower(settings) : !Object.hasOwn(settings, 'rack')) return undefined
  return { rack: valid ? kw : null }
}
