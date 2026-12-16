// The gate machinery's pure parts (tooling task 1; process speed plan, changes 1 to 3 and the stale-site guard).
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bundleHits,
  compareVerdicts,
  conditionsLine,
  isAssembledSite,
  lanesProblems,
  plantKind,
  plantText,
  recordsFresh,
  siteStaleness,
  verdictList,
  verdictOf,
} from './gate-lib.mjs'

// ---- the stale-site guard ---------------------------------------------------------------------------------------

describe('siteStaleness: a built site served only when it is this build of this source', () => {
  /** @type {string} */
  let portal
  const T0 = new Date('2026-12-16T10:00:00Z')
  const at = (/** @type {string} */ file, /** @type {number} */ minutes) => {
    const t = new Date(T0.getTime() + minutes * 60_000)
    utimesSync(join(portal, file), t, t)
  }
  const put = (/** @type {string} */ file, /** @type {string} */ text, /** @type {number} */ minutes) => {
    mkdirSync(join(portal, file, '..'), { recursive: true })
    writeFileSync(join(portal, file), text)
    at(file, minutes)
  }
  beforeEach(() => {
    portal = mkdtempSync(join(tmpdir(), 'gate-lib-stale-'))
    put('src/app.tsx', 'app', 0)
    put('src/app.test.tsx', 'test', 0)
    put('index.html', '<html>', 0)
    put('vite.config.ts', 'config', 0)
    put('dist/index.html', '<script src="./index-A.js">', 1)
    put('dist/index-A.js', 'bundle A', 1)
    put('.local/site-new/index.html', '<script src="./index-A.js">', 2)
    put('.local/site-new/index-A.js', 'bundle A', 2)
    put('.local/site-old/index.html', 'old viewer', 0)
  })
  afterEach(() => rmSync(portal, { recursive: true, force: true }))

  it('a site assembled from the newest build of the newest source is fresh', () => {
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toBeNull()
  })
  it('refuses a dist older than a source file, naming the file and the rebuild', () => {
    at('src/app.tsx', 3)
    const why = siteStaleness(portal, join(portal, '.local/site-new'))
    expect(why).toMatch(/src\/app\.tsx/)
    expect(why).toMatch(/npm run build && npm run site/)
  })
  it('also counts index.html and vite.config.ts as source', () => {
    at('index.html', 3)
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/index\.html/)
    at('index.html', 0)
    at('vite.config.ts', 3)
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/vite\.config\.ts/)
  })
  it('a test file is not in the bundle, so a newer one asks for no rebuild', () => {
    at('src/app.test.tsx', 3)
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toBeNull()
  })
  it('refuses a site older than dist (built again, not assembled again)', () => {
    at('dist/index.html', 3)
    at('dist/index-A.js', 3)
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/older than dist/)
  })
  it("refuses a site whose built files are not dist's, whatever the times say", () => {
    put('.local/site-new/index-A.js', 'bundle B', 2)
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/index-A\.js.*not dist's/)
    put('.local/site-new/index-A.js', 'bundle A', 2)
    rmSync(join(portal, '.local/site-new/index-A.js'))
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/index-A\.js.*not dist's/)
  })
  it('refuses when there is no build at all', () => {
    rmSync(join(portal, 'dist'), { recursive: true })
    expect(siteStaleness(portal, join(portal, '.local/site-new'))).toMatch(/no dist/)
  })
  it('guards every assembled site (any .local/site-* but the two old ones), and only those', () => {
    put('.local/site-six-new/index.html', 'stale', 0)
    expect(siteStaleness(portal, join(portal, '.local/site-six-new'))).toMatch(/older than dist|not dist's/)
    expect(siteStaleness(portal, join(portal, '.local/site-old'))).toBeNull()
    expect(isAssembledSite(portal, join(portal, '.local/site-old'))).toBe(false)
    expect(isAssembledSite(portal, join(portal, '.local/site-six-old'))).toBe(false)
    expect(isAssembledSite(portal, join(portal, '.local/site-new'))).toBe(true)
    expect(isAssembledSite(portal, join(portal, '.local/site-six-new/'))).toBe(true)
    expect(isAssembledSite(portal, join(portal, '.local/fr1/task-9/site-before'))).toBe(false)
    expect(isAssembledSite(portal, join(portal, 'dist'))).toBe(false)
  })
})

// ---- the verdict list (change 3's guard) -------------------------------------------------------------------------

