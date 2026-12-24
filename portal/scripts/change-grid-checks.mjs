/// <reference lib="dom" />
// Releases' table with fixed columns (layout plan, task 6; Table A, 24 Dec): part `table` of releases-checks.mjs, on both
// sets. What the table draws is checked there; here, that its columns stay where they are.
//
//   level     the first line of every head is on one line, and the flags are level with "Ranked by"
//   edges     where releases are hidden, the table opens at its right end with nothing but its own box scrolled; over a full
//             sideways scroll Model, RNGD (but on a narrow page) and Total stay, and the releases move by as much as was
//             scrolled; the ‹ ›, the fades and the lines are there exactly while something is hidden; at rest no release is cut
//   still     no column, row height or table top moves to 0 px over Featured, All, searches, every ranking, metric, Devices
//             option and shape, a search with no result and a chart between
//   place     where the reader scrolled to is kept over a metric change and while the table is away; at the right end it stays there
//   ways      ‹ and › step one release, for the pointer only; the box takes the arrow keys; focus put on a row's name moves none
//   counts    each count is reached by Tab, whole between the fixed columns, and opens its tooltip in the window; Escape closes it
//   ranges    six set: a row's own range is seen whole, at 1440, 1280 and 375

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {(name: string, ok: boolean, saw: unknown) => void} Verdict */

// The table as it stands: the box, each column's place and width, the fixed cells of every row, and what says more is hidden.
const readColumns = () => {
  const wrap = document.querySelector('.change-grid-box')
  const box = wrap?.querySelector('[data-slot="table-container"]')
  if (!wrap || !box) return null
  const b = box.getBoundingClientRect()
  const at = (/** @type {Element} */ e) => {
    const r = e.getBoundingClientRect()
    return { x: r.x, w: r.width }
  }
  const heads = [...box.querySelectorAll('thead th')].map((h) => ({ name: h.getAttribute('data-release') ?? h.getAttribute('data-column') ?? '', ...at(h) }))
  const narrow = wrap.hasAttribute('data-narrow')
  const releases = heads.filter((h) => /\d/.test(h.name))
  const total = heads.at(-1)
  const stay = heads.filter((h) => h.name === 'model' || (h.name === 'count' && !narrow))
  const left = Math.max(...stay.map((h) => h.x + h.w))
  const right = total?.x ?? 0
  const shown = (/** @type {string} */ sel) => {
    const e = wrap.querySelector(sel)
    return !!e && e.getBoundingClientRect().width > 0
  }
  const line = (/** @type {string} */ sel) => {
    const e = box.querySelector(`tbody tr[data-row] ${sel}`)
    return !!e && getComputedStyle(e).boxShadow !== 'none'
  }
  // What the page itself has scrolled: nothing but the table's own box may move on arrival.
  let scrolled = window.scrollX + window.scrollY
  for (let e = box.parentElement; e; e = e.parentElement) scrolled += Math.abs(e.scrollLeft) + e.scrollTop
  return {
    narrow,
    left: box.scrollLeft,
    max: box.scrollWidth - box.clientWidth,
    scrolled,
    heads,
    top: b.top,
    release: releases[0]?.w ?? 0,
    // The fixed cells of every row, as one string: a cell out of line with its head shows.
    cells: [...new Set([...box.querySelectorAll('tbody tr')].flatMap((tr) => [tr.firstElementChild, ...(narrow ? [] : [tr.children[1]]), tr.lastElementChild].map((c) => (c ? `${at(c).x} ${at(c).w}` : 'none'))))],
    rows: [...new Set([...box.querySelectorAll('tbody tr[data-row]')].map((r) => r.getBoundingClientRect().height))],
    // Releases partly under a fixed column.
    cut: releases.filter((h) => (h.x < left - 1 && h.x + h.w > left + 1) || (h.x < right - 1 && h.x + h.w > right + 1)).map((h) => h.name),
    whole: releases.filter((h) => h.x >= left - 1 && h.x + h.w <= right + 1).map((h) => h.name),
    earlier: [shown('.change-grid-step.change-grid-earlier'), shown('.change-grid-fade.change-grid-earlier'), line(narrow ? '.change-grid-model' : '.change-grid-count')],
    later: [shown('.change-grid-step.change-grid-later'), shown('.change-grid-fade.change-grid-later'), line('.change-grid-total')],
    page: document.documentElement.scrollWidth - window.innerWidth,
  }
}
/** @typedef {NonNullable<ReturnType<typeof readColumns>>} Columns */

