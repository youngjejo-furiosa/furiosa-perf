/// <reference lib="dom" />
// The new Releases page as drawn (slice 6 task 6): what `npm run parity -- --only releases` compares with the old page,
// and what scripts/releases-checks.mjs reads. Two sources, read together:
//   blob   the page's `data-facts` (D148): the state, the body, the view, the controls with their option lists, the
//          words, and (once tasks 7 to 9 draw them) the rows, the arrows and the per-batch body;
//   drawn  the page itself (layout plan, task 5): the level-1 titles; the band's groups; each select with its label, its
//          spoken name, its key and the value it shows; the bar's Metric and SLO, the view switch and server power (what
//          its button shows and says, and the fields of its panel with their units); the places kept for settings not
//          drawn; the card's title, the search row, what the rows are ranked by, the method note's lines, the caption's
//          lines, the empty line, a failure alert, a spinner, and the result drawn by its marker (data-releases-result;
//          Releases task 7): its kind, its table's rows, and the list beside a chart.
// The kit's Select draws its list only once opened, so the option lists come from the blob; releases-checks.mjs opens
// every select and holds the drawn lists to the blob.

/**
 * @typedef {{ label: string, key: string | null, shown: string, kind: 'select' | 'chips' | 'number', name?: string, options?: string[], disabled?: boolean, described?: string | null }} DrawnControl
 * `chips`, `options`, `disabled` and `described` are never set since layout plan task 5: only the retired parity script reads
 * them, and a result's `tiles`.
 */
/** @typedef {{ change: string | null, glyph: string, text: string, said: string } | null} DrawnMark */
/**
 * @typedef {{
 *   kind: string | null, rows: string[], text: string,
 *   table: { span: string, flags: string, heads: { version: string | null, seen: string, said: string }[], counts: (string | null)[], rows: { key: string | null, said: string, count: string, cells: { version: string | null, value: string, step: DrawnMark, first: boolean }[], total: { change?: string | null, glyph?: string, text?: string, said?: string, span: string } | null, releases: string | null }[] } | null,
 *   tiles?: { id: string | null, title: string, line: string, figure: string | null, pressed: boolean }[],
 * }} DrawnResult
 */
