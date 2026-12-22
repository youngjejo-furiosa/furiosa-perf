// Embedding and Rerank's selection against the index (slice 8 task 2; source-data checks, 21 Dec): the models, the run
// list and its order, and what is ticked by default or by an old link's `on`, on both reference sets' pooling runs.
// The expected values come from source-oracle.testing.ts (poolingSelectionOf), never from pooling/state.ts.
import { describe, expect, it } from 'vitest'
import type { SiteIndex } from '../../data/types'
import sample from '../../data/samples/pooling-index.sample.json'
import { poolingSelectionOf } from '../source-oracle.testing'
import { readPooling, resolvePooling } from './state'

const SETS = { main: sample.main as unknown as SiteIndex, six: sample.six as unknown as SiteIndex }

describe.each(Object.entries(SETS))('the %s set', (_, index) => {
  for (const task of ['embedding', 'rerank'] as const) {
    const models = poolingSelectionOf(index.runs, task).models
    it(`${task}: the models by name, the first by default`, () => {
      expect(models.length).toBeGreaterThan(0)
      const s = resolvePooling(index, readPooling({ task }))
      expect(s?.models.map((m) => m.value)).toEqual(models)
      expect(s?.model).toBe(models[0])
    })
    for (const model of models) {
      const want = poolingSelectionOf(index.runs, task, { model })
      it(`${task}, ${model}: the list in the old order, and every run at its hardware's newest version ticked`, () => {
        const s = resolvePooling(index, readPooling({ task, model }))
        expect(s?.pick.listed.map((r) => r.id)).toEqual(want.listed)
        expect(s?.drawn.map((r) => r.id)).toEqual(want.ticked)
      })
      it(`${task}, ${model}: an old link’s \`on\` applies when it names a run of the list, and gives the defaults when it names none`, () => {
        const last = want.listed[want.listed.length - 1] as string
        const named = poolingSelectionOf(index.runs, task, { model, on: `${last}~not-a-run` })
        expect(resolvePooling(index, readPooling({ task, model, on: `${last}~not-a-run` }))?.drawn.map((r) => r.id)).toEqual(named.ticked)
        expect(named.ticked).toEqual([last])
        const other = index.runs.find((r) => r.task === task && r.model !== model)?.id ?? 'none'
        expect(resolvePooling(index, readPooling({ task, model, on: other }))?.drawn.map((r) => r.id)).toEqual(want.ticked)
      })
    }
  }
})
