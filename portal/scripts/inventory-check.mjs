// The feature inventory against the verdicts (Releases task 10; decisions.md, 21 Dec): one row per old-site control,
// state, link parameter and export, each with its home in the portal (a page and a verdict: a browser check or a unit
// test) or the decision that dropped or changed it. This script lists:
//   - every row whose browser-check verdict is missing from the saved verdict list (.local/checks/verdicts.txt), is
//     not PASS there, or names more than one verdict;
//   - every row whose unit test did not run and pass (the named test files are run here, once, through
//     scripts/vitest-verdicts.mjs, so the unit verdicts are read live, not from a list saved earlier);
//   - every row with neither a verdict nor a decision.
// A row whose decision names a planned slice ("pending slice …") has no home yet and is counted on its own line; it is
// not listed as missing, since its decision is recorded (STATE.md), but it is not a home either.
// Tooling 3 (the Codex review of slice 6, #9 and #10): the inventory itself is checked before its verdicts, so that
// a row removed, duplicated or no longer read cannot drop a feature from the check unseen:
//   - fewer rows than MIN_ROWS (the inventory's count on 21 Dec, 249; raise it as rows are added) fails;
//   - an id on two rows fails;
//   - a table line that is neither a header, a rule nor a row with a readable id (`| AB-12 |`), or a row without its
//     seven cells, fails;
//   - unit verdicts are keyed by file and test name (vitest-verdicts' identity lines), so a test of the same name in
//     another named file cannot stand in for the row's;
//   - the unit run failing (vitest-verdicts exiting non-zero: vitest's own exit, a file that did not load, a time-out,
//     an error outside a test) fails the run, whichever rows it touches.
// Exit 0 when nothing is listed, 1 otherwise (2 when the inventory or the verdict list cannot be read).
//
//   node scripts/inventory-check.mjs [--inventory <file>] [--no-units]
//
// The inventory is a Markdown file of tables whose rows read `| id | kind | old feature | home | verdict | decision |
// note |`. A verdict reads `checks: <script> :: <name>` or `unit: <file> :: <describe > … > test>`; a name ending in
// "…" is a prefix that must match exactly one verdict. Several verdicts in one cell are separated by "<br>".
// The default inventory is the orchestration folder's plans/feature-inventory.md, found from the home folder.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { PORTAL } from './harness.mjs'
import { exitWhenFlushed } from './gate-lib.mjs'

/** The inventory's row count on 21 Dec 2026 (tooling 3): fewer rows is a row lost. Raise it when rows are added. */
const MIN_ROWS = 249

const args = process.argv.slice(2)
const at = args.indexOf('--inventory')
const INVENTORY = at >= 0 ? (args[at + 1] ?? '') : join(homedir(), 'Documents', 'Dev', 'benchmark-portal-orchestration', 'plans', 'feature-inventory.md')
const UNITS = !args.includes('--no-units')
const VERDICTS = join(PORTAL, '.local', 'checks', 'verdicts.txt')

for (const f of [INVENTORY, VERDICTS]) {
  if (!existsSync(f)) {
    console.error(`cannot read ${f}`)
    process.exit(2)
  }
}

