import { describe, expect, it } from 'vitest'
import { csvCell, csvText, DATA_CSV, SHEET_CSV, type CsvValue } from './csv'

// The portal's one CSV writer (slice 7 D118, D122): one cell rule, two forms. The sheet form is Explorer's Batches CSV,
// unchanged byte for byte; the data form is the Data page's, the old page's bytes (no BOM, LF, a final LF).

// Explorer's own cell writer as it stood at a82638e (domain/explorer/export.ts), kept here word for word as the
// reference the shared rule is held to for every cell Explorer writes (text and numbers).
function explorerCellAtA82638e(v: string | number): string {
  const s = typeof v === 'number' ? String(v) : /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// The old Data page's cell writer (viewer/data.js:12), word for word.
function oldDataCell(v: unknown): string {
  let s: string = Array.isArray(v) ? v.join(' ') : v === null || v === undefined ? '' : String(v)
  s = /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
  return s
}

const EXPLORER_CELLS: (string | number)[] = [
  '',
  'Batch',
  'RNGD ×4 · furiosa-llm 2026.4.0',
  'Batches: Output TPS · tok/s',
  'a,b',
  'say "hi"',
  'two\nlines',
  'cr\ronly',
  'crlf\r\nend',
  '=SUM(A1)',
  '+1',
  '-1',
  '@me',
  '\tlead',
  '\rlead',
  ' =not first',
  'x=1',
  '=a,"b"',
  'failed',
  0,
  -1,
  1.5,
  1e-7,
  123456789012,
  Number.NaN,
  Number.POSITIVE_INFINITY,
  -0,
]

describe('csvCell', () => {
  it('writes every text and number cell exactly as Explorer did at a82638e', () => {
    for (const v of EXPLORER_CELLS) expect(csvCell(v), JSON.stringify(v)).toBe(explorerCellAtA82638e(v))
  })
  it('writes what the old Data page wrote for every cell the reference data holds (no guarded start, no CR)', () => {
    const cells: CsvValue[] = [
      'text',
      'meta-llama/Llama-3.1-8B-Instruct',
      'RNGD',
      '2026-11-03T03:00:00',
      'mm-processor-kwargs={"image": {"max_pixels": 1}}',
      'a,b',
      'two\nlines',
      ['enable-prefix-caching', 'chunked-prefill'],
      [],
      null,
      undefined,
      0,
      42,
      1.25,
      1e-7,
      true,
      false,
      '',
    ]
    for (const v of cells) expect(csvCell(v), JSON.stringify(v)).toBe(oldDataCell(v))
  })
  it('an array is its items joined by one space, then written as text', () => {
    expect(csvCell(['a', 'b', 'c'])).toBe('a b c')
    expect(csvCell([])).toBe('')
    expect(csvCell(['a,b', 'c'])).toBe('"a,b c"')
    expect(csvCell(['-x', 'y'])).toBe("'-x y")
  })
  it('null and undefined are empty; a number or a boolean as JavaScript prints it, never guarded', () => {
    expect(csvCell(null)).toBe('')
    expect(csvCell(undefined)).toBe('')
    expect(csvCell(-1)).toBe('-1')
    expect(csvCell(1e-7)).toBe('1e-7')
    expect(csvCell(true)).toBe('true')
    expect(csvCell(false)).toBe('false')
  })
  it('the formula guard: an apostrophe before a text that starts with =, +, -, @, a tab or a CR; a number is not text', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('+1')).toBe("'+1")
    expect(csvCell('-1')).toBe("'-1")
    expect(csvCell('-latency')).toBe("'-latency")
    expect(csvCell('@x')).toBe("'@x")
    expect(csvCell('\tx')).toBe("'\tx")
    expect(csvCell('\rx')).toBe('"\'\rx"')
    expect(csvCell('a=1')).toBe('a=1')
    expect(csvCell(' -1')).toBe(' -1')
  })
  it('quoted when it holds a quote, a comma, a CR or an LF, the quote doubled', () => {
    expect(csvCell('a"b')).toBe('"a""b"')
    expect(csvCell('a,b')).toBe('"a,b"')
    expect(csvCell('a\rb')).toBe('"a\rb"')
    expect(csvCell('a\nb')).toBe('"a\nb"')
    expect(csvCell('"')).toBe('""""')
    expect(csvCell('=a,b')).toBe('"\'=a,b"')
  })
  it('text outside ASCII is written as it is', () => {
    expect(csvCell('×·한글')).toBe('×·한글')
  })
})

describe('csvText', () => {
  const rows: CsvValue[][] = [
    ['kind', 'n'],
    ['text', 4],
    ['a,b', null],
  ]
  it('the data form: no BOM, LF after every row, the last included', () => {
    const text = csvText(rows, DATA_CSV)
    expect(text).toBe('kind,n\ntext,4\n"a,b",\n')
    expect(Buffer.from(text, 'utf8').subarray(0, 3).toString('hex')).not.toBe('efbbbf')
  })
  it('the sheet form: a BOM, CRLF after every row, the last included', () => {
    const text = csvText(rows, SHEET_CSV)
    expect(text).toBe('﻿kind,n\r\ntext,4\r\n"a,b",\r\n')
    expect(Buffer.from(text, 'utf8').subarray(0, 3).toString('hex')).toBe('efbbbf')
  })
  it('the forms are fixed', () => {
    expect(DATA_CSV).toEqual({ bom: false, eol: '\n' })
    expect(SHEET_CSV).toEqual({ bom: true, eol: '\r\n' })
  })
  it('every row, the head row included, goes through the one cell rule', () => {
    expect(csvText([['-latency', 'a"b'], ['x', 'y']], DATA_CSV)).toBe('\'-latency,"a""b"\nx,y\n')
  })
  it('a row of one empty cell is an empty line; no rows is nothing but the BOM, if any', () => {
    expect(csvText([['a'], [''], ['b']], DATA_CSV)).toBe('a\n\nb\n')
    expect(csvText([], DATA_CSV)).toBe('')
    expect(csvText([], SHEET_CSV)).toBe('﻿')
  })
  it('the old Data page\'s runs file, for rows it could write (data.js:13-15)', () => {
    const head = ['kind', 'task', 'flags', 'variant']
    const body: CsvValue[][] = [
      ['text', 'chat', ['a', 'b'], 'mm={"x": 1}'],
      ['scenario', 'rerank', [], null],
    ]
    const old = [head.join(',')].concat(body.map((r) => r.map(oldDataCell).join(','))).join('\n') + '\n'
    expect(csvText([head, ...body], DATA_CSV)).toBe(old)
  })
})
