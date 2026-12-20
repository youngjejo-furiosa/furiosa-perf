// Stand-in for scripts/browser-checks.mjs: prints the scenario's lines and writes its verdict list where the real one
// does (a full run always; a run of one name only under PORTAL_RUN_OUT), saving it under CHECKS_VERDICTS_SAVE=1 on a
// serial full run.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { called, during, out, PORTAL, read, scenario } from './common.mjs'

const n = called('checks')
const argv = process.argv.slice(2)
const lanes = argv[0] === '--lanes'
const only = lanes ? undefined : argv[0]
const all = scenario().checks ?? {}
const s = all.runs?.[n] ?? all
during(s.during)
// Tooling task 2b: the job ended by SIGKILL before its verdict (Codex #28 of tooling 2).
if (s.kill) process.kill(process.pid, 'SIGKILL')
const saved = read(join(PORTAL, '.local', 'checks', 'verdicts.txt')) ?? ''
const list = s.list !== undefined ? s.list.join('\n') + '\n' : saved
for (const line of s.lines ?? ['PASS  1b stand-in: ok']) console.log(line)
if (!s.skipWrite && (only === undefined || process.env.PORTAL_RUN_OUT)) {
  mkdirSync(out('checks'), { recursive: true })
  writeFileSync(join(out('checks'), 'verdicts.latest.txt'), list)
}
if (only === undefined && !lanes && process.env.CHECKS_VERDICTS_SAVE === '1') writeFileSync(join(PORTAL, '.local', 'checks', 'verdicts.txt'), list)
console.log(s.last ?? 'ALL PASS')
process.exit(s.exit ?? 0)
