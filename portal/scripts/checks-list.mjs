// The check scripts `npm run checks` runs against the assembled site, and the lanes `--lanes` runs them in (tooling
// task 1; process speed plan, change 3). browser-checks.mjs reads both from here, so a script added to the list and
// to no lane stops a lanes run before it starts (gate-lib.mjs lanesProblems).

/** Each script: its name (what `npm run checks -- <name>` selects), its file, and the arguments a full run gives it. */
/** @type {readonly (readonly [string, string, readonly string[]])[]} */
export const CHECK_SCRIPTS = [
  ['explorer-layout', 'explorer-layout.mjs', []],
  ['explorer-batches', 'explorer-batches.mjs', []],
  ['explorer-chart', 'explorer-chart.mjs', ['--only', 'guide,hover,swatch,onepoint,links,caption,note']],
  ['explorer-resolved', 'explorer-resolved.mjs', ['--only', 'visit,runs,embed']],
  ['explorer-views', 'explorer-views.mjs', []],
  ['explorer-drawer', 'explorer-drawer.mjs', []],
  ['explorer-options', 'explorer-options.mjs', []],
  ['explorer-image', 'explorer-image.mjs', []],
  ['explorer-export', 'explorer-export.mjs', []],
  ['explorer-pooling', 'explorer-pooling.mjs', []],
  ['explorer-pooling-six', 'explorer-pooling.mjs', ['--set', 'six']],
  ['summary-checks', 'summary-checks.mjs', []],
  ['data-checks', 'data-checks.mjs', []],
  ['releases-checks', 'releases-checks.mjs', []],
  ['releases-six', 'releases-checks.mjs', ['--set', 'six']],
  ['scroll-checks', 'scroll-checks.mjs', ['--gated']],
  ['kit-probes', 'kit-probes.mjs', []],
]

/**
 * The arguments a check script runs with: its own, with those passed on the command line (`npm run checks -- <name> …`)
 * added, never in place of them, so `releases-six --only note` is still the six set's. A passed `--only` chooses among
 * the parts, so it alone takes the place of a script's own `--only`.
 * @param {readonly string[]} defaults @param {readonly string[]} passed @returns {string[]}
 */
export function scriptArgs(defaults, passed) {
  const at = passed.includes('--only') ? defaults.indexOf('--only') : -1
  return [...defaults.filter((_, i) => at < 0 || (i !== at && i !== at + 1)), ...passed]
}

/** The checks run on the six set's site, which browser-checks.mjs serves beside the main one (Releases task 7; Embedding
 * and Rerank's six-set pass, slice 8 task 2). */
export const ON_SIX = Object.freeze(['releases-six', 'explorer-pooling-six'])

/**
 * The lanes, each run one script after another, all lanes at once, beside browser-checks.mjs's own checks (about 45 s,
 * in its own process meanwhile). Three lanes, not five (21 Dec; Releases task 7, step B): five used more memory than
 * the Mac has. The scroll checks keep a lane to themselves. The scripts that time the method note's 150 ms hover rest
 * (explorer-chart's `note`, summary-checks, releases-checks) are never in the scroll lane and never two at once in one
 * lane: RNGD vs GPU and the chart one after another in the second lane, as before; Releases in the third. With the
 * scroll lane alone, three lanes cannot give each of the three a lane of its own. The rest are balanced by the seconds
 * each took in a serial run on 16 Dec at c78d202 (tooling-1 report): scroll 338; summary 155 + chart 46 + layout 56 +
 * options 73 + drawer 71 + batches 34 + resolved 16 = 451; releases 168 + the six pass + kit probes (a few seconds) +
 * data 89 + export 54 + views 33 + image 22. The six pass follows Releases, in Releases' lane. Embedding and Rerank's
 * two passes (slice 8 task 2) end the third lane, the six one last.
 * @type {readonly (readonly string[])[]}
 */
export const LANES = [
  ['scroll-checks'],
  ['summary-checks', 'explorer-chart', 'explorer-layout', 'explorer-options', 'explorer-drawer', 'explorer-batches', 'explorer-resolved'],
  ['releases-checks', 'releases-six', 'kit-probes', 'data-checks', 'explorer-export', 'explorer-views', 'explorer-image', 'explorer-pooling', 'explorer-pooling-six'],
]

/** The name browser-checks.mjs's own checks go under in the verdict list. */
export const OWN = 'browser-checks'
