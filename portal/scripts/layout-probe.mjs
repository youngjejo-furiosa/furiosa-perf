/// <reference lib="dom" />
// The layout probe (Explorer layout B2, task 1; ported from the column-layout prototype's probe script, with one
// layout only). For each state below, at 1440 × 1000 on the built site, it records:
//   - the control column: its area, its content's height, what is hidden below, its width and its scroll bar's gutter;
//   - the chart card's head: its height and its words; the words of the caption under the chart ([data-chart-caption],
//     one entry per line; none until layout B2 builds it) and of the notes under it ([data-chart-note]);
//   - the computed fill of every card (column and main), of the plot (the chart's own box, and the first fill behind it),
//     and the chart surface the kit hands the markers' rings (--ui-chart-surface, resolved on the chart);
//   - every dividing line in the column, and in each main card's bar and head (above the head's bottom), counted by
//     measure-lib's dividerOf (the plan's Codex review, #22): a separator; a border on one to three sides; a thin filled
//     strip; a hard one-sided shadow; on elements and on their ::before and ::after, inside controls too. A control's
//     own outline (a border on all four sides) and a focus ring are not lines.
// Each state must find the regions it measures (the column, the chart card with its bar and head, the card under it), or
// the run fails: a region gone is not a region with no lines.
//
//   node scripts/layout-probe.mjs [--out <file>] [--against <file>] [--only default,picks] [--lines <n>]
//                                 [--plant-css '<css>'] [--classic | --overlay] [--shots <dir>] [--base <url>]
//   --out       where the record goes (default .local/review/explorer-b2/layout-probe-latest.json)
//   --against   a saved record (e.g. the baseline, .local/review/explorer-b2/layout-probe-before.json): prints what
//               changed, state by state. It does not fail on a change; the gates of later tasks say which must
//   --lines     fail unless every state counts exactly n dividing lines (layout B2's gate is 0; today's page has 5)
//   --plant-css a planted fault: CSS added to every page before it is probed
//   --classic   classic scroll bars (harness.mjs launch)
//   --overlay   overlay scroll bars, as measure.mjs --overlay (B2 task 5): mobile emulation, so the column's scroll
//               area keeps no room for a bar; the run fails if it still keeps some. Without either, the column keeps
//               the 11 px gutter headless Chrome leaves a stable-gutter box (B2 task 4, §4)
//   --shots     the first screen of each state, at scale 1
// Serves .local/site-new on 5184 (the new site's fixed port) unless --base names a served site. Run `npm run build` and
// `npm run site` first. Exit 1 when a region is missing, or a count differs from --lines.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { launch, launchClassic, PORTAL, run, serve, SITE_NEW } from './harness.mjs'
import { dividerOf, shadowStrokes, transparentColour } from './measure-lib.mjs'

const PICKS =
  'model=s3-picks&scen=1024%2F1024&view=runs&on=RNGD_2_furiosa-llm_2026.3.0--baseline--text--s3-picks--202609150300%7ERNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7ERNGD_4-tp2-dp2_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300%7EH100-80GB-HBM3_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7EH200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300%7ERTX-PRO-6000_2_vllm_0.12.0--baseline--text--s3-picks--202611250300&vs=H200_1_vllm_0.12.0--baseline--text--s3-picks--202611250300'
// The prototype's seven states, and one for each of Embedding and Rerank.
const STATES = /** @type {const} */ ([
  ['default', ''],
  ['releases', 'view=releases'],
  ['image-text', 'task=image-text&model=s4-image'],
  ['picks', PICKS],
  ['power-open', ''],
  ['best', 'counts=best'],
  ['custom', 'y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2&p.a.RTX-PRO-6000.2=1'],
  // Embedding and Rerank's frame (slice 8 task 4).
  ['embedding', 'task=embedding'],
  ['rerank', 'task=rerank'],
])
// The chart by its blob: Text's `data-facts`, Embedding and Rerank's `data-pool-facts`.
const READY = ':is([data-facts], [data-pool-facts]) [data-slot="pareto-chart"]:not([aria-busy]) svg'
const DEFAULT_OUT = join(PORTAL, '.local', 'review', 'explorer-b2', 'layout-probe-latest.json')

