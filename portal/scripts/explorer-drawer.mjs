/// <reference lib="dom" />
// The run drawer in the browser (slice 3, task 9; task 10 extends it). Against the assembled site with --base (`npm run
// checks` passes it), else the Vite dev server on 5181 (harness.mjs explorerApp). Exit 1 on any FAIL. Every page starts
// on a sentinel page, `#summary?sentinel=1`, so where Back lands is known (Codex 4).
//
//   journey   the slice's own gate (plan section 6), on the default pair, Across releases and Pick runs…: select a
//             batch row, click a run's name in a Batches head; the drawer shows that run at that batch, its numbers
//             equal to that run's Batches cell at that batch for every metric, and the benchmark command of that batch
//             (or that it recorded none); the switcher shows the other run at the same batch and adds no entry;
//             stepping moves the batch in the drawer and the selected row in Batches and adds no entry; "Open full run
//             page" opens Run details on the same run, shape and batch; Back returns to the drawer as it was; Back
//             again closes it; model, shape, SLO and counts are as they were
//   close     Codex 4 and 17, for each of the close button, Esc and a click outside, on both routes:
//             - opened in this visit (a click on a run name), switched and stepped: the exact address after close is
//               the entry before the drawer with the batch stepped to; the history keeps its length; the next Back
//               lands on the sentinel; Forward restores the drawer with the run switched to and the batch stepped to;
//               focus is back on the name that opened it; nothing moves in the 600 ms after (a second close notice)
//             - from a pasted drawer link: the same entry without the drawer, the batch stepped to kept; Forward
//               restores nothing; Back lands on the sentinel; focus goes to the run's Batches head (no opener)
//             - after a reload with the drawer open: the close still goes back (a marked entry), or replaces (pasted)
//             - the sheet, once closed, stays closed until the address changes (Q15)
//   back      Back closes the drawer and Forward opens it again, with its run and batch; focus back on the opener
//   forward   Back, then Forward: a late close notice of the Back (held and handed on after Forward) leaves the drawer
//             Forward opened as it is (task 10)
//   outside   a click outside the drawer closes it and does nothing on the page (the row clicked is not selected)
//   switcher  one Esc with the switcher's list open closes the list only; the next closes the drawer (Codex 17); a pointer
//             click opens the list in Across releases and it stays open (task 10; every other opening is a pointer click too)
//   placement the drawer's top edge on the NavBar's bottom edge, as tall as the window below it, at the right edge,
//             560 px wide (the window's width at 375 px), nothing wider than the window (Codex 18)
//   undimmed  the page beside the drawer is drawn exactly as without it (the column, pixel for pixel), the scrim
//             transparent (decision of 10 Dec)
//   keys      a run name opened from the keyboard; Tab and Shift+Tab stay in the open drawer, each stop with a ring;
//             Esc closes it and focus is back on the name
//   copy      Copy works inside the modal sheet: the server command and the batch's command (Q3)
//   newtab    a click with Cmd or Ctrl held opens this view with the drawer in a new tab, and leaves this tab as it was
//             (Q13)
//   absent    a drawer key naming a run that is not on the chart opens nothing (D45)
//   swatch    each switcher option's swatch has its run's colour in the Batches head, matched by run ID (Codex 16)
//
//   node scripts/explorer-drawer.mjs                    every check
//   node scripts/explorer-drawer.mjs --base <url>       against an app already served there
//   node scripts/explorer-drawer.mjs --only close,back  only the checks named
//   node scripts/explorer-drawer.mjs --shots dir        also task 9's pictures
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { explorerApp, launch, run } from './harness.mjs'

/** @typedef {import('playwright-core').Page} Page */

const SENTINEL = '#summary?sentinel=1'
const DEFAULT = '#explorer'
const RELEASES = '#explorer?model=s3-releases&view=releases'
const PICKS =
  '#explorer?model=s3-picks&scen=1024%2F1024&view=runs&on=RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300%7EH200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=RTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300'
const NOT_ON_CHART = 'RNGD_8_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300'
const with_ = (/** @type {string} */ hash, /** @type {Record<string, string>} */ keys) => {
  const [page, query = ''] = hash.split('?')
  const p = new URLSearchParams(query)
  for (const [k, v] of Object.entries(keys)) p.set(k, v)
  return `${page}?${p}`
}
const hashParams = (/** @type {string} */ hash) => Object.fromEntries(new URLSearchParams(hash.split('?')[1] ?? ''))

