// What a build of the page is made from, file by file with each file's SHA-256 (tooling task 1b; the Codex review of
// tooling task 1, #5 and #9). The build writes the list into dist/ (vite.config.ts), `npm run site` copies it with
// the other built files, and the stale-site guard (gate-lib.mjs siteStaleness) compares it with the tree on disk: a
// source file deleted, added, or replaced with its old time kept shows as a difference, which times alone missed.
// `npm run gates` compares it again when its jobs end, so a tree changed during the run certifies nothing.
//
// The inputs: every file under src/ but test files, and the files beside it the bundle depends on.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/** The list's name in dist/ and in an assembled site. Not .json: site.mjs refuses data in dist/. */
export const BUILD_INPUTS_FILE = 'build-inputs.txt'

/** The files beside src/ the bundle is built from. */
export const BUILD_INPUT_FILES = ['index.html', 'vite.config.ts', 'package.json', 'package-lock.json', 'tsconfig.json']

/** A test file: never in the bundle. */
export const isTest = (/** @type {string} */ name) => /\.test\.[cm]?[jt]sx?$/.test(name)

const sha = (/** @type {Buffer} */ b) => createHash('sha256').update(b).digest('hex')

/**
 * The inputs of a build of this portal: one `<sha256>  <path>` line per file, sorted by path, paths with "/".
 * @param {string} portal
 * @returns {string}
 */
export function buildInputs(portal) {
  /** @type {string[]} */
  const files = []
  const walk = (/** @type {string} */ dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile() && !isTest(e.name)) files.push(p)
    }
  }
  if (existsSync(join(portal, 'src'))) walk(join(portal, 'src'))
  for (const f of BUILD_INPUT_FILES) if (existsSync(join(portal, f))) files.push(join(portal, f))
  const lines = files.map((f) => `${sha(readFileSync(f))}  ${relative(portal, f).split(sep).join('/')}`)
  return lines.sort((a, b) => (a.slice(66) < b.slice(66) ? -1 : a.slice(66) > b.slice(66) ? 1 : 0)).join('\n') + '\n'
}

/**
 * How two input lists differ: each path deleted, added or changed, in path order.
 * @param {string} built the list the build wrote @param {string} now the list of the tree on disk
 * @returns {string[]} e.g. "src/shell/focus.ts deleted"
 */
export function inputsChanged(built, now) {
  const read = (/** @type {string} */ t) => new Map(t.split('\n').filter(Boolean).map((l) => [l.slice(66), l.slice(0, 64)]))
  const a = read(built)
  const b = read(now)
  /** @type {string[]} */
  const out = []
  for (const p of [...new Set([...a.keys(), ...b.keys()])].sort()) {
    if (!b.has(p)) out.push(`${p} deleted`)
    else if (!a.has(p)) out.push(`${p} added`)
    else if (a.get(p) !== b.get(p)) out.push(`${p} changed`)
  }
  return out
}

/** The files beside src/ that `npm run typecheck` reads besides each tsconfig's own list (tooling task 2, #5, #15). */
export const TYPECHECK_FILES = ['package.json', 'package-lock.json', 'index.html', 'vite.config.ts']

/**
 * Everything `npm run typecheck` reads from the tree (tooling task 2; the Codex review of tooling task 1b, #5 and #15):
 * every tsconfig*.json beside package.json, every file under each one's "include" (test files too: tsc reads them,
 * the build does not), and TYPECHECK_FILES; one `<sha256>  <path>` line per file, sorted by path. `npm run gates`
 * takes it before the build and again when every job is done: a tree the serial typecheck would reject cannot pass.
 * node_modules is not read. Throws on a tsconfig this cannot follow (a glob, "files", "extends" or "references"), so a
 * new kind of input cannot slip out of the list unseen.
 * @param {string} portal
 * @returns {string}
 */
export function typecheckInputs(portal) {
  /** @type {Set<string>} */
  const files = new Set()
  const walk = (/** @type {string} */ dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile()) files.add(p)
    }
  }
  for (const name of readdirSync(portal)) {
    if (!/^tsconfig.*\.json$/.test(name)) continue
    files.add(join(portal, name))
    const config = JSON.parse(readFileSync(join(portal, name), 'utf8'))
    for (const k of ['files', 'extends', 'references']) if (config[k] !== undefined) throw new Error(`typecheckInputs: ${name} has "${k}", which this list does not follow; teach scripts/build-inputs.mjs to`)
    for (const inc of config.include ?? []) {
      if (/[*?{[]/.test(inc)) throw new Error(`typecheckInputs: ${name} includes "${inc}", a pattern this list does not follow; teach scripts/build-inputs.mjs to`)
      const p = join(portal, inc)
      if (!existsSync(p)) continue
      if (statSync(p).isDirectory()) walk(p)
      else files.add(p)
    }
  }
  for (const f of TYPECHECK_FILES) if (existsSync(join(portal, f))) files.add(join(portal, f))
  const lines = [...files].map((f) => `${sha(readFileSync(f))}  ${relative(portal, f).split(sep).join('/')}`)
  return lines.sort((a, b) => (a.slice(66) < b.slice(66) ? -1 : a.slice(66) > b.slice(66) ? 1 : 0)).join('\n') + '\n'
}
