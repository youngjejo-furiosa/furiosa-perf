import { describe, expect, it } from 'vitest'
import { backendLabel, family, FAMILY_ORDER, famOrder, hardwareLabel, hwName, isRtxPro6000, platformKey, platformLabel } from './platforms'
import platformsSource from './platforms.ts?raw'
import { FAMILY_NAME, powerFigures } from './server-power'

describe('platforms', () => {
  it('family: by the name the hardware carries (common.js:122-128)', () => {
    expect(family('RNGD')).toBe('rngd')
    expect(family('H100-80GB-HBM3')).toBe('h100')
    expect(family('H200-141GB-HBM3e')).toBe('h200')
    expect(family('RTX-PRO-6000')).toBe('rtx')
    expect(family('MI300X')).toBe('other')
  })
  it('hwName: the maker in front, dashes as spaces (explorer.js:35)', () => {
    expect(hwName('RNGD')).toBe('FURIOSA RNGD')
    expect(hwName('H100-80GB-HBM3')).toBe('NVIDIA H100 80GB HBM3')
    expect(hwName('RTX-PRO-6000')).toBe('NVIDIA RTX PRO 6000')
    expect(hwName('MI300X-192GB')).toBe('MI300X 192GB')
  })
  it('backendLabel: vLLM spelt as its makers spell it (common.js:131)', () => {
    expect(backendLabel('vllm')).toBe('vLLM')
    expect(backendLabel('furiosa-llm')).toBe('furiosa-llm')
  })
})

// Slice 5 task 2: the hardware helpers lifted out of Explorer (run-list.ts, compare.ts, series.ts) for RNGD vs GPU and
// Releases. Explorer keeps importing them under their old names from their old modules.
describe('platforms: the lifted hardware helpers', () => {
  it('FAMILY_ORDER and famOrder: RNGD, H100, H200, RTX, then any other hardware (common.js:129-130)', () => {
    expect(FAMILY_ORDER).toEqual({ rngd: 0, h100: 1, h200: 2, rtx: 3, other: 4 })
    const hws = ['MI300X', 'RTX-4090', 'H200-141GB-HBM3e', 'RTX-PRO-6000', 'H100-80GB-HBM3', 'RNGD']
    expect(hws.map(famOrder)).toEqual([4, 3, 2, 3, 1, 0])
    expect([...hws].sort((a, b) => famOrder(a) - famOrder(b))).toEqual([
      'RNGD',
      'H100-80GB-HBM3',
      'H200-141GB-HBM3e',
      'RTX-4090',
      'RTX-PRO-6000',
      'MI300X',
    ])
  })

  // Within the RTX family, which is read from the name as written (common.js:122-128): "rtx-pro-6000" is not in it.
  it('isRtxPro6000: the RTX PRO 6000 by any spelling of its name in the RTX family, and no other RTX card', () => {
    for (const hw of ['RTX-PRO-6000', 'RTX PRO 6000', 'NVIDIA-RTX-PRO-6000-Blackwell', 'RTX_PRO_6000'])
      expect(isRtxPro6000(hw), hw).toBe(true)
    for (const hw of ['RTX-4090', 'RTX-6000-Ada', 'RTX-PRO-5000', 'rtx-pro-6000', 'RNGD', 'H100-80GB-HBM3', 'MI300X', 'PRO-6000'])
      expect(isRtxPro6000(hw), hw).toBe(false)
  })

  it('hardwareLabel: RNGD and RTX PRO 6000 by name; any other hardware as the data has it, dashes as spaces (D48, D87)', () => {
    expect(['RNGD', 'RTX-PRO-6000', 'RTX-4090', 'H100-80GB-HBM3', 'H200-141GB-HBM3e', 'MI300X'].map(hardwareLabel)).toEqual([
      'RNGD',
      'RTX PRO 6000',
      'RTX 4090',
      'H100 80GB HBM3',
      'H200 141GB HBM3e',
      'MI300X',
    ])
  })

  it('platformKey and platformLabel: hardware, backend and version; the label with the shared names (common.js:132-133, D87)', () => {
    const run = { hw: 'RTX-PRO-6000', backend: 'vllm', ver: '0.12.0' }
    expect(platformKey(run)).toBe('RTX-PRO-6000|vllm|0.12.0')
    expect(platformLabel(platformKey(run))).toBe('RTX PRO 6000 · vLLM 0.12.0')
    expect(platformLabel(platformKey({ hw: 'RNGD', backend: 'furiosa-llm', ver: '2026.4.0' }))).toBe('RNGD · furiosa-llm 2026.4.0')
    expect(platformLabel('H100-80GB-HBM3|vllm|0.11.0')).toBe('H100 80GB HBM3 · vLLM 0.11.0')
    expect(platformLabel('MI300X|sglang|0.5.1')).toBe('MI300X · sglang 0.5.1')
  })
})

// Codex #16 (slice 5 plan): the naming rule, and the dependency boundary that keeps it.
//   - A hardware is named by hardwareLabel: what the card is. "RTX 4090" is an RTX 4090.
//   - Server power is named by its power family (server-power.ts's FAMILY_NAME): the old rule gives every RTX card the
//     RTX PRO 6000's server, so the rtx family's field and figure read "RTX PRO 6000" whatever the card (common.js:146).
//   - The two are separate on purpose. platforms.ts imports neither server-power.ts nor any page's module, so a change to
//     a family name cannot rename a hardware, and server power keeps its family names.
describe('platforms: hardware names and server power family names are two rules (Codex #16)', () => {
  const cases = [
    { hw: 'RTX-4090', label: 'RTX 4090', family: 'rtx', power: 'RTX PRO 6000' },
    { hw: 'RTX-PRO-6000', label: 'RTX PRO 6000', family: 'rtx', power: 'RTX PRO 6000' },
    { hw: 'H100-80GB-HBM3', label: 'H100 80GB HBM3', family: 'h100', power: 'H100' },
    { hw: 'H200-141GB-HBM3e', label: 'H200 141GB HBM3e', family: 'h200', power: 'H200' },
    { hw: 'MI300X', label: 'MI300X', family: 'other', power: undefined },
    { hw: 'RNGD', label: 'RNGD', family: 'rngd', power: 'RNGD' },
  ] as const
  it.each(cases)('$hw: hardware "$label", power family $family named "$power"', (c) => {
    expect(hardwareLabel(c.hw)).toBe(c.label)
    expect(family(c.hw)).toBe(c.family)
    expect((FAMILY_NAME as Readonly<Record<string, string>>)[c.family]).toBe(c.power)
  })

  it('server power keeps its family names: Power and cost lists RNGD, RTX PRO 6000, H100, H200', () => {
    expect(powerFigures({}).server.map((s) => s.name)).toEqual(['RNGD', 'RTX PRO 6000', 'H100', 'H200'])
  })

  it('platforms.ts imports neither server power nor any page or Explorer module', () => {
    const imports = [...platformsSource.matchAll(/^\s*import\s[^;]*?from\s+'([^']+)'/gm)].map((m) => m[1])
    for (const from of imports) {
      expect(from, `platforms.ts imports ${from}`).not.toMatch(/server-power|explorer|summary|pages|blocks|shell/)
    }
  })
})
