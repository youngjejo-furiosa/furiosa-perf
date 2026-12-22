// The pure rules of `npm run measure` (scripts/measure.mjs): the kit's scale read from its own CSS at run time, the
// checks of a measured value against it, and the measurement sheet's Markdown. Nothing here opens a browser.
//
// The scale is never copied here: every stop, role, size and weight comes from the kit's token files as installed
// (node_modules/@furiosa-ai/ui-kit/dist/foundation/styles/tokens/*.css), so a kit update changes the check.
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const KIT_TOKENS = join(PORTAL, 'node_modules', '@furiosa-ai', 'ui-kit', 'dist', 'foundation', 'styles', 'tokens')
// A rem is the browser's default 16 px: the portal sets no root font size.
const REM = 16
// Measured boxes land on fractions of a pixel (a 1.6 line height, a 1px border); half a pixel either way is the stop.
export const TOLERANCE = 0.5

/** @typedef {{ name: string, px: number }} Stop */
/** @typedef {{ names: string[], size: number, lineHeight: number, weight: number, family: string }} Role */
/** @typedef {{ space: Stop[], roles: Role[], sizes: Stop[], lineHeights: { name: string, ratio: number }[], weights: Stop[] }} Scale */
/** @typedef {{ size: number, lineHeight: number | null, weight: number, family: string }} TypeStyle */
/** @typedef {TypeStyle & { text: string, color: string, transform: string, tracking: string, owner?: string }} TextItem */
/** @typedef {{ left: number, top: number, right: number, bottom: number, auto?: boolean }} Box */
/** @typedef {{ axis: 'x' | 'y', px: number, auto?: boolean, spread?: boolean, overlap?: boolean }} Gap */
/** @typedef {{ desc: string, owner: string, display: string, cssGap: { row: number | null, column: number | null } | null, gaps: Gap[] }} Container */
/** @typedef {{ desc: string, owner: string, marginOwner: string, padding: number[], margin: number[] }} Spacing */
/** @typedef {{ desc: string, owner: string, kind: string, sides: string, width: number, color: string, length: number, origin?: string }} Line */
/** @typedef {{ x: number, label: string, top?: number, bottom?: number }} Edge */
/**
 * @typedef {{ name: string, label: string, box: { x: number, y: number, width: number, height: number }, crops: string[],
 *   texts: TextItem[], containers: Container[], boxes: Spacing[], edges: Edge[], lines: Line[], notes?: string[] }} Region
 */

/** The text of every token file of the installed kit, in name order. */
export function kitTokenCss(folder = KIT_TOKENS) {
  return readdirSync(folder)
    .filter((f) => f.endsWith('.css'))
    .sort()
    .map((f) => readFileSync(join(folder, f), 'utf8'))
    .join('\n')
}

/**
 * Every custom property declared in a stylesheet, comments ignored; a later declaration wins.
 * @param {string} css
 */
export function customProps(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '')
  /** @type {Map<string, string>} */
  const props = new Map()
  for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)) props.set(/** @type {string} */ (m[1]), /** @type {string} */ (m[2]).trim())
  return props
}

/**
 * A value with its var() references replaced by what they name (fallbacks used when a name is missing).
 * @param {string} value
 * @param {Map<string, string>} props
 * @returns {string}
 */
function resolveVars(value, props, depth = 0) {
  if (depth > 10) return value
  const out = value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (_, name, fallback) => props.get(name) ?? fallback ?? '')
  return out === value ? out : resolveVars(out, props, depth + 1)
}

/**
 * A length in px, from rem or px; null for anything else.
 * @param {string} value
 */
function toPx(value) {
  const m = /^(-?[\d.]+)(rem|px)$/.exec(value.trim())
  if (!m) return null
  return Number(m[1]) * (m[2] === 'rem' ? REM : 1)
}

/**
 * Named stops of one token family (`--ui-space-*`, `--ui-font-size-*`), in px, smallest first.
 * @param {Map<string, string>} props
 * @param {string} prefix
 * @returns {Stop[]}
 */
function stops(props, prefix) {
  /** @type {Stop[]} */
  const out = []
  for (const [name, value] of props) {
    if (!name.startsWith(prefix)) continue
    const px = toPx(resolveVars(value, props))
    if (px !== null) out.push({ name: name.slice('--ui-'.length), px })
  }
  return out.sort((a, b) => a.px - b.px)
}

