// `npm run gates`: the full gates of a task's end, built once and run side by side (tooling task 1; process speed plan,
// changes 1 to 3). The same gates as `npm run checks`, `npm run parity` and the export comparison run one after another,
// with nothing skipped, and with guards that the side-by-side run gives the serial run's answer:
//
//   1. Build once: `npm run build`, `npm run site`, `npm run site:six`, each exit code checked (any failure stops here).
//   2. The test conditions line (scripts/conditions.mjs): Chrome, scroll bars, window, so machine drift is one line.
//   3. At the same time, each into its own log:
//        parity    node scripts/parity.mjs                     (ports 5183, 5184)
//        checks    node scripts/browser-checks.mjs --lanes     (port 5187; --checks serial: without --lanes)
//        exports   node scripts/export-baseline.mjs --compare <baseline> --raw, with PORTAL_PORT_OFFSET=100 (port 5284)
//   4. The guards, each a FAIL of its own:
//        parity passed, and each of the six records was written by this run and equals its saved one line for line;
//        the checks passed, and their verdict list was written by this run and equals the one a serial run saved
//          (every verdict's name, script by script, all PASS);
//        the exports passed, every file byte-equal.
//   5. A job that went red side by side is run again alone (the checks: each failing script alone) before its red is
//      believed or dismissed. Red again alone: FAIL. Green alone: FALSE ALARM, a red that load made, listed for the
//      scorecard; the gates are not passed (exit 2), and the builder reports it.
//
// The machine is kept awake for the run (`caffeinate -is -w <this process>`, macOS). Everything lands in
// .local/gates/<date-time>/: build.log, conditions.txt, parity.log, checks.log, exports.log, reruns, summary.txt and
// timings.json.
//
//   npm run gates                              the full gates side by side, checks in lanes
//   node scripts/gates.mjs --checks serial     the checks as one serial run, beside parity and the exports (change 2 alone)
//   node scripts/gates.mjs --exports <dir>     another export baseline (default: export-baseline-lib.mjs EXPORTS_BASELINE)
//
// Exit: 0 every gate passed; 1 a gate failed (or the build did); 2 every red passed when run alone (false alarms).
//
// Tooling task 1b (the Codex review of tooling task 1, its 12 findings, each a test in scripts/gates.test.mjs):
//   - no save mode: PARITY_RECORD_SAVE or CHECKS_VERDICTS_SAVE in the environment refuses the run before anything is
//     built, and neither ever reaches a job (#1, #2);
//   - the saved records, the saved verdict list and the export baseline are copied and hashed when the run begins; the
//     run compares with those copies, and fails if the saved files change during it (#1, #2, #6);
//   - each job, and each rerun, writes into a folder of its own (PORTAL_RUN_OUT, run-out.mjs), so nothing another run
//     left or writes meanwhile can pass for this run's (#6);
//   - the tree is the one built: the build's list of inputs (build-inputs.mjs), scripts/, tests/ and the four sites are
//     hashed once built and again when every job is done; any change fails the run, which names the file (#5);
//   - a rerun alone is judged as the first run was: ALL PASS, and for the checks every verdict that failed side by
//     side is in the rerun's own list as PASS (#7);
//   - the ports: parity and the checks on PORTAL_PORT_OFFSET's set, the exports on the set 100 above it, the offset a
//     multiple of 200 (ports.mjs gatesPorts, #10);
//   - the exports: every file of the baseline's manifest compared by the gates themselves, byte for byte (#12).
//
// Tooling task 2 (the Codex review of tooling task 1b, and the speed plan's change 4):
//   - parity runs in lanes (scripts/parity-lanes.mjs): Data, Explorer, and Run details with RNGD vs GPU and Releases,
//     side by side, each lane on its own port set 200, 400 and 600 above the run's; the rule "a full run runs every
//     suite" is the lanes wrapper's. `--parity serial` runs `parity.mjs` whole, as before. The offset of a gates run is
//     a multiple of 800 (ports.mjs gatesPorts);
//   - every typecheck input (build-inputs.mjs typecheckInputs: both tsconfigs, everything they include, test files
//     too) is hashed before `npm run build` starts, and the build's own list of inputs must equal that snapshot: an
//     edit made after tsc read the tree but before Vite did, or one to a file only tsc reads, fails the run (#5, #15);
//   - the export comparison's output folder the serial run would refuse is refused here too (#17);
//   - the exports are held to the plan in tests/exports-plan.txt, its count and its file names, written apart from the
//     baseline: the exporter's count, the baseline's manifest and the gates' own comparison must each be the plan's (#12);
//   - under CHECKS_VERDICT_IDS=1 (a planted run of the gates), each guard that fails prints its identity, and a refusal,
//     a failed build, a job's own runner failure or a false alarm prints a diagnostic, so none counts as a plant seen
//     (#18; gate-lib.mjs verdictOf).
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, copyFileSync, createWriteStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BUILD_INPUTS_FILE, buildInputs, inputsChanged, typecheckInputs } from './build-inputs.mjs'
import { CHECK_SCRIPTS } from './checks-list.mjs'
import { EXPORTS_BASELINE, EXPORTS_PLAN, filesToClear, planProblems, readExportPlan } from './export-baseline-lib.mjs'
import { compareVerdicts, diagnosticLine, exitWhenFlushed, exportsComplete, gateRefusals, isDiagnostic, isFailedId, isMachineLine, jobEnv, parityRecords, recordsFresh, rerunProblems, siteStaleness, verdictIdLine } from './gate-lib.mjs'
import { gatesPorts } from './ports.mjs'
import { exportsLatest, runOut } from './run-out.mjs'
import { SETS } from './site-sets.mjs'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SAVED_VERDICTS = join(PORTAL, '.local', 'checks', 'verdicts.txt')
/** What the jobs read besides the build: the scripts, the tests' links and fixtures, and the four sites. */
const TREES = ['scripts', 'tests', SETS.main.new, SETS.six.new, SETS.main.old, SETS.six.old]

