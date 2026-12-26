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
//   counts    each count is reached by Tab, whole between the fixed columns, and opens its tooltip in the window; Escape closes it;
//             the one with the focus is still in view after the page's width changes
//   once      the card count is seen once and heard once in every row, at 1440, 1000, 375, 360 and 320: in its column, or
//             under the model's name where that has no room; at 375 it tells two rows of one model apart at both ends
//   large     with the browser's text at 18 and 20 px in a window of 321, no column is wider than its opening
//   left      a model whose layout changed between releases (the index rewritten) has no row, and the caption's last line says
//             so; nothing above it moves; a search for that model says that no row matches, over the same last line
//   whole     on phones of 375, 360, 345 and 320, at every place the table rests: each change with its triangle, value, count
//             and head whole between the fixed columns, the ‹ › over none of them, every release and Total reached; also
//             with the site's releases over two calendar years, whose names are written in full
//   release   the release the reader was on is still there after the page's width changes, both ways, also over a chart, and
//             with another shape's releases the nearest later one; left at the right end, it stays there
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

// The table at rest as a reader sees it: what is in the opening between the columns that stay, and how far any of it is
// past the opening's edges, in px.
const readRest = () => {
  const wrap = document.querySelector('.change-grid-box')
  const box = wrap?.querySelector('[data-slot="table-container"]')
  if (!wrap || !box) return null
  // Where an element's own words are drawn, but those only said.
  const ink = (/** @type {Element} */ e) => {
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT)
    const at = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
    while (walk.nextNode()) {
      const text = walk.currentNode
      if (text.parentElement?.closest('.hidden-text') || !text.textContent?.trim()) continue
      const words = document.createRange()
      words.selectNodeContents(text)
      // A triangle is a drawn shape, its character out of sight.
      const r = (text.parentElement?.closest('.change-mark-glyph') ?? words).getBoundingClientRect()
      if (!r.width) continue
      at.left = Math.min(at.left, r.left)
      at.right = Math.max(at.right, r.right)
      at.top = Math.min(at.top, r.top)
      at.bottom = Math.max(at.bottom, r.bottom)
    }
    return at
  }
  const words = (/** @type {Element} */ e) => [...e.childNodes].map((n) => (n instanceof Element && n.matches('.hidden-text') ? '' : (n.textContent ?? ''))).join('').trim()
  const stays = (/** @type {Element | null} */ e) => !!e && getComputedStyle(e).position === 'sticky'
  const total = box.querySelector('thead .change-grid-total')
  const b = box.getBoundingClientRect()
  const left = Math.max(...[...box.querySelectorAll('thead .change-grid-model, thead .change-grid-count')].filter(stays).map((e) => e.getBoundingClientRect().right))
  const right = total && stays(total) ? total.getBoundingClientRect().left : b.left + box.clientWidth
  const seen = [...box.querySelectorAll('thead [data-release], thead [data-column="total"]')].filter((h) => {
    const r = h.getBoundingClientRect()
    return r.right > left + 1 && r.left < right - 1
  }).map((h) => h.getAttribute('data-release') ?? h.getAttribute('data-column') ?? '')
  /** @type {string[]} */
  const cut = []
  const steps = [...wrap.querySelectorAll('.change-grid-step')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0)
  for (const e of box.querySelectorAll('.change-mark, .change-grid-value, .change-grid-first, .change-grid-counts, .change-grid-sub, .change-grid-version, thead .change-grid-label, .change-grid-under')) {
    const cell = e.closest('th, td')
    const r = ink(e)
    if (!cell || r.right < r.left) continue
    const c = cell.getBoundingClientRect()
    // Never past its own cell, wherever that is.
    if (r.left < c.left - 0.5 || r.right > c.right + 0.5) cut.push(`${words(e)} past its cell by ${Math.max(c.left - r.left, r.right - c.right).toFixed(1)}`)
    if (!stays(cell) && c.right > left + 1 && c.left < right - 1 && (r.left < left - 0.5 || r.right > right + 0.5)) cut.push(`${words(e)} hidden by ${Math.max(left - r.left, r.right - right).toFixed(1)}`)
    const clear = stays(cell) || (c.right > left + 1 && c.left < right - 1)
    if (clear && steps.some((s) => r.left < s.right - 0.5 && r.right > s.left + 0.5 && r.top < s.bottom - 0.5 && r.bottom > s.top + 0.5)) cut.push(`${words(e)} under a step button`)
  }
  for (const e of box.querySelectorAll('tbody tr[data-row] .change-grid-model')) {
    const c = e.getBoundingClientRect()
    for (const x of e.querySelectorAll(':scope > [aria-hidden]')) if (ink(x).right > c.right + 0.5) cut.push(`${x.textContent} past its cell`)
  }
  const heads = [...box.querySelectorAll('thead [data-release]')]
  // Total whole in the box, where it stays and where it scrolls.
  const t = total?.getBoundingClientRect()
  const totalWhole = !!t && t.width > 0 && t.left >= left - 1 && t.right <= b.left + box.clientWidth + 1
  return { client: box.clientWidth, edges: [left, right], left: box.scrollLeft, max: box.scrollWidth - box.clientWidth, model: box.querySelector('thead .change-grid-model')?.getBoundingClientRect().width ?? 0, opening: Math.round(right - left), totalStays: stays(total), totalWhole, stops: heads.map((h) => h.getBoundingClientRect().left - left + box.scrollLeft), seen, cut: [...new Set(cut)] }
}

