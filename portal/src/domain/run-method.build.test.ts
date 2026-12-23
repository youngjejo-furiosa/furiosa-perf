import { describe, expect, it } from 'vitest'
import { decodeRunFile, toPoint, type LoadedRun, type RawPoint, type RunFile, type RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import aiperfFile from '../data/samples/run-aiperf.json'
import legacyFile from '../data/samples/run-legacy.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import textFile from '../data/samples/run-text.sample.json'
import { batchCommand, batchMethod, benchmarkNotes, buildRunMethod, pickedCaption } from './run-method'

// Every rule of Run details' Server, Benchmark and Environment panels, against run.js:39-79.

const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part))!
const text = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')
const rerank = byId('rerank')
const legacy = byId('legacy')
const aiperf = byId('aiperf-real-columns')
const textRun = decodeRunFile(textFile as RunFile)
const rerankRun = decodeRunFile(rerankFile as RunFile)
const legacyRun = decodeRunFile(legacyFile as RunFile)
const aiperfRun = decodeRunFile(aiperfFile as RunFile)

// A made-up run of one shape, 1024/1024, with the given batches; a batch with `out: 0` failed.
const point = (conc: number, extra: RawPoint = {}) =>
  toPoint({
    'Input Tokens': 1024,
    'Output Tokens': 1024,
    Concurrent: conc,
    'Output Throughput(tok/s)': 100,
    ...extra,
  })
const oneShape: RunSummary = { ...text, client: null, shapes: ['1024/1024'] }
const made = (points: ReturnType<typeof point>[], details: LoadedRun['details']): LoadedRun => ({ points, details })
const cmd = (conc: number, more = '') => `vllm bench serve --model m --max-concurrency ${conc} --num-prompts 16${more}`

describe('buildRunMethod: shapes (run.js:44, 70)', () => {
  it('every shape of the run, labelled as the tiles label it, with the tile’s second line', () => {
    expect(buildRunMethod(text, textRun, {}).shapes).toEqual([
      { key: '128/128', label: '128/128', kind: 'ISL / OSL' },
      { key: '1024/1024', label: '1024/1024', kind: 'ISL / OSL' },
      { key: '2048/128', label: '2048/128', kind: 'ISL / OSL' },
    ])
    expect(buildRunMethod(rerank, rerankRun, {}).shapes[1]).toEqual({
      key: '256/0#50',
      label: 'ISL 256, 50 documents / query',
      kind: 'ISL, documents per query',
    })
  })

  it('the shape asked for when the run has it, else 1024/1024, else the first, else none', () => {
    expect(buildRunMethod(text, textRun, { shape: '128/128' }).shape).toBe('128/128')
    expect(buildRunMethod(text, textRun, { shape: '9/9' }).shape).toBe('1024/1024')
    expect(buildRunMethod(rerank, rerankRun, {}).shape).toBe('256/0#10')
    expect(buildRunMethod(aiperf, aiperfRun, { shape: '2000/300' }).shape).toBeUndefined()
  })
})

