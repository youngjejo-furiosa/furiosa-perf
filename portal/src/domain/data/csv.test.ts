// The Data page's three CSVs (slice 7, plan task 4; D118, D119): what goes in each file and its name. Held byte for
// byte to the old page's files on every reference link (task 1's reader saved them; data-page.sample.json keeps each
// one's name and SHA-256) and to the old csvOf and modelCsv run in Node (old-viewer.testing.ts, oldData), and, on
// made-up runs and run files, to the old functions with D118's differences stated one by one.
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, RunFile, RunSummary } from '../../data/types'
import { csvText, DATA_CSV, SHEET_CSV } from '../../export/csv'
import { oldData } from '../old-viewer.testing'
import { asRun, idsOf, isSameAddressPair, LINKS, oldState, pairOf, parseCsv, REFERENCE_FILES, RUNS, settingsOf, typedRun } from './data.testing'
import {
  modelCsvName, platformCsvName, POINT_RUN_COLUMNS, pointsCsv, RUN_COLUMNS, RUNS_CSV_NAME, runsCsv, runsFile, tileFile, tileRuns, type DataFile,
} from './csv'
import { filterRuns, readData, resolveData, type DataFilters } from './filters'
import { modelTiles, platformTiles } from './page'

const ALL: DataFilters = { kind: '', dtask: '', hw: '', q: '' }
const run = (id: string, r: Partial<RunSummary> = {}) => asRun({ id, ...r })
const sha = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')
const bytes = (text: string) => [...new TextEncoder().encode(text)]
// Run files loaded as the page loads them: decoded, in a map whose order is the sorted ids, as useLoadRuns gives it
// (task 2), so a file built by walking the map rather than the runs would come out in the wrong order (Codex #5).
const loadedOf = (files: Readonly<Record<string, RunFile>>, ids: readonly string[]): ReadonlyMap<string, LoadedRun> =>
  new Map([...new Set(ids)].sort().map((id) => [id, decodeRunFile(files[id] as RunFile)]))
/** The old page's file for a click, on an index and run files of the test's making. */
async function oldClick(runs: readonly RunSummary[], files: Readonly<Record<string, RunFile>>, target: Parameters<ReturnType<typeof oldData>['click']>[1], st: Record<string, string> = {}) {
  const old = oldData()
  old.setIndex(runs)
  old.setFiles(files)
  const saved = await old.click(st, target)
  expect(saved).toHaveLength(1)
  return saved[0]!
}

describe('the columns are the old page\'s (data.js:5, :19)', () => {
  it('the runs CSV\'s 14 and the points CSV\'s 12 run columns, in their two orders', () => {
    const old = oldData()
    expect([...RUN_COLUMNS]).toEqual(old.RUN_COLUMNS)
    expect([...POINT_RUN_COLUMNS]).toEqual(old.POINT_RUN_COLUMNS)
    expect(RUNS_CSV_NAME).toBe('furiosa-perf-runs.csv')
  })
})

