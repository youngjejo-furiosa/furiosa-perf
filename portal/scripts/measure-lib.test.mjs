// The pure rules of `npm run measure` (scripts/measure-lib.mjs): reading the kit's scale from its CSS, checking a value
// against it, matching a type style to the kit's roles, the gaps between boxes, left-edge near misses, and the sheet.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  checkSpace,
  customProps,
  edgeClusters,
  gapsBetween,
  groupTypeStyles,
  kitScale,
  kitTokenCss,
  matchType,
  offScale,
  regionSection,
  spaceScale,
  textRoles,
} from './measure-lib.mjs'

const CSS = `
/* a comment with --ui-space-9: 99rem; that must not count */
:where(:root) {
  --ui-space-0-5: 0.125rem;
  --ui-space-1:  0.25rem;
  --ui-space-2:  0.5rem;
  --ui-space-3:  0.75rem;
  --ui-space-4:  1rem;
  --ui-space-6:  1.5rem;
  --ui-font-sans: 'ABC Favorit', ui-sans-serif, sans-serif;
  --ui-font-mono: 'ABC Favorit Mono', monospace;
  --ui-font-size-xs: 0.75rem;
  --ui-font-size-sm: 0.875rem;
  --ui-font-weight-regular: 400;
  --ui-font-weight-medium: 500;
  --ui-line-height-tight: 1.25;
  --ui-text-body: var(--ui-font-weight-regular) 0.875rem/1.6 var(--ui-font-sans);
  --ui-text-caption: var(--ui-font-weight-regular) 0.75rem/1.4 var(--ui-font-sans);
  --ui-text-meta: var(--ui-font-weight-regular) 0.75rem/1.3 var(--ui-font-mono);
  --ui-text-alias: var(--ui-text-body);
  --ui-text-chip-tracking: 0.02em;
}`

describe('reading the kit scale from CSS', () => {
  it('reads custom properties, ignoring comments', () => {
    const props = customProps(CSS)
    expect(props.get('--ui-space-4')).toBe('1rem')
    expect(props.has('--ui-space-9')).toBe(false)
  })

  it('turns the space tokens into px, smallest first', () => {
    expect(spaceScale(customProps(CSS)).map((s) => [s.name, s.px])).toEqual([
      ['space-0-5', 2],
      ['space-1', 4],
      ['space-2', 8],
      ['space-3', 12],
      ['space-4', 16],
      ['space-6', 24],
    ])
  })

  it('resolves the text roles through their var() references, aliases included', () => {
    const roles = textRoles(customProps(CSS))
    const body = roles.find((r) => r.names.includes('body'))
    expect(body).toMatchObject({ size: 14, lineHeight: 22.4, weight: 400, family: 'ABC Favorit' })
    expect(body?.names).toContain('alias')
    expect(roles.find((r) => r.names.includes('meta'))).toMatchObject({ size: 12, family: 'ABC Favorit Mono' })
    // A tracking companion is not a role.
    expect(roles.some((r) => r.names.includes('chip-tracking'))).toBe(false)
  })

  it('reads the installed kit, not a copy', () => {
    const scale = kitScale(kitTokenCss())
    expect(scale.space.length).toBeGreaterThanOrEqual(8)
    expect(scale.space.some((s) => s.px === 16)).toBe(true)
    expect(scale.roles.some((r) => r.names.includes('body'))).toBe(true)
    expect(scale.sizes.length).toBeGreaterThan(0)
  })
})

describe('checking a value against the space scale', () => {
  const scale = spaceScale(customProps(CSS))
  it('accepts a stop, zero, and a sub-pixel miss', () => {
    expect(checkSpace(16, scale)).toMatchObject({ ok: true, token: 'space-4' })
    expect(checkSpace(0, scale)).toMatchObject({ ok: true })
    expect(checkSpace(8.3, scale)).toMatchObject({ ok: true, token: 'space-2' })
  })
  it('marks a value between stops, naming the stops either side', () => {
    expect(checkSpace(13, scale)).toMatchObject({ ok: false, below: 'space-3', above: 'space-4' })
    expect(checkSpace(10, scale).ok).toBe(false)
  })
  it('accepts borders joined by a 1 px overlap, not a wider one', () => {
    expect(checkSpace(-1, scale)).toMatchObject({ ok: true, token: 'joined' })
    expect(checkSpace(-3, scale).ok).toBe(false)
  })
  it('marks a value past the largest stop', () => {
    expect(checkSpace(30, scale)).toMatchObject({ ok: false, below: 'space-6', above: undefined })
  })
})

