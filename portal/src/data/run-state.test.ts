import { describe, expect, it } from 'vitest'
import { runState } from './run-state'
import sample from './samples/index.sample.json'
import type { LoadedRun, SiteIndex } from './types'

const index = sample as SiteIndex
const id = index.runs[0]!.id
const loaded: LoadedRun = { points: [], details: {} }
const ready = { state: 'ready', value: index } as const

describe('runState: what Run details shows (run.js:40-43, common.js:317-325)', () => {
  it('loading while the index loads', () => {
    expect(runState({ state: 'loading' }, id, null)).toEqual({ state: 'loading' })
  })
  it('the failure when the index failed', () => {
    expect(runState({ state: 'failed', message: 'data/index.json: HTTP 404' }, id, null)).toEqual({
      state: 'failed',
      message: 'data/index.json: HTTP 404',
    })
  })
  it('no run (null) when the index has no such id, or no id was given', () => {
    expect(runState(ready, 'nope', null)).toEqual({ state: 'ready', value: null })
    expect(runState(ready, undefined, null)).toEqual({ state: 'ready', value: null })
  })
  it('loading while the run file loads', () => {
    expect(runState(ready, id, { state: 'loading' })).toEqual({ state: 'loading' })
    expect(runState(ready, id, null)).toEqual({ state: 'loading' })
  })
  it('the failure when the run file failed: a load failure, not "no run"', () => {
    expect(runState(ready, id, { state: 'failed', message: `${id}: HTTP 404` })).toEqual({
      state: 'failed',
      message: `${id}: HTTP 404`,
    })
  })
  it('the run and its file when both are in', () => {
    expect(runState(ready, id, { state: 'ready', value: loaded })).toEqual({
      state: 'ready',
      value: { run: index.runs[0], loaded },
    })
  })
})
