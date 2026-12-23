// The gate machinery's pure parts (tooling task 1; plans/process-speed-plan.md in the orchestration folder, changes 1
// to 3, and the stale-site guard of reports/fr1-edge-blind.md, section 4). Nothing here opens a browser or a port.
//
//   siteStaleness     serve() refuses an assembled site that is not this build of this source
//   verdictList       every check verdict's name, per script: the list a lanes run must equal (change 3)
//   lanesProblems     every check script in exactly one lane (change 3)
//   plantText …       the planted-fault script's steps (change 1, scripts/plant.mjs)
//   conditionsLine    the test conditions every full run prints first (change 1)
//   recordsFresh      the six parity records, written by this run and equal to the saved ones (change 2)
//
// Tooling task 1b (the Codex review of tooling task 1, its 12 findings): the verdict list is made of each verdict's
// whole name, printed apart from what the check saw (#3); a planted run is red only on a failed verdict (#4); the stale
// guard compares the build's list of inputs with the tree (#9); and the gates' own rules: no save mode (#1, #2), a rerun
// judged as the first run was (#7), and the exports' whole baseline compared file by file (#12).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { BUILD_INPUTS_FILE, buildInputs, inputsChanged, isTest } from './build-inputs.mjs'
import { diffLines } from './fact-record.mjs'
import { SETS } from './site-sets.mjs'

// ---- the stale-site guard ---------------------------------------------------------------------------------------
// A failed build leaves the last site in place without a word, and every check served from it then tests the old
// code: a planted fault that never compiled read green that way (fr1-edge-blind.md). So `serve()` asks this first.

/** What the bundle is built from, besides src/ (test files apart), as far as times and plants go. */
const SOURCE_FILES = ['index.html', 'vite.config.ts']

/**
 * Whether a folder is a site `npm run site` assembles from dist/: any `site-*` folder directly under .local/ but the
 * two old sites, which the old viewer's report command builds (site-sets.mjs siteTarget allows no other).
 * @param {string} portal @param {string} folder
 */
export function isAssembledSite(portal, folder) {
  const f = resolve(folder)
  if (dirname(f) !== join(portal, '.local') || !basename(f).startsWith('site-')) return false
  return f !== join(portal, SETS.main.old) && f !== join(portal, SETS.six.old)
}

/**
 * The newest file the bundle is built from: under src/ (no test file) and SOURCE_FILES.
 * @param {string} portal
 * @returns {{ file: string, mtimeMs: number } | null}
 */
function newestSource(portal) {
  /** @type {{ file: string, mtimeMs: number } | null} */
  let newest = null
  const consider = (/** @type {string} */ file) => {
    const m = statSync(file).mtimeMs
    if (!newest || m > newest.mtimeMs) newest = { file, mtimeMs: m }
  }
  const walk = (/** @type {string} */ dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.isFile() && !isTest(e.name)) consider(p)
    }
  }
  if (existsSync(join(portal, 'src'))) walk(join(portal, 'src'))
  for (const f of SOURCE_FILES) if (existsSync(join(portal, f))) consider(join(portal, f))
  return newest
}

/**
 * Why an assembled site must not be served, or null when it may be (and for any folder that is not an assembled
 * site). Refused: no build; a dist/ older than the newest source file; a build with no list of its inputs, or whose
 * list is not the tree's (a source file deleted, added, or replaced with its old time kept: build-inputs.mjs, #9); a
 * site whose built files are not dist's bytes; a site older than dist/.
 * @param {string} portal @param {string} folder
 * @returns {string | null}
 */
