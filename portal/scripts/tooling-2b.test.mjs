// Tooling task 2b: the findings of the Codex review of tooling task 2 sent here (#20, #23, #25, #27, #28) and the two
// verdicts Releases task 7 needs (record-rename --prove, one verdict per unit test), each a test of a few seconds. The
// tests that can run on 1722761's scripts failed there, run as
//   FAKE_PORTAL_SCRIPTS=.local/tooling2b/head-scripts npx vitest run scripts/tooling-2b.test.mjs
// and pass on these (the controls pass on both). #19 and #27 are also shown live through `npm run plant` (the report).
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { fakePortal, readIn } from './fake-portal.mjs'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SCRIPTS = process.env['FAKE_PORTAL_SCRIPTS'] ? resolve(process.env['FAKE_PORTAL_SCRIPTS']) : dirname(fileURLToPath(import.meta.url))
/** @type {any} */
const lib = await import(pathToFileURL(join(SCRIPTS, 'gate-lib.mjs')).href)
/** @type {any} */
const inputs = await import(pathToFileURL(join(SCRIPTS, 'build-inputs.mjs')).href)

/** @type {string[]} */
const made = []
afterEach(() => {
  for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true })
})
const portal = (/** @type {Record<string, unknown>} */ scenario = {}) => {
  const root = fakePortal(scenario)
  made.push(root)
  return root
}
/** A folder of the real portal's .local (vitest finds test files there only when named), removed after the test. */
const localDir = () => {
  mkdirSync(join(PORTAL, '.local'), { recursive: true })
  const d = mkdtempSync(join(PORTAL, '.local', 'tooling2b-gen-'))
  made.push(d)
  return d
}
const T = 90_000
const ID = (/** @type {'PASS' | 'FAIL'} */ status, /** @type {string} */ name) => `@@verdict ${JSON.stringify({ status, name })}`
/** A unit test's identity line, which names its file too (tooling 3, Codex #10 of slice 6). */
const UID = (/** @type {'PASS' | 'FAIL'} */ status, /** @type {string} */ name, /** @type {string} */ file) => `@@verdict ${JSON.stringify({ status, name, file: relative(PORTAL, file) })}`
/** The environment a script runs in here: without vitest's own variables, so a vitest it starts is a fresh one. */
const env = (/** @type {Record<string, string>} */ extra = {}) => {
  /** @type {Record<string, string>} */
  const out = {}
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined && !/^(VITEST|TEST$|NODE_ENV$|PARITY_RECORD_SAVE|CHECKS_VERDICTS_SAVE|PORTAL_)/.test(k)) out[k] = v
  return { ...out, ...extra }
}
/** A check run as plant runs it (CHECKS_VERDICT_IDS=1), judged by gate-lib's verdictOf against its target (tooling 3). */
const judged = (/** @type {{ status: number | null, signal?: NodeJS.Signals | null, stdout?: string, stderr?: string }} */ r, target = 'the target') =>
  lib.verdictOf({ started: true, exit: r.status, signal: r.signal ?? null, lines: `${r.stdout ?? ''}${r.stderr ?? ''}`.split('\n') }, target)

/**
 * Runs a command whose output is read through a pipe that nobody empties until the process named by EXIT_MARK_SCRIPT
 * has begun to exit (its 'exit' event writes the mark), or `wait` ms have passed: output a script leaves queued when it
 * calls process.exit() is then lost, as it was through plant's and gates' pipes under load (#23).
 * @param {string} cmd @param {string[]} args @param {{ cwd: string, env: Record<string, string>, script: string, wait?: number }} o
 * @returns {Promise<{ status: number | null, signal: NodeJS.Signals | null, stdout: string }>}
 */