describe('buildRunMethod: the batches of the shape (run.js:46, 62-67)', () => {
  it('the shape’s points by concurrency, each named by its concurrency as text', () => {
    const model = buildRunMethod(text, textRun, { shape: '1024/1024' })
    expect(model.batches.map((b) => b.conc)).toEqual(['1', '16', '64', '256'])
  })

  it('each batch’s command made portable: the first --result-dir is gone', () => {
    const model = buildRunMethod(text, textRun, {})
    expect(model.batches[0]!.command).toBe(
      'vllm bench serve --backend openai --base-url http://127.0.0.1:8000 --model Qwen/Qwen3.6-27B-FP8 --dataset-name random --random-input-len 1024 --random-output-len 1024 --max-concurrency 1 --num-prompts 16 --save-result',
    )
  })

  it('a batch with no command, or an empty one, has none', () => {
    const model = buildRunMethod(oneShape, made([point(1), point(4), point(8)], { commands: { '1024/1024/1': cmd(1), '1024/1024/4': '' } }), {})
    expect(model.batches.map((b) => b.command)).toEqual([cmd(1), null, null])
  })

  it('a batch’s own options: those the first command has and every other command also has are shared, the rest are its own, in order', () => {
    const model = buildRunMethod(
      oneShape,
      made([point(1), point(4), point(8)], {
        commands: { '1024/1024/1': cmd(1), '1024/1024/4': cmd(4, ' --seed 7'), '1024/1024/8': cmd(8) },
      }),
      {},
    )
    expect(model.batches.map((b) => b.ownOptions)).toEqual([
      ['--max-concurrency 1'],
      ['--max-concurrency 4', '--seed 7'],
      ['--max-concurrency 8'],
    ])
  })

  it('a failed batch is marked not ok and keeps its command, so it can still be picked (run.js:64)', () => {
    const model = buildRunMethod(rerank, rerankRun, { shape: '4096/0#10', batch: '1' })
    expect(model.batches.map((b) => [b.conc, b.ok, b.command !== null])).toEqual([['1', false, true]])
    expect(model.picked?.conc).toBe('1')
  })

  it('two shapes with the same ISL, OSL and concurrency each keep their own command and parameters (site.py _point_key)', () => {
    const b10 = buildRunMethod(rerank, rerankRun, { shape: '256/0#10' })
    const b50 = buildRunMethod(rerank, rerankRun, { shape: '256/0#50' })
    expect(b10.batches[0]!.command).toContain('--random-batch-size 10')
    expect(b50.batches[0]!.command).toContain('--random-batch-size 50')
    expect(b10.batches[0]!.params).toMatchObject({ 'random-batch-size': 10 })
    expect(b50.batches[0]!.params).toMatchObject({ 'random-batch-size': 50 })
  })

  it('data written before the shape was in the key: a shape alone at its ISL and OSL is still found', () => {
    const image: RunSummary = { ...text, client: null, shapes: ['768/1024@512x512', '1024/1024'] }
    const at4 = toPoint({
      'Input Tokens': 768,
      'Output Tokens': 1024,
      Concurrent: 4,
      Image: '512x512',
      'Output Throughput(tok/s)': 1,
    })
    const old = made([at4], { commands: { '768/1024/4': cmd(4) }, params: { '768/1024/4': { seed: 1 } } })
    const model = buildRunMethod(image, old, { shape: '768/1024@512x512' })
    expect([model.batches[0]!.command, model.batches[0]!.params]).toEqual([cmd(4), { seed: 1 }])
  })

  it('data written before the shape was in the key: two shapes at one ISL and OSL get no command, not the other’s', () => {
    const two: RunSummary = { ...rerank, shapes: ['256/0#10', '256/0#50'] }
    const at1 = toPoint({
      'Input Tokens': 256,
      'Output Tokens': 0,
      Concurrent: 1,
      'Inputs per Request': 10,
      'Sequence Throughput(seq/s)': 1,
    })
    const old = made([at1], { commands: { '256/0/1': cmd(1) }, params: { '256/0/1': { seed: 1 } } })
    const model = buildRunMethod(two, old, { shape: '256/0#10' })
    expect([model.batches[0]!.command, model.batches[0]!.params]).toEqual([null, {}])
  })
})

describe('buildRunMethod: parameter columns (run.js:59, 66)', () => {
  it('every parameter any batch of the shape recorded, in the order first seen; a batch without one has none', () => {
    const model = buildRunMethod(
      oneShape,
      made([point(1), point(4)], {
        params: { '1024/1024/1': { 'num-prompts': 16, seed: 1 }, '1024/1024/4': { rate: 2.5, 'num-prompts': 32 } },
      }),
      {},
    )
    expect(model.paramColumns).toEqual(['num-prompts', 'seed', 'rate'])
    expect(model.batches[1]!.params).toEqual({ rate: 2.5, 'num-prompts': 32 })
  })

  it('a run from before the results tree keeps its recorded measures as parameters', () => {
    const model = buildRunMethod(legacy, legacyRun, {})
    expect(model.paramColumns).toEqual(['max_concurrency', 'num_prompts', 'duration', 'completed', 'failed'])
    expect(model.batches[1]!.params).toEqual({})
  })
})