export function siteStaleness(portal, folder) {
  if (!isAssembledSite(portal, folder)) return null
  const site = resolve(folder)
  const name = relative(portal, site)
  const again = basename(site) === basename(SETS.six.new) ? 'npm run build && npm run site:six' : 'npm run build && npm run site'
  const dist = join(portal, 'dist')
  const distIndex = join(dist, 'index.html')
  if (!existsSync(distIndex)) return `stale site ${name}: no dist/index.html, so nothing says what it was built from; run \`${again}\``
  const built = statSync(distIndex).mtimeMs
  const source = newestSource(portal)
  if (source && source.mtimeMs > built) {
    return `stale site ${name}: dist/ was built before ${relative(portal, source.file)} last changed (${new Date(source.mtimeMs).toISOString()} after ${new Date(built).toISOString()}), so it may not hold that change; run \`${again}\` and check the build's exit code`
  }
  const listFile = join(dist, BUILD_INPUTS_FILE)
  if (!existsSync(listFile)) return `stale site ${name}: dist/ has no ${BUILD_INPUTS_FILE}, so nothing says what it was built from; run \`${again}\``
  const changed = inputsChanged(readFileSync(listFile, 'utf8'), buildInputs(portal))
  if (changed.length) {
    return `stale site ${name}: the source is not what dist/ was built from (${changed.slice(0, 6).join(', ')}${changed.length > 6 ? `, and ${changed.length - 6} more` : ''}); run \`${again}\` and check the build's exit code`
  }
  for (const e of readdirSync(dist, { withFileTypes: true })) {
    if (!e.isFile()) continue
    const copy = join(site, e.name)
    if (!existsSync(copy) || !readFileSync(copy).equals(readFileSync(join(dist, e.name)))) {
      return `stale site ${name}: its ${e.name} is not dist's (assembled from another build, or not at all); run \`${again}\``
    }
  }
  const siteIndex = join(site, 'index.html')
  if (statSync(siteIndex).mtimeMs < built) return `stale site ${name}: older than dist/ (built again, not assembled again); run \`${again}\``
  return null
}

// ---- the verdict list (change 3's guard; tooling task 1b, #3) --------------------------------------------------
// Every check prints "PASS  ", "FAIL  " or "SKIP  ", the check's name, then ": " and what it saw, for a reader. A name
// may hold ": " itself, so the line cannot say where the name ends: tooling task 1 cut it at the first ": " and the
// saved list of 814 verdicts held 540 distinct lines. So under CHECKS_VERDICT_IDS=1 (browser-checks.mjs sets it for
// the scripts it runs) each verdict is printed again as its identity, `@@verdict {"status":…,"name":…}` (harness.mjs
// printVerdict), and the list is made of those: the script, the status and the whole name. A verdict line printed
// without its identity makes the list differ in names, so a check that bypasses printVerdict cannot pass unseen.

const VERDICT = /^(PASS|FAIL|SKIP) {2}/
const VERDICT_ID = /^@@verdict (\{.*\})$/
const DIAGNOSTIC = /^@@diagnostic (\{.*\})$/

/**
 * The identity line of one verdict (harness.mjs printVerdict prints it under CHECKS_VERDICT_IDS=1). A unit test's also
 * names its file (vitest-verdicts.mjs; tooling 3, Codex #10 of slice 6: two files can hold a test of the same name).
 * @param {'PASS' | 'FAIL' | 'SKIP'} status @param {string} name @param {string} [file]
 */
export const verdictIdLine = (status, name, file) => `@@verdict ${JSON.stringify(file === undefined ? { status, name } : { status, name, file })}`

/** Whether a line is a verdict's identity line, kept out of what a reader is shown. @param {string} line */
export const isVerdictId = (line) => VERDICT_ID.test(line)

// ---- diagnostics (tooling task 2; the Codex review of tooling task 1b, #4, #13, #14, #18) -------------------------
// A runner's or the machine's own failure is not a check's: "none ran", a nested script ended before its first
// assertion, a server that could not bind, a set's pass that crashed, a gate run refused. Each prints its FAIL or
// DIFFERENT line for a reader as before, and under CHECKS_VERDICT_IDS=1 a `@@diagnostic {"name":…}` line beside it
// (harness.mjs printDiagnostic, diagnosticOf). A planted run is red only on a failed assertion's identity line, and any
// diagnostic makes it prove nothing (verdictOf).

/** The machine line of one diagnostic. @param {string} name */
export const diagnosticLine = (name) => `@@diagnostic ${JSON.stringify({ name })}`

/** Whether a line is a diagnostic's machine line. @param {string} line */
export const isDiagnostic = (line) => DIAGNOSTIC.test(line)

/** Whether a line is one of the two machine lines, never shown to a reader. @param {string} line */
export const isMachineLine = (line) => VERDICT_ID.test(line) || DIAGNOSTIC.test(line)

/** Whether a line is a failed assertion's identity line. @param {string} line */
export function isFailedId(line) {
  const m = VERDICT_ID.exec(line.trim())
  if (!m) return false
  try {
    return JSON.parse(/** @type {string} */ (m[1])).status === 'FAIL'
  } catch {
    return false
  }
}

