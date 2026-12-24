import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import { pointsAt } from '../../data/shapes'
import type { RunFile, RunSummary } from '../../data/types'
import indexSample from '../../data/samples/explorer-index.sample.json'
import runsSample from '../../data/samples/explorer-runs.sample.json'
import oldSample from '../../data/samples/explorer-old.sample.json'
import rackSample from '../../data/samples/explorer-rack.sample.json'
import imageSample from '../../data/samples/explorer-image.sample.json'
import formulaSample from '../../data/samples/explorer-formula.sample.json'
import { customMetric, readCustomY } from '../custom-y'
import { findMetric, scaleOf, type MetricDef } from '../metrics'
import { oldViewer, type OldExplorer } from '../old-viewer.testing'
import { rackPower, serverPower } from '../server-power'
import { methodLines, rackNote, SCALED_SENTENCE, type BasisInput } from './basis'
import { imageTokens } from './image-text'
import { inPortalWords } from './method-words.testing'

// Explorer's method note (feedback round 1 task 6, F14; question 10): the old page's folded description, whole,
// sentence by sentence in the portal's names. Held to the old code: the old Explorer (explorer.js PAGES.explorer) is run
// in Node on each sample link of four sample sets (old-viewer.testing.ts `explorer`), its fold read from its markup,
// and the portal's lines, given the runs the old page drew in its order, must equal it after the portal's renamings
// (method-words.testing.ts). Which runs the page draws, and in what order, is parity's (explorer-parity.mjs).

interface Sample {
  name: string
  runs: readonly RunSummary[]
  files: Readonly<Record<string, RunFile>>
  links: readonly { name: string; settings: Record<string, string> }[]
}
const SAMPLES: readonly Sample[] = [
  { name: 'old', runs: indexSample.runs as unknown as RunSummary[], files: runsSample as unknown as Record<string, RunFile>, links: oldSample.links as unknown as Sample['links'] },
  { name: 'rack', runs: rackSample.runs as unknown as RunSummary[], files: rackSample.files as unknown as Record<string, RunFile>, links: rackSample.links as unknown as Sample['links'] },
  { name: 'image', runs: imageSample.runs as unknown as RunSummary[], files: imageSample.files as unknown as Record<string, RunFile>, links: imageSample.links as unknown as Sample['links'] },
  { name: 'formula', runs: formulaSample.runs as unknown as RunSummary[], files: formulaSample.files as unknown as Record<string, RunFile>, links: formulaSample.links as unknown as Sample['links'] },
]

// The portal's input for what the old page drew: its model, task, shape, Y and SLO; the runs it drew, in its order;
// the server power, scale and rack power the address asks; each run's image tokens on Image + text.
function inputOf(sample: Sample, settings: Record<string, string>, old: OldExplorer): BasisInput {
  const task = settings.task === 'image-text' ? 'image-text' : 'text'
  const shape = old.selects.scen as string
  const yId = old.selects.y ?? 'tps_kw'
  const y: MetricDef = yId === 'custom' ? customMetric(readCustomY(settings)) : (findMetric(yId) as MetricDef)
  const runs = old.shown.map((id) => sample.runs.find((r) => r.id === id) as RunSummary)
  const tokens = new Map<string, number>()
  if (task === 'image-text')
    for (const r of runs) {
      const file = sample.files[r.id]
      const v = file ? imageTokens(pointsAt(decodeRunFile(file).points, shape)) : null
      if (v !== null) tokens.set(r.id, v)
    }
  return {
    model: old.selects.model,
    task,
    shape,
    y,
    slo: Number(settings.slo) > 0 ? Number(settings.slo) : 20,
    runs,
    compare: { view: 'vs', multiple: undefined, absent: [] },
    generated: '',
    ctx: { serverPower: serverPower(settings), scale: scaleOf(yId, settings.scale) },
    ...(settings.rackview === 'show' ? { rack: { rackKw: rackPower(settings) } } : {}),
    ...(task === 'image-text' ? { imageTokens: tokens } : {}),
  }
}

// The one link where the portal says more: hardware of no known family with kw_other set is named with its power, as
// line 3 names it (Codex 16; portal-orch's call, slice 4 task 5). The old fold left it out.
const NAMES_OTHER = 'MI300X with kw_other=4'

