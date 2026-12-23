/// <reference lib="dom" />
// Explorer's two named views beyond "vs RTX PRO 6000" in the browser (slice 3). Task 5 draws Across releases; task 10
// adds Pick runs… here. Against the assembled site with --base (`npm run checks` passes it), else the Vite dev server
// on 5181 (harness.mjs explorerApp). Exit 1 on any FAIL. What each page must show is read from outside the app's
// rules: the runs from the old addresses of tests/links/explorer.txt (the old page ticks every release's run at the
// count, newest first: slice 3 task 1), the versions from the reference site's index, and the figures from the old
// Explorer's own reader on its own points (src/data/samples/explorer-releases.sample.json, written from task 1's facts).
//
//   releases  for every Across releases link of slice 3 (Codex 20, 13):
//             - a chart is drawn (not the placeholder, not "not rebuilt");
//             - its input (the blob) holds the releases in the old order, every line RNGD, and Batches has one column
//               per release in that same order, read from the table's own heads; the heads' versions in that order;
//             - the chart's visible names are the releases' versions, each once;
//             - the SLO guide shows where X is TPS / User, the metric has a figure and a curve reaches the SLO, and
//               nowhere else; never an arrow or a number on the chart;
//             - the header's figures equal the old reader's, newest over previous and over first, at two decimals,
//               and the blob's unrounded figures equal them; a release not measured at the SLO is named;
//             - the line under the chart names the lines that share a colour when three or more releases are drawn,
//               and is absent otherwise
//             - each run link in line 2 opens this address with the drawer on a drawn release, every key kept, and
//               reads as the blob names it, also with nondefault settings (B2 task 2, Codex #9)
//   exact     the header's line 2 as the reader sees it, word for word, on five cases (Codex 13)
// Line 2, its figures and line 3 are read from the basis blob (B2 task 2, harness.mjs readBasis); the head as drawn
// must be the blob's on every page read here, so the visible words keep their check (the plan's Codex review, #7).
//   best      Best per side: the newest release's line is the run that won, here a layout run, the same run
//             "vs RTX PRO 6000" draws under Best per side on the same model (portal-orch, 13 Dec)
// Pick runs… (task 7). What each page must show comes from the old Explorer's own facts for the same links
// (src/data/samples/explorer-picks.sample.json, slice 3 task 1), the reference site's index and the address:
//   picks          on every Pick runs… link: the old page's runs, in its order, in the chart's input and in Batches;
//                  its lead, its run read against and its multiple, as the header writes it; each run drawn is
//                  ticked in the list and no other; a stale ID's warning above the chart naming it, the rest drawn
//   picks-click    from the default view, one click on "Pick runs…": one history entry, the same runs and multiple
//                  drawn, those two ticked, the RTX PRO 6000 run the reference; Back returns
//   picks-history  each tick and untick is one Back step, made by a click on the row's words (it toggles its
//                  checkbox); a fold, "Newest only" and the reference select each leave the view as it is; "Newest
//                  only" adds no step, the reference one
//   picks-keep     a tick whose file is held back: the lines already drawn stay, the chart marked busy, never the
//                  placeholder; once the file is in, the new line joins them
//   picks-names    the browser's own computed names: every checkbox apart from every other, its hardware, count and
//                  version in it, checked as the address ticks; every reference option apart, each a chart line's
//                  name; two otherwise alike runs picked by name give their own ID (Codex 15, 19)
//   picks-swatch   every ticked row's swatch is its line's stroke, matched by run ID; a run with no drawable line
//                  keeps its series' colour; the ticked rows are exactly the chart's series; the reference options'
//                  swatches too (Codex 16)
//   picks-exact    "Copy link to these exact runs" with nondefault Y, X, SLO, reference and server power, and a
//                  drawer key: the label reads "Copied" for a moment; the link read back has no drawer key, and
//                  opened in a fresh page draws the same runs, points, reference, axes, SLO, power and multiple
//                  (Codex 11); and, copied with no power of its own and opened in a tab whose address carries
//                  other server power, it draws the sender's figures (slice 3 Codex #2, slice 4 task 2)
//   picks-keys     keyboard only: from the "Pick runs…" radio, Tab reaches "Newest only", every fold, every box of
//                  an open fold, the reference select and the copy button, in that order, each with a ring; Space
//                  ticks, Enter opens a fold, the select picks from the keyboard
//   picks-untick-focus  keyboard only: Space unticks an older measurement, which "Newest only" then hides; focus goes
//                  to its fold's trigger, with a ring, not to the page (slice 3 task 11, Codex #6)
//
//   node scripts/explorer-views.mjs                    every check
//   node scripts/explorer-views.mjs --base <url>       against an app already served there
//   node scripts/explorer-views.mjs --shots dir        also task 5's pictures (1440, and one at 375)
//   node scripts/explorer-views.mjs --shots-picks dir  also task 7's pictures
//   node scripts/explorer-views.mjs --only releases    only the checks named, comma-separated
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { readLinks } from './explorer-old.mjs'
import { partsAsked } from './gate-lib.mjs'
import { explorerApp, fullShot, launch, PORTAL, printVerdict, readBasis, run, SITE_OLD } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const INDEX = /** @type {{ runs: { id: string, ver: string, hw: string, n: number, layout?: string | null }[] }} */ (JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8')))
const versionOf = (/** @type {string} */ id) => INDEX.runs.find((r) => r.id === id)?.ver ?? `(${id} not in the index)`
// The old reader's values at the SLO for each Across releases link (explorer.js:109-113, on the old page's points).
const SAMPLE = /** @type {{ links: { name: string, atSlo: Reading, atSloTpsUser: Reading | null }[] }} */ (
  JSON.parse(readFileSync(join(PORTAL, 'src', 'data', 'samples', 'explorer-releases.sample.json'), 'utf8'))
)
/** @typedef {{ x: string, y: string, slo: number, values: { run: string, value: number | null }[] }} Reading */
// The metrics with a figure (the old Explorer's multiple: explorer.js:356-359).
const WITH_FIGURE = new Set(['tps_kw', 'out', 'tpw'])
// The run Best per side picks for s3-picks on the old RNGD vs GPU page (slice 3 task 1: tp2-dp2 wins at every setting).
const PICKS_WINNER = 'RNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300'
const close = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))
// The old Explorer's facts for every Pick runs… link (slice 3 task 1): the runs it drew in its order, its lead, the run
// it read against and its multiple as written.
/** @typedef {{ name: string, new: string, shown: string[], lead: string | null, against: string | null, multipleText: string | null }} PicksLink */
const PICKS = /** @type {{ links: PicksLink[] }} */ (JSON.parse(readFileSync(join(PORTAL, 'src', 'data', 'samples', 'explorer-picks.sample.json'), 'utf8')))
const picksLink = (/** @type {string} */ part) => {
  const found = PICKS.links.filter((l) => l.name.includes(part))
  if (found.length !== 1) throw new Error(`${found.length} Pick runs… links named like "${part}"`)
  return /** @type {PicksLink} */ (found[0])
}
const runOf = (/** @type {string} */ id) => INDEX.runs.find((r) => r.id === id)
// A hardware as the page names it (D48), read from the data.
const hwWords = (/** @type {string} */ hw) => (hw.startsWith('RNGD') ? 'RNGD' : hw.startsWith('RTX-PRO-6000') ? 'RTX PRO 6000' : hw.replace(/-/g, ' '))

