// Shared by the fake portal's stand-ins (scripts/fake-portal.mjs copies this folder into a temporary portal's
// scripts/). Each stand-in reads .local/scenario.json, logs the environment it was given, and writes where the real
// script writes: under PORTAL_RUN_OUT when it is set, else beside the saved files in .local/.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const scenario = () => JSON.parse(readFileSync(join(PORTAL, '.local', 'scenario.json'), 'utf8'))
export const out = (/** @type {string} */ sub) => (process.env.PORTAL_RUN_OUT ? join(process.env.PORTAL_RUN_OUT, sub) : join(PORTAL, '.local', sub))

/** This stand-in's call number (0 for the first), and its environment logged for the test to read. */
export function called(name) {
  const dir = join(PORTAL, '.local', 'stub-calls')
  mkdirSync(dir, { recursive: true })
  const keys = ['PORTAL_PORT_OFFSET', 'PARITY_RECORD_SAVE', 'CHECKS_VERDICTS_SAVE', 'PORTAL_RUN_OUT']
  const text = JSON.stringify({ argv: process.argv.slice(2), env: Object.fromEntries(keys.map((k) => [k, process.env[k] ?? null])) })
  // Each call takes the first free number, created exclusively: the parity lanes start at once (tooling task 2).
  for (let n = readdirSync(dir).filter((f) => f.startsWith(`${name}.`)).length; ; n++) {
    try {
      writeFileSync(join(dir, `${name}.${n}.json`), text, { flag: 'wx' })
      return n
    } catch (e) {
      if (/** @type {any} */ (e).code !== 'EEXIST') throw e
    }
  }
}

/** What a scenario asks a stand-in to do while it runs: write, append, copy or remove files (relative to the portal). */
export function during(actions = []) {
  for (const a of actions) {
    const file = join(PORTAL, a.file)
    if (a.remove) {
      rmSync(file, { force: true })
      continue
    }
    mkdirSync(dirname(file), { recursive: true })
    if (a.append !== undefined) appendFileSync(file, a.append)
    if (a.write !== undefined) writeFileSync(file, a.write)
    if (a.copyFrom !== undefined) writeFileSync(file, readFileSync(join(PORTAL, a.copyFrom)))
  }
}

export const read = (/** @type {string} */ f) => (existsSync(f) ? readFileSync(f, 'utf8') : null)
