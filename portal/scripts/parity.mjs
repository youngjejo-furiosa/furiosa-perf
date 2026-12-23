/// <reference lib="dom" />
// `npm run parity`: Run details in the new app against the old viewer, both served locally from the same data.
//
// It serves the old viewer's reference site (.local/site-old, from `npm run site:old`) and the new app assembled
// beside the same data (.local/site-new, from `npm run site`; the npm script builds and assembles first), each on
// its own fixed port. It opens every link of tests/links/run-details.txt in both with headless Chrome, reads the
// same facts from each page, clicks each Copy button, follows the back link, and compares. Known differences, each
// with its reason, are listed in ACCEPTED below and do not fail the run; any other difference does (exit 1).
// Servers and browser are closed on every exit. The live portal plays no part.
//
// Then Explorer (slice 2, plan task 10): every link of tests/links/explorer.txt, the fresh default and Best per side,
// against the old Explorer and the old RNGD vs GPU page on the same two servers (scripts/explorer-parity.mjs, which
// lists what is compared and the accepted differences).
//
// Then RNGD vs GPU (slice 5): every link of tests/links/summary.txt against the old page (scripts/summary-parity.mjs,
// which lists what is compared and the one list of accepted differences). Part of the full run from slice 5 task 9.
//
// Then Data (slice 7, from task 5): every link of tests/links/data.txt against the old page (scripts/data-parity.mjs,
// which lists what is compared, task by task, and the one list of accepted differences).
//
// Then Releases (slice 6, from task 6): every link of tests/links/releases.txt against the old page, on both reference
// sets (scripts/releases-parity.mjs). Each set runs in a process of its own with its own servers on the same two ports,
// so this process closes its servers and browser first (plan review Codex #5). The npm script assembles both new sites.
//
//   npm run parity                         Run details, Explorer, RNGD vs GPU, Data, then Releases
//   npm run parity -- --only data          only Data; it fails as --only summary does
//   npm run parity -- --only releases      only Releases, both sets; it fails as --only summary does
//   npm run parity -- rerank               only links whose name or address contains "rerank" (every list)
//   npm run parity -- --only explorer      only Explorer (or --only run-details); a filter may follow
//   npm run parity -- --only summary       only RNGD vs GPU; it fails when it compares no fact, when the link list is
//                                          not its fixed count, or (with no filter) when a link is skipped. Any other
//                                          --only value fails the run (slice 5 task 1, Codex #12)
//   npm run parity -- --only explorer --part slice3,drawer   only those Explorer parts (slice2, slice3, drawer, slice4)
//   npm run parity -- --only run-details,summary,releases   those suites, in this script's order (tooling task 2:
//                                          one lane of scripts/parity-lanes.mjs); each named once
//   PARITY_SHOW=1 npm run parity           also print every Run details fact read
//   PARITY_ALL=1 npm run parity            print every Explorer difference, not the first 12 of each link
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { explorerParity } from './explorer-parity.mjs'
import { dataParity } from './data-parity.mjs'
import { summaryParity } from './summary-parity.mjs'
import { DATA_LINK_COUNT } from './data-old.mjs'
import { FactRecord, saveAsked } from './fact-record.mjs'
import { failedAssertion, launch, needSites, noteConditions, PORTAL, run, serve, SITE_NEW, SITE_OLD, stop } from './harness.mjs'
import { PARITY_SUITES, suiteLine } from './parity-suites.mjs'
import { runOut } from './run-out.mjs'
import { releasesParity } from './releases-parity.mjs'

const PORT_OLD = 5183
const PORT_NEW = 5184
const LINKS = join(PORTAL, 'tests', 'links', 'run-details.txt')
// Run details' fact record (feedback round 1 task 1): on a full run of its links, every fact read on both sides, link by
// link, with its outcome and both digests (fact-record.mjs). PARITY_RECORD_SAVE=1 saves it; later full runs must equal
// it line for line.
const RUN_RECORD = { base: join(PORTAL, '.local', 'parity', 'run-details-facts.txt'), latest: runOut(PORTAL, join(PORTAL, '.local', 'parity', 'run-details-facts.latest.txt')) }

/**
 * @typedef {Record<string, unknown>} Facts
 * @typedef {{ name: string, hash: string }} Link
 * @typedef {{ link: Link, old: Facts, new: Facts }} Context
 * @typedef {{ fact: string, reason: string, holds: (old: any, now: any, context: Context) => boolean }} Accepted
 */