/** @typedef {{ id: string, home: string, verdicts: { kind: 'checks' | 'unit', where: string, name: string, text: string }[], decision: string, bad: string[] }} Row */
const cell = (/** @type {string} */ s) => s.replace(/\\\|/g, '|').trim()
/** @type {Row[]} */
const rows = []
/** What is wrong with the inventory itself (tooling 3, #9). @type {string[]} */
const broken = []
const lines = readFileSync(INVENTORY, 'utf8').split('\n')
lines.forEach((line, i) => {
  const m = /^\|\s*([A-Z]{2}-\d+)\s*\|(.*)\|\s*$/.exec(line)
  if (!m) {
    // A table line that is not a header or a rule is a row whose id cannot be read: it would leave the check unseen.
    if (/^\s*\|/.test(line) && !/^\s*\|\s*id\s*\|/.test(line) && !/^\s*\|[\s|:-]*$/.test(line)) broken.push(`line ${i + 1}: a table row whose id cannot be read: ${line.slice(0, 120)}`)
    return
  }
  // Split on unescaped pipes only (a pick value reads `model\|n`).
  const cols = (m[2] ?? '').split(/(?<!\\)\|/).map(cell)
  if (cols.length !== 6) broken.push(`line ${i + 1}: ${m[1]} has ${cols.length + 1} cells, not 7 (id, kind, old feature, home, verdict, decision, note)`)
  const [, , home = '', verdict = '', decision = ''] = cols
  /** @type {Row['verdicts']} */
  const verdicts = []
  const bad = []
  for (const text of verdict.split(/<br\s*\/?>/).map((x) => x.trim()).filter(Boolean)) {
    const v = /^(checks|unit):\s*(\S+)\s*::\s*(.+)$/.exec(text)
    if (!v) bad.push(`a verdict that reads neither "checks: <script> :: <name>" nor "unit: <file> :: <name>": ${text}`)
    else verdicts.push({ kind: /** @type {'checks' | 'unit'} */ (v[1]), where: v[2] ?? '', name: (v[3] ?? '').trim(), text })
  }
  rows.push({ id: m[1] ?? '', home: home === '—' ? '' : home, verdicts, decision, bad })
})
if (rows.length < MIN_ROWS) broken.push(`${rows.length} rows, fewer than the ${MIN_ROWS} the inventory had on 21 Dec: a row removed or no longer read`)
{
  /** @type {Map<string, number>} */
  const seen = new Map()
  for (const r of rows) seen.set(r.id, (seen.get(r.id) ?? 0) + 1)
  for (const [id, n] of seen) if (n > 1) broken.push(`${id} is the id of ${n} rows`)
}

// One name against a list: whole, or by its prefix when it ends in "…"; exactly one must match.
const matches = (/** @type {string} */ name, /** @type {string[]} */ list) => {
  const prefix = name.endsWith('…') ? name.slice(0, -1).trimEnd() : null
  return list.filter((x) => (prefix === null ? x === name : x.startsWith(prefix)))
}

/** @type {Map<string, { status: string, name: string }[]>} */
const saved = new Map()
for (const line of readFileSync(VERDICTS, 'utf8').split('\n')) {
  const [script, status, ...name] = line.split('\t')
  if (!script || !status) continue
  const list = saved.get(script) ?? []
  list.push({ status, name: name.join('\t') })
  saved.set(script, list)
}

// The unit tests named, run once, under CHECKS_VERDICT_IDS=1: each test's identity line gives its status, its full name
// and its file (tooling 3, #10), and a runner failure its diagnostic line. vitest's full name joins the describe blocks
// and the test with spaces; the inventory writes " > " between them.
/** @type {Map<string, Map<string, string>>} file → full name → PASS or FAIL (FAIL when any test of that name failed) */
const unit = new Map()
/** The unit run's own failures (tooling 3, #10): its exit, its signal, its diagnostics. @type {string[]} */
const runner = []
let unitRun = 'not run (--no-units)'
const files = [...new Set(rows.flatMap((r) => r.verdicts.filter((v) => v.kind === 'unit').map((v) => v.where)))]
if (UNITS && files.length) {
  const t0 = Date.now()
  const r = spawnSync(process.execPath, [join(PORTAL, 'scripts', 'vitest-verdicts.mjs'), ...files], { cwd: PORTAL, encoding: 'utf8', maxBuffer: 1 << 28, env: { ...process.env, CHECKS_VERDICT_IDS: '1' } })
  let tests = 0
  let failed = 0
  for (const line of (r.stdout ?? '').split('\n')) {
    const v = /^@@verdict (\{.*\})$/.exec(line)
    const d = /^@@diagnostic (\{.*\})$/.exec(line)
    if (d) runner.push(`a runner failure: ${String(JSON.parse(d[1] ?? '{}').name)}`)
    if (!v) continue
    const { status, name, file } = JSON.parse(v[1] ?? '{}')
    if (typeof file !== 'string') {
      runner.push(`a unit verdict without its file: ${name}`)
      continue
    }
    tests++
    if (status === 'FAIL') failed++
    const inFile = unit.get(file) ?? new Map()
    if (inFile.get(name) !== 'FAIL') inFile.set(String(name), String(status))
    unit.set(file, inFile)
  }
  if (r.error) runner.push(`the unit run could not start: ${r.error.message}`)
  else if (r.signal) runner.push(`the unit run was ended by ${r.signal}`)
  else if (r.status !== 0) runner.push(`the unit run exited ${r.status} (vitest-verdicts: a failed test, vitest's own exit, or a runner failure)`)
  unitRun = `${files.length} files, ${tests} tests (${failed} failed), ${Math.round((Date.now() - t0) / 1000)} s (exit ${r.status})`
}

