/// <reference lib="dom" />
// The new RNGD vs GPU page as drawn (slice 5 task 6): what `npm run parity -- --only summary` compares with the old page,
// and what scripts/summary-checks.mjs reads. Two sources, read together:
//   blob   the page's `data-facts` (D105): the state, the controls with their option lists, the words, the ranked total
//          and the rows, from the same values the page draws with;
//   drawn  the page itself: each card's title; each control's label and the value its trigger, chip or field shows;
//          the Server power card (always open, feedback round 1 F11): its title, whether every field is drawn, each
//          field's name and figure, and the unit after it; the panel's title, the search row (the text typed, the switch, the count), the method note's lines, the caption, the body line, and the empty line in the
//          main column; the ranked bars (task 7): the table's name, its heads and key, and per row the name, the notes,
//          the multiple as seen and as said with its colour role, both values as seen and as said, both bars' lengths
//          as laid out (in % of their track), and whether the bars are hidden from assistive technology; the per-batch
//          body (task 8): the tiles, the picked heading, the chart as drawn and as the keyboard
//          reads it batch by batch, the per-batch line.
// The kit's Select draws its list only once opened, so the option lists come from the blob; summary-checks.mjs opens
// every select on several links and holds the drawn lists to the blob.
import { openSummary } from './summary-old.mjs'

/** @typedef {{ label: string, key: string | null, shown: string, kind: 'select' | 'chips' | 'number', options?: string[] }} DrawnControl */
/**
 * @typedef {{
 *   blob: Record<string, any>,
 *   cards: string[],
 *   controls: DrawnControl[],
 *   power: { title: string, open: boolean, fields: { label: string, value: string }[], units: string[] } | null,
 *   bar: DrawnControl[],
 *   panel: { title: string, description: string | null, search: { q: string | null, show: string[] | null, count: string } | null, method: string[], caption: string | null, body: string | null, empty: string | null } | null,
 *   mainEmpty: string | null,
 *   ranked: DrawnRanked | null,
 *   more: string | null,
 *   perBatch: DrawnPerBatch | null,
 * }} DrawnSummary
 * `more` and `panel.description` are always null since layout plan task 3: only the retired parity scripts read them.
 */
/**
 * The per-batch body as drawn (task 8): the tiles (name, line, pressed, a button), the picked heading and its line, the
 * chart's legend, axis titles and label lines, each batch as the keyboard reads it (the band's label lines, the bars and
 * the values written in the band, and the sentence the chart announces), the per-batch line and the empty line.
 * @typedef {{
 *   group: string | null,
 *   tiles: { model: string, line: string, pressed: string | null, button: boolean }[],
 *   heading: string | null, comparison: string | null,
 *   legend: string[], axis: string[], labels: { x: string, text: string }[], barsDrawn: number,
 *   readings: DrawnReading[],
 *   line: string | null, empty: string | null,
 * }} DrawnPerBatch
 * @typedef {{ label: string[], bars: number, values: string[], said: string }} DrawnReading
 */
/**
 * @typedef {{
 *   label: string | null, scrollLabel: string | null, heads: string[], key: string[], rowHeaders: number, barsHidden: boolean,
 *   rows: { model: string, notes: string[], multiple: string, multipleSaid: string, tone: 'text' | 'muted' | string, values: string[], said: string[], bars: { rngd: number, gpu: number } }[],
 * }} DrawnRanked
 */

/** Whether the new page is drawn for its address: the blob is there and no run file is on its way. */
export const NEW_READY = () => {
  const el = document.querySelector('[data-summary][data-facts]')
  if (!el) return /Could not load the data/.test(document.querySelector('main')?.textContent ?? '')
  return JSON.parse(el.getAttribute('data-facts') ?? '{}').state !== 'loading'
}

/**
 * Opens an address on the new site in a fresh document (featured.json answered by the link's file where it names one)
 * and reads the page.
 * @param {import('playwright-core').Page} page @param {string} base @param {string} hash @param {string | null} [featured]
 * @returns {Promise<DrawnSummary>}
 */
