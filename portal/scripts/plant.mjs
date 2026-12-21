// A planted fault, run so that it can only read red or green on the code it claims to test (tooling task 1; process
// speed plan, change 1; reports/fr1-edge-blind.md). A plant that never compiled once left the last site in place and
// its check read green on the old code. This script refuses to run the check unless the plant is proven in place.
//
//   node scripts/plant.mjs --name <name> --file <path> --find <text> --put <text> --target <text> [--bundle <text>] [--six] -- <check…>
//
//   --file     relative to portal/: in src/ (or index.html, vite.config.ts), "a page plant", or in scripts/, "a script
//              plant". Test files are refused: plant in the code they test.
//   --find     the text replaced, taken literally; it must occur exactly once in the file
//   --put      what replaces it
//   --target   the verdict the plant should turn red, written down before it is placed: text of its name (a verdict is
//              the target's when its name holds it). Red is only the target's FAIL (tooling 3, Codex #11 of slice 6)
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
// Tooling task 1b (the Codex review of tooling task 1): red means the check ran to its end and printed a failed verdict
// ("FAIL  …", parity's "DIFFERENT  …" or "FAIL: …"); a check that could not start, was killed, or exited red with no
// failed verdict (a port taken, a crash) never reached its assertion, so it proves nothing (#4). The original is put
// back only over the planted bytes: a file edited by anyone during the run is left as it is, and the run says where the
// original is (#11). A refused plant whose clean rebuild fails exits 4, as any restore that fails does (#11).
//
// Tooling task 2 (the Codex review of tooling task 1b): the check runs under CHECKS_VERDICT_IDS=1, and red means at
// least one failed assertion's identity line and no diagnostic line (gate-lib.mjs verdictOf): a runner's "none ran",
// a nested script ended before its first assertion, a server that could not bind, a refused gate run prove nothing
// (#4, #13, #14, #18). The original is read again just before the plant is written, under a lock that one plant run
// holds at a time (.local/plants/.lock): an edit saved after the first read refuses the plant and is kept (#11). Only
// the window between that last read and the write, a few microseconds, is left unguarded against an editor.
//
// Tooling 3 (the Codex review of slice 6, #11): red is a failed verdict of the named target, not any failed verdict. The
// target's verdicts passing while another failed, or a target that named no verdict that ran, is no verdict (exit 5):
// a failure elsewhere (an unrelated test, a time-out) is not this plant seen. gate-lib.mjs verdictOf.
//
// Exit: 0 the check went red as planted; 1 it stayed green (it cannot see this fault); 3 refused (the plant did not
// compile or did not reach the bundle, or a bad argument); 4 the original or the clean site could not be restored (or
// the file was changed during the run and was left as it is); 5 no verdict: the check did not start, was killed, or
// ended red without a failed verdict.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, createWriteStream, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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
    if (!['--name', '--file', '--find', '--put', '--target', '--bundle'].includes(k)) throw new Error(`unknown argument ${k}`)
    const v = own[++i]
    if (v === undefined) throw new Error(`${k} needs a value`)
    a[k.slice(2)] = v
  }
  for (const k of ['file', 'find', 'put']) if (a[k] === undefined) throw new Error(`--${k} is required`)
  if (!a.target?.trim()) throw new Error('--target is required: text of the name of the verdict the plant should turn red')
  if (!check.length) throw new Error('give the check to run after "--"')
  const name = a.name ?? 'plant'
  if (!/^[\w.-]+$/.test(name)) throw new Error(`--name ${name}: letters, digits, ".", "-" and "_" only`)
  return { name, file: resolve(PORTAL, /** @type {string} */ (a.file)), find: /** @type {string} */ (a.find), put: /** @type {string} */ (a.put), target: a.target, bundle: a.bundle, six: !!a.six, check }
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
const { name, file, find, put, target, bundle, six, check } = args

// One plant run at a time (#11): two plants at once would each read the other's plant as their original. The lock names
// its process; a lock whose process has ended is taken over.
const LOCK = join(PORTAL, '.local', 'plants', '.lock')
mkdirSync(dirname(LOCK), { recursive: true })
{
  const take = () => {
    try {
      const fd = openSync(LOCK, 'wx')
      writeFileSync(fd, `${process.pid}\n`)
      closeSync(fd)
      return true
    } catch {
      return false
    }
  }
  if (!take()) {
    const holder = Number(readFileSync(LOCK, 'utf8').trim())
    let alive = false
    try {
      process.kill(holder, 0)
      alive = holder > 0
    } catch {}
    if (alive) {
      say(`REFUSED: another plant (process ${holder}) holds ${relative(PORTAL, LOCK)}; one plant runs at a time`)
      process.exit(3)
    }
    rmSync(LOCK, { force: true })
    if (!take()) {
      say(`REFUSED: ${relative(PORTAL, LOCK)} was taken meanwhile; one plant runs at a time`)
      process.exit(3)
    }
  }
}
const unlock = () => {
  try {
    if (Number(readFileSync(LOCK, 'utf8').trim()) === process.pid) rmSync(LOCK, { force: true })
  } catch {}
}
process.on('exit', unlock)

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
// A test seam (scripts/tooling-2.test.mjs, #11): a command run here, at the start of the window between reading the
// original and writing the plant, as an editor saving meanwhile would. Unset, nothing happens.
if (process.env['PLANT_TEST_AFTER_READ']) spawnSync('sh', ['-c', process.env['PLANT_TEST_AFTER_READ']], { cwd: PORTAL, stdio: 'inherit' })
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
/** Set once the plant is written: the planted bytes' hash, the only content restore() writes over. */
let plantedSha = ''
/**
 * The original put back, over the planted bytes only. A file that holds neither (edited by someone during the run) is
 * left as it is, and the run says so: overwriting it would discard their edit and still prove "hash equal" (#11).
 */
