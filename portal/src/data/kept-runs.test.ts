import { describe, expect, it } from 'vitest'
import { keptRuns } from './kept-runs'
import type { LoadedRun } from './types'

// Pick runs… (slice 3 task 7): ticking a run keeps the curves already drawn while the new file loads.
const file = (n: number): LoadedRun => ({ points: [], details: { server_command: `run ${n}` } })
const A = file(1)
const B = file(2)
const last = new Map([
  ['a', A],
  ['b', B],
])

describe('keptRuns: the files kept on screen while a new set loads', () => {
  it('a set that is in is shown as it is, with nothing refreshing', () => {
    const now = { state: 'ready', value: new Map([['c', file(3)]]) } as const
    expect(keptRuns(now, last, ['c'])).toEqual({ runs: now, refreshing: false })
  })
  it('a failed set says so, whatever was shown before', () => {
    const now = { state: 'failed', message: 'c: HTTP 404' } as const
    expect(keptRuns(now, last, ['a', 'c'])).toEqual({ runs: now, refreshing: false })
  })
  it('while a new set loads: the files shown before that it keeps, refreshing', () => {
    const got = keptRuns({ state: 'loading' }, last, ['a', 'c'])
    expect(got.refreshing).toBe(true)
    expect(got.runs.state === 'ready' && [...got.runs.value.entries()]).toEqual([['a', A]])
  })
  it('an untick that loads nothing new keeps the rest at once (the set is in already, or loads): never a file it dropped', () => {
    const got = keptRuns({ state: 'loading' }, last, ['b'])
    expect(got.runs.state === 'ready' && [...got.runs.value.keys()]).toEqual(['b'])
  })
  it('loading, with nothing shown before or nothing kept: loading', () => {
    expect(keptRuns({ state: 'loading' }, undefined, ['a'])).toEqual({ runs: { state: 'loading' }, refreshing: false })
    expect(keptRuns({ state: 'loading' }, last, ['c'])).toEqual({ runs: { state: 'loading' }, refreshing: false })
  })
})
