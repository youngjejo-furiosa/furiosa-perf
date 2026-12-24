// The kit's internal markup the portal depends on (kit 0.1.2 strategy, U0; our answer to the kit's note on K13, 15 Dec).
// The kit's guide treats its `ui-*` class names and `data-slot` values as internal: any release may rename them. The
// checks (scripts/*.mjs), the export (src/export/copy-drawing.ts) and a few product files read them, or put a kit class
// on an element of ours. This is the one list of them, with the files that use each, and the patterns we copied from
// the kit with the digest of the kit's file we copied.
//
// `node scripts/kit-markup.mjs` checks the list against the installed kit and prints each name; exit 1 if any is gone.
// The unit test (kit-markup.test.mjs) holds both directions in seconds: every name on the list is still in the
// installed kit, and every kit name our files use is on the list. After a kit update, a rename shows here as one
// clear failure, before the browser checks fail in dozens of confusing ways.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORTAL = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const KIT_DIST = join(PORTAL, 'node_modules', '@furiosa-ai', 'ui-kit', 'dist')

// Kit class names, each with the files that read it (a selector or a class test) or put it on an element of ours.
/** @type {Record<string, string[]>} */
export const KIT_CLASSES = {
  'ui-bar-chart-axis': ['scripts/explorer-pooling.mjs'],
  'ui-bar-chart-axis-title': ['scripts/summary-page.mjs'],
  'ui-bar-chart-bar': ['scripts/browser-checks.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-options.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-page.mjs', 'src/blocks/batch-bars.tsx', 'src/export/copy-drawing.ts'],
  'ui-bar-chart-label': ['scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-page.mjs', 'src/blocks/batch-bars.tsx'],
  'ui-bar-chart-legend': ['scripts/explorer-pooling.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-page.mjs'],
  'ui-bar-chart-svg': ['src/export/copy-drawing.ts', 'src/pages/explorer/use-export.tsx'],
  'ui-bar-chart-value': ['scripts/explorer-parity.mjs', 'scripts/summary-page.mjs'],
  'ui-bar-chart-wash': ['scripts/summary-page.mjs'],
  'ui-button': ['src/pages/explorer/export-menu.tsx'],
  'ui-card': ['scripts/data-checks.mjs', 'scripts/data-parity.mjs', 'scripts/explorer-layout.mjs', 'scripts/releases-page.mjs', 'scripts/summary-checks.mjs', 'scripts/summary-page.mjs'],
  'ui-chart-card-row': ['scripts/explorer-chart.mjs'],
  'ui-chart-card-rows': ['scripts/explorer-chart.mjs'],
  'ui-chart-marker': ['scripts/explorer-options.mjs'],
  'ui-field': ['scripts/browser-checks.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-views.mjs', 'scripts/releases-checks.mjs', 'scripts/releases-page.mjs', 'scripts/scroll-checks.mjs', 'scripts/summary-checks.mjs', 'scripts/summary-page.mjs'],
  'ui-input': ['scripts/explorer-layout.mjs'],
  'ui-input-group': ['scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-checks.mjs'],
  'ui-navbar': ['scripts/explorer-drawer.mjs', 'scripts/explorer-layout.mjs', 'scripts/harness.mjs', 'scripts/scroll-checks.mjs'],
  'ui-pareto-chart-arrow': ['scripts/explorer-chart.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-views.mjs'],
  'ui-pareto-chart-axis': ['scripts/explorer-export.mjs', 'scripts/explorer-pooling.mjs', 'src/pages/explorer/limit-line.tsx'],
  'ui-pareto-chart-axis-title': ['scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/harness.mjs'],
  'ui-pareto-chart-card': ['scripts/explorer-chart.mjs', 'scripts/explorer-pooling.mjs', 'src/pages/explorer/limit-line.tsx'],
  'ui-pareto-chart-card-ratio': ['scripts/explorer-chart.mjs', 'scripts/explorer-pooling.mjs'],
  'ui-pareto-chart-card-row': ['scripts/explorer-chart.mjs'],
  'ui-pareto-chart-card-rows': ['scripts/explorer-chart.mjs'],
  'ui-pareto-chart-card-title': ['scripts/explorer-chart.mjs', 'scripts/explorer-pooling.mjs'],
  'ui-pareto-chart-curve': ['scripts/browser-checks.mjs', 'scripts/explorer-batches.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-image.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-views.mjs', 'src/export/copy-drawing.ts', 'src/pages/explorer/limit-line.tsx'],
  'ui-pareto-chart-empty': ['scripts/explorer-parity.mjs', 'scripts/kit-probes.mjs'],
  'ui-pareto-chart-guide': ['scripts/explorer-chart.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-views.mjs'],
  'ui-pareto-chart-legend': ['scripts/explorer-pooling.mjs'],
  'ui-pareto-chart-marker': ['scripts/explorer-chart.mjs', 'scripts/explorer-pooling.mjs'],
  'ui-pareto-chart-multiplier': ['scripts/browser-checks.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-views.mjs', 'scripts/harness.mjs'],
  'ui-pareto-chart-name': ['scripts/explorer-chart.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-views.mjs', 'src/pages/explorer/limit-line.tsx'],
  'ui-pareto-chart-note': ['scripts/explorer-options.mjs'],
  'ui-pareto-chart-setting-label': ['src/pages/explorer/limit-line.tsx'],
  'ui-pareto-chart-strip': ['scripts/explorer-pooling.mjs'],
  'ui-pareto-chart-svg': ['scripts/explorer-export.mjs', 'src/export/copy-drawing.ts', 'src/pages/explorer/limit-line.tsx', 'src/pages/explorer/use-export.tsx'],
  'ui-pareto-chart-tick': ['scripts/explorer-chart.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'src/pages/explorer/limit-line.tsx'],
  'ui-scroll-area': ['scripts/browser-checks.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs'],
  'ui-scroll-area-viewport': ['scripts/explorer-layout.mjs'],
  'ui-select-trigger': ['src/blocks/power-control.tsx'],
  'ui-sheet-panel': ['scripts/explorer-drawer.mjs'],
  'ui-spinner': ['scripts/data-parity.mjs', 'scripts/releases-checks.mjs', 'scripts/releases-page.mjs'],
  'ui-stat-label': ['scripts/data-checks.mjs', 'scripts/data-parity.mjs'],
  'ui-stat-value': ['scripts/data-checks.mjs', 'scripts/data-parity.mjs'],
  'ui-table-container': ['scripts/browser-checks.mjs', 'scripts/explorer-drawer.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs'],
  'ui-table-head': ['scripts/releases-checks.mjs'],
  'ui-table-row': ['scripts/releases-checks.mjs'],
  'ui-toggle-group-item': ['src/pages/explorer/batches-panel.tsx'],
}

// Kit `data-slot` values read by a selector. A name ending in "*" is read as a prefix (`[data-slot^="collapsible"]`).
/** @type {Record<string, string[]>} */
export const KIT_SLOTS = {
  alert: ['scripts/explorer-parity.mjs', 'scripts/parity.mjs', 'scripts/releases-checks.mjs', 'scripts/releases-page.mjs'],
  'bar-chart': ['scripts/browser-checks.mjs', 'scripts/explorer-image.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-s4-shots.mjs', 'scripts/kit-probes.mjs', 'scripts/summary-page.mjs'],
  card: ['scripts/browser-checks.mjs', 'scripts/data-checks.mjs', 'scripts/explorer-batches.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-drawer.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-views.mjs', 'scripts/harness.mjs', 'scripts/layout-probe.mjs', 'scripts/measure.mjs', 'scripts/parity.mjs', 'scripts/releases-checks.mjs', 'scripts/scroll-checks.mjs'],
  'card-content': ['scripts/explorer-batches.mjs', 'scripts/explorer-options.mjs', 'scripts/releases-checks.mjs', 'scripts/scroll-checks.mjs'],
  'card-description': ['scripts/explorer-batches.mjs', 'scripts/parity.mjs'],
  'card-header': ['scripts/browser-checks.mjs', 'scripts/explorer-batches.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-pooling.mjs', 'scripts/harness.mjs', 'scripts/layout-probe.mjs', 'scripts/measure.mjs'],
  'card-title': ['scripts/explorer-chart.mjs', 'scripts/explorer-layout.mjs', 'scripts/harness.mjs', 'scripts/layout-probe.mjs'],
  collapsible: ['scripts/explorer-layout.mjs', 'scripts/explorer-parity.mjs'],
  'collapsible*': ['scripts/explorer-layout.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-checks.mjs'],
  'collapsible-trigger': ['scripts/explorer-image.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-views.mjs', 'src/pages/explorer/run-list.tsx'],
  combobox: ['scripts/explorer-layout.mjs'],
  'dropdown-menu-trigger': ['scripts/browser-checks.mjs', 'scripts/explorer-batches.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs'],
  'empty-description': ['scripts/explorer-parity.mjs', 'scripts/parity.mjs'],
  'empty-title': ['scripts/parity.mjs'],
  field: ['scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs'],
  'field-description': ['scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs'],
  'field-error': ['scripts/explorer-layout.mjs'],
  grid: ['scripts/explorer-pooling.mjs'],
  'item-description': ['scripts/data-checks.mjs', 'scripts/data-parity.mjs', 'scripts/explorer-layout.mjs', 'scripts/summary-checks.mjs', 'scripts/summary-page.mjs'],
  'item-title': ['scripts/data-checks.mjs', 'scripts/data-parity.mjs', 'scripts/releases-checks.mjs', 'scripts/releases-page.mjs', 'scripts/summary-checks.mjs', 'scripts/summary-page.mjs'],
  'metadata-list': ['scripts/explorer-parity.mjs', 'scripts/parity.mjs'],
  'metadata-list-item': ['scripts/explorer-parity.mjs', 'scripts/parity.mjs'],
  navbar: ['scripts/explorer-drawer.mjs', 'scripts/harness.mjs', 'scripts/measure.mjs', 'scripts/scroll-checks.mjs'],
  'number-field': ['scripts/browser-checks.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-checks.mjs'],
  'pareto-chart': ['scripts/browser-checks.mjs', 'scripts/explorer-batches.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-image.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'scripts/explorer-resolved.mjs', 'scripts/explorer-s4-shots.mjs', 'scripts/explorer-views.mjs', 'scripts/export-baseline.mjs', 'scripts/kit-probes.mjs', 'scripts/layout-probe.mjs', 'scripts/measure.mjs', 'scripts/pooling-shots.mjs', 'scripts/shots.mjs'],
  'scroll-area': ['scripts/harness.mjs', 'scripts/scroll-checks.mjs'],
  'scroll-area-viewport': ['scripts/explorer-batches.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-pooling.mjs', 'scripts/harness.mjs', 'scripts/layout-probe.mjs', 'scripts/measure.mjs', 'scripts/scroll-checks.mjs', 'src/blocks/chip-row.tsx', 'src/shell/regions.tsx'],
  'select-item': ['scripts/parity.mjs'],
  'select-trigger': ['scripts/browser-checks.mjs', 'scripts/explorer-chart.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-views.mjs', 'scripts/parity.mjs', 'scripts/releases-page.mjs', 'scripts/summary-page.mjs'],
  'select-value': ['scripts/explorer-export.mjs', 'scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-parity.mjs', 'scripts/explorer-pooling.mjs', 'scripts/parity.mjs'],
  separator: ['scripts/explorer-options.mjs'],
  spinner: ['scripts/data-parity.mjs', 'scripts/releases-checks.mjs', 'scripts/releases-page.mjs'],
  'table-container': ['scripts/browser-checks.mjs', 'scripts/explorer-pooling.mjs', 'scripts/pooling-shots.mjs', 'scripts/releases-checks.mjs', 'scripts/summary-checks.mjs', 'src/pages/explorer/batches-panel.tsx'],
  toast: ['scripts/data-checks.mjs', 'scripts/data-parity.mjs', 'scripts/data-shots.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-parity.mjs', 'scripts/scroll-checks.mjs'],
  'toast-description': ['scripts/explorer-export.mjs'],
  'toast-title': ['scripts/data-checks.mjs', 'scripts/explorer-export.mjs', 'scripts/explorer-s4-shots.mjs'],
  'toggle-group': ['scripts/explorer-layout.mjs', 'scripts/explorer-options.mjs', 'scripts/explorer-pooling.mjs', 'scripts/layout-probe.mjs'],
  'toggle-group-item': ['scripts/explorer-batches.mjs', 'scripts/explorer-parity.mjs', 'src/blocks/model-search.tsx', 'src/pages/explorer/compare-group.tsx'],
  tooltip: ['scripts/explorer-batches.mjs'],
  'tooltip-content': ['scripts/explorer-pooling.mjs'],
}

// Slots our files ask for that the kit has never set, each with why the read still works. The test holds that the kit
// still sets none of them: if it starts to, the fallback can go. Empty since kit 0.1.3, which gave NavBar its
// `navbar` slot (changelog, Added); the readers' `.ui-navbar` fallbacks still match and are left in place.
/** @type {Record<string, string>} */
export const KIT_SLOTS_ABSENT = {}

// The kit's patterns we copied into src (a copy does not update with the kit), each with the SHA-256 of the kit's
// file at the copy. A changed digest means the kit changed its pattern: compare it with our copy.
/** @type {{ kit: string, sha256: string, copy: string }[]} */
export const KIT_PATTERNS = [
  { kit: 'patterns/page-header.tsx', sha256: '2768082bc21a25d25f7b3d8ee5650c63c91755f6e9d7ed70209d02d6252151ad', copy: 'src/shell/page-head.tsx' },
  { kit: 'patterns/page-header.css', sha256: '4c1fb1296fafd5994c3d0c19926998c56d4488424c4fc19108fed75080ae74aa', copy: 'src/shell/page-head.css' },
  { kit: 'patterns/panel-sections.tsx', sha256: 'ccfa0d46904cf000f2f1ef17779fb2f8eeafd4d05792409f1ff9617b4211d737', copy: 'src/shell/control-groups.tsx' },
  { kit: 'patterns/panel-sections.css', sha256: '7fd85cd55524f5d05032eba99f1d06359420d52ac0a338f29a2efe392cae66a6', copy: 'src/shell/control-groups.css' },
  { kit: 'patterns/toolbar.tsx', sha256: '780dcf9aa5917b873d11ff5a4ff88a7a2fab5638380d1256c32189e5b968ad52', copy: 'src/blocks/view-bar.tsx' },
]

// Words that look like kit classes but are not: CSS's generic font families, and the kit's own name.
const NOT_CLASSES = new Set(['ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded'])

const CLASS_RE = /(?<![-\w])ui-[a-z][a-z0-9-]*[a-z0-9]/g
const SLOT_RE = /data-slot([\^*~|$]?)=\\?["']?([a-z][a-z0-9-]*)/g

/**
 * @param {string} dir
 * @returns {string[]}
 */
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]))
}