/** @type {string[]} */
const missing = []
/** @type {string[]} */
const homeless = []
const pending = []
let held = 0
for (const r of rows) {
  for (const b of r.bad) missing.push(`${r.id}: ${b}`)
  for (const v of r.verdicts) {
    if (v.kind === 'checks') {
      const list = saved.get(v.where)
      if (!list) {
        missing.push(`${r.id}: no verdict of ${v.where} in the saved list: ${v.name}`)
        continue
      }
      const hit = matches(v.name, list.map((x) => x.name))
      if (hit.length !== 1) missing.push(`${r.id}: ${hit.length ? `${hit.length} verdicts of ${v.where} match` : `not in the saved list (${v.where})`}: ${v.name}`)
      else if (list.find((x) => x.name === hit[0])?.status !== 'PASS') missing.push(`${r.id}: not PASS in the saved list (${v.where}): ${v.name}`)
    } else if (UNITS) {
      // Only the named file's tests (tooling 3, #10): another file's test of the same name is not this row's.
      const inFile = unit.get(v.where) ?? new Map()
      const name = v.name.split(' > ').join(' ')
      const hit = matches(name, [...inFile.keys()])
      if (hit.length !== 1) missing.push(`${r.id}: ${hit.length ? `${hit.length} unit tests in ${v.where} match` : `no unit test ran by that name in ${v.where}`}: ${v.name}`)
      else if (inFile.get(/** @type {string} */ (hit[0])) !== 'PASS') missing.push(`${r.id}: the unit test failed (${v.where}): ${v.name}`)
    }
  }
  const decided = r.decision.length > 0
  if (r.verdicts.length) held++
  else if (/^pending slice/i.test(r.decision)) pending.push(r.id)
  else if (!decided) homeless.push(`${r.id}: neither a verdict nor a decision`)
}

console.log(`the inventory: ${rows.length} rows (${INVENTORY.replace(homedir(), '~')})`)
console.log(`  ${held} with a verdict; ${rows.length - held - pending.length - homeless.length} with a decision only; ${pending.length} not rebuilt yet, their slice planned (${pending.join(', ') || 'none'})`)
console.log(`  unit tests: ${unitRun}`)
for (const b of broken) console.log(`BROKEN   ${b}`)
for (const u of runner) console.log(`RUNNER   ${u}`)
for (const m of missing) console.log(`MISSING  ${m}`)
for (const h of homeless) console.log(`NO HOME  ${h}`)
const bad = broken.length + runner.length + missing.length + homeless.length
console.log(
  bad
    ? `\ninventory-check FAIL: ${broken.length} faults in the inventory itself, ${runner.length} unit-run failures, ${missing.length} verdicts missing or failing, ${homeless.length} rows with neither a verdict nor a decision`
    : `\ninventory-check PASS: ${rows.length} rows (at least ${MIN_ROWS}, no id twice), every verdict holds, every row has a home or a decision`,
)
await exitWhenFlushed(bad ? 1 : 0)
