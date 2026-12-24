/// <reference lib="dom" />
// The export baseline (Explorer layout B2, task 1): the files a reader saves, kept from one build and compared with
// another's, so a change to the page that should not touch the exports is shown not to.
//
// On each address below, at 1440 px, "Chart as SVG", "Chart as PNG" and "Table as CSV" are saved from the Export menu
// as a reader saves them (caught as the browser downloads them); on the default, rack, releases, custom and
// Embedding addresses the PNG is saved again from a 375 px window (the plan's Codex review, #12). The files go into the baseline folder with
// a manifest (manifest.json: each file's SHA-256, the SVG's three lines, the CSV's first three, the site's date) and
// hashes.txt (`shasum -a 256 -c hashes.txt` reads it). In either mode each 375 px PNG must have the 1440 px one's pixels.
//
//   --save <dir>      write the baseline into <dir> (emptied of this script's files first)
//   --compare <dir>   save the same files into <dir>.latest/ (under PORTAL_RUN_OUT: its exports/<name>.latest/) and
//                     compare each with the baseline in <dir>; exit 1 on any
//                     difference. Each kind on its own (scripts/export-baseline-lib.mjs):
//                       SVG  byte-equal, or equal once ids are normalised where definitions and references pair up (#11)
//                       PNG  byte-equal, or the same pixels under PNG_TOLERANCE: at most 16 pixels with a channel more than 2 off (#12)
//                       CSV  byte-equal: its own baseline, not the picture's lines (#13)
//                     The site's data must be the baseline's: its "generated" date and index.json's hash are pinned (#11),
//                     since the picture and the CSV both write "data as of" that date.
//   --raw             with --compare: every file must be byte-equal to the baseline, nothing normalised and no tolerance
//                     (slice 7, where Explorer's drawing is not touched: Codex #8 on its plan). What the comparison
//                     of its kind found is still printed, for diagnosis.
//   --only a,b        only the cases whose names contain one of these
//   --base <url>      a site already served there, rather than .local/site-new on 5184 (the new site's fixed port)
//   --delta <n>, --pixels <n>   another PNG tolerance (the default is the lib's PNG_TOLERANCE)
//
// Default <dir>: .local/parity/explorer-exports-layout2b. Run `npm run build` and `npm run site` first.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { failedAssertion, launch, PORTAL, run, serve, SITE_NEW } from './harness.mjs'
import { compareFiles, comparePixels, decodePng, EXPORTS_BASELINE, EXPORTS_PLAN, normaliseSvgIds, planProblems, PNG_TOLERANCE, filesToClear, rawOnly, readExportPlan } from './export-baseline-lib.mjs'
import { exportsLatest } from './run-out.mjs'

/** @typedef {import('playwright-core').Page} Page */

const PORT = 5184
// The baseline the round's gate compares with (--raw): export-baseline-lib.mjs EXPORTS_BASELINE, where its history is
// kept, so `npm run gates` compares with the same one.
const DEFAULT_DIR = EXPORTS_BASELINE
const PICKS = 'model=s3-picks&scen=1024%2F1024'
const enc = encodeURIComponent
const P4 = ['RNGD_4_furiosa-llm_2026.4.0', 'RNGD_2_furiosa-llm_2026.3.0', 'H100-80GB-HBM3_1_vllm_0.12.0', 'RTX-PRO-6000_2_vllm_0.12.0'].map((r) => `${r}--baseline--text--s3-picks--${r.startsWith('RNGD_2') ? '202609150300' : r.startsWith('RNGD') ? '202611240300' : '202611250300'}`)
const P3 = ['RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300', 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300', 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300']
const I4 = (/** @type {string} */ r) => `${r}--baseline--image-text--s4-image--${r.startsWith('RNGD') ? '202611240300' : '202611250300'}`
const ODD = ['RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-odd-hardware--202611240300', 'RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300', 'RTX-4090_1_vllm_0.11.0--baseline--text--s3-odd-hardware--202610010300', 'MI300X_1_vllm_0.12.0--baseline--text--s3-odd-hardware--202611250300']

