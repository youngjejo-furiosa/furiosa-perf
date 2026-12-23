import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { compareOf, type CompareModel } from '../../domain/explorer/compare'
import { readExplorer, resolveScenario, type ViewId } from '../../domain/explorer/state'
import { serverPower } from '../../domain/server-power'
import { CompareGroup, VIEW_ROWS, viewByArrow } from './compare-group'

// Compare (structure doc; decisions Q4, Q2; D20, D21; layout B2, L8): the three views as one vertical switch, and the
// chosen view's settings in one place under it: under "vs RTX PRO 6000" the count shortcuts and one count row per
// side; under "Across releases" the RNGD row alone; under "Pick runs…" the run list. Drawn from a resolved
// CompareModel; clicks and keys are made by calling the callbacks the kit's ToggleGroups were given.

// Every ToggleGroup's callbacks, in order, with the name it was given: the view switch is the one named "View".
type ToggleProps = { 'aria-label'?: string; onValueChange?: (v: string) => void; onKeyDown?: (e: unknown) => void }
const kit = vi.hoisted(() => ({ toggles: [] as ((v: string) => void)[], view: undefined as ToggleProps | undefined }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    ToggleGroup: (props: Parameters<typeof real.ToggleGroup>[0]) => {
      const p = props as ToggleProps
      if (p['aria-label'] === 'View') kit.view = p
      else if (p.onValueChange) kit.toggles.push(p.onValueChange)
      return createElement(real.ToggleGroup, props)
    },
  }
})
beforeEach(() => {
  kit.toggles = []
  kit.view = undefined
})

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const CTX = { serverPower: serverPower({}), scale: 'measured' as const }
const compareFor = (settings: Record<string, string>): CompareModel | undefined => {
  const a = readExplorer(settings)
  return compareOf(INDEX, resolveScenario(INDEX, FEATURED, a), a, undefined, CTX)
}
const NOOP = { onView() {}, onShortcut() {}, onCount() {} }
const draw = (view: ViewId, compare: CompareModel | undefined, handlers: Partial<typeof NOOP> = {}) =>
  renderToStaticMarkup(<CompareGroup view={view} compare={compare} {...NOOP} {...handlers} />)

// The chip rows of the markup, in order: their label and their chips.
function rows(html: string) {
  const labels = new Map([...html.matchAll(/<label [^>]*id="([^"]+)"[^>]*>([^<]+)<\/label>/g)].map((m) => [m[1], m[2]]))
  return [...html.matchAll(/<div data-slot="toggle-group" role="radiogroup"([^>]*aria-labelledby[^>]*)>(.*?)<\/div>/g)].map((m) => {
    const attrs = m[1] ?? ''
    const label = labels.get(/aria-labelledby="([^"]+)"/.exec(attrs)?.[1] ?? '')
    const noteId = /aria-describedby="([^"]+)"/.exec(attrs)?.[1]
    const note = noteId ? new RegExp(`<p [^>]*id="${noteId}"[^>]*>(.*?)</p>`).exec(html)?.[1] : undefined
    const chips = [...(m[2] ?? '').matchAll(/<button ([^>]*)>([^<]*)<\/button>/g)].map((c) => ({
      text: c[2],
      pressed: /aria-checked="true"/.test(c[1] ?? ''),
      disabled: /\sdisabled=""/.test(c[1] ?? ''),
    }))
    return { label, note, chips, at: m.index ?? 0 }
  })
}
// The view switch: its opening tag, its segments (value, checked, where, words, a description if any) and where it
// closes.
function viewSwitch(html: string) {
  const open = /<div data-slot="toggle-group" role="radiogroup" aria-label="View"[^>]*>/.exec(html)
  const at = open?.index ?? -1
  const closes = at < 0 ? -1 : html.indexOf('</div>', at)
  const radios = [...html.slice(at, closes).matchAll(/<button ([^>]*)>([^<]*)<\/button>/g)].map((m) => ({
    value: /data-value="([^"]+)"/.exec(m[1] ?? '')?.[1],
    role: /role="([^"]+)"/.exec(m[1] ?? '')?.[1],
    checked: /aria-checked="true"/.test(m[1] ?? ''),
    tabStop: /tabindex="0"/.test(m[1] ?? ''),
    described: /aria-describedby=/.test(m[1] ?? ''),
    name: m[2],
  }))
  return { tag: open?.[0] ?? '', at, closes, radios }
}

