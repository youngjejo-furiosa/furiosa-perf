// The parity record's name map (B2 plan, section 3; Codex #1 and #15): a fact whose name states a place on the screen
// is renamed in the task that moves it, and the saved record with the map applied must equal the new record.
import { describe, expect, it } from 'vitest'
import { layoutOf, maskOld, proveMap, renameRecord } from './record-rename.mjs'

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

// Feedback round 1, task 1 (the plan's section 3; its Codex review, #1 to #3): each suite's own column layout, and the
// proof a task gives for facts that go and facts that come.

// RNGD vs GPU's, Data's and Releases' layout (fact-record.mjs): value lines (link, what, digest), a head line per
// comparison (link, comparison, "# … facts"), then its facts (link, comparison, fact, outcome, old, new).
const FR = [
  'link a\tthe page: new page #summary\taaaaaaaaaaaa',
  'link a\tthe page\t# 4 facts, 1 accepted, 0 different',
  'link a\tthe page\tserver power: the closed line\taccepted:server power line\t111111111111\t222222222222',
  'link a\tthe page\tthe title\tsame\t333333333333\t333333333333',
  'link a\tthe page\tthe button\tsame\t444444444444\t444444444444',
  'link a\tthe page\tthe page\tsame\t555555555555\t555555555555',
  'link a\trenamed\tRTX-4090 -> RTX 4090',
  '',
].join('\n')

describe('layoutOf', () => {
  it('tells Explorer\'s five columns from the fact record\'s six', () => {
    expect(layoutOf(REC)).toBe('explorer')
    expect(layoutOf(FR)).toBe('record')
  })
})

describe('renameRecord in the fact record\'s layout', () => {
  it('renames the fact (the third column), never the comparison (the second), even when they are the same words', () => {
    const { text } = renameRecord(FR, [['the page', 'the whole page']])
    expect(text.split('\n')[5]).toBe('link a\tthe page\tthe whole page\tsame\t555555555555\t555555555555')
    expect(text.split('\n').filter((l, i) => l !== FR.split('\n')[i])).toHaveLength(1)
  })
  it('renames a value line by its name (the second column)', () => {
    const { text } = renameRecord(FR, [['the page: new page #summary', 'the page: new page #summary (projected)']])
    expect(text.split('\n')[0]).toBe('link a\tthe page: new page #summary (projected)\taaaaaaaaaaaa')
  })
})