/**
 * Ends the process with `code` once everything written to stdout and stderr has left it (tooling task 2b; the Codex
 * review of tooling task 2, #23). process.exit() right after a large write into a pipe ends the process with the
 * write still queued (stdout to a pipe is asynchronous on macOS): a script that printed 2 MB and then its diagnostic
 * lost the diagnostic, and a plant read red. So the exit code is set first, the streams are waited on until nothing is
 * queued, and only then is the process ended (the browser, servers or timers a script may leave would keep it alive).
 * @param {number} code
 * @returns {Promise<never>}
 */
export async function exitWhenFlushed(code) {
  process.exitCode = code
  const drained = (/** @type {NodeJS.WriteStream} */ s) =>
    new Promise((done) => {
      const look = () => (s.destroyed || s.writableLength === 0 ? done(undefined) : setTimeout(look, 5))
      look()
    })
  await Promise.all([drained(process.stdout), drained(process.stderr)])
  process.exit(code)
}

/**
 * @param {readonly { script: string, lines: readonly string[] }[]} groups each script's own output lines, in its order
 * @returns {string[]} one `script\tSTATUS\tname` line per verdict, and a `script\tUNNAMED\t…` line for a script that
 *   printed verdict lines without their identity
 */
export function verdictList(groups) {
  /** @type {string[]} */
  const out = []
  for (const g of groups) {
    let printed = 0
    let named = 0
    for (const line of g.lines) {
      if (VERDICT.test(line)) printed++
      const d = DIAGNOSTIC.exec(line)
      if (d) {
        // A runner's own failure in the list: never a name a serial run saved, so the list differs in names.
        named++
        out.push(`${g.script}\tDIAGNOSTIC\t${String(JSON.parse(/** @type {string} */ (d[1])).name).replace(/[\t\n]+/g, ' ')}`)
        continue
      }
      const m = VERDICT_ID.exec(line)
      if (!m) continue
      const v = JSON.parse(/** @type {string} */ (m[1]))
      named++
      out.push(`${g.script}\t${v.status}\t${String(v.name).replace(/[\t\n]+/g, ' ')}`)
    }
    if (printed !== named) out.push(`${g.script}\tUNNAMED\t${printed} verdict lines printed, ${named} with their identity: print verdicts through printVerdict (harness.mjs)`)
  }
  return out
}

/**
 * The verdicts a list holds more than once in one script, by name: a list with any cannot tell them apart, so it is
 * not saved (browser-checks.mjs) and a check's name must be made distinct first.
 * @param {readonly string[]} list
 * @returns {string[]} `script\tname (n times)`
 */
