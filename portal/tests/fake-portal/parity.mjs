// Stand-in for scripts/parity.mjs: writes the latest records of the suites it runs (each the saved one unless the
// scenario gives another), saving them as the saved ones under PARITY_RECORD_SAVE=1 as fact-record.mjs does, prints a
// suite line for each suite run as the real one does (parity-suites.mjs), and ends PASS: or FAIL:. `--only a,b` runs
// those suites (a lane of scripts/parity-lanes.mjs); a scenario's `drop` leaves a suite out though asked for it.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { called, during, out, PORTAL, read, scenario } from './common.mjs'

const n = called('parity')
const all = scenario().parity ?? {}
const s = all.runs?.[n] ?? all
during(s.during)
// Tooling task 2b: the job ended by SIGKILL before its verdict (Codex #28 of tooling 2).
if (s.kill) process.kill(process.pid, 'SIGKILL')
const argv = process.argv.slice(2)
const at = argv.indexOf('--only')
const SUITES = ['run-details', 'explorer', 'summary', 'data', 'releases']
const asked = at >= 0 ? (argv[at + 1] ?? '').split(',') : SUITES
const ran = asked.filter((x) => !(s.drop ?? []).includes(x))
const RECORDS = { 'run-details': ['run-details-facts'], explorer: ['explorer-facts'], summary: ['summary-facts'], data: ['data-facts'], releases: ['releases-facts.main', 'releases-facts.six'] }
const save = process.env.PARITY_RECORD_SAVE === '1'
let bad = 0
for (const suite of SUITES) {
  if (!ran.includes(suite)) continue
  for (const name of RECORDS[suite]) {
    if ((s.skip ?? []).includes(name)) continue
    const base = join(PORTAL, '.local', 'parity', `${name}.txt`)
    const text = s.records?.[name] ?? read(base) ?? ''
    mkdirSync(out('parity'), { recursive: true })
    writeFileSync(join(out('parity'), `${name}.latest.txt`), text)
    if (save) writeFileSync(base, text)
    else if (text !== read(base)) {
      bad++
      console.log(`DIFFERENT  ${name} equals the saved record`)
    }
  }
  console.log(`@@parity-suite ${JSON.stringify({ suite, text: `${suite} (stand-in)` })}`)
}
if (s.fail) bad += s.fail
// A lane as long as a real one (the Releases suite prints over 64 KiB): the wrapper must still print all of it.
if (s.noise) console.log('same  a fact\n'.repeat(Math.ceil(s.noise / 13)))
console.log(bad ? `FAIL: ${bad} unexpected differences or page errors` : 'PASS: no unexpected difference (stand-in)')
process.exitCode = bad ? 1 : 0