describe('proveMap', () => {
  // Explorer: the closed line goes (a listed drop), a field row comes (a listed new fact), one fact is renamed.
  const SAVED = REC
  const LATEST = [
    'link a\t# 3 facts, 0 accepted, 0 different',
    'link a\tmultiple, basis line 2\tsame\taaaaaaaaaaaa\tbbbbbbbbbbbb',
    'link a\trun 1 link (header)\tsame\tcccccccccccc\tdddddddddddd',
    'link a\trun 12 link (header)\tDIFFERENT\teeeeeeeeeeee\tffffffffffff',
    'link b, with a fact name in its own name: multiple, header\t# 1 facts, 0 accepted, 0 different',
    'link b, with a fact name in its own name: multiple, header\tPower and cost: rack power row\tsame\t999999999999\t999999999999',
    '',
  ].join('\n')
  /** @type {import('./record-rename.mjs').RecordMap} */
  const MAP = {
    rename: [['multiple, header', 'multiple, basis line 2']],
    drop: ['Power and cost: closed row equals its fields'],
    new: ['Power and cost: rack power row'],
  }

  it('passes when the saved record, renamed and with its drops taken out, equals the new record less its new facts', () => {
    const r = proveMap(SAVED, LATEST, MAP)
    expect(r.diff).toEqual([])
    expect(r.counts).toEqual({ rename: [1], drop: [1], new: [1] })
  })

  it('takes a dropped fact out of its comparison\'s count, by its outcome, in both layouts', () => {
    const saved = FR
    const latest = FR.split('\n').filter((l) => !l.includes('server power: the closed line')).join('\n').replace('# 4 facts, 1 accepted', '# 3 facts, 0 accepted')
    expect(proveMap(saved, latest, { drop: ['server power: the closed line'] }).diff).toEqual([])
  })

  it('planted fault: a fact that goes silently (not listed) fails', () => {
    const latest = LATEST.replace('link a\trun 1 link (header)\tsame\tcccccccccccc\tdddddddddddd\n', '').replace('link a\t# 3 facts', 'link a\t# 2 facts')
    expect(proveMap(SAVED, latest, MAP).diff.length).toBeGreaterThan(0)
  })

  it('planted fault: a new fact that is not listed fails', () => {
    const latest = LATEST.replace('link a\t# 3 facts', 'link a\t# 4 facts').replace(
      'link a\trun 12 link (header)',
      'link a\tthe Featured line\tsame\t777777777777\t777777777777\nlink a\trun 12 link (header)',
    )
    expect(proveMap(SAVED, latest, MAP).diff.length).toBeGreaterThan(0)
    // The same record passes once the fact is listed: the fault is the listing, not the record.
    expect(proveMap(SAVED, latest, { ...MAP, new: [...(MAP.new ?? []), 'the Featured line'] }).diff).toEqual([])
  })

  it('planted fault: a kept fact whose digest changed fails', () => {
    const latest = LATEST.replace('cccccccccccc\tdddddddddddd', 'cccccccccccc\tdddddddddddX')
    expect(proveMap(SAVED, latest, MAP).diff.length).toBeGreaterThan(0)
  })

  it('a count that changed without a listed fact fails (a "same" fact the record does not print went)', () => {
    const latest = FR.replace('# 4 facts', '# 3 facts')
    expect(proveMap(FR, latest, {}).diff.length).toBeGreaterThan(0)
  })

  it('a drop or a new fact that matches no line is an error, so a mistyped name cannot pass as a proof', () => {
    expect(() => proveMap(SAVED, LATEST, { ...MAP, drop: ['Power and cost: closed rows'] })).toThrow(/dropped no line: Power and cost: closed rows/)
    expect(() => proveMap(SAVED, LATEST, { ...MAP, new: ['rack power row'] })).toThrow(/took no line out of the new record: rack power row/)
  })

  it('a replacement is a drop in the saved record and a new fact in the new one', () => {
    const r = proveMap(SAVED, LATEST, { rename: MAP.rename, replace: [['Power and cost: closed row equals its fields', 'Power and cost: rack power row']] })
    expect(r.diff).toEqual([])
  })

  it('the legacy map (a bare list of renames) still reads', () => {
    const latest = SAVED.replace('multiple, header\tsame', 'multiple, basis line 2\tsame')
    expect(proveMap(SAVED, latest, [['multiple, header', 'multiple, basis line 2']]).diff).toEqual([])
  })
})

// Feedback round 1 task 13 (Codex code review #6): a replacement covers the same comparisons as the fact it replaces.
describe('proveMap, a replacement\'s coverage', () => {
  const SAVED2 = [
    'link a\t# 1 facts, 0 accepted, 0 different',
    'link a\told fact\tsame\t111111111111\t111111111111',
    'link b\t# 1 facts, 0 accepted, 0 different',
    'link b\told fact\tsame\t222222222222\t222222222222',
    '',
  ].join('\n')
  const BOTH = [
    'link a\t# 1 facts, 0 accepted, 0 different',
    'link a\tnew fact\tsame\t333333333333\t333333333333',
    'link b\t# 1 facts, 0 accepted, 0 different',
    'link b\tnew fact\tsame\t444444444444\t444444444444',
    '',
  ].join('\n')
  it('passes where the new fact stands in every comparison the old one stood in', () => {
    expect(proveMap(SAVED2, BOTH, { replace: [['old fact', 'new fact']] }).diff).toEqual([])
  })
  it('planted fault: the new fact missing on one link fails, though the counts are lowered to match', () => {
    const latest = BOTH.replace('link b\t# 1 facts', 'link b\t# 0 facts').replace('link b\tnew fact\tsame\t444444444444\t444444444444\n', '')
    const r = proveMap(SAVED2, latest, { replace: [['old fact', 'new fact']] })
    expect(r.diff.length).toBeGreaterThan(0)
    expect(r.diff.join('\n')).toMatch(/old fact.*new fact/)
  })
  it('planted fault: the new fact twice on a link where the old one stood once fails', () => {
    const latest = BOTH.replace('link a\t# 1 facts', 'link a\t# 2 facts').replace('link a\tnew fact\tsame\t333333333333\t333333333333', 'link a\tnew fact\tsame\t333333333333\t333333333333\nlink a\tnew fact\tsame\t555555555555\t555555555555')
    expect(proveMap(SAVED2, latest, { replace: [['old fact', 'new fact']] }).diff.length).toBeGreaterThan(0)
  })
})