const restore = () => {
  if (restored) return true
  const now = existsSync(file) ? sha(readFileSync(file)) : null
  if (now === before) return (restored = true)
  if (plantedSha && now !== plantedSha) {
    console.error(`plant: RESTORE REFUSED: ${rel} was changed during the run (it holds neither the planted nor the original bytes); left as it is. The original is in ${relative(PORTAL, join(dir, 'original'))}, the plant in ${relative(PORTAL, join(dir, 'planted'))}`)
    return false
  }
  writeFileSync(file, original)
  restored = sha(readFileSync(file)) === before
  return restored
}
let refusedRestore = false
process.on('exit', () => {
  if (!restored && !refusedRestore && !restore()) console.error(`plant: RESTORE FAILED: ${rel}; the original is in ${relative(PORTAL, join(dir, 'original'))}`)
})
for (const signal of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
  process.on(signal, () => {
    const back = restore()
    if (!back) refusedRestore = true
    console.error(`\nplant: ${signal}: ${back ? `${rel} put back (hash equal)` : `${rel} NOT put back`}; rebuild before serving the site (serve() refuses it until then)`)
    process.exit(back ? 130 : 4)
  })
}

writeFileSync(join(dir, 'planted'), planted)
plantedSha = sha(Buffer.from(planted, 'utf8'))
// The original read again, last thing before the write (#11): an edit saved since the first read refuses the plant, and
// the file is left as the edit left it.
{
  const now = existsSync(file) ? sha(readFileSync(file)) : null
  if (now !== before) {
    restored = true
    say(`REFUSED: ${rel} changed after it was read (an edit saved meanwhile); nothing planted, the file left as it is`)
    process.exit(3)
  }
}
writeFileSync(file, planted)
say(`${name}: planted in ${rel}: ${JSON.stringify(find)} -> ${JSON.stringify(put)}`)
say(`target: the verdict named by ${JSON.stringify(target)}`)

/** @param {string} why */
function refuse(why) {
  say(`REFUSED: ${why}; the check was not run (logs: ${relative(PORTAL, buildLog)})`)
  const back = restore()
  if (!back) refusedRestore = true
  say(back ? `${rel} put back, hash equal` : `${rel} NOT put back`)
  // A clean rebuild that fails is a restore that failed (#11): the site still holds the plant, or no site at all.
  const clean = back && kind === 'page' ? rebuildClean() : true
  process.exit(back && clean ? 3 : 4)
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
/** @type {{ started: boolean, exit: number | null, signal: string | null, lines: string[] }} */
const result = await new Promise((done) => {
  /** @type {string[]} */
  const lines = []
  let started = false
  // Under CHECKS_VERDICT_IDS=1 every assertion prints its identity and every runner failure a diagnostic (#4, #13, #14).
  const child = spawn(/** @type {string} */ (check[0]), check.slice(1), { cwd: PORTAL, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CHECKS_VERDICT_IDS: '1' } })
  child.on('spawn', () => {
    started = true
  })
  for (const stream of [child.stdout, child.stderr]) {
    let rest = ''
    stream.on('data', (/** @type {Buffer} */ chunk) => {
      process.stdout.write(chunk)
      log.write(chunk)
      const all = (rest + chunk.toString()).split('\n')
      rest = all.pop() ?? ''
      lines.push(...all)
    })
    stream.on('end', () => {
      if (rest) lines.push(rest)
    })
  }
  child.on('error', (e) => {
    log.write(`plant: could not start the check: ${e.message}\n`)
    done({ started: false, exit: null, signal: null, lines })
  })
  child.on('close', (code, signal) => done({ started, exit: code, signal, lines }))
})
await new Promise((done) => log.end(done))
const v = verdictOf(result, target)
const back = restore()
if (!back) refusedRestore = true
say(`${name}: ${v.text} (${((Date.now() - started) / 1000).toFixed(0)} s; log ${relative(PORTAL, checkLog)})`)
say(back ? `${rel} put back, hash equal` : `${rel} NOT put back`)
const clean = back && kind === 'page' ? rebuildClean() : true
writeFileSync(join(dir, 'verdict.txt'), `${v.word}\nexit ${result.exit}${result.signal ? ` (${result.signal})` : ''}\n`)
process.exit(!back || !clean ? 4 : v.code)