function slowPipe(cmd, args, o) {
  const dir = mkdtempSync(join(tmpdir(), 'slow-pipe-'))
  made.push(dir)
  const mark = join(dir, 'exited')
  const preload = join(dir, 'mark.mjs')
  writeFileSync(preload, `import { writeFileSync } from 'node:fs'\nif ((process.argv[1] ?? '').endsWith(${JSON.stringify(o.script)})) process.on('exit', () => writeFileSync(${JSON.stringify(mark)}, 'x'))\n`)
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd: o.cwd, env: { ...o.env, NODE_OPTIONS: `--import ${pathToFileURL(preload).href}` }, stdio: ['ignore', 'pipe', 'pipe'] })
    /** @type {Buffer[]} */
    const chunks = []
    // Listened to from the start (Node resumes a child's streams when it exits, and data then read with no listener is
    // dropped), but paused: once the pipe and the stream's buffer are full, the child's writes queue in the child.
    child.stdout.on('data', (c) => chunks.push(c))
    child.stderr.on('data', (c) => chunks.push(c))
    child.stdout.pause()
    child.stderr.pause()
    const began = Date.now()
    const look = () => {
      let marked = false
      try {
        readFileSync(mark)
        marked = true
      } catch {
        marked = false
      }
      if (!marked && Date.now() - began < (o.wait ?? 8000)) return void setTimeout(look, 50)
      // The mark is written as the process exits: a little longer, so a cut pipe is cut before it is read.
      setTimeout(() => {
        child.stdout.resume()
        child.stderr.resume()
      }, 300)
    }
    look()
    child.on('close', (status, signal) => done({ status, signal, stdout: Buffer.concat(chunks).toString() }))
  })
}

// ---- #23: no forced exit cuts off a diagnostic -------------------------------------------------------------------

describe('#23 the last lines arrive after 2 MB through a pipe nobody empties yet', () => {
  it('harness.run(): a throw after 2 MB of output still prints its diagnostic, so the plant is no verdict', async () => {
    const dir = localDir()
    const child = join(dir, 'big-throw.mjs')
    writeFileSync(child, `import { run, failedAssertion } from ${JSON.stringify(pathToFileURL(join(SCRIPTS, 'harness.mjs')).href)}\nawait run(async () => {\n  failedAssertion('early')\n  console.log('x'.repeat(2_000_000))\n  throw new Error('runner failed')\n})\n`)
    const r = await slowPipe(process.execPath, [child], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), script: 'big-throw.mjs' })
    expect(r.stdout).toContain('@@diagnostic {"name":"threw: runner failed"}')
    expect(judged(r).code).toBe(5)
  }, T)

  it('vitest-verdicts: 2 MB of verdicts, then its last line', async () => {
    const dir = localDir()
    const N = 1500
    const name = (/** @type {number} */ i) => `test ${i} ${'n'.repeat(700)}`
    writeFileSync(join(dir, 'many.test.mjs'), `import { it } from 'vitest'\nfor (let i = 0; i < ${N}; i++) it(${JSON.stringify('test ')} + i + ' ' + ${JSON.stringify('n'.repeat(700))}, () => {})\n`)
    const r = await slowPipe(process.execPath, [join(SCRIPTS, 'vitest-verdicts.mjs'), join(dir, 'many.test.mjs')], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), script: 'vitest-verdicts.mjs', wait: 30000 })
    expect(r.stdout.length).toBeGreaterThan(2_000_000)
    expect(r.stdout).toContain(UID('PASS', name(N - 1), join(dir, 'many.test.mjs')))
    expect(r.stdout.trim().split('\n').at(-1)).toBe(`ALL PASS: ${N} tests`)
    expect(r.status).toBe(0)
  }, T)

  it('gates: after a job whose red lines it echoes run to 2 MB, its diagnostic and its last line', async () => {
    const big = `FAIL  stand-in: ${'e'.repeat(200)}`
    const root = portal({ exports: { lines: [big, '@@diagnostic {"name":"stand-in machine failure"}'], repeat: 10_000, exit: 1, last: 'FAILED' } })
    const r = await slowPipe(process.execPath, ['scripts/gates.mjs'], { cwd: root, env: env({ CHECKS_VERDICT_IDS: '1' }), script: 'gates.mjs', wait: 30000 })
    expect(r.stdout.length).toBeGreaterThan(2_000_000)
    expect(r.stdout).toContain('@@diagnostic {"name":"gates: exports reported a runner or machine failure"}')
    expect(r.stdout.trim().split('\n').filter((l) => !l.startsWith('@@')).at(-1)).toMatch(/^GATES FAIL/)
    expect(judged(r).code).toBe(5)
  }, T)
})

// ---- #20: vitest's skipped tests, empty runs and exit ------------------------------------------------------------

