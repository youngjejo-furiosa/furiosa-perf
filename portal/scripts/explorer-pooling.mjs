/// <reference lib="dom" />
// Embedding and Rerank in Explorer's frame (slice 8 tasks 2 and 3; D151-D158, D163, D168): the address, the column, the
// bar, the head, the states, `#embed` and the chart (its place says what it shows: `data-pool-chart`). Run by
// `npm run checks` against the assembled site; on its own, against the Vite dev server on 5181 (harness.mjs
// explorerApp). With `--set six`, on the six set's site (served by browser-checks.mjs beside the main one), its own
// parts; every verdict then starts "six: ". Exit 1 on any FAIL.
//
// Main set (bge-m3, bge-reranker-v2-m3 and the s5 models):
//   arrive    a fresh #explorer?task=embedding writes nothing (no rewrite, no entry); the defaults: the first model by
//             name, one text per request, 512 where measured, Total TPS (Pairs / s on Rerank), and the runs ticked as
//             the old rule ticks them (source-oracle.testing.ts poolingSelectionOf, from the served index)
//   history   Model, Request, Input length and a tick each add one Back step; Task, the metric and "Newest only" none;
//             each survives a reload
//   keep      unknown `y`, `table` and `eslo` fall back and stay in the address; `x`, `slo` and the power keys are
//             never written here, and Text shows its SLO again on return; `table` naming a drawn run picks the grid's
//             run
//   absent    on both tasks, not in the page: SLO, the Power and cost card, the X chips, Y scale, Rack chart, the view
//             switch, Reference run
//   ticks     an old `on` naming no run of the model gives the defaults; `view=runs&on=` gives "No run ticked."
//   embed     #embed opens Embedding with the Explorer tab marked; Run details marks none
//   selects   no select cuts its words at 1440 or 1280, on either task: every option's words fit its trigger
//   boxes     at 1440 x 900 and 1280 x 720, the boxes of Task, Model, the scenario row, the Compare card's top and the
//             metric select across task changes (Text, Embedding, Rerank) and metric changes: 0 px
//   still     with a limit set, every metric of each task in turn: the same boxes, the limit field's while it is drawn, and
//             the top of the card under the chart: 0 px, also where the overlap sentence comes and goes
//   chart     every metric of each task: each point in the chart's blob is the served file's, read again (12 digits), a
//             failed or unmeasured one absent; each line's stroke is D39's colour for its run and its swatch's in the run
//             list; no line is dashed
//   limit     the E2EL limit field and its line on the three lower-is-better metrics alone, right after the metric; a
//             typed limit replaces the entry and survives a reload; the line is flat and on the plot; no value is cut
//   readout   by keyboard: the read-out opens, its multiples the first RNGD run over each other line, on show with three
//             runs at 1440 and 1280
//   note      "How this is calculated": three lines, the RPS sent on queries alone; the caption's words
//   empty     Rerank at 4096: "Every run failed at this input length", with its reason, and no limit line alone
// Six set (s8-embed, s8-one, s8-rerank):
//   chart     as above: six runs, three of them RNGD and three RTX PRO 6000, a failed point between two measured ones
//   still     as above, on six runs
//   exact     an exact link still draws a run after a newer measurement of it is listed; a ticked ID of another model
//             or none on the site named above the chart
//   onelen    a model measured without 512 shows its first length by default
//
//   node scripts/explorer-pooling.mjs [--base <url>] [--set six] [--only arrive,history] [--shots dir]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, printVerdict, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const MAIN_PARTS = ['arrive', 'history', 'keep', 'absent', 'ticks', 'embed', 'selects', 'boxes', 'still', 'chart', 'limit', 'readout', 'note', 'empty']
const SIX_PARTS = ['exact', 'onelen', 'selects', 'still', 'chart']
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

  const settle = async (/** @type {Page} */ page, text = false) => {
    await page.waitForFunction(text ? TEXT_READY : READY, null, { timeout: 15000 })
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
    await page.waitForTimeout(250)
  }
  /** A fresh page on an address, Embedding or Rerank's view settled. */
  const open = async (/** @type {string} */ hash, width = 1440, height = 1000) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(`${hash.slice(0, 60)}: ${e.message}`))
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
        await page.goto(app.base + `#explorer?task=${task}`)
        const first = await at(page)
        await settle(page)
        await page.waitForTimeout(500)
        const later = await at(page)
        const f = await facts(page)
        const want = expected(task)
        const lens = f.lens ?? []
        verdict(`arrive ${task}: a fresh link writes nothing (no rewrite, no entry)`, later.hash === first.hash && later.length === first.length, { first, later })
        verdict(`arrive ${task}: the first model by name, the smallest request, the length shown by default is 512 where measured (else the first), ${task === 'rerank' ? 'Pairs / s' : 'Total TPS'}`,
          f.model === want.model && f.batch === Math.min(...f.batches) && f.len === (lens.includes(512) ? 512 : lens[0]) && f.y === (task === 'rerank' ? 'seq' : 'tok'),
          { model: f.model, want: want.model, batches: f.batches, batch: f.batch, lens, len: f.len, y: f.y })
        verdict(`arrive ${task}: the defaults tick every run at its hardware's newest version, in the old order (the served index, read again)`,
          JSON.stringify(f.listed) === JSON.stringify(want.listed) && JSON.stringify(f.drawn) === JSON.stringify(want.ticked),
          { listed: f.listed, wantListed: want.listed, drawn: f.drawn, wantTicked: want.ticked })
        const head = await page.evaluate(() => ({
          title: document.querySelector('.side-page-main h2')?.textContent ?? '',
          line: document.querySelector('.side-page-main [data-basis="1"]')?.textContent ?? '',
        }))
        verdict(`arrive ${task}: the head is the metric over "model, task, ISL, request"`,
          head.title === (task === 'rerank' ? 'Pairs / s' : 'Total TPS') && head.line === `${f.model}, ${task === 'rerank' ? 'Rerank' : 'Embedding'}, ISL ${f.len}, ${task === 'rerank' ? `${f.batch} documents / query` : f.batch === 1 ? '1 text / request' : `${f.batch} texts / request`}`,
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
      await step('metric', () => choose(page, 'Y axis · metric', 'E2EL p99 (s)'), (f) => f.y === 'e2el99')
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
      verdict('keep unknown y, table and eslo fall back (Total TPS, the first drawn run, no limit) and stay in the address',
        f.y === 'tok' && f.gridRun === f.drawn[0] && f.limit.asked === null && q.y === 'tps_kw' && q.table === 'nope' && q.eslo === '-1', { y: f.y, gridRun: f.gridRun, limit: f.limit, q })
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
      await choose(page, 'Y axis · metric', 'RPS')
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
            power: !!document.querySelector('[data-group="power"]'),
            switches: [...document.querySelectorAll('[role="switch"]')].map((s) => s.getAttribute('aria-label') ?? document.querySelector(`label[for="${s.id}"]`)?.textContent ?? ''),
          }
        })
        const gone = ['SLO · tok/s per user', 'X axis', 'Y scale', 'Rack chart', 'View', 'Reference run', 'Server power', 'Rack power', 'Power and cost']
        const found = gone.filter((g) => seen.labels.includes(g))
        verdict(`absent ${task}: SLO, the Power and cost card, the X chips, Y scale, Rack chart, the view switch and Reference run are not in the page`,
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
              const trigger = /** @type {HTMLElement | null} */ (document.querySelector('[role="toolbar"] [role="combobox"]'))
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
              metric: r(document.querySelector('[role="toolbar"] [role="combobox"]')),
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
            await choose(page, 'Y axis · metric', y)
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
    const blob = async (/** @type {Page} */ page) => JSON.parse((await page.locator('[data-pool-chart]').getAttribute('data-pool-facts')) ?? 'null')
    // Six runs at one request: every run of s8-embed but the older measurement and H100's.
    const sixRuns = () => index.runs.filter((r) => r.model === 's8-embed' && !r.hw.startsWith('H100') && !String(r.date).startsWith('2026-11-28')).map((r) => r.id)
    const SIX_HASH = () => `#explorer?task=embedding&model=s8-embed&view=runs&on=${encodeURIComponent(sixRuns().join('~'))}`

    // ---- still --------------------------------------------------------------------------------------------------------
    if (parts.includes('still')) {
      for (const [w, h] of [[1440, 900], [1280, 720]]) {
        /** @type {unknown[]} */
        const moved = []
        let steps = 0
        let overlaps = 0
        const seenOverlap = new Set()
        const starts = set === 'six' ? [['embedding', SIX_HASH()]] : [['embedding', '#explorer?task=embedding'], ['embedding', '#explorer?task=embedding&model=s5-embed'], ['rerank', '#explorer?task=rerank']]
        for (const [task, hash] of starts) {
          const page = await open(`${hash}&eslo=0.02`, w, h)
          /** @type {Record<string, string>} */
          const first = {}
          const words = await page.evaluate(() => [...document.querySelectorAll('[role="toolbar"] [role="listbox"] [role="option"]')].map((o) => o.textContent ?? ''))
          const names = words.length ? words : (/** @type {string} */ (task) === 'rerank' ? ['Total TPS', 'Pairs / s', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'] : ['Total TPS', 'RPS', 'E2EL p50 (s)', 'E2EL p99 (s)', 'Run duration (s)'])
          for (const y of ['', ...names]) {
            if (y) await choose(page, 'Y axis · metric', y)
            const now = await page.evaluate(() => {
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
                boxes: {
                  task: r(group?.querySelector('[data-slot="toggle-group"]')),
                  model: r(group?.querySelector('[role="combobox"]')),
                  row: r(group?.querySelector('[data-slot="grid"]')),
                  compareTop: r(document.querySelector('[data-group="compare"] [data-slot="card-header"]')),
                  metric: r(document.querySelector('[role="toolbar"] [role="combobox"]')),
                  limit: r(document.querySelector('[data-control="eslo"]')),
                  head: r(document.querySelector('[data-pool-chart]')?.closest('[data-slot="card"]')?.querySelector('h2'), false),
                  gridCard: r(grid, false),
                },
              }
            })
            steps++
            if (now.overlap) overlaps++
            seenOverlap.add(now.overlap)
            for (const [k, v] of Object.entries(now.boxes)) {
              if (v === null) {
                if (k !== 'limit') moved.push({ at: `${hash.slice(0, 60)} ${y}`, control: k, missing: true })
              } else if (first[k] === undefined) first[k] = v
              else if (first[k] !== v) moved.push({ at: `${hash.slice(0, 60)} ${y}`, control: k, from: first[k], to: v })
            }
          }
          if (first.limit === undefined) moved.push({ at: hash, control: 'limit', missing: true })
          await page.close()
        }
        verdict(`still at ${w} x ${h} with a limit set, no control and no card moves on any metric change${set === 'six' ? ', on six runs' : ', the overlap sentence coming and going'} (0 px)`,
          !moved.length && (set === 'six' || seenOverlap.size === 2), moved.length ? moved : { steps, overlaps })
      }
    }

    // ---- chart --------------------------------------------------------------------------------------------------------
    if (parts.includes('chart')) {
      const states = set === 'six'
        ? [['embedding', SIX_HASH()], ['embedding', '#explorer?task=embedding&model=s8-embed&len=8192'], ['embedding', '#explorer?task=embedding&model=s8-embed&batch=16&len=2048'], ['rerank', '#explorer?task=rerank&model=s8-rerank']]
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
      for (const [task, hash] of /** @type {['embedding' | 'rerank', string][]} */ (states)) {
        const page = await open(hash)
        for (const y of METRICS[task]) {
          await page.goto(app.base + `${hash}&y=${y}`)
          await page.waitForFunction((want) => JSON.parse(document.querySelector('[data-pool-chart]')?.getAttribute('data-pool-facts') ?? '{}').y === want, y, { timeout: 15000 })
          await settle(page)
          const f = await blob(page)
          const r = await facts(page)
          const where = `${hash.slice(0, 70)} ${y}`
          if (f?.y !== y || JSON.stringify(f.series.map((/** @type {any} */ x) => x.run)) !== JSON.stringify(r.drawn)) badValues.push(`${where}: draws ${f?.y} of ${f?.series.length} runs`)
          /** @type {[number, number][][]} */
          const curves = []
          for (const line of f.series) {
            const file = await servedRun(line.run)
            const want = oracle.poolCurveOf(file, { len: f.len, batch: f.batch, y })
            curves.push(want)
            const same = want.length === line.points.length && want.every((/** @type {[number, number]} */ p, /** @type {number} */ i) => p[0] === line.points[i][0] && p[0] === line.points[i][1] && oracle.agree(p[1], line.points[i][2]))
            if (!same) badValues.push(`${where} ${line.name}: ${JSON.stringify(line.points)}, source ${JSON.stringify(want)}`)
            points += want.length
            absent += oracle.poolFailuresOf(file, { len: f.len, batch: f.batch }).points - want.length
          }
          const drawn = r.drawn.map((/** @type {string} */ id) => index.runs.find((x) => x.id === id))
          const colours = oracle.poolColoursOf(drawn)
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
          for (const c of [...seen.strokes, ...seen.swatches]) if (c.want !== c.got) badColours.push(`${where} ${c.run.slice(0, 40)}: ${c.got}, not ${c.want}`)
          if (r.drawn.length === 6 && !sixColours) sixColours = f.series.map((/** @type {any} */ x, /** @type {number} */ i) => `${x.name} ${colours[i]}`)
        }
        await page.close()
      }
      verdict('chart every point drawn is the served file\'s to 12 digits, on every metric; a failed or unmeasured one is absent, never zero', !badValues.length && points > 0 && (set === 'main' || absent > 0), badValues.length ? badValues : { points, absent })
      verdict('chart the overlap sentence names the runs whose values are the same at every concurrency and no other, the shared-colour sentence those in one colour', !badWords.length && overlapped > 0, badWords.length ? badWords : { overlapped })
      verdict('chart each line is solid, in its run\'s colour by D39, and so is its swatch in the run list', !badColours.length && lines > 0, badColours.length ? badColours : { lines, ...(sixColours ? { sixColours } : {}) })
    }

    // ---- limit --------------------------------------------------------------------------------------------------------
    if (parts.includes('limit')) {
      /** @type {string[]} */
      const bad = []
      /** @type {unknown[]} */
      const cuts = []
      for (const task of /** @type {const} */ (['embedding', 'rerank'])) {
        for (const y of METRICS[task]) {
          // Below every value, among them, and far above.
          for (const eslo of ['0.0001', '0.02', '50']) {
            const page = await open(`#explorer?task=${task}&y=${y}&eslo=${eslo}`)
            const f = await blob(page)
            const seen = await page.evaluate(() => {
              const bar = document.querySelector('[role="toolbar"]')
              const svg = /** @type {SVGSVGElement} */ (document.querySelector('[data-pool-chart] svg'))
              const axis = [...svg.querySelectorAll('.ui-pareto-chart-tick')].map((t) => ({ text: t.textContent ?? '', x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')) }))
              const box = svg.getBoundingClientRect()
              return {
                labels: [...(bar?.querySelectorAll('label') ?? [])].map((l) => l.textContent),
                value: /** @type {HTMLInputElement | null} */ (bar?.querySelector('[role="spinbutton"]'))?.value ?? null,
                names: [...svg.querySelectorAll('.ui-pareto-chart-name, [class*="legend-name"]')].map((t) => t.textContent),
                curves: [...svg.querySelectorAll('.ui-pareto-chart-curve')].map((p) => {
                  const b = p.getBoundingClientRect()
                  return { stroke: getComputedStyle(p).stroke, top: b.top - box.top, bottom: b.bottom - box.top, height: b.height }
                }),
                dots: [...svg.querySelectorAll('.ui-pareto-chart-marker')].length,
                plotTop: Math.min(...axis.map((t) => t.y)),
              }
            })
            const where = `${task} ${y} ${eslo}`
            const lower = LOWER.includes(y)
            const field = seen.labels.join('|') === (lower ? 'Y axis · metric|E2EL limit (s)' : 'Y axis · metric')
            const name = `E2EL limit ${eslo} s`
            if (!field || (lower ? seen.value !== eslo : seen.value !== null)) bad.push(`${where}: bar ${JSON.stringify(seen.labels)}, value ${seen.value}`)
            if ((f.limit !== null) !== lower || seen.names.includes(name) !== lower) bad.push(`${where}: limit ${JSON.stringify(f.limit)}, names ${JSON.stringify(seen.names)}`)
            if (seen.curves.length !== f.series.length + (lower ? 1 : 0)) bad.push(`${where}: ${seen.curves.length} lines`)
            if (lower) {
              if (f.limit.value !== Number(eslo) || f.limit.points.some((/** @type {number[]} */ p) => p[1] !== Number(eslo))) bad.push(`${where}: ${JSON.stringify(f.limit)}`)
              if (seen.names[seen.names.length - 1] !== name) bad.push(`${where}: the limit is not last: ${JSON.stringify(seen.names)}`)
            }
            // No value is cut: an axis end, where one is given, is above every value; every line drawn lies in the plot.
            const highest = Math.max(...f.series.flatMap((/** @type {any} */ l) => l.points.map((/** @type {number[]} */ p) => p[2])), f.limit?.value ?? 0)
            const above = f.yMax === null || f.yMax > highest
            // The plot starts 12 px above the axis's end; nothing drawn may pass it.
            const outside = seen.curves.filter((c) => c.top < 10)
            if (!above || outside.length) cuts.push({ where, yMax: f.yMax, highest, outside })
            await page.close()
          }
        }
      }
      verdict('limit "E2EL limit (s)" and its line are there on E2EL p50, E2EL p99 and Run duration alone, right after the metric, the line last and named with its value', !bad.length, bad.length ? bad : 'every metric, three limits')
      verdict('limit the Y axis cuts no value, whatever the limit', !cuts.length, cuts.length ? cuts : 'every metric, three limits')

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
      await page.locator('[role="toolbar"]').getByRole('button', { name: 'Increase' }).click()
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
        await page.locator('[role="toolbar"] [role="combobox"]').focus()
        let reached = false
        for (let i = 0; i < 12 && !reached; i++) {
          await page.keyboard.press('Tab')
          reached = await page.evaluate(() => document.activeElement?.matches('[data-pool-chart] svg') ?? false)
        }
        await page.waitForTimeout(300)
        const card = await page.evaluate(() => {
          const c = document.querySelector('[data-pool-chart] .ui-pareto-chart-card')
          const line = (/** @type {Element} */ e) => ({ name: e.querySelector('[class*="card-row-name"]')?.textContent ?? '', value: e.querySelector('[class*="card-value"]')?.textContent ?? '' })
          return {
            // With a limit there are four lines: the card is taller than the plot, and the kit shows its strip instead,
            // which gives the first multiple alone (a kit gap, pooling-chart.css). The card's figures are still read.
            shown: c?.hasAttribute('data-shown') ? 'card' : 'strip',
            strip: document.querySelector('[data-pool-chart] .ui-pareto-chart-strip [data-closing] [class*="card-value"]')?.textContent ?? null,
            title: c?.querySelector('.ui-pareto-chart-card-title')?.textContent ?? null,
            ratios: [...(c?.querySelector('.ui-pareto-chart-card-ratio')?.querySelectorAll('[class*="card-row"]') ?? [])].filter((e) => e.querySelector('[class*="card-value"]')).map(line),
          }
        })
        if (shots) await page.screenshot({ path: join(shots, `explorer-${task}-${y}-readout-${width}.png`) })
        const f = await blob(page)
        const higher = oracle.POOL_METRIC_FACTS[y].higher
        // The read-out opens at the first concurrency: each value there is the point's own.
        const all = [...f.series.map((/** @type {any} */ l) => ({ name: l.name, v: l.points[0][2] })), ...(f.limit ? [{ name: f.limit.name, v: f.limit.value }] : [])]
        const base = all[0]
        const want = all.slice(1).map((o) => ({ name: higher ? `${base.name} ÷ ${o.name}` : `${o.name} ÷ ${base.name}`, value: `${(higher ? base.v / o.v : o.v / base.v).toFixed(1)}×` }))
        const good = reached && card.shown === (eslo ? 'strip' : 'card') && card.strip === want[0]?.value && card.title === 'At concurrency 1' && base.name.startsWith('RNGD') && JSON.stringify(card.ratios) === JSON.stringify(want)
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
      for (const width of [1440, 1280]) {
        const page = await open('#explorer?task=embedding', width)
        const box = await page.locator('[data-pool-chart] svg').first().boundingBox()
        if (box) await page.mouse.move(box.x + box.width * 0.55, box.y + box.height / 2)
        await page.waitForTimeout(300)
        first[width] = await page.evaluate(() => (document.querySelector('[data-pool-chart] .ui-pareto-chart-card')?.hasAttribute('data-shown') ? 'card' : 'strip'))
        await page.close()
      }
      verdict('readout the first move of the pointer on a fresh page shows the card with its multiples, with three runs', Object.values(first).every((x) => x === 'card'), first)
    }

    // ---- note ---------------------------------------------------------------------------------------------------------
    if (parts.includes('note')) {
      /** @type {string[]} */
      const bad = []
      for (const [hash, task, batch] of /** @type {[string, string, number][]} */ ([['#explorer?task=embedding', 'embedding', 1], ['#explorer?task=embedding&batch=16', 'embedding', 16], ['#explorer?task=rerank', 'rerank', 10]])) {
        for (const y of METRICS[/** @type {'embedding' | 'rerank'} */ (task)]) {
          const page = await open(`${hash}&y=${y}`)
          const seen = await page.evaluate(() => ({
            note: [...document.querySelectorAll('[data-method-lines] .method-note-body > *')].map((l) => l.textContent ?? ''),
            caption: document.querySelector('[data-chart-caption]')?.textContent ?? '',
            runs: [...document.querySelectorAll('[data-chart-caption] [data-pool-run]')].map((r) => r.getAttribute('data-pool-run')),
          }))
          const want = oracle.poolNoteFactsOf(task, batch, y)
          const text = seen.note.join(' ')
          if (seen.note.length !== 3 || /RPS sent:/.test(text) !== want.rpsSent || /wait in the server/.test(text) !== want.wait || /fell behind/.test(text) !== want.behind || /query rows|·/.test(text)) bad.push(`${hash} ${y}: ${text}`)
          if (!seen.caption.includes('Failed points are left off the lines.') || !/Data as of \d+ \w+ \d{4}\./.test(seen.caption) || JSON.stringify(seen.runs) !== JSON.stringify((await facts(page)).drawn)) bad.push(`${hash} ${y} caption: ${seen.caption}`)
          await page.close()
        }
      }
      verdict('note three lines, the RPS sent, the wait and the falling behind said for queries alone; the caption names the runs, the failed points and the dates', !bad.length, bad.length ? bad : '16 states')
    }

    // ---- empty --------------------------------------------------------------------------------------------------------
    if (parts.includes('empty')) {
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

    verdict('no page error on any page opened', !errors.length, errors.join(' / ') || 'none')
  } catch (e) {
    verdict('explorer-pooling', false, { threw: e instanceof Error ? e.message.split('\n').slice(0, 3).join(' / ') : String(e) })
  }
  console.log(failed ? `\n${failed} FAILED` : '\nALL PASS')
  return failed ? 1 : 0
})