/** @param {Map<string, string>} props */
export function spaceScale(props) {
  return stops(props, '--ui-space-')
}

/**
 * The first family of a font-family list, unquoted.
 * @param {string} list
 */
export function firstFamily(list) {
  return (list.split(',')[0] ?? '').trim().replace(/^['"]|['"]$/g, '')
}

/**
 * The kit's type roles (`--ui-text-*`, a `font` shorthand each), resolved to px; roles with the same values are one
 * entry with several names (an alias).
 * @param {Map<string, string>} props
 * @returns {Role[]}
 */
export function textRoles(props) {
  /** @type {Role[]} */
  const roles = []
  for (const [name, value] of props) {
    if (!name.startsWith('--ui-text-')) continue
    const m = /^(\d+)\s+([\d.]+(?:rem|px))\/([\d.]+)(rem|px)?\s+(.+)$/.exec(resolveVars(value, props).trim())
    if (!m) continue
    const size = /** @type {number} */ (toPx(/** @type {string} */ (m[2])))
    const lineHeight = m[4] ? /** @type {number} */ (toPx(`${m[3]}${m[4]}`)) : round(size * Number(m[3]))
    const role = { size, lineHeight, weight: Number(m[1]), family: firstFamily(/** @type {string} */ (m[5])) }
    const short = name.slice('--ui-text-'.length)
    const same = roles.find((r) => r.size === role.size && r.lineHeight === role.lineHeight && r.weight === role.weight && r.family === role.family)
    if (same) same.names.push(short)
    else roles.push({ names: [short], ...role })
  }
  return roles
}

/**
 * Everything the checks compare with, from the kit's CSS.
 * @param {string} css
 * @returns {Scale}
 */
export function kitScale(css) {
  const props = customProps(css)
  /** @type {Stop[]} */
  const weights = []
  for (const [name, value] of props) if (name.startsWith('--ui-font-weight-') && /^\d+$/.test(value)) weights.push({ name: name.slice(5), px: Number(value) })
  /** @type {{ name: string, ratio: number }[]} */
  const lineHeights = []
  for (const [name, value] of props) if (name.startsWith('--ui-line-height-') && /^[\d.]+$/.test(value)) lineHeights.push({ name: name.slice(5), ratio: Number(value) })
  return { space: spaceScale(props), roles: textRoles(props), sizes: stops(props, '--ui-font-size-'), lineHeights, weights }
}

/** @param {number} v */
export function round(v) {
  return Math.round(v * 100) / 100
}

/**
 * Whether a spacing value is on the kit's scale (zero counts as none). Off it: the stops either side.
 * @param {number} px
 * @param {Stop[]} scale
 * @returns {{ ok: boolean, token?: string, below?: string, above?: string }}
 */
export function checkSpace(px, scale, tolerance = TOLERANCE) {
  // Two bordered controls side by side overlap by their border's width, so the borders join (the kit's chip rows).
  if (px < 0 && px >= -1 - tolerance) return { ok: true, token: 'joined' }
  const v = Math.abs(px)
  if (v <= tolerance) return { ok: true, token: '0' }
  const hit = scale.find((s) => Math.abs(s.px - v) <= tolerance)
  if (hit) return { ok: true, token: hit.name }
  const below = [...scale].reverse().find((s) => s.px < v)
  const above = scale.find((s) => s.px > v)
  return { ok: false, below: below?.name, above: above?.name }
}

/**
 * A spacing value as the sheet writes it: the number, with ✗ when it is off the scale.
 * @param {number} px
 * @param {Stop[]} scale
 */
export function spaceText(px, scale) {
  return checkSpace(px, scale).ok ? `${round(px)}` : `${round(px)} ✗`
}

/**
 * A text style against the kit: a role exactly; near a role (its size and family, another line height or weight); a
 * kit size primitive at a kit line height (how the kit's controls set text); or off the scale.
 * @param {TypeStyle} t
 * @param {Scale} scale
 * @returns {{ status: 'role' | 'near' | 'primitive' | 'off', names: string[], note: string }}
 */
export function matchType(t, scale) {
  const near = (/** @type {number} */ a, /** @type {number} */ b, tol = 0.26) => Math.abs(a - b) <= tol
  const weightOk = scale.weights.some((w) => w.px === t.weight)
  if (!weightOk) return { status: 'off', names: [], note: `weight ${t.weight} is not a kit weight` }
  const exact = scale.roles.find(
    (r) => near(r.size, t.size) && t.lineHeight !== null && near(r.lineHeight, t.lineHeight, 0.5) && r.weight === t.weight && r.family === t.family,
  )
  if (exact) return { status: 'role', names: exact.names, note: '' }
  const sized = scale.roles.filter((r) => near(r.size, t.size) && r.family === t.family)
  if (sized.length) {
    const r = /** @type {Role} */ (sized.find((s) => s.weight === t.weight) ?? sized[0])
    const diffs = []
    if (t.lineHeight === null) diffs.push('line-height normal')
    else if (!near(r.lineHeight, t.lineHeight, 0.5)) diffs.push(`line-height ${round(t.lineHeight)} vs ${r.lineHeight}`)
    if (r.weight !== t.weight) diffs.push(`weight ${t.weight} vs ${r.weight}`)
    const size = scale.sizes.find((s) => near(s.px, t.size))
    const lh = t.lineHeight === null ? undefined : scale.lineHeights.find((l) => near(l.ratio * t.size, /** @type {number} */ (t.lineHeight), 0.5))
    if (size && lh) return { status: 'primitive', names: [size.name], note: `${size.name} at ${lh.name}; nearest role ${r.names[0]} (${diffs.join(', ')})` }
    return { status: 'near', names: r.names, note: diffs.join(', ') }
  }
  const size = scale.sizes.find((s) => near(s.px, t.size))
  if (size) {
    const lh = t.lineHeight === null ? undefined : scale.lineHeights.find((l) => near(l.ratio * t.size, /** @type {number} */ (t.lineHeight), 0.5))
    if (lh) return { status: 'primitive', names: [size.name], note: `${size.name} at ${lh.name}` }
    return { status: 'near', names: [size.name], note: `kit size, line-height ${t.lineHeight === null ? 'normal' : round(t.lineHeight)} is no kit line height` }
  }
  return { status: 'off', names: [], note: `${round(t.size)} px is no kit size or role` }
}

/**
 * Each distinct type style once, most used first, with how many elements use it and a few of their words.
 * @param {TextItem[]} items
 */
export function groupTypeStyles(items) {
  /** @type {Map<string, { style: TextItem, count: number, examples: string[] }>} */
  const groups = new Map()
  for (const t of items) {
    const key = [t.size, t.lineHeight, t.weight, t.family, t.color, t.transform, t.tracking, t.owner ?? ''].join('|')
    const g = groups.get(key)
    if (g) {
      g.count++
      if (g.examples.length < 3 && !g.examples.includes(t.text)) g.examples.push(t.text)
    } else groups.set(key, { style: t, count: 1, examples: [t.text] })
  }
  return [...groups.values()].sort((a, b) => b.count - a.count || b.style.size - a.style.size)
}

/**
 * The gap between each pair of boxes in order: along y when the next starts below the last (a stack, or a row that
 * wrapped), along x when it starts to its right; negative when they overlap. Not gaps, and so not checked against
 * the scale: the space before a child an auto margin pushes (`auto`), the space a row that spreads its children
 * leaves (`spread`, justify-content: space-between and the like), and boxes that overlap on both axes (`overlap`).
 * @param {Box[]} boxes
 * @param {{ spread?: boolean, gap?: number }} [options] gap: the row's CSS column gap; a spread gap no wider is a real one
 * @returns {Gap[]}
 */
export function gapsBetween(boxes, options = {}) {
  /** @type {Gap[]} */
  const out = []
  for (let i = 1; i < boxes.length; i++) {
    const a = /** @type {Box} */ (boxes[i - 1])
    const b = /** @type {Box} */ (boxes[i])
    /** @type {Gap} */
    let gap
    if (b.top >= a.bottom - TOLERANCE) gap = { axis: 'y', px: round(b.top - a.bottom) }
    else if (b.left >= a.left) gap = { axis: 'x', px: round(b.left - a.right) }
    else gap = { axis: 'y', px: round(b.top - a.bottom) }
    if (b.auto) gap.auto = true
    else if (gap.px < -1 - TOLERANCE && b.top < a.bottom && b.bottom > a.top && b.left < a.right && b.right > a.left) gap.overlap = true
    else if (options.spread && gap.axis === 'x' && gap.px > (options.gap ?? 0) + TOLERANCE) gap.spread = true
    out.push(gap)
  }
  return out
}

/**
 * Left edges grouped (within a quarter pixel), and each pair of neighbouring edges 1–8 px apart: lines that almost
 * line up. Only an edge that starts a line counts for a near miss: one with nothing else starting to its left on the
 * same line (an edge without a top and bottom always does). The words inside a chip start inside its box, by design.
 * @param {Edge[]} edges
 */
export function edgeClusters(edges, near = 8) {
  const leads = (/** @type {Edge} */ e) =>
    e.top === undefined ||
    !edges.some((o) => o.x < e.x - 0.25 && o.top !== undefined && o.top < /** @type {number} */ (e.bottom) - 0.5 && /** @type {number} */ (o.bottom) > /** @type {number} */ (e.top) + 0.5)
  /** @type {{ x: number, count: number, leads: number, labels: string[] }[]} */
  const clusters = []
  for (const e of [...edges].sort((a, b) => a.x - b.x)) {
    const last = clusters[clusters.length - 1]
    const lead = leads(e) ? 1 : 0
    if (last && Math.abs(e.x - last.x) <= 0.25) {
      last.count++
      last.leads += lead
      if (last.labels.length < 4 && !last.labels.includes(e.label)) last.labels.push(e.label)
    } else clusters.push({ x: round(e.x), count: 1, leads: lead, labels: [e.label] })
  }
  /** @type {{ a: number, b: number, diff: number }[]} */
  const nearMisses = []
  const starts = clusters.filter((c) => c.leads > 0)
  for (let i = 1; i < starts.length; i++) {
    const a = /** @type {{ x: number }} */ (starts[i - 1]).x
    const b = /** @type {{ x: number }} */ (starts[i]).x
    const diff = round(b - a)
    if (diff >= 0.75 && diff <= near) nearMisses.push({ a, b, diff })
  }
  return { clusters, nearMisses }
}

/** @param {string} s */
const cell = (s) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ')

/**
 * The off-scale counts of a region, and the portal-owned spacing values off the scale (what `--strict` fails on).
 * @param {Region} region
 * @param {Scale} scale
 */
export function offScale(region, scale) {
  const off = (/** @type {number} */ v) => !checkSpace(v, scale.space).ok
  const cssGaps = region.containers.flatMap((c) => (c.cssGap ? [c.cssGap.row, c.cssGap.column].filter((v) => v !== null).map((v) => ({ c, v: /** @type {number} */ (v) })) : []))
  const boxGaps = region.containers.flatMap((c) => c.gaps.filter((g) => !g.auto && !g.spread && !g.overlap).map((g) => ({ c, v: g.px })))
  const pads = region.boxes.flatMap((b) => b.padding.map((v) => ({ b, v })))
  const margins = region.boxes.flatMap((b) => b.margin.map((v) => ({ b, v })))
  const types = groupTypeStyles(region.texts).map((g) => matchType(g.style, scale))
  /** @type {string[]} */
  const portal = []
  for (const { c, v } of cssGaps) if (c.owner === 'portal' && off(v)) portal.push(`gap ${round(v)} on ${c.desc}`)
  for (const { b, v } of pads) if (b.owner === 'portal' && off(v)) portal.push(`padding ${round(v)} on ${b.desc}`)
  for (const { b, v } of margins) if (b.marginOwner === 'portal' && off(v)) portal.push(`margin ${round(v)} on ${b.desc}`)
  return {
    cssGaps: [cssGaps.filter((g) => off(g.v)).length, cssGaps.length],
    boxGaps: [boxGaps.filter((g) => off(g.v)).length, boxGaps.length],
    padding: [pads.filter((p) => off(p.v)).length, pads.filter((p) => p.v > 0).length],
    margin: [margins.filter((m) => off(m.v)).length, margins.filter((m) => m.v !== 0).length],
    types: [types.filter((t) => t.status === 'off').length, types.filter((t) => t.status === 'near').length, types.length],
    portal: [...new Set(portal)],
  }
}

/**
 * One region's part of the sheet.
 * @param {Region} region
 * @param {Scale} scale
 */
export function regionSection(region, scale) {
  const s = (/** @type {number} */ v) => spaceText(v, scale.space)
  const counts = offScale(region, scale)
  const lines = [
    `### ${region.label} (\`${region.name}\`)`,
    '',
    `Box ${round(region.box.width)} × ${round(region.box.height)} at x ${round(region.box.x)}, y ${round(region.box.y)} (page px). Crops: ${region.crops.map((c) => `\`${c}\``).join(', ') || 'none'}.`,
    '',
    `Off the scale: CSS gaps ${counts.cssGaps[0]} of ${counts.cssGaps[1]}; gaps between boxes ${counts.boxGaps[0]} of ${counts.boxGaps[1]}; padding ${counts.padding[0]} of ${counts.padding[1]}; margins ${counts.margin[0]} of ${counts.margin[1]}; type styles ${counts.types[0]} off and ${counts.types[1]} near a role, of ${counts.types[2]}.`,
    counts.portal.length ? `Set by the portal's own classes and off the scale: ${counts.portal.map((p) => `\`${cell(p)}\``).join('; ')}.` : "Set by the portal's own classes and off the scale: none.",
    ...(region.notes ?? []).map((n) => `\n${n}`),
    '',
    '#### Text',
    '',
    '| Size / line-height | Weight | Family | Colour | Case, tracking | Font set by | Count | Kit | Examples |',
    '|---|---|---|---|---|---|---|---|---|',
  ]
  for (const g of groupTypeStyles(region.texts)) {
    const m = matchType(g.style, scale)
    const kit = m.status === 'role' ? m.names.join(' = ') : m.status === 'near' ? `≈ ${m.names[0]}: ${m.note}` : m.status === 'primitive' ? m.note : `✗ ${m.note}`
    const st = g.style
    lines.push(
      `| ${round(st.size)} / ${st.lineHeight === null ? 'normal' : round(st.lineHeight)} | ${st.weight} | ${st.family} | ${st.color} | ${st.transform === 'none' ? '' : st.transform}${st.tracking === 'normal' ? '' : ` ${st.tracking}`} | ${st.owner ?? ''} | ${g.count} | ${cell(kit)} | ${cell(g.examples.map((e) => `"${e.slice(0, 32)}"`).join(', '))} |`,
    )
  }
  lines.push('', '#### Gaps', '', 'Each container with two or more children drawn. "CSS gap" is its computed `row-gap / column-gap`; the gaps are measured between the children\'s boxes in order (x: side by side, y: stacked; text boxes include their line height\'s leading). Identical rows are merged.', '')
  lines.push('| Container | Set by | Layout | CSS gap | Gaps between children |', '|---|---|---|---|---|')
  /** @type {Map<string, { c: Container, n: number }>} */
  const merged = new Map()
  for (const c of region.containers) {
    const key = [c.desc.replace(/ ".*"$/, ''), c.owner, c.display, JSON.stringify(c.cssGap), c.gaps.map((g) => `${g.axis}${g.px}`).join(',')].join('|')
    const m = merged.get(key)
    if (m) m.n++
    else merged.set(key, { c, n: 1 })
  }
  for (const { c, n } of merged.values()) {
    const css = c.cssGap ? `${c.cssGap.row === null ? '–' : s(c.cssGap.row)} / ${c.cssGap.column === null ? '–' : s(c.cssGap.column)}` : ''
    const gaps = c.gaps
      .map((g) => (g.auto ? `${g.axis} ${round(g.px)} (auto)` : g.spread ? `${g.axis} ${round(g.px)} (spread)` : g.overlap ? `${g.axis} ${round(g.px)} (boxes overlap)` : `${g.axis} ${s(g.px)}`))
      .join(', ')
    lines.push(`| ${cell(c.desc)}${n > 1 ? ` ×${n}` : ''} | ${c.owner} | ${c.display} | ${css} | ${gaps} |`)
  }
  lines.push('', '#### Padding and margins', '', 'Every element in the region with padding or a margin (top right bottom left).', '')
  lines.push('| Element | Padding set by | Padding | Margin set by | Margin |', '|---|---|---|---|---|')
  /** @type {Map<string, { b: Spacing, n: number }>} */
  const mergedBoxes = new Map()
  for (const b of region.boxes) {
    const key = [b.desc.replace(/ ".*"$/, ''), b.owner, b.marginOwner, b.padding.join(','), b.margin.join(',')].join('|')
    const m = mergedBoxes.get(key)
    if (m) m.n++
    else mergedBoxes.set(key, { b, n: 1 })
  }
  for (const { b, n } of mergedBoxes.values()) {
    const four = (/** @type {number[]} */ v) => (v.every((x) => x === 0) ? '' : v.map(s).join(' '))
    const pad = four(b.padding)
    const mar = four(b.margin)
    lines.push(`| ${cell(b.desc)}${n > 1 ? ` ×${n}` : ''} | ${pad ? b.owner : ''} | ${pad} | ${mar ? b.marginOwner : ''} | ${mar} |`)
  }
  const { clusters, nearMisses } = edgeClusters(region.edges)
  lines.push('', '#### Left edges', '', "Where each text line's first glyph and each control's box starts, in px from the region's left edge.", '')
  lines.push(
    nearMisses.length
      ? `Near misses, among edges that start a line (1–8 px apart): ${nearMisses.map((n) => `${n.a} and ${n.b} (${n.diff})`).join('; ')}.`
      : 'Near misses, among edges that start a line (1–8 px apart): none.',
    '',
  )
  lines.push('| x | Count | Start a line | Elements |', '|---|---|---|---|')
  for (const c of clusters) lines.push(`| ${c.x} | ${c.count} | ${c.leads} | ${cell(c.labels.join(', '))} |`)
  lines.push('', '#### Borders and rules', '', '"Rule": a line that divides (a separator, or a border on one to three sides, or a thin filled box). "Box": a border on all four sides, the outline of a control or a container. Pseudo-elements are included.', '')
  lines.push('| Element | Set by | Kind | Sides | Width | Colour | Length |', '|---|---|---|---|---|---|---|')
  /** @type {Map<string, { l: Line, n: number }>} */
  const mergedLines = new Map()
  for (const l of region.lines) {
    const key = [l.desc.replace(/ ".*"$/, ''), l.kind, l.sides, l.width, l.color, l.kind === 'box' ? '' : l.length].join('|')
    const m = mergedLines.get(key)
    if (m) m.n++
    else mergedLines.set(key, { l, n: 1 })
  }
  const ordered = [...mergedLines.values()].sort((a, b) => (a.l.kind === 'box' ? 1 : 0) - (b.l.kind === 'box' ? 1 : 0))
  for (const { l, n } of ordered) lines.push(`| ${cell(l.desc)}${n > 1 ? ` ×${n}` : ''} | ${l.owner} | ${l.kind} | ${l.sides} | ${round(l.width)} | ${l.color} | ${l.kind === 'box' ? '' : round(l.length)} |`)
  lines.push('')
  return lines.join('\n')
}

