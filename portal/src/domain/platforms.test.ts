import { describe, expect, it } from 'vitest'
import { backendLabel, family, hwName } from './platforms'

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
