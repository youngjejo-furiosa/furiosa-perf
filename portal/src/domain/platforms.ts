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
