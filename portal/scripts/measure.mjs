/// <reference lib="dom" />
// `npm run measure -- --job <name> --page '<hash>' [--width 1440[,375]] [--regions column,bar,…]`: the measurement sheet
// and the 2× crops of a design review (orchestration brief `design-review.md`, "What the builder prepares"), from the
// built site (`npm run measure` builds and assembles it first), into .local/review/<job>/:
//   - measurements.md: per width and region, the type styles with counts, the gaps between siblings and inside rows,
//     every padding and margin, the x of each left edge with near misses, every border and rule with its element, and
//     each value checked against the kit's scale, read from the kit's token CSS at run time (scripts/measure-lib.mjs);
//   - <region>-<width>.png (or <region>-<n>-<width>.png when a region is cut in parts): cut from a capture at device
//     scale 2, not scaled up;
//   - page-<width>.png (the first screen) and page-<width>-full.png (the whole page), at scale 1.
//
// Regions (Explorer's; a region not on the page is noted, not an error; the Data page's four are last):
//   column   the control column, top to bottom (in parts when it scrolls)
//   bar      the chart card's bar, down to the end of its box (B2: no rule under it; before B2, the rule)
//   head     the chart card's head: title and basis lines
//   batches  the Batches card's head, down to its table's header row
//   power    the Server power group of RNGD vs GPU and Releases (always open since feedback round 1, F11; measured
//            last). Explorer has none: its server power is on the chart bar (layout plan, task 1)
//   formula  the formula panel under the chart (only when named in --regions; it is there only with Y on a formula)
//   Named in --regions only (Explorer layout B2, task 1; the first two from the B2 prototype):
//   chartcard the whole chart card, bar to caption
//   batchcard the whole Batches card
//   caption  what sits under the chart in its card: the colour and text-only notes, and the caption
//            ([data-chart-caption]) once layout B2 builds it; on RNGD vs GPU, the caption under the result
//            ([data-summary-caption], slice 5 task 6), whose panel's bar ("View controls") the bar, head and chartcard
//            regions find as they find the chart bar
//   grid     Embedding and Rerank's second card, whole ([data-pool-grid]; slice 8 task 7); column, bar, head, chartcard and
//            caption are found on those tasks as on Text. The sheet also says how far it starts under the card above it
//   Data (slice 7 task 8; named in --regions, with --ready 'main [data-total]'):
//   filters  the filter card ([data-data-filters])
//   totals   the four total cards ([data-data-totals])
//   tiles    both download panels ([data-data-tiles]), the first's top to the last's bottom
//   runs     the Runs panel: its head and first six rows, or the whole panel, caption included, with eight rows or fewer
//   Releases (slice 6, Releases task 10; named in --regions, with --ready '[data-releases-result]'): column, bar, head
//   and caption as above (the caption is [data-releases-caption]), and
//   table    the table body ([data-releases-result="table"]): the kit table and the step under it
//   arrows   the arrows body ([data-releases-result="arrows"])
//   tiles    on Releases, the per-batch body's tiles (its "Models" group); on Data, the download panels
//   chart    the per-batch body's chart, under the tiles
//
// Options:
//   --height <px>          window height (default 1000 at 1280 px and wider, 900 below)
//   --ready <selector>     what to wait for (default: a drawn chart)
//   --base <url>           measure a site already served there, rather than serving .local/site-new on 5184
//   --plant-gap <selector> a planted fault: sets `gap: 13px` on the elements chosen, to show the off-scale check works
//   --strict               exit 1 when a value set by the portal's own classes is off the scale
//   --classic              classic scroll bars, as Windows draws them (harness.mjs launch); the sheet says which
//   --overlay              overlay scroll bars, as a Mac with a trackpad draws them: mobile emulation, so even a box
//                          that keeps room for one (scrollbar-gutter: stable: the kit's ScrollArea, the control column)
//                          keeps none, which headless Chrome's hidden scroll bars do not give (B2 task 4). Refuses to
//                          run if the column still keeps room. The sheet says, per width, how much the column kept
//
// Servers and browser are closed on every exit (harness.mjs).
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fullShot, launch, launchClassic, PORTAL, run, serve, SITE_NEW, wholeHeight } from './harness.mjs'
import { customProps, gapsBetween, kitScale, kitTokenCss, MEASURE_REGIONS, measureArgs, offScale, regionSection, sheetHead } from './measure-lib.mjs'

/** @typedef {import('playwright-core').Page} Page */
/** @typedef {import('./measure-lib.mjs').Region} Region */