describe('buildRunMethod: the picked batch (run.js:61)', () => {
  const run = made([point(1), point(4), point(8), point(16)], {
    commands: { '1024/1024/4': cmd(4), '1024/1024/8': cmd(8), '1024/1024/16': cmd(16) },
  })

  it('the batch asked for when it has a command', () => {
    expect(buildRunMethod(oneShape, run, { batch: '8' }).picked).toEqual({ conc: '8', command: cmd(8) })
    expect(buildRunMethod(oneShape, run, { batch: '8' }).batches.map((b) => b.picked)).toEqual([false, false, true, false])
  })

  it('else the first batch that has one: a batch with none asked, an unknown one, or none asked', () => {
    for (const batch of ['1', '32', undefined]) expect(buildRunMethod(oneShape, run, { batch }).picked?.conc).toBe('4')
  })

  it('the asked text is compared as written: "08" is not batch 8', () => {
    expect(buildRunMethod(oneShape, run, { batch: '08' }).picked?.conc).toBe('4')
  })

  it('none when no batch of the shape has a command', () => {
    const model = buildRunMethod(oneShape, made([point(1)], {}), { batch: '1' })
    expect(model.picked).toBeNull()
    expect(model.batches[0]!.picked).toBe(false)
  })
})

describe('buildRunMethod: commands recorded or missing (run.js:57, 68, 72-74)', () => {
  it('counts the batches of the shape that have no command', () => {
    const model = buildRunMethod(legacy, legacyRun, {})
    expect([model.hasCommands, model.missingCommands]).toEqual([true, 1])
  })

  it('no command at all', () => {
    const model = buildRunMethod(oneShape, made([point(1), point(4)], {}), {})
    expect([model.hasCommands, model.missingCommands]).toEqual([false, 2])
  })
})

describe('benchmarkNotes: the warnings, worded as built (run.js:72-73)', () => {
  it('no client command at all: one note, and no count', () => {
    expect(benchmarkNotes(buildRunMethod(oneShape, made([point(1), point(4)], {}), {}))).toEqual([
      'This run did not record its client command; the table shows what the client recorded about each batch instead.',
    ])
  })
  it('some commands missing: the count', () => {
    expect(benchmarkNotes(buildRunMethod(legacy, legacyRun, {}))).toEqual(['1 of 2 batches have no recorded command.'])
  })
  it('every command there: none', () => {
    expect(benchmarkNotes(buildRunMethod(text, textRun, {}))).toEqual([])
  })
  it('a run with no shape and no batch still says it recorded no client command', () => {
    expect(benchmarkNotes(buildRunMethod(aiperf, aiperfRun, {}))).toEqual([
      'This run did not record its client command; the table shows what the client recorded about each batch instead.',
    ])
  })
})

describe('pickedCaption (run.js:71)', () => {
  it('names the batch and the shape as written', () => {
    expect(pickedCaption(buildRunMethod(rerank, rerankRun, { shape: '256/0#50', batch: '64' }))).toBe(
      'Full command of b64 for 256/0#50. Click a batch below to switch.',
    )
  })
  it('none without a picked batch', () => {
    expect(pickedCaption(buildRunMethod(aiperf, aiperfRun, {}))).toBeNull()
  })
})

describe('batchCommand: one batch’s own command, never another’s (the drawer; Codex 7)', () => {
  const run = made([point(1), point(4), point(8)], { commands: { '1024/1024/1': cmd(1), '1024/1024/8': cmd(8) } })
  const model = buildRunMethod(oneShape, run, { batch: '4' })

  it('a batch with a command: that command, as the batch table holds it', () => {
    expect(batchCommand(model, '8')).toEqual({ conc: '8', command: cmd(8) })
  })
  it('a batch with none: null, where the full page picks b1 (run.js:61)', () => {
    expect(model.picked?.conc).toBe('1')
    expect(batchCommand(model, '4')).toBeNull()
  })
  it('a batch the shape lacks: null', () => {
    expect(batchCommand(model, '32')).toBeNull()
  })
})

