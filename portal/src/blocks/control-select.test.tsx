import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SelectControl } from '../domain/controls'
import { ControlSelect } from './control-select'

// ControlSelect (slice 7 D122): the shared select in a page's column, lifted out of RNGD vs GPU for Releases' Devices.
// The kit's Select in a Field, its label above naming the trigger and the list; a choice is reported with the control's
// key. A choice is made by calling the onValueChange the kit's Select was given, as view-bar.test.tsx does; what the
// kit itself does with an option whose value is '' was probed in Chrome (reports/slice-7-task-2.md).

const kit = vi.hoisted(() => ({ selects: [] as ((v: string) => void)[] }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const real = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...real,
    Select: (props: Parameters<typeof real.Select>[0]) => {
      if (props.onValueChange) kit.selects.push(props.onValueChange)
      return createElement(real.Select, props)
    },
  }
})
beforeEach(() => {
  kit.selects = []
})

type Key = 'kind' | 'hw'
const KIND: SelectControl<Key> = {
  key: 'kind',
  label: 'Kind',
  value: '',
  options: [
    { value: '', label: 'All' },
    { value: 'scenario', label: 'scenario' },
    { value: 'sweep', label: 'sweep' },
  ],
}
const options = (h: string) =>
  [...h.matchAll(/<div [^>]*role="option"[^>]*>([^<]*)</g)].map((m) => ({
    value: /data-value="([^"]*)"/.exec(m[0])?.[1],
    text: m[1],
    selected: /aria-selected="true"/.test(m[0]),
  }))

describe('ControlSelect', () => {
  it('the kit Select in a Field: the label names the trigger and the list; the trigger carries the key in data-control', () => {
    const h = renderToStaticMarkup(<ControlSelect control={KIND} onChange={() => {}} />)
    expect(h).toMatch(/^<div data-slot="field" class="ui-field" data-orientation="vertical">/)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Kind<\/label>/.exec(h)?.[1]
    expect(id).toBeTruthy()
    expect(h).toMatch(new RegExp(`<button [^>]*data-control="kind"[^>]*id="${id}"`))
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Kind"|aria-label="Kind"[^>]*role="listbox"/)
  })
  it('a longer spoken name, where the control has one, on the trigger and the list; the label drawn stays short (Codex on task 4, U8)', () => {
    const h = renderToStaticMarkup(<ControlSelect control={{ ...KIND, said: 'Kind (of run)' }} onChange={() => {}} />)
    expect(h).toMatch(/<label [^>]*>Kind<\/label>/)
    expect(h).toMatch(/<button [^>]*aria-label="Kind \(of run\)"/)
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Kind \(of run\)"|aria-label="Kind \(of run\)"[^>]*role="listbox"/)
    expect(renderToStaticMarkup(<ControlSelect control={KIND} onChange={() => {}} />)).not.toMatch(/<button [^>]*aria-label=/)
  })
  it('one option per choice, in order, the value shown selected; an option whose value is \'\' is an option like the rest', () => {
    const h = renderToStaticMarkup(<ControlSelect control={KIND} onChange={() => {}} />)
    expect(options(h)).toEqual([
      { value: '', text: 'All', selected: true },
      { value: 'scenario', text: 'scenario', selected: false },
      { value: 'sweep', text: 'sweep', selected: false },
    ])
    expect(h).not.toMatch(/disabled=""/)
  })
  it('a choice is reported with the key and the raw value, \'\' included, as the kit reported it', () => {
    const onChange = vi.fn<(key: Key, value: string) => void>()
    renderToStaticMarkup(<ControlSelect control={{ ...KIND, key: 'hw', value: 'sweep' }} onChange={onChange} />)
    kit.selects[0]!('scenario')
    kit.selects[0]!('')
    expect(onChange.mock.calls).toEqual([
      ['hw', 'scenario'],
      ['hw', ''],
    ])
  })
  it('nothing to choose: disabled, reading "None" (RNGD vs GPU with no RNGD platform at the shape)', () => {
    const h = renderToStaticMarkup(<ControlSelect control={{ key: 'hw', label: 'RNGD', value: '', options: [] }} onChange={() => {}} />)
    expect(h).toMatch(/<button [^>]*disabled=""/)
    expect(h).toMatch(/<span data-placeholder="" data-slot="select-value" class="ui-select-value">None<\/span>/)
    expect(options(h)).toEqual([])
  })
})