/**
 * The sheet's head: what was measured and the scale it was checked against.
 * @param {{ job: string, page: string, widths: number[], when: string, planted?: string, classic?: boolean, overlay?: boolean, gutters?: Record<number, number | null> }} run
 * @param {Scale} scale
 */
export function sheetHead(run, scale) {
  return [
    `# Measurements: ${run.job}`,
    '',
    `Page \`${run.page}\` on the built site (\`npm run build\`, \`npm run site\`), headless Chrome, at ${run.widths.map((w) => `${w}`).join(' and ')} px wide. Written by \`npm run measure\` (scripts/measure.mjs), ${run.when}.`,
    '',
    run.classic
      ? 'Scroll bars: classic (`--classic`): always shown, taking room beside the content, as on Windows or a Mac with a mouse.'
      : run.overlay
        ? 'Scroll bars: overlay (`--overlay`): taking no room, as on a Mac with a trackpad (mobile emulation, so a box that keeps room for one, `scrollbar-gutter: stable`, keeps none either).'
        : 'Scroll bars: hidden, taking no room (headless Chrome\'s default, as overlay scroll bars), except that a box that keeps room for one (`scrollbar-gutter: stable`, as the kit\'s scroll areas do) still keeps it. `--overlay` measures with none kept, `--classic` under classic ones.',
    ...(run.gutters
      ? [
          '',
          `The control column's scroll area kept ${run.widths.map((w, i) => `${run.gutters?.[w] ?? '?'} px${i === 0 ? ' for its scroll bar' : ''} at ${w} px`).join(', ')} (measured).`,
        ]
      : []),
    ...(run.planted ? ['', `**PLANTED FAULT:** ${run.planted}. These numbers are not the page's own.`] : []),
    '',
    'The kit\'s scale, read from `@furiosa-ai/ui-kit` (dist/foundation/styles/tokens) at run time:',
    `- Space: ${scale.space.map((st) => `${st.name} ${st.px}`).join(' · ')}. A value within ${TOLERANCE} px of a stop is on it; 0 is none. **✗ marks a value off the scale.**`,
    `- Text roles: ${scale.roles.map((r) => `${r.names.join(' = ')} ${r.size}/${r.lineHeight} ${r.weight}${r.family.endsWith('Mono') ? ' mono' : ''}`).join(' · ')}.`,
    `- Sizes: ${scale.sizes.map((st) => `${st.name} ${st.px}`).join(' · ')}. Line heights: ${scale.lineHeights.map((l) => `${l.name} ${l.ratio}`).join(' · ')}. Weights: ${scale.weights.map((w) => `${w.name} ${w.px}`).join(' · ')}.`,
    '',
    '"Set by": which stylesheet rule sets the value on that element: `portal` when a rule of the portal\'s own does (its selector is not wrapped in `:where()`), `kit` when only the kit\'s rules do (every kit selector is wrapped in `:where()`), `inline` for a style attribute, `default` when no rule does (the browser\'s value). For text, the nearest element that sets its font. "Set by the portal … off the scale" lists only `portal` values: what `--strict` fails on.',
    'Type status: a role name when the style is that role exactly; "≈ role" when only the size and family match; "size at line-height" when it is a kit size primitive at a kit line height (how the kit sets controls); ✗ when the size or weight is not the kit\'s.',
    '',
  ].join('\n')
}

