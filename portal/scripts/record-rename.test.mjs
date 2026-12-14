// The parity record's name map (B2 plan, section 3; Codex #1 and #15): a fact whose name states a place on the screen
// is renamed in the task that moves it, and the saved record with the map applied must equal the new record.
import { describe, expect, it } from 'vitest'
import { maskOld, renameRecord } from './record-rename.mjs'

const REC = [
  'link a\t# 3 facts, 0 accepted, 0 different',
  'link a\tmultiple, header\tsame\taaaaaaaaaaaa\tbbbbbbbbbbbb',
  'link a\trun 1 link (header)\tsame\tcccccccccccc\tdddddddddddd',
  'link a\trun 12 link (header)\tDIFFERENT\teeeeeeeeeeee\tffffffffffff',
  'link b, with a fact name in its own name: multiple, header\t# 1 facts, 0 accepted, 0 different',
  'link b, with a fact name in its own name: multiple, header\tPower and cost: closed row equals its fields\tsame\t111111111111\t222222222222',
  '',
].join('\n')

describe('renameRecord', () => {
  it('renames the fact column only, an exact name or a `{n}` pattern, and keeps everything else byte for byte', () => {
    const { text, counts } = renameRecord(REC, [
      ['multiple, header', 'multiple, basis line 2'],
      ['run {n} link (header)', 'run {n} link (caption)'],
    ])
    expect(text.split('\n')).toEqual([
      'link a\t# 3 facts, 0 accepted, 0 different',
      'link a\tmultiple, basis line 2\tsame\taaaaaaaaaaaa\tbbbbbbbbbbbb',
      'link a\trun 1 link (caption)\tsame\tcccccccccccc\tdddddddddddd',
      'link a\trun 12 link (caption)\tDIFFERENT\teeeeeeeeeeee\tffffffffffff',
      // The comparison's own name is not a fact: untouched.
      'link b, with a fact name in its own name: multiple, header\t# 1 facts, 0 accepted, 0 different',
      'link b, with a fact name in its own name: multiple, header\tPower and cost: closed row equals its fields\tsame\t111111111111\t222222222222',
      '',
    ])
    expect(counts).toEqual([1, 2])
  })

  it('an entry that renames nothing is an error, so a mistyped name cannot pass as a proof', () => {
    expect(() => renameRecord(REC, [['multiple, headr', 'x']])).toThrow(/renamed no line: multiple, headr/)
  })

  it('a name that would become one already in the record is an error (two facts would merge)', () => {
    expect(() => renameRecord(REC, [['run {n} link (header)', 'multiple, header']])).toThrow(/already/)
  })
})

describe('maskOld', () => {
  it('blanks the old value of the facts named, and only theirs', () => {
    const out = maskOld(REC, ['Power and cost: closed row equals its fields']).split('\n')
    expect(out[5]).toBe('link b, with a fact name in its own name: multiple, header\tPower and cost: closed row equals its fields\tsame\t*\t222222222222')
    expect(out.filter((l, i) => l !== REC.split('\n')[i])).toHaveLength(1)
  })
})
