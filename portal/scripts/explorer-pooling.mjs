/// <reference lib="dom" />
// Embedding and Rerank in Explorer's frame (slice 8 task 2; D151-D155, D163, D168): the address, the column, the bar,
// the head, the states and `#embed`. The chart's place is a stand-in box until task 3 (`data-pool-chart`). Run by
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
// Six set (s8-embed, s8-one, s8-rerank):
//   exact     an exact link still draws a run after a newer measurement of it is listed; a ticked ID of another model
//             or none on the site named above the chart
//   onelen    a model measured without 512 shows its first length by default
//
//   node scripts/explorer-pooling.mjs [--base <url>] [--set six] [--only arrive,history] [--shots dir]
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, fullShot, launch, printVerdict, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const MAIN_PARTS = ['arrive', 'history', 'keep', 'absent', 'ticks', 'embed', 'selects', 'boxes']
const SIX_PARTS = ['exact', 'onelen', 'selects']
const READY = () => !!document.querySelector('[data-pool-chart="ready"], [data-pool-chart="none"]')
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
