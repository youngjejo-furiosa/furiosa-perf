import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { chartOptions, type OptionRow } from '../../domain/explorer/options'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { AS_SELECT, ChartOptions } from './chart-options'

// Chart options (D54, D55; slice 4 task 3): the kit's Collapsible, its closed row naming what is inside, the rows in
// the order given, each a chip row or (AS_SELECT) a Select; a row that does not apply disabled, its value still shown,
// its reason under it describing the control. A choice is made by calling what the kit's control was given.

const kit = vi.hoisted(() => ({ toggles: new Map<string, (v: string) => void>(), selects: [] as ((v: string) => void)[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    ToggleGroup: (props: Parameters<typeof real.ToggleGroup>[0]) => {
      const p = props as { onValueChange?: (v: string) => void; 'aria-labelledby'?: string }
      if (p.onValueChange) kit.toggles.set(String(kit.toggles.size), p.onValueChange)
      return createElement(real.ToggleGroup, props)
    },
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
  }
})
beforeEach(() => {
  kit.toggles = new Map()
  kit.selects = []
})

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const rowsOf = (settings: Record<string, string>): OptionRow[] =>
  // All four rows, the rack chart's since slice 4 task 5.
  [...chartOptions(resolveScenario(INDEX, FEATURED, readExplorer(settings)))]
const draw = (rows: readonly OptionRow[], open = false, onOption = vi.fn()) =>
  renderToStaticMarkup(<ChartOptions rows={rows} open={open} onOpenChange={() => {}} onOption={onOption} />)
const plain = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')
const trigger = (html: string) => /<button [^>]*data-slot="collapsible-trigger"[^>]*>(.*?)<\/button>/.exec(html)
// Each row as the reader meets it: its label, its control and what it shows, disabled or not, and its description.
const rowsShown = (html: string) =>
  [...html.matchAll(/<div data-slot="field" class="ui-field"[^>]*>(.*?)(?=<div data-slot="field" class="ui-field"|<\/div><\/div><\/div><\/div>$)/g)].map((m) => {
    const f = m[1] ?? ''
    const label = /<label [^>]*>([^<]*)<\/label>/.exec(f)?.[1]
    const chips = [...f.matchAll(/<button [^>]*role="radio"[^>]*>([^<]*)<\/button>/g)].map((c) => ({
      label: c[1],
      on: /aria-checked="true"/.test(c[0]),
      disabled: /\sdisabled=""/.test(c[0]),
    }))
    const select = /<button [^>]*data-slot="select-trigger"[^>]*>/.exec(f)?.[0]
    const note = /<p [^>]*id="([^"]+)"[^>]*>([^<]*)<\/p>/.exec(f)
    return { label, chips, select, note: note?.[2], noteId: note?.[1], html: f }
  })

describe('ChartOptions', () => {
  it('closed: the kit’s Collapsible, its row reading "Chart options" and naming what is inside (question 7)', () => {
    const html = draw(rowsOf({}))
    expect(html).toMatch(/^<div data-slot="collapsible" class="ui-collapsible chart-options" data-state="closed">/)
    const t = trigger(html)
    expect(t?.[0]).toMatch(/aria-expanded="false"/)
    expect(plain(t?.[1] ?? '')).toBe('Chart optionsY scale, rack capacity chart, Scale, text-only run')
    expect(t?.[1]).toMatch(/class="chart-options-summary">Y scale, rack capacity chart, Scale, text-only run</)
  })
  it('open: the row reads "Chart options" alone', () => {
    const t = trigger(draw(rowsOf({}), true))
    expect(t?.[0]).toMatch(/aria-expanded="true"/)
    expect(plain(t?.[1] ?? '')).toBe('Chart options')
  })
  it('the rows in the order given, each with its choices and the value the address asks pressed or shown', () => {
    const shown = rowsShown(draw(rowsOf({ y: 'out', yscale: 'log', scale: '8card', rackview: 'show' }), true))
    expect(shown.map((r) => r.label)).toEqual(['Y scale', 'Rack capacity chart', 'Scale', 'Text-only run'])
    expect(shown[0]!.chips).toEqual([
      { label: 'Linear', on: false, disabled: false },
      { label: 'Log', on: true, disabled: false },
    ])
    expect(shown[1]!.chips).toEqual([
      { label: 'Off', on: false, disabled: false },
      { label: 'On', on: true, disabled: false },
    ])
    expect(shown[2]!.chips).toEqual([
      { label: 'As measured', on: false, disabled: false },
      { label: 'Per 8-card server', on: true, disabled: false },
    ])
    expect(shown.slice(0, 3).map((r) => r.note)).toEqual([undefined, undefined, undefined])
  })
  it('a row that does not apply: every chip disabled, its value still pressed, its reason under it describing the group (D55)', () => {
    const [, , scale] = rowsShown(draw(rowsOf({ scale: '8card' }), true))
    expect(scale!.chips).toEqual([
      { label: 'As measured', on: false, disabled: true },
      { label: 'Per 8-card server', on: true, disabled: true },
    ])
    expect(scale!.note).toBe('Does not apply: used with Output TPS, Total TPS and Power')
    expect(scale!.html).toMatch(new RegExp(`role="radiogroup"[^>]*aria-describedby="${scale!.noteId}"|aria-describedby="${scale!.noteId}"[^>]*role="radiogroup"`))
    // A plain description, not an error.
    expect(scale!.html).toMatch(/<p data-slot="field-description"/)
    expect(scale!.html).not.toMatch(/field-error/)
  })
  it('the text-only run (AS_SELECT): the kit’s Select, labelled, its value shown, disabled with its reason describing it', () => {
    expect(AS_SELECT.has('overlay')).toBe(true)
    const [, , , overlay] = rowsShown(draw(rowsOf({ overlay: 'text' }), true))
    expect(overlay!.label).toBe('Text-only run')
    expect(overlay!.chips).toEqual([])
    expect(overlay!.select).toMatch(/\sdisabled=""/)
    expect(overlay!.select).toMatch(new RegExp(`aria-describedby="${overlay!.noteId}"`))
    // The kit fills the trigger's value in the browser; drawn on the server, the chosen item is the one selected.
    expect(overlay!.html).toMatch(/role="option"[^>]*aria-selected="true"[^>]*>(?:<[^>]+>)*Same text length</)
    expect(overlay!.note).toBe('Does not apply: used with Image + text')
    const id = /<label [^>]*for="([^"]+)"[^>]*>Text-only run<\/label>/.exec(overlay!.html)?.[1]
    expect(overlay!.select).toMatch(new RegExp(`id="${id}"`))
  })
  it('a choice reports its row and value; a row that does not apply reports nothing', () => {
    const onOption = vi.fn()
    draw(rowsOf({}), true, onOption)
    kit.toggles.get('0')!('log')
    kit.toggles.get('1')!('show')
    kit.toggles.get('2')!('8card')
    kit.selects[0]!('text')
    expect(onOption.mock.calls).toEqual([['yscale', 'log'], ['rackview', 'show']])
    const live = vi.fn()
    const rows = rowsOf({ y: 'out', task: 'image-text' })
    kit.toggles = new Map()
    draw(rows, true, live)
    kit.toggles.get('2')!('8card')
    kit.selects.at(-1)!('off')
    kit.selects.at(-1)!('nope')
    expect(live.mock.calls).toEqual([['scale', '8card'], ['overlay', 'off']])
  })
})