describe('#20 vitest-verdicts: one verdict per test that ran; a skip is none', () => {
  const vv = (/** @type {string[]} */ args) => spawnSync(process.execPath, [join(SCRIPTS, 'vitest-verdicts.mjs'), ...args], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })

  it('-t selecting one passing test: green, the others skipped and not failed', () => {
    const r = vv(['scripts/ports.test.mjs', '-t', 'none, or empty'])
    expect(r.stdout).not.toMatch(/"status":"FAIL"/)
    expect(r.stdout).toContain(UID('PASS', 'portOffset: PORTAL_PORT_OFFSET read and refused none, or empty, is 0: the fixed ports as today', join(PORTAL, 'scripts/ports.test.mjs')))
    expect(r.status).toBe(0)
    expect(judged(r, 'none, or empty').code).toBe(1)
  }, T)

  it('-t selecting nothing: a diagnostic, no verdict', () => {
    const r = vv(['scripts/ports.test.mjs', '-t', 'no test has this name'])
    expect(r.stdout).not.toMatch(/"status":"FAIL"/)
    expect(r.stdout).toContain('@@diagnostic {"name":"at least one test ran"}')
    expect(judged(r).code).toBe(5)
  }, T)

  it('a selected test that fails is red on its own name, and the skipped ones are not', () => {
    const dir = localDir()
    writeFileSync(join(dir, 'one.test.mjs'), `import { expect, it } from 'vitest'\nit('the target', () => { expect(1).toBe(2) })\nit('another', () => {})\nit.skip('skipped', () => {})\n`)
    const r = vv([join(dir, 'one.test.mjs'), '-t', 'the target'])
    const v = judged(r)
    expect(v.code).toBe(0)
    expect(v.text).toContain('the first: the target')
    expect(r.stdout).not.toMatch(/"status":"FAIL","name":"another"/)
    expect(r.stdout).not.toMatch(/"status":"FAIL","name":"skipped"/)
  }, T)

  it('tooling 3, Codex #11 of slice 6: a test ended by its time-out is a diagnostic, never a FAIL a plant is credited to', () => {
    const dir = localDir()
    writeFileSync(join(dir, 'slow.test.mjs'), `import { it } from 'vitest'\nit('the target', async () => { await new Promise((d) => setTimeout(d, 2000)) }, 100)\n`)
    const r = vv([join(dir, 'slow.test.mjs')])
    expect(r.stdout).not.toMatch(/"status":"FAIL"/)
    expect(r.stdout).toContain('@@diagnostic {"name":"the target ran to its end"}')
    expect(r.status).toBe(1)
    expect(judged(r).code).toBe(5)
  }, T)

  it("vitest red with every test passing (an error outside a test) is a diagnostic, not green", () => {
    const dir = localDir()
    writeFileSync(join(dir, 'unhandled.test.mjs'), `import { it } from 'vitest'\nit('passes, and leaves an error behind', () => { setTimeout(() => { throw new Error('late') }, 0) })\nit('waits', async () => { await new Promise((d) => setTimeout(d, 50)) })\n`)
    const r = vv([join(dir, 'unhandled.test.mjs')])
    expect(r.status).toBe(1)
    expect(judged(r).code).toBe(5)
  }, T)
})

// ---- #25: the typecheck snapshot follows what tsc reads ------------------------------------------------------------