const PORT = 5184
const ALL = MEASURE_REGIONS
const LABELS = /** @type {Record<string, string>} */ ({
  column: 'Control column',
  bar: 'Chart bar',
  head: 'Chart card head',
  caption: 'Under the chart',
  batches: 'Batches head',
  power: 'Server power',
  formula: 'Formula panel',
  batchcard: 'Batches card, whole',
  chartcard: 'Chart card, whole',
  grid: 'Embedding and Rerank: the grid card, whole',
  filters: 'Data: the filter card',
  totals: 'Data: the four totals',
  tiles: 'Data: the download panels',
  runs: 'Data: the Runs panel',
  table: 'Releases: the table',
  arrows: 'Releases: the arrows',
  chart: 'Releases: the per-batch chart',
})
const READY = '[data-facts] [data-slot="pareto-chart"]:not([aria-busy]) svg, [data-pool-chart="ready"] [data-slot="pareto-chart"]:not([aria-busy]) svg'
// Room around a crop, so its edges show what is next to it.
const MARGIN = 12
const PLANT_PX = 13
// The tallest whole-page capture taken in one piece (Chrome's limit is 16,384 px).
const FULL_PART = 12000

/** @param {string[]} argv */
function readArgs(argv) {
  const a = measureArgs(argv)
  return { ...a, ready: a.ready ?? READY }
}

// In the page: finds a region. Installed once per page as globalThis.__measure.
function install() {
  /** @param {Element | null | undefined} el */
  const box = (el) => el?.getBoundingClientRect()
  const cards = () => [...document.querySelectorAll('[data-slot="card"]')]
  // Explorer's chart bar, or RNGD vs GPU's result panel's bar (slice 5 task 6): the same part, the same regions.
  const bar = () => document.querySelector('[role="toolbar"][aria-label="Chart controls"], [role="toolbar"][aria-label="View controls"]')
  /**
   * @param {string} name
   * @returns {{ root: Element, top: number, bottom: number, scroller?: Element, content?: Element } | null}
   */
  function find(name) {
    if (name === 'column' || name === 'power') {
      const area = document.querySelector('.side-page-column .control-groups')
      if (!area) return null
      const scroller = area.querySelector('[data-slot="scroll-area-viewport"]') ?? undefined
      const content = area.querySelector('.control-groups-body') ?? undefined
      if (name === 'column') {
        const r = /** @type {DOMRect} */ (box(area))
        return { root: area, top: r.top, bottom: r.bottom, scroller, content }
      }
      // The Server power group: a plain card, always open (feedback round 1, F11).
      const item = area.querySelector('.control-groups-card[data-group="power"]')
      if (!item) return null
      const r = /** @type {DOMRect} */ (box(item))
      return { root: item, top: r.top, bottom: r.bottom, scroller }
    }
    // The Data page (slice 7 task 8), by its markers.
    if (name === 'filters' || name === 'totals') {
      const el = document.querySelector(name === 'filters' ? 'main [data-data-filters]' : 'main [data-data-totals]')
      if (!el) return null
      const r = /** @type {DOMRect} */ (box(el))
      return { root: el, top: r.top, bottom: r.bottom }
    }
    // Releases (Releases task 10): the bodies by their marker; the per-batch body's tiles and chart.
    if (name === 'table' || name === 'arrows') {
      const el = document.querySelector(`main [data-releases-result="${name}"]`)
      if (!el) return null
      const r = /** @type {DOMRect} */ (box(el))
      return { root: el, top: r.top, bottom: r.bottom }
    }
    if (name === 'chart' || (name === 'tiles' && document.querySelector('main [data-releases-result="per-batch"]'))) {
      const body = document.querySelector('main [data-releases-result="per-batch"]')
      const el = name === 'tiles' ? body?.querySelector('[role="group"][aria-label="Models"]') : body?.children[1]
      if (!el) return null
      const r = /** @type {DOMRect} */ (box(el))
      return { root: el, top: r.top, bottom: r.bottom }
    }
    if (name === 'tiles') {
      const panels = [...document.querySelectorAll('main [data-data-tiles]')].map((g) => g.closest('[data-slot="card"]')).filter((c) => !!c)
      const first = panels[0]
      const last = panels.at(-1)
      if (!first || !last) return null
      // The two panels' nearest common box: the page's stack.
      let root = /** @type {Element} */ (first.parentElement)
      while (!root.contains(last) && root.parentElement) root = root.parentElement
      return { root, top: /** @type {DOMRect} */ (box(first)).top, bottom: /** @type {DOMRect} */ (box(last)).bottom }
    }
    if (name === 'runs') {
      const card = document.querySelector('main table[data-data-runs]')?.closest('[data-slot="card"]')
      if (!card) return null
      // Its head and first six rows; the whole panel, caption and all, when it holds no more than eight.
      const rows = card.querySelectorAll('tbody tr')
      const end = rows.length > 8 ? rows[5] : card
      return { root: card, top: /** @type {DOMRect} */ (box(card)).top, bottom: /** @type {DOMRect} */ (box(end)).bottom }
    }
    const tb = bar()
    const chart = tb ? cards().find((c) => c.contains(tb)) : undefined
    if (name === 'bar') {
      if (!chart || !tb) return null
      // The bar with the card's edge above, down to the end of Panel's box for it (B2: no rule under it; its 8 px
      // under the bar, then the card's 16 px gap, to the head). Before B2, the rule drawn under the bar.
      const end = tb.closest('.panel-bar') ?? (tb.nextElementSibling?.getAttribute('data-slot') === 'separator' ? tb.nextElementSibling : tb)
      return { root: chart, top: /** @type {DOMRect} */ (box(chart)).top, bottom: /** @type {DOMRect} */ (box(end)).bottom }
    }
    if (name === 'head') {
      const card = chart ?? cards().find((c) => c.querySelector('[data-facts]'))
      const head = card?.querySelector(':scope > [data-slot="card-header"]')
      if (!card || !head) return null
      const r = /** @type {DOMRect} */ (box(head))
      return { root: card, top: r.top, bottom: r.bottom }
    }
    if (name === 'chartcard') {
      const card = chart ?? cards().find((c) => c.querySelector('[data-facts]'))
      if (!card) return null
      const r = /** @type {DOMRect} */ (box(card))
      return { root: card, top: r.top, bottom: r.bottom }
    }
    if (name === 'caption') {
      // From the first note or caption under the chart to the last, in the chart's card.
      const card = chart ?? cards().find((c) => c.querySelector('[data-facts]'))
      const under = card ? [...card.querySelectorAll('[data-chart-note], [data-chart-caption], [data-summary-caption], [data-releases-caption]')].filter((el) => !el.closest('[data-export-stage]')) : []
      const first = under[0]
      const last = under.at(-1)
      if (!card || !first || !last) return null
      return { root: card, top: /** @type {DOMRect} */ (box(first)).top, bottom: /** @type {DOMRect} */ (box(last)).bottom }
    }
    if (name === 'formula') {
      // The panel under the chart while Y is a formula: the card whose title names the custom metric.
      const card = cards().find((c) => [...c.querySelectorAll('h2')].some((h) => /custom metric/i.test(h.textContent ?? '')))
      if (!card) return null
      const r = /** @type {DOMRect} */ (box(card))
      return { root: card, top: r.top, bottom: r.bottom }
    }
    if (name === 'grid') {
      const card = document.querySelector('main [data-pool-grid]')?.closest('[data-slot="card"]')
      if (!card) return null
      const r = /** @type {DOMRect} */ (box(card))
      return { root: card, top: r.top, bottom: r.bottom }
    }
    if (name === 'batches' || name === 'batchcard') {
      const card = cards().find((c) => [...c.querySelectorAll('h2')].some((h) => h.textContent?.trim() === 'Batches'))
      if (!card) return null
      if (name === 'batchcard') return { root: card, top: /** @type {DOMRect} */ (box(card)).top, bottom: /** @type {DOMRect} */ (box(card)).bottom }
      const end = card.querySelector('thead') ?? card.querySelector(':scope > [data-slot="card-header"]')
      return { root: card, top: /** @type {DOMRect} */ (box(card)).top, bottom: /** @type {DOMRect} */ (box(end)).bottom }
    }
    return null
  }
  /** @type {any} */ (globalThis).__measure = { find }
}