/** @param {{ browser: import('playwright-core').Browser, base: string, set: string, ready: () => boolean, verdict: Verdict, errors: string[] }} o */
export async function columnChecks({ browser, base, set, ready, verdict, errors }) {
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(ready, null, { timeout: 20000 })
    await page.waitForTimeout(120)
  }
  const open = async (/** @type {string} */ query, /** @type {number} */ width, height = 900) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(`${base}#releases${query}`)
    await settle(page)
    return page
  }
  const to = async (/** @type {Page} */ page, /** @type {string} */ query) => {
    await page.evaluate((h) => { location.replace(h) }, `#releases${query}`)
    await settle(page)
  }
  const read = (/** @type {Page} */ page) => page.evaluate(readColumns)
  const scrollTo = async (/** @type {Page} */ page, /** @type {number} */ left) => {
    await page.evaluate((x) => { const b = document.querySelector('.change-grid-box [data-slot="table-container"]'); if (b) b.scrollLeft = x }, left)
    await page.waitForTimeout(150)
  }
  const near = (/** @type {number | undefined} */ a, /** @type {number | undefined} */ b, by = 0.01) => a !== undefined && b !== undefined && Math.abs(a - b) <= by
  // Widths where releases are hidden: six at 1000 and 375, four at 375 (every one of four fits from the least desktop width).
  const HIDDEN = set === 'six' ? [1000, 375] : [375]

  // ---- level
  /** @type {any[]} */
  const level = []
  for (const width of [1440, 1280, 375]) {
    const page = await open('?show=all', width)
    level.push({ width, ...(await page.evaluate(() => {
      // Where the words of a head's first line stand: a mark of no height put at their start sits on their line's foot.
      const foot = (/** @type {Element | null} */ e) => {
        if (!e) return null
        const m = document.createElement('span')
        m.style.cssText = 'display:inline-block;width:0;height:0'
        e.prepend(m)
        const y = m.getBoundingClientRect().bottom
        m.remove()
        return Math.round(y * 10) / 10
      }
      const heads = [...document.querySelectorAll('.change-grid thead th')].map((h) => foot(h.querySelector('.change-grid-version') ?? h))
      const subs = [...document.querySelectorAll('.change-grid thead .change-grid-sub')].map(foot)
      const flags = document.querySelector('[data-flags]')?.getBoundingClientRect()
      const order = document.querySelector('.model-search-order')?.getBoundingClientRect()
      const card = document.querySelector('.change-grid-box')?.getBoundingClientRect()
      const mid = (/** @type {DOMRect | undefined} */ r) => (r ? r.top + r.height / 2 : null)
      return { heads: [...new Set(heads)], subs: [...new Set(subs)], flags: mid(flags), order: mid(order), flagsEnd: flags?.right, tableEnd: card?.right, flagsTop: flags?.top, tableBottom: card?.bottom }
    })) })
    await page.close()
  }
  verdict(
    'table the heads\' first lines, Model, RNGD, each version and Total, are on one line, and the months and the range on the next; the flags line is level with "Ranked by" at the table\'s right end, and under the table on a narrow page, where a line that grows would move it',
    level.every((x) => x.heads.length === 1 && x.subs.length === 1 && (x.width === 375 ? x.flagsTop >= x.tableBottom : near(x.flags, x.order, 1) && near(x.flagsEnd, x.tableEnd, 1))),
    level,
  )

  // ---- edges
  /** @type {any[]} */
  const edges = []
  for (const width of HIDDEN) {
    const page = await open('?show=all', width)
    const first = await read(page)
    if (first) {
      const off = /** @type {string[]} */ ([])
      if (!near(first.left, first.max, 1) || first.max < 50 || first.scrolled !== 0) off.push(`opens at ${first.left} of ${first.max}, the page scrolled ${first.scrolled}`)
      if (first.cut.length || !first.whole.length) off.push(`at arrival cut: ${first.cut.join(', ')}; whole: ${first.whole.join(', ')}`)
      const fixed = (/** @type {Columns} */ c) => c.heads.filter((h) => h.name === 'model' || h.name === 'total' || (h.name === 'count' && !c.narrow))
      const stops = []
      for (let x = 0; x <= first.max; x += Math.max(20, Math.round(first.max / 12))) {
        await scrollTo(page, x)
        const now = await read(page)
        if (!now) { off.push(`no table at ${x}`); continue }
        stops.push(Math.round(now.left))
        if (JSON.stringify(fixed(now)) !== JSON.stringify(fixed(first)) || JSON.stringify(now.cells) !== JSON.stringify(first.cells)) off.push(`at ${now.left} a fixed column is at ${JSON.stringify(fixed(now))}`)
        const moved = now.heads.filter((h) => /\d/.test(h.name)).map((h) => h.x - (first.heads.find((f) => f.name === h.name)?.x ?? NaN))
        if (!moved.every((m) => near(m, first.left - now.left, 0.6))) off.push(`at ${now.left} the releases moved ${moved.join(' ')}`)
        if (now.cut.length) off.push(`at rest at ${now.left} a release is cut: ${now.cut.join(', ')}`)
        if (now.earlier.some((e) => e !== now.left > 1) || now.later.some((e) => e !== now.left < now.max - 1)) off.push(`at ${now.left} of ${now.max}: earlier ${now.earlier}, later ${now.later}`)
        if (now.page > 0) off.push(`the page is ${now.page} px wider than the window`)
      }
      edges.push({ width, narrow: first.narrow, max: first.max, releaseWidth: first.release, stops: [...new Set(stops)], off: off.slice(0, 4) })
    } else edges.push({ width, off: ['no table'] })
    await page.close()
  }
  verdict(
    'table where releases are hidden it opens at its right end, on the newest release, with only its own box scrolled; over a full sideways scroll Model, RNGD (but on a narrow page) and Total stay in place in every row and the releases move under them; at rest no release is cut; the ‹ ›, the fade and the line on each side are there exactly while releases are hidden there (six releases at 1000 and 375, four at 375)',
    edges.every((x) => x.off.length === 0 && x.stops.length > 1),
    edges,
  )

  // ---- still
  /** @type {any[]} */
  const still = []
  const looks = await Promise.all([1440, 1280, ...HIDDEN].map(async (width) => {
    const page = await open('', width)
    const controls = await page.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').controls)
    const options = (/** @type {string} */ key) => /** @type {{ value: string }[]} */ ((controls.setup ?? []).flatMap((/** @type {any} */ g) => g.controls).find((/** @type {any} */ x) => x.key === key)?.options ?? []).map((o) => o.value)
    const name = set === 'six' ? 'two-counts' : 'llama'
    const queries = ['', '?show=all', `?show=all&q=${name}`, '?show=all&q=none%20such', '?show=all', '?metric=tps', '?metric=rack&show=all', '?metric=users&show=all', '?slo=1&show=all', '?slo=50&show=all', '?kw_rngd=0.5&show=all']
    for (const sort of ['latest', 'abs']) queries.push(`?sort=${sort}&show=all`)
    for (const dev of options('dev')) queries.push(`?dev=${dev}&show=all`, `?dev=${dev}&metric=rack`)
    for (const scen of options('scen')) queries.push(`?scen=${encodeURIComponent(scen)}&show=all`)
    /** @type {Columns | null} */
    let first = null
    const off = []
    let tables = 0
    const releases = new Set()
    for (const query of queries) {
      await to(page, query)
      const now = await read(page)
      if (!now) continue
      // Another selection may hold other releases: the columns are held where they are the same ones.
      const key = now.heads.map((h) => h.name).join()
      releases.add(key)
      first ??= now
      if (key !== first.heads.map((h) => h.name).join()) continue
      tables++
      // A row may be taller for a long name on a narrow page, and only there.
      if (JSON.stringify(now.heads) !== JSON.stringify(first.heads) || now.top !== first.top || (width > 375 && JSON.stringify(now.rows) !== '[52]')) off.push({ query, heads: now.heads.filter((h, i) => JSON.stringify(h) !== JSON.stringify(first?.heads[i])), was: first.heads.filter((h, i) => JSON.stringify(h) !== JSON.stringify(now.heads[i])), top: [first.top, now.top], rows: now.rows })
    }
    await page.close()
    return { width, queries: queries.length, tables, releaseSets: releases.size, widths: first?.heads.map((h) => `${h.name.replace('2026.', '')} ${h.w}`), off: off.slice(0, 3) }
  }))
  still.push(...looks)
  verdict(
    `table no column, row or table top moves, to 0 px, over Featured, All, a search, every ranking, metric, SLO, Devices option and shape, and after a search with no result or a chart took the table away (${set === 'six' ? 'at 1440, 1280, 1000 and 375' : 'at 1440, 1280 and 375'})`,
    still.every((x) => x.tables >= 10 && x.off.length === 0),
    still,
  )

  // ---- place
  /** @type {any[]} */
  const place = []
  for (const width of HIDDEN) {
    const page = await open('?show=all', width)
    const away = ['?metric=rack&show=all', '?show=all', '?show=all&q=none%20such', '?show=all', '?metric=tps&show=all', '?metric=users&show=all', '?view=arrows&show=all', '?show=all']
    const at = async () => (await read(page))?.left ?? null
    /** @type {(number | null)[]} */
    const end = []
    for (const q of away) { await to(page, q); end.push(await at()) }
    const start = await read(page)
    const aim = start?.narrow ? 2 * start.release : 0
    await scrollTo(page, aim)
    const put = await at()
    const kept = []
    for (const q of away) { await to(page, q); kept.push(await at()) }
    // Back at the right end by hand, it follows the end again.
    await scrollTo(page, 1e5)
    await to(page, '?metric=tps&show=all')
    await to(page, '?show=all')
    place.push({ width, max: start?.max, end, put, kept, again: await at() })
    await page.close()
  }
  verdict(
    'table where the reader left the releases is kept over a metric change, a search with no result, a chart and the arrows; left at the right end, it stays there',
    place.every((x) => x.end.every((/** @type {number | null} */ v) => v === null || near(v, x.max, 1)) && x.end.filter((/** @type {number | null} */ v) => v === null).length === 3 && x.put < x.max - 1 && x.kept.every((/** @type {number | null} */ v) => v === null || near(v, x.put, 1)) && near(x.again, x.max, 1)),
    place,
  )

  // ---- ways
  /** @type {any[]} */
  const ways = []
  for (const width of HIDDEN) {
    const page = await open('?show=all', width)
    const start = await read(page)
    const focus = () => page.evaluate(() => document.activeElement?.getAttribute('data-control') ?? document.activeElement?.getAttribute('role') ?? document.activeElement?.tagName ?? null)
    const press = async (/** @type {'earlier' | 'later'} */ way) => {
      await page.locator(`.change-grid-step.change-grid-${way}`).click({ timeout: 3000 }).catch(() => {})
      await page.waitForTimeout(700)
      return (await read(page))?.left ?? NaN
    }
    await page.locator('[data-control="q"]').focus()
    const back = await press('earlier')
    const forth = await press('later')
    const kept = await focus()
    const hidden = await page.locator('.change-grid-step').evaluateAll((xs) => xs.every((x) => x.getAttribute('aria-hidden') === 'true' && /** @type {HTMLElement} */ (x).tabIndex === -1))
    // Down in the model search puts focus on the first row's name, and the releases stay where they are.
    await page.locator('[data-control="q"]').press('ArrowDown')
    await page.waitForTimeout(400)
    const down = [await focus(), (await read(page))?.left ?? NaN]
    await page.locator('.change-grid-box [data-slot="table-container"]').focus()
    const key = async (/** @type {string} */ k, /** @type {number} */ n) => {
      for (let i = 0; i < n; i++) { await page.keyboard.press(k); await page.waitForTimeout(60) }
      await page.waitForTimeout(500)
      return (await read(page))?.left ?? NaN
    }
    const once = await key('ArrowLeft', 1)
    const keysLeft = await key('ArrowLeft', 40)
    const keysRight = await key('ArrowRight', 40)
    ways.push({ width, step: start?.release, max: start?.max, back, forth, kept, hidden, down, once, keysLeft, keysRight })
    await page.close()
  }
  verdict(
    'table ‹ and › move the releases by one, leave the focus where it was, and are no tab stop and unsaid; the box itself takes the arrow keys, from one end to the other, one press moving it; Down in the model search goes to the first row and moves none of them',
    ways.every((x) => near(x.back, x.max - x.step, 1.5) && near(x.forth, x.max, 1.5) && x.kept === 'q' && x.hidden && x.down[0] === 'TH' && near(x.down[1], x.max, 1) && x.once < x.max - 5 && near(x.keysLeft, 0, 1) && near(x.keysRight, x.max, 1)),
    ways,
  )

  // ---- counts
  /** @type {any[]} */
  const counts = []
  for (const width of [1440, ...HIDDEN]) for (const query of ['', '?show=all']) {
    const page = await open(query, width)
    const tips = await page.evaluate(() => JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}').counts.map((/** @type {any} */ c) => c.tip).filter(Boolean))
    await page.locator('[data-control="sort"]').focus()
    const seen = []
    for (let i = 0; i < tips.length + 1; i++) {
      await page.keyboard.press('Tab')
      await page.waitForTimeout(450)
      const now = await page.evaluate(() => {
        const at = document.activeElement
        if (!at?.matches('.change-grid-counts')) return null
        const bubble = [...document.querySelectorAll('[role="tooltip"]')].filter((b) => b.matches(':popover-open'))
        const r = at.getBoundingClientRect()
        const b = bubble[0]?.getBoundingClientRect()
        // Whole and on top, between the fixed columns: what is found at each end of it is the count itself.
        const top = [r.left + 2, r.right - 2].every((x) => at.contains(document.elementFromPoint(x, r.top + r.height / 2)))
        return { words: bubble.map((x) => (x.textContent ?? '').replace(/\s+/g, ' ').trim()), top, inside: !!b && b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, ring: getComputedStyle(at).boxShadow !== 'none' }
      })
      if (now) seen.push(now)
    }
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const left = await page.evaluate(() => [...document.querySelectorAll('[role="tooltip"]')].filter((b) => b.matches(':popover-open')).length)
    counts.push({ width, query, tips, seen, left, ok: tips.length > 0 && JSON.stringify(seen.map((x) => x.words)) === JSON.stringify(tips.map((/** @type {string} */ x) => [x])) && seen.every((x) => x.top && x.inside && x.ring) && left === 0 })
    await page.close()
  }
  verdict(
    'table each count is reached by Tab, whole and with a ring, and opens its tooltip in the window: under Featured the listed rows and every row, under All one sentence; Escape closes it',
    counts.every((x) => x.ok) && counts.some((x) => x.tips.some((/** @type {string} */ t) => /^Featured: .+\. All \d+ rows: /.test(t))),
    counts.some((x) => !x.ok) ? counts.filter((x) => !x.ok) : counts.map((x) => ({ width: x.width, query: x.query, tips: x.tips.length, first: x.tips[0] })),
  )

  // ---- ranges
  if (set === 'six') {
    /** @type {any[]} */
    const ranges = []
    for (const width of [1440, 1280, 375]) {
      const page = await open('?show=all&q=two-counts', width)
      ranges.push({ width, ...(await page.evaluate(() => {
        const span = (/** @type {Element | null | undefined} */ cell) => {
          const e = cell?.querySelector('.change-grid-sub')
          if (!cell || !e) return null
          const words = document.createRange()
          words.selectNodeContents(e)
          const r = words.getBoundingClientRect()
          const c = cell.getBoundingClientRect()
          const whole = r.width > 0 && r.left >= c.left && r.right <= c.right && r.right <= innerWidth && [r.left + 1, r.right - 1].every((x) => { const hit = document.elementFromPoint(x, r.top + r.height / 2); return !!hit && cell.contains(hit) })
          return `${e.textContent}${whole ? '' : ' (not seen whole)'}`
        }
        const row = (/** @type {string} */ k) => span(document.querySelector(`.change-grid tr[data-row="${k}"] td.change-grid-total`))
        return { head: span(document.querySelector('.change-grid thead .change-grid-total')), four: row('s6-two-counts|4'), eight: row('s6-two-counts|8') }
      })) })
      await page.close()
    }
    verdict(
      "table a row whose range isn't the head's writes its own under Total, seen whole, at 1440, 1280 and 375, and a row with the head's writes none (s6-two-counts at ×4 and ×8)",
      ranges.every((x) => x.head === '4.0 to 5.0b5' && x.four === null && x.eight === '5.0b1 to 5.0b5'),
      ranges,
    )
  }
}