describe('#25 typecheckInputs: what tsc reads, not only the folders it includes', () => {
  it('the real tsc: a root-level file a test imports, and the target of a link under src/, are in the list', () => {
    const root = mkdtempSync(join(tmpdir(), 'tsc-reads-'))
    made.push(root)
    const outside = mkdtempSync(join(tmpdir(), 'tsc-outside-'))
    made.push(outside)
    symlinkSync(join(PORTAL, 'node_modules'), join(root, 'node_modules'))
    writeFileSync(join(root, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noEmit: true, module: 'ESNext', moduleResolution: 'bundler', types: [] }, include: ['src'] }))
    mkdirSync(join(root, 'src'))
    writeFileSync(join(root, 'shared.ts'), 'export const value: number = 1\n')
    writeFileSync(join(root, 'src', 'a.test.ts'), "import { value } from '../shared'\nexport const twice = value * 2\n")
    writeFileSync(join(outside, 'linked.ts'), 'export const linked = 1\n')
    symlinkSync(join(outside, 'linked.ts'), join(root, 'src', 'linked.ts'))
    const list = String(inputs.typecheckInputs(root))
    expect(list).toMatch(/ {2}shared\.ts$/m)
    expect(list).toContain(`${basename(outside)}/linked.ts`)
  }, T)

  const gates = (/** @type {string} */ root) => spawnSync(process.execPath, ['scripts/gates.mjs'], { cwd: root, env: env(), encoding: 'utf8', timeout: 60_000 })

  it('gates: a root-level file tsc reads through an import, changed during the jobs, fails the run', () => {
    const root = portal({ tscReads: { 'tsconfig.json': ['shared.ts'] }, parity: { during: [{ file: 'shared.ts', write: 'export const value: number = "broken"\n' }] } })
    writeFileSync(join(root, 'shared.ts'), 'export const value: number = 1\n')
    const r = gates(root)
    expect(r.status).toBe(1)
    expect(r.stdout).toMatch(/shared\.ts changed/)
  }, T)

  it('gates: the target of a link under src/, changed during the jobs, fails the run', () => {
    const outside = mkdtempSync(join(tmpdir(), 'gates-outside-'))
    made.push(outside)
    writeFileSync(join(outside, 'linked.ts'), 'export const linked = 1\n')
    // Both folders are made in the same temporary folder, so the link's target is "../<outside>/linked.ts" from the portal.
    const root = portal({ checks: { during: [{ file: `../${basename(outside)}/linked.ts`, write: 'export const linked: number = "broken"\n' }] } })
    symlinkSync(join(outside, 'linked.ts'), join(root, 'src', 'linked.ts'))
    const r = gates(root)
    expect(r.status).toBe(1)
    expect(r.stdout).toMatch(/linked\.ts changed/)
  }, T)
})

// ---- #27: a completed Releases red is red -------------------------------------------------------------------------

describe("#27 releases-parity setPass: a pass that compared to its end and counted failures is a real red", () => {
  it('a completed red with its tally is no diagnostic; a crash, a signal or no tally is one', async () => {
    /** @type {any} */
    const rp = await import(pathToFileURL(join(SCRIPTS, 'releases-parity.mjs')).href)
    expect(typeof rp.setPass).toBe('function')
    expect(rp.setPass('main', { status: 0, signal: null }, { set: 'main', bad: 0 }).line).toBeNull()
    expect(rp.setPass('main', { status: 1, signal: null }, { set: 'main', bad: 3 }).diagnostic).toBe(false)
    expect(rp.setPass('main', { status: 1, signal: null }, null).diagnostic).toBe(true)
    expect(rp.setPass('main', { status: 1, signal: null }, { set: 'main', bad: 0 }).diagnostic).toBe(true)
    expect(rp.setPass('main', { status: 1, signal: null }, { set: 'six', bad: 2 }).diagnostic).toBe(true)
    expect(rp.setPass('six', { status: null, signal: 'SIGKILL' }, { set: 'six', bad: 2 }).diagnostic).toBe(true)
    expect(rp.setPass('six', { status: 2, signal: null }, { set: 'six', bad: 2 }).diagnostic).toBe(true)
  }, T)
})

// ---- #28: a gates job that dies gives a diagnostic, never a failed guard -------------------------------------------

