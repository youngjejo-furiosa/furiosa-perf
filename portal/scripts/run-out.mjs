// Where a run writes what it produced: the latest fact records, the verdict list, the conditions line, the exports
// (tooling task 1b; the Codex review of tooling task 1, #6). By default beside the saved files in .local/, as before.
// Under PORTAL_RUN_OUT=<folder> in that folder instead, at the same path below .local/: `npm run gates` gives each job
// a folder of its own, so a record another run left, or writes meanwhile, can never pass for this run's.
import { basename, isAbsolute, join, relative, resolve } from 'node:path'

/**
 * Where a file a run produces goes: `file` (a path under the portal's .local/), or the same path under PORTAL_RUN_OUT.
 * @param {string} portal @param {string} file @param {Record<string, string | undefined>} [env]
 */
export function runOut(portal, file, env = process.env) {
  const out = env['PORTAL_RUN_OUT']
  if (!out) return file
  const rel = relative(join(portal, '.local'), file)
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`runOut: ${file} is not under .local/`)
  return join(resolve(out), rel)
}

/**
 * Where `export-baseline.mjs --compare <dir>` saves the files it compares: <dir>.latest/, or under PORTAL_RUN_OUT's
 * exports/ folder by the same name.
 * @param {string} dir the baseline folder @param {Record<string, string | undefined>} [env]
 */
export function exportsLatest(dir, env = process.env) {
  const out = env['PORTAL_RUN_OUT']
  return out ? join(resolve(out), 'exports', `${basename(resolve(dir))}.latest`) : `${resolve(dir)}.latest`
}
