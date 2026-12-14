// The hardware and backend of a run, named as the old viewer names them.

export type Family = 'rngd' | 'h100' | 'h200' | 'rtx' | 'other'

// By the name the hardware carries (common.js:122-128).
export function family(hw: string): Family {
  if (hw.includes('RNGD')) return 'rngd'
  if (hw.includes('H200')) return 'h200'
  if (hw.includes('H100')) return 'h100'
  if (hw.includes('RTX')) return 'rtx'
  return 'other'
}

// 'FURIOSA RNGD', 'NVIDIA H100 80GB HBM3' (explorer.js:35).
export function hwName(hw: string): string {
  const f = family(hw)
  return (f === 'rngd' ? 'FURIOSA ' : f === 'other' ? '' : 'NVIDIA ') + hw.replace(/-/g, ' ')
}

// 'vLLM' as its makers spell it; other backends as written (common.js:131).
export function backendLabel(backend: string): string {
  return backend === 'vllm' ? 'vLLM' : backend
}

// The old list's family order (common.js:129-130): RNGD, H100, H200, RTX, then any other hardware. Lifted from
// Explorer's run list (slice 5 task 2) for RNGD vs GPU's Compare with list.
export const FAMILY_ORDER: Readonly<Record<Family, number>> = { rngd: 0, h100: 1, h200: 2, rtx: 3, other: 4 }
export function famOrder(hw: string): number {
  return FAMILY_ORDER[family(hw)]
}

// The RTX PRO 6000 by any spelling of its name. The "rtx" family holds every RTX card (as server power does,
// common.js:122-128), but where a page compares with RTX PRO 6000, another RTX card must not stand in for it.
export function isRtxPro6000(hw: string): boolean {
  return family(hw) === 'rtx' && hw.toUpperCase().replace(/[^A-Z0-9]/g, '').includes('RTXPRO6000')
}

// The naming rule (D48, D87; Codex #16 on the slice 5 plan). A hardware is named for what it is: RNGD as "RNGD", the
// RTX PRO 6000 as "RTX PRO 6000", any other hardware as the data has it, its dashes as spaces ("H100 80GB HBM3",
// "RTX 4090", "MI300X"). Server power is named otherwise, by its power family (server-power.ts's FAMILY_NAME): every RTX
// card takes the RTX PRO 6000's server there, so its field reads "RTX PRO 6000" even for an RTX 4090. The two rules stay
// apart: this module imports neither server power nor any page's module (platforms.test.ts checks it).
const RNGD_NAME = 'RNGD'
const RTX_PRO_6000_NAME = 'RTX PRO 6000'
export function hardwareLabel(hw: string): string {
  if (family(hw) === 'rngd') return RNGD_NAME
  if (isRtxPro6000(hw)) return RTX_PRO_6000_NAME
  return hw.replace(/-/g, ' ')
}

// A platform: one hardware, backend and version (common.js:132): 'RTX-PRO-6000|vllm|0.12.0'.
export function platformKey(run: { hw: string; backend: string; ver: string }): string {
  return `${run.hw}|${run.backend}|${run.ver}`
}

// A platform named with the shared hardware name (common.js:133, D87): 'RTX PRO 6000 · vLLM 0.12.0'.
export function platformLabel(key: string): string {
  const [hw = '', backend = '', ver = ''] = key.split('|')
  return `${hardwareLabel(hw)} · ${backendLabel(backend)} ${ver}`
}
