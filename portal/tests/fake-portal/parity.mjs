// Stand-in for scripts/parity.mjs: writes the six latest records (each the saved one unless the scenario gives
// another), saving them as the saved ones under PARITY_RECORD_SAVE=1 as fact-record.mjs does, and ends PASS: or FAIL:.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { called, during, out, PORTAL, read, scenario } from './common.mjs'

const n = called('parity')
const all = scenario().parity ?? {}
const s = all.runs?.[n] ?? all
during(s.during)
const save = process.env.PARITY_RECORD_SAVE === '1'
let bad = 0
for (const name of ['run-details-facts', 'explorer-facts', 'summary-facts', 'data-facts', 'releases-facts.main', 'releases-facts.six']) {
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
if (s.fail) bad += s.fail
console.log(bad ? `FAIL: ${bad} unexpected differences or page errors` : 'PASS: no unexpected difference (stand-in)')
process.exit(bad ? 1 : 0)
