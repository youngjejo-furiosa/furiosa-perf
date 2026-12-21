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
for (const line of readFileSync(INVENTORY, 'utf8').split('\n')) {
  const m = /^\|\s*([A-Z]{2}-\d+)\s*\|(.*)\|\s*$/.exec(line)
  if (!m) continue
  // Split on unescaped pipes only (a pick value reads `model\|n`).
  const cols = (m[2] ?? '').split(/(?<!\\)\|/).map(cell)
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

// The unit tests named, run once. vitest's full name joins the describe blocks and the test with spaces; the
// inventory writes " > " between them. vitest-verdicts prints "PASS  <name>" and "FAIL  <name>: <why>"; a name can
// itself hold ": ", so a PASS line is the name whole, and a FAIL line is kept whole and matched by its start.
/** @type {Map<string, string>} name → PASS */
const unit = new Map()
/** @type {string[]} "<name>: <why>" */
const unitFailed = []
let unitRun = 'not run (--no-units)'
const files = [...new Set(rows.flatMap((r) => r.verdicts.filter((v) => v.kind === 'unit').map((v) => v.where)))]
if (UNITS && files.length) {
  const t0 = Date.now()
  const r = spawnSync(process.execPath, [join(PORTAL, 'scripts', 'vitest-verdicts.mjs'), ...files], { cwd: PORTAL, encoding: 'utf8', maxBuffer: 1 << 28 })
  for (const m of (r.stdout ?? '').matchAll(/^(PASS|FAIL) {2}(.+)$/gm)) {
    if (m[1] === 'PASS') unit.set(m[2] ?? '', 'PASS')
    else unitFailed.push(m[2] ?? '')
  }
  unitRun = `${files.length} files, ${unit.size + unitFailed.length} tests (${unitFailed.length} failed), ${Math.round((Date.now() - t0) / 1000)} s (exit ${r.status})`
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
      const name = v.name.split(' > ').join(' ')
      const hit = matches(name, [...unit.keys()])
      const start = name.endsWith('…') ? name.slice(0, -1).trimEnd() : `${name}: `
      if (unitFailed.some((f) => f.startsWith(start))) missing.push(`${r.id}: the unit test failed (${v.where}): ${v.name}`)
      else if (hit.length !== 1) missing.push(`${r.id}: ${hit.length ? `${hit.length} unit tests match` : `no unit test ran by that name (${v.where})`}: ${v.name}`)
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
for (const m of missing) console.log(`MISSING  ${m}`)
for (const h of homeless) console.log(`NO HOME  ${h}`)
const bad = missing.length + homeless.length
console.log(bad ? `\ninventory-check FAIL: ${missing.length} verdicts missing or failing, ${homeless.length} rows with neither a verdict nor a decision` : '\ninventory-check PASS: every verdict holds, every row has a home or a decision')
await exitWhenFlushed(bad ? 1 : 0)