export async function readSummaryNew(page, base, hash, featured = null) {
  await openSummary(page, base, hash, featured, NEW_READY)
  // Slice 7 task 5: the per-batch chart can be read before it has settled, its category labels then wrapped otherwise
  // ("b1 (1.02×" over "faster)" against "b1 (1.02× faster)"; 2 to 4 reads in 40 of #summary?metric=ttft&show=all after
  // tpot, with or without the Data page in the build). The page is read once two reads 150 ms apart agree (at most 2 s).
  // A page whose reads never agree fails here rather than being read at whichever moment the loop ran out (slice 7 task
  // 9, Codex code review #9).
  let drawn = await page.evaluate(drawnSummary)
  let settled = false
  for (let i = 0; i < 13 && !settled; i++) {
    await page.waitForTimeout(150)
    const again = await page.evaluate(drawnSummary)
    settled = JSON.stringify(again) === JSON.stringify(drawn)
    drawn = again
  }
  if (!settled) throw new Error(`${hash}: the page never settled (no two reads 150 ms apart agreed in 2 s)`)
  if (drawn.perBatch) drawn.perBatch.readings = await readBatches(page)
  return drawn
}

/**
 * The per-batch chart read with the keyboard (Codex #7, #23), batch by batch from the first: focus the chart, read the
 * band its reading washes (the label lines, the bars and the values written inside it) and the sentence it announces,
 * then ArrowRight, until the reading stops moving. What the chart holds, not what it was given.
 * @param {import('playwright-core').Page} page @returns {Promise<DrawnReading[]>}
 */
export async function readBatches(page) {
  const svg = page.locator('[data-batch-bars] svg[role="img"]')
  if (!(await svg.count())) return []
  await svg.focus()
  /** @type {DrawnReading[]} */
  const out = []
  for (let i = 0; i < 64; i++) {
    await page.waitForTimeout(20)
    const r = await page.evaluate(readingNow)
    if (!r || (out.length && r.said === out[out.length - 1]?.said)) break
    out.push(r)
    await page.keyboard.press('ArrowRight')
  }
  await svg.evaluate((e) => /** @type {SVGElement} */ (e).blur())
  return out
}