describe('verdictList and compareVerdicts', () => {
  const groups = [
    { script: 'browser-checks', lines: ['PASS  1b a failed index: RUN DETAILS', 'noise', 'PASS  tabs-fit nothing wider on #x: {"w":375}'] },
    { script: 'scroll-checks', lines: ['  NOTE  not a verdict', 'PASS  keys a: 1', 'SKIP  classic: not forced', 'FAIL  edge b: {"moved":14}', 'ALL PASS'] },
  ]
  it('one line per verdict, script, status and name; the name is what comes before the first ": "', () => {
    expect(verdictList(groups)).toEqual([
      'browser-checks\tPASS\t1b a failed index',
      'browser-checks\tPASS\ttabs-fit nothing wider on #x',
      'scroll-checks\tPASS\tkeys a',
      'scroll-checks\tSKIP\tclassic',
      'scroll-checks\tFAIL\tedge b',
    ])
  })
  it('a verdict with no ": " is named by its whole text', () => {
    expect(verdictList([{ script: 's', lines: ['PASS  just a name'] }])).toEqual(['s\tPASS\tjust a name'])
  })
  it('equal lists: no difference, and the counts per script', () => {
    const v = verdictList(groups)
    const c = compareVerdicts(v.join('\n'), v.join('\n'))
    expect(c.diff).toEqual([])
    expect(c.counts).toEqual({ 'browser-checks': { PASS: 2, FAIL: 0, SKIP: 0 }, 'scroll-checks': { PASS: 1, FAIL: 1, SKIP: 1 } })
  })
  it('tells a list whose names changed from one where only statuses did (a FAIL to rerun alone, not a lost verdict)', () => {
    const v = verdictList(groups)
    const saved = v.join('\n')
    expect(compareVerdicts(saved, saved).namesDiffer).toBe(false)
    expect(compareVerdicts(saved, v.map((l) => l.replace('PASS\tkeys', 'FAIL\tkeys')).join('\n'))).toMatchObject({ namesDiffer: false, diff: [expect.any(String)] })
    expect(compareVerdicts(saved, v.slice(1).join('\n')).namesDiffer).toBe(true)
    expect(compareVerdicts(saved, v.map((l) => l.replace('keys a', 'keys b')).join('\n')).namesDiffer).toBe(true)
    expect(compareVerdicts(saved, [...v, v.at(-1)].join('\n')).namesDiffer).toBe(true)
  })
  it('a verdict dropped, repeated, renamed or turned FAIL is a difference', () => {
    const v = verdictList(groups)
    const saved = v.join('\n')
    expect(compareVerdicts(saved, v.slice(1).join('\n')).diff.length).toBeGreaterThan(0)
    expect(compareVerdicts(saved, [...v, v.at(-1)].join('\n')).diff.length).toBeGreaterThan(0)
    expect(compareVerdicts(saved, v.map((l) => l.replace('keys a', 'keys b')).join('\n')).diff.length).toBeGreaterThan(0)
    expect(compareVerdicts(saved, v.map((l) => l.replace('PASS\tkeys', 'FAIL\tkeys')).join('\n')).diff.length).toBeGreaterThan(0)
  })
})

// ---- the lanes (change 3) ---------------------------------------------------------------------------------------

describe('lanesProblems: every check script in exactly one lane', () => {
  const scripts = ['a', 'b', 'c', 'd']
  it('none for a partition', () => {
    expect(lanesProblems(scripts, [['a'], ['b', 'c'], ['d']])).toEqual([])
  })
  it('a script in no lane', () => {
    expect(lanesProblems(scripts, [['a'], ['b', 'c']])).toEqual(['d is in no lane'])
  })
  it('a script in two lanes, or twice in one', () => {
    expect(lanesProblems(scripts, [['a', 'd'], ['b', 'c', 'd']])).toEqual(['d is in 2 lanes'])
    expect(lanesProblems(scripts, [['a', 'a'], ['b', 'c', 'd']])).toEqual(['a is in 2 lanes'])
  })
  it('a lane naming no known script, and an empty lane', () => {
    expect(lanesProblems(scripts, [['a', 'x'], ['b', 'c', 'd'], []])).toEqual(['x is in a lane but is no check script', 'lane 3 is empty'])
  })
})

// ---- the planted-fault script (change 1) ------------------------------------------------------------------------

describe('plantText: one exact replacement', () => {
  it('replaces the one occurrence', () => {
    expect(plantText('a if (x !== 0) return b', 'if (x !== 0)', 'if (x >= 0)')).toBe('a if (x >= 0) return b')
  })
  it('refuses text found nowhere, or more than once', () => {
    expect(() => plantText('abc', 'x', 'y')).toThrow(/not found/)
    expect(() => plantText('a a', 'a', 'b')).toThrow(/2 times/)
  })
  it('refuses a replacement that changes nothing', () => {
    expect(() => plantText('abc', 'b', 'b')).toThrow(/changes nothing/)
  })
  it('takes the text literally, not as a pattern', () => {
    expect(plantText('a.b $& c', '$&', '$1')).toBe('a.b $1 c')
  })
})

