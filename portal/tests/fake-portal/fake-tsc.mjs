// Stand-in for the portal's tsc, as `tsc -p <config> --listFilesOnly` (tooling task 2b, Codex #25 of tooling 2): every
// file under the config's "include", then the scenario's `tscReads` (paths from the portal: what the real tsc would
// add by following imports out of "include"), each an absolute path, as the real one prints them.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { PORTAL, scenario } from './common.mjs'

const argv = process.argv.slice(2)
const config = argv[argv.indexOf('-p') + 1]
if (!argv.includes('--listFilesOnly') || !config) {
  console.error('fake tsc: only -p <config> --listFilesOnly')
  process.exit(2)
}
const { include = [] } = JSON.parse(readFileSync(join(PORTAL, config), 'utf8'))
/** @type {string[]} */
const out = []
const walk = (/** @type {string} */ d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.isFile() && /\.[cm]?[jt]sx?$/.test(e.name)) out.push(p)
  }
}
for (const inc of include) {
  const p = join(PORTAL, inc)
  if (existsSync(p)) statSync(p).isDirectory() ? walk(p) : out.push(p)
}
for (const f of scenario().tscReads?.[config] ?? []) out.push(resolve(PORTAL, f))
console.log(out.join('\n'))
