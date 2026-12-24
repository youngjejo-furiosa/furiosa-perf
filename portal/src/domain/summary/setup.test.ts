// RNGD vs GPU's band (layout plan, task 4): the GPU as two selects over one key of the address, what each writes, the
// labels, and the widths taken from every option the index can give.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { gpuChoice, gpuPatch, selectRoom, setupGroups, versionLabel, type SetupKey } from './setup'
import { readSummary, resolveSummary } from './state'
import { INDEX, LINKS, SITE_FEATURED, madeIndex, madeRun } from './summary.testing'

let n = 0
const run = (hw: string, ver: string, extra: Partial<RunSummary> = {}) => madeRun(`r${n++}`, hw, 2, { model: 'm', ver, ...extra })
const at = (runs: RunSummary[], settings: Record<string, string> = {}) => resolveSummary(madeIndex({ runs, files: {} }), {}, readSummary(settings), settings)
const RUNS = [run('RNGD', '2026.4.0'), run('RTX-PRO-6000', '0.12.0'), run('RTX-PRO-6000', '0.11.0'), run('H200', '0.11.0'), run('MI300X', '0.12.0')]
const control = (s: ReturnType<typeof at>, key: SetupKey) => setupGroups(s).flatMap((g) => g.controls).find((c) => c.key === key)

describe('the GPU and its version, over the address\'s one key (A12)', () => {
  it('each GPU once; its versions, "Newest per model" first', () => {
    const { hw, version } = gpuChoice(at(RUNS))
    expect([hw.value, hw.options.map((o) => o.label)]).toEqual(['RTX-PRO-6000', ['H200', 'RTX PRO 6000', 'MI300X']])
    expect([version.value, version.options]).toEqual([
      'hw:RTX-PRO-6000',
      [
        { value: 'hw:RTX-PRO-6000', label: 'Newest per model' },
        { value: 'RTX-PRO-6000|vllm|0.12.0', label: '0.12.0' },
        { value: 'RTX-PRO-6000|vllm|0.11.0', label: '0.11.0' },
      ],
    ])
  })
  it('another GPU keeps the version where it has it, and goes to the newest per model where it doesn\'t', () => {
    const exact = at(RUNS, { gpu: 'RTX-PRO-6000|vllm|0.11.0' })
    expect(gpuPatch(exact, 'hw', 'H200')).toEqual({ gpu: 'H200|vllm|0.11.0' })
    expect(gpuPatch(exact, 'hw', 'MI300X')).toEqual({ gpu: 'hw:MI300X' })
    expect(gpuPatch(at(RUNS), 'hw', 'H200')).toEqual({ gpu: 'hw:H200' })
  })
  it('the same version of another backend is not the same version', () => {
    const s = at([...RUNS, run('MI300X', '0.11.0', { backend: 'sglang' })], { gpu: 'RTX-PRO-6000|vllm|0.11.0' })
    expect(gpuPatch(s, 'hw', 'MI300X')).toEqual({ gpu: 'hw:MI300X' })
  })
  it('choosing what is shown is written, on either select; what isn\'t offered is not', () => {
    const exact = at(RUNS, { gpu: 'RTX-PRO-6000|vllm|0.11.0' })
    expect(gpuPatch(exact, 'hw', 'RTX-PRO-6000')).toEqual({ gpu: 'RTX-PRO-6000|vllm|0.11.0' })
    expect(gpuPatch(at(RUNS), 'hw', 'RTX-PRO-6000')).toEqual({ gpu: 'hw:RTX-PRO-6000' })
    expect(gpuPatch(exact, 'ver', 'RTX-PRO-6000|vllm|0.11.0')).toEqual({ gpu: 'RTX-PRO-6000|vllm|0.11.0' })
    expect(gpuPatch(exact, 'ver', 'H200|vllm|0.11.0')).toBeUndefined()
    expect(gpuPatch(exact, 'hw', 'H100')).toBeUndefined()
  })
  it('on every reference link the two selects offer exactly the address\'s values, and show the one in it', () => {
    for (const l of LINKS) {
      const s = resolveSummary(INDEX, l.featured, readSummary(l.settings), l.settings)
      const { hw, version } = gpuChoice(s)
      const all = hw.options.flatMap((h) => gpuChoice({ ...s, gpuHardware: h.value }).version.options.map((o) => o.value))
      expect([...all].sort(), l.name).toEqual(s.gpuChoices.map((c) => c.value).sort())
      expect(version.options.some((o) => o.value === s.gpu), l.name).toBe(s.gpu !== undefined)
    }
  })
})

