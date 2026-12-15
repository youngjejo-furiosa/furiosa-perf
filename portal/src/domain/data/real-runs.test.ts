// Task 4's optional check on the real runs list (slice 7 plan, task 4 and builder question 13). The real list is
// internal and stays out of the repository: it is read only from the path in PORTAL_REAL_RUNS_CSV, given at run time,
// and this check prints the head line's column names and counts, never a row or a cell. Without the variable it is
// skipped, with a note.
//
// The file is parsed, each cell typed as the index has it (n, num_points and failed as numbers, flags as a list, the
// rest text), written again by runsCsv in the data form, and compared with its own bytes. A cell the portal's rule
// writes otherwise than the old page (a guarded start, a CR) is counted; the bytes must be equal but for those cells.
//
//   PORTAL_REAL_RUNS_CSV=<path> npx vitest run src/domain/data/real-runs.test.ts
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { parseCsv, typedRun } from './data.testing'
import { RUN_COLUMNS, runsCsv } from './csv'

const PATH = process.env['PORTAL_REAL_RUNS_CSV']
const GUARDED = /^[=+\-@\t\r]/

describe('the real runs list round-trips through the data form (optional)', () => {
  if (!PATH) {
    // A note, not a check: the run says the real list was not read.
    it('skipped: PORTAL_REAL_RUNS_CSV is not set', () => {
      console.log('real runs list: skipped, PORTAL_REAL_RUNS_CSV is not set')
    })
    return
  }
  it('head, counts, and the bytes written again', () => {
    const text = readFileSync(PATH, 'utf8')
    const rows = parseCsv(text)
    const [head = [], ...body] = rows
    const names = head.map((c) => c.text)
    const typed = body.map((cells) => typedRun(names, cells.map((c) => c.text)))
    const cells = body.flat()
    const textCells = body.flatMap((r) => r.filter((_, i) => !['n', 'num_points', 'failed'].includes(names[i] ?? '')))
    const counts = {
      columns: names.length,
      rows: body.length,
      cells: cells.length,
      quoted: cells.filter((c) => c.quoted).length,
      guardedStarts: textCells.filter((c) => GUARDED.test(c.text)).length,
      crs: cells.filter((c) => c.text.includes('\r')).length,
      bom: text.charCodeAt(0) === 0xfeff,
      crlf: text.includes('\r\n'),
      finalLf: text.endsWith('\n'),
    }
    const again = runsCsv(typed as unknown as RunSummary[])
    // Read back, every cell's text is the file's, but for a guarded start, which gains an apostrophe. A CR only changes
    // how a cell is quoted, never its text (slice 7 task 9, Codex code review #11: it was counted as a changed cell).
    const back = parseCsv(again).slice(1)
    const changed = back.flatMap((r, i) => r.filter((c, j) => c.text !== body[i]?.[j]?.text)).length
    const unexpected = back.flatMap((r, i) =>
      r.filter((c, j) => {
        const was = body[i]?.[j]?.text ?? ''
        const guarded = GUARDED.test(was) && !['n', 'num_points', 'failed'].includes(names[j] ?? '')
        return c.text !== (guarded ? `'${was}` : was)
      }),
    ).length
    const same = again === text
    console.log(`real runs list: head ${names.join(',')}`)
    console.log(`real runs list: ${JSON.stringify(counts)}; written again ${same ? 'byte for byte the same' : 'differs'}; cells the guard or the CR rule would change: ${changed}`)
    expect(names.join(',') === RUN_COLUMNS.join(',')).toBe(true)
    expect(counts.bom || counts.crlf || !counts.finalLf).toBe(false)
    expect(back.length).toBe(body.length)
    expect(unexpected).toBe(0)
    expect(changed).toBe(counts.guardedStarts)
    if (counts.guardedStarts + counts.crs === 0) expect(same).toBe(true)
  })
})
