// The fact record (slice 7 task 1; the slice 7 plan's Codex review, #7): what a suite writes per fact, and how a run is
// held to the saved record line for line.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { diffLines, digest, FactRecord, recordingModule, saveAsked, tally, withBands } from './fact-record.mjs'
import { takeOut } from './record-rename.mjs'

// Slice 7 task 9, Codex code review #10: "0" or "false" saved the record over the saved one.
describe('saveAsked: PARITY_RECORD_SAVE=1 exactly', () => {
  it('saves on "1" only', () => {
    expect(saveAsked({ PARITY_RECORD_SAVE: '1' })).toBe(true)
    for (const v of [undefined, '', '0', 'false', 'no', 'true']) expect(saveAsked({ PARITY_RECORD_SAVE: v })).toBe(false)
  })
})

describe('digest', () => {
  it('is a short hash of the JSON text, the same for equal values and different for different ones', () => {
    expect(digest({ a: 1 })).toMatch(/^[0-9a-f]{12}$/)
    expect(digest({ a: 1 })).toBe(digest({ a: 1 }))
    expect(digest({ a: 1 })).not.toBe(digest({ a: 2 }))
    expect(digest(undefined)).toBe(digest(undefined))
  })
  it('reads each masked text as its name, so a rebuilt site on another day keeps the record', () => {
    const masks = /** @type {const} */ ([['2026-12-14T19:19:35+00:00', '<generated>']])
    expect(digest({ asOf: '2026-12-14T19:19:35+00:00' }, masks)).toBe(digest({ asOf: '<generated>' }))
    expect(digest({ asOf: '2026-12-14T19:19:35+00:00' })).not.toBe(digest({ asOf: '<generated>' }))
  })
})

describe('diffLines', () => {
  it('nothing when equal', () => expect(diffLines('a\nb\n', 'a\nb\n')).toEqual([]))
  it('each line that differs, with its number and both texts', () => {
    expect(diffLines('a\nb\nc\n', 'a\nB\nc\n')).toEqual(['line 2\n     saved:  b\n     latest: B'])
  })
  it('a line dropped or added shows as a difference, not a pass', () => {
    expect(diffLines('a\nb\n', 'a\n')).not.toEqual([])
    expect(diffLines('a\n', 'a\nb\n')).toEqual(['line 2\n     saved:  \n     latest: b', 'line 3\n     saved:  (none)\n     latest: '])
  })
})

describe('recordingModule', () => {
  it('notes the result of every new…Facts function and leaves the rest alone', () => {
    /** @type {[string, unknown][]} */
    const noted = []
    const m = recordingModule({ newPickFacts: (/** @type {number} */ x) => ({ x }), oldPickFacts: (/** @type {number} */ x) => ({ old: x }), K: 3 }, (name, v) => noted.push([name, v]))
    expect(m.newPickFacts(2)).toEqual({ x: 2 })
    expect(m.oldPickFacts(5)).toEqual({ old: 5 })
    expect(m.K).toBe(3)
    expect(noted).toEqual([['newPickFacts', { x: 2 }]])
  })
})

describe('FactRecord', () => {
  /** @type {string} */
  let dir
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const paths = () => {
    dir = mkdtempSync(join(tmpdir(), 'fact-record-'))
    return { base: join(dir, 'x-facts.txt'), latest: join(dir, 'x-facts.latest.txt') }
  }

  it('one line per fact under its head, outcome and both digests; the head line counts them', () => {
    const r = new FactRecord(paths())
    r.fact('link a', 'cmp 1', 'title', 'same', 'T', 'T')
    r.fact('link a', 'cmp 1', 'rows', 'accepted:names', [1], [2])
    r.head('link a', 'cmp 1', '# 2 facts, 1 accepted, 0 different')
    r.value('link a', 'new page #x', { v: 1 })
    expect(r.lines).toEqual([
      'link a\tcmp 1\t# 2 facts, 1 accepted, 0 different',
      `link a\tcmp 1\ttitle\tsame\t${digest('T')}\t${digest('T')}`,
      `link a\tcmp 1\trows\taccepted:names\t${digest([1])}\t${digest([2])}`,
      `link a\tnew page #x\t${digest({ v: 1 })}`,
    ])
  })

  it('writes the latest; with no saved record there is nothing to diff, and it says so', () => {
    const p = paths()
    const r = new FactRecord(p)
    r.value('l', 'v', 1)
    expect(r.write(false)).toEqual({ saved: false, base: false, lines: 1, diff: [] })
    expect(readFileSync(p.latest, 'utf8')).toBe(`l\tv\t${digest(1)}\n`)
  })

  it('saving makes the latest the saved record; a later equal run passes, a changed value fails', () => {
    const p = paths()
    const one = new FactRecord(p)
    one.value('l', 'v', 1)
    expect(one.write(true).saved).toBe(true)
    const same = new FactRecord(p)
    same.value('l', 'v', 1)
    expect(same.write(false).diff).toEqual([])
    const changed = new FactRecord(p)
    changed.value('l', 'v', 2)
    expect(changed.write(false).diff).toHaveLength(1)
    // The saved record is not touched by a run that does not save.
    expect(readFileSync(p.base, 'utf8')).toBe(`l\tv\t${digest(1)}\n`)
  })

  it('a tab or line break inside a name is one space, so each fact stays one line', () => {
    const r = new FactRecord(paths())
    r.value('a\tb', 'c\nd', 1)
    expect(r.lines[0]?.split('\t').slice(0, 2)).toEqual(['a b', 'c d'])
  })

  it('a saved record written by hand with one line changed fails the diff', () => {
    const p = paths()
    const r = new FactRecord(p)
    r.value('l', 'v', 1)
    r.write(true)
    writeFileSync(p.base, readFileSync(p.base, 'utf8').replace(digest(1), digest(9)))
    const again = new FactRecord(p)
    again.value('l', 'v', 1)
    expect(again.write(false).diff).toHaveLength(1)
  })
})