// ---- the accepted differences ---------------------------------------------------------------------------------
// Each holds only for the exact difference named, so a further change to the same fact still fails.

/** The kw_ keys of an address, in order; and the address without them. @param {unknown} hash */
function splitKw(hash) {
  if (typeof hash !== 'string') return { rest: hash, kw: [] }
  const [page, query = ''] = hash.split('?')
  const all = [...new URLSearchParams(query)]
  const rest = all.filter(([k]) => !k.startsWith('kw_'))
  const q = new URLSearchParams(rest).toString()
  return { rest: q ? `${page}?${q}` : page, kw: all.filter(([k]) => k.startsWith('kw_')).map(([k, v]) => `${k}=${v}`).sort() }
}

/**
 * An old address to Explorer on Embedding or Rerank, its `scen` written as the request and the input length, which is what
 * the view reads: "512/0#16" is batch=16&len=512, and "512/0" one text; undefined for any other address. Its kw_ keys
 * are left out. @param {unknown} hash
 */
function pooledLink(hash) {
  const [page, query = ''] = String(splitKw(hash).rest).split('?')
  const q = new URLSearchParams(query)
  const [, len, batch = '1'] = /^(\d+)\/0(?:#(\d+))?$/.exec(q.get('scen') ?? '') ?? []
  if (page !== '#explorer' || !['embedding', 'rerank'].includes(q.get('task') ?? '') || !len) return undefined
  q.delete('scen')
  q.set('batch', batch)
  q.set('len', len)
  return `${page}?${q}`
}

/** @type {Accepted[]} */
const ACCEPTED = [
  ...['backTarget', 'arrival'].map((fact) => ({
    fact,
    reason:
      'On Embedding and Rerank the back link names the request and the input length shown; the old one named the shape as `scen`, which that view never read, so it opened the default ones (slice 8 task 8).',
    holds: (/** @type {any} */ old, /** @type {any} */ now, /** @type {Context} */ { link }) => {
      const n = splitKw(now)
      return pooledLink(old) !== undefined && pooledLink(old) === n.rest && JSON.stringify(n.kw) === JSON.stringify(splitKw(link.hash).kw)
    },
  })),
  {
    fact: 'title',
    reason:
      'The page title is "RUN DETAILS" with the model ID on the line under it; the old page used the model ID as its title (plan, section 1 and task 4).',
    holds: (old, now, { old: o }) => now === 'RUN DETAILS' && (old === o.modelId || (old === null && o.status !== undefined)),
  },
  {
    fact: 'hardwareDot',
    reason: "The hardware's colour dot before the run line is left out until kit ask K1 gives a colour per hardware (task 4).",
    holds: (old, now) => old === '●' && now === null,
  },
  {
    fact: 'serverCopyButton',
    reason:
      'The Server Copy button moved from the panel head onto the command block and reads "Copy", so the block looks the same everywhere (D11, task 5).',
    holds: (old, now) => old === 'Copy command, in the panel head' && now === 'Copy, on the block',
  },
  {
    fact: 'backTarget',
    reason:
      "The back link carries the address's kw_ (server power) keys; the old viewer left them out of the link and its router added them on arrival (the settings store's hrefFor, task 2 and task 4). Without the kw_ keys the link is the same.",
    holds: (old, now, { link }) => {
      const o = splitKw(old), n = splitKw(now), asked = splitKw(link.hash)
      return o.rest === n.rest && o.kw.length === 0 && JSON.stringify(n.kw) === JSON.stringify(asked.kw)
    },
  },
  {
    fact: 'arrival',
    reason:
      'After following the back link both apps hold the same settings, but the kw_ keys sit first in the new address (they came with the link) and last in the old one (its router appended them on arrival).',
    holds: (old, now) => {
      const o = splitKw(old), n = splitKw(now)
      return old !== now && o.rest === n.rest && o.kw.length > 0 && JSON.stringify(o.kw) === JSON.stringify(n.kw)
    },
  },
]

// ---- reading a page --------------------------------------------------------------------------------------------
// The same facts from each page, named alike. Text is read as written (textContent), except the title, which is
// read as shown (innerText), since the new one is set in capitals by the kit.

// Every text the page hands the clipboard, in order, whether or not the clipboard accepts it.
const RECORD_COPIES = () => {
  const clip = navigator.clipboard
  if (!clip) return // about:blank, between links
  const write = clip.writeText.bind(clip)
  /** @type {string[]} */
  const copied = []
  Object.assign(window, { __copied: copied })
  clip.writeText = (text) => {
    copied.push(text)
    return write(text).catch(() => {})
  }
}

/** @returns {Facts} */
function readOld() {
  const text = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '') : null)
  const panels = [...document.querySelectorAll('section.panel')]
  const panel = (/** @type {string} */ t) => panels.find((s) => s.querySelector('h2')?.textContent === t)
  const back = [...document.querySelectorAll('a')].find((a) => a.textContent?.startsWith('← Explorer'))
  const h1 = document.querySelector('#app h1')
  const status = document.querySelector('#app > .status')
  if (status) return { title: h1 ? /** @type {HTMLElement} */ (h1).innerText : null, status: text(status), address: location.hash }
  const server = panel('Server'), bench = panel('Benchmark'), env = panel('Environment')
  if (!server || !bench || !env) return { broken: document.querySelector('#app')?.textContent ?? '' }
  const sub = document.querySelector('.run-page .sub')
  const dot = sub?.querySelector('span') ?? null
  const serverCopy = server.querySelector('.panel-head [data-copy]')
  const tiles = [...bench.querySelectorAll('.tile')]
  const picked = bench.querySelector('tbody tr.sel')
  return {
    title: h1 ? /** @type {HTMLElement} */ (h1).innerText : null,
    modelId: text(h1),
    hardwareDot: text(dot),
    runLine: sub ? (sub.textContent ?? '').slice((dot?.textContent ?? '').length + (dot ? 1 : 0)) : null,
    backText: text(back),
    backTarget: back?.getAttribute('href') ?? null,
    serverCommand: text(server.querySelector('pre.cmd')),
    serverCopyButton: serverCopy ? `${serverCopy.textContent}, in the panel head` : null,
    serverEmpty: text(server.querySelector('.empty')),
    flagsLabel: text(server.querySelector('.chips .muted')),
    flags: [...server.querySelectorAll('.chips code')].map((c) => c.textContent),
    client: text(bench.querySelector('.panel-head .muted')) ?? '',
    shapes: tiles.map((t) => t.querySelector('.name')?.textContent),
    shape: text(tiles.find((t) => t.classList.contains('on'))?.querySelector('.name')),
    caption: text(bench.querySelector('.cmd-head .muted')),
    clientCommand: text(bench.querySelector('pre.cmd')),
    clientCopyButton: text(bench.querySelector('.cmd-head [data-copy]')),
    pickedBatch: picked ? `b${/** @type {HTMLElement} */ (picked).dataset.b}` : null,
    warnings: [...bench.querySelectorAll('.note')].map((n) => n.textContent),
    headers: [...bench.querySelectorAll('thead th')].map((th) => th.textContent),
    rows: [...bench.querySelectorAll('tbody tr')].map((tr) => ({
      cells: [.../** @type {HTMLTableRowElement} */ (tr).cells].map((td) => td.textContent),
      picked: tr.classList.contains('sel'),
      pickable: tr.classList.contains('cmd-pick'),
      failed: tr.classList.contains('faint'),
    })),
    environment: [...env.querySelectorAll('dl.kv dt')].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent]),
    environmentEmpty: text(env.querySelector('.empty')),
    address: location.hash,
  }
}

