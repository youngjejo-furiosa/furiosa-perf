/// <reference lib="dom" />
// Explorer's curve in the browser, against the old Explorer (slice 2, plan task 7; task 10 folds it into
// `npm run parity` and `npm run checks`). Served locally: the old viewer's reference site (.local/site-old) on its
// fixed port 5183, and the new app on the Vite dev server (port 5181, strictPort), both started and stopped here.
// The live portal plays no part. Exit 1 on any FAIL.
//
//   points   for every link of tests/links/explorer.txt whose new page draws a chart, the chart's blob (data-facts:
//            what the chart was given) holds the same runs as the old chart, and each (run, batch, x, y) equals the
//            old page's raw plotted value (HOVER.curves) within TOLERANCE, before any formatting (Codex 1)
//   arrow    on every such link: where the old page wrote a multiple, the number at the new arrow equals it and equals
//            task 2's multiple (the blob's unrounded figure, to one decimal); where it wrote none, no arrow and no
//            number; the SLO guide where the old page drew one, apart from the differences listed in ACCEPTED
//   guide    Codex 18, the three marks one by one: a latency metric, a side not measured, an SLO no curve reaches,
//            two nearly equal curves (the number without the arrow), X as Concurrency
//   hover    the read-out with the pointer between two measured batches: on TPS / User the values are the curves'
//            straight-line values there and the multiples show; on Concurrency and on a latency metric they do not
//            (answer 4, Codex 19)
//   swatch   each line's computed stroke, and its name's colour, equal swatchColor of its series, resolved in the page
//   head     (task 8, run with points) on every such link, the basis lines over the chart: the header's multiple
//            equals the arrow's number and the old page's (Codex 23), or its "not measured" sentence names the side
//            the old page named; the run links name the runs drawn; the dates are the index's (data/index.json,
//            formatted here independently of basis.ts); "data as of" is the index's `generated` day
//   links    (task 8; slice 3 task 9, Codex 1) each run name in the head opens the run drawer on that run at the shape
//            shown, and adds one history entry; the drawer's "Open full run page" opens Run details for that run on the
//            shape shown, and its back link returns to Explorer on the same model, task and shape
//
//   node scripts/explorer-chart.mjs                  every check
//   node scripts/explorer-chart.mjs --base <url>   against an app already served there, not the dev server
//                                    (`npm run checks` passes the assembled site's address; task 10)
//   node scripts/explorer-chart.mjs --shots dir      also the pictures of plan task 7 at 1440 px
//   node scripts/explorer-chart.mjs --basis-shots dir  also the pictures of plan task 8 at 1440 px
//   node scripts/explorer-chart.mjs --only hover     only the checks named, comma-separated
import { mkdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, launch, run, serve, SITE_OLD } from './harness.mjs'
import { oldPage, PORT_OLD, readLinks, readOld } from './explorer-old.mjs'

// The index the dev server serves (vite.config.ts: data/ from the reference site): the dates the head must show.
const INDEX = /** @type {{ generated: string, runs: { id: string, date: string | null }[] }} */ (JSON.parse(readFileSync(join(SITE_OLD, 'data', 'index.json'), 'utf8')))
// Both pages compute each value with the same JavaScript arithmetic, so equality is expected; the tolerance only
// absorbs a different order of operations: 1e-9 of the value (or 1e-9 absolute under 1).
const TOLERANCE = 1e-9
const close = (/** @type {number} */ a, /** @type {number} */ b) => Math.abs(a - b) <= TOLERANCE * Math.max(1, Math.abs(b))

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {{ run: string, name: string, color: string, points: [number, number, number][] }} FactSeries */
/** @typedef {{ series: FactSeries[], multiple: number | null, callout?: { at: number, against?: string, ratio?: Record<string, number> }, hideRatio: boolean }} ChartFacts */

// Differences from the old chart that are meant, each for the exact case named.
// The old addresses that tick no run the old page could apply: it then drew its default, RNGD with every GPU's
// nearest run and no GPU picked for the multiple.
const OLD_DEFAULT = (/** @type {string} */ name) =>
  name.startsWith('fresh,') || name.startsWith('a ticked run of this model with no points') || name.startsWith('a ticked run id that no longer exists')
