// The two reference sets and their site pairs (slice 6 plan, D147; plan review Codex #5, #6).
//
// main  the fixtures plus tests/results-extra, built by `npm run site:old` into .local/site-old and assembled beside
//       the app by `npm run site` into .local/site-new. Every suite reads it.
// six   tests/results-six alone (a model on six RNGD releases, and the other cases the main set lacks), built by
//       `npm run site:six-old` into .local/site-six-old and by `npm run site:six` into .local/site-six-new. Only the
//       Releases suite and its pictures read it, so the other suites' saved records cannot move with it.
//
// A site's set is told by its own index, never by its folder name alone: a six-set site holds only `six/…` models,
// a main-set site none. So a reader serving one set's folder that holds the other's data fails, and `npm run site`
// refuses to assemble one set's data into the other's folder.
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'

/** The site folders of each set, relative to portal/. */
export const SETS = /** @type {const} */ ({
  main: { old: '.local/site-old', new: '.local/site-new' },
  six: { old: '.local/site-six-old', new: '.local/site-six-new' },
})
/** @typedef {keyof typeof SETS} SetName */

/** The six set's model ids start with this (tests/results-six/make-six-runs.mjs). */
export const SIX_PREFIX = 'six/'
/** The run the six set exists for: one model on six RNGD releases at ×8, real data's shape. */
export const SIX_SENTINEL = /** @type {const} */ ({
  model: 's6-six',
  n: 8,
  versions: ['2026.4.0', '2026.5.0b0', '2026.5.0b1', '2026.5.0b3', '2026.5.0b4', '2026.5.0b5'],
})

/**
 * The set an index belongs to. Throws on an empty index or one that mixes the sets.
 * @param {readonly { model_id?: string }[]} runs
 * @returns {SetName}
 */
export function setOfIndex(runs) {
  if (!runs.length) throw new Error('the index holds no run')
  const six = runs.filter((r) => String(r.model_id ?? '').startsWith(SIX_PREFIX)).length
  if (six && six < runs.length) throw new Error(`the index mixes the six set (${six} runs) with others (${runs.length - six})`)
  return six ? 'six' : 'main'
}

/**
 * Whether the six set's sentinel is in an index: its model measured at ×8 on each of its six releases (baseline Text
 * RNGD runs as configured).
 * @param {readonly { model?: string, n?: number, ver?: string, hw?: string, kind?: string, task?: string, variant?: string }[]} runs
 */
export function sentinelHolds(runs) {
  const vers = new Set(
    runs
      .filter((r) => r.model === SIX_SENTINEL.model && r.n === SIX_SENTINEL.n && String(r.hw).includes('RNGD') && r.kind === 'baseline' && r.task === 'text' && !r.variant)
      .map((r) => r.ver),
  )
  return SIX_SENTINEL.versions.every((v) => vers.has(v))
}

/**
 * The folder `npm run site` assembles into, from the set of the site it copies data from and the folder asked
 * (relative to portal/, or absolute; none: the set's own new site). Refused: anything but a `site-*` folder directly
 * under .local/; either set's old site (only the report command builds those); the six set's data anywhere but its
 * own new site, and the main set's data there.
 * @param {string} portal @param {SetName} from @param {string | undefined} asked
 */
export function siteTarget(portal, from, asked) {
  const local = join(portal, '.local')
  const out = asked === undefined ? join(portal, SETS[from].new) : isAbsolute(asked) ? resolve(asked) : resolve(portal, asked)
  if (dirname(out) !== local || !basename(out).startsWith('site-')) throw new Error(`${out} is not a site-* folder directly under ${local}`)
  for (const set of /** @type {SetName[]} */ (['main', 'six'])) {
    if (out === join(portal, SETS[set].old)) throw new Error(`${out} is the ${set} set's old site, built only by the report command`)
  }
  const sixOut = out === join(portal, SETS.six.new)
  if ((from === 'six') !== sixOut) {
    throw new Error(from === 'six' ? `the six set's data goes only into ${SETS.six.new}, not ${out}` : `${out} is the six set's new site; the data copied holds no six set`)
  }
  return out
}
