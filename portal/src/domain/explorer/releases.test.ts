import { describe, expect, it } from 'vitest'
import {
  CTX,
  oldValue,
  R_LINKS,
  releasesLink,
  rpoints,
  rrun,
  textRuns,
  type ReleasesLink,
} from '../explorer-releases.testing'
import { findMetric, type MetricDef } from '../metrics'
import { changeText, releaseChanges, releaseSet, type Change } from './releases'

// Across releases (D36, D37, questions 2-4). Expected runs, versions and figures come from task 1's old facts: the
// runs the view must draw (worked out on the old page from the index and the designer's answers), each drawn run's
// value at the SLO by the old Explorer's own reader, and the old Releases page's step and total where they can stand
// for the view's (Codex 5). Nothing here is worked out by hand.

const metric = (id: string) => findMetric(id) as MetricDef
const SHAPE = '1024/1024'
const ids = (xs: readonly { id: string }[]) => xs.map((x) => x.id)
const drawnOf = (l: ReleasesLink, shape = SHAPE) => l.expected.runs.map((id) => ({ run: rrun(id), points: rpoints(id, shape) }))
const modelOf = (l: ReleasesLink) => rrun(l.expected.runs[0] as string).model
// The figure the old Explorer's own reader gives for newest over older, read at TPS / User (Codex 6): from the facts'
// TPS / User reading where the link's X is Concurrency.
const oldRatio = (l: ReleasesLink, newer: string, older: string): number | null => {
  const reading = l.atSloTpsUser ?? l.atSlo
  const a = oldValue(reading, newer)
  const b = oldValue(reading, older)
  return a === null || b === null ? null : a / b
}
const value = (c: Change) => (c.state === 'value' ? c.value : null)

describe('releaseSet: the runs Across releases draws (D36)', () => {
  it('every Across releases link: the runs and the releases with no run equal the old facts, newest first', () => {
    expect(R_LINKS.length).toBe(10)
    for (const l of R_LINKS) {
      const set = releaseSet(textRuns(), modelOf(l), SHAPE, l.expected.count)
      expect(ids(set.runs), l.name).toEqual(l.expected.runs)
      expect(set.runs.map((r) => r.ver), l.name).toEqual(l.expected.versions)
      expect(set.missing, l.name).toEqual(l.expected.missing)
      expect(set.count).toBe(l.expected.count)
    }
  })
  it('five releases with two pre-releases: version order, not text order (common.js:112-121)', () => {
    const set = releaseSet(textRuns(), 's3-releases', SHAPE, 4)
    expect(set.runs.map((r) => r.ver)).toEqual(['2026.4.0', '2026.3.0', '2026.3.0b3', '2026.3.0b1', '2026.2.0'])
    expect(set.missing).toEqual([])
  })
  it('a release with a plain and a layout run draws the plain run; one with only a layout run draws that (answer 6)', () => {
    const l = releasesLink('only a layout run')
    const set = releaseSet(textRuns(), 's3-releases-layout', SHAPE, 4)
    expect(set.runs.map((r) => [r.ver, r.layout])).toEqual([
      ['2026.4.0', ''],
      ['2026.3.0', ''],
      ['2026.2.0', 'tp2-dp2'],
    ])
    // The layout run at 2026.3.0 is in the pool, and is not drawn.
    expect(textRuns().some((r) => r.model === 's3-releases-layout' && r.ver === '2026.3.0' && r.layout === 'tp2-dp2')).toBe(true)
    expect(ids(set.runs)).toEqual(l.expected.runs)
  })
  it('a count only the newest release has: one run, and the four releases of the task with none, newest first (question 4)', () => {
    const set = releaseSet(textRuns(), 's3-releases', SHAPE, 8)
    expect(set.runs.map((r) => r.ver)).toEqual(['2026.4.0'])
    expect(set.missing).toEqual(['2026.3.0', '2026.3.0b3', '2026.3.0b1', '2026.2.0'])
  })
  it('only RNGD runs, only this model, shape and count', () => {
    const set = releaseSet(textRuns(), 'gemma-4-31B-it-FP8-block', SHAPE, 4)
    expect(set.runs.every((r) => r.hw === 'RNGD' && r.n === 4 && r.model === 'gemma-4-31B-it-FP8-block' && r.shapes.includes(SHAPE))).toBe(true)
    expect(releaseSet(textRuns(), 'gemma-4-31B-it-FP8-block', '9999/1', 4).runs).toEqual([])
  })
  it('no count (the model has no RNGD run): nothing drawn and no release named', () => {
    expect(releaseSet(textRuns(), 's3-releases', SHAPE, undefined)).toEqual({ count: undefined, runs: [], missing: [] })
  })
})