// ---- the arguments of `npm run measure` (Explorer layout B2, task 1) --------------------------------------------------

// Explorer's regions. `chartcard`, `batchcard` (the whole cards) and `--classic` come from the B2 prototype; `caption`
// is what sits under the chart in its card: the colour and text-only notes, and B2's caption once it is built.
// Slice 7 task 8: the Data page's regions, found by its markers: `filters` (the filter card), `totals` (the four total
// cards), `tiles` (both download panels) and `runs` (the Runs panel: its head and first rows, or the whole panel when
// it holds few rows, its caption then included).
// Slice 8 task 7: `grid`, Embedding and Rerank's second card, where Text has Batches.
export const MEASURE_REGIONS = ['column', 'bar', 'head', 'caption', 'batches', 'power', 'formula', 'batchcard', 'chartcard', 'grid', 'filters', 'totals', 'tiles', 'runs', 'table', 'arrows', 'chart']
// Measured unless --regions names others; `formula` is there only with Y on a formula.
export const MEASURE_DEFAULT = ['column', 'bar', 'head', 'batches', 'power']

/**
 * The options of scripts/measure.mjs. `ready` is undefined unless given (the script has its default).
 * @param {string[]} argv
 */
export function measureArgs(argv) {
  /** @type {Record<string, string | boolean>} */
  const a = {}
  for (let i = 0; i < argv.length; i++) {
    const k = /** @type {string} */ (argv[i])
    if (!k.startsWith('--')) throw new Error(`unexpected argument ${k}`)
    const flag = k.slice(2)
    if (flag === 'strict' || flag === 'classic' || flag === 'overlay') a[flag] = true
    else {
      const v = argv[++i]
      if (v === undefined) throw new Error(`${k} needs a value`)
      a[flag] = v
    }
  }
  const job = a.job
  const pageHash = a.page
  if (typeof job !== 'string' || !/^[\w.-]+(\/[\w.-]+)?$/.test(job) || job.split('/').some((p) => /^\.+$/.test(p))) {
    throw new Error('--job <name> is needed (letters, digits, . _ -; one level of folder allowed, e.g. review/state)')
  }
  if (typeof pageHash !== 'string') throw new Error("--page '<hash>' is needed, e.g. '#explorer'")
  if (a.overlay && a.classic) throw new Error('--overlay or --classic, not both')
  const widths = String(a.width ?? '1440')
    .split(',')
    .map((w) => Number(w))
  if (widths.some((w) => !Number.isInteger(w) || w < 320)) throw new Error('--width takes widths in px, e.g. 1440,375')
  const regions = String(a.regions ?? MEASURE_DEFAULT.join(',')).split(',')
  for (const r of regions) if (!MEASURE_REGIONS.includes(r)) throw new Error(`unknown region ${r}; known: ${MEASURE_REGIONS.join(', ')}`)
  return {
    job,
    pageHash,
    widths,
    regions,
    height: a.height === undefined ? undefined : Number(a.height),
    ready: typeof a.ready === 'string' ? a.ready : undefined,
    base: typeof a.base === 'string' ? a.base : undefined,
    plant: typeof a['plant-gap'] === 'string' ? a['plant-gap'] : undefined,
    strict: a.strict === true,
    classic: a.classic === true,
    overlay: a.overlay === true,
  }
}