export function repeatedVerdicts(list) {
  /** @type {Map<string, number>} */
  const seen = new Map()
  for (const line of list) {
    const [script, , ...name] = line.split('\t')
    const key = `${script}\t${name.join('\t')}`
    seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  return [...seen].filter(([, n]) => n > 1).map(([k, n]) => `${k} (${n} times)`)
}

/**
 * The saved list against the latest: the lines that differ (fact-record.mjs diffLines), the latest's counts, and
 * whether the names differ (a verdict lost, added, repeated or renamed) or only statuses do (a check that failed).
 * @param {string} saved @param {string} latest
 */
export function compareVerdicts(saved, latest) {
  /** @type {Record<string, { PASS: number, FAIL: number, SKIP: number }>} */
  const counts = {}
  for (const line of latest.split('\n')) {
    const [script, status] = line.split('\t')
    if (!script || (status !== 'PASS' && status !== 'FAIL' && status !== 'SKIP')) continue
    const c = (counts[script] ??= { PASS: 0, FAIL: 0, SKIP: 0 })
    c[status]++
  }
  const names = (/** @type {string} */ t) => t.split('\n').map((l) => l.replace(/\t(PASS|FAIL|SKIP)\t/, '\t'))
  const a = names(saved)
  const b = names(latest)
  const namesDiffer = a.length !== b.length || a.some((x, i) => x !== b[i])
  return { diff: saved === latest ? [] : diffLines(saved, latest), counts, namesDiffer }
}

/**
 * Whether a rerun alone retested what failed side by side, and passed it (tooling task 1b, #7): every verdict the
 * side-by-side list failed under this selector (a script's name, or the start of browser-checks' own checks' names)
 * is in the rerun's list as PASS; nothing in the rerun's list failed, was skipped or printed unnamed; and a script
 * rerun whole gives the saved list's lines for it, name for name. Returns what is wrong; none is a rerun that counts.
 * @param {{ selector: string, saved: string, sideBySide: string, rerun: string | null, scripts: readonly string[] }} o
 * @returns {string[]}
 */
export function rerunProblems(o) {
  if (o.rerun === null) return ['the rerun wrote no verdict list']
  const lines = (/** @type {string} */ t) => t.split('\n').filter(Boolean)
  const parse = (/** @type {string} */ l) => {
    const [script = '', status = '', ...name] = l.split('\t')
    return { script, status, name: name.join('\t') }
  }
  const picked = (/** @type {{ script: string, name: string }} */ v) => v.script === o.selector || (v.script === 'browser-checks' && v.name.startsWith(o.selector))
  const rerun = lines(o.rerun).map(parse)
  /** @type {string[]} */
  const out = []
  for (const v of rerun) if (v.status !== 'PASS') out.push(`${v.script} ${v.status} ${v.name.slice(0, 160)}`)
  const passed = new Set(rerun.filter((v) => v.status === 'PASS').map((v) => `${v.script}\t${v.name}`))
  for (const v of lines(o.sideBySide).map(parse).filter((x) => x.status === 'FAIL' && picked(x))) {
    if (!passed.has(`${v.script}\t${v.name}`)) out.push(`not retested and passed: ${v.script} ${v.name.slice(0, 160)}`)
  }
  if (o.scripts.includes(o.selector)) {
    const want = lines(o.saved).filter((l) => l.startsWith(`${o.selector}\t`))
    const got = lines(o.rerun).filter((l) => l.startsWith(`${o.selector}\t`))
    if (want.join('\n') !== got.join('\n')) out.push(`${o.selector}: ${diffLines(want.join('\n') + '\n', got.join('\n') + '\n').length} lines differ from the saved list`)
  }
  return out
}

/**
 * What several tries at a check watched frame by frame add up to: FAIL when any try saw a fault, sampled well or not;
 * PASS when one try saw none and was sampled well enough to have seen it; SKIP when every try saw none and none was.
 * @param {readonly { ok: boolean, sampled: boolean }[]} tries
 * @returns {'PASS' | 'FAIL' | 'SKIP'}
 */
export function sampledOutcome(tries) {
  if (tries.some((t) => !t.ok)) return 'FAIL'
  return tries.some((t) => t.sampled) ? 'PASS' : 'SKIP'
}

// ---- the lanes (change 3) ---------------------------------------------------------------------------------------

/**
 * What is wrong with a lane plan: a script in no lane or in two, a name that is no script, an empty lane.
 * @param {readonly string[]} scripts @param {readonly (readonly string[])[]} lanes
 */
export function lanesProblems(scripts, lanes) {
  /** @type {string[]} */
  const out = []
  /** @type {Map<string, number>} */
  const seen = new Map()
  for (const lane of lanes) for (const s of lane) seen.set(s, (seen.get(s) ?? 0) + 1)
  for (const s of scripts) {
    const n = seen.get(s) ?? 0
    if (n === 0) out.push(`${s} is in no lane`)
    else if (n > 1) out.push(`${s} is in ${n} lanes`)
  }
  for (const s of seen.keys()) if (!scripts.includes(s)) out.push(`${s} is in a lane but is no check script`)
  lanes.forEach((lane, i) => {
    if (!lane.length) out.push(`lane ${i + 1} is empty`)
  })
  return out
}

// ---- the planted-fault script (change 1) ------------------------------------------------------------------------

/**
 * The file with `find` replaced by `put`, taken literally. Refuses text found nowhere or more than once, and a
 * replacement that changes nothing.
 * @param {string} text @param {string} find @param {string} put
 */
export function plantText(text, find, put) {
  if (find === put) throw new Error('the plant changes nothing: --find and --put are the same')
  const n = find ? text.split(find).length - 1 : 0
  if (n === 0) throw new Error(`the text to plant over is not found: ${JSON.stringify(find)}`)
  if (n > 1) throw new Error(`the text to plant over is found ${n} times; give more of it so it is found once`)
  const at = text.indexOf(find)
  return text.slice(0, at) + put + text.slice(at + find.length)
}

/**
 * What proves a plant compiled: 'page' (src/, index.html, vite.config.ts) goes through the build and must show in the
 * served bundle; 'script' (scripts/) goes through the typecheck. Anything else is refused, and so is a test file.
 * @param {string} portal @param {string} file
 * @returns {'page' | 'script'}
 */
export function plantKind(portal, file) {
  const rel = relative(portal, resolve(portal, file))
  if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`${file}: plants go in src/ or scripts/ (or index.html, vite.config.ts) of this portal`)
  if (isTest(basename(rel))) throw new Error(`${rel} is a test file: plant the fault in the code it tests`)
  if (rel.startsWith(`src${sep}`) || SOURCE_FILES.includes(rel)) return 'page'
  if (rel.startsWith(`scripts${sep}`)) return 'script'
  throw new Error(`${rel}: plants go in src/ or scripts/ (or index.html, vite.config.ts)`)
}