/** @param {string[]} argv */
function readArgs(argv) {
  let checks = 'lanes'
  let parity = 'lanes'
  let exportsDir = EXPORTS_BASELINE
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    const v = argv[i + 1]
    if (k === '--checks' && (v === 'lanes' || v === 'serial')) checks = v
    else if (k === '--parity' && (v === 'lanes' || v === 'serial')) parity = v
    else if (k === '--exports' && v) exportsDir = resolve(PORTAL, v)
    else throw new Error(`unknown argument ${k}${k === '--checks' || k === '--parity' ? ' (lanes or serial)' : ''}`)
    i++
  }
  return { checks, parity, exportsDir }
}

const args = readArgs(process.argv.slice(2))
/** Under CHECKS_VERDICT_IDS=1 (a planted run of the gates, tooling task 2, #18): identities and diagnostics printed. */
const ids = process.env['CHECKS_VERDICT_IDS'] === '1'

// ---- 0. what the run refuses before it starts (#1, #2, #10; tooling task 2: #12, #17) ------------------------------
/** @type {{ count: number, files: string[] }} */
let plan = { count: 0, files: [] }
{
  /** @type {string[]} */
  const no = gateRefusals(process.env)
  try {
    gatesPorts(process.env)
  } catch (e) {
    no.push(e instanceof Error ? e.message : String(e))
  }
  // #17: the folder the serial comparison saves into, `<baseline>.latest/`, must be one it would accept: a folder it
  // refuses fails the serial gate, so it fails here too, though this run saves elsewhere (export-baseline-lib.mjs).
  {
    const shared = exportsLatest(args.exportsDir, {})
    if (existsSync(shared)) {
      try {
        /** @type {any} */
        let previous = null
        try {
          previous = existsSync(join(shared, 'manifest.json')) ? JSON.parse(readFileSync(join(shared, 'manifest.json'), 'utf8')) : null
        } catch {
          previous = {}
        }
        filesToClear(readdirSync(shared), previous)
      } catch (e) {
        no.push(`the serial export comparison refuses its output folder ${relative(PORTAL, shared)}: ${e instanceof Error ? e.message : e}; empty it or move it aside`)
      }
    }
  }
  // #12: the exports' plan, read before anything runs.
  try {
    plan = readExportPlan(readFileSync(EXPORTS_PLAN, 'utf8'))
  } catch (e) {
    no.push(`the exports plan ${relative(PORTAL, EXPORTS_PLAN)}: ${e instanceof Error ? e.message : e}`)
  }
  if (no.length) {
    for (const why of no) {
      console.log(`FAIL  refused: ${why}`)
      if (ids) console.log(diagnosticLine(`gates refused: ${why.slice(0, 120)}`))
    }
    console.log('\nGATES FAIL: refused before anything was built or run')
    await exitWhenFlushed(1)
  }
}
const ports = gatesPorts(process.env)

