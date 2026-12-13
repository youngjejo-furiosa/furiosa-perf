import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../data/types'
import { INDEX, OLD } from './explorer-samples.testing'
import { oldViewer } from './old-viewer.testing'
import { pickShape, shapeOptions, TASKS } from './scenario'
import { generationRuns } from './versions'

const OLDV = oldViewer()
const withShapes = (...lists: string[][]) => lists.map((shapes) => ({ shapes }) as unknown as RunSummary)

describe('TASKS: the tasks Explorer shows, in order (common.js:94)', () => {
  it('ids and labels are the old ones, Text and Image + text built (slice 4 task 9) and the others not yet', () => {
    expect(TASKS.map((t) => [t.id, t.label])).toEqual(Object.entries(OLDV.TASK_LABELS))
    expect(TASKS.filter((t) => t.built).map((t) => t.id)).toEqual(['text', 'image-text'])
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