/**
 * In the page: everything the sheet lists for one region. Boxes are in page coordinates.
 * @param {{ name: string, colors: string[] }} arg
 */
function collect({ name, colors }) {
  const found = /** @type {any} */ (globalThis).__measure.find(name)
  if (!found) return null
  const { root, scroller, content } = /** @type {{ root: Element, scroller?: Element, content?: Element }} */ (found)
  // The region's window, in the page's coordinates, so it does not move as the page or the column scrolls.
  const sy = scrollY
  const sx = scrollX
  const rootBox = root.getBoundingClientRect()
  // A region measured inside a scrolling column: its window is the whole content, not the part in view.
  const top = found.top + sy
  const bottom = (content && name === 'column' ? content.getBoundingClientRect().bottom : found.bottom) + sy
  const left = rootBox.left + sx

  // Colour roles: what each kit colour token computes to here.
  /** @type {Map<string, string[]>} */
  const roleOf = new Map()
  const probe = document.createElement('div')
  document.body.append(probe)
  for (const c of colors) {
    probe.style.color = `var(${c})`
    const v = getComputedStyle(probe).color
    const list = roleOf.get(v) ?? []
    list.push(c.slice('--ui-color-'.length))
    roleOf.set(v, list)
  }
  probe.remove()
  // Several tokens share a value; the role names come first, state and palette names last.
  const quiet = /hover|pressed|active|scrollbar|thumb|ink-|field|focus|accent|decorative|scrim|primary/
  /** @param {string} c */
  const colourName = (c) => {
    const roles = roleOf.get(c)
    if (!roles) return c
    return [...roles]
      .sort((a, b) => (quiet.test(a) ? 1 : 0) - (quiet.test(b) ? 1 : 0))
      .slice(0, 2)
      .join(' = ')
  }
  /** @param {string} c */
  const transparent = (c) => c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c) || / \/ 0\)$/.test(c)

  // Who sets a value: the stylesheet rules that match the element and set the property. Every kit selector is wrapped
  // in :where() (the kit's RULES, 6), so a rule whose selector is not is the portal's own. A rule inside a media
  // query counts only while the query holds.
  /** @type {{ part: string, kit: boolean, style: CSSStyleDeclaration }[]} */
  const rules = []
  /** @param {string} sel */
  const split = (sel) => {
    const out = []
    let depth = 0
    let cur = ''
    for (const ch of sel) {
      if (ch === '(' || ch === '[') depth++
      else if (ch === ')' || ch === ']') depth--
      if (ch === ',' && depth === 0) {
        out.push(cur.trim())
        cur = ''
      } else cur += ch
    }
    if (cur.trim()) out.push(cur.trim())
    return out
  }
  /** @param {CSSRuleList} list */
  const walk = (list) => {
    for (const r of list) {
      if (r instanceof CSSStyleRule) for (const part of split(r.selectorText)) rules.push({ part, kit: part.startsWith(':where('), style: r.style })
      else if (r instanceof CSSMediaRule) {
        if (matchMedia(r.media.mediaText).matches) walk(r.cssRules)
      } else if ('cssRules' in r && r.cssRules) walk(/** @type {CSSRuleList} */ (r.cssRules))
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules)
    } catch {
      // A sheet from another origin cannot be read; the portal has none.
    }
  }
  /** @type {Map<Element, Map<string, typeof rules>>} */
  const matchedCache = new Map()
  /**
   * @param {Element} el
   * @param {string | null} pseudo
   * @returns {typeof rules}
   */
  const matched = (el, pseudo) => {
    const byPseudo = matchedCache.get(el) ?? new Map()
    matchedCache.set(el, byPseudo)
    const key = pseudo ?? ''
    const hit = byPseudo.get(key)
    if (hit) return hit
    const list = rules.filter(({ part }) => {
      const has = /::?(before|after)\b/.test(part)
      if (pseudo ? !part.includes(pseudo) && !part.includes(pseudo.slice(1)) : has) return false
      if (!pseudo && part.includes('::')) return false
      try {
        return el.matches(part.replace(/::?(before|after)\b/g, '') || '*')
      } catch {
        return false
      }
    })
    byPseudo.set(key, list)
    return list
  }
  /**
   * @param {Element} el
   * @param {string | null} pseudo
   * @param {string[]} props
   * @returns {'portal' | 'kit' | 'inline' | 'default'}
   */
  const setBy = (el, pseudo, props) => {
    if (!pseudo && el instanceof HTMLElement && props.some((p) => el.style.getPropertyValue(p))) return 'inline'
    const list = matched(el, pseudo).filter((r) => props.some((p) => r.style.getPropertyValue(p)))
    if (list.some((r) => !r.kit)) return 'portal'
    return list.length ? 'kit' : 'default'
  }
  const sides4 = (/** @type {string} */ p) => [p, `${p}-top`, `${p}-right`, `${p}-bottom`, `${p}-left`, `${p}-block`, `${p}-inline`, `${p}-block-start`, `${p}-block-end`, `${p}-inline-start`, `${p}-inline-end`]
  const GAP = ['gap', 'row-gap', 'column-gap', 'grid-gap']
  const PAD = sides4('padding')
  const MAR = sides4('margin')
  const BORDER = [...sides4('border'), ...['width', 'color', 'style'].flatMap((k) => ['top', 'right', 'bottom', 'left', 'block-start', 'block-end', 'inline-start', 'inline-end'].map((s) => `border-${s}-${k}`)), 'border-width', 'border-color', 'border-style']
  const BG = ['background', 'background-color']
  const TYPE = ['font', 'font-size', 'line-height', 'font-weight', 'font-family']
  /** Type is inherited: the nearest element, itself or an ancestor, whose rules set it. @param {Element} el */
  const typeSetBy = (el) => {
    for (let e = /** @type {Element | null} */ (el); e && e !== document.documentElement; e = e.parentElement) {
      const who = setBy(e, null, TYPE)
      if (who !== 'default') return who
    }
    return 'default'
  }
  /** @param {Element} el */
  const ownText = (el) =>
    [...el.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  /** @param {Element} el */
  const desc = (el) => {
    const cls = [...el.classList]
    let d = el.tagName.toLowerCase() + (cls.length ? `.${cls.join('.')}` : '')
    if (!cls.length) {
      const slot = el.getAttribute('data-slot')
      const role = el.getAttribute('role')
      if (slot) d += `[${slot}]`
      else if (role) d += `[role=${role}]`
    }
    const label = el.getAttribute('aria-label')
    if (label) d += `[${label}]`
    const t = ownText(el) || (el.children.length <= 2 ? (el.textContent ?? '').replace(/\s+/g, ' ').trim() : '')
    if (t) d += ` "${t.slice(0, 28)}${t.length > 28 ? '…' : ''}"`
    return d
  }
  /** @param {Element} el */
  const visible = (el) => {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return false
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0 || (r.width <= 1 && r.height <= 1)) return false
    return el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  }
  /** @param {DOMRect} r */
  const page = (r) => ({ left: r.left + sx, top: r.top + sy, right: r.right + sx, bottom: r.bottom + sy })
  /** @param {Element} el */
  const inside = (el) => {
    const r = page(el.getBoundingClientRect())
    return r.top >= top - 0.5 && r.bottom <= bottom + 0.5
  }
  /** @param {Element} el */
  const touches = (el) => {
    const r = page(el.getBoundingClientRect())
    return r.bottom > top + 0.5 && r.top < bottom - 0.5
  }
  const px = (/** @type {string} */ v) => (v === 'normal' || v === '' ? null : parseFloat(v))

  const all = [root, ...root.querySelectorAll('*')].filter((el) => visible(el) && touches(el))
  const within = all.filter((el) => el === root || inside(el))

  // Text: each element's own words, with its type style, and where its first glyph starts.
  const texts = []
  const edges = []
  for (const el of within) {
    const cs = getComputedStyle(el)
    const tag = el.tagName.toLowerCase()
    let text = ownText(el)
    let x = null
    /** @type {{ top: number, bottom: number } | null} */
    let span = null
    const own = page(el.getBoundingClientRect())
    if (text) {
      const node = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? '').trim())
      if (node) {
        const range = document.createRange()
        range.selectNodeContents(node)
        const rect = [...range.getClientRects()].find((r) => r.width > 0)
        if (rect) {
          x = rect.left + sx
          span = { top: rect.top + sy, bottom: rect.bottom + sy }
        }
      }
    } else if ((tag === 'input' || tag === 'textarea') && el instanceof HTMLInputElement && el.type !== 'radio' && el.type !== 'checkbox') {
      text = el.value || el.placeholder
      if (text) {
        x = own.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)
        span = { top: own.top, bottom: own.bottom }
      }
    }
    if (text) {
      texts.push({
        text,
        size: parseFloat(cs.fontSize),
        lineHeight: px(cs.lineHeight),
        weight: Number(cs.fontWeight),
        family: (cs.fontFamily.split(',')[0] ?? '').trim().replace(/^['"]|['"]$/g, ''),
        color: colourName(cs.color),
        transform: cs.textTransform,
        tracking: cs.letterSpacing,
        owner: typeSetBy(el),
      })
      if (x !== null) edges.push({ x: x - left, label: `"${text.slice(0, 24)}"`, ...(span ?? { top: own.top, bottom: own.bottom }) })
    }
    // A control's box counts as an edge only where it is drawn: a left border or a fill. A borderless button's hit
    // area (a fold's title row) is not a line a reader sees.
    const interactive = /^(button|input|select|textarea|a)$/.test(tag) || /^(combobox|radiogroup|spinbutton|toolbar|group)$/.test(el.getAttribute('role') ?? '')
    const drawn = (parseFloat(cs.borderLeftWidth) > 0 && !transparent(cs.borderLeftColor)) || !transparent(cs.backgroundColor)
    if (interactive && drawn && !(el instanceof HTMLInputElement && (el.type === 'radio' || el.type === 'checkbox') && el.closest('label') === null)) {
      edges.push({ x: own.left - left, label: `${tag}${el.getAttribute('role') ? `[${el.getAttribute('role')}]` : ''} box`, top: own.top, bottom: own.bottom })
    }
  }

  // Gaps: each container's children drawn (display: contents flattened), in order.
  /** @param {Element} el @returns {Element[]} */
  const kids = (el) =>
    [...el.children].flatMap((c) => {
      const cs = getComputedStyle(c)
      if (cs.display === 'contents') return kids(c)
      if (cs.position === 'absolute' || cs.position === 'fixed') return []
      return visible(c) && touches(c) ? [c] : []
    })
  const containers = []
  for (const el of all) {
    const cs = getComputedStyle(el)
    // Words and links inside a sentence are not laid out by spacing.
    if (el.tagName.toLowerCase() === 'svg' || cs.display === 'inline') continue
    const children = kids(el)
    if (children.length < 2) continue
    const flexOrGrid = /flex|grid/.test(cs.display)
    containers.push({
      desc: desc(el),
      owner: setBy(el, null, GAP),
      display: cs.display + (cs.display.includes('flex') ? ` ${cs.flexDirection}${cs.flexWrap === 'wrap' ? ' wrap' : ''}` : ''),
      // A row that spreads its children (justify-content: space-between and the like): the space between is left over.
      spread: cs.display.includes('flex') && cs.flexDirection.startsWith('row') && /space-(between|around|evenly)/.test(cs.justifyContent),
      cssGap: flexOrGrid ? { row: cs.rowGap === 'normal' ? 0 : parseFloat(cs.rowGap), column: cs.columnGap === 'normal' ? 0 : parseFloat(cs.columnGap) } : null,
      // A child pushed along by an auto margin: the space before it is what is left over, not a gap.
      boxes: children.map((c) => {
        const map = 'computedStyleMap' in c ? c.computedStyleMap() : null
        const auto = ['margin-left', 'margin-top'].some((m) => map?.get(m)?.toString() === 'auto')
        return { ...page(c.getBoundingClientRect()), auto }
      }),
    })
  }

  // Padding and margins (an auto margin is space left over, not a value: it is left out).
  const boxes = []
  for (const el of within) {
    const cs = getComputedStyle(el)
    const sides = ['top', 'right', 'bottom', 'left']
    const padding = sides.map((s) => parseFloat(cs.getPropertyValue(`padding-${s}`)) || 0)
    const map = 'computedStyleMap' in el ? el.computedStyleMap() : null
    const margin = sides.map((s) => {
      const spec = map?.get(`margin-${s}`)
      if (spec && spec.toString() === 'auto') return 0
      return parseFloat(cs.getPropertyValue(`margin-${s}`)) || 0
    })
    if (padding.some((v) => v) || margin.some((v) => v)) boxes.push({ desc: desc(el), owner: setBy(el, null, PAD), marginOwner: setBy(el, null, MAR), padding, margin })
  }

  // Borders and rules, pseudo-elements included.
  const lines = []
  for (const el of within) {
    const r = el.getBoundingClientRect()
    for (const pseudo of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pseudo)
      if (pseudo && (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none')) continue
      const name = desc(el) + (pseudo ?? '')
      const w = pseudo ? parseFloat(cs.width) || 0 : r.width
      const h = pseudo ? parseFloat(cs.height) || 0 : r.height
      const sides = ['top', 'right', 'bottom', 'left'].filter(
        (s) => parseFloat(cs.getPropertyValue(`border-${s}-width`)) > 0 && !/none|hidden/.test(cs.getPropertyValue(`border-${s}-style`)) && !transparent(cs.getPropertyValue(`border-${s}-color`)),
      )
      if (sides.length) {
        const first = /** @type {string} */ (sides[0])
        lines.push({
          desc: name,
          owner: setBy(el, pseudo, BORDER),
          kind: sides.length === 4 ? 'box' : 'rule',
          sides: sides.length === 4 ? 'all' : sides.join(' '),
          width: parseFloat(cs.getPropertyValue(`border-${first}-width`)),
          color: colourName(cs.getPropertyValue(`border-${first}-color`)),
          length: first === 'top' || first === 'bottom' ? w : h,
        })
      }
      const separator = !pseudo && (el.getAttribute('data-slot') === 'separator' || el.getAttribute('role') === 'separator' || el.tagName.toLowerCase() === 'hr')
      const thin = Math.min(w, h) > 0 && Math.min(w, h) <= 2 && Math.max(w, h) >= 24
      if ((separator || thin) && !transparent(cs.backgroundColor)) {
        lines.push({ desc: name, owner: setBy(el, pseudo, BG), kind: separator ? 'separator' : 'rule (filled)', sides: w >= h ? 'across' : 'down', width: Math.min(w, h), color: colourName(cs.backgroundColor), length: Math.max(w, h) })
      }
      if (cs.boxShadow && cs.boxShadow !== 'none') lines.push({ desc: name, owner: setBy(el, pseudo, ['box-shadow']), kind: 'shadow', sides: cs.boxShadow.slice(0, 60), width: 0, color: '', length: 0 })
    }
  }

  const notes = []
  // The space between the two cards of the main column, which is in neither card's own part of the sheet.
  if (name === 'grid') {
    const above = [...document.querySelectorAll('main [data-slot="card"]')].filter((c) => !c.contains(root) && c.getBoundingClientRect().bottom <= rootBox.top).at(-1)
    if (above) notes.push(`The card starts ${Math.round((rootBox.top - above.getBoundingClientRect().bottom) * 100) / 100} px under the card above it.`)
  }
  if (scroller && scroller.scrollHeight > scroller.clientHeight + 1) notes.push(`The region scrolls: content ${Math.round(scroller.scrollHeight)} px in a ${Math.round(scroller.clientHeight)} px area (${Math.round(scroller.scrollHeight - scroller.clientHeight)} px hidden).`)
  return {
    box: { x: left, y: top, width: rootBox.width, height: bottom - top },
    texts,
    edges,
    containers,
    boxes,
    lines,
    notes,
  }
}

/**
 * In the page: where the next part of a region's crop is, after scrolling it into view from `seen` (px of the
 * region already captured). Scrolls the window first, then the column's own scroll area.
 * @param {{ name: string, seen: number, margin: number }} arg
 */
async function placePart({ name, seen, margin }) {
  const found = /** @type {any} */ (globalThis).__measure.find(name)
  if (!found) return null
  const nav = () => {
    const n = document.querySelector('[data-slot="navbar"], header')
    const r = n?.getBoundingClientRect()
    return r && r.bottom > 0 && getComputedStyle(/** @type {Element} */ (n)).position.match(/fixed|sticky/) ? r.bottom : 0
  }
  /** The target: the region's window; for the column, its content (which moves inside the scroll area). */
  const target = () => {
    const f = /** @type {any} */ (globalThis).__measure.find(name)
    const rootBox = f.root.getBoundingClientRect()
    if (name === 'column' && f.content) {
      const c = f.content.getBoundingClientRect()
      return { left: rootBox.left, right: rootBox.right, top: c.top, bottom: c.bottom }
    }
    return { left: rootBox.left, right: rootBox.right, top: f.top, bottom: f.bottom }
  }
  const settle = () => new Promise((done) => setTimeout(done, 350))
  // What scrolls the region into view: the column's own scroll area, or (feedback round 1, the app layout: the page
  // never scrolls at 60rem and wider) the main area's region around it.
  const scroller = found.scroller ?? (matchMedia('(width >= 60rem)').matches ? found.root.closest('[data-region]') : null) ?? undefined
  let t = target()
  const want = t.top + seen - margin
  window.scrollBy(0, want - nav() - 4)
  await settle()
  t = target()
  const rest = t.top + seen - margin - nav() - 4
  if (scroller && Math.abs(rest) > 1) {
    scroller.scrollTop += rest
    await settle()
    t = target()
  }
  let top = Math.max(nav(), 0)
  let bottom = innerHeight
  if (scroller) {
    const s = scroller.getBoundingClientRect()
    top = Math.max(top, s.top - 2)
    bottom = Math.min(bottom, s.bottom + 2)
  }
  const clipTop = Math.max(top, t.top - margin)
  const clipBottom = Math.min(bottom, t.bottom + margin)
  const clipLeft = Math.max(0, t.left - margin)
  const clipRight = Math.min(document.documentElement.clientWidth, t.right + margin)
  return {
    clip: { x: clipLeft, y: clipTop, width: clipRight - clipLeft, height: clipBottom - clipTop },
    seenAfter: clipBottom - t.top,
    total: t.bottom - t.top,
  }
}

/**
 * The crops of one region at scale 2, in parts when it is taller than what is in view: each part is shot as soon as
 * it is placed, and a region that fits in one is renamed to its plain name.
 * @param {Page} page
 * @param {string} name
 * @param {number} width
 * @param {string} out
 */
async function crop(page, name, width, out) {
  const files = []
  let seen = 0
  for (let i = 0; i < 8; i++) {
    const p = await page.evaluate(placePart, { name, seen, margin: MARGIN })
    if (!p || p.clip.height < 8) break
    const file = `${name}-${i + 1}-${width}.png`
    await page.screenshot({ path: join(out, file), clip: p.clip })
    files.push(file)
    if (p.seenAfter >= p.total - 1) break
    // The next part starts a little above where this one ended, so nothing falls between two.
    const next = p.seenAfter - 24
    if (next <= seen) break
    seen = next
  }
  if (files.length === 1) {
    const plain = `${name}-${width}.png`
    renameSync(join(out, /** @type {string} */ (files[0])), join(out, plain))
    return [plain]
  }
  return files
}

/**
 * Opens the page at a width and scale and waits for it to settle.
 * @param {import('playwright-core').Browser} browser
 * @param {string} url
 * @param {number} width
 * @param {number} height
 * @param {number} scale
 * @param {ReturnType<typeof readArgs>} args
 */
async function open(browser, url, width, height, scale, args) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: args.overlay })
  const page = await context.newPage()
  await page.goto(url)
  await page.waitForSelector(args.ready, { timeout: 20000 })
  await page.evaluate(() => document.fonts.ready)
  if (args.plant) {
    await page.addStyleTag({ content: `${args.plant} { gap: ${PLANT_PX}px !important; row-gap: ${PLANT_PX}px !important; column-gap: ${PLANT_PX}px !important; }` })
  }
  await page.mouse.move(width - 2, height - 2)
  await page.waitForTimeout(800)
  return { context, page }
}

