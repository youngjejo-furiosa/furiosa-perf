/// <reference lib="dom" />
// RNGD vs GPU in the new app against the old page (slice 5): the part of `npm run parity -- --only summary`. Both sites
// are served by parity.mjs (old 5183, new 5184) from the same data folder.
//
// Each later task of the slice adds its comparison to COMPARISONS (task 4: the settings resolved, the runs loaded and
// each model's two run IDs; task 5: every fact of plan section 3 worked out by the domain modules; tasks 6 to 8: the
// page itself), reading the old page with scripts/summary-old.mjs. Task 1 (the plan's Codex review, #12 and #14, as
// portal-orch called them) set up the suite: a suite that compares no fact fails, so `--only summary` cannot pass by
// comparing nothing, and neither can a run whose filter leaves no link.
//
// The old page is read live for every link, once per address (a comparison that needs another address, such as the
// second oracle of D100 (5), reads that too). The domain modules are loaded through Vite with no server and no port, as
// scripts/explorer-best.mjs does, and given the new site's index, featured list and run files.
//
// The suite joins the full `npm run parity` in task 9 (SUMMARY_IN_FULL_RUN).
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { PORTAL, SITE_NEW } from './harness.mjs'
import { FEATURED_DIR, readSummaryLinks, readSummaryOld, SUMMARY_LINK_COUNT, summaryOldPage } from './summary-old.mjs'

/** @typedef {import('./summary-old.mjs').SummaryLink} SummaryLink */
/** @typedef {{ fact: string, old: unknown, new: unknown, accepted?: string }} Found */
/**
 * What a comparison is given beside the link: the old page's facts for an address (read once), the new site's data, and
 * the portal's modules.
 * @typedef {{
 *   oldFacts: (address: string, featured: string | null) => Promise<Record<string, any>>,
 *   load: (path: string) => Promise<Record<string, any>>,
 *   index: any, featured: (link: SummaryLink) => any, file: (id: string) => any, settingsOf: (address: string) => Record<string, string>,
 *   hardware: string[], runOf: (id: string) => any,
 * }} Context
 */
/**
 * One comparison of the suite: for a link, the facts it compared and the differences it found. A difference with
 * `accepted` (its reason) is printed and does not fail the run. `listed` gives the differences the plan lists for it: on
 * a run of every link each must be seen at least once, so a change the page is meant to make cannot quietly go back to
 * the old page's way (which would compare equal) and still pass.
 * @typedef {{ name: string, compare: (o: { browser: import('playwright-core').Browser, oldBase: string, newBase: string, link: SummaryLink, ctx: Context }) => Promise<{ counted: number, found: Found[] }>, listed?: (ctx: Context) => Promise<string[]> }} Comparison
 */

export const SUMMARY_IN_FULL_RUN = false

// D100 (5): why the new page's Devices differ from the old page's on these addresses.
const POOLING_BEST = 'D100 (5): dev=best on Embedding or Rerank applies Same as RNGD, the option the control shows; the old page scored by the shown metric (D90)'

/** The old address with dev=match: the second oracle for an address asking Best per side on a pooling task (Codex #9). @param {string} address */
function atMatch(address) {
  const at = address.indexOf('?')
  const q = new URLSearchParams(at < 0 ? '' : address.slice(at + 1))
  q.set('dev', 'match')
  return `${at < 0 ? address : address.slice(0, at)}?${q}`
}

