/// <reference lib="dom" />
// The old Data page's facts and files for every link of tests/links/data.txt (slice 7 plan, task 1; D123). Later tasks'
// parity reads them through the exports below.
//
// It serves the old viewer's reference site (.local/site-old, from `npm run site:old`) on its fixed port, opens each
// link's old address in headless Chrome at 1440 px and reads, from the page itself (scripts/data-old.page.js): each
// select's value and options, the search text, the four totals and the colour of each, each panel's title and line,
// each tile's key, name and line in order, the table's heads, each row's run id, cells and two link addresses, and the
// caption. Each fact the page shows is held to what data.js works out with its own functions (filteredRuns and the
// table's sort among them); a failed check fails the run.
//
// Then it saves every file the link offers, as a reader does: "Download CSV", then each tile in turn, each caught by the
// download ledger (harness.mjs download: exactly one file per click, read in full) with the name its anchor asked for.
// Each file is held to the text the page's own csvOf or modelCsv gives for it and to the name its click handler
// writes; one more file saved anywhere during the link fails it. A file's identity is the link, the kind (runs,
// platform or model) and the tile's raw key, never its name (the slice 7 plan's Codex review, #3): every runs file is
// "furiosa-perf-runs.csv", and a model's file keeps its name whatever the filters.
//
// On a run of every link that passes, it keeps the reference under .local/parity/data-old/ (emptied first): manifest.json (the site's
// stamp, and per link its addresses and each file's identity, name, anchor name, size, lines and SHA-256), the bytes in
// files/<sha256>.csv, and facts.json (every link's facts). It also fails when the link list is not the fixed one, and
// when a case the plan asks the links to show is shown by none.
//
//   node scripts/data-old.mjs                    every link
//   node scripts/data-old.mjs rngd               only links whose name or addresses contain "rngd" (nothing is kept)
//   node scripts/data-old.mjs --names a,b        only the links named exactly a and b (nothing is kept)
//   node scripts/data-old.mjs --no-files         facts only, no file saved (nothing is kept)
//   node scripts/data-old.mjs --shots dir        also a full-page picture of each old address read, at 1440 px
//
// The server and the browser are closed on every exit. The live portal plays no part.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { download, launch, PORTAL, recordSaves, run, serve, SITE_OLD } from './harness.mjs'

export const PORT_OLD = 5183
export const DATA_LINKS = join(PORTAL, 'tests', 'links', 'data.txt')
// The number of links in tests/links/data.txt: a link dropped or added by accident fails every reader of the list.
export const DATA_LINK_COUNT = 37
const PAGE_CODE = join(PORTAL, 'scripts', 'data-old.page.js')
export const DATA_OLD_DIR = join(PORTAL, '.local', 'parity', 'data-old')
export const DATA_OLD_MANIFEST = join(DATA_OLD_DIR, 'manifest.json')

/** @typedef {{ name: string, old: string, new: string }} DataLink */
/** @typedef {Record<string, any>} Facts */
/** @typedef {{ kind: 'runs' | 'platform' | 'model', key: string }} Identity */
/** @typedef {Identity & { name: string, anchor: string | null, size: number, lines: number, sha256: string }} SavedEntry */
/** @typedef {{ site: string, links: (DataLink & { files: SavedEntry[] })[] }} DataOldManifest */

/** The links of tests/links/data.txt ("name | old address | new address"; "//" starts a comment). @returns {DataLink[]} */
export function readDataLinks(file = DATA_LINKS) {
  const links = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim() && !l.startsWith('//')).map((line) => {
    const parts = line.split(' | ')
    if (parts.length !== 3) throw new Error(`${file}: not "name | old | new": ${line}`)
    const [name, old, now] = /** @type {[string, string, string]} */ (parts.map((p) => p.trim()))
    if (!old.startsWith('#data') || !now.startsWith('#data')) throw new Error(`${file}: not a #data address: ${line}`)
    return { name, old, new: now }
  })
  const names = links.map((l) => l.name)
  const twice = names.filter((n, i) => names.indexOf(n) !== i)
  if (twice.length) throw new Error(`${file}: a name used twice: ${twice.join(', ')}`)
  return links
}

const label = (/** @type {Identity} */ i) => (i.kind === 'runs' ? 'runs' : `${i.kind} ${i.key}`)

/**
 * The files a link offers, by identity: the runs CSV, then each tile as shown (platforms, then models). None on a page
 * that failed. A key shown twice in one kind fails: one identity cannot have two files.
 * @param {Facts} facts @returns {Identity[]}
 */