/**
 * How often `needle` occurs in a site's top-level files (the built index.html, script and stylesheet; not data/).
 * @param {string} dir @param {string} needle
 */
export function bundleHits(dir, needle) {
  let hits = 0
  /** @type {string[]} */
  const files = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile() || e.name === BUILD_INPUTS_FILE) continue
    const n = readFileSync(join(dir, e.name), 'utf8').split(needle).length - 1
    if (n) {
      hits += n
      files.push(e.name)
    }
  }
  return { hits, files: files.sort() }
}

/**
 * A planted run's verdict (tooling task 1b, #4; tooling task 2, the Codex review of 1b, #4, #13, #14, #18). plant.mjs
 * runs the check under CHECKS_VERDICT_IDS=1, so every assertion prints its identity line (gate-lib verdictIdLine) and
 * every runner or machine failure a diagnostic line (diagnosticLine). Red only when the check ran to its end, exited
 * non-zero, printed at least one failed assertion's identity, and no diagnostic: a check that could not start, was
 * killed, ended red on a runner's diagnostic ("none ran", a nested script ended before its first assertion, a server
 * that could not bind, a gate run refused) or with no failed assertion at all (a crash, a bad argument) proves nothing
 * about the plant (exit 5), even when assertions failed beside the diagnostic, since they may have failed because of
 * it. A FAIL or DIFFERENT line printed without its identity does not count. A check that passes with the fault in place
 * cannot see it.
 *
 * Tooling 3 (Codex #11 of slice 6): red is the named target's failure, not any failure. `target` is text of the name of
 * the verdict (or verdicts) the plant should turn red, written down before the plant is placed; a verdict is the
 * target's when its name holds that text. Red only when one of the target's verdicts failed. The target's verdicts all
 * passing while another failed (an unrelated test, a time-out elsewhere) is no verdict, not red; a target that named no
 * verdict that ran (misspelled, or not selected) is no verdict too, even on a run that exited 0.
 * @param {{ started: boolean, exit: number | null, signal?: string | null, lines: readonly string[] }} r
 * @param {string} target
 */