describe('methodLines: the old folded description, held to the old code on every sample link', () => {
  for (const sample of SAMPLES)
    it(`${sample.name}: ${sample.links.length} links, each equal to the old fold in the portal's names`, async () => {
      const old = oldViewer()
      old.setIndex(sample.runs)
      old.setFiles(sample.files as unknown as Record<string, { cols: string[]; rows: unknown[][] }>)
      let compared = 0
      for (const l of sample.links) {
        const o = await old.explorer({ ...l.settings })
        expect(o.folded, l.name).not.toBeNull()
        const lines = methodLines(inputOf(sample, l.settings, o))
        const want = inPortalWords(o.folded as string)
        if (l.name.startsWith(NAMES_OTHER)) {
          expect(want).toContain('8-card server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW.')
          expect(lines.join(' ')).toBe(want.replace('RTX PRO 6000: 6.5 kW.', 'RTX PRO 6000: 6.5 kW, MI300X: 4 kW.'))
        } else expect(lines.join(' '), l.name).toBe(want)
        compared++
      }
      expect(compared).toBe(sample.links.length)
    })
})

const PAIR = oldSample.links.find((l) => l.name.startsWith('the default pair')) as (typeof oldSample.links)[number]
const pairInput = async (settings: Record<string, string> = {}) => {
  const sample = SAMPLES[0] as Sample
  const old = oldViewer()
  old.setIndex(sample.runs)
  old.setFiles(sample.files as unknown as Record<string, { cols: string[]; rows: unknown[][] }>)
  const all: Record<string, string> = { ...(PAIR.settings as unknown as Record<string, string>), ...settings }
  return inputOf(sample, all, await old.explorer(all))
}

describe('methodLines: sentence by sentence', () => {
  it('what is drawn, then the runs, then the server power where Y divides by it: one sentence a line', async () => {
    const lines = methodLines(await pairInput())
    expect(lines[0]).toBe('gemma-4-31B-it-FP8-block, 1024/1024 ISL/OSL.')
    expect(lines[1]).toMatch(/^RNGD ×4 tp2-dp2, furiosa-llm 2026\.4\.0; .*; RTX PRO 6000 ×2, vLLM 0\.12\.0\.$/)
    expect(lines[2]).toBe('Per-device throughput scaled to 8-card server power, RNGD: 3 kW, H100: 10.2 kW, H200: 10.2 kW, RTX PRO 6000: 6.5 kW.')
    expect(lines).toHaveLength(3)
  })
  it('no server power sentence where Y does not divide by it', async () => {
    expect(methodLines(await pairInput({ y: 'ttft50' }))).toHaveLength(2)
  })
  it('the scaling sentence where Scale is on, in the portal\'s words', async () => {
    const lines = methodLines(await pairInput({ y: 'out', scale: '8card' }))
    expect(lines.slice(2)).toEqual([SCALED_SENTENCE])
  })
  it('the rack sentences where the rack chart is on, the rack column\'s own, at the SLO', async () => {
    const lines = methodLines(await pairInput({ rackview: 'show', slo: '30' }))
    expect(lines.slice(3)).toEqual(rackNote(30))
    expect(rackNote(30).join(' ')).toContain('at or above 30 tok/s per user')
  })
  it('never empty: with no run drawn (files on their way), what is drawn alone; no power sentence naming nothing', async () => {
    const i = await pairInput()
    expect(methodLines({ ...i, runs: [] })).toEqual(['gemma-4-31B-it-FP8-block, 1024/1024 ISL/OSL.'])
  })
  it('nothing resolved yet (no model or shape): no line', async () => {
    const i = await pairInput()
    expect(methodLines({ ...i, model: undefined })).toEqual([])
    expect(methodLines({ ...i, shape: undefined })).toEqual([])
  })
})

describe('inPortalWords: the renamings, and nothing else', () => {
  it('a hardware is named as the portal names it; the scale and rack sentences are the portal\'s', () => {
    const old =
      'm, 1024/1024 ISL/OSL. H100-80GB-HBM3 ×2, vLLM 0.11.0, RTX-PRO-6000 ×2, vLLM 0.12.0. Output TPS, total TPS and power are scaled to an 8-card server (× 8 / devices measured). ' +
      'Rack: servers per rack = rack power ÷ 8-card server power, rounded down to whole servers; users per server = the most concurrent users still at ≥ 25 TPS per user, × 8 ÷ devices measured. ≥: the largest batch measured still met the SLO.'
    expect(inPortalWords(old)).toBe(`m, 1024/1024 ISL/OSL. H100 80GB HBM3 ×2, vLLM 0.11.0, RTX PRO 6000 ×2, vLLM 0.12.0. ${SCALED_SENTENCE} ${rackNote(25).join(' ')}`)
  })
  it('text it has no renaming for is left as it is', () => {
    expect(inPortalWords('m, 1024/1024 ISL/OSL.')).toBe('m, 1024/1024 ISL/OSL.')
  })
  it('each server power figure is parted from its name, which can end in a number (Codex on task 4, L7)', () => {
    expect(inPortalWords('Per-device throughput scaled to 8-card server power: RNGD 3 kW, RTX PRO 6000 6.5 kW.')).toBe('Per-device throughput scaled to 8-card server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW.')
  })
})
