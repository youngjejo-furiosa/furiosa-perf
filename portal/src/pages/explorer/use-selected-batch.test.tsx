import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createFakeWindow, type FakeWindow } from '../../settings/fake-window'
import { createSettingsStore, SettingsProvider, type SettingsStore } from '../../settings'
import { useSelectedBatch } from './use-selected-batch'

// The selected batch is `b` in the address, written with a replace (slice 3 plan Q1, taken 13 Dec; Codex 18): it
// survives a reload, a shared link and Back from Run details, and selecting adds no Back step.
function bind(window: FakeWindow, store: SettingsStore = createSettingsStore({ window })) {
  store.subscribe(() => {})
  let hook: ReturnType<typeof useSelectedBatch> = [undefined, () => {}]
  function Grab() {
    hook = useSelectedBatch()
    return null
  }
  const draw = () => {
    renderToString(
      <SettingsProvider store={store}>
        <Grab />
      </SettingsProvider>,
    )
    return hook
  }
  return { store, draw }
}

describe('useSelectedBatch', () => {
  it('reads b from the address; a b Run details would not read selects nothing', () => {
    expect(bind(createFakeWindow('#explorer?b=32')).draw()[0]).toBe(32)
    expect(bind(createFakeWindow('#explorer?b=08')).draw()[0]).toBeUndefined()
    expect(bind(createFakeWindow('#explorer')).draw()[0]).toBeUndefined()
  })

  it('selecting writes b with a replace, so it adds no Back step; unselecting removes it', () => {
    const window = createFakeWindow('#data')
    window.navigate('#explorer?model=m')
    const { draw } = bind(window)
    draw()[1](32)
    expect(window.entries).toEqual(['#data', '#explorer?model=m&b=32'])
    expect(draw()[0]).toBe(32)
    draw()[1](64)
    expect(window.entries).toEqual(['#data', '#explorer?model=m&b=64'])
    draw()[1](undefined)
    expect(window.entries).toEqual(['#data', '#explorer?model=m'])
    draw()[1](16)
    window.back()
    expect(window.location.hash).toBe('#data')
  })

  it('survives a reload', () => {
    const window = createFakeWindow('#explorer?model=m')
    bind(window).draw()[1](32)
    expect(bind(window).draw()[0]).toBe(32)
  })

  it('survives a model change, which keeps every other key; Back returns to the model with it', () => {
    const window = createFakeWindow('#explorer?model=m')
    const { store, draw } = bind(window)
    draw()[1](32)
    store.set({ model: 'n' }, { history: 'push' })
    expect(window.location.hash).toBe('#explorer?model=m&b=32'.replace('model=m', 'model=n'))
    expect(draw()[0]).toBe(32)
    window.back()
    expect(draw()[0]).toBe(32)
  })
})
