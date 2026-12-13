import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ModelCombobox, modelFilter } from './model-combobox'

const ITEMS = [
  { value: 'gemma-4-31B-it-FP8-block', label: 'gemma-4-31B-it-FP8-block' },
  { value: 'Qwen3.6-27B-FP8', label: 'Qwen3.6-27B-FP8' },
  { value: 'Llama-3.3-70B', label: 'Llama-3.3-70B' },
]

describe('modelFilter: what the open list shows', () => {
  const filter = modelFilter('Qwen3.6-27B-FP8')
  it('every model while the field still shows the chosen one, or nothing: the list opens whole', () => {
    expect(filter(ITEMS, 'Qwen3.6-27B-FP8')).toEqual(ITEMS)
    expect(filter(ITEMS, '')).toEqual(ITEMS)
  })
  it('once the reader types: the models whose name holds the text, any case, in the list’s order', () => {
    expect(filter(ITEMS, 'b').map((i) => i.value)).toEqual(['gemma-4-31B-it-FP8-block', 'Qwen3.6-27B-FP8', 'Llama-3.3-70B'])
    expect(filter(ITEMS, 'LLAMA').map((i) => i.value)).toEqual(['Llama-3.3-70B'])
    expect(filter(ITEMS, 'qwen3.6-27b-fp')).toEqual([ITEMS[1]])
    expect(filter(ITEMS, 'nope')).toEqual([])
  })
})

describe('ModelCombobox', () => {
  const html = renderToStaticMarkup(<ModelCombobox id="m" items={ITEMS} value="Qwen3.6-27B-FP8" onValueChange={() => {}} />)
  it('the field shows the chosen model, and the input carries the id a label points at', () => {
    expect(html).toMatch(/<input [^>]*role="combobox"[^>]*id="m"[^>]*value="Qwen3.6-27B-FP8"|<input [^>]*id="m"[^>]*role="combobox"[^>]*value="Qwen3.6-27B-FP8"/)
  })
  it('the chosen model is the selected option', () => {
    expect(html).toMatch(/aria-selected="true"[^>]*>Qwen3.6-27B-FP8</)
    expect(html.match(/aria-selected="true"/g)?.length).toBe(1)
  })
})