const started = Date.now()
const stamp = new Date(started).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
const dir = join(PORTAL, '.local', 'gates', `${stamp}-${process.pid}`)
mkdirSync(dir, { recursive: true })
const rel = (/** @type {string} */ p) => relative(PORTAL, p)
const minutes = (/** @type {number} */ ms) => `${(ms / 60000).toFixed(1)} min`
const sha = (/** @type {Buffer | string} */ b) => createHash('sha256').update(b).digest('hex')
/** @type {string[]} */
const summary = []
const say = (/** @type {string} */ line) => {
  console.log(line)
  summary.push(line)
}
/** A guard of this run that failed: its identity, under CHECKS_VERDICT_IDS=1 (tooling task 2). @param {string} name */
const failedGuard = (name) => {
  if (ids) console.log(verdictIdLine('FAIL', `gates: ${name}`))
}
/** A runner's or the machine's own failure: a diagnostic, under CHECKS_VERDICT_IDS=1 (tooling task 2, #18). @param {string} name */
const diag = (name) => {
  if (ids) console.log(diagnosticLine(`gates: ${name}`))
}
/** @type {Record<string, number>} */
const timings = {}
const writeSummary = () => writeFileSync(join(dir, 'summary.txt'), summary.join('\n') + '\n')
/** parity-lanes.mjs's line of lane times, when parity ran in lanes. */
let laneTimes = ''
const writeTimings = () => writeFileSync(join(dir, 'timings.json'), JSON.stringify({ checks: args.checks, parity: args.parity, ports, minutes: Object.fromEntries(Object.entries(timings).map(([k, v]) => [k, +(v / 60000).toFixed(2)])), laneTimes, reruns }, null, 1) + '\n')

// Kept awake while this process lives (the plan's change 1): task 7 lost 3 h 50 min to a machine that slept.
if (process.platform === 'darwin') {
  const awake = spawn('caffeinate', ['-is', '-w', String(process.pid)], { stdio: 'ignore', detached: true })
  awake.on('error', () => say('NOTE  caffeinate could not start; the machine may sleep during the run'))
  awake.unref()
}

say(`gates: ${new Date(started).toISOString()}, checks ${args.checks === 'lanes' ? 'in lanes' : 'serial'}, parity ${args.parity === 'lanes' ? `in lanes (offsets ${ports.lanes.join(', ')})` : 'serial'}, port offsets ${ports.main} (checks${args.parity === 'serial' ? ', parity' : ''}) and ${ports.exports} (exports), logs in ${rel(dir)}`)

// ---- what the typecheck reads, fixed before the build starts (tooling task 2, #5, #15) ---------------------------
// tsc reads the tree, then Vite reads it again: an edit between the two builds a bundle tsc never saw, and an edit to a
// file only tsc reads (a test, tsconfig.node.json) is in no list the build writes. Both are caught against this.
const beforeBuild = { typecheck: typecheckInputs(PORTAL), inputs: buildInputs(PORTAL) }

// ---- 1. build once ----------------------------------------------------------------------------------------------
{
  const t = Date.now()
  const fd = openSync(join(dir, 'build.log'), 'w')
  try {
    for (const script of ['build', 'site', 'site:six']) {
      writeFileSync(fd, `\n$ npm run ${script}\n`)
      const r = spawnSync('npm', ['run', script], { cwd: PORTAL, stdio: ['ignore', fd, fd], env: jobEnv(process.env, {}) })
      if (r.status !== 0) {
        say(`FAIL  build: \`npm run ${script}\` exit ${r.status}; nothing was run (${rel(join(dir, 'build.log'))})`)
        diag(`build: npm run ${script} exit ${r.status}`)
        writeSummary()
        await exitWhenFlushed(1)
      }
    }
  } finally {
    closeSync(fd)
  }
  timings.build = Date.now() - t
  say(`build, site, site:six: exit 0 (${minutes(timings.build)})`)
  // The sites just assembled must be this build of this source, as serve() will ask of them.
  const stale = [SETS.main.new, SETS.six.new].map((s) => siteStaleness(PORTAL, join(PORTAL, s))).filter((x) => x !== null)
  if (stale.length) {
    for (const why of stale) say(`FAIL  build: ${why}`)
    diag('build: a stale site')
    writeSummary()
    await exitWhenFlushed(1)
  }
}

// ---- what the run compares with, and the tree it checks, fixed now (#1, #2, #5, #6, #12) ------------------------

