// Tooling task 2: the findings the Codex review of tooling task 1b left open (#4, #5, #11, #12 in part; #13 to #18
// new), each a test of a few seconds. Every test here failed on 3d75a0d's scripts, run as
//   FAKE_PORTAL_SCRIPTS=.local/tooling2/head-scripts npx vitest run scripts/tooling-2.test.mjs
// (that copy's plant.mjs given only the inert test seam PLANT_TEST_AFTER_READ, so #11's window can be reached), and
// passes on these. The unit tests load gate-lib.mjs from the same folder as the fake portal's scripts.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { EXPORT_FILES, fakePortal, readIn, runIn } from './fake-portal.mjs'

const SCRIPTS = process.env['FAKE_PORTAL_SCRIPTS'] ? resolve(process.env['FAKE_PORTAL_SCRIPTS']) : dirname(fileURLToPath(import.meta.url))
/** @type {any} */
const lib = await import(pathToFileURL(join(SCRIPTS, 'gate-lib.mjs')).href)

/** @type {string[]} */
const made = []
const portal = (/** @type {Record<string, unknown>} */ scenario = {}) => {
  const root = fakePortal(scenario)
  made.push(root)
  return root
}
afterEach(() => {
  for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true })
})
const T = 60_000
const lastLine = (/** @type {string} */ out) => out.trim().split('\n').at(-1) ?? ''
const id = (/** @type {'PASS' | 'FAIL' | 'SKIP'} */ status, /** @type {string} */ name) => `@@verdict ${JSON.stringify({ status, name })}`
const diag = (/** @type {string} */ name) => `@@diagnostic ${JSON.stringify({ name })}`
/** @param {number | null} exit @param {string[]} lines */
const ran = (exit, lines, target = 'edge') => lib.verdictOf({ started: true, exit, signal: null, lines }, target)

// ---- #4, #13, #14, #18: only a failed assertion of the check under test is red --------------------------------------

describe('verdictOf: red is a failed assertion of the check under test, never a runner diagnostic', () => {
  it('#4 the runner\'s "none ran" for a misspelled selector is no verdict', () => {
    // As 3d75a0d's browser-checks printed it, and as it prints it now (the line marked a diagnostic).
    for (const lines of [
      ['FAIL  at least one check ran for "misspelled-selector": none ran', '', '1 FAILED'],
      ['FAIL  at least one check ran for "misspelled-selector": none ran', diag('at least one check ran for "misspelled-selector"'), '', '1 FAILED'],
    ]) expect(ran(1, lines).code).toBe(5)
  })

  it('#13 a nested script killed before its first assertion, or thrown out by its arguments, is no verdict', () => {
    for (const lines of [
      ['FAIL  scroll-checks (scripts/scroll-checks.mjs --only edge): 0 PASS, 0 FAIL, 0 SKIP, exit null', '1 FAILED'],
      ['FAIL  scroll-checks (scripts/scroll-checks.mjs --only edge): 0 PASS, 0 FAIL, 0 SKIP, exit null', diag('scroll-checks ended by a signal'), '1 FAILED'],
      ['Error: --only takes …', 'FAIL  scroll-checks (scripts/scroll-checks.mjs --only nonexistent): 0 PASS, 0 FAIL, 0 SKIP, exit 1', '1 FAILED'],
    ]) expect(ran(1, lines).code).toBe(5)
  })

  it('#14 a parity run whose server could not bind is no verdict, even beside the failed assertions it caused', () => {
    const before = [
      'Error: port 5183 is taken; is a server from an earlier run still up?',
      "DIFFERENT  the main set's pass passes",
      "DIFFERENT  the main set's pass leaves its tally",
      'DIFFERENT  an accepted difference is seen on some link',
      '',
      'FAIL: 18 unexpected differences or page errors',
    ]
    expect(ran(1, before).code).toBe(5)
    // Now: the bind failure and the set's pass are diagnostics; "seen on some link" is an assertion that failed because
    // of them. A diagnostic anywhere makes the run prove nothing.
    const now = [before[0], diag('threw: port 5183 is taken'), before[1], diag("the main set's pass passes"), before[3], id('FAIL', 'an accepted difference is seen on some link'), before[5]]
    expect(ran(1, now).code).toBe(5)
  })

  it('#18 a refused gates run is no verdict', () => {
    for (const lines of [
      ['FAIL  refused: PARITY_RECORD_SAVE="1" is set: the gates compare …', '', 'GATES FAIL: refused before anything was built or run'],
      ['FAIL  refused: npm run gates takes ports in blocks of 200 …', diag('refused'), '', 'GATES FAIL: refused before anything was built or run'],
    ]) expect(ran(1, lines).code).toBe(5)
  })

  it('control: a failed assertion with its identity, and nothing else wrong, is red; a passing run is green', () => {
    expect(ran(1, ['FAIL  edge: moved 14', id('FAIL', 'edge'), '1 FAILED'])).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(1, ['DIFFERENT  link a', id('FAIL', 'Run details: link a'), 'FAIL: 1 unexpected'], 'link a')).toMatchObject({ code: 0, word: 'RED' })
    expect(ran(0, ['PASS  edge: 0', id('PASS', 'edge')]).code).toBe(1)
  })
})