describe('#28 gates: a job ended without its verdict, and a rerun\'s diagnostics', () => {
  const ORIGINAL = 'export const app = "the page"\n'
  const plant = (/** @type {string} */ root) =>
    spawnSync(process.execPath, ['scripts/plant.mjs', '--name', 't', '--file', 'src/app.tsx', '--find', 'the page', '--put', 'the plant', '--target', 'gates', '--bundle', 'the plant', '--', 'node', 'scripts/gates.mjs'], { cwd: root, env: env(), encoding: 'utf8', timeout: 90_000 })

  it('the export job killed twice: no "gates: exports" failed guard, and the plant is no verdict', () => {
    const root = portal({ exports: { kill: true } })
    const r = plant(root)
    expect(r.stdout).not.toContain(ID('FAIL', 'gates: exports'))
    expect(r.stdout).toMatch(/@@diagnostic \{"name":"gates: exports: exports ended by SIGKILL/)
    expect(r.stdout).not.toMatch(/RED as planted/)
    expect(r.status).toBe(5)
    expect(readIn(root, 'src/app.tsx')).toBe(ORIGINAL)
  }, T)

  it('the parity job killed twice: no failed record guard, and the plant is no verdict', () => {
    const root = portal({ parity: { kill: true } })
    const r = plant(root)
    expect(r.stdout).not.toMatch(/"status":"FAIL","name":"gates: record/)
    expect(r.status).toBe(5)
  }, T)

  it("a rerun's own diagnostic is passed on: the plant is no verdict", () => {
    const root = portal({ exports: { runs: [{ lines: ['FAIL  a real one: x', ID('FAIL', 'a real one')], exit: 1, last: 'FAILED' }, { lines: ['@@diagnostic {"name":"rerun machine failure"}'], exit: 1, last: 'FAILED' }] } })
    const r = plant(root)
    expect(r.stdout).toMatch(/@@diagnostic \{"name":"gates: rerun alone: exports reported a runner or machine failure"\}/)
    expect(r.status).toBe(5)
  }, T)

  it('control: the export job red on a failed assertion, twice, is red', () => {
    const root = portal({ exports: { lines: ['FAIL  a real one: x', ID('FAIL', 'a real one')], exit: 1, last: 'FAILED' } })
    const r = plant(root)
    expect(r.stdout).toMatch(/RED as planted/)
    expect(r.status).toBe(0)
  }, T)
})

// ---- record-rename --prove: one named verdict (the Releases 7–11 plan review, #3) ---------------------------------

describe('record-rename --prove prints one named verdict, so a record-map plant can be judged', () => {
  const SAVED = ['link a\t# 1 facts, 0 accepted, 0 different', 'link a\told fact\tsame\t111111111111\t111111111111', 'link b\t# 1 facts, 0 accepted, 0 different', 'link b\told fact\tsame\t222222222222\t222222222222', ''].join('\n')
  const LATEST = SAVED.replaceAll('old fact', 'new fact')
  const NAME = 'the saved record through the map equals the new record less its new facts, line for line (saved.txt)'
  const prove = (/** @type {string} */ latest, /** @type {unknown} */ map) => {
    const dir = mkdtempSync(join(tmpdir(), 'prove-'))
    made.push(dir)
    writeFileSync(join(dir, 'saved.txt'), SAVED)
    writeFileSync(join(dir, 'latest.txt'), latest)
    writeFileSync(join(dir, 'map.json'), JSON.stringify(map))
    return spawnSync(process.execPath, [join(SCRIPTS, 'record-rename.mjs'), '--prove', join(dir, 'map.json'), join(dir, 'saved.txt'), join(dir, 'latest.txt')], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), encoding: 'utf8' })
  }

  it('a map that proves: PASS, by name', () => {
    const r = prove(LATEST, { replace: [['old fact', 'new fact']] })
    expect(r.stdout).toContain(ID('PASS', NAME))
    expect(r.status).toBe(0)
  }, T)

  it('a replacement missing on one link: FAIL, by name, so the plant is red', () => {
    const latest = LATEST.replace('link b\t# 1 facts', 'link b\t# 0 facts').replace('link b\tnew fact\tsame\t222222222222\t222222222222\n', '')
    const r = prove(latest, { replace: [['old fact', 'new fact']] })
    expect(r.stdout).toContain(ID('FAIL', NAME))
    expect(judged(r, NAME)).toMatchObject({ code: 0, word: 'RED' })
  }, T)

  it('a map that fits no line fails the proof by name too; an unreadable map is a diagnostic', () => {
    expect(prove(LATEST, { replace: [['no such fact', 'new fact']] }).stdout).toContain(ID('FAIL', NAME))
    const dir = mkdtempSync(join(tmpdir(), 'prove-'))
    made.push(dir)
    const r = spawnSync(process.execPath, [join(SCRIPTS, 'record-rename.mjs'), '--prove', join(dir, 'none.json'), join(dir, 'a'), join(dir, 'b')], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), encoding: 'utf8' })
    expect(judged(r).code).toBe(5)
    expect(r.stdout).toMatch(/@@diagnostic/)
  }, T)
})

// ---- the round's Codex code review #5: an accepted note difference says what the runs drawn say -----------------

