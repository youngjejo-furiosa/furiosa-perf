// A portal in a temporary folder for testing the gate machinery's wrappers (gates.mjs, plant.mjs) end to end in
// seconds (tooling task 1b). Every real script is copied in, then the slow ones are replaced by the stand-ins in
// tests/fake-portal/ (parity, browser-checks, the export comparison, the conditions line, the build and the site),
// which do what a scenario (.local/scenario.json) asks and write where the real ones write. The wrapper under test is
// the real file, run as `node scripts/<wrapper>.mjs` from the fake portal.
import { spawnSync } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const STANDINS = join(PORTAL, 'tests', 'fake-portal')

/** The six saved records' file names (gate-lib.mjs parityRecords), without ".txt". */
export const RECORDS = ['run-details-facts', 'explorer-facts', 'summary-facts', 'data-facts', 'releases-facts.main', 'releases-facts.six']

/** The fake portal's saved verdict list. */
export const SAVED_VERDICTS = [
  'browser-checks\tPASS\t1b one',
  'browser-checks\tPASS\texplorer-views (scripts/explorer-views.mjs)',
  'explorer-views\tPASS\tviews a',
  'explorer-views\tPASS\tviews b',
]

/** The fake portal's export baseline: four files. */
export const EXPORT_FILES = ['01-a.svg', '01-a.png', '01-a.csv', '02-b.svg']

/**
 * A fresh fake portal with a scenario for its stand-ins.
 * @param {Record<string, unknown>} [scenario]
 * @returns {string} its folder
 */
export function fakePortal(scenario = {}) {
  const root = mkdtempSync(join(tmpdir(), 'fake-portal-'))
  mkdirSync(join(root, 'scripts'))
  // FAKE_PORTAL_SCRIPTS: another folder of the real scripts to test, e.g. a commit's (tooling task 1b ran these tests
  // on 8f9ecc1's scripts to show each finding red before its fix).
  const from = process.env['FAKE_PORTAL_SCRIPTS'] ? resolve(process.env['FAKE_PORTAL_SCRIPTS']) : join(PORTAL, 'scripts')
  for (const f of readdirSync(from)) if (f.endsWith('.mjs') && !f.endsWith('.test.mjs')) cpSync(join(from, f), join(root, 'scripts', f))
  for (const f of readdirSync(STANDINS)) cpSync(join(STANDINS, f), join(root, 'scripts', f))
  const scripts = {
    typecheck: 'node scripts/fake-typecheck.mjs',
    build: 'node scripts/fake-typecheck.mjs && node scripts/fake-build.mjs',
    site: 'node scripts/fake-site.mjs .local/site-new',
    'site:six': 'node scripts/fake-site.mjs .local/site-six-new',
  }
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'fake-portal', private: true, type: 'module', scripts }, null, 1))
  const put = (/** @type {string} */ file, /** @type {string} */ text) => {
    mkdirSync(dirname(join(root, file)), { recursive: true })
    writeFileSync(join(root, file), text)
  }
  put('src/app.tsx', 'export const app = "the page"\n')
  put('src/shell/focus.ts', 'export const focus = 1\n')
  put('src/app.test.tsx', 'test\n')
  put('index.html', '<html></html>\n')
  put('vite.config.ts', 'export default {}\n')
  put('package-lock.json', '{}\n')
  put('tsconfig.json', JSON.stringify({ include: ['src'] }) + '\n')
  put('tsconfig.node.json', JSON.stringify({ include: ['vite.config.ts', 'scripts'] }) + '\n')
  put('tests/links/run-details.txt', 'link\n')
  put('.local/site-old/data/index.json', '{}')
  put('.local/site-six-old/data/index.json', '{}')
  for (const r of RECORDS) put(`.local/parity/${r}.txt`, `${r}: the saved facts\n`)
  put('.local/checks/verdicts.txt', SAVED_VERDICTS.join('\n') + '\n')
  const base = '.local/parity/explorer-exports-layout2b'
  for (const f of EXPORT_FILES) put(`${base}/${f}`, `bytes of ${f}\n`)
  // The exports' plan (tooling task 2, Codex #12 of tooling 1b): its own count and list, written apart from the baseline.
  put('tests/exports-plan.txt', `// the fake portal's export plan\ncount ${EXPORT_FILES.length}\n${EXPORT_FILES.join('\n')}\n`)
  put(`${base}/manifest.json`, JSON.stringify({ cases: [{ name: '01-a', files: EXPORT_FILES.slice(0, 3).map((file) => ({ file })) }, { name: '02-b', files: [{ file: EXPORT_FILES[3] }] }] }))
  put('.local/scenario.json', JSON.stringify(scenario))
  // The portal's tsc (tooling task 2b, Codex #25 of tooling 2: the typecheck snapshot asks tsc what it reads), a
  // stand-in that lists the included files and the scenario's `tscReads`.
  put('node_modules/.bin/tsc', `#!/bin/sh\nexec '${process.execPath.replaceAll("'", "'\\''")}' "$(dirname "$0")/../../scripts/fake-tsc.mjs" "$@"\n`)
  chmodSync(join(root, 'node_modules/.bin/tsc'), 0o755)
  return root
}

/** The environment a wrapper runs in: this process's, without anything that steers a gate run. */
export function cleanEnv(/** @type {Record<string, string>} */ extra = {}) {
  /** @type {Record<string, string | undefined>} */
  const env = { ...process.env }
  for (const k of ['PARITY_RECORD_SAVE', 'CHECKS_VERDICTS_SAVE', 'PORTAL_PORT_OFFSET', 'PORTAL_RUN_OUT', 'PORTAL_SITE']) delete env[k]
  return { ...env, ...extra }
}

/**
 * Runs a script of the fake portal from its folder.
 * @param {string} root @param {string} script @param {string[]} [args] @param {Record<string, string>} [env]
 */
export function runIn(root, script, args = [], env = {}) {
  const r = spawnSync(process.execPath, [join('scripts', script), ...args], { cwd: root, env: cleanEnv(env), encoding: 'utf8', timeout: 60_000 })
  return { code: r.status, signal: r.signal, out: `${r.stdout ?? ''}${r.stderr ?? ''}` }
}

/**
 * The stand-ins' calls, in order, with the environment each was given.
 * @param {string} root @param {string} name parity, checks or exports
 * @returns {{ argv: string[], env: Record<string, string | null> }[]}
 */
export function calls(root, name) {
  const dir = join(root, '.local', 'stub-calls')
  if (!existsSync(dir)) return []
  /** @type {{ argv: string[], env: Record<string, string | null> }[]} */
  const out = []
  for (let n = 0; existsSync(join(dir, `${name}.${n}.json`)); n++) out.push(JSON.parse(readFileSync(join(dir, `${name}.${n}.json`), 'utf8')))
  return out
}

export const readIn = (/** @type {string} */ root, /** @type {string} */ file) => readFileSync(join(root, file), 'utf8')
