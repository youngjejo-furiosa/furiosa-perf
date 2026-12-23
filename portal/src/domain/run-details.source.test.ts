// Run details against its source data (source-data checks, 21 Dec; briefs/source-data-checks.md). For every sample run
// file the page has (a text run, a rerank run, a legacy run, a real AIPerf run, and the Explorer sample's 32) at each of its shapes, the head line,
// the batch table's rows, the picked batch's caption and the Benchmark notes the domain gives the page are compared with
// what the index entry and the run file say, read again here.
import { describe, expect, it } from 'vitest'
import { decodeRunFile, type Point, type RunFile, type RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import aiperfFile from '../data/samples/run-aiperf.json'
import legacyFile from '../data/samples/run-legacy.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import textFile from '../data/samples/run-text.sample.json'
import explorerIndex from '../data/samples/explorer-index.sample.json'
import explorerRuns from '../data/samples/explorer-runs.sample.json'
import { backendName, familyOf, pointsOfShape } from './source-oracle.testing'
import { benchmarkNotes, buildRunMethod, pickedCaption, runLine } from './run-method'

// The head line names hardware as the old run page did: its maker first (FURIOSA, NVIDIA for the GPU families), dashes as spaces.
const headHardware = (hw: string) => (familyOf(hw) === 'rngd' ? 'FURIOSA ' : familyOf(hw) === 'other' ? '' : 'NVIDIA ') + hw.split('-').join(' ')
const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part)) as RunSummary
const FILES: [RunSummary, RunFile][] = [
  [byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8'), textFile as RunFile],
  [byId('rerank'), rerankFile as RunFile],
  [byId('legacy'), legacyFile as RunFile],
  [byId('aiperf-real-columns'), aiperfFile as RunFile],
  // And every run of the Explorer sample with a file: failed batches, and a run that recorded no client command.
  ...(explorerIndex.runs as RunSummary[]).flatMap((r): [RunSummary, RunFile][] => {
    const f = (explorerRuns as unknown as Record<string, RunFile>)[r.id]
    return f ? [[r, f]] : []
  }),
]

interface Case {
  label: string
  run: RunSummary
  file: RunFile
  /** The shape asked for in the address: each of the run's, and none. */
  asked: string | undefined
  /** The shape shown: the asked one if the run has it, else 1024/1024, else the first. */
  shape: string | undefined
  points: Point[]
  /** Each batch's recorded command, if any (keyed by shape and concurrency; by ISL, OSL and concurrency in older data where the shape is alone at its ISL and OSL). */
  command(p: Point): string | undefined
}
const CASES: Case[] = FILES.flatMap(([run, file]) => {
  const loaded = decodeRunFile(file)
  const shapes = run.shapes ?? []
  return [...shapes, undefined].map((asked) => {
    const shape = asked !== undefined && shapes.includes(asked) ? asked : shapes.includes('1024/1024') ? '1024/1024' : shapes[0]
    const sizes = (s: string) => s.split('#')[0]!.split('@')[0]!
    const alone = shape !== undefined && shapes.filter((s) => sizes(s) === sizes(shape)).length === 1
    const commands = (file.details?.commands ?? {}) as Record<string, string>
    return {
      label: `${run.id} at ${asked ?? 'no shape asked'}`,
      run,
      file,
      asked,
      shape,
      points: shape === undefined ? [] : pointsOfShape(loaded.points, shape),
      command: (p: Point) => {
        const own = commands[`${shape}/${String(p.conc)}`]
        const old = alone ? commands[`${sizes(shape as string)}/${String(p.conc)}`] : undefined
        const c = own !== undefined || !alone ? own : old
        return c ? c : undefined
      },
    }
  })
})

const COMPARED: Record<string, number> = {}
function family(check: (c: Case, same: (fact: string, got: unknown, want: unknown) => void) => void) {
  const found: string[] = []
  let compared = 0
  for (const c of CASES)
    check(c, (fact, got, want) => {
      compared++
      if (JSON.stringify(got) !== JSON.stringify(want)) found.push(`${c.label}: ${fact}: got ${JSON.stringify(got)}, the source gives ${JSON.stringify(want)}`)
    })
  const name = (expect.getState().currentTestName ?? '').split(' > ').pop() ?? ''
  COMPARED[name.split(':')[0] as string] = compared
  return found
}
const modelOf = (c: Case) => buildRunMethod(c.run, decodeRunFile(c.file), { shape: c.asked })

describe('Run details against the source data: every sample run file at each shape', () => {
  it('counts: a table row for every batch of the shape, in concurrency order, failed ones marked, and the batches with no command', () => {
    const found = family((c, same) => {
      const m = modelOf(c)
      same('the rows', m.batches.map((b) => [b.conc, b.ok]), c.points.map((p) => [String(p.conc), p.ok]))
      same('the batches with no command', m.missingCommands, c.points.filter((p) => !c.command(p)).length)
    })
    expect(found).toEqual([])
  })

  it('captions: "Full command of b<n> for <shape>. Click a batch below to switch." for the first batch with a command; none when no batch has one', () => {
    const found = family((c, same) => {
      const first = c.points.find((p) => c.command(p))
      same('the caption', pickedCaption(modelOf(c)), first ? `Full command of b${String(first.conc)} for ${c.shape}. Click a batch below to switch.` : null)
    })
    expect(found).toEqual([])
  })

  it('notes: the Benchmark warnings, from the commands the file recorded', () => {
    const found = family((c, same) => {
      const missing = c.points.filter((p) => !c.command(p)).length
      const any = c.points.some((p) => c.command(p))
      same('the notes', benchmarkNotes(modelOf(c)), [
        ...(any ? [] : ['This run did not record its client command; the table shows what the client recorded about each batch instead.']),
        ...(any && missing ? [`${missing} of ${c.points.length} batches have no recorded command.`] : []),
      ])
    })
    expect(found).toEqual([])
  })

  it('device counts: the head line names the hardware, device count and layout, then backend, version, kind, task, variant and the measured time', () => {
    const found = family((c, same) => {
      const r = c.run
      same(
        'the head line',
        runLine(r),
        [`${headHardware(r.hw)} ×${r.n}${r.layout ? ` ${r.layout}` : ''}`, `${backendName(r.backend)} ${r.ver}`, r.kind, r.task, ...(r.variant ? [r.variant] : []), `measured ${(r.date ?? '').replace('T', ' ').slice(0, 16)} UTC`].join(', '),
      )
    })
    expect(found).toEqual([])
  })
})

describe('the Run details source-data checks cover the cases', () => {
  it('each family compares a fixed number of facts', () => {
    expect(COMPARED).toEqual(FACTS)
  })
  it('a failed batch, a batch with no command, a run with none, a run with no shape', () => {
    expect(CASES.some((c) => c.points.some((p) => !p.ok))).toBe(true)
    expect(CASES.some((c) => c.points.some((p) => c.command(p)) && c.points.some((p) => !c.command(p)))).toBe(true)
    expect(CASES.some((c) => c.points.length && !c.points.some((p) => c.command(p)))).toBe(true)
    expect(CASES.some((c) => c.shape === undefined)).toBe(true)
  })
})
// The facts each family compared over every run and shape; set from a run, changed only with a reason.
const FACTS: Record<string, number> = { counts: 208, captions: 104, notes: 104, 'device counts': 104 }