/** One `<sha256>  <path>` line per file under the trees (paths from the portal, with "/"), sorted. @param {readonly string[]} trees */
function treeLines(trees) {
  /** @type {string[]} */
  const lines = []
  const walk = (/** @type {string} */ d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile()) lines.push(`${sha(readFileSync(p))}  ${relative(PORTAL, p).split(sep).join('/')}`)
    }
  }
  for (const t of trees) if (existsSync(join(PORTAL, t))) walk(join(PORTAL, t))
  return lines.sort((a, b) => (a.slice(66) < b.slice(66) ? -1 : 1)).join('\n') + '\n'
}
const tree = () => ({ inputs: buildInputs(PORTAL), trees: treeLines(TREES) })
const treeAtStart = tree()
const builtFrom = readFileSync(join(PORTAL, 'dist', BUILD_INPUTS_FILE), 'utf8')

// The saved files, copied into the run's folder: the run compares with the copies, and checks the originals at the end.
const savedDir = join(dir, 'saved')
/** @type {{ what: string, file: string, copy: string, sha: string | null }[]} */
const saved = []
const keep = (/** @type {string} */ what, /** @type {string} */ file) => {
  const copy = join(savedDir, relative(PORTAL, file))
  mkdirSync(dirname(copy), { recursive: true })
  const has = existsSync(file)
  if (has) copyFileSync(file, copy)
  saved.push({ what, file, copy, sha: has ? sha(readFileSync(file)) : null })
  return copy
}
const records = parityRecords(PORTAL).map((r) => ({ ...r, copy: keep(`the saved ${r.name} record`, r.base) }))
const verdictsCopy = keep('the saved verdict list', SAVED_VERDICTS)
// The exports expected: the plan's files (tests/exports-plan.txt, #12), each with the baseline's bytes; the baseline's
// manifest must list exactly the plan's files.
/** @type {{ file: string, sha256: string }[]} */
let exportsExpected = []
/** What is wrong with the baseline against the plan: red at the exports' judgement. @type {string[]} */
let baselineAgainstPlan = []
try {
  const manifest = JSON.parse(readFileSync(join(args.exportsDir, 'manifest.json'), 'utf8'))
  keep('the export baseline manifest', join(args.exportsDir, 'manifest.json'))
  const listed = /** @type {string[]} */ (manifest.cases.flatMap((/** @type {any} */ c) => c.files.map((/** @type {any} */ f) => f.file)))
  baselineAgainstPlan = planProblems(plan, listed).map((p) => `the baseline's manifest: ${p}`)
} catch (e) {
  baselineAgainstPlan = [`the baseline's manifest could not be read (${rel(args.exportsDir)}): ${e instanceof Error ? e.message : e}`]
}
for (const file of plan.files) {
  const f = join(args.exportsDir, file)
  if (!existsSync(f)) {
    baselineAgainstPlan.push(`${file}: planned, not in the baseline`)
    continue
  }
  const h = sha(readFileSync(f))
  exportsExpected.push({ file, sha256: h })
  saved.push({ what: `the export baseline's ${file}`, file: f, copy: '', sha: h })
}
say(`fixed for the run: ${records.length} saved records, the verdict list, the exports plan (${plan.count} files) and ${exportsExpected.length} baseline exports; the tree built from inputs ${sha(builtFrom).slice(0, 12)} (${builtFrom.split('\n').filter(Boolean).length} files)`)

// ---- 2. the test conditions --------------------------------------------------------------------------------------
{
  const t = Date.now()
  const r = spawnSync(process.execPath, [join(PORTAL, 'scripts', 'conditions.mjs'), '--to', join(dir, 'conditions.txt')], { cwd: PORTAL, encoding: 'utf8', env: jobEnv(process.env, { PORTAL_PORT_OFFSET: String(ports.main) }) })
  const line = (r.stdout ?? '').trim().split('\n').at(-1) ?? ''
  say(r.status === 0 ? line : `NOTE  the test conditions could not be read (exit ${r.status}): ${(r.stderr ?? '').trim().split('\n').at(-1)}`)
  timings.conditions = Date.now() - t
}

// ---- 3. the three jobs side by side -------------------------------------------------------------------------------

/** @typedef {{ name: string, code: number | null, signal: string | null, ms: number, lines: string[], log: string, out: string, began: number }} Job */

/**
 * Runs a command into a log, echoing its red lines as they come, with a PORTAL_RUN_OUT of its own. Resolves with its
 * exit code, time and output.
 * @param {string} name @param {string[]} command @param {number} offset its PORTAL_PORT_OFFSET
 * @returns {Promise<Job>}
 */