await run(async () => {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const parts = partsAsked(args, ['releases', 'exact', 'best', 'picks', 'picks-click', 'picks-history', 'picks-keep', 'picks-names', 'picks-swatch', 'picks-exact', 'picks-keys', 'picks-untick-focus'], { none: true })
  const picksShotsAt = args.indexOf('--shots-picks')
  const picksShots = picksShotsAt >= 0 ? resolve(args[picksShotsAt + 1] ?? '') : undefined
  if (picksShots) mkdirSync(picksShots, { recursive: true })
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', name, saw)
  }
  const app = await explorerApp(args)
  const browser = await launch()
  /** @type {string[]} */
  const errors = []
  // What the page's console warns, printed (not a verdict): the kit warns on its chart's layout there.
  /** @type {Set<string>} */
  const warnings = new Set()
  const open = async (/** @type {string} */ hash, width = 1440) => {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') warnings.add(`${hash}: ${m.text().slice(0, 200)}`)
    })
    await page.goto(app.base + hash)
    // The chart drawn, or (a failure here) the placeholder or a line saying why there is none.
    const drawn = await page
      .waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') && !!document.querySelector('table[aria-label^="Batches"]'), null, { timeout: 15000 })
      .then(() => true, () => false)
    if (drawn) await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    return { page, drawn }
  }
  /**
   * What the page shows of the view: the blob, the chart's marks and names, Batches' heads, line 2 and its figures from
   * the basis blob (B2 task 2), what the head draws that is not the blob's, the line under the chart.
   * @param {Page} page
   */
  const read = async (page) => {
    const basis = await readBasis(page)
    const seen = await page.evaluate(() => {
      const host = /** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))
      const svg = host?.querySelector('svg')
      const all = (/** @type {string} */ sel) => [...(svg?.querySelectorAll(sel) ?? [])]
      return {
        facts: host ? JSON.parse(host.dataset.facts ?? '{}') : null,
        guides: all('.ui-pareto-chart-guide').length,
        arrows: all('.ui-pareto-chart-arrow').length,
        numbers: all('.ui-pareto-chart-multiplier').map((t) => t.textContent),
        names: all('.ui-pareto-chart-name, [class*="legend-name"]').map((t) => t.textContent ?? ''),
        heads: [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => ({
          run: /** @type {HTMLElement} */ (th).dataset.run ?? '',
          text: th.textContent ?? '',
        })),
        note: document.querySelector('[data-chart-note="colour"]')?.textContent ?? null,
        main: document.querySelector('main')?.textContent ?? '',
      }
    })
    return { ...seen, two: basis?.lines[1] ?? '', figures: basis?.figures ?? [], three: basis?.lines[2] ?? '', differs: basis?.differs ?? [], runs: basis?.runs ?? [], links: basis?.drawn.runs ?? [] }
  }
  const releaseLinks = readLinks(undefined, { slice: 3 }).filter((l) => /[?&]view=releases(&|$)/.test(l.new))
  const ticks = (/** @type {{ old: string }} */ l) => (new URLSearchParams(l.old.split('?')[1] ?? '').get('on') ?? '').split('~')

  try {
    // ---- releases: every link --------------------------------------------------------------------------------
    if (parts.includes('releases')) {
      /** @type {string[]} */
      const bad = []
      let figures = 0
      let guides = 0
      for (const link of releaseLinks) {
        const { page, drawn } = await open(link.new)
        const want = ticks(link)
        const versions = want.map(versionOf)
        const asked = new URLSearchParams(link.new.split('?')[1] ?? '')
        const x = asked.get('x') ?? 'tps_user'
        const y = asked.get('y') ?? 'tps_kw'
        const slo = Number(asked.get('slo') ?? 20)
        const say = (/** @type {string} */ what) => bad.push(`${link.name.slice(0, 60)}: ${what}`)
        if (!drawn) {
          say(`no chart drawn (${(await read(page)).main.slice(0, 120)})`)
          await page.close()
          continue
        }
        const now = await read(page)
        /** @type {{ run: string, name: string, brand: boolean, points: [number, number, number][] }[]} */
        const series = now.facts.series
        // Order: the chart's input and Batches' heads, each on its own.
        if (JSON.stringify(series.map((s) => s.run)) !== JSON.stringify(want)) say(`chart input ${JSON.stringify(series.map((s) => s.run))}, want ${JSON.stringify(want)}`)
        if (JSON.stringify(now.heads.map((h) => h.run)) !== JSON.stringify(want)) say(`Batches heads ${JSON.stringify(now.heads.map((h) => h.run))}, want ${JSON.stringify(want)}`)
        if (!now.heads.every((h, i) => h.text.split(/[\s·]+/).includes(versions[i] ?? '\u0000'))) say(`Batches heads' versions ${JSON.stringify(now.heads.map((h) => h.text))}, want ${JSON.stringify(versions)}`)
        if (!series.every((s) => s.brand)) say('a line that is not RNGD')
        // The visible names: each release's version, once.
        if (JSON.stringify([...now.names].sort()) !== JSON.stringify([...versions].sort())) say(`visible names ${JSON.stringify(now.names)}, want ${JSON.stringify(versions)}`)
        // The guide (Codex 13): where a curve reaches the SLO on TPS / User for a metric with a figure.
        const reaches = series.some((s) => s.points.length > 1 && Math.min(...s.points.map((p) => p[1])) <= slo && Math.max(...s.points.map((p) => p[1])) >= slo)
        const wantGuide = x === 'tps_user' && WITH_FIGURE.has(y) && reaches ? 1 : 0
        if (now.guides !== wantGuide) say(`guides ${now.guides}, want ${wantGuide}`)
        else if (wantGuide) guides++
        if (now.arrows || now.numbers.length) say(`an arrow or a number on the chart: ${now.arrows} arrows, ${JSON.stringify(now.numbers)}`)
        // B2 task 2: line 2 and its figures are the basis blob's; the head as drawn must be the blob's, word for word and
        // figure for figure (the plan's Codex review, #7: the visible figures keep a check of their own).
        if (now.differs.length) say(`the head as drawn is not the blob's: ${now.differs.join('; ')}`)
        // The figures: the old reader's at TPS / User, newest over previous and over first.
        const sample = SAMPLE.links.find((l) => l.name === link.name)
        const reading = sample ? (sample.atSloTpsUser ?? sample.atSlo) : undefined
        if (!reading) say('no old reading in the sample')
        else if (WITH_FIGURE.has(y)) {
          const v = (/** @type {string | undefined} */ id) => reading.values.find((r) => r.run === id)?.value ?? null
          const ratio = (/** @type {number} */ older) => {
            const a = v(want[0])
            const b = v(want[older])
            return a === null || b === null || !(b > 0) ? null : a / b
          }
          const expected = [want.length > 1 ? ratio(1) : null, want.length > 2 ? ratio(want.length - 1) : null]
          const texts = expected.flatMap((r) => (r === null ? [] : [`${r.toFixed(2)}×`]))
          if (JSON.stringify(now.figures) !== JSON.stringify(texts)) say(`header figures ${JSON.stringify(now.figures)}, old reader's ${JSON.stringify(texts)}`)
          const blob = now.facts.changes
          const same = (/** @type {number | null} */ a, /** @type {number | null} */ b) => (a === null || b === null ? a === b : close(a, b))
          if (!blob || !same(blob.fromPrevious, expected[0]) || !same(blob.sinceFirst, expected[1])) say(`blob figures ${JSON.stringify(blob)}, old reader's ${JSON.stringify(expected)}`)
          figures += texts.length
          // A release not measured at the SLO that a figure needed is named.
          const needed = [0, ...(want.length > 1 ? [1] : []), ...(want.length > 2 ? [want.length - 1] : [])]
          for (const i of needed)
            if (want.length > 1 && v(want[i]) === null && !(now.two.includes(`${versions[i]}`) && now.two.includes(`not measured at ${slo} tok/s per user`))) say(`${versions[i]} not measured, not named: "${now.two}"`)
        } else if (now.figures.length || now.facts.changes?.fromPrevious != null) say(`a figure for ${y}: ${JSON.stringify(now.figures)}`)
        // The line under the chart: three or more lines share the second shade.
        if (want.length >= 3) {
          if (!now.note || !versions.slice(1).every((ver) => now.note?.includes(ver)) || now.note.includes(`${versions[0]},`)) say(`colour line "${now.note}"`)
        } else if (now.note !== null) say(`a colour line with ${want.length} releases: "${now.note}"`)
        await page.close()
      }
      verdict(`releases: on every Across releases link a chart, the releases in order in its input and in Batches, their names, the guide where a curve reaches the SLO and only there, no arrow or number, the old reader's figures, the colour line`,
        bad.length === 0 && releaseLinks.length >= 10 && figures >= 10 && guides >= 6,
        bad.length ? bad : `${releaseLinks.length} links, ${figures} figures equal the old reader's, ${guides} guides`)

      // The release links, address and all (B2 task 2; the plan's Codex review, #9): parity digests only their words,
      // so each visible run link in the caption under the chart (B2 task 7) must open this very address with the drawer on a drawn release, every key
      // kept, and name the runs the blob names, in order. On every link above, plus one with nondefault settings.
      /** @type {string[]} */
      const wrong = []
      let anchors = 0
      let repeated = 0
      const extraHash = '#explorer?model=s3-releases&view=releases&x=conc&y=out&slo=15&kw_rngd=4&rack=13&table=ttft50'
      for (const hash of [...releaseLinks.map((l) => l.new), extraHash]) {
        const { page, drawn } = await open(hash)
        const say = (/** @type {string} */ what) => wrong.push(`${hash.slice(0, 70)}: ${what}`)
        if (!drawn) {
          say('no chart drawn')
          await page.close()
          continue
        }
        const now = await read(page)
        const here = await page.evaluate(() => location.hash)
        /** @type {string[]} */
        const series = now.facts.series.map((/** @type {{ run: string }} */ x) => x.run)
        // This address with `drawer` set to the run: the page and every key, in any order.
        const patched = (/** @type {string} */ id) => {
          const [p, q = ''] = here.split('?')
          const keys = new URLSearchParams(q)
          keys.set('drawer', id)
          return JSON.stringify([p, [...keys].sort()])
        }
        const asWritten = (/** @type {string} */ href) => JSON.stringify([href.split('?')[0], [...new URLSearchParams(href.split('?')[1] ?? '')].sort()])
        if (now.links.length === 0) say('no run link in the caption')
        if (now.links.length !== now.runs.length) say(`${now.links.length} links drawn, ${now.runs.length} runs in the blob`)
        now.links.forEach((a, i) => {
          const id = now.runs[i]?.runId ?? ''
          if (!series.includes(id)) say(`link ${i + 1} "${a.text}" names ${id.slice(0, 40)}, not a drawn release`)
          if (asWritten(a.href) !== patched(id)) say(`link ${i + 1} "${a.text}" opens ${a.href}, want ${here} with drawer=${id.slice(0, 40)}…`)
          if (a.text !== now.runs[i]?.text) say(`link ${i + 1} reads "${a.text}", the blob "${now.runs[i]?.text}"`)
          anchors++
        })
        if (new Set(now.runs.map((r) => r.runId)).size < now.runs.length) repeated++
        await page.close()
      }
      verdict('releases-links: on every Across releases link and one with nondefault settings, each run link in the caption opens this address with the drawer on a drawn release, every key kept, and reads as the blob names it, in order (Codex #9)',
        wrong.length === 0 && anchors >= 20 && repeated >= 1, wrong.length ? wrong : `${releaseLinks.length + 1} addresses, ${anchors} links, ${repeated} naming a release twice`)
    }

    // ---- exact: line 2 word for word (Codex 13) -------------------------------------------------------------------
    if (parts.includes('exact')) {
      /** @type {[string, string][]} */
      const cases = [
        ['#explorer?model=s3-releases&view=releases', 'RNGD ×4 across 5 furiosa-llm releases, 2026.2.0 to 2026.4.0 → 1.01× from 2026.3.0, 1.28× since 2026.2.0, in tokens per second per kW at 20 tok/s per user'],
        ['#explorer?model=s3-releases-two&view=releases', 'RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0 → 1.07× from 2026.3.0, in tokens per second per kW at 20 tok/s per user'],
        ['#explorer?model=s3-releases&view=releases&counts=hand&rn=8', 'RNGD ×8 · furiosa-llm 2026.4.0, the only release with a run at ×8 for this model and shape.'],
        ['#explorer?model=s3-releases-layout&view=releases', 'RNGD ×4 across 3 furiosa-llm releases, 2026.2.0 (tp2-dp2) to 2026.4.0 → 1.38× since 2026.2.0 (tp2-dp2), in tokens per second per kW at 20 tok/s per user. No change from 2026.3.0: it was not measured at 20 tok/s per user.'],
        ['#explorer?model=s3-releases-one-point&view=releases', 'RNGD ×4 across 2 furiosa-llm releases, 2026.3.0 and 2026.4.0. No change figure: 2026.4.0 was not measured at 20 tok/s per user.'],
      ]
      /** @type {unknown[]} */
      const seen = []
      let ok = true
      for (const [hash, want] of cases) {
        const { page } = await open(hash)
        const now = await read(page)
        // One release: said once (portal-orch, 13 Dec): line 3 names no release with none.
        const three = now.three
        const once = !hash.includes('rn=8') || !/ run of this model on /.test(three)
        if (now.two !== want || !once || now.differs.length) {
          ok = false
          seen.push({ hash, two: now.two, want, three, differs: now.differs })
        }
        await page.close()
      }
      verdict('exact: line 2 word for word on five Across releases cases, in the blob and as drawn; one release is said once', ok, seen.length ? seen : `${cases.length} lines equal`)
    }

    // ---- best: the newest line is the winner -----------------------------------------------------------------------
    if (parts.includes('best')) {
      const vs = await open('#explorer?model=s3-picks&counts=best')
      const pair = (await read(vs.page)).facts?.series.map((/** @type {{ run: string }} */ s) => s.run) ?? []
      await vs.page.close()
      const rel = await open('#explorer?model=s3-picks&view=releases&counts=best')
      const now = await read(rel.page)
      await rel.page.close()
      const lines = now.facts?.series.map((/** @type {{ run: string }} */ s) => s.run) ?? []
      verdict('best: under Best per side the newest release draws the run that won, a layout run, as "vs RTX PRO 6000" draws it',
        pair[0] === PICKS_WINNER && lines[0] === PICKS_WINNER && now.heads[0]?.run === PICKS_WINNER && now.two.startsWith('RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0'),
        { vs: pair[0], releases: lines, two: now.two })
    }


    // ---- Pick runs… (task 7) ----------------------------------------------------------------------------------------
    // What the list shows: each row's run, its checkbox's state, its swatch's colour; the folds; the view; the address.
    /** @param {Page} page */
    const listOf = (page) =>
      page.evaluate(() => {
        const list = document.querySelector('.compare-group-settings .run-list')
        const rows = [...(list?.querySelectorAll('[data-run]') ?? [])].map((row) => {
          const box = /** @type {HTMLInputElement | null} */ (row.querySelector('input[type="checkbox"]'))
          const swatch = row.querySelector('.series-swatch')
          return {
            run: /** @type {HTMLElement} */ (row).dataset.run ?? '',
            checked: !!box?.checked,
            swatch: swatch ? getComputedStyle(swatch).backgroundColor : null,
            words: row.querySelector('label')?.textContent ?? '',
          }
        })
        const folds = [...(list?.querySelectorAll('[data-slot="collapsible-trigger"]') ?? [])].map((t) => ({ text: t.textContent ?? '', open: t.getAttribute('aria-expanded') === 'true' }))
        const view = /** @type {HTMLElement | null} */ (document.querySelector('.compare-group-views [role="radio"][aria-checked="true"]'))?.dataset.value
        const insideLabel = !!list?.closest('label')
        return { present: !!list, insideLabel, rows, folds, view, hash: location.hash, length: history.length }
      })
    /** Waits until the chart's input holds `n` lines and nothing is busy. @param {Page} page */
    const settled = async (page, /** @type {number} */ n) => {
      await page.waitForFunction(
        (want) => {
          const host = /** @type {HTMLElement | null} */ (document.querySelector('[data-facts]'))
          if (!host || host.getAttribute('aria-busy') === 'true' || host.querySelector('[aria-busy="true"]')) return false
          return JSON.parse(host.dataset.facts ?? '{}').series?.length === want
        },
        n,
        { timeout: 15000 },
      )
      await page.waitForTimeout(150)
    }
    const qs = (/** @type {string} */ hash) => new URLSearchParams(hash.split('?')[1] ?? '')
    const onOf = (/** @type {string} */ hash) => (qs(hash).get('on') ?? '').split('~').filter(Boolean)
    const picksLinks = PICKS.links
    // Opens the reference select by a click, its trigger scrolled into view first: the kit closes an open list when a
    // scroll moves its trigger, and a click that scrolls the column first would race it.
    const openReference = async (/** @type {Page} */ page) => {
      const trigger = page.locator('.run-list [data-slot="select-trigger"]')
      await trigger.scrollIntoViewIfNeeded()
      await page.waitForTimeout(200)
      await trigger.click()
      await page.getByRole('listbox', { name: 'Reference run' }).waitFor({ timeout: 3000 })
    }
    /** Opens every closed fold of the list, one click each. @param {Page} page */
    const openFolds = async (page) => {
      const closed = page.locator('.run-list [data-slot="collapsible-trigger"][aria-expanded="false"]')
      for (let i = 0; i < 10 && (await closed.count()) > 0; i++) await closed.first().click()
      await page.waitForTimeout(400)
    }

    if (parts.includes('picks')) {
      /** @type {string[]} */
      const bad = []
      let multiples = 0
      let runsLinks = 0
      for (const link of picksLinks) {
        const { page, drawn } = await open(link.new)
        const say = (/** @type {string} */ what) => bad.push(`${link.name.slice(0, 60)}: ${what}`)
        const view = await page.evaluate(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').view)
        if (view !== 'runs') {
          await page.close()
          continue
        }
        runsLinks++
        if (!drawn) {
          say(`no chart drawn (${(await read(page)).main.slice(0, 120)})`)
          await page.close()
          continue
        }
        const now = await read(page)
        if (now.differs.length) say(`the head as drawn is not the blob's: ${now.differs.join('; ')}`)
        const list = await listOf(page)
        /** @type {string[]} */
        const series = now.facts.series.map((/** @type {{ run: string }} */ x) => x.run)
        // The old runs, in the old order; an older measurement is drawn from its ID where the old page dropped it (D43).
        const extra = series.filter((id) => !link.shown.includes(id))
        if (JSON.stringify(series.filter((id) => link.shown.includes(id))) !== JSON.stringify(link.shown)) say(`chart input ${JSON.stringify(series)}, old ${JSON.stringify(link.shown)}`)
        if (!extra.every((id) => runOf(id) && onOf(link.new).includes(id))) say(`drawn and not on the old page nor in the address: ${JSON.stringify(extra)}`)
        if (JSON.stringify(now.heads.map((h) => h.run)) !== JSON.stringify(series)) say(`Batches heads ${JSON.stringify(now.heads.map((h) => h.run))}, chart ${JSON.stringify(series)}`)
        // Accepted differences: on X = Concurrency the header keeps the multiple read at the SLO, with no arrow (slice
        // 2); a reference that is an RNGD run gives a multiple the old page never drew (D42).
        const conc = qs(link.new).get('x') === 'conc'
        const vs = qs(link.new).get('vs')
        const rngdReference = vs !== null && vs !== now.facts.lead && runOf(vs)?.hw.startsWith('RNGD') && series.includes(vs)
        if (link.lead !== null && link.against !== null) {
          if (now.facts.lead !== link.lead || now.facts.against !== link.against) say(`lead ${now.facts.lead}, against ${now.facts.against}; old ${link.lead}, ${link.against}`)
          if (link.multipleText !== null) {
            if (JSON.stringify(now.figures) !== JSON.stringify([link.multipleText]) || !now.numbers.includes(link.multipleText)) say(`multiple: header ${JSON.stringify(now.figures)}, arrow ${JSON.stringify(now.numbers)}, old ${link.multipleText}`)
            else multiples++
          } else if (conc ? now.numbers.length || now.arrows : now.figures.length || now.numbers.length) say(`a multiple where the old page had none: ${JSON.stringify(now.figures)}`)
        } else if (link.against === null) {
          if (rngdReference) {
            if (now.facts.against !== vs || now.figures.length !== 1) say(`an RNGD reference (D42): against ${now.facts.against}, figures ${JSON.stringify(now.figures)}`)
          } else if (now.facts.against !== undefined || now.figures.length || now.arrows || now.numbers.length) say(`a multiple with no reference: ${JSON.stringify(now.figures)}`)
        }
        // The list: under its row, never inside a label; the runs drawn ticked, and no other.
        if (!list.present || list.insideLabel) say(`the list ${list.present ? 'inside a label' : 'missing'}`)
        const ticked = list.rows.filter((r) => r.checked).map((r) => r.run)
        if (JSON.stringify([...ticked].sort()) !== JSON.stringify([...series].sort())) say(`ticked ${JSON.stringify(ticked)}, drawn ${JSON.stringify(series)}`)
        // A stale ID (D43): named above the chart, the rest drawn.
        const gone = onOf(link.new).filter((id) => !runOf(id))
        const warning = await page.evaluate(() => {
          const alert = document.querySelector('[data-gone-runs]')
          const main = document.querySelector('.side-page-main')
          return alert ? { text: alert.textContent ?? '', codes: [...alert.querySelectorAll('code')].map((c) => c.textContent), first: main?.firstElementChild === alert } : null
        })
        if (gone.length && (!warning || JSON.stringify(warning.codes) !== JSON.stringify(gone) || !warning.first || !warning.text.includes('not on this site'))) say(`stale ${JSON.stringify(gone)}, warning ${JSON.stringify(warning)}`)
        if (!gone.length && warning) say(`a warning with no stale ID: ${warning.text}`)
        await page.close()
      }
      verdict('picks: on every Pick runs… link the old page’s runs in its order in the chart and in Batches, its lead, run read against and multiple, the drawn runs ticked and no other, a stale ID named above the chart',
        bad.length === 0 && runsLinks >= 20 && multiples >= 15, bad.length ? bad : `${runsLinks} links, ${multiples} multiples equal the old page's`)
    }

    if (parts.includes('picks-click')) {
      const { page } = await open('#explorer')
      const before = await read(page)
      const start = await listOf(page)
      await page.getByRole('radiogroup', { name: 'View', exact: true }).getByRole('radio', { name: 'Pick runs…', exact: true }).click()
      await page.waitForFunction(() => location.hash.includes('view=runs'))
      await settled(page, before.facts.series.length)
      const after = await read(page)
      const list = await listOf(page)
      const reference = await page.locator('.run-list [data-slot="select-trigger"]').innerText()
      const rtx = before.facts.against
      const same = JSON.stringify(after.facts.series) === JSON.stringify(before.facts.series) && after.facts.multiple === before.facts.multiple && JSON.stringify(after.figures) === JSON.stringify(before.figures)
      const ticked = list.rows.filter((r) => r.checked).map((r) => r.run)
      const rtxName = before.facts.series.find((/** @type {{ run: string }} */ x) => x.run === rtx)?.name
      await page.goBack()
      await page.waitForFunction(() => !location.hash.includes('view=runs'))
      const back = await listOf(page)
      verdict('picks-click: from the default view one click on "Pick runs…" adds one entry, leaves the chart as it was, ticks its two runs with the RTX PRO 6000 run as the reference; Back returns',
        same && list.length === start.length + 1 && JSON.stringify(ticked) === JSON.stringify(before.facts.series.map((/** @type {{ run: string }} */ x) => x.run)) &&
          qs(list.hash).get('vs') === rtx && reference.trim() === rtxName && back.view === 'vs' && back.hash === '#explorer',
        { same, added: list.length - start.length, ticked, vs: qs(list.hash).get('vs'), reference, rtxName, back: back.hash })
      await page.close()
    }

    if (parts.includes('picks-history')) {
      const link = picksLink('two ticks with vs')
      const { page } = await open(link.new)
      const h100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
      const start = await listOf(page)
      // A fold: opening H100's group writes nothing and leaves the view.
      await page.locator('.run-list [data-slot="collapsible-trigger"]').filter({ hasText: 'H100' }).click()
      await page.waitForTimeout(300)
      const folded = await listOf(page)
      // A click on the row's words ticks its checkbox: one entry.
      await page.locator(`.run-list [data-run="${h100}"] label`).getByText('×1 · 0.12.0', { exact: true }).click()
      await settled(page, 3)
      const ticked = await listOf(page)
      // And again, on the words: unticked, one more entry.
      await page.locator(`.run-list [data-run="${h100}"] label`).getByText('×1 · 0.12.0', { exact: true }).click()
      await settled(page, 2)
      const unticked = await listOf(page)
      // "Newest only" off: replaces; the view stays.
      await page.locator('.run-list').getByRole('switch', { name: 'Newest only' }).click()
      await page.waitForFunction(() => location.hash.includes('newest=off'))
      await page.waitForTimeout(200)
      const newest = await listOf(page)
      // The reference: None, from the select; one entry; the view stays.
      await openReference(page)
      await page.getByRole('option', { name: 'None', exact: true }).click()
      await page.waitForFunction(() => !location.hash.includes('vs='))
      await page.waitForTimeout(200)
      const none = await listOf(page)
      // Back undoes the reference, then the untick, then the tick, one step each.
      const backs = []
      for (const n of [2, 3, 2]) {
        await page.goBack()
        // A Back that lands elsewhere is said by the verdict, not by a timeout.
        await settled(page, n).catch(() => page.waitForTimeout(500))
        const l = await listOf(page)
        backs.push({ on: onOf(l.hash).length, vs: !!qs(l.hash).get('vs'), ticked: l.rows.filter((r) => r.checked).length, view: l.view })
      }
      const views = [folded, ticked, unticked, newest, none].map((l) => l.view)
      const ok =
        folded.length === start.length && folded.hash === start.hash && folded.folds.find((f) => f.text.startsWith('H100'))?.open === true &&
        ticked.length === start.length + 1 && ticked.rows.find((r) => r.run === h100)?.checked === true && onOf(ticked.hash).includes(h100) &&
        unticked.length === start.length + 2 && unticked.rows.find((r) => r.run === h100)?.checked === false &&
        newest.length === unticked.length && none.length === unticked.length + 1 &&
        views.every((v) => v === 'runs') && [ticked, unticked, newest, none].every((l) => qs(l.hash).get('view') === 'runs') &&
        JSON.stringify(backs) === JSON.stringify([{ on: 2, vs: true, ticked: 2, view: 'runs' }, { on: 3, vs: true, ticked: 3, view: 'runs' }, { on: 2, vs: true, ticked: 2, view: 'runs' }])
      verdict('picks-history: a click on a row’s words toggles its checkbox; each tick, untick and reference is one Back step; a fold and "Newest only" add none; every list control leaves the view as it is',
        ok, { lengths: [start, folded, ticked, unticked, newest, none].map((l) => l.length - start.length), views, backs })
      await page.close()
    }

    if (parts.includes('picks-keep')) {
      const link = picksLink('two ticks with vs')
      const h200 = 'H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
      const { page } = await open(link.new)
      /** @type {() => void} */
      let release = () => {}
      const held = new Promise((r) => (release = () => r(undefined)))
      await page.route(`**/data/runs/${encodeURIComponent(h200)}.json`, async (route) => {
        await held
        await route.continue()
      })
      await page.locator('.run-list [data-slot="collapsible-trigger"]').filter({ hasText: 'H200' }).click()
      await page.locator(`.run-list [data-run="${h200}"] label`).click()
      await page.waitForFunction(() => location.hash.includes('H200'))
      await page.waitForTimeout(500)
      const during = await page.evaluate(() => {
        const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
        return {
          lines: JSON.parse(host.dataset.facts ?? '{}').series.map((/** @type {{ run: string }} */ s) => s.run),
          busy: host.getAttribute('aria-busy'),
          placeholder: !!host.querySelector('[data-slot="pareto-chart"][aria-busy]'),
          paths: host.querySelectorAll('svg .ui-pareto-chart-curve').length,
        }
      })
      release()
      await settled(page, 3)
      const after = (await read(page)).facts.series.map((/** @type {{ run: string }} */ s) => s.run)
      verdict('picks-keep: while a new tick’s file loads the lines already drawn stay, the chart marked busy and never the placeholder; then the new line joins',
        JSON.stringify(during.lines) === JSON.stringify(link.shown) && during.busy === 'true' && !during.placeholder && during.paths === 2 && after.length === 3 && after.includes(h200),
        { during, after: after.length })
      await page.close()
    }

    if (parts.includes('picks-names')) {
      /** @type {unknown[]} */
      const bad = []
      const parse = (/** @type {string} */ yaml, /** @type {string} */ role) =>
        [...yaml.matchAll(new RegExp(`- ${role} "([^"]*)"( \\[(?:checked|selected)[^\\]]*\\])?`, 'g'))].map((m) => ({ name: m[1] ?? '', on: !!m[2] }))
      for (const part of ['six runs across four hardware', 'the same measurement twice', 'a layout run and a changed-option run', 'RTX 4090 and MI300X']) {
        const link = picksLink(part)
        const { page } = await open(`${link.new}&newest=off`)
        // Every fold opened, so every box is in the accessibility tree.
        await openFolds(page)
        const list = await listOf(page)
        const boxes = []
        for (const r of list.rows) {
          const [box] = parse(await page.locator(`.run-list [data-run="${r.run}"] input[type="checkbox"]`).ariaSnapshot(), 'checkbox')
          boxes.push({ run: r.run, name: box?.name ?? '', checked: box?.on ?? false })
        }
        const wantTicked = onOf(link.new)
        for (const b of boxes) {
          const run = runOf(b.run)
          if (!run || !b.name.startsWith(`${hwWords(run.hw)} ×${run.n}`) || !b.name.includes(run.ver)) bad.push({ part, name: b.name, run: b.run })
          if (b.checked !== wantTicked.includes(b.run)) bad.push({ part, checked: b.checked, run: b.run })
        }
        if (new Set(boxes.map((b) => b.name)).size !== boxes.length) bad.push({ part, alike: boxes.map((b) => b.name) })
        // The reference options: each a chart line's name, none alike.
        const facts = (await read(page)).facts
        await openReference(page)
        const options = parse(await page.getByRole('listbox', { name: 'Reference run' }).ariaSnapshot(), 'option').map((o) => o.name)
        const lines = facts.series.filter((/** @type {{ run: string }} */ x) => x.run !== facts.lead).map((/** @type {{ name: string }} */ x) => x.name)
        if (JSON.stringify(options) !== JSON.stringify(['None', ...lines])) bad.push({ part, options, lines })
        await page.keyboard.press('Escape')
        // Two otherwise alike runs: picking one by its name gives its own ID.
        if (part !== 'six runs across four hardware' && part !== 'RTX 4090 and MI300X') {
          const others = facts.series.filter((/** @type {{ run: string }} */ x) => x.run !== facts.lead && runOf(x.run)?.hw.startsWith('RNGD'))
          for (const o of others) {
            await openReference(page)
            await page.getByRole('option', { name: o.name, exact: true }).click()
            await page.waitForTimeout(250)
            const vs = qs(await page.evaluate(() => location.hash)).get('vs')
            if (vs !== o.run) bad.push({ part, picked: o.name, vs, want: o.run })
          }
          if (!others.length) bad.push({ part, others: 'none to pick' })
        }
        // The last option, not the first rival (Codex 14): picked by its name, its own ID is written.
        const last = facts.series.filter((/** @type {{ run: string }} */ x) => x.run !== facts.lead).at(-1)
        if (last && last.run !== facts.against) {
          await openReference(page)
          await page.getByRole('option', { name: last.name, exact: true }).click()
          await page.waitForTimeout(250)
          const vs = qs(await page.evaluate(() => location.hash)).get('vs')
          if (vs !== last.run) bad.push({ part, picked: last.name, vs, want: last.run })
        }
        await page.close()
      }
      verdict('picks-names: every checkbox’s computed name apart from every other, with its hardware, count and version, checked as the address ticks; every reference option apart and a chart line’s name; picking an alike run by name gives its own ID (Codex 15, 19)',
        bad.length === 0, bad.length ? bad : 'four links, every box and option')
    }

    if (parts.includes('picks-swatch')) {
      /** @type {unknown[]} */
      const seen = []
      let ok = true
      // And Image + text with three runs ticked, each with its text-only line, two sharing one Text run (slice 4 task 9).
      const imagePicks = readLinks(undefined, { slice: 4 }).find((l) => l.name.startsWith('the changed image-token budget'))?.new ?? ''
      for (const part of ['six runs across four hardware', 'RTX 4090 and MI300X', 'the fixtures: four hardware', 'the same measurement twice', 'image']) {
        const { page } = await open(part === 'image' ? `${imagePicks}&view=runs` : picksLink(part).new)
        await openFolds(page)
        await openReference(page)
        await page.waitForTimeout(200)
        const r = await page.evaluate(() => {
          const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
          /** @type {{ series: { run: string, name: string, color: string, brand: boolean, points: unknown[] }[], lead: string }} */
          const facts = JSON.parse(host.dataset.facts ?? '{}')
          const drawable = facts.series.filter((s) => s.points.length > 0)
          const painted = [...drawable.filter((s) => s.brand), ...drawable.filter((s) => !s.brand)].reverse().map((s) => s.run)
          const paths = [...host.querySelectorAll('svg .ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke)
          const strokeOf = paths.length === painted.length ? Object.fromEntries(painted.map((id, k) => [id, paths[k]])) : {}
          const probe = document.createElement('span')
          host.append(probe)
          const colourOf = Object.fromEntries(facts.series.map((s) => {
            probe.style.color = s.color
            return [s.run, getComputedStyle(probe).color]
          }))
          probe.remove()
          const rows = [...document.querySelectorAll('.run-list [data-run]')].filter((row) => /** @type {HTMLInputElement} */ (row.querySelector('input[type="checkbox"]')).checked)
          const ticked = rows.map((row) => ({
            run: /** @type {HTMLElement} */ (row).dataset.run ?? '',
            swatch: (() => { const s = row.querySelector('.series-swatch'); return s ? getComputedStyle(s).backgroundColor : null })(),
          }))
          const options = [...document.querySelectorAll('[role="listbox"][aria-label="Reference run"] [role="option"]')].map((o) => ({
            name: o.textContent ?? '',
            swatch: (() => { const s = o.querySelector('.series-swatch'); return s ? getComputedStyle(s).backgroundColor : null })(),
          }))
          return {
            // The runs drawn: a text-only line (Image + text, D69) is painted but has no row and no swatch.
            ids: facts.series.filter((s) => !(/** @type {{ textOnly?: unknown }} */ (s).textOnly)).map((s) => s.run),
            textOnly: facts.series.filter((s) => !!(/** @type {{ textOnly?: unknown }} */ (s).textOnly)).length,
            paths: paths.length,
            drawable: drawable.length,
            ticked: ticked.map((t) => ({ ...t, stroke: strokeOf[t.run] ?? null, colour: colourOf[t.run], drawn: drawable.some((s) => s.run === t.run) })),
            options: options.map((o) => ({ ...o, colour: colourOf[facts.series.find((s) => s.name === o.name)?.run ?? ''] ?? null })),
            lead: facts.lead,
          }
        })
        // First the complete list (Codex 16): the ticked rows are the chart's series, in its order; then the strokes.
        const good =
          JSON.stringify(r.ticked.map((t) => t.run)) === JSON.stringify(r.ids) && r.paths === r.drawable &&
          r.ticked.every((t) => t.swatch !== null && (t.drawn ? t.swatch === t.stroke : t.stroke === null) && t.swatch === t.colour) &&
          r.options.length === r.ids.length && r.options.slice(1).every((o) => o.swatch !== null && o.swatch === o.colour) && r.options[0]?.swatch === null
        if (!good) ok = false
        if (part === 'image' && r.textOnly !== 3) ok = false
        seen.push({ part, ...r })
        await page.close()
      }
      verdict('picks-swatch: every ticked row’s swatch is its line’s stroke by run ID, a run with no drawable line keeps its series’ colour, the ticked rows are the chart’s series, and the reference options’ swatches match (Codex 16)',
        ok, ok ? seen.map((x) => `${/** @type {{ part: string }} */ (x).part}: ${/** @type {{ ticked: unknown[] }} */ (x).ticked.length} rows`) : seen)
    }

    if (parts.includes('picks-exact')) {
      /** @type {unknown[]} */
      const seen = []
      let ok = true
      const h100 = 'H100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
      const cases = [
        // Y, the SLO, a reference that is not the first rival, server power (read by the Batches table's TPS per kW, so it
        // is on the chart bar with Y as Output TPS), a selected batch, and a drawer key. The
        // drawer key names a run that is not on the chart, so no drawer opens over the list (D45; slice 3 task 9: an
        // open drawer is modal) and the key stays in the address the link is copied from.
        `${picksLink('three hardware; vs is the second GPU').new.replace(/&vs=[^&]+/, '')}&vs=${h100}&y=out&table=tps_kw&slo=30&kw_rngd=4&b=8&drawer=not-a-run-on-the-chart`,
        // X as Concurrency, TPS per kW with server power changed for one side: the points read the power.
        `${picksLink('six runs across four hardware').new}&x=conc&kw_rtx=7&newest=off`,
      ]
      for (const hash of cases) {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
        await context.addInitScript(() => {
          Object.assign(window, { __copied: [] })
          navigator.clipboard.writeText = (t) => {
            /** @type {string[]} */ (/** @type {any} */ (window).__copied).push(t)
            return Promise.resolve()
          }
        })
        const page = await context.newPage()
        page.on('pageerror', (e) => errors.push(e.message))
        await page.goto(app.base + hash)
        await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
        await page.waitForTimeout(300)
        // Lines 2 and 3 from the basis blob (B2 task 2); the head as drawn must be the blob's.
        const state = async (/** @type {Page} */ p) => {
          const basis = await readBasis(p)
          return {
            ...(await p.evaluate(() => {
              const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
              const f = JSON.parse(host.dataset.facts ?? '{}')
              const r = JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}')
              return {
                series: f.series.map((/** @type {{ run: string, points: unknown }} */ s) => [s.run, s.points]),
                lead: f.lead,
                against: f.against,
                multiple: f.multiple,
                axes: [r.x, r.y, r.slo, r.model, r.shape, r.view],
                // Server power's figures (layout plan, task 1; on the page while its button is): each row's name, figure and unit.
                power: [...document.querySelectorAll('[role="dialog"][aria-label="Server power"] .ui-field')].map((f) => `${f.querySelector('label')?.textContent} ${f.querySelector('input')?.value} ${f.querySelector('.server-power-unit')?.textContent ?? ''}`).join(' | '),
              }
            })),
            two: basis?.lines[1] ?? '',
            three: basis?.lines[2] ?? '',
            differs: basis?.differs ?? ['no chart'],
          }
        }
        const before = await state(page)
        const button = page.locator('.run-list').getByRole('button', { name: 'Copy link to these exact runs' })
        await button.click()
        const label = await page.locator('.run-list button[data-variant="outline"]').innerText()
        const status = await page.locator('.run-list [role="status"]').innerText()
        await page.waitForTimeout(1500)
        const after = await page.locator('.run-list button[data-variant="outline"]').innerText()
        const copied = /** @type {string[]} */ (await page.evaluate(() => /** @type {any} */ (window).__copied))
        const link = copied[0] ?? ''
        const keys = qs(new URL(link).hash)
        if (picksShots && hash === cases[0]) {
          await button.click()
          await page.waitForTimeout(100)
          await fullShot(page, { path: join(picksShots, 'picks-exact-copied-1440.png') })
        }
        await context.close()
        // Opened fresh, in a new browser context.
        const freshContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
        const opened = await freshContext.newPage()
        await opened.goto(link)
        await opened.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
        await opened.waitForTimeout(300)
        const reopened = await state(opened)
        await freshContext.close()
        const written = ['task', 'model', 'scen', 'view', 'on', 'x', 'y', 'slo'].every((k) => keys.has(k)) && keys.get('view') === 'runs'
        const good =
          copied.length >= 1 && label === 'Copied' && status === 'Copied' && after === 'Copy link to these exact runs' && link.startsWith(app.base) &&
          !keys.has('drawer') && written && JSON.stringify(reopened) === JSON.stringify(before) && before.differs.length === 0 &&
          // Server power's rows were read, so their equality means something (Codex #24 on the B2 plan).
          /^RNGD \d+(\.\d+)? kW \| .+ kW$/.test(before.power) &&
          (hash.includes('kw_rngd=4') ? keys.get('kw_rngd') === '4' && keys.get('vs') === h100 : keys.get('kw_rtx') === '7')
        if (!good) ok = false
        seen.push({ hash: hash.slice(0, 60), link: link.slice(app.base.length, app.base.length + 80), label, status, after, keys: [...keys.keys()], same: JSON.stringify(reopened) === JSON.stringify(before), multiple: before.multiple, power: before.power, ...(good ? {} : { before, reopened }) })
      }
      verdict('picks-exact: "Copy link to these exact runs" reads "Copied" for a moment; the link has every key that decides the drawing and no drawer, and opened fresh draws the same runs, points, reference, axes, SLO, power and multiple (Codex 11)',
        ok, seen)

      // The link pins server power (portal-orch on slice 3's Codex #2; slice 4 task 2): copied in a tab with no power
      // of its own, then opened in a tab whose address carries other figures (the store carries kw_ keys a link
      // lacks), it draws the sender's figures, defaults included, and the same points.
      {
        const sender = picksLink('two ticks with vs').new
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
        await context.addInitScript(() => {
          Object.assign(window, { __copied: [] })
          navigator.clipboard.writeText = (t) => {
            /** @type {string[]} */ (/** @type {any} */ (window).__copied).push(t)
            return Promise.resolve()
          }
        })
        const page = await context.newPage()
        page.on('pageerror', (e) => errors.push(e.message))
        const ready = (/** @type {Page} */ p) => p.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg'), null, { timeout: 15000 })
        // Line 3 from the basis blob (B2 task 2); the head as drawn must be the blob's.
        const state = async (/** @type {Page} */ p) => {
          const basis = await readBasis(p)
          return {
            ...(await p.evaluate(() => ({
              series: JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').series.map((/** @type {{ run: string, points: unknown }} */ s) => [s.run, s.points]),
              // Server power's figures (layout plan, task 1; on the page while its button is).
              power: [...document.querySelectorAll('[role="dialog"][aria-label="Server power"] .ui-field')].map((f) => `${f.querySelector('label')?.textContent} ${f.querySelector('input')?.value} ${f.querySelector('.server-power-unit')?.textContent ?? ''}`).join(' | '),
            }))),
            three: basis?.lines[2] ?? '',
            differs: basis?.differs ?? ['no chart'],
          }
        }
        await page.goto(app.base + sender)
        await ready(page)
        await page.waitForTimeout(300)
        const before = await state(page)
        await page.locator('.run-list').getByRole('button', { name: 'Copy link to these exact runs' }).click()
        await page.waitForTimeout(200)
        const link = /** @type {string[]} */ (await page.evaluate(() => /** @type {any} */ (window).__copied))[0] ?? ''
        await context.close()
        const otherContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
        const other = await otherContext.newPage()
        other.on('pageerror', (e) => errors.push(e.message))
        // A tab with another power, then the link pasted into its address bar (the same document: a hash change).
        await other.goto(`${app.base}#explorer?kw_rngd=5&kw_rtx=9`)
        await ready(other)
        const carried = await state(other)
        await other.evaluate((url) => { location.href = url }, link)
        // The store may add carried keys to the address it lands on, so the wait is for the link's view, not its text.
        await other.waitForFunction(() => location.hash.includes('view=runs'))
        await ready(other)
        await other.waitForTimeout(500)
        const opened = await state(other)
        const hash = await other.evaluate(() => location.hash)
        await otherContext.close()
        const keys = qs(new URL(link).hash)
        const pinned = ['kw_rngd', 'kw_rtx', 'kw_h100', 'kw_h200'].map((k) => keys.get(k))
        const good = JSON.stringify(pinned) === JSON.stringify(['3', '6.5', '10.2', '10.2']) && carried.power.includes('RNGD 5 kW') &&
          JSON.stringify(opened) === JSON.stringify(before) && before.differs.length === 0 && !qs(hash).has('kw_other') && /^RNGD \d+(\.\d+)? kW \| .+ kW$/.test(before.power)
        verdict('picks-exact-power: copied with no power of its own, opened in a tab whose address carries RNGD 5 kW and RTX PRO 6000 9 kW, the link draws the sender\'s figures and points (slice 3 Codex #2)',
          good, good ? { pinned, power: opened.power } : { pinned, carried: carried.power, before, opened, hash })
      }
    }

    if (parts.includes('picks-keys')) {
      const { page } = await open(picksLink('two ticks with vs').new)
      await page.getByRole('radiogroup', { name: 'View', exact: true }).getByRole('radio', { name: 'Pick runs…', exact: true }).focus()
      /** @type {{ what: string, ring: boolean }[]} */
      const reached = []
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab')
        const at = await page.evaluate(() => {
          const el = /** @type {HTMLElement} */ (document.activeElement)
          const inList = !!el.closest('.run-list')
          const run = /** @type {HTMLElement | null} */ (el.closest('[data-run]'))?.dataset.run
          const what = !inList ? 'out' : el.matches('[role="switch"]') ? 'switch' : el.matches('[data-slot="collapsible-trigger"]') ? `fold ${el.textContent?.split(' ·')[0]}` : el.matches('input[type="checkbox"]') ? `box ${run}` : el.matches('[data-slot="select-trigger"]') ? 'select' : el.matches('button') ? `button ${el.textContent}` : el.tagName
          return { what, ring: getComputedStyle(el).boxShadow !== 'none' }
        })
        reached.push(at)
        if (at.what === 'out') break
      }
      const want = await page.evaluate(() => {
        const list = /** @type {Element} */ (document.querySelector('.run-list'))
        const out = ['switch']
        for (const g of list.querySelectorAll('.run-list-group')) {
          const t = /** @type {HTMLElement} */ (g.querySelector('[data-slot="collapsible-trigger"]'))
          out.push(`fold ${t.textContent?.split(' ·')[0]}`)
          if (t.getAttribute('aria-expanded') === 'true') for (const row of g.querySelectorAll('[data-run]')) out.push(`box ${/** @type {HTMLElement} */ (row).dataset.run}`)
        }
        return [...out, 'select', 'button Copy link to these exact runs', 'out']
      })
      const order = JSON.stringify(reached.map((r) => r.what)) === JSON.stringify(want)
      const rings = reached.filter((r) => r.what !== 'out').every((r) => r.ring)
      // Use: Enter opens H200's fold, Space ticks its run, the select picks it as the reference by the keyboard.
      const h200 = 'H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
      await page.locator('.run-list [data-slot="collapsible-trigger"]').filter({ hasText: 'H200' }).focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      await page.keyboard.press('Tab')
      const onBox = await page.evaluate(() => /** @type {HTMLElement | null} */ (document.activeElement?.closest('[data-run]'))?.dataset.run)
      await page.keyboard.press('Space')
      await settled(page, 3)
      const afterTick = await listOf(page)
      await page.locator('.run-list [data-slot="select-trigger"]').focus()
      await page.keyboard.press('Enter')
      await page.waitForTimeout(200)
      // The options in list order: None, H200 ×1, RTX PRO 6000 ×2. Home, then one down: H200.
      await page.keyboard.press('Home')
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Enter')
      await page.waitForTimeout(300)
      const afterPick = await listOf(page)
      const used = onBox === h200 && afterTick.rows.find((r) => r.run === h200)?.checked === true && afterTick.view === 'runs' && qs(afterPick.hash).get('vs') === h200 && afterPick.view === 'runs'
      verdict('picks-keys: Tab from the "Pick runs…" radio reaches the switch, every fold, every box of an open fold, the select and the copy button in order, each with a ring; Enter opens a fold, Space ticks, the select picks by keys',
        order && rings && used, { order: order ? 'in order' : { reached: reached.map((r) => r.what), want }, rings: rings ? 'all' : reached.filter((r) => !r.ring), onBox, vs: qs(afterPick.hash).get('vs'), views: [afterTick.view, afterPick.view] })
      await page.close()
    }

    if (parts.includes('picks-untick-focus')) {
      // Only the older of two measurements ticked: Newest only shows it while it is ticked, and hides it once unticked.
      const { page } = await open(picksLink('only the older measurement ticked').new)
      const older = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611100300'
      await page.locator(`.run-list [data-run="${older}"] button[role="checkbox"], .run-list [data-run="${older}"] input[type="checkbox"]`).first().focus()
      const before = await page.evaluate(() => /** @type {HTMLElement | null} */ (document.activeElement?.closest('[data-run]'))?.dataset.run)
      await page.keyboard.press('Space')
      // One line left: the RTX PRO 6000 run.
      await settled(page, 1)
      const after = await page.evaluate((id) => {
        const el = /** @type {HTMLElement} */ (document.activeElement)
        return {
          rowGone: !document.querySelector(`.run-list [data-run="${id}"]`),
          at: el === document.body ? 'body' : el.matches('[data-slot="collapsible-trigger"]') ? `fold ${el.textContent?.split(' ·')[0]}` : `${el.tagName.toLowerCase()} ${el.textContent?.slice(0, 30)}`,
          ring: el !== document.body && el.matches(':focus-visible') && getComputedStyle(el).boxShadow !== 'none',
        }
      }, older)
      verdict('picks-untick-focus: Space unticks an older measurement; Newest only hides its row, and focus goes to its fold\'s trigger with a ring',
        before === older && after.rowGone && after.at === 'fold RNGD' && after.ring, { before, ...after })
      await page.close()
    }

    // ---- pictures (task 7) -----------------------------------------------------------------------------------------
    if (picksShots) {
      const six = picksLink('six runs across four hardware').new
      const stale = picksLink('one stale ID').new
      /** @type {[string, string, number, number, ((p: Page) => Promise<void>)?][]} */
      const pictures = [
        ['picks-six-four-hardware-1440.png', six, 1440, 1400],
        ['picks-newest-on-1440-2x.png', `${picksLink('the fixtures: four hardware').new}`, 1440, 1400],
        ['picks-newest-off-1440-2x.png', `${picksLink('the fixtures: four hardware').new}&newest=off`, 1440, 1400],
        ['picks-stale-1440.png', stale, 1440, 1100],
        ['picks-none-1440.png', '#explorer?model=s3-picks&view=runs&on=', 1440, 1100],
        ['picks-list-375.png', six, 375, 900],
      ]
      for (const [file, hash, width, height] of pictures) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: file.includes('-2x') ? 2 : 1 })
        await page.goto(app.base + hash)
        await page.waitForFunction(() => !!document.querySelector('[data-facts] [data-slot="pareto-chart"] svg'), null, { timeout: 15000 })
        await page.waitForTimeout(600)
        if (file.includes('-2x')) await page.locator('.side-page-column').screenshot({ path: join(picksShots, file) })
        else await fullShot(page, { path: join(picksShots, file) })
        await page.close()
      }
    }

    // ---- pictures (task 5) -----------------------------------------------------------------------------------------
    if (shots) {
      /** @type {[string, string, number][]} */
      const pictures = [
        ['releases-five-1440.png', '#explorer?model=s3-releases&view=releases', 1440],
        ['releases-two-1440.png', '#explorer?model=s3-releases-two&view=releases', 1440],
        ['releases-one-1440.png', '#explorer?model=s3-releases&view=releases&counts=hand&rn=8', 1440],
        ['releases-not-reached-1440.png', '#explorer?model=s3-releases-layout&view=releases', 1440],
        ['releases-default-three-1440.png', '#explorer?view=releases', 1440],
        ['releases-five-375.png', '#explorer?model=s3-releases&view=releases', 375],
      ]
      for (const [file, hash, width] of pictures) {
        const { page } = await open(hash, width)
        await fullShot(page, { path: join(shots, file) })
        if (file === 'releases-five-1440.png') {
          // The chart panel alone, at 2x, for the line under the chart.
          await page.setViewportSize({ width: 1440, height: 900 })
          const panel = page.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]')
          await panel.screenshot({ path: join(shots, 'releases-colour-line-panel-1440.png') })
        }
        await page.close()
      }
    }
  } finally {
    if (errors.length) verdict('no error thrown in the page', false, errors.slice(0, 5))
    console.log(warnings.size ? `console warnings and errors:\n  ${[...warnings].join('\n  ')}` : 'console: no warning or error')
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
})
