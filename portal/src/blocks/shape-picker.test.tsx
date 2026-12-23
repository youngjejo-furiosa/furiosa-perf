import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decodeRunFile, shapeLabel, type LoadedRun, type RunFile, type RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import { buildRunMethod } from '../domain/run-method'
import { ShapePicker } from './shape-picker'

// The shape picker: the kit's Select in a Field labelled "Shape". What it lists is read from server-rendered markup
// (the kit renders the closed list's options); a pick is made by calling the onValueChange the kit's Select was
// given, since these tests have no DOM. Opening and moving with the keyboard are checked in the browser.

const picks = vi.hoisted(() => ({ last: undefined as ((value: string) => void) | undefined }))
vi.mock('@furiosa-ai/ui-kit/components', async (importOriginal) => {
  const kit = await importOriginal<typeof import('@furiosa-ai/ui-kit/components')>()
  return {
    ...kit,
    Select: (props: Parameters<typeof kit.Select>[0]) => {
      picks.last = props.onValueChange
      return createElement(kit.Select, props)
    },
  }
})
beforeEach(() => {
  picks.last = undefined
})

const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part))!
const empty: LoadedRun = { points: [], details: {} }
const shapesOf = (run: RunSummary, loaded: LoadedRun = empty) => buildRunMethod(run, loaded, {}).shapes
const draw = (run: RunSummary, value: string | undefined, onChange: (shape: string) => void = () => {}) =>
  renderToStaticMarkup(<ShapePicker shapes={shapesOf(run)} value={value} onChange={onChange} />)
const unescape = (s: string) => s.replace(/&amp;/g, '&')
const options = (html: string) =>
  [...html.matchAll(/<div [^>]*role="option" aria-selected="(true|false)"[^>]*data-value="([^"]*)"[^>]*>([^<]*)</g)].map((m) => ({
    selected: m[1] === 'true',
    key: unescape(m[2]!),
    label: unescape(m[3]!),
  }))

describe('ShapePicker: the kit dropdown labelled Shape', () => {
  // The fixtures' text runs hold three shapes; the embedding run holds eight.
  const text = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')
  const embedding = byId('baseline--embedding--bge-m3')

  it('a Field whose label "Shape" names the Select’s trigger, with the kit value inside the trigger', () => {
    const html = draw(text, '1024/1024')
    expect(html).toMatch(/^<div data-slot="field" class="ui-field"/)
    const id = /<label [^>]*for="([^"]+)"[^>]*>Shape<\/label>/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`<button [^>]*role="combobox"[^>]*id="${id}"[^>]*class="ui-select-trigger"`))
    expect(html).toMatch(/class="ui-select-trigger"[^>]*><span [^>]*data-slot="select-value"/)
  })

  it('an LLM run: every shape, in the run’s order, named as the old tiles name them; the shown one is selected', () => {
    expect(options(draw(text, '1024/1024'))).toEqual([
      { selected: false, key: '128/128', label: '128/128' },
      { selected: true, key: '1024/1024', label: '1024/1024' },
      { selected: false, key: '2048/128', label: '2048/128' },
    ])
  })

  it('an embedding run: its eight shapes in the run’s order, "ISL 128, 1 text / request" and so on', () => {
    const listed = options(draw(embedding, '128/0#1'))
    expect(listed.map((o) => o.key)).toEqual(embedding.shapes)
    expect(listed.map((o) => o.label)).toEqual(embedding.shapes!.map((s) => shapeLabel(s, 'embedding')))
    expect(listed.slice(0, 2).map((o) => o.label)).toEqual(['ISL 128, 1 text / request', 'ISL 128, 16 texts / request'])
    expect(listed.map((o) => o.selected)).toEqual([true, false, false, false, false, false, false, false])
  })

  it('a rerank run: documents / query, as the old tiles wrote it', () => {
    const rerank = byId('rerank')
    const listed = options(
      renderToStaticMarkup(
        <ShapePicker shapes={shapesOf(rerank, decodeRunFile(rerankFile as RunFile))} value="256/0#50" onChange={() => {}} />,
      ),
    )
    expect(listed[1]).toEqual({ selected: true, key: '256/0#50', label: 'ISL 256, 50 documents / query' })
  })

  it('an image-text run: the image in the label', () => {
    const run = byId('image-text')
    expect(options(draw(run, '768/1024@512x512'))).toEqual([
      { selected: true, key: '768/1024@512x512', label: '768/1024 with a 512² image' },
    ])
  })

  it('picking an option calls onChange with that shape’s key', () => {
    const onChange = vi.fn()
    draw(text, '1024/1024', onChange)
    expect(picks.last).toBeTypeOf('function')
    picks.last!('2048/128')
    expect(onChange).toHaveBeenCalledExactlyOnceWith('2048/128')
  })

  // Codex 21: Explorer names the control "Shape (ISL / OSL)"; the name goes on the trigger's label and on the list.
  it('a label prop names both the trigger and the list the kit opens; "Shape" without it', () => {
    const html = renderToStaticMarkup(
      <ShapePicker label="Shape (ISL / OSL)" shapes={shapesOf(text)} value="1024/1024" onChange={() => {}} />,
    )
    const id = /<label [^>]*for="([^"]+)"[^>]*>Shape \(ISL \/ OSL\)<\/label>/.exec(html)?.[1]
    expect(id).toBeTruthy()
    expect(html).toMatch(new RegExp(`<button [^>]*role="combobox"[^>]*id="${id}"`))
    expect(html).toMatch(/role="listbox"[^>]*aria-label="Shape \(ISL \/ OSL\)"|aria-label="Shape \(ISL \/ OSL\)"[^>]*role="listbox"/)
    expect(html).not.toMatch(/aria-label="Shape"/)
    expect(draw(text, '1024/1024')).toMatch(/aria-label="Shape"/)
  })

  it('nothing for a run with no shape', () => {
    expect(renderToStaticMarkup(<ShapePicker shapes={[]} value={undefined} onChange={() => {}} />)).toBe('')
    expect(draw(byId('aiperf-real-columns'), undefined)).toBe('')
  })
})
