import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../data/types'
import { INDEX, OLD } from './explorer-samples.testing'
import { oldViewer } from './old-viewer.testing'
import { pickShape, shapeOptions, taskName, tasksInOrder, TASKS } from './scenario'
import { generationRuns } from './versions'

const OLDV = oldViewer()
const withShapes = (...lists: string[][]) => lists.map((shapes) => ({ shapes }) as unknown as RunSummary)

describe('TASKS: the tasks Explorer shows, in order (common.js:94)', () => {
  it('ids and labels are the old ones, all four built (Embedding and Rerank in slice 8 task 2)', () => {
    expect(TASKS.map((t) => [t.id, t.label])).toEqual(Object.entries(OLDV.TASK_LABELS))
    expect(TASKS.filter((t) => t.built).map((t) => t.id)).toEqual(['text', 'image-text', 'embedding', 'rerank'])
  })
})

describe('shapeOptions: a model’s shapes, in order (common.js:97-105)', () => {
  it('equals the old list on every sample link', () => {
    for (const l of OLD.links) {
      const runs = generationRuns(INDEX).filter((r) => r.model === l.model && r.task === 'text')
      expect(shapeOptions(runs), l.name).toEqual(l.shapes)
    }
  })
  const cases = [
    [['1024/1024', '128/128'], ['2048/128', '128/128']],
    [['768/1024@512x512', '768/1024'], ['512/512']],
    [['768/1024@1024x1024', '768/1024@512x512', '768/1024@512x768']],
    [['512/0#10', '512/0#1', '256/0#16', '512/0#4']],
    [[]],
    [['0/0', '1024/1024']],
  ]
  it('sorts by ISL, OSL, image size and request size, and drops unnamed images once any shape names one (Codex 14)', () => {
    for (const lists of cases) expect(shapeOptions(withShapes(...lists)), JSON.stringify(lists)).toEqual(OLDV.shapeOptions(withShapes(...lists)))
    expect(shapeOptions(withShapes(['768/1024@512x512', '768/1024'], ['512/512']))).toEqual(['768/1024@512x512'])
    expect(shapeOptions(withShapes(['512/0#10', '512/0#1', '256/0#16']))).toEqual(['256/0#16', '512/0#1', '512/0#10'])
  })
})

describe('pickShape: the asked shape, else 1024/1024, else 512/0#1, else 512/0#10, else the first (common.js:106-108)', () => {
  it('picks the shape the old page drew on every sample link', () => {
    for (const l of OLD.links) expect(pickShape(l.settings.scen, l.shapes), l.name).toBe(l.shape)
  })
  it('falls back in the old order (Codex 14)', () => {
    const options = [
      ['128/128', '1024/1024'], ['256/0#1', '512/0#10'], ['256/0#1', '512/0#1', '512/0#10'], ['128/128', '2048/128'], [],
    ]
    for (const o of options)
      for (const asked of [undefined, '', '2048/128', '999/1', '512/0#10'])
        expect(pickShape(asked, o), `${asked} in ${o}`).toBe(OLDV.pickShape(asked, o))
    expect(pickShape(undefined, ['256/0#1', '512/0#10'])).toBe('512/0#10')
    expect(pickShape(undefined, [])).toBeUndefined()
  })
})

// Task names (slice 7 D112): the portal's name where it has one, the raw id where it has none, so the four tasks no page
// has named yet (Variants, slice 9) read as their owner writes them.
describe('taskName', () => {
  it('the portal\'s four by their names', () => {
    expect(['text', 'image-text', 'embedding', 'rerank'].map(taskName)).toEqual(['Text', 'Image + text', 'Embedding', 'Rerank'])
  })
  it('every other task by its raw id, as written', () => {
    expect(['chat', 'chat-mooncake', 'rag-chat', 'toolagent-mooncake'].map(taskName)).toEqual([
      'chat',
      'chat-mooncake',
      'rag-chat',
      'toolagent-mooncake',
    ])
  })
  it('matched exactly: case and spaces count', () => {
    expect(taskName('Text')).toBe('Text')
    expect(taskName('TEXT')).toBe('TEXT')
    expect(taskName(' text')).toBe(' text')
    expect(taskName('')).toBe('')
  })
  it('the name TASKS gives, for each of its ids', () => {
    for (const t of TASKS) expect(taskName(t.id)).toBe(t.label)
  })
})

describe('tasksInOrder (slice 7 D111)', () => {
  it('the portal\'s four first in their usual order, then any other task by raw id, each once', () => {
    expect(tasksInOrder(['rag-chat', 'rerank', 'chat', 'text', 'toolagent-mooncake', 'image-text', 'chat-mooncake', 'embedding', 'chat'])).toEqual([
      'text',
      'image-text',
      'embedding',
      'rerank',
      'chat',
      'chat-mooncake',
      'rag-chat',
      'toolagent-mooncake',
    ])
  })
  it('only the tasks given; the others in code-unit order, as the old lists sorted (data.js:38)', () => {
    expect(tasksInOrder(['zeta', 'embedding', 'Zeta', 'alpha'])).toEqual(['embedding', 'Zeta', 'alpha', 'zeta'])
    expect(tasksInOrder([])).toEqual([])
  })
  it('does not change the list it is given', () => {
    const given = ['chat', 'text']
    tasksInOrder(given)
    expect(given).toEqual(['chat', 'text'])
  })
})
