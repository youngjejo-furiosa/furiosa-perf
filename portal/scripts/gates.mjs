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
import { spawn, spawnSync } from 'node:child_process'
import { closeSync, createWriteStream, existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EXPORTS_BASELINE } from './export-baseline-lib.mjs'
import { compareVerdicts, parityRecords, recordsFresh } from './gate-lib.mjs'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const VERDICTS = { base: join(PORTAL, '.local', 'checks', 'verdicts.txt'), latest: join(PORTAL, '.local', 'checks', 'verdicts.latest.txt') }
const EXPORTS_OFFSET = '100'

/** @param {string[]} argv */
function readArgs(argv) {
  let checks = 'lanes'
  let exportsDir = EXPORTS_BASELINE
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    const v = argv[i + 1]
    if (k === '--checks' && (v === 'lanes' || v === 'serial')) checks = v
    else if (k === '--exports' && v) exportsDir = resolve(PORTAL, v)
    else throw new Error(`unknown argument ${k}${k === '--checks' ? ' (lanes or serial)' : ''}`)
    i++
  }
  return { checks, exportsDir }
}

const args = readArgs(process.argv.slice(2))
const started = Date.now()
const stamp = new Date(started).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15)
const dir = join(PORTAL, '.local', 'gates', stamp)
mkdirSync(dir, { recursive: true })
const rel = (/** @type {string} */ p) => relative(PORTAL, p)
const minutes = (/** @type {number} */ ms) => `${(ms / 60000).toFixed(1)} min`
/** @type {string[]} */
const summary = []
const say = (/** @type {string} */ line) => {
  console.log(line)
  summary.push(line)
}
/** @type {Record<string, number>} */
const timings = {}

// Kept awake while this process lives (the plan's change 1): task 7 lost 3 h 50 min to a machine that slept.
if (process.platform === 'darwin') {
  const awake = spawn('caffeinate', ['-is', '-w', String(process.pid)], { stdio: 'ignore', detached: true })
  awake.on('error', () => say('NOTE  caffeinate could not start; the machine may sleep during the run'))
  awake.unref()
}

say(`gates: ${new Date(started).toISOString()}, checks ${args.checks === 'lanes' ? 'in lanes' : 'serial'}, logs in ${rel(dir)}`)

// ---- 1. build once ----------------------------------------------------------------------------------------------
{
  const t = Date.now()
  const fd = openSync(join(dir, 'build.log'), 'w')
  try {
    for (const script of ['build', 'site', 'site:six']) {
      writeFileSync(fd, `\n$ npm run ${script}\n`)
      const r = spawnSync('npm', ['run', script], { cwd: PORTAL, stdio: ['ignore', fd, fd] })
      if (r.status !== 0) {
        say(`FAIL  build: \`npm run ${script}\` exit ${r.status}; nothing was run (${rel(join(dir, 'build.log'))})`)
        writeFileSync(join(dir, 'summary.txt'), summary.join('\n') + '\n')
        process.exit(1)
      }
    }
  } finally {
    closeSync(fd)
  }
  timings.build = Date.now() - t
  say(`build, site, site:six: exit 0 (${minutes(timings.build)})`)
}

// ---- 2. the test conditions --------------------------------------------------------------------------------------
{
  const t = Date.now()
  const r = spawnSync(process.execPath, [join(PORTAL, 'scripts', 'conditions.mjs'), '--to', join(dir, 'conditions.txt')], { cwd: PORTAL, encoding: 'utf8' })
  const line = (r.stdout ?? '').trim().split('\n').at(-1) ?? ''
  say(r.status === 0 ? line : `NOTE  the test conditions could not be read (exit ${r.status}): ${(r.stderr ?? '').trim().split('\n').at(-1)}`)
  timings.conditions = Date.now() - t
}

// ---- 3. the three jobs side by side -------------------------------------------------------------------------------

/**
 * Runs a command into a log, echoing its red lines as they come. Resolves with its exit code, time and output.
 * @param {string} name @param {string[]} command @param {Record<string, string>} [env]
 * @returns {Promise<{ name: string, code: number | null, ms: number, lines: string[], log: string }>}
 */
