// A planted fault, run so that it can only read red or green on the code it claims to test (tooling task 1; process
// speed plan, change 1; reports/fr1-edge-blind.md). A plant that never compiled once left the last site in place and
// its check read green on the old code. This script refuses to run the check unless the plant is proven in place.
//
//   node scripts/plant.mjs --name <name> --file <path> --find <text> --put <text> [--bundle <text>] [--six] -- <check…>
//
//   --file     relative to portal/: in src/ (or index.html, vite.config.ts), "a page plant", or in scripts/, "a script
//              plant". Test files are refused: plant in the code they test.
//   --find     the text replaced, taken literally; it must occur exactly once in the file
//   --put      what replaces it
//   --bundle   page plants only, and required there: text only the plant puts in the built bundle (e.g. the minified
//              `e.button>=0`). It must be absent from the served site before the plant and present after the build.
//   --six      page plants: assemble the six set's site too (`npm run site:six`), for a check that serves it
//   --name     the folder under .local/plants/ for the logs and the kept original (default: "plant")
//   -- <check…>  the check, run from portal/ once the plant is proven in place, e.g.
//              -- node scripts/browser-checks.mjs scroll-checks --only edge
//
// Steps: keep the original (on disk, under .local/plants/<name>/), plant, then prove the plant compiled: a page plant
// through `npm run build` and `npm run site` (each exit code checked) and the bundle text found in .local/site-new's
// built files; a script plant through `npm run typecheck`. Any step failing: REFUSED, the check is not run. Then the
// check, then the original put back (proven by its SHA-256) and, for a page plant, the site rebuilt and the bundle
// text proven gone. The original is put back on any exit, Ctrl-C included; if the site could not be rebuilt then, the
// stale-site guard in serve() refuses it until it is.
//
// Exit: 0 the check went red as planted; 1 it stayed green (it cannot see this fault); 3 refused (the plant did not
// compile or did not reach the bundle, or a bad argument); 4 the original or the clean site could not be restored.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, createWriteStream, existsSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bundleHits, plantKind, plantText, verdictOf } from './gate-lib.mjs'

// Not from harness.mjs, whose own Ctrl-C handler would race this script's restore.
const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SITE_NEW = join(PORTAL, '.local', 'site-new')

const sha = (/** @type {Buffer | string} */ b) => createHash('sha256').update(b).digest('hex')

/** @param {string[]} argv */
function readArgs(argv) {
  const dash = argv.indexOf('--')
  const own = dash < 0 ? argv : argv.slice(0, dash)
  const check = dash < 0 ? [] : argv.slice(dash + 1)
  /** @type {Record<string, string>} */
  const a = {}
  for (let i = 0; i < own.length; i++) {
    const k = /** @type {string} */ (own[i])
    if (k === '--six') {
      a.six = 'yes'
      continue
    }
    if (!['--name', '--file', '--find', '--put', '--bundle'].includes(k)) throw new Error(`unknown argument ${k}`)
    const v = own[++i]
    if (v === undefined) throw new Error(`${k} needs a value`)
    a[k.slice(2)] = v
  }
  for (const k of ['file', 'find', 'put']) if (a[k] === undefined) throw new Error(`--${k} is required`)
  if (!check.length) throw new Error('give the check to run after "--"')
  const name = a.name ?? 'plant'
  if (!/^[\w.-]+$/.test(name)) throw new Error(`--name ${name}: letters, digits, ".", "-" and "_" only`)
  return { name, file: resolve(PORTAL, /** @type {string} */ (a.file)), find: /** @type {string} */ (a.find), put: /** @type {string} */ (a.put), bundle: a.bundle, six: !!a.six, check }
}

/** @param {string} line */
const say = (line) => console.log(`plant: ${line}`)

let args
try {
  args = readArgs(process.argv.slice(2))
} catch (e) {
  console.error(`plant: ${e instanceof Error ? e.message : e}`)
  process.exit(3)
}
const { name, file, find, put, bundle, six, check } = args
const dir = join(PORTAL, '.local', 'plants', name)
mkdirSync(dir, { recursive: true })
const buildLog = join(dir, 'build.log')
const checkLog = join(dir, 'check.log')
writeFileSync(buildLog, '')

/** Runs an npm script from portal/ into the build log; returns its exit code. @param {string} script */
function npm(script) {
  const fd = openSync(buildLog, 'a')
  try {
    writeFileSync(fd, `\n$ npm run ${script}\n`)
    const r = spawnSync('npm', ['run', script], { cwd: PORTAL, stdio: ['ignore', fd, fd] })
    writeFileSync(fd, `exit ${r.status}\n`)
    return r.status ?? 1
  } finally {
    closeSync(fd)
  }
}

