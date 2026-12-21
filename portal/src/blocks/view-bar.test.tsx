import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SelectItem } from '@furiosa-ai/ui-kit/components'
import type { SelectControl } from '../domain/controls'
import { ViewBar, ViewBarChips, ViewBarControl, ViewBarMenu, ViewBarSelect, ViewBarSwitch, type ViewBarMenuGroup } from './view-bar'

// The view bar (chart controls placement, option A; 14 Dec): the kit's Toolbar pattern on a result panel. One row
// named as a toolbar, its controls in the order given and its actions at the far end; each control labelled beside
// it; "More" a kit menu of radio groups, a group that does not apply disabled with its reason describing each item.
// A choice is made by calling what the kit's control was given.

const kit = vi.hoisted(() => ({ toggles: [] as ((v: string) => void)[], selects: [] as ((v: string) => void)[], radios: [] as ((v: string) => void)[], switches: [] as ((v: boolean) => void)[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    ToggleGroup: (props: Parameters<typeof real.ToggleGroup>[0]) => {
      const f = (props as { onValueChange?: (v: string) => void }).onValueChange
      if (f) kit.toggles.push(f)
      return createElement(real.ToggleGroup, props)
    },
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
    DropdownMenuRadioGroup: (props: Parameters<typeof real.DropdownMenuRadioGroup>[0]) => {
      if (props.onValueChange) kit.radios.push(props.onValueChange)
      return createElement(real.DropdownMenuRadioGroup, props)
    },
    Switch: (props: Parameters<typeof real.Switch>[0]) => {
      if (props.onCheckedChange) kit.switches.push(props.onCheckedChange)
      return createElement(real.Switch, props)
    },
  }
})
beforeEach(() => {
  kit.toggles = []
  kit.selects = []
  kit.radios = []
  kit.switches = []
})

const SCALE: ViewBarMenuGroup = {
  key: 'scale',
  label: 'Scale',
  choices: [
    { value: 'measured', label: 'As measured' },
    { value: '8card', label: 'Per 8-card server' },
  ],
  value: 'measured',
}
const OFF = 'Does not apply: used with Output TPS, Total TPS and Power'
const menuItems = (h: string) =>
  [...h.matchAll(/<div[^>]*role="menuitemradio"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => ({
    text: m[1],
    checked: /aria-checked="true"/.test(m[0]),
    disabled: /aria-disabled="true"/.test(m[0]),
    describedBy: /aria-describedby="([^"]+)"/.exec(m[0])?.[1],
  }))

describe('ViewBar', () => {
  it('one row named as a toolbar (the kit pattern), wrapping, its controls lined up on their bottom edge, in order, the actions last', () => {
    const h = renderToStaticMarkup(
      <ViewBar label="Chart controls" end={<span>END</span>}>
        <span>ONE</span>
        <span>TWO</span>
      </ViewBar>,
    )
    expect(h).toMatch(/^<div [^>]*role="toolbar"/)
    expect(h).toMatch(/^<div [^>]*aria-label="Chart controls"/)
    // The kit's Stack: one row that wraps, the controls its own children (no inner group, so a line is never left
    // with the actions alone because the group took a whole line), aligned at the end (labels above controls).
    expect(h).toMatch(/^<div [^>]*data-direction="row"/)
    expect(h).toMatch(/^<div [^>]*data-wrap=""/)
    expect(h).toMatch(/^<div [^>]*data-align="end"/)
    expect(h).toMatch(/^<div [^>]*><span>ONE<\/span><span>TWO<\/span><div class="view-bar-end"><span>END<\/span><\/div><\/div>$/)
  })
  it('no actions: nothing after the controls', () => {
    const h = renderToStaticMarkup(<ViewBar label="View">x</ViewBar>)
    expect(h).not.toContain('view-bar-end')
  })
})

describe('ViewBarChips', () => {
  it('the label above the chips, the value pressed; a choice reports its value, never "" from the chips', () => {
    const onChange = vi.fn()
    const h = renderToStaticMarkup(
      <ViewBarChips label="Y scale" options={[{ value: 'linear', label: 'Linear' }, { value: 'log', label: 'Log' }]} value="log" onChange={onChange} />,
    )
    expect(h).toMatch(/^<div class="view-bar-item"><div data-slot="field" class="ui-field" data-orientation="vertical">/)
    const label = /<label [^>]*id="([^"]+)"[^>]*>Y scale<\/label>/.exec(h)?.[1]
    expect(h).toMatch(new RegExp(`role="radiogroup"[^>]*aria-labelledby="${label}"|aria-labelledby="${label}"[^>]*role="radiogroup"`))
    const chips = [...h.matchAll(/aria-checked="(true|false)"[^>]*>([^<]+)</g)].map((m) => [m[2], m[1] === 'true'])
    expect(chips).toEqual([['Linear', false], ['Log', true]])
    kit.toggles[0]!('linear')
    kit.toggles[0]!('')
    expect(onChange.mock.calls).toEqual([['linear']])
  })
  it('disabled with a reason: every chip off, the value still pressed, the reason describing the group', () => {
    const onChange = vi.fn()
    const h = renderToStaticMarkup(
      <ViewBarChips label="Show" options={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }]} value="b" disabled reason="Not here" onChange={onChange} />,
    )
    const note = /<p [^>]*id="([^"]+)"[^>]*>Not here<\/p>/.exec(h)?.[1]
    expect(note).toBeTruthy()
    expect(h).toMatch(new RegExp(`aria-describedby="${note}"`))
    expect([...h.matchAll(/role="radio"[^>]*/g)].every((m) => /\sdisabled=""/.test(m[0]))).toBe(true)
    kit.toggles[0]!('a')
    expect(onChange).not.toHaveBeenCalled()
  })
})

