// What RNGD vs GPU settles on from the address and the index (slice 5, plan task 4; D82, D88-D91): the task, shape,
// platforms and both option lists, the default GPU, Devices asked and applied, the metric, featured and Show, SLO, rack
// and server power, and the runs to load. Expected values: for every reference link, what the old page settled on
// (task 1's reader, through summary-pick.sample.json); for made-up indexes, the old page's own code run on them
// (old-viewer.testing.ts), except where D89 or D90 decide otherwise, each said where it is.
import { describe, expect, it } from 'vitest'
import { asksPoolingBest, comparePickFacts, newPickFacts, poolingBestAccepted } from './pick-facts.testing'
import { readSummary, resolveSummary } from './state'
import { HARDWARE, INDEX, LINKS, madeFile, madeIndex, madeRun, oldOn, sampleFile, type MadeSite } from './summary.testing'

const SETTINGS_FACTS = (found: { fact: string }[]) => found.filter((f) => /^settings|^option labels|No RNGD results|runs loaded/.test(f.fact))

describe('every reference link: what the old page settled on and the runs it loaded', () => {
  it('reads 124 links from the sample', () => {
    expect(LINKS).toHaveLength(124)
  })
  for (const link of LINKS) {
    it(link.name, () => {
      const now = newPickFacts(INDEX, link.featured, link.settings, sampleFile)
      const found = SETTINGS_FACTS(comparePickFacts(link.old, now, HARDWARE).found)
      if (asksPoolingBest(link.settings, now) && link.old.settings.dev === 'best') {
        // D90, D100 (5): the same address on the old page applied Best per side; the new page applies Same as RNGD.
        expect(poolingBestAccepted(link.old, now)).toBe(true)
        expect(found.map((f) => f.fact)).toEqual(['settings: dev'])
      } else if (typeof link.old.settings.show === 'number') {
        // Top 10, 20 and 50 are gone (layout plan, task 3): such a link opens on Featured, or on All with no list.
        expect(found).toMatchObject([{ fact: 'settings: show', old: link.old.settings.show, new: link.old.settings.featured.length ? 'featured' : 'all' }])
      } else expect(found).toEqual([])
    })
  }
})

describe('readSummary', () => {
  it('reads each key of the page as written, and only those', () => {
    expect(readSummary({ task: 'text', scen: '512/0#10', rngd: 'RNGD|furiosa-llm|2026.4.0', gpu: 'hw:RTX-PRO-6000', dev: '04', metric: 'tps', show: '010', q: 'qwen', pick: 'a+b', slo: '15', kw_rngd: '4', sentinel: '1' })).toEqual({
      task: 'text', scen: '512/0#10', rngd: 'RNGD|furiosa-llm|2026.4.0', gpu: 'hw:RTX-PRO-6000', dev: '04', metric: 'tps', show: '010', q: 'qwen', pick: 'a+b',
    })
  })
  it('reads nothing from a key an object inherits', () => {
    expect(readSummary({})).toEqual({})
    expect(readSummary(Object.create({ task: 'rerank' }))).toEqual({})
  })
})

// Made-up sites: each run's file has one point at batch 1 and one at batch 8.
const two = (a: number, b: number) => madeFile([{ conc: 1, out: a }, { conc: 8, out: b }])
function site(runs: ReturnType<typeof madeRun>[], files: Record<string, ReturnType<typeof madeFile>> = {}): MadeSite {
  return { runs, files: Object.fromEntries(runs.map((r) => [r.id, files[r.id] ?? two(100, 400)])) }
}
const resolve = (s: MadeSite, settings: Record<string, string> = {}) => resolveSummary(madeIndex(s), s.featured ?? {}, readSummary(settings), settings)