/** @param {string[]} argv */
function readArgs(argv) {
  /** @type {Record<string, string | boolean>} */
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = /** @type {string} */ (argv[i])
    if (!k.startsWith('--')) throw new Error(`unexpected argument ${k}`)
    const flag = k.slice(2)
    if (flag === 'classic' || flag === 'overlay') a[flag] = true
    else {
      const v = argv[++i]
      if (v === undefined) throw new Error(`${k} needs a value`)
      a[flag] = v
    }
  }
  for (const k of Object.keys(a)) if (!['out', 'against', 'only', 'lines', 'plant-css', 'classic', 'overlay', 'shots', 'base'].includes(k)) throw new Error(`unknown option --${k}`)
  const only = typeof a.only === 'string' ? a.only.split(',') : undefined
  for (const o of only ?? []) if (!STATES.some(([s]) => s === o)) throw new Error(`unknown state ${o}; known: ${STATES.map(([s]) => s).join(', ')}`)
  return {
    out: resolve(typeof a.out === 'string' ? a.out : DEFAULT_OUT),
    against: typeof a.against === 'string' ? resolve(a.against) : undefined,
    only,
    lines: typeof a.lines === 'string' ? Number(a.lines) : undefined,
    plant: typeof a['plant-css'] === 'string' ? a['plant-css'] : undefined,
    classic: a.classic === true,
    overlay: a.overlay === true,
    shots: typeof a.shots === 'string' ? resolve(a.shots) : undefined,
    base: typeof a.base === 'string' ? a.base : undefined,
  }
}