// The data form, byte for byte (Codex #14): no BOM, LF, a final LF; a number or boolean as JavaScript prints it, never
// guarded; text guarded and quoted; nothing for null. The head is text like any other cell (the header rule below).
describe('the data form\'s bytes, by type of cell (Codex #14)', () => {
  it('a runs file: the head, then one row per run; flags joined; null date empty; quotes doubled; LF and a final LF', () => {
    const r = run('id-1', {
      kind: 'baseline', task: 'text', model_id: 'org/m', hw: 'RNGD', n: 4, layout: 'tp2-dp2', backend: 'furiosa-llm', ver: '2026.4.0',
      date: null, num_points: 12, failed: 0, flags: ['enable-x', 'max-y=2'], variant: 'k={"a": 1}',
    })
    const text = runsCsv([r])
    expect(text).toBe(
      'kind,task,model_id,hw,n,layout,backend,ver,date,num_points,failed,flags,variant,id\n' +
        'baseline,text,org/m,RNGD,4,tp2-dp2,furiosa-llm,2026.4.0,,12,0,enable-x max-y=2,"k={""a"": 1}",id-1\n',
    )
    expect(bytes(text).slice(0, 3)).not.toEqual([0xef, 0xbb, 0xbf])
    expect(text.includes('\r')).toBe(false)
    expect(runsCsv([])).toBe(`${RUN_COLUMNS.join(',')}\n`)
  })
  it('a point\'s values: -1 stays -1, the text "-1" becomes \'-1, 1e-7, true and false as printed, null and a missing key empty', () => {
    const file: RunFile = { cols: ['neg', 'negText', 'tiny', 'ok', 'no', 'nul', 'pct'], rows: [[-1, '-1', 1e-7, true, false, null, '+5%']] }
    const other: RunFile = { cols: ['only'], rows: [['x']] }
    const runs = [run('a'), run('b')]
    const text = pointsCsv(runs, loadedOf({ a: file, b: other }, ['a', 'b']))
    const [head, row1, row2, end] = text.split('\n')
    expect(head).toBe('model_id,task,kind,hw,n,layout,backend,ver,date,variant,flags,run_id,neg,negText,tiny,ok,no,nul,pct,only')
    expect(row1!.split(',').slice(12)).toEqual(['-1', "'-1", '1e-7', 'true', 'false', '', "'+5%", ''])
    expect(row2!.split(',').slice(12)).toEqual(['', '', '', '', '', '', '', 'x'])
    expect(end).toBe('')
    expect(bytes(text).slice(-1)).toEqual([0x0a])
  })
  // The header rule: a column name is text from a server or client, so it goes through the same cell rule as every
  // other text cell: guarded when it starts with =, +, -, @, a tab or a CR, then quoted when it holds a quote, comma,
  // CR or LF. The old page wrote the head bare (data.js:24-26); the reference has no such name, so no reference file
  // changes. A name that is a number's text ("10") is text and stays as written.
  it('the head: each name is a text cell, guarded and quoted like one (D118, Codex #14)', () => {
    const file: RunFile = { cols: ['-latency', '=cmd', 'a,b', 'a"b', 'a\nb', 'c\rd', '10', '@x', 'plain'], rows: [[1, 2, 3, 4, 5, 6, 7, 8, 9]] }
    // "10" moves first: an integer-like key comes first in the point's own keys, as on the old page (Codex #5).
    const text = pointsCsv([run('r')], loadedOf({ r: file }, ['r']))
    expect(text.startsWith(`${POINT_RUN_COLUMNS.slice(0, 11).join(',')},run_id,10,'-latency,'=cmd,"a,b","a""b","a\nb","c\rd",'@x,plain\n`)).toBe(true)
  })
  it('the sheet form is still Explorer\'s: a BOM and CRLF, the same cell rule', () => {
    expect(bytes(csvText([['a', '-b'], [-1, 'x,y']], SHEET_CSV))).toEqual(bytes('﻿a,\'-b\r\n-1,"x,y"\r\n'))
  })
})

