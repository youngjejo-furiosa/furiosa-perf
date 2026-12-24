/// <reference lib="dom" />
// The new Releases page as drawn (slice 6 task 6): what `npm run parity -- --only releases` compares with the old page,
// and what scripts/releases-checks.mjs reads. Two sources, read together:
//   blob   the page's `data-facts` (D148): the state, the body, the view, the controls with their option lists, the
//          words, and (once tasks 7 to 9 draw them) the rows, the arrows and the per-batch body;
//   drawn  the page itself: the level-1 titles; each card's title; each control of the column with its label and the
//          value its trigger, chip or field shows; the Server power card (always open, feedback round 1 F11: its title,
//          whether its field is drawn, its name and figure, and the unit after it); the bar's selects (label, value shown, whether it can be chosen, and what describes it)
//          and the view switch at its end (its label, chips and the pressed one); the panel's title, the method note's
//          lines, the caption's lines, the body line, the empty line, the search row, a failure alert, a spinner, and
//          the result drawn by its marker (data-releases-result; Releases task 7), its kind and its table's rows.
// The kit's Select draws its list only once opened, so the option lists come from the blob; releases-checks.mjs opens
// every select and holds the drawn lists to the blob.

/** @typedef {{ label: string, key: string | null, shown: string, kind: 'select' | 'chips' | 'number', options?: string[], disabled?: boolean, described?: string | null }} DrawnControl */
/** @typedef {{ change: string | null, glyph: string, text: string, said: string } | null} DrawnMark */
/**
 * @typedef {{
 *   kind: string | null, rows: string[], text: string,
 *   table: { heads: { version: string | null, seen: string, said: string }[], counts: (string | null)[], rows: { key: string | null, said: string, count: string, cells: { version: string | null, value: string, step: DrawnMark, regression: boolean }[], total: { change?: string | null, glyph?: string, text?: string, said?: string, span: string } | null, releases: string | null }[] } | null,
 *   tiles: { id: string | null, title: string, line: string, figure: string | null, pressed: boolean }[],
 * }} DrawnResult
 */
/**
 * @typedef {{
 *   blob: Record<string, any>,
 *   h1: string[],
 *   cards: string[],
 *   controls: DrawnControl[],
 *   power: { title: string, open: boolean, fields: { label: string, value: string }[], units: string[] } | null,
 *   bar: DrawnControl[],
 *   view: { label: string, options: string[], pressed: string[] } | null,
 *   panel: { title: string, description: string | null, search: { q: string | null, show: string[] | null, count: string } | null, method: string[], caption: string[], body: string | null, empty: string | null, view: string | null, failed: string | null, spinner: boolean, result: DrawnResult | null } | null,
 *   more: string | null,
 *   failed: string | null,
 * }} DrawnReleases
 * `more` and `panel.description` are always null since layout plan task 3: only the retired parity scripts read them.
 */

/** Whether the new page is drawn for its address: the blob is there and no run file is on its way, or it failed. */
export const NEW_READY = () => {
  const el = document.querySelector('[data-releases][data-facts]')
  if (!el) return /Could not load the data/.test(document.querySelector('main')?.textContent ?? '')
  return JSON.parse(el.getAttribute('data-facts') ?? '{}').state !== 'loading'
}

/** Opens an address on the new site in a fresh document and waits for the page to be drawn. */
export async function openReleasesNew(/** @type {import('playwright-core').Page} */ page, /** @type {string} */ base, /** @type {string} */ hash) {
  await page.goto('about:blank')
  await page.goto(base + hash)
  await page.waitForFunction(NEW_READY, null, { timeout: 15000 })
}

/**
 * Opens an address on the new site and reads the page once two reads 150 ms apart agree (at most 2 s; as RNGD vs GPU's
 * reader, slice 7 task 5): a page whose reads never agree fails here.
 * @param {import('playwright-core').Page} page @param {string} base @param {string} hash
 * @returns {Promise<DrawnReleases>}
 */
export async function readReleasesNew(page, base, hash) {
  await openReleasesNew(page, base, hash)
  let drawn = await page.evaluate(drawnReleases)
  let settled = false
  for (let i = 0; i < 13 && !settled; i++) {
    await page.waitForTimeout(150)
    const again = await page.evaluate(drawnReleases)
    settled = JSON.stringify(again) === JSON.stringify(drawn)
    drawn = again
  }
  if (!settled) throw new Error(`${hash}: the page never settled (no two reads 150 ms apart agreed in 2 s)`)
  return drawn
}