describe('made-up indexes against the old page', () => {
  it('the RNGD platform\'s runs are loaded whatever shape they measured (D91, summary.js:59)', async () => {
    const s = site([madeRun('r8-other', 'RNGD', 8, { shapes: ['128/128'] }), madeRun('r4', 'RNGD', 4), madeRun('g2', 'RTX-PRO-6000', 2)])
    expect(resolve(s).toLoad).toEqual(['r8-other', 'r4', 'g2'])
    expect((await oldOn(s, {})).loaded).toEqual(['r8-other', 'r4', 'g2'])
  })
  it('an exact GPU platform\'s runs too; "newest per model" only at the shape (D91)', async () => {
    const s = site([madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('g4-other', 'RTX-PRO-6000', 4, { shapes: ['128/128'] })])
    for (const gpu of ['hw:RTX-PRO-6000', 'RTX-PRO-6000|vllm|0.12.0']) {
      expect(resolve(s, { gpu }).toLoad).toEqual((await oldOn(s, { gpu })).loaded)
    }
    expect(resolve(s, { gpu: 'hw:RTX-PRO-6000' }).toLoad).toEqual(['r8', 'g2'])
    expect(resolve(s, { gpu: 'RTX-PRO-6000|vllm|0.12.0' }).toLoad).toEqual(['r8', 'g2', 'g4-other'])
  })
  it('"newest per model" takes the newest version at the shape before a count asked by hand (Codex #8)', async () => {
    const s = site([madeRun('r4', 'RNGD', 4), madeRun('r8', 'RNGD', 8), madeRun('g8-new', 'H100', 8), madeRun('g4-old', 'H100', 4, { ver: '0.11.0' })])
    for (const dev of ['4', '8', 'match']) expect(resolve(s, { gpu: 'hw:H100', dev }).toLoad).toEqual((await oldOn(s, { gpu: 'hw:H100', dev })).loaded)
    // ×4 asked: 0.11.0 measured it, but 0.12.0 is the model's newest at the shape, so no GPU run is brought back.
    expect(resolve(s, { gpu: 'hw:H100', dev: '4' }).toLoad).toEqual(['r4'])
    // At another shape 0.11.0 is the newest that measured it.
    const t = site([madeRun('r4', 'RNGD', 4, { shapes: ['1024/1024', '128/128'] }), madeRun('g8-new', 'H100', 8), madeRun('g4-old', 'H100', 4, { ver: '0.11.0', shapes: ['1024/1024', '128/128'] })])
    expect(resolve(t, { gpu: 'hw:H100', scen: '128/128' }).toLoad).toEqual(['r4', 'g4-old'])
    expect((await oldOn(t, { gpu: 'hw:H100', scen: '128/128' })).loaded).toEqual(['r4', 'g4-old'])
  })
  it('variants and other kinds are left out, then the newest of each measurement kept (Codex #8)', async () => {
    const s = site([
      madeRun('r8-old', 'RNGD', 8, { date: '2026-11-18T03:00:00+00:00' }),
      madeRun('r8-variant', 'RNGD', 8, { date: '2026-11-24T03:00:00+00:00', variant: 'max-num-seqs=64' }),
      madeRun('r8-scenario', 'RNGD', 8, { date: '2026-11-24T03:00:00+00:00', kind: 'scenario' }),
      madeRun('r8-new', 'RNGD', 8, { date: '2026-11-22T03:00:00+00:00' }),
      madeRun('g2', 'RTX-PRO-6000', 2),
    ])
    expect(resolve(s).toLoad).toEqual(['r8-new', 'g2'])
    expect((await oldOn(s, {})).loaded).toEqual(['r8-new', 'g2'])
  })
  it('an RNGD version that did not measure the shape falls back to the newest, with no message (D91)', async () => {
    const s = site([madeRun('r-new', 'RNGD', 8), madeRun('r-old', 'RNGD', 8, { ver: '2026.3.0', shapes: ['128/128'] }), madeRun('g2', 'RTX-PRO-6000', 2)])
    const x = resolve(s, { rngd: 'RNGD|furiosa-llm|2026.3.0' })
    expect(x.rngd).toBe('RNGD|furiosa-llm|2026.4.0')
    expect(x.rngdChoices.map((o) => o.value)).toEqual(['RNGD|furiosa-llm|2026.4.0'])
    expect((await oldOn(s, { rngd: 'RNGD|furiosa-llm|2026.3.0' })).selects.rngd?.value).toBe('RNGD|furiosa-llm|2026.4.0')
  })
  it('RNGD options newest first; GPU options one per hardware in family order, then every exact platform (D88)', async () => {
    const s = site([
      madeRun('r-a', 'RNGD', 8, { ver: '2026.3.0b1' }), madeRun('r-b', 'RNGD', 8), madeRun('r-c', 'RNGD', 8, { ver: '2026.3.0' }),
      madeRun('mi', 'MI300X', 8), madeRun('rtx', 'RTX-PRO-6000', 2), madeRun('h200-old', 'H200', 8, { ver: '0.11.0' }),
      madeRun('h100', 'H100-80GB-HBM3', 8), madeRun('h200', 'H200', 8),
    ])
    const x = resolve(s)
    const old = await oldOn(s, {})
    expect(x.rngdChoices.map((o) => o.value)).toEqual(old.selects.rngd?.options)
    expect(x.gpuChoices.map((o) => o.value)).toEqual(old.selects.gpu?.options)
    expect(x.gpuChoices.map((o) => o.value)).toEqual([
      'hw:H100-80GB-HBM3', 'hw:H200', 'hw:RTX-PRO-6000', 'hw:MI300X',
      'H100-80GB-HBM3|vllm|0.12.0', 'H200|vllm|0.12.0', 'H200|vllm|0.11.0', 'RTX-PRO-6000|vllm|0.12.0', 'MI300X|vllm|0.12.0',
    ])
    // Shared names (D87).
    expect(x.gpuChoices.map((o) => o.label).slice(0, 5)).toEqual([
      'H100 80GB HBM3, newest per model', 'H200, newest per model', 'RTX PRO 6000, newest per model', 'MI300X, newest per model', 'H100 80GB HBM3, vLLM 0.12.0',
    ])
    expect(x.rngdChoices.map((o) => o.label)).toEqual(['RNGD, furiosa-llm 2026.4.0', 'RNGD, furiosa-llm 2026.3.0', 'RNGD, furiosa-llm 2026.3.0b1'])
  })
})

