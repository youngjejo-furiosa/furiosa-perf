// Stand-in for `npm run typecheck`: fails when a file of src/ or scripts/ holds the token "@@NO" + "COMPILE@@", or
// .local/break-typecheck exists.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { during, PORTAL, scenario } from './common.mjs'
const TOKEN = '@@NO' + 'COMPILE@@'
const broken = (/** @type {string} */ d) => existsSync(d) && readdirSync(d, { recursive: true, withFileTypes: true }).some((e) => e.isFile() && readFileSync(join(e.parentPath, e.name), 'utf8').includes(TOKEN))
if (existsSync(join(PORTAL, '.local', 'break-typecheck')) || broken(join(PORTAL, 'src')) || broken(join(PORTAL, 'scripts'))) {
  console.error('typecheck: does not compile')
  process.exit(1)
}
// What a scenario does once the typecheck has read the tree, before the build reads it (tooling task 2, Codex #15).
during(scenario().typecheck?.after)
