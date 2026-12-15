// The two reference sets and their site pairs (slice 6 plan, D147; Codex #5, #6): which folder a new site may be
// assembled into from which data, and how a site's set is told from its index.
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SETS, SIX_SENTINEL, sentinelHolds, setOfIndex, siteTarget } from './site-sets.mjs'

const PORTAL = '/somewhere/portal'
const at = (/** @type {string} */ rel) => join(PORTAL, rel)
/** @returns {Record<string, any>} */
const run = (/** @type {Record<string, any>} */ r) => ({ kind: 'baseline', task: 'text', hw: 'RNGD', n: 8, layout: '', backend: 'furiosa-llm', variant: '', ...r })
const SIX_RUNS = SIX_SENTINEL.versions.map((ver) => run({ model: SIX_SENTINEL.model, model_id: `six/${SIX_SENTINEL.model}`, ver }))
const MAIN_RUNS = [run({ model: 'gemma-4-31B-it-FP8-block', model_id: 'google/gemma-4-31B-it-FP8-block', ver: '2026.4.0' })]

describe('setOfIndex: a site is the six set when its runs are the six set\'s, the main set when none is', () => {
  it('reads the set from the model ids', () => {
    expect(setOfIndex(SIX_RUNS)).toBe('six')
    expect(setOfIndex(MAIN_RUNS)).toBe('main')
  })
  it('refuses a site that mixes the two', () => {
    expect(() => setOfIndex([...SIX_RUNS, ...MAIN_RUNS])).toThrow(/mixes/)
  })
  it('refuses an empty index', () => {
    expect(() => setOfIndex([])).toThrow(/no run/)
  })
})

describe('sentinelHolds: the six set\'s model on its six releases at ×8', () => {
  it('holds on the six set', () => expect(sentinelHolds(SIX_RUNS)).toBe(true))
  it('fails with a release missing, at another count, or on the main set', () => {
    expect(sentinelHolds(SIX_RUNS.slice(1))).toBe(false)
    expect(sentinelHolds(SIX_RUNS.map((r) => ({ ...r, n: 4 })))).toBe(false)
    expect(sentinelHolds(MAIN_RUNS)).toBe(false)
  })
})

describe('siteTarget: where `npm run site` may assemble a new site', () => {
  it('the main set into .local/site-new by default', () => {
    expect(siteTarget(PORTAL, 'main', undefined)).toBe(at(SETS.main.new))
  })
  it('the six set only into .local/site-six-new', () => {
    expect(siteTarget(PORTAL, 'six', '.local/site-six-new')).toBe(at(SETS.six.new))
    expect(siteTarget(PORTAL, 'six', undefined)).toBe(at(SETS.six.new))
    expect(() => siteTarget(PORTAL, 'six', '.local/site-new')).toThrow(/six set/)
    expect(() => siteTarget(PORTAL, 'six', '.local/site-other')).toThrow(/six set/)
  })
  it('the main set never into the six set\'s folder', () => {
    expect(() => siteTarget(PORTAL, 'main', '.local/site-six-new')).toThrow(/six set/)
  })
  it('never into a reference old site, which only the report command builds', () => {
    expect(() => siteTarget(PORTAL, 'main', '.local/site-old')).toThrow(/old site/)
    expect(() => siteTarget(PORTAL, 'six', '.local/site-six-old')).toThrow(/old site/)
  })
  it('only a site-* folder directly under .local/', () => {
    expect(() => siteTarget(PORTAL, 'main', 'dist')).toThrow(/\.local/)
    expect(() => siteTarget(PORTAL, 'main', '.local/parity')).toThrow(/\.local/)
    expect(() => siteTarget(PORTAL, 'main', '.local/x/site-new')).toThrow(/\.local/)
    expect(() => siteTarget(PORTAL, 'main', '/tmp/site-new')).toThrow(/\.local/)
    expect(siteTarget(PORTAL, 'main', '.local/site-review-s6')).toBe(at('.local/site-review-s6'))
  })
})