await run(async () => {
  const args = readArgs(process.argv.slice(2))
  const out = join(PORTAL, '.local', 'review', args.job)
  mkdirSync(out, { recursive: true })
  // This script's own files from an earlier run, so no stale part is left over; anything else there stays.
  for (const f of readdirSync(out)) if (f === 'measurements.md' || new RegExp(`^(${ALL.join('|')}|page)(-\\d+)?-\\d+(-full(-\\d+)?)?\\.png$`).test(f)) rmSync(join(out, f))

  const css = kitTokenCss()
  const scale = kitScale(css)
  const colors = [...customProps(css).keys()].filter((k) => k.startsWith('--ui-color-') && !k.startsWith('--ui-color-chart-'))
  const base = args.base ?? (await serve(SITE_NEW, PORT))
  const url = new URL(args.pageHash, base).href
  // --classic draws scroll bars as Windows does (harness.mjs launch).
  const browser = args.classic ? await launchClassic() : await launch()

  const sections = []
  let offenders = 0
  /** @type {Record<number, number | null>} */
  const gutters = {}
  for (const width of args.widths) {
    const height = args.height ?? (width >= 1280 ? 1000 : 900)
    sections.push(`## ${width} px (window ${width} × ${height})`, '')
    const { context, page } = await open(browser, url, width, height, 2, args)
    await page.evaluate(install)
    // The room the control column's scroll area keeps for its scroll bar (none on a page without one).
    gutters[width] = await page.evaluate(() => {
      const v = /** @type {HTMLElement | null} */ (document.querySelector('.side-page-column [data-slot="scroll-area-viewport"]'))
      return v ? v.offsetWidth - v.clientWidth : null
    })
    if (args.overlay && gutters[width]) throw new Error(`--overlay: the control column still keeps ${gutters[width]} px for a scroll bar at ${width} px`)
    // Server power last (it used to open, which moved the column; it is always open since F11).
    const order = [...args.regions].sort((a, b) => (a === 'power' ? 1 : 0) - (b === 'power' ? 1 : 0))
    for (const name of order) {
      const data = await page.evaluate(collect, { name, colors })
      if (!data) {
        sections.push(`### ${LABELS[name]} (\`${name}\`)`, '', 'Not on the page in this state.', '')
        console.log(`${width} ${name}: not on the page`)
        continue
      }
      const crops = await crop(page, name, width, out)
      /** @type {Region} */
      const region = {
        name,
        label: /** @type {string} */ (LABELS[name]),
        box: data.box,
        crops,
        texts: data.texts,
        edges: data.edges,
        boxes: data.boxes,
        lines: data.lines,
        notes: data.notes,
        containers: data.containers.map((c) => ({ desc: c.desc, owner: c.owner, display: c.display, cssGap: c.cssGap, gaps: gapsBetween(c.boxes, { spread: c.spread, gap: c.cssGap?.column ?? 0 }) })),
      }
      sections.push(regionSection(region, scale))
      const counts = offScale(region, scale)
      offenders += counts.portal.length
      console.log(
        `${width} ${name}: off scale: css gaps ${counts.cssGaps.join('/')}, box gaps ${counts.boxGaps.join('/')}, padding ${counts.padding.join('/')}, types ${counts.types[0]} off ${counts.types[1]} near of ${counts.types[2]}; portal-set off scale: ${counts.portal.length ? counts.portal.join('; ') : 'none'}; crops ${crops.join(', ')}`,
      )
    }
    await context.close()

    // The whole page, at scale 1: the first screen and the full length.
    const whole = await open(browser, url, width, height, 1, args)
    await whole.page.screenshot({ path: join(out, `page-${width}.png`) })
    // Chrome repeats the top of a page in a full-page capture taller than its limit (16,384 px; slice 7 task 8 saw it on
    // the Data page at 375): a page taller than FULL_PART is taken in parts, page-<width>-full-<n>.png.
    // The page's whole height (F25): at 60rem and wider the bar plus the longer region, else the document's; a page
    // with regions is pictured on a window that tall (fullShot), and parts are cut only where the document scrolls.
    const tall = await wholeHeight(whole.page)
    const regions = await whole.page.evaluate(() => !!document.querySelector('[data-region="main"]') && matchMedia('(width >= 60rem)').matches)
    if (tall <= FULL_PART || regions) await fullShot(whole.page, { path: join(out, `page-${width}-full.png`) })
    else for (let i = 0, top = 0; top < tall; i++, top += FULL_PART) await whole.page.screenshot({ path: join(out, `page-${width}-full-${i + 1}.png`), fullPage: true, clip: { x: 0, y: top, width, height: Math.min(FULL_PART, tall - top) } })
    await whole.context.close()
  }

  const planted = args.plant ? `\`gap: ${PLANT_PX}px\` set on \`${args.plant}\` (--plant-gap)` : undefined
  const when = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
  writeFileSync(join(out, 'measurements.md'), sheetHead({ job: args.job, page: args.pageHash, widths: args.widths, when, planted, classic: args.classic, overlay: args.overlay, gutters }, scale) + '\n' + sections.join('\n'))
  console.log(`wrote .local/review/${args.job}/measurements.md`)
  if (args.strict && offenders) {
    console.error(`--strict: ${offenders} value(s) set by the portal's own classes are off the kit's scale`)
    return 1
  }
  return 0
})
