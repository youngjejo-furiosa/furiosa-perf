/// <reference lib="dom" />
// `npm run checks`: what only a browser can show, on the assembled site (.local/site-new; the npm script builds and
// assembles it first). Each check prints PASS or FAIL with what it saw; exit 1 if any fails. A check that cannot run
// on this machine prints SKIP with its reason (classic scroll bars that could not be forced, B2 task 3): it is not a
// pass, and the run ends by listing every SKIP instead of "ALL PASS". Its own server on a
// fixed port and one headless Chrome, both closed on every exit.
//
// The five fixes from the Codex review of slice 1 (task 8), each of which once went red here:
//   1b  a failed index load is asked for again when the address changes, and nothing is fetched twice otherwise; Data
//       (slice 7 task 5) draws its totals asking for no run file, after Run details and opened cold
//   1c  "Copied" belongs to the command that was copied, not to the batch shown after it
//   1d  a page that throws while drawing leaves the shell up, says "Could not load the data", and the next address
//       draws its page again
//   3b  the Shape list has a name
//   4b  a model ID with no break opportunity does not widen the page at 375 px
//   run-panels  Run details' panels: plain cards on the page colour with 16 px titles; each command block's fill differs
//               from its card's, on a batch with both commands recorded (layout B2 task 3, Codex #23)
// The page tabs in the bar (bar v2):
//   tabs-reach  with no page current (Run details) the tabs are still one tab stop, at 1440 and at 375 px
//   tabs-fit    nothing is wider than the window at 375 px, on a page and on Run details
//   tabs-open   picking a tab goes to its page with a new history entry, keeping kw_ keys, and Back returns; Releases
//               (slice 6 task 6) drawn under the one title "Releases", at #releases?kw_rngd=15 with no rewrite
//   tabs-keys   the arrow keys and End open pages along the list, and only the selected tab is a tab stop after; End
//               lands on Data, its title "Data" and its filter card drawn (slice 7 task 5)
//   tabs-once   one set of tabs reaches assistive technology at each width
// The underline tabs' shape (bar v3):
//   tabs-shape  each tab fills the bar (the row under it below 720 px) from top to bottom edge; the current tab's
//               underline lies on that bottom edge, over the one hairline there; a focused tab's ring shows whole
//   tabs-row-ring  at 375 px the row's scroll area, a tab stop of its own, shows its whole ring: not off the window's
//               sides, not under the bar
//
// Explorer (slice 2, plan task 10), on the same assembled site:
//   explorer-journey  one visit through every control of the column and Batches, each set from the page: a view, Model,
//               Shape, a count and a count shortcut add one history entry each, everything else (Task, SLO, Y, X, the
//               Batches metric, server power) adds none; after a reload every setting is still there (the address,
//               the resolved facts, the fields); then Back undoes the five steps one at a time, in reverse order
//   explorer-one-multiple  on every address of tests/links/explorer.txt, the arrow's number and the header's multiple
//               are the same text wherever both show (and on SLO changes made from the field)
//   explorer-keyboard-main  from the chart bar's first control, Tab reaches the bar's controls (Metric, X
//               axis, Y scale, Rack chart, "More") and its Export menu's button (chart controls placement, option A,
//               14 Dec), the method note's trigger (feedback round 1 task 6), the caption's run links, the Batches
//               bar (its pressed chip, "More", then "Export CSV" at its end: B2 task 8), the column heads' run links
//               and every batch row in document order, each with a visible ring; Enter selects a row, and "Copy all metrics" on the Batches bar is then a stop, whose Enter copies; the menu opens
//               and picks from the keyboard
//   homes  (Releases task 7, step A) every hidden text is a 1 × 1 px box, absolute and clipped, and every flush first
//               column has no start padding and starts on its panel title's left edge, on seven pages
//   no-dots     (layout plan task 2) no "·" in any text seen or read aloud, on the six pages' states and in Embedding and
//               Rerank: each page as it opens, then with each of its lists, its server power fields and its method note
//               open, and with the pointer on each chart that draws something, whose read-out must be seen; the drawer, the
//               formula panel and the rack chart among them
//   explorer-narrow  at 375 px, eight Explorer states (a row selected on four; Pick runs… with its list and a stale
//               ID's warning) are no wider than the window
//   The checks of tasks 5 to 9, each its own script run against this site (--base), so `npm run checks` holds them all:
//   explorer-layout   scripts/explorer-layout.mjs: the default view with no click and "Across releases" with one;
//               Task, Model, Shape, SLO, counts, shortcuts and server power through a reload and Back; the column's
//               keyboard order with rings; nothing wider than the window at 375 px; a disabled chip skipped and
//               explained; rack power (Codex 11); Compare's rows on every link
//   explorer-batches  scripts/explorer-batches.mjs: swatch equals line in the column heads, the SLO in words with no rule,
//               the chips and "More", the follow rule, selection, "copy all metrics", the column-head links, 375 px
//   explorer-chart    scripts/explorer-chart.mjs --only guide,hover,swatch,onepoint,links,caption,note: guide, arrow and number one
//               by one, the read-out between two batches, swatch equals line, a curve of one point drawn as a ring
//               (EX-48), the caption's run links, and the head and caption on every Explorer link and the Concurrency
//               links (B2 task 7), and the method note (feedback round 1 task 6): on every link, and the shared note
//               checks
//   explorer-views    scripts/explorer-views.mjs (slice 3): Across releases on every link drawn, its releases in order in
//               the chart's input and in Batches, the guide only where a curve reaches the SLO, no arrow or number,
//               the old reader's figures, the colour line, line 2 word for word, Best per side's winner as the newest
//   explorer-drawer   scripts/explorer-drawer.mjs (slice 3 task 9): the run drawer: the slice's own journey in the three
//               views; closing by button, Esc and a click outside, opened in the visit and from a pasted link, after
//               a reload; Back and Forward; one Esc with the switcher open; below the bar; not dimmed; focus kept in it
//               and returned; Copy inside it; Cmd-click to a new tab; a run not on the chart; the switcher's swatches
//   explorer-resolved scripts/explorer-resolved.mjs --only visit,runs,embed: the index and each run file fetched once
//               over a whole visit, late and failed run files (Codex 22), #embed to Text (Codex 15)
//   explorer-options  scripts/explorer-options.mjs (slice 4 task 3): Chart options: the fold, its closed row, the rows
//               fitting the column, Y scale and Scale through a reload with no Back step, a row that does not apply
//               (disabled, skipped by Tab, its reason its description), scale kept when Y changes, the log axis read
//               from the drawing (Codex 11), 375 px with the fold open; the rack chart and rack power (task 5); the
//               formula panel (task 7); task 12: every option and field of the slice through a reload with no Back step,
//               375 px with the fold, the rack chart, the formula panel and the Export menu all open, and Tab order with a
//               ring through the fold, its rows, rack power, Export, the formula's fields and Export CSV
//   explorer-image    scripts/explorer-image.mjs (slice 4 task 9): Image + text: one click draws the default pair with
//               its text-only lines; the three text-only modes through a reload with no Back step, and by keyboard;
//               the three views, a selected batch and the drawer; the changed-option run ticked and named; Best per
//               side from cold with the Text files held back (Codex 1); a Pick runs… tick keeping what is drawn while
//               its Text file loads; 375 px
//   explorer-export   scripts/explorer-export.mjs (slice 4 task 11): Export: the kit drawing's shape the copy relies on; the
//               menu's four items by pointer and keyboard, focus back on Export; the SVG (parses, the screen's three
//               lines, the lines' strokes, no var() or currentColor) and the PNG (2×, not flat); one size at 1440, 900
//               and 375 (Codex 12); the two CSV entry points and their cells; Copy link opened fresh; a refused or
//               absent clipboard; the toast by keyboard; disabled while files load and while a third tick loads
//               (Codex 14); the off-screen copy inert (Codex 17); every release named in the five-release file;
//               task 12: the picture items off where nothing is drawn (a log axis with no value above zero among them),
//               the exact-runs link with D77's keys opened fresh, and the slice's own gate on eight addresses, read off
//               the downloaded SVG and PNG; slice 8 task 6: Embedding and Rerank's files on seven views, the E2EL
//               limit's line and the CSV's cells against the served files among them
//
// RNGD vs GPU (slice 5 task 6), on the same assembled site:
//   summary-checks    scripts/summary-checks.mjs: each select's list, name and its label inside it; each control through a
//               reload with no Back step; arriving writes nothing (sentinel=1, kw_rngd=4); SLO, Rack power and server
//               power only where they change something, a typed figure kept; dev=best kept across Embedding; a held run
//               file shows no stale result; no control, no card and no list moves whatever is chosen, loading included
//               (layout plan task 4); what the page says when it has nothing to compare; Tab order with rings, the
//               list's arrow keys and the method note; 375 px; units; the model search, Featured or All and the count
//               (layout plan task 3, search-checks.mjs); model names 16 px medium in the table and 14 px in the list,
//               one cut in the list whole in its tooltip; the notes on their own line (F28) and every multiple 16 px
//               mono (F29); each ranked track its length in px (task 11c)
//
// Data (slice 7 task 5), on the same assembled site:
//   data-checks       scripts/data-checks.mjs: the filters through a reload with no Back step, "All" and an emptied
//               search removing their key, focus kept, the search's draft (typing writes nothing; Enter, leaving and the
//               clear button do; Back with a draft), searching then "Download CSV", arrival writing nothing, the index
//               refused and held on a cold visit, keyboard order with rings, 375 px; the runs table (task 6); the download
//               tiles (task 7): their names and Tab order, each tile asking only for its runs' files on a cold visit,
//               a held file (busy, announced, exactly once, the file of the click), a refused one (the toast naming the
//               run, the retry), and leaving the page during a build
//
// Releases (slice 6 task 6), on the same assembled site (the main reference set):
//   releases-checks   scripts/releases-checks.mjs: every select's list against the page's blob, "Ranked by" (a menu, or
//               words on the arrows); each control through a reload with no Back step, writing exactly its key; every main-set
//               old link arriving unchanged; arrival writing nothing; SLO, Rack power, Server power and the view switch only
//               for their metrics, each place kept; server power's button and panel; nothing moves when a setting changes; carried power on Back and pending edits (Codex #13); the index and run files
//               loading and failing; a held, a late and a racing run file; Tab order with rings; 375 px; the model
//               search, Featured or All and the count in rows (layout plan task 3); the table view (Releases task 7)
//   releases-six      scripts/releases-checks.mjs --set six (Releases task 7, step B): on the six set's site, served
//               beside the main one on the preview port (5182, which no check uses) once site-sets.mjs confirms the
//               folder holds the six set and its sentinel; every verdict starts "six: "
//
// Embedding and Rerank in Explorer (slice 8 task 2):
//   explorer-pooling      scripts/explorer-pooling.mjs: arrival writing nothing and the defaults against the served
//               index; each control's Back step and reload; unknown keys kept; Text's keys never written; the settings
//               that never apply not drawn; old and empty ticks; #embed marking Explorer; no select cutting its words;
//               the boxes gate across task and metric changes at 1440 x 900 and 1280 x 720; the chart and the grid
//               under it against the served files, a cell's tooltip, the Run select
//   explorer-pooling-six  the same script with --set six, on the six set's site: an exact link to an older measurement,
//               ticked IDs that cannot be drawn, a model measured without 512; the chart, grid and tooltip
//               on failed, unmeasured and missed-load points; the rate each point was sent at, by its own command (slice
//               8 task 6b); every verdict starts "six: "
//
// Scrolling (feedback round 1, F26; task 1), on the same assembled site:
//   scroll-checks     scripts/scroll-checks.mjs --gated: the parts the round's gates hold by now (task 1: the page keys;
//               task 2 adds fit, tab, wheel, back and narrow; task 4 jump and load; the overlay and 720 report edge,
//               under overlay and classic scroll bars). Every part is red-or-green on its own with --only; on the build
//               before the round the parts that measure a reported fault go red
//
// The pinned kit (kit 0.1.2 upgrade, U0), on the same assembled site:
//   kit-probes        scripts/kit-probes.mjs: seven reader-facing faults of kit 0.1.0 that 0.1.2 fixed (K41 and K55 in
//               the number fields, K40 legend names and K42 empty words at 375, K34 the drawer's ring, K25 aria-controls,
//               K26 a resting pointer in a Select), each red on 0.1.0
//
//   npm run checks                         every check
//   npm run checks -- 1c                   only the checks whose name starts with "1c"
//   npm run checks -- explorer-layout --only views   one Explorer script, with its own arguments
//   node scripts/browser-checks.mjs --lanes          every check, the scripts in lanes (tooling task 1; process speed
//                                          plan, change 3): the lanes of checks-list.mjs run at once, each script after
//                                          another, beside this script's own checks, against the one served site. Each
//                                          script's output is printed whole when it ends. Two more guards, outside the
//                                          verdict list: every script ran in a lane, and the verdict list equals the one
//                                          a serial run saved, name for name, all PASS. A full run only.
//   CHECKS_VERDICTS_SAVE=1 npm run checks  a serial full run that passes saves its verdict list as the one lanes must equal
//   CHECKS_VERDICTS_SAVE=1 node scripts/browser-checks.mjs --lanes   so does a lanes run (21 Dec; Releases task 7): it
//                                          prints its whole diff from the saved list instead of judging it, and saves
//                                          only if every check passed; read the diff
//
// A full run (no name given) begins with the test conditions line and keeps it beside the verdict list, and writes the
// verdict list, every verdict's script, status and name (gate-lib.mjs verdictList), to .local/checks/verdicts.latest.txt.
//
// Tooling task 1b (the Codex review of tooling task 1): the scripts run with CHECKS_VERDICT_IDS=1 and print each
// verdict's identity beside it (harness.mjs printVerdict), so the list holds every name whole, ": " and all (#3); a
// list that holds a name twice is not saved. Under PORTAL_RUN_OUT (run-out.mjs; `npm run gates` sets it) the list and
// the conditions go to that folder, and a run of one name writes its list too, for the gates to judge a rerun (#6, #7).
//
// Tooling task 2 (the Codex review of tooling task 1b, #4 and #13): run itself under CHECKS_VERDICT_IDS=1 (as `npm run
// plant` runs a check), this script prints the identity of each of its own checks, passes on its scripts' identity and
// diagnostic lines, and prints a diagnostic, never an assertion's identity, for a runner's own failure: a run that ran
// no check, a script ended by a signal, one that printed no verdict or exited red with no failed check, a lane that ran
// no script. The per-script verdict line ("scroll-checks (…): 3 PASS, 0 FAIL…") is a tally of the script's own
// assertions, so it is never an assertion's identity either.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { CHECK_SCRIPTS, LANES, ON_SIX, OWN, scriptArgs } from './checks-list.mjs'
import { linkLines } from './explorer-old.mjs'
import { compareVerdicts, diagnosticLine, isMachineLine, lanesProblems, repeatedVerdicts, verdictIdLine, verdictList } from './gate-lib.mjs'
import { checksSummary, dotsInPage, launch, noteConditions, openPower, PORTAL, readBasis, run, serve, SITE_NEW, tallyLines, unitGaps } from './harness.mjs'
import { PORTS } from './ports.mjs'
import { SETS, sentinelHolds, setOfIndex } from './site-sets.mjs'
import { runOut } from './run-out.mjs'