function job(name, command, offset) {
  const log = join(dir, `${name}.log`)
  const out = join(dir, 'out', name)
  mkdirSync(out, { recursive: true })
  const stream = createWriteStream(log)
  const t = Date.now()
  /** @type {string[]} */
  const lines = []
  return new Promise((done) => {
    const env = jobEnv(process.env, { PORTAL_RUN_OUT: out, PORTAL_PORT_OFFSET: String(offset) })
    const child = spawn(/** @type {string} */ (command[0]), command.slice(1), { cwd: PORTAL, env, stdio: ['ignore', 'pipe', 'pipe'] })
    let rest = ''
    const take = (/** @type {Buffer} */ chunk) => {
      stream.write(chunk)
      const all = (rest + chunk.toString()).split('\n')
      rest = all.pop() ?? ''
      for (const line of all) {
        lines.push(line)
        if (/^(\s*\| )?(FAIL {2}|DIFFERENT {2})/.test(line)) console.log(`  [${name}] ${line.slice(0, 220)}`)
      }
    }
    child.stdout.on('data', take)
    child.stderr.on('data', take)
    child.on('error', (e) => lines.push(`gates: could not start ${name}: ${e.message}`))
    child.on('close', (code, signal) => {
      if (rest) lines.push(rest)
      stream.end(() => done({ name, code, signal, ms: Date.now() - t, lines, log, out, began: t }))
    })
  })
}

const node = process.execPath
const commands = {
  parity: [node, args.parity === 'lanes' ? 'scripts/parity-lanes.mjs' : 'scripts/parity.mjs'],
  checks: [node, 'scripts/browser-checks.mjs', ...(args.checks === 'lanes' ? ['--lanes'] : [])],
  exports: [node, 'scripts/export-baseline.mjs', '--compare', args.exportsDir, '--raw'],
}
const jobsStarted = Date.now()
const running = new Map()
const heartbeat = setInterval(() => {
  if (running.size) console.log(`  … ${[...running.keys()].join(', ')} still running (${minutes(Date.now() - jobsStarted)})`)
}, 120_000)
/** @param {Promise<Job>} p @param {string} name */
const track = (p, name) => {
  running.set(name, true)
  return p.then((r) => {
    running.delete(name)
    console.log(`  ${name} done: exit ${r.code} (${minutes(r.ms)})`)
    return r
  })
}
const [parity, checks, exportsRun] = await Promise.all([
  track(job('parity', commands.parity, ports.main), 'parity'),
  track(job('checks', commands.checks, ports.main), 'checks'),
  track(job('exports', commands.exports, ports.exports), 'exports'),
])
clearInterval(heartbeat)
timings.sideBySide = Date.now() - jobsStarted
for (const r of [parity, checks, exportsRun]) timings[r.name] = r.ms
laneTimes = parity.lines.find((l) => l.startsWith('parity lanes, times: '))?.slice('parity lanes, times: '.length) ?? ''
say(`side by side: ${minutes(timings.sideBySide)} (parity ${minutes(parity.ms)}${laneTimes ? ` [${laneTimes}]` : ''}, checks ${minutes(checks.ms)}, exports ${minutes(exportsRun.ms)})`)
/**
 * Why a job gave no verdict, or null when it gave one (tooling task 2b; the Codex review of tooling task 2, #28): it
 * was ended by a signal or could not start (exit code null), or, under CHECKS_VERDICT_IDS=1, it ended red without one
 * failed assertion of its own (a crash). Its guards then fail for want of what it never wrote, which no assertion saw:
 * the gates print a diagnostic for them, not a failed guard.
 * @param {Job} r
 */
const noVerdict = (r) => {
  if (r.code === null || r.signal) return `${r.name} ended${r.signal ? ` by ${r.signal}` : ''} before its verdict (exit ${r.code})`
  if (ids && r.code !== 0 && !r.lines.some((l) => isFailedId(l)) && !r.lines.some((l) => isDiagnostic(l.trim()))) return `${r.name} exited ${r.code} without one failed assertion`
  return null
}
/**
 * A job's own runner failure (a diagnostic, printed only under CHECKS_VERDICT_IDS=1) is the gates' too (#18), and so
 * is a job that gave no verdict (#28); the same for a rerun alone. Returns whether the job gave its verdict cleanly.
 * @param {Job} r @param {string} what
 */
