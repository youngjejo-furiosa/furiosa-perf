/// <reference lib="dom" />
// The head of a ranked list in the browser (layout plan, task 3): the model search, the "Featured | All" switch beside it
// and the count under them, checked the same way on RNGD vs GPU and on Releases (summary-checks and releases-checks,
// part `search`). What the page should list is worked out here, from the names drawn with no search under Featured and
// under All and from which of them show a multiple, never from the page's facts.
//
//   words     every state's line and its rows: Featured, some featured match, none does and All has some, All searched,
//             nothing matches, and models listed with no multiple (RNGD vs GPU); "N more in All" only where it says so
//   one line  at 375 px the line is one line in every state, and true where nothing ranked has a multiple
//   typing    letter by letter, the rows follow, the address holds what is typed, no Back step is added, focus stays in
//             the field, with nothing matching too; it survives a reload; Escape and the clear button empty it, the
//             address without its key and focus in the field
//   switch    pressed by pointer and by the arrow keys, each writes `show` with no Back step; the option shown, pressed
//             again, is written and stays; it is one Tab stop, after the field
//   in All    "N more in All", by pointer and by Enter: All, the text kept, focus in the field, every match listed; and
//             with no search where Featured holds none of the ranked, the line saying "0 of N" and the body why
//   pick      on a per-batch metric: a search that hides the pick shows the first match and writes nothing; cleared, the
//             pick is back; Enter writes the first match, one already shown too; Down goes to the pressed tile. On the
//             ranked list Enter does nothing and Down goes to the first row; with nothing listed focus stays
//   still     the title, the note, the bar, the field, the switch and the line keep their boxes to 0 px through every
//             state, clearing, and the runs arriving; the field and the switch through every body; and, with the page
//             scrolled, the row stays where it is on the screen when a search empties the list
//   links     an old Top N link, however its number is written, opens on Featured and rewrites nothing
//   no list   with no featured list the switch isn't drawn and the field keeps its place and width

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {{ x: number, y: number, w: number, h: number } | null} Box */

const FIELD = '[data-model-search] [data-control="q"]'
const SWITCH = '[data-model-search] [data-control="show"]'