describe('labels (A13)', () => {
  it('a version alone; another backend named; the hardware where two platforms share both', () => {
    expect(versionLabel('H200|vllm|0.11.0', 'vllm', ['H200|vllm|0.11.0', 'H200|sglang|0.11.0'])).toBe('0.11.0')
    expect(versionLabel('H200|sglang|0.5', 'vllm', ['H200|sglang|0.5'])).toBe('sglang 0.5')
    const two = ['RNGD|furiosa-llm|2026.4.0', 'RNGD-MAX|furiosa-llm|2026.4.0']
    expect(two.map((k) => versionLabel(k, 'furiosa-llm', two))).toEqual(['2026.4.0, RNGD', '2026.4.0, RNGD MAX'])
  })
  it('two hardware names that read the same are told apart as the data writes them', () => {
    const s = at([run('RNGD', '1'), run('RTX-PRO-6000', '1'), run('RTX-PRO-6000-SE', '1')])
    expect(gpuChoice(s).hw.options.map((o) => o.label)).toEqual(['RTX-PRO-6000', 'RTX-PRO-6000-SE'])
  })
  it('Shape says its kind to a screen reader; no name is a "·"', () => {
    expect([control(at(RUNS), 'scen')?.label, control(at(RUNS), 'scen')?.said]).toEqual(['Shape', 'Shape (ISL / OSL)'])
    expect(JSON.stringify(setupGroups(resolveSummary(INDEX, SITE_FEATURED, {}, {})))).not.toContain('·')
  })
  it('the narrow page\'s line for each group', () => {
    expect(setupGroups(at(RUNS)).map((g) => g.line)).toEqual(['Text, 1024/1024', 'RNGD, furiosa-llm 2026.4.0 vs RTX PRO 6000, newest version per model; devices same as RNGD'])
    expect(setupGroups(at(RUNS, { gpu: 'H200|vllm|0.11.0', dev: '2' }))[1]?.line).toBe('RNGD, furiosa-llm 2026.4.0 vs H200, vLLM 0.11.0; ×2 both sides')
  })
})

describe('widths and empty selects (Codex on the plan, #15 and #16)', () => {
  it('each select\'s room holds every label it shows, on every reference link', () => {
    for (const l of LINKS) {
      const s = resolveSummary(INDEX, l.featured, readSummary(l.settings), l.settings)
      for (const c of setupGroups(s).flatMap((g) => g.controls)) {
        expect(c.widest, `${l.name} ${c.key}`).toBe(selectRoom(INDEX)[c.key])
        for (const o of c.options) expect(c.widest, `${l.name} ${c.key}`).toContain(o.label)
      }
      for (const m of s.metrics) expect(s.room.metric).toContain(m.label)
    }
  })
  it('one option is a select like any other; none leaves it with nothing to draw', () => {
    const one = at([run('RNGD', '1'), run('H200', '1')])
    expect(control(one, 'rngd')?.options).toHaveLength(1)
    const none = at([run('H200', '1')])
    expect(control(none, 'rngd')?.options).toEqual([])
    expect(control(at([run('RNGD', '1')]), 'hw')?.options).toEqual([])
    expect(control(at([run('RNGD', '1')]), 'ver')?.options).toEqual([])
  })
})