// ViewBarSwitch (feedback round 1, F27): an on/off choice on a bar is the kit's Switch at its default size, its label
// above it as every label on the bar, tied with htmlFor, so the label names it and a press on the words flips it. No
// "Off" or "On" is written: the switch's role says which. It sits at the start of a box as tall as the bar's other
// controls (view-bar-switch, view-bar.css), centred in that height.
describe('ViewBarSwitch', () => {
  const draw = (props: Partial<Parameters<typeof ViewBarSwitch>[0]> = {}) =>
    renderToStaticMarkup(<ViewBarSwitch label="Rack chart" checked={false} onCheckedChange={() => {}} {...props} />)
  const switchTag = (h: string) => /<button [^>]*role="switch"[^>]*>/.exec(h)?.[0] ?? ''

  it('a labelled Field: the label above, tied by htmlFor to the kit Switch, in a box of its own', () => {
    const h = draw()
    expect(h).toMatch(/^<div data-slot="field" class="ui-field view-bar-item" data-orientation="vertical"><label [^>]*>Rack chart<\/label><div class="view-bar-switch"><button /)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Rack chart<\/label>/.exec(h)?.[1]
    expect(id).toBeTruthy()
    expect(switchTag(h)).toMatch(new RegExp(`\\sid="${id}"`))
    expect(switchTag(h)).toMatch(/class="ui-switch"/)
    // The kit's default size (30 × 16 px), not sm.
    expect(switchTag(h)).toMatch(/data-size="default"/)
    // One switch, and no chips or radios.
    expect(h.match(/role="switch"/g)?.length).toBe(1)
    expect(h).not.toMatch(/role="radio|radiogroup/)
  })
  it('its state in aria-checked, and no "Off" or "On" written', () => {
    expect(switchTag(draw())).toMatch(/aria-checked="false"/)
    expect(switchTag(draw({ checked: true }))).toMatch(/aria-checked="true"/)
    for (const h of [draw(), draw({ checked: true })]) expect(h.replace(/<[^>]+>/g, '')).toBe('Rack chart')
  })
  it('a flip reports the next state, as the kit gives it', () => {
    const onCheckedChange = vi.fn()
    draw({ onCheckedChange })
    kit.switches[0]!(true)
    kit.switches[0]!(false)
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]])
  })
  it('disabled with a reason: the switch disabled, its state kept, the reason under it describing it; a flip reports nothing', () => {
    const onCheckedChange = vi.fn()
    const h = draw({ checked: true, disabled: true, reason: 'Not here', onCheckedChange })
    const note = /<p [^>]*id="([^"]+)"[^>]*>Not here<\/p>/.exec(h)?.[1]
    expect(note).toBeTruthy()
    expect(switchTag(h)).toMatch(new RegExp(`aria-describedby="${note}"`))
    expect(switchTag(h)).toMatch(/\sdisabled=""/)
    expect(switchTag(h)).toMatch(/aria-checked="true"/)
    kit.switches[0]!(false)
    expect(onCheckedChange).not.toHaveBeenCalled()
  })
})

describe('ViewBarSelect', () => {
  it('the label above the kit Select, naming its trigger and its list; a choice reports the value', () => {
    const onValueChange = vi.fn()
    const h = renderToStaticMarkup(
      <ViewBarSelect label="Metric" value="b" onValueChange={onValueChange}>
        <SelectItem value="a">A</SelectItem>
        <SelectItem value="b">B</SelectItem>
      </ViewBarSelect>,
    )
    expect(h).toMatch(/^<div data-slot="field" class="ui-field view-bar-item" data-orientation="vertical">/)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Metric<\/label>/.exec(h)?.[1]
    expect(h).toMatch(new RegExp(`<button [^>]*id="${id}"[^>]*class="[^"]*view-bar-select`))
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Metric"|aria-label="Metric"[^>]*role="listbox"/)
    kit.selects[0]!('a')
    expect(onValueChange.mock.calls).toEqual([['a']])
  })
})

