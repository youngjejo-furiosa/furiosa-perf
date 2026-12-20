// Parity in lanes (tooling task 2; process speed plan, change 4): the five suites of `npm run parity`, split into the
// three lanes of parity-suites.mjs and run side by side, each lane one `parity.mjs --only <its suites>` process on a
// port set of its own (PORTAL_PORT_OFFSET, read by serve() in harness.mjs): lane i on the run's offset + 200 × (i + 1).
// It does not build: run `npm run build && npm run site && npm run site:six` first (`npm run gates` does).
//
//   node scripts/parity-lanes.mjs            every lane, side by side: a full run
//   node scripts/parity-lanes.mjs --lane 3   one lane alone (a planted fault on a single lane); not a full run
//
// Each lane writes the records of its suites as a serial run does (under PORTAL_RUN_OUT, the folder of `npm run
// gates`' parity job), so the six records are compared line for line with the saved ones as before, and a link compared
// twice while another is never compared changes its suite's record. The rule "a full run runs every suite" is held here,
// across the lanes (parity.mjs holds it only for a serial run):
//   parity lanes: every suite in exactly one lane, each lane on a set of its own   the plan, before anything runs;
//               no lane on the run's own set or on the fixed set the records were saved on, so a port in a compared
//               value shows as a difference from the saved record
//   parity lanes: lane N ran the suites planned for it                             what each lane said it ran
//   parity lanes: a full run runs every suite                                      each suite run once, across lanes
// and each lane must pass (exit 0, its last line "PASS:"). Each lane's output is printed whole when it ends. The last
// line is a serial run's: "PASS: no unexpected difference on …" with the suites in the serial order, or "FAIL: …".
// PARITY_RECORD_SAVE is refused: records are saved from a serial run only.
//
// Under CHECKS_VERDICT_IDS=1 (a planted run) each guard that fails prints its identity, and a lane ended by a signal or
// red without its "FAIL:" line prints a diagnostic (gate-lib.mjs verdictOf).
import { spawn } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { diagnosticLine, isMachineLine, verdictIdLine } from './gate-lib.mjs'
import { fullPassLine, laneOffset, PARITY_LANES, PARITY_SUITES, parityLanesProblems, suitesRun } from './parity-suites.mjs'
import { portOffset } from './ports.mjs'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ids = process.env['CHECKS_VERDICT_IDS'] === '1'
const minutes = (/** @type {number} */ ms) => `${(ms / 60000).toFixed(1)} min`