function job(name, command, env = {}) {
  const log = join(dir, `${name}.log`)
  const out = createWriteStream(log)
  const t = Date.now()
  /** @type {string[]} */
  const lines = []
  return new Promise((done) => {
    const child = spawn(/** @type {string} */ (command[0]), command.slice(1), { cwd: PORTAL, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
    let rest = ''
    const take = (/** @type {Buffer} */ chunk) => {
      out.write(chunk)
      const all = (rest + chunk.toString()).split('\n')
      rest = all.pop() ?? ''
      for (const line of all) {
        lines.push(line)
        if (/^(\s*\| )?(FAIL {2}|DIFFERENT {2})/.test(line)) console.log(`  [${name}] ${line.slice(0, 220)}`)
      }
    }
    child.stdout.on('data', take)
    child.stderr.on('data', take)
    child.on('close', (code) => {
      if (rest) lines.push(rest)
      out.end(() => done({ name, code, ms: Date.now() - t, lines, log }))
    })
  })
}

const jobsStarted = Date.now()
const running = new Map()
const heartbeat = setInterval(() => {
  if (running.size) console.log(`  … ${[...running.keys()].join(', ')} still running (${minutes(Date.now() - jobsStarted)})`)
}, 120_000)
/** @param {Promise<{ name: string, code: number | null, ms: number, lines: string[], log: string }>} p @param {string} name */
const track = (p, name) => {
  running.set(name, true)
  return p.then((r) => {
    running.delete(name)
    console.log(`  ${name} done: exit ${r.code} (${minutes(r.ms)})`)
    return r
  })
}
const node = process.execPath
const [parity, checks, exportsRun] = await Promise.all([
  track(job('parity', [node, 'scripts/parity.mjs']), 'parity'),
  track(job('checks', [node, 'scripts/browser-checks.mjs', ...(args.checks === 'lanes' ? ['--lanes'] : [])]), 'checks'),
  track(job('exports', [node, 'scripts/export-baseline.mjs', '--compare', args.exportsDir, '--raw'], { PORTAL_PORT_OFFSET: EXPORTS_OFFSET }), 'exports'),
])
clearInterval(heartbeat)
timings.sideBySide = Date.now() - jobsStarted
for (const r of [parity, checks, exportsRun]) timings[r.name] = r.ms
say(`side by side: ${minutes(timings.sideBySide)} (parity ${minutes(parity.ms)}, checks ${minutes(checks.ms)}, exports ${minutes(exportsRun.ms)})`)

// ---- 4. the guards ----------------------------------------------------------------------------------------------
const lastLine = (/** @type {string[]} */ lines) => [...lines].reverse().find((l) => l.trim()) ?? ''
/** @type {{ job: string, why: string, rerun: boolean }[]} */
const reds = []

// Parity: its own verdict, then the six records, each from this run and equal to its saved one.
{
  const last = lastLine(parity.lines)
  const ok = parity.code === 0 && last.startsWith('PASS:')
  say(`${ok ? 'PASS' : 'FAIL'}  parity: exit ${parity.code}: ${last.slice(0, 200)}`)
  if (!ok) reds.push({ job: 'parity', why: `exit ${parity.code}`, rerun: true })
  const records = recordsFresh(parityRecords(PORTAL), started)
  for (const r of records) say(`${r.ok ? 'PASS' : 'FAIL'}  record ${r.name}: ${r.why}`)
  // A record that differs fails parity itself, so it is rerun with it; one not written by this run is the wrapper's.
  for (const r of records.filter((x) => !x.ok)) reds.push({ job: 'parity', why: `record ${r.name}: ${r.why}`, rerun: ok === false })
}

// Checks: their own verdict, then the verdict list against the serial run's.
/** @type {string[]} */
const failedScripts = []
{
  const last = lastLine(checks.lines)
  const ok = checks.code === 0 && last === 'ALL PASS'
  say(`${ok ? 'PASS' : 'FAIL'}  checks: exit ${checks.code}: ${last.slice(0, 200)}`)
  // The script-level verdicts that failed (browser-checks prints "FAIL  <script> (scripts/…)"), and its own checks.
  for (const line of checks.lines) {
    const m = /^FAIL {2}(\S+)/.exec(line)
    // "FAIL  lanes: …" is a guard of the lanes run, not a check: it is red outright, with no rerun alone.
    if (!m || m[1] === 'lanes:') continue
    // A script's name selects that script alone; one of browser-checks.mjs's own checks is selected by its first word.
    const name = /** @type {string} */ (m[1])
    if (!failedScripts.includes(name)) failedScripts.push(name)
  }
  if (!ok) reds.push({ job: 'checks', why: `exit ${checks.code}; failed: ${failedScripts.join(', ') || 'none named'}`, rerun: failedScripts.length > 0 })
  const fresh = existsSync(VERDICTS.latest) && statSync(VERDICTS.latest).mtimeMs >= started
  if (!existsSync(VERDICTS.base)) {
    say(`FAIL  verdict list: none saved at ${rel(VERDICTS.base)}; save one from a serial run: CHECKS_VERDICTS_SAVE=1 npm run checks`)
    reds.push({ job: 'checks', why: 'no saved verdict list', rerun: false })
  } else if (!fresh) {
    say(`FAIL  verdict list: ${rel(VERDICTS.latest)} was not written by this run`)
    reds.push({ job: 'checks', why: 'verdict list not written by this run', rerun: false })
  } else {
    const c = compareVerdicts(readFileSync(VERDICTS.base, 'utf8'), readFileSync(VERDICTS.latest, 'utf8'))
    const counts = Object.entries(c.counts).map(([s, n]) => `${s} ${n.PASS}/${n.FAIL}/${n.SKIP}`).join(', ')
    say(`${c.diff.length ? 'FAIL' : 'PASS'}  verdict list equals the serial run's, name for name (PASS/FAIL/SKIP: ${counts})`)
    for (const d of c.diff.slice(0, 10)) say(`   ${d.replace(/\n/g, '\n   ')}`)
    // Only statuses differ: the checks that failed, rerun alone with them. A name lost, added or renamed: red outright.
    if (c.diff.length) reds.push({ job: 'checks', why: `verdict list: ${c.diff.length} lines differ${c.namesDiffer ? ', names among them' : ', statuses only'}`, rerun: !c.namesDiffer && failedScripts.length > 0 })
  }
}

// Exports: its own verdict, and every file byte-equal.
{
  const last = lastLine(exportsRun.lines)
  let files = 0
  let raw = 0
  for (const line of exportsRun.lines) {
    const m = /^(svg|png|csv): (\d+) of (\d+) pass, (\d+) byte-equal/i.exec(line)
    if (m) {
      files += Number(m[3])
      raw += Number(m[4])
    }
  }
  const ok = exportsRun.code === 0 && last === 'ALL PASS' && files > 0 && raw === files
  say(`${ok ? 'PASS' : 'FAIL'}  exports: exit ${exportsRun.code}, ${raw} of ${files} byte-equal (${rel(args.exportsDir)}, --raw)`)
  if (!ok) reds.push({ job: 'exports', why: `exit ${exportsRun.code}, ${raw} of ${files} byte-equal`, rerun: true })
}

// ---- 5. a red side by side is run again alone -----------------------------------------------------------------------
/** @type {{ what: string, code: number | null, ms: number }[]} */
const reruns = []
if (reds.length) {
  say(`\n${reds.length} red side by side; each job that went red is run again alone, one at a time:`)
  const again = async (/** @type {string} */ what, /** @type {string[]} */ command, /** @type {Record<string, string>} */ env = {}) => {
    const r = await job(`rerun-${what.replace(/[^\w-]+/g, '_')}`, command, env)
    reruns.push({ what, code: r.code, ms: r.ms })
    say(`${r.code === 0 ? 'PASS' : 'FAIL'}  alone: ${what}: exit ${r.code} (${minutes(r.ms)}; ${rel(r.log)})`)
    return r.code === 0
  }
  /** @type {boolean[]} */
  const alone = []
  if (reds.some((r) => r.job === 'parity' && r.rerun)) alone.push(await again('parity', [node, 'scripts/parity.mjs']))
  if (reds.some((r) => r.job === 'checks' && r.rerun)) for (const s of failedScripts) alone.push(await again(`checks ${s}`, [node, 'scripts/browser-checks.mjs', s]))
  if (reds.some((r) => r.job === 'exports' && r.rerun)) alone.push(await again('exports', [node, 'scripts/export-baseline.mjs', '--compare', args.exportsDir, '--raw'], { PORTAL_PORT_OFFSET: EXPORTS_OFFSET }))
  const structural = reds.filter((r) => !r.rerun)
  timings.reruns = reruns.reduce((n, r) => n + r.ms, 0)
  timings.total = Date.now() - started
  writeFileSync(join(dir, 'timings.json'), JSON.stringify({ checks: args.checks, minutes: Object.fromEntries(Object.entries(timings).map(([k, v]) => [k, +(v / 60000).toFixed(2)])), reruns }, null, 1) + '\n')
  if (structural.length || alone.some((ok) => !ok)) {
    say(`\nGATES FAIL (${minutes(timings.total)}): ${reds.map((r) => `${r.job}: ${r.why}`).join('; ')}`)
    writeFileSync(join(dir, 'summary.txt'), summary.join('\n') + '\n')
    process.exit(1)
  }
  say(`\nFALSE ALARM (${minutes(timings.total)}): every red side by side passed alone: ${reds.map((r) => `${r.job}: ${r.why}`).join('; ')}. Report it for the scorecard; the side-by-side run is not passed.`)
  writeFileSync(join(dir, 'summary.txt'), summary.join('\n') + '\n')
  process.exit(2)
}

timings.total = Date.now() - started
writeFileSync(join(dir, 'timings.json'), JSON.stringify({ checks: args.checks, minutes: Object.fromEntries(Object.entries(timings).map(([k, v]) => [k, +(v / 60000).toFixed(2)])), reruns }, null, 1) + '\n')
say(`\nGATES PASS (${minutes(timings.total)}): parity, the six records, the checks and their verdict list, the exports`)
writeFileSync(join(dir, 'summary.txt'), summary.join('\n') + '\n')
process.exit(0)