await run(async () => {
  const args = process.argv.slice(2)
  const shotsAt = args.indexOf('--shots')
  const shots = shotsAt >= 0 ? resolve(args[shotsAt + 1] ?? '') : undefined
  if (shots) mkdirSync(shots, { recursive: true })
  const onlyAt = args.indexOf('--only')
  const parts = onlyAt >= 0 ? (args[onlyAt + 1] ?? '').split(',') : ['journey', 'close', 'back', 'forward', 'outside', 'switcher', 'placement', 'undimmed', 'keys', 'copy', 'newtab', 'absent', 'swatch']
  let failed = 0
  /** @type {(name: string, ok: boolean, saw: unknown) => void} */
  const verdict = (name, ok, saw) => {
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`)
  }
  const app = await explorerApp(args)
  const browser = await launch()
  const { METRICS } = await app.load('/src/domain/metrics.ts')
  const { copyName } = await app.load('/src/domain/explorer/batches.ts')
  const BUILT = /** @type {{ id: string, label: string, built: boolean }[]} */ (METRICS).filter((m) => m.built)
  /** @type {string[]} */
  const errors = []

  // A fresh tab on the sentinel page, then the address, as a link followed or an address pasted: a new entry.
  const fresh = async (/** @type {string} */ hash, width = 1440) => {
    const context = await browser.newContext({ viewport: { width, height: 900 } })
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(`${hash}: ${e.message}`))
    await page.goto(app.base + SENTINEL)
    await page.waitForSelector('h1')
    await page.evaluate((h) => {
      location.hash = h
    }, hash)
    await table(page)
    return page
  }
  const table = (/** @type {Page} */ page) => page.waitForSelector('table[aria-label^="Batches"] tbody tr[data-batch]', { timeout: 15000 })
  /** What the drawer and the address say now. @param {Page} page */
  const state = (page) =>
    page.evaluate(() => {
      const d = /** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))
      const a = document.activeElement
      return {
        hash: location.hash,
        length: history.length,
        open: !!d?.open,
        drawer: d?.open ? JSON.parse(d.dataset.drawer ?? 'null') : null,
        row: /** @type {HTMLElement | null} */ (document.querySelector('table[aria-label^="Batches"] tr[data-state="selected"]'))?.dataset.batch ?? null,
        focus: {
          head: /** @type {HTMLElement | null} */ (a?.closest('th[data-run]') ?? null)?.dataset.run ?? null,
          basis: !!a?.closest('[data-basis]'),
          inDrawer: !!a?.closest('dialog.run-drawer'),
          tag: a?.tagName ?? null,
        },
      }
    })
  const waitOpen = (/** @type {Page} */ page, open = true) =>
    page.waitForFunction((o) => !!(/** @type {HTMLDialogElement | null} */ (document.querySelector('dialog.run-drawer'))?.open) === o, open, { timeout: 10000 })
  const heads = (/** @type {Page} */ page) =>
    page.evaluate(() => [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => /** @type {HTMLElement} */ (th).dataset.run ?? ''))
  const headLink = (/** @type {Page} */ page, /** @type {number} */ i) => page.locator('table[aria-label^="Batches"] thead th[data-run] a').nth(i)
  // A batch both of the first two columns measured and neither failed, past the first, so stepping has both ends.
  const commonBatch = (/** @type {Page} */ page) =>
    page.evaluate(() => {
      const rows = [...document.querySelectorAll('table[aria-label^="Batches"] tbody tr[data-batch]')]
      const ok = rows.filter((r) => [...r.querySelectorAll('td')].slice(0, 2).every((td) => !/^(—|failed)$/.test((td.textContent ?? '').trim())))
      return Number(/** @type {HTMLElement} */ (ok[Math.min(2, ok.length - 2)] ?? ok[0])?.dataset.batch)
    })
  const selectRow = async (/** @type {Page} */ page, /** @type {number} */ conc) => {
    await page.locator(`table[aria-label^="Batches"] tr[data-batch="${conc}"] th button`).click()
    await page.waitForFunction((c) => new URLSearchParams(location.hash.split('?')[1] ?? '').get('b') === String(c), conc)
  }
  // The switcher's list, opened with a pointer click as a reader makes it (task 10): a raw click at the trigger's centre
  // once the sheet has stopped sliding in, then the list must still be open 400 ms later. Not the driver's own
  // locator.click(): when a first attempt misses, its third retry scrolls the trigger to the sheet's top edge
  // (scrollIntoView block "start") and clicks before that scroll's event arrives, and the kit closes a list on any
  // scroll that moves its trigger, also one already in flight at the click (kit ask K27, K36). That was task 9's list
  // that closed at once; `.local/s3-task-10-switcher-loop.mjs covered` repeats it on demand. With `keys`, from the
  // keyboard (the Esc check).
  const openSwitcher = async (/** @type {Page} */ page, how = 'pointer') => {
    const trigger = page.locator('dialog.run-drawer .run-drawer-switcher')
    if (how === 'keys') {
      await trigger.focus()
      await page.keyboard.press('Enter')
    } else {
      await page.waitForFunction(() => {
        const t = document.querySelector('dialog.run-drawer .run-drawer-switcher')
        const r = t?.getBoundingClientRect()
        const at = /** @type {any} */ (window).__switcherAt
        Object.assign(window, { __switcherAt: r ? `${r.x},${r.y}` : null })
        return !!r && at === `${r.x},${r.y}` && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.run-drawer-switcher') === t
      }, null, { polling: 100, timeout: 10000 })
      const box = /** @type {{ x: number, y: number, width: number, height: number }} */ (await trigger.boundingBox())
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    }
    await page.waitForSelector('dialog.run-drawer [role="listbox"]:popover-open', { timeout: 3000 }).catch(() => {
      throw new Error(`the switcher's list did not open (or closed at once) after a ${how} open`)
    })
    await page.waitForTimeout(400)
    if (!(await page.locator('dialog.run-drawer [role="listbox"]:popover-open').count())) throw new Error(`the switcher's list closed by itself after a ${how} open`)
  }
  const switchTo = async (/** @type {Page} */ page, /** @type {string} */ id) => {
    await openSwitcher(page)
    await page.locator(`dialog.run-drawer [role="option"][data-value="${id}"]`).click()
    await page.waitForFunction((i) => JSON.parse(/** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))?.dataset.drawer ?? 'null')?.run === i, id)
  }
  const stepNext = async (/** @type {Page} */ page) => {
    const before = (await state(page)).drawer?.batch
    await page.locator('dialog.run-drawer').getByRole('button', { name: /^Next batch/ }).click()
    await page.waitForFunction((b) => JSON.parse(/** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))?.dataset.drawer ?? 'null')?.batch !== b, before)
    return /** @type {number} */ ((await state(page)).drawer?.batch)
  }
  // The three ways to close (D45). Outside: a point on the control column, left of the sheet.
  /** @type {Record<string, (page: Page) => Promise<void>>} */
  const CLOSE = {
    button: (page) => page.locator('dialog.run-drawer').getByRole('button', { name: 'Close' }).click(),
    esc: (page) => page.keyboard.press('Escape'),
    outside: (page) => page.mouse.click(200, 300),
  }
  // Samples the sheet's open state every frame for a while: once closed it must stay closed (Q15).
  const watchOpen = (/** @type {Page} */ page) =>
    page.evaluate(() => {
      const d = /** @type {HTMLDialogElement} */ (document.querySelector('dialog.run-drawer'))
      const seen = /** @type {boolean[]} */ ([])
      Object.assign(window, { __seen: seen })
      const t0 = performance.now()
      const loop = () => {
        seen.push(d.open)
        if (performance.now() - t0 < 700) requestAnimationFrame(loop)
      }
      loop()
    })
  const reopened = (/** @type {Page} */ page) =>
    page.evaluate(() => {
      const seen = /** @type {boolean[]} */ (/** @type {any} */ (window).__seen ?? [])
      const firstClosed = seen.indexOf(false)
      return firstClosed >= 0 && seen.slice(firstClosed).some(Boolean)
    })
  /** The drawer's numbers as the reader sees them: label → text. @param {Page} page */
  const drawerNumbers = (page) =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll('dialog.run-drawer [data-drawer-numbers] dt')].map((dt) => [(dt.textContent ?? '').trim(), (dt.nextElementSibling?.textContent ?? '').trim()]),
      ),
    )
  /** The benchmark part of the drawer: its command block, or the line that none was recorded. @param {Page} page */
  const drawerCommand = (page) =>
    page.evaluate(() => {
      const d = document.querySelector('dialog.run-drawer')
      const pre = [...(d?.querySelectorAll('pre') ?? [])].map((p) => p.textContent ?? '')
      return { pres: pre, text: d?.textContent ?? '' }
    })
  /** Every built metric's Batches cell of one run at one batch, read from the page (one address per metric). */
  const cellsOf = async (/** @type {string} */ hash, /** @type {string} */ runId, /** @type {number} */ conc) => {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage()
    /** @type {Record<string, string>} */
    const out = {}
    for (const m of BUILT) {
      await page.goto(app.base + with_(hash, { table: m.id }))
      await table(page)
      out[copyName(m)] = await page.evaluate(
        ({ id, c }) => {
          const ths = [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')]
          const at = ths.findIndex((th) => /** @type {HTMLElement} */ (th).dataset.run === id)
          const tr = document.querySelector(`table[aria-label^="Batches"] tr[data-batch="${c}"]`)
          return (tr?.querySelectorAll('td')[at]?.textContent ?? '').trim()
        },
        { id: runId, c: conc },
      )
    }
    await page.context().close()
    return out
  }

  try {
    // ---- journey: the slice's own gate --------------------------------------------------------------------------
    if (parts.includes('journey'))
      for (const hash of [DEFAULT, RELEASES, PICKS]) {
        const page = await fresh(hash)
        try {
          const resolvedAt = async () => JSON.parse((await page.locator('[data-resolved]').getAttribute('data-resolved')) ?? '{}')
          const start = await resolvedAt()
          const startKeys = hashParams((await state(page)).hash)
          const [a, b] = await heads(page)
          const conc = await commonBatch(page)
          await selectRow(page, conc)
          const before = await state(page)
          await headLink(page, 0).click()
          await waitOpen(page)
          const opened = await state(page)
          const numbers = await drawerNumbers(page)
          const cells = await cellsOf(with_(hash, { b: String(conc) }), /** @type {string} */ (a), conc)
          const numbersOk = Object.keys(cells).length === BUILT.length && Object.entries(cells).every(([label, cell]) => numbers[label] === cell)
          const cmd = await drawerCommand(page)
          const commandOk = cmd.pres.some((p) => new RegExp(`--max-concurrency[ =]${conc}\\b`).test(p)) || cmd.text.includes(`No command was recorded for b${conc}.`)
          await switchTo(page, /** @type {string} */ (b))
          const switched = await state(page)
          const next = await stepNext(page)
          const stepped = await state(page)
          await page.locator('dialog.run-drawer').getByRole('link', { name: 'Open full run page' }).click()
          await page.waitForFunction(() => location.hash.startsWith('#run?') && /RUN DETAILS/i.test(document.querySelector('h1')?.textContent ?? ''), null, { timeout: 10000 })
          const details = hashParams(await page.evaluate(() => location.hash))
          await page.goBack()
          await waitOpen(page)
          await page.waitForFunction(() => !!document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer'))
          const returned = await state(page)
          await page.goBack()
          await waitOpen(page, false)
          const closed = await state(page)
          const end = await resolvedAt()
          const endKeys = hashParams(closed.hash)
          const same = ['model', 'scen', 'slo', 'counts', 'rn', 'gn', 'view', 'on', 'vs', 'task'].every((k) => startKeys[k] === endKeys[k]) &&
            ['task', 'model', 'shape', 'view', 'slo', 'x', 'y'].every((k) => JSON.stringify(start[k]) === JSON.stringify(end[k]))
          const ok =
            opened.length === before.length + 1 &&
            JSON.stringify(opened.drawer) === JSON.stringify({ run: a, shape: start.shape, batch: conc }) &&
            numbersOk &&
            commandOk &&
            JSON.stringify(switched.drawer) === JSON.stringify({ run: b, shape: start.shape, batch: conc }) &&
            switched.length === opened.length &&
            stepped.drawer?.batch === next && next !== conc && stepped.row === String(next) && stepped.length === opened.length &&
            details.id === b && details.scen === start.shape && details.b === String(next) &&
            returned.open && JSON.stringify(returned.drawer) === JSON.stringify(stepped.drawer) &&
            !closed.open && hashParams(closed.hash).drawer === undefined &&
            same
          verdict(`journey ${hash.slice(0, 60)}: row b${conc}, then a run name; numbers for every metric, the command, switch, step, Run details, Back, Back`, ok, {
            opened: opened.drawer, entries: [before.length, opened.length, switched.length, stepped.length],
            numbers: numbersOk ? `${Object.keys(cells).length} equal` : { numbers, cells },
            command: commandOk, switched: switched.drawer, stepped: { drawer: stepped.drawer, row: stepped.row },
            details, returned: returned.drawer, closed: { open: closed.open, hash: closed.hash.slice(0, 80) }, untouched: same,
          })
        } catch (e) {
          verdict(`journey ${hash.slice(0, 60)}`, false, e instanceof Error ? e.message.split('\n')[0] : String(e))
        }
        await page.context().close()
      }

    // ---- close: the two routes, three ways each (Codex 4, 17; Q15) ------------------------------------------------
    if (parts.includes('close'))
      for (const [how, close] of Object.entries(CLOSE)) {
        // Opened in this visit.
        {
          const page = await fresh(DEFAULT)
          const [a, b] = await heads(page)
          await selectRow(page, 32)
          const before = await state(page)
          await headLink(page, 0).click()
          await waitOpen(page)
          await switchTo(page, /** @type {string} */ (b))
          const next = await stepNext(page)
          const left = await state(page)
          await watchOpen(page)
          await close(page)
          await waitOpen(page, false)
          await page.waitForFunction((h) => location.hash !== h, left.hash)
          const after = await state(page)
          await page.waitForTimeout(600)
          const settled = await state(page)
          const flash = await reopened(page)
          // Each wait below may time out on a wrong page; what was reached is then what the verdict reads.
          const reach = (/** @type {Promise<unknown>} */ p) => p.catch(() => undefined)
          await page.goForward()
          await reach(waitOpen(page))
          await reach(page.waitForFunction(() => !!document.querySelector('dialog.run-drawer[open]')?.getAttribute('data-drawer'), null, { timeout: 3000 }))
          const forward = await state(page)
          await page.goBack()
          await reach(waitOpen(page, false))
          const backAgain = await state(page)
          await page.goBack()
          await reach(page.waitForFunction((s) => location.hash === s, SENTINEL, { timeout: 3000 }))
          const sentinel = (await state(page)).hash === SENTINEL
          const want = with_('#explorer', { b: String(next) })
          const ok =
            after.hash === want && after.length === before.length + 1 && !after.open &&
            after.focus.head === a && !after.focus.inDrawer &&
            settled.hash === after.hash && settled.length === after.length && !flash &&
            forward.hash === with_('#explorer', { b: String(next), drawer: /** @type {string} */ (b) }) && JSON.stringify(forward.drawer) === JSON.stringify({ run: b, shape: '1024/1024', batch: next }) &&
            backAgain.hash === want && sentinel
          verdict(`close (${how}), opened in this visit, switched and stepped: exactly ${want}, Back to the sentinel, Forward restores; focus on the opener`, ok, {
            after: { hash: after.hash, length: after.length, before: before.length, focus: after.focus }, settled: settled.hash === after.hash && settled.length === after.length, flash,
            forward: forward.drawer, backAgain: backAgain.hash, sentinel,
          })
          await page.context().close()
        }
        // From a pasted drawer link.
        {
          const probe = await fresh(DEFAULT)
          const [a, b] = await heads(probe)
          await probe.context().close()
          const page = await fresh(with_(DEFAULT, { b: '32', drawer: /** @type {string} */ (a) }))
          await waitOpen(page)
          const opened = await state(page)
          await switchTo(page, /** @type {string} */ (b))
          const next = await stepNext(page)
          await watchOpen(page)
          await close(page)
          await waitOpen(page, false)
          // Esc closes the sheet first and the kit tells the page in the dialog's close event, a moment later.
          await page.waitForFunction(() => !location.hash.includes('drawer='), null, { timeout: 3000 }).catch(() => undefined)
          const after = await state(page)
          await page.waitForTimeout(600)
          const settled = await state(page)
          const flash = await reopened(page)
          await page.goForward()
          await page.waitForTimeout(300)
          const forward = await state(page)
          await page.goBack()
          await page.waitForFunction((s) => location.hash === s, SENTINEL)
          const want = with_('#explorer', { b: String(next) })
          const ok =
            after.hash === want && after.length === opened.length && !after.open && after.focus.head === b &&
            settled.hash === after.hash && settled.length === after.length && !flash &&
            forward.hash === want && !forward.open
          verdict(`close (${how}), from a pasted drawer link, switched and stepped: the same entry, exactly ${want}; Forward restores nothing; Back to the sentinel; focus on the run's Batches head`, ok, {
            after: { hash: after.hash, length: after.length, opened: opened.length, focus: after.focus }, flash, forward: forward.hash,
          })
          await page.context().close()
        }
      }
    // After a reload with the drawer open (Q5): the close button still goes back from an entry the page pushed, and
    // replaces on a pasted one.
    if (parts.includes('close')) {
      const page = await fresh(DEFAULT)
      const [a] = await heads(page)
      await selectRow(page, 32)
      const before = await state(page)
      await headLink(page, 0).click()
      await waitOpen(page)
      const next = await stepNext(page)
      await page.reload()
      await waitOpen(page)
      await page.waitForFunction(() => !!document.querySelector('dialog.run-drawer[open]')?.getAttribute('data-drawer'))
      const reloaded = await state(page)
      await CLOSE.button(page)
      await waitOpen(page, false)
      await page.waitForFunction(() => !location.hash.includes('drawer='))
      const after = await state(page)
      await page.goBack()
      await page.waitForFunction((s) => location.hash === s, SENTINEL)
      const ok =
        JSON.stringify(reloaded.drawer) === JSON.stringify({ run: a, shape: '1024/1024', batch: next }) && reloaded.row === String(next) &&
        after.hash === with_('#explorer', { b: String(next) }) && after.length === before.length + 1 && after.focus.head === a
      verdict('close after a reload with the drawer open: the drawer, its run and batch kept; the close button goes back (no spare step), the batch kept; focus on the run\'s head', ok, {
        reloaded: reloaded.drawer, row: reloaded.row, after: { hash: after.hash, length: after.length, focus: after.focus },
      })
      await page.context().close()
    }

    // ---- back: Back closes, Forward opens ---------------------------------------------------------------------------
    if (parts.includes('back')) {
      const page = await fresh(DEFAULT)
      const [a] = await heads(page)
      await selectRow(page, 64)
      await headLink(page, 0).click()
      await waitOpen(page)
      const opened = await state(page)
      await page.goBack()
      await waitOpen(page, false)
      const back = await state(page)
      await page.goForward()
      await waitOpen(page)
      await page.waitForFunction(() => !!document.querySelector('dialog.run-drawer[open]')?.getAttribute('data-drawer'))
      const forward = await state(page)
      const ok =
        back.hash === '#explorer?b=64' && !back.open && back.focus.head === a &&
        forward.hash === opened.hash && JSON.stringify(forward.drawer) === JSON.stringify(opened.drawer)
      verdict('Back closes the drawer (focus on the opener) and Forward opens it again with its run and batch', ok, { back: { hash: back.hash, focus: back.focus }, forward: forward.drawer })
      await page.context().close()
    }

    // ---- forward: a late close notice from an earlier close does not close the drawer Forward opened (task 10) ------
    // Chrome queues the dialog's `close` event for the Back as a task. When Forward is quick, that event reaches the kit
    // after the dialog was opened again, and the kit reports it as a close: the drawer went straight back (seen in 2 of
    // 4 runs of `back`; slice 3 task 10 report). The check holds that event (a listener added on the dialog before the
    // kit's own runs first and stops it) and hands it on once Forward has opened the drawer, so the late order happens every run.
    if (parts.includes('forward')) {
      const page = await fresh(DEFAULT)
      await selectRow(page, 64)
      await headLink(page, 0).click()
      await waitOpen(page)
      const opened = await state(page)
      await page.evaluate(() => {
        const held = /** @type {Event[]} */ ([])
        Object.assign(window, { __held: held })
        // On the dialog itself: once Forward has put a new element in its place, the old one is detached and its event
        // no longer reaches the window.
        const d = /** @type {HTMLDialogElement} */ (document.querySelector('dialog.run-drawer'))
        d.addEventListener(
          'close',
          (e) => {
            if (held.length || !e.isTrusted) return
            e.stopImmediatePropagation()
            held.push(e)
          },
          { capture: true },
        )
      })
      await page.goBack()
      await waitOpen(page, false)
      await page.goForward()
      await waitOpen(page)
      await page.waitForTimeout(100)
      const handedOn = await page.evaluate(() => {
        const e = /** @type {any} */ (window).__held?.[0]
        if (!e) return false
        e.target.dispatchEvent(new Event('close'))
        return true
      })
      await page.waitForTimeout(600)
      const after = await state(page)
      verdict(
        'Back, then Forward: the drawer opened by Forward stays open when the close notice of the Back arrives after it',
        handedOn && after.open && after.hash === opened.hash && JSON.stringify(after.drawer) === JSON.stringify(opened.drawer) && after.length === opened.length,
        { handedOn, open: after.open, hash: after.hash.slice(0, 70), drawer: after.drawer?.run?.slice(0, 30) ?? null },
      )
      await page.context().close()
    }

    // ---- outside: closes, and does nothing on the page --------------------------------------------------------------
    if (parts.includes('outside')) {
      const page = await fresh(DEFAULT)
      await selectRow(page, 32)
      await headLink(page, 0).click()
      await waitOpen(page)
      // A point on Batches' b128 row, left of the sheet: a click there would select it if it reached the page.
      const box = await page.locator('table[aria-label^="Batches"] tr[data-batch="128"]').boundingBox()
      const x = (box?.x ?? 0) + 20
      const y = (box?.y ?? 0) + (box?.height ?? 0) / 2
      const inside = await page.evaluate(({ x, y }) => (document.querySelector('dialog.run-drawer')?.getBoundingClientRect().left ?? 0) > x && y > 0 && y < innerHeight, { x, y })
      await page.mouse.click(x, y)
      await waitOpen(page, false)
      await page.waitForTimeout(400)
      const after = await state(page)
      verdict('a click outside the drawer, on a Batches row, closes it and selects nothing', inside && after.hash === '#explorer?b=32' && after.row === '32', { inside, after: { hash: after.hash, row: after.row } })
      await page.context().close()
    }

    // ---- switcher: one Esc closes its list only (Codex 17) -----------------------------------------------------------
    if (parts.includes('switcher')) {
      const page = await fresh(DEFAULT)
      await headLink(page, 0).click()
      await waitOpen(page)
      const opened = await state(page)
      await openSwitcher(page, 'keys')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(400)
      const one = await page.evaluate(() => ({ list: !!document.querySelector('dialog.run-drawer [role="listbox"]:popover-open'), open: !!document.querySelector('dialog.run-drawer[open]'), hash: location.hash }))
      await page.keyboard.press('Escape')
      await waitOpen(page, false)
      const two = await state(page)
      verdict('one Esc with the switcher\'s list open closes the list only; the next closes the drawer', !one.list && one.open && one.hash === opened.hash && !two.open && !two.hash.includes('drawer='), { one, two: two.hash })
      await page.context().close()
      // A pointer click opens the list in Across releases, where task 9 saw it close at once, and it stays open; three
      // openings, each closed with Esc (task 10).
      {
        const rel = await fresh(RELEASES)
        await headLink(rel, 0).click()
        await waitOpen(rel)
        /** @type {string[]} */
        const seen = []
        for (let k = 0; k < 3; k++) {
          try {
            await openSwitcher(rel)
            const top = await rel.evaluate(() => document.querySelector('dialog.run-drawer .ui-sheet-panel')?.scrollTop ?? null)
            seen.push(`open, panel at ${top}`)
          } catch (e) {
            seen.push(e instanceof Error ? e.message : String(e))
          }
          await rel.keyboard.press('Escape')
          await rel.waitForTimeout(200)
        }
        verdict('a pointer click on the switcher in Across releases opens its list, which stays open (3 of 3)', seen.every((x) => x.startsWith('open')), seen)
        await rel.context().close()
      }
    }

    // ---- placement: below the bar (Codex 18) -------------------------------------------------------------------------
    if (parts.includes('placement'))
      for (const width of [1440, 375]) {
        const page = await fresh(DEFAULT, width)
        await headLink(page, 0).click()
        await waitOpen(page)
        await page.waitForTimeout(500)
        const seen = await page.evaluate(() => {
          const d = /** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))
          const r = d.getBoundingClientRect()
          const bar = document.querySelector('[data-slot="navbar"], .ui-navbar')?.getBoundingClientRect()
          return {
            top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width,
            bar: bar ? { top: bar.top, bottom: bar.bottom } : null,
            window: { width: innerWidth, height: innerHeight },
            pageWidth: document.documentElement.scrollWidth,
            panelWidth: d.querySelector('.ui-sheet-panel')?.scrollWidth ?? null,
          }
        })
        const ok =
          seen.bar !== null && Math.abs(seen.top - seen.bar.bottom) < 0.5 && seen.bar.top === 0 &&
          Math.abs(seen.bottom - seen.window.height) < 0.5 && Math.abs(seen.right - seen.window.width) < 0.5 &&
          Math.abs(seen.width - Math.min(560, seen.window.width)) < 0.5 &&
          seen.pageWidth <= seen.window.width && (seen.panelWidth ?? Infinity) <= seen.width
        verdict(`at ${width} px the drawer sits below the NavBar, to the window's bottom and right edge, ${Math.min(560, width)} px wide, nothing wider than the window`, ok, seen)
        await page.context().close()
      }

    // ---- undimmed: the page beside the drawer is as it was ------------------------------------------------------------
    if (parts.includes('undimmed')) {
      // Opened from header line 2 with the keyboard, focused without scrolling, so nothing on the page moves: the
      // pointer rests away from it, and the page left of the sheet is compared whole.
      const page = await fresh(DEFAULT)
      await page.evaluate(() => scrollTo(0, 0))
      await page.mouse.move(1, 899)
      await page.waitForTimeout(300)
      // Left of the sheet and of its shadow (which reaches about 34 px onto the page).
      const clip = { x: 0, y: 0, width: 820, height: 900 }
      const before = await page.screenshot({ clip })
      await page.evaluate(() => /** @type {HTMLElement} */ (document.querySelector('[data-basis="2"] a')).focus({ preventScroll: true }))
      await page.keyboard.press('Enter')
      await waitOpen(page)
      await page.waitForTimeout(600)
      // The link the drawer opened from takes focus back when it closes; while open, focus is in the drawer, so the
      // link draws no ring under it.
      const after = await page.screenshot({ clip })
      const scrim = await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.querySelector('dialog.run-drawer')), '::backdrop').backgroundColor)
      // Pixel by pixel, in the page's own canvas: the largest change of any channel, and the change of the mean. The
      // kit's own scrim (60% black) would move both by far more than anti-aliasing does.
      const diff = await page.evaluate(
        async ({ a, b }) => {
          const load = (/** @type {string} */ src) =>
            new Promise((ok) => {
              const i = new Image()
              i.onload = () => ok(i)
              i.src = `data:image/png;base64,${src}`
            })
          const pixels = (/** @type {any} */ i) => {
            const c = document.createElement('canvas')
            c.width = i.width
            c.height = i.height
            const x = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'))
            x.drawImage(i, 0, 0)
            return x.getImageData(0, 0, i.width, i.height).data
          }
          const [pa, pb] = (await Promise.all([load(a), load(b)])).map(pixels)
          let most = 0
          let sumA = 0
          let sumB = 0
          for (let k = 0; k < pa.length; k += 4)
            for (let ch = 0; ch < 3; ch++) {
              most = Math.max(most, Math.abs(pa[k + ch] - pb[k + ch]))
              sumA += pa[k + ch]
              sumB += pb[k + ch]
            }
          const n = (pa.length / 4) * 3
          return { most, meanBefore: sumA / n, meanAfter: sumB / n }
        },
        { a: before.toString('base64'), b: after.toString('base64') },
      )
      const ok = scrim === 'rgba(0, 0, 0, 0)' && diff.most <= 16 && Math.abs(diff.meanBefore - diff.meanAfter) < 0.1
      verdict('the page left of the open drawer is drawn as without it (no pixel changed by more than anti-aliasing, the same mean brightness); the scrim is transparent', ok, { scrim, ...diff, identical: before.equals(after) })
      await page.context().close()
    }

    // ---- keys: from the keyboard, focus kept in the drawer ------------------------------------------------------------
    if (parts.includes('keys')) {
      const page = await fresh(DEFAULT)
      const [a] = await heads(page)
      await headLink(page, 0).focus()
      await page.keyboard.press('Enter')
      await waitOpen(page)
      await page.waitForTimeout(400)
      // A modal dialog keeps Tab off the page; past its last stop the browser moves focus to its own interface, which the
      // page sees as the document itself (body), and the next Tab comes back into the drawer.
      /** @type {{ inDrawer: boolean, browser: boolean, ring: boolean, what: string, at: number, of: number, key: string }[]} */
      const stops = []
      for (const key of [...Array(14).fill('Tab'), ...Array(14).fill('Shift+Tab')]) {
        await page.keyboard.press(key)
        stops.push(
          await page.evaluate((k) => {
            const el = /** @type {HTMLElement} */ (document.activeElement)
            const cs = getComputedStyle(el)
            // The drawer's controls in the order a reader meets them on screen, top to bottom (task 10: keyboard
            // reach in order): every enabled, shown link, button and form control in it.
            const dialog = /** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer'))
            const controls = [...dialog.querySelectorAll('a[href], button, input, select, [tabindex]')].filter(
              (x) => !(/** @type {HTMLButtonElement} */ (x)).disabled && x.getAttribute('tabindex') !== '-1' && /** @type {HTMLElement} */ (x).offsetParent !== null && !x.closest('[popover]'),
            )
            return {
              key: k,
              at: controls.indexOf(el),
              of: controls.length,
              inDrawer: !!el.closest('dialog.run-drawer'),
              browser: el === document.body,
              ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none',
              what: `${el.tagName.toLowerCase()} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24)}`,
            }
          }, key),
        )
      }
      // In order: each Tab moves to the next control and each Shift+Tab to the one before, counted round the end (with
      // or without a stop in the browser's own interface between); the first Tab, from the sheet's own panel (K34),
      // reaches the first control.
      const inOrder = stops.every((x, i) => {
        if (x.browser) return true
        const prev = stops.slice(0, i).reverse().find((y) => !y.browser)
        if (!prev) return x.at === 0
        return x.at === (x.key === 'Tab' ? (prev.at + 1) % x.of : (prev.at - 1 + x.of) % x.of)
      })
      await page.keyboard.press('Escape')
      await waitOpen(page, false)
      const after = await state(page)
      const back = stops.every((s, i) => !s.browser || stops[i + 1] === undefined || stops[i + 1]?.inDrawer)
      const ok = stops.every((s) => (s.inDrawer && s.ring) || s.browser) && back && inOrder && after.focus.head === a && new Set(stops.filter((s) => s.inDrawer).map((s) => s.what)).size >= 6
      verdict('a run name opened with Enter; Tab and Shift+Tab reach no page element outside the drawer, each stop in it with a ring, in the order they sit in the drawer (task 10); Esc closes it and focus is back on the name', ok, {
        inOrder, order: stops.map((s) => (s.browser ? 'browser' : `${s.key === 'Tab' ? '+' : '-'}${s.at}`)).join(' '),
        stops: [...new Set(stops.map((s) => `${s.what}${s.browser ? ' (the browser)' : s.inDrawer ? '' : ' (outside)'}${s.ring || s.browser ? '' : ' (no ring)'}`))], focus: after.focus,
      })
      await page.context().close()
    }

    // ---- copy: Copy works inside the modal sheet (Q3) ------------------------------------------------------------
    if (parts.includes('copy')) {
      const page = await fresh(DEFAULT)
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(app.base).origin })
      await selectRow(page, 32)
      await headLink(page, 0).click()
      await waitOpen(page)
      const copies = page.locator('dialog.run-drawer').getByRole('button', { name: 'Copy', exact: true })
      const n = await copies.count()
      /** @type {{ label: string | null, copied: string }[]} */
      const seen = []
      for (let i = 0; i < n; i++) {
        await copies.nth(i).click()
        await page.waitForTimeout(150)
        seen.push({
          label: await page.locator('dialog.run-drawer').getByRole('button', { name: /^(Copy|Copied)$/ }).nth(i).textContent(),
          copied: (await page.evaluate(() => navigator.clipboard.readText())).slice(0, 60),
        })
      }
      const ok = n === 2 && /^furiosa-llm serve /.test(seen[0]?.copied ?? '') && /--max-concurrency 32/.test(await page.evaluate(() => navigator.clipboard.readText())) && seen.every((s) => s.label === 'Copied')
      verdict('Copy works inside the open drawer: the server command, then b32\'s benchmark command, each "Copied"', ok, seen)
      await page.context().close()
    }

    // ---- newtab (Q13) ---------------------------------------------------------------------------------------------
    if (parts.includes('newtab')) {
      const page = await fresh(DEFAULT)
      const [a] = await heads(page)
      const before = await state(page)
      const [tab] = await Promise.all([page.context().waitForEvent('page'), headLink(page, 0).click({ modifiers: [process.platform === 'darwin' ? 'Meta' : 'Control'] })])
      await tab.waitForLoadState()
      await tab.waitForSelector('dialog.run-drawer[open]', { timeout: 15000 })
      const there = await tab.evaluate(() => ({ hash: location.hash, drawer: JSON.parse(document.querySelector('dialog.run-drawer')?.getAttribute('data-drawer') ?? 'null') }))
      await page.waitForTimeout(300)
      const here = await state(page)
      verdict('a click with Cmd or Ctrl held opens this view with the drawer in a new tab, and leaves this tab as it was', hashParams(there.hash).drawer === a && there.drawer?.run === a && here.hash === before.hash && !here.open && here.length === before.length, {
        there: there.drawer, here: { hash: here.hash, open: here.open },
      })
      await page.context().close()
    }

    // ---- absent: a run not on the chart (D45) -----------------------------------------------------------------------
    if (parts.includes('absent')) {
      const page = await fresh(with_(DEFAULT, { drawer: NOT_ON_CHART, b: '32' }))
      await page.waitForTimeout(1500)
      const seen = await state(page)
      verdict('a drawer key naming a run that is not on the chart opens nothing', !seen.open, { open: seen.open, hash: seen.hash.slice(0, 60) })
      await page.context().close()
    }

    // ---- swatch: the switcher's swatches (Codex 16) -------------------------------------------------------------------
    if (parts.includes('swatch'))
      // Image + text too (slice 4 task 9): the switcher lists the runs, never a text-only line.
      for (const hash of [DEFAULT, RELEASES, PICKS, '#explorer?task=image-text&model=s4-image']) {
        const page = await fresh(hash)
        await headLink(page, 0).click()
        await waitOpen(page)
        await openSwitcher(page)
        const seen = await page.evaluate(() => {
          const head = Object.fromEntries(
            [...document.querySelectorAll('table[aria-label^="Batches"] thead th[data-run]')].map((th) => [
              /** @type {HTMLElement} */ (th).dataset.run,
              getComputedStyle(/** @type {Element} */ (th.querySelector('.series-swatch'))).backgroundColor,
            ]),
          )
          return [...document.querySelectorAll('dialog.run-drawer [role="option"]')].map((o) => {
            const id = /** @type {HTMLElement} */ (o).dataset.value ?? ''
            const sw = o.querySelector('.series-swatch')
            return { id: id.slice(0, 40), option: sw ? getComputedStyle(sw).backgroundColor : null, head: head[id] ?? null }
          })
        })
        verdict(`the switcher's swatches are their runs' Batches head colours, by run ID, ${hash.slice(0, 50)}`, seen.length > 1 && seen.every((s) => s.option !== null && s.option === s.head && !s.id.startsWith('text-only:')), seen)
        await page.context().close()
      }

    // ---- pictures (task 9) --------------------------------------------------------------------------------------------
    if (shots) {
      /** @type {[string, string, number, string | null, boolean][]} file, address, width, batch to select, switcher open */
      const pictures = [
        ['drawer-default-b32-1440.png', DEFAULT, 1440, '32', false],
        ['drawer-releases-five-switcher-1440.png', RELEASES, 1440, '16', true],
        ['drawer-failed-batch-1440.png', '#explorer?model=explorer-same-count', 1440, '64', false],
        ['drawer-no-command-1440.png', '#explorer?model=s3-commands', 1440, '16', false],
        ['drawer-default-b32-375.png', DEFAULT, 375, '32', false],
      ]
      for (const [file, hash, width, conc, switcher] of pictures) {
        const page = await fresh(hash, width)
        if (conc) await selectRow(page, Number(conc))
        // The column whose run the picture is about: the RTX PRO 6000 run for the failed batch and the run with no
        // command, else the first.
        const ids = await heads(page)
        const at = file.includes('failed') || file.includes('no-command') ? Math.max(0, ids.findIndex((id) => id.startsWith('RTX-PRO-6000'))) : 0
        await headLink(page, at).click()
        await waitOpen(page)
        if (switcher) await openSwitcher(page)
        // The run with no recorded command: the sheet scrolled to its Benchmark section, which says so.
        if (file.includes('no-command'))
          await page.evaluate(() => {
            const h = [...document.querySelectorAll('dialog.run-drawer h3')].find((x) => x.textContent === 'Benchmark')
            const panel = /** @type {HTMLElement} */ (document.querySelector('dialog.run-drawer .ui-sheet-panel'))
            if (h) panel.scrollTop = h.getBoundingClientRect().top - panel.getBoundingClientRect().top - 24
          })
        await page.mouse.move(1, 1)
        await page.waitForTimeout(700)
        await page.screenshot({ path: join(shots, file) })
        console.log(`picture ${file}: ${JSON.stringify((await state(page)).drawer)}`)
        await page.context().close()
      }
    }
  } finally {
    if (errors.length) verdict('no error thrown in the page', false, errors.slice(0, 5))
  }
  console.log(`\n${failed ? `${failed} FAILED` : 'ALL PASS'}`)
  return failed ? 1 : 0
})