/**
 * The addresses. 1-8 are slice 4's gate (explorer-export.mjs GATE, the same hashes); then Across releases with five
 * releases, two more formulas, X as Concurrency in each view, the CSV that names a server power its picture does not
 * (#13), kw_other, and the two SLOs where the kit keeps the number and leaves the arrow out (#6). 19-22 are slice 8
 * task 6's: Embedding, a latency with its E2EL limit's line, Rerank, and one run alone. 23 is Embedding's Total TPS by
 * name, whatever metric the page opens on.
 * `narrow`: the PNG is saved from a 375 px window too. `csvPower`: the CSV's line 3 is the picture's plus this.
 * @type {{ name: string, hash: string, narrow?: boolean, csvPower?: string }[]}
 */
const CASES = [
  { name: '01-default', hash: '#explorer', narrow: true },
  { name: '02-best-per-side', hash: '#explorer?counts=best' },
  { name: '03-across-releases-three', hash: '#explorer?view=releases', narrow: true },
  { name: '04-pick-runs-four-reference', hash: `#explorer?${PICKS}&view=runs&on=${P4.map(enc).join('~')}&vs=${enc(P4[3] ?? '')}` },
  { name: '05-rack-chart', hash: '#explorer?rackview=show&rack=13', narrow: true },
  { name: '06-custom-formula', hash: '#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1', narrow: true },
  { name: '07-image-text', hash: '#explorer?task=image-text&model=s4-image' },
  { name: '08-output-tps-per-8-card', hash: '#explorer?y=out&scale=8card' },
  { name: '09-across-releases-five', hash: '#explorer?model=s3-releases&view=releases', narrow: true },
  { name: '10-custom-functions', hash: '#explorer?y=custom&fy=max%28out+%2F+n%2C+tpot50%29+%5E+0.5+%5E+2+-+-log10%28conc%29+%2B+sqrt%28abs%28b%29%29&p.b.RNGD.4=-4&p.b.RTX-PRO-6000.2=9' },
  { name: '11-image-custom-picks', hash: `#explorer?task=image-text&model=s4-image&view=runs&on=${[I4('RNGD_4_furiosa-llm_2026.4.0'), I4('RTX-PRO-6000_4_vllm_0.12.0')].map(enc).join('~')}&vs=${enc(I4('RTX-PRO-6000_4_vllm_0.12.0'))}&overlay=text&y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.4=1` },
  { name: '12-concurrency-vs', hash: '#explorer?x=conc' },
  { name: '13-concurrency-releases', hash: '#explorer?model=s3-releases&view=releases&x=conc' },
  { name: '14-concurrency-picks', hash: `#explorer?${PICKS}&on=${P3.map(enc).join('~')}&vs=${enc(P3[2] ?? '')}&x=conc` },
  { name: '15-csv-names-server-power', hash: '#explorer?y=out&table=tps_kw&kw_rngd=4', csvPower: 'Server power: RNGD 4 kW, RTX PRO 6000 6.5 kW.' },
  { name: '16-kw-other', hash: `#explorer?model=s3-odd-hardware&scen=1024%2F1024&on=${ODD.map(enc).join('~')}&vs=${enc(ODD[1] ?? '')}&kw_other=4` },
  { name: '17-slo-76-number-no-arrow', hash: '#explorer?slo=76' },
  { name: '18-slo-81.4-number-no-arrow', hash: '#explorer?counts=hand&rn=8&gn=2&slo=81.4' },
  { name: '19-embedding', hash: '#explorer?task=embedding', narrow: true },
  { name: '20-embedding-latency-limit', hash: '#explorer?task=embedding&y=e2el50&eslo=0.02' },
  { name: '21-rerank', hash: '#explorer?task=rerank' },
  { name: '22-embedding-one-run', hash: `#explorer?task=embedding&view=runs&on=${enc('RNGD_4_furiosa-llm_2026.4.0--baseline--embedding--bge-m3--202611030300')}` },
  { name: '23-embedding-total-tps', hash: '#explorer?task=embedding&y=tok' },
]

const sha = (/** @type {Buffer | string} */ b) => createHash('sha256').update(b).digest('hex')