/** @returns {Facts} */
function readNew() {
  const text = (/** @type {Element | null | undefined} */ e) => (e ? (e.textContent ?? '') : null)
  const cards = [...document.querySelectorAll('[data-slot="card"]')]
  const card = (/** @type {string} */ t) => cards.find((s) => s.querySelector('h2')?.textContent === t)
  const back = [...document.querySelectorAll('main a')].find((a) => a.textContent?.startsWith('← Explorer'))
  const h1 = document.querySelector('main h1')
  const title = h1 ? /** @type {HTMLElement} */ (h1).innerText : null
  const status = document.querySelector('main [data-slot="empty-title"], main [data-slot="alert"]')
  const server = card('Server'), bench = card('Benchmark'), env = card('Environment')
  if (!server || !bench || !env) {
    return status ? { title, status: text(status), address: location.hash } : { broken: document.querySelector('main')?.textContent ?? '' }
  }
  // The model ID and the run line: one <p> under the title, split by a <br>.
  const lines = document.querySelector('main .page-head-data')
  const nodes = lines ? [...lines.childNodes] : []
  const br = nodes.findIndex((n) => n.nodeName === 'BR')
  const before = nodes.slice(0, br < 0 ? nodes.length : br).map((n) => n.textContent).join('')
  const after = br < 0 ? null : nodes.slice(br + 1).map((n) => n.textContent).join('')
  const serverBlock = server.querySelector('.command-block')
  const benchBlock = bench.querySelector('.command-block')
  const flagsItem = [...server.querySelectorAll('[data-slot="metadata-list-item"]')][0]
  const envList = env.querySelector('[data-slot="metadata-list"]')
  const picked = bench.querySelector('tbody tr[data-state="selected"]')
  return {
    title,
    modelId: lines ? before : null,
    hardwareDot: null,
    runLine: after,
    backText: text(back),
    backTarget: back?.getAttribute('href') ?? null,
    serverCommand: text(serverBlock?.querySelector('pre')),
    serverCopyButton: serverBlock ? `${serverBlock.querySelector('button')?.textContent}, on the block` : null,
    serverEmpty: text(server.querySelector('[data-slot="empty-description"]')),
    flagsLabel: text(flagsItem?.querySelector('dt')),
    flags: [...server.querySelectorAll('code')].map((c) => c.textContent),
    client: text(bench.querySelector('[data-slot="card-description"]')) ?? '',
    shapes: [...bench.querySelectorAll('[data-slot="select-item"]')].map((o) => o.textContent),
    shape: text(bench.querySelector('[data-slot="select-trigger"] [data-slot="select-value"]')),
    caption: text(benchBlock?.querySelector('.command-block-caption')),
    clientCommand: text(benchBlock?.querySelector('pre')),
    clientCopyButton: text(benchBlock?.querySelector('button')),
    pickedBatch: text(picked?.querySelector('td')),
    warnings: [...bench.querySelectorAll('[data-slot="alert"]')].map((n) => n.textContent),
    headers: [...bench.querySelectorAll('thead th')].map((th) => th.textContent),
    rows: [...bench.querySelectorAll('tbody tr')].map((tr) => ({
      cells: [.../** @type {HTMLTableRowElement} */ (tr).cells].map((td) => td.textContent),
      picked: tr.getAttribute('data-state') === 'selected',
      pickable: !!tr.querySelector('button'),
      failed: tr.classList.contains('run-method-failed'),
    })),
    environment: envList ? [...envList.querySelectorAll(':scope > [data-slot="metadata-list-item"]')].map((item) => [
      item.querySelector('dt')?.textContent,
      item.querySelector('dd')?.textContent,
    ]) : [],
    environmentEmpty: text(env.querySelector('[data-slot="empty-description"]')),
    address: location.hash,
  }
}

