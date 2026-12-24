// For tests and parity only (feedback round 1 task 6, F14): the old Explorer's folded description ("How this is
// calculated", explorer.js:444-446, :483-484, :519) in the portal's names. Five renamings, and nothing else:
// - a hardware is named as the portal names it everywhere (D48, platforms.ts hardwareLabel): "RTX-PRO-6000 ×2" reads
//   "RTX PRO 6000 ×2", "H100-80GB-HBM3 ×1" reads "H100 80GB HBM3 ×1";
// - the scaling sentence is the portal's (D56, basis.ts SCALED_SENTENCE), as line 2 already says it;
// - the writing rule (separator.ts): a run's facts are joined with commas and the runs with ";", and an image is said after
//   the lengths, "768/1024 ISL/OSL with a 512² image";
// - each server power figure is parted from its name, which can end in a number (Codex on layout task 4, L7): "8-card server
//   power: RNGD 3 kW, RTX PRO 6000 6.5 kW" reads "8-card server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW";
// - the rack sentences are the rack column's note (slice 4 task 5, basis.ts rackNote) at the same SLO.
// Explorer's parity loads this module to compare the note on every link (explorer-parity.mjs), and method.test.ts
// holds the note to the old code run in Node. What the old text says beyond these stays word for word.
import { hardwareLabel } from '../platforms'
import { rackNote, SCALED_SENTENCE } from './basis'

const OLD_SCALED = 'Output TPS, total TPS and power are scaled to an 8-card server (× 8 / devices measured).'
const OLD_RACK =
  /Rack: servers per rack = rack power ÷ 8-card server power, rounded down to whole servers; users per server = the most concurrent users still at ≥ (\S+) TPS per user, × 8 ÷ devices measured\. ≥: the largest batch measured still met the SLO\./

export function inPortalWords(old: string): string {
  return old
    .replace(/ · (\S+) image ISL\/OSL/, ' ISL/OSL with a $1 image')
    .replace(/, (?=\S+ ×\d+(?: \S+)? · )/g, '; ')
    .replace(/ · /g, ', ')
    .replace(/(\S+) ×(\d+)/g, (_, hw: string, n: string) => `${hardwareLabel(hw)} ×${n}`)
    .replace(/8-card server power: ((?:[^,]+ [\d.]+ kW(?:, )?)+)/, (_, list: string) => `8-card server power, ${list.replace(/ (?=[\d.]+ kW)/g, ': ')}`)
    .replace(OLD_SCALED, SCALED_SENTENCE)
    .replace(OLD_RACK, (_, slo: string) => rackNote(Number(slo)).join(' '))
}