/** @param {{ browser: import('playwright-core').Browser, base: string, set: string, ready: () => boolean, verdict: Verdict, errors: string[] }} o */
export async function columnChecks({ browser, base, set, ready, verdict, errors }) {
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(ready, null, { timeout: 20000 })
    await page.waitForTimeout(120)
  }
  const open = async (/** @type {string} */ query, /** @type {number} */ width, height = 900, years = false) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    if (years) await overTwoYears(page)
    await page.goto(`${base}#releases${query}`)
    await settle(page)
    return page
  }
  const to = async (/** @type {Page} */ page, /** @type {string} */ query) => {
    await page.evaluate((h) => { location.replace(h) }, `#releases${query}`)
    await settle(page)
  }
  // The site with its newest releases a year on, by their names alone, so every release is written in full.
  const YEARS = set === 'six' ? ['2026.5.0', '2027.1.0'] : ['2026.4.0', '2027.1.0']
  const overTwoYears = (/** @type {Page} */ page) =>
    page.route('**/*.json*', async (route) => {
      const answer = await route.fetch({ url: route.request().url().replaceAll(YEARS[1] ?? '', YEARS[0] ?? '') })
      await route.fulfill({ response: answer, body: (await answer.text()).replaceAll(YEARS[0] ?? '', YEARS[1] ?? '') })
    })
  const read = (/** @type {Page} */ page) => page.evaluate(readColumns)
  const scrollTo = async (/** @type {Page} */ page, /** @type {number} */ left) => {
    await page.evaluate((x) => { const b = document.querySelector('.change-grid-box [data-slot="table-container"]'); if (b) b.scrollLeft = x }, left)
    await page.waitForTimeout(150)
  }
  const near = (/** @type {number | undefined} */ a, /** @type {number | undefined} */ b, by = 0.01) => a !== undefined && b !== undefined && Math.abs(a - b) <= by
  const wide = async (/** @type {Page} */ page, /** @type {number} */ width) => {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(250)
  }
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
      const heads = [...document.querySelectorAll('.change-grid thead th')].filter((h) => h.getBoundingClientRect().width > 0).map((h) => foot(h.querySelector('.change-grid-version') ?? h))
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
  const looks = await Promise.all([1440, 1280, ...HIDDEN, 360, 320].map(async (width) => {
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
      // A row may be taller for a long name on a narrow page, and only there. Under 375 the bar over the table wraps by its
      // metric, so the table's top is held from 375 up (24 Dec).
      if (JSON.stringify(now.heads) !== JSON.stringify(first.heads) || (width >= 375 && now.top !== first.top) || (width > 375 && JSON.stringify(now.rows) !== '[52]')) off.push({ query, heads: now.heads.filter((h, i) => JSON.stringify(h) !== JSON.stringify(first?.heads[i])), was: first.heads.filter((h, i) => JSON.stringify(h) !== JSON.stringify(now.heads[i])), top: [first.top, now.top], rows: now.rows })
    }
    await page.close()
    return { width, queries: queries.length, tables, releaseSets: releases.size, widths: first?.heads.map((h) => `${h.name.replace('2026.', '')} ${h.w}`), off: off.slice(0, 3) }
  }))
  still.push(...looks)
  verdict(
    `table no column, row or table top moves, to 0 px, over Featured, All, a search, every ranking, metric, SLO, Devices option and shape, and after a search with no result or a chart took the table away (${set === 'six' ? 'at 1440, 1280, 1000 and 375' : 'at 1440, 1280 and 375'}; no column at 360 or 320 either)`,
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
    const aim = start?.narrow ? start.release : 0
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
  for (const width of [...HIDDEN, 320]) {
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
  for (const width of [1440, ...HIDDEN, 360, 320]) for (const query of ['', '?show=all']) {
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

  // The focused count after the page's width changes: at 360 and 345, a narrower page makes Total scroll with the releases.
  const WIDTHS = [[360, 320], [375, 320], [430, 320], [375, 345], [320, 360], ...(set === 'six' ? [[1000, 375]] : [])]
  const held = await Promise.all(WIDTHS.flatMap(([from = 0, then = 0]) => [0, -1].map(async (which) => {
    const page = await open('?show=all', from)
    await page.locator('.change-grid .change-grid-counts').nth(which).focus()
    const at = async () => {
      await page.waitForTimeout(350)
      const rest = await page.evaluate(readRest)
      const count = await page.evaluate(() => document.activeElement?.closest('[data-counts]')?.getBoundingClientRect().toJSON() ?? null)
      return rest && count ? { from: Math.round(count.left), to: Math.round(count.right), in: [Math.round(rest.edges[0] ?? 0), Math.round(rest.edges[1] ?? 0)], whole: count.left >= (rest.edges[0] ?? 0) - 1 && count.right <= (rest.edges[1] ?? 0) + 1 } : null
    }
    const a = await at()
    await wide(page, then)
    const b = await at()
    await wide(page, from)
    const c = await at()
    await page.close()
    return { from, to: then, count: which ? 'newest' : 'first', off: [a, b, c].map((x, i) => (x?.whole ? '' : `${['at first', 'after', 'back'][i]}: ${JSON.stringify(x)}`)).filter(Boolean) }
  })))
  verdict(
    `table the count that has the focus is still whole in view after the page's width changes, there and back (${WIDTHS.map((x) => x.join(' to ')).join(', ')}; the first count and the newest release's)`,
    held.every((x) => x.off.length === 0),
    held,
  )

  // ---- once
  // The counts drawn in a row, and its count in the blob.
  const drawnCounts = (/** @type {Page} */ page) => page.evaluate(() => {
    const blob = JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}')
    return [...document.querySelectorAll('.change-grid tbody tr[data-row]')].map((tr) => {
      const walk = document.createTreeWalker(tr, NodeFilter.SHOW_TEXT)
      /** @type {string[]} */
      const seen = []
      while (walk.nextNode()) {
        const e = walk.currentNode.parentElement
        if (!e || e.closest('.hidden-text, [role="tooltip"]') || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || !e.getBoundingClientRect().width) continue
        const under = e.closest('.change-grid-under, .change-grid-count')
        if (under && /×\d/.test(walk.currentNode.textContent ?? '')) {
          const r = under.getBoundingClientRect()
          const whole = [r.left + 1, r.left + 12].every((x) => { const hit = document.elementFromPoint(x, r.top + r.height / 2); return !!hit && (tr.firstElementChild?.contains(hit) || under.contains(hit)) })
          seen.push(`${(under.textContent ?? '').replace(/\s+/g, ' ').trim()}${whole || r.bottom > innerHeight ? '' : ' (covered)'}${under.matches('.change-grid-under') ? ' under the name' : ''}`)
        }
      }
      const key = tr.getAttribute('data-row')
      const row = blob.rows.find((/** @type {any} */ r) => r.key === key)
      return { key, seen, want: `×${row.n}${row.layout ? ` ${row.layout}` : ''}` }
    })
  })
  const once = await Promise.all([1440, 1000, 375, 360, 320].map(async (width) => {
    const page = await open(set === 'main' ? '?show=all&slo=10' : '?show=all', width)
    const rows = await drawnCounts(page)
    const narrow = (await read(page))?.narrow ?? false
    // What a screen reader is given: each row's header and cells, and the heads.
    const spoken = await page.locator('.change-grid').ariaSnapshot()
    const heads = [...spoken.matchAll(/- columnheader "([^"]*)"/g)].map((m) => m[1] ?? '')
    // After the heads' row and the counts' row.
    const said = spoken.split(/\n\s*- row /).slice(1).filter((r) => /rowheader "[^"]*, RNGD ×/.test(r)).map((r) => [...r.matchAll(/- (?:rowheader|cell) "([^"]*)"/g)].flatMap((m) => (m[1] ?? '').match(/×\d+(?: tp\S+)?/g) ?? []))
    await page.close()
    const off = rows.filter((r, i) => r.seen.length !== 1 || r.seen[0] !== `${r.want}${narrow ? ' under the name' : ''}` || said[i]?.length !== 1 || said[i]?.[0]?.replace(/,$/, '') !== r.want).map((r) => ({ ...r, said: said[rows.indexOf(r)] }))
    return { width, narrow, rows: rows.length, layouts: rows.filter((r) => / /.test(r.want)).length, heads: heads.filter((h) => h === 'RNGD').length, saidRows: said.length, off: off.slice(0, 3) }
  }))
  verdict(
    'table the card count is seen once and heard once in every row at 1440, 1000, 375, 360 and 320: in its own column where that stays, with a layout that isn\'t the default after it, and small under the model\'s name where it has no room; the column is not said',
    once.every((x) => x.off.length === 0 && x.heads === 0 && x.rows > 5 && x.saidRows === x.rows) && once.some((x) => x.narrow) && once.some((x) => !x.narrow) && (set !== 'main' || once.every((x) => x.layouts > 0)),
    once,
  )
  /** @type {any[]} */
  const apart = []
  for (const width of [375, 320]) {
    const page = await open(set === 'main' ? '?show=all&slo=10&q=s3-releases-layout' : '?show=all&q=two-counts', width)
    for (const x of [0, 1e5]) {
      await scrollTo(page, x)
      apart.push({ width, left: (await read(page))?.left, rows: (await drawnCounts(page)).map((r) => [r.key, ...r.seen]) })
    }
    await page.close()
  }
  verdict(
    `table on a phone two rows of one model are told apart by the count under the name, with the releases scrolled to either end (${set === 'main' ? 's3-releases-layout, ×4 and ×4 tp2-dp2' : 's6-two-counts, ×4 and ×8'})`,
    apart.every((x) => x.rows.length === 2 && x.rows[0][1] !== x.rows[1][1] && x.rows.every((/** @type {string[]} */ r) => r.length === 2 && / under the name$/.test(r[1] ?? '') && !/covered/.test(r[1] ?? ''))) && apart.some((x) => x.left === 0) && apart.some((x) => x.left > 50),
    apart,
  )

  // ---- large
  const large = await Promise.all([18, 20].map(async (px) => {
    const page = await open('?show=all', 321)
    await page.addStyleTag({ content: `html { font-size: ${px}px !important }` })
    await page.waitForTimeout(400)
    const off = []
    const first = await page.evaluate(readRest)
    const widths = await read(page)
    for (const x of first ? [...first.stops.filter((s) => s < first.max - 1), first.max] : []) {
      await scrollTo(page, x)
      const now = await page.evaluate(readRest)
      if (!now || now.cut.length) off.push(`at ${Math.round(x)}: ${now?.cut.slice(0, 3).join('; ')}`)
    }
    await page.close()
    return { px, opening: first?.opening, model: first?.model, release: widths?.release, total: widths?.heads.at(-1)?.w, off }
  }))
  verdict(
    'table with the browser\'s text at 18 and 20 px in a window of 321, no column is wider than what Model leaves, and every figure, range and head is whole',
    large.every((x) => x.release !== undefined && x.opening !== undefined && x.release <= x.opening && (x.total ?? Infinity) <= x.opening && x.off.length === 0),
    large,
  )

  // ---- left
  // The site with one model's newest run made on another layout: it had a result on two releases, so it has no row now.
  /** @type {any[]} */
  const left = []
  // The count is named where the model has a result at another too.
  const LEFT = /^1 model isn't listed (at ×\d+ because its ×\d+|because its) results on different releases use different layouts\.$/
  /** @type {any[]} */
  const searched = []
  for (const [width, height] of [[1440, 900], [1280, 720], [375, 812]]) for (const query of ['?show=all', '?show=all&view=arrows', '?show=all&metric=tps']) {
    const look = (/** @type {Page} */ page) => page.evaluate(() => {
      const box = (/** @type {string} */ s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.x, r.y, r.width].map((v) => Math.round(v * 100) / 100) : null }
      const f = JSON.parse(document.querySelector('[data-facts]')?.getAttribute('data-facts') ?? '{}')
      const chart = document.querySelector('.releases-chart svg')?.getBoundingClientRect()
      return {
        rows: f.rows.map((/** @type {any} */ r) => ({ key: r.key, runs: r.cells.map((/** @type {any} */ c) => c.run) })),
        lines: [...document.querySelectorAll('[data-releases-caption] > *')].map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()),
        above: ['.model-search', '.change-grid thead', '.arrow-rows thead', '.model-picker', '.releases-chart'].map(box),
        chart: chart ? [chart.width, chart.height].map(Math.round) : null,
        // The caption's last line: seen, and not past the card.
        last: (() => { const e = [...document.querySelectorAll('[data-releases-caption] > *')].at(-1)?.getBoundingClientRect(); const c = document.querySelector('.releases-result')?.getBoundingClientRect(); return e && c ? e.height > 0 && e.right <= c.right + 1 && e.bottom <= c.bottom + 1 : false })(),
        page: document.documentElement.scrollHeight - innerHeight,
      }
    })
    const page = await open(query, width, height)
    let before = await look(page)
    const model = before.rows.find((/** @type {any} */ r) => r.runs.length === 2 && !before.rows.some((/** @type {any} */ x) => x !== r && x.key.startsWith(r.key)))
    // The chart is of a model that stays: the first in the list may be the one that goes.
    const stays = before.rows.findLast((/** @type {any} */ r) => r.key !== model?.key)?.key ?? ''
    const at = /metric=tps/.test(query) ? `${query}&pick=${encodeURIComponent(stays)}` : query
    if (at !== query) {
      await to(page, at)
      before = await look(page)
    }
    await page.close()
    const changed = await browser.newPage({ viewport: { width: width ?? 0, height: height ?? 0 } })
    changed.on('pageerror', (e) => errors.push(e.message))
    await changed.route('**/*.json*', async (route) => {
      const answer = await route.fetch()
      const body = await answer.json()
      if (Array.isArray(body.runs)) for (const r of body.runs) if (r.id === model?.runs[1]) r.layout = 'tp2-dp2'
      await route.fulfill({ response: answer, body: JSON.stringify(body) })
    })
    await changed.goto(`${base}#releases${at}`)
    await settle(changed)
    const after = await look(changed)
    // A search for the model that left. The search row stays where it is, its line on one line.
    const name = (model?.key ?? '').split('|')[0] ?? ''
    await to(changed, `${at}&q=${encodeURIComponent(name)}`)
    const sought = await look(changed)
    const line = await changed.evaluate(() => { const e = document.querySelector('.model-search-count'); const r = document.createRange(); if (e) r.selectNodeContents(e); return { text: (e?.textContent ?? '').trim(), lines: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size } })
    searched.push({ width, query, name, line, rows: sought.rows.length, last: sought.lines.at(-1), seen: sought.last, search: [after.above[0], sought.above[0]] })
    await changed.close()
    left.push({ width, query, model: model?.key, gone: !!model && !after.rows.some((/** @type {any} */ r) => r.key.startsWith(`${model.key}`)), more: after.rows.length - before.rows.length, line: after.lines.at(-1), lines: [before.lines.length, after.lines.length], last: after.last, moved: before.above.map((x, i) => [x, after.above[i]]).filter(([x, y]) => !(x ?? []).every((v, k) => near(v, y?.[k], 0.05)) || !x !== !y), chart: [before.chart, after.chart], page: [before.page, after.page] })
  }
  verdict(
    'table a model whose layout changed between its two releases has no row, and the last line of the caption says so, on the table, the arrows and the chart; the search row, the heads, the list and the chart keep their places and sizes, at 1440, 1280 and 375',
    left.every((x) => x.gone && x.more === -1 && LEFT.test(x.line ?? '') && x.lines[1] === x.lines[0] + 1 && x.last && x.moved.length === 0 && JSON.stringify(x.chart[0]) === JSON.stringify(x.chart[1])),
    left,
  )

  verdict(
    'table a search for that model says that no row matches, on one line, and the caption still says why it isn\'t listed; the search row keeps its place, on the table, the arrows and the chart, at 1440, 1280 and 375',
    searched.length === 9 && searched.every((x) => x.name !== '' && x.rows === 0 && x.line.text === 'No row matches' && x.line.lines === 1 && x.seen && LEFT.test(x.last ?? '') && JSON.stringify(x.search[0]) === JSON.stringify(x.search[1])),
    searched,
  )

  // ---- whole
  const whole = await Promise.all([375, 360, 345, 320].flatMap((width) => [false, true].map(async (years) => {
    const page = await open('?show=all', width, 900, years)
    const first = await page.evaluate(readRest)
    const off = []
    const met = new Set()
    let tops = 0
    if (first) {
      if (first.max < 50 || !near(first.left, first.max, 1)) off.push(`opens at ${first.left} of ${first.max}`)
      for (const x of [...first.stops.filter((s) => s < first.max - 1), first.max]) {
        await scrollTo(page, x)
        const now = await page.evaluate(readRest)
        if (!now) { off.push('no table'); break }
        tops++
        for (const n of now.seen) if (n !== 'total') met.add(n)
        if (now.totalWhole) met.add('total')
        if (!near(now.left, x, 1)) off.push(`put at ${x}, rests at ${now.left}`)
        if (now.cut.length) off.push(`at ${now.left} of ${now.max}, ${now.seen.join(' ')}: ${now.cut.slice(0, 4).join('; ')}${now.cut.length > 4 ? ` and ${now.cut.length - 4} more` : ''}`)
      }
    } else off.push('no table')
    const heads = await page.evaluate(() => [...document.querySelectorAll('.change-grid thead [data-release]')].map((h) => h.getAttribute('data-release') ?? ''))
    if (years && !heads.some((h) => h.startsWith('2027.'))) off.push('no release of a second year')
    for (const h of [...heads, 'total']) if (!met.has(h)) off.push(`${h} never in view`)
    await page.close()
    return { width, years, client: first?.client, model: first?.model, opening: first?.opening, totalStays: first?.totalStays, places: tops, off: off.slice(0, 4) }
  })))
  verdict(
    'table on a phone (375, 360, 345 and 320) each change with its triangle, its value, its count and its head is whole at every place the table rests, with every model\'s name listed and also with the releases over two calendar years, named in full; every release and Total are reached, and neither ‹ nor › is over a head\'s words',
    whole.every((x) => x.off.length === 0 && x.places > 2),
    whole,
  )

  // ---- release
  // The release the reader is on: the first whole one in view, or the right end.
  const on = async (/** @type {Page} */ page) => {
    const now = await read(page)
    const rest = await page.evaluate(readRest)
    if (!now || !rest) return null
    return { left: now.left, end: now.left >= now.max - 1, on: rest.seen[0] ?? '', seen: rest.seen, cut: now.cut }
  }
  const PAIRS = set === 'six' ? [[375, 480], [480, 375], [1000, 375], [375, 1000], [375, 320], [320, 480]] : [[375, 480], [480, 375], [375, 320], [320, 480]]
  const resized = await Promise.all(PAIRS.map(async ([from = 0, then = 0]) => {
    const page = await open('?show=all', from)
    const start = await page.evaluate(readRest)
    const stops = start ? [...start.stops.filter((s) => s < start.max - 1), start.max] : []
    const off = []
    const walked = []
    for (const [i, x] of stops.entries()) {
      await scrollTo(page, x)
      const a = await on(page)
      // Every other place is carried over a chart: the page's width changes while the table is away.
      const away = i % 2 === 1
      const turn = async (/** @type {number} */ width) => {
        if (away) await to(page, '?metric=rack&show=all')
        await wide(page, width)
        if (away) { await to(page, '?show=all'); await page.waitForTimeout(150) }
        return on(page)
      }
      const b = await turn(then)
      const c = await turn(from)
      walked.push(`${a?.end ? 'end' : a?.on}: ${b?.seen.join(' ')}${b?.end ? ' (end)' : ''}`)
      if (!a || !b || !c) { off.push(`${x}: no table`); continue }
      if (b.cut.length || c.cut.length) off.push(`${a.on}: cut ${[...b.cut, ...c.cut].join(' ')}`)
      if (a.end ? !b.end || !c.end : !b.seen.includes(a.on) || c.on !== a.on || c.end) off.push(`${a.end ? 'the right end' : a.on} at ${from}: ${b.seen.join(' ')} at ${then}, then ${c.on}`)
    }
    await page.close()
    return { from, to: then, walked, off: off.slice(0, 4) }
  }))
  // Another shape without the release: the nearest later one, and the reader's own again when it is back (main's shapes).
  /** @type {any} */
  let gone = null
  if (set === 'main') {
    const page = await open('?show=all', 375)
    const all = await page.evaluate(() => [...document.querySelectorAll('.change-grid thead [data-release]')].map((h) => h.getAttribute('data-release') ?? ''))
    const other = `?scen=${encodeURIComponent('2048/1024')}&show=all`
    await to(page, other)
    const left = await page.evaluate(() => [...document.querySelectorAll('.change-grid thead [data-release]')].map((h) => h.getAttribute('data-release') ?? ''))
    await to(page, '?show=all')
    const lost = all.filter((v) => !left.includes(v)).at(-1) ?? ''
    const later = all.slice(all.indexOf(lost)).find((v) => left.includes(v)) ?? ''
    await scrollTo(page, (await page.evaluate(readRest))?.stops[all.indexOf(lost)] ?? NaN)
    const was = await on(page)
    await to(page, other)
    const there = await on(page)
    await to(page, '?show=all')
    const back = await on(page)
    // One both shapes have, at another place in each.
    await to(page, other)
    await scrollTo(page, 0)
    await scrollTo(page, (await page.evaluate(readRest))?.stops[left.indexOf(later)] ?? NaN)
    const both = (await on(page))?.on
    await to(page, '?show=all')
    gone = { all, left, lost, later, was: was?.on, there: there?.on, back: back?.on, both, bothThere: (await on(page))?.on }
    await page.close()
  }
  verdict(
    `table the release the reader was on is still in view after the page's width changes, there and back, also when it changes while a chart is shown; the right end stays the right end${set === 'main' ? '; with another shape the same release, or where it has none, the nearest later one, and the release again when it is back' : ''} (${PAIRS.map((x) => x.join(' to ')).join(', ')})`,
    resized.every((x) => x.walked.length > 1 && x.off.length === 0) && (gone === null || (!!gone.lost && gone.was === gone.lost && gone.there === gone.later && gone.back === gone.lost && gone.both === gone.later && gone.bothThere === gone.later)),
    { resized, gone },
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
