// The kit's internal markup the portal depends on (kit-markup.mjs): the list holds every kit name our files use, and
// every listed name is still in the installed kit. Fast: it reads files only, no browser.
import { describe, expect, it } from 'vitest'
import { KIT_CLASSES, KIT_PATTERNS, KIT_SLOTS, KIT_SLOTS_ABSENT, checkKit, kitHasClass, kitHasSlot, namesIn, scanReads } from './kit-markup.mjs'

/** @param {Map<string, Set<string>>} m */
const asLists = (m) => Object.fromEntries([...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, [...v].sort()]))
/** @param {Record<string, string[]>} r */
const sorted = (r) => Object.fromEntries(Object.entries(r).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, [...v].sort()]))

describe('the installed kit still has every name on the list', () => {
  const r = checkKit()
  it('every listed class', () => {
    expect(r.classes.filter((c) => !c.ok).map((c) => c.name)).toEqual([])
    expect(r.classes).toHaveLength(Object.keys(KIT_CLASSES).length)
  })
  it('every listed data-slot (and still none of those the kit never set)', () => {
    expect(r.slots.filter((s) => !s.ok).map((s) => s.name)).toEqual([])
    for (const name of Object.keys(KIT_SLOTS_ABSENT)) expect(Object.keys(KIT_SLOTS)).toContain(name)
  })
  it('every copied pattern is the kit file we copied (else compare our copy with the kit\'s)', () => {
    expect(r.patterns.filter((p) => !p.ok).map((p) => `${p.name} now ${p.now}`)).toEqual([])
    expect(r.patterns).toHaveLength(KIT_PATTERNS.length)
  })
})

describe('the list holds every kit name our scripts, the export and the product use', () => {
  const seen = scanReads()
  it('classes, with the files that use each', () => {
    expect(sorted(KIT_CLASSES)).toEqual(asLists(seen.classes))
  })
  it('data-slots, with the files that read each', () => {
    expect(sorted(KIT_SLOTS)).toEqual(asLists(seen.slots))
  })
})

describe('namesIn: what counts as a kit name', () => {
  it('class names in selectors, class tests and class strings; never a token, the kit\'s name or a CSS font keyword', () => {
    const text = `q('.ui-card > .ui-pareto-chart-curve'); e.classList.contains('ui-field'); x = 'var(--ui-space-4)'; // ui-kit-gap: K1; font: ui-sans-serif`
    expect([...namesIn(text).classes].sort()).toEqual(['ui-card', 'ui-field', 'ui-pareto-chart-curve'])
  })
  it('data-slot values, plain, escaped, unquoted, and a prefix as name*', () => {
    const text = `'[data-slot="card"]' "[data-slot=\\"toast\\"]" [data-slot=field] '[data-slot^="collapsible"]'`
    expect([...namesIn(text).slots].sort()).toEqual(['card', 'collapsible*', 'field', 'toast'])
  })
})

describe('the kit checks go red on a rename', () => {
  const kit = `var CHART = "pareto-chart";\nfunction chartClass(chart, part = "") {\n  return part ? \`ui-chart-\${part} ui-\${chart}-\${part}\` : \`ui-chart ui-\${chart}\`;\n}\njsx("text", { className: chartClass(CHART, "axis-title") });\njsx("path", { className: "ui-pareto-chart-curve" });\njsx("div", { "data-slot": "card-header" });`
  it('a written class, whole only', () => {
    expect(kitHasClass(kit, 'ui-pareto-chart-curve')).toBe(true)
    expect(kitHasClass(kit, 'ui-pareto-chart-cur')).toBe(false)
    expect(kitHasClass(kit.replace('ui-pareto-chart-curve', 'ui-pareto-chart-line'), 'ui-pareto-chart-curve')).toBe(false)
  })
  it('a chart part built by chartClass, for the chart that builds it', () => {
    expect(kitHasClass(kit, 'ui-pareto-chart-axis-title')).toBe(true)
    expect(kitHasClass(kit, 'ui-bar-chart-axis-title')).toBe(false)
    expect(kitHasClass(kit.replace('"axis-title"', '"axis-label"'), 'ui-pareto-chart-axis-title')).toBe(false)
    expect(kitHasClass(kit.replace('ui-${chart}-${part}', 'ui-${chart}__${part}'), 'ui-pareto-chart-axis-title')).toBe(false)
  })
  it('a slot, whole or as a prefix', () => {
    expect(kitHasSlot(kit, 'card-header')).toBe(true)
    expect(kitHasSlot(kit, 'card')).toBe(false)
    expect(kitHasSlot(kit, 'card*')).toBe(true)
  })
})