describe('the default GPU (D89)', () => {
  it('RTX PRO 6000 when it measured the shape, also where another RTX card is newer (D100 (6): the old page took that card)', async () => {
    const s = site([madeRun('r8', 'RNGD', 8), madeRun('pro', 'RTX-PRO-6000', 2, { ver: '0.11.0' }), madeRun('4090', 'RTX-4090', 2, { ver: '0.12.0' }), madeRun('h100', 'H100', 8)])
    expect(resolve(s).gpu).toBe('hw:RTX-PRO-6000')
    expect((await oldOn(s, {})).selects.gpu?.value).toBe('hw:RTX-4090')
  })
  it('the old rule where it did not: the first RTX card, else the first GPU', async () => {
    const s = site([madeRun('r8', 'RNGD', 8), madeRun('pro', 'RTX-PRO-6000', 2, { shapes: ['128/128'] }), madeRun('4090', 'RTX-4090', 2), madeRun('h100', 'H100', 8)])
    expect(resolve(s).gpu).toBe('hw:RTX-4090')
    expect((await oldOn(s, {})).selects.gpu?.value).toBe('hw:RTX-4090')
    const t = site([madeRun('r8', 'RNGD', 8), madeRun('mi', 'MI300X', 2), madeRun('h200', 'H200', 8)])
    expect(resolve(t).gpu).toBe('hw:H200')
    expect((await oldOn(t, {})).selects.gpu?.value).toBe('hw:H200')
  })
  it('an asked GPU that measured the shape is kept; any other falls back', () => {
    const s = site([madeRun('r8', 'RNGD', 8), madeRun('pro', 'RTX-PRO-6000', 2), madeRun('h100', 'H100', 8)])
    expect(resolve(s, { gpu: 'H100|vllm|0.12.0' }).gpu).toBe('H100|vllm|0.12.0')
    expect(resolve(s, { gpu: 'H100|vllm|0.12.0' }).gpuHw).toBeUndefined()
    expect(resolve(s, { gpu: 'hw:H100' }).gpuHw).toBe('H100')
    expect(resolve(s, { gpu: 'hw:H200' }).gpu).toBe('hw:RTX-PRO-6000')
  })
  it('no GPU at the shape: none (the old page wrote "hw:undefined") and only RNGD\'s runs', () => {
    const s = site([madeRun('r8', 'RNGD', 8), madeRun('pro', 'RTX-PRO-6000', 2, { shapes: ['128/128'] })])
    const x = resolve(s)
    expect(x.gpu).toBeUndefined()
    expect(x.gpuChoices).toEqual([])
    expect(x.toLoad).toEqual(['r8'])
  })
})

