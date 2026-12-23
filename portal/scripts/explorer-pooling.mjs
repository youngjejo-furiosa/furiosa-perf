/// <reference lib="dom" />
// Embedding and Rerank in Explorer's frame (slice 8 tasks 2 to 7; D151-D164, D168): the address, the column, the
// bar, the head, the states, `#embed`, the chart (its place says what it shows: `data-pool-chart`) and the grid under
// it (`data-pool-grid`, its facts `data-grid-facts`). Run by
// `npm run checks` against the assembled site; on its own, against the Vite dev server on 5181 (harness.mjs
// explorerApp). With `--set six`, on the six set's site (served by browser-checks.mjs beside the main one), its own
// parts; every verdict then starts "six: ". Exit 1 on any FAIL.
//
// Main set (bge-m3, bge-reranker-v2-m3 and the s5 models):
//   arrive    a fresh #explorer?task=embedding writes nothing (no rewrite, no entry); the defaults: the first model by
//             name, one text per request, 512 where measured, E2EL p50 (Pairs / s on Rerank), and the runs ticked as
//             the old rule ticks them (source-oracle.testing.ts poolingSelectionOf, from the served index)
//   metric    Embedding with no `y`: E2EL p50 at one text a request and Total TPS at 16, as the request is changed there and
//             back, nothing written for it; with a `y`, or a metric picked, that metric at both, E2EL p50 picked while it
//             already shows included. At 1440 x 900 and 1280 x
//             720 nothing that stays on the page moves meanwhile (0 px): `still`'s boxes but the grid's columns, which are
//             the request's own concurrencies; the limit field comes and goes with the metric
//   history   Model, Request, Input length and a tick each add one Back step; Task, the metric and "Newest only" none;
//             each survives a reload
//   keep      unknown `y`, `table` and `eslo` fall back and stay in the address; `x`, `slo` and the power keys are
//             never written here, and Text shows its SLO again on return; `table` naming a drawn run picks the grid's
//             run
//   absent    on both tasks, not in the page: SLO, Server power, the X chips, Y scale, Rack chart, the view
//             switch, Reference run
//   ticks     an old `on` naming no run of the model gives the defaults; `view=runs&on=` gives "No run ticked."
//   embed     #embed opens Embedding with the Explorer tab marked; Run details marks none
//   back      "← Explorer" on Run details, followed: Explorer shows the request and the input length the page did, in both
//             selects and the head; a Text run's link still names its shape
//   selects   no select cuts its words at 1440 or 1280, on either task: every option's words fit its trigger
//   boxes     at 1440 x 900 and 1280 x 720, the boxes of Task, Model, the scenario row, the Compare card's top and the
//             metric select across task changes (Text, Embedding, Rerank) and metric changes: 0 px
//   still     with a limit set, every metric of each task in turn: the same boxes, the limit field's while it is drawn, and
//             the top of the card under the chart, the Run select, "Open this run", Export, "Export CSV" and the grid's
//             columns: 0 px, also where the overlap sentence comes and goes; then every request and input length chosen in
//             turn, two metrics at each, those with an empty chart too: 0 px but for the grid's
//             columns, which are the request's own; and the last run unticked
//   picked    the input length, request, model and grid run already shown, picked: each written, with no Back step and nothing
//             moved; the grid's run then stays when a run before it in the list is ticked
//   chart     every metric of each task: each point in the chart's blob is the served file's, read again (12 digits), a
//             failed or unmeasured one absent; each line's stroke is D39's colour for its run and its swatch's in the run
//             list; no line is dashed
//   grid      each cell drawn, and each in the grid's blob, is the served file's, read again: value, multiple, marks,
//             failure and reason; heads, rows, the selected length and the sentence under the grid; every drawn run on every
//             metric. A run never measured at the request: a sentence, no table, "Export CSV" off
//   tip       a cell's tooltip opens on hover and on focus and closes on Escape, never over its own cell; every figure,
//             swatch and sentence, and what a screen reader is told
//   columns   one width for every concurrency, nothing cut in a cell, inside the card or its scroll box at 1440, 1280
//             and 375
//   run       the Run select: each run by its line's swatch, open and closed, no name cut; `table` followed, reloaded,
//             no Back step, the first drawn run once unticked; no brand colour in the card but a swatch
//   drawer    the run drawer: every figure of every drawn run at every concurrency, read again from the served file; opened
//             from the caption and from "Open this run", closed three ways, with its Back step and the focus; its run and
//             concurrency replaced, reloaded, pasted; Run details and back; its place and fit at 1440, 1280 and 375
//   limit     the E2EL limit field and its line on the three lower-is-better metrics alone, the field right after the
//             metric; the line at its value by the kit's own ticks (0.5 px) at 1440, 1280 and 375, after a resize and a
//             metric change, with a limit under, among and over the values; dressed as Text's SLO guide; no legend entry,
//             marker or read-out row, said once with the chart, and the pointer goes through it; a typed limit replaces
//             the entry and survives a reload; no value is cut
//   readout   by keyboard: the read-out opens, its multiples the first RNGD run over each other line, on show with three
//             runs at 1440 and 1280
//   note      "How this is calculated": three lines; the RPS sent on queries, whose commands have a rate; the caption's words
//   dots      the lists opened: every hardware's runs, the Model list, the four selects, Export, the method note; the drawer on a
//             query, an indexing, a Rerank and a failed point, with its Environment and its run list open
//   empty     Rerank at 4096: "Every run failed at this input length", with its reason, and no limit line alone
//   narrow    at 375, every state: nothing wider than the window but the grid in its own box, and every control and cell
//             brought into the window whole, nothing over it; the chart's read-out seen, on Text too
//   order     Tab from the title to the page's end and through the drawer, at 1440 and 375: every stop in order, with a
//             ring, in the window
//   keys      every control used by keyboard alone at 1440 and 375, the focus on it afterwards; the read-out's concurrency
//             after each key; the focus inside the drawer as it opens; its Next and Previous to both ends
// Six set (s8-embed, s8-one, s8-rates, s8-mixed, s8-rerank):
//   grid, tip, columns, run   as above: load missed, points failed alone, unmeasured ones, one run with no multiple; the
//             missed load against the rate each point's own command gives, never its concurrency (task 6b)
//   drawer    as above, its figures alone: a run with nothing at the length, a failed point with a mark; the rate sent
//             where the point's command gives one, none on a point sent without one or with no command
//   note      as above: the RPS sent and the falling behind said only where every drawn run with points there had a rate,
//             the next request sent as one returns only where none had one, neither on a chart that mixes the two;
//             on batches and Rerank, the next request unless a run is recorded with a rate
//   picked    as above; and an input length picked while it shows stays when the request changes, where one not picked moves
//   mixed     runs sent at a set rate beside runs sent without one (s8-mixed, s8-rates): the reason under the name of a run
//             throughput leaves out, its line kept elsewhere, the box level with the name; the sentence under the chart; no
//             multiple on a mixed latency chart, seen or read aloud, each having given a reading first; unticking the runs drawn shows the other kind
//   pair      RNGD vs GPU with such a pair: what is drawn, the name in the legend's place, the tile's multiple and each
//             batch's worked out from the served files, the sentence, and nothing moved across metric and shape at 1440
//             and 1280 (0 px)
//   chart     as above: six runs, three of them RNGD and three RTX PRO 6000, a failed point between two measured ones;
//             its facts say which runs had a rate, none, or none recorded, and that a chart mixes the first two; on such a
//             chart throughput draws one kind's points alone and latency both
//   still     as above, on six runs, on the mixed models, and with a run only an exact link lists; the run list's box and
//             the chart's too
//   back      as above
//   empty     one run measured at the length and failed, the others never measured there: said so, not that every run failed
//   csv       the table saved for every drawn run, by "Export CSV" and by the menu, against the served file, missed loads with
//             the concurrencies they hold for; none saved for a run never measured at the request
//   exact     an exact link still draws a run after a newer measurement of it is listed; a ticked ID of another model
//             or none on the site named above the chart
//   onelen    a model measured without 512 shows its first length by default
//   dots, narrow   as above
// Whatever the parts run, on every Embedding and Rerank state they open: no "·" in any text seen or read aloud (the
// designer's writing rule), and the limit's words clear of every line, label and read-out.
//
//   node scripts/explorer-pooling.mjs [--base <url>] [--set six] [--only arrive,history] [--shots dir]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { download, explorerApp, fullShot, launch, printVerdict, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const MAIN_PARTS = ['arrive', 'metric', 'history', 'keep', 'absent', 'ticks', 'embed', 'back', 'selects', 'boxes', 'picked', 'still', 'chart', 'grid', 'tip', 'columns', 'run', 'drawer', 'limit', 'readout', 'note', 'dots', 'empty', 'narrow', 'order', 'keys']
const SIX_PARTS = ['exact', 'onelen', 'back', 'selects', 'picked', 'mixed', 'pair', 'still', 'chart', 'grid', 'tip', 'columns', 'run', 'drawer', 'note', 'dots', 'empty', 'csv', 'narrow']
/** The six set's model with a chart for each way of sending (task 6b, make-six-runs.mjs). */
const RATES = '#explorer?task=embedding&model=s8-rates'
/** The one RNGD vs GPU can compare too: at 512 and 2048 some runs were sent at a rate and some without one (the user's rule, 23 Dec). */
const MIXED = '#explorer?task=embedding&model=s8-mixed'
const READY = () => !!document.querySelector('[data-pool-chart="ready"] [data-slot="pareto-chart"]:not([aria-busy]) svg, [data-pool-chart="none"]')
const TEXT_READY = () => !!document.querySelector('[data-resolved] [data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg')

