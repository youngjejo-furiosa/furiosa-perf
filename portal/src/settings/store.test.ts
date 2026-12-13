import { describe, expect, it, vi } from 'vitest'
import { createFakeWindow } from './fake-window'
import { createSettingsStore } from './store'

function setup(start: string) {
  const window = createFakeWindow(start)
  const store = createSettingsStore({ window })
  const changed = vi.fn()
  const unsubscribe = store.subscribe(changed)
  return { window, store, changed, unsubscribe }
}

describe('reading the address', () => {
  it('reads the page and settings of a run link', () => {
    const { store } = setup('#run?id=a%2Bb&scen=1024%2F1024&b=16')
    expect(store.getRoute()).toEqual({
      page: 'run',
      settings: { id: 'a+b', scen: '1024/1024', b: '16' },
      addressPage: 'run',
    })
  })

  it('reads the same link twice to the same route', () => {
    const link = '#run?id=r&scen=768%2F1024%40512x512&b=08&kw_rngd=20'
    const first = createSettingsStore({ window: createFakeWindow(link) }).getRoute()
    const second = createSettingsStore({ window: createFakeWindow(link) }).getRoute()
    expect(second).toEqual(first)
  })

  it('returns the same route object until something changes', () => {
    const { store } = setup('#run?id=r')
    expect(store.getRoute()).toBe(store.getRoute())
  })

  it('keeps a cold run link\'s kw_ key and unrelated keys', () => {
    const { store, window } = setup('#run?id=r&kw_rngd=20&zzz=1')
    expect(store.getRoute().settings).toEqual({ id: 'r', kw_rngd: '20', zzz: '1' })
    expect(window.location.hash).toBe('#run?id=r&kw_rngd=20&zzz=1')
  })

  it('opens Summary for an unknown page without rewriting the address (common.js:301-308)', () => {
    const { store, window } = setup('#nowhere?a=1')
    expect(store.getRoute()).toEqual({ page: 'summary', settings: { a: '1' }, addressPage: 'summary' })
    expect(window.location.hash).toBe('#nowhere?a=1')
  })

  it('opens Explorer for #embed with task overridden, but keeps writing #embed (embed.js:170, common.js:314)', () => {
    const { store, window } = setup('#embed?model=m')
    expect(store.getRoute()).toEqual({
      page: 'explorer',
      settings: { model: 'm', task: 'embedding' },
      addressPage: 'embed',
    })
    expect(window.location.hash).toBe('#embed?model=m')
    store.set({ x: 1 })
    expect(window.location.hash).toBe('#embed?model=m&x=1')
    expect(store.getRoute().settings).toEqual({ model: 'm', x: '1', task: 'embedding' })
  })
})