describe('plantKind: where a plant may go and what proves it built', () => {
  const portal = '/p'
  it('the page: src/, index.html, vite.config.ts go through the build and the served bundle', () => {
    expect(plantKind(portal, '/p/src/shell/a.ts')).toBe('page')
    expect(plantKind(portal, '/p/index.html')).toBe('page')
    expect(plantKind(portal, '/p/vite.config.ts')).toBe('page')
  })
  it('a script: through the typecheck', () => {
    expect(plantKind(portal, '/p/scripts/harness.mjs')).toBe('script')
  })
  it('anything else is refused', () => {
    expect(() => plantKind(portal, '/p/.local/x.mjs')).toThrow(/src\/ or scripts\//)
    expect(() => plantKind(portal, '/elsewhere/src/a.ts')).toThrow(/src\/ or scripts\//)
    expect(() => plantKind(portal, '/p/src/a.test.ts')).toThrow(/test/)
  })
})

describe('bundleHits: the planted form in the built files a site serves', () => {
  /** @type {string} */
  let dir
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'gate-lib-bundle-'))
    writeFileSync(join(dir, 'index.html'), '<script src="./index-A.js">')
    writeFileSync(join(dir, 'index-A.js'), 'function f(e){if(e.button>=0)return!1}')
    writeFileSync(join(dir, 'index-A.css'), '.row-title{font:var(--x)}')
    mkdirSync(join(dir, 'data'))
    writeFileSync(join(dir, 'data', 'index.json'), 'e.button>=0')
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  it('counts hits in the top-level built files only, not the data', () => {
    expect(bundleHits(dir, 'e.button>=0')).toEqual({ hits: 1, files: ['index-A.js'] })
    expect(bundleHits(dir, '.row-title{')).toEqual({ hits: 1, files: ['index-A.css'] })
    expect(bundleHits(dir, 'nowhere')).toEqual({ hits: 0, files: [] })
  })
})

describe('verdictOf: what a planted run says', () => {
  it('red as planted when the check failed; green is a check that cannot fail', () => {
    expect(verdictOf(1)).toMatchObject({ code: 0, word: 'RED' })
    expect(verdictOf(0)).toMatchObject({ code: 1, word: 'STAYED GREEN' })
    expect(verdictOf(null)).toMatchObject({ code: 0, word: 'RED' })
  })
})

// ---- the test conditions line (change 1) ------------------------------------------------------------------------

describe('conditionsLine', () => {
  it('one line, every condition named, in a fixed order', () => {
    expect(
      conditionsLine({ chrome: '159.0.1', platform: 'darwin arm64', node: 'v24.1.0', system: 'Automatic', overlay: 0, classic: 11, window: { outer: [1440, 1100], inner: [1440, 900] }, dpr: 1 }),
    ).toBe('test conditions: Chrome 159.0.1 · darwin arm64 · Node v24.1.0 · system scroll bars Automatic · overlay gutter 0 px · classic gutter 11 px · window 1440×1100 for a 1440×900 view · dpr 1')
  })
})

// ---- the six records (change 2's guard) -------------------------------------------------------------------------

describe('recordsFresh: each record written by this run and equal to its saved one', () => {
  /** @type {string} */
  let dir
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'gate-lib-records-'))
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))
  const pair = (/** @type {string} */ name, /** @type {string} */ base, /** @type {string | null} */ latest, /** @type {number} */ minutes) => {
    writeFileSync(join(dir, `${name}.txt`), base)
    if (latest !== null) {
      writeFileSync(join(dir, `${name}.latest.txt`), latest)
      const t = new Date(Date.UTC(2026, 11, 16, 10, minutes))
      utimesSync(join(dir, `${name}.latest.txt`), t, t)
    }
    return { name, base: join(dir, `${name}.txt`), latest: join(dir, `${name}.latest.txt`) }
  }
  const since = Date.UTC(2026, 11, 16, 10, 5)
  it('all equal and written since the run began', () => {
    const r = recordsFresh([pair('a', 'x\ny', 'x\ny', 6), pair('b', 'z', 'z', 7)], since)
    expect(r).toEqual([{ name: 'a', ok: true, why: 'equal, 2 lines' }, { name: 'b', ok: true, why: 'equal, 1 lines' }])
  })
  it('a latest left from an earlier run is not this run’s, even when equal', () => {
    expect(recordsFresh([pair('a', 'x', 'x', 4)], since)[0]).toMatchObject({ ok: false, why: expect.stringMatching(/not written by this run/) })
  })
  it('a missing latest, and a different one', () => {
    expect(recordsFresh([pair('a', 'x', null, 0)], since)[0]).toMatchObject({ ok: false, why: expect.stringMatching(/no latest/) })
    expect(recordsFresh([pair('a', 'x\ny', 'x\nz', 6)], since)[0]).toMatchObject({ ok: false, why: expect.stringMatching(/1 lines differ/) })
  })
})