/** @type {'page' | 'script' | undefined} */
let kind
/** @type {string} */
let planted = ''
const original = readFileSync(file)
try {
  kind = plantKind(PORTAL, file)
  planted = plantText(original.toString('utf8'), find, put)
  if (kind === 'page' && !bundle) throw new Error('a page plant needs --bundle: text only the plant puts in the built bundle')
  if (kind === 'page' && existsSync(SITE_NEW) && bundleHits(SITE_NEW, /** @type {string} */ (bundle)).hits > 0) {
    throw new Error(`--bundle ${JSON.stringify(bundle)} is already in ${relative(PORTAL, SITE_NEW)} before the plant, so finding it after would prove nothing; give text only the plant produces`)
  }
} catch (e) {
  say(`REFUSED: ${e instanceof Error ? e.message : e}`)
  process.exit(3)
}
const before = sha(original)
const rel = relative(PORTAL, file)

// The original is kept on disk first, and put back on every exit from here on.
writeFileSync(join(dir, 'original'), original)
writeFileSync(join(dir, 'original.path'), `${rel}\n${before}\n`)
let restored = false
const restore = () => {
  if (restored) return true
  writeFileSync(file, original)
  restored = sha(readFileSync(file)) === before
  return restored
}
process.on('exit', () => {
  if (!restored && !restore()) console.error(`plant: RESTORE FAILED: ${rel}; the original is in ${relative(PORTAL, join(dir, 'original'))}`)
})
for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
  process.on(signal, () => {
    restore()
    console.error(`\nplant: ${signal}: ${rel} put back (hash ${restored ? 'equal' : 'NOT EQUAL'}); rebuild before serving the site (serve() refuses it until then)`)
    process.exit(130)
  })
}

writeFileSync(file, planted)
say(`${name}: planted in ${rel}: ${JSON.stringify(find)} -> ${JSON.stringify(put)}`)

/** @param {string} why */
function refuse(why) {
  say(`REFUSED: ${why}; the check was not run (logs: ${relative(PORTAL, buildLog)})`)
  const back = restore()
  say(`${rel} put back, hash ${back ? 'equal' : 'NOT EQUAL'}`)
  if (kind === 'page') rebuildClean()
  process.exit(back ? 3 : 4)
}

/** After a page plant: the site rebuilt from the original, and the planted text gone from it. */
function rebuildClean() {
  const steps = ['build', 'site', ...(six ? ['site:six'] : [])]
  for (const s of steps) {
    const code = npm(s)
    if (code !== 0) {
      say(`RESTORE INCOMPLETE: \`npm run ${s}\` exit ${code} on the original; serve() refuses the stale site until it builds (${relative(PORTAL, buildLog)})`)
      return false
    }
  }
  const left = bundleHits(SITE_NEW, /** @type {string} */ (bundle))
  if (left.hits) {
    say(`RESTORE INCOMPLETE: the planted text is still in the rebuilt site (${left.files.join(', ')})`)
    return false
  }
  say(`site rebuilt from the original (exit 0); the planted text is gone from it`)
  return true
}

if (kind === 'page') {
  for (const s of ['build', 'site', ...(six ? ['site:six'] : [])]) {
    const code = npm(s)
    say(`npm run ${s}: exit ${code}`)
    if (code !== 0) refuse(`\`npm run ${s}\` exit ${code}: the plant did not compile, so no site holds it`)
  }
  const hits = bundleHits(SITE_NEW, /** @type {string} */ (bundle))
  if (!hits.hits) refuse(`${JSON.stringify(bundle)} is not in the served bundle (${relative(PORTAL, SITE_NEW)}): the plant did not reach it`)
  say(`the served bundle holds the plant: ${JSON.stringify(bundle)} ${hits.hits}× in ${hits.files.join(', ')}`)
} else {
  const code = npm('typecheck')
  say(`npm run typecheck: exit ${code}`)
  if (code !== 0) refuse(`\`npm run typecheck\` exit ${code}: the plant does not compile`)
  if (!readFileSync(file, 'utf8').includes(put)) refuse('the planted text is not in the file')
  say(`the script holds the plant and typechecks`)
}

say(`running: ${check.join(' ')}`)
const started = Date.now()
const log = createWriteStream(checkLog)
const exit = await new Promise((done) => {
  const child = spawn(/** @type {string} */ (check[0]), check.slice(1), { cwd: PORTAL, stdio: ['ignore', 'pipe', 'pipe'] })
  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (/** @type {Buffer} */ chunk) => {
      process.stdout.write(chunk)
      log.write(chunk)
    })
  }
  child.on('error', (e) => {
    log.write(`plant: could not start the check: ${e.message}\n`)
    done(127)
  })
  child.on('close', (code) => done(code))
})
await new Promise((done) => log.end(done))
const v = verdictOf(/** @type {number | null} */ (exit))
const back = restore()
say(`${name}: ${v.text} (${((Date.now() - started) / 1000).toFixed(0)} s; log ${relative(PORTAL, checkLog)})`)
say(`${rel} put back, hash ${back ? 'equal' : 'NOT EQUAL'}`)
const clean = kind === 'page' ? rebuildClean() : true
writeFileSync(join(dir, 'verdict.txt'), `${v.word}\nexit ${exit}\n`)
process.exit(!back || !clean ? 4 : v.code)