// What both pages have once a run is drawn, or once they say there is no run.
const SETTLED = () =>
  [...document.querySelectorAll('h2')].some((h) => h.textContent === 'Environment') ||
  /No run|Could not load/.test(document.body.textContent ?? '')

/**
 * Opens a link in a fresh document, reads its facts, clicks each Copy button, then follows the back link.
 * @param {import('playwright-core').Page} page
 * @param {string} base
 * @param {string} hash
 * @param {'old' | 'new'} side
 */
async function visit(page, base, hash, side) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(SETTLED, null, { timeout: 15000 })
  // One more frame, so a render that follows the first one has landed.
  await page.waitForTimeout(50)
  const facts = await page.evaluate(side === 'old' ? readOld : readNew)
  if (facts.status !== undefined || facts.broken !== undefined) return facts

  // Copied text: what each Copy button hands the clipboard.
  const copyButtons =
    side === 'old'
      ? { server: 'section.panel:has(h2:text-is("Server")) [data-copy]', client: 'section.panel:has(h2:text-is("Benchmark")) [data-copy]' }
      : {
          server: '[data-slot="card"]:has(h2:text-is("Server")) .command-block button',
          client: '[data-slot="card"]:has(h2:text-is("Benchmark")) .command-block button',
        }
  for (const [which, selector] of Object.entries(copyButtons)) {
    const button = page.locator(selector)
    if ((await button.count()) === 0) {
      facts[`${which}Copied`] = null
      continue
    }
    await button.click()
    facts[`${which}Copied`] = await page.evaluate(() => /** @type {any} */ (window).__copied.at(-1) ?? null)
  }

  // Where the back link leads: the address once its page has read it.
  const back = page.locator('a', { hasText: '← Explorer' })
  if ((await back.count()) === 1) {
    await back.click()
    await page.waitForFunction(() => location.hash.startsWith('#explorer'), null, { timeout: 5000 })
    await page.waitForTimeout(50)
    facts.arrival = await page.evaluate(() => location.hash)
  } else facts.arrival = null
  return facts
}