export function identitiesOf(facts) {
  if (!facts.shown) return []
  /** @type {Identity[]} */
  const out = [{ kind: 'runs', key: '' }]
  for (const p of facts.shown.panels) for (const t of p.tiles) out.push({ kind: t.kind, key: t.key })
  const seen = new Set()
  for (const i of out) {
    const k = label(i)
    if (seen.has(k)) throw new Error(`a tile for ${k} twice`)
    seen.add(k)
  }
  return out
}

/**
 * What differs between the identities a link must save and those saved: each missing, each extra, each saved twice.
 * @param {readonly Identity[]} want @param {readonly Identity[]} got @returns {string[]}
 */
export function sameIdentities(want, got) {
  const w = want.map(label)
  const g = got.map(label)
  return [
    ...w.filter((x) => !g.includes(x)).map((x) => `missing: ${x}`),
    ...[...new Set(g.filter((x) => !w.includes(x)))].map((x) => `extra: ${x}`),
    ...[...new Set(g.filter((x, i) => g.indexOf(x) !== i))].map((x) => `saved twice: ${x}`),
  ]
}

/**
 * A reference file's entry by its identity: the link's name, the kind and the raw key. Fails when there is none.
 * @param {{ links: { name: string, files: any[] }[] }} manifest @param {string} link @param {Identity['kind']} kind @param {string} key
 */
export function oldFile(manifest, link, kind, key) {
  const l = manifest.links.find((x) => x.name === link)
  if (!l) throw new Error(`no link "${link}" in the old Data page's reference`)
  const f = l.files.find((x) => x.kind === kind && x.key === key)
  if (!f) throw new Error(`${link}: no reference file for ${label({ kind, key })}`)
  return f
}

/** The saved reference (a run of every link writes it). @returns {DataOldManifest} */
export function readDataOldManifest() {
  if (!existsSync(DATA_OLD_MANIFEST)) throw new Error(`no reference at ${DATA_OLD_MANIFEST}; run \`node scripts/data-old.mjs\``)
  return JSON.parse(readFileSync(DATA_OLD_MANIFEST, 'utf8'))
}

/** A reference file's bytes. @param {{ sha256: string }} entry */
export function oldFileBytes(entry) {
  return readFileSync(join(DATA_OLD_DIR, 'files', `${entry.sha256}.csv`))
}

/** A page with the save recorder and the in-page reader loaded before the old viewer's scripts. @param {import('playwright-core').Browser} browser */
export async function dataOldPage(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true })
  await context.addInitScript(recordSaves)
  await context.addInitScript({ path: PAGE_CODE })
  return context.newPage()
}

const OLD_READY = () => {
  const app = document.getElementById('app')
  if (!app) return false
  if (app.querySelector(':scope > .head h1') && app.querySelector(':scope > .kpis')) return true
  const status = app.querySelector(':scope > .status')
  return !!status && !/Loading/.test(status.textContent ?? '')
}

/** Opens an address on the old site in a fresh document and waits for the page to be drawn. @param {import('playwright-core').Page} page @param {string} base @param {string} hash */
export async function openDataOld(page, base, hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(OLD_READY, null, { timeout: 15000 })
}

/** The old page's facts for an address. @returns {Promise<Facts>} */
export async function readDataOld(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await openDataOld(page, base, hash)
  return page.evaluate(() => /** @type {any} */ (window).__dataOld.facts())
}

/**
 * Saves every file the page on screen offers, by clicking as a reader does, and holds each to what the page's own
 * functions give for it. The page must be open on the link (readDataOld).
 * @param {import('playwright-core').Page} page @param {Facts} facts
 * @returns {Promise<{ files: (Identity & { name: string, anchor: string | null, bytes: Buffer })[], checks: { fact: string, ok: boolean, worked: unknown, other: unknown }[] }>}
 */
