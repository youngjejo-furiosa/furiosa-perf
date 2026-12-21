// Unit tests as a planted run's check (tooling task 2; tooling 1b kept this as .local/tooling-1b/vt.mjs): runs vitest on
// the files given and prints each test that ran as a verdict, "PASS  <test>" or "FAIL  <test>: <message>", each with
// its identity under CHECKS_VERDICT_IDS=1 (as `npm run plant` runs its check), so a failed test is a failed assertion
// (gate-lib.mjs verdictOf) and a unit-test plant is judged on the test it names: one verdict per test, named by its
// full name (describe blocks and the test's own name, as vitest gives it).
//   npm run plant -- --name <n> --file src/… --find … --put … --target '<test>' --bundle … -- node scripts/vitest-verdicts.mjs src/x.test.ts -t '<test>'
//
// Tooling task 2b (the Codex review of tooling task 2, #20 and #23):
//   - a skipped test (not selected by -t, or marked skip or todo) is no verdict: it is counted, never a FAIL;
//   - nothing ran (an empty or all-skipped selection), a file that fails to load, no report, vitest ended by a signal,
//     or vitest's own exit code disagreeing with the tests' (red with no failed test: an unhandled error; green with
//     one) is a diagnostic: nothing the plant could be judged on;
//   - the process ends once its output has left it (gate-lib.mjs exitWhenFlushed): one line per test can be more than
//     a pipe holds.
// Tooling 3 (the Codex review of slice 6, #10 and #11):
//   - each test's identity line also names its file, relative to where vitest runs (`{"status","name","file"}`), so a
//     reader can tell two files' tests of the same name apart (inventory-check.mjs keys unit verdicts by file and name);
//   - a test vitest failed for its time-out is a diagnostic, not a FAIL verdict: it never reached its assertion, so a
//     plant cannot be credited to it.
// Exit 1 when any test failed or anything above is a diagnostic; 0 otherwise.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { diagnosticLine, exitWhenFlushed, verdictIdLine } from './gate-lib.mjs'

const ids = process.env['CHECKS_VERDICT_IDS'] === '1'
const dir = mkdtempSync(join(tmpdir(), 'vitest-verdicts-'))
const out = join(dir, 'report.json')
const PORTAL = join(dirname(fileURLToPath(import.meta.url)), '..')
// vitest in a process group of its own, with its workers capped (tooling task 2b: about 17 vitest workers of 1.5 to 2.4
// GB each once outlived the run that started them). When this script is ended (a plant's Ctrl-C, a test's timeout, a
// parent that closes), the whole group is ended with it, workers included; the cap is also in vite.config.ts.
const BIN = [join(PORTAL, 'node_modules', '.bin', 'vitest'), join(process.cwd(), 'node_modules', '.bin', 'vitest')].find((b) => existsSync(b)) ?? 'vitest'
const child = spawn(BIN, ['run', ...process.argv.slice(2), '--pool=forks', '--maxWorkers=4', '--reporter=json', `--outputFile=${out}`], {
  cwd: process.cwd(),
  detached: true,
  stdio: ['ignore', 'pipe', 'pipe'],
})
const endGroup = (/** @type {NodeJS.Signals} */ signal) => {
  try {
    if (child.pid) process.kill(-child.pid, signal)
  } catch {
    // The group has ended already.
  }
}
for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM', 'SIGHUP'])) {
  process.on(signal, () => {
    endGroup('SIGKILL')
    process.exit(130)
  })
}
process.on('exit', () => endGroup('SIGKILL'))
/** The last 64 KB of what vitest printed, for a diagnostic's tail. */
const keep = { stdout: '', stderr: '' }
child.stdout.on('data', (c) => (keep.stdout = (keep.stdout + c).slice(-65536)))
child.stderr.on('data', (c) => (keep.stderr = (keep.stderr + c).slice(-65536)))
/** @type {{ status: number | null, signal: NodeJS.Signals | null, error?: Error, stdout: string, stderr: string }} */
const r = await new Promise((done) => {
  child.on('error', (error) => done({ status: null, signal: null, error, ...keep }))
  child.on('close', (status, signal) => {
    // Any worker left in the group once vitest itself has ended is ended too.
    endGroup('SIGKILL')
    done({ status, signal, ...keep })
  })
})
let failed = 0
let passed = 0
let skipped = 0
let diagnostics = 0
let timedOut = 0
/** @param {'PASS' | 'FAIL'} status @param {string} name @param {string} file @param {string} [why] */
const verdict = (status, name, file, why) => {
  if (status === 'FAIL') failed++
  else passed++
  console.log(`${status}  ${name}${why ? `: ${why}` : ''}`)
  if (ids) console.log(verdictIdLine(status, name, file))
}
// vitest's message for a test ended by its time-out ("TestTimeoutError: Test timed out in 5000ms.").
const TIMED_OUT = /^(\w*Error: )?Test timed out in \d+ ?ms/
/** @param {string} name @param {string} why */
const diagnostic = (name, why) => {
  diagnostics++
  console.log(`FAIL  ${name}: ${why}`)
  if (ids) console.log(diagnosticLine(name))
}
const tail = () => `${(r.stderr || r.stdout || '').trim().split('\n').slice(-3).join(' | ').slice(-400)}`
/** @type {any} */
let report = null
try {
  report = JSON.parse(readFileSync(out, 'utf8'))
} catch {
  diagnostic('vitest gave a report', `exit ${r.status}${r.signal ? ` (${r.signal})` : ''}${r.error ? `, ${r.error.message}` : ''}: ${tail()}`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
if (report) {
  for (const f of report.testResults ?? []) {
    if (f.status === 'failed' && !f.assertionResults?.length) diagnostic(`${f.name} loads`, String(f.message).split('\n')[0] ?? '')
    const file = relative(process.cwd(), String(f.name))
    for (const t of f.assertionResults ?? []) {
      const first = String(t.failureMessages?.[0] ?? t.status).split('\n')[0] ?? ''
      if (t.status === 'passed') verdict('PASS', t.fullName, file)
      else if (t.status === 'failed' && TIMED_OUT.test(first)) {
        timedOut++
        diagnostic(`${t.fullName} ran to its end`, first.slice(0, 200))
      } else if (t.status === 'failed') verdict('FAIL', t.fullName, file, first.slice(0, 200))
      // skipped, pending, todo, disabled: the test did not run, so it says nothing either way.
      else skipped++
    }
  }
}
if (r.signal) diagnostic('vitest ran to its end', `ended by ${r.signal}`)
else if (report && r.status !== 0 && !failed && !timedOut) diagnostic("vitest's exit agrees with its tests", `exit ${r.status} with no failed test: ${tail()}`)
else if (report && r.status === 0 && failed) diagnostic("vitest's exit agrees with its tests", `exit 0 with ${failed} failed`)
if (report && !passed && !failed && !timedOut) diagnostic('at least one test ran', skipped ? `none ran; ${skipped} skipped (the selection matched no test)` : 'none ran')
const skips = skipped ? `, ${skipped} skipped (not run, no verdict)` : ''
console.log(failed || diagnostics ? `\n${failed} FAILED of ${passed + failed}${skips}${diagnostics ? `; ${diagnostics} runner failures` : ''}` : `\nALL PASS: ${passed} tests${skips}`)
await exitWhenFlushed(failed || diagnostics ? 1 : 0)