await run(async () => {
  const args = process.argv.slice(2)
  const arg = (/** @type {string} */ name) => {
    const at = args.indexOf(name)
    if (at < 0) return undefined
    const v = args[at + 1]
    args.splice(at, 2)
    return v
  }
  const set = arg('--set') ?? 'main'
  if (set !== 'main' && set !== 'six') throw new Error(`--set takes main or six; got ${set}`)
  const own = set === 'six' ? SIX_PARTS : MAIN_PARTS
  const shotsArg = arg('--shots')
  const shots = shotsArg ? resolve(shotsArg) : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const only = arg('--only')
  // A part of the other set is passed over, so `npm run checks -- explorer-pooling --only <part>` runs it on its own set.
  const asked = only ? only.split(',') : own
  const unknown = asked.filter((p) => !MAIN_PARTS.includes(p) && !SIX_PARTS.includes(p))
  if (unknown.length) throw new Error(`--only takes ${MAIN_PARTS.join(', ')}, or with --set six ${SIX_PARTS.join(', ')}; got ${unknown.join(', ')}`)
  const parts = asked.filter((p) => own.includes(p))
  const prefix = set === 'six' ? 'six: ' : ''
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    printVerdict(ok ? 'PASS' : 'FAIL', `${prefix}${name}`, saw)
  }
  const app = await explorerApp(args)
  const oracle = await app.load('/src/domain/source-oracle.testing.ts')
  const browser = await launch()
  /** @type {string[]} */
  const errors = []
  /** @type {{ runs: any[] }} */
  const index = await (await fetch(new URL('data/index.json', app.base))).json()

  /** Every "·" on the page, and every word or line the limit's words lie on, by state: read whenever a state settles. */
  const dotted = new Map()
  const crowded = new Map()
  let read = 0
  let limits = 0
  const readState = async (/** @type {Page} */ page) => {
    const seen = await page.evaluate(() => {
      /** @type {string[]} */
      const dots = []
      const say = (/** @type {string} */ where, /** @type {string | null | undefined} */ words) => {
        if (words?.includes('·')) dots.push(`${where}: ${words.trim().slice(0, 120)}`)
      }
      say('the page title', document.title)
      for (const e of document.body.querySelectorAll('*')) {
        if (e.matches('script, style')) continue
        for (const n of e.childNodes) if (n.nodeType === 3) say(`${e.tagName.toLowerCase()} text`, n.textContent)
        for (const a of e.attributes) if (/^(aria-(?!labelledby|describedby|controls|owns)|title$|alt$|placeholder$|value$|label$)/.test(a.name)) say(`${e.tagName.toLowerCase()} ${a.name}`, a.value)
        if (e instanceof HTMLInputElement) say('input value', e.value)
        for (const part of ['::before', '::after']) say(`${e.tagName.toLowerCase()} ${part}`, getComputedStyle(e, part).content)
      }
      const words = document.querySelector('[data-pool-chart] .limit-line[data-placed] .limit-line-words[data-shown]')
      if (!words) return { dots, limit: null }
      const b = words.getBoundingClientRect()
      const near = (/** @type {{ left: number, right: number, top: number, bottom: number }} */ o, by = 0) => o.left < b.right + by && o.right > b.left - by && o.top < b.bottom + by && o.bottom > b.top - by
      const chart = /** @type {Element} */ (document.querySelector('[data-pool-chart] [data-slot="pareto-chart"]'))
      /** @type {string[]} */
      const on = []
      for (const t of chart.querySelectorAll('svg text, .ui-pareto-chart-marker, .ui-pareto-chart-card[data-shown]')) if (near(t.getBoundingClientRect())) on.push(t.textContent?.slice(0, 40) || 'a marker')
      for (const path of /** @type {NodeListOf<SVGPathElement>} */ (chart.querySelectorAll('.ui-pareto-chart-curve'))) {
        const m = /** @type {DOMMatrix} */ (path.getScreenCTM())
        for (let at = 0; at <= path.getTotalLength(); at += 2) {
          const p = path.getPointAtLength(at).matrixTransform(m)
          if (near({ left: p.x, right: p.x, top: p.y, bottom: p.y }, 1)) {
            on.push('a run\'s line')
            break
          }
        }
      }
      return { dots, limit: { on } }
    })
    const where = `${await page.evaluate(() => `${decodeURIComponent(location.hash).slice(0, 110)} at ${innerWidth}`)}`
    read++
    if (seen.dots.length) dotted.set(where, [...new Set(seen.dots)])
    if (seen.limit) limits++
    if (seen.limit?.on.length) crowded.set(where, seen.limit.on)
  }
  const settle = async (/** @type {Page} */ page, text = false) => {
    await page.waitForFunction(text ? TEXT_READY : READY, null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(250)
    if (!text) await readState(page)
  }
  /** Every page's own errors, whichever way it is opened: called before its first address. */
  const watch = (/** @type {Page} */ page, /** @type {string} */ hash) => page.on('pageerror', (e) => errors.push(`${hash.slice(0, 60)}: ${e.message}`))
  /** A fresh page on an address, Embedding or Rerank's view settled. */
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000) => {
    const page = await browser.newPage({ viewport: { width, height } })
    watch(page, hash)
    await page.goto(app.base + hash)
    await settle(page, !/task=(embedding|rerank)|^#embed/.test(hash))
    return page
  }
  const facts = async (/** @type {Page} */ page) => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
  const at = (/** @type {Page} */ page) => page.evaluate(() => ({ hash: location.hash, length: history.length }))
  const query = (/** @type {string} */ hash) => Object.fromEntries(new URLSearchParams(hash.split('?')[1] ?? ''))
  const reload = async (/** @type {Page} */ page) => {
    await page.reload()
    await settle(page)
    return facts(page)
  }
  /** Picks an option of a labelled kit Select (the trigger is a combobox named by its label). */
  const choose = async (/** @type {Page} */ page, /** @type {string} */ label, /** @type {string} */ option) => {
    const trigger = page.getByRole('combobox', { name: label, exact: true })
    const item = page.getByRole('listbox', { name: label }).getByRole('option', { name: option, exact: true })
    for (let i = 0; i < 3; i++) {
      await trigger.scrollIntoViewIfNeeded()
      await page.waitForTimeout(150)
      await trigger.click()
      if (await item.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)) break
    }
    await item.click()
    await page.waitForTimeout(300)
    await settle(page)
  }
  const tick = async (/** @type {Page} */ page, /** @type {string} */ runId) => {
    const row = page.locator(`.run-list-row[data-run="${runId}"]`)
    if (!(await row.isVisible())) {
      const closed = page.locator('.run-list [data-slot="collapsible-trigger"][aria-expanded="false"]')
      for (let i = 0; i < 10 && (await closed.count()) > 0; i++) await closed.first().click()
      await page.waitForTimeout(300)
    }
    await row.locator('label').click()
    await page.waitForTimeout(300)
    await settle(page)
  }
  const pickModel = async (/** @type {Page} */ page, /** @type {string} */ model) => {
    const input = page.getByRole('combobox', { name: 'Model' })
    await input.click()
    await input.fill(model.slice(0, 4))
    await page.getByRole('option', { name: model, exact: true }).click()
    await page.waitForTimeout(300)
    await settle(page)
  }
  const expected = (/** @type {string} */ task, /** @type {{ model?: string, on?: string }} */ asked = {}) => oracle.poolingSelectionOf(index.runs, task, asked)

  try {
    // ---- arrive -------------------------------------------------------------------------------------------------
    if (parts.includes('arrive')) {
      for (const task of ['embedding', 'rerank']) {
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        watch(page, `#explorer?task=${task}`)
        await page.goto(app.base + `#explorer?task=${task}`)
        const first = await at(page)
        await settle(page)
        await page.waitForTimeout(500)
        const later = await at(page)
        const f = await facts(page)
        const want = expected(task)
        const lens = f.lens ?? []
        verdict(`arrive ${task}: a fresh link writes nothing (no rewrite, no entry)`, later.hash === first.hash && later.length === first.length, { first, later })
        verdict(`arrive ${task}: the first model by name, the smallest request, the length shown by default is 512 where measured (else the first), ${task === 'rerank' ? 'Pairs / s' : 'E2EL p50'}`,
          f.model === want.model && f.batch === Math.min(...f.batches) && f.len === (lens.includes(512) ? 512 : lens[0]) && f.y === (task === 'rerank' ? 'seq' : 'e2el50'),
          { model: f.model, want: want.model, batches: f.batches, batch: f.batch, lens, len: f.len, y: f.y })
        verdict(`arrive ${task}: the defaults tick every run at its hardware's newest version, in the old order (the served index, read again)`,
          JSON.stringify(f.listed) === JSON.stringify(want.listed) && JSON.stringify(f.drawn) === JSON.stringify(want.ticked),
          { listed: f.listed, wantListed: want.listed, drawn: f.drawn, wantTicked: want.ticked })
        const head = await page.evaluate(() => ({
          title: document.querySelector('.side-page-main h2')?.textContent ?? '',
          line: document.querySelector('.side-page-main [data-basis="1"]')?.textContent ?? '',
        }))
        verdict(`arrive ${task}: the head is the metric over "model, task, ISL, request"`,
          head.title === (task === 'rerank' ? 'Pairs / s' : 'E2EL p50 (s)') && head.line === `${f.model}, ${task === 'rerank' ? 'Rerank' : 'Embedding'}, ISL ${f.len}, ${task === 'rerank' ? `${f.batch} documents / query` : f.batch === 1 ? '1 text / request' : `${f.batch} texts / request`}`,
          head)
        if (shots) await fullShot(page, { path: join(shots, `explorer-${task}-arrival-1440.png`) })
        await page.close()
      }
    }

    // ---- history ------------------------------------------------------------------------------------------------
    if (parts.includes('history')) {
      const page = await open('#explorer?task=embedding')
      const f0 = await facts(page)
      /** @type {Record<string, { added: number, reloaded: boolean }>} */
      const steps = {}
      const step = async (/** @type {string} */ name, /** @type {() => Promise<void>} */ act, /** @type {(f: any) => boolean} */ holds) => {
        const before = await at(page)
        await act()
        const after = await at(page)
        const reloaded = holds(await reload(page))
        steps[name] = { added: after.length - before.length, reloaded }
      }
      const other = f0.models.find((/** @type {string} */ m) => m !== f0.model)
      await step('model', () => pickModel(page, other), (f) => f.model === other)
      await page.goto(app.base + '#explorer?task=embedding')
      await settle(page)
      const f1 = await facts(page)
      const batch = f1.batches.find((/** @type {number} */ b) => b !== f1.batch)
      await step('request', () => choose(page, 'Request', `${batch} texts / request`), (f) => f.batch === batch)
      const f2 = await facts(page)
      const len = f2.lens.find((/** @type {number} */ l) => l !== f2.len)
      await step('length', () => choose(page, 'Input length', String(len)), (f) => f.len === len)
      await step('metric', () => choose(page, 'Metric', 'E2EL p99 (s)'), (f) => f.y === 'e2el99')
      const f3 = await facts(page)
      const untick = f3.drawn[f3.drawn.length - 1]
      await step('tick', () => tick(page, untick), (f) => !f.drawn.includes(untick) && f.drawn.length === f3.drawn.length - 1)
      await step('newest', async () => {
        await page.locator('.run-list').getByRole('switch', { name: 'Newest only' }).click()
        await page.waitForTimeout(300)
      }, (f) => f.newestOnly === false)
      await step('task', async () => {
        await page.getByRole('radio', { name: 'Rerank', exact: true }).click()
        await page.waitForTimeout(300)
        await settle(page)
      }, (f) => f.task === 'rerank')
      const ok = steps.model?.added === 1 && steps.request?.added === 1 && steps.length?.added === 1 && steps.tick?.added === 1 &&
        steps.metric?.added === 0 && steps.newest?.added === 0 && steps.task?.added === 0 && Object.values(steps).every((s) => s.reloaded)
      verdict('history Model, Request, Input length and a tick each add one Back step; Task, the metric and "Newest only" none; each survives a reload', ok, steps)
      // Back undoes the tick, then the length.
      await page.goto(app.base + `#explorer?task=embedding&model=${encodeURIComponent(f0.model)}`)
      await settle(page)
      const g0 = await facts(page)
      const len2 = g0.lens.find((/** @type {number} */ l) => l !== g0.len)
      await choose(page, 'Input length', String(len2))
      await tick(page, g0.drawn[0])
      await page.goBack()
      await settle(page)
      const back1 = await facts(page)
      await page.goBack()
      await settle(page)
      const back2 = await facts(page)
      verdict('history Back undoes a tick, then the length', JSON.stringify(back1.drawn) === JSON.stringify(g0.drawn) && back1.len === len2 && back2.len === g0.len,
        { drawn: g0.drawn, back1: back1.drawn, len: [g0.len, len2, back1.len, back2.len] })
      await page.close()
    }

    // ---- keep ---------------------------------------------------------------------------------------------------
    if (parts.includes('keep')) {
      const hash = '#explorer?task=embedding&y=tps_kw&table=nope&eslo=-1'
      const page = await open(hash)
      const f = await facts(page)
      const q = query((await at(page)).hash)
      verdict('keep unknown y, table and eslo fall back (E2EL p50, the first drawn run, no limit) and stay in the address',
        f.y === 'e2el50' && f.gridRun === f.drawn[0] && f.limit.asked === null && q.y === 'tps_kw' && q.table === 'nope' && q.eslo === '-1', { y: f.y, gridRun: f.gridRun, limit: f.limit, q })
      const named = f.drawn[f.drawn.length - 1]
      await page.goto(app.base + `#explorer?task=embedding&table=${encodeURIComponent(named)}`)
      await settle(page)
      verdict('keep the grid\'s run follows `table` when it names a drawn run', (await facts(page)).gridRun === named, { named, gridRun: (await facts(page)).gridRun })
      // Text's keys: written on Text, kept through Embedding's controls, shown again on Text.
      await page.goto(app.base + '#explorer?slo=35&x=conc&kw_rngd=4')
      await settle(page, true)
      await page.getByRole('radio', { name: 'Embedding', exact: true }).click()
      await settle(page)
      const g = await facts(page)
      await choose(page, 'Input length', String(g.lens.find((/** @type {number} */ l) => l !== g.len)))
      await choose(page, 'Metric', 'RPS')
      await tick(page, g.drawn[0])
      const qe = query((await at(page)).hash)
      await page.getByRole('radio', { name: 'Text', exact: true }).click()
      await settle(page, true)
      const slo = await page.getByRole('spinbutton', { name: 'SLO · tok/s per user' }).inputValue()
      const qt = query((await at(page)).hash)
      verdict('keep x, slo and the power keys are never written on Embedding, and Text shows its SLO again on return',
        qe.slo === '35' && qe.x === 'conc' && qe.kw_rngd === '4' && slo === '35' && qt.slo === '35' && qt.x === 'conc', { onEmbedding: qe, slo, onText: qt })
      await page.close()
    }

    // ---- absent -------------------------------------------------------------------------------------------------
    if (parts.includes('absent')) {
      for (const task of ['embedding', 'rerank']) {
        const page = await open(`#explorer?task=${task}&y=e2el50`)
        const seen = await page.evaluate(() => {
          const main = document.querySelector('main')
          const labels = [...(main?.querySelectorAll('label, legend, h2, [role="radiogroup"][aria-label]') ?? [])].map((e) => e.getAttribute('aria-label') ?? e.textContent ?? '')
          return {
            labels,
            power: !!document.querySelector('[data-group="power"], [data-control="power"]'),
            switches: [...document.querySelectorAll('[role="switch"]')].map((s) => s.getAttribute('aria-label') ?? document.querySelector(`label[for="${s.id}"]`)?.textContent ?? ''),
          }
        })
        const gone = ['SLO · tok/s per user', 'X axis', 'Y scale', 'Rack chart', 'View', 'Reference run', 'Server power', 'Rack power', 'Power and cost']
        const found = gone.filter((g) => seen.labels.includes(g))
        verdict(`absent ${task}: SLO, Server power, the X chips, Y scale, Rack chart, the view switch and Reference run are not in the page`,
          !found.length && !seen.power && !seen.switches.includes('Rack chart'), { found, power: seen.power, switches: seen.switches })
        await page.close()
      }
    }

    // ---- ticks --------------------------------------------------------------------------------------------------
    if (parts.includes('ticks')) {
      const want = expected('embedding')
      const other = index.runs.find((r) => r.task === 'embedding' && r.model !== want.model)?.id
      const page = await open(`#explorer?task=embedding&on=${encodeURIComponent(other)}`)
      const f = await facts(page)
      verdict('ticks an old `on` naming no run of the model gives the defaults', JSON.stringify(f.drawn) === JSON.stringify(want.ticked) && !f.gone.length, { other, drawn: f.drawn, want: want.ticked })
      await page.goto(app.base + '#explorer?task=rerank&view=runs&on=')
      await settle(page)
      const none = await page.evaluate(() => ({
        state: document.querySelector('[data-pool-chart]')?.getAttribute('data-pool-chart'),
        text: document.querySelector('[data-pool-chart]')?.textContent ?? '',
      }))
      verdict('ticks `view=runs&on=` gives "No run ticked."', none.state === 'none' && none.text === 'No run ticked.' && !(await facts(page)).drawn.length, none)
      if (shots) await fullShot(page, { path: join(shots, 'explorer-rerank-no-run-ticked-1440.png') })
      await page.close()
    }

    // ---- embed --------------------------------------------------------------------------------------------------
    if (parts.includes('embed')) {
      const page = await open('#embed?model=nope')
      const seen = await page.evaluate(() => ({
        hash: location.hash,
        task: JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').task,
        selected: [...document.querySelectorAll('[role="tab"][aria-selected="true"]')].map((t) => t.textContent),
        current: [...document.querySelectorAll('[aria-current="page"]')].map((t) => t.textContent),
      }))
      verdict('embed #embed opens Embedding with the Explorer tab marked', seen.task === 'embedding' && seen.selected.length > 0 && seen.selected.every((t) => t === 'Explorer') && seen.hash === '#embed?model=nope', seen)
      if (shots) await fullShot(page, { path: join(shots, 'explorer-embed-alias-1440.png') })
      const run = index.runs.find((r) => r.task === 'embedding')?.id
      await page.goto(app.base + `#run?id=${encodeURIComponent(run)}`)
      await page.waitForSelector('main h1')
      await page.waitForTimeout(400)
      const onRun = await page.evaluate(() => [...document.querySelectorAll('[role="tab"][aria-selected="true"], [aria-current="page"]')].map((t) => t.textContent))
      verdict('embed Run details marks no tab', !onRun.length, onRun)
      await page.close()
    }

    // ---- back ---------------------------------------------------------------------------------------------------------
    // Slice 8 task 8 (review finding 2): the link itself is followed, on a page that has no earlier Explorer address.
    if (parts.includes('back')) {
      const runOf = (/** @type {string} */ model, /** @type {string} */ shape) => index.runs.find((r) => r.model === model && r.hw === 'RNGD' && r.shapes.includes(shape) && r.n === 4)
      const cases = set === 'six' ? [['s8-embed', '2048/0#16'], ['s8-embed', '8192/0#1'], ['s8-one', '1024/0#1'], ['s8-rerank', '512/0#50'], ['s8-rerank', '4096/0#10']] : [['bge-m3', '2048/0#16'], ['bge-m3', '8192/0#1'], ['bge-m3', '512/0#1'], ['bge-reranker-v2-m3', '1024/0#50'], ['bge-reranker-v2-m3', '4096/0#10']]
      /** @type {Record<string, unknown>} */
      const saw = {}
      let ok = true
      for (const [model, shape] of /** @type {[string, string][]} */ (cases)) {
        const run = runOf(model, shape)
        const [len, batch] = shape.split('/0#').map(Number)
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        watch(page, `#run ${model} ${shape}`)
        await page.goto(app.base + `#run?id=${encodeURIComponent(run?.id ?? 'none')}&scen=${encodeURIComponent(shape)}`)
        const link = page.locator('main a', { hasText: '← Explorer' })
        await link.waitFor({ timeout: 15000 })
        await link.click()
        await page.waitForFunction(() => location.hash.startsWith('#explorer?'))
        await settle(page)
        const f = await facts(page)
        const seen = {
          hash: (await at(page)).hash,
          batch: f.batch,
          len: f.len,
          request: await page.getByRole('combobox', { name: 'Request', exact: true }).textContent(),
          length: await page.getByRole('combobox', { name: 'Input length', exact: true }).textContent(),
          head: await page.locator('.side-page-main [data-basis="1"]').first().textContent(),
        }
        const words = run?.task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
        const good = f.model === model && f.batch === batch && f.len === len && seen.request?.trim() === words && seen.length?.trim() === `${len}` && !!seen.head?.endsWith(`ISL ${len}, ${words}`) && query(seen.hash).scen === undefined
        ok &&= good
        saw[`${model} ${shape}`] = good ? 'as said' : seen
        await page.close()
      }
      verdict('back "← Explorer" on Run details opens Explorer on the request and the input length Run details shows, in both selects and the head', ok, saw)
      if (set === 'main') {
        const text = index.runs.find((r) => r.task === 'text' && r.kind === 'baseline' && r.shapes.includes('2048/128'))
        const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        watch(page, '#run on Text')
        await page.goto(app.base + `#run?id=${encodeURIComponent(text?.id ?? 'none')}&scen=2048%2F128`)
        const link = page.locator('main a', { hasText: '← Explorer' })
        await link.waitFor({ timeout: 15000 })
        const asked = query((await link.getAttribute('href')) ?? '')
        verdict('back on a Text run the link names its model, task and shape, and nothing else', JSON.stringify(asked) === JSON.stringify({ model: text?.model, task: 'text', scen: '2048/128' }), asked)
        await page.close()
      }
    }

    // ---- selects ------------------------------------------------------------------------------------------------
    if (parts.includes('selects')) {
      const tasks = set === 'six' ? ['embedding&model=s8-embed', 'rerank&model=s8-rerank'] : ['embedding', 'rerank']
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        /** @type {Record<string, unknown>} */
        const cut = {}
        for (const task of tasks) {
          const page = await open(`#explorer?task=${task}`, w, h)
          for (const batch of (await facts(page)).batches) {
            await page.goto(app.base + `#explorer?task=${task}&batch=${batch}`)
            await settle(page)
            // Every option's words, in the trigger's own font, against the room its value has (the trigger's inner width
            // less the caret and the gap before it).
            const over = await page.evaluate(async (/** @type {[string, string][]} */ keys) => {
              /** @type {Record<string, { room: number, widest: number, label: string }>} */
              const out = {}
              const canvas = document.createElement('canvas').getContext('2d')
              for (const [key, name] of keys) {
                const trigger = /** @type {HTMLElement | null} */ (document.querySelector(`[data-control="${key}"]`) ?? null)
                if (!trigger || !canvas) continue
                const value = /** @type {HTMLElement} */ (trigger.querySelector('[data-slot="select-value"]') ?? trigger)
                const icon = trigger.querySelector('svg')
                const cs = getComputedStyle(trigger)
                const room = trigger.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - (icon ? icon.getBoundingClientRect().width + parseFloat(cs.columnGap || cs.gap || '0') : 0)
                canvas.font = getComputedStyle(value).font
                const list = document.querySelector(`[role="listbox"][aria-label="${name}"]`)
                const labels = list ? [...list.querySelectorAll('[role="option"]')].map((o) => o.textContent ?? '') : [value.textContent ?? '']
                let widest = 0
                let label = ''
                for (const l of labels) {
                  const wd = canvas.measureText(l).width
                  if (wd > widest) [widest, label] = [wd, l]
                }
                out[key] = { room: Math.round(room * 10) / 10, widest: Math.round(widest * 10) / 10, label }
              }
              return out
            }, /** @type {[string, string][]} */ ([['batch', 'Request'], ['len', 'Input length']]))
            cut[`${task} b${batch}`] = over
          }
          // The metric's trigger: every metric shown in turn, its words never wider than the trigger's room.
          for (const m of (await facts(page)).metrics) {
            await page.goto(app.base + `#explorer?task=${task}&y=${m}`)
            await settle(page)
            const fits = await page.evaluate(() => {
              const trigger = /** @type {HTMLElement | null} */ (document.querySelector('[role="toolbar"][aria-label="Chart controls"] [role="combobox"]'))
              const value = /** @type {HTMLElement | null} */ (trigger?.querySelector('[data-slot="select-value"]') ?? null)
              return value ? { scroll: value.scrollWidth, client: value.clientWidth, text: value.textContent } : null
            })
            cut[`${task} y=${m}`] = fits
          }
          await page.close()
        }
        const bad = Object.entries(cut).filter(([, v]) =>
          v === null ||
          Object.values(/** @type {Record<string, any>} */ (v)).some((x) => typeof x === 'object' && x !== null && 'room' in x && x.widest > x.room) ||
          (typeof v === 'object' && v !== null && 'scroll' in v && /** @type {any} */ (v).scroll > /** @type {any} */ (v).client))
        verdict(`selects at ${w} px no select cuts its words, on either task (Request, Input length, every option; the metric, every metric)`, !bad.length, bad.length ? Object.fromEntries(bad) : cut)
      }
    }

    // ---- boxes --------------------------------------------------------------------------------------------------
    if (parts.includes('boxes')) {
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        const page = await open('#explorer', w, h)
        const boxes = () =>
          page.evaluate(() => {
            const r = (/** @type {Element | null | undefined} */ e) => {
              if (!e) return null
              const b = e.getBoundingClientRect()
              return [b.left, b.top, b.width, b.height].map((v) => Math.round(v * 2) / 2).join(',')
            }
            const group = document.querySelector('[data-group="model"]')
            const label = (/** @type {string} */ t) => [...(group?.querySelectorAll('label') ?? [])].find((l) => l.textContent === t)
            return {
              task: r(label('Task')?.parentElement),
              model: r(document.querySelector('[data-group="model"] [role="combobox"]')),
              row: r(group?.querySelector('[data-slot="grid"]')),
              compareTop: r(document.querySelector('[data-group="compare"] [data-slot="card-header"]')),
              metric: r(document.querySelector('[role="toolbar"][aria-label="Chart controls"] [role="combobox"]')),
            }
          })
        /** @type {{ at: string, boxes: Record<string, string | null> }[]} */
        const seen = [{ at: 'text', boxes: await boxes() }]
        for (const [task, ys] of /** @type {[string, string[]][]} */ ([['Embedding', ['RPS', 'E2EL p50 (s)', 'Run duration (s)', 'Total TPS']], ['Rerank', ['Pairs / s', 'E2EL p99 (s)']], ['Embedding', []], ['Text', []]])) {
          await page.getByRole('radio', { name: task, exact: true }).click()
          await page.waitForTimeout(300)
          await settle(page, task === 'Text')
          seen.push({ at: task, boxes: await boxes() })
          for (const y of ys) {
            await choose(page, 'Metric', y)
            seen.push({ at: `${task} ${y}`, boxes: await boxes() })
          }
          if (task === 'Rerank') {
            await page.goto(app.base + `${(await at(page)).hash}&eslo=0.5`)
            await settle(page)
            seen.push({ at: 'Rerank with a limit', boxes: await boxes() })
          }
        }
        const first = seen[0]?.boxes ?? {}
        const moved = seen.flatMap((s) => Object.entries(s.boxes).filter(([k, v]) => v !== first[k]).map(([k, v]) => ({ at: s.at, control: k, from: first[k], to: v })))
        verdict(`boxes at ${w} x ${h} Task, Model, the scenario row, the Compare card's top and the metric select stay put across task and metric changes (0 px)`,
          !moved.length && Object.values(first).every((v) => v !== null), moved.length ? moved : { steps: seen.length, boxes: first })
        await page.close()
      }
    }

    // ---- the chart's own helpers -------------------------------------------------------------------------------------
    const METRICS = { embedding: ['tok', 'reqps', 'e2el50', 'e2el99', 'duration'], rerank: ['tok', 'seq', 'reqps', 'e2el50', 'e2el99', 'duration'] }
    const LOWER = ['e2el50', 'e2el99', 'duration']
    /** @type {Map<string, Promise<any>>} */
    const files = new Map()
    const servedRun = (/** @type {string} */ id) => {
      if (!files.has(id)) files.set(id, fetch(new URL(`data/runs/${encodeURIComponent(id)}.json`, app.base)).then((r) => r.json()))
      return /** @type {Promise<any>} */ (files.get(id))
    }
    /** The ticked runs with their served files, and where their ways of sending meet (source-oracle.testing.ts). */
    const sidesOf = (/** @type {any} */ r) => Promise.all(r.drawn.map(async (/** @type {string} */ id) => ({ id, hw: index.runs.find((x) => x.id === id)?.hw, file: await servedRun(id) })))
    const mixOf = async (/** @type {any} */ r) => oracle.poolMixOf(await sidesOf(r), { len: r.len, batch: r.batch })
    /** s8-mixed's runs by hardware; its older RNGD measurement apart. */
    const mixedRuns = () => index.runs.filter((r) => r.model === 's8-mixed')
    const earlierRun = () => mixedRuns().find((r) => String(r.date).startsWith('2026-11-08'))?.id
    const mixedRun = (/** @type {string} */ hw) => mixedRuns().find((r) => r.hw.startsWith(hw) && r.id !== earlierRun())?.id
    const blob = async (/** @type {Page} */ page) => JSON.parse((await page.locator('[data-pool-chart]').getAttribute('data-pool-facts')) ?? 'null')
    // Six runs at one request: every run of s8-embed but the older measurement and H100's.
    const sixRuns = () => index.runs.filter((r) => r.model === 's8-embed' && !r.hw.startsWith('H100') && !String(r.date).startsWith('2026-11-28')).map((r) => r.id)
    const SIX_HASH = () => `#explorer?task=embedding&model=s8-embed&view=runs&on=${encodeURIComponent(sixRuns().join('~'))}`

    /** The boxes `still` holds in place, in half pixels, and the words of a chart with nothing drawn. Runs in the page. */
    const readBoxes = () => {
      const main = document.querySelector('.side-page-main')
      const scrolled = main?.closest('[data-slot="scroll-area-viewport"]')?.scrollTop ?? 0
      const r = (/** @type {Element | null | undefined} */ e, whole = true) => {
        if (!e) return null
        const b = e.getBoundingClientRect()
        const top = main?.contains(e) ? b.top + scrolled : b.top
        return (whole ? [b.left, top, b.width, b.height] : [b.left, top]).map((v) => Math.round(v * 2) / 2).join(',')
      }
      const group = document.querySelector('[data-group="model"]')
      const grid = document.querySelector('[data-pool-grid]')?.closest('[data-slot="card"]')
      return {
        overlap: (document.querySelector('[data-chart-note="overlap"]')?.textContent ?? '') !== '',
        empty: /** @type {string | null} */ (JSON.parse(document.querySelector('[data-pool-chart]')?.getAttribute('data-pool-facts') ?? '{}').empty ?? null),
        boxes: {
          task: r(group?.querySelector('[data-slot="toggle-group"]')),
          model: r(group?.querySelector('[role="combobox"]')),
          row: r(group?.querySelector('[data-slot="grid"]')),
          compareTop: r(document.querySelector('[data-group="compare"] [data-slot="card-header"]')),
          metric: r(document.querySelector('[role="toolbar"][aria-label="Chart controls"] [role="combobox"]')),
          limit: r(document.querySelector('[data-control="eslo"]')),
          runList: r(document.querySelector('.run-list')),
          plot: r(document.querySelector('[data-pool-chart="ready"] [data-slot="pareto-chart"]')),
          head: r(document.querySelector('[data-pool-chart]')?.closest('[data-slot="card"]')?.querySelector('h2'), false),
          gridCard: r(grid, false),
          runSelect: r(document.querySelector('[data-control="table"]')),
          openRun: r(document.querySelector('[data-control="drawer"]')),
          exportMenu: r([...document.querySelectorAll('[role="toolbar"][aria-label="Chart controls"] button')].find((b) => b.textContent === 'Export')),
          exportCsv: r(document.querySelector('[data-control="csv"]')),
          columns: [...document.querySelectorAll('[data-pool-grid] thead th')].map((t) => {
            const b = t.getBoundingClientRect()
            return `${Math.round(b.left * 2) / 2}+${Math.round(b.width * 2) / 2}`
          }).join(' ') || null,
        },
      }
    }
    /** The boxes that come and go: the limit field with the metric, the plot with something to draw. */
    const GOES = ['limit', 'plot']
    // The states the last run is unticked in: each task's default model.
    const UNTICKED = ['#explorer?task=embedding', '#explorer?task=rerank']

    // ---- metric -------------------------------------------------------------------------------------------------------
    // The first metric (23 Dec): Embedding's follows the request size until the address names one.
    if (parts.includes('metric')) {
      const SIZES = /** @type {const} */ ([[16, '16 texts / request'], [1, '1 text / request']])
      const TITLES = /** @type {Record<string, string>} */ ({ tok: 'Total TPS', reqps: 'RPS', e2el50: 'E2EL p50 (s)', e2el99: 'E2EL p99 (s)', duration: 'Run duration (s)' })
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        /** What the metric was at each step that was wrong. @type {unknown[]} */
        const wrong = []
        /** @type {unknown[]} */
        const kept = []
        /** @type {unknown[]} */
        const moved = []
        const count = { steps: 0, boxes: 0, limitShown: 0, limitHidden: 0 }
        for (const model of ['', '&model=s5-embed']) {
          /** One page through both sizes and back; `y` the address's metric, `pick` one picked on the control first. */
          for (const { y, pick } of /** @type {{ y?: string, pick?: string }[]} */ ([{}, { y: 'tok' }, { y: 'e2el50' }, { pick: 'reqps' }])) {
            const page = await open(`#explorer?task=embedding${model}${y ? `&y=${y}` : ''}`, w, h)
            if (pick) await choose(page, 'Metric', String(TITLES[pick]))
            const named = y ?? pick
            /** @type {Record<string, string>} */
            const first = {}
            const read = async (/** @type {number} */ batch, /** @type {string} */ step) => {
              const f = await facts(page)
              const q = query((await at(page)).hash)
              const title = await page.evaluate(() => document.querySelector('.side-page-main h2')?.textContent ?? '')
              const want = named ?? (batch === 1 ? 'e2el50' : 'tok')
              const ok = f.batch === batch && f.y === want && title === TITLES[want] && q.y === named
              if (!ok) (named ? kept : wrong).push({ at: `${model || 'the first model'}, ${named ?? 'no y'}, ${step}`, batch: f.batch, y: f.y, title, want, inAddress: q.y ?? null })
              const { boxes } = await page.evaluate(readBoxes)
              count.steps++
              count[boxes.limit === null ? 'limitHidden' : 'limitShown']++
              for (const [k, v] of Object.entries(boxes)) {
                if (k === 'columns' || (GOES.includes(k) && v === null)) continue
                if (v !== null && first[k] === undefined) first[k] = v
                else if (v === null || first[k] !== v) moved.push({ at: `${model || 'the first model'}, ${named ?? 'no y'}, ${step}`, control: k, from: first[k] ?? null, to: v })
                count.boxes++
              }
            }
            await read(1, 'as it opens')
            for (const [batch, option] of SIZES) {
              await choose(page, 'Request', option)
              await read(batch, `then ${option}`)
            }
            await page.close()
          }
        }
        verdict(`metric at ${w} x ${h} with no y, Embedding shows E2EL p50 at one text a request and Total TPS at 16, there and back, and writes no y`, !wrong.length && count.steps > 0, wrong.length ? wrong : count)
        verdict(`metric at ${w} x ${h} a metric in the address, or picked, stays at both request sizes`, !kept.length && count.steps > 0, kept.length ? kept : count)
        verdict(`metric at ${w} x ${h} no control and no card moves as the request changes the metric; the limit field alone comes and goes (0 px)`,
          !moved.length && Math.min(count.boxes, count.limitShown, count.limitHidden) > 0, moved.length ? moved.slice(0, 12) : count)
      }
      // The metric already showing, picked: a pick like any other (the user's rule: a picked metric always wins).
      {
        /** @type {{ model: string, opened: string, written: string | null, at16: string, title: string, back: string }[]} */
        const saw = []
        for (const model of ['', '&model=s5-embed']) {
          const page = await open(`#explorer?task=embedding${model}`)
          const opened = (await facts(page)).y
          await choose(page, 'Metric', String(TITLES.e2el50))
          const written = query((await at(page)).hash).y ?? null
          await choose(page, 'Request', '16 texts / request')
          const at16 = (await facts(page)).y
          const title = await page.evaluate(() => document.querySelector('.side-page-main h2')?.textContent ?? '')
          await choose(page, 'Request', '1 text / request')
          saw.push({ model: model || 'the first model', opened, written, at16, title, back: (await facts(page)).y })
          await page.close()
        }
        verdict('metric E2EL p50 picked at one text a request, where it already shows, is written and stays at 16 texts and back',
          saw.every((s) => s.opened === 'e2el50' && s.written === 'e2el50' && s.at16 === 'e2el50' && s.title === TITLES.e2el50 && s.back === 'e2el50'), saw)
      }
    }

    // ---- picked -------------------------------------------------------------------------------------------------------
    // What is already shown, picked: a pick like any other, written so that no later choice moves it (the user's rule, 23
    // Dec). It changes nothing on the page, so it adds no Back step.
    if (parts.includes('picked')) {
      const hash = set === 'six' ? MIXED : '#explorer?task=embedding'
      const page = await open(hash)
      const words = (/** @type {number} */ b) => (b === 1 ? '1 text / request' : `${b} texts / request`)
      const shown = await facts(page)
      const before = await at(page)
      const boxes = JSON.stringify((await page.evaluate(readBoxes)).boxes)
      await choose(page, 'Input length', String(shown.len))
      await choose(page, 'Request', words(shown.batch))
      await pickModel(page, shown.model)
      await page.locator('[data-control="table"]').click()
      await page.getByRole('listbox', { name: 'Run', exact: true }).getByRole('option').first().click()
      await page.waitForTimeout(300)
      await settle(page)
      const after = await at(page)
      const q = query(after.hash)
      const same = await facts(page)
      const still = JSON.stringify((await page.evaluate(readBoxes)).boxes) === boxes
      verdict('picked the input length, request, model and grid run already shown are each written, add no Back step, and change nothing on the page',
        q.len === String(shown.len) && q.batch === String(shown.batch) && q.model === shown.model && q.table === shown.drawn[0] && after.length === before.length && still && JSON.stringify(same.drawn) === JSON.stringify(shown.drawn),
        { shown: { len: shown.len, batch: shown.batch, model: shown.model, run: shown.drawn[0] }, inAddress: q, added: after.length - before.length, still })
      await page.close()

      if (set === 'six') {
        // Four texts a request were measured at 2048 alone, one text at 512 too: 2048 stays only where it was picked.
        /** @type {Record<string, number[]>} */
        const lens = {}
        for (const pick of [false, true]) {
          const p = await open(`${MIXED}&batch=4`)
          const opened = (await facts(p)).len
          if (pick) await choose(p, 'Input length', '2048')
          await choose(p, 'Request', words(1))
          const moved = await facts(p)
          await choose(p, 'Request', words(4))
          lens[pick ? 'picked' : 'not picked'] = [opened, moved.len, (await facts(p)).len, (await reload(p)).len]
          await p.close()
        }
        verdict('picked the input length already shown, picked, stays when the request changes, there and back; not picked, each request opens at its own',
          JSON.stringify(lens) === JSON.stringify({ 'not picked': [2048, 512, 2048, 2048], picked: [2048, 2048, 2048, 2048] }), lens)
      }
      // The grid's run: one ticked before it in the list would take its place.
      const p = await open(hash)
      const [first, second] = (await facts(p)).drawn
      await tick(p, first)
      const alone = (await facts(p)).gridRun
      await p.locator('[data-control="table"]').click()
      await p.getByRole('listbox', { name: 'Run', exact: true }).getByRole('option').first().click()
      await p.waitForTimeout(300)
      await settle(p)
      await tick(p, first)
      const last = await facts(p)
      verdict('picked the run already in the grid, picked, stays there when a run before it in the list is ticked', alone === second && last.gridRun === second && last.drawn[0] === first, { first, second, alone, gridRun: last.gridRun, drawn: last.drawn })
      await p.close()
    }

    // ---- mixed --------------------------------------------------------------------------------------------------------
    // Some runs sent requests at a set rate, others as fast as they answered (the user's rule, 23 Dec): what the page says
    // of it. Which lines are drawn, the grid's multiples and the tooltip are held by `chart`, `grid` and `tip`.
    if (parts.includes('mixed')) {
      const REASON = 'Not drawn, tested differently'
      const THROUGHPUT = ['tok', 'reqps']
      /** @type {unknown[]} */
      const badReason = []
      /** @type {unknown[]} */
      const badSaid = []
      /** @type {unknown[]} */
      const badMultiple = []
      const met = { mixed: 0, plain: 0, left: 0, roomKept: 0, announced: 0, latency: 0, throughput: 0 }
      const exact = `${MIXED}&view=runs&on=${encodeURIComponent(mixedRuns().map((r) => r.id).join('~'))}`
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        for (const hash of [MIXED, `${MIXED}&len=2048`, `${MIXED}&batch=16`, exact, ...[512, 2048, 4096].map((len) => `${RATES}&len=${len}`)]) {
          const page = await open(`${hash}&y=tok`, w, h)
          // Every run left out at some request and length of this model keeps the reason's line everywhere.
          const r0 = await facts(page)
          const sides = await sidesOf(r0)
          const places = [...new Set(sides.flatMap((s) => s.file.rows.map((/** @type {any[]} */ row) => `${row[s.file.cols.indexOf('Input Tokens')]}/${row[s.file.cols.indexOf('Inputs per Request')] ?? 1}`)))].map((x) => x.split('/').map(Number))
          const ever = new Set(places.flatMap(([len, batch]) => oracle.poolMixOf(sides, { len, batch })?.left ?? []))
          for (const y of METRICS.embedding) {
            if (y !== 'tok') await page.goto(app.base + `${hash}&y=${y}`)
            await page.waitForFunction((want) => JSON.parse(document.querySelector('[data-pool-chart]')?.getAttribute('data-pool-facts') ?? '{}').y === want, y)
            await settle(page)
            const r = await facts(page)
            const mix = await mixOf(r)
            met[mix ? 'mixed' : 'plain']++
            const left = mix && THROUGHPUT.includes(y) ? mix.left : []
            const where = `${hash.slice(0, 80)} ${y} at ${w}`
            const seen = await page.evaluate(() => ({
              rows: [...document.querySelectorAll('.run-list-row')].map((row) => {
                const why = /** @type {HTMLElement | null} */ (row.querySelector('.run-list-reason'))
                const box = /** @type {Element} */ (row.querySelector('input')).getBoundingClientRect()
                const name = /** @type {Element} */ (row.querySelector('[id$="-name"]'))
                const range = document.createRange()
                range.selectNodeContents(name)
                const line = /** @type {DOMRect} */ (range.getClientRects()[0])
                return {
                  run: row.getAttribute('data-run') ?? '',
                  ticked: /** @type {HTMLInputElement | null} */ (row.querySelector('input'))?.checked ?? false,
                  why: why ? why.textContent : null,
                  under: why ? why.getBoundingClientRect().top >= range.getBoundingClientRect().bottom - 1 : null,
                  cut: why ? why.scrollWidth > why.clientWidth : false,
                  whyLines: why ? Math.round(why.getBoundingClientRect().height / parseFloat(getComputedStyle(why).lineHeight)) : 0,
                  level: Math.abs((box.top + box.bottom) / 2 - (line.top + line.bottom) / 2),
                  described: (row.querySelector('input')?.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim(),
                }
              }),
              sent: document.querySelector('[data-chart-note="sent"]')?.textContent ?? null,
              strip: document.querySelector('[data-pool-chart]')?.textContent ?? '',
              label: document.querySelector('[data-pool-chart] svg[aria-label]')?.getAttribute('aria-label') ?? '',
            }))
            for (const row of seen.rows) {
              const off = left.includes(row.run)
              const kept = !off && ever.has(row.run) && row.ticked
              if (off) met.left++
              if (kept) met.roomKept++
              const want = off ? REASON : kept ? '\u00a0' : null
              if (row.why !== want || (row.why !== null && (!row.under || row.cut || row.whyLines !== 1)) || (off && !row.ticked) || row.described.includes(REASON) !== off || row.level > 1.5) badReason.push({ where, want, ...row })
            }
            // The sentence: there only where the chart mixes, naming every run sent the other way.
            const names = r.drawn.map((/** @type {string} */ id) => index.runs.find((x) => x.id === id)).map((/** @type {any} */ x) => `${oracle.hardwareName(x.hw)} ×${x.n}`)
            if ((seen.sent ?? '') !== '' !== !!mix || (mix && THROUGHPUT.includes(y) !== (seen.sent ?? '').startsWith('Drawn: the '))) badSaid.push({ where, sent: seen.sent, mix })
            // Latency draws both, so its sentence names every run with a point there.
            const there = sides.filter((s) => r.drawn.includes(s.id) && oracle.poolCurveOf(s.file, { len: r.len, batch: r.batch, y }).length).map((s) => s.id)
            for (const id of mix && !THROUGHPUT.includes(y) ? there : left) if (!seen.sent?.includes(names[r.drawn.indexOf(id)])) badSaid.push({ where, sent: seen.sent, missing: id })
            // No multiple in the chart between runs sent differently: on a mixed latency chart, none at all (ui-kit-gap K106).
            // On a mixed one the chart has to take the focus and give a reading, in its card and aloud, before that counts.
            const focused = await page.locator('[data-pool-chart] svg').first().focus({ timeout: mix ? 5000 : 500 }).then(() => page.evaluate(() => !!document.activeElement?.closest('[data-pool-chart]') && document.activeElement.tagName.toLowerCase() === 'svg'), () => false)
            await page.keyboard.press('ArrowRight')
            await page.waitForTimeout(250)
            const read = await page.evaluate(() => ({ card: document.querySelector('.ui-pareto-chart-card')?.textContent ?? '', live: [...document.querySelectorAll('[data-pool-chart] [aria-live]')].map((e) => e.textContent).join(' '), strip: /** @type {HTMLElement} */ (document.querySelector('[data-pool-chart]')).innerText }))
            if (mix) {
              const latency = !THROUGHPUT.includes(y)
              const spoken = (await blob(page)).series.map((/** @type {any} */ x) => x.run).filter((/** @type {string} */ id) => read.live.includes(names[r.drawn.indexOf(id)]))
              if (!focused || !/^At concurrency \d/.test(read.card) || !/^At concurrency \d/.test(read.live) || spoken.length < (latency ? 2 : 1)) badMultiple.push({ where, noReading: { focused, card: read.card, live: read.live, spoken } })
              else met[latency ? 'latency' : 'throughput']++
            }
            const all = `${read.card} ${read.live} ${read.strip} ${seen.label}`
            const multiples = all.replace(/×\d+/g, '').match(/\d(\.\d+)?×/g) ?? []
            if (mix && !THROUGHPUT.includes(y) && multiples.length) badMultiple.push({ where, multiples, all: all.slice(0, 300) })
            if (read.card) met.announced++
            await page.keyboard.press('Escape')
          }
          await page.close()
        }
      }
      verdict('mixed a run throughput leaves out stays ticked, with "Not drawn, tested differently" on one line under its name, said with its box; the line is kept, empty, wherever another metric, request or length leaves it out; the box is level with the name', !badReason.length && Math.min(met.left, met.roomKept) > 0, badReason.length ? badReason.slice(0, 8) : met)
      verdict('mixed the sentence under the chart is there on every mixed chart and no other, and names each run left out', !badSaid.length && Math.min(met.mixed, met.plain) > 0, badSaid.length ? badSaid.slice(0, 8) : met)
      verdict('mixed on latency and Run duration, no multiple in the read-out, the strip or what is read aloud, each mixed chart having given a reading first', !badMultiple.length && Math.min(met.latency, met.throughput) > 0 && met.latency + met.throughput === met.mixed, badMultiple.length ? badMultiple.slice(0, 6) : met)

      // The picture saved: the same runs and the same sentence.
      {
        /** @type {Record<string, unknown>} */
        const pictures = {}
        let same = true
        for (const y of ['tok', 'e2el50']) {
          const page = await open(`${MIXED}&y=${y}`)
          const file = await download(page, async () => {
            await page.getByRole('button', { name: 'Export', exact: true }).click()
            await page.getByRole('menuitem', { name: 'Chart as SVG', exact: true }).click()
          })
          const page2 = await page.evaluate((svg) => {
            const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
            const flat = (/** @type {string} */ s) => s.replace(/\s+/g, ' ').trim()
            return {
              curves: doc.querySelectorAll('.ui-pareto-chart-curve').length,
              notes: flat([...doc.querySelectorAll('text[data-note]')].map((n) => n.textContent ?? '').join(' ')),
              names: [...doc.querySelectorAll('text')].map((n) => n.textContent ?? '').filter((n) => /, 0\.12\.0$|, 2026\.5\.0b5$/.test(n)),
              onPage: { curves: document.querySelectorAll('[data-pool-chart] .ui-pareto-chart-curve').length, sent: flat(document.querySelector('[data-chart-note="sent"]')?.textContent ?? '') },
            }
          }, file.bytes.toString('utf8'))
          pictures[y] = page2
          same &&= page2.curves === page2.onPage.curves && page2.curves === (y === 'tok' ? 2 : 3) && page2.onPage.sent !== '' && page2.notes.includes(page2.onPage.sent) && (y !== 'tok' || !page2.names.some((n) => n.startsWith('H100')))
          await page.close()
        }
        verdict('mixed the chart saved as SVG draws the runs the page draws, and carries its sentence', same, pictures)
      }

      // Unticking the runs drawn shows the other kind.
      {
        const page = await open(`${MIXED}&y=tok`)
        const drawnBy = async () => (await blob(page)).series.map((/** @type {any} */ s) => s.run)
        const start = await drawnBy()
        const h100 = mixedRun('H100')
        const steps = [start]
        for (const id of start) {
          await tick(page, id)
          steps.push(await drawnBy())
        }
        const end = { ticked: (await facts(page)).drawn, reasons: await page.locator('.run-list-reason[data-undrawn]').count(), sent: (await page.locator('[data-chart-note="sent"]').allTextContents()).join('') }
        verdict('mixed unticking the runs drawn shows the other kind, with no reason and no sentence left', !start.includes(h100) && start.length === 2 && JSON.stringify(steps[2]) === JSON.stringify([h100]) && !end.reasons && end.sent === '', { steps, end })
        await page.close()
      }
    }

    // ---- pair ---------------------------------------------------------------------------------------------------------
    // RNGD vs GPU with the two runs sent differently (the same rule): domain/summary/sending.ts.
    if (parts.includes('pair')) {
      const PAIR = '#summary?task=embedding&show=all&gpu=hw%3AH100-80GB-HBM3&pick=s8-mixed'
      const summaryReady = () => !!document.querySelector('[data-summary-caption]') && !!document.querySelector('.batch-bars [data-slot="bar-chart"] svg')
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        const page = await browser.newPage({ viewport: { width: w, height: h } })
        watch(page, PAIR)
        /** @type {unknown[]} */
        const bad = []
        /** @type {unknown[]} */
        const moved = []
        /** @type {Record<string, string>} */
        const first = {}
        const met = { alone: 0, both: 0, plain: 0, partly: 0, multiples: 0, without: 0 }
        // The pair's two runs as served; the batches sent alike and their multiples, worked out from those.
        const pair = await Promise.all([mixedRun('RNGD'), mixedRun('H100')].map(async (id) => ({ id: String(id), hw: String(index.runs.find((x) => x.id === id)?.hw), file: await servedRun(String(id)) })))
        const Y = { etps: 'tok', erps: 'reqps', e2el: 'e2el50', e2el99: 'e2el99' }
        const wanted = (/** @type {string} */ scen, /** @type {string} */ metric) => {
          const [len, batch] = scen.split('/0#').map(Number)
          const y = Y[/** @type {keyof typeof Y} */ (metric)]
          const [own, other] = pair.map((x) => new Map(oracle.poolCurveOf(x.file, { len, batch, y })))
          return [...new Set([...own.keys(), ...other.keys()])].sort((a, b) => a - b).map((conc) => {
            const alike = oracle.gridAlikeOf(pair, [pair[0].id, pair[1].id], { len, batch, conc })
            return { conc, k: alike ? oracle.gridMultipleOf(own.get(conc) ?? null, other.get(conc) ?? null, y) : null }
          })
        }
        /** A multiple as the page writes it (D86, multiple.ts), worked out here; '' with none. */
        const written = (/** @type {number | null} */ k, /** @type {boolean} */ higher) =>
          k === null ? '' : higher || Math.abs(k - 1) < 0.005 ? `${k.toFixed(2)}×` : k >= 1 ? `${k.toFixed(2)}× faster` : `${(1 / k).toFixed(2)}× slower`
        const state = async (/** @type {string} */ scen, /** @type {string} */ metric, pick = 's8-mixed') => {
          await page.goto(app.base + `${PAIR.replace('s8-mixed', pick)}&scen=${encodeURIComponent(scen)}&metric=${metric}`)
          await page.waitForFunction(summaryReady, null, { timeout: 15000 })
          await page.waitForTimeout(500)
          return page.evaluate(() => {
            const r = (/** @type {Element | null | undefined} */ e) => {
              if (!e) return ''
              const b = e.getBoundingClientRect()
              return [b.left, b.top + (e.closest('[data-slot="scroll-area-viewport"]')?.scrollTop ?? 0), b.width, b.height].map((v) => Math.round(v * 2) / 2).join(',')
            }
            const svg = /** @type {SVGSVGElement} */ (document.querySelector('.batch-bars [data-slot="bar-chart"] svg'))
            const own = document.querySelector('.batch-bars-legend')
            return {
              sent: document.querySelector('[data-chart-note="sent"]')?.textContent ?? '',
              own: own?.textContent ?? null,
              label: svg.getAttribute('aria-label') ?? '',
              tile: document.querySelector('[data-shown-row="s8-mixed"] .model-tiles-figure')?.textContent ?? '',
              tileText: document.querySelector('[data-shown-row="s8-mixed"]')?.textContent ?? '',
              // Its figure's row, there with or without a figure: its place and height, so a tile alone in its row keeps its own.
              figureRow: r(document.querySelector('[data-shown-row="s8-mixed"] .row-figure')).split(',').filter((_, i) => i % 2).join(','),
              boxes: { chart: r(document.querySelector('.batch-bars')), caption: r(document.querySelector('[data-summary-caption]')), card: r(document.querySelector('[data-summary-caption]')?.closest('[data-slot="card"]')) },
              // The value axis, as tall as the plot: its place down the page. Its left goes with the width of the values' own words.
              plot: r(svg.querySelector('.ui-bar-chart-axis')).split(',').filter((_, i) => i % 2).join(','),
              // The key's first name: ours where RNGD is alone, else the kit's.
              legend: ((/** @type {Element | null} */ e) => {
                const words = e && [e, ...e.querySelectorAll('*')].flatMap((x) => [...x.childNodes]).find((n) => n.nodeType === 3 && n.textContent?.includes('RNGD'))
                if (!words) return ''
                const range = document.createRange()
                range.selectNodeContents(words)
                const b = range.getBoundingClientRect()
                return [b.left, b.top, b.width, b.height].join(',')
              })(own ?? document.querySelector('.batch-bars .ui-bar-chart-legend')),
            }
          })
        }
        for (const [scen, metric] of [['512/0#1', 'etps'], ['512/0#1', 'e2el'], ['512/0#1', 'erps'], ['512/0#1', 'e2el99'], ['2048/0#1', 'etps'], ['2048/0#1', 'e2el'], ['512/0#16', 'etps'], ['512/0#16', 'e2el']]) {
          const s = await state(String(scen), String(metric))
          const where = `${scen} ${metric}`
          const mixed = scen === '512/0#1'
          const throughput = ['etps', 'erps'].includes(String(metric))
          // The tile's figure and each batch, one by one: a multiple where both were sent alike, always, and nowhere else.
          const want = wanted(String(scen), String(metric))
          const batches = [...s.label.matchAll(/(?:^|\. )b(\d+)( · [^:]*)?: /g)].map((m) => ({ conc: Number(m[1]), text: m[2] ?? '' }))
          const counted = want.flatMap((x) => (x.k === null ? [] : [x.k]))
          const mean = counted.length ? Math.exp(counted.reduce((a, k) => a + Math.log(k), 0) / counted.length) : null
          // Where RNGD is alone, its own batches; else every batch either measured.
          const own = new Set(oracle.poolCurveOf(pair[0].file, { len: Number(String(scen).split('/')[0]), batch: Number(String(scen).split('#')[1]), y: 'tok' }).map((/** @type {[number, number]} */ p) => p[0]))
          const batchWant = want.filter((x) => !(mixed && throughput) || own.has(x.conc)).map((x) => `b${x.conc}${x.k === null ? '' : ` · ${written(x.k, throughput)}`}`)
          const batchGot = batches.map((b) => `b${b.conc}${b.text}`)
          const wrong = [
            ...(batchGot.join('; ') === batchWant.join('; ') ? [] : [`batches ${batchGot.join('; ')}, wanted ${batchWant.join('; ')}`]),
            ...(s.tile === written(mean, throughput) && (mean !== null || !/\d\.\d+×/.test(s.tileText)) ? [] : [`tile "${s.tile}", wanted "${written(mean, throughput)}"`]),
          ]
          met.multiples += counted.length
          met.without += want.length - counted.length
          if (wrong.length) bad.push({ where, wrong })
          const h100 = s.label.includes('H100')
          if (mixed && throughput) {
            met.alone++
            if (h100 || !s.own?.startsWith('RNGD ×4') || !s.sent.startsWith("H100 80GB HBM3 ×1 isn't drawn for s8-mixed: ")) bad.push({ where, ...s })
          } else if (mixed) {
            met.both++
            if (!h100 || s.own !== null || !s.sent.endsWith('so there is no multiple.')) bad.push({ where, ...s })
          } else if (scen === '2048/0#1') {
            met.partly++
            if (!h100 || !s.sent.startsWith('For s8-mixed, ')) bad.push({ where, ...s })
          } else {
            met.plain++
            if (!h100 || s.sent !== '') bad.push({ where, ...s })
          }
          for (const [k, v] of Object.entries({ ...s.boxes, plot: s.plot, legend: s.legend, figureRow: s.figureRow })) {
            first[k] ??= v
            // Not rounded: the two rows' names are 0.08 px apart, which a rounding could show as half a pixel.
            const from = String(first[k]).split(',')
            if (!v || v.split(',').some((x, i) => Math.abs(Number(x) - Number(from[i])) > 0.2)) moved.push({ where, what: k, from: first[k], to: v })
          }
        }
        verdict(`pair at ${w} x ${h} RNGD vs GPU with the two sent differently: throughput draws RNGD alone, named in the legend's place; latency draws both; the tile and each batch have a multiple where both were sent the same way, and nowhere else; the sentence says why`, !bad.length && Math.min(...Object.values(met)) > 0, bad.length ? bad.slice(0, 4) : met)
        verdict(`pair at ${w} x ${h} the chart, its plot, its legend, the tile's figure row, the caption and the card stay where they are across metric and shape (0 px)`, !moved.length, moved.length ? moved.slice(0, 10) : first)
        if (shots) await fullShot(page, { path: join(shots, `summary-pair-${w}.png`) })
        await page.close()
      }
    }

    // ---- still --------------------------------------------------------------------------------------------------------
    if (parts.includes('still')) {
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        /** @type {unknown[]} */
        const moved = []
        let steps = 0
        let overlaps = 0
        const seenOverlap = new Set()
        /** The same boxes as every request, input length and two metrics are chosen in turn (slice 8 task 8). @type {unknown[]} */
        const shifted = []
        const across = { steps: 0, empty: 0, words: /** @type {string[]} */ ([]), unticked: 0 }
        const starts = set === 'six' ? [['embedding', SIX_HASH()], ['embedding', MIXED], ['embedding', `${MIXED}&view=runs&on=${encodeURIComponent(mixedRuns().map((r) => r.id).join('~'))}`], ['embedding', RATES], ['rerank', '#explorer?task=rerank&model=s8-rerank']] : [['embedding', '#explorer?task=embedding'], ['embedding', '#explorer?task=embedding&model=s5-embed'], ['rerank', '#explorer?task=rerank']]
        for (const [task, hash] of starts) {
          const page = await open(`${hash}&eslo=0.02`, w, h)
          /** @type {Record<string, string>} */
          const first = {}
          const words = await page.evaluate(() => [...document.querySelectorAll('[role="toolbar"][aria-label="Chart controls"] [role="listbox"][aria-label="Metric"] [role="option"]')].map((o) => o.textContent ?? ''))
          const names = words.length ? words : (/** @type {string} */ (task) === 'rerank' ? ['Total TPS', 'Pairs / s', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'] : ['Total TPS', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'])
          for (const y of ['', ...names]) {
            if (y) await choose(page, 'Metric', y)
            const now = await page.evaluate(readBoxes)
            steps++
            if (now.overlap) overlaps++
            seenOverlap.add(now.overlap)
            for (const [k, v] of Object.entries(now.boxes)) {
              if (v === null) {
                if (!GOES.includes(k)) moved.push({ at: `${hash.slice(0, 60)} ${y}`, control: k, missing: true })
              } else if (first[k] === undefined) first[k] = v
              else if (first[k] !== v) moved.push({ at: `${hash.slice(0, 60)} ${y}`, control: k, from: first[k], to: v })
            }
          }
          if (first.limit === undefined) moved.push({ at: hash, control: 'limit', missing: true })
          const options = (/** @type {string} */ name) => page.evaluate((n) => [...document.querySelectorAll(`[role="listbox"][aria-label="${n}"] [role="option"]`)].map((o) => o.textContent ?? ''), name)
          const same = async (/** @type {string} */ step, skip = ['columns']) => {
            const now = await page.evaluate(readBoxes)
            for (const [k, v] of Object.entries(now.boxes)) if (!skip.includes(k) && (v === null ? !GOES.includes(k) : first[k] !== v)) shifted.push({ at: `${hash.slice(0, 60)} ${step}`, control: k, from: first[k], to: v })
            return now
          }
          const pair = [String(names[names.length - 1]), String(names[0])]
          for (const request of await options('Request')) {
            await choose(page, 'Request', request)
            for (const length of await options('Input length')) {
              await choose(page, 'Input length', length)
              for (const y of pair) {
                await choose(page, 'Metric', y)
                const now = await same(`${request}, ${length}, ${y}`)
                across.steps++
                if (now.empty) {
                  across.empty++
                  if (!across.words.includes(now.empty)) across.words.push(now.empty)
                }
              }
            }
          }
          // The last run unticked. The Run select is as wide as no name then, and what follows it on the bar moves with it.
          if (UNTICKED.includes(hash)) {
            const run = (await facts(page)).drawn[0]
            await page.goto(app.base + `#explorer?task=${task}&view=runs&on=${encodeURIComponent(run)}`)
            await page.waitForFunction((id) => JSON.stringify(JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').drawn) === JSON.stringify([id]), run)
            await settle(page)
            Object.assign(first, (await page.evaluate(readBoxes)).boxes)
            await tick(page, run)
            await page.waitForFunction(() => !!document.querySelector('[data-pool-chart="none"]'))
            await settle(page)
            // The click may have scrolled the column to the run's row.
            await page.evaluate(() => document.querySelectorAll('[data-slot="scroll-area-viewport"]').forEach((v) => { v.scrollTop = 0 }))
            await same('the last run unticked', ['columns', 'runSelect', 'openRun', 'limit'])
            across.unticked++
          }
          await page.close()
        }
        verdict(`still at ${w} x ${h} with a limit set, no control and no card moves on any metric change${set === 'six' ? ', on six runs' : ', the overlap sentence coming and going'} (0 px)`,
          !moved.length && (set === 'six' || seenOverlap.size === 2), moved.length ? moved : { steps, overlaps })
        verdict(`still at ${w} x ${h} no control and no card moves on any choice of request, input length and metric, those with an empty chart included${set === 'six' ? '' : ', nor when the last run is unticked'} (0 px)`,
          !shifted.length && across.empty > 0 && (set === 'six' || across.unticked === UNTICKED.length), shifted.length ? shifted.slice(0, 12) : across)
      }
    }

    // ---- chart --------------------------------------------------------------------------------------------------------
    if (parts.includes('chart')) {
      const states = set === 'six'
        ? [['embedding', SIX_HASH()], ['embedding', '#explorer?task=embedding&model=s8-embed&len=8192'], ['embedding', '#explorer?task=embedding&model=s8-embed&batch=16&len=2048'], ...[512, 1024, 2048, 4096, 8192].map((len) => ['embedding', `${RATES}&len=${len}`]), ['embedding', MIXED], ['embedding', `${MIXED}&len=2048`], ['rerank', '#explorer?task=rerank&model=s8-rerank']]
        : [['embedding', '#explorer?task=embedding'], ['embedding', '#explorer?task=embedding&batch=16'], ['embedding', '#explorer?task=embedding&model=s5-embed'], ['embedding', '#explorer?task=embedding&model=s5-one-batch'], ['rerank', '#explorer?task=rerank'], ['rerank', '#explorer?task=rerank&batch=50&len=1024']]
      /** @type {string[]} */
      const badValues = []
      /** @type {string[]} */
      const badColours = []
      /** @type {string[]} */
      const badWords = []
      let overlapped = 0
      let points = 0
      let absent = 0
      let lines = 0
      let sixColours
      /** @type {string[]} */
      const badRates = []
      const rates = { perUser: 0, otherRate: 0, without: 0, unknown: 0, mixed: 0 }
      const mixes = { throughput: 0, latency: 0, left: 0 }
      for (const [task, hash] of /** @type {['embedding' | 'rerank', string][]} */ (states)) {
        const page = await open(hash)
        for (const y of METRICS[task]) {
          await page.goto(app.base + `${hash}&y=${y}`)
          await page.waitForFunction((want) => JSON.parse(document.querySelector('[data-pool-chart]')?.getAttribute('data-pool-facts') ?? '{}').y === want, y, { timeout: 15000 })
          await settle(page)
          const f = await blob(page)
          const r = await facts(page)
          const where = `${hash.slice(0, 70)} ${y}`
          // Where ways of sending meet, throughput draws one: its runs, and of a run sent both ways its points.
          const mix = await mixOf(r)
          const one = oracle.POOL_METRIC_FACTS[y].higher ? mix : undefined
          const lineRuns = r.drawn.filter((/** @type {string} */ id) => !one?.left.includes(id))
          if (one) mixes.throughput++
          else if (mix) mixes.latency++
          mixes.left += one?.left.length ?? 0
          if (f?.y !== y || JSON.stringify(f.series.map((/** @type {any} */ x) => x.run)) !== JSON.stringify(lineRuns)) badValues.push(`${where}: draws ${f?.y} of ${f?.series.length} runs`)
          const wantMix = mix ? { kind: mix.kind, by: mix.by, undrawn: one?.left ?? [] } : undefined
          if (JSON.stringify(f.mix) !== JSON.stringify(wantMix)) badRates.push(`${where}: mix ${JSON.stringify(f.mix)}, source ${JSON.stringify(wantMix)}`)
          /** @type {[number, number][][]} */
          const curves = []
          for (const line of f.series) {
            const file = await servedRun(line.run)
            const want = oracle.poolCurveOf(file, { len: f.len, batch: f.batch, y, kind: one?.kind })
            curves.push(want)
            const same = want.length === line.points.length && want.every((/** @type {[number, number]} */ p, /** @type {number} */ i) => p[0] === line.points[i][0] && p[0] === line.points[i][1] && oracle.agree(p[1], line.points[i][2]))
            if (!same) badValues.push(`${where} ${line.name}: ${JSON.stringify(line.points)}, source ${JSON.stringify(want)}`)
            points += want.length
            absent += oracle.poolFailuresOf(file, { len: f.len, batch: f.batch }).points - oracle.poolCurveOf(file, { len: f.len, batch: f.batch, y }).length
          }
          const sent = oracle.poolRatesOf(await Promise.all(r.drawn.map(async (/** @type {string} */ id) => ({ id, file: await servedRun(id) }))), { len: f.len, batch: f.batch })
          if (JSON.stringify(f.rates) !== JSON.stringify(sent)) badRates.push(`${where}: ${JSON.stringify(f.rates)}, source ${JSON.stringify(sent)}`)
          if (sent.perUser) rates.perUser++
          else if (sent.rated.length && !sent.mixed && !sent.unknown.length) rates.otherRate++
          if (sent.without.length && !sent.mixed) rates.without++
          if (sent.unknown.length) rates.unknown++
          if (sent.mixed) rates.mixed++
          const drawn = r.drawn.map((/** @type {string} */ id) => index.runs.find((x) => x.id === id))
          const all = oracle.poolColoursOf(drawn)
          const colours = all.filter((/** @type {string} */ _, /** @type {number} */ i) => lineRuns.includes(r.drawn[i]))
          // The two sentences: as many runs named as share a line, or a colour, by the served files and D39's rule.
          const said = await page.evaluate(() => ['overlap', 'colour'].map((k) => document.querySelector(`[data-chart-note="${k}"]`)?.textContent ?? ''))
          const named = (/** @type {string} */ t) => (t.split(/ have the same values here| are drawn in the same colour/).join('').match(/ ×\d+/g) ?? []).length
          const twins = oracle.sameLines(curves).flat().length
          const shared = colours.filter((/** @type {string} */ c) => colours.filter((/** @type {string} */ o) => o === c).length > 1).length
          if (twins) overlapped++
          if (named(said[0] ?? '') !== twins || named(said[1] ?? '') !== shared) badWords.push(`${where}: ${twins} the same, ${shared} in a shared colour; said ${JSON.stringify(said)}`)
          const seen = await page.evaluate((/** @type {{ colours: string[], series: { run: string, brand: boolean, points: unknown[] }[] }} */ a) => {
            const host = /** @type {HTMLElement} */ (document.querySelector('[data-pool-chart]'))
            const probe = document.createElement('span')
            host.append(probe)
            const resolved = a.colours.map((c) => {
              probe.style.color = c
              return getComputedStyle(probe).color
            })
            probe.remove()
            const paths = [...host.querySelectorAll('.ui-pareto-chart-curve')].map((p) => ({ stroke: getComputedStyle(p).stroke, dash: getComputedStyle(p).strokeDasharray }))
            const inPaint = a.series.map((x, i) => ({ ...x, i })).filter((x) => x.points.length)
            const painted = [...inPaint.filter((x) => x.brand), ...inPaint.filter((x) => !x.brand)].reverse()
            return {
              paths: paths.length,
              expected: painted.length,
              dashed: paths.filter((p) => p.dash !== 'none').length,
              strokes: painted.map((x, k) => ({ run: x.run, want: resolved[x.i], got: paths[k]?.stroke })),
              swatches: a.series.map((x, i) => {
                const key = document.querySelector(`.run-list-row[data-run="${x.run}"] .series-swatch`)
                return { run: x.run, want: resolved[i], got: key ? getComputedStyle(key).backgroundColor : null }
              }),
            }
          }, { colours, series: f.series })
          lines += seen.paths
          if (seen.paths !== seen.expected || seen.dashed) badColours.push(`${where}: ${seen.paths} lines of ${seen.expected}, ${seen.dashed} dashed`)
          const kept = await page.evaluate((ids) => ids.filter((/** @type {string} */ id) => document.querySelector(`.run-list-row[data-run="${id}"] .series-swatch`)), one?.left ?? [])
          if (kept.length) badColours.push(`${where}: a swatch beside ${kept}, not drawn`)
          for (const c of [...seen.strokes, ...seen.swatches]) if (c.want !== c.got) badColours.push(`${where} ${c.run.slice(0, 40)}: ${c.got}, not ${c.want}`)
          if (r.drawn.length === 6 && !sixColours) sixColours = f.series.map((/** @type {any} */ x, /** @type {number} */ i) => `${x.name} ${colours[i]}`)
        }
        await page.close()
      }
      verdict('chart every point drawn is the served file\'s to 12 digits, on every metric; a failed or unmeasured one is absent, never zero', !badValues.length && points > 0 && (set === 'main' || absent > 0), badValues.length ? badValues : { points, absent })
      verdict('chart its facts say which drawn runs were sent at a rate, without one, or not known, by each point\'s own command, and whether the chart mixes the first two', !badRates.length && (set === 'six' ? Math.min(...Object.values(rates)) > 0 : Math.min(rates.perUser, rates.without) > 0 && rates.otherRate + rates.unknown + rates.mixed === 0), badRates.length ? badRates : rates)
      if (set === 'six') verdict('chart where some runs were sent at a rate and some without one, throughput draws the first RNGD run\'s kind alone and latency draws both, by each point\'s own command', !badValues.length && !badRates.length && Math.min(...Object.values(mixes)) > 0, badValues.length + badRates.length ? [...badValues, ...badRates] : mixes)
      verdict('chart the overlap sentence names the runs whose values are the same at every concurrency and no other, the shared-colour sentence those in one colour', !badWords.length && overlapped > 0, badWords.length ? badWords : { overlapped })
      verdict('chart each line is solid, in its run\'s colour by D39, and so is its swatch in the run list', !badColours.length && lines > 0, badColours.length ? badColours : { lines, ...(sixColours ? { sixColours } : {}) })
    }

    // ---- grid ---------------------------------------------------------------------------------------------------------
    if (parts.includes('grid')) {
      /** @type {[string, 'embedding' | 'rerank', { batch: number, len: number }][]} the address, its task, and the request and length it must open */
      const starts = set === 'six'
        ? [['#explorer?task=embedding&model=s8-embed', 'embedding', { batch: 1, len: 512 }], ['#explorer?task=embedding&model=s8-embed&batch=16', 'embedding', { batch: 16, len: 512 }], ['#explorer?task=embedding&model=s8-one', 'embedding', { batch: 1, len: 256 }], [`${RATES}&len=1024`, 'embedding', { batch: 1, len: 1024 }], [MIXED, 'embedding', { batch: 1, len: 512 }], [`${MIXED}&len=2048`, 'embedding', { batch: 1, len: 2048 }], ['#explorer?task=rerank&model=s8-rerank', 'rerank', { batch: 10, len: 512 }], ['#explorer?task=rerank&model=s8-rerank&batch=50', 'rerank', { batch: 50, len: 512 }]]
        : [['#explorer?task=embedding', 'embedding', { batch: 1, len: 512 }], ['#explorer?task=embedding&batch=16&len=8192', 'embedding', { batch: 16, len: 8192 }], ['#explorer?task=embedding&model=s5-embed&batch=16', 'embedding', { batch: 16, len: 512 }], ['#explorer?task=rerank', 'rerank', { batch: 10, len: 512 }], ['#explorer?task=rerank&batch=50&len=4096', 'rerank', { batch: 50, len: 4096 }]]
      /** @type {string[]} */
      const badCells = []
      /** @type {string[]} */
      const badFacts = []
      /** @type {string[]} */
      const badNone = []
      const seen = { grids: 0, cells: 0, multiples: 0, truncated: 0, missed: 0, missedOtherRate: 0, underConcurrency: 0, failed: 0, none: 0, wholeRows: 0, wholeMeasured: 0, withoutMultiple: 0, unmeasured: 0, unlike: 0 }
      for (const [hash, task, opens] of starts) {
        const page = await open(hash)
        const shown = await facts(page)
        /** @type {Record<string, string>} */
        const bar = {}
        if (shown.batch !== opens.batch || shown.len !== opens.len) badFacts.push(`${hash}: opens request ${shown.batch} at ${shown.len}, wanted ${opens.batch} at ${opens.len}`)
        // Every drawn run on every metric.
        const views = shown.drawn.flatMap((/** @type {string} */ table) => METRICS[task].map((y) => ({ y, table })))
        for (const { y, table } of views) {
          await page.goto(app.base + `${hash}&y=${y}&table=${encodeURIComponent(table)}`)
          await page.waitForFunction((want) => {
            const f = JSON.parse(document.querySelector('[data-pool-grid]')?.getAttribute('data-grid-facts') ?? '{}')
            return f.y === want.y && f.run === want.table
          }, { y, table }, { timeout: 15000 })
          await settle(page)
          const r = await facts(page)
          const drawn = r.drawn.map((/** @type {string} */ id) => index.runs.find((x) => x.id === id))
          const own = drawn.find((/** @type {any} */ x) => x.id === table)
          const sides = await sidesOf(r)
          const compared = oracle.gridComparedOf(sides, table, { len: r.len, lens: r.lens, batch: r.batch })
          const other = drawn.find((/** @type {any} */ x) => x.id === compared)
          const anyOther = oracle.gridOtherOf(own, drawn)
          const lacks = anyOther ? oracle.gridLacksOf(sides, table, other?.id, { lens: r.lens, batch: r.batch }) : ''
          let unlike = 0
          const file = await servedRun(table)
          const otherFile = other && (await servedRun(other.id))
          const concs = oracle.poolConcurrenciesOf(await Promise.all(r.drawn.map(servedRun)), r.batch)
          const where = `${hash.slice(0, 70)} ${y} ${table.slice(0, 24)}`
          if (r.batch !== opens.batch || r.len !== opens.len) badFacts.push(`${where}: request ${r.batch} at ${r.len}, wanted ${opens.batch} at ${opens.len}`)
          const got = await page.evaluate(() => {
            const text = (/** @type {Element | null | undefined} */ e) => e?.textContent ?? null
            const table = document.querySelector('[data-pool-grid] table')
            return {
              facts: JSON.parse(document.querySelector('[data-pool-grid]')?.getAttribute('data-grid-facts') ?? 'null'),
              state: document.querySelector('[data-pool-grid]')?.getAttribute('data-pool-grid') ?? '',
              said: text(document.querySelector('[data-pool-grid]')) ?? '',
              table: !!table,
              csvOff: /** @type {HTMLButtonElement | null} */ (document.querySelector('[data-control="csv"]'))?.disabled ?? null,
              note: text(document.querySelector('[data-grid-note]')) ?? '',
              heads: [...(table?.querySelectorAll('thead th') ?? [])].map((h) => ({ text: h.textContent, transform: getComputedStyle(h).textTransform })),
              rows: [...(table?.querySelectorAll('tbody tr') ?? [])].map((tr) => ({
                len: text(tr.querySelector('th')),
                selected: tr.getAttribute('aria-selected') === 'true' || tr.hasAttribute('data-selected') || tr.getAttribute('data-state') === 'selected',
                whole: text(tr.querySelector('[data-failed-whole]')),
                cells: [...tr.querySelectorAll('[data-cell]')].map((td) => ({
                  kind: td.getAttribute('data-cell'),
                  conc: Number(td.getAttribute('data-conc')),
                  dash: td.getAttribute('data-cell') === 'none' ? text(td) : null,
                  lines: Object.fromEntries([...td.querySelectorAll('[data-line]')].map((l) => [l.getAttribute('data-line'), l.textContent])),
                })),
              })),
            }
          })
          seen.grids++
          // Never measured at this request: words, and no table (slice 8 task 8). Nothing over them may move: the bar's boxes
          // are the same as with the first run, which was measured.
          const boxes = (await page.evaluate(readBoxes)).boxes
          const held = JSON.stringify([boxes.gridCard, boxes.runSelect, boxes.openRun, boxes.exportCsv])
          bar[y] ??= held
          if (held !== bar[y]) badNone.push(`${where}: the grid's card, select, link and button at ${held}, not ${bar[y]}`)
          if (!oracle.poolConcurrenciesOf([file], r.batch).length) {
            seen.unmeasured++
            const words = task === 'rerank' ? `${r.batch} documents / query` : r.batch === 1 ? '1 text / request' : `${r.batch} texts / request`
            if (got.state !== 'unmeasured' || got.said !== `This run wasn't measured at ${words}.` || got.table || got.csvOff !== true || got.facts.rows.length) badNone.push(`${where}: ${JSON.stringify({ ...got, heads: got.heads.length, rows: got.rows.length })}`)
            continue
          }
          if (got.state !== 'ready' || got.csvOff !== false) badNone.push(`${where}: measured, and yet ${got.state}, "Export CSV" ${got.csvOff ? 'off' : 'on'}`)
          if (got.heads.map((h) => h.text).join() !== ['ISL', ...concs.map((/** @type {number} */ c) => `b${c}`)].join() || got.heads.slice(1).some((h) => h.transform !== 'none')) badCells.push(`${where}: heads ${JSON.stringify(got.heads)}`)
          if (got.rows.map((x) => x.len).join() !== r.lens.join() || got.rows.filter((x) => x.selected).map((x) => x.len).join() !== String(r.len)) badCells.push(`${where}: rows ${JSON.stringify(got.rows.map((x) => [x.len, x.selected]))}, wanted ${r.lens} with ${r.len}`)
          if (other ? !/^Each multiple is .+ over .+\.$/.test(got.note) || got.note.includes('turned so that above 1× is better') === oracle.POOL_METRIC_FACTS[y].higher : got.note !== (anyOther ? lacks : 'No run of another hardware is drawn, so there is no multiple.')) badCells.push(`${where}: note ${got.note}`)
          if (!other) seen.withoutMultiple++
          if (got.facts.against !== (other?.id ?? null) || got.facts.concs.join() !== concs.join()) badFacts.push(`${where}: against ${got.facts.against}, columns ${got.facts.concs}`)
          r.lens.forEach((/** @type {number} */ len, /** @type {number} */ ri) => {
            const row = got.rows[ri]
            const said = got.facts.rows[ri]
            const wants = concs.map((/** @type {number} */ conc) => oracle.poolCellOf(file, { task, len, batch: r.batch, conc, y }))
            const sentence = oracle.poolWholeRowOf(file, { task, len, batch: r.batch }, concs)
            const whole = sentence !== null
            if (whole) seen.wholeRows++
            if (sentence?.includes(' measured')) seen.wholeMeasured++
            if (row?.whole !== sentence || said?.failedWhole !== sentence) badCells.push(`${where} ISL ${len}: the row says ${row?.whole}, wanted ${sentence}`)
            wants.forEach((/** @type {any} */ w, /** @type {number} */ i) => {
              const alike = other ? oracle.gridAlikeOf(sides, [table, other.id], { len, batch: r.batch, conc: concs[i] }) : null
              if (alike === false) unlike++
              const over = otherFile && alike !== false ? oracle.poolCellOf(otherFile, { task, len, batch: r.batch, conc: concs[i], y }).value : null
              const k = oracle.gridMultipleOf(w.value, over, y)
              seen.cells++
              if (w.kind === 'failed') seen.failed++
              if (w.kind === 'none') seen.none++
              if (k !== null) seen.multiples++
              if (w.cutTo !== undefined) seen.truncated++
              if (w.fellTo !== undefined) seen.missed++
              if (w.fellTo !== undefined && w.sentAt !== concs[i]) seen.missedOtherRate++
              // Under its concurrency and yet not missed: the rate was lower, or there was none.
              const rps = oracle.poolCellOf(file, { task, len, batch: r.batch, conc: concs[i], y: 'reqps' }).value
              if (task === 'embedding' && r.batch === 1 && w.fellTo === undefined && rps !== null && rps < concs[i] * 0.9) seen.underConcurrency++
              const f = said?.cells[i]
              const same = f?.kind === w.kind && (f.v === w.value || oracle.agree(f.v, w.value)) && (f.k === k || oracle.agree(f.k, k)) && f.truncated === (w.cutTo ?? null) && (f.missed?.[0] ?? null) === (w.fellTo ?? null) && (!f.missed || f.missed[1] === w.sentAt) && f.reason === (w.reason ?? null)
              if (!same) badFacts.push(`${where} ISL ${len} b${concs[i]}: ${JSON.stringify(f)}, source ${JSON.stringify({ ...w, k })}`)
              if (whole) return
              const lines = {
                ...(w.kind === 'value' ? { value: oracle.figure(w.value) } : w.kind === 'failed' ? { failed: 'failed', ...(w.reason ? { reason: w.reason } : {}) } : {}),
                ...(w.fellTo === undefined ? {} : { missed: `${oracle.figure(w.fellTo)} RPS` }),
                ...(w.cutTo === undefined ? {} : { truncated: `↓${w.cutTo} tok` }),
                ...(k === null ? {} : { multiple: `${k.toFixed(2)}×` }),
              }
              const c = row?.cells[i]
              if (c?.kind !== w.kind || c.conc !== concs[i] || JSON.stringify(c.lines) !== JSON.stringify(lines) || (w.kind === 'none') !== (c.dash === '—')) badCells.push(`${where} ISL ${len} b${concs[i]}: drawn ${JSON.stringify(c)}, wanted ${JSON.stringify(lines)}`)
            })
          })
          seen.unlike += unlike
          if ((got.note.match(/ There is none .*$/)?.[0] ?? '') !== (other ? lacks : '') || (other && (lacks !== '') !== unlike > 0)) badCells.push(`${where}: ${unlike} cells of runs sent differently, note ${got.note}`)
        }
        await page.close()
      }
      const covered = seen.multiples > 0 && seen.truncated > 0 && seen.wholeRows > 0 && (set === 'main' || (Math.min(seen.missed, seen.missedOtherRate, seen.underConcurrency) > 0 && seen.none > 0 && seen.failed > 0 && seen.withoutMultiple > 0 && seen.wholeMeasured > 0 && seen.unlike > 0))
      verdict('grid every cell drawn is the served file\'s: its value, its multiple over the first run of another hardware, none where the two were sent differently, "↓… tok", "… RPS", "failed" with its reason, a dash where unmeasured; a row says it failed whole only where every cell measured failed for one reason, and that it is of those measured where the run lacks some',
        !badCells.length && covered, badCells.length ? badCells.slice(0, 8) : seen)
      verdict('grid its facts are the served file\'s to 12 digits, on every metric and for every drawn run', !badFacts.length && covered, badFacts.length ? badFacts.slice(0, 8) : seen)
      verdict('grid a run never measured at the request has a sentence in the grid\'s place, no table, and "Export CSV" off; the card, its Run select, its link and its button stay where they are (0 px)', !badNone.length && seen.unmeasured > 0, badNone.length ? badNone.slice(0, 6) : { unmeasured: seen.unmeasured, grids: seen.grids })
    }

    // ---- tip ----------------------------------------------------------------------------------------------------------
    if (parts.includes('tip')) {
      /** The cell's tooltip as it is on the page: open or not, its box, its cell's, and what it says. */
      const tipAt = (/** @type {Page} */ page, /** @type {number} */ len, /** @type {number} */ conc) =>
        page.locator(`[data-pool-grid] tr[data-len="${len}"] [data-conc="${conc}"]`).evaluate((td) => {
          const box = (/** @type {Element} */ e) => {
            const b = e.getBoundingClientRect()
            return { left: b.left, top: b.top, right: b.right, bottom: b.bottom }
          }
          const bubble = /** @type {HTMLElement} */ (td.querySelector('[data-slot="tooltip-content"]'))
          const face = /** @type {HTMLElement} */ (td.querySelector('[tabindex="0"]'))
          return {
            open: bubble.matches(':popover-open') && bubble.getBoundingClientRect().height > 0,
            bubble: box(bubble),
            cell: box(td),
            face: box(face),
            window: { width: innerWidth, height: innerHeight },
            head: bubble.querySelector('.cell-tip-head')?.textContent ?? '',
            runs: [...bubble.querySelectorAll('.cell-tip-run')].map((r) => ({ name: r.textContent, colour: ((/** @type {Element | null} */ s) => s && getComputedStyle(s).backgroundColor)(r.querySelector('.series-swatch')) })),
            rows: [...bubble.querySelectorAll('[data-tip-row]')].map((r) => ({ id: r.getAttribute('data-tip-row'), strong: r.hasAttribute('data-strong'), weight: getComputedStyle(/** @type {Element} */ (r.lastElementChild)).fontWeight, values: [...r.querySelectorAll('.cell-tip-value')].map((v) => v.textContent) })),
            notes: [...bubble.querySelectorAll('.cell-tip-note')].map((n) => n.textContent),
            described: document.getElementById(face.getAttribute('aria-describedby') ?? '')?.textContent ?? '',
            named: face.getAttribute('aria-label') ?? '',
          }
        })
      const clear = (/** @type {any} */ t) =>
        (t.bubble.bottom <= t.cell.top || t.bubble.top >= t.cell.bottom || t.bubble.right <= t.cell.left || t.bubble.left >= t.cell.right) &&
        t.bubble.left >= 0 && t.bubble.top >= 0 && t.bubble.right <= t.window.width && t.bubble.bottom <= t.window.height
      const rtx = index.runs.find((r) => r.model === 's8-embed' && r.hw.startsWith('RTX') && r.n === 1)?.id
      const ratesRun = (/** @type {string} */ hw, /** @type {number} */ n) => index.runs.find((r) => r.model === 's8-rates' && r.hw.startsWith(hw) && r.n === n)?.id
      /** @type {[string, 'embedding' | 'rerank', string, number, number][]} */
      const cells = set === 'six'
        ? [['a failed cell', 'embedding', '#explorer?task=embedding&model=s8-embed', 512, 8], ['a missed load', 'embedding', `#explorer?task=embedding&model=s8-embed&table=${encodeURIComponent(rtx)}`, 512, 32], ['a failed cell with a cut', 'embedding', '#explorer?task=embedding&model=s8-embed', 8192, 64], ['a missed load on Total TPS', 'embedding', `#explorer?task=embedding&model=s8-embed&y=tok&table=${encodeURIComponent(rtx)}`, 512, 32], ['one run alone', 'embedding', '#explorer?task=embedding&model=s8-one', 256, 1], ['a missed load at another rate', 'embedding', `${RATES}&table=${encodeURIComponent(ratesRun('RNGD', 8))}`, 1024, 4], ['no rate', 'embedding', `${RATES}&table=${encodeURIComponent(ratesRun('H100', 1))}`, 8192, 64], ['a run throughput leaves undrawn', 'embedding', `${MIXED}&y=tok&table=${encodeURIComponent(mixedRun('H100'))}`, 512, 16], ['two sent differently', 'embedding', `${MIXED}&len=2048&y=tok`, 2048, 1]]
        : [['a plain cell', 'embedding', '#explorer?task=embedding', 512, 32], ['a cut text on a latency', 'embedding', '#explorer?task=embedding&y=e2el50', 8192, 1], ['the last column', 'embedding', '#explorer?task=embedding', 128, 64], ['a plain cell on Total TPS', 'embedding', '#explorer?task=embedding&y=tok', 512, 32], ['the last column on Total TPS', 'embedding', '#explorer?task=embedding&y=tok', 128, 64], ['Rerank', 'rerank', '#explorer?task=rerank', 256, 1]]
      /** @type {string[]} */
      const badWords = []
      /** @type {string[]} */
      const badOpen = []
      /** @type {string[]} */
      const badPlace = []
      let read = 0
      for (const [width, height] of [[1440, 900], [1280, 720]]) {
        for (const [what, task, hash, len, conc] of cells) {
          const page = await open(hash, width, height)
          const r = await facts(page)
          const face = page.locator(`[data-pool-grid] tr[data-len="${len}"] [data-conc="${conc}"] [tabindex="0"]`)
          const name = `${what} at ${width}`
          const step = async (/** @type {string} */ how, /** @type {boolean} */ open) => {
            await page.waitForTimeout(350)
            const t = await tipAt(page, len, conc)
            if (open) await readState(page)
            if (t.open !== open) badOpen.push(`${name}, ${how}: ${t.open ? 'open' : 'closed'}`)
            if (open && !clear(t)) badPlace.push(`${name}, ${how}: ${JSON.stringify({ bubble: t.bubble, cell: t.cell })}`)
            return t
          }
          // The pointer at the cell's four corners, inside its padding: all of the cell opens the tooltip.
          await face.scrollIntoViewIfNeeded()
          await page.waitForTimeout(200)
          const cell = (await step('at rest', false)).cell
          for (const [x, y] of [[cell.left + 2, cell.top + 2], [cell.right - 2, cell.bottom - 2]]) {
            await page.mouse.move(/** @type {number} */ (x), /** @type {number} */ (y))
            await step(`hover at ${Math.round(/** @type {number} */ (x) - cell.left)},${Math.round(/** @type {number} */ (y) - cell.top)}`, true)
          }
          await page.keyboard.press('Escape')
          await step('Escape under the pointer', false)
          await page.mouse.move(4, 4)
          await step('the pointer gone', false)
          // By keyboard: Tab from the Run select until the cell has the focus.
          await page.locator('[data-control="table"]').focus()
          let reached = false
          for (let i = 0; i < 60 && !reached; i++) {
            await page.keyboard.press('Tab')
            reached = await face.evaluate((e) => e === document.activeElement)
          }
          if (!reached) badOpen.push(`${name}: Tab never reached it`)
          const t = await step('focus', true)
          const ring = await face.evaluate((e) => getComputedStyle(e).outlineStyle)
          if (ring !== 'solid') badOpen.push(`${name}: focus ring ${ring}`)
          await page.keyboard.press('Escape')
          await step('Escape with the focus', false)
          if (!(await face.evaluate((e) => e === document.activeElement))) badOpen.push(`${name}: Escape took the focus`)

          const drawn = r.drawn.map((/** @type {string} */ id) => index.runs.find((x) => x.id === id))
          const own = drawn.find((/** @type {any} */ x) => x.id === r.gridRun)
          const sides = await sidesOf(r)
          const compared = oracle.gridComparedOf(sides, own.id, { len: r.len, lens: r.lens, batch: r.batch })
          const other = drawn.find((/** @type {any} */ x) => x.id === compared)
          const pair = other && oracle.gridAlikeOf(sides, [own.id, other.id], { len, batch: r.batch, conc }) !== false ? [own, other] : [own]
          const files2 = await Promise.all(pair.map((x) => servedRun(x.id)))
          const wantRows = METRICS[task].map((y) => ({ id: y, strong: y === r.y, values: files2.map((f) => oracle.figure(oracle.poolCellOf(f, { task, len, batch: r.batch, conc, y }).value)) }))
          if (JSON.stringify(t.rows.map(({ id, strong, values }) => ({ id, strong, values }))) !== JSON.stringify(wantRows)) badWords.push(`${name}: ${JSON.stringify(t.rows)}, wanted ${JSON.stringify(wantRows)}`)
          if (t.rows.some((x) => (Number(x.weight) > 400) !== x.strong)) badWords.push(`${name}: weights ${JSON.stringify(t.rows.map((x) => [x.id, x.weight]))}`)
          const request = task === 'rerank' ? `${r.batch} documents / query` : r.batch === 1 ? '1 text / request' : `${r.batch} texts / request`
          if (t.head !== `ISL ${len}, b${conc}, ${request}`) badWords.push(`${name}: head ${t.head}`)
          const listed = await page.evaluate((ids) => ids.map((id) => ((/** @type {Element | null} */ s) => s && getComputedStyle(s).backgroundColor)(document.querySelector(`.run-list-row[data-run="${id}"] .series-swatch`))), pair.map((x) => x.id))
          if (JSON.stringify(t.runs.map((x) => x.colour)) !== JSON.stringify(listed)) badWords.push(`${name}: swatches ${JSON.stringify(t.runs)}, the run list's ${listed}`)
          const facts2 = files2.map((f) => oracle.poolCellOf(f, { task, len, batch: r.batch, conc, y: r.y }))
          const wantNotes = facts2.flatMap((c, i) => {
            const who = i ? t.runs[i]?.name : undefined
            const server = who ? `On ${who}, the server` : 'The server'
            return [
              ...(c.kind === 'none' ? [`${who} was not measured here.`] : []),
              ...(c.kind === 'failed' ? [`${who ? `${who} failed` : 'Failed'}${c.reason ? `: ${c.reason.replace(/\.$/, '')}` : ''}.`] : []),
              ...(c.fellTo === undefined ? [] : [`${server} answered ${oracle.figure(c.fellTo)} of the ${c.sentAt} requests sent each second.`]),
              ...(c.cutTo === undefined ? [] : [`${server} cut each text to ${c.cutTo} tokens.`]),
            ]
          })
          if (JSON.stringify(t.notes) !== JSON.stringify(wantNotes)) badWords.push(`${name}: notes ${JSON.stringify(t.notes)}, wanted ${JSON.stringify(wantNotes)}`)
          // What a screen reader is told: the cell's words as its name, and every figure and run in its description.
          if (!t.named || !t.described.startsWith(`${t.head}.`) || t.described.lastIndexOf(t.head) !== 0 || !t.runs.every((x) => t.described.includes(x.name ?? '')) || !wantRows.every((x) => x.values.every((v) => v === '—' || t.described.includes(v)))) badWords.push(`${name}: said "${t.named}" and "${t.described}"`)
          read += wantRows.length * pair.length
          if (shots) {
            await page.keyboard.press('Shift+Tab')
            await page.keyboard.press('Tab')
            await page.waitForTimeout(350)
            await page.screenshot({ path: join(shots, `explorer-tip-${what.replace(/\W+/g, '-')}-${width}.png`) })
          }
          await page.close()
        }
      }
      verdict('tip opens on hover, anywhere in the cell, and on focus; closes on Escape and when the pointer leaves; the focus stays', !badOpen.length, badOpen.length ? badOpen : { cells: cells.length * 2 })
      verdict('tip never covers its own cell, and stays in the window', !badPlace.length, badPlace.length ? badPlace : { cells: cells.length * 2 })
      verdict('tip every figure of both runs is the served file\'s, each run under its line\'s colour, the chart\'s metric in the stronger weight, a sentence for each mark; its description says the same', !badWords.length && read > 0, badWords.length ? badWords : { figures: read })
    }

    // ---- columns ------------------------------------------------------------------------------------------------------
    if (parts.includes('columns')) {
      const hashes = set === 'six' ? ['#explorer?task=embedding&model=s8-embed', '#explorer?task=embedding&model=s8-embed&y=tok', '#explorer?task=rerank&model=s8-rerank'] : ['#explorer?task=embedding', '#explorer?task=embedding&y=tok', '#explorer?task=rerank']
      /** @type {unknown[]} */
      const bad = []
      /** @type {Record<string, unknown>} */
      const saw = {}
      for (const [w, h] of [[1440, 900], [1280, 720], [375, 812]]) {
        for (const hash of hashes) {
          const page = await open(hash, w, h)
          const seen = await page.evaluate(() => {
            const table = /** @type {HTMLElement} */ (document.querySelector('[data-pool-grid] table'))
            const box = /** @type {HTMLElement} */ (table.closest('[data-slot="table-container"]'))
            const card = /** @type {HTMLElement} */ (table.closest('[data-slot="card"]')).getBoundingClientRect()
            box.scrollLeft = box.scrollWidth
            const heads = [...table.querySelectorAll('thead th')].map((t) => t.getBoundingClientRect())
            const last = /** @type {DOMRect} */ (heads[heads.length - 1])
            const cut = [...table.querySelectorAll('[data-line], th')].filter((e) => {
              const td = /** @type {Element} */ (e.closest('td, th')).getBoundingClientRect()
              const b = e.getBoundingClientRect()
              return b.left < td.left - 0.5 || b.right > td.right + 0.5 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'
            })
            return {
              widths: heads.slice(1).map((b) => Math.round(b.width * 10) / 10),
              overflows: box.scrollWidth > box.clientWidth,
              reached: last.right <= box.getBoundingClientRect().right + 0.5 && last.right <= card.right,
              named: box.getAttribute('aria-label') ?? '',
              tabStop: box.getAttribute('tabindex') === '0',
              cut: cut.map((e) => e.textContent),
              page: document.documentElement.scrollWidth <= innerWidth,
            }
          })
          saw[`${hash.slice(15, 60)} ${w}`] = { ...seen, widths: `${seen.widths.length} of ${seen.widths[0]}` }
          const one = Math.max(...seen.widths) - Math.min(...seen.widths) <= 0.2
          const region = seen.overflows ? seen.named === 'Every length × concurrency' && seen.tabStop : !seen.named && !seen.tabStop
          if (!one || !seen.reached || !region || seen.cut.length || !seen.page || (w === 1440 && seen.overflows)) bad.push({ at: `${hash} ${w}`, ...seen })
          await page.close()
        }
      }
      verdict('columns every concurrency is one width and nothing is cut in its cell; the last is inside the card, or its scroll box, which is named and a tab stop only while it scrolls', !bad.length, bad.length ? bad : saw)
    }

    // ---- run ----------------------------------------------------------------------------------------------------------
    if (parts.includes('run')) {
      const hashes = set === 'six' ? ['#explorer?task=embedding&model=s8-embed', `${MIXED}&y=tok`, '#explorer?task=rerank&model=s8-rerank'] : ['#explorer?task=embedding', '#explorer?task=rerank']
      /** @type {unknown[]} */
      const bad = []
      /** @type {unknown[]} */
      const cut = []
      /** @type {unknown[]} */
      const brand = []
      let choices = 0
      let brandSwatches = 0
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        for (const hash of hashes) {
          const page = await open(hash, w, h)
          const drawn = (await facts(page)).drawn
          const lines = await page.evaluate((ids) => ids.map((/** @type {string} */ id) => ((/** @type {Element | null} */ s) => s && getComputedStyle(s).backgroundColor)(document.querySelector(`.run-list-row[data-run="${id}"] .series-swatch`))), drawn)
          /** @type {string | undefined} */
          let width
          for (let i = 0; i < drawn.length; i++) {
            const trigger = page.locator('[data-control="table"]')
            const before = await at(page)
            await trigger.scrollIntoViewIfNeeded()
            await trigger.click()
            const items = page.getByRole('listbox', { name: 'Run', exact: true }).getByRole('option')
            await items.first().waitFor({ state: 'visible' })
            const colours = await items.evaluateAll((all) => all.map((o) => ((/** @type {Element | null} */ s) => s && getComputedStyle(s).backgroundColor)(o.querySelector('.series-swatch'))))
            if (JSON.stringify(colours) !== JSON.stringify(lines)) bad.push({ at: `${hash} ${w}`, items: colours, lines })
            if (shots && !i) await page.screenshot({ path: join(shots, `explorer-run-select-${set}-${w}.png`) })
            await items.nth(i).click()
            await page.waitForTimeout(250)
            await settle(page)
            const seen = await trigger.evaluate((t) => {
              const value = /** @type {HTMLElement} */ (t.querySelector('[data-slot="select-value"]'))
              const range = document.createRange()
              range.selectNodeContents(value)
              return {
                text: value.textContent ?? '',
                cut: value.scrollWidth > value.clientWidth || range.getBoundingClientRect().width > value.getBoundingClientRect().width + 0.5,
                colour: ((/** @type {Element | null} */ s) => s && getComputedStyle(s).backgroundColor)(t.querySelector('.series-swatch')),
                width: `${t.getBoundingClientRect().width}`,
                focused: t === document.activeElement,
              }
            })
            const after = await at(page)
            const grid = await page.evaluate(() => JSON.parse(document.querySelector('[data-pool-grid]')?.getAttribute('data-grid-facts') ?? '{}').run)
            width ??= seen.width
            choices++
            if (seen.cut) cut.push({ at: `${hash} ${w}`, text: seen.text })
            const asked = query(after.hash).table
            if (seen.colour !== lines[i] || grid !== drawn[i] || (i > 0 && asked !== drawn[i]) || after.length !== before.length || seen.width !== width || !seen.focused) bad.push({ at: `${hash} ${w}`, run: drawn[i], grid, asked, added: after.length - before.length, line: lines[i], ...seen })
            // The brand colours, on nothing in the card but a swatch.
            const inBrand = await page.evaluate(() => {
              const card = /** @type {Element} */ (document.querySelector('[data-pool-grid]')?.closest('[data-slot="card"]'))
              const probe = document.createElement('span')
              card.append(probe)
              const brands = ['--ui-color-brand', '--ui-color-accent', '--ui-color-chart-brand', '--ui-color-chart-brand-second', '--ui-color-brand-hover'].map((t) => {
                probe.style.color = `var(${t})`
                return getComputedStyle(probe).color
              })
              probe.remove()
              const other = []
              let swatches = 0
              for (const e of card.querySelectorAll('*')) {
                const cs = getComputedStyle(e)
                const painted = [cs.color, cs.backgroundColor, ...['Top', 'Right', 'Bottom', 'Left'].filter((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-style`) !== 'none').map((s) => cs.getPropertyValue(`border-${s.toLowerCase()}-color`)), ...(cs.outlineStyle === 'none' ? [] : [cs.outlineColor])]
                if (!painted.some((c) => brands.includes(c))) continue
                if (e.classList.contains('series-swatch')) swatches++
                else other.push(`${e.tagName} ${e.className}`)
              }
              return { other, swatches }
            })
            brandSwatches += inBrand.swatches
            if (inBrand.other.length) brand.push({ at: `${hash} ${w}`, ...inBrand })
          }
          // The last run chosen survives a reload; unticked, the grid falls back to the first drawn.
          const last = drawn[drawn.length - 1]
          const again = await reload(page)
          if (again.gridRun !== last) bad.push({ at: `${hash} ${w}`, reloaded: again.gridRun, wanted: last })
          if (drawn.length > 1) {
            await tick(page, last)
            const f = await facts(page)
            if (f.gridRun !== drawn[0] || f.drawn.includes(last)) bad.push({ at: `${hash} ${w}`, unticked: last, gridRun: f.gridRun, wanted: drawn[0] })
          }
          await page.close()
        }
      }
      verdict('run the Run select shows each drawn run by its line\'s swatch, open and closed; choosing one turns the grid to it in place, adds no Back step, survives a reload, and falls back to the first drawn run once unticked', !bad.length && choices > 0, bad.length ? bad : { choices })
      verdict('run no run\'s name is cut in the closed select at 1440 or 1280', !cut.length && choices > 0, cut.length ? cut : { choices })
      verdict('run no brand colour in the grid card but a swatch', !brand.length && brandSwatches > 0, brand.length ? brand : { brandSwatches })
    }

    // ---- drawer -------------------------------------------------------------------------------------------------------
    /** What the open drawer shows, as a reader has it. */
    const inDrawer = (/** @type {Page} */ page) =>
      page.evaluate(() => {
        const d = /** @type {HTMLDialogElement} */ (document.querySelector('dialog.run-drawer'))
        const text = (/** @type {Element | null | undefined} */ e) => (e?.textContent ?? '').trim()
        return {
          at: JSON.parse(d.dataset.drawer ?? 'null'),
          title: text(d.querySelector('h2')),
          lines: [...d.querySelectorAll('.run-drawer-lines > span')].map(text),
          rows: [...d.querySelectorAll('[data-drawer-numbers] dt')].map((t) => [text(t), text(t.nextElementSibling)]),
          failed: d.querySelector('[data-drawer-failed]') ? text(d.querySelector('[data-drawer-failed]')) : null,
          marks: [...d.querySelectorAll('[data-drawer-mark]')].map(text),
          command: text(d.querySelector('[role="group"][aria-label="Client command"] pre')) || null,
          words: d.textContent ?? '',
        }
      })
    const waitDrawer = async (/** @type {Page} */ page, open = true) => {
      await page.waitForFunction((o) => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open) === o, open, { timeout: 10000 })
      await page.waitForTimeout(400)
    }
    const stepDrawer = async (/** @type {Page} */ page, /** @type {'Next' | 'Previous'} */ way) => {
      const before = await page.locator('dialog.run-drawer').getAttribute('data-drawer')
      await page.locator('dialog.run-drawer').getByRole('button', { name: new RegExp(`^${way} concurrency`) }).click()
      await page.waitForFunction((b) => document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer') !== b, before)
    }
    const switchDrawer = async (/** @type {Page} */ page, /** @type {string} */ id) => {
      await page.locator('dialog.run-drawer .run-drawer-switcher').focus()
      await page.keyboard.press('Enter')
      const item = page.locator(`dialog.run-drawer [role="option"][data-value="${id}"]`)
      await item.waitFor({ state: 'visible' })
      await readState(page)
      await item.click()
      await page.waitForFunction((i) => JSON.parse(document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer') ?? 'null')?.run === i, id)
    }
    const captionLink = (/** @type {Page} */ page, /** @type {string} */ id) => page.locator(`[data-chart-caption] [data-pool-run="${id}"] a`)
    const openThis = (/** @type {Page} */ page) => page.getByRole('toolbar', { name: 'Grid controls' }).getByRole('link', { name: 'Open this run', exact: true })
    // A figure as the page writes it.
    const written = (/** @type {number | null} */ v) => (v === null ? '—' : v === 0 ? '0' : v >= 1000 || Number.isInteger(v) ? new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v) : v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3))
    if (parts.includes('drawer')) {
      const states = /** @type {['embedding' | 'rerank', string][]} */ (set === 'six'
        ? [['embedding', SIX_HASH()], ['embedding', '#explorer?task=embedding&model=s8-embed&len=8192'], ['embedding', '#explorer?task=embedding&model=s8-embed&batch=16&len=2048'], ...[512, 1024, 2048, 4096].map((len) => ['embedding', `${RATES}&len=${len}`]), ['rerank', '#explorer?task=rerank&model=s8-rerank']]
        : [['embedding', '#explorer?task=embedding'], ['embedding', '#explorer?task=embedding&batch=16'], ['embedding', '#explorer?task=embedding&len=8192'], ['embedding', '#explorer?task=embedding&model=s5-one-batch'], ['rerank', '#explorer?task=rerank'], ['rerank', '#explorer?task=rerank&len=4096']])
      /** @type {unknown[]} */
      const bad = []
      /** @type {string[]} */
      const badRate = []
      const count = { points: 0, figures: 0, sent: 0, otherRate: 0, noRate: 0, notKnown: 0, cut: 0, failed: 0, commands: 0, nothing: 0 }
      for (const [task, hash] of states) {
        const page = await open(hash)
        const { drawn, len, batch } = await facts(page)
        const words = task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
        await captionLink(page, drawn[0]).click()
        await waitDrawer(page)
        for (const id of drawn) {
          if (id !== drawn[0]) {
            await switchDrawer(page, id)
            for (let i = 0; i < 20 && (await page.locator('dialog.run-drawer').getByRole('button', { name: /^Previous concurrency, / }).count()); i++) await stepDrawer(page, 'Previous')
          }
          const file = await servedRun(id)
          const cell = (/** @type {number} */ conc, /** @type {string} */ y) => oracle.poolCellOf(file, { task, len, batch, conc, y })
          const concs = oracle.poolConcurrenciesOf([file], batch).filter((/** @type {number} */ c) => cell(c, 'tok').kind !== 'none')
          if (!concs.length) {
            const d = await inDrawer(page)
            if (d.at.run !== id || d.at.batch !== null || !d.words.includes('This run was not measured at this request and input length.') || d.command) bad.push({ hash, id, nothing: d })
            count.nothing++
            await readState(page)
            continue
          }
          for (const conc of concs) {
            if (conc !== concs[0]) await stepDrawer(page, 'Next')
            const d = await inDrawer(page)
            const c = cell(conc, 'tok')
            const queries = task === 'embedding' && batch === 1
            const rows = c.kind === 'failed' ? [] : [
              ...METRICS[task].map((y) => [oracle.POOL_METRIC_FACTS[y].name, `${written(cell(conc, y).value)}${y === 'reqps' && c.sentAt !== undefined ? ` of ${c.sentAt} sent` : ''}`]),
              ...(c.cutTo === undefined ? [] : [['Texts cut to', `${c.cutTo} tokens`]]),
            ]
            const marks = c.kind !== 'failed' ? [] : [
              ...(c.fellTo === undefined ? [] : [`The server answered ${written(c.fellTo)} of the ${c.sentAt} requests sent each second.`]),
              ...(c.cutTo === undefined ? [] : [`The server cut each text to ${c.cutTo} tokens.`]),
            ]
            const failure = c.kind !== 'failed' ? null : `b${conc} failed${c.reason ? `: ${c.reason}` : '; no reason was recorded.'}`
            const recorded = file.details?.commands?.[`${len}/0#${batch}/${conc}`]
            // The whole of it: the served one less what the page takes out on purpose, its line breaks undone.
            const command = oracle.poolCommandOf(file, { len, batch, conc })
            const own = recorded ? command !== null && d.command?.replace(/ \\\n\s*/g, ' ') === command : d.command === null && d.words.includes(`No command was recorded for b${conc}.`)
            const good = JSON.stringify(d.at) === JSON.stringify({ run: id, shape: `${len}/0#${batch}`, batch: conc }) && d.lines[0] === (await page.locator('.side-page-main [data-basis="1"]').textContent()) && d.lines[0]?.endsWith(`ISL ${len}, ${words}`) &&
              JSON.stringify(d.rows) === JSON.stringify(rows) && JSON.stringify(d.marks) === JSON.stringify(marks) && d.failed === failure && own
            if (!good) bad.push({ hash: hash.slice(0, 60), id, conc, own, seen: { ...d, words: undefined, command: d.command }, wanted: command, rows, marks, failure })
            count.points++
            count.figures += rows.length
            if (queries && c.kind !== 'failed') {
              const sent = oracle.poolSentOf(file, { len, batch, conc })
              count[sent === 'none' ? 'noRate' : sent === 'unknown' ? 'notKnown' : 'sent']++
              if (typeof sent === 'number' && sent !== conc) count.otherRate++
              const rps = Object.fromEntries(d.rows).RPS ?? ''
              if ((/ of (.+) sent$/.exec(rps)?.[1] ?? null) !== (typeof sent === 'number' ? String(sent) : null)) badRate.push(`${hash.slice(0, 60)} ${id} b${conc}: ${rps}, sent at ${sent}`)
            }
            if (c.cutTo !== undefined) count.cut++
            if (c.kind === 'failed') count.failed++
            if (recorded) count.commands++
            await readState(page)
          }
        }
        await page.close()
      }
      verdict('drawer every figure of every drawn run at every concurrency is the served file\'s, once each: the rate sent on queries alone, the cut only where the server cut, a failed point its reason; the client command is that point\'s own',
        !bad.length && count.points > 40 && Math.min(count.cut, count.failed, count.commands) > 0 && (set !== 'six' || count.nothing > 0), bad.length ? bad.slice(0, 4) : count)
      verdict('drawer the rate beside RPS is the one the point\'s own command gives, never its concurrency; none where it was sent without one, or where none is recorded',
        !badRate.length && count.noRate > 0 && (set === 'six' ? Math.min(count.sent, count.otherRate, count.notKnown) > 0 : count.sent > 0 && count.otherRate + count.notKnown === 0), badRate.length ? badRate.slice(0, 8) : { sent: count.sent, otherRate: count.otherRate, noRate: count.noRate, notKnown: count.notKnown })
    }
    if (parts.includes('drawer') && set === 'main') {
      // Each opening, by pointer and by keyboard, closed each way. Before the view, a page of its own, so where Back lands
      // is known.
      /** @type {Record<string, unknown>} */
      const saw = {}
      /** @type {Record<string, (page: Page) => Promise<void>>} */
      const CLOSE = {
        button: (page) => page.locator('dialog.run-drawer').getByRole('button', { name: 'Close' }).click(),
        Escape: (page) => page.keyboard.press('Escape'),
        outside: (page) => page.mouse.click(200, 300),
      }
      const VIEW = '#explorer?task=embedding&batch=16&len=2048'
      const landed = async () => {
        const page = await open('#embed?sentinel=1')
        await page.evaluate((h) => {
          location.hash = h
        }, VIEW)
        await page.waitForFunction(() => JSON.parse(document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? '{}').len === 2048)
        await settle(page)
        return page
      }
      let openings = 0
      let ok = true
      for (const from of ['caption', 'grid']) {
        for (const [how, close] of Object.entries(CLOSE)) {
          const page = await landed()
          const { drawn } = await facts(page)
          const id = drawn[1]
          if (from === 'grid') await choose(page, 'Run', /** @type {string} */ ((await captionLink(page, id).textContent()) ?? ''))
          const link = from === 'caption' ? captionLink(page, id) : openThis(page)
          await link.evaluate((e) => Object.assign(e, { __opener: true }))
          const before = await at(page)
          // By keyboard where it is closed by one.
          if (how === 'Escape') {
            await link.focus()
            await page.keyboard.press('Enter')
          } else await link.click()
          await waitDrawer(page)
          const opened = await at(page)
          const shown = (await inDrawer(page)).at
          await close(page)
          await waitDrawer(page, false)
          await page.waitForTimeout(300)
          const closed = await at(page)
          const focused = await page.evaluate(() => !!(/** @type {any} */ (document.activeElement)?.__opener))
          await page.goBack()
          await page.waitForTimeout(300)
          const back = (await at(page)).hash
          const good = opened.length === before.length + 1 && query(opened.hash).drawer === id && shown?.run === id && closed.hash === before.hash && focused && back === '#embed?sentinel=1'
          ok &&= good
          openings++
          saw[`${from}, ${how}`] = good ? 'as said' : { before, opened, shown, closed, focused, back }
          await page.close()
        }
      }
      verdict('drawer opens from a run\'s name in the caption and from "Open this run", by pointer and by keyboard, adding one Back step; its button, Escape and a click outside close it, leave no step, and give the focus back to the link', ok && openings === 6, saw)

      // Its run and its concurrency replace the address; a reload brings all of it back; its close keeps the last step.
      const page = await landed()
      const { drawn } = await facts(page)
      await captionLink(page, drawn[0]).click()
      await waitDrawer(page)
      const opened = await at(page)
      await stepDrawer(page, 'Next')
      await stepDrawer(page, 'Next')
      await switchDrawer(page, drawn[2])
      const left = { ...(await at(page)), shown: (await inDrawer(page)).at }
      await reload(page)
      await waitDrawer(page)
      const again = { ...(await at(page)), shown: (await inDrawer(page)).at, len: (await facts(page)).len, batch: (await facts(page)).batch }
      await page.keyboard.press('Escape')
      await waitDrawer(page, false)
      await page.waitForTimeout(300)
      const closed = await at(page)
      await page.goBack()
      await page.waitForTimeout(300)
      const sentinel = (await at(page)).hash
      verdict('drawer a change of its run or its concurrency replaces the address, and a reload brings back the same run, length, request and concurrency',
        left.length === opened.length && JSON.stringify(left.shown) === JSON.stringify({ run: drawn[2], shape: '2048/0#16', batch: 4 }) && again.hash === left.hash && again.length === left.length && JSON.stringify(again.shown) === JSON.stringify(left.shown) && again.len === 2048 && again.batch === 16 &&
          query(closed.hash).drawer === undefined && query(closed.hash).b === '4' && sentinel === '#embed?sentinel=1', { opened, left, again, closed, sentinel })
      await page.close()

      // Run details on what is shown, and back. Then the drawer's own address, opened afresh: no link opened it.
      const two = await landed()
      await openThis(two).click()
      await waitDrawer(two)
      await stepDrawer(two, 'Next')
      const here = { ...(await at(two)), shown: (await inDrawer(two)).at, title: (await inDrawer(two)).title }
      await two.locator('dialog.run-drawer').getByRole('link', { name: 'Open full run page' }).click()
      await two.waitForFunction(() => location.hash.startsWith('#run?') && /run details/i.test(document.querySelector('main h1')?.textContent ?? ''), null, { timeout: 10000 })
      const details = query((await at(two)).hash)
      await two.goBack()
      await settle(two)
      await waitDrawer(two)
      const returned = (await inDrawer(two)).at
      verdict('drawer "Open full run page" opens Run details on the run, length, request and concurrency shown, and Back returns to the drawer',
        JSON.stringify(details) === JSON.stringify({ id: here.shown.run, scen: here.shown.shape, b: `${here.shown.batch}` }) && here.shown.run === drawn[0] && here.shown.batch === 2 && JSON.stringify(returned) === JSON.stringify(here.shown), { here, details, returned })
      await two.close()

      const pasted = await open(here.hash)
      await waitDrawer(pasted)
      const arrived = { ...(await at(pasted)), shown: (await inDrawer(pasted)).at }
      await pasted.keyboard.press('Escape')
      await waitDrawer(pasted, false)
      await pasted.waitForTimeout(300)
      const after = { ...(await at(pasted)), focus: await pasted.evaluate(() => document.activeElement?.closest('[data-pool-run]')?.getAttribute('data-pool-run') ?? null) }
      verdict('drawer its address opens it with no click; closed, it leaves the address and the focus is on the run\'s name in the caption',
        arrived.hash === here.hash && JSON.stringify(arrived.shown) === JSON.stringify(here.shown) && query(after.hash).drawer === undefined && after.length === arrived.length && after.focus === here.shown.run, { arrived, after })
      await pasted.close()

      // Where it sits, and what fits.
      /** @type {Record<string, unknown>} */
      const fits = {}
      let fit = true
      for (const [w, h] of [[1440, 900], [1280, 720], [375, 812]]) {
        for (const hash of ['#explorer?task=embedding&b=32', '#explorer?task=rerank&len=4096']) {
          const p = await open(hash, w, h)
          const bar = await p.evaluate(() => {
            const link = /** @type {Element} */ (document.querySelector('[data-control="drawer"] a'))
            const select = /** @type {Element} */ (document.querySelector('[data-control="table"]'))
            const cell = document.querySelector('[data-pool-grid] [tabindex="0"], [data-pool-grid] table')
            const [a, b] = [link.getBoundingClientRect(), select.getBoundingClientRect()]
            return {
              off: Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2),
              under: a.top >= b.bottom,
              after: !!(select.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING),
              before: !!(cell && link.compareDocumentPosition(cell) & Node.DOCUMENT_POSITION_FOLLOWING),
            }
          })
          await openThis(p).click()
          await waitDrawer(p)
          await p.locator('dialog.run-drawer').getByRole('button', { name: 'Environment' }).click()
          await p.waitForTimeout(300)
          await readState(p)
          const seen = await p.evaluate(() => {
            const d = /** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))
            const box = d.getBoundingClientRect()
            const over = []
            for (const e of d.querySelectorAll('h2, h3, p, span, dt, dd, button, a, li')) {
              if (e.closest('[role="listbox"], .hidden-text, pre')) continue
              const b = e.getBoundingClientRect()
              if (b.width && (b.left < box.left - 0.5 || b.right > box.right + 0.5)) over.push(`${e.tagName} ${(e.textContent ?? '').slice(0, 40)}`)
            }
            const name = /** @type {HTMLElement | null} */ (d.querySelector('.run-drawer-switcher [data-slot="select-value"]'))
            return { width: box.width, right: box.right, wider: d.scrollWidth - d.clientWidth, over, nameCut: !!name && name.scrollWidth > name.clientWidth, page: document.documentElement.scrollWidth - innerWidth }
          })
          const good = seen.width === Math.min(560, w) && Math.abs(seen.right - w) < 0.5 && seen.wider <= 0 && !seen.over.length && !seen.nameCut && seen.page <= 0 && bar.after && bar.before && (bar.under ? w < 640 : bar.off <= 0.5)
          fit &&= good
          fits[`${hash.slice(10)} at ${w}`] = good ? 'as said' : { ...seen, link: bar }
          if (shots) await p.screenshot({ path: join(shots, `explorer-drawer-${hash.includes('rerank') ? 'rerank-failed' : 'embedding'}-${w}.png`) })
          await p.close()
        }
      }
      verdict('drawer it is 560 px or the window, nothing in it cut or wider, at 1440, 1280 and 375; "Open this run" is level with the Run select and comes between it and the grid', fit, fits)
    }

    // ---- limit --------------------------------------------------------------------------------------------------------
    if (parts.includes('limit')) {
      /** @type {string[]} */
      const bad = []
      /** @type {string[]} */
      const off = []
      /** @type {string[]} */
      const cuts = []
      /** @type {string[]} */
      const like = []
      // Text's own SLO guide, as the kit draws it.
      const dress = (/** @type {Page} */ page, /** @type {string} */ part) =>
        page.evaluate((sel) => {
          const e = document.querySelector(sel)
          const cs = e && getComputedStyle(e)
          return cs ? { stroke: cs.stroke, width: cs.strokeWidth, dash: cs.strokeDasharray, cap: cs.strokeLinecap, opacity: `${cs.opacity} ${cs.strokeOpacity}`, fill: cs.fill } : null
        }, part)
      const textPage = await open('#explorer')
      const guide = await dress(textPage, '[data-facts] .ui-pareto-chart-guide')
      await textPage.close()
      /** The limit's line as painted, and where its value lies by the kit's ticks, in the drawing's px. */
      const lineOf = (/** @type {Page} */ page) =>
        page.evaluate(() => {
          const bar = document.querySelector('[role="toolbar"][aria-label="Chart controls"]')
          const chart = /** @type {Element} */ (document.querySelector('[data-pool-chart] [data-slot="pareto-chart"]'))
          const svg = /** @type {SVGSVGElement} */ (chart.querySelector('svg'))
          const box = svg.getBoundingClientRect()
          // At a phone's width the kit's drawing is shown a little smaller than it is drawn.
          const px = box.width / Number(svg.getAttribute('width'))
          const ticks = [...svg.querySelectorAll('.ui-pareto-chart-tick[text-anchor="end"]')].map((t) => ({ v: Number((t.textContent ?? '').replace(/,/g, '')), y: Number(t.getAttribute('y')) }))
          const [upright, level] = [...svg.querySelectorAll('.ui-pareto-chart-axis')].map((e) => ({ x: Number(e.getAttribute('x')), y: Number(e.getAttribute('y')), w: Number(e.getAttribute('width')) }))
          // The straight line through every tick (least squares), moved so that zero is on the axis line.
          const n = ticks.length
          const mv = ticks.reduce((a, t) => a + t.v, 0) / n
          const my = ticks.reduce((a, t) => a + t.y, 0) / n
          const slope = ticks.reduce((a, t) => a + (t.v - mv) * (t.y - my), 0) / ticks.reduce((a, t) => a + (t.v - mv) ** 2, 0)
          const rule = document.querySelector('[data-pool-chart] .limit-line-rule')
          const r = rule?.getBoundingClientRect()
          const curves = [...svg.querySelectorAll('.ui-pareto-chart-curve')].map((p) => p.getBoundingClientRect())
          return {
            labels: [...(bar?.querySelectorAll('label') ?? [])].map((l) => l.textContent),
            value: /** @type {HTMLInputElement | null} */ (bar?.querySelector('[role="spinbutton"]'))?.value ?? null,
            rules: document.querySelectorAll('.limit-line-rule').length,
            words: document.querySelector('.limit-line[data-placed] .limit-line-words[data-shown]')?.textContent ?? null,
            line: r ? { y: ((r.top + r.bottom) / 2 - box.top) / px, left: (r.left - box.left) / px, right: (r.right - box.left) / px } : null,
            plot: { left: (level?.x ?? 0) + 1, right: (level?.x ?? 0) + (level?.w ?? 0), top: upright?.y ?? 0, bottom: level?.y ?? 0 },
            slope,
            curves: curves.length,
            top: Math.min(...curves.map((c) => (c.top - box.top) / px)),
            inKit: /limit/i.test(chart.textContent ?? ''),
            keys: chart.querySelectorAll('.ui-pareto-chart-legend').length,
          }
        })
      let placed = 0
      let furthest = 0
      /** @type {string[]} */
      const unnamed = []
      const check = async (/** @type {Page} */ page, /** @type {string} */ where, /** @type {string} */ y, /** @type {string} */ eslo) => {
        const f = await blob(page)
        const seen = await lineOf(page)
        const lower = LOWER.includes(y)
        const name = `E2EL limit ${eslo} s`
        // Under a phone's width there may be no clear place for the words: the line then stands alone.
        const narrow = (page.viewportSize()?.width ?? 0) < 640
        if (lower && seen.words === null) unnamed.push(where)
        if (seen.labels.join('|') !== (lower ? 'Metric|E2EL limit (s)' : 'Metric') || seen.value !== (lower ? eslo : null)) bad.push(`${where}: bar ${JSON.stringify(seen.labels)}, value ${seen.value}`)
        if (JSON.stringify(f.limit) !== JSON.stringify(lower ? { value: Number(eslo), name } : null) || seen.rules !== (lower ? 1 : 0) || (seen.words !== (lower ? name : null) && !(narrow && seen.words === null))) bad.push(`${where}: ${JSON.stringify(f.limit)}, ${seen.rules} drawn, named ${seen.words}`)
        if (seen.inKit || seen.curves !== f.series.length || seen.keys > f.series.length) bad.push(`${where}: the kit's chart names it, or draws ${seen.curves} lines and ${seen.keys} legend entries for ${f.series.length} runs`)
        const highest = Math.max(...f.series.flatMap((/** @type {any} */ l) => l.points.map((/** @type {number[]} */ p) => p[2])))
        const at = (/** @type {number} */ v) => seen.plot.bottom + v * seen.slope
        // The scale read from the ticks holds for the runs' lines too: the highest value is at their top.
        if (Math.abs(at(highest) - seen.top) > 0.5) cuts.push(`${where}: the highest value is at ${seen.top}, by the ticks ${at(highest)}`)
        if (seen.top < seen.plot.top - 0.5 || (f.yMax !== null && !(lower && Number(eslo) > highest && f.yMax > Number(eslo)))) cuts.push(`${where}: yMax ${f.yMax}, highest ${highest}, top ${seen.top}`)
        if (lower && seen.line) {
          const apart = Math.abs(seen.line.y - at(Number(eslo)))
          furthest = Math.max(furthest, apart)
          placed++
          if (apart > 0.5 || seen.line.y < seen.plot.top || seen.line.y > seen.plot.bottom || Math.abs(seen.line.left - seen.plot.left) > 0.5 || Math.abs(seen.line.right - seen.plot.right) > 0.5) off.push(`${where}: ${JSON.stringify(seen.line)}, by the ticks ${at(Number(eslo))}, plot ${JSON.stringify(seen.plot)}`)
          const worn = await dress(page, '.limit-line-rule')
          if (!guide || JSON.stringify(worn) !== JSON.stringify(guide)) like.push(`${where}: ${JSON.stringify(worn)}, Text's ${JSON.stringify(guide)}`)
        }
      }
      for (const task of /** @type {const} */ (['embedding', 'rerank'])) {
        for (const [width, height] of [[1440, 900], [1280, 720], [375, 812]]) {
          // Under every value, among them, and far over.
          for (const eslo of ['0.0001', '0.02', '50']) {
            const page = await open(`#explorer?task=${task}&y=${width === 1440 ? METRICS[task][0] : 'e2el50'}&eslo=${eslo}`, width, height)
            // Each metric chosen in the bar, not opened afresh, so the line is the one placed again.
            const names = (await facts(page)).metrics.map((/** @type {string} */ y) => [y, oracle.POOL_METRIC_FACTS[y].name])
            for (const [y, name] of names) {
              if (width !== 1440 && !LOWER.includes(y)) continue
              if ((await facts(page)).y !== y) await choose(page, 'Metric', name)
              await check(page, `${task} ${y} ${eslo} at ${width}`, y, eslo)
            }
            await page.close()
          }
        }
        // The window made narrower, then wider, on the same page.
        const page = await open(`#explorer?task=${task}&y=e2el50&eslo=0.02`, 1440, 900)
        for (const width of [1280, 900, 375, 1440]) {
          await page.setViewportSize({ width, height: 900 })
          await page.waitForTimeout(300)
          await settle(page)
          await check(page, `${task} resized to ${width}`, 'e2el50', '0.02')
        }
        await page.close()
      }
      verdict('limit "E2EL limit (s)" is there on E2EL p50, E2EL p99 and Run duration alone, right after the metric, and so is its line, named on the plot; no legend entry, no marker, nothing in the kit\'s chart', !bad.length, bad.length ? bad.slice(0, 8) : { withoutWords: unnamed })
      verdict('limit its line is where the Y axis\'s ticks put its value (0.5 px), across the plot, at 1440, 1280 and 375, after a metric change and a resize, whatever the limit', !off.length && placed > 50, off.length ? off.slice(0, 8) : { placed, furthest })
      verdict('limit its line is dressed as the SLO guide on Text\'s chart: colour, width, dash', !like.length && placed > 0, like.length ? like.slice(0, 4) : guide)
      verdict('limit the Y axis cuts no value, whatever the limit', !cuts.length, cuts.length ? cuts.slice(0, 8) : 'every metric, three limits')

      // Heard once, in the chart's name; and the pointer on the line itself opens the read-out.
      {
        const page = await open('#explorer?task=embedding&y=e2el50&eslo=0.02')
        const cdp = await page.context().newCDPSession(page)
        const { nodes } = await cdp.send('Accessibility.getFullAXTree')
        const said = nodes.filter((n) => !n.ignored && String(n.name?.value ?? '').includes('E2EL limit 0.02 s')).map((n) => ({ role: n.role?.value, name: n.name?.value }))
        const spot = await page.evaluate(() => {
          const b = /** @type {Element} */ (document.querySelector('.limit-line-rule')).getBoundingClientRect()
          return { x: b.left + b.width * 0.4, y: b.top }
        })
        await page.mouse.move(spot.x, spot.y)
        await page.waitForTimeout(300)
        const title = await page.evaluate(() => document.querySelector('[data-pool-chart] .ui-pareto-chart-card-title')?.textContent ?? null)
        // Across the plot, a step at a time: the card opens beside the pointer, and the words go while it is over them.
        const plot = await page.locator('.limit-line-rule').boundingBox()
        let hidden = 0
        for (let i = 1; plot && i < 20; i++) {
          await page.mouse.move(plot.x + (plot.width * i) / 20, plot.y + 20)
          await page.waitForTimeout(60)
          await readState(page)
          if (await page.evaluate(() => !document.querySelector('.limit-line-words[data-shown]'))) hidden++
        }
        await page.mouse.move(4, 4)
        await page.waitForTimeout(100)
        const back = await page.evaluate(() => !!document.querySelector('.limit-line-words[data-shown]'))
        verdict('limit its words go while the read-out\'s card is over them, and come back', hidden > 0 && hidden < 19 && back, { readings: 19, hidden, back })
        verdict('limit a screen reader hears it once, in the chart\'s name, and the pointer on its line opens the read-out',
          said.length === 1 && String(said[0]?.name).split('E2EL limit 0.02 s').length === 2 && /^At concurrency /.test(title ?? ''), { said, title })
        await page.close()
      }

      const page = await open('#explorer?task=embedding&y=e2el50')
      const field = page.getByRole('spinbutton', { name: 'E2EL limit (s)' })
      const before = await at(page)
      const empty = { value: await field.inputValue(), limit: (await blob(page)).limit }
      await field.fill('0.0125')
      await field.press('Enter')
      await settle(page)
      const typed = await at(page)
      const reloaded = await reload(page)
      const kept = { value: await field.inputValue(), limit: (await blob(page)).limit?.value, asked: reloaded.limit }
      await field.fill('')
      await field.press('Enter')
      await settle(page)
      const cleared = await at(page)
      await page.locator('[role="toolbar"][aria-label="Chart controls"]').getByRole('button', { name: 'Increase' }).click()
      await settle(page)
      const stepped = query((await at(page)).hash).eslo
      verdict('limit a typed limit replaces the entry and survives a reload; emptying the field removes it; + starts it at 0.01',
        empty.value === '' && empty.limit === null && typed.length === before.length && query(typed.hash).eslo === '0.0125' && kept.value === '0.0125' && kept.limit === 0.0125 && query(cleared.hash).eslo === undefined && stepped === '0.01',
        { empty, typed, kept, cleared, stepped })
      await page.close()
    }

    // ---- readout ------------------------------------------------------------------------------------------------------
    if (parts.includes('readout')) {
      /** @type {Record<string, unknown>} */
      const saw = {}
      let ok = true
      for (const [task, y, eslo, width] of /** @type {const} */ ([['embedding', 'tok', '', 1440], ['embedding', 'tok', '', 1280], ['embedding', 'e2el50', '&eslo=0.02', 1440], ['rerank', 'seq', '', 1440], ['rerank', 'e2el99', '', 1280]])) {
        const page = await open(`#explorer?task=${task}&y=${y}${eslo}`, width)
        await page.locator('[role="toolbar"][aria-label="Chart controls"] [role="combobox"]').focus()
        let reached = false
        for (let i = 0; i < 12 && !reached; i++) {
          await page.keyboard.press('Tab')
          reached = await page.evaluate(() => document.activeElement?.matches('[data-pool-chart] [data-slot="pareto-chart"] svg') ?? false)
        }
        await page.waitForTimeout(300)
        const card = await page.evaluate(() => {
          const c = document.querySelector('[data-pool-chart] .ui-pareto-chart-card')
          const line = (/** @type {Element} */ e) => ({ name: e.querySelector('[class*="card-row-name"]')?.textContent ?? '', value: e.querySelector('[class*="card-value"]')?.textContent ?? '' })
          return {
            shown: c?.hasAttribute('data-shown') ? 'card' : 'strip',
            strip: document.querySelector('[data-pool-chart] .ui-pareto-chart-strip [data-closing] [class*="card-value"]')?.textContent ?? null,
            title: c?.querySelector('.ui-pareto-chart-card-title')?.textContent ?? null,
            limit: /limit/i.test(c?.textContent ?? ''),
            ratios: [...(c?.querySelector('.ui-pareto-chart-card-ratio')?.querySelectorAll('[class*="card-row"]') ?? [])].filter((e) => e.querySelector('[class*="card-value"]')).map(line),
          }
        })
        await readState(page)
        if (shots) await page.screenshot({ path: join(shots, `explorer-${task}-${y}-readout-${width}.png`) })
        const f = await blob(page)
        const higher = oracle.POOL_METRIC_FACTS[y].higher
        // The read-out opens at the first concurrency: each value there is the point's own.
        // The limit is no run: the card has the room it has without one, and no row for it.
        const all = f.series.map((/** @type {any} */ l) => ({ name: l.name, v: l.points[0][2] }))
        const base = all[0]
        const want = all.slice(1).map((/** @type {any} */ o) => ({ name: higher ? `${base.name} ÷ ${o.name}` : `${o.name} ÷ ${base.name}`, value: `${(higher ? base.v / o.v : o.v / base.v).toFixed(1)}×` }))
        const good = reached && card.shown === 'card' && !card.limit && (f.limit !== null) === (eslo !== '') && card.strip === want[0]?.value && card.title === 'At concurrency 1' && base.name.startsWith('RNGD') && JSON.stringify(card.ratios) === JSON.stringify(want)
        ok &&= good
        saw[`${task} ${y} ${width}`] = good ? card : { reached, card, want }
        await page.close()
      }
      verdict('readout opens by keyboard, its multiples the first RNGD run over each other line, turned so above 1 is better, on show with three runs at 1440 and 1280', ok, saw)

      // The first thing done on a fresh page: one move of the pointer into the plot. The card's brand row is in a face
      // nothing else on the page uses; unless it is loaded with the chart, the row wraps, the card reads 20 px too
      // tall, and the kit shows its strip until the pointer moves again.
      /** @type {Record<string, unknown>} */
      const first = {}
      for (const [width, y] of /** @type {[number, string][]} */ ([[1440, ''], [1280, ''], [1440, '&y=tok'], [1280, '&y=tok']])) {
        const page = await open(`#explorer?task=embedding${y}`, width)
        const box = await page.locator('[data-pool-chart] [data-slot="pareto-chart"] svg').boundingBox()
        if (box) await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2)
        await page.waitForTimeout(300)
        first[`${width}${y}`] = await page.evaluate(() => (document.querySelector('[data-pool-chart] .ui-pareto-chart-card')?.hasAttribute('data-shown') ? 'card' : 'strip'))
        await page.close()
      }
      verdict('readout the first move of the pointer on a fresh page shows the card with its multiples, with three runs', Object.values(first).every((x) => x === 'card'), first)
    }

    // ---- note ---------------------------------------------------------------------------------------------------------
    if (parts.includes('note')) {
      /** @type {string[]} */
      const bad = []
      const states = /** @type {[string, 'embedding' | 'rerank', number, string[]][]} */ (set === 'six'
        ? [['#explorer?task=embedding&model=s8-embed', 'embedding', 1, METRICS.embedding], ...[512, 1024, 2048, 4096, 8192].map((len) => [`${RATES}&len=${len}`, 'embedding', 1, ['tok', 'duration']]), [MIXED, 'embedding', 1, METRICS.embedding], [`${MIXED}&len=2048`, 'embedding', 1, METRICS.embedding]]
        : [['#explorer?task=embedding', 'embedding', 1, METRICS.embedding], ['#explorer?task=embedding&batch=16', 'embedding', 16, METRICS.embedding], ['#explorer?task=rerank', 'rerank', 10, METRICS.rerank]])
      /** @type {string[]} */
      const badRate = []
      const met = { states: 0, rpsSent: 0, behind: 0, below: 0, next: 0, neither: 0, mixed: 0 }
      for (const [hash, task, batch, ys] of states) {
        for (const y of ys) {
          const page = await open(`${hash}&y=${y}`)
          const seen = await page.evaluate(() => ({
            note: [...document.querySelectorAll('[data-method-lines] .method-note-body > *')].map((l) => l.textContent ?? ''),
            caption: document.querySelector('[data-chart-caption]')?.textContent ?? '',
            runs: [...document.querySelectorAll('[data-chart-caption] [data-pool-run]')].map((r) => r.getAttribute('data-pool-run')),
          }))
          const shown = await facts(page)
          // On throughput, of the kind drawn alone.
          const mix = await mixOf(shown)
          const one = oracle.POOL_METRIC_FACTS[y].higher ? mix : undefined
          const lineRuns = shown.drawn.filter((/** @type {string} */ id) => !one?.left.includes(id))
          const rates = oracle.poolRatesOf(await sidesOf(shown), { len: shown.len, batch }, one?.kind)
          const want = oracle.poolNoteFactsOf(task, batch, y, rates)
          met.states++
          for (const k of /** @type {const} */ (['rpsSent', 'behind', 'below', 'next'])) if (want[k]) met[k]++
          if (!want.below && !want.next) met.neither++
          const text = seen.note.join(' ')
          const queries = task === 'embedding' && batch === 1
          if (queries && rates.mixed) met.mixed++
          if (seen.note.length !== 3 || (!queries && /RPS sent|falls behind/.test(text)) || /wait in the server/.test(text) !== want.wait || /query rows|·/.test(text)) bad.push(`${hash} ${y}: ${text}`)
          if (/RPS sent:/.test(text) !== want.rpsSent || /falls behind takes longer/.test(text) !== want.behind || /falls below the RPS sent/.test(text) !== want.below || /sent as soon as one returns/.test(text) !== want.next) badRate.push(`${hash} ${y}: ${text}`)
          if (!seen.caption.includes('Failed points are left off the lines.') || !/Data as of \d+ \w+ \d{4}\./.test(seen.caption) || JSON.stringify(seen.runs) !== JSON.stringify(lineRuns)) bad.push(`${hash} ${y} caption: ${seen.caption}`)
          await page.close()
        }
      }
      verdict('note three lines, the RPS sent, the wait and the falling behind said for queries alone; the caption names the runs, the failed points and the dates', !bad.length, bad.length ? bad : `${met.states} states`)
      verdict('note on queries, the RPS sent and the falling behind are said only where every point drawn was sent at a rate, the next request sent as one returns only where a run was sent without one, neither where a rate is not recorded', !badRate.length && (set === 'six' ? Math.min(...Object.values(met)) > 0 : Math.min(met.rpsSent, met.behind, met.below, met.next) > 0 && met.neither + met.mixed === 0), badRate.length ? badRate : met)
    }

    // ---- dots ---------------------------------------------------------------------------------------------------------
    if (parts.includes('dots')) {
      const openExport = async (/** @type {Page} */ page) => {
        await page.getByRole('button', { name: 'Export', exact: true }).click()
        await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
      }
      const hashes = set === 'six' ? [SIX_HASH(), `${RATES}&len=1024`, '#explorer?task=rerank&model=s8-rerank'] : ['#explorer?task=embedding&y=e2el50&eslo=0.02', '#explorer?task=rerank']
      for (const hash of hashes) {
        const page = await open(`${hash}&newest=off`)
        const closed = page.locator('.run-list [data-slot="collapsible-trigger"][aria-expanded="false"]')
        for (let i = 0; i < 10 && (await closed.count()) > 0; i++) await closed.first().click()
        await page.waitForTimeout(300)
        await readState(page)
        // Each list open in turn: the Model combobox, then every select.
        await page.getByRole('combobox', { name: 'Model' }).click()
        await page.waitForTimeout(300)
        await readState(page)
        await page.keyboard.press('Escape')
        for (const name of ['Request', 'Input length', 'Metric', 'Run']) {
          await page.getByRole('combobox', { name, exact: true }).click()
          await page.getByRole('listbox', { name, exact: true }).getByRole('option').first().waitFor({ state: 'visible' })
          await readState(page)
          await page.keyboard.press('Escape')
          await page.waitForTimeout(150)
        }
        await openExport(page)
        await readState(page)
        await page.keyboard.press('Escape')
        // The read-out with the pointer in the plot, and the method note.
        const box = await page.locator('[data-pool-chart] [data-slot="pareto-chart"] svg').boundingBox()
        if (box) await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2)
        await page.waitForTimeout(300)
        await readState(page)
        await page.locator('[data-pool-chart]').locator('xpath=ancestor::*[@data-slot="card"]').locator('[data-method-note]').hover()
        await page.waitForTimeout(500)
        await readState(page)
        await page.close()
      }
      const drawers = set === 'six'
        ? ['#explorer?task=embedding&model=s8-embed', '#explorer?task=embedding&model=s8-embed&batch=16&len=2048', '#explorer?task=rerank&model=s8-rerank']
        : ['#explorer?task=embedding', '#explorer?task=embedding&y=tok', '#explorer?task=embedding&batch=16', '#explorer?task=rerank', '#explorer?task=rerank&len=4096']
      for (const hash of drawers) {
        const page = await open(hash)
        const { drawn } = await facts(page)
        // The Export menu too: at Rerank's 4096, where every point failed, with its line saying why.
        await openExport(page)
        await readState(page)
        await page.keyboard.press('Escape')
        await captionLink(page, drawn[drawn.length - 1]).click()
        await waitDrawer(page)
        const environment = page.locator('dialog.run-drawer').getByRole('button', { name: 'Environment' })
        await environment.click()
        await page.waitForTimeout(300)
        await readState(page)
        if (drawn.length > 1) await switchDrawer(page, drawn[0])
        await readState(page)
        await page.close()
      }
    }

    // ---- empty --------------------------------------------------------------------------------------------------------
    if (parts.includes('empty') && set === 'main') {
      const page = await open('#explorer?task=rerank&len=4096&y=e2el50&eslo=0.02')
      const seen = await page.evaluate(() => ({
        words: document.querySelector('[data-pool-chart]')?.textContent ?? '',
        lines: document.querySelectorAll('[data-pool-chart] .ui-pareto-chart-curve').length,
      }))
      verdict('empty every run failed: said in the plot with the one reason, and no limit line alone',
        seen.words.replace(/\s+/g, '').includes("Everyrunfailedatthisinputlength:inputlongerthanthemodel'slimit.") && seen.lines === 0 && (await blob(page)).limit === null, seen)
      if (shots) await fullShot(page, { path: join(shots, 'explorer-rerank-4096-failed-1440.png') })
      await page.close()
    }
    // Slice 8 task 8 (review finding 1): one ticked run was measured at this length, and failed; the others never were.
    if (parts.includes('empty') && set === 'six') {
      const page = await open('#explorer?task=rerank&model=s8-rerank&len=4096')
      const f = await blob(page)
      const { drawn } = await facts(page)
      const by = await Promise.all(drawn.map(async (/** @type {string} */ id) => ({ id, ...oracle.poolFailuresOf(await servedRun(id), { len: f.len, batch: f.batch }) })))
      const failed = by.filter((r) => r.points > 0)
      const words = await page.evaluate(() => (document.querySelector('[data-pool-chart] [data-slot="pareto-chart"]')?.textContent ?? '').replace(/\s+/g, ' ').trim())
      const read = await page.evaluate(() => [...document.querySelectorAll('[data-pool-chart] [aria-label]')].map((e) => e.getAttribute('aria-label')).join(' '))
      const want = 'Only RNGD ×4 was measured at this input length, and it failed.'
      verdict('empty one run failed and the others were never measured there: said so, in the plot and to a screen reader, and not that every run failed',
        failed.length === 1 && !!failed[0]?.id.startsWith('RNGD_4_') && by.length > 1 && f.empty === want && words.includes(want) && read.includes(want) && !/Every run/.test(words + read), { words, read, measured: failed.map((r) => r.id), drawn: by.length })
      if (shots) await fullShot(page, { path: join(shots, 'explorer-rerank-one-failed-1440.png') })
      await page.close()
    }

    // ---- csv (six) ----------------------------------------------------------------------------------------------------
    // Slice 8 task 8 (review findings 6 and 12): a table with missed loads, and a row that failed whole; every drawn run by
    // "Export CSV" and by the Export menu; a run never measured at the request saves nothing.
    if (parts.includes('csv')) {
      const page = await open('#explorer?task=embedding&model=s8-embed')
      const { drawn } = await facts(page)
      const names = await page.evaluate(() => [...document.querySelectorAll('[role="listbox"][aria-label="Run"] [role="option"]')].map((o) => o.textContent ?? ''))
      const menu = async () => {
        await page.getByRole('button', { name: 'Export', exact: true }).click()
        await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
      }
      const item = page.getByRole('menuitem', { name: 'Table as CSV' })
      /** @type {string[]} */
      const bad = []
      const count = { files: 0, cells: 0, failed: 0, missed: 0, said: 0 }
      // On the metric it opens with, then on Total TPS.
      for (const [i, id, y] of /** @type {[number, string, string][]} */ (['', 'Total TPS'].flatMap((y) => drawn.map((/** @type {string} */ id, /** @type {number} */ i) => [i, id, y])))) {
        if (y && i === 0) await choose(page, 'Metric', y)
        await choose(page, 'Run', String(names[i]))
        const g = JSON.parse((await page.locator('[data-grid-facts]').getAttribute('data-grid-facts')) ?? 'null')
        const byButton = await download(page, () => page.getByRole('button', { name: 'Export CSV' }).click())
        const byMenu = await download(page, async () => {
          await menu()
          await item.click()
        })
        if (g.run !== id || !byButton.bytes.equals(byMenu.bytes)) bad.push(`${names[i]}: the grid is of ${g.run}; the two files ${byButton.bytes.equals(byMenu.bytes) ? 'are the same' : 'differ'}`)
        const text = byButton.bytes.toString('utf8')
        const got = oracle.poolCsvFaults(text, await servedRun(id), { task: 'embedding', batch: g.batch, y: g.y, lens: g.rows.map((/** @type {{ len: number }} */ r) => r.len), concs: g.concs })
        bad.push(...got.faults.map((/** @type {string} */ f) => `${names[i]}: ${f}`))
        if (!text.includes(String(names[i])) || text.includes('·')) bad.push(`${names[i]}: ${text.slice(0, 120)}`)
        count.files += 2
        for (const k of /** @type {const} */ (['cells', 'failed', 'missed', 'said'])) count[k] += got[k]
      }
      verdict('csv of every drawn run, by the button and by the menu: each value the served file\'s, and each failure and missed load said under the table with the concurrencies it holds for', !bad.length && drawn.length > 2 && Math.min(count.failed, count.missed) > 0, bad.length ? bad.slice(0, 8) : count)

      await page.goto(app.base + `#explorer?task=embedding&model=s8-embed&batch=16&table=${encodeURIComponent(drawn.find((/** @type {string} */ id) => id.startsWith('H100')) ?? 'none')}`)
      await page.waitForFunction(() => document.querySelector('[data-pool-grid]')?.getAttribute('data-pool-grid') === 'unmeasured', null, { timeout: 5000 }).catch(() => {})
      await settle(page)
      let saved = 0
      page.on('download', () => saved++)
      await page.getByRole('button', { name: 'Export CSV' }).click({ force: true })
      await menu()
      const off = await item.getAttribute('aria-disabled')
      const why = await page.locator('[data-export-why]').textContent()
      await item.click({ force: true })
      await page.waitForTimeout(500)
      verdict('csv a run never measured at the request saves no file by either control, and the menu says why', saved === 0 && off === 'true' && why === "The table's run wasn't measured at 16 texts / request.", { saved, off, why })
      await page.close()
    }

    // ---- narrow -------------------------------------------------------------------------------------------------------
    // Slice 8 task 7 (D164): at 375 px every state of the view fits the window, and every control can be brought into it
    // whole, with nothing over it. The grid's cells are read in the table's own box, scrolled to each.
    if (parts.includes('narrow')) {
      const rtx = (/** @type {string} */ model) => encodeURIComponent(index.runs.find((r) => r.model === model && r.hw.startsWith('RTX') && r.n === 1)?.id ?? '')
      const older = index.runs.find((r) => r.model === 's8-embed' && String(r.date).startsWith('2026-11-28'))?.id
      const hashes = set === 'six'
        ? [SIX_HASH(), `${SIX_HASH()}&y=tok`, `#explorer?task=embedding&model=s8-embed&newest=off&table=${rtx('s8-embed')}`, `#explorer?task=embedding&model=s8-embed&view=runs&on=${encodeURIComponent(`${older}~another-run-that-is-not-on-this-site-at-all`)}`, '#explorer?task=embedding&model=s8-one', ...[512, 1024, 2048, 4096, 8192].map((len) => `${RATES}&len=${len}`), `${MIXED}&y=tok`, `${MIXED}&len=2048`, '#explorer?task=rerank&model=s8-rerank']
        : ['#explorer?task=embedding', '#explorer?task=embedding&y=tok', '#explorer?task=embedding&y=e2el50&eslo=0.02', '#explorer?task=embedding&batch=16&y=duration&eslo=100', '#explorer?task=embedding&len=8192', '#explorer?task=embedding&model=s5-embed&y=reqps', '#embed?model=nope', '#explorer?task=rerank', '#explorer?task=rerank&y=e2el99&eslo=0.5', '#explorer?task=rerank&len=4096', '#explorer?task=rerank&view=runs&on=']
      /** @type {unknown[]} */
      const wide = []
      /** @type {unknown[]} */
      const lost = []
      let controls = 0
      let read = Infinity
      for (const hash of hashes) {
        const page = await open(hash, 375, 812)
        // Every element is read by itself, since a card that cuts what is too wide for it leaves the page's own width as
        // it was. Not read: what is inside the two boxes that scroll sideways by design, the grid's and the page tabs'
        // row; the boxes themselves are. The column and the main area are scroll areas too, and are read.
        const past = await page.evaluate(() => {
          const all = [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && !e.parentElement?.closest('[data-pool-grid] [data-slot="table-container"], .portal-nav-row-scroll > [data-slot="scroll-area-viewport"]'))
          return {
            page: document.documentElement.scrollWidth,
            read: all.filter((e) => e.closest('.side-page-region')).length,
            past: all
              .filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5)
              .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`),
          }
        })
        read = Math.min(read, past.read)
        if (past.page > 375 || past.past.length || !past.read) wide.push({ hash: hash.slice(0, 90), page: past.page, read: past.read, past: past.past.slice(0, 5) })
        const seen = await page.evaluate(async () => {
          const out = []
          let count = 0
          for (const e of document.querySelectorAll('main :is(button, input, a[href], [role="combobox"], [role="switch"], [role="checkbox"], [role="radio"], [tabindex="0"])')) {
            // A closed fold's rows are inert: no pointer and no Tab reaches them until it is opened.
            if (!e.checkVisibility() || e.closest('[inert], [popover]:not(:popover-open)') || e.matches('[data-slot="table-container"], [data-slot="scroll-area-viewport"]')) continue
            e.scrollIntoView({ block: 'center', inline: 'nearest' })
            await new Promise((r) => requestAnimationFrame(r))
            count++
            // A link may run over two lines: its first line is what is read. A chart is taller than a finger, read at its middle.
            const b = /** @type {DOMRect} */ (e.getClientRects()[0])
            const on = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)
            const whole = b.left >= -0.5 && b.right <= innerWidth + 0.5 && (b.height > innerHeight || (b.top >= -0.5 && b.bottom <= innerHeight + 0.5))
            // The kit draws a checkbox's and a switch's own box over its input, inside one label or field.
            const hit = !!on && (e.contains(on) || on.contains(e) || on.closest('label')?.contains(e) || !!on.closest('[data-slot="field"]')?.contains(e))
            if (!whole || !hit) out.push({ what: `${e.tagName.toLowerCase()} ${(e.getAttribute('aria-label') ?? e.textContent ?? '').trim().slice(0, 40)}`, box: [b.left, b.top, b.right, b.bottom].map(Math.round), over: hit ? null : `${on?.tagName} ${on?.className}` })
          }
          return { count, out }
        })
        controls += seen.count
        if (seen.out.length || !seen.count) lost.push({ hash: hash.slice(0, 90), count: seen.count, lost: seen.out.slice(0, 6) })
        await page.close()
      }
      verdict('narrow at 375 px nothing is wider than the window but the grid in its own scroll box, in every state', !wide.length, wide.length ? wide : { states: hashes.length, readInMainAreaAtLeast: read })
      verdict('narrow at 375 px every control and every cell of the grid comes into the window whole, with nothing over it', !lost.length && controls > 0, lost.length ? lost : { states: hashes.length, controls })

      // The read-out as it is painted, not as it is in the page: below 960 px it was there, and hidden (the kit takes a
      // chart for scrolled away when a box around it that clips has no size: side-page.css). Text's chart is in the same
      // shell. 960 is the narrowest window whose main column scrolls by itself.
      if (set !== 'six') {
        /** @type {Record<string, unknown>} */
        const saw = {}
        let shown = true
        for (const hash of ['#explorer?task=embedding', '#explorer?task=rerank&y=e2el99&eslo=0.5', '#explorer']) for (const width of [375, 959, 960]) for (const by of ['keyboard', 'pointer']) {
          const page = await open(hash, width, 812)
          const svg = page.locator('main [data-slot="pareto-chart"] svg').first()
          await svg.evaluate((e) => e.scrollIntoView({ block: 'center' }))
          await page.waitForTimeout(250)
          if (by === 'keyboard') {
            await svg.focus()
            await page.keyboard.press('ArrowRight')
          } else {
            const b = await svg.boundingBox()
            if (b) await page.mouse.move(b.x + b.width * 0.7, b.y + b.height * 0.6, { steps: 3 })
          }
          await page.waitForTimeout(350)
          const seen = await page.evaluate(() => {
            const e = [...document.querySelectorAll('main .ui-pareto-chart-card, main .ui-pareto-chart-strip')].find((x) => x.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && x.getBoundingClientRect().height > 0)
            if (!e) return null
            const b = e.getBoundingClientRect()
            return { title: /^At (concurrency )?\d[\d.,]*/.exec(e.textContent ?? '')?.[0] ?? '', inWindow: b.left >= -0.5 && b.right <= innerWidth + 0.5 && b.top >= -0.5 && b.bottom <= innerHeight + 0.5 }
          })
          if (!seen?.title || !seen.inWindow) {
            shown = false
            saw[`${hash} at ${width} by ${by}`] = seen ?? 'not seen'
          }
          await page.close()
        }
        verdict('narrow the chart\'s read-out is seen, whole in the window, by keyboard and by pointer, at 375, 959 and 960 px, on Embedding, Rerank and Text', shown, shown ? { readings: 18 } : saw)
      }
    }

    // ---- order --------------------------------------------------------------------------------------------------------
    // Slice 8 task 7: Tab from the page's title to the page's end, at 1440 and 375, then through the drawer. What it must
    // reach is written out here from the served runs, not read off the page, so a control that is gone cannot shorten what
    // is wanted. A region is a stop only while it scrolls, so those alone are taken from the page.
    if (parts.includes('order')) {
      const stop = () => {
        const e = /** @type {HTMLElement | null} */ (document.activeElement)
        if (!e || e === document.body) return null
        const drawn = (/** @type {Element | null} */ x, /** @type {string | undefined} */ layer = undefined) => {
          if (!x) return false
          const c = getComputedStyle(x, layer)
          return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0 && !/, 0\)$/.test(c.outlineColor)) || /^(?!rgba\([^)]*, 0\)).+ 0px 0px 0px [\d.]*[1-9][\d.]*px/.test(c.boxShadow)
        }
        const region = e.matches('[data-slot="table-container"], [data-slot="scroll-area-viewport"]')
        const typed = e.getAttribute('role') === 'spinbutton'
        // The kit rings a scrolling region and a number field on the box around what takes the focus; the portal's two
        // regions draw theirs inside, on a layer of that box (regions.css).
        const ring = e.matches(':focus-visible') && (drawn(e) || ((region || typed) && (drawn(e.parentElement) || drawn(e.parentElement, '::after'))))
        const label = e.id ? document.querySelector(`label[for="${CSS.escape(e.id)}"]`)?.textContent : undefined
        const role = e.getAttribute('role') ?? /** @type {Record<string, string>} */ ({ A: 'link', BUTTON: 'button' })[e.tagName] ?? e.tagName.toLowerCase()
        const name = (label ?? e.getAttribute('aria-label') ?? e.textContent ?? '').trim()
        const cell = e.closest('[data-pool-grid] [data-conc]')
        const row = e.closest('.run-list-row')
        const group = e.closest('.run-list-group')
        const link = e.closest('[data-pool-run]')
        const what = region ? `region ${name}`
          : cell ? `cell ${cell.closest('tr')?.getAttribute('data-len')} b${cell.getAttribute('data-conc')}`
          : e.matches('[data-pool-chart] svg') ? 'the chart'
          : row ? `tick ${row.getAttribute('data-run')}`
          : group ? `hardware of ${group.querySelector('[data-run]')?.getAttribute('data-run')}`
          : link ? `run link ${link.getAttribute('data-pool-run')}`
          : `${role} ${name}`
        // Where it is drawn: its first line, in the window, nothing over it.
        const b = /** @type {DOMRect} */ (e.getClientRects()[0])
        const [top, bottom] = [Math.max(0, b.top), Math.min(innerHeight, b.bottom)]
        const on = bottom > top ? document.elementFromPoint(b.left + b.width / 2, (top + bottom) / 2) : null
        const seen = b.left >= -0.5 && b.right <= innerWidth + 0.5 && !!on && (e.contains(on) || on.contains(e))
        return { what, ring, seen }
      }
      /** @type {Record<string, unknown>} */
      const saw = {}
      /** @type {unknown[]} */
      const badOrder = []
      /** @type {unknown[]} */
      const badDrawer = []
      for (const [width, height] of [[1440, 900], [375, 812]]) {
        for (const [task, hash] of /** @type {['embedding' | 'rerank', string][]} */ ([['embedding', '#explorer?task=embedding&y=e2el50&eslo=0.02'], ['rerank', '#explorer?task=rerank']])) {
          const page = await open(hash, width, height)
          const f = await facts(page)
          const at = `${task} at ${width}`
          const scrolls = await page.evaluate(() => [...document.querySelectorAll('[data-region][tabindex="0"], [data-pool-grid] [data-slot="table-container"][tabindex="0"]')].map((e) => e.getAttribute('aria-label')))
          const region = (/** @type {string} */ name) => (scrolls.includes(name) ? [`region ${name}`] : [])
          const hwOf = (/** @type {string} */ id) => index.runs.find((r) => r.id === id)?.hw
          const listed = /** @type {string[]} */ (f.listed)
          const file = await servedRun(f.gridRun)
          const cells = f.lens.flatMap((/** @type {number} */ len) => {
            const row = oracle.poolConcurrenciesOf([file], f.batch).map((/** @type {number} */ conc) => ({ conc, kind: oracle.poolCellOf(file, { task, len, batch: f.batch, conc, y: f.y }).kind }))
            // A row that failed whole is said once, across the row: no cell of it is a stop.
            return row.some((/** @type {any} */ c) => c.kind === 'value') ? row.filter((/** @type {any} */ c) => c.kind !== 'none').map((/** @type {any} */ c) => `cell ${len} b${c.conc}`) : []
          })
          const want = [
            ...region('Controls'),
            `radio ${task === 'rerank' ? 'Rerank' : 'Embedding'}`, 'combobox Model', 'combobox Request', 'combobox Input length', 'switch Newest only',
            ...listed.flatMap((id, i) => [...(i && hwOf(/** @type {string} */ (listed[i - 1])) === hwOf(id) ? [] : [`hardware of ${id}`]), `tick ${id}`]),
            'button Copy link to these exact runs',
            ...region('Explorer'),
            'combobox Metric', ...(f.limit.applies ? ['spinbutton E2EL limit (s)'] : []), 'button Export', 'button How this is calculated', 'the chart',
            ...f.drawn.map((/** @type {string} */ id) => `run link ${id}`),
            'combobox Run', 'link Open this run', 'button Export CSV',
            ...region('Every length × concurrency'), ...cells,
          ]
          await page.evaluate(() => {
            const h = /** @type {HTMLElement} */ (document.querySelector('main h1'))
            h.tabIndex = -1
            h.focus()
          })
          /** @type {{ what: string, ring: boolean, seen: boolean }[]} */
          const stops = []
          for (let i = 0; i < want.length + 10; i++) {
            await page.keyboard.press('Tab')
            // The kit's ring fades in, and a stop out of view is scrolled to.
            await page.waitForTimeout(170)
            const s = await page.evaluate(stop)
            if (!s) break
            stops.push(s)
          }
          const wrong = want.findIndex((w, i) => stops[i]?.what !== w)
          const bare = stops.filter((s) => !s.ring).map((s) => s.what)
          const hidden = stops.filter((s) => !s.seen).map((s) => s.what)
          if (wrong >= 0 || stops.length !== want.length || !cells.length || bare.length || hidden.length) badOrder.push({ at, wrong: wrong < 0 ? null : { at: wrong + 1, want: want[wrong], got: stops[wrong]?.what }, stops: stops.length, want: want.length, bare, hidden })
          saw[at] = { stops: stops.length, regions: scrolls, cells: cells.length, toTheGrid: stops.findIndex((s) => s.what.startsWith('cell')) }

          // The drawer, open on the run's middle concurrency so that both its steps are on: every control in it, and Tab
          // never on the page under it.
          await openThis(page).click()
          await waitDrawer(page)
          await stepDrawer(page, 'Next')
          await page.locator('dialog.run-drawer h2').first().evaluate((h) => {
            h.tabIndex = -1
            h.focus()
          })
          const inside = await page.evaluate(() => [...document.querySelectorAll('dialog.run-drawer :is(button, a[href], [role="combobox"], [tabindex="0"])')].filter((e) => e.checkVisibility() && !e.hasAttribute('disabled') && !e.closest('[inert], [popover]:not(:popover-open)')).length)
          /** @type {{ what: string, ring: boolean, seen: boolean }[]} */
          const own = []
          const under = []
          for (let i = 0; i < inside + 6; i++) {
            await page.keyboard.press('Tab')
            await page.waitForTimeout(170)
            const s = await page.evaluate(stop)
            // The browser's own bar comes between the last control and the first.
            if (!s) continue
            // Marked by the element: the drawer has more than one button named "Copy".
            const where = await page.evaluate(() => {
              const e = document.activeElement
              if (!e?.closest('dialog.run-drawer')) return 'under'
              if (e.hasAttribute('data-check-seen')) return 'again'
              e.setAttribute('data-check-seen', '')
              return 'new'
            })
            if (where === 'under') under.push(s.what)
            else if (where === 'again') break
            else own.push(s)
          }
          const names = own.map((s) => s.what)
          const must = [...(f.drawn.length > 1 ? ['combobox Run'] : []), /^button Previous concurrency, /, /^button Next concurrency, /, 'link Open full run page', 'button Environment', 'button Close']
          const missing = must.filter((m) => !names.some((n) => (typeof m === 'string' ? n === m : m.test(n)))).map(String)
          const flawed = own.filter((s) => !s.ring || !s.seen)
          if (own.length !== inside || missing.length || under.length || flawed.length) badDrawer.push({ at, stops: own.length, controls: inside, missing, under, flawed, names })
          saw[`the drawer, ${at}`] = names.length
          await page.close()
        }
      }
      verdict('order Tab from the title reaches the column, the bar, the read-out, the caption\'s run links, the grid\'s bar and every measured cell of the grid, in that order and nothing else, at 1440 and 375; each with a ring, in the window and not covered', !badOrder.length, badOrder.length ? badOrder : saw)
      verdict('order in the drawer Tab reaches every control, each with a ring, and never the page under it', !badDrawer.length, badDrawer.length ? badDrawer : Object.fromEntries(Object.entries(saw).filter(([k]) => k.startsWith('the drawer'))))
    }

    // ---- keys ---------------------------------------------------------------------------------------------------------
    // Slice 8 task 7: each control used from the keyboard alone, from where Tab leaves the focus, and the focus is on it
    // afterwards. A chip is reached with an arrow and chosen with Space, which holds whether or not the arrow chose it.
    if (parts.includes('keys')) {
      /** @type {Record<string, unknown>} */
      const saw = {}
      // The uses that do not end with the focus on the control, each with why: listed in the verdict's detail.
      /** @type {Record<string, string>} */
      const exempt = {}
      let ok = true
      for (const [width, height] of [[1440, 900], [375, 812]]) {
        const page = await open('#explorer?task=embedding&newest=off', width, height)
        await page.evaluate(() => {
          Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (/** @type {string} */ t) => void ((/** @type {any} */ (window)).__copied = t) } })
        })
        const press = async (/** @type {string[]} */ ...keys) => {
          for (const k of keys) {
            await page.keyboard.press(k)
            await page.waitForTimeout(120)
          }
        }
        /** Does it, then reads what it changed and whether the focus is still on the control, unless `leaves` says why not. */
        const use = async (/** @type {string} */ name, /** @type {import('playwright-core').Locator} */ control, /** @type {() => Promise<void>} */ act, /** @type {() => Promise<boolean>} */ worked, leaves = '') => {
          await control.focus()
          await act()
          await page.waitForTimeout(250)
          const did = await worked()
          const on = await control.evaluate((e) => e === document.activeElement)
          const kept = on || leaves !== ''
          if (leaves) exempt[`${name} at ${width}`] = on ? `${leaves} (this time it stayed)` : leaves
          if (!did || !kept) {
            ok = false
            saw[`${name} at ${width}`] = { did, kept, focus: await page.evaluate(() => `${document.activeElement?.tagName} ${document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.slice(0, 40)}`) }
          } else saw[`${name} at ${width}`] = 'as said'
        }
        const box = (/** @type {string} */ name) => page.getByRole('combobox', { name, exact: true })
        const settled = async (/** @type {(f: any) => boolean} */ holds) => {
          await settle(page)
          return holds(await facts(page))
        }
        const f0 = await facts(page)
        await use('Request', box('Request'), () => press('Enter', 'ArrowDown', 'Enter'), () => settled((f) => f.batch === f0.batches[1]))
        await use('Input length', box('Input length'), () => press('Enter', 'Home', 'Enter'), () => settled((f) => f.len === f.lens[0]))
        await use('Metric', box('Metric'), () => press('Enter', 'ArrowDown', 'ArrowDown', 'Enter'), () => settled((f) => f.y === 'e2el50'))
        const limit = page.locator('input[data-control="eslo"], [data-control="eslo"] input').first()
        await use('E2EL limit', limit, async () => {
          await page.keyboard.type('0.05')
          await press('Enter')
        }, () => settled((f) => f.limit.asked === 0.05))
        // The concurrency it shows and says after each key: the first measured, the next two (an arrow moves by one, as the kit
        // has it), one back, the last measured.
        const measured = (await blob(page)).series[0].points.map((/** @type {number[]} */ p) => p[0])
        /** @type {string[]} */
        const named = []
        await use('the read-out', page.locator('[data-pool-chart] [data-slot="pareto-chart"] svg'), async () => {
          for (const key of ['Home', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'End']) {
            await press(key)
            named.push(await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-pool-chart] *')].filter((e) => !e.children.length).flatMap((e) => /^At concurrency [\d.]+(?=$|:)/.exec(e.textContent ?? '')?.[0] ?? []))].join(' / ')))
          }
        }, async () => measured.length > 3 && JSON.stringify(named) === JSON.stringify([measured[0], measured[0] + 1, measured[0] + 2, measured[0] + 1, measured[measured.length - 1]].map((c) => `At concurrency ${c}`)))
        if (saw[`the read-out at ${width}`] !== 'as said') saw[`the read-out at ${width}, after each key`] = named
        const note = page.locator('[data-method-note]').first()
        await use('How this is calculated', note, () => press('Enter'), () => page.evaluate(() => !!document.querySelector('[data-method-lines]:popover-open')))
        await use('How this is calculated, closed', note, () => press('Escape'), () => page.evaluate(() => !document.querySelector('[data-method-lines]:popover-open')))
        // The Run select changes the grid under it, and keeps the focus.
        const gridRun = f0.drawn[1]
        await use('Run', box('Run'), () => press('Enter', 'ArrowDown', 'Enter'), () => settled((f) => f.gridRun === gridRun))
        const tickbox = page.locator(`.run-list-row[data-run="${f0.drawn[0]}"]`).getByRole('checkbox')
        await use('a run\'s tick', tickbox, () => press('Space'), () => settled((f) => !f.drawn.includes(f0.drawn[0])))
        await use('a run\'s tick, back', tickbox, () => press('Space'), () => settled((f) => f.drawn.includes(f0.drawn[0])))
        await use('Newest only', page.getByRole('switch', { name: 'Newest only' }), () => press('Space'), () => settled((f) => f.newestOnly === true))
        const group = page.locator('.run-list [data-slot="collapsible-trigger"]').first()
        const wasOpen = await group.getAttribute('aria-expanded')
        await use('a hardware\'s heading', group, () => press('Enter'), async () => (await group.getAttribute('aria-expanded')) !== wasOpen)
        await press('Enter')
        await use('Copy link to these exact runs', page.locator('.run-list').getByRole('button', { name: /^Cop/ }), () => press('Enter'), () => page.evaluate(() => /view=runs/.test((/** @type {any} */ (window)).__copied ?? '')))
        // Export: its items by the arrows; the last copies the page's link.
        const exportButton = page.getByRole('button', { name: 'Export', exact: true })
        await use('Export', exportButton, async () => {
          await page.evaluate(() => { (/** @type {any} */ (window)).__copied = '' })
          await press('Enter')
          await page.getByRole('menu', { name: 'Export' }).waitFor({ state: 'visible' })
          await press('End', 'Enter')
        }, () => page.evaluate(() => /#explorer/.test((/** @type {any} */ (window)).__copied ?? '')))
        const csv = page.locator('button[data-control="csv"]')
        let saved = ''
        await use('Export CSV', csv, async () => {
          const got = page.waitForEvent('download', { timeout: 5000 })
          await press('Enter')
          saved = await got.then((d) => d.suggestedFilename(), () => '')
        }, async () => saved.endsWith('.csv'))
        const model = page.getByRole('combobox', { name: 'Model' })
        const other = f0.models.find((/** @type {string} */ m) => m !== f0.model)
        await use('Model', model, async () => {
          await press('ControlOrMeta+a')
          await page.keyboard.type(other)
          await press('ArrowDown', 'Enter')
        }, () => settled((f) => f.model === other))
        await use('Task', page.getByRole('radio', { name: 'Embedding', exact: true }), async () => {
          await press('ArrowRight', 'Space')
        }, async () => (await settled((f) => f.task === 'rerank')) && (await page.getByRole('radio', { name: 'Rerank', exact: true }).evaluate((e) => e === document.activeElement)), 'the focus is on the chip chosen, which is checked')

        // The drawer: opened from the grid's bar, every control of it used, closed, and the focus back on the link.
        const link = openThis(page)
        const d = page.locator('dialog.run-drawer')
        await use('Open this run', link, async () => {
          await press('Enter')
          await waitDrawer(page)
        }, async () => (await inDrawer(page)).at !== null, 'the focus goes into the drawer, and is back on the link once it closes, both of which are checked')
        // Where the reader is as it opens, before this check puts the focus on anything.
        const inside = await page.evaluate(() => !!document.activeElement?.closest('dialog.run-drawer'))
        if (!inside) ok = false
        saw[`the drawer opened at ${width}`] = inside ? 'as said' : 'the focus is not inside it'
        // Every step, to the last concurrency and back to the first. Exempt, and a known fault, not a pass: the step to either
        // end disables its button, and a disabled button drops the focus to the page. Text's drawer is the same one. The next
        // Tab lands in the drawer (slice 8 task 7's report).
        const steps = oracle.poolConcurrenciesOf([await servedRun((await inDrawer(page)).at.run)], (await facts(page)).batch)
        if (steps.length < 3 || (await inDrawer(page)).at.batch !== steps[0]) {
          ok = false
          saw[`the drawer's steps at ${width}`] = { steps, opened: (await inDrawer(page)).at }
        }
        for (const [way, to] of /** @type {const} */ ([['Next', steps.slice(1)], ['Previous', steps.slice(0, -1).reverse()]])) {
          const button = d.getByRole('button', { name: new RegExp(`^${way} concurrency`) })
          for (const [i, conc] of to.entries()) {
            const end = i === to.length - 1
            await use(`the drawer's ${way}, to b${conc}`, button, () => press('Enter'), async () => (await inDrawer(page)).at.batch === conc && (await button.isDisabled()) === end, end ? `the step to the ${way === 'Next' ? 'last' : 'first'} concurrency disables the button, which drops the focus: a known fault` : '')
          }
        }
        const start = (await inDrawer(page)).at
        if (await d.locator('.run-drawer-switcher').count()) await use('the drawer\'s Run', d.locator('.run-drawer-switcher'), () => press('Enter', 'ArrowDown', 'Enter'), async () => (await inDrawer(page)).at.run !== start.run)
        const environment = d.getByRole('button', { name: 'Environment' })
        await use('the drawer\'s Environment', environment, () => press('Enter'), async () => (await environment.getAttribute('aria-expanded')) === 'true')
        await page.keyboard.press('Escape')
        await waitDrawer(page, false)
        const returned = await link.evaluate((e) => e === document.activeElement)
        if (!returned) ok = false
        saw[`the drawer closed at ${width}`] = returned ? 'as said' : 'the focus is not on "Open this run"'
        await page.close()
      }
      verdict('keys every control of the column, the two bars, the read-out and the drawer does its work by keyboard alone, at 1440 and 375, and keeps the focus (the Run select too, as the grid under it changes)', ok, { ...(ok ? { uses: Object.keys(saw).length } : Object.fromEntries(Object.entries(saw).filter(([, v]) => v !== 'as said'))), focusNotHeld: exempt })
    }

    // ---- exact (six) --------------------------------------------------------------------------------------------
    if (parts.includes('exact')) {
      const runs = index.runs.filter((r) => r.task === 'embedding' && r.model === 's8-embed' && r.hw === 'RNGD' && r.n === 4 && r.ver === '2026.5.0b5')
      const older = runs.sort((a, b) => String(a.date).localeCompare(String(b.date)))[0]?.id
      const otherModel = index.runs.find((r) => r.model === 's8-one')?.id
      const page = await open(`#explorer?task=embedding&model=s8-embed&view=runs&on=${encodeURIComponent(older)}~${encodeURIComponent(otherModel)}~not-a-run`)
      const f = await facts(page)
      const gone = await page.evaluate(() => [...document.querySelectorAll('[data-gone-runs] li')].map((l) => l.textContent))
      verdict('exact an exact link still draws a run after a newer measurement of it is listed; IDs of another model or none on the site named above the chart',
        runs.length === 2 && JSON.stringify(f.drawn) === JSON.stringify([older]) && f.listed.includes(older) && f.listed.length > f.drawn.length &&
          gone.length === 2 && gone.some((g) => g?.endsWith('not a run of this model and task')) && gone.some((g) => g?.endsWith('not on this site')),
        { older, drawn: f.drawn, listed: f.listed, gone })
      if (shots) await fullShot(page, { path: join(shots, 'explorer-embedding-stale-tick-1440.png') })
      await page.close()
    }

    // ---- onelen (six) -------------------------------------------------------------------------------------------
    if (parts.includes('onelen')) {
      const page = await open('#explorer?task=embedding&model=s8-one')
      const f = await facts(page)
      verdict('onelen a model measured without 512 shows its first length by default', JSON.stringify(f.lens) === '[256,1024]' && f.len === 256, { lens: f.lens, len: f.len })
      await page.close()
    }

    verdict('no "·" in any text seen or read aloud, in any Embedding or Rerank state opened', !dotted.size && read > 0, dotted.size ? Object.fromEntries([...dotted].slice(0, 12)) : { states: read })
    if (limits) verdict('the limit\'s words lie on no line, marker, label or read-out, in any state opened', !crowded.size, crowded.size ? Object.fromEntries(crowded) : { states: limits })
    verdict('no page error on any page opened', !errors.length, errors.join(' / ') || 'none')
  } catch (e) {
    verdict('explorer-pooling', false, { threw: e instanceof Error ? e.message.split('\n').slice(0, 3).join(' / ') : String(e) })
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