describe('matching a type style to the kit', () => {
  const scale = kitScale(CSS)
  it('names the role a style matches exactly', () => {
    expect(matchType({ size: 14, lineHeight: 22.4, weight: 400, family: 'ABC Favorit' }, scale)).toMatchObject({ status: 'role', names: ['body', 'alias'] })
  })
  it('says what differs when only the size matches a role', () => {
    const m = matchType({ size: 14, lineHeight: 20, weight: 400, family: 'ABC Favorit' }, scale)
    expect(m.status).toBe('near')
    expect(m.note).toMatch(/line-height 20 vs 22\.4/)
  })
  it('accepts a kit size at a kit line-height (a control)', () => {
    expect(matchType({ size: 14, lineHeight: 17.5, weight: 400, family: 'ABC Favorit' }, scale).status).toBe('primitive')
  })
  it('marks a size the kit does not have', () => {
    expect(matchType({ size: 15, lineHeight: 20, weight: 400, family: 'ABC Favorit' }, scale).status).toBe('off')
  })
  it('marks a weight the kit does not have', () => {
    expect(matchType({ size: 14, lineHeight: 22.4, weight: 600, family: 'ABC Favorit' }, scale).status).toBe('off')
  })
})

describe('type styles grouped', () => {
  it('counts each distinct style once, with examples', () => {
    const t = (/** @type {string} */ text, /** @type {number} */ size) => ({ text, size, lineHeight: 20, weight: 400, family: 'ABC Favorit', color: 'foreground', transform: 'none', tracking: 'normal' })
    const groups = groupTypeStyles([t('a', 14), t('b', 14), t('c', 12)])
    expect(groups.map((g) => [g.style.size, g.count, g.examples])).toEqual([
      [14, 2, ['a', 'b']],
      [12, 1, ['c']],
    ])
  })
})

describe('gaps between sibling boxes', () => {
  const box = (/** @type {number} */ left, /** @type {number} */ top, /** @type {number} */ width, /** @type {number} */ height) => ({ left, top, right: left + width, bottom: top + height })
  it('measures a stack top to bottom', () => {
    expect(gapsBetween([box(0, 0, 100, 20), box(0, 28, 100, 20), box(0, 64, 100, 10)])).toEqual([
      { axis: 'y', px: 8 },
      { axis: 'y', px: 16 },
    ])
  })
  it('measures a row left to right, and a wrap as a vertical gap', () => {
    expect(gapsBetween([box(0, 0, 40, 36), box(56, 0, 40, 36), box(0, 52, 40, 36)])).toEqual([
      { axis: 'x', px: 16 },
      { axis: 'y', px: 16 },
    ])
  })
  it('reports overlap as a negative gap', () => {
    expect(gapsBetween([box(0, 0, 45, 36), box(44, 0, 40, 36)])).toEqual([{ axis: 'x', px: -1 }])
  })
  it('labels the boxes that overlap on both axes, rather than reading a gap', () => {
    expect(gapsBetween([box(0, 0, 200, 40), box(80, 20, 100, 100)])).toEqual([{ axis: 'x', px: -120, overlap: true }])
  })
  it('marks the space a spread row leaves (space-between), not as a gap', () => {
    expect(gapsBetween([box(0, 0, 40, 20), box(250, 0, 40, 20)], { spread: true, gap: 8 })).toEqual([{ axis: 'x', px: 210, spread: true }])
    // No wider than the row's own CSS gap: a real gap, checked.
    expect(gapsBetween([box(0, 0, 40, 20), box(48, 0, 40, 20)], { spread: true, gap: 8 })).toEqual([{ axis: 'x', px: 8 }])
  })
  it('marks the space before a child pushed by an auto margin', () => {
    expect(gapsBetween([box(0, 0, 40, 36), { ...box(190, 0, 40, 36), auto: true }])).toEqual([{ axis: 'x', px: 150, auto: true }])
  })
})

