import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { compareOf, type CompareModel } from '../../domain/explorer/compare'
import { readExplorer, resolveScenario, type ViewId } from '../../domain/explorer/state'
import { serverPower } from '../../domain/server-power'
import { CompareGroup } from './compare-group'

// Compare (structure doc; decisions Q4, Q2; D20, D21): the three views as boxed radio rows, and under "vs RTX PRO
// 6000" the count shortcuts and one count row per side; under "Across releases" the RNGD row alone. Drawn from a
// resolved CompareModel; clicks are made by calling the callbacks the kit's RadioGroup and ToggleGroups were given.

const kit = vi.hoisted(() => ({ radios: [] as ((v: string) => void)[], toggles: [] as ((v: string) => void)[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    RadioGroup: (props: Parameters<typeof real.RadioGroup>[0]) => {
      if (props.onValueChange) kit.radios.push(props.onValueChange)
      return createElement(real.RadioGroup, props)
    },
    ToggleGroup: (props: Parameters<typeof real.ToggleGroup>[0]) => {
      const f = (props as { onValueChange?: (v: string) => void }).onValueChange
      if (f) kit.toggles.push(f)
      return createElement(real.ToggleGroup, props)
    },
  }
})
beforeEach(() => {
  kit.radios = []
  kit.toggles = []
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
  return [...html.matchAll(/<div data-slot="toggle-group" role="radiogroup"([^>]*)>(.*?)<\/div>/g)].map((m) => {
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
const radios = (html: string) =>
  [...html.matchAll(/<input [^>]*type="radio"[^>]*>/g)].map((m) => ({
    value: /value="([^"]+)"/.exec(m[0])?.[1],
    checked: /\schecked=""/.test(m[0]),
    at: m.index ?? 0,
    name: (/aria-labelledby="([^"]+)"/.exec(m[0])?.[1] ?? '').split(' ').map((id) => new RegExp(`id="${id}"[^>]*>([^<]+)<`).exec(html)?.[1]),
  }))

describe('CompareGroup', () => {
  it('the three views, in order, as one named radio group of boxed rows, the view shown checked', () => {
    const html = draw('vs', compareFor({}))
    expect(html).toMatch(/role="radiogroup"[^>]*aria-label="View"|aria-label="View"[^>]*role="radiogroup"/)
    const r = radios(html)
    expect(r.map((x) => x.value)).toEqual(['vs', 'releases', 'runs'])
    expect(r.map((x) => x.checked)).toEqual([true, false, false])
    // Each radio is named by its row's title; the row is an outline Item drawn as a label (decisions Q4).
    expect(r.map((x) => x.name[0])).toEqual(['vs RTX PRO 6000', 'Across releases', 'Pick runs…'])
    expect(html.match(/<label [^>]*class="ui-item[^"]*"[^>]*data-variant="outline"|<label [^>]*data-variant="outline"[^>]*class="ui-item/g)?.length).toBe(3)
  })

  it('under "vs RTX PRO 6000": the shortcuts, then RNGD and RTX PRO 6000, between that row and "Across releases"', () => {
    const html = draw('vs', compareFor({}))
    const [vs, releases] = radios(html)
    const r = rows(html)
    expect(r.map((x) => x.label)).toEqual(['Device counts', 'RNGD', 'RTX PRO 6000'])
    for (const x of r) {
      expect(x.at).toBeGreaterThan(vs!.at)
      expect(x.at).toBeLessThan(releases!.at)
    }
    expect(r[0]!.chips.map((c) => [c.text, c.pressed])).toEqual([['Same count', true], ['Best per side · TPS/kW', false]])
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

  it('under "Across releases": the RNGD row alone, under that row (the count carries over)', () => {
    const html = draw('releases', compareFor({ view: 'releases' }))
    const [, releases, runs] = radios(html)
    const r = rows(html)
    expect(r.map((x) => x.label)).toEqual(['RNGD'])
    expect(r[0]!.at).toBeGreaterThan(releases!.at)
    expect(r[0]!.at).toBeLessThan(runs!.at)
    expect(r[0]!.chips.find((c) => c.pressed)?.text).toBe('×4')
  })

  it('under "Pick runs…": no count rows; and no count rows where there is nothing to compare', () => {
    expect(rows(draw('runs', compareFor({ view: 'runs' })))).toEqual([])
    expect(rows(draw('vs', undefined))).toEqual([])
    expect(radios(draw('vs', undefined)).length).toBe(3)
  })

  it('the run list under "Pick runs…" when it is chosen: after its row’s label, never inside it, and inside no label (Codex 19)', () => {
    const list = <div data-run-list="">LIST</div>
    const html = renderToStaticMarkup(<CompareGroup view="runs" compare={compareFor({ view: 'runs' })} {...NOOP} runList={list} />)
    const at = html.indexOf('data-run-list')
    const runsLabel = html.lastIndexOf('<label', at)
    expect(at).toBeGreaterThan(0)
    // The last label before the list is the "Pick runs…" row's, and it closes before the list starts.
    expect(html.slice(runsLabel, at)).toContain('value="runs"')
    expect(html.slice(runsLabel, at)).toContain('</label>')
    expect(html.slice(at).includes('</label>')).toBe(false)
    // Under another view, no list; and with nothing to compare, the list still shows under its row.
    expect(renderToStaticMarkup(<CompareGroup view="vs" compare={compareFor({})} {...NOOP} runList={list} />)).not.toContain('data-run-list')
    expect(renderToStaticMarkup(<CompareGroup view="runs" compare={undefined} {...NOOP} runList={list} />)).toContain('data-run-list')
  })

  it('reports a view, a shortcut click as sent (Codex 17: "" for the active one) and a count click with its side', () => {
    const onView = vi.fn()
    const onShortcut = vi.fn()
    const onCount = vi.fn()
    draw('vs', compareFor({}), { onView, onShortcut, onCount })
    kit.radios[0]!('releases')
    kit.radios[0]!('nope')
    expect(onView.mock.calls).toEqual([['releases']])
    const [shortcuts, rngd, rtx] = kit.toggles
    shortcuts!('')
    shortcuts!('best')
    expect(onShortcut.mock.calls).toEqual([[''], ['best']])
    rngd!('8')
    rtx!('1')
    // A disabled chip is never reported (ChipRow), nor "" from a count row.
    rngd!('2')
    rtx!('')
    expect(onCount.mock.calls).toEqual([['rngd', '8'], ['rtx', '1']])
  })

  // Chart controls placement, option A (14 Dec): the text-only run moved into Compare, on Image + text.
  it('`after` (the text-only run on Image + text): drawn after the views and their counts, outside the views\' group; none, nothing', () => {
    const h = renderToStaticMarkup(<CompareGroup view="vs" compare={compareFor({})} {...NOOP} after={<p>AFTER</p>} />)
    const group = h.lastIndexOf('</div>', h.indexOf('<p>AFTER</p>'))
    expect(h.indexOf('<p>AFTER</p>')).toBeGreaterThan(h.indexOf('Pick runs…'))
    expect(h.indexOf('<p>AFTER</p>')).toBeGreaterThan(h.lastIndexOf('role="radiogroup"'))
    // The views' RadioGroup closes before it: the select is no radio row's sibling inside the group.
    expect(h.slice(0, h.indexOf('<p>AFTER</p>'))).toMatch(/<\/div>$/)
    expect(group).toBeGreaterThan(0)
    expect(draw('vs', compareFor({}))).not.toContain('AFTER')
  })
})
