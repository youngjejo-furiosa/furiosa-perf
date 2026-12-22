// The pure rules of `npm run measure` (scripts/measure-lib.mjs): reading the kit's scale from its CSS, checking a value
// against it, matching a type style to the kit's roles, the gaps between boxes, left-edge near misses, and the sheet.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  checkSpace,
  customProps,
  dividerOf,
  edgeClusters,
  gapsBetween,
  groupTypeStyles,
  kitScale,
  kitTokenCss,
  matchType,
  MEASURE_DEFAULT,
  measureArgs,
  offScale,
  regionSection,
  shadowStrokes,
  sheetHead,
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

// Explorer layout B2, task 1: the prototype's --classic and its two whole-card regions, ported, plus `caption`.
describe('the arguments of npm run measure', () => {
  const base = ['--job', 'b2/default', '--page', '#explorer']
  it('takes --classic as a flag, off unless given', () => {
    expect(measureArgs(base).classic).toBe(false)
    expect(measureArgs([...base, '--classic']).classic).toBe(true)
    expect(measureArgs([...base, '--classic', '--width', '1440,375']).widths).toEqual([1440, 375])
  })
  it('knows the chartcard, batchcard and caption regions, and measures the old five by default', () => {
    expect(measureArgs([...base, '--regions', 'chartcard,batchcard,caption']).regions).toEqual(['chartcard', 'batchcard', 'caption'])
    expect(measureArgs(base).regions).toEqual(MEASURE_DEFAULT)
    expect(MEASURE_DEFAULT).toEqual(['column', 'bar', 'head', 'batches', 'power'])
  })
  // Slice 7 task 8: the Data page's four regions, found by its markers.
  it('knows the Data page\'s regions: filters, totals, tiles and runs', () => {
    expect(measureArgs([...base, '--regions', 'filters,totals,tiles,runs']).regions).toEqual(['filters', 'totals', 'tiles', 'runs'])
    expect(MEASURE_DEFAULT).not.toContain('filters')
  })
  // Slice 8 task 7: Embedding and Rerank's second card, where Text has Batches.
  it('knows the grid region, measured only when named', () => {
    expect(measureArgs([...base, '--regions', 'column,bar,head,chartcard,caption,grid']).regions).toEqual(['column', 'bar', 'head', 'chartcard', 'caption', 'grid'])
    expect(MEASURE_DEFAULT).not.toContain('grid')
  })
  it('refuses an unknown region, a missing value and a bad job name', () => {
    expect(() => measureArgs([...base, '--regions', 'plot'])).toThrow(/unknown region plot/)
    expect(() => measureArgs([...base, '--width'])).toThrow(/needs a value/)
    expect(() => measureArgs(['--job', '../x', '--page', '#explorer'])).toThrow(/--job/)
    expect(() => measureArgs(['--job', 'x'])).toThrow(/--page/)
  })
  // B2 task 4: headless Chrome hides scroll bars, but a box with `scrollbar-gutter: stable` (the kit's ScrollArea, the
  // control column) still keeps 11 px for one; mobile emulation keeps none, as overlay scroll bars.
  it('takes --overlay as a flag, off unless given, and not with --classic', () => {
    expect(measureArgs(base).overlay).toBe(false)
    expect(measureArgs([...base, '--overlay']).overlay).toBe(true)
    expect(() => measureArgs([...base, '--overlay', '--classic'])).toThrow(/--overlay or --classic/)
  })
  it('keeps the other options as before', () => {
    const a = measureArgs([...base, '--height', '900', '--base', 'http://127.0.0.1:5187/', '--plant-gap', '.x', '--strict', '--ready', 'main'])
    expect(a).toMatchObject({ job: 'b2/default', pageHash: '#explorer', height: 900, base: 'http://127.0.0.1:5187/', plant: '.x', strict: true, ready: 'main', classic: false })
    expect(measureArgs(base).ready).toBeUndefined()
  })
})

describe('the sheet head', () => {
  const scale = kitScale(CSS)
  const run = { job: 'j', page: '#explorer', widths: [1440], when: 'now' }
  it('says which scroll bars the page was measured under', () => {
    expect(sheetHead({ ...run, classic: true }, scale)).toMatch(/Scroll bars: classic/)
    expect(sheetHead(run, scale)).toMatch(/Scroll bars: hidden/)
    expect(sheetHead({ ...run, overlay: true }, scale)).toMatch(/Scroll bars: overlay \(`--overlay`\)/)
  })
  it('says how much room the control column kept for its scroll bar, at each width, as measured', () => {
    expect(sheetHead({ ...run, widths: [1440, 375], gutters: { 1440: 11, 375: 0 } }, scale)).toContain(
      'The control column\'s scroll area kept 11 px for its scroll bar at 1440 px, 0 px at 375 px (measured).',
    )
    expect(sheetHead(run, scale)).not.toContain('scroll area kept')
  })
})