const passOn = (r, what) => {
  const none = noVerdict(r)
  if (none) diag(`${what}: ${none}`)
  const own = r.lines.some((l) => isDiagnostic(l.trim()))
  if (own) diag(`${what} reported a runner or machine failure`)
  return none === null && !own
}
/**
 * Each job's verdict given cleanly (no signal, no crash, no runner failure of its own): a guard of it that failed is a
 * failed guard; else the job's diagnostic stands for it (what it did not write, it did not write for that reason).
 */
const gave = Object.fromEntries([parity, checks, exportsRun].map((r) => [r.name, passOn(r, r.name)]))
/** A guard of a job that failed: its identity when the job gave its verdict, else nothing more than the job's diagnostic. @param {string} jobName @param {string} name */
const failedJobGuard = (jobName, name) => {
  if (gave[jobName]) failedGuard(name)
}

// ---- 4. the guards, the same for a job side by side and for its rerun alone ----------------------------------------
const lastLine = (/** @type {string[]} */ lines) => [...lines].reverse().find((l) => l.trim() && !isMachineLine(l.trim())) ?? ''
const readOr = (/** @type {string} */ f) => (existsSync(f) ? readFileSync(f, 'utf8') : null)

/** Parity: its own verdict, then the six records it wrote into its own folder, each equal to the saved copy. @param {Job} r */
function judgeParity(r) {
  const last = lastLine(r.lines)
  const passed = r.code === 0 && last.startsWith('PASS:')
  const recs = recordsFresh(
    parityRecords(PORTAL, r.out).map((x, i) => ({ name: x.name, base: /** @type {{ copy: string }} */ (records[i]).copy, latest: x.latest })),
    r.began,
  )
  return { passed, last, recs, ok: passed && recs.every((x) => x.ok) }
}

/** The checks: their own verdict, and the verdict list they wrote into their own folder. @param {Job} r */
function checksList(r) {
  return readOr(runOut(PORTAL, SAVED_VERDICTS.replace(/verdicts\.txt$/, 'verdicts.latest.txt'), { PORTAL_RUN_OUT: r.out }))
}

/** The exports: the exporter's verdict, and every baseline file compared by the gates themselves (#12). @param {Job} r */
function judgeExports(r) {
  const last = lastLine(r.lines)
  let files = 0
  let raw = 0
  for (const line of r.lines) {
    const m = /^(svg|png|csv): (\d+) of (\d+) pass, (\d+) byte-equal/i.exec(line)
    if (m) {
      files += Number(m[3])
      raw += Number(m[4])
    }
  }
  const own = exportsComplete(exportsExpected, exportsLatest(args.exportsDir, { PORTAL_RUN_OUT: r.out }), (f) => sha(readFileSync(f)))
  // #12: the exporter's count, and the gates' own, are each the plan's; the baseline's manifest lists the plan's files.
  const problems = [...baselineAgainstPlan, ...(files !== plan.count ? [`the exporter compared ${files} files where the plan has ${plan.count}`] : []), ...own.problems]
  const ok = r.code === 0 && last === 'ALL PASS' && files === plan.count && raw === files && own.ok && own.expected === plan.count && baselineAgainstPlan.length === 0
  return { ok, text: `exit ${r.code}, the exporter: ${raw} of ${files} byte-equal; the gates: ${own.equal} of ${plan.count} planned files byte-equal${problems.length ? ` (${problems.slice(0, 4).join('; ')}${problems.length > 4 ? '; …' : ''})` : ''}` }
}

/** @type {{ job: string, why: string, rerun: boolean }[]} */
const reds = []

{
  const p = judgeParity(parity)
  say(`${p.passed ? 'PASS' : 'FAIL'}  parity: exit ${parity.code}: ${p.last.slice(0, 200)}`)
  if (!p.passed) reds.push({ job: 'parity', why: `exit ${parity.code}`, rerun: true })
  for (const r of p.recs) {
    say(`${r.ok ? 'PASS' : 'FAIL'}  record ${r.name}: ${r.why}`)
    if (!r.ok) failedJobGuard('parity', `record ${r.name}`)
  }
  // A record that differs fails parity itself, so it is rerun with it; one missing while parity passed is red outright.
  for (const r of p.recs.filter((x) => !x.ok)) reds.push({ job: 'parity', why: `record ${r.name}: ${r.why}`, rerun: p.passed === false })
}