const PORT = 5187
// The six set's site (Releases task 7, step B): served beside the main one, on the preview port, which no check uses.
const SITE_SIX = join(PORTAL, SETS.six.new)
const SIX_PORT = PORTS.preview
const TEXT = 'H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8--202610010300'
const OTHER = 'RNGD_4_furiosa-llm_2026.4.0--baseline--embedding--bge-m3--202611030300'
const runLink = (/** @type {string} */ id, extra = '') => `#run?id=${encodeURIComponent(id)}${extra}`
const argv = process.argv.slice(2)
const lanes = argv[0] === '--lanes'
if (lanes) argv.shift()
const [only, ...passed] = argv
const CHECKS_DIR = join(PORTAL, '.local', 'checks')
const VERDICTS = { base: join(CHECKS_DIR, 'verdicts.txt'), latest: runOut(PORTAL, join(CHECKS_DIR, 'verdicts.latest.txt')) }
const saveVerdicts = process.env['CHECKS_VERDICTS_SAVE'] === '1'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('playwright-core').Browser} Browser */

await run(async () => {
  if (lanes && only !== undefined) throw new Error('--lanes runs every check; it takes no name')
  const laneTrouble = lanesProblems(CHECK_SCRIPTS.map(([n]) => n), LANES)
  if (lanes && laneTrouble.length) throw new Error(`the lanes do not hold every check script once (checks-list.mjs): ${laneTrouble.join('; ')}`)
  const base = await serve(SITE_NEW, PORT)
  // The six set's site, when a script that runs on it is in this run: first confirmed to hold the six set and its
  // sentinel (site-sets.mjs), so the six pass never runs on the main set's folder.
  const sixWanted = CHECK_SCRIPTS.some(([n]) => ON_SIX.includes(n) && (only === undefined || n.startsWith(only)))
  const sixBase = sixWanted
    ? await (async () => {
        const index = join(SITE_SIX, 'data', 'index.json')
        if (!existsSync(index)) throw new Error(`no data/index.json in ${SITE_SIX}; run \`npm run site:six\` first`)
        const runs = JSON.parse(readFileSync(index, 'utf8')).runs ?? []
        if (setOfIndex(runs) !== 'six' || !sentinelHolds(runs)) throw new Error(`${SITE_SIX} does not hold the six set and its sentinel; run \`npm run site:six\``)
        return serve(SITE_SIX, SIX_PORT)
      })()
    : null
  const browser = await launch()
  if (only === undefined) await noteConditions(browser, CHECKS_DIR, saveVerdicts)
  let failed = 0
  let ran = 0
  /** This script's own verdict lines, its checks' and one per script, for the verdict list. @type {string[]} */
  const ownLines = []
  /** Under CHECKS_VERDICT_IDS=1 (a planted run): every identity and diagnostic printed too (tooling task 2). */
  const ids = process.env['CHECKS_VERDICT_IDS'] === '1'
  /**
   * One verdict: printed, and kept for the verdict list. An assertion of this script (`assertion`) prints its identity
   * under CHECKS_VERDICT_IDS=1; a script's tally does not.
   * @type {(name: string, ok: boolean, saw: unknown, assertion?: boolean) => void}
   */
  const verdict = (name, ok, saw, assertion = true) => {
    ran++
    if (!ok) failed++
    const line = `${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`
    ownLines.push(line, verdictIdLine(ok ? 'PASS' : 'FAIL', name))
    console.log(line)
    if (ids && assertion) console.log(verdictIdLine(ok ? 'PASS' : 'FAIL', name))
  }
  /** A runner's own failure (tooling task 2, #4, #13): a FAIL line, and a diagnostic, never an assertion. @type {(name: string, saw: string) => void} */
  const diagnostic = (name, saw) => {
    failed++
    const line = `FAIL  ${name}: ${saw}`
    ownLines.push(line, diagnosticLine(name))
    console.log(line)
    if (ids) console.log(diagnosticLine(name))
  }

  // ---- the scripts of tasks 5 to 9 and later, each run against this site (checks-list.mjs) -------------------------
  /** @typedef {{ name: string, file: string, own: readonly string[], code: number | null, seen: string[], ms: number }} ScriptRun */
  /** @type {Set<import('node:child_process').ChildProcess>} */
  const children = new Set()
  process.on('exit', () => {
    for (const c of children) c.kill('SIGKILL')
  })
  /**
   * One script against this site. Live: its lines printed as they come (a serial run). Otherwise printed whole when it
   * ends, so lanes running at once don't interleave.
   * @param {string} name @param {string} file @param {readonly string[]} own @param {boolean} live
   * @returns {Promise<ScriptRun>}
   */
  const runScript = (name, file, own, live) =>
    new Promise((done) => {
      const at = ON_SIX.includes(name) ? sixBase : base
      if (!at) throw new Error(`${name} runs on the six set's site, which this run did not serve`)
      const header = `\n---- ${name}: node scripts/${file} ${own.join(' ')} --base ${at}`
      if (live) console.log(header)
      /** @type {string[]} */
      const seen = []
      const out = [header]
      const t = Date.now()
      const child = spawn(process.execPath, [join(PORTAL, 'scripts', file), ...own, '--base', at], { cwd: PORTAL, stdio: ['ignore', 'pipe', 'inherit'], env: { ...process.env, CHECKS_VERDICT_IDS: '1' } })
      children.add(child)
      // Whole lines only, each indented, so the script's own PASS, FAIL and SKIP lines can be counted.
      let rest = ''
      const take = (/** @type {string} */ line) => {
        seen.push(line)
        // A verdict's identity line and a diagnostic are for the verdict list, not for the reader; under
        // CHECKS_VERDICT_IDS=1 they are passed on unindented, for the planted run's verdict (tooling task 2).
        if (isMachineLine(line)) {
          if (ids) (live ? console.log(line) : out.push(line))
          return
        }
        if (live) console.log(`  | ${line}`)
        else out.push(`  | ${line}`)
      }
      child.stdout?.on('data', (/** @type {Buffer} */ chunk) => {
        const all = (rest + chunk.toString()).split('\n')
        rest = all.pop() ?? ''
        for (const line of all) take(line)
      })
      child.on('close', (c) => {
        children.delete(child)
        if (rest) take(rest)
        const ms = Date.now() - t
        if (!live) console.log([...out, `  (${name}: ${(ms / 1000).toFixed(0)} s in its lane)`].join('\n'))
        done({ name, file, own, code: c, seen, ms })
      })
    })
  /** @type {Map<string, ScriptRun>} */
  const results = new Map()
  // Lanes start now, beside this script's own checks below; each lane runs its scripts one after another.
  const byName = new Map(CHECK_SCRIPTS.map((s) => [s[0], s]))
  const lanesDone = lanes
    ? Promise.all(
        LANES.map(async (lane) => {
          for (const n of lane) {
            const [name, file, defaults] = /** @type {readonly [string, string, readonly string[]]} */ (byName.get(n))
            results.set(name, await runScript(name, file, defaults, false))
          }
        }),
      )
    : null
  const wanted = (/** @type {string} */ name) => !only || name.startsWith(only)

  // A fresh window whose clipboard writes are kept in window.__copied, so a Copy can be read back.
  const fresh = async (width = 1440) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    await context.addInitScript(() => {
      Object.assign(window, { __copied: [] })
      if (navigator.clipboard) {
        navigator.clipboard.writeText = (t) => {
          /** @type {string[]} */ (/** @type {any} */ (window).__copied).push(t)
          return Promise.resolve()
        }
      }
    })
    return context.newPage()
  }
  const bodyText = (/** @type {Page} */ page) => page.evaluate(() => document.body.innerText)
  const around = (/** @type {string} */ text) => text.slice(text.indexOf('RUN DETAILS'), text.indexOf('RUN DETAILS') + 90)

  if (wanted('1b')) {
    const page = await fresh()
    let failIndex = true
    await page.route('**/data/index.json', (route) => (failIndex ? route.fulfill({ status: 503, body: 'down' }) : route.continue()))
    await page.goto(base + runLink(TEXT))
    await page.waitForFunction(() => document.body.innerText.includes('Could not load the data'))
    failIndex = false
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(1500)
    const t = await bodyText(page)
    verdict('1b a failed index is asked for again on the next address', t.includes('BAAI/bge-m3') && !t.includes('Could not load'), around(t))
    await page.context().close()
  }

  if (wanted('1b')) {
    // Asking again must cost nothing when nothing failed: the index once per visit, a run file once per run.
    const page = await fresh()
    /** @type {string[]} */
    const asked = []
    page.on('request', (r) => {
      if (r.url().includes('/data/')) asked.push(new URL(r.url()).pathname)
    })
    await page.goto(base + runLink(TEXT))
    await page.waitForSelector('tbody button')
    for (const b of ['b2', 'b4', 'b16']) {
      await page.getByRole('button', { name: b, exact: true }).click()
      await page.waitForFunction((n) => location.hash.endsWith('b=' + n), b.slice(1))
    }
    // Data (slice 7 task 5): drawn once its totals are, and no run file asked for while it is open (D120).
    const onData = asked.length
    await page.evaluate(() => (location.hash = '#data'))
    await page.waitForSelector('main [data-total]')
    await page.waitForTimeout(500)
    const whileData = asked.slice(onData)
    await page.goBack()
    await page.waitForSelector('tbody button')
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(800)
    const count = (/** @type {string} */ end) => asked.filter((a) => a.endsWith(end)).length
    const once = count('index.json') === 1 && count(`${encodeURIComponent(TEXT)}.json`) === 1 && count(`${encodeURIComponent(OTHER)}.json`) === 1
    verdict('1b nothing is fetched twice when nothing failed', once, asked.map((a) => a.replace(/^.*\/data\//, '')))
    verdict('1b Data drew its totals and asked for no file while open', whileData.length === 0, whileData.map((a) => a.replace(/^.*\/data\//, '')))
    await page.context().close()
  }

  if (wanted('1b')) {
    // Data opened cold (the plan's Codex review, #15: not after another page warmed the cache): the index once, and no
    // run file, by the time its totals are drawn and a while after.
    const page = await fresh()
    /** @type {string[]} */
    const asked = []
    page.on('request', (r) => {
      if (r.url().includes('/data/')) asked.push(new URL(r.url()).pathname.replace(/^.*\/data\//, ''))
    })
    await page.goto(base + '#data?hw=RNGD&q=2026.4')
    await page.waitForSelector('main [data-total]')
    await page.waitForTimeout(800)
    verdict('1b Data opened cold asks for the index once and no run file', JSON.stringify(asked) === JSON.stringify(['index.json']), asked)
    await page.context().close()
  }

  if (wanted('1c')) {
    const page = await fresh()
    await page.goto(base + runLink(TEXT, '&scen=1024%2F1024&b=1'))
    await page.waitForSelector('tbody button')
    const client = page.getByRole('group', { name: 'Client command' })
    await client.getByRole('button').click()
    await page.waitForFunction(() => /** @type {any} */ (window).__copied.length === 1)
    await page.getByRole('button', { name: 'b16', exact: true }).click()
    await page.waitForFunction(() => location.hash.endsWith('b=16'))
    await page.waitForTimeout(50)
    const label = await client.getByRole('button').textContent()
    const status = await client.locator('[role="status"]').textContent()
    verdict('1c after a Copy, the next batch\'s button reads Copy', label === 'Copy' && status === '', { label, status })
    await page.context().close()
  }

  if (wanted('1d')) {
    const page = await fresh()
    // A run file whose commands are lists, not text: drawing it throws.
    await page.route(`**/data/runs/${encodeURIComponent(TEXT)}.json`, async (route) => {
      const response = await route.fetch()
      const body = await response.json()
      for (const key of Object.keys(body.details.commands)) body.details.commands[key] = ['vllm', 'bench', 'serve']
      await route.fulfill({ response, json: body })
    })
    await page.goto(base + runLink(TEXT, '&scen=128%2F128'))
    await page.waitForTimeout(1500)
    const t = await bodyText(page)
    const navs = await page.locator('nav[aria-label="Pages"]').count()
    verdict('1d a page that throws leaves the shell up and says so', navs > 0 && t.includes('Could not load the data'), { navs, text: t.slice(0, 120) })
    await page.evaluate((hash) => (location.hash = hash), runLink(OTHER))
    await page.waitForTimeout(1500)
    const after = await bodyText(page)
    verdict('1d the next address draws its page again', after.includes('BAAI/bge-m3') && !after.includes('Could not load'), around(after))
    await page.context().close()
  }

  if (wanted('run-panels')) {
    // Layout B2 task 3 (L4, question 5; Codex #23): Run details' panels stay the kit's plain card on the page's colour,
    // with a 16 px title as every Panel, and each command block (surface-muted itself) still stands out from its card.
    // A batch whose server and client commands were both recorded, so the blocks cannot pass by being absent.
    const page = await fresh()
    await page.goto(base + runLink(TEXT, '&scen=1024%2F1024&b=1'))
    await page.waitForSelector('tbody button')
    const m = await page.evaluate(() => {
      const fill = (/** @type {Element} */ e) => getComputedStyle(e).backgroundColor
      const p = document.createElement('span')
      p.style.backgroundColor = 'var(--ui-color-surface)'
      document.body.append(p)
      const surface = getComputedStyle(p).backgroundColor
      p.remove()
      const panels = [...document.querySelectorAll('[data-slot="card"]')].filter((c) => c.querySelector(':scope > [data-slot="card-header"] h2'))
      return {
        surface,
        panels: panels.map((c) => {
          const h2 = /** @type {HTMLElement} */ (c.querySelector('h2'))
          return {
            title: h2.textContent,
            variant: c.getAttribute('data-variant'),
            fill: fill(c),
            titleSize: getComputedStyle(h2).fontSize,
            blocks: [...c.querySelectorAll('.command-block-text')].map((b) => ({ name: b.closest('[role="group"]')?.getAttribute('aria-label'), fill: fill(b) })),
          }
        }),
      }
    })
    const named = m.panels.map((x) => x.title)
    const blocks = m.panels.flatMap((x) => x.blocks.map((b) => ({ ...b, card: x.fill })))
    const ok = ['Server', 'Benchmark', 'Environment'].every((t) => named.includes(t)) &&
      m.panels.filter((x) => ['Server', 'Benchmark', 'Environment'].includes(x.title ?? '')).every((x) => x.variant === 'plain' && x.fill === m.surface && x.titleSize === '16px') &&
      blocks.some((b) => b.name === 'Server command') && blocks.some((b) => b.name === 'Client command') && blocks.every((b) => b.fill !== b.card)
    verdict('run-panels Run details: Server, Benchmark and Environment plain cards on the page colour, 16 px titles, every command block\'s fill differs from its card\'s (server and client commands both shown)', ok, m)
    await page.context().close()
  }

  if (wanted('3b')) {
    const page = await fresh()
    await page.goto(base + runLink(TEXT))
    await page.locator('[role="combobox"]').click()
    await page.waitForSelector('[role="listbox"] [role="option"]', { state: 'visible' })
    const cdp = await page.context().newCDPSession(page)
    const { nodes } = await cdp.send('Accessibility.getFullAXTree')
    const box = nodes.find((n) => n.role?.value === 'listbox' && !n.ignored)
    const name = box?.name?.value ?? ''
    verdict('3b the Shape list has a name', name === 'Shape', { name })
    await page.context().close()
  }

  if (wanted('4b')) {
    const page = await fresh(375)
    await page.goto(base + runLink(TEXT))
    await page.waitForSelector('.page-head-data')
    const r = await page.evaluate(() => {
      const p = /** @type {HTMLElement} */ (document.querySelector('.page-head-data'))
      // The model ID is the first line of the head's data: make it 100 characters with no break opportunity.
      if (p.firstChild) p.firstChild.textContent = 'W'.repeat(100)
      return { pageWidth: document.documentElement.scrollWidth, window: innerWidth }
    })
    verdict('4b a long model ID stays inside 375 px', r.pageWidth <= r.window, r)
    await page.context().close()
  }

  if (wanted('tabs-reach')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT))
      await page.waitForSelector('main h1')
      // Tab from the top of the page until a tab or the back link has focus.
      /** @type {string[]} */
      const stops = []
      for (let i = 0; i < 6; i++) {
        await page.keyboard.press('Tab')
        const at = await page.evaluate(() => {
          const e = document.activeElement
          return e ? `${e.getAttribute('role') ?? e.tagName.toLowerCase()}:${(e.textContent ?? '').trim().slice(0, 20)}` : ''
        })
        stops.push(at)
        if (at.startsWith('tab:') || at.includes('Explorer') && at.startsWith('a:')) break
      }
      const ring = await page.evaluate(() => {
        const e = document.activeElement
        return e?.getAttribute('role') === 'tab' && e.matches(':focus-visible') ? getComputedStyle(e).boxShadow : null
      })
      verdict(`tabs-reach Tab reaches the page tabs on Run details at ${width} px, with a focus ring`, stops.some((s) => s.startsWith('tab:')) && !!ring && ring !== 'none', { stops, ring })
      await page.context().close()
    }
  }

  if (wanted('tabs-fit')) {
    const page = await fresh(375)
    for (const hash of ['#explorer', runLink(TEXT)]) {
      await page.goto(base + hash)
      await page.waitForSelector('main h1')
      await page.waitForTimeout(300)
      const r = await page.evaluate(() => ({ pageWidth: document.documentElement.scrollWidth, window: innerWidth }))
      verdict(`tabs-fit nothing is wider than 375 px on ${hash.slice(0, 12)}`, r.pageWidth <= r.window, r)
    }
    await page.context().close()
  }

  if (wanted('tabs-open')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT, '&kw_rngd=15'))
      await page.waitForSelector('main h1')
      const before = await page.evaluate(() => history.length)
      await page.getByRole('tab', { name: 'Releases' }).click()
      // Releases is rebuilt (slice 6 task 6): the page drawn once its run files are in, not only its title; the address
      // read then, so a rewrite after the data arrived would be seen (D129: arriving writes nothing).
      await page.waitForFunction(() => {
        const f = document.querySelector('[data-releases][data-facts]')?.getAttribute('data-facts')
        return !!f && JSON.parse(f).state !== 'loading'
      }, null, { timeout: 15000 })
      await page.waitForTimeout(300)
      const there = await page.evaluate(() => ({
        hash: location.hash,
        entries: history.length,
        h1: [...document.querySelectorAll('main h1')].map((h) => h.textContent),
        placeholder: /is not rebuilt yet/.test(document.querySelector('main')?.textContent ?? ''),
      }))
      const selected = await page.getByRole('tab', { selected: true }).textContent()
      await page.goBack()
      await page.waitForFunction(() => location.hash.startsWith('#run'))
      const back = await page.evaluate(() => location.hash)
      const ok = there.hash === '#releases?kw_rngd=15' && there.entries === before + 1 && JSON.stringify(there.h1) === '["Releases"]' && !there.placeholder && selected === 'Releases' && back.startsWith('#run?id=')
      verdict(`tabs-open picking a tab opens its page (Releases, drawn, its address as the tab wrote it) with a new entry, and Back returns, at ${width} px`, ok, { there, selected, back })
      await page.context().close()
    }
  }

  if (wanted('tabs-keys')) {
    for (const width of [1440, 375]) {
      const page = await fresh(width)
      await page.goto(base + runLink(TEXT))
      await page.waitForSelector('main h1')
      const before = await page.evaluate(() => history.length)
      await page.getByRole('tab', { name: 'RNGD vs GPU' }).focus()
      await page.keyboard.press('ArrowRight')
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Explorer')
      await page.keyboard.press('End')
      await page.waitForFunction(() => document.querySelector('main h1')?.textContent === 'Data')
      // Data is rebuilt (slice 7 task 5): its filter card, the bar named "Filters" on it, is drawn.
      await page.waitForSelector('main [data-data-filters] [role="toolbar"][aria-label="Filters"]', { timeout: 5000 }).catch(() => null)
      const r = await page.evaluate(() => {
        const shown = [...document.querySelectorAll('nav[aria-label="Pages"]')].find((n) => getComputedStyle(n).display !== 'none')
        const tabs = [...(shown?.querySelectorAll('[role="tab"]') ?? [])]
        return {
          hash: location.hash.split('?')[0],
          focused: document.activeElement?.textContent,
          inTabOrder: tabs.filter((t) => /** @type {HTMLElement} */ (t).tabIndex === 0).map((t) => t.textContent),
          entries: history.length,
          filters: !!document.querySelector('main [data-data-filters] [role="toolbar"][aria-label="Filters"]'),
        }
      })
      // One new entry for each page the keys opened, as a link per page would add.
      const ok = r.hash === '#data' && r.focused === 'Data' && r.inTabOrder.join() === 'Data' && r.entries === before + 2 && r.filters
      verdict(`tabs-keys the arrow keys and End open pages along the list, one tab stop after, at ${width} px`, ok, r)
      await page.context().close()
    }
  }

  if (wanted('tabs-once')) {
    for (const width of [1440, 719, 375]) {
      const page = await fresh(width)
      await page.goto(base + '#explorer')
      await page.waitForSelector('main h1')
      const cdp = await page.context().newCDPSession(page)
      const { nodes } = await cdp.send('Accessibility.getFullAXTree')
      const seen = nodes.filter((n) => !n.ignored)
      const lists = seen.filter((n) => n.role?.value === 'tablist').length
      const tabs = seen.filter((n) => n.role?.value === 'tab').map((n) => n.name?.value)
      const navs = seen.filter((n) => n.role?.value === 'navigation').map((n) => n.name?.value)
      verdict(`tabs-once one set of tabs reaches assistive technology at ${width} px`, lists === 1 && tabs.length === 5 && navs.length === 1, { navs, lists, tabs })
      await page.context().close()
    }
  }

  if (wanted('tabs-shape')) {
    // Only for the underline variant; the segmented one keeps the kit's own shape.
    for (const width of [1440, 375])
      for (const hash of ['#explorer', runLink(TEXT)]) {
        const page = await fresh(width)
        await page.goto(base + hash)
        await page.waitForSelector('main h1')
        await page.waitForTimeout(300)
        const variant = await page.evaluate(() => document.querySelector('[role="tablist"]')?.getAttribute('data-variant'))
        if (variant !== 'underline') {
          await page.context().close()
          continue
        }
        // Keyboard focus on the first tab (Run details) or the selected one (Explorer), as a person would reach it.
        for (let i = 0; i < 6; i++) {
          await page.keyboard.press('Tab')
          if (await page.evaluate(() => document.activeElement?.getAttribute('role') === 'tab')) break
        }
        await page.waitForTimeout(250)
        const r = await page.evaluate(() => {
          const nav = /** @type {HTMLElement} */ ([...document.querySelectorAll('nav[aria-label="Pages"]')].find((n) => getComputedStyle(n).display !== 'none'))
          // The holder whose bottom edge the tabs stand on: the bar at 1440, the row at 375.
          const holder = /** @type {HTMLElement} */ (nav.classList.contains('portal-nav-row') ? nav : nav.closest('header'))
          const hb = holder.getBoundingClientRect()
          const list = /** @type {HTMLElement} */ (nav.querySelector('[role="tablist"]'))
          // Every element from the holder down to the list: how many draw a bottom line (one hairline, not two).
          const chain = []
          for (let e = /** @type {HTMLElement | null} */ (list); e && e !== holder.parentElement; e = e.parentElement) chain.push(e)
          const lines = chain.filter((e) => parseFloat(getComputedStyle(e).borderBottomWidth) > 0).length
          const tabs = [...nav.querySelectorAll('[role="tab"]')]
          // Gap from the holder's top to each tab's top, and from each tab's bottom to the holder's bottom (the hairline).
          const fill = tabs.map((t) => {
            const b = t.getBoundingClientRect()
            return [+(b.top - hb.top).toFixed(1), +(hb.bottom - b.bottom).toFixed(1)]
          })
          const lit = tabs
            // A transparent underline computes with alpha 0: the colour value ends in ", 0)".
            .filter((t) => !getComputedStyle(t, '::after').backgroundColor.endsWith(', 0)'))
            .map((t) => {
              const b = t.getBoundingClientRect()
              const after = getComputedStyle(t, '::after')
              const bottom = b.bottom - parseFloat(after.bottom)
              return { tab: t.textContent, offEdge: +(hb.bottom - bottom).toFixed(1), height: after.height, colour: after.backgroundColor === getComputedStyle(t).color }
            })
          // The focused tab's ring, against what can show it: the window, and the row's scroll area at 375.
          const f = /** @type {HTMLElement} */ (document.activeElement)
          const shadow = getComputedStyle(f).boxShadow
          const spread = shadow.includes('inset') ? 0 : Math.max(0, ...[...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => +m[1]).slice(3, 4))
          const fb = f.getBoundingClientRect()
          const ring = { top: fb.top - spread, bottom: fb.bottom + spread, left: fb.left - spread, right: fb.right + spread }
          const clip = f.closest('.ui-scroll-area')?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight, left: 0, right: innerWidth }
          const whole = ring.top >= Math.max(0, clip.top) - 0.5 && ring.bottom <= clip.bottom + 0.5 && ring.left >= clip.left - 0.5 && ring.right <= clip.right + 0.5
          return { holderHeight: hb.height, lines, fill, lit, focused: f.textContent, focusVisible: f.matches(':focus-visible'), shadow, ringWhole: whole }
        })
        const current = hash === '#explorer'
        const full = r.fill.every(([top, bottom]) => Math.abs(top) <= 0.5 && Math.abs(bottom - 1) <= 0.5)
        const underline = current
          ? r.lit.length === 1 && r.lit[0].tab === 'Explorer' && Math.abs(r.lit[0].offEdge) <= 0.5 && r.lit[0].height === '1px' && r.lit[0].colour
          : r.lit.length === 0
        const ok = full && r.lines === 1 && underline && r.focusVisible && r.ringWhole
        verdict(`tabs-shape full-height tabs, underline on the edge, one hairline, whole ring, ${hash.slice(0, 9)} at ${width} px`, ok, r)
        await page.context().close()
      }
  }

  if (wanted('tabs-row-ring')) {
    const page = await fresh(375)
    await page.goto(base + '#explorer')
    await page.waitForSelector('main h1')
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      if (await page.evaluate(() => document.activeElement?.getAttribute('role') === 'region')) break
    }
    await page.waitForTimeout(250)
    const r = await page.evaluate(() => {
      const area = /** @type {HTMLElement} */ (document.activeElement?.parentElement)
      const shadow = getComputedStyle(area).boxShadow
      const spread = shadow.includes('inset') || shadow === 'none' ? 0 : Math.max(0, ...[...shadow.matchAll(/(-?[\d.]+)px/g)].map((m) => +m[1]).slice(3, 4))
      const b = area.getBoundingClientRect()
      const barBottom = /** @type {HTMLElement} */ (document.querySelector('header')).getBoundingClientRect().bottom
      const ring = { top: b.top - spread, left: b.left - spread, right: b.right + spread }
      return { focused: document.activeElement?.getAttribute('role'), shadow, ring, barBottom, window: innerWidth }
    })
    const ok = r.focused === 'region' && r.shadow !== 'none' && r.ring.top >= r.barBottom - 0.5 && r.ring.left >= -0.5 && r.ring.right <= r.window + 0.5
    verdict('tabs-row-ring the row\'s scroll area shows its whole focus ring at 375 px', ok, r)
    await page.context().close()
  }

  // ---- Explorer (slice 2, task 10) ---------------------------------------------------------------------------------

  // The Explorer page, opened fresh, once the chart is drawn (on Embedding and Rerank, slice 8 task 2: the chart's
  // stand-in, its files in, or "No run ticked.").
  const explorer = async (/** @type {string} */ hash, width = 1440) => {
    const page = await fresh(width)
    await page.goto(base + hash)
    await page.waitForFunction(
      () =>
        !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
        !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]'),
      null,
      { timeout: 15000 },
    )
    await page.waitForTimeout(200)
    return page
  }
  const resolvedOf = async (/** @type {Page} */ page) => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(() => !document.querySelector('[data-resolved] [aria-busy="true"]'), null, { timeout: 15000 })
    await page.waitForTimeout(250)
  }
  /** What the page holds: the address, what it resolved, and the fields drawn, Server power's among them. @param {Page} page */
  const holds = async (page) => {
    const r = await resolvedOf(page)
    // Server power's fields are on the page while its button is on the chart bar, its popover open or closed (layout
    // plan, task 1).
    await page.locator('[data-control="power"]').waitFor()
    const power = await page.evaluate(() =>
      [...document.querySelectorAll('label')].flatMap((l) => {
        const input = /** @type {HTMLInputElement | null} */ (l.htmlFor ? document.getElementById(l.htmlFor) : null)
        return input?.tagName === 'INPUT' && input.type !== 'radio' ? [`${l.textContent} ${input.value}`] : []
      }),
    )
    return { hash: await page.evaluate(() => location.hash), resolved: r, power }
  }

  if (wanted('explorer-journey')) {
    const page = await explorer('#explorer')
    /** @type {{ step: string, push: boolean, added: number, hash: string }[]} */
    const steps = []
    let length = await page.evaluate(() => history.length)
    /** @param {string} step @param {boolean} push @param {() => Promise<void>} act */
    const step = async (step, push, act) => {
      const before = await page.evaluate(() => location.hash)
      await act()
      await page.waitForFunction((h) => location.hash !== h, before, { timeout: 5000 })
      await settle(page)
      const now = await page.evaluate(() => ({ hash: location.hash, length: history.length }))
      steps.push({ step, push, added: now.length - length, hash: now.hash })
      length = now.length
    }
    try {
      await step('Task: Image + text', false, () => page.getByRole('radio', { name: 'Image + text', exact: true }).click())
      await step('Task: Text', false, () => page.getByRole('radio', { name: 'Text', exact: true }).click())
      await step('SLO 25', false, async () => {
        const slo = page.getByRole('spinbutton', { name: 'SLO (tok/s per user)' })
        await slo.fill('25')
        await slo.press('Enter')
      })
      await step('Y: Output TPS', false, async () => {
        const y = page.getByRole('combobox', { name: 'Metric' })
        // A click that scrolls the column would close the list the kit opens: scrolled into view first.
        await y.scrollIntoViewIfNeeded()
        await y.click()
        await page.getByRole('option', { name: 'Output TPS', exact: true }).click()
      })
      await step('X: Concurrency', false, () => page.getByRole('radiogroup', { name: 'X axis' }).getByRole('radio', { name: 'Concurrency', exact: true }).click())
      // TPS per kW for the table, so server power is still a setting in use with Y as Output TPS.
      await step('Batches metric: TPS per kW', false, () => page.getByRole('radiogroup', { name: 'Batches metric' }).getByRole('radio', { name: 'TPS per kW', exact: true }).click())
      await step('server power RNGD 4', false, async () => {
        await openPower(page)
        const field = page.getByRole('spinbutton', { name: 'RNGD', exact: true })
        await field.fill('4')
        await field.press('Enter')
      })
      await step('Shape: 2048/128', true, async () => {
        const shape = page.getByRole('combobox', { name: 'Shape (ISL / OSL)' })
        await shape.scrollIntoViewIfNeeded()
        await shape.click()
        await page.getByRole('option', { name: '2048/128', exact: true }).click()
      })
      await step('Model: explorer-same-count', true, async () => {
        const input = page.getByRole('combobox', { name: 'Model' })
        await input.scrollIntoViewIfNeeded()
        await input.click()
        await input.fill('explorer-same')
        await page.getByRole('option', { name: 'explorer-same-count', exact: true }).click()
      })
      await step('shortcut: Best per side', true, () => page.getByRole('radio', { name: 'Best count by TPS per kW', exact: true }).click())
      await step('count: RTX PRO 6000 ×2', true, () => page.getByRole('radiogroup', { name: 'RTX PRO 6000', exact: true }).getByRole('radio', { name: '×2', exact: true }).click())
      await step('view: Across releases', true, () => page.getByRole('radiogroup', { name: 'View', exact: true }).getByRole('radio', { name: 'Across releases', exact: true }).click())
      const end = await holds(page)
      // Reload: every setting is still there.
      await page.reload()
      await page.waitForSelector('[data-resolved] .side-page')
      await settle(page)
      const reloaded = await holds(page)
      const survives = JSON.stringify(reloaded) === JSON.stringify(end) && end.power.includes('RNGD 4')
      // Back: one step per push, in reverse order; each lands on the address before that step.
      const pushes = steps.map((x, i) => ({ ...x, before: i ? steps[i - 1]?.hash : '' })).filter((x) => x.push).reverse()
      /** @type {{ step: string, want: string | undefined, got: string }[]} */
      const backs = []
      for (const p of pushes) {
        await page.goBack()
        await page.waitForTimeout(350)
        backs.push({ step: p.step, want: p.before, got: await page.evaluate(() => location.hash) })
      }
      const historyOk = steps.every((x) => x.added === (x.push ? 1 : 0))
      const backOk = backs.every((b) => b.want === b.got)
      verdict('explorer-journey a view, Model, Shape, a count and a shortcut add one history entry each, nothing else adds one; every setting survives a reload; Back undoes the five one at a time',
        historyOk && survives && backOk && pushes.length === 5,
        { steps: steps.map((x) => `${x.step}: +${x.added}${x.push ? ' (push)' : ''}`), reloaded: survives ? 'same' : { end, reloaded }, backs: backs.map((b) => `${b.step}: ${b.want === b.got ? 'undone' : `NOT UNDONE (want ${b.want}, got ${b.got})`}`) })
    } catch (e) {
      verdict('explorer-journey', false, { threw: e instanceof Error ? e.message.split('\n')[0] : String(e), steps })
    }
    await page.context().close()
  }

  if (wanted('explorer-one-multiple')) {
    const lines = linkLines().filter((l) => l.slice === 2).map((l) => l.line) // slice 2's links only (Codex 1 of slice 3)
    const hashes = [...new Set(lines.map((l) => (l.split(' | ')[2] ?? '').trim()))]
    /** @type {string[]} */
    const bad = []
    let both = 0
    // The arrow's number, and line 2's multiple from the basis blob (B2 task 2); what the head and the caption draw must
    // be the blob's (B2 task 7, harness.mjs basisDiffers).
    const read = async (/** @type {Page} */ page) => {
      const arrow = await page.evaluate(() => {
        const svg = document.querySelector('[data-facts] svg')
        return [...(svg?.querySelectorAll('.ui-pareto-chart-multiplier') ?? [])].map((t) => t.textContent).join(' ') || null
      })
      const basis = await readBasis(page)
      return { arrow, head: basis?.multiple ?? null, differs: basis?.differs ?? [] }
    }
    const page = await fresh()
    for (const hash of hashes) {
      await page.goto('about:blank')
      await page.goto(base + hash)
      await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') || !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]') || /No fixed-length/.test(document.querySelector('main')?.textContent ?? ''), null, { timeout: 15000 })
      await page.waitForTimeout(100)
      const seen = await read(page)
      if (seen.arrow !== null && seen.head !== null) both++
      if (seen.arrow !== null && seen.arrow !== seen.head) bad.push(`${hash}: arrow ${seen.arrow}, header ${seen.head}`)
      if (seen.differs.length) bad.push(`${hash}: the head and caption as drawn are not the blob's: ${seen.differs.join('; ')}`)
    }
    // SLO changes made from the field, on the default pair: the two move together.
    await page.goto('about:blank')
    await page.goto(base + '#explorer')
    await page.waitForSelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg')
    for (const slo of ['30', '45.5', '60', '76']) {
      const field = page.getByRole('spinbutton', { name: 'SLO (tok/s per user)' })
      await field.fill(slo)
      await field.press('Enter')
      await page.waitForFunction((v) => location.hash.includes(`slo=${v}`), slo)
      await page.waitForTimeout(300)
      const seen = await read(page)
      if (seen.arrow !== null && seen.head !== null) both++
      if (seen.arrow !== null && seen.arrow !== seen.head) bad.push(`SLO ${slo}: arrow ${seen.arrow}, header ${seen.head}`)
      if (seen.differs.length) bad.push(`SLO ${slo}: the head and caption as drawn are not the blob's: ${seen.differs.join('; ')}`)
    }
    verdict('explorer-one-multiple the arrow\'s number is line 2\'s (the basis blob\'s) wherever both show, and the head and caption draw the blob', bad.length === 0 && both >= 20, { addresses: hashes.length + 4, bothShown: both, different: bad })
    await page.context().close()
  }

  if (wanted('explorer-keyboard-main')) {
    const page = await explorer('#explorer')
    try {
      // What Tab must reach, in document order, from the chart bar's first control (chart controls placement, option
      // A, 14 Dec: the bar sits above the chart's title, Export at its end).
      // The metric chips are one tab stop: the pressed chip; so is each chip row of the bar.
      const chip = await page.getByRole('radiogroup', { name: 'Batches metric' }).getByRole('radio', { checked: true }).evaluate((e) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`)
      // The pressed chip is the table's metric, and can be used (Codex #21: never a disabled current choice).
      const chipUsable = await page.getByRole('radiogroup', { name: 'Batches metric' }).getByRole('radio', { checked: true }).evaluate((e) => !e.hasAttribute('disabled') && e.getAttribute('aria-disabled') !== 'true')
      const want = await page.evaluate((pressed) => {
        // A switch (the rack chart, F27) by its label, its accessible name (Codex #7); anything else by its words.
        const name = (/** @type {Element} */ e) =>
          e.getAttribute('role') === 'switch' ? `switch "${(e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || ''}"` : `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`
        // The bar's stops: the Y list's button, each chip row's pressed chip, the rack chart's switch, Server power, and
        // Export at its end.
        const bar = [...(document.querySelector('[role="toolbar"][aria-label="Chart controls"]')?.querySelectorAll('[data-slot="select-trigger"], [role="radio"][aria-checked="true"], [role="switch"], [data-control="power"], [data-slot="dropdown-menu-trigger"]') ?? [])].map(name)
        // The method note's trigger under line 1 (feedback round 1 task 6, F14), written out here: the chart's head.
        const note = ['button "How this is calculated"']
        // The run names in the caption under the chart (B2 task 7, L11): after the chart in document order.
        const head = [...note, ...[...document.querySelectorAll('[data-chart-caption] [data-caption="compared"] a')].map(name)]
        // The Batches bar (layout B2 task 8, L15; Codex #21 on the B2 plan): its stops written out here, not read off
        // the page, so a missing "More" or "Export CSV" cannot shrink what is wanted. The pressed chip (the table
        // follows Y: TPS per kW), "More", then "Export CSV" at the bar's end, before the table's heads. "Copy all
        // metrics" (F16) sits before "Export CSV" but is disabled with no row selected, so it is no stop yet.
        const batchesBar = [pressed, 'button "More"', 'button "Export CSV"']
        const cols = [...document.querySelectorAll('table.batches-table thead th[data-run] a')].map(name)
        const rows = [...document.querySelectorAll('table.batches-table tbody th button')].map(name)
        return [...bar, ...head, ...batchesBar, ...cols, ...rows]
      }, chip)
      await page.getByRole('combobox', { name: 'Metric' }).focus()
      await page.keyboard.press('Shift+Tab')
      /** @type {{ name: string, ring: boolean }[]} */
      const reached = []
      for (let i = 0; i < want.length + 12 && reached.length < 80; i++) {
        await page.keyboard.press('Tab')
        await page.waitForTimeout(60)
        const f = await page.evaluate(() => {
          const e = /** @type {HTMLElement | null} */ (document.activeElement)
          if (!e) return null
          const cs = getComputedStyle(e)
          const ring = e.matches(':focus-visible') && ((cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow !== 'none' && !/^rgba\(0, 0, 0, 0\)/.test(cs.boxShadow)))
          const name = e.getAttribute('role') === 'switch' ? `switch "${(e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || ''}"` : `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim()}"`
          return { name, ring, inChart: !!e.closest('[data-facts]') }
        })
        if (f && !f.inChart) reached.push({ name: f.name, ring: f.ring })
        if (f?.name === want.at(-1)) break
      }
      // Each wanted element reached in order, each with its ring; nothing else in between.
      const names = reached.map((r) => r.name)
      const inOrder = JSON.stringify(names) === JSON.stringify(want)
      const rings = reached.every((r) => r.ring)
      // Enter on b32 selects its row; "Copy all metrics" on the Batches bar (F16) is then a stop, the one before
      // "Export CSV", with its ring; Enter copies.
      const b32 = page.locator('table.batches-table tbody th button', { hasText: /^b32$/ })
      await b32.focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(200)
      const selected = await page.locator('tr[data-batch="32"]').getAttribute('data-state')
      await page.getByRole('toolbar', { name: 'Batches controls' }).getByRole('button', { name: 'Export CSV', exact: true }).focus()
      await page.keyboard.press('Shift+Tab')
      await page.waitForTimeout(150)
      const copy = await page.evaluate(() => {
        const e = /** @type {HTMLElement} */ (document.activeElement)
        const cs = getComputedStyle(e)
        return { name: (e.innerText ?? '').trim(), ring: e.matches(':focus-visible') && (cs.outlineStyle !== 'none' || cs.boxShadow !== 'none') }
      })
      await page.keyboard.press('Enter')
      await page.waitForTimeout(150)
      const copied = await page.evaluate(() => /** @type {any} */ (window).__copied.length)
      // The "More" menu from the keyboard: Enter opens it, the arrows move, Enter picks.
      await page.locator('.batches-more').focus()
      await page.keyboard.press('Enter')
      await page.getByRole('menu').waitFor({ timeout: 3000 })
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => /[?&]table=/.test(location.hash), null, { timeout: 3000 })
      const picked = new URLSearchParams(page.url().split('?')[1] ?? '').get('table')
      const ok = inOrder && rings && chip === 'button "TPS per kW"' && chipUsable && selected === 'selected' && copy.name === 'Copy all metrics' && copy.ring && copied === 1 && !!picked
      verdict('explorer-keyboard-main Tab reaches the chart bar\'s controls and Export, the caption\'s run links, the Batches bar (the pressed chip TPS per kW, More, Export CSV), the column links and every batch row in order, each with a ring; a row selects and copies from the keyboard; More picks',
        ok, { inOrder, chip, chipUsable, want, reached: inOrder ? `${reached.length} in order` : reached, rings: rings ? 'all' : reached.filter((r) => !r.ring).map((r) => r.name), selected, copy, copied, picked })
    } catch (e) {
      verdict('explorer-keyboard-main', false, { threw: e instanceof Error ? e.message.split('\n')[0] : String(e) })
    }
    await page.context().close()
  }

  if (wanted('explorer-units')) {
    // B2 task 6: every number the portal writes with a unit (kW, W, s, ms, tok/s, TPS) is joined to it by a narrow
    // no-break space, as the kit's guide asks (FieldValue), so no line breaks between "10.2" and "kW" (task 5 saw the
    // closed Power and cost line, since gone, do so). Read off the text the page shows, in every state that writes a unit: the
    // chart bar's Server power (four servers, and kw_other hardware; changed figures), the basis lines, the rack chart's lines, the
    // drawer, the chart's read-out on hover, and Run details. Then, on the four-server page, Server power's figures
    // each whole in their field with "kW" after it, at 1440 and at 375 (feedback round 1 task 3, F11).
    const PICKS4 =
      '#explorer?model=s3-picks&scen=1024%2F1024&view=runs&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300%7ERNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7ERNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7EH100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7EH200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
    const ODD =
      '#explorer?model=s3-odd-hardware&scen=1024%2F1024&on=RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-odd-hardware--202611240300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300%7ERTX-4090_1_vllm_0.11.0--baseline--text--s3-odd-hardware--202610010300%7EMI300X_1_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300&vs=RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300&rackview=show&kw_other=4'
    /** @type {[string, string, string][]} */
    const states = [
      ['default', '#explorer', ''],
      ['Server power with changed figures', '#explorer?kw_rngd=4&rack=20&rackview=show', ''],
      ['four servers', PICKS4, ''],
      ['kw_other hardware, rack chart', ODD, ''],
      ['rack chart, 20 kW', '#explorer?rackview=show&rack=20', ''],
      ['server power in line 3', '#explorer?y=out&table=tps_kw&kw_rngd=4', ''],
      ['X as Concurrency', '#explorer?x=conc&y=out', ''],
      ['Across releases', '#explorer?model=s3-releases&view=releases', ''],
      ['custom formula', '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1', ''],
      ['Image + text', '#explorer?task=image-text&model=s4-image', ''],
      ['the drawer', '#explorer?b=32', 'drawer'],
      ['the read-out on hover', '#explorer', 'hover'],
      ['Run details', runLink(TEXT, '&scen=1024%2F1024&b=1'), 'run'],
    ]
    /** @type {{ state: string, units: number, gaps: { what: string, seen: string }[] }[]} */
    const seen = []
    for (const [name, hash, act] of states) {
      const page = act === 'run' ? await fresh() : await explorer(hash)
      if (act === 'run') {
        await page.goto(base + hash)
        await page.waitForSelector('tbody button')
      }
      if (act === 'drawer') {
        await page.locator('table[aria-label^="Batches"] thead th[data-run] a').first().click()
        await page.waitForFunction(() => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open))
        await page.waitForTimeout(400)
      }
      if (act === 'hover') {
        const box = await page.locator('[data-facts] svg').first().boundingBox()
        if (box) await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5)
        await page.waitForTimeout(400)
      }
      // What a reader sees: the page's rendered text (the open drawer is in it), and the chart's own SVG text.
      const text = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('svg text')].map((t) => t.textContent ?? '')].join('\n'))
      seen.push({ state: name, units: (text.match(/\d\u202F(kW|W|ms|s|tok\/s|TPS)/gu) ?? []).length, gaps: unitGaps(text) })
      await page.context().close()
    }
    // Feedback round 1 task 3 (F11): each figure in its field followed by "kW", in Server power's popover on the chart
    // bar (layout plan, task 1). On the four-server page with the rack chart on, at 1440 and 375, each row's figure whole in its field (nothing cut), and its "kW" on the field's
    // line, after it, inside the popover.
    /** @type {{ width: number, rows: { label: string, value: string, unit: string, whole: boolean, after: boolean, inPanel: boolean }[] }[]} */
    const laid = []
    for (const width of [1440, 375]) {
      const page = await explorer(`${PICKS4}&rackview=show`, width)
      await openPower(page)
      await page.waitForTimeout(300)
      laid.push(
        await page.evaluate((w) => {
          const card = document.querySelector('[role="dialog"][aria-label="Server power"]')
          const cb = card?.getBoundingClientRect()
          const rows = [...(card?.querySelectorAll('.ui-field') ?? [])].map((f) => {
            const input = /** @type {HTMLInputElement | null} */ (f.querySelector('input'))
            const unit = f.querySelector('.server-power-unit')
            const ib = (f.querySelector('[data-slot="number-field"]') ?? input)?.getBoundingClientRect()
            const ub = unit?.getBoundingClientRect()
            return {
              label: f.querySelector('label')?.textContent ?? '',
              value: input?.value ?? '',
              unit: unit?.textContent ?? '',
              whole: !!input && input.scrollWidth <= input.clientWidth + 0.5,
              after: !!ib && !!ub && ub.left >= ib.right - 0.5 && ub.top >= ib.top - 0.5 && ub.bottom <= ib.bottom + 0.5,
              inPanel: !!cb && !!ub && ub.right <= cb.right + 0.5,
            }
          })
          return { width: w, rows }
        }, width),
      )
      await page.context().close()
    }
    // B2 task 8 (task 7's finding: "512²" / "image" at 375): line 1 under the chart's title breaks only between its
    // items. Each item after the model's name, found by its words in the text (not by the page's own spans), laid out
    // on one line, on Image + text at 1440 and 375, and on Text.
    /** @type {{ width: number, hash: string, line: string, items: string[], broken: string[] }[]} */
    const sub = []
    for (const hash of ['#explorer?task=image-text&model=s4-image', '#explorer?task=image-text&model=s4-image&view=releases', '#explorer'])
      for (const width of [1440, 375]) {
        const page = await explorer(hash, width)
        sub.push(
          await page.evaluate(({ w, h }) => {
            const el = document.querySelector('[data-basis="1"]')
            const line = el?.textContent ?? ''
            /** @type {Text[]} */
            const texts = []
            const walk = el ? document.createTreeWalker(el, NodeFilter.SHOW_TEXT) : null
            while (walk?.nextNode()) texts.push(/** @type {Text} */ (walk.currentNode))
            // A range over characters [from, to) of the line, across its text nodes.
            const rangeOf = (/** @type {number} */ from, /** @type {number} */ to) => {
              const r = document.createRange()
              let at = 0
              for (const t of texts) {
                const n = t.data.length
                if (from >= at && from <= at + n) r.setStart(t, from - at)
                if (to >= at && to <= at + n) {
                  r.setEnd(t, to - at)
                  break
                }
                at += n
              }
              return r
            }
            const items = line.split(', ')
            /** @type {string[]} */
            const broken = []
            let from = 0
            items.forEach((item, i) => {
              if (i > 0) {
                const tops = new Set([...rangeOf(from, from + item.length).getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top)))
                if (tops.size !== 1) broken.push(item)
              }
              from += item.length + 2
            })
            return { width: w, hash: h, line, items, broken }
          }, { w: width, h: hash }),
        )
        await page.context().close()
      }
    const subOk = sub.length === 6 && sub.every((x) => x.items.length >= 3 && x.broken.length === 0) && sub.filter((x) => x.hash.includes('image-text')).every((x) => / image$/.test(x.items.at(-1) ?? ''))
    verdict('explorer-units line 1 under the chart\'s title breaks only between its items ("512² image", "Image + text" each on one line), on Image + text at 1440 and 375, in two views, and on Text', subOk, sub)
    const ok =
      seen.every((s) => s.gaps.length === 0) &&
      seen.filter((s) => s.units > 0).length >= 10 &&
      laid.every((l) => l.rows.map((r) => r.label).join(',') === 'RNGD,RTX PRO 6000,H100,H200,Rack power' && l.rows.every((r) => r.unit === 'kW' && r.whole && r.after && r.inPanel))
    verdict('explorer-units every number written with a unit is joined to it by a narrow no-break space, in 13 states; on the four-server page Server power\'s five figures each sit whole in their field with "kW" after it, inside its popover, at 1440 and 375 (F11)', ok, {
      states: seen.map((s) => `${s.state}: ${s.units} joined${s.gaps.length ? `, GAPS ${JSON.stringify([...new Set(s.gaps.map((g) => `${g.what}: ${g.seen}`))])}` : ''}`),
      laid,
    })
  }

  if (wanted('homes')) {
    // Releases task 7, step A (strategy item 5): the two stand-ins written in many files get one home each, and this
    // holds what they do wherever they are used, before the move and after it. Every hidden text (a status line, a
    // disabled select's reason, the spoken words beside a mark) is a 1 × 1 px box, placed absolutely and clipped; every
    // first column made flush (kit ask K52) has no start padding, and its content starts on its panel title's words'
    // left edge within 0.5 px (or on its card's content edge, where the title is not drawn). Found by the shared classes and by the names the elements kept, so a place that loses the shared
    // class is still found, and fails.
    const HIDDEN = '.hidden-text, .view-bar-hidden, .ranked-bars-said, .command-block-status, .run-list-status, .batches-hidden, .data-hidden'
    const FLUSH = '.table-flush, .ranked-bars-model, .batches-batch, .runs-first'
    /** Each link, what must be drawn before it is read, and how many of each it must hold at least. @type {[string, string, string, number, number][]} */
    const links = [
      ['Explorer (Batches)', '#explorer', 'main tbody th[scope="row"]', 2, 2],
      ['Explorer (Pick runs…)', '#explorer?model=s3-picks&view=runs', 'main button:has-text("Copy link to these exact runs")', 1, 0],
      ['RNGD vs GPU', '#summary', '[data-summary] tbody th', 3, 2],
      ['Data (by run)', '#data?by=run', '[data-data-runs] tbody th', 1, 2],
      ['Releases, the arrows view', '#releases?view=arrows', '[data-releases-result="arrows"] tbody th', 1, 0],
      ['Releases, the table (every row)', '#releases?show=all', '[data-releases-result="table"] tbody th', 20, 10],
      ['Run details', runLink(TEXT, '&scen=1024%2F1024&b=1'), '.command-block-text', 1, 0],
    ]
    /** @type {{ name: string, hidden: number, flush: number, enough: boolean, badHidden: unknown[], badFlush: unknown[] }[]} */
    const seen = []
    for (const [name, hash, ready, hiddenAtLeast, flushAtLeast] of links) {
      const page = await fresh()
      await page.goto(base + hash)
      await page.waitForSelector(ready, { state: 'attached', timeout: 20000 })
      await page.waitForTimeout(400)
      const r = await page.evaluate(
        ([hiddenSel, flushSel]) => {
          /** The left edge of an element's first words. @param {Element} e */
          const wordsLeft = (e) => {
            const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, { acceptNode: (n) => ((n.textContent ?? '').trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) })
            const node = walk.nextNode()
            if (!node) return null
            const range = document.createRange()
            range.selectNodeContents(node)
            const text = node.textContent ?? ''
            range.setStart(node, text.length - text.trimStart().length)
            return range.getBoundingClientRect().left
          }
          const hidden = [...document.querySelectorAll(String(hiddenSel))].map((e) => {
            const c = getComputedStyle(e)
            const b = e.getBoundingClientRect()
            const ok = c.position === 'absolute' && Math.round(b.width) === 1 && Math.round(b.height) === 1 && c.overflow === 'hidden' && c.clipPath === 'inset(50%)' && c.whiteSpace === 'nowrap'
            return { what: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, ok, saw: ok ? undefined : { position: c.position, box: [b.width, b.height], overflow: c.overflow, clip: c.clipPath, wrap: c.whiteSpace } }
          })
          const flush = [...document.querySelectorAll(String(flushSel))].map((e) => {
            const title = e.closest('[data-slot="card"]')?.querySelector('[data-slot="card-header"] h2, h2')
            // Where the cell's content starts (its box less its start border and padding): its words, or the button
            // that holds them (Batches' b1… keep their own padding, by design).
            const c = getComputedStyle(e)
            const left = e.getBoundingClientRect().left + parseFloat(c.borderInlineStartWidth) + parseFloat(c.paddingInlineStart)
            // A title that isn't drawn (RNGD vs GPU's): where the card's content starts.
            const content = title?.matches('.hidden-text') ? title.closest('[data-slot="card"]')?.querySelector('[data-slot="card-content"]') : null
            const edge = content ? content.getBoundingClientRect().left + parseFloat(getComputedStyle(content).paddingInlineStart) : title ? wordsLeft(title) : null
            const pad = c.paddingInlineStart
            const ok = pad === '0px' && edge !== null && Math.abs(left - edge) <= 0.5
            return { what: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${(e.textContent ?? '').trim().slice(0, 20)}"`, ok, saw: ok ? undefined : { pad, left, edge, title: title?.textContent ?? null } }
          })
          return { hidden, flush }
        },
        [HIDDEN, FLUSH],
      )
      seen.push({
        name,
        hidden: r.hidden.length,
        flush: r.flush.length,
        enough: r.hidden.length >= hiddenAtLeast && r.flush.length >= flushAtLeast,
        badHidden: r.hidden.filter((x) => !x.ok).slice(0, 3),
        badFlush: r.flush.filter((x) => !x.ok).slice(0, 3),
      })
      await page.context().close()
    }
    verdict(
      'homes every hidden text is a 1 × 1 px box, absolute and clipped, on seven pages (Explorer\'s Batches and Pick runs…, RNGD vs GPU, Data, Releases\' table and arrows view, Run details)',
      seen.length === links.length && seen.every((x) => x.enough && x.badHidden.length === 0),
      seen.map((x) => ({ name: x.name, hidden: x.hidden, enough: x.enough, bad: x.badHidden })),
    )
    verdict(
      'homes each flush first cell has no start padding and starts on its panel title\'s left edge, or its card\'s where the title is not drawn, within 0.5 px (Batches, RNGD vs GPU\'s ranked rows, Data\'s runs, Releases\' table)',
      seen.length === links.length && seen.every((x) => x.enough && x.badFlush.length === 0),
      seen.map((x) => ({ name: x.name, flush: x.flush, enough: x.enough, bad: x.badFlush })),
    )
  }

  if (wanted('no-dots')) {
    // Each state, and what must be drawn before it is read. A formula's name is the reader's own words, so none holds one.
    const CHART = '[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'
    const POOL = '[data-pool-chart="ready"]'
    const PICKS = '#explorer?model=s3-picks&view=runs&newest=off&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300~RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300~RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--max-num-seqs-64--202611240300~H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
    /** @type {[string, string, string][]} */
    const states = [
      ['Explorer', '#explorer', CHART],
      ['Explorer, per 8-card server', '#explorer?y=out&scale=8card&table=total', CHART],
      ['Explorer, power per 8-card server', '#explorer?y=power&scale=8card', CHART],
      ['Explorer, users at the SLO', '#explorer?y=tpw&table=ttft99', CHART],
      ['Explorer, the rack chart', '#explorer?rackview=show', CHART],
      ['Explorer, a formula', '#explorer?y=custom&fy=out+*+a&p.a.RNGD.4=1&p.a.RTX-PRO-6000.2=2', CHART],
      ['Explorer, concurrency', '#explorer?x=conc&y=out', CHART],
      ['Explorer, same count', '#explorer?model=explorer-same-count', CHART],
      ['Explorer, best counts', '#explorer?model=explorer-best-layout&counts=best', CHART],
      ['Explorer, no multiple', '#explorer?slo=500', CHART],
      ['Explorer, Across releases', '#explorer?model=s3-releases&view=releases', CHART],
      ['Explorer, Pick runs…', PICKS, CHART],
      ['Explorer, Image + text', '#explorer?task=image-text', CHART],
      ['Explorer, Embedding', '#explorer?task=embedding', POOL],
      ['Explorer, Embedding Across releases', '#explorer?task=embedding&view=releases', POOL],
      ['Explorer, Embedding Pick runs…', '#explorer?task=embedding&view=runs', '[data-pool-chart]'],
      ['Explorer, Rerank', '#explorer?task=rerank', POOL],
      ['the run drawer', '#explorer?model=s3-commands&drawer=RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-commands--202611240300&b=8', 'dialog.run-drawer[open][data-drawer]'],
      ['RNGD vs GPU', '#summary?show=all', '[data-summary] tbody th'],
      ['RNGD vs GPU, best per side', '#summary?dev=best&metric=tpu&show=all', '[data-summary]'],
      ['RNGD vs GPU, one model picked', '#summary?metric=tpw&show=all&pick=s5-no-pairs', '[data-summary]'],
      ['RNGD vs GPU, Embedding', '#summary?task=embedding&metric=e2el', '[data-summary]'],
      ['RNGD vs GPU, Rerank', '#summary?task=rerank', '[data-summary]'],
      ['Releases, the table', '#releases?show=all', '[data-releases-result="table"] tbody th'],
      ['Releases, the arrows', '#releases?view=arrows&show=all', '[data-releases-result="arrows"] tbody th'],
      ['Releases, users at the SLO', '#releases?metric=users&show=all', 'main [role="toolbar"]'],
      ['Data, by run', '#data?by=run', '[data-data-runs] tbody th'],
      ['Data', '#data', 'main h2'],
      ['Run details', runLink(TEXT, '&scen=1024%2F1024&b=1'), '.command-block-text'],
      ['Run details, Embedding', runLink(OTHER), '.command-block-text'],
      ['Run details, Image + text', runLink('RNGD_4_furiosa-llm_2026.4.0--baseline--image-text--gemma-4-31B-it-FP8-block--mm-processor-kwargs-image-max_soft_tokens-560---202611030300', '&scen=768%2F1024%40512x512'), '.command-block-text'],
      ['Variants', '#variants', 'main'],
    ]
    /** @type {Record<string, string[]>} */
    const found = {}
    let opened = 0
    // Charts with something drawn, each with its read-out seen under the pointer; and those without, which fail the check:
    // a read-out never opened is never read. The kit's reading by keys holds no words of the portal's, so it isn't opened.
    let readOuts = 0
    /** @type {string[]} */
    const unread = []
    for (const [name, hash, ready] of states) {
      const page = await fresh()
      await page.goto(base + hash)
      await page.waitForSelector(ready, { state: 'attached', timeout: 20000 })
      await page.waitForFunction(() => !document.querySelector('main [aria-busy="true"]'), null, { timeout: 20000 })
      await page.waitForTimeout(250)
      /** @type {Set<string>} */
      const dots = new Set()
      const read = async () => {
        await page.waitForTimeout(200)
        for (const d of await page.evaluate(dotsInPage)) dots.add(d)
      }
      await read()
      // The pointer on each chart that draws a line or a bar: its read-out. A drawer covers the page and its charts.
      for (const chart of name === 'the run drawer' ? [] : await page.locator('main :is([data-slot="pareto-chart"], [data-slot="bar-chart"]):has(.ui-pareto-chart-curve, .ui-bar-chart-bar)').all()) {
        // At the middle of the first line or bar drawn, since the kit reads only where something is drawn; its read-out is a
        // card, or a strip in a narrow chart.
        const failed = await chart
          .evaluate((host) => {
            const mark = host.querySelector('.ui-pareto-chart-curve, .ui-bar-chart-bar')?.getBoundingClientRect() ?? new DOMRect()
            const svg = host.querySelector(':scope > svg')?.getBoundingClientRect() ?? new DOMRect()
            return { x: mark.x + mark.width / 2 - svg.x, y: mark.y + mark.height / 2 - svg.y }
          })
          .then((position) => chart.locator('> svg').hover({ position, timeout: 3000 }))
          .then(() => chart.locator(':is([data-slot$="-chart-card"], [data-slot$="-chart-strip"]):visible').first().waitFor({ timeout: 3000 }))
          .then(() => undefined, (/** @type {Error} */ e) => String(e.message).split('\n')[0])
        if (failed === undefined) readOuts++
        else unread.push(`${name}, ${await chart.getAttribute('data-slot')}: ${failed}`)
        await read()
      }
      // Each list, the server power fields, the method note and the Export menu, one at a time. A drawer covers the page.
      if (name !== 'the run drawer') {
        for (const opener of await page.locator('main :is([role="combobox"], [data-control="power"], [data-method-note], [aria-haspopup="menu"], button[aria-describedby]):not([disabled]):visible').all()) {
          await opener.scrollIntoViewIfNeeded()
          await opener.click({ timeout: 3000 })
          opened++
          await read()
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
      }
      if (dots.size) found[name] = [...dots]
      await page.context().close()
    }
    verdict('no-dots no "·" in any text, spoken name, tooltip or field on the six pages, Embedding and Rerank among them, as each opens, under the pointer and with each of its lists, menus and notes open', Object.keys(found).length === 0 && opened >= 60 && unread.length === 0 && readOuts >= 22, { ...Object.fromEntries(Object.entries(found).map(([k, v]) => [k, { dots: v.length, first: v.slice(0, 4) }])), states: states.length, opened, readOuts, unread })
  }

  if (wanted('explorer-narrow')) {
    /** @type {{ hash: string, select?: number, width: number, wide: string[] }[]} */
    const seen = []
    for (const [hash, select] of /** @type {[string, number | undefined][]} */ ([
      ['#explorer', 32],
      ['#explorer?model=explorer-same-count&counts=hand&rn=4&gn=2&table=ttft99', 64],
      ['#explorer?model=no-client-command', undefined],
      ['#explorer?x=conc&y=out', undefined],
      ['#explorer?view=releases', undefined],
      ['#explorer?model=s3-releases&view=releases', 8],
      ['#explorer?task=image-text', undefined],
      // Pick runs… (slice 3 task 7): the list under its row, six runs ticked, a stale ID's warning above the chart.
      ['#explorer?model=s3-picks&view=runs&newest=off&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300~RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300~RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--max-num-seqs-64--202611240300~H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300~RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300~RNGD_4_furiosa-llm_2026.1.0--baseline--text--s3-picks--202601010300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300', 8],
    ])) {
      const page = await explorer(hash, 375)
      if (select !== undefined) {
        await page.locator(`tr[data-batch="${select}"] th button`).click()
        await page.waitForTimeout(200)
      }
      // The page's width, and what pokes past the window outside a box that scrolls sideways by design (the kit's
      // table box, a chip row's scroll area, the bar's tab row).
      const r = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        wide: [...document.querySelectorAll('main *')]
          .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.ui-scroll-area, [data-slot="table-container"], .ui-table-container'))
          .slice(0, 5)
          .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
      }))
      seen.push({ hash, select, ...r })
      await page.context().close()
    }
    verdict('explorer-narrow at 375 px no Explorer page is wider than the window (a row selected where named)', seen.every((x) => x.width <= 375), seen)
  }

  // The scripts' verdicts: one per script, from its own PASS, FAIL and SKIP lines. A serial run gives each as its script
  // ends; a lanes run, once every lane has ended, in the list's order, so both give the same verdict list.
  /** @type {{ script: string, line: string }[]} */
  const skipped = []
  const scriptVerdict = (/** @type {ScriptRun} */ r) => {
    const lines = tallyLines(r.seen)
    for (const line of lines.skipped) skipped.push({ script: r.name, line })
    const name = `${r.name} (scripts/${r.file}${r.own.length ? ` ${r.own.join(' ')}` : ''})`
    verdict(name, r.code === 0 && lines.fail === 0 && lines.pass > 0, `${lines.pass} PASS, ${lines.fail} FAIL, ${lines.skip} SKIP, exit ${r.code}`, false)
    // The script's run itself, apart from its checks (tooling task 2, #13): ended by a signal, no verdict printed, or red
    // with no failed check is the runner's or the machine's failure, a diagnostic.
    const broken = r.code === null ? 'ended by a signal before it finished' : lines.pass + lines.fail + lines.skip === 0 ? `printed no verdict (exit ${r.code})` : r.code !== 0 && lines.fail === 0 ? `exited ${r.code} with no failed check` : null
    if (broken && ids) console.log(diagnosticLine(`${r.name} ${broken}`))
  }
  /** A guard of the lanes run, kept out of the verdict list (a serial run has none). @type {(name: string, ok: boolean, saw: string) => void} */
  const guard = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  lanes: ${name}: ${saw}`)
  }
  if (lanesDone) {
    await lanesDone
    for (const [name] of CHECK_SCRIPTS) {
      const r = results.get(name)
      if (r) scriptVerdict(r)
    }
  } else {
    for (const [name, file, defaults] of CHECK_SCRIPTS) {
      if (!wanted(name)) continue
      const own = scriptArgs(defaults, only === name ? passed : [])
      const r = await runScript(name, file, own, true)
      results.set(name, r)
      scriptVerdict(r)
    }
  }

  // The verdict list of a full run: this script's verdicts, then each script's, in the list's order. Under
  // PORTAL_RUN_OUT a run of one name writes its own list too, into its own folder (a rerun the gates judge, #7).
  if (only !== undefined && process.env['PORTAL_RUN_OUT']) {
    const list = verdictList([{ script: OWN, lines: ownLines }, ...CHECK_SCRIPTS.filter(([n]) => results.has(n)).map(([n]) => ({ script: n, lines: results.get(n)?.seen ?? [] }))])
    mkdirSync(dirname(VERDICTS.latest), { recursive: true })
    writeFileSync(VERDICTS.latest, list.join('\n') + '\n')
    console.log(`\nverdict list of this run (${only}): ${list.length} verdicts -> ${VERDICTS.latest}`)
  }
  if (only === undefined) {
    const list = verdictList([{ script: OWN, lines: ownLines }, ...CHECK_SCRIPTS.map(([n]) => ({ script: n, lines: results.get(n)?.seen ?? [] }))])
    const text = list.join('\n') + '\n'
    mkdirSync(CHECKS_DIR, { recursive: true })
    mkdirSync(dirname(VERDICTS.latest), { recursive: true })
    writeFileSync(VERDICTS.latest, text)
    const saved = existsSync(VERDICTS.base) ? readFileSync(VERDICTS.base, 'utf8') : null
    const c = saved === null ? null : compareVerdicts(saved, text)
    console.log(`\nverdict list: ${list.length} verdicts -> ${VERDICTS.latest}`)
    if (lanes) {
      const missing = CHECK_SCRIPTS.filter(([n]) => !results.has(n)).map(([n]) => n)
      if (missing.length && ids) console.log(diagnosticLine(`lanes: not run: ${missing.join(', ')}`))
      guard('every check script ran in a lane', missing.length === 0, missing.length ? `not run: ${missing.join(', ')}` : `${results.size} of ${CHECK_SCRIPTS.length}, in ${LANES.length} lanes: ${LANES.map((l) => l.map((n) => `${n} ${((results.get(n)?.ms ?? 0) / 1000).toFixed(0)} s`).join(' + ')).join(' | ')}`)
      // A lanes run may save the list (21 Dec; Releases task 7, step B), after its diff has been read: under
      // CHECKS_VERDICTS_SAVE=1 the whole diff is printed, not judged, and the list is saved below if every check passed.
      if (saveVerdicts) console.log(c ? `  ${c.diff.length} lines differ from the saved list (${VERDICTS.base})${c.diff.length ? `:\n   ${c.diff.join('\n   ')}` : ''}` : `  (none saved at ${VERDICTS.base})`)
      else if (!c) guard('the verdict list equals the one a serial run saved', false, `none saved at ${VERDICTS.base}; save one: CHECKS_VERDICTS_SAVE=1 node scripts/browser-checks.mjs --lanes`)
      else guard('the verdict list equals the one a serial run saved, name for name', c.diff.length === 0, c.diff.length ? `${c.diff.length} lines differ:\n   ${c.diff.slice(0, 12).join('\n   ')}` : `${list.length} verdicts`)
    }
    if (saveVerdicts) {
      if (failed || skipped.length) throw new Error('CHECKS_VERDICTS_SAVE=1 saves only a run with every check passed and none skipped')
      const twice = repeatedVerdicts(list)
      const unnamed = list.filter((l) => l.split('\t')[1] === 'UNNAMED')
      if (twice.length || unnamed.length) throw new Error(`CHECKS_VERDICTS_SAVE=1 saves only a list whose every verdict is named once; give these distinct names, or print them through printVerdict:\n   ${[...twice, ...unnamed].join('\n   ')}`)
      writeFileSync(VERDICTS.base, text)
      console.log(`  saved as the list a lanes run must equal: ${VERDICTS.base}`)
    } else if (lanes) {
      // judged above
    } else if (!c) console.log(`  (none saved; CHECKS_VERDICTS_SAVE=1 npm run checks saves one)`)
    else console.log(c.diff.length ? `  ${c.diff.length} lines differ from the saved list (${VERDICTS.base}); a lanes run would fail on that` : `  equal to the saved list (${VERDICTS.base})`)
  }

  // Task 10, Codex code review 12: a run that ran no check passes nothing (an `only` that names no check or script).
  if (ran === 0) diagnostic(`at least one check ran${only ? ` for "${only}"` : ''}`, 'none ran')
  console.log(`\n${checksSummary(failed, skipped)}`)
  return failed ? 1 : 0
})