// ---- comparing -------------------------------------------------------------------------------------------------

/**
 * @param {Facts} old
 * @param {Facts} now
 * @param {Link} link
 * @returns {{ fact: string, old: unknown, new: unknown, accepted?: Accepted }[]}
 */
function compare(old, now, link) {
  const facts = [...new Set([...Object.keys(old), ...Object.keys(now)])]
  /** @type {{ fact: string, old: unknown, new: unknown, accepted?: Accepted }[]} */
  const found = []
  for (const fact of facts) {
    const o = old[fact], n = now[fact]
    if (JSON.stringify(o) === JSON.stringify(n)) continue
    const accepted = ACCEPTED.find((a) => a.fact === fact && a.holds(o, n, { link, old, new: now }))
    found.push({ fact, old: o, new: n, accepted })
  }
  return found
}

/** @returns {Link[]} */
function readLinks() {
  return readFileSync(LINKS, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//'))
    .map((line) => {
      const at = line.lastIndexOf(' | ')
      if (at < 0) throw new Error(`${LINKS}: no " | " in: ${line}`)
      return { name: line.slice(0, at).trim(), hash: line.slice(at + 3).trim() }
    })
}

await run(async () => {
  needSites()
  const args = process.argv.slice(2)
  // Slice 5 task 1 (Codex #12): an --only that names no suite (or none at all) would compare nothing, or everything,
  // and pass; it fails instead. Tooling task 2: --only takes a list, each suite once (a lane of parity-lanes.mjs).
  const SUITES = PARITY_SUITES
  const onlyAt = args.indexOf('--only')
  const part = onlyAt >= 0 ? args.splice(onlyAt, 2)[1] : undefined
  const parts = part === undefined ? undefined : part.split(',')
  if ((onlyAt >= 0 && (!parts || !parts.length || parts.some((x) => !SUITES.includes(x)) || new Set(parts).size !== parts.length)) || args.includes('--only')) throw new Error(`--only takes one or more of ${SUITES.join(', ')}, each once, separated by commas; got ${JSON.stringify(part ?? null)}`)
  // Explorer's parts (slice 3 task 10): slice2 (its links, the fresh default, Best per side), slice3 (slice 3's links),
  // drawer (the drawer links), slice4 (slice 4's links as their tasks switch them on: Scale from task 2). All by default.
  const explorerParts = args.indexOf('--part') >= 0 ? (args.splice(args.indexOf('--part'), 2)[1] ?? '').split(',') : undefined
  const only = args[0]
  const asked = (/** @type {string} */ suite) => parts === undefined || parts.includes(suite)
  const runDetails = asked('run-details')
  const explorer = asked('explorer')
  const summary = asked('summary')
  const data = asked('data')
  const releases = asked('releases')
  // Releases alone: its sets' passes serve their own sites; nothing is served here.
  if (parts?.length === 1 && parts[0] === 'releases') {
    const r = releasesParity({ filter: only })
    console.log(suiteLine('releases', `${r.links} Releases links (${r.facts} facts)`))
    console.log(r.bad ? `\nFAIL: ${r.bad} unexpected differences or problems` : `\nPASS: no unexpected difference on ${r.links} Releases links (${r.facts} facts)`)
    return r.bad ? 1 : 0
  }
  const links = runDetails ? readLinks().filter((l) => !only || l.name.includes(only) || l.hash.includes(only)) : []
  if (runDetails && links.length === 0 && !explorer) throw new Error('no link to compare')

  // Every run a link names must be in the reference site, so a renamed fixture cannot quietly turn a link into
  // an "unknown id" check.
  const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
  const ids = new Set(index.runs.map((/** @type {{ id: string }} */ r) => r.id))
  const missing = links.filter((l) => {
    const id = new URLSearchParams(l.hash.split('?')[1] ?? '').get('id')
    return id && id !== 'nope' && !ids.has(id)
  })
  if (missing.length) throw new Error(`runs not in ${SITE_OLD}: ${missing.map((l) => l.name).join(', ')}`)

  const OLD = await serve(SITE_OLD, PORT_OLD)
  const NEW = await serve(SITE_NEW, PORT_NEW)
  console.log(`old viewer ${OLD} (${SITE_OLD})\nnew app    ${NEW} (${SITE_NEW})\n${links.length} links from ${LINKS}\n`)

  const browser = await launch()
  // Tooling task 1 (process speed plan, change 1): a full run begins with the test conditions, kept beside the records.
  if (parts === undefined && !only) await noteConditions(browser, join(PORTAL, '.local', 'parity'), saveAsked(process.env))
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  for (const origin of [OLD, NEW]) await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await context.addInitScript(RECORD_COPIES)
  const oldPage = await context.newPage()
  const newPage = await context.newPage()
  /** @type {string[]} */
  const pageErrors = []
  for (const [side, page] of /** @type {const} */ ([['old', oldPage], ['new', newPage]])) {
    page.on('pageerror', (e) => pageErrors.push(`${side}: ${e.message}`))
  }

  let compared = 0, unexpected = 0, failedLinks = 0
  const runRecord = new FactRecord(RUN_RECORD)
  /** @type {Map<Accepted, number>} */
  const acceptedCount = new Map()
  const factNames = new Set()
  for (const link of links) {
    const [old, now] = await Promise.all([visit(oldPage, OLD, link.hash, 'old'), visit(newPage, NEW, link.hash, 'new')])
    for (const k of [...Object.keys(old), ...Object.keys(now)]) factNames.add(k)
    if (process.env.PARITY_SHOW) console.log(JSON.stringify({ link, old, new: now }, null, 1))
    const found = compare(old, now, link)
    compared += new Set([...Object.keys(old), ...Object.keys(now)]).size
    {
      const names = [...new Set([...Object.keys(old), ...Object.keys(now)])]
      runRecord.facts(
        link.name,
        'run details',
        {
          counted: names.length,
          facts: names.map((fact) => {
            const f = found.find((x) => x.fact === fact)
            const base = { fact, old: old[fact], new: now[fact], counted: true }
            return f ? { ...base, found: f.accepted ? { fact, old: f.old, new: f.new, accepted: f.accepted.fact } : { fact, old: f.old, new: f.new } } : base
          }),
        },
        (f) => (f.accepted ? `accepted:${f.accepted}` : 'DIFFERENT'),
      )
    }
    const bad = found.filter((f) => !f.accepted)
    for (const f of found) if (f.accepted) acceptedCount.set(f.accepted, (acceptedCount.get(f.accepted) ?? 0) + 1)
    if (old.broken !== undefined || now.broken !== undefined) bad.push({ fact: 'page', old: old.broken, new: now.broken })
    console.log(`${bad.length ? 'DIFFERENT' : 'same     '}  ${link.name}`)
    if (bad.length) failedAssertion(`Run details: ${link.name}`)
    if (bad.length) {
      failedLinks++
      unexpected += bad.length
      console.log(`           ${link.hash}`)
      for (const f of bad) console.log(`   ${f.fact}\n     old: ${JSON.stringify(f.old)}\n     new: ${JSON.stringify(f.new)}`)
    }
  }

  if (runDetails) {
    console.log(`\n${links.length} links, ${compared} facts compared (${factNames.size} kinds: ${[...factNames].sort().join(', ')})`)
    console.log(`\nAccepted differences (do not fail the run):`)
    for (const a of ACCEPTED) console.log(`  ${String(acceptedCount.get(a) ?? 0).padStart(3)} × ${a.fact}: ${a.reason}`)
    if (pageErrors.length) console.log(`\nErrors thrown by a page:\n  ${pageErrors.join('\n  ')}`)
    if (!only) {
      const r = runRecord.write(saveAsked(process.env))
      console.log(`\nRun details fact record: ${r.lines} lines -> ${RUN_RECORD.latest}`)
      if (r.saved) console.log(`  saved as the record later runs must equal: ${RUN_RECORD.base}`)
      else if (!r.base) {
        console.log(`DIFFERENT  Run details' fact record is diffed with a saved one\n     old: ${RUN_RECORD.base}\n     new: none saved (PARITY_RECORD_SAVE=1 saves one)`)
        failedAssertion("Run details' fact record is diffed with a saved one")
        unexpected++
      } else if (r.diff.length) {
        console.log(`DIFFERENT  Run details' fact record equals the saved one line for line (${RUN_RECORD.base})\n   ${r.diff.length} lines differ:`)
        failedAssertion("Run details' fact record equals the saved one line for line")
        for (const d of r.diff.slice(0, 20)) console.log(`   ${d}`)
        unexpected++
      } else console.log(`  equal line for line to the saved record (${RUN_RECORD.base})`)
    }
    console.log(
      unexpected || pageErrors.length
        ? `\nRun details FAIL: ${unexpected} unexpected differences on ${failedLinks} of ${links.length} links${pageErrors.length ? `, ${pageErrors.length} page errors` : ''}`
        : `\nRun details PASS: no unexpected difference on ${links.length} links`,
    )
  }
  await oldPage.close()
  await newPage.close()
  const explorerBad = explorer ? await explorerParity({ browser, oldBase: OLD, newBase: NEW, filter: only, parts: explorerParts }) : 0
  const summaryBad = summary ? await summaryParity({ browser, oldBase: OLD, newBase: NEW, filter: only }) : 0
  // Slice 7 task 5: Data, its comparisons switched on task by task (data-parity.mjs, DATA_TASK).
  /** @type {{ links?: number, of?: number, facts?: number }} */
  const dataTally = {}
  const dataBad = data ? await dataParity({ browser, oldBase: OLD, newBase: NEW, filter: only, tally: dataTally }) : 0
  // Slice 7 task 8: a run of every Data link names the count it compared, and it must be the fixed count.
  const dataShort = data && !only && dataTally.links !== DATA_LINK_COUNT ? 1 : 0
  if (dataShort) {
    console.log(`\nDIFFERENT  a run of every link compares every Data link\n     old: ${DATA_LINK_COUNT}\n     new: ${dataTally.links ?? 0}`)
    failedAssertion('a run of every link compares every Data link')
  }
  // Slice 6 task 6: Releases, each set in a process of its own on the same two ports, so this process's servers and
  // browser are closed first.
  /** @type {{ bad: number, facts: number, links: number } | undefined} */
  let releasesTally
  if (releases) {
    await stop()
    releasesTally = releasesParity({ filter: only })
  }
  // Slice 5 task 9: a full run (no --only) runs every suite; one left out fails it, whatever the condition above says.
  const ran = [runDetails && 'run-details', explorer && 'explorer', summary && 'summary', data && 'data', releasesTally && 'releases'].filter(Boolean)
  const left = parts === undefined ? SUITES.filter((x) => !ran.includes(x)) : []
  if (left.length) {
    console.log(`\nDIFFERENT  a full run runs every suite\n     old: ${SUITES.join(', ')}\n     new: ${ran.join(', ')}`)
    failedAssertion('a full run runs every suite')
  }
  const bad = unexpected + pageErrors.length + explorerBad + summaryBad + dataBad + dataShort + left.length + (releasesTally?.bad ?? 0)
  // Each suite run, by name, with what the last line says of it (tooling task 2): parity-lanes.mjs checks that each lane
  // ran the suites planned for it, and writes the full run's last line in suite order from these.
  /** @type {[string, string | false][]} */
  const said = [['run-details', runDetails && `${links.length} Run details links`], ['explorer', explorer && 'Explorer'], ['summary', summary && 'RNGD vs GPU'], ['data', data && `${dataTally.links ?? 0} of ${dataTally.of ?? DATA_LINK_COUNT} Data links (${dataTally.facts ?? 0} facts)`], ['releases', !!releasesTally && `${releasesTally?.links} Releases links (${releasesTally?.facts} facts)`]]
  for (const [suite, text] of said) if (text) console.log(suiteLine(suite, text))
  const passed = said.map(([, text]) => text).filter(Boolean).join(', ')
  console.log(bad ? `\nFAIL: ${bad} unexpected differences or page errors` : `\nPASS: no unexpected difference on ${passed}`)
  return bad ? 1 : 0
})