describe("round review #5 explorer-parity noteFollowsRuns: the note's runs and power sentences against the runs drawn", () => {
  const names = { hardwareLabel: (/** @type {string} */ hw) => (hw.includes('RNGD') ? 'RNGD' : hw.includes('RTX') ? 'RTX PRO 6000' : hw.replace(/-/g, ' ')), family: (/** @type {string} */ hw) => (hw.includes('RNGD') ? 'rngd' : hw.includes('RTX') ? 'rtx' : hw.includes('H100') ? 'h100' : 'other') }
  const runs = [{ hw: 'RNGD', n: 4, layout: '', ver: '2026.4.0' }, { hw: 'RTX-PRO-6000', n: 2, layout: '', ver: '0.12.0' }]
  const OLD = 's3, 1024/1024 ISL/OSL. RTX PRO 6000 ×2 · vLLM 0.12.0. Per-device throughput scaled to 8-card server power, RTX PRO 6000: 6.5 kW.'
  const NEW = 's3, 1024/1024 ISL/OSL. RNGD ×4 · furiosa-llm 2026.4.0, RTX PRO 6000 ×2 · vLLM 0.12.0. Per-device throughput scaled to 8-card server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW.'
  const follows = async (/** @type {string} */ is, /** @type {Record<string, string>} */ fields = { RNGD: '3' }) => {
    /** @type {any} */
    const ep = await import(pathToFileURL(join(SCRIPTS, 'explorer-parity.mjs')).href)
    expect(typeof ep.noteFollowsRuns).toBe('function')
    return ep.noteFollowsRuns(OLD, is, runs, names, 0, fields)
  }
  it('control: the runs drawn named in order, each family once with its figure', async () => {
    expect(await follows(NEW)).toBe(true)
  }, T)
  it('a runs sentence that is not the runs drawn fails (nonsense; one run left out; another version)', async () => {
    expect(await follows(NEW.replace('RNGD ×4 · furiosa-llm 2026.4.0, RTX PRO 6000 ×2 · vLLM 0.12.0.', 'nonsense.'))).toBe(false)
    expect(await follows(NEW.replace('RNGD ×4 · furiosa-llm 2026.4.0, ', ''))).toBe(false)
    expect(await follows(NEW.replace('vLLM 0.12.0', 'vLLM 0.11.0'))).toBe(false)
  }, T)
  it('a power sentence that is not the families drawn fails (garbage; a family missing; another figure)', async () => {
    expect(await follows(NEW.replace('RNGD: 3 kW, RTX PRO 6000: 6.5 kW', 'garbage'))).toBe(false)
    expect(await follows(NEW.replace('RNGD: 3 kW, ', ''))).toBe(false)
    expect(await follows(NEW.replace('RNGD: 3 kW', 'RNGD: 4 kW'))).toBe(false)
  }, T)
})

// ---- the workers that outlived their run (tooling task 2b, the orchestrator's memory alert) ----------------------

describe('vitest-verdicts ended: vitest and its workers end with it', () => {
  it('SIGTERM to vitest-verdicts while a test runs: the worker running it is gone within 5 s', async () => {
    const dir = localDir()
    const pids = join(dir, 'pids.json')
    writeFileSync(join(dir, 'slow.test.mjs'), `import { it } from 'vitest'\nimport { writeFileSync } from 'node:fs'\nit('waits', async () => {\n  writeFileSync(${JSON.stringify(pids)}, JSON.stringify({ worker: process.pid, parent: process.ppid }))\n  await new Promise((done) => setTimeout(done, 60_000))\n}, 120_000)\n`)
    const child = spawn(process.execPath, [join(SCRIPTS, 'vitest-verdicts.mjs'), join(dir, 'slow.test.mjs')], { cwd: PORTAL, env: env({ CHECKS_VERDICT_IDS: '1' }), stdio: 'ignore' })
    const alive = (/** @type {number} */ pid) => {
      try {
        process.kill(pid, 0)
        return true
      } catch {
        return false
      }
    }
    /** @type {{ worker: number, parent: number } | null} */
    let seen = null
    for (let i = 0; i < 300 && !seen; i++) {
      await new Promise((done) => setTimeout(done, 100))
      try {
        seen = JSON.parse(readFileSync(pids, 'utf8'))
      } catch {
        seen = null
      }
    }
    expect(seen).not.toBeNull()
    child.kill('SIGTERM')
    const ids = /** @type {{ worker: number, parent: number }} */ (seen)
    let left = true
    for (let i = 0; i < 50 && left; i++) {
      await new Promise((done) => setTimeout(done, 100))
      left = alive(ids.worker)
    }
    // Whatever the result, nothing this test started is left running.
    for (const pid of [ids.worker, ids.parent]) if (alive(pid)) process.kill(pid, 'SIGKILL')
    expect(left).toBe(false)
  }, T)
})