describe('set', () => {
  it('replaces the address by default, keeping keys the patch does not name', () => {
    const { store, window, changed } = setup('#run?id=r&zzz=1&b=16')
    store.set({ b: 32 })
    expect(window.location.hash).toBe('#run?id=r&zzz=1&b=32')
    expect(window.history.length).toBe(1)
    expect(store.getRoute().settings).toEqual({ id: 'r', zzz: '1', b: '32' })
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('adds an entry with history "push", and Back returns to the previous settings', () => {
    const { store, window, changed } = setup('#run?id=r&b=16')
    store.set({ b: '32' }, { history: 'push' })
    expect(window.history.length).toBe(2)
    expect(store.getRoute().settings.b).toBe('32')
    window.back()
    expect(store.getRoute().settings.b).toBe('16')
    window.forward()
    expect(store.getRoute().settings.b).toBe('32')
    expect(changed).toHaveBeenCalledTimes(3)
  })

  it('removes a key patched with null or undefined', () => {
    const { store, window } = setup('#run?id=r&scen=1024%2F1024&b=16')
    store.set({ b: null, scen: undefined })
    expect(window.location.hash).toBe('#run?id=r')
    expect(store.getRoute().settings).toEqual({ id: 'r' })
  })

  it('writes nothing and tells nobody when the patch changes nothing', () => {
    const { store, window, changed } = setup('#run?id=r&b=16')
    const before = store.getRoute()
    store.set({ b: '16', gone: null }, { history: 'push' })
    expect(window.history.length).toBe(1)
    expect(changed).not.toHaveBeenCalled()
    expect(store.getRoute()).toBe(before)
  })

  it('keeps b as raw text across a shape change and back (run.js:61)', () => {
    const { store, window } = setup('#run?id=r&scen=1024%2F1024&b=08')
    store.set({ scen: '2048/128' })
    expect(store.getRoute().settings.b).toBe('08')
    store.set({ scen: '1024/1024' })
    expect(store.getRoute().settings).toEqual({ id: 'r', scen: '1024/1024', b: '08' })
    expect(window.location.hash).toBe('#run?id=r&scen=1024%2F1024&b=08')
  })

  it('writes Summary\'s name after reading an unknown page, as the old router does (common.js:301, 314)', () => {
    const { store, window } = setup('#nowhere?a=1')
    store.set({ b: 2 })
    expect(window.location.hash).toBe('#summary?a=1&b=2')
  })
})

describe('carried kw_ keys', () => {
  it('adds the previous kw_ keys to a new address that lacks them, with a replace (common.js:297-308)', () => {
    const { store, window, changed } = setup('#explorer?kw_rngd=15&model=m')
    window.navigate('#run?id=r')
    expect(store.getRoute().settings).toEqual({ id: 'r', kw_rngd: '15' })
    expect(window.location.hash).toBe('#run?id=r&kw_rngd=15')
    expect(window.history.length).toBe(2)
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('lets an explicit incoming value win over the carried one', () => {
    const { store, window } = setup('#explorer?kw_rngd=15')
    window.navigate('#run?id=r&kw_rngd=20')
    expect(store.getRoute().settings.kw_rngd).toBe('20')
    expect(window.location.hash).toBe('#run?id=r&kw_rngd=20')
  })

  it('carries only kw_ keys', () => {
    const { store, window } = setup('#explorer?kw_rngd=15&model=m&scen=1024%2F1024')
    window.navigate('#run?id=r')
    expect(store.getRoute().settings).toEqual({ id: 'r', kw_rngd: '15' })
  })

  it('writes Summary\'s name when it adds a carried key to an unknown page', () => {
    const { window } = setup('#explorer?kw_rngd=15')
    window.navigate('#nowhere?a=1')
    expect(window.location.hash).toBe('#summary?a=1&kw_rngd=15')
  })

  it('uses the carried function it is given', () => {
    const window = createFakeWindow('#explorer?slo=40&kw_rngd=15')
    const store = createSettingsStore({ window, carried: (k) => k === 'slo' })
    store.subscribe(() => {})
    window.navigate('#run?id=r')
    expect(store.getRoute().settings).toEqual({ id: 'r', slo: '40' })
  })
})

describe('hrefFor', () => {
  it('names the page and adds the carried keys', () => {
    const { store } = setup('#explorer?kw_rngd=15&model=m')
    expect(store.hrefFor('summary')).toBe('#summary?kw_rngd=15')
    expect(store.hrefFor('run', { id: 'a+b', scen: '1024/1024', b: 16 })).toBe(
      '#run?kw_rngd=15&id=a%2Bb&scen=1024%2F1024&b=16',
    )
  })

  it('lets the given settings override or remove a carried key', () => {
    const { store } = setup('#explorer?kw_rngd=15')
    expect(store.hrefFor('data', { kw_rngd: 20 })).toBe('#data?kw_rngd=20')
    expect(store.hrefFor('data', { kw_rngd: null })).toBe('#data')
  })
})

describe('open', () => {
  it('goes to a page with the carried keys, adding an entry, and Back returns (as a page link did)', () => {
    const { store, window, changed } = setup('#run?id=r&b=16&kw_rngd=15')
    store.open('explorer')
    expect(window.location.hash).toBe('#explorer?kw_rngd=15')
    expect(store.getRoute()).toEqual({ page: 'explorer', settings: { kw_rngd: '15' }, addressPage: 'explorer' })
    expect(window.history.length).toBe(2)
    expect(changed).toHaveBeenCalledTimes(1)
    window.back()
    expect(store.getRoute().settings).toEqual({ id: 'r', b: '16', kw_rngd: '15' })
    expect(changed).toHaveBeenCalledTimes(2)
  })

  it('leaves the settings of the page it is on, as a link to that page did', () => {
    const { store, window } = setup('#explorer?model=m')
    store.open('explorer')
    expect(window.location.hash).toBe('#explorer')
    expect(window.history.length).toBe(2)
  })

  it('writes nothing and tells nobody when the address is already that page', () => {
    const { store, window, changed } = setup('#data?kw_rngd=15')
    const before = store.getRoute()
    store.open('data')
    expect(window.history.length).toBe(1)
    expect(changed).not.toHaveBeenCalled()
    expect(store.getRoute()).toBe(before)
  })

  it('opens Summary from an old #embed link, which then writes #summary', () => {
    const { store, window } = setup('#embed?model=m')
    store.open('summary')
    expect(window.location.hash).toBe('#summary')
    expect(store.getRoute().addressPage).toBe('summary')
  })
})

describe('Back, Forward and addresses typed by hand', () => {
  it('follows Back and Forward between pages, telling listeners once per step', () => {
    const { store, window, changed } = setup('#summary')
    window.navigate('#data')
    window.navigate('#run?id=r')
    expect(store.getRoute().page).toBe('run')
    window.back()
    expect(store.getRoute().page).toBe('data')
    window.back()
    expect(store.getRoute().page).toBe('summary')
    window.forward()
    expect(store.getRoute().page).toBe('data')
    expect(changed).toHaveBeenCalledTimes(5)
  })

  it('leaves Run details in one step after a replaced change, when it was entered from another page', () => {
    const { store, window } = setup('#data')
    window.navigate('#run?id=r')
    store.set({ scen: '2048/128' })
    store.set({ b: '8' })
    window.back()
    expect(store.getRoute().page).toBe('data')
  })

  it('reads an address typed by hand', () => {
    const { store, window } = setup('#summary')
    window.navigate('#run?id=typed')
    expect(store.getRoute()).toEqual({ page: 'run', settings: { id: 'typed' }, addressPage: 'run' })
  })

  it('stops listening once the last listener leaves, and catches up when one subscribes again', () => {
    const { store, window, changed, unsubscribe } = setup('#summary')
    unsubscribe()
    expect(window.listenerCount()).toBe(0)
    window.navigate('#data')
    expect(changed).not.toHaveBeenCalled()
    const again = vi.fn()
    store.subscribe(again)
    expect(store.getRoute().page).toBe('data')
  })
})

// Codex 15: from #embed, choosing a task must leave the alias, or the choice is translated straight back to
// Embedding and lost on reload; an old inbound #embed link still opens Embedding.
describe('leaving the #embed alias', () => {
  it('writes #explorer with every setting when a change names the task, and the choice survives a reload', () => {
    const { store, window } = setup('#embed?task=text&model=m')
    expect(store.getRoute().settings.task).toBe('embedding')
    store.set({ task: 'text' })
    expect(window.location.hash).toBe('#explorer?task=text&model=m')
    expect(store.getRoute()).toEqual({ page: 'explorer', settings: { task: 'text', model: 'm' }, addressPage: 'explorer' })
    const reloaded = createSettingsStore({ window: createFakeWindow(window.location.hash) })
    expect(reloaded.getRoute().settings.task).toBe('text')
  })

  it('writes #explorer even when the task named is the one already shown', () => {
    const { store, window } = setup('#embed?model=m')
    store.set({ task: 'embedding' })
    expect(window.location.hash).toBe('#explorer?model=m&task=embedding')
    expect(store.getRoute()).toMatchObject({ page: 'explorer', addressPage: 'explorer' })
  })

  it('replaces the address by default and adds an entry with push, as any change does', () => {
    const { store, window } = setup('#embed?model=m')
    store.set({ task: 'text' })
    expect(window.entries).toEqual(['#explorer?model=m&task=text'])
    const pushed = setup('#embed?model=m')
    pushed.store.set({ task: 'rerank' }, { history: 'push' })
    expect(pushed.window.entries).toEqual(['#embed?model=m', '#explorer?model=m&task=rerank'])
  })

  it('keeps writing #embed for a change that does not name the task, or removes it', () => {
    const { store, window } = setup('#embed?task=rerank')
    store.set({ model: 'r' })
    expect(window.location.hash).toBe('#embed?task=rerank&model=r')
    store.set({ task: null })
    expect(window.location.hash).toBe('#embed?model=r')
    expect(store.getRoute()).toMatchObject({ page: 'explorer', settings: { task: 'embedding' }, addressPage: 'embed' })
  })

  it('still opens an old inbound #embed link on Embedding', () => {
    const { store } = setup('#embed?task=text')
    expect(store.getRoute()).toEqual({ page: 'explorer', settings: { task: 'embedding' }, addressPage: 'embed' })
  })

  it('leaves other pages\' names alone when a change names a task', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ task: 'text' })
    expect(window.location.hash).toBe('#explorer?model=m&task=text')
    const summary = setup('#summary')
    summary.store.set({ task: 'text' })
    expect(summary.window.location.hash).toBe('#summary?task=text')
  })
})