export function verdictOf(r, target) {
  if (typeof target !== 'string' || !target.trim()) throw new Error('verdictOf: name the target, the verdict the plant should turn red')
  if (!r.started) return { code: 5, word: 'NOT RUN', text: 'NOT RUN: the check could not start, so it proves nothing about the plant' }
  if (r.exit === null || r.signal) return { code: 5, word: 'NOT RUN', text: `NOT RUN: the check was ended by ${r.signal ?? 'a signal'} before it finished, so it proves nothing about the plant` }
  const diagnostics = r.lines.filter((l) => DIAGNOSTIC.test(l.trim())).map((l) => String(JSON.parse(/** @type {string} */ (DIAGNOSTIC.exec(l.trim())?.[1])).name))
  if (diagnostics.length) {
    return { code: 5, word: 'NO VERDICT', text: `NO VERDICT: the run reported ${diagnostics.length} runner or machine failure${diagnostics.length === 1 ? '' : 's'} (the first: ${(diagnostics[0] ?? '').slice(0, 140)}), not the plant seen; rerun it clean` }
  }
  /** @type {{ status: string, name: string }[]} */
  const all = r.lines
    .map((l) => VERDICT_ID.exec(l.trim()))
    .filter((m) => m !== null)
    .map((m) => JSON.parse(/** @type {string} */ (m[1])))
  const failed = all.filter((v) => v.status === 'FAIL')
  const mine = all.filter((v) => String(v.name).includes(target))
  const mineFailed = mine.filter((v) => v.status === 'FAIL')
  const quote = JSON.stringify(target.length > 100 ? `${target.slice(0, 100)}…` : target)
  if (!mine.length) {
    return { code: 5, word: 'NO VERDICT', text: `NO VERDICT: no verdict that ran is named by the target ${quote} (${all.length} verdicts ran, ${failed.length} failed): a misspelled target or one the check did not select; read its log` }
  }
  if (r.exit === 0) {
    if (mineFailed.length) return { code: 5, word: 'NO VERDICT', text: `NO VERDICT: the check exited 0 with the target's verdict failed (${String(mineFailed[0]?.name).slice(0, 140)}): its exit disagrees with its verdicts; read its log` }
    return { code: 1, word: 'STAYED GREEN', text: 'STAYED GREEN: the check passed with the fault in place, so it cannot see this fault' }
  }
  if (!failed.length) return { code: 5, word: 'NO VERDICT', text: `NO VERDICT: the check exited ${r.exit} without one failed assertion (no "@@verdict" FAIL line; plant runs the check under CHECKS_VERDICT_IDS=1): a crash, a refusal or a bad argument, not the plant seen; read its log` }
  if (!mineFailed.length) {
    return { code: 5, word: 'NO VERDICT', text: `NO VERDICT: the target's ${mine.length} verdict${mine.length === 1 ? '' : 's'} passed, and ${failed.length} other${failed.length === 1 ? '' : 's'} failed (the first: ${String(failed[0]?.name).slice(0, 140)}): that failure is not the target's, so it is not the plant seen; read its log` }
  }
  const others = failed.length - mineFailed.length
  return { code: 0, word: 'RED', text: `RED as planted: the target's verdict failed (exit ${r.exit}; ${mineFailed.length} of the target's ${mine.length} failed, the first: ${String(mineFailed[0]?.name).slice(0, 140)}${others ? `; ${others} other failed assertion${others === 1 ? '' : 's'} beside it` : ''})` }
}

// ---- the test conditions line (change 1) ------------------------------------------------------------------------

/**
 * @typedef {{ chrome: string, platform: string, node: string, system: string, overlay: number, classic: number | string,
 *   window: { outer: [number, number], inner: [number, number] }, dpr: number }} Conditions
 * @param {Conditions} c
 */
export function conditionsLine(c) {
  const classic = typeof c.classic === 'number' ? `${c.classic} px` : c.classic
  return [
    `test conditions: Chrome ${c.chrome}`,
    c.platform,
    `Node ${c.node}`,
    `system scroll bars ${c.system}`,
    `overlay gutter ${c.overlay} px`,
    `classic gutter ${classic}`,
    `window ${c.window.outer.join('×')} for a ${c.window.inner.join('×')} view`,
    `dpr ${c.dpr}`,
  ].join(' · ')
}

// ---- the six parity records (change 2's guard) ------------------------------------------------------------------

/**
 * The six saved records a full `npm run parity` must equal line for line, with the latest each run writes: in
 * .local/parity/, or under `out` (a run's PORTAL_RUN_OUT, run-out.mjs), where a run writes its own.
 * @param {string} portal @param {string} [out]
 * @returns {{ name: string, base: string, latest: string }[]}
 */
export function parityRecords(portal, out) {
  const p = (/** @type {string} */ f) => join(portal, '.local', 'parity', f)
  const l = (/** @type {string} */ f) => join(out ?? join(portal, '.local'), 'parity', f)
  return [
    { name: 'Run details', base: p('run-details-facts.txt'), latest: l('run-details-facts.latest.txt') },
    { name: 'Explorer', base: p('explorer-facts.txt'), latest: l('explorer-facts.latest.txt') },
    { name: 'RNGD vs GPU', base: p('summary-facts.txt'), latest: l('summary-facts.latest.txt') },
    { name: 'Data', base: p('data-facts.txt'), latest: l('data-facts.latest.txt') },
    { name: 'Releases main', base: p('releases-facts.main.txt'), latest: l('releases-facts.main.latest.txt') },
    { name: 'Releases six', base: p('releases-facts.six.txt'), latest: l('releases-facts.six.latest.txt') },
  ]
}

const lineCount = (/** @type {string} */ text) => (text === '' ? 0 : text.replace(/\n$/, '').split('\n').length)

/**
 * Each record: written since `sinceMs` (a latest left from an earlier run proves nothing) and equal to its saved one.
 * @param {readonly { name: string, base: string, latest: string }[]} pairs @param {number} sinceMs
 */