/** @param {string[]} argv */
function readArgs(argv) {
  /** @type {Record<string, string>} */
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = /** @type {string} */ (argv[i])
    if (!k.startsWith('--')) throw new Error(`unexpected argument ${k}`)
    if (k === '--raw') {
      a.raw = 'yes'
      continue
    }
    const v = argv[++i]
    if (v === undefined) throw new Error(`${k} needs a value`)
    a[k.slice(2)] = v
  }
  for (const k of Object.keys(a)) if (!['save', 'compare', 'only', 'base', 'delta', 'pixels', 'raw'].includes(k)) throw new Error(`unknown option --${k}`)
  if ((a.save === undefined) === (a.compare === undefined)) throw new Error('give one of --save <dir> or --compare <dir>')
  if (a.raw !== undefined && a.compare === undefined) throw new Error('--raw goes with --compare')
  return {
    mode: a.save !== undefined ? 'save' : 'compare',
    dir: resolve(a.save ?? a.compare ?? DEFAULT_DIR),
    only: a.only?.split(','),
    base: a.base,
    raw: a.raw !== undefined,
    tolerance: { delta: a.delta === undefined ? PNG_TOLERANCE.delta : Number(a.delta), pixels: a.pixels === undefined ? PNG_TOLERANCE.pixels : Number(a.pixels) },
  }
}