const ACCEPTED = [
  {
    what: 'runs',
    reason: 'the old default (no tick it could apply) drew RNGD with every GPU\'s nearest run; the new default draws the pair only (D18, plan section 7)',
    holds: OLD_DEFAULT,
  },
  {
    what: 'arrow',
    reason: 'the old default picked no GPU for the multiple, so it drew no arrow; the new view always compares with RTX PRO 6000 (D18, D22)',
    holds: OLD_DEFAULT,
  },
  {
    what: 'guide',
    reason: 'the old default drew no SLO line, having no multiple to read there; the new view has one (D18, D22)',
    holds: OLD_DEFAULT,
  },
  {
    what: 'y',
    reason: 'y=custom (the formula panel) is slice 4; until then the chart draws TPS per kW (D13)',
    holds: (/** @type {string} */ name) => name.startsWith('GPU y = 0'),
  },
  {
    what: 'y',
    reason: 'scale=8card (chart options) is slice 4; until then totals are drawn as measured (task 3, deferred)',
    holds: (/** @type {string} */ name) => name.startsWith('Output TPS per 8-card'),
  },
  {
    what: 'arrow',
    reason: 'y=custom is drawn as TPS per kW, which has a multiple (2.0×); the old custom Y with a = 0 for the GPU had none (D13)',
    holds: (/** @type {string} */ name) => name.startsWith('GPU y = 0'),
  },
  {
    what: 'arrow',
    reason: 'scale=8card is not applied in slice 2: the multiple reads as measured, 1.8× (old 0.9×) (task 3, deferred)',
    holds: (/** @type {string} */ name) => name.startsWith('Output TPS per 8-card'),
  },
  {
    what: 'guide',
    reason: 'no curve has a value at the SLO: the kit draws no guide there (it does not stretch the axis to the SLO as the old chart did); the header says it (task 8)',
    holds: (/** @type {string} */ name) => name.startsWith('SLO below every') || name.startsWith('SLO above every'),
  },
]
ACCEPTED.push(
  {
    what: 'head',
    reason: 'the old default picked no GPU for the multiple, so it wrote no multiple and no sentence; the new view always compares with RTX PRO 6000 (D18, D22)',
    holds: OLD_DEFAULT,
  },
  {
    what: 'head',
    reason: 'X as Concurrency: the header keeps the multiple read on TPS / User (decision 3); the old page and the arrow give none there',
    holds: (/** @type {string} */ name) => name.startsWith('X as concurrency'),
  },
  {
    what: 'head',
    reason: 'y=custom is drawn as TPS per kW (D13), which has a multiple',
    holds: (/** @type {string} */ name) => name.startsWith('GPU y = 0'),
  },
  {
    what: 'head',
    reason: 'scale=8card is not applied in slice 2: the multiple reads as measured (task 3, deferred)',
    holds: (/** @type {string} */ name) => name.startsWith('Output TPS per 8-card'),
  },
)
const accepted = (/** @type {string} */ what, /** @type {string} */ name) => ACCEPTED.find((a) => a.what === what && a.holds(name))

// "3 Nov 2026": a stamp's UTC day, written here with the platform's own date formatting, not basis.ts's (a stamp
// with no offset read as UTC, as Run details reads it).
const ukDay = (/** @type {string | null} */ stamp) => {
  if (!stamp) return null
  const t = Date.parse(/T[^Z+-]*$/.test(stamp) ? `${stamp}Z` : stamp)
  return Number.isNaN(t) ? null : new Date(t).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
}

/** The basis lines over the chart, as the reader sees them. @param {Page} page */
async function readHead(page) {
  return page.evaluate(() => {
    const card = /** @type {HTMLElement} */ (document.querySelector('[data-facts]')?.closest('[data-slot="card"]'))
    const line = (/** @type {number} */ n) => /** @type {HTMLElement | null} */ (card.querySelector(`[data-basis="${n}"]`))
    const two = line(2)
    return {
      title: card.querySelector('[data-slot="card-title"] h2')?.textContent ?? null,
      level: card.querySelector('[data-slot="card-title"] h2') ? 2 : null,
      two: two?.textContent ?? '',
      three: line(3)?.textContent ?? '',
      multiple: two?.querySelector('[data-basis-multiple]')?.textContent ?? null,
      links: [...(two?.querySelectorAll('a') ?? [])].map((a) => ({ text: a.textContent ?? '', href: a.getAttribute('href') ?? '' })),
    }
  })
}