// ViewBarControl (slice 7 D122): the shared select on a bar, RNGD vs GPU's private BarSelect lifted for Data and
// Releases. A select control drawn by ViewBarSelect with one kit SelectItem per choice.
describe('ViewBarControl', () => {
  type Key = 'metric' | 'kind'
  const METRIC: SelectControl<Key> = {
    key: 'metric',
    label: 'Metric',
    value: 'b',
    options: [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'B' },
    ],
  }
  const KIND: SelectControl<Key> = {
    key: 'kind',
    label: 'Kind',
    value: '',
    options: [
      { value: '', label: 'All' },
      { value: 'scenario', label: 'scenario' },
    ],
  }
  const options = (h: string) =>
    [...h.matchAll(/<div [^>]*role="option"[^>]*>([^<]*)</g)].map((m) => ({
      value: /data-value="([^"]*)"/.exec(m[0])?.[1],
      text: m[1],
      selected: /aria-selected="true"/.test(m[0]),
    }))
  it('draws exactly what ViewBarSelect with one SelectItem per choice drew (RNGD vs GPU\'s BarSelect), no marker', () => {
    const lifted = renderToStaticMarkup(<ViewBarControl control={METRIC} onChange={() => {}} />)
    const before = renderToStaticMarkup(
      <ViewBarSelect label="Metric" value="b" onValueChange={() => {}}>
        <SelectItem value="a">A</SelectItem>
        <SelectItem value="b">B</SelectItem>
      </ViewBarSelect>,
    )
    expect(lifted).toBe(before)
    expect(lifted).not.toMatch(/data-control/)
  })
  it('marked: the trigger carries the key in data-control, for checks that read controls by key (Data)', () => {
    const h = renderToStaticMarkup(<ViewBarControl control={KIND} marked onChange={() => {}} />)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Kind<\/label>/.exec(h)?.[1]
    expect(h).toMatch(new RegExp(`<button [^>]*data-control="kind"[^>]*id="${id}"[^>]*class="[^"]*view-bar-select`))
  })
  it('an option whose value is \'\' is an option like the rest, and a choice of it reports \'\' with the key', () => {
    const onChange = vi.fn<(key: Key, value: string) => void>()
    const h = renderToStaticMarkup(<ViewBarControl control={KIND} onChange={onChange} />)
    expect(options(h)).toEqual([
      { value: '', text: 'All', selected: true },
      { value: 'scenario', text: 'scenario', selected: false },
    ])
    kit.selects[0]!('scenario')
    kit.selects[0]!('')
    expect(onChange.mock.calls).toEqual([
      ['kind', 'scenario'],
      ['kind', ''],
    ])
  })
  it('nothing to choose: disabled, reading "None", as ControlSelect', () => {
    const h = renderToStaticMarkup(<ViewBarControl control={{ key: 'kind', label: 'Kind', value: '', options: [] }} onChange={() => {}} />)
    expect(h).toMatch(/<button [^>]*disabled=""/)
    expect(h).toMatch(/<span data-placeholder="" data-slot="select-value" class="ui-select-value">None<\/span>/)
  })
  it('with choices it is never disabled and has no placeholder of its own', () => {
    const h = renderToStaticMarkup(<ViewBarControl control={METRIC} onChange={() => {}} />)
    expect(h).not.toMatch(/disabled=""|None|aria-describedby/)
  })
  it('fixed (Releases\' Sort by in the arrows view, slice 6 task 6): disabled on its value, the reason describing the trigger', () => {
    const h = renderToStaticMarkup(<ViewBarControl control={METRIC} fixed="The rows follow B here." onChange={() => {}} />)
    const trigger = /<button [^>]*data-slot="select-trigger"[^>]*>/.exec(h)?.[0] ?? ''
    expect(trigger).toMatch(/disabled=""/)
    const id = /aria-describedby="([^"]+)"/.exec(trigger)?.[1]
    expect(id).toBeDefined()
    expect(h).toMatch(new RegExp(`<span[^>]*id="${id}"[^>]*>The rows follow B here\\.</span>`))
    // The value it is fixed on stays selected (the kit writes its words once mounted: releases-checks.mjs reads them),
    // with no "None" of its own; the options stay as they are.
    expect(h).not.toContain('None')
    expect(options(h)).toEqual([{ value: 'a', text: 'A', selected: false }, { value: 'b', text: 'B', selected: true }])
  })
})