/** In the page: everything recorded for one state. Uses dividerOf, installed beside it. */
function probe() {
  const lib = /** @type {{ dividerOf: typeof dividerOf }} */ (/** @type {unknown} */ (globalThis))
  /** @type {string[]} */
  const missing = []
  const words = (/** @type {Element | null | undefined} */ el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim()
  // A region is there when it is in the page and drawn with some size.
  const there = (/** @type {Element | null | undefined} */ el) => !!el && el.getBoundingClientRect().height > 0 && el.checkVisibility()
  const area = document.querySelector('.side-page-column .control-groups')
  if (!there(area)) missing.push('the control column (.side-page-column .control-groups)')
  const scroller = /** @type {HTMLElement | null | undefined} */ (area?.querySelector('[data-slot="scroll-area-viewport"]'))
  const content = area?.querySelector('.control-groups-body')
  const a = area?.getBoundingClientRect()
  const cards = [...document.querySelectorAll('.side-page-main [data-slot="card"]')].filter((c) => !c.closest('[data-export-stage]'))
  const chart = cards.find((c) => c.querySelector('[data-facts], [data-pool-facts]'))
  if (!there(chart)) missing.push('the chart card')
  const bar = chart?.querySelector('[role="toolbar"][aria-label="Chart controls"]')
  if (chart && !there(bar)) missing.push("the chart card's bar")
  const head = chart?.querySelector(':scope > [data-slot="card-header"]')
  if (chart && !there(head)) missing.push("the chart card's head")
  // Batches, or Embedding and Rerank's grid: the card under the chart, by the marker the two share.
  const second = cards.find((c) => c.querySelector('[data-second-card]'))
  if (!there(second)) missing.push('the card under the chart (Batches, or the grid)')

  const desc = (/** @type {Element} */ el, /** @type {string} */ pseudo) => {
    const cls = [...el.classList].filter((c) => !c.startsWith('ui-')).join('.')
    const slot = el.getAttribute('data-slot')
    return `${el.tagName.toLowerCase()}${slot ? `[${slot}]` : ''}${cls ? `.${cls}` : ''}${pseudo} "${words(el).slice(0, 30)}"`
  }
  /** @type {{ where: string, el: string, kind: string, sides: string, width: number, length: number }[]} */
  const lines = []
  const sides = /** @type {const} */ (['top', 'right', 'bottom', 'left'])
  /** @param {Element} root @param {string} where @param {(el: Element) => boolean} keep */
  const look = (root, where, keep) => {
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!keep(el) || el.closest('svg')) continue
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      for (const pseudo of ['', '::before', '::after']) {
        const cs = getComputedStyle(el, pseudo || null)
        if (pseudo && (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none')) continue
        const w = pseudo ? parseFloat(cs.width) || 0 : r.width
        const h = pseudo ? parseFloat(cs.height) || 0 : r.height
        const found = lib.dividerOf({
          separator: !pseudo && (el.getAttribute('data-slot') === 'separator' || el.getAttribute('role') === 'separator' || el.tagName === 'HR'),
          width: w,
          height: h,
          background: cs.backgroundColor,
          boxShadow: cs.boxShadow,
          borders: sides.map((s) => ({ side: s, width: parseFloat(cs.getPropertyValue(`border-${s}-width`)) || 0, style: cs.getPropertyValue(`border-${s}-style`), color: cs.getPropertyValue(`border-${s}-color`) })),
        })
        for (const f of found) lines.push({ where, el: desc(el, pseudo), ...f })
      }
    }
  }
  if (area) look(area, 'column', () => true)
  for (const card of cards) {
    const title = words(card.querySelector('h2'))
    const cardHead = card.querySelector(':scope > [data-slot="card-header"]')
    const headBottom = cardHead?.getBoundingClientRect().bottom ?? card.getBoundingClientRect().top
    // The card's bar and head only: the content's own drawing (a table's row lines) is not a panel's divider.
    look(card, `card "${title.slice(0, 24)}"`, (el) => el !== card && el.getBoundingClientRect().top < headBottom + 1)
  }

  // Fills: each card's own, the plot's own, and the first fill behind the plot; the kit's chart surface on the chart.
  const bg = (/** @type {Element | null | undefined} */ el) => (el ? getComputedStyle(el).backgroundColor : null)
  const plot = chart?.querySelector(':is([data-facts], [data-pool-facts]) [data-slot="pareto-chart"]')
  /** @type {string | null} */
  let behind = null
  for (let e = /** @type {Element | null | undefined} */ (plot); e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor
    if (!(c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c))) {
      behind = `${c} (${e === chart ? 'the chart card' : desc(e, '')})`
      break
    }
  }
  /** @type {string[]} */
  const plotOwn = []
  if (plot) {
    for (let e = /** @type {Element | null} */ (plot); e && e !== chart; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor
      if (!(c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c))) plotOwn.push(`${desc(e, '')}: ${c}`)
    }
  }
  let surface = null
  if (plot) {
    const p = document.createElement('span')
    p.style.color = 'var(--ui-chart-surface)'
    plot.append(p)
    surface = getComputedStyle(p).color
    p.remove()
  }
  const task = document.querySelector('.side-page-column [data-slot="toggle-group"]')
  const taskBox = task?.getBoundingClientRect()
  // The box the Task row sits in: its card since B2 task 4 (the column's body before).
  const padded = task?.closest('[data-slot="card"]') ?? content
  const contentBox = padded?.getBoundingClientRect()
  const pad = padded ? parseFloat(getComputedStyle(padded).paddingRight) + (padded.getBoundingClientRect().width - padded.clientWidth - padded.clientLeft) : 0
  const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10
  return {
    missing,
    column: {
      area: scroller?.clientHeight ?? null,
      content: scroller?.scrollHeight ?? null,
      hidden: scroller ? scroller.scrollHeight - scroller.clientHeight : null,
      // What of the column is on the first screen: from its top to the window's bottom or its own end.
      onScreen: a ? r1(Math.min(a.bottom, innerHeight) - a.top) : null,
      width: a ? r1(a.width) : null,
      gutter: scroller ? scroller.offsetWidth - scroller.clientWidth : null,
      // The Task row's right edge against its card's content edge, inside its padding and border (B2 task 4).
      taskOver: taskBox && contentBox ? r1(taskBox.right - (contentBox.right - pad)) : null,
    },
    chart: {
      width: chart ? r1(chart.getBoundingClientRect().width) : null,
      head: head ? r1(head.getBoundingClientRect().height) : null,
      // As drawn, one entry per line the head lays out.
      headWords: head ? /** @type {HTMLElement} */ (head).innerText.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean) : null,
      barToHead: bar && head ? r1(head.getBoundingClientRect().top - bar.getBoundingClientRect().bottom) : null,
      caption: [...(chart?.querySelectorAll('[data-chart-caption] > p') ?? [])].map((p) => words(p)),
      notes: [...(chart?.querySelectorAll('[data-chart-note]') ?? [])].map((p) => words(p)),
    },
    fills: {
      column: [...document.querySelectorAll('.side-page-column [data-slot="card"]')].map((c) => `${words(c.querySelector('h2, [data-slot="card-title"]')).slice(0, 24)}: ${bg(c)}`),
      main: cards.map((c) => `${words(c.querySelector('h2')).slice(0, 24)}: ${bg(c)}`),
      plotOwn,
      plotBehind: behind,
      chartSurface: surface,
    },
    lines,
    numbers: {
      resolved: document.querySelector('[data-resolved]')?.getAttribute('data-resolved') ?? null,
      facts: document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? document.querySelector('[data-pool-facts]')?.getAttribute('data-pool-facts') ?? null,
      address: location.hash,
    },
  }
}