/** @type {Comparison[]} */
export const COMPARISONS = [
  {
    // Task 4: the settings the page settles on, the runs it loads, each model's count per side, every run evaluated at
    // its count with its value, and each model's two runs (state.ts, pick.ts), against the old page (summary.js:5-89).
    name: 'which runs are compared (task 4)',
    async compare({ link, ctx }) {
      const { oldPickFacts, newPickFacts, comparePickFacts, asksPoolingBest, poolingBestAccepted } = await ctx.load('/src/domain/summary/pick-facts.testing.ts')
      const settings = ctx.settingsOf(link.new)
      const now = newPickFacts(ctx.index, ctx.featured(link), settings, ctx.file)
      const old = oldPickFacts(await ctx.oldFacts(link.old, link.featured))
      const { counted, found } = comparePickFacts(old, now, ctx.hardware)
      if (!asksPoolingBest(settings, now)) return { counted, found }
      // D90, D100 (5), Codex #9: the new page must equal the old page at dev=match, and may differ from the old page at
      // the address itself only where the old page applied Best per side there.
      const oracle = oldPickFacts(await ctx.oldFacts(atMatch(link.old), link.featured))
      const second = comparePickFacts(oracle, now, ctx.hardware)
      const accepted = old.settings.dev === 'best' && poolingBestAccepted(old, now)
      return {
        counted: counted + second.counted,
        found: [
          ...found.map((/** @type {Found} */ f) => (accepted ? { ...f, accepted: POOLING_BEST } : f)),
          ...second.found.map((/** @type {Found} */ f) => ({ ...f, fact: `${f.fact}, against the old page at dev=match` })),
        ],
      }
    },
  },
  {
    // Task 5: the ranking, the bars and the words worked out by rank.ts, batches.ts and words.ts against the old page:
    // the order, each side's value and bound, the ratios, Show and "more", the bar scale and lengths, each row's notes,
    // values, multiple with its mark and colour, the tiles, the pick and the picked heading, the per-batch groups with
    // their labels, the series, legend and axis titles, the title, caption, method and key, and the empty lines (plan
    // section 3; the slice's gate). Numbers within 1e-9, text after D87's renaming; D100's differences are accepted
    // with their reason, each fact once per link.
    name: 'ranking, bars and words (task 5)',
    listed: async (ctx) => Object.values((await ctx.load('/src/domain/summary/rank-facts.testing.ts')).REASONS),
    async compare({ link, ctx }) {
      const { oldRankFacts, newRankFacts, compareRankFacts, asksPoolingBest, poolingBestApplied } = await ctx.load('/src/domain/summary/rank-facts.testing.ts')
      const settings = ctx.settingsOf(link.new)
      const now = newRankFacts(ctx.index, ctx.featured(link), settings, ctx.file)
      const old = oldRankFacts(await ctx.oldFacts(link.old, link.featured))
      const { counted, found } = compareRankFacts(old, now, ctx.hardware, ctx.runOf)
      // D90, D100 (5), Codex #9: Best per side asked on Embedding or Rerank. The new page must equal the old page at
      // dev=match, and may differ from the old page at the address itself only where the old page applied Best per side
      // while its control read "Same as RNGD".
      if (!asksPoolingBest(settings, now)) return { counted, found }
      const oracle = oldRankFacts(await ctx.oldFacts(atMatch(link.old), link.featured))
      const second = compareRankFacts(oracle, now, ctx.hardware, ctx.runOf)
      const accepted = poolingBestApplied(old) && now.context.dev === 'match'
      return {
        counted: counted + second.counted,
        found: [
          ...found.map((/** @type {Found} */ f) => (accepted && !f.accepted ? { ...f, accepted: POOLING_BEST } : f)),
          ...second.found.map((/** @type {Found} */ f) => ({ ...f, fact: `${f.fact}, against the old page at dev=match` })),
        ],
      }
    },
  },
]

/**
 * Runs the RNGD vs GPU comparison. Prints as it goes; returns the number of unexpected differences, plus one when no
 * fact was compared at all, or when the link list is not the fixed one.
 * @param {{ browser: import('playwright-core').Browser, oldBase: string, newBase: string, filter?: string }} o
 */