describe('ViewBarMenu', () => {
  it('"More": a menu button with the kit caret and the button classes; each group a label and its choices as radio items', () => {
    const h = renderToStaticMarkup(<ViewBarMenu label="More" groups={[{ ...SCALE, value: '8card' }]} onChoose={() => {}} />)
    expect(h).toMatch(/<button[^>]*data-variant="outline"[^>]*class="ui-dropdown-menu-trigger ui-button"[^>]*>More<span[^>]*ui-dropdown-menu-caret/)
    expect(h).toMatch(/role="menu"[^>]*aria-label="More"|aria-label="More"[^>]*role="menu"/)
    const label = /<div [^>]*id="([^"]+)"[^>]*>Scale<\/div>/.exec(h)?.[1]
    expect(label).toBeTruthy()
    expect(h).toMatch(new RegExp(`role="group"[^>]*aria-labelledby="${label}"|aria-labelledby="${label}"[^>]*role="group"`))
    expect(menuItems(h)).toEqual([
      { text: 'As measured', checked: false, disabled: false, describedBy: undefined },
      { text: 'Per 8-card server', checked: true, disabled: false, describedBy: undefined },
    ])
  })
  it('a group that does not apply: its items disabled, its value still checked, its reason under them describing each', () => {
    const h = renderToStaticMarkup(<ViewBarMenu label="More" groups={[{ ...SCALE, disabled: true, reason: OFF }]} onChoose={() => {}} />)
    const items = menuItems(h)
    expect(items.map((i) => [i.checked, i.disabled])).toEqual([[true, true], [false, true]])
    const id = items[0]!.describedBy
    expect(id).toBeTruthy()
    expect(items[1]!.describedBy).toBe(id)
    expect(h).toMatch(new RegExp(`<div[^>]*id="${id}"[^>]*>${OFF}</div>`))
  })
  it('a choice reports its group and value; the value shown, an unknown value and a group that does not apply report nothing', () => {
    const onChoose = vi.fn()
    renderToStaticMarkup(<ViewBarMenu label="More" groups={[SCALE]} onChoose={onChoose} />)
    kit.radios[0]!('8card')
    kit.radios[0]!('measured')
    kit.radios[0]!('nope')
    expect(onChoose.mock.calls).toEqual([['scale', '8card']])
    const off = vi.fn()
    renderToStaticMarkup(<ViewBarMenu label="More" groups={[{ ...SCALE, disabled: true, reason: OFF }]} onChoose={off} />)
    kit.radios.at(-1)!('8card')
    expect(off).not.toHaveBeenCalled()
  })
  // Codex code review of this change, findings 2 and 7.
  it('every group disabled: the button itself is described by each group\'s name and reason (read on the button before it opens; kit 0.1.3 then focuses the panel, K47)', () => {
    const h = renderToStaticMarkup(<ViewBarMenu label="More" groups={[{ ...SCALE, disabled: true, reason: OFF }]} onChoose={() => {}} />)
    const ids = /<button[^>]*data-slot="dropdown-menu-trigger"[^>]*aria-describedby="([^"]+)"/.exec(h)?.[1]?.split(' ') ?? []
    const text = ids.map((id) => new RegExp(`id="${id}"[^>]*>([^<]*)<`).exec(h)?.[1])
    expect(text).toEqual(['Scale', OFF])
    // A group that can be chosen: the button is not described (focus goes into the menu).
    expect(renderToStaticMarkup(<ViewBarMenu label="More" groups={[SCALE]} onChoose={() => {}} />)).not.toMatch(/dropdown-menu-trigger"[^>]*aria-describedby/)
  })
  it('ids do not come from the groups\' keys: a key with a space, or one ending in "-why", names nothing else', () => {
    const h = renderToStaticMarkup(
      <ViewBarMenu
        label="More"
        groups={[{ ...SCALE, key: 'sort by', label: 'Sort by', disabled: true, reason: 'A' }, { ...SCALE, key: 'sort by-why', label: 'Other' }]}
        onChoose={() => {}}
      />,
    )
    const refs = [...h.matchAll(/aria-(?:labelledby|describedby)="([^"]+)"/g)].flatMap((m) => (m[1] ?? '').split(' '))
    expect(refs.every((r) => !/sort/.test(r))).toBe(true)
    const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
    expect(new Set(ids).size).toBe(ids.length)
    for (const r of refs) expect(ids, r).toContain(r)
  })
})

describe('ViewBarChips, wider than the room', () => {
  it('scrollLabel: the chips in a sideways scroll area of that name', () => {
    const h = renderToStaticMarkup(<ViewBarChips label="Sort by" options={[{ value: 'a', label: 'A' }]} value="a" scrollLabel="Sort by choices" onChange={() => {}} />)
    expect(h).toMatch(/data-slot="scroll-area"[^>]*class="ui-scroll-area chip-row-scroll"/)
    // The kit names the area only while it overflows and is a tab stop (chip-row.test.tsx); without scrollLabel, none.
    expect(renderToStaticMarkup(<ViewBarChips label="Sort by" options={[{ value: 'a', label: 'A' }]} value="a" onChange={() => {}} />)).not.toContain('ui-scroll-area')
  })
})