await run(async () => {
  const args = readArgs(process.argv.slice(2))
  if (args.classic && args.overlay) throw new Error('--classic and --overlay are two kinds of scroll bar: give one')
  const states = STATES.filter(([s]) => !args.only || args.only.includes(s))
  if (args.shots) mkdirSync(args.shots, { recursive: true })
  const base = args.base ?? (await serve(SITE_NEW, 5184))
  const browser = args.classic ? await launchClassic() : await launch()
  const lib = [transparentColour, shadowStrokes, dividerOf].map((f) => f.toString()).join('\n')
  /** @type {any[]} */
  const out = []
  let failed = 0
  for (const [state, q] of states) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, isMobile: args.overlay })
    const page = await ctx.newPage()
    await page.goto(new URL(`#explorer${q ? `?${q}` : ''}`, base).href)
    await page.waitForSelector(READY, { timeout: 20000 })
    await page.evaluate(() => document.fonts.ready)
    await page.addScriptTag({ content: lib })
    if (args.plant) await page.addStyleTag({ content: args.plant })
    if (state === 'power-open') {
      // Power and cost: always open since feedback round 1 (F11); nothing to press, the card must be there.
      if (!(await page.locator('.side-page-column .control-groups-card[data-group="power"]').count())) throw new Error('power-open: no Power and cost card in the column')
    }
    await page.mouse.move(1438, 998)
    await page.waitForTimeout(500)
    const m = await page.evaluate(probe)
    out.push({ state, ...m })
    const wrongCount = args.lines !== undefined && m.lines.length !== args.lines
    if (args.overlay && m.column.gutter !== 0) m.missing.push(`overlay scroll bars: the column still keeps ${m.column.gutter} px`)
    if (m.missing.length || wrongCount) failed++
    const c = m.column
    console.log(`${m.missing.length || wrongCount ? 'FAIL' : '    '} ${state.padEnd(10)} column ${c.content} in ${c.area} (hidden ${c.hidden}, on screen ${c.onScreen}) width ${c.width} gutter ${c.gutter} task-over ${c.taskOver} | chart ${m.chart.width} head ${m.chart.head} | lines ${m.lines.length}${wrongCount ? ` (want ${args.lines})` : ''}${m.missing.length ? ` | MISSING ${m.missing.join('; ')}` : ''}`)
    for (const l of m.lines) console.log(`       ${l.where}: ${l.el} ${l.kind} ${l.sides} ${l.width}×${Math.round(l.length)}`)
    if (args.shots) await page.screenshot({ path: join(args.shots, `${state}.png`) })
    await ctx.close()
  }
  mkdirSync(dirname(args.out), { recursive: true })
  const record = { when: new Date().toISOString(), classic: args.classic, overlay: args.overlay, planted: args.plant ?? null, states: out }
  writeFileSync(args.out, JSON.stringify(record, null, 1) + '\n')
  console.log(`wrote ${args.out.slice(PORTAL.length + 1)}`)
  if (args.against) {
    if (!existsSync(args.against)) throw new Error(`no record at ${args.against}`)
    const was = JSON.parse(readFileSync(args.against, 'utf8'))
    console.log(`\nAgainst ${args.against.slice(PORTAL.length + 1)}:`)
    for (const now of out) {
      const before = was.states.find((/** @type {any} */ s) => s.state === now.state)
      if (!before) {
        console.log(`  ${now.state}: not in that record`)
        continue
      }
      /** @type {string[]} */
      const changed = []
      const cmp = (/** @type {string} */ name, /** @type {unknown} */ x, /** @type {unknown} */ y) => JSON.stringify(x) !== JSON.stringify(y) && changed.push(`${name}: ${JSON.stringify(x)} -> ${JSON.stringify(y)}`)
      cmp('column content', before.column.content, now.column.content)
      cmp('column width', before.column.width, now.column.width)
      cmp('head height', before.chart.head, now.chart.head)
      cmp('head words', before.chart.headWords, now.chart.headWords)
      cmp('caption', before.chart.caption, now.chart.caption)
      cmp('fills', before.fills, now.fills)
      cmp('lines', before.lines.length, now.lines.length)
      cmp('numbers', before.numbers, now.numbers)
      console.log(`  ${now.state}: ${changed.length ? `\n    ${changed.join('\n    ')}` : 'unchanged'}`)
    }
  }
  return failed ? 1 : 0
})