describe('releaseChanges: newest over the previous release drawn and over the first (D37)', () => {
  it('five releases: from 2026.3.0 and since 2026.2.0, the old reader’s figures, equal to the old Releases page’s step and total', () => {
    const l = releasesLink('five releases')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect([c.newest.ver, c.previous?.ver, c.first?.ver]).toEqual(['2026.4.0', '2026.3.0', '2026.2.0'])
    const [newest, previous] = l.expected.runs as [string, string]
    const first = l.expected.runs[4] as string
    expect(value(c.fromPrevious)).toBeCloseTo(oldRatio(l, newest, previous)!, 12)
    expect(value(c.sinceFirst)).toBeCloseTo(oldRatio(l, newest, first)!, 12)
    // Codex 5: the Releases row stands for both here (the same runs, predecessor and ends, both readers with a value).
    expect(l.releases!.comparable).toEqual({ step: 'yes', total: 'yes' })
    const cell = l.releases!.cells.find((x) => x.run === newest)!
    expect(cell.previous).toBe('2026.3.0')
    expect(value(c.fromPrevious)).toBeCloseTo(cell.step!, 12)
    expect(value(c.sinceFirst)).toBeCloseTo(l.releases!.total!, 12)
    expect(changeText(value(c.fromPrevious)!)).toBe(l.releases!.texts.steps[l.releases!.texts.steps.length - 1])
    expect(changeText(value(c.sinceFirst)!)).toBe(l.releases!.texts.total)
    expect([changeText(value(c.fromPrevious)!), changeText(value(c.sinceFirst)!)]).toEqual(['1.01×', '1.28×'])
  })
  it('the fixtures’ three releases (gemma): both figures equal the old Releases page’s', () => {
    const l = releasesLink('three releases (gemma')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect(l.releases!.comparable).toEqual({ step: 'yes', total: 'yes' })
    expect(value(c.fromPrevious)).toBeCloseTo(l.releases!.cells[2]!.step!, 12)
    expect(value(c.sinceFirst)).toBeCloseTo(l.releases!.total!, 12)
    expect([changeText(value(c.fromPrevious)!), changeText(value(c.sinceFirst)!)]).toEqual([l.releases!.texts.steps[2], l.releases!.texts.total])
  })
  it('two releases: one figure, from the previous; no first', () => {
    const l = releasesLink('two releases, both measured')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect(c.first).toBeUndefined()
    expect(c.sinceFirst).toEqual({ state: 'none' })
    expect(value(c.fromPrevious)).toBeCloseTo(oldRatio(l, l.expected.runs[0]!, l.expected.runs[1]!)!, 12)
    expect(changeText(value(c.fromPrevious)!)).toBe(l.releases!.texts.steps[1])
  })
  it('one release: no figure', () => {
    const l = releasesLink('the count row picks ×8')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect([c.previous, c.first]).toEqual([undefined, undefined])
    expect([c.fromPrevious, c.sinceFirst]).toEqual([{ state: 'none' }, { state: 'none' }])
  })
  it('nothing drawn: no changes', () => {
    expect(releaseChanges([], metric('tps_kw'), 20, CTX)).toBeUndefined()
  })
  it('the previous release not measured at the SLO: it is named; since the first still has its figure (the old Releases total)', () => {
    const l = releasesLink('only a layout run')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect(oldValue(l.atSlo, l.expected.runs[1]!)).toBeNull()
    expect(c.fromPrevious).toEqual({ state: 'not-measured', version: '2026.3.0' })
    // Codex 5: Releases' step is not comparable here (it fills 2026.3.0 from the layout run); its total is.
    expect(l.releases!.comparable.step).toMatch(/^no:/)
    expect(l.releases!.comparable.total).toBe('yes')
    expect(value(c.sinceFirst)).toBeCloseTo(oldRatio(l, l.expected.runs[0]!, l.expected.runs[2]!)!, 12)
    expect(value(c.sinceFirst)).toBeCloseTo(l.releases!.total!, 12)
    expect(changeText(value(c.sinceFirst)!)).toBe(l.releases!.texts.total)
  })
  it('the newest not measured (one OK batch exactly at the SLO): both figures name it, though the old Releases page has 0.48×', () => {
    const l = releasesLink('one OK batch')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    expect(oldValue(l.atSlo, l.expected.runs[0]!)).toBeNull()
    expect(c.fromPrevious).toEqual({ state: 'not-measured', version: '2026.4.0' })
    expect(c.sinceFirst).toEqual({ state: 'none' })
    expect(l.releases!.comparable.step).toMatch(/^no: Explorer's reader/)
  })
  it('the newest named first when neither was measured', () => {
    // At 500 tok/s per user neither curve has a value (the old reading at 20 has one for the older release).
    const l = releasesLink('two releases, both measured')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 500, CTX)!
    expect(c.fromPrevious).toEqual({ state: 'not-measured', version: '2026.4.0' })
  })
  it('an older value of zero: no figure and no release named (explorer.js:400)', () => {
    // No TPS-based metric reads zero at the SLO while its curve reaches it (TPS / User is read from the same output),
    // so the metric is TPS per kW with the older release's values set to zero.
    const l = releasesLink('two releases, both measured')
    const older = l.expected.runs[1] as string
    const base = metric('tps_kw')
    const zeroed: MetricDef = { ...base, value: (p, r, ctx) => (r.id === older ? 0 : base.value(p, r, ctx)) }
    const c = releaseChanges(drawnOf(l), zeroed, 20, CTX)!
    expect(c.fromPrevious).toEqual({ state: 'none' })
  })
  it('a metric with no multiple (TTFT p50): no figure', () => {
    const l = releasesLink('TTFT p50')
    const c = releaseChanges(drawnOf(l), metric('ttft50'), 20, CTX)!
    expect([c.fromPrevious, c.sinceFirst]).toEqual([{ state: 'none' }, { state: 'none' }])
  })
  it('Output TPS: the old reader’s figures on Output TPS', () => {
    const l = releasesLink('Output TPS')
    const c = releaseChanges(drawnOf(l), metric('out'), 20, CTX)!
    expect(l.atSlo.y).toBe('out')
    expect(value(c.fromPrevious)).toBeCloseTo(oldRatio(l, l.expected.runs[0]!, l.expected.runs[1]!)!, 12)
    expect(value(c.sinceFirst)).toBeCloseTo(oldRatio(l, l.expected.runs[0]!, l.expected.runs[4]!)!, 12)
  })
  it('X as Concurrency: still read at 20 tok/s per user (Codex 6), not at concurrency 20', () => {
    const l = releasesLink('X as Concurrency')
    expect(l.atSlo.x).toBe('conc')
    expect(l.atSloTpsUser?.x).toBe('tps_user')
    const c = releaseChanges(drawnOf(l), metric('tps_kw'), 20, CTX)!
    const [newest, previous] = l.expected.runs as [string, string]
    expect(value(c.fromPrevious)).toBeCloseTo(oldRatio(l, newest, previous)!, 12)
    // The concurrency reading would give another figure: the test tells the two apart.
    const atConc = oldValue(l.atSlo, newest)! / oldValue(l.atSlo, previous)!
    expect(Math.abs(atConc - value(c.fromPrevious)!)).toBeGreaterThan(0.001)
    expect(changeText(value(c.fromPrevious)!)).toBe('1.01×')
  })
})

describe('changeText: two decimals (question 2)', () => {
  it('"1.04×", as the old Releases page writes a change (common.js:332-333)', () => {
    expect(changeText(1.0389)).toBe('1.04×')
    expect(changeText(1.0089197333820632)).toBe('1.01×')
    expect(changeText(0.4819702620298158)).toBe('0.48×')
    expect(changeText(2)).toBe('2.00×')
  })
})