/** The selectors a rerun of the checks takes: each failed script, or the first word of each of browser-checks' own. @type {string[]} */
const failedSelectors = []
const sideBySideList = checksList(checks)
{
  const last = lastLine(checks.lines)
  const ok = checks.code === 0 && last === 'ALL PASS'
  say(`${ok ? 'PASS' : 'FAIL'}  checks: exit ${checks.code}: ${last.slice(0, 200)}`)
  for (const line of checks.lines) {
    const m = /^FAIL {2}(\S+)/.exec(line)
    // "FAIL  lanes: …" is a guard of the lanes run, not a check: it is red outright, with no rerun alone.
    if (!m || m[1] === 'lanes:') continue
    const name = /** @type {string} */ (m[1])
    if (!failedSelectors.includes(name)) failedSelectors.push(name)
  }
  if (!ok) reds.push({ job: 'checks', why: `exit ${checks.code}; failed: ${failedSelectors.join(', ') || 'none named'}`, rerun: failedSelectors.length > 0 })
  const base = readOr(verdictsCopy)
  if (base === null) {
    say(`FAIL  verdict list: none saved at ${rel(SAVED_VERDICTS)}; save one from a serial run: CHECKS_VERDICTS_SAVE=1 npm run checks`)
    failedGuard('verdict list saved')
    reds.push({ job: 'checks', why: 'no saved verdict list', rerun: false })
  } else if (sideBySideList === null) {
    say(`FAIL  verdict list: the checks wrote none into this run's folder (${rel(checks.out)})`)
    failedJobGuard('checks', 'verdict list written by this run')
    reds.push({ job: 'checks', why: 'verdict list not written by this run', rerun: false })
  } else {
    const c = compareVerdicts(base, sideBySideList)
    const counts = Object.entries(c.counts).map(([s, n]) => `${s} ${n.PASS}/${n.FAIL}/${n.SKIP}`).join(', ')
    say(`${c.diff.length ? 'FAIL' : 'PASS'}  verdict list equals the serial run's, name for name (PASS/FAIL/SKIP: ${counts})`)
    if (c.diff.length) failedJobGuard('checks', "verdict list equals the serial run's")
    for (const d of c.diff.slice(0, 10)) say(`   ${d.replace(/\n/g, '\n   ')}`)
    // Only statuses differ: the checks that failed, rerun alone with them. A name lost, added or renamed: red outright.
    if (c.diff.length) reds.push({ job: 'checks', why: `verdict list: ${c.diff.length} lines differ${c.namesDiffer ? ', names among them' : ', statuses only'}`, rerun: !c.namesDiffer && failedSelectors.length > 0 })
  }
}

{
  const e = judgeExports(exportsRun)
  say(`${e.ok ? 'PASS' : 'FAIL'}  exports: ${e.text} (${rel(args.exportsDir)}, --raw)`)
  if (!e.ok) failedJobGuard('exports', 'exports')
  if (!e.ok) reds.push({ job: 'exports', why: e.text, rerun: true })
}

// ---- 5. a red side by side is run again alone, and judged as it was ------------------------------------------------
/** @type {{ what: string, code: number | null, ms: number, ok: boolean }[]} */
const reruns = []
/** @type {boolean[]} */
const alone = []
if (reds.length) {
  const settle = reds.filter((r) => r.rerun)
  say(settle.length ? `\n${reds.length} red side by side; each job that went red is run again alone, one at a time:` : `\n${reds.length} red side by side, none that a rerun alone could settle (a name lost, added or renamed, or a record or list not written by this run is red outright)`)
  const again = async (/** @type {string} */ what, /** @type {string[]} */ command, /** @type {number} */ offset, /** @type {(r: Job) => { ok: boolean, why: string }} */ judge) => {
    const r = await job(`rerun-${what.replace(/[^\w-]+/g, '_')}`, command, offset)
    // A rerun's own runner failure, or a rerun that gave no verdict, is passed on as the first jobs' are (#28).
    passOn(r, `rerun alone: ${what}`)
    const j = judge(r)
    reruns.push({ what, code: r.code, ms: r.ms, ok: j.ok })
    say(`${j.ok ? 'PASS' : 'FAIL'}  alone: ${what}: exit ${r.code}${j.why ? `; ${j.why}` : ''} (${minutes(r.ms)}; ${rel(r.log)})`)
    alone.push(j.ok)
  }
  if (reds.some((r) => r.job === 'parity' && r.rerun)) {
    await again('parity', commands.parity, ports.main, (r) => {
      const p = judgeParity(r)
      const bad = p.recs.filter((x) => !x.ok)
      return { ok: p.ok, why: `${p.last.slice(0, 120)}${bad.length ? `; records: ${bad.map((x) => `${x.name} ${x.why}`).join('; ')}` : ''}` }
    })
  }
  if (reds.some((r) => r.job === 'checks' && r.rerun)) {
    for (const s of failedSelectors) {
      await again(`checks ${s}`, [node, 'scripts/browser-checks.mjs', s], ports.main, (r) => {
        const last = lastLine(r.lines)
        const problems = rerunProblems({ selector: s, saved: readOr(verdictsCopy) ?? '', sideBySide: sideBySideList ?? '', rerun: checksList(r), scripts: CHECK_SCRIPTS.map(([n]) => n) })
        const ok = r.code === 0 && last === 'ALL PASS' && problems.length === 0
        return { ok, why: `${last.slice(0, 120)}${problems.length ? `; ${problems.slice(0, 4).join('; ')}` : ''}` }
      })
    }
  }
  if (reds.some((r) => r.job === 'exports' && r.rerun)) {
    await again('exports', commands.exports, ports.exports, (r) => {
      const e = judgeExports(r)
      return { ok: e.ok, why: e.text }
    })
  }
}