/** In the page: the band the chart's reading washes, and what it announces. @returns {DrawnReading | null} */
export function readingNow() {
  const box = document.querySelector('[data-batch-bars] [data-slot="bar-chart"]')
  const wash = box?.querySelector('svg rect[class~="ui-bar-chart-wash"]')
  const said = box?.querySelector('[aria-live]')?.textContent ?? ''
  if (!box || !wash || !said) return null
  const left = Number(wash.getAttribute('x'))
  const right = left + Number(wash.getAttribute('width'))
  const inside = (/** @type {Element} */ e) => {
    const x = Number(e.getAttribute('x'))
    return x >= left - 0.5 && x <= right + 0.5
  }
  const t = (/** @type {Element} */ e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()
  return {
    label: [...box.querySelectorAll('svg text[class~="ui-bar-chart-label"]')].filter(inside).map(t),
    bars: [...box.querySelectorAll('svg rect[class~="ui-bar-chart-bar"]')].filter((b) => inside(b) && Number(b.getAttribute('height')) > 0).length,
    values: [...box.querySelectorAll('svg text[class~="ui-bar-chart-value"]')].filter(inside).map(t),
    said: said.replace(/\s+/g, ' ').trim(),
  }
}

/** In the page: what it draws. @returns {DrawnSummary} */
export function drawnSummary() {
  const host = document.querySelector('[data-summary][data-facts]')
  const blob = JSON.parse(host?.getAttribute('data-facts') ?? '{}')
  // Text as read: the narrow no-break space joining a number and its unit read as a space (the checks hold the joins).
  const t = (/** @type {Element | null | undefined} */ e) => (e?.textContent ?? '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim()
  const column = host?.querySelector('.side-page-column')
  const main = host?.querySelector('.side-page-main')
  // The cards of what is compared; the Server power card is read below.
  const cards = [...(column?.querySelectorAll('.control-groups-card:not([data-group="power"])') ?? [])]
  /** @param {Element} field @returns {DrawnControl | null} */
  const control = (field) => {
    const label = field.querySelector(':scope > label, :scope [role="radiogroup"]')
    const trigger = field.querySelector('[data-slot="select-trigger"], button[aria-haspopup="listbox"]')
    if (trigger) return { label: t(field.querySelector(':scope > label')), key: trigger.getAttribute('data-control'), shown: t(trigger), kind: 'select' }
    const chips = field.querySelectorAll('[role="radio"]')
    if (chips.length) {
      const name = field.querySelector('label, [id$="-label"]') ?? label
      return { label: t(name), key: null, shown: t([...chips].find((c) => c.getAttribute('aria-checked') === 'true')), kind: 'chips', options: [...chips].map((c) => t(c)) }
    }
    const input = field.querySelector('input')
    if (input) return { label: t(field.querySelector(':scope > label')), key: null, shown: input.value, kind: 'number' }
    return null
  }
  // The column's controls in order: the fields of each card, outside the Server power card.
  const controls = cards.flatMap((card) =>
    [...card.querySelectorAll('.ui-field, .chip-row')].filter((f) => !f.closest('[data-group="power"]') && !f.parentElement?.closest('.ui-field, .chip-row')).flatMap((f) => {
      const c = control(f)
      return c ? [c] : []
    }),
  )
  // Server power (feedback round 1, F11): a plain card, always open, its own (data-group="power"). Its title; whether
  // every field is drawn (open: none hidden in a closed fold); each field's name and figure; and the unit drawn after
  // each figure.
  const powerCard = column?.querySelector('.control-groups-card[data-group="power"]')
  const powerRows = [...(powerCard?.querySelectorAll('.ui-field') ?? [])]
  const power = powerCard
    ? {
        title: t(powerCard.querySelector('h2')),
        open: powerRows.length > 0 && powerRows.every((f) => f.checkVisibility() && !f.closest('[inert]')),
        fields: powerRows.map((f) => ({ label: t(f.querySelector('label')), value: /** @type {HTMLInputElement} */ (f.querySelector('input'))?.value ?? '' })),
        units: powerRows.map((f) => t(f.querySelector('.server-power-unit'))),
      }
    : null
  const card = main?.querySelector('.ui-card')
  const barFields = [...(card?.querySelectorAll('[role="toolbar"] .ui-field') ?? [])]
  const bar = barFields.flatMap((f) => {
    const c = control(f)
    return c ? [c] : []
  })
  const panel = card
    ? {
        title: t(card.querySelector('h2')),
        description: null,
        // The model search, the switch beside it (null where none is drawn) and the line under them, blank while the runs
        // load (layout plan, task 3).
        search: (() => {
          const row = card.querySelector('[data-model-search]')
          if (!row) return null
          const items = [...row.querySelectorAll('[data-control="show"] [data-value]')]
          return {
            q: /** @type {HTMLInputElement | null} */ (row.querySelector('[data-control="q"]'))?.value ?? null,
            show: items.length ? items.map((i) => `${t(i)}${i.getAttribute('data-state') === 'on' ? ' (on)' : ''}`) : null,
            count: t(row.querySelector('[data-model-count]')),
          }
        })(),
        method: [...card.querySelectorAll('.method-note-body > *')].map((e) => t(e)),
        caption: card.querySelector('[data-summary-caption]') ? t(card.querySelector('[data-summary-caption]')) : null,
        body: card.querySelector('[data-ranked]') ? t(card.querySelector('[data-ranked]')) : null,
        empty: card.querySelector('[data-summary-empty]') ? t(card.querySelector('[data-summary-empty]')) : null,
      }
    : null
  const mainEmpty = !card && main ? t(main) || null : null
  // The colour roles a multiple can take, as the panel computes them.
  /** @param {string} token */
  const colourOf = (token) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${token})`
    ;(card ?? document.body).appendChild(probe)
    const c = getComputedStyle(probe).color
    probe.remove()
    return c
  }
  const tones = { text: colourOf('--ui-color-foreground'), muted: colourOf('--ui-color-foreground-muted') }
  const table = card?.querySelector('table.ranked-bars')
  const box = table?.parentElement
  /** The bar's laid-out length in % of its track. @param {Element | null | undefined} bar */
  const length = (bar) => {
    const track = bar?.parentElement
    const w = track ? track.getBoundingClientRect().width : 0
    return bar && w ? (bar.getBoundingClientRect().width / w) * 100 : NaN
  }
  /** Text as seen: the words for assistive technology left out. @param {Element | null | undefined} e */
  const seen = (e) => {
    if (!e) return ''
    const c = /** @type {Element} */ (e.cloneNode(true))
    c.querySelectorAll('.ranked-bars-said').forEach((x) => x.remove())
    return t(c)
  }
  const ranked = table
    ? {
        label: table.getAttribute('aria-label'),
        scrollLabel: box?.getAttribute('role') === 'region' ? box.getAttribute('aria-label') : null,
        heads: [...table.querySelectorAll('thead th[scope="col"]')].map((h) => t(h)),
        key: [...table.querySelectorAll('thead .ranked-bars-key-item')].map((k) => t(k)),
        rowHeaders: table.querySelectorAll('tbody th[scope="row"]').length,
        barsHidden: [...table.querySelectorAll('tbody .ranked-bars-track')].every((x) => x.getAttribute('aria-hidden') === 'true'),
        rows: [...table.querySelectorAll('tbody tr')].map((row) => {
          const head = row.querySelector('th[scope="row"]')
          const notes = [...(head?.querySelectorAll('.ranked-bars-note') ?? [])]
          const name = head ? /** @type {Element} */ (head.cloneNode(true)) : null
          // The name without its notes: from feedback round 1 task 11c (F28) the notes and the comma between two sit in
          // one wrapper, taken out whole, so no separator is left in the name (Codex #2 on the addendum).
          name?.querySelectorAll('.ranked-bars-notes, .ranked-bars-note').forEach((x) => x.remove())
          const mult = row.querySelector('.ranked-bars-multiple')
          const colour = mult ? getComputedStyle(mult).color : ''
          return {
            model: t(name),
            notes: notes.map((n) => t(n)),
            multiple: seen(row.querySelector('.ranked-bars-multiple-cell')),
            multipleSaid: t(row.querySelector('.ranked-bars-multiple-cell .ranked-bars-said')),
            tone: colour === tones.text ? 'text' : colour === tones.muted ? 'muted' : colour,
            values: [...row.querySelectorAll('.ranked-bars-value')].map((v) => t(v)),
            said: [...row.querySelectorAll('.ranked-bars-values .ranked-bars-said')].map((v) => t(v)),
            bars: { rngd: length(row.querySelector('.ranked-bars-bar-rngd')), gpu: length(row.querySelector('.ranked-bars-bar-gpu')) },
          }
        }),
      }
    : null
  // The per-batch body (task 8): read from the page, the keyboard readings added by readBatches.
  const group = card?.querySelector('[role="group"][aria-label]')
  const section = card?.querySelector('[data-batch-bars]')
  const chart = section?.querySelector('[data-slot="bar-chart"] svg[role="img"]')
  const perBatch =
    group || section
      ? {
          group: group?.getAttribute('aria-label') ?? null,
          // Each tile's line as the old page wrote it: from feedback round 1 task 11c (F29) the multiple is the tile's
          // last line (.model-tiles-figure), joined to the line again with a comma. The figure is read only as seen: its
          // box drawn and its text as rendered (innerText), so a figure hidden or not drawn reads as none and the line
          // differs from the old page's (Codex #10 on the addendum).
          tiles: [...(group?.querySelectorAll('[data-shown-row]') ?? [])].map((b) => {
            const line = t(b.querySelector('[data-slot="item-description"]'))
            const fig = /** @type {HTMLElement | null} */ (b.querySelector('.model-tiles-figure'))
            const box = fig?.getBoundingClientRect()
            const seen = fig && box && box.width > 0 && box.height > 0 && fig.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? fig.innerText.replace(/ /g, ' ').replace(/\s+/g, ' ').trim() : ''
            return {
              model: t(b.querySelector('[data-slot="item-title"]')),
              line: seen ? `${line}, ${seen}` : line,
              pressed: b.getAttribute('aria-pressed'),
              button: b.tagName === 'BUTTON',
            }
          }),
          heading: section ? t(section.querySelector('h3')) : null,
          comparison: section ? t(section.querySelector('h3')?.parentElement?.querySelector('p')) : null,
          legend: [...(chart?.querySelectorAll('[class~="ui-bar-chart-legend"]') ?? [])].map((g) => t(g)),
          axis: [...(chart?.querySelectorAll('text[class~="ui-bar-chart-axis-title"]') ?? [])].map((x) => t(x)),
          labels: [...(chart?.querySelectorAll('text[class~="ui-bar-chart-label"]') ?? [])].map((x) => ({ x: x.getAttribute('x') ?? '', text: t(x) })),
          barsDrawn: [...(chart?.querySelectorAll('rect[class~="ui-bar-chart-bar"]') ?? [])].length,
          /** @type {DrawnReading[]} */
          readings: [],
          line: section?.querySelector('[data-batch-line]') ? t(section.querySelector('[data-batch-line]')) : null,
          empty: section?.querySelector('[data-batch-empty]') ? t(section.querySelector('[data-batch-empty]')) : null,
        }
      : null
  return { blob, cards: cards.map((c) => t(c.querySelector('h2'))), controls, power, bar, panel, mainEmpty, ranked, more: null, perBatch }
}