/** In the page: what it draws. @returns {DrawnReleases} */
export function drawnReleases() {
  const main = document.querySelector('main')
  const host = document.querySelector('[data-releases][data-facts]')
  const blob = JSON.parse(host?.getAttribute('data-facts') ?? '{}')
  // Text as read: the narrow no-break space joining a number and its unit, and the no-break space after "≥", read as
  // a space (the checks hold the joins).
  const t = (/** @type {Element | null | undefined} */ e) => (e?.textContent ?? '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim()
  const h1 = [...(main?.querySelectorAll('h1') ?? [])].map((h) => h.textContent ?? '')
  const alertOf = (/** @type {Element | null | undefined} */ e) => (e?.querySelector('[role="alert"], [data-slot="alert"]') ? t(e.querySelector('[role="alert"], [data-slot="alert"]')) : null)
  const column = host?.querySelector('.side-page-column')
  const side = host?.querySelector('.side-page-main')
  const cards = [...(column?.querySelectorAll('.control-groups-card:not([data-group="power"])') ?? [])]
  /** @param {Element} field @returns {DrawnControl | null} */
  const control = (field) => {
    const trigger = field.querySelector('[data-slot="select-trigger"], button[aria-haspopup="listbox"]')
    if (trigger) {
      const ids = (trigger.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
      return {
        label: t(field.querySelector(':scope > label')),
        key: trigger.getAttribute('data-control'),
        shown: t(trigger),
        kind: 'select',
        disabled: trigger.hasAttribute('disabled'),
        described: ids.length ? ids.map((id) => t(document.getElementById(id))).join(' ') : null,
      }
    }
    const chips = field.querySelectorAll('[role="radio"]')
    if (chips.length) {
      const name = field.querySelector('label, [id$="-label"]')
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
  const card = side?.querySelector('.ui-card')
  const toolbar = card?.querySelector('[role="toolbar"]')
  const end = toolbar?.querySelector('.view-bar-end')
  // The bar's controls, in order: the selects; the view switch at its end is read on its own.
  const bar = [...(toolbar?.querySelectorAll('.ui-field') ?? [])].filter((f) => !f.closest('.view-bar-end')).flatMap((f) => {
    const c = control(f)
    return c ? [c] : []
  })
  const chips = [...(end?.querySelectorAll('[role="radio"]') ?? [])]
  const view = end
    ? { label: t(end.querySelector('label, [id$="-label"]')), options: chips.map((c) => t(c)), pressed: chips.filter((c) => c.getAttribute('aria-checked') === 'true').map((c) => t(c)) }
    : null
  const body = card?.querySelector('[data-view]')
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
        caption: [...card.querySelectorAll('[data-releases-caption] p')].map((p) => t(p)),
        body: card.querySelector('[data-releases-body]') ? t(card.querySelector('[data-releases-body]')) : null,
        empty: card.querySelector('[data-releases-empty]') ? t(card.querySelector('[data-releases-empty]')) : null,
        view: body?.getAttribute('data-view') ?? null,
        failed: alertOf(body),
        spinner: !!body?.querySelector('[data-slot="spinner"], .ui-spinner'),
        // The result drawn, whatever it is (Releases task 7): the kind its marker names, its table's rows as read (the
        // hidden words included), and its words. None while loading or failed.
        result: (() => {
          const r = body?.querySelector('[data-releases-result]')
          if (!r) return null
          // Releases task 10: the body read as drawn, for parity to hold to the old page. What is seen (the words less
          // the hidden ones and a tooltip's) and what is said (the hidden words) are read apart.
          const seen = (/** @type {Element | null | undefined} */ e) => {
            if (!e) return ''
            const c = /** @type {Element} */ (e.cloneNode(true))
            c.querySelectorAll('.hidden-text, [role="tooltip"]').forEach((x) => x.remove())
            return t(c)
          }
          const said = (/** @type {Element | null | undefined} */ e) => [...(e?.querySelectorAll('.hidden-text') ?? [])].map((x) => t(x)).join(' ')
          /** A step or Total: its class, its glyph, its multiple as seen without the glyph, and its words. @param {Element | null | undefined} m */
          const mark = (m) =>
            m
              ? {
                  change: m.getAttribute('data-change'),
                  glyph: t(m.querySelector('.change-mark-glyph')),
                  text: t(m.querySelector(':scope > [aria-hidden="true"]')).replace(/^[▲▼]\s*/, ''),
                  said: said(m),
                }
              : null
          const table = r.querySelector('table')
          const drawnTable = table
            ? {
                heads: [...table.querySelectorAll('thead th[data-release]')].map((h) => ({ version: h.getAttribute('data-release'), seen: [...h.querySelectorAll('.change-grid-line')].map((l) => t(l)).join(' '), said: said(h) })),
                counts: [...table.querySelectorAll('[data-counts]')].map((d) => d.getAttribute('data-counts')),
                rows: [...table.querySelectorAll('tbody tr[data-row]')].map((tr) => {
                  const total = tr.querySelector('td.change-grid-total')
                  return {
                    key: tr.getAttribute('data-row'),
                    said: said(tr.querySelector('th[scope="row"]')),
                    count: t(tr.querySelector('td.change-grid-count')),
                    cells: [...tr.querySelectorAll('td[data-release]')].map((d) => ({
                      version: d.getAttribute('data-release'),
                      value: d.querySelector('.change-grid-line') ? seen(d.querySelector('.change-grid-line')) : t(d),
                      step: mark(d.querySelector('.change-mark')),
                      regression: d.hasAttribute('data-regression'),
                    })),
                    total: total ? { ...mark(total.querySelector('.change-mark')), span: t(total.querySelector('.change-grid-sub')) } : null,
                    // The arrows: the row's releases said as text (Codex #18).
                    releases: tr.querySelector('.arrow-rows-track-cell') ? said(tr.querySelector('.arrow-rows-track-cell')) : null,
                  }
                }),
              }
            : null
          const tiles = [...r.querySelectorAll('.model-tiles-tile')].map((b) => ({
            id: b.getAttribute('data-shown-row'),
            title: t(b.querySelector('[data-slot="item-title"]')),
            line: t(b.querySelector('.model-tiles-line')),
            figure: b.querySelector('.model-tiles-figure') ? t(b.querySelector('.model-tiles-figure')) : null,
            pressed: b.getAttribute('aria-pressed') === 'true',
          }))
          return { kind: r.getAttribute('data-releases-result'), rows: [...r.querySelectorAll('tr')].map((tr) => t(tr)), text: t(r), table: drawnTable, tiles }
        })(),
      }
    : null
  return {
    blob,
    h1,
    cards: cards.map((c) => t(c.querySelector('h2'))),
    controls,
    power,
    bar,
    view,
    panel,
    more: null,
    // The page's failure line where no page is drawn (the index failed).
    failed: host ? null : alertOf(main),
  }
}
