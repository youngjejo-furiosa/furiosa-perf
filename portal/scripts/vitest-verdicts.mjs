// Unit tests as a planted run's check (tooling task 2; tooling 1b kept this as .local/tooling-1b/vt.mjs): runs vitest on
// the files given and prints each test as a verdict, "PASS  <test>" or "FAIL  <test>: <message>", each with its identity
// under CHECKS_VERDICT_IDS=1 (as `npm run plant` runs its check), so a failed test is a failed assertion (gate-lib.mjs
// verdictOf). A file that fails to load, or vitest giving no report, is a diagnostic: nothing was asserted.
//   npm run plant -- --name <n> --file scripts/… --find … --put … -- node scripts/vitest-verdicts.mjs scripts/x.test.mjs
// Exit 1 when any test failed or nothing could be run.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnosticLine, verdictIdLine } from './gate-lib.mjs'

const ids = process.env['CHECKS_VERDICT_IDS'] === '1'
const dir = mkdtempSync(join(tmpdir(), 'vitest-verdicts-'))
const out = join(dir, 'report.json')
const r = spawnSync('npx', ['vitest', 'run', ...process.argv.slice(2), '--reporter=json', `--outputFile=${out}`], { encoding: 'utf8' })
let failed = 0
let ran = 0
/** @param {'PASS' | 'FAIL'} status @param {string} name @param {string} [why] */
const verdict = (status, name, why) => {
  ran++
  if (status === 'FAIL') failed++
  console.log(`${status}  ${name}${why ? `: ${why}` : ''}`)
  if (ids) console.log(verdictIdLine(status, name))
}
/** @param {string} name @param {string} why */
const diagnostic = (name, why) => {
  failed++
  console.log(`FAIL  ${name}: ${why}`)
  if (ids) console.log(diagnosticLine(name))
}
try {
  const report = JSON.parse(readFileSync(out, 'utf8'))
  for (const f of report.testResults) {
    if (f.status === 'failed' && !f.assertionResults.length) diagnostic(`${f.name} loads`, String(f.message).split('\n')[0] ?? '')
    for (const t of f.assertionResults) {
      if (t.status === 'passed') verdict('PASS', t.fullName)
      else verdict('FAIL', t.fullName, String(t.failureMessages?.[0] ?? t.status).split('\n')[0]?.slice(0, 200))
    }
  }
} catch {
  diagnostic('vitest gave a report', `exit ${r.status}: ${(r.stderr || r.stdout || '').slice(-400)}`)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
if (!ran && !failed) diagnostic('at least one test ran', 'none ran')
console.log(failed ? `\n${failed} FAILED` : `\nALL PASS: ${ran} tests`)
process.exit(failed ? 1 : 0)