describe('Devices (D90)', () => {
  const s = site([madeRun('r8', 'RNGD', 8), madeRun('r4', 'RNGD', 4), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('h1', 'H100', 1, { shapes: ['128/128'] })])
  it('options: Same as RNGD, Best per side, then every count of the task on any hardware and shape', async () => {
    const x = resolve(s)
    expect(x.counts).toEqual([1, 2, 4, 8])
    expect(x.devChoices).toEqual([
      { value: 'match', label: 'Same as RNGD' }, { value: 'best', label: 'Best per side' },
      { value: '1', label: '×1 both sides' }, { value: '2', label: '×2 both sides' }, { value: '4', label: '×4 both sides' }, { value: '8', label: '×8 both sides' },
    ])
    expect(x.devChoices.map((o) => o.value)).toEqual((await oldOn(s, {})).selects.dev?.options)
  })
  it('a count read as a number (dev=04, Codex #18), best, or else Same as RNGD', async () => {
    const cases: [string | undefined, 'match' | 'best' | number][] = [[undefined, 'match'], ['04', 4], ['4.0', 4], ['8', 8], ['3', 'match'], ['best', 'best'], ['match', 'match'], ['nope', 'match'], ['', 'match']]
    for (const [dev, applied] of cases) {
      const settings: Record<string, string> = dev === undefined ? {} : { dev }
      const x = resolve(s, settings)
      expect(x.dev).toEqual({ asked: dev, applied, shown: String(applied) })
      expect(x.dev.shown).toBe((await oldOn(s, settings)).selects.dev?.value)
    }
  })
  it('a count picks the runs at that count on both sides', () => {
    expect(resolve(s, { dev: '04' }).toLoad).toEqual(['r4'])
  })
  for (const task of ['embedding', 'rerank'] as const) {
    it(`${task}: no Best per side offered; dev=best applies Same as RNGD and stays asked (D100 (5))`, async () => {
      const p = site([madeRun('r8', 'RNGD', 8, { task, shapes: ['512/0#1'] }), madeRun('g2', 'RTX-PRO-6000', 2, { task, shapes: ['512/0#1'] })])
      const x = resolve(p, { task, dev: 'best' })
      expect(x.devChoices.map((o) => o.value)).toEqual(['match', '2', '8'])
      expect(x.devChoices.map((o) => o.value)).toEqual((await oldOn(p, { task, dev: 'best' })).selects.dev?.options)
      expect(x.dev).toEqual({ asked: 'best', applied: 'match', shown: 'match' })
    })
  }
})

describe('metric, featured and Show, SLO, rack and server power', () => {
  const s = site([madeRun('r8', 'RNGD', 8), madeRun('g2', 'RTX-PRO-6000', 2), madeRun('mi', 'MI300X', 8), madeRun('r8e', 'RNGD', 8, { task: 'rerank', shapes: ['512/0#10'] })])
  it('the metric asked when the task lists it, else the task\'s default', () => {
    expect(resolve(s, { metric: 'tps' }).metric.id).toBe('tps')
    expect(resolve(s, { metric: 'epairs' }).metric.id).toBe('tpkw')
    expect(resolve(s, { metric: 'constructor' }).metric.id).toBe('tpkw')
    expect(resolve(s, { task: 'rerank', metric: 'tpkw' }).metric.id).toBe('epairs')
    expect(resolve(s, { task: 'rerank' }).metrics.map((m) => m.id)).toEqual(['etps', 'epairs', 'erps', 'e2el', 'e2el99'])
  })
  it('featured: the RNGD version\'s own list, else the default; none on a pooling task', () => {
    const f = { ...s, featured: { default: ['a'], '2026.4.0': ['b'] } }
    expect(resolve(f).featured).toEqual(['b'])
    expect(resolve(f).show).toBe('featured')
    for (const show of ['10', '20', '50', '010', '1e1']) expect(resolve(f, { show }).show, show).toBe('featured')
    expect(resolve(f, { show: 'all' }).show).toBe('all')
    expect(resolve(f, { task: 'rerank' }).featured).toEqual([])
    for (const show of ['featured', '10', '1e1']) expect(resolve(f, { task: 'rerank', show }).show, show).toBe('all')
    expect(resolve(f, { task: 'rerank' }).show).toBe('all')
  })
  it('the model search: as typed, spaces included; none is \'\'', () => {
    expect(resolve(s).q).toBe('')
    expect(resolve(s, { q: ' Qwen' }).q).toBe(' Qwen')
  })
  it('SLO and rack power above zero, else 20 and 15', () => {
    expect(resolve(s, { slo: '15', rack: '13.5' })).toMatchObject({ slo: 15, rackKw: 13.5 })
    expect(resolve(s, { slo: '-5', rack: '0' })).toMatchObject({ slo: 20, rackKw: 15 })
  })
  it('server power families: RNGD and the compared GPU\'s, for a metric that divides by it (summary.js:49)', () => {
    expect(resolve(s).powerFamilies).toEqual(['rngd', 'rtx'])
    expect(resolve(s, { gpu: 'hw:MI300X' }).powerFamilies).toEqual(['rngd'])
    expect(resolve(s, { gpu: 'MI300X|vllm|0.12.0' }).powerFamilies).toEqual(['rngd'])
    expect(resolve(s, { metric: 'tps' }).powerFamilies).toEqual([])
    expect(resolve(s, { kw_rtx: '8' }).power('RTX-PRO-6000')).toBe(8)
  })
})