// ---- #5, #15: the gates accept no tree the serial typecheck would reject ---------------------------------------------

describe('gates: every typecheck input is the tree checked, from before the build to the end', () => {
  const gates = (/** @type {string} */ root) => runIn(root, 'gates.mjs')

  it('control: a clean run passes', () => {
    const r = gates(portal())
    expect(lastLine(r.out)).toMatch(/^GATES PASS/)
  }, T)

  it('#5 a test file changed while the jobs run fails the gates (tsc reads test files; the build does not)', () => {
    const r = gates(portal({ parity: { during: [{ file: 'src/app.test.tsx', append: 'const broken: number = "wrong"\n' }] } }))
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/src\/app\.test\.tsx/)
  }, T)

  it('#5 tsconfig.node.json changed while the jobs run fails the gates', () => {
    const r = gates(portal({ checks: { during: [{ file: 'tsconfig.node.json', write: '{"include":["vite.config.ts","scripts"],"compilerOptions":{"strict":false}}\n' }] } }))
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/tsconfig\.node\.json/)
  }, T)

  it('#15 a source file changed after the typecheck read it, before the build did, fails the gates', () => {
    const r = gates(portal({ typecheck: { after: [{ file: 'src/shell/focus.ts', append: 'export const broken: number = "wrong"\n' }] } }))
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/src\/shell\/focus\.ts/)
  }, T)
})

// ---- #17: the gates refuse what the serial exporter refuses ----------------------------------------------------------

describe('gates: the export output folder the serial comparison would refuse', () => {
  it('#17 a stray file in the shared latest folder fails the gates, as it fails `export-baseline --compare`', () => {
    const root = portal()
    const latest = join(root, '.local/parity/explorer-exports-layout2b.latest')
    mkdirSync(latest, { recursive: true })
    writeFileSync(join(latest, 'stray.png'), 'not the tool\'s\n')
    const r = runIn(root, 'gates.mjs')
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/stray\.png/)
  }, T)
})

// ---- #12: the exports' plan, a count and a list of names, apart from the baseline --------------------------------------

describe('gates: the exports compared against a plan written apart from the baseline', () => {
  it('#12 a baseline reduced by a whole case, its manifest regenerated without it, fails the gates', () => {
    const root = portal()
    const base = '.local/parity/explorer-exports-layout2b'
    const manifest = JSON.parse(readIn(root, `${base}/manifest.json`))
    manifest.cases = manifest.cases.filter((/** @type {any} */ c) => c.name !== '02-b')
    writeFileSync(join(root, base, 'manifest.json'), JSON.stringify(manifest))
    rmSync(join(root, base, EXPORT_FILES[3] ?? ''))
    const r = runIn(root, 'gates.mjs')
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/02-b\.svg/)
  }, T)
})

// ---- #11, #18: plant ---------------------------------------------------------------------------------------------------

describe('plant: the original is the file planted over, and a refused gate run is no verdict', () => {
  const ORIGINAL = 'export const app = "the page"\n'
  const plant = (/** @type {string} */ root, /** @type {string[]} */ check, /** @type {Record<string, string>} */ env = {}) =>
    runIn(root, 'plant.mjs', ['--name', 't', '--file', 'src/app.tsx', '--find', 'the page', '--put', 'the plant', '--target', 'x', '--bundle', 'the plant', '--', ...check], env)

  it('#11 an edit saved after the original was read, before the plant is written, is kept: the plant is refused', () => {
    const root = portal()
    const r = plant(root, ['node', '-e', "console.log('FAIL  x: y'); process.exit(1)"], { PLANT_TEST_AFTER_READ: `node -e "require('node:fs').appendFileSync('src/app.tsx', '// an edit made meanwhile\\n')"` })
    expect(readIn(root, 'src/app.tsx')).toBe(`${ORIGINAL}// an edit made meanwhile\n`)
    expect(r.out).toMatch(/REFUSED/)
    expect(r.code).toBe(3)
  }, T)

  it('#11 a plant while another holds the plant lock is refused, and touches nothing', () => {
    const root = portal()
    mkdirSync(join(root, '.local/plants'), { recursive: true })
    // The lock of a plant still running: this test's own process, which is alive.
    writeFileSync(join(root, '.local/plants/.lock'), `${process.pid}\n`)
    const r = plant(root, ['node', '-e', "console.log('FAIL  x: y'); process.exit(1)"])
    expect(r.code).toBe(3)
    expect(r.out).toMatch(/another plant/)
    expect(readIn(root, 'src/app.tsx')).toBe(ORIGINAL)
    expect(existsSync(join(root, '.local/plants/t/planted'))).toBe(false)
  }, T)

  it('#18 a plant whose check is a gates run refused for save mode, or for its port offset, is not red', () => {
    for (const env of /** @type {Record<string, string>[]} */ ([{ PARITY_RECORD_SAVE: '1' }, { PORTAL_PORT_OFFSET: '100' }])) {
      const root = portal()
      const r = plant(root, ['node', 'scripts/gates.mjs'], env)
      expect(r.out, JSON.stringify(env)).not.toMatch(/RED as planted/)
      expect(r.code, JSON.stringify(env)).toBe(5)
      expect(readFileSync(join(root, 'src/app.tsx'), 'utf8')).toBe(ORIGINAL)
    }
  }, T)
})