let failed = 0
/** A guard's verdict: a PASS or FAIL line, and a failed guard's identity under CHECKS_VERDICT_IDS=1. @param {string} name @param {boolean} ok @param {string} saw */
const verdict = (name, ok, saw) => {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  parity lanes: ${name}: ${saw}`)
  if (ids && !ok) console.log(verdictIdLine('FAIL', `parity lanes: ${name}`))
}
/** A runner's own failure: a FAIL line, and a diagnostic. @param {string} name @param {string} saw */
const diagnostic = (name, saw) => {
  failed++
  console.log(`FAIL  parity lanes: ${name}: ${saw}`)
  if (ids) console.log(diagnosticLine(`parity lanes: ${name}`))
}

const argv = process.argv.slice(2)
let one = /** @type {number | undefined} */ (undefined)
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--lane' && /^\d+$/.test(argv[i + 1] ?? '')) one = Number(argv[++i])
  else {
    console.error(`parity-lanes: unknown argument ${argv[i]} (--lane <n>, from 1 to ${PARITY_LANES.length})`)
    process.exit(1)
  }
}
if (one !== undefined && (one < 1 || one > PARITY_LANES.length)) {
  console.error(`parity-lanes: --lane takes 1 to ${PARITY_LANES.length}`)
  process.exit(1)
}
if ((process.env['PARITY_RECORD_SAVE'] ?? '') !== '') {
  diagnostic('refused', 'PARITY_RECORD_SAVE is set; records are saved from a serial run only (PARITY_RECORD_SAVE=1 npm run parity)')
  console.log('\nFAIL: refused')
  process.exit(1)
}

const base = portOffset(process.env)
const offsets = PARITY_LANES.map((_, i) => laneOffset(base, i))
{
  /** @type {string[]} */
  const problems = parityLanesProblems(PARITY_LANES, offsets, base)
  for (const o of offsets) {
    try {
      portOffset({ PORTAL_PORT_OFFSET: String(o) })
    } catch (e) {
      problems.push(e instanceof Error ? e.message : String(e))
    }
  }
  verdict('every suite in exactly one lane, each lane on a set of its own', problems.length === 0, problems.length ? problems.join('; ') : PARITY_LANES.map((l, i) => `lane ${i + 1}: ${l.join(', ')} on offset ${offsets[i]}`).join(' | '))
  if (problems.length) {
    console.log(`\nFAIL: ${failed} parity lane guards failed before any lane ran`)
    process.exit(1)
  }
}

/** @type {Set<import('node:child_process').ChildProcess>} */
const children = new Set()
const killAll = () => {
  for (const c of children) c.kill('SIGTERM')
}
process.on('exit', killAll)
for (const s of /** @type {const} */ (['SIGINT', 'SIGTERM'])) {
  process.on(s, () => {
    killAll()
    process.exit(130)
  })
}

/**
 * One lane: `parity.mjs --only <suites>` on its offset; its output printed whole when it ends.
 * @param {number} i from 0
 * @returns {Promise<{ i: number, suites: readonly string[], offset: number, code: number | null, signal: string | null, lines: string[], ms: number }>}
 */
const lane = (i) =>
  new Promise((done) => {
    const suites = /** @type {readonly string[]} */ (PARITY_LANES[i])
    const offset = /** @type {number} */ (offsets[i])
    const t = Date.now()
    /** @type {string[]} */
    const lines = []
    const child = spawn(process.execPath, [join(PORTAL, 'scripts', 'parity.mjs'), '--only', suites.join(',')], { cwd: PORTAL, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PORTAL_PORT_OFFSET: String(offset) } })
    children.add(child)
    const take = (/** @type {NodeJS.ReadableStream} */ stream) => {
      let rest = ''
      stream.on('data', (/** @type {Buffer} */ chunk) => {
        const all = (rest + chunk.toString()).split('\n')
        rest = all.pop() ?? ''
        lines.push(...all)
      })
      stream.on('end', () => {
        if (rest) lines.push(rest)
      })
    }
    take(child.stdout)
    take(child.stderr)
    child.on('error', (e) => lines.push(`parity-lanes: lane ${i + 1} could not start: ${e.message}`))
    child.on('close', (code, signal) => {
      children.delete(child)
      const ms = Date.now() - t
      const shown = lines.map((l) => (isMachineLine(l.trim()) ? (ids ? l.trim() : null) : `  | ${l}`)).filter((l) => l !== null)
      console.log([`\n---- lane ${i + 1}: ${suites.join(', ')} (node scripts/parity.mjs --only ${suites.join(',')}, offset ${offset})`, ...shown, `  (lane ${i + 1}: ${minutes(ms)})`].join('\n'))
      done({ i, suites, offset, code, signal, lines, ms })
    })
  })

const which = one === undefined ? PARITY_LANES.map((_, i) => i) : [one - 1]
console.log(`parity lanes: ${which.map((i) => `lane ${i + 1} (${PARITY_LANES[i]?.join(', ')}, offset ${offsets[i]})`).join(', ')}${one === undefined ? ', side by side' : ', alone: not a full run'}`)
const results = await Promise.all(which.map(lane))

/** @type {{ suite: string, text: string }[]} */
const said = []
for (const r of results) {
  const ran = suitesRun(r.lines)
  said.push(...ran)
  const last = [...r.lines].reverse().find((l) => l.trim() && !isMachineLine(l.trim())) ?? ''
  verdict(`lane ${r.i + 1} ran the suites planned for it`, ran.map((x) => x.suite).join(',') === r.suites.join(','), `planned ${r.suites.join(', ')}; ran ${ran.map((x) => x.suite).join(', ') || 'none'}`)
  const passed = r.code === 0 && last.startsWith('PASS:')
  // A lane's red is its own suites' (their DIFFERENT lines carry their identities); a lane that ended by a signal, or
  // red without parity's own "FAIL:" line, is a runner's failure.
  if (r.code === null || r.signal) diagnostic(`lane ${r.i + 1} ran to its end`, `ended by ${r.signal ?? 'a signal'}`)
  else if (!passed && !last.startsWith('FAIL:')) diagnostic(`lane ${r.i + 1} ran to its end`, `exit ${r.code}, its last line: ${last.slice(0, 160)}`)
  else {
    if (!passed) failed++
    console.log(`${passed ? 'PASS' : 'FAIL'}  parity lanes: lane ${r.i + 1} passed: exit ${r.code}, ${minutes(r.ms)} on offset ${r.offset}: ${last.slice(0, 200)}`)
  }
}
console.log(`parity lanes, times: ${results.map((r) => `lane ${r.i + 1} (${r.suites.join(', ')}) ${minutes(r.ms)}`).join(', ')}`)

if (one === undefined) {
  const counts = PARITY_SUITES.map((s) => [s, said.filter((x) => x.suite === s).length])
  const off = counts.filter(([, n]) => n !== 1)
  verdict('a full run runs every suite', off.length === 0, off.length ? off.map(([s, n]) => `${s} ran ${n} times`).join(', ') : `${PARITY_SUITES.join(', ')}, once each`)
  const line = fullPassLine(said)
  console.log(failed || !line ? `\nFAIL: ${failed} parity lanes or lane guards failed` : `\n${line}`)
} else {
  console.log(failed ? `\nFAIL: lane ${one} or its guards failed` : `\nPASS: no unexpected difference on ${said.map((x) => x.text).join(', ')} (lane ${one} alone, not a full run)`)
}
// The exit code, not process.exit(): a lane prints more than a pipe holds (64 KiB), and process.exit() would end the
// process before the rest reached the reader, the verdicts after the lanes with it (tooling task 2, seen on a plant).
process.exitCode = failed ? 1 : 0