// D118: the new file equals the old one but in three cases (and the head's guard, the header rule above), none of which
// a reference file reaches. Each is shown on its own against the old code, the difference stated exactly.
describe('D118\'s differences from the old files, one by one, against the old code', () => {
  const index = (variant: string) => [run('r1', { variant }), run('r2', { variant: 'plain' })]
  const both = async (variant: string) => {
    const runs = index(variant)
    const old = await oldClick(runs, {}, { csv: true })
    return { old: old.text, now: runsFile(runs, ALL).text }
  }
  it('a comma, a quote, an LF: quoted as the old page quoted them, the same bytes', async () => {
    for (const v of ['a,b', 'say "hi"', 'line\nbreak', ',', '"', '\n', 'mm-processor-kwargs={"image": {"max_soft_tokens": 560}}']) {
      const { old, now } = await both(v)
      expect(now).toBe(old)
    }
  })
  it('text outside ASCII: the same bytes', async () => {
    const { old, now } = await both('모델 · ä ×4 — 😀')
    expect(bytes(now)).toEqual(bytes(old))
  })
  it('(1) a text cell with a guarded start gains an apostrophe; nothing else changes', async () => {
    for (const v of ['=SUM(A1)', '+1', '-x', '@cmd', '\tTab']) {
      const { old, now } = await both(v)
      expect(now).not.toBe(old)
      expect(now).toBe(old.replace(`,${v},r1\n`, `,'${v},r1\n`))
    }
  })
  it('(2) a cell holding a CR alone is quoted (the old page quoted only on a quote, comma or LF)', async () => {
    const { old, now } = await both('a\rb')
    expect(now).toBe(old.replace(',a\rb,r1\n', ',"a\rb",r1\n'))
  })
  it('a CR at the start: quoted and guarded', async () => {
    const { old, now } = await both('\rx')
    expect(now).toBe(old.replace(',\rx,r1\n', `,"'\rx",r1\n`))
  })
  it('(3) a column name holding a comma, quote or line break is quoted; one with a guarded start gains an apostrophe', async () => {
    const file: RunFile = { cols: ['a,b', 'q"q', 'l\nf', '-neg', 'ok'], rows: [[1, 2, 3, 4, true]] }
    const runs = [run('r1', { model: 'm' })]
    const old = await oldClick(runs, { r1: file }, { model: 'm' })
    const now = tileFile(runs, ALL, { kind: 'model', key: 'm' }, loadedOf({ r1: file }, ['r1']))
    expect(now.name).toBe(old.name)
    expect(now.text).toBe(old.text.replace('run_id,a,b,q"q,l\nf,-neg,ok\n', 'run_id,"a,b","q""q","l\nf",\'-neg,ok\n'))
  })
  it('a number never changes, whatever its sign: -1 and -0.5 as the old page wrote them', async () => {
    const file: RunFile = { cols: ['v'], rows: [[-1], [-0.5], [1e21], [Number.MIN_VALUE]] }
    const runs = [run('r1', { model: 'm' })]
    const old = await oldClick(runs, { r1: file }, { model: 'm' })
    expect(tileFile(runs, ALL, { kind: 'model', key: 'm' }, loadedOf({ r1: file }, ['r1'])).text).toBe(old.text)
  })
})

// Codex #5: the union of raw keys is taken across the tile's runs in index order, then each point in the file's order,
// then the point's own keys as the old page enumerated them (Object.keys of the rebuilt point, common.js:47): never the
// loaded map's order (sorted ids) nor the file's `cols` as written.
describe('the points CSV\'s columns and rows: index order, first seen (Codex #5)', () => {
  const files: Record<string, RunFile> = {
    'z-run': { cols: ['metric', '10', '2', 'shared'], rows: [['m1', 10, 2, 's1'], ['m2', 11, 3, null]] },
    'a-run': { cols: ['shared', 'run_id', 'extra'], rows: [['s3', 'raw-id', true]] },
    'empty-run': { cols: ['never'], rows: [] },
    'm-run': { cols: ['extra', 'late'], rows: [[1e-7, 'x']] },
  }
  const runs = [run('z-run', { model: 'm' }), run('empty-run', { model: 'm' }), run('a-run', { model: 'm', hw: 'H200' }), run('m-run', { model: 'm' })]
  it('reversed ids, differing schemas, integer-like keys, a raw run_id and a run with no point: as the old page wrote it', async () => {
    const old = await oldClick(runs, files, { model: 'm' })
    const now = tileFile(runs, ALL, { kind: 'model', key: 'm' }, loadedOf(files, idsOf(runs)))
    expect(now.text).toBe(old.text)
    const [head, ...rows] = now.text.split('\n')
    expect(head!.split(',').slice(12)).toEqual(['2', '10', 'metric', 'shared', 'run_id', 'extra', 'late'])
    expect(head!.split(',').filter((c) => c === 'run_id')).toHaveLength(2)
    expect(rows.filter(Boolean).map((r) => r.split(',')[11])).toEqual(['z-run', 'z-run', 'a-run', 'm-run'])
    expect(head!.includes('never')).toBe(false)
  })
  it('walks the runs it is given, whatever order the loaded map holds', () => {
    const loaded = loadedOf(files, idsOf(runs))
    expect([...loaded.keys()]).toEqual(['a-run', 'empty-run', 'm-run', 'z-run'])
    const text = pointsCsv(runs, loaded)
    expect(text.split('\n')[1]!.split(',')[11]).toBe('z-run')
  })
  // Slice 7 task 9, Codex code review #1: a column one run lacks is empty in that run's rows (D119), even where its name
  // is also a property every object inherits (constructor, toString, __proto__); it was read through the prototype.
  it('a column a run lacks is empty in its rows, whatever its name (constructor, toString, __proto__)', () => {
    const odd: Record<string, RunFile> = {
      'p-run': { cols: ['constructor', 'toString', '__proto__'], rows: [['c', 't', 'p']] },
      'q-run': { cols: ['x'], rows: [['xv']] },
    }
    const rs = [run('p-run', { model: 'p' }), run('q-run', { model: 'p' })]
    const text = pointsCsv(rs, loadedOf(odd, idsOf(rs)))
    const [head, first, second] = text.split('\n')
    expect(head!.split(',').slice(12)).toEqual(['constructor', 'toString', '__proto__', 'x'])
    expect(first!.split(',').slice(12)).toEqual(['c', 't', 'p', ''])
    expect(second!.split(',').slice(12)).toEqual(['', '', '', 'xv'])
  })
  it('a run whose file is not loaded fails: no file is built from part of the runs', () => {
    expect(() => pointsCsv(runs, loadedOf(files, ['z-run']))).toThrow(/empty-run/)
  })
})