// ---- 6. the tree and the saved files are what they were when the run began (#5, #6; tooling task 2, #5, #15) ----
{
  const now = tree()
  const typecheckNow = typecheckInputs(PORTAL)
  const changed = [
    ...inputsChanged(beforeBuild.typecheck, typecheckNow),
    ...inputsChanged(beforeBuild.inputs, builtFrom).map((x) => `${x} (between the typecheck and the build)`),
    ...inputsChanged(treeAtStart.inputs, now.inputs),
    ...inputsChanged(treeAtStart.trees, now.trees),
  ]
  const built = inputsChanged(builtFrom, now.inputs)
  const stale = [SETS.main.new, SETS.six.new].map((s) => siteStaleness(PORTAL, join(PORTAL, s))).filter((x) => x !== null)
  const moved = saved.filter((x) => (existsSync(x.file) ? sha(readFileSync(x.file)) : null) !== x.sha).map((x) => `${x.what} (${rel(x.file)})`)
  const ok = !changed.length && !built.length && !stale.length && !moved.length
  if (ok) say(`PASS  the tree checked is the tree built, unchanged to the end: inputs ${sha(builtFrom).slice(0, 12)}, the ${typecheckNow.split('\n').filter(Boolean).length} files the typecheck reads, as before the build, ${now.trees.split('\n').filter(Boolean).length} files of scripts/, tests/ and the sites; the saved files unchanged`)
  else {
    const what = [...new Set([...changed, ...built])]
    if (what.length) say(`FAIL  the tree changed during the run, so the run checked another tree than the one on disk: ${what.slice(0, 8).join(', ')}${what.length > 8 ? `, and ${what.length - 8} more` : ''}`)
    for (const why of stale) say(`FAIL  ${why}`)
    if (moved.length) say(`FAIL  saved files changed during the run (the run compared with their copies in ${rel(savedDir)}): ${moved.slice(0, 8).join(', ')}`)
    failedGuard('the tree checked is the tree built, unchanged to the end')
    reds.push({ job: 'tree', why: 'changed during the run', rerun: false })
  }
}

timings.reruns = reruns.reduce((n, r) => n + r.ms, 0)
timings.total = Date.now() - started
writeTimings()
if (reds.length) {
  const structural = reds.filter((r) => !r.rerun)
  if (structural.length || alone.some((ok) => !ok) || alone.length === 0) {
    say(`\nGATES FAIL (${minutes(timings.total)}): ${reds.map((r) => `${r.job}: ${r.why}`).join('; ')}`)
    writeSummary()
    await exitWhenFlushed(1)
  }
  diag('false alarm: every red side by side passed alone')
  say(`\nFALSE ALARM (${minutes(timings.total)}): every red side by side passed alone, judged as the first run was: ${reds.map((r) => `${r.job}: ${r.why}`).join('; ')}. Report it for the scorecard; the side-by-side run is not passed.`)
  writeSummary()
  await exitWhenFlushed(2)
}
say(`\nGATES PASS (${minutes(timings.total)}): parity${args.parity === 'lanes' ? ' in lanes' : ''}, the six records, the checks and their verdict list, the exports against their plan, the tree unchanged`)
writeSummary()
await exitWhenFlushed(0)