/** The files whose kit names the list must hold: the scripts, and the product's TypeScript, never a test. */
export function readerFiles(portal = PORTAL) {
  const scripts = readdirSync(join(portal, 'scripts'))
    .filter((f) => /\.(mjs|js)$/.test(f) && !/\.test\./.test(f) && f !== 'kit-markup.mjs')
    .map((f) => join(portal, 'scripts', f))
  const src = walk(join(portal, 'src')).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.tsx?$/.test(f))
  return [...scripts, ...src]
}

/**
 * Every kit class and slot the given text uses.
 * @param {string} text
 */
export function namesIn(text) {
  const classes = new Set([...text.matchAll(CLASS_RE)].map((m) => m[0]).filter((n) => !n.startsWith('ui-kit') && !NOT_CLASSES.has(n)))
  const slots = new Set([...text.matchAll(SLOT_RE)].map((m) => (m[1] === '^' ? `${m[2]}*` : /** @type {string} */ (m[2]))))
  return { classes, slots }
}

/**
 * What our files use, name by name, with the files (relative to portal/) that use each.
 * @param {string} [portal]
 */
export function scanReads(portal = PORTAL) {
  /** @type {Map<string, Set<string>>} */
  const classes = new Map()
  /** @type {Map<string, Set<string>>} */
  const slots = new Map()
  for (const file of readerFiles(portal)) {
    const rel = relative(portal, file)
    const found = namesIn(readFileSync(file, 'utf8'))
    for (const c of found.classes) classes.set(c, (classes.get(c) ?? new Set()).add(rel))
    for (const s of found.slots) slots.set(s, (slots.get(s) ?? new Set()).add(rel))
  }
  return { classes, slots }
}

