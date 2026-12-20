// The Data suite's one list of accepted differences (slice 7 task 8): each entry is shown by a link or held by a named
// test, never both and never neither; a held entry's test must be in its file word for word; at the slice's last task
// every comparison and every difference is switched on.
import { describe, expect, it } from 'vitest'
import { COMPARISONS, DATA_LAST_TASK, DATA_TASK, DIFFERENCES, listProblems } from './data-parity.mjs'

const files = /** @type {Record<string, string>} */ ({ 'a.test.ts': "it('holds the thing')\n", 'b.mjs': "verdict('check it')" })
const read = (/** @type {string} */ f) => {
  if (!(f in files)) throw new Error('ENOENT')
  return /** @type {string} */ (files[f])
}
/** @param {Partial<(typeof DIFFERENCES)[number]>} d */
const entry = (d) => ({ id: 'x', from: 5, reason: 'r', decided: 'd', ...d })

describe('listProblems', () => {
  it('the real list, at the real task: nothing wrong, and the task is the last', () => {
    expect(listProblems(DIFFERENCES, DATA_TASK, DATA_LAST_TASK)).toEqual([])
    expect(DATA_TASK).toBe(DATA_LAST_TASK)
    expect(DATA_LAST_TASK).toBe(8)
  })
  it('the real list holds the differences the tasks recorded, each once', () => {
    const ids = DIFFERENCES.map((d) => d.id)
    for (const id of ['D125 (1) names', 'D125 (2) tasks', 'D125 (3) unknown', 'D125 (4) colour', 'D125 (5) plurals', 'D125 (6) no rows', 'D125 (8) kw_', 'en locale', 'D118 (1) guarded cell', 'D118 (2) CR quoted', 'D118 (3) head quoted', 'header guard', 'Download by tabs', 'no rows on each tab'])
      expect(ids).toContain(id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  // Feedback round 1 task 10 (F20): the table sits on the Run tab with no title of its own, as on the old page, so the
  // difference "a panel titled Runs" is gone from the list; two come in, each shown by a link.
  it('round 1 task 10: D125 (7) gone; "Download by tabs" and "no rows on each tab" shown by a link', () => {
    const ids = DIFFERENCES.map((d) => d.id)
    expect(ids).not.toContain('D125 (7) Runs title')
    for (const id of ['Download by tabs', 'no rows on each tab']) expect(DIFFERENCES.find((d) => d.id === id)?.shown).toBe('link')
  })
  it('round 1 task 11: "Data sorting" and "Run tab wording", each shown by a link', () => {
    for (const id of ['Data sorting', 'Run tab wording']) expect(DIFFERENCES.find((d) => d.id === id)?.shown).toBe('link')
  })
  it('a held entry whose test is in its file is fine; one whose test is not, or whose file is not, is named', () => {
    expect(listProblems([entry({ held: [{ file: 'a.test.ts', has: "it('holds the thing')" }] })], 5, undefined, read)).toEqual([])
    const missing = listProblems([entry({ id: 'gone', held: [{ file: 'a.test.ts', has: "it('another thing')" }] })], 5, undefined, read)
    expect(missing.map((p) => p.what)).toEqual(['the test that holds a difference is there, word for word: gone'])
    expect(missing[0]?.got).toBe('not in the file')
    expect(listProblems([entry({ held: [{ file: 'none.ts', has: 'x' }] })], 5, undefined, read)[0]?.got).toBe('no such file')
  })
  it('an entry neither shown nor held, or both, is named', () => {
    expect(listProblems([entry({ id: 'neither' })], 5, undefined, read).map((p) => p.what)).toEqual(['a difference is shown by a link or held by a test, one of the two: neither'])
    expect(listProblems([entry({ id: 'both', shown: 'link', held: [{ file: 'b.mjs', has: "verdict('check it')" }] })], 5, undefined, read).map((p) => p.what)).toEqual([
      'a difference is shown by a link or held by a test, one of the two: both',
    ])
  })
  it('an id listed twice is named', () => {
    expect(listProblems([entry({ id: 'twice', shown: 'link' }), entry({ id: 'twice', shown: 'link' })], 5, undefined, read).map((p) => p.what)).toEqual(['each difference is listed once: twice'])
  })
  it('at the last task, a task below it, or a difference or comparison switched on later, is named', () => {
    const later = entry({ id: 'later', from: 9, shown: 'link' })
    expect(listProblems([later], 8, 8, read).map((p) => p.what)).toEqual(['every listed difference is switched on: later'])
    const low = listProblems([entry({ shown: 'link' })], 7, 8, read).map((p) => p.what)
    expect(low).toContain("the full list holds: DATA_TASK is the slice's last task (8)")
    expect(low).toEqual(expect.arrayContaining(COMPARISONS.filter((c) => c.from > 7).map((c) => `every comparison is switched on: ${c.name}`)))
    // Before the last task (a filtered run passes no `last`), nothing of the kind is asked.
    expect(listProblems([later], 7, undefined, read)).toEqual([])
  })
})