await run(async () => {
  const args = readArgs(process.argv.slice(2))
  const cases = CASES.filter((c) => !args.only || args.only.some((o) => c.name.includes(o)))
  if (!cases.length) throw new Error('--only names no case')
  const base = args.base ?? (await serve(SITE_NEW, PORT))
  // Under PORTAL_RUN_OUT (`npm run gates`), a folder of this run's own (run-out.mjs; tooling task 1b, #6).
  const out = args.mode === 'save' ? args.dir : exportsLatest(args.dir)
  mkdirSync(out, { recursive: true })
  // Only this tool's own files are cleared, as the folder's manifest lists them; a folder of other files is refused
  // (B2 task 9, Codex code review #5). A save with --only would replace a whole baseline with part of one.
  /** @type {any} */
  let previous = null
  try {
    previous = existsSync(join(out, 'manifest.json')) ? JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')) : null
  } catch {
    previous = {}
  }
  const clear = filesToClear(readdirSync(out), previous)
  if (args.mode === 'save' && args.only && clear.length) throw new Error(`--only with --save would replace the baseline in ${out} with part of one; save into a new folder`)
  for (const f of clear) rmSync(join(out, f))

  // The input pinned: the site's date, written in every file as "data as of", and its index.
  const indexText = args.base ? await (await fetch(new URL('data/index.json', base))).text() : readFileSync(join(SITE_NEW, 'data', 'index.json'), 'utf8')
  const site = { generated: /** @type {string} */ (JSON.parse(indexText).generated), indexSha256: sha(indexText) }
  const html = args.base ? await (await fetch(base)).text() : readFileSync(join(SITE_NEW, 'index.html'), 'utf8')
  const build = [...html.matchAll(/(?:src|href)="\.\/(index-[\w-]+\.(?:js|css))"/g)].map((m) => m[1])
  /** @type {any} */
  let saved
  if (args.mode === 'compare') {
    const file = join(args.dir, 'manifest.json')
    if (!existsSync(file)) throw new Error(`no baseline at ${args.dir}; run with --save first`)
    saved = JSON.parse(readFileSync(file, 'utf8'))
    if (saved.site.generated !== site.generated || saved.site.indexSha256 !== site.indexSha256) {
      console.error(`FAIL  the site's data is not the baseline's: generated ${site.generated} (baseline ${saved.site.generated}), index ${site.indexSha256.slice(0, 12)} (baseline ${saved.site.indexSha256.slice(0, 12)}). Rebuild the baseline on this data, or put the data back.`)
      return 1
    }
  }

  const browser = await launch()
  /** @type {string[]} */
  const errors = []
  const open = async (/** @type {string} */ hash, /** @type {number} */ width) => {
    const ctx = await browser.newContext({ viewport: { width, height: 1000 }, acceptDownloads: true })
    const page = await ctx.newPage()
    page.on('pageerror', (e) => errors.push(`${hash.slice(0, 60)}: ${e.message}`))
    await page.goto(new URL(hash, base).href)
    await page.waitForFunction(() => !!document.querySelector(':is([data-facts], [data-pool-facts]) [data-slot="pareto-chart"]:not([aria-busy]) svg') && !document.querySelector(':is([data-facts], [data-pool-facts])[aria-busy="true"]'), null, { timeout: 20000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(300)
    return page
  }
  /** One file from the Export menu, caught as it downloads. */
  const save = async (/** @type {Page} */ page, /** @type {string} */ item) => {
    const trigger = page.getByRole('button', { name: 'Export', exact: true })
    await trigger.scrollIntoViewIfNeeded()
    const [d] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      (async () => {
        if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click()
        const menu = page.getByRole('menu', { name: 'Export' })
        await menu.waitFor({ state: 'visible' })
        await menu.getByRole('menuitem', { name: item, exact: true }).click()
      })(),
    ])
    const bytes = readFileSync(/** @type {string} */ (await d.path()))
    await page.waitForTimeout(200)
    return { name: d.suggestedFilename(), bytes }
  }
  const svgLines = (/** @type {Page} */ page, /** @type {string} */ svg) =>
    page.evaluate((s) => {
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml')
      return [1, 2, 3].map((n) => doc.querySelector(`text[data-line="${n}"]`)?.textContent ?? '')
    }, svg)
  const unquote = (/** @type {string} */ c) => (c.startsWith('"') ? c.slice(1, -1).replace(/""/g, '"') : c)

  /** @type {any[]} */
  const entries = []
  let failed = 0
  /** @type {Record<string, { files: number, raw: number, ok: number }>} */
  const tally = {}
  const verdict = (/** @type {string} */ kind, /** @type {string} */ label, /** @type {{ ok: boolean, raw: boolean, how: string, detail?: unknown }} */ r) => {
    const t = (tally[kind] ??= { files: 0, raw: 0, ok: 0 })
    t.files++
    if (r.raw) t.raw++
    if (r.ok) t.ok++
    else failed++
    console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${label}: ${r.how}${r.ok ? '' : ` ${JSON.stringify(r.detail ?? '').slice(0, 400)}`}`)
    if (!r.ok) failedAssertion(label)
  }
  // The baseline's files this run compared (slice 7 task 9, Codex code review #13): a full comparison must reach every one.
  /** @type {Set<string>} */
  const compared = new Set()
  for (const c of cases) {
    const page = await open(c.hash, 1440)
    const svg = await save(page, 'Chart as SVG')
    const png = await save(page, 'Chart as PNG')
    const csv = await save(page, 'Table as CSV')
    const lines = await svgLines(page, svg.bytes.toString('utf8'))
    await page.context().close()
    const csvLines = csv.bytes.toString('utf8').replace(/^﻿/, '').split('\r\n').slice(0, 3).map(unquote)
    /** @type {{ kind: 'svg' | 'png' | 'csv', label: string, bytes: Buffer, download: string }[]} */
    const files = [
      { kind: 'svg', label: '', bytes: svg.bytes, download: svg.name },
      { kind: 'png', label: '', bytes: png.bytes, download: png.name },
      { kind: 'csv', label: '', bytes: csv.bytes, download: csv.name },
    ]
    if (c.narrow) {
      const narrow = await open(c.hash, 375)
      const p = await save(narrow, 'Chart as PNG')
      await narrow.context().close()
      files.push({ kind: 'png', label: '@375', bytes: p.bytes, download: p.name })
    }
    // #13: where the CSV names a server power its picture does not, the baseline says so, so the two are never one.
    const csvOwn = c.csvPower ? csvLines[0] === lines[0] && csvLines[1] === lines[1] && csvLines[2] === `${lines[2]} ${c.csvPower}` : undefined
    if (c.csvPower && !csvOwn) {
      failed++
      console.log(`FAIL  ${c.name}: the CSV's line 3 is not the picture's plus "${c.csvPower}": ${JSON.stringify({ csv: csvLines, svg: lines })}`)
      failedAssertion(`${c.name}: the CSV's line 3`)
    }
    const entry = {
      name: c.name,
      hash: c.hash,
      lines,
      csvLines,
      csvLinesArePictures: JSON.stringify(csvLines) === JSON.stringify(lines),
      ...(c.csvPower ? { csvPower: c.csvPower, csvOwn } : {}),
      files: files.map((f) => {
        const file = `${c.name}${f.label}.${f.kind}`
        writeFileSync(join(out, file), f.bytes)
        const extra = f.kind === 'svg' ? (() => {
          const n = normaliseSvgIds(f.bytes.toString('utf8'))
          return { idsNormalisedSha256: sha(n.text), ids: n.ids.length, dangling: n.dangling, duplicate: n.duplicate }
        })() : f.kind === 'png' ? (() => {
          const d = decodePng(f.bytes)
          return { width: d.width, height: d.height }
        })() : {}
        return { kind: f.kind, file, download: f.download, sha256: sha(f.bytes), ...extra }
      }),
    }
    entries.push(entry)
    // #12: the picture saved from a 375 px window is the 1440 px one, pixel for pixel (one picture size, D72).
    if (c.narrow) {
      const wide = readFileSync(join(out, `${c.name}.png`))
      const narrow = readFileSync(join(out, `${c.name}@375.png`))
      const r = comparePixels(decodePng(wide), decodePng(narrow), args.tolerance)
      verdict('png 375', `${c.name}@375.png against ${c.name}.png`, { ok: r.ok, raw: wide.equals(narrow), how: wide.equals(narrow) ? 'byte-equal' : r.ok ? `same pixels (max channel change ${r.maxDelta})` : r.sameSize ? `${r.differing} pixels differ` : 'another size', detail: r })
    }
    if (args.mode === 'save') {
      console.log(`saved ${c.name}: ${entry.files.map((f) => `${f.file} ${f.sha256.slice(0, 12)}`).join(', ')}`)
      continue
    }
    const was = saved.cases.find((/** @type {any} */ x) => x.name === c.name)
    if (!was) {
      failed++
      console.log(`FAIL  ${c.name}: not in the baseline`)
      failedAssertion(`${c.name}: in the baseline`)
      continue
    }
    for (const f of entry.files) {
      compared.add(f.file)
      const label = `${c.name} ${f.file}`
      if (!was.files.some((/** @type {any} */ x) => x.file === f.file)) {
        failed++
        console.log(`FAIL  ${label}: not in the baseline`)
        failedAssertion(`${label}: in the baseline`)
        continue
      }
      const before = readFileSync(join(args.dir, f.file))
      const now = readFileSync(join(out, f.file))
      if (f.download !== was.files.find((/** @type {any} */ x) => x.file === f.file).download) {
        failed++
        console.log(`FAIL  ${label}: saved as ${f.download}, the baseline as ${was.files.find((/** @type {any} */ x) => x.file === f.file).download}`)
        failedAssertion(`${label}: saved as the baseline's name`)
      }
      const r = compareFiles(f.kind, before, now, args.tolerance)
      verdict(f.kind, label, args.raw ? rawOnly(r) : r)
    }
  }
  // A full comparison (no --only) reaches every file of the baseline: a case or a narrow picture dropped from CASES
  // would otherwise compare fewer files and still pass.
  if (args.mode !== 'save' && !args.only) {
    const missed = saved.cases.flatMap((/** @type {any} */ x) => x.files.map((/** @type {any} */ f) => f.file)).filter((/** @type {string} */ f) => !compared.has(f))
    for (const f of missed) {
      failed++
      console.log(`FAIL  ${f}: in the baseline, compared by no case`)
      failedAssertion(`${f}: compared by a case`)
    }
    // Tooling task 2 (#12): the baseline and what was compared, each against the plan written apart from both.
    const plan = readExportPlan(readFileSync(EXPORTS_PLAN, 'utf8'))
    const inBaseline = saved.cases.flatMap((/** @type {any} */ x) => x.files.map((/** @type {any} */ f) => f.file))
    for (const [what, files] of /** @type {[string, string[]][]} */ ([['the baseline', inBaseline], ['the comparison', [...compared]]])) {
      const p = planProblems(plan, files)
      if (p.length) {
        failed++
        console.log(`FAIL  ${what} holds the plan's ${plan.count} files (tests/exports-plan.txt): ${p.slice(0, 6).join('; ')}${p.length > 6 ? '; …' : ''}`)
        failedAssertion(`${what} holds the plan's files`)
      } else console.log(`PASS  ${what} holds the plan's ${plan.count} files (tests/exports-plan.txt)`)
    }
  }
  const manifest = { site, build, tolerance: args.tolerance, cases: entries }
  writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n')
  writeFileSync(join(out, 'hashes.txt'), entries.flatMap((e) => e.files.map((/** @type {any} */ f) => `${f.sha256}  ${f.file}`)).join('\n') + '\n')
  if (errors.length) {
    failed++
    console.log(`FAIL  page errors: ${errors.join('; ')}`)
    failedAssertion('no page error')
  }
  {
    for (const [kind, t] of Object.entries(tally)) console.log(`${kind}: ${t.ok} of ${t.files} pass, ${t.raw} byte-equal to the baseline`)
  }
  console.log(`${args.mode === 'save' ? 'baseline' : 'latest'}: ${entries.length} cases, ${entries.reduce((n, e) => n + e.files.length, 0)} files in ${out.slice(PORTAL.length + 1)}`)
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
