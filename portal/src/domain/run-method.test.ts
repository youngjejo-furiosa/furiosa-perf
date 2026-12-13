import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import { explorerLink, runLine, runShape, shapeChoices } from './run-method'

const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part))!

describe('runLine (run.js:84-85)', () => {
  it('a plain run', () => {
    expect(runLine(byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8'))).toBe(
      'NVIDIA H100 80GB HBM3 ×2 · vLLM 0.11.0 · baseline · text · measured 2026-10-01 03:00 UTC',
    )
  })
  it('a run with a layout: after the device count', () => {
    expect(runLine(byId('tp2-dp2'))).toBe(
      'FURIOSA RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0 · baseline · text · measured 2026-11-03 03:00 UTC',
    )
  })
  it('a run with a variant: after the task, as written', () => {
    expect(runLine(byId('max_soft_tokens-560'))).toBe(
      'FURIOSA RNGD ×4 · furiosa-llm 2026.4.0 · baseline · image-text · mm-processor-kwargs={"image": {"max_soft_tokens": 560}} · measured 2026-11-03 03:00 UTC',
    )
  })
  it('the hand-made AIPerf run', () => {
    expect(runLine(byId('aiperf-real-columns'))).toBe(
      'FURIOSA RNGD ×4 · furiosa-llm 2026.4.0 · scenario · chat · measured 2026-11-24 03:00 UTC',
    )
  })
  it('a run from before the results tree', () => {
    expect(runLine(byId('legacy'))).toBe('FURIOSA RNGD ×4 · furiosa-llm 2026.3.0 · baseline · text · measured 2026-07-08 04:53 UTC')
  })
  it('a run with no date leaves the time out and keeps both spaces', () => {
    expect(runLine({ ...byId('legacy'), date: null })).toBe('FURIOSA RNGD ×4 · furiosa-llm 2026.3.0 · baseline · text · measured  UTC')
  })
})

describe('runShape (run.js:44)', () => {
  const text = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')
  it('the asked shape when the run has it', () => {
    expect(runShape(text, '2048/128')).toBe('2048/128')
  })
  it('else 1024/1024 when the run has it', () => {
    expect(runShape(text, '9/9')).toBe('1024/1024')
    expect(runShape(text, undefined)).toBe('1024/1024')
  })
  it('else the first shape', () => {
    expect(runShape(byId('embedding'), undefined)).toBe('128/0#1')
  })
  it('none when the run has no shape (a real AIPerf run)', () => {
    expect(runShape(byId('aiperf-real-columns'), '2000/300')).toBeUndefined()
  })
})

describe('explorerLink: where the back link goes (run.js:81)', () => {
  it('Explorer with the model, the task and the shape shown', () => {
    expect(explorerLink(byId('tp2-dp2'), '2048/128')).toEqual({
      model: 'gemma-4-31B-it-FP8-block',
      task: 'text',
      scen: '2048/128',
    })
  })
  it('the shape as resolved, not as asked', () => {
    expect(explorerLink(byId('tp2-dp2'), 'nonsense').scen).toBe('1024/1024')
  })
  it('no shape when the run has none', () => {
    expect(explorerLink(byId('aiperf-real-columns'), '2000/300')).toEqual({ model: 'aiperf-real-columns', task: 'chat' })
  })
})

describe('shapeChoices: shapes as a reader picks them (run.js:70), for any list of shape keys', () => {
  it('keeps the order given and names each shape as the old tiles do', () => {
    expect(shapeChoices(['128/128', '1024/1024'], 'text')).toEqual([
      { key: '128/128', label: '128/128', kind: 'ISL / OSL' },
      { key: '1024/1024', label: '1024/1024', kind: 'ISL / OSL' },
    ])
  })
  it('names the image, the texts per request and the documents per query', () => {
    expect(shapeChoices(['768/1024@512x512'], 'image-text')[0]).toEqual({ key: '768/1024@512x512', label: '768/1024 · 512² image', kind: 'ISL / OSL' })
    expect(shapeChoices(['128/0#16'], 'embedding')[0]).toEqual({ key: '128/0#16', label: 'ISL 128 · 16 texts / request', kind: 'ISL · request' })
    expect(shapeChoices(['256/0#50'], 'rerank')[0]?.label).toBe('ISL 256 · 50 documents / query')
  })
  it('nothing for no shapes', () => {
    expect(shapeChoices([], 'text')).toEqual([])
  })
})