/** In the page: the search row, the rows under it and where focus is. */
function look() {
  const box = (/** @type {Element | null | undefined} */ e) => {
    const b = e?.getBoundingClientRect()
    return b ? { x: b.x, y: b.y, w: b.width, h: b.height } : null
  }
  const field = /** @type {HTMLInputElement | null} */ (document.querySelector('[data-model-search] [data-control="q"]'))
  const items = [...document.querySelectorAll('[data-model-search] [data-control="show"] [data-value]')]
  const line = document.querySelector('[data-model-count]')
  const more = line?.querySelector('button')
  const at = document.activeElement
  // Whether a row shows a multiple: RNGD vs GPU's in its cell, or at its row's end in the list beside the chart. Every row
  // of Releases counts.
  const has = (/** @type {Element} */ r) => {
    const cell = r.closest('tr')?.querySelector('.ranked-bars-multiple-cell')
    return cell ? /×/.test(cell.textContent ?? '') : r.classList.contains('model-picker-row') ? !!r.querySelector('.model-picker-figure') : true
  }
  const words = line ? [...line.childNodes].flatMap((n) => {
    const range = document.createRange()
    range.selectNodeContents(n)
    return [...range.getClientRects()].filter((b) => b.width > 0)
  }) : []
  const rows = [...document.querySelectorAll('[data-region="main"] [data-shown-row]')]
  const bar = document.querySelector('[data-region="main"] [role="toolbar"]')
  return {
    hash: location.hash,
    entries: history.length,
    q: field?.value ?? null,
    show: items.map((i) => ({ value: i.getAttribute('data-value'), on: i.getAttribute('data-state') === 'on' })).filter((i) => i.on).map((i) => i.value).join() || null,
    items: items.length,
    line: (line?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    more: more?.textContent ?? null,
    // What the list is ordered by, and the height its line keeps.
    // (Releases' menu sits in the line, closed: its button says the whole.)
    order: document.querySelector('[data-model-order] [data-control="sort"]')?.getAttribute('aria-label') ?? document.querySelector('[data-model-order]')?.textContent ?? null,
    orderHeight: document.querySelector('[data-model-order]')?.getBoundingClientRect().height ?? null,
    // The lines the words of the line take: two boxes that share no height are on two lines.
    lines: words.filter((b, i) => !words.slice(0, i).some((c) => c.top < b.bottom - 2 && b.top < c.bottom - 2)).length,
    rows: rows.map((r) => ({ key: r.getAttribute('data-shown-row') ?? '', multiple: has(r) })),
    pressed: rows.find((r) => r.getAttribute('aria-pressed') === 'true')?.getAttribute('data-shown-row') ?? null,
    focus: !at || at === document.body ? 'body' : at === field ? 'field' : at.closest('[data-control="show"]') ? `switch ${at.getAttribute('data-value')}` : at === more ? 'more' : at.getAttribute('data-shown-row') ? `row ${at.getAttribute('data-shown-row')}` : `${at.tagName.toLowerCase()} ${at.getAttribute('aria-label') ?? ''}`.trim(),
    chart: document.querySelector('[data-region="main"] [data-batch-bars] h3')?.textContent ?? null,
    // How far the page is scrolled: a press by the driver scrolls its target into view.
    scrolled: (document.scrollingElement?.scrollTop ?? 0) + (document.querySelector('[data-region="main"]')?.scrollTop ?? 0),
    boxes: {
      title: box(document.querySelector('[data-region="main"] h2')),
      note: box(document.querySelector('[data-method-note]')),
      bar: box(bar),
      metric: box(bar?.querySelector('[role="combobox"]')),
      field: box(field?.closest('.model-search-field')),
      switch: box(document.querySelector('[data-model-search] [data-control="show"]')),
      line: box(line),
    },
  }
}
/** @typedef {ReturnType<typeof look>} Look */

/**
 * The line for a list, in the check's own words. `all` and `featured` are the rows with no search.
 * @param {{ all: Look['rows'], featured: Look['rows'], show: string, q: string, unit: string }} o
 */
function expected({ all, featured, show, q, unit }) {
  const model = (/** @type {string} */ key) => (unit === 'row' ? key.replace(/\|\d+$/, '') : key)
  const text = q.trim().toLowerCase()
  const hit = (/** @type {Look['rows']} */ rows) => rows.filter((r) => model(r.key).toLowerCase().includes(text))
  const rows = hit(show === 'featured' ? featured : all)
  const more = show === 'featured' && (text || !rows.length) ? hit(all).length - rows.length : 0
  // One population (Codex on task 4, L1): the rows shown, of every row All shows, then how many of those shown have no multiple.
  const without = rows.filter((r) => !r.multiple).length
  const s = (/** @type {number} */ n) => (n === 1 ? '' : 's')
  const unranked = without === 1 ? 'unranked' : 'none ranked'
  let line
  if (!rows.length) line = text ? (more ? `No featured ${unit} matches` : `No ${unit} matches`) : `0 of ${all.length} ${unit}${s(all.length)}${all.some((r) => r.multiple) ? '' : ', none ranked'}`
  else if (without === rows.length && text) line = `${without} ${show === 'featured' ? 'featured' : `${unit}${s(without)}`}${without === 1 ? ' matches' : ' match'}, ${unranked}`
  else {
    const n = rows.length
    line = show === 'featured' && text ? `${n} of ${featured.length} featured` : show === 'featured' || text ? `${n} of ${all.length} ${unit}${s(all.length)}` : `${n} ${unit}${s(n)}`
    // Beside an unranked count the line leaves "match" out, to stay one line on a phone.
    if (without) line += without === n ? `, ${unranked}` : `, ${without} unranked`
    else if (text) line += n === 1 ? ' matches' : ' match'
  }
  return { rows: rows.map((r) => r.key), line: more ? `${line}, ${more} more in All` : line, more: more ? `${more} more in All` : null, order: unit === 'row' ? (rows.length ? 'Ranked by Total' : '') : rows.some((r) => r.multiple) ? "Ranked by RNGD's multiple" : '' }
}

/**
 * @param {{
 *   browser: import('playwright-core').Browser, base: string, name: 'summary' | 'releases', ready: () => boolean,
 *   held: RegExp, pick: string, hides: string, why: RegExp, none: string, views: [label: string, act: (page: Page) => Promise<void>][],
 *   verdict: (name: string, ok: boolean, saw: unknown) => void, errors: string[],
 * }} o
 *   held: the run files held back while the page loads; pick: a row's key, listed under All alone; hides: a selection
 *   whose ranked rows are none of them featured; why: what the page then says; none: a selection where no row, or hardly
 *   one, has a multiple; views: the page's
 *   other bodies, each reached by a control and the last one back to the first
 */
export async function searchChecks({ browser, base, name, ready, held, pick, hides, why, none, views, verdict, errors }) {
  const unit = name === 'releases' ? 'row' : 'model'
  const settle = async (/** @type {Page} */ page) => {
    await page.waitForFunction(ready, null, { timeout: 20000 })
    await page.waitForTimeout(200)
  }
  /** @param {string} query @param {number} [width] @param {number} [height] @param {(page: Page) => Promise<unknown>} [before] */
  const open = async (query, width = 1440, height = 1000, before) => {
    const page = await browser.newPage({ viewport: { width, height } })
    page.on('pageerror', (e) => errors.push(e.message))
    await before?.(page)
    await page.goto(`${base}#${name}${query}`)
    if (!before) await settle(page)
    return page
  }
  const read = (/** @type {Page} */ page) => page.evaluate(look)
  const type = async (/** @type {Page} */ page, /** @type {string} */ text) => {
    await page.locator(FIELD).fill(text)
    await settle(page)
  }
  const valueIn = (/** @type {string} */ hash, /** @type {string} */ key) => new URLSearchParams(hash.split('?').slice(1).join('?')).get(key)
  const press = async (/** @type {Page} */ page, /** @type {string} */ value) => {
    const b = await page.locator(`${SWITCH} [data-value="${value}"]`).boundingBox()
    if (b) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
    await settle(page)
  }
  const keys = (/** @type {Look} */ l) => l.rows.map((r) => r.key)
  const same = (/** @type {unknown} */ a, /** @type {unknown} */ b) => JSON.stringify(a) === JSON.stringify(b)

  const p0 = await open('')
  const featured = (await read(p0)).rows
  await p0.close()
  const p1 = await open('?show=all')
  const all = (await read(p1)).rows
  await p1.close()
  const want = (/** @type {string} */ show, /** @type {string} */ q) => expected({ all, featured, show, q, unit })

  // ---- words ------------------------------------------------------------------------------------------------------
  {
    /** @type {unknown[]} */
    const seen = []
    const kinds = new Set()
    for (const [show, q] of [
      ['featured', ''], ['featured', '-3'], ['featured', 'LLAMA'], ['featured', 'qwen'], ['featured', 'no such model'],
      ['all', ''], ['all', 'qwen'], ['all', 'no such model'], ['all', ' gemma '],
      ...(name === 'summary' ? [['all', 's4-rack'], ['all', 's5-zero'], ['featured', 's5-zero']] : []),
    ]) {
      const page = await open(`?show=${show}&q=${encodeURIComponent(q)}`)
      const l = await read(page)
      const w = want(show, q)
      for (const [kind, re] of /** @type {[string, RegExp][]} */ ([['featured', /^\d+ of \d+ (model|row)s$/], ['some', /featured match(es)?, \d+ more in All$/], ['none', /^No featured (model|row) matches, \d+ more in All$/], ['all', /^\d+ of \d+ (model|row)s match$/], ['nothing', /^No (model|row) matches$/], ['unranked', /unranked$/]])) if (re.test(l.line)) kinds.add(kind)
      seen.push({ show, q, line: l.line, rows: l.rows.length, ok: l.line === w.line && l.more === w.more && l.order === w.order && same(keys(l), w.rows) && l.show === show, want: w.line })
      await page.close()
    }
    verdict(`search the line and the rows in every state: Featured; some featured match; none does and All has some; All searched; nothing matches${name === 'summary' ? '; a model with no multiple counted as a row shown and said to be unranked; the order named only where a row shown has a multiple' : ''}`, seen.every((x) => /** @type {any} */ (x).ok) && kinds.size === (name === 'summary' ? 6 : 5), { kinds: [...kinds], seen })
  }

  // ---- the line, one line on a phone ------------------------------------------------------------------------------
  // Codex on task 3, #2 and #4: true where hardly a row has a multiple, and one line in every state, since a second line
  // moves what is under it.
  {
    /** @type {{ query: string, line: string, lines: number, order: string | null, ok: boolean }[]} */
    const seen = []
    const kinds = new Set()
    for (const base_ of ['', none, hides]) {
      const at_ = (/** @type {string} */ show, /** @type {string} */ q) => `${base_ || '?'}${base_ ? '&' : ''}show=${show}${q ? `&q=${encodeURIComponent(q)}` : ''}`
      /** @type {Look['rows'][]} */
      const lists = []
      for (const show of ['all', 'featured']) {
        // Read wide: on a phone the list beside a chart is one select.
        const page = await open(at_(show, ''))
        lists.push((await read(page)).rows)
        await page.close()
      }
      const page = await open(at_('featured', ''), 375, 800)
      for (const show of ['featured', 'all']) {
        await press(page, show)
        for (const q of ['', '-', 'e', 'qwen', 'no such model in a long text']) {
          await type(page, q)
          const l = await read(page)
          const w = expected({ all: lists[0] ?? [], featured: lists[1] ?? [], show, q, unit })
          if (/ranked/.test(l.line)) kinds.add(/none ranked/.test(l.line) ? 'none ranked' : 'some unranked')
          if (l.more) kinds.add('more in All')
          seen.push({ query: at_(show, q), line: l.line, lines: l.lines, order: l.order, ok: l.line === w.line && l.lines === 1 && l.line !== '' && l.order === w.order && l.orderHeight === 24 })
        }
      }
      await page.close()
    }
    verdict(`search at 375 the line under the search is one line and true in every state${name === 'summary' ? ', where nothing ranked has a multiple too' : ''} (Codex on task 3, #2 and #4)`, seen.length === 30 && seen.every((x) => x.ok) && kinds.has('more in All') && (name === 'releases' || kinds.size === 3), seen.some((x) => !x.ok) ? seen.filter((x) => !x.ok) : seen.map((x) => x.line))
  }

  // ---- typing -----------------------------------------------------------------------------------------------------
  {
    const page = await open('?show=all')
    const start = (await read(page)).entries
    await page.locator(FIELD).click()
    /** @type {unknown[]} */
    const seen = []
    const word = 'Qwen3zz'
    for (let i = 1; i <= word.length; i++) {
      await page.keyboard.type(word[i - 1] ?? '')
      await page.waitForTimeout(80)
      const l = await read(page)
      const w = want('all', word.slice(0, i))
      seen.push({ q: l.q, line: l.line, rows: l.rows.length, ok: l.focus === 'field' && l.q === word.slice(0, i) && valueIn(l.hash, 'q') === word.slice(0, i) && l.entries === start && l.line === w.line && same(keys(l), w.rows) })
    }
    await page.keyboard.press('Escape')
    await page.waitForTimeout(120)
    const escaped = await read(page)
    await type(page, 'qwen')
    await page.reload()
    await settle(page)
    const again = await read(page)
    await page.getByRole('button', { name: 'Clear search', exact: true }).click()
    await page.waitForTimeout(120)
    const cleared = await read(page)
    const empty = (/** @type {Look} */ l) => l.q === '' && valueIn(l.hash, 'q') === null && l.focus === 'field' && l.entries === start && l.rows.length === all.length
    verdict('search typed letter by letter: the rows follow, the address holds the text, no Back step is added, focus stays in the field, with nothing matching too; it survives a reload; Escape and the clear button empty it', seen.every((x) => /** @type {any} */ (x).ok) && /** @type {any} */ (seen[seen.length - 1]).rows === 0 && empty(escaped) && again.q === 'qwen' && again.line === want('all', 'qwen').line && empty(cleared), { seen, escaped: [escaped.hash, escaped.focus], again: [again.q, again.line], cleared: [cleared.hash, cleared.focus] })
    await page.close()
  }

  // ---- the switch ---------------------------------------------------------------------------------------------------
  {
    const page = await open('')
    const start = (await read(page)).entries
    /** @type {{ step: string, ok: boolean, saw: unknown }[]} */
    const steps = []
    const step = async (/** @type {string} */ label, /** @type {string} */ show, /** @type {string | null} */ focus) => {
      const l = await read(page)
      steps.push({ step: label, ok: l.show === show && valueIn(l.hash, 'show') === show && l.entries === start && l.rows.length === (show === 'all' ? all : featured).length && (focus === null || l.focus === focus), saw: [l.hash, l.show, l.focus, l.rows.length] })
    }
    await press(page, 'featured')
    await step('Featured, already shown, pressed', 'featured', null)
    await press(page, 'all')
    await step('All pressed', 'all', null)
    await press(page, 'all')
    await step('All pressed again', 'all', null)
    await press(page, 'featured')
    await step('Featured pressed', 'featured', null)
    await page.locator(FIELD).focus()
    await page.keyboard.press('Tab')
    const tabbed = (await read(page)).focus
    for (const [key, show] of [['ArrowRight', 'all'], ['ArrowLeft', 'featured'], ['ArrowDown', 'all'], ['ArrowUp', 'featured'], ['ArrowLeft', 'all']]) {
      await page.keyboard.press(key ?? '')
      await settle(page)
      await step(key ?? '', show ?? '', `switch ${show}`)
    }
    await page.keyboard.press('Space')
    await settle(page)
    await step('Space on All', 'all', 'switch all')
    await page.keyboard.press('Tab')
    const past = (await read(page)).focus
    verdict('search the switch by pointer and by the arrow keys: each choice is written with no Back step and its rows follow; the option shown, pressed again, is written and stays; one Tab stop after the field', steps.every((s) => s.ok) && tabbed === 'switch featured' && !past.startsWith('switch'), { steps, tabbed, past })
    await page.close()
  }

  // ---- "N more in All" ----------------------------------------------------------------------------------------------
  {
    /** @type {unknown[]} */
    const seen = []
    for (const [q, how] of [['-3', 'pointer'], ['llama', 'pointer'], ['-3', 'Enter'], ['llama', 'Enter']]) {
      const page = await open('')
      await page.locator(FIELD).click()
      await type(page, q ?? '')
      const before = await read(page)
      const button = page.locator('[data-model-count] button')
      if (how === 'pointer') await button.click({ timeout: 3000 }).catch(() => {})
      else {
        await button.focus({ timeout: 3000 }).catch(() => {})
        await page.keyboard.press('Enter')
      }
      await settle(page)
      const l = await read(page)
      const w = want('all', q ?? '')
      seen.push({ q, how, before: before.line, after: l.line, focus: l.focus, ok: before.more === want('featured', q ?? '').more && before.more !== null && l.show === 'all' && valueIn(l.hash, 'show') === 'all' && l.q === q && l.focus === 'field' && l.entries === before.entries && l.line === w.line && same(keys(l), w.rows) })
      await page.close()
    }
    verdict('search "N more in All", by pointer and by Enter: the switch goes to All, the text stays, focus goes to the field, every match is listed, no Back step', seen.every((x) => /** @type {any} */ (x).ok), seen)
  }

  {
    const page = await open(hides)
    const l = await read(page)
    const said = await page.locator('[data-region="main"]').innerText()
    await page.locator('[data-model-count] button').click({ timeout: 3000 }).catch(() => {})
    await settle(page)
    const after = await read(page)
    const n = after.rows.length
    verdict('search Featured holding none of the ranked: "0 of N" and "N more in All" in the line, the reason under it; the button lists them, no Back step, focus in the field', n > 0 && l.rows.length === 0 && l.line === `0 of ${n} ${unit}${n === 1 ? '' : 's'}, ${n} more in All` && why.test(said) && after.show === 'all' && after.entries === l.entries && after.focus === 'field' && after.line === `${n} ${unit}${n === 1 ? '' : 's'}`, { line: l.line, after: after.line, focus: after.focus, hash: after.hash })
    await page.close()
  }

  // ---- the pick, Enter and Down -------------------------------------------------------------------------------------
  {
    const page = await open(`?metric=tps&show=all&pick=${encodeURIComponent(pick)}`)
    const first = await read(page)
    await page.locator(FIELD).click()
    await type(page, 'gemma')
    const hidden = await read(page)
    await page.keyboard.press('Escape')
    await settle(page)
    const back = await read(page)
    await type(page, 'gemma')
    await page.keyboard.press('Enter')
    await settle(page)
    const entered = await read(page)
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)
    const down = await read(page)
    await page.close()
    const gemma = keys(hidden)[0] ?? ''
    // The first match is the one already shown: Enter still writes it. With no text it writes nothing.
    const fresh = await open('?metric=tps')
    await fresh.locator(FIELD).click()
    await fresh.keyboard.press('Enter')
    await settle(fresh)
    const none = await read(fresh)
    const shown = none.pressed ?? ''
    await type(fresh, shown.replace(/\|\d+$/, ''))
    await fresh.keyboard.press('Enter')
    await settle(fresh)
    const already = await read(fresh)
    await fresh.close()
    const ok =
      first.pressed === pick && hidden.rows.length > 0 && !keys(hidden).includes(pick) && hidden.pressed === gemma && hidden.chart !== first.chart && valueIn(hidden.hash, 'pick') === pick &&
      back.pressed === pick && back.chart === first.chart && valueIn(back.hash, 'pick') === pick && back.focus === 'field' &&
      entered.pressed === gemma && valueIn(entered.hash, 'pick') === gemma && entered.focus === 'field' && entered.entries === first.entries && down.focus === `row ${gemma}` &&
      valueIn(none.hash, 'pick') === null && valueIn(already.hash, 'pick') === shown && shown !== ''
    verdict('search on a per-batch metric: a pick the search hides gives the first match and stays in the address, and is back once cleared; Enter writes the first match, one already shown too, and nothing with no text; Down goes to the pressed tile', ok, { first: first.pressed, hidden: [hidden.pressed, hidden.hash], back: back.pressed, entered: [entered.pressed, entered.hash, entered.focus], down: down.focus, none: none.hash, already: already.hash })
  }
  {
    const page = await open('?show=all')
    await page.locator(FIELD).click()
    await type(page, 'qwen')
    const before = await read(page)
    await page.keyboard.press('Enter')
    await page.waitForTimeout(150)
    const enter = await read(page)
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)
    const down = await read(page)
    await page.locator(FIELD).click()
    await type(page, 'no such model')
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(100)
    const none = await read(page)
    verdict('search on the ranked list: Enter changes nothing; Down goes to the first row listed, and stays in the field with none', enter.hash === before.hash && enter.focus === 'field' && down.focus === `row ${keys(before)[0]}` && none.focus === 'field' && none.rows.length === 0, { enter: [enter.hash, enter.focus], down: down.focus, none: none.focus })
    await page.close()
  }

  // ---- still --------------------------------------------------------------------------------------------------------
  for (const [width, height] of /** @type {[number, number][]} */ ([[1440, 1000], [375, 800]])) {
    /** @type {{ state: string, moved: string[] }[]} */
    const states = []
    /** @type {Look | null} */
    let first = null
    const hold = (/** @type {string} */ state, /** @type {Look} */ l, /** @type {(keyof Look['boxes'])[]} */ parts, /** @type {('x' | 'y' | 'w' | 'h')[]} */ sides = ['x', 'y', 'w', 'h']) => {
      first ??= l
      const was = first.boxes
      const down = l.scrolled - first.scrolled
      states.push({
        state,
        moved: parts.flatMap((p) => {
          const a = was[p]
          const b = l.boxes[p]
          if (!a || !b) return [`${p}: not drawn`]
          const now = { ...b, y: b.y + down }
          return sides.filter((s) => Math.abs(a[s] - now[s]) > 0.01).map((s) => `${p} ${s} ${a[s]} → ${now[s]}`)
        }),
      })
    }
    const everything = /** @type {(keyof Look['boxes'])[]} */ (['title', 'note', 'bar', 'metric', 'field', 'switch', 'line'])
    // The runs arriving: read while every run file is held, then with them in.
    /** @type {import('playwright-core').Route[]} */
    const routes = []
    let holding = true
    const page = await open('', width, height, (p) => p.route(held, (r) => (holding ? void routes.push(r) : r.continue())))
    await page.waitForSelector(FIELD)
    await page.waitForTimeout(800)
    const loading = await read(page)
    hold('loading', loading, everything)
    // Not unrouted: that would release the held requests itself, and continuing them would throw.
    holding = false
    for (const r of routes) await r.continue()
    await settle(page)
    hold('Featured', await read(page), everything)
    for (const [q, show] of [['-3', 'featured'], ['llama', 'featured'], ['no such model', 'featured'], ['no such model', 'all'], ['qwen', 'all'], ['', 'all'], ['', 'featured']]) {
      const l0 = await read(page)
      if (l0.show !== show) await press(page, show ?? '')
      if (l0.q !== q) await type(page, q ?? '')
      const l = await read(page)
      hold(`${show}, "${q}": ${l.line}`, l, everything)
    }
    // The other bodies: the title and the bar change with them, so the row is held: at 1440 whole; at 375, where a title
    // or a bar can take another line, across.
    for (const [label, act] of views) {
      await act(page)
      await settle(page)
      hold(label, await read(page), ['field', 'switch', 'line'], width >= 960 ? ['x', 'y', 'w', 'h'] : ['x', 'w', 'h'])
    }
    hold('back to the first body', await read(page), everything)
    // The line is as wide as the panel's content: the row ends inside it.
    const end = (/** @type {{ x: number, w: number } | null} */ b) => (b ? b.x + b.w : NaN)
    if (!(end(loading.boxes.switch) <= end(loading.boxes.line) + 0.01)) states.push({ state: 'the row in the panel', moved: [`switch ends at ${end(loading.boxes.switch)}, the panel's content at ${end(loading.boxes.line)}`] })
    await page.close()
    verdict(`search at ${width}: the title, the note, the bar, the field, the switch and the line keep their boxes to 0 px while the runs arrive, in every state and once cleared, the row inside the panel's content; the row through every body`, loading.line === '' && routes.length > 0 && states.every((s) => !s.moved.length), states.filter((s) => s.moved.length).length ? states.filter((s) => s.moved.length) : states.map((s) => s.state))

    // The page scrolled: the row stays on the screen where it is when a search empties the list, and when it is cleared.
    const far = await open('?show=all', width, 640)
    await far.locator(FIELD).click()
    await far.evaluate(() => {
      const row = document.querySelector('[data-model-search]')
      const main = matchMedia('(width >= 60rem)').matches ? document.querySelector('[data-region="main"]') : null
      // In full view near the top, under the page's head: a field partly hidden is brought into view by typing in it.
      const top = (row?.getBoundingClientRect().top ?? 0) - ((main?.getBoundingClientRect().top ?? 60) + 30)
      ;(main ?? document.scrollingElement)?.scrollBy(0, top)
    })
    await far.waitForTimeout(200)
    const y = async () => (await read(far)).boxes.field?.y ?? NaN
    const at = [await y()]
    // Near the top of what scrolls: the window under the page's head, or the region under a band of settings.
    const top = await far.evaluate(() => (matchMedia('(width >= 60rem)').matches ? document.querySelector('[data-region="main"]')?.getBoundingClientRect().top : 60) ?? NaN)
    for (const q of ['qwen', 'no such model', 'qwen', '']) {
      // By keys, as a reader types: the driver's fill scrolls the field to where it likes.
      await far.keyboard.press('ControlOrMeta+A')
      if (q) await far.keyboard.type(q)
      else await far.keyboard.press('Delete')
      await settle(far)
      at.push(await y())
    }
    await press(far, 'featured')
    at.push(await y())
    await far.close()
    verdict(`search at ${width}, the page scrolled: the row stays where it is on the screen as a search shortens and empties the list, as it is cleared, and going to Featured`, at.every((v) => Math.abs(v - (at[0] ?? NaN)) <= 0.5) && (at[0] ?? 999) - top < 100, { at, top })
  }

  // ---- old links ----------------------------------------------------------------------------------------------------
  {
    /** @type {unknown[]} */
    const seen = []
    // The line's words from the rows alone: each query's own list under All, read once per metric, is what "of N" counts
    // (Codex on task 3, #7: the number was taken from the page's own line).
    const perBatchAll = await open('?metric=tps&show=all')
    const listed = (await read(perBatchAll)).rows
    await perBatchAll.close()
    for (const query of ['?show=10', '?show=20', '?show=50', '?show=010', '?show=1e1', '?show=featured', '?show=nope', '?metric=tps&show=10']) {
      const page = await open(query)
      const l = await read(page)
      const own = query.includes('metric=tps') ? listed : all
      const line = expected({ all: own, featured: own.filter((r) => featured.some((f) => f.key === r.key)), show: 'featured', q: '', unit }).line
      seen.push({ query, show: l.show, line: l.line, want: line, ok: l.hash === `#${name}${query}` && l.show === 'featured' && l.line === line && same([...keys(l)].sort(), featured.map((r) => r.key).sort()) })
      await page.close()
    }
    const page = await open('?show=all')
    const l = await read(page)
    await page.close()
    seen.push({ query: '?show=all', show: l.show, line: l.line, ok: l.show === 'all' && l.line === want('all', '').line })
    verdict('search an old link to Top 10, 20 or 50, however its number is written, opens on Featured with its rows and rewrites nothing; show=all on All', seen.every((x) => /** @type {any} */ (x).ok), seen)
  }

  // ---- no featured list ---------------------------------------------------------------------------------------------
  {
    const with_ = await open('')
    const a = await read(with_)
    await with_.close()
    /** @type {unknown[]} */
    const seen = []
    for (const [label, query, bare] of /** @type {[string, string, boolean][]} */ ([['no list served', '', true], ...(name === 'summary' ? [['Embedding', '?task=embedding', false], ['Rerank', '?task=rerank&show=featured', false]] : [])])) {
      const page = await open(query, 1440, 1000, async (p) => {
        if (bare) await p.route('**/featured.json*', (r) => r.fulfill({ json: {} }))
      })
      await settle(page)
      const l = await read(page)
      seen.push({ label, items: l.items, line: l.line, field: l.boxes.field, ok: l.items === 0 && /^\d+ (model|row)s?(, \d+ unranked)?$/.test(l.line) && l.boxes.field?.x === a.boxes.field?.x && l.boxes.field?.w === a.boxes.field?.w && (!bare || l.boxes.field?.y === a.boxes.field?.y) })
      await page.close()
    }
    verdict(`search with no featured list${name === 'summary' ? ', and on Embedding and Rerank' : ''}: no switch, every model listed and counted, the field in its place at its width`, a.items === 2 && seen.every((x) => /** @type {any} */ (x).ok), { with: a.boxes.field, seen })
  }
}
