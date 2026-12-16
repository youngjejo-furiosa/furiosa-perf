// The gate machinery's pure parts (tooling task 1; plans/process-speed-plan.md in the orchestration folder, changes 1
// to 3, and the stale-site guard of reports/fr1-edge-blind.md, section 4). Nothing here opens a browser or a port.
//
//   siteStaleness     serve() refuses an assembled site that is not this build of this source
//   verdictList       every check verdict's name, per script: the list a lanes run must equal (change 3)
//   lanesProblems     every check script in exactly one lane (change 3)
//   plantText …       the planted-fault script's steps (change 1, scripts/plant.mjs)
//   conditionsLine    the test conditions every full run prints first (change 1)
//   recordsFresh      the six parity records, written by this run and equal to the saved ones (change 2)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { diffLines } from './fact-record.mjs'
import { SETS } from './site-sets.mjs'

// ---- the stale-site guard ---------------------------------------------------------------------------------------
// A failed build leaves the last site in place without a word, and every check served from it then tests the old
// code: a planted fault that never compiled read green that way (fr1-edge-blind.md). So `serve()` asks this first.

/** What the bundle is built from, besides src/ (test files apart). */
const SOURCE_FILES = ['index.html', 'vite.config.ts']
const isTest = (/** @type {string} */ name) => /\.test\.[cm]?[jt]sx?$/.test(name)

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
 * site). Refused: no build; a dist/ older than the newest source file; a site whose built files are not dist's bytes;
 * a site older than dist/.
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

// ---- the verdict list (change 3's guard) ------------------------------------------------------------------------
// Every check prints "PASS  ", "FAIL  " or "SKIP  ", the check's name, then ": " and what it saw. The list keeps the
// script, the status and the name (what comes before the first ": "); a lanes run must equal the list a serial run
// saved, name for name, so a script left out, a lane that died, a verdict no longer printed or a FAIL all differ.

const VERDICT = /^(PASS|FAIL|SKIP) {2}(.*)$/

/**
 * @param {readonly { script: string, lines: readonly string[] }[]} groups each script's own output lines, in its order
 * @returns {string[]} one `script\tSTATUS\tname` line per verdict
 */
export function verdictList(groups) {
  /** @type {string[]} */
  const out = []
  for (const g of groups) {
    for (const line of g.lines) {
      const m = VERDICT.exec(line)
      if (!m) continue
      const rest = /** @type {string} */ (m[2])
      const at = rest.indexOf(': ')
      out.push(`${g.script}\t${m[1]}\t${(at >= 0 ? rest.slice(0, at) : rest).replace(/\t/g, ' ')}`)
    }
  }
  return out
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
    if (!e.isFile()) continue
    const n = readFileSync(join(dir, e.name), 'utf8').split(needle).length - 1
    if (n) {
      hits += n
      files.push(e.name)
    }
  }
  return { hits, files: files.sort() }
}

/**
 * A planted run's verdict from the check's exit code. A check that passes with the fault in place cannot see it.
 * @param {number | null} exit
 */
export function verdictOf(exit) {
  return exit === 0
    ? { code: 1, word: 'STAYED GREEN', text: 'STAYED GREEN: the check passed with the fault in place, so it cannot see this fault' }
    : { code: 0, word: 'RED', text: `RED as planted: the check failed (exit ${exit ?? 'by a signal'})` }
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
 * The six saved records a full `npm run parity` must equal line for line, with the latest each run writes.
 * @param {string} portal
 * @returns {{ name: string, base: string, latest: string }[]}
 */
export function parityRecords(portal) {
  const p = (/** @type {string} */ f) => join(portal, '.local', 'parity', f)
  return [
    { name: 'Run details', base: p('run-details-facts.txt'), latest: p('run-details-facts.latest.txt') },
    { name: 'Explorer', base: p('explorer-facts.txt'), latest: p('explorer-facts.latest.txt') },
    { name: 'RNGD vs GPU', base: p('summary-facts.txt'), latest: p('summary-facts.latest.txt') },
    { name: 'Data', base: p('data-facts.txt'), latest: p('data-facts.latest.txt') },
    { name: 'Releases main', base: p('releases-facts.main.txt'), latest: p('releases-facts.main.latest.txt') },
    { name: 'Releases six', base: p('releases-facts.six.txt'), latest: p('releases-facts.six.latest.txt') },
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