// Codex #1: the reference's names already fit the old allowlist, so a broken cleaner could pass there. Names with runs
// of other characters, Unicode, spaces, a slash, and dots and hyphens that must stay, against the old click handler.
describe('file names (D119; data.js:81, :85; Codex #1)', () => {
  const models = ['gpt-oss-120b', 'Qwen3.6-27B-FP8', 'a b', 'a  //  b', 'x__y', 'a!!@@b', 'α-β.v1', '모델', '.hidden-', 'org/model']
  for (const m of models) {
    it(`model ${JSON.stringify(m)}: runs of other characters become one "-"`, async () => {
      const runs = [run('r', { model: m })]
      const old = await oldClick(runs, { r: { cols: ['v'], rows: [[1]] } }, { model: m })
      expect(modelCsvName(m)).toBe(old.name)
    })
  }
  const keys = ['RNGD|furiosa-llm|2026.4.0', 'H100 80GB HBM3|vllm|0.12.0', 'RTX-PRO-6000|vllm|0.12.0rc1', 'α|β|1.0', 'a/b|c d|1.0']
  for (const k of keys) {
    it(`platform ${JSON.stringify(k)}: runs of other characters become one "_"`, async () => {
      const [hw = '', backend = '', ver = ''] = k.split('|')
      const runs = [run('r', { hw, backend, ver })]
      const old = await oldClick(runs, { r: { cols: ['v'], rows: [[1]] } }, { platform: k })
      expect(platformCsvName(k)).toBe(old.name)
    })
  }
  it('literal names', () => {
    expect(modelCsvName('a  //  b')).toBe('furiosa-perf_a-b.csv')
    expect(modelCsvName('α-β.v1')).toBe('furiosa-perf_---.v1.csv') // α and β are not \w; the hyphen between stays
    expect(platformCsvName('RNGD|furiosa-llm|2026.4.0')).toBe('furiosa-perf_RNGD_furiosa-llm_2026.4.0.csv')
    expect(platformCsvName('a/b|c d|1.0')).toBe('furiosa-perf_a_b_c_d_1.0.csv')
  })
})

describe('which runs a tile\'s file holds: the filtered runs of its model or platform, index order', () => {
  it('from the filters at the click, every model_id of a shared short name, every count and model of a platform', () => {
    const runs = [
      run('1', { model: 'm', model_id: 'org-a/m', hw: 'H200', backend: 'vllm', ver: '0.12.0' }),
      run('2', { model: 'k' }),
      run('3', { model: 'm', model_id: 'org-b/m', n: 8 }),
      run('4', { model: 'm', model_id: 'org-a/m', kind: 'scenario' }),
    ]
    expect(idsOf(tileRuns(runs, ALL, { kind: 'model', key: 'm' }))).toEqual(['1', '3', '4'])
    expect(idsOf(tileRuns(runs, { ...ALL, kind: 'baseline' }, { kind: 'model', key: 'm' }))).toEqual(['1', '3'])
    expect(idsOf(tileRuns(runs, ALL, { kind: 'platform', key: 'RNGD|furiosa-llm|2026.4.0' }))).toEqual(['2', '3', '4'])
  })
})

