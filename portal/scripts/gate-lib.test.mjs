// The gate machinery's pure parts (tooling task 1; process speed plan, changes 1 to 3 and the stale-site guard).
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BUILD_INPUTS_FILE, buildInputs, typecheckInputs } from './build-inputs.mjs'
import { CHECK_SCRIPTS, scriptArgs } from './checks-list.mjs'
import {
  bundleHits,
  compareVerdicts,
  conditionsLine,
  diagnosticLine,
  isAssembledSite,
  lanesProblems,
  partsAsked,
  plantKind,
  plantText,
  recordsFresh,
  sampledOutcome,
  siteStaleness,
  verdictIdLine,
  verdictList,
  verdictOf,
} from './gate-lib.mjs'

const PORTAL_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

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
    put(`dist/${BUILD_INPUTS_FILE}`, buildInputs(portal), 1)
    put('.local/site-new/index.html', '<script src="./index-A.js">', 2)
    put('.local/site-new/index-A.js', 'bundle A', 2)
    put(`.local/site-new/${BUILD_INPUTS_FILE}`, buildInputs(portal), 2)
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

describe('sampledOutcome: a check watched frame by frame, tried more than once', () => {
  const clean = { ok: true, sampled: true }
  const gap = { ok: true, sampled: false }
  const moved = { ok: false, sampled: true }
  it('a gap alone is neither a pass nor a fault; a later try sampled well settles it', () => {
    expect(sampledOutcome([gap])).toBe('SKIP')
    expect(sampledOutcome([gap, gap, gap])).toBe('SKIP')
    expect(sampledOutcome([gap, clean])).toBe('PASS')
  })
  it('a fault seen in any try fails, beside a gap or a clean try too', () => {
    expect(sampledOutcome([moved])).toBe('FAIL')
    expect(sampledOutcome([{ ok: false, sampled: false }])).toBe('FAIL')
    expect(sampledOutcome([gap, moved])).toBe('FAIL')
    expect(sampledOutcome([moved, clean])).toBe('FAIL')
  })
})

// ---- the verdict list (change 3's guard) -------------------------------------------------------------------------