export async function summaryParity({ browser, oldBase, newBase, filter }) {
  const all = readSummaryLinks()
  const links = all.filter((l) => !filter || `${l.name} ${l.old} ${l.new}`.includes(filter))
  console.log(`\nRNGD vs GPU: ${links.length} of ${all.length} links from tests/links/summary.txt; ${COMPARISONS.length} comparisons`)
  let bad = 0
  if (all.length !== SUMMARY_LINK_COUNT) {
    console.log(`DIFFERENT  the link list holds ${SUMMARY_LINK_COUNT} links\n     old: ${SUMMARY_LINK_COUNT}\n     new: ${all.length}`)
    bad++
  }
  const vite = await createServer({
    configFile: false,
    root: PORTAL,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const page = await summaryOldPage(browser)
  /** @type {string[]} */
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let compared = 0
  /** @type {Map<string, number>} */
  const acceptedCount = new Map()
  try {
    const load = (/** @type {string} */ path) => vite.ssrLoadModule(path)
    const { decodeRunFile } = await load('/src/data/point.ts')
    const { hashCodec } = await load('/src/settings/codec.ts')
    const index = JSON.parse(readFileSync(join(SITE_NEW, 'data', 'index.json'), 'utf8'))
    const siteFeatured = JSON.parse(readFileSync(join(SITE_NEW, 'featured.json'), 'utf8'))
    const runById = new Map(index.runs.map((/** @type {any} */ r) => [r.id, r]))
    /** @type {Map<string, any>} */
    const files = new Map()
    /** @type {Map<string, Promise<Record<string, any>>>} */
    const read = new Map()
    /** @type {Context} */
    const ctx = {
      load,
      index,
      hardware: [...new Set(index.runs.map((/** @type {any} */ r) => r.hw))],
      runOf: (id) => runById.get(id),
      featured: (link) => (link.featured ? JSON.parse(readFileSync(join(FEATURED_DIR, link.featured), 'utf8')) : siteFeatured),
      file(id) {
        if (!files.has(id)) files.set(id, decodeRunFile(JSON.parse(readFileSync(join(SITE_NEW, 'data', 'runs', `${id}.json`), 'utf8'))))
        return files.get(id)
      },
      // What location.hash gives for the address, read by the portal's codec, as the page reads it.
      settingsOf: (address) => hashCodec.read({ hash: new URL(`https://portal.invalid/${address}`).hash, search: '' }).settings,
      oldFacts(address, featured) {
        const key = `${address} ${featured ?? ''}`
        if (!read.has(key)) read.set(key, readSummaryOld(page, oldBase, address, featured))
        return /** @type {Promise<Record<string, any>>} */ (read.get(key))
      },
    }
    for (const link of links) {
      for (const c of COMPARISONS) {
        const { counted, found } = await c.compare({ browser, oldBase, newBase, link, ctx })
        compared += counted
        const unexpected = found.filter((x) => !x.accepted)
        console.log(`${unexpected.length ? 'DIFFERENT' : 'same     '}  ${c.name}: ${link.name}  (${counted} facts${found.length > unexpected.length ? `, ${found.length - unexpected.length} accepted` : ''})`)
        for (const x of found) {
          console.log(`   ${x.accepted ? 'accepted: ' : ''}${x.fact}\n     old: ${JSON.stringify(x.old)?.slice(0, 600)}\n     new: ${JSON.stringify(x.new)?.slice(0, 600)}`)
          if (x.accepted) acceptedCount.set(x.accepted, (acceptedCount.get(x.accepted) ?? 0) + 1)
        }
        bad += unexpected.length
      }
    }
    if (!filter) {
      for (const c of COMPARISONS) {
        for (const reason of (await c.listed?.(ctx)) ?? []) {
          if (acceptedCount.has(reason)) continue
          console.log(`DIFFERENT  ${c.name}: a listed difference is seen on some link\n     old: ${reason}\n     new: on no link`)
          bad++
        }
      }
    }
  } finally {
    await page.close()
    await vite.close()
  }
  if (errors.length) {
    console.log(`\nErrors thrown by the old page:\n  ${errors.join('\n  ')}`)
    bad += errors.length
  }
  console.log(`\nRNGD vs GPU: ${compared} facts compared`)
  console.log('Accepted differences (do not fail the run):')
  for (const [reason, n] of acceptedCount) console.log(`  ${String(n).padStart(3)} × ${reason}`)
  if (compared === 0) {
    console.log(`DIFFERENT  RNGD vs GPU compares at least one fact\n     ${COMPARISONS.length ? 'no link matched the filter' : 'no comparison is built yet (tasks 4 to 9 add them)'}`)
    bad++
  }
  console.log(bad ? `\nRNGD vs GPU FAIL: ${bad} unexpected differences or missing comparisons` : '\nRNGD vs GPU PASS: no unexpected difference')
  return bad
}
