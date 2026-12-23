import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RunFile, RunLoadable, RunSummary } from '../data'
import sample from '../data/samples/index.sample.json'
import rerankFile from '../data/samples/run-rerank.sample.json'
import textFile from '../data/samples/run-text.sample.json'
import { createFakeWindow, type FakeWindow } from '../settings/fake-window'
import { createSettingsStore, SettingsProvider } from '../settings'
import { RunDetailsPage } from './run-details'

// Picking a shape on Run details, from the kit Select's onValueChange to the address and back to the page: the page
// as built, bound to a settings store over a fake window. The run is handed to the page ready (these tests have no
// DOM, so a fetch would never settle), and the Select is the kit's own, with its onValueChange kept for the test.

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

const files = vi.hoisted(() => new Map<string, unknown>())
vi.mock('../data', async (importOriginal) => {
  const data = await importOriginal<typeof import('../data')>()
  const runs = (await import('../data/samples/index.sample.json')).default.runs as RunSummary[]
  return {
    ...data,
    useRun: (id: string | undefined): RunLoadable => {
      const run = runs.find((r) => r.id === id)
      const file = files.get(id ?? '')
      return run && file
        ? { state: 'ready', value: { run, loaded: data.decodeRunFile(file as RunFile) } }
        : { state: 'ready', value: null }
    },
  }
})

const runs = sample.runs as RunSummary[]
const byId = (part: string) => runs.find((r) => r.id.includes(part))!
const text = byId('H100-80GB-HBM3_2_vllm_0.11.0--baseline--text--Qwen3.6-27B-FP8')
const rerank = byId('rerank')
files.set(text.id, textFile)
files.set(rerank.id, rerankFile)

beforeEach(() => {
  picks.last = undefined
})

// The reader came from Data to Run details by a link: two entries, Run details the current one.
function open(run: RunSummary, query: string): { win: FakeWindow; draw(): string } {
  const win = createFakeWindow('#data')
  win.navigate(`#run?id=${encodeURIComponent(run.id)}${query}`)
  const store = createSettingsStore({ window: win })
  const draw = () =>
    renderToStaticMarkup(
      <SettingsProvider store={store}>
        <RunDetailsPage />
      </SettingsProvider>,
    )
  return { win, draw }
}
const settings = (win: FakeWindow) => Object.fromEntries(new URLSearchParams(win.location.hash.split('?')[1]))
const caption = (html: string) => /Full command of b[^<]*/.exec(html.replace(/<!-- -->/g, ''))?.[0]
const selectedShape = (html: string) => /role="option" aria-selected="true"[^>]*data-value="([^"]*)"/.exec(html)?.[1]
const pickedRow = (html: string) => /<tr [^>]*data-state="selected"[^>]*>[\s\S]*?>b(\d+)</.exec(html)?.[1]

describe('Run details: picking a shape', () => {
  it('writes `scen`, replacing the address (no new entry, so one Back still leaves the page) and keeping `id` and `b`', () => {
    const { win, draw } = open(text, '&scen=1024%2F1024&b=64')
    expect(selectedShape(draw())).toBe('1024/1024')
    picks.last!('128/128')
    expect(win.entries).toHaveLength(2)
    expect(win.index).toBe(1)
    expect(settings(win)).toEqual({ id: text.id, scen: '128/128', b: '64' })
    win.back()
    expect(win.location.hash).toBe('#data')
  })

  it('the page follows: the new shape is selected, and `b` is kept, so its batch is picked when the shape has it', () => {
    const { draw } = open(text, '&scen=1024%2F1024&b=64')
    draw()
    picks.last!('128/128')
    const html = draw()
    expect(selectedShape(html)).toBe('128/128')
    expect(caption(html)).toBe('Full command of b64 for 128/128. Click a batch below to switch.')
    expect(pickedRow(html)).toBe('64')
  })

  it('a shape without that batch: the first batch with a command is picked, and `b` stays as written (run.js:61)', () => {
    const { win, draw } = open(rerank, '&scen=256%2F0%2310&b=64')
    expect(caption(draw())).toBe('Full command of b64 for 256/0#10. Click a batch below to switch.')
    picks.last!('4096/0#10')
    let html = draw()
    expect(settings(win)).toEqual({ id: rerank.id, scen: '4096/0#10', b: '64' })
    expect(caption(html)).toBe('Full command of b1 for 4096/0#10. Click a batch below to switch.')
    expect(pickedRow(html)).toBe('1')
    // Back to the first shape: `b` was kept, so b64 is picked again, as on the old page.
    picks.last!('256/0#10')
    html = draw()
    expect(caption(html)).toBe('Full command of b64 for 256/0#10. Click a batch below to switch.')
  })

  it('a shape with no batches: no command, the old warning, and an empty table', () => {
    const { draw } = open(text, '&scen=1024%2F1024&b=16')
    draw()
    picks.last!('2048/128')
    const html = draw()
    expect(selectedShape(html)).toBe('2048/128')
    expect(caption(html)).toBeUndefined()
    expect(html).toContain('This run did not record its client command')
    expect(html).not.toMatch(/<tbody[^>]*><tr/)
  })
})