// ---- dividing lines (the layout probe; Codex review of the B2 plan, #22) ---------------------------------------------
// These three are also run inside the page (scripts/layout-probe.mjs installs their source there), so each uses only
// the others and the language: no import, no closure.

/**
 * Whether a computed colour draws nothing.
 * @param {string} c
 */
export function transparentColour(c) {
  return c === '' || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\)$/.test(c)
}

/**
 * The strokes a computed box-shadow draws as a line: a hard shadow (no blur, no spread) offset 1 or 2 px on one axis
 * only. A ring all round, a soft shadow and a transparent one are not lines.
 * @param {string} value getComputedStyle(el).boxShadow, e.g. "rgb(38, 38, 38) 0px -1px 0px 0px inset"
 * @returns {{ side: 'top' | 'right' | 'bottom' | 'left', width: number, color: string, inset: boolean }[]}
 */
export function shadowStrokes(value) {
  if (!value || value === 'none') return []
  /** @type {string[]} */
  const shadows = []
  let depth = 0
  let cur = ''
  for (const ch of value) {
    if (ch === '(') depth++
    else if (ch === ')') depth--
    if (ch === ',' && depth === 0) {
      shadows.push(cur.trim())
      cur = ''
    } else cur += ch
  }
  if (cur.trim()) shadows.push(cur.trim())
  /** @type {{ side: 'top' | 'right' | 'bottom' | 'left', width: number, color: string, inset: boolean }[]} */
  const out = []
  for (const s of shadows) {
    const color = /^[a-z-]+\([^)]*\)/i.exec(s)?.[0] ?? /^[a-z]+\b/i.exec(s)?.[0] ?? ''
    const rest = s.slice(color.length)
    const inset = /\binset\b/.test(rest)
    const [x = 0, y = 0, blur = 0, spread = 0] = [...rest.matchAll(/(-?[\d.]+)px/g)].map((m) => Number(m[1]))
    if (transparentColour(color) || blur !== 0 || spread !== 0) continue
    const ax = Math.abs(x)
    const ay = Math.abs(y)
    if ((ax === 0) === (ay === 0) || Math.max(ax, ay) > 2) continue
    /** @type {'top' | 'right' | 'bottom' | 'left'} */
    const side = ay ? ((y > 0) !== inset ? 'bottom' : 'top') : (x > 0) !== inset ? 'right' : 'left'
    out.push({ side, width: Math.max(ax, ay), color, inset })
  }
  return out
}