// At one text a request the queries are sent at a set rate, so two servers that keep up read 1.00× on Total TPS.
describe('the shape Embedding opens on: 16 texts a request', () => {
  const emb = (id: string, hw: string, shapes: string[], extra = {}) => madeRun(id, hw, 1, { task: 'embedding', shapes, ...extra })
  const pair = (...shapes: string[]) => site([emb('r', 'RNGD', shapes), emb('g', 'RTX-PRO-6000', shapes)])
  const E = { task: 'embedding' }
  it('16 texts at ISL 512, on Total TPS; one text stays in the list', () => {
    const x = resolve(pair('128/0#1', '512/0#1', '128/0#16', '512/0#16'), E)
    expect(x).toMatchObject({ shape: '512/0#16', metric: { id: 'etps' } })
    expect(x.shapes).toContain('512/0#1')
  })
  it('a shape in the address wins, one text included; one no run measured does not', () => {
    const s = pair('512/0#1', '512/0#16')
    expect(resolve(s, { ...E, scen: '512/0#1' }).shape).toBe('512/0#1')
    expect(resolve(s, { ...E, scen: '1024/1024' }).shape).toBe('512/0#16')
  })
  it('with no 16 texts, the smallest request above one text, else one text', () => {
    expect(resolve(pair('512/0#1', '512/0#32', '512/0#8'), E).shape).toBe('512/0#8')
    expect(resolve(pair('128/0#1', '512/0#1'), E).shape).toBe('512/0#1')
  })
  it('the input length it opened on at one text where that request has it, else the shortest', () => {
    expect(resolve(pair('128/0#1', '128/0#16', '2048/0#16'), E).shape).toBe('128/0#16')
    expect(resolve(pair('512/0#1', '2048/0#16', '1024/0#16'), E).shape).toBe('1024/0#16')
  })
  it('only where RNGD and a GPU measured one model, so it never opens on an empty page', () => {
    const s = site([emb('r', 'RNGD', ['512/0#1', '512/0#16', '2048/0#16']), emb('g', 'RTX-PRO-6000', ['512/0#1', '2048/0#16'])])
    expect(resolve(s, E).shape).toBe('2048/0#16')
    const apart = site([emb('r', 'RNGD', ['512/0#1', '512/0#16']), emb('g', 'RTX-PRO-6000', ['512/0#1']), emb('g2', 'RTX-PRO-6000', ['512/0#16'], { model: 'other' })])
    expect(resolve(apart, E).shape).toBe('512/0#1')
  })
  it('an address naming a platform only one text a request has keeps one text, and that platform', () => {
    const s = site([...pair('512/0#1', '512/0#16').runs, emb('h', 'H100-80GB-HBM3', ['512/0#1'])])
    expect(resolve(s, { ...E, gpu: 'hw:H100-80GB-HBM3' })).toMatchObject({ shape: '512/0#1', gpu: 'hw:H100-80GB-HBM3' })
    expect(resolve(s, { ...E, gpu: 'hw:RTX-PRO-6000' }).shape).toBe('512/0#16')
    expect(resolve(s, { ...E, gpu: 'hw:nope' }).shape).toBe('512/0#16')
  })
  it('Rerank, Text and Image + text open as before', () => {
    const at = (task: string, shapes: string[]) => resolve(site([madeRun('r', 'RNGD', 1, { task, shapes }), madeRun('g', 'RTX-PRO-6000', 1, { task, shapes })]), { task }).shape
    expect(at('rerank', ['256/0#16', '512/0#10', '512/0#16'])).toBe('512/0#10')
    expect(at('text', ['128/128', '1024/1024'])).toBe('1024/1024')
    expect(at('image-text', ['768/1024@512x512'])).toBe('768/1024@512x512')
  })
})

describe('empty states', () => {
  it('no RNGD run at the shape: "No RNGD results", nothing to load', async () => {
    const s = site([madeRun('g2', 'RTX-PRO-6000', 2, { task: 'embedding', shapes: ['256/0#4'] }), madeRun('r8', 'RNGD', 8, { task: 'embedding', shapes: ['512/0#1'] })])
    const x = resolve(s, { task: 'embedding', scen: '256/0#4' })
    expect(x.noResults).toBe(true)
    expect(x.toLoad).toEqual([])
    expect((await oldOn(s, { task: 'embedding', scen: '256/0#4' })).html).toContain('No RNGD results for this task.')
  })
  it('no run at all: no task', () => {
    const x = resolve({ runs: [], files: {} })
    expect(x.tasks).toEqual([])
    expect(x.task).toBeUndefined()
    expect(x.noResults).toBe(true)
    expect(x.metric.id).toBe('tpkw')
  })
})