describe('withBands: a chart’s labels as their bands, for a record that does not hang on layout timing', () => {
  it('each x is the number of its band in order; labels sharing an x share a band', () => {
    expect(withBands([{ x: '147.7', text: 'b1' }, { x: '147.7', text: '2.0×' }, { x: '271.1', text: 'b2' }])).toEqual([
      { band: 0, text: 'b1' },
      { band: 0, text: '2.0×' },
      { band: 1, text: 'b2' },
    ])
  })
  it('the same labels at another chart width give the same record', () => {
    const narrow = [{ x: '147.7', text: 'b1' }, { x: '271.1', text: 'b2' }]
    const wide = [{ x: '165', text: 'b1' }, { x: '323', text: 'b2' }]
    expect(withBands(wide)).toEqual(withBands(narrow))
  })
  it('a band split or joined is a change', () => {
    expect(withBands([{ x: '1', text: 'a' }, { x: '1', text: 'b' }])).not.toEqual(withBands([{ x: '1', text: 'a' }, { x: '2', text: 'b' }]))
  })
})

// Feedback round 1 task 1 (the round plan's Codex review, #3): a suite that printed only counts and differences records
// every fact it compares, so a comparison that compares one row twice and skips another changes the record.
describe('tally: every fact a comparison compares, for the record', () => {
  it('counts each fact once, keeps its two sides, and finds a difference only where they differ', () => {
    const t = tally()
    t.same('title', 'Data', 'Data')
    t.same('total runs', 10, 11)
    t.same('task: the words', 'text', 'Text', 'D125 (2) tasks')
    t.count('the filters\' place', 'beside the title', 'a card', { fact: 'the filters\' place', old: 'x', new: 'y', accepted: 'filter card' })
    t.extra('runs CSV at the same address', 3, 4, { fact: 'runs CSV at the same address', old: 3, new: 4, accepted: 'D125 (3) unknown' })
    const r = t.done()
    expect(r.counted).toBe(4)
    expect(r.found.map((f) => f.fact)).toEqual(['total runs', 'task: the words', 'the filters\' place', 'runs CSV at the same address'])
    expect(r.found[1]?.accepted).toBe('D125 (2) tasks')
    expect(r.facts.map((f) => [f.fact, f.counted, !!f.found])).toEqual([
      ['title', true, false],
      ['total runs', true, true],
      ['task: the words', true, true],
      ["the filters' place", true, true],
      ['runs CSV at the same address', false, true],
    ])
  })

  it('FactRecord.facts writes one line per fact with its outcome, then the head, and takeOut keeps the head true', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tally-'))
    try {
      const t = tally()
      t.same('a', 1, 1)
      t.same('b', 1, 2)
      t.same('c', 1, 2, 'listed')
      t.extra('d', 0, 1, { fact: 'd', old: 0, new: 1, accepted: 'listed' })
      const r = new FactRecord({ base: join(dir, 'base.txt'), latest: join(dir, 'latest.txt') })
      r.facts('link', 'cmp', t.done(), (f) => (f.accepted === 'listed' ? 'accepted:listed' : 'DIFFERENT'))
      r.write(false)
      const text = readFileSync(join(dir, 'latest.txt'), 'utf8')
      const lines = text.split('\n')
      expect(lines[0]).toBe('link\tcmp\t# 3 facts, 2 accepted, 1 different')
      expect(lines.slice(1, 5).map((l) => l.split('\t').slice(2, 4))).toEqual([
        ['a', 'same'],
        ['b', 'DIFFERENT'],
        ['c', 'accepted:listed'],
        ['d', 'accepted:listed (not counted)'],
      ])
      expect(takeOut(text, ['c']).text.split('\n')[0]).toBe('link\tcmp\t# 2 facts, 1 accepted, 1 different')
      expect(takeOut(text, ['d']).text.split('\n')[0]).toBe('link\tcmp\t# 3 facts, 1 accepted, 1 different')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