describe('left edges', () => {
  it('groups equal edges and lists near misses up to 8 px', () => {
    const { clusters, nearMisses } = edgeClusters([
      { x: 0, label: 'a' },
      { x: 0.2, label: 'b' },
      { x: 3, label: 'c' },
      { x: 40, label: 'd' },
    ])
    expect(clusters.map((c) => [c.x, c.count])).toEqual([
      [0, 2],
      [3, 1],
      [40, 1],
    ])
    expect(nearMisses).toEqual([{ a: 0, b: 3, diff: 3 }])
  })
  it('counts only edges that start a line: text inside a chip is not a misalignment', () => {
    const { nearMisses, clusters } = edgeClusters([
      { x: 0, label: 'chip box', top: 0, bottom: 36 },
      { x: 9, label: '"Text" in the chip', top: 9, bottom: 27 },
      { x: 8, label: '"Batch" (a table cell)', top: 50, bottom: 70 },
      { x: 0, label: '"Metric"', top: 80, bottom: 98 },
    ])
    expect(nearMisses).toEqual([{ a: 0, b: 8, diff: 8 }])
    expect(clusters.find((c) => c.x === 9)?.leads).toBe(0)
  })
})

describe('the sheet', () => {
  const scale = kitScale(CSS)
  /** @type {import('./measure-lib.mjs').Region} */
  const region = {
    name: 'bar',
    label: 'Chart bar',
    box: { x: 0, y: 0, width: 990, height: 62 },
    crops: ['bar-1440.png'],
    texts: [],
    containers: [
      { desc: 'div.view-bar', owner: 'portal', display: 'flex', cssGap: { row: 24, column: 24 }, gaps: [{ axis: 'x', px: 24 }] },
    ],
    boxes: [],
    edges: [],
    lines: [],
  }
  it('marks nothing when every gap is on the scale', () => {
    const md = regionSection(region, scale)
    expect(md).toContain('| div.view-bar |')
    expect(md).not.toContain('✗')
  })
  // The planted fault of the off-scale check: a 13 px gap between two controls must be marked.
  it('marks an off-scale gap', () => {
    /** @type {import('./measure-lib.mjs').Region} */
    const planted = { ...region, containers: [{ ...region.containers[0], gaps: [{ axis: 'x', px: 13 }] }] }
    const md = regionSection(planted, scale)
    expect(md).toMatch(/13 ✗/)
  })
  it('counts an off-scale value set by the portal for --strict, and not one set by the kit', () => {
    /** @type {import('./measure-lib.mjs').Spacing[]} */
    const boxes = [
      { desc: 'div.mine', owner: 'portal', marginOwner: 'default', padding: [10, 0, 10, 0], margin: [0, 0, 0, 0] },
      { desc: 'button.ui-button', owner: 'kit', marginOwner: 'default', padding: [1, 12, 1, 12], margin: [0, 0, 0, 0] },
    ]
    expect(offScale({ ...region, boxes }, scale).portal).toEqual(['padding 10 on div.mine'])
  })
  it('does not mark an overlap or the space a spread row leaves', () => {
    /** @type {import('./measure-lib.mjs').Region} */
    const odd = { ...region, containers: [{ ...region.containers[0], gaps: [{ axis: 'x', px: -120, overlap: true }, { axis: 'x', px: 177, spread: true }] }] }
    const md = regionSection(odd, scale)
    expect(md).toContain('x -120 (boxes overlap)')
    expect(md).toContain('x 177 (spread)')
    expect(md).not.toContain('✗')
    expect(offScale(odd, scale).boxGaps).toEqual([0, 0])
  })
  it('does not mark the space an auto margin leaves', () => {
    /** @type {import('./measure-lib.mjs').Region} */
    const pushed = { ...region, containers: [{ ...region.containers[0], gaps: [{ axis: 'x', px: 149.7, auto: true }] }] }
    expect(regionSection(pushed, scale)).toContain('x 149.7 (auto)')
    expect(regionSection(pushed, scale)).not.toContain('✗')
  })
})

describe('the kit token files', () => {
  it('are read from the installed package', () => {
    expect(kitTokenCss()).toBe(kitTokenCss())
    expect(readFileSync(new URL('./measure-lib.mjs', import.meta.url), 'utf8')).not.toMatch(/--ui-space-4:\s*1rem/)
  })
})
