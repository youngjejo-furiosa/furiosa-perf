// The old Data page's reference (slice 7 task 1): the link list, and each saved file's identity, which is never its
// file name (the slice 7 plan's Codex review, #3).
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DATA_LINK_COUNT, identitiesOf, oldFile, readDataLinks, sameIdentities } from './data-old.mjs'

describe('readDataLinks', () => {
  /** @type {string} */
  let dir
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'data-links-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const file = (/** @type {string} */ text) => {
    const f = join(dir, 'data.txt')
    writeFileSync(f, text)
    return f
  }

  it('the real list: the fixed count, every name once, every address on #data', () => {
    const links = readDataLinks()
    expect(links).toHaveLength(DATA_LINK_COUNT)
    expect(new Set(links.map((l) => l.name)).size).toBe(links.length)
    expect(links.every((l) => l.old.startsWith('#data') && l.new.startsWith('#data'))).toBe(true)
  })
  it('the real list: each unknown value appears twice, on the same address and against its fallback', () => {
    const links = readDataLinks()
    for (const v of ['kind=nope', 'dtask=Text', 'hw=rngd']) {
      const pair = links.filter((l) => l.new === `#data?${v}`)
      expect(pair.map((l) => l.old === l.new)).toEqual([true, false])
      expect(pair[1]?.old).toBe('#data')
    }
  })
  it('name | old | new, comments and blank lines skipped, spaces around each part trimmed', () => {
    expect(readDataLinks(file('// note\n\n a | #data?q=x | #data?q=x \n'))).toEqual([{ name: 'a', old: '#data?q=x', new: '#data?q=x' }])
  })
  it('a line that is not three parts fails, as does an address that is not Data, or a name used twice', () => {
    expect(() => readDataLinks(file('a | #data\n'))).toThrow(/not "name \| old \| new"/)
    expect(() => readDataLinks(file('a | #summary | #data\n'))).toThrow(/not a #data address/)
    expect(() => readDataLinks(file('a | #data | #data\na | #data?q=1 | #data?q=1\n'))).toThrow(/a name used twice: a/)
  })
})

/** Old facts as the in-page reader gives them, with tiles. */
const facts = (/** @type {{ kind: string, key: string }[][]} */ ...panels) => ({ shown: { panels: panels.map((tiles) => ({ tiles })) } })

describe('identitiesOf: the files a link must save, by kind and raw key', () => {
  it('the runs CSV, then each tile as shown, platform before model', () => {
    expect(identitiesOf(facts([{ kind: 'platform', key: 'RNGD|furiosa-llm|2026.4.0' }], [{ kind: 'model', key: 'bge-m3' }]))).toEqual([
      { kind: 'runs', key: '' },
      { kind: 'platform', key: 'RNGD|furiosa-llm|2026.4.0' },
      { kind: 'model', key: 'bge-m3' },
    ])
  })
  it('no tiles: the runs CSV alone; the failed page: none', () => {
    expect(identitiesOf(facts())).toEqual([{ kind: 'runs', key: '' }])
    expect(identitiesOf({ status: 'Could not load the data' })).toEqual([])
  })
  it('the real list: an unknown value beside a known one is paired with the known one alone', () => {
    const pair = readDataLinks().filter((l) => l.new === '#data?hw=RNGD&kind=nope')
    expect(pair.map((l) => l.old)).toEqual(['#data?hw=RNGD&kind=nope', '#data?hw=RNGD'])
  })
  it('a key shown twice in one panel fails: two tiles would save one identity twice', () => {
    expect(() => identitiesOf(facts([{ kind: 'model', key: 'a' }, { kind: 'model', key: 'a' }]))).toThrow(/model a twice/)
  })
})

/** @typedef {import('./data-old.mjs').Identity} Identity */
describe('sameIdentities: one saved file for every identity, none missing and none extra', () => {
  /** @type {Identity[]} */
  const want = [{ kind: 'runs', key: '' }, { kind: 'model', key: 'a' }]
  it('the same set passes, in any order', () => {
    expect(sameIdentities(want, /** @type {Identity[]} */ ([{ kind: 'model', key: 'a' }, { kind: 'runs', key: '' }]))).toEqual([])
  })
  it('a missing, an extra and a twice-saved identity are each named', () => {
    expect(sameIdentities(want, /** @type {Identity[]} */ ([{ kind: 'runs', key: '' }, { kind: 'model', key: 'b' }, { kind: 'runs', key: '' }]))).toEqual([
      'missing: model a',
      'extra: model b',
      'saved twice: runs',
    ])
  })
})

describe('oldFile: a reference file found by its identity, never by its file name (Codex #3)', () => {
  // Two links save "furiosa-perf_bge-m3.csv" with different bytes: the default holds three runs, hw=RNGD one.
  const manifest = {
    links: [
      { name: 'default', files: [{ kind: 'model', key: 'bge-m3', name: 'furiosa-perf_bge-m3.csv', sha256: 'aaa' }, { kind: 'runs', key: '', name: 'furiosa-perf-runs.csv', sha256: 'r1' }] },
      { name: 'hw=RNGD', files: [{ kind: 'model', key: 'bge-m3', name: 'furiosa-perf_bge-m3.csv', sha256: 'bbb' }, { kind: 'runs', key: '', name: 'furiosa-perf-runs.csv', sha256: 'r2' }] },
    ],
  }
  it('each link and identity has its own entry, though the names are one', () => {
    expect(oldFile(manifest, 'default', 'model', 'bge-m3').sha256).toBe('aaa')
    expect(oldFile(manifest, 'hw=RNGD', 'model', 'bge-m3').sha256).toBe('bbb')
    expect(oldFile(manifest, 'hw=RNGD', 'runs', '').sha256).toBe('r2')
  })
  it('an identity the link did not save fails, with the link named', () => {
    expect(() => oldFile(manifest, 'default', 'platform', 'bge-m3')).toThrow(/default: no reference file for platform bge-m3/)
    expect(() => oldFile(manifest, 'nope', 'runs', '')).toThrow(/no link "nope"/)
  })
})