/** Opens an address as a fresh visit and waits for the drawn chart (not the placeholder). @param {Page} page */
async function openChart(page, /** @type {string} */ url) {
  await page.goto('about:blank')
  await page.goto(url)
  const drawn = await page
    .waitForFunction(
      () =>
        !!document.querySelector('[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg') ||
        /is not rebuilt yet|No fixed-length/.test(document.querySelector('main')?.textContent ?? ''),
      null,
      { timeout: 15000 },
    )
    .then(() => page.locator('[data-facts]').count())
  // The kit lays the chart out again once its fonts are in: wait for that.
  if (drawn) await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
  return drawn > 0
}

/** The chart's blob and what its SVG shows of the SLO. @param {Page} page */
async function readChart(page) {
  return page.evaluate(() => {
    const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
    const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
    const all = (/** @type {string} */ sel) => [...svg.querySelectorAll(sel)]
    return {
      facts: /** @type {any} */ (JSON.parse(host.dataset.facts ?? '{}')),
      guides: all('.ui-pareto-chart-guide').length,
      arrows: all('.ui-pareto-chart-arrow').length,
      numbers: all('.ui-pareto-chart-multiplier').map((t) => t.textContent),
      aria: svg.getAttribute('aria-label') ?? '',
    }
  })
}

async function main() {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',') : ['points', 'guide', 'hover', 'swatch', 'links']
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  }

  // The dev server on 5181, or with --base the assembled site `npm run checks` serves (harness.mjs explorerApp).
  const app = await explorerApp(args)
  const dev = { ssrLoadModule: app.load, close: async () => {} }
  try {
    const base = app.base
    const { formatNumber } = await dev.ssrLoadModule('/src/domain/format.ts')
    const { valueAt } = await dev.ssrLoadModule('/src/domain/slo.ts')
    const browser = await launch()
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    /** @type {string[]} */
    const errors = []
    /** @type {string[]} */
    const warnings = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'warning' && m.text().includes('ParetoChart')) warnings.push(m.text())
    })

    // ---- points and arrow: every link ------------------------------------------------------------------------
    if (parts.includes('points')) {
      const oldBase = await serve(SITE_OLD, PORT_OLD)
      const old = await oldPage(browser)
      const links = readLinks()
      let compared = 0
      let points = 0
      let worst = 0
      let arrowsCompared = 0
      let headsCompared = 0
      let sentencesCompared = 0
      let datesCompared = 0
      /** @type {string[]} */
      const headBad = []
      /** @type {string[]} */
      const bad = []
      /** @type {string[]} */
      const ok = []
      /** @type {string[]} */
      const skipped = []
      for (const link of links) {
        if (!(await openChart(page, base + link.new))) {
          skipped.push(link.name)
          continue
        }
        const now = await readChart(page)
        const head = await readHead(page)
        const was = await readOld(old, oldBase, link.old)
        compared++
        const facts = /** @type {ChartFacts} */ (now.facts)
        const oldRuns = /** @type {{ run: string, points: [string, number, number, number][] }[]} */ (was.curves ?? [])
        // A run with no point to plot is no curve on either page (the old chart keeps only curves with points).
        const newRuns = facts.series.filter((s) => s.points.length).map((s) => s.run)
        const lines = [`== ${link.name}`]
        // Runs: the same set, or (accepted) the new pair inside the old set.
        const sameRuns = newRuns.length === oldRuns.length && newRuns.every((r) => oldRuns.some((c) => c.run === r))
        const inside = newRuns.every((r) => oldRuns.some((c) => c.run === r))
        if (!sameRuns) {
          const a = accepted('runs', link.name)
          if (a && inside) lines.push(`  accepted runs: old ${oldRuns.length}, new ${newRuns.length} (${a.reason})`)
          else bad.push(`${link.name}: runs old ${JSON.stringify(oldRuns.map((c) => c.run))}, new ${JSON.stringify(newRuns)}`)
        }
        // Points, unrounded: batch exactly, x and y within the tolerance.
        const yAccepted = accepted('y', link.name)
        for (const s of facts.series) {
          const o = oldRuns.find((c) => c.run === s.run)
          if (!o) continue
          const op = o.points.map(([, b, x, y]) => [b, x, y])
          const sameBatches = JSON.stringify(op.map((p) => p[0])) === JSON.stringify(s.points.map((p) => p[0]))
          let xs = sameBatches
          let ys = sameBatches
          if (sameBatches)
            s.points.forEach((p, i) => {
              const q = /** @type {number[]} */ (op[i])
              const dx = Math.abs(p[1] - (q[1] ?? NaN)) / Math.max(1, Math.abs(q[1] ?? 1))
              const dy = Math.abs(p[2] - (q[2] ?? NaN)) / Math.max(1, Math.abs(q[2] ?? 1))
              if (!close(p[1], /** @type {number} */ (q[1]))) xs = false
              if (!close(p[2], /** @type {number} */ (q[2]))) ys = false
              else worst = Math.max(worst, dx, dy)
              if (close(p[1], /** @type {number} */ (q[1]))) worst = Math.max(worst, dx)
            })
          points += s.points.length
          if (!sameBatches || !xs) bad.push(`${link.name}: ${s.run} batches or x differ: old ${JSON.stringify(op)}, new ${JSON.stringify(s.points)}`)
          else if (!ys) {
            if (yAccepted) lines.push(`  accepted y of ${s.name}: ${yAccepted.reason}`)
            else bad.push(`${link.name}: ${s.run} y differs: old ${JSON.stringify(op)}, new ${JSON.stringify(s.points)}`)
          }
        }
        // The arrow's number: the old page's, and task 2's multiple to one decimal, handed to the chart as the ratio;
        // none where the old page had none. On Concurrency the multiple is the header's (decision 3), not the chart's.
        const ratio = facts.callout?.ratio?.[String(facts.callout.at)]
        const task2 = ratio === undefined ? null : ratio === facts.multiple && facts.multiple !== null ? `${facts.multiple.toFixed(1)}×` : 'not task 2\'s'
        const oldText = /** @type {string | null} */ (was.multipleText)
        const newText = now.numbers.length ? now.numbers.join(' ') : null
        const arrowOk = newText === oldText && newText === task2 && (newText === null) === (now.arrows === 0 && now.numbers.length === 0)
        if (!arrowOk) {
          const a = accepted('arrow', link.name)
          if (a) lines.push(`  accepted arrow: old ${oldText}, new ${newText} (${a.reason})`)
          else bad.push(`${link.name}: arrow old ${oldText}, new ${newText} (arrows ${now.arrows}), task 2 ${task2}`)
        } else if (oldText !== null) arrowsCompared++
        // The guide: where the old page drew its SLO line (the SLO shown, on TPS / User).
        const oldGuide = was.sloShown !== null && was.x === 'tps_user'
        if (oldGuide !== now.guides > 0) {
          const a = accepted('guide', link.name)
          if (a) lines.push(`  accepted guide: old ${oldGuide}, new ${now.guides} (${a.reason})`)
          else bad.push(`${link.name}: guide old ${oldGuide}, new ${now.guides}`)
        }
        // The head (task 8): its multiple is the arrow's number and the old page's; its "not measured" sentence names
        // the side the old page named; its run links are the runs drawn; its dates are the index's.
        const headText = head.multiple
        const arrowNumber = now.numbers.length ? now.numbers.join(' ') : null
        const oldSide = was.notMeasured ? (/multiplier: RNGD was not measured/.test(was.notMeasured) ? 'rngd' : 'other') : null
        const named = /No multiple: (.*?) was not measured at ([\d.]+) tok\/s per user\./.exec(head.two)
        const linkIds = head.links.map((a) => new URLSearchParams(a.href.split('?')[1] ?? '').get('id'))
        const newSide = named ? (linkIds[0] && head.links[0]?.text.startsWith(named[1] ?? '\u0000') ? 'rngd' : 'other') : null
        const headVsArrow = arrowNumber === null || headText === arrowNumber
        const headVsOld = headText === oldText && newSide === oldSide && (!named || Number(named[2]) === was.slo || Number(named[2]) === Number(was.sloShown))
        if (!headVsArrow) headBad.push(`${link.name}: header ${headText}, arrow ${arrowNumber}`)
        else if (!headVsOld) {
          const a = accepted('head', link.name)
          if (a) lines.push(`  accepted head: old ${oldText ?? oldSide ?? 'none'}, new ${headText ?? newSide ?? 'none'} (${a.reason})`)
          else headBad.push(`${link.name}: header ${headText ?? (newSide ? `not measured: ${newSide}` : 'none')}, old ${oldText ?? (oldSide ? `not measured: ${oldSide}` : 'none')}`)
        } else if (headText !== null) headsCompared++
        else if (newSide !== null) sentencesCompared++
        if (JSON.stringify(linkIds) !== JSON.stringify(newRuns.length ? facts.series.map((x) => x.run) : linkIds))
          headBad.push(`${link.name}: header links ${JSON.stringify(linkIds)}, series ${JSON.stringify(facts.series.map((x) => x.run))}`)
        // Dates: each linked run's UTC day from the index is in the dates part, and "data as of" is the index's day.
        const datesPart = head.three.split(' · ')[0] ?? ''
        for (const id of linkIds) {
          const r = INDEX.runs.find((x) => x.id === id)
          const day = ukDay(r?.date ?? null)
          const [d, mon, year] = (day ?? '').split(' ')
          if (!day ? !datesPart.includes('no date recorded') && !datesPart.startsWith('No date') : !datesPart.includes(`${d} ${mon}`) || !datesPart.includes(String(year)))
            headBad.push(`${link.name}: dates "${datesPart}" lack ${id}'s ${day}`)
          else datesCompared++
        }
        if (!head.three.includes(`data as of ${ukDay(INDEX.generated)}`)) headBad.push(`${link.name}: "${head.three}" lacks data as of ${ukDay(INDEX.generated)}`)
        lines.push(`  head: ${head.title} | ${head.two} | ${head.three}`)
        lines.push(`  ${newRuns.length} runs, ${facts.series.reduce((n, s) => n + s.points.length, 0)} points; arrow ${newText ?? "none"}${newText ? (now.arrows ? " drawn" : " (number only: curves too close)") : ""} (old ${oldText ?? "none"}); guides ${now.guides} (old ${oldGuide ? 1 : 0})`)
        ok.push(...lines)
      }
      console.log(ok.join('\n'))
      if (skipped.length) console.log(`\nno chart on the new page (a view or task not rebuilt): ${skipped.join(' · ')}`)
      verdict(
        'every (run, batch, x, y) plotted equals the old page\'s, before formatting',
        bad.filter((b) => !b.includes('arrow') && !b.includes('guide')).length === 0 && points > 400,
        `${compared} links with a chart, ${points} points; tolerance ${TOLERANCE} relative; largest difference seen ${worst}; ${bad.filter((b) => !b.includes('arrow') && !b.includes('guide')).join(' / ') || 'no unexpected difference'}`,
      )
      verdict(
        'the arrow\'s number equals the old page\'s and task 2\'s multiple on every link that has one; no arrow where the old page had none; the guide where the old page drew it',
        bad.filter((b) => b.includes('arrow') || b.includes('guide')).length === 0 && arrowsCompared > 15,
        `${arrowsCompared} arrows equal; ${bad.filter((b) => b.includes('arrow') || b.includes('guide')).join(' / ') || 'no unexpected difference'}`,
      )
      verdict(
        'the header\'s multiple equals the arrow\'s and the old page\'s on every link, or names the side the old page said was not measured; its run links are the runs drawn; its dates and "data as of" are the index\'s',
        headBad.length === 0 && headsCompared > 15 && sentencesCompared >= 4 && datesCompared > 60,
        `${headsCompared} multiples equal, ${sentencesCompared} "not measured" sentences equal, ${datesCompared} run dates equal; ${headBad.join(' / ') || 'no unexpected difference'}`,
      )
      await old.close()
    }

    // ---- guide, arrow and number, one by one (Codex 18) --------------------------------------------------------
    if (parts.includes('guide')) {
      /** @type {[string, string, { guides: number, arrows: number, numbers: string[] | 'task2' }][]} */
      const cases = [
        ['a latency metric: no guide, no arrow, no number', '#explorer?y=ttft50', { guides: 0, arrows: 0, numbers: [] }],
        ['Total TPS: no guide (the old page gave no multiple for it)', '#explorer?y=total', { guides: 0, arrows: 0, numbers: [] }],
        ['a side not measured at the SLO (RNGD has no power column, Output TPS / W): the guide alone', '#explorer?model=explorer-closest&y=tpw', { guides: 1, arrows: 0, numbers: [] }],
        ['an SLO no curve reaches (500): nothing', '#explorer?slo=500', { guides: 0, arrows: 0, numbers: [] }],
        ['two nearly equal curves (SLO 76): the guide and the number, no arrow', '#explorer?slo=76', { guides: 1, arrows: 0, numbers: 'task2' }],
        ['X as Concurrency: no guide, no arrow, no number', '#explorer?x=conc', { guides: 0, arrows: 0, numbers: [] }],
        ['the default pair at SLO 20: the guide, the arrow and the portal\'s figure', '#explorer', { guides: 1, arrows: 1, numbers: 'task2' }],
        // The curves are 7.2 px apart at 81.4 (the kit's layout, .local/s2-task-7/arrow-gap.mjs): under its 16 px the
        // kit keeps the number and leaves the arrow out.
        ['an SLO that is not a whole number (81.4): the portal\'s figure; the curves too close for an arrow (plan question 12)', '#explorer?counts=hand&rn=8&gn=2&slo=81.4', { guides: 1, arrows: 0, numbers: 'task2' }],
      ]
      for (const [name, hash, want] of cases) {
        await openChart(page, base + hash)
        const now = await readChart(page)
        const numbers = want.numbers === 'task2' ? [now.facts.multiple === null ? 'none' : `${now.facts.multiple.toFixed(1)}×`] : want.numbers
        const ok = now.guides === want.guides && now.arrows === want.arrows && JSON.stringify(now.numbers) === JSON.stringify(numbers)
        verdict(name, ok, { hash, guides: now.guides, arrows: now.arrows, numbers: now.numbers, multiple: now.facts.multiple, callout: now.facts.callout })
        if (shots && hash === '#explorer?slo=500') await page.screenshot({ path: join(shots, 'slo-unreached-1440.png'), fullPage: true })
        if (shots && hash === '#explorer?slo=76') await page.screenshot({ path: join(shots, 'nearly-equal-1440.png'), fullPage: true })
      }
    }

    // ---- hover read-out between two points (Codex 19, answer 4) ------------------------------------------------
    if (parts.includes('hover'))
      for (const [name, hash, multiples] of /** @type {[string, string, boolean][]} */ ([
        ['TPS / User: the values between two batches, and the multiple', '#explorer', true],
        ['Concurrency: the values between two batches, no multiple', '#explorer?x=conc', false],
        ['a latency metric: no multiple', '#explorer?y=ttft50', false],
      ])) {
        await openChart(page, base + hash)
        const facts = /** @type {ChartFacts} */ ((await readChart(page)).facts)
        const rngd = /** @type {FactSeries} */ (facts.series[0])
        // Midway between the RNGD curve's b16 and b32 in x.
        const at = (/** @type {number} */ b) => /** @type {[number, number, number]} */ (rngd.points.find((p) => p[0] === b))
        const target = (at(16)[1] + at(32)[1]) / 2
        // Pixel of an x value, from two x ticks (the kit places both with the same scale).
        const geo = await page.evaluate(() => {
          const svg = /** @type {SVGSVGElement} */ (document.querySelector('[data-facts] svg'))
          const ticks = [...svg.querySelectorAll('.ui-pareto-chart-tick')].filter((t) => t.getAttribute('y') === svg.querySelector('.ui-pareto-chart-tick')?.getAttribute('y'))
          const r = svg.getBoundingClientRect()
          return { left: r.left, top: r.top, height: r.height, ticks: ticks.map((t) => [Number((t.textContent ?? '').replace(/,/g, '')), Number(t.getAttribute('x'))]) }
        })
        const [[v0, x0], [v1, x1]] = /** @type {[number, number][]} */ (geo.ticks.slice(0, 2))
        const perUnit = (x1 - x0) / (v1 - v0)
        const px = Math.round(x0 + (target - v0) * perUnit)
        await page.mouse.move(geo.left + px, geo.top + geo.height / 2)
        await page.waitForSelector('[data-facts] .ui-pareto-chart-card', { state: 'visible', timeout: 3000 })
        const card = await page.evaluate(() => {
          const c = /** @type {HTMLElement} */ (document.querySelector('[data-facts] .ui-pareto-chart-card'))
          const rows = [...c.querySelectorAll('.ui-chart-card-rows > .ui-chart-card-row, .ui-pareto-chart-card-rows > .ui-pareto-chart-card-row')]
          return {
            title: c.querySelector('.ui-pareto-chart-card-title')?.textContent,
            rows: rows.map((r) => ({
              name: r.querySelector('[class*="card-row-name"]')?.textContent,
              note: r.querySelector('[class*="card-note"]')?.textContent,
              value: r.querySelector('[class*="card-value"]')?.textContent,
            })),
            ratio: c.querySelector('.ui-pareto-chart-card-ratio')?.textContent ?? null,
          }
        })
        // What the read-out must say at the pointer's x: each curve's straight-line value (the old rule, valueAt).
        const xRead = (px - x0) / perUnit + v0
        const want = facts.series.map((s) => formatNumber(valueAt(s.points.map(([conc, x, y]) => ({ conc, x, y })), xRead)))
        const values = card.rows.map((r) => r.value)
        const between = card.rows[0]?.note === 'b16–b32'
        const ok = JSON.stringify(values) === JSON.stringify(want) && between && (card.ratio !== null) === multiples
        verdict(`hover, ${name}`, ok, { hash, x: Number(xRead.toFixed(3)), title: card.title, rows: card.rows, expected: want, ratio: card.ratio })
        if (shots) await page.screenshot({ path: join(shots, `hover-${hash === '#explorer' ? 'tps-user' : hash.includes('conc') ? 'conc' : 'latency'}-1440.png`) })
      }

    // ---- swatch against line (D24), matched by run ID (Codex 16) -------------------------------------------------
    // The kit paints no path for a series with no point and puts brand series first, then paints its list in reverse
    // (brand on top): the IDs in paint order come from the blob, and the number of paths must equal theirs before any
    // stroke is read. A series with no drawable curve has no stroke, and its colour is still the one the blob gives it.
    if (parts.includes('swatch'))
      for (const hash of ['#explorer', '#explorer?model=explorer-best-layout&counts=best', '#explorer?model=no-client-command', '#explorer?model=explorer-closest&y=tpw', '#explorer?model=s3-releases&view=releases']) {
        await openChart(page, base + hash)
        const seen = await page.evaluate(() => {
          const host = /** @type {HTMLElement} */ (document.querySelector('[data-facts]'))
          /** @type {{ series: { run: string, name: string, color: string, brand: boolean, points: unknown[] }[] }} */
          const facts = JSON.parse(host.dataset.facts ?? '{}')
          const svg = /** @type {SVGSVGElement} */ (host.querySelector('svg'))
          // Resolve each swatch colour where the chart sits, as a swatch would be.
          const probe = document.createElement('span')
          host.append(probe)
          const resolved = facts.series.map((s) => {
            probe.style.color = s.color
            return getComputedStyle(probe).color
          })
          probe.remove()
          const drawable = facts.series.filter((s) => s.points.length > 0)
          const painted = [...drawable.filter((s) => s.brand), ...drawable.filter((s) => !s.brand)].reverse().map((s) => s.run)
          const paths = [...svg.querySelectorAll('.ui-pareto-chart-curve')].map((p) => getComputedStyle(p).stroke)
          const strokeOf = paths.length === painted.length ? Object.fromEntries(painted.map((id, k) => [id, paths[k]])) : {}
          const names = Object.fromEntries(
            [...svg.querySelectorAll('.ui-pareto-chart-name, [class*="legend-name"]')].map((t) => [t.textContent, getComputedStyle(t).fill]),
          )
          const series = facts.series.map((s, i) => ({
            run: s.run.slice(0, 40),
            name: s.name,
            drawn: s.points.length > 0,
            swatch: resolved[i],
            stroke: strokeOf[s.run] ?? null,
            nameColour: names[s.name] ?? null,
          }))
          return { paths: paths.length, drawable: drawable.length, series }
        })
        const ok =
          seen.series.length > 0 &&
          seen.paths === seen.drawable &&
          seen.series.every((s) =>
            s.drawn ? s.swatch === s.stroke && s.swatch === s.nameColour : s.stroke === null && (s.nameColour === null || s.nameColour === s.swatch),
          )
        verdict(`swatch equals line, by run ID, ${hash}`, ok, seen)
      }

    // ---- run names in the head open the drawer, its link Run details, and that page's back link returns (task 8;
    // slice 3 task 9: a run name opens the drawer, Codex 1) ------------------------------------------------------------
    if (parts.includes('links'))
      for (const hash of ['#explorer', '#explorer?scen=2048%2F128', '#explorer?model=explorer-best-layout&counts=best']) {
        await openChart(page, base + hash)
        const want = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
        const head = await readHead(page)
        /** @type {unknown[]} */
        const seen = []
        let ok = head.links.length === 2
        for (const [i, a] of head.links.entries()) {
          if (i > 0) await openChart(page, base + hash)
          // A browser keeps at most 50 entries, and this page has made many by now: a new entry is counted on a tab
          // of its own, opened at this address.
          const tab = await browser.newPage({ viewport: { width: 1440, height: 900 } })
          await openChart(tab, base + hash)
          const entries = await tab.evaluate(() => history.length)
          await tab.locator('[data-basis="2"] a').nth(i).click()
          await tab.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
          const added = (await tab.evaluate(() => history.length)) - entries
          await tab.close()
          await page.locator('[data-basis="2"] a').nth(i).click()
          await page.waitForSelector('dialog.run-drawer[open]', { timeout: 10000 })
          const drawer = await page.evaluate(() => ({ facts: JSON.parse(document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer') ?? 'null') }))
          const id = new URLSearchParams(a.href.split('?')[1] ?? '').get('drawer')
          const drawerOk = drawer.facts?.run === id && drawer.facts?.shape === want.shape && added === 1
          await page.locator('dialog.run-drawer').getByRole('link', { name: 'Open full run page' }).click()
          await page.waitForFunction(() => /RUN DETAILS/i.test(document.querySelector('h1')?.textContent ?? '') && !!document.querySelector('a[href^="#explorer"]'), null, { timeout: 10000 })
          const at = new URLSearchParams(page.url().split('#run?')[1] ?? '')
          const shapeShown = await page.evaluate(() => document.querySelector('[data-slot="select-trigger"]')?.textContent ?? null)
          const back = page.locator('a[href^="#explorer"]').first()
          const backText = await back.textContent()
          await back.click()
          await page.waitForSelector('[data-resolved]', { timeout: 10000 })
          const after = JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
          const runOk = at.get('id') === id && at.get('scen') === want.shape && (shapeShown ?? '').includes(want.shape)
          const backOk = after.model === want.model && after.task === want.task && after.shape === want.shape
          ok &&= drawerOk && runOk && backOk
          seen.push({ run: a.text, drawer: { run: drawer.facts?.run?.slice(0, 40), shape: drawer.facts?.shape, added }, opened: { id: at.get('id')?.slice(0, 40), scen: at.get('scen'), shapeShown }, back: backText, returned: { model: after.model, task: after.task, shape: after.shape } })
        }
        verdict(`run links in the head open the drawer on that run and shape; its link opens Run details on the shape shown, and back returns, ${hash}`, ok, seen)
      }

    const basisShots = args.indexOf('--basis-shots') >= 0 ? resolve(args[args.indexOf('--basis-shots') + 1] ?? '') : undefined
    if (basisShots) {
      mkdirSync(basisShots, { recursive: true })
      for (const [file, hash] of [
        ['default-pair-1440.png', '#explorer'],
        ['not-measured-1440.png', '#explorer?model=explorer-slo-edges'],
        ['counts-differ-output-tps-1440.png', '#explorer?y=out'],
        ['no-rtx-run-1440.png', '#explorer?model=no-client-command'],
        ['layout-winner-1440.png', '#explorer?model=explorer-best-layout&counts=best'],
      ]) {
        await openChart(page, base + hash)
        const card = page.locator('[data-facts]').locator('xpath=ancestor::*[@data-slot="card"][1]')
        await card.screenshot({ path: join(basisShots, file) })
        console.log(`picture ${file}: ${JSON.stringify(await readHead(page))}`)
      }
    }

    verdict('no page error; ParetoChart warnings listed', errors.length === 0, { errors, warnings: [...new Set(warnings)] })

    if (shots) {
      for (const [file, hash] of [
        ['default-pair-1440.png', '#explorer'],
        ['x-concurrency-1440.png', '#explorer?x=conc'],
        ['latency-ttft50-1440.png', '#explorer?y=ttft50'],
        ['out-of-order-slo-81-4-1440.png', '#explorer?counts=hand&rn=8&gn=2&slo=81.4'],
      ]) {
        await openChart(page, base + hash)
        await page.screenshot({ path: join(shots, file), fullPage: true })
      }
      const narrow = await browser.newPage({ viewport: { width: 375, height: 900 } })
      await openChart(narrow, base + '#explorer')
      await narrow.screenshot({ path: join(shots, 'default-pair-375.png'), fullPage: true })
      await narrow.close()
      const old = await oldPage(browser)
      const oldBase = parts.includes('points') ? `http://127.0.0.1:${PORT_OLD}/` : await serve(SITE_OLD, PORT_OLD)
      const pair = readLinks().find((l) => l.name.startsWith('the default pair'))
      if (pair) {
        await readOld(old, oldBase, pair.old)
        await old.screenshot({ path: join(shots, 'old-default-pair-1440.png'), fullPage: true })
      }
      await old.close()
    }
  } finally {
    await dev.close()
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
}

await run(main)