// The slice's own gate in Node: every file of every reference link, the name and bytes the old page saved.
describe('every reference link: the runs CSV and every tile\'s file have the old page\'s name and bytes', () => {
  const old = oldData()
  old.setIndex(RUNS)
  old.setFiles(REFERENCE_FILES)
  for (const link of LINKS) {
    it(link.name, async () => {
      const { applied } = resolveData(RUNS, readData(settingsOf(link.new)))
      // D110: an unknown value's same-address link: the old page saved files of no run; the new one saves its pair's.
      const want = isSameAddressPair(link.name) ? pairOf(link.name) : link
      if (isSameAddressPair(link.name)) {
        expect(link.csvs.map((c) => c.kind)).toEqual(['runs'])
        expect(link.csvs[0]!.file.lines).toBe(1)
      }
      // The files offered: the runs CSV, then each tile as the page lists them.
      const filtered = filterRuns(RUNS, applied)
      const offered = [{ kind: 'runs', key: '' }, ...[...platformTiles(filtered), ...modelTiles(filtered)].map((t) => ({ kind: t.kind, key: t.key }))]
      expect(offered).toEqual(want.csvs.map((c) => ({ kind: c.kind, key: c.key })))
      for (const c of want.csvs) {
        let file: DataFile
        if (c.kind === 'runs') file = runsFile(RUNS, applied)
        else {
          const tile = { kind: c.kind, key: c.key }
          file = tileFile(RUNS, applied, tile, loadedOf(REFERENCE_FILES, idsOf(tileRuns(RUNS, applied, tile))))
        }
        expect(file.name).toBe(c.file.name)
        expect(sha(file.text)).toBe(c.file.sha256)
        expect(new TextEncoder().encode(file.text).length).toBe(c.file.size)
        // And the old code in Node, on the same state: the same text (a second witness to the browser's bytes).
        const target = c.kind === 'runs' ? { csv: true as const } : c.kind === 'model' ? { model: c.key } : { platform: c.key }
        const saved = await old.click(oldState(want.old), target)
        expect(saved.map((s) => s.name)).toEqual([file.name])
        expect(saved[0]!.text === file.text).toBe(true)
      }
    })
  }
  it('the default link: 61 files, the runs CSV 213 lines and 40,564 bytes, the largest 326,183 bytes', () => {
    const d = LINKS.find((l) => l.name === 'default')!
    expect(d.csvs).toHaveLength(61)
    expect([d.csvs[0]!.file.lines, d.csvs[0]!.file.size]).toEqual([213, 40564])
    expect(Math.max(...d.csvs.map((c) => c.file.size))).toBe(326183)
  })
})

describe('scale (D124): 2,000 runs', () => {
  it('the runs CSV equals the old csvOf', () => {
    const runs = Array.from({ length: 2000 }, (_, i) => run(`r-${i}`, { model: `m-${i % 150}`, flags: i % 3 ? ['a', 'b'] : [], variant: i % 7 ? '' : 'v,"x"' }))
    expect(runsFile(runs, ALL).text === oldData().csvOf(runs)).toBe(true)
  })
})

// The reader the real-runs check uses (data.testing.ts): it must read back what the data form writes, cell for cell,
// before its counts are trusted.
describe('parseCsv and typedRun read the data form back', () => {
  it('quotes, commas, LF, CR, empty cells and a guarded start, as written', () => {
    const rows = [['a', 'b,c', 'd"e', 'f\ng', 'h\ri', '', '-j'], ['1', '', '', '', '', '', '']]
    const text = csvText(rows, DATA_CSV)
    const back = parseCsv(text)
    expect(back.map((r) => r.map((c) => c.text))).toEqual([['a', 'b,c', 'd"e', 'f\ng', 'h\ri', '', "'-j"], rows[1]])
    expect(back[0]!.map((c) => c.quoted)).toEqual([false, true, true, true, true, false, false])
  })
  it('a runs CSV typed back is written again byte for byte', () => {
    const runs = [run('x', { flags: ['a', 'b'], date: null, variant: 'k={"a": 1}', n: 8, num_points: 0 }), run('y')]
    const text = runsCsv(runs)
    const [head, ...body] = parseCsv(text)
    const names = head!.map((c) => c.text)
    expect(runsCsv(body.map((r) => typedRun(names, r.map((c) => c.text))) as unknown as RunSummary[])).toBe(text)
  })
})