describe('batchMethod: the drawer’s Benchmark section for the batch shown', () => {
  const some = made([point(1), point(4), point(8)], { commands: { '1024/1024/1': cmd(1), '1024/1024/8': cmd(8) } })

  it('a batch with a command: the command and its caption, no line for a missing one; slice 1’s count note', () => {
    expect(batchMethod(buildRunMethod(oneShape, some, { batch: '8' }), '8')).toEqual({
      command: { conc: '8', command: cmd(8) },
      caption: 'Full command of b8 for 1024/1024',
      missing: null,
      notes: ['1 of 3 batches have no recorded command.'],
    })
  })

  it('a batch with none: "No command was recorded for b4.", no caption, and the count note', () => {
    expect(batchMethod(buildRunMethod(oneShape, some, { batch: '4' }), '4')).toEqual({
      command: null,
      caption: null,
      missing: 'No command was recorded for b4.',
      notes: ['1 of 3 batches have no recorded command.'],
    })
  })

  it('a run with no command at all: the line, and slice 1’s first note without its words on the table the drawer has not', () => {
    expect(batchMethod(buildRunMethod(oneShape, made([point(1), point(4)], {}), {}), '1')).toEqual({
      command: null,
      caption: null,
      missing: 'No command was recorded for b1.',
      notes: ['This run did not record its client command for any batch.'],
    })
  })

  it('every command there: no note', () => {
    expect(batchMethod(buildRunMethod(text, textRun, { shape: '1024/1024', batch: '16' }), '16').notes).toEqual([])
  })

  it('no batch shown: nothing but the notes', () => {
    expect(batchMethod(buildRunMethod(oneShape, made([], {}), {}), undefined)).toEqual({ command: null, caption: null, missing: null, notes: [] })
  })

  it('the shape is written as the address has it', () => {
    expect(batchMethod(buildRunMethod(rerank, rerankRun, { shape: '256/0#50', batch: '64' }), '64').caption).toBe('Full command of b64 for 256/0#50')
  })
})

// Slice 8 task 5: on Embedding and Rerank a batch is the texts of one request, so the drawer steps through concurrencies.
describe('batchMethod on Embedding and Rerank’s drawer: a point is a concurrency', () => {
  const some = made([point(1), point(4), point(8)], { commands: { '1024/1024/1': cmd(1), '1024/1024/8': cmd(8) } })
  it('the caption without the shape, which the drawer’s head says; the notes count concurrencies', () => {
    const b = batchMethod(buildRunMethod(oneShape, some, { batch: '8' }), '8', 'concurrency')
    expect([b.caption, b.notes]).toEqual(['Full command of b8', ['1 of 3 concurrencies have no recorded command.']])
    expect(batchMethod(buildRunMethod(oneShape, made([point(1), point(4)], {}), {}), '1', 'concurrency').notes).toEqual(['This run did not record its client command for any concurrency.'])
  })
})

describe('buildRunMethod: the client (run.js:69)', () => {
  it('the client the run names', () => {
    expect(buildRunMethod(aiperf, aiperfRun, {}).client).toBe('aiperf')
  })
  it('else "vllm bench serve" when the shape’s first recorded command is one', () => {
    expect(buildRunMethod(legacy, legacyRun, {}).client).toBe('vllm bench serve')
  })
  it('only the first recorded command counts', () => {
    const model = buildRunMethod(
      oneShape,
      made([point(1), point(4)], { commands: { '1024/1024/1': 'aiperf profile --concurrency 1', '1024/1024/4': cmd(4) } }),
      {},
    )
    expect(model.client).toBe('')
  })
  it('else nothing', () => {
    expect(buildRunMethod(oneShape, made([point(1)], {}), {}).client).toBe('')
  })
})

describe('buildRunMethod: a real AIPerf run, which records no shape (aiperf.py:97-114)', () => {
  it('no shape, no batch, no picked batch and no parameter column; Server and Environment are there', () => {
    const model = buildRunMethod(aiperf, aiperfRun, {})
    expect([model.shapes, model.shape, model.batches, model.picked, model.paramColumns, model.hasCommands]).toEqual([
      [],
      undefined,
      [],
      null,
      [],
      false,
    ])
    expect(model.server?.command.startsWith('furiosa-llm serve extra/aiperf-real-columns')).toBe(true)
    expect(model.environment.map(([k]) => k)).toEqual(['host', 'devices'])
  })
})

describe('buildRunMethod: Server and Environment (run.js:49-53, 77-79)', () => {
  it('the server command made portable, with its feature flags', () => {
    expect(buildRunMethod(legacy, legacyRun, {}).server).toEqual({
      command: 'furiosa-llm serve extra/legacy --port 8000 --enable-overlap-scheduling --enable-payload-logging',
      flags: ['--enable-overlap-scheduling', '--enable-payload-logging'],
    })
  })
  it('the environment as recorded, in its order, values as they are', () => {
    expect(buildRunMethod(legacy, legacyRun, {}).environment).toEqual([
      ['Framework Version', 'furiosa-llm_2026.3.0'],
      ['Model Info', 'extra/legacy'],
    ])
  })
  it('no environment, or an empty one: no entry', () => {
    expect(buildRunMethod(oneShape, made([], {}), {}).environment).toEqual([])
    expect(buildRunMethod(oneShape, made([], { environment: {} }), {}).environment).toEqual([])
  })
})