export async function saveFilesOld(page, facts) {
  const want = identitiesOf(facts)
  /** @type {{ fact: string, ok: boolean, worked: unknown, other: unknown }[]} */
  const checks = []
  /** @type {(Identity & { name: string, anchor: string | null, bytes: Buffer })[]} */
  const files = []
  // Every file saved while the link is open, whichever click saved it: one more than the clicks fails the link.
  let all = 0
  const count = () => void all++
  page.on('download', count)
  try {
    /** @type {Record<string, number>} */
    const nth = { platform: 0, model: 0 }
    for (const id of want) {
      const button = id.kind === 'runs' ? page.locator('#app #csv') : page.locator(`#app [data-${id.kind}-csv]`).nth(/** @type {number} */ (nth[id.kind]++))
      if (id.kind !== 'runs') {
        const key = await button.getAttribute(`data-${id.kind}-csv`)
        if (key !== id.key) throw new Error(`the ${id.kind} tile clicked holds ${JSON.stringify(key)}, not ${JSON.stringify(id.key)}`)
      }
      const f = await download(page, () => button.click(), { settle: 150 })
      const exp = await page.evaluate(([kind, key]) => /** @type {any} */ (window).__dataOld.expected(kind, key), [id.kind, id.key])
      const text = f.bytes.toString('utf8')
      checks.push({ fact: `${label(id)}: the bytes saved are the page's own text for it, whole`, ok: f.bytes.equals(Buffer.from(exp.text, 'utf8')), worked: `${exp.text.length} chars, ${exp.text.slice(0, 80)}…`, other: `${f.bytes.length} bytes, ${text.slice(0, 80)}…` })
      checks.push({ fact: `${label(id)}: the name the browser gave the file is the click handler's`, ok: f.name === exp.name, worked: exp.name, other: f.name })
      checks.push({ fact: `${label(id)}: the name the anchor asked for is the click handler's`, ok: f.anchor === exp.name, worked: exp.name, other: f.anchor })
      files.push({ ...id, name: f.name, anchor: f.anchor, bytes: f.bytes })
    }
    // A file saved late by the last click lands here, or on the next click's ledger for the others.
    await page.waitForTimeout(400)
  } finally {
    page.off('download', count)
  }
  checks.push({ fact: 'files saved while the link was open: one per click, none more', ok: all === want.length, worked: want.length, other: all })
  const ids = sameIdentities(want, files)
  checks.push({ fact: 'one file for every identity, none missing or extra', ok: ids.length === 0, worked: [], other: ids })
  return { files, checks }
}

const sha = (/** @type {Buffer} */ b) => createHash('sha256').update(b).digest('hex')
const lineCount = (/** @type {Buffer} */ b) => b.toString('utf8').split('\n').length - 1

// ---- the plan's gate for this reader: each case shown by some link (task 1; Codex #13) ----------------------------
/** @typedef {{ link: DataLink, facts: Facts, files: { kind: string, key: string, name: string, bytes: Buffer }[] }} Read */
/** @type {{ name: string, atLeast?: number, holds: (r: Read) => boolean }[]} */
export const CASES = [
  {
    name: 'the default saves 61 files (1 runs, 12 platform, 48 model); its runs CSV is 213 lines and 40,564 bytes',
    holds: ({ link, files }) => {
      const runs = files.find((f) => f.kind === 'runs')
      return link.name === 'default' && files.length === 61 && files.filter((f) => f.kind === 'platform').length === 12 && files.filter((f) => f.kind === 'model').length === 48 && !!runs && lineCount(runs.bytes) === 213 && runs.bytes.length === 40564
    },
  },
  { name: 'no rows: zeros, no tile panel, the bare head', atLeast: 3, holds: ({ facts }) => facts.shown?.rows?.length === 0 && facts.shown.panels.length === 0 && facts.shown.totals.every((/** @type {any} */ t) => t.value === '0') },
  {
    name: 'an unknown value: its select shows "All" over no rows (D110)',
    holds: ({ facts }) => facts.shown?.rows?.length === 0 && facts.shown.controls.some((/** @type {any} */ c) => c.kind === 'select' && !!facts.state[c.key] && !c.options.some((/** @type {any} */ o) => o.value === facts.state[c.key]) && c.shown === 'All'),
  },
  { name: 'task is not read: #data?task=text shows all 212 runs', holds: ({ facts }) => facts.state?.task === 'text' && facts.shown?.rows?.length === 212 },
  { name: 'a search not trimmed: a leading space finds nothing that the trimmed text finds', holds: ({ facts }) => /^ /.test(facts.state?.q ?? '') && facts.shown?.rows?.length === 0 },
  { name: 'a quoted cell in the runs CSV (the variant holding double quotes)', holds: ({ files }) => files.some((f) => f.kind === 'runs' && f.bytes.includes('"mm-processor-kwargs={""image""')) },
  { name: 'a quoted cell in a points CSV', holds: ({ files }) => files.some((f) => f.kind !== 'runs' && f.bytes.includes('"mm-processor-kwargs={""image""')) },
  { name: "a points CSV with the chat run's own columns (Users, slo_met)", holds: ({ files }) => files.some((f) => f.kind !== 'runs' && /^[^\n]*,Users,[^\n]*slo_met/.test(f.bytes.toString('utf8'))) },
  { name: 'a boolean in a points CSV, written "true"', holds: ({ files }) => files.some((f) => f.kind !== 'runs' && /,true(,|\n)/.test(f.bytes.toString('utf8'))) },
  { name: 'flags joined by a space in a cell', holds: ({ facts }) => (facts.shown?.rows ?? []).some((/** @type {any} */ r) => / /.test(r.cells[8])) },
  { name: 'a layout run in the Hardware cell ("RNGD ×4 tp2-dp2")', holds: ({ facts }) => (facts.shown?.rows ?? []).some((/** @type {any} */ r) => /×\d+ \S/.test(r.cells[3])) },
  { name: 'a tile line "1 runs"', holds: ({ facts }) => (facts.shown?.panels ?? []).some((/** @type {any} */ p) => p.tiles.some((/** @type {any} */ t) => t.line.startsWith('1 runs '))) },
  { name: 'a total with a thousands separator', holds: ({ facts }) => (facts.shown?.totals ?? []).some((/** @type {any} */ t) => /\d,\d{3}/.test(t.value)) },
  { name: 'Failed points tinted at 0', holds: ({ facts }) => (facts.shown?.totals ?? []).some((/** @type {any} */ t) => t.label === 'Failed points' && t.value === '0' && t.color === 'var(--fail)') },
  { name: 'a Failed cell above 0 and one at 0 in one table', holds: ({ facts }) => (facts.shown?.rows ?? []).some((/** @type {any} */ r) => r.cells[7] !== '0') && (facts.shown?.rows ?? []).some((/** @type {any} */ r) => r.cells[7] === '0') },
  { name: 'kw_ and an unknown key kept in the address', holds: ({ facts }) => /kw_rngd=5/.test(facts.address ?? '') && /foo=bar/.test(facts.address ?? '') },
]