/** A row of the list beside a per-batch metric's chart. @typedef {{ id: string | null, model: string, count: string, figure: string, said: string, pressed: boolean }} DrawnListRow */
/**
 * @typedef {{
 *   blob: Record<string, any>,
 *   h1: string[],
 *   cards: string[],
 *   controls: DrawnControl[],
 *   power: { title: string, open: boolean, face: string, said: string, fields: { label: string, value: string }[], units: string[] } | null,
 *   notDrawn: string[],
 *   bar: DrawnControl[],
 *   view: { label: string, options: string[], pressed: string[] } | null,
 *   panel: { title: string, description: string | null, search: { q: string | null, show: string[] | null, count: string, order: { said: string, menu: string | null } | null } | null, method: string[], caption: string[], empty: string | null, view: string | null, failed: string | null, spinner: boolean, result: DrawnResult | null, list: DrawnListRow[] } | null,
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
  // The band: its groups, and in each its selects.
  const groups = [...(host?.querySelectorAll('[data-setup-group]') ?? [])]
  /** A select with its label inside. @param {Element} trigger @returns {DrawnControl} */
  const select = (trigger) => {
    const value = /** @type {Element | undefined} */ (trigger.querySelector('.labelled-select-value')?.cloneNode(true))
    value?.querySelectorAll('.labelled-select-room').forEach((x) => x.remove())
    return { label: t(trigger.querySelector('.labelled-select-label')), key: trigger.getAttribute('data-control'), shown: t(value), kind: 'select', name: trigger.getAttribute('aria-label') ?? '' }
  }
  const selects = (/** @type {Element | null | undefined} */ e) => [...(e?.querySelectorAll('[role="combobox"].labelled-select') ?? [])]
  const controls = groups.flatMap((g) => selects(g).map(select))
  const card = host?.querySelector('[data-region="main"] .ui-card')
  const toolbar = card?.querySelector('[role="toolbar"]')
  const slo = /** @type {HTMLInputElement | null | undefined} */ (toolbar?.querySelector('input[data-control="slo"]'))
  /** @type {DrawnControl[]} */
  const bar = [...selects(toolbar).map(select), ...(slo ? [{ label: t(toolbar?.querySelector(`label[for="${slo.id}"]`)), key: 'slo', shown: slo.value, kind: /** @type {const} */ ('number') }] : [])]
  // Server power: a button on the bar that shows the figures; its panel holds the fields, open or not.
  const button = toolbar?.querySelector('[data-control="power"]')
  const powerRows = button ? [...(document.querySelector('.power-control-panel')?.querySelectorAll('.ui-field') ?? [])] : []
  const power = button
    ? {
        title: t(button.querySelector('.power-control-label')),
        open: button.getAttribute('data-state') === 'open',
        face: t(button.querySelector('.power-control-face')),
        said: (button.getAttribute('aria-label') ?? '').replace(/\u202f/g, ' '),
        fields: powerRows.map((f) => ({ label: t(f.querySelector('label')), value: /** @type {HTMLInputElement} */ (f.querySelector('input'))?.value ?? '' })),
        units: powerRows.map((f) => t(f.querySelector('.server-power-unit'))),
      }
    : null
  const notDrawn = [...(host?.querySelectorAll('[data-not-drawn]') ?? [])].flatMap((e) => (e.getAttribute('data-not-drawn') ?? '').split(' '))
  const views = toolbar?.querySelector('[data-control="view"]')
  const items = [...(views?.querySelectorAll('[data-value]') ?? [])]
  const view = views ? { label: views.getAttribute('aria-label') ?? '', options: items.map((c) => t(c)), pressed: items.filter((c) => c.getAttribute('data-state') === 'on').map((c) => t(c)) } : null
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
            // What the rows are ranked by: the line's words, its menu's items left out, and what the button says.
            order: (() => {
              const line = /** @type {Element | undefined} */ (row.querySelector('[data-model-order]')?.cloneNode(true))
              if (!line) return null
              const menu = line.querySelector('[data-control="sort"]')?.getAttribute('aria-label') ?? null
              line.querySelectorAll('[role="menu"]').forEach((x) => x.remove())
              return { said: t(line), menu }
            })(),
          }
        })(),
        method: [...card.querySelectorAll('.method-note-body > *')].map((e) => t(e)),
        caption: [...card.querySelectorAll('[data-releases-caption] p')].map((p) => t(p)),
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
          /** A release's cell (Table A, 24 Dec): the change leads and the value is under it; a row's first release has its
           *  value alone, and "—" is no result. @param {Element} d */
          const cellOf = (d) => {
            const value = d.querySelector('.change-grid-value') ?? d.querySelector('.change-grid-first')
            return { version: d.getAttribute('data-release'), value: value ? seen(value) : t(d), step: mark(d.querySelector('.change-mark')), first: !!d.querySelector('.change-grid-first') }
          }
          const headSpan = t(table?.querySelector('thead [data-column="total"] .change-grid-sub'))
          const drawnTable = table
            ? {
                span: headSpan,
                flags: t(r.querySelector('[data-flags]')),
                heads: [...table.querySelectorAll('thead th[data-release]')].map((h) => ({ version: h.getAttribute('data-release'), seen: [...h.querySelectorAll('.change-grid-line')].map((l) => t(l)).join(' '), said: said(h) })),
                counts: [...table.querySelectorAll('[data-counts]')].map((d) => d.getAttribute('data-counts')),
                rows: [...table.querySelectorAll('tbody tr[data-row]')].map((tr) => {
                  const total = tr.querySelector('td.change-grid-total')
                  return {
                    key: tr.getAttribute('data-row'),
                    said: said(tr.querySelector('th[scope="row"]')),
                    count: t(tr.querySelector('td.change-grid-count')),
                    cells: [...tr.querySelectorAll('td[data-release]')].map(cellOf),
                    // Its range: its own, or the head's where it writes none.
                    total: total ? { ...mark(total.querySelector('.change-mark')), span: t(total.querySelector('.change-grid-sub')) || headSpan } : null,
                    // The arrows: the row's releases said as text (Codex #18).
                    releases: tr.querySelector('.arrow-rows-track-cell') ? said(tr.querySelector('.arrow-rows-track-cell')) : null,
                  }
                }),
              }
            : null
          return { kind: r.getAttribute('data-releases-result'), rows: [...r.querySelectorAll('tr')].map((tr) => t(tr)), text: t(r), table: drawnTable }
        })(),
        // The list beside a per-batch metric's chart, read as seen: a figure or a count not drawn reads as none.
        list: [...(body?.querySelectorAll('[data-model-picker] [role="group"] [data-shown-row]') ?? [])].map((b) => {
          const shown = (/** @type {string} */ sel) => {
            const e = /** @type {HTMLElement | null} */ (b.querySelector(sel))
            return e && e.getBoundingClientRect().width > 0 && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? e.innerText.replace(/\s+/g, ' ').trim() : ''
          }
          return { id: b.getAttribute('data-shown-row'), model: t(b.querySelector('[data-slot="item-title"]')), count: shown('.model-picker-count'), figure: shown('.model-picker-figure'), said: b.getAttribute('aria-label') ?? '', pressed: b.getAttribute('aria-pressed') === 'true' }
        }),
      }
    : null
  return {
    blob,
    h1,
    cards: groups.map((g) => t(g.querySelector('.setup-band-title'))),
    controls,
    power,
    notDrawn,
    bar,
    view,
    panel,
    more: null,
    // The page's failure line where no page is drawn (the index failed).
    failed: host ? null : alertOf(main),
  }
}
