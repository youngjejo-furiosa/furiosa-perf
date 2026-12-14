import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { readExplorer, resolveScenario } from '../../domain/explorer/state'
import { TextOnlyRun, textOnlyRow } from './text-only-run'

// The text-only run (D68, D69; chart controls placement, option A): on Image + text, in Compare, under the views, as
// the kit's Select (its three choices are wider than the column as chips, slice 4 task 3), labelled, its value shown.
// On any other task there is no row: the control is not drawn.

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

const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const scenario = (settings: Record<string, string>) => resolveScenario(INDEX, FEATURED, readExplorer(settings))

describe('textOnlyRow', () => {
  it('a row on Image + text only, with the value the address asks', () => {
    expect(textOnlyRow(scenario({ task: 'image-text', overlay: 'text' }))).toMatchObject({ key: 'overlay', label: 'Text-only run', applies: true, value: 'text' })
    expect(textOnlyRow(scenario({ task: 'image-text' }))).toMatchObject({ value: 'total' })
    for (const task of ['text', 'embedding', 'rerank']) expect(textOnlyRow(scenario({ task, overlay: 'text' })), task).toBeUndefined()
  })
})

describe('TextOnlyRun', () => {
  it('the kit’s Select, labelled "Text-only run", its value chosen, its three choices in order, not disabled', () => {
    const row = textOnlyRow(scenario({ task: 'image-text', overlay: 'text' }))!
    const h = renderToStaticMarkup(<TextOnlyRun row={row} onOption={() => {}} />)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Text-only run<\/label>/.exec(h)?.[1]
    expect(id).toBeTruthy()
    const trigger = new RegExp(`<button [^>]*data-slot="select-trigger"[^>]*id="${id}"[^>]*>|<button [^>]*id="${id}"[^>]*data-slot="select-trigger"[^>]*>`).exec(h)?.[0] ?? ''
    expect(trigger).not.toBe('')
    expect(trigger).not.toMatch(/\sdisabled=""/)
    expect([...h.matchAll(/role="option"[^>]*>(?:<[^>]+>)*([^<]+)</g)].map((m) => m[1])).toEqual(['Same total length', 'Same text length', 'Hide'])
    // The kit fills the trigger's value in the browser; drawn on the server, the chosen item is the one selected.
    expect(h).toMatch(/role="option"[^>]*aria-selected="true"[^>]*>(?:<[^>]+>)*Same text length</)
    expect(h).toMatch(/role="listbox"[^>]*aria-label="Text-only run"|aria-label="Text-only run"[^>]*role="listbox"/)
    expect(h).not.toContain('field-description')
  })
  it('a choice reports the row and value; an unknown value reports nothing', () => {
    const onOption = vi.fn()
    renderToStaticMarkup(<TextOnlyRun row={textOnlyRow(scenario({ task: 'image-text' }))!} onOption={onOption} />)
    kit.selects[0]!('off')
    kit.selects[0]!('nope')
    expect(onOption.mock.calls).toEqual([['overlay', 'off']])
  })
})