/** One line on a link's facts. @param {Facts} f */
function summary(f) {
  if (f.status !== undefined) return `"${f.status}"`
  const s = f.shown
  const sel = s.controls.filter((/** @type {any} */ c) => c.kind === 'select').map((/** @type {any} */ c) => `${c.key}=${JSON.stringify(c.value)}${f.state[c.key] && f.state[c.key] !== c.value ? ` (asked ${JSON.stringify(f.state[c.key])})` : ''}`).join(' ')
  const q = s.controls.find((/** @type {any} */ c) => c.kind === 'search')?.value
  return `${sel} q=${JSON.stringify(q)} · ${s.totals.map((/** @type {any} */ t) => `${t.label} ${t.value}`).join(', ')} · ${s.panels.map((/** @type {any} */ p) => `${p.tiles.length} ${p.tiles[0]?.kind}`).join(' + ') || 'no tiles'} · ${s.rows.length} rows`
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  await run(async () => {
    if (!existsSync(join(SITE_OLD, 'data', 'index.json'))) throw new Error(`no reference site at ${SITE_OLD}; run \`npm run site:old\``)
    const args = process.argv.slice(2)
    const take = (/** @type {string} */ flag) => (args.indexOf(flag) >= 0 ? args.splice(args.indexOf(flag), 2)[1] : undefined)
    const shots = take('--shots')
    const names = take('--names')?.split(',')
    const noFiles = args.includes('--no-files') ? (args.splice(args.indexOf('--no-files'), 1), true) : false
    const filter = args[0]
    const all = readDataLinks()
    let bad = 0
    if (all.length !== DATA_LINK_COUNT) {
      console.log(`FAIL  ${DATA_LINKS} holds ${all.length} links, not ${DATA_LINK_COUNT}`)
      bad++
    }
    const links = all.filter((l) => (!filter || `${l.name} ${l.old} ${l.new}`.includes(filter)) && (!names || names.includes(l.name)))
    if (!links.length) throw new Error('no link to read')
    const full = links.length === all.length && !noFiles
    const base = await serve(SITE_OLD, PORT_OLD)
    const browser = await launch()
    const page = await dataOldPage(browser)
    /** @type {string[]} */
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    if (shots) mkdirSync(shots, { recursive: true })
    /** @type {Read[]} */
    const reads = []
    /** @type {Map<string, string[]>} */
    const seen = new Map()
    let checksRun = 0, filesSaved = 0, bytesSaved = 0
    /** @type {{ link: string, name: string, size: number } | null} */
    let largest = null
    const started = Date.now()
    for (const link of links) {
      const facts = await readDataOld(page, base, link.old)
      if (shots) await page.screenshot({ path: join(shots, `old-${link.name.replace(/[^\w.-]+/g, '-').replace(/^-|-$/g, '')}-1440.png`), fullPage: true })
      const saved = noFiles ? { files: [], checks: [] } : await saveFilesOld(page, facts)
      const checks = [...facts.checks, ...saved.checks]
      const failed = checks.filter((/** @type {any} */ c) => !c.ok)
      checksRun += checks.length
      filesSaved += saved.files.length
      for (const f of saved.files) {
        bytesSaved += f.bytes.length
        if (!largest || f.bytes.length > largest.size) largest = { link: link.name, name: f.name, size: f.bytes.length }
      }
      const runs = saved.files.find((f) => f.kind === 'runs')
      console.log(`${failed.length ? 'FAIL' : 'ok  '}  ${link.name}  ${link.old}\n        ${summary(facts)}${noFiles ? '' : ` · ${saved.files.length} files${runs ? `, runs CSV ${lineCount(runs.bytes)} lines ${runs.bytes.length} bytes` : ''}`} · ${checks.length} checks`)
      for (const c of failed) console.log(`   ${c.fact}\n     worked: ${JSON.stringify(c.worked)?.slice(0, 400)}\n     page:   ${JSON.stringify(c.other)?.slice(0, 400)}`)
      bad += failed.length
      const read = { link, facts, files: saved.files }
      reads.push(read)
      for (const c of CASES) if (c.holds(read)) seen.set(c.name, [...(seen.get(c.name) ?? []), link.name])
    }
    const secs = Math.round((Date.now() - started) / 1000)
    console.log(`\n${links.length} links read in ${secs} s; ${checksRun} checks of the reader against the page; ${filesSaved} files saved, ${bytesSaved.toLocaleString('en-US')} bytes${largest ? `; the largest ${largest.name} on "${largest.link}", ${largest.size.toLocaleString('en-US')} bytes` : ''}`)
    if (!filter && !names && !noFiles) {
      console.log('\nCases the plan asks the links to show (task 1 gate; Codex #13):')
      for (const c of CASES) {
        const on = seen.get(c.name) ?? []
        const ok = on.length >= (c.atLeast ?? 1)
        console.log(`  ${ok ? 'shown' : 'NONE '}  ${c.name}${on.length ? `: ${on.slice(0, 6).join('; ')}${on.length > 6 ? `; and ${on.length - 6} more` : ''}` : ''}${c.atLeast ? ` (${on.length}, at least ${c.atLeast})` : ''}`)
        if (!ok) bad++
      }
    }
    if (errors.length) console.log(`\nErrors thrown by the old page:\n  ${errors.join('\n  ')}`)
    bad += errors.length
    if (full && !bad) {
      // The reference (Codex #3): by identity in the manifest, the bytes by their hash, so two files of one name are two.
      rmSync(DATA_OLD_DIR, { recursive: true, force: true })
      mkdirSync(join(DATA_OLD_DIR, 'files'), { recursive: true })
      const index = JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8'))
      /** @type {DataOldManifest} */
      const manifest = {
        site: index.generated,
        links: reads.map((r) => ({
          ...r.link,
          files: r.files.map((f) => {
            const h = sha(f.bytes)
            writeFileSync(join(DATA_OLD_DIR, 'files', `${h}.csv`), f.bytes)
            return { kind: /** @type {Identity['kind']} */ (f.kind), key: f.key, name: f.name, anchor: /** @type {any} */ (f).anchor ?? null, size: f.bytes.length, lines: lineCount(f.bytes), sha256: h }
          }),
        })),
      }
      writeFileSync(DATA_OLD_MANIFEST, JSON.stringify(manifest, null, 1) + '\n')
      writeFileSync(join(DATA_OLD_DIR, 'facts.json'), JSON.stringify(Object.fromEntries(reads.map((r) => [r.link.name, { link: r.link, facts: r.facts }])), null, 1) + '\n')
      const distinct = new Set(manifest.links.flatMap((l) => l.files.map((f) => f.sha256))).size
      console.log(`\nreference kept: ${manifest.links.length} links, ${filesSaved} files (${distinct} distinct) -> ${DATA_OLD_DIR}`)
    } else console.log(`\nreference not kept (${bad ? 'the run failed' : noFiles ? 'no files saved' : 'not every link was read'}); ${DATA_OLD_DIR} is unchanged`)
    console.log(bad ? `\nFAIL: ${bad} failed checks or missing cases` : '\nPASS: every link read, every check holds')
    return bad ? 1 : 0
  })
}