describe('CompareGroup', () => {
  it('the three views, in order, as one named vertical switch (L8): a single outline ToggleGroup, full width, the view shown checked', () => {
    const html = draw('vs', compareFor({}))
    const sw = viewSwitch(html)
    expect(sw.at).toBeGreaterThanOrEqual(0)
    expect(sw.tag).toContain('data-orientation="vertical"')
    expect(sw.tag).toContain('data-variant="outline"')
    expect(sw.tag).toContain('data-full-width="true"')
    expect(sw.radios.map((x) => x.value)).toEqual(['vs', 'releases', 'runs'])
    expect(sw.radios.every((x) => x.role === 'radio')).toBe(true)
    expect(sw.radios.map((x) => x.checked)).toEqual([true, false, false])
    // One tab stop, the chosen view: Tab enters the group once and leaves it.
    expect(sw.radios.map((x) => x.tabStop)).toEqual([true, false, false])
    // Each segment is named by its words: the view's title, one line (the second lines are gone, L8).
    expect(sw.radios.map((x) => x.name)).toEqual(['vs RTX PRO 6000', 'Across releases', 'Pick runs…'])
    expect(sw.radios.some((x) => x.described)).toBe(false)
    expect(Object.values(VIEW_ROWS).every((v) => Object.keys(v).join() === 'title')).toBe(true)
    // No list rows: one visible choice among a few is a single ToggleGroup, never Item rows (the kit's guide).
    expect(html).not.toMatch(/class="ui-item\b/)
    for (const view of ['releases', 'runs'] as const)
      expect(viewSwitch(draw(view, compareFor({ view }))).radios.map((x) => x.checked)).toEqual(['vs', 'releases', 'runs'].map((v) => v === view))
  })

  it('the chosen view\'s settings sit in one place: after the switch, outside it, in every view (L8)', () => {
    const list = <div data-run-list="">LIST</div>
    for (const view of ['vs', 'releases', 'runs'] as const) {
      const html = renderToStaticMarkup(<CompareGroup view={view} compare={compareFor({ view })} {...NOOP} runList={list} after={<p>AFTER</p>} />)
      const sw = viewSwitch(html)
      const settings = html.indexOf('<div class="compare-group-settings">')
      // The switch closes after its three segments, and nothing but the segments is inside it.
      expect(sw.radios.length).toBe(3)
      expect(html.slice(sw.at + sw.tag.length, sw.closes)).not.toMatch(/data-slot="toggle-group"|data-run-list|AFTER|<div|<label/)
      // The settings box follows the switch straight away, as the switch's sibling, then the text-only run.
      expect(settings).toBeGreaterThan(sw.closes)
      expect(html.slice(sw.closes + '</div>'.length, settings)).toBe('')
      expect(html.indexOf('<p>AFTER</p>')).toBeGreaterThan(settings)
      expect(html.slice(settings)).toContain(view === 'runs' ? 'data-run-list' : 'toggle-group')
    }
    // With nothing to show under the view (no model or shape), no empty settings box.
    expect(draw('vs', undefined)).not.toContain('compare-group-settings')
  })

  it('under "vs RTX PRO 6000": the shortcuts, then RNGD and RTX PRO 6000, under the switch', () => {
    const html = draw('vs', compareFor({}))
    const r = rows(html)
    expect(r.map((x) => x.label)).toEqual(['Device counts', 'RNGD', 'RTX PRO 6000'])
    for (const x of r) expect(x.at).toBeGreaterThan(viewSwitch(html).closes)
    expect(r[0]!.chips.map((c) => [c.text, c.pressed])).toEqual([['Same count', true], ['Best count by TPS per kW', false]])
  })

  it('every count of the task on both rows; the drawn ones pressed; one a side lacks disabled, with its reason (D20)', () => {
    const html = draw('vs', compareFor({}))
    const [, rngd, rtx] = rows(html)
    expect(rngd!.chips.map((c) => c.text)).toEqual(['×1', '×2', '×4', '×8'])
    expect(rngd!.chips.map((c) => c.pressed)).toEqual([false, false, true, false])
    expect(rngd!.chips.map((c) => c.disabled)).toEqual([true, true, false, false])
    expect(rngd!.note).toBe('No run at ×1 or ×2 for this model and shape')
    expect(rtx!.chips.map((c) => c.pressed)).toEqual([false, true, false, false])
    expect(rtx!.chips.map((c) => c.disabled)).toEqual([false, false, true, true])
    // The reason, then why the count drawn is not RNGD's (D21), each on its own line; "No run at ×4" is said once.
    expect(rtx!.note).toBe('No run at ×4 or ×8 for this model and shape<br/>The closest to ×4 is ×2')
    expect(rtx!.note?.match(/No run at ×4/g)).toHaveLength(1)
  })

  it('a hand pick leaves neither shortcut pressed and presses the counts picked', () => {
    const html = draw('vs', compareFor({ counts: 'hand', rn: '8', gn: '1' }))
    const [shortcuts, rngd, rtx] = rows(html)
    expect(shortcuts!.chips.map((c) => c.pressed)).toEqual([false, false])
    expect(rngd!.chips.find((c) => c.pressed)?.text).toBe('×8')
    expect(rtx!.chips.find((c) => c.pressed)?.text).toBe('×1')
  })

  it('Best per side pressed; while its files load no count is pressed', () => {
    const html = draw('vs', compareFor({ counts: 'best' }))
    const [shortcuts, rngd, rtx] = rows(html)
    expect(shortcuts!.chips.map((c) => c.pressed)).toEqual([false, true])
    expect([...rngd!.chips, ...rtx!.chips].some((c) => c.pressed)).toBe(false)
  })

  it('under "Across releases": the RNGD row alone, under the switch (the count carries over)', () => {
    const html = draw('releases', compareFor({ view: 'releases' }))
    const r = rows(html)
    expect(r.map((x) => x.label)).toEqual(['RNGD'])
    expect(r[0]!.at).toBeGreaterThan(viewSwitch(html).closes)
    expect(r[0]!.chips.find((c) => c.pressed)?.text).toBe('×4')
  })

  it('under "Pick runs…": no count rows; and no count rows where there is nothing to compare', () => {
    expect(rows(draw('runs', compareFor({ view: 'runs' })))).toEqual([])
    expect(rows(draw('vs', undefined))).toEqual([])
    expect(viewSwitch(draw('vs', undefined)).radios.length).toBe(3)
  })

  it('the run list under the switch when "Pick runs…" is chosen, inside no label (Codex 19)', () => {
    const list = <div data-run-list="">LIST</div>
    const html = renderToStaticMarkup(<CompareGroup view="runs" compare={compareFor({ view: 'runs' })} {...NOOP} runList={list} />)
    const at = html.indexOf('data-run-list')
    expect(at).toBeGreaterThan(viewSwitch(html).closes)
    // No label holds the list: every label before it has closed.
    expect(html.slice(0, at).split('<label').length).toBe(html.slice(0, at).split('</label>').length)
    // Under another view, no list; and with nothing to compare, the list still shows under the switch.
    expect(renderToStaticMarkup(<CompareGroup view="vs" compare={compareFor({})} {...NOOP} runList={list} />)).not.toContain('data-run-list')
    expect(renderToStaticMarkup(<CompareGroup view="runs" compare={undefined} {...NOOP} runList={list} />)).toContain('data-run-list')
  })

  it('reports a view as the switch sends it; never an empty selection or a value that is no view (Codex #3)', () => {
    const onView = vi.fn()
    draw('runs', compareFor({ view: 'runs' }), { onView })
    // Pressing the chosen segment again: the kit sends "", and nothing is reported, so the ticked runs stay.
    kit.view!.onValueChange!('')
    kit.view!.onValueChange!('nope')
    kit.view!.onValueChange!('vs')
    expect(onView.mock.calls).toEqual([['vs']])
    // Every view, chosen from another, is reported as itself.
    for (const [from, to] of [['vs', 'releases'], ['releases', 'runs'], ['runs', 'vs'], ['vs', 'runs']] as const) {
      const each = vi.fn()
      draw(from, compareFor({ view: from }), { onView: each })
      kit.view!.onValueChange!(to)
      expect(each.mock.calls).toEqual([[to]])
    }
  })

  it('a shortcut click as sent (Codex 17: "" for the active one) and a count click with its side', () => {
    const onShortcut = vi.fn()
    const onCount = vi.fn()
    draw('vs', compareFor({}), { onShortcut, onCount })
    const [shortcuts, rngd, rtx] = kit.toggles
    shortcuts!('')
    shortcuts!('best')
    expect(onShortcut.mock.calls).toEqual([[''], ['best']])
    rngd!('8')
    rtx!('1')
    // A disabled chip is never reported (ChipRow).
    rngd!('2')
    expect(onCount.mock.calls).toEqual([['rngd', '8'], ['rtx', '1']])
    // The count shown, pressed again: the kit sends "", and the row reports the count, a pick like any other.
    rtx!('')
    expect(onCount.mock.calls.at(-1)).toEqual(['rtx', '2'])
    // While Best per side waits for its scores no count is shown, so "" reports nothing.
    const waiting = vi.fn()
    draw('vs', compareFor({ counts: 'best' }), { onCount: waiting })
    kit.toggles.at(-1)!('')
    kit.toggles.at(-2)!('')
    expect(waiting).not.toHaveBeenCalled()
  })

  it('viewByArrow: the four arrows step through the views in order and wrap, as a radio group\'s do; other keys none', () => {
    expect((['vs', 'releases', 'runs'] as const).map((v) => [viewByArrow('ArrowDown', v), viewByArrow('ArrowRight', v)])).toEqual([
      ['releases', 'releases'],
      ['runs', 'runs'],
      ['vs', 'vs'],
    ])
    expect((['vs', 'releases', 'runs'] as const).map((v) => [viewByArrow('ArrowUp', v), viewByArrow('ArrowLeft', v)])).toEqual([
      ['runs', 'runs'],
      ['vs', 'vs'],
      ['releases', 'releases'],
    ])
    for (const key of ['Tab', 'Enter', ' ', 'Home', 'End', 'a']) expect(viewByArrow(key, 'vs')).toBeUndefined()
  })

  // The keys as the switch's group hears them, before the kit's own handler (which then only moves focus, and only if
  // the key was not taken). A fake event: the item focused, the group, and what was done with the key.
  const keyOn = (key: string, focused: string, extra: Record<string, unknown> = {}) => {
    const items = new Map(['vs', 'releases', 'runs'].map((v) => [v, { dataset: { value: v }, focus: vi.fn() }]))
    const item = items.get(focused)!
    const e = {
      key,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      nativeEvent: { isComposing: false, keyCode: 0 },
      target: { closest: () => item },
      currentTarget: { querySelector: (sel: string) => items.get(/data-value="([^"]+)"/.exec(sel)?.[1] ?? '') ?? null },
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      ...extra,
    }
    kit.view!.onKeyDown!(e)
    return { e, focused: [...items].filter(([, i]) => i.focus.mock.calls.length).map(([v]) => v) }
  }

  it('an arrow selects the view it moves to (Codex #2): reported once, focus moved there, the key taken from the kit', () => {
    const onView = vi.fn()
    draw('vs', compareFor({}), { onView })
    const down = keyOn('ArrowDown', 'vs')
    expect(down.focused).toEqual(['releases'])
    expect(down.e.preventDefault).toHaveBeenCalled()
    expect(down.e.stopPropagation).toHaveBeenCalled()
    const up = keyOn('ArrowUp', 'vs')
    expect(up.focused).toEqual(['runs'])
    keyOn('ArrowRight', 'vs')
    keyOn('ArrowLeft', 'vs')
    expect(onView.mock.calls).toEqual([['releases'], ['runs'], ['releases'], ['runs']])
  })

  it('a key that is no arrow, a chord, or a key mid IME composition is left alone: nothing reported, nothing taken', () => {
    const onView = vi.fn()
    draw('vs', compareFor({}), { onView })
    for (const k of [
      keyOn('Tab', 'vs'),
      keyOn(' ', 'vs'),
      keyOn('ArrowDown', 'vs', { metaKey: true }),
      keyOn('ArrowDown', 'vs', { altKey: true }),
      keyOn('ArrowDown', 'vs', { nativeEvent: { isComposing: true, keyCode: 229 } }),
    ]) {
      expect(k.focused).toEqual([])
      expect(k.e.preventDefault).not.toHaveBeenCalled()
    }
    expect(onView).not.toHaveBeenCalled()
  })

  // Chart controls placement, option A (14 Dec): the text-only run moved into Compare, on Image + text.
  it('`after` (the text-only run on Image + text): drawn after the switch and the settings, outside the switch; none, nothing', () => {
    const h = renderToStaticMarkup(<CompareGroup view="vs" compare={compareFor({})} {...NOOP} after={<p>AFTER</p>} />)
    expect(h.indexOf('<p>AFTER</p>')).toBeGreaterThan(viewSwitch(h).closes)
    expect(h.indexOf('<p>AFTER</p>')).toBeGreaterThan(h.lastIndexOf('compare-group-counts'))
    expect(draw('vs', compareFor({}))).not.toContain('AFTER')
  })

  it('the whole group is one stack at the column\'s 24 px: switch, settings, then the text-only run (L8)', () => {
    const h = renderToStaticMarkup(<CompareGroup view="vs" compare={compareFor({})} {...NOOP} after={<p>AFTER</p>} />)
    expect(h).toMatch(/^<div data-slot="field-group" class="ui-field-group control-groups-fields compare-group">/)
  })
})