/**
 * The dividing lines one element (or pseudo-element) draws, from its computed style and size: a separator with a fill
 * or border; a border on one to three sides (on all four it is an outline, not a divider); a thin filled strip (2 px
 * or less across, 24 px or more along); a hard one-sided shadow.
 * @param {{ separator?: boolean, width: number, height: number, background: string, boxShadow: string,
 *   borders: { side: string, width: number, style: string, color: string }[] }} s
 * @returns {{ kind: 'separator' | 'rule' | 'strip' | 'shadow', sides: string, width: number, length: number }[]}
 */
export function dividerOf(s) {
  /** @type {{ kind: 'separator' | 'rule' | 'strip' | 'shadow', sides: string, width: number, length: number }[]} */
  const out = []
  const drawn = s.borders.filter((b) => b.width > 0 && !/none|hidden/.test(b.style) && !transparentColour(b.color))
  const thin = Math.min(s.width, s.height)
  const along = Math.max(s.width, s.height)
  const filled = !transparentColour(s.background)
  if (s.separator) {
    if (filled || drawn.length) out.push({ kind: 'separator', sides: s.width >= s.height ? 'across' : 'down', width: thin, length: along })
    return out
  }
  if (drawn.length > 0 && drawn.length < 4) {
    const first = /** @type {{ side: string, width: number }} */ (drawn[0])
    out.push({ kind: 'rule', sides: drawn.map((b) => b.side).join(' '), width: first.width, length: first.side === 'top' || first.side === 'bottom' ? s.width : s.height })
  }
  if (filled && thin > 0 && thin <= 2 && along >= 24) out.push({ kind: 'strip', sides: s.width >= s.height ? 'across' : 'down', width: thin, length: along })
  for (const k of shadowStrokes(s.boxShadow)) out.push({ kind: 'shadow', sides: k.side, width: k.width, length: k.side === 'top' || k.side === 'bottom' ? s.width : s.height })
  return out
}