export function recordsFresh(pairs, sinceMs) {
  return pairs.map(({ name, base, latest }) => {
    if (!existsSync(latest)) return { name, ok: false, why: `no latest record at ${latest}` }
    if (!existsSync(base)) return { name, ok: false, why: `no saved record at ${base}` }
    if (statSync(latest).mtimeMs < sinceMs) return { name, ok: false, why: `not written by this run (${new Date(statSync(latest).mtimeMs).toISOString()})` }
    const a = readFileSync(base, 'utf8')
    const b = readFileSync(latest, 'utf8')
    if (a !== b) return { name, ok: false, why: `${diffLines(a, b).length} lines differ from the saved record` }
    return { name, ok: true, why: `equal, ${lineCount(a)} lines` }
  })
}

// ---- the gates' own rules (tooling task 1b) ---------------------------------------------------------------------

/** What makes a run save its output as the saved one: never inside the gates (#1, #2). */
export const SAVE_VARIABLES = ['PARITY_RECORD_SAVE', 'CHECKS_VERDICTS_SAVE']

/**
 * Why `npm run gates` refuses to start in this environment: a save mode asked for (#1, #2). A run that compares must
 * never also write what it compares with.
 * @param {Record<string, string | undefined>} env
 * @returns {string[]}
 */
export function gateRefusals(env) {
  return SAVE_VARIABLES.filter((k) => (env[k] ?? '') !== '').map((k) => `${k}=${JSON.stringify(env[k])} is set: the gates compare with the saved records and verdict list and never save them; unset it (save from a serial run: ${k === 'PARITY_RECORD_SAVE' ? 'PARITY_RECORD_SAVE=1 npm run parity' : 'CHECKS_VERDICTS_SAVE=1 npm run checks'})`)
}

/**
 * The environment a gates job runs in: the wrapper's, with no save mode whatever happened above (#1, #2), and the
 * job's own PORTAL_RUN_OUT and PORTAL_PORT_OFFSET.
 * @param {Record<string, string | undefined>} env @param {Record<string, string>} own
 * @returns {Record<string, string>}
 */
export function jobEnv(env, own) {
  /** @type {Record<string, string>} */
  const out = {}
  for (const [k, v] of Object.entries(env)) if (v !== undefined && !SAVE_VARIABLES.includes(k)) out[k] = v
  return { ...out, ...own }
}

/**
 * The export comparison checked by the gates themselves, not by the exporter's summary (#12): every file the baseline's
 * manifest lists is in the run's latest folder with the baseline's bytes (as snapshotted when the run began).
 * @param {readonly { file: string, sha256: string }[]} expected the baseline's files and their hashes
 * @param {string} latestDir the folder the run's exporter wrote
 * @param {(file: string) => string} hash a file's SHA-256
 * @returns {{ ok: boolean, expected: number, equal: number, problems: string[] }}
 */
export function exportsComplete(expected, latestDir, hash) {
  /** @type {string[]} */
  const problems = []
  let equal = 0
  if (!expected.length) problems.push('the baseline lists no file')
  for (const f of expected) {
    const p = join(latestDir, f.file)
    if (!existsSync(p)) problems.push(`${f.file}: not saved by this run`)
    else if (hash(p) !== f.sha256) problems.push(`${f.file}: not byte-equal to the baseline`)
    else equal++
  }
  return { ok: problems.length === 0, expected: expected.length, equal, problems }
}

// ---- a check script's --only ------------------------------------------------------------------------------------------

/**
 * The parts a check script runs: every one, or those `--only` names, which it takes out of `args`. A name it does not have
 * is refused, before any browser is opened: such a run would check nothing. `none` is allowed where asked for: a run for
 * the script's pictures alone (shots.mjs).
 * @param {string[]} args @param {readonly string[]} all @param {{ none?: boolean }} [allow] @returns {readonly string[]}
 */
export function partsAsked(args, all, allow = {}) {
  const at = args.indexOf('--only')
  if (at < 0) return all
  const asked = (args.splice(at, 2)[1] ?? '').split(',')
  if (allow.none && asked.length === 1 && asked[0] === 'none') return []
  const unknown = asked.filter((p) => !all.includes(p))
  if (unknown.length) throw new Error(`--only takes ${all.join(', ')}; got ${unknown.map((p) => p || 'nothing').join(', ')}`)
  return asked
}