// The layout probe's dividing lines (Codex review of the B2 plan, #22): a separator, a border on one to three sides, a
// thin filled strip, and a one-sided hard shadow all divide; a control's outline, a focus ring and a soft shadow do not.
describe('shadowStrokes', () => {
  it('reads a one-sided hard shadow as a stroke on that side', () => {
    expect(shadowStrokes('rgb(38, 38, 38) 0px -1px 0px 0px inset')).toEqual([{ side: 'bottom', width: 1, color: 'rgb(38, 38, 38)', inset: true }])
    expect(shadowStrokes('rgb(38, 38, 38) 0px 1px 0px 0px inset')).toEqual([{ side: 'top', width: 1, color: 'rgb(38, 38, 38)', inset: true }])
    expect(shadowStrokes('rgb(38, 38, 38) 0px 1px 0px 0px')).toEqual([{ side: 'bottom', width: 1, color: 'rgb(38, 38, 38)', inset: false }])
    expect(shadowStrokes('rgba(1, 2, 3, 0.5) -2px 0px 0px 0px inset')).toEqual([{ side: 'right', width: 2, color: 'rgba(1, 2, 3, 0.5)', inset: true }])
  })
  it('finds the stroke among several shadows, commas inside a colour kept', () => {
    expect(shadowStrokes('rgba(0, 0, 0, 0.4) 0px 4px 12px 0px, rgb(64, 64, 64) 0px -1px 0px 0px inset').map((s) => s.side)).toEqual(['bottom'])
  })
  it('ignores none, a ring all round, a blurred shadow, a transparent one and a wide offset', () => {
    expect(shadowStrokes('none')).toEqual([])
    expect(shadowStrokes('rgb(255, 255, 255) 0px 0px 0px 2px')).toEqual([])
    expect(shadowStrokes('rgba(0, 0, 0, 0.4) 0px 1px 3px 0px')).toEqual([])
    expect(shadowStrokes('rgba(0, 0, 0, 0) 0px -1px 0px 0px inset')).toEqual([])
    expect(shadowStrokes('rgb(0, 0, 0) 0px 8px 0px 0px')).toEqual([])
    expect(shadowStrokes('rgb(0, 0, 0) 1px 1px 0px 0px')).toEqual([])
  })
})

describe('dividerOf', () => {
  const none = { side: 'top', width: 0, style: 'none', color: 'rgb(0, 0, 0)' }
  const sides = (/** @type {string[]} */ on, color = 'rgb(64, 64, 64)') =>
    ['top', 'right', 'bottom', 'left'].map((side) => (on.includes(side) ? { side, width: 1, style: 'solid', color } : { ...none, side }))
  const plain = { width: 300, height: 40, borders: sides([]), background: 'rgba(0, 0, 0, 0)', boxShadow: 'none' }
  it('finds nothing on a plain box or a box outlined all round', () => {
    expect(dividerOf(plain)).toEqual([])
    expect(dividerOf({ ...plain, borders: sides(['top', 'right', 'bottom', 'left']) })).toEqual([])
  })
  it('finds a border on one to three sides, unless it is transparent', () => {
    expect(dividerOf({ ...plain, borders: sides(['bottom']) })).toEqual([{ kind: 'rule', sides: 'bottom', width: 1, length: 300 }])
    expect(dividerOf({ ...plain, borders: sides(['left']) })).toEqual([{ kind: 'rule', sides: 'left', width: 1, length: 40 }])
    expect(dividerOf({ ...plain, borders: sides(['bottom'], 'rgba(0, 0, 0, 0)') })).toEqual([])
    expect(dividerOf({ ...plain, borders: sides(['bottom'], 'transparent') })).toEqual([])
  })
  it('finds a separator with a fill, and a thin filled strip that is no separator', () => {
    expect(dividerOf({ ...plain, separator: true, height: 1, background: 'rgb(38, 38, 38)' })).toEqual([{ kind: 'separator', sides: 'across', width: 1, length: 300 }])
    expect(dividerOf({ ...plain, height: 1, background: 'rgb(38, 38, 38)' })).toEqual([{ kind: 'strip', sides: 'across', width: 1, length: 300 }])
    expect(dividerOf({ ...plain, width: 2, height: 80, background: 'rgb(38, 38, 38)' })).toEqual([{ kind: 'strip', sides: 'down', width: 2, length: 80 }])
  })
  it('does not count a short mark, a thick block or an unfilled strip', () => {
    expect(dividerOf({ ...plain, width: 12, height: 1, background: 'rgb(38, 38, 38)' })).toEqual([])
    expect(dividerOf({ ...plain, height: 3, background: 'rgb(38, 38, 38)' })).toEqual([])
    expect(dividerOf({ ...plain, height: 1 })).toEqual([])
  })
  it('finds a hard one-sided shadow', () => {
    expect(dividerOf({ ...plain, boxShadow: 'rgb(38, 38, 38) 0px -1px 0px 0px inset' })).toEqual([{ kind: 'shadow', sides: 'bottom', width: 1, length: 300 }])
  })
})