/** The installed kit's components and utilities, JavaScript and CSS, as one text. */
export function kitText(dist = KIT_DIST) {
  return [...walk(join(dist, 'components')), ...walk(join(dist, 'utils'))]
    .filter((f) => /\.(js|css)$/.test(f))
    .sort()
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n')
}

/** @param {string} s */
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Whether the kit's text still holds a class name, whole: in a class string or a CSS selector.
 * @param {string} text
 * @param {string} name
 */
export function kitHasClass(text, name) {
  if (new RegExp(`(?<![-\\w])${escape(name)}(?![-\\w])`).test(text)) return true
  // A chart's part is built, not written: chartClass(CHART, "axis-title") gives "ui-chart-axis-title
  // ui-pareto-chart-axis-title" where the chart's file sets CHART = "pareto-chart" (utils/chart/readout.js).
  const chart = /^ui-((?:pareto|bar|line|scatter)-chart)-([a-z0-9-]+)$/.exec(name)
  if (!chart) return false
  const [, kind, part] = /** @type {[string, string, string]} */ (/** @type {unknown} */ (chart))
  return (
    /function chartClass\(chart, part = ""\) \{\s*return part \? `ui-chart-\$\{part\} ui-\$\{chart\}-\$\{part\}`/.test(text) &&
    new RegExp(`var CHART = "${escape(kind)}"`).test(text) &&
    new RegExp(`chartClass\\([\\w.]+, "${escape(part)}"\\)`).test(text)
  )
}

/**
 * Whether the kit still sets a data-slot value (a name ending in "*": some value starting with it).
 * @param {string} text
 * @param {string} slot
 */
export function kitHasSlot(text, slot) {
  const prefix = slot.endsWith('*')
  const name = escape(prefix ? slot.slice(0, -1) : slot)
  return new RegExp(`"data-slot":\\s*"${name}${prefix ? '[a-z0-9-]*' : ''}"`).test(text)
}

/** @param {string} file */
export const sha256 = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

/** Each listed name and pattern against the installed kit. */
export function checkKit(dist = KIT_DIST) {
  const text = kitText(dist)
  return {
    version: /** @type {{ version: string }} */ (JSON.parse(readFileSync(join(dist, '..', 'package.json'), 'utf8'))).version,
    classes: Object.keys(KIT_CLASSES).map((name) => ({ name, ok: kitHasClass(text, name) })),
    slots: Object.keys(KIT_SLOTS).map((name) => (name in KIT_SLOTS_ABSENT ? { name, ok: !kitHasSlot(text, name), absent: true } : { name, ok: kitHasSlot(text, name) })),
    patterns: KIT_PATTERNS.map((p) => {
      const now = sha256(join(dist, p.kit))
      return { name: p.kit, ok: now === p.sha256, now }
    }),
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = checkKit()
  console.log(`kit-markup: @furiosa-ai/ui-kit ${r.version}`)
  let bad = 0
  for (const [kind, rows] of /** @type {const} */ ([['class', r.classes], ['slot', r.slots], ['pattern', r.patterns]])) {
    for (const row of rows) {
      if (!row.ok) bad++
      const absent = 'absent' in row ? ' (absent, as listed: the kit sets none)' : ''
      console.log(`${row.ok ? 'ok     ' : 'MISSING'} ${kind} ${row.name}${absent}${!row.ok && 'now' in row ? ` (now ${row.now})` : ''}`)
    }
  }
  console.log(bad ? `kit-markup: ${bad} gone or changed` : `kit-markup: all ${r.classes.length} classes, ${r.slots.length} slots and ${r.patterns.length} patterns as listed`)
  process.exit(bad ? 1 : 0)
}