describe('verdictList and compareVerdicts', () => {
  // As a script prints a verdict under CHECKS_VERDICT_IDS=1: the reader's line, then its identity (tooling task 1b, #3).
  const v = (/** @type {'PASS' | 'FAIL' | 'SKIP'} */ status, /** @type {string} */ name, /** @type {string} */ saw) => [`${status}  ${name}: ${saw}`, verdictIdLine(status, name)]
  const groups = [
    { script: 'browser-checks', lines: [...v('PASS', '1b a failed index', 'RUN DETAILS'), 'noise', ...v('PASS', 'tabs-fit nothing wider on #x', '{"w":375}')] },
    { script: 'scroll-checks', lines: ['  NOTE  not a verdict', ...v('PASS', 'keys a', '1'), ...v('SKIP', 'classic', 'not forced'), ...v('FAIL', 'edge b', '{"moved":14}'), 'ALL PASS'] },
  ]
  it('one line per verdict: script, status and the name it was printed under', () => {
    expect(verdictList(groups)).toEqual([
      'browser-checks\tPASS\t1b a failed index',
      'browser-checks\tPASS\ttabs-fit nothing wider on #x',
      'scroll-checks\tPASS\tkeys a',
      'scroll-checks\tSKIP\tclassic',
      'scroll-checks\tFAIL\tedge b',
    ])
  })
  it('a name with a tab or a line break is kept on one line', () => {
    expect(verdictList([{ script: 's', lines: v('PASS', 'just\ta\nname', 'x') }])).toEqual(['s\tPASS\tjust a name'])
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

describe('verdictOf: what a planted run says (tooling task 1b, #4)', () => {
  const ran = (/** @type {number | null} */ exit, /** @type {string[]} */ lines = [], target = 'b', signal = /** @type {string | null} */ (null)) => verdictOf({ started: true, exit, signal, lines }, target)
  it('red as planted only when the check failed an assertion, by its identity line; green is a check that cannot see the fault', () => {
    // Tooling task 2: the identity line (printed under CHECKS_VERDICT_IDS=1, as plant.mjs runs a check) is what counts.
    const id = (/** @type {string} */ name) => verdictIdLine('FAIL', name)
    expect(ran(1, ['PASS  a: 1', 'FAIL  b: 2', id('b')])).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(1, ['  | FAIL  edge: moved 14', id('edge')], 'edge')).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(1, ['DIFFERENT  a fact', id('a fact'), 'FAIL: 1 unexpected differences'], 'a fact')).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(0, ['PASS  a: 1', verdictIdLine('PASS', 'a')], 'a')).toMatchObject({ code: 1, word: 'STAYED GREEN' })
    // The reader's line alone, with no identity, is not an assertion's.
    expect(ran(1, ['PASS  a: 1', 'FAIL  b: 2'])).toMatchObject({ code: 5, word: 'NO VERDICT' })
  })
  it('a check that never ran its assertion proves nothing: not started, killed, or red with no failed verdict', () => {
    expect(verdictOf({ started: false, exit: null, lines: [] }, 'b')).toMatchObject({ code: 5, word: 'NOT RUN' })
    expect(ran(null, [], 'b', 'SIGKILL')).toMatchObject({ code: 5, word: 'NOT RUN' })
    expect(ran(null)).toMatchObject({ code: 5, word: 'NOT RUN' })
    expect(ran(1, ['Error: port 5187 is taken; is a server from an earlier run still up?'])).toMatchObject({ code: 5, word: 'NO VERDICT' })
  })
  it("tooling 3, Codex #11 of slice 6: red is the named target's failure, never another verdict's", () => {
    const pass = verdictIdLine('PASS', 'band changeOf: a hair past either is not')
    const fail = verdictIdLine('FAIL', 'band changeOf: a hair past either is not')
    const other = verdictIdLine('FAIL', 'grid a total')
    // The target held while another verdict failed (the review's case: a time-out or an unrelated test): no verdict.
    expect(ran(1, [pass, other], 'a hair past either')).toMatchObject({ code: 5, word: 'NO VERDICT' })
    // The target failed: red, whatever else failed beside it.
    expect(ran(1, [fail], 'a hair past either')).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(1, [fail, other], 'a hair past either')).toMatchObject({ code: 0, word: 'RED' })
    // A target that names no verdict that ran: no verdict, red or green.
    expect(ran(1, [other], 'a hair past eihter')).toMatchObject({ code: 5, word: 'NO VERDICT' })
    expect(ran(0, [pass], 'a hair past eihter')).toMatchObject({ code: 5, word: 'NO VERDICT' })
    // An exit of 0 beside the target's failure disagrees with it: no verdict.
    expect(ran(0, [fail], 'a hair past either')).toMatchObject({ code: 5, word: 'NO VERDICT' })
    expect(() => verdictOf({ started: true, exit: 1, lines: [fail] }, ' ')).toThrow(/target/)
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

// ---- tooling task 1b: the Codex review's #3 (verdict identity) and #9 (deleted or replaced source) ------------------

describe('#3 the verdict list keeps each verdict whole: its name is what the check named it, ": " and all', () => {
  // What a check script prints for one verdict under CHECKS_VERDICT_IDS=1 (harness.mjs printVerdict): the line a reader
  // reads, then the verdict's identity, which the list is made of.
  const printed = (/** @type {string} */ status, /** @type {string} */ name, /** @type {string} */ saw) => [`${status}  ${name}: ${saw}`, `@@verdict ${JSON.stringify({ status, name })}`]
  const edge = (/** @type {number[]} */ offsets) =>
    offsets.flatMap((o) => printed('PASS', `edge classic: #summary 1280x560, Metric (the main area) ${o >= 0 ? `${o} px inside` : `${-o} px under`} the region's top edge: the fixture holds (placed within 0.5 px, the trigger hit)`, `{"hit":true,"offsetTop":${o}}`))
  it('two checks that differ only after the first ": " are two lines (Codex #3: the -8 case turned into a second 2 px case)', () => {
    const before = verdictList([{ script: 'scroll-checks', lines: edge([2, -8]) }])
    const after = verdictList([{ script: 'scroll-checks', lines: edge([2, 2]) }])
    expect(before).toHaveLength(2)
    expect(new Set(before).size).toBe(2)
    expect(after).not.toEqual(before)
    expect(before[1]).toBe("scroll-checks\tPASS\tedge classic: #summary 1280x560, Metric (the main area) 8 px under the region's top edge: the fixture holds (placed within 0.5 px, the trigger hit)")
  })
  it('what the check saw is not part of its name: the same check seeing other figures is the same line', () => {
    const a = verdictList([{ script: 's', lines: printed('PASS', 'keys a: b', '{"main":10}') }])
    const b = verdictList([{ script: 's', lines: printed('PASS', 'keys a: b', '{"main":11}') }])
    expect(a).toEqual(b)
  })
  it('a verdict printed without its identity (not through printVerdict) makes the list differ in names', () => {
    const named = verdictList([{ script: 's', lines: [...printed('PASS', 'a', 'x'), ...printed('PASS', 'b', 'y')] }])
    const bare = verdictList([{ script: 's', lines: [...printed('PASS', 'a', 'x'), 'PASS  b: y'] }])
    expect(bare).not.toEqual(named)
    expect(compareVerdicts(named.join('\n'), bare.join('\n')).namesDiffer).toBe(true)
    expect(bare).toContain('s\tUNNAMED\t2 verdict lines printed, 1 with their identity: print verdicts through printVerdict (harness.mjs)')
  })
  it('names the verdicts a list holds twice, script by script, so a list with a repeat cannot be saved', async () => {
    const lib = await import('./gate-lib.mjs')
    const dup = /** @type {any} */ (lib).repeatedVerdicts
    expect(typeof dup).toBe('function')
    expect(dup(['s\tPASS\ta', 's\tPASS\tb', 't\tPASS\ta'])).toEqual([])
    expect(dup(['s\tPASS\ta', 's\tFAIL\ta', 't\tPASS\ta'])).toEqual(['s\ta (2 times)'])
  })
})

describe('#9 the stale-site guard compares what the build read, so a deleted or replaced source file is stale', () => {
  /** @type {string} */
  let portal
  const put = (/** @type {string} */ file, /** @type {string} */ text, /** @type {Date} */ t) => {
    mkdirSync(join(portal, file, '..'), { recursive: true })
    writeFileSync(join(portal, file), text)
    utimesSync(join(portal, file), t, t)
  }
  const T0 = new Date('2026-12-17T10:00:00Z')
  const T1 = new Date('2026-12-17T10:01:00Z')
  const T2 = new Date('2026-12-17T10:02:00Z')
  beforeEach(async () => {
    portal = mkdtempSync(join(tmpdir(), 'gate-lib-inputs-'))
    put('src/app.tsx', 'import "./shell/focus"', T0)
    put('src/shell/focus.ts', 'export const focus = 1', T0)
    put('index.html', '<html>', T0)
    put('vite.config.ts', 'config', T0)
    // The build's list of what it read (build-inputs.mjs, written by the build into dist/), when the module exists.
    const inputs = await import('./build-inputs.mjs').catch(() => null)
    if (inputs) put(`dist/${inputs.BUILD_INPUTS_FILE}`, inputs.buildInputs(portal), T1)
    put('dist/index.html', '<script src="./index-A.js">', T1)
    put('dist/index-A.js', 'bundle A', T1)
    for (const f of ['index.html', 'index-A.js', ...(inputs ? [inputs.BUILD_INPUTS_FILE] : [])]) put(`.local/site-new/${f}`, `${readFileSync(join(portal, 'dist', f), 'utf8')}`, T2)
  })
  afterEach(() => rmSync(portal, { recursive: true, force: true }))
  const site = () => join(portal, '.local/site-new')

  it('control: the site of this build of this source is fresh', () => {
    expect(siteStaleness(portal, site())).toBeNull()
  })
  it('a source file deleted since the build is stale (the next build would fail on its import), naming the file', () => {
    rmSync(join(portal, 'src/shell/focus.ts'))
    expect(siteStaleness(portal, site())).toMatch(/src\/shell\/focus\.ts/)
  })
  it('a source file replaced with its old time kept is stale', () => {
    put('src/shell/focus.ts', 'export const focus = 2', T0)
    expect(siteStaleness(portal, site())).toMatch(/src\/shell\/focus\.ts/)
  })
  it('a source file added since the build is stale', () => {
    put('src/shell/extra.ts', 'export const extra = 1', T0)
    expect(siteStaleness(portal, site())).toMatch(/src\/shell\/extra\.ts/)
  })
  it('a test file added, changed or deleted is not in the bundle and asks for no rebuild', () => {
    put('src/shell/focus.test.ts', 'test', T2)
    expect(siteStaleness(portal, site())).toBeNull()
  })
  it('a build with no list of what it read is stale', () => {
    rmSync(join(portal, 'dist/build-inputs.txt'), { force: true })
    expect(siteStaleness(portal, site())).toMatch(/build-inputs\.txt|what it was built from/)
  })
})

describe("the gates' own rules (tooling task 1b)", () => {
  it('#1 #2 a save mode refuses the run, naming the variable; "0" or empty is not one', async () => {
    const { gateRefusals } = await import('./gate-lib.mjs')
    expect(gateRefusals({})).toEqual([])
    expect(gateRefusals({ PARITY_RECORD_SAVE: '' })).toEqual([])
    expect(gateRefusals({ PARITY_RECORD_SAVE: '1' })).toEqual([expect.stringMatching(/^PARITY_RECORD_SAVE="1" is set/)])
    expect(gateRefusals({ CHECKS_VERDICTS_SAVE: '1', PARITY_RECORD_SAVE: 'yes' })).toHaveLength(2)
  })
  it('#1 #2 no job is ever given a save mode, whatever the wrapper was given', async () => {
    const { jobEnv } = await import('./gate-lib.mjs')
    const env = jobEnv({ PATH: '/bin', PARITY_RECORD_SAVE: '1', CHECKS_VERDICTS_SAVE: '1', PORTAL_RUN_OUT: '/elsewhere' }, { PORTAL_RUN_OUT: '/mine', PORTAL_PORT_OFFSET: '0' })
    expect(env).toEqual({ PATH: '/bin', PORTAL_RUN_OUT: '/mine', PORTAL_PORT_OFFSET: '0' })
  })
  it('#7 a rerun counts only when it retested and passed every verdict that failed side by side', async () => {
    const { rerunProblems } = await import('./gate-lib.mjs')
    const saved = ['browser-checks\tPASS\tx (scripts/x.mjs)', 'x\tPASS\ta', 'x\tPASS\tb', 'browser-checks\tPASS\t3b one'].join('\n')
    const sideBySide = saved.replace('x\tPASS\tb', 'x\tFAIL\tb').replace('browser-checks\tPASS\tx', 'browser-checks\tFAIL\tx')
    const scripts = ['x']
    const allPass = ['browser-checks\tPASS\tx (scripts/x.mjs)', 'x\tPASS\ta', 'x\tPASS\tb'].join('\n')
    expect(rerunProblems({ selector: 'x', saved, sideBySide, rerun: allPass, scripts })).toEqual([])
    // The failed check skipped alone.
    expect(rerunProblems({ selector: 'x', saved, sideBySide, rerun: allPass.replace('x\tPASS\tb', 'x\tSKIP\tb'), scripts })).toEqual(expect.arrayContaining([expect.stringMatching(/SKIP b/), expect.stringMatching(/not retested and passed: x b/)]))
    // The failed check not run at all alone (dropped from the rerun).
    expect(rerunProblems({ selector: 'x', saved, sideBySide, rerun: allPass.replace('\nx\tPASS\tb', ''), scripts }).join(' ')).toMatch(/not retested and passed: x b/)
    // No list written by the rerun.
    expect(rerunProblems({ selector: 'x', saved, sideBySide, rerun: null, scripts })).toEqual(['the rerun wrote no verdict list'])
    // One of browser-checks' own checks, selected by the start of its name.
    const own = saved.replace('browser-checks\tPASS\t3b one', 'browser-checks\tFAIL\t3b one')
    expect(rerunProblems({ selector: '3b', saved, sideBySide: own, rerun: 'browser-checks\tPASS\t3b one', scripts })).toEqual([])
    expect(rerunProblems({ selector: '3b', saved, sideBySide: own, rerun: '', scripts })).toEqual(['not retested and passed: browser-checks 3b one'])
  })
  it('#12 the exports are whole only when every baseline file was saved by the run, byte for byte', async () => {
    const { exportsComplete } = await import('./gate-lib.mjs')
    const dir = mkdtempSync(join(tmpdir(), 'gate-lib-exports-'))
    try {
      writeFileSync(join(dir, 'a.svg'), 'A')
      writeFileSync(join(dir, 'b.png'), 'B')
      const hash = (/** @type {string} */ f) => readFileSync(f, 'utf8')
      const expected = [{ file: 'a.svg', sha256: 'A' }, { file: 'b.png', sha256: 'B' }, { file: 'c.csv', sha256: 'C' }]
      expect(exportsComplete(expected.slice(0, 2), dir, hash)).toEqual({ ok: true, expected: 2, equal: 2, problems: [] })
      expect(exportsComplete(expected, dir, hash)).toMatchObject({ ok: false, expected: 3, equal: 2, problems: ['c.csv: not saved by this run'] })
      expect(exportsComplete([{ file: 'a.svg', sha256: 'Z' }], dir, hash)).toMatchObject({ ok: false, problems: ['a.svg: not byte-equal to the baseline'] })
      expect(exportsComplete([], dir, hash)).toMatchObject({ ok: false })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

// ---- tooling task 2 ---------------------------------------------------------------------------------------------

describe('verdictList: a runner\'s diagnostic is a line of its own (tooling task 2, #4, #13)', () => {
  it('a diagnostic makes the list differ in names, never passes for a verdict, and is not unnamed', () => {
    const list = verdictList([{ script: 'scroll-checks', lines: ['FAIL  at least one check ran: none ran', diagnosticLine('at least one check ran')] }])
    expect(list).toEqual(['scroll-checks\tDIAGNOSTIC\tat least one check ran'])
  })
})

describe('typecheckInputs: everything tsc reads (tooling task 2, #5, #15)', () => {
  /** @type {string} */
  let portal
  const put = (/** @type {string} */ file, /** @type {string} */ text) => {
    mkdirSync(join(portal, file, '..'), { recursive: true })
    writeFileSync(join(portal, file), text)
  }
  beforeEach(() => {
    portal = mkdtempSync(join(tmpdir(), 'gate-lib-tsc-'))
    put('tsconfig.json', JSON.stringify({ include: ['src'] }))
    put('tsconfig.node.json', JSON.stringify({ include: ['vite.config.ts', 'scripts'] }))
    put('src/app.tsx', 'app')
    put('src/app.test.tsx', 'test')
    put('scripts/gates.mjs', 'gates')
    put('vite.config.ts', 'config')
    put('package.json', '{}')
    // typecheckInputs asks the portal's own tsc what it reads (tooling task 2b, #25): this portal's.
    symlinkSync(join(PORTAL_ROOT, 'node_modules'), join(portal, 'node_modules'))
  })
  afterEach(() => rmSync(portal, { recursive: true, force: true }))

  it('lists both tsconfigs, every file they include (test files too) and package.json, by path', () => {
    const paths = typecheckInputs(portal).split('\n').filter(Boolean).map((l) => l.slice(66))
    expect(paths).toEqual(['package.json', 'scripts/gates.mjs', 'src/app.test.tsx', 'src/app.tsx', 'tsconfig.json', 'tsconfig.node.json', 'vite.config.ts'])
    // The build's own list leaves the test file and tsconfig.node.json out: that is why gates needs this one.
    expect(buildInputs(portal)).not.toMatch(/app\.test|tsconfig\.node/)
  })
  it('a change to a test file or a tsconfig changes the list', () => {
    const before = typecheckInputs(portal)
    put('src/app.test.tsx', 'const broken: number = "wrong"')
    expect(typecheckInputs(portal)).not.toBe(before)
    const mid = typecheckInputs(portal)
    put('tsconfig.node.json', JSON.stringify({ include: ['vite.config.ts', 'scripts'], compilerOptions: { strict: false } }))
    expect(typecheckInputs(portal)).not.toBe(mid)
  })
  it('refuses a tsconfig it cannot follow, rather than leave its inputs out', () => {
    put('tsconfig.json', JSON.stringify({ include: ['src/**/*.ts'] }))
    expect(() => typecheckInputs(portal)).toThrow(/pattern/)
    put('tsconfig.json', JSON.stringify({ include: ['src'], extends: './base.json' }))
    expect(() => typecheckInputs(portal)).toThrow(/extends/)
  })
})

// Slice 8 task 8 (review findings 11 and 18).
describe('a check script\'s arguments', () => {
  const own = (/** @type {string} */ name) => CHECK_SCRIPTS.find(([n]) => n === name)?.[2] ?? []
  it('those passed are added to its own, never in place of them', () => {
    expect(scriptArgs(own('releases-six'), ['--only', 'note'])).toEqual(['--set', 'six', '--only', 'note'])
    expect(scriptArgs(own('explorer-pooling-six'), ['--shots', 'x'])).toEqual(['--set', 'six', '--shots', 'x'])
    expect(scriptArgs(own('scroll-checks'), ['--only', 'jump', '--scenario', 'ex-pick-back'])).toEqual(['--gated', '--only', 'jump', '--scenario', 'ex-pick-back'])
    expect(scriptArgs(own('explorer-chart'), ['--shots', 'x'])).toEqual([...own('explorer-chart'), '--shots', 'x'])
    for (const [, , defaults] of CHECK_SCRIPTS) expect(scriptArgs(defaults, [])).toEqual(defaults)
  })
  it('a passed --only chooses the parts, so it alone replaces a script\'s own', () => {
    expect(scriptArgs(own('explorer-chart'), ['--only', 'hover'])).toEqual(['--only', 'hover'])
    expect(scriptArgs(['--only', 'a', '--set', 'six'], ['--only', 'b'])).toEqual(['--set', 'six', '--only', 'b'])
  })
  it('--only: every part without it, those named with it, taken out of the arguments; an unknown name or none is refused', () => {
    const args = ['--base', 'u', '--only', 'b,a', '--shots', 'x']
    expect(partsAsked(args, ['a', 'b', 'c'])).toEqual(['b', 'a'])
    expect(args).toEqual(['--base', 'u', '--shots', 'x'])
    expect(partsAsked([], ['a', 'b'])).toEqual(['a', 'b'])
    expect(() => partsAsked(['--only', 'a,nope'], ['a', 'b'])).toThrow('--only takes a, b; got nope')
    expect(() => partsAsked(['--only'], ['a'])).toThrow('got nothing')
    expect(() => partsAsked(['--only', 'none'], ['a'])).toThrow('got none')
    expect(partsAsked(['--only', 'none'], ['a'], { none: true })).toEqual([])
  })
})
