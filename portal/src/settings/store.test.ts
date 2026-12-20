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

// Slice 3, task 2 (plan §4, D35, D45): an entry the store pushes can carry a mark in its history state, so the store
// can tell later that it made the entry; `leave` then goes back to the entry before it, as Back does, and otherwise
// replaces. The fake window keeps a state per entry, and its history.back() is queued as a browser's is: the step
// happens on flush(), not during the call.
describe('marks in the history state', () => {
  it('writes the mark into the pushed entry\'s state only; the entry before keeps its own', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    expect(window.entries).toEqual(['#explorer?model=m', '#explorer?model=m&drawer=r1'])
    expect(window.states).toEqual([null, { mark: 'drawer' }])
    expect(window.history.state).toEqual({ mark: 'drawer' })
  })

  it('a push with no mark writes no state', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ model: 'n' }, { history: 'push' })
    expect(window.states).toEqual([null, null])
  })

  it('a replace on a marked entry keeps the mark', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ drawer: 'r2' })
    store.set({ b: 64 }, { history: 'replace' })
    expect(window.entries).toEqual(['#explorer?model=m', '#explorer?model=m&drawer=r2&b=64'])
    expect(window.states).toEqual([null, { mark: 'drawer' }])
  })

  it('a mark given with a replace marks nothing: the entry keeps the state it had', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'replace', mark: 'drawer' })
    expect(window.states).toEqual([null])
  })

  it('the replace that adds carried kw_ keys keeps the entry\'s state', () => {
    const window = createFakeWindow('#data')
    window.history.pushState({ mark: 'drawer' }, '', '#explorer?x=1')
    window.history.pushState(null, '', '#run?id=r&kw_rngd=15')
    const store = createSettingsStore({ window })
    store.subscribe(() => {})
    // Back to a marked entry that lacks the carried key: the key is added with a replace, and the mark stays.
    window.back()
    expect(window.location.hash).toBe('#explorer?x=1&kw_rngd=15')
    expect(window.history.state).toEqual({ mark: 'drawer' })
  })
})

describe('leave', () => {
  it('on an entry pushed with the mark: goes back to the entry before, and removes nothing else (Forward still has it)', () => {
    const { store, window, changed } = setup('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    changed.mockClear()
    store.leave('drawer', { drawer: null })
    // Queued, as in a browser: nothing has moved yet.
    expect(window.index).toBe(1)
    window.flush()
    expect(window.index).toBe(0)
    expect(window.entries).toEqual(['#explorer?model=m&b=32', '#explorer?model=m&b=32&drawer=r1'])
    expect(store.getRoute().settings).toEqual({ model: 'm', b: '32' })
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('on an entry with another mark, or none: applies `otherwise` with a replace', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'other' })
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.entries).toEqual(['#explorer?model=m', '#explorer?model=m'])
    expect(window.index).toBe(1)
    expect(window.states).toEqual([null, { mark: 'other' }])

    const pasted = setup('#summary')
    pasted.window.navigate('#explorer?model=m&drawer=r1')
    pasted.store.leave('drawer', { drawer: null })
    pasted.window.flush()
    expect(pasted.window.entries).toEqual(['#summary', '#explorer?model=m'])
    expect(pasted.window.index).toBe(1)
  })

  // Codex #4: the two routes of closing, each from a sentinel page, checked by the exact address after close, where
  // the next Back lands and what Forward restores.
  it('a marked entry, from a sentinel page: open, switch run, step the batch, close', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ drawer: 'r2' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null })
    window.flush()
    // After close: the entry before the drawer opened, with the batch selected before it opened.
    expect(window.location.hash).toBe('#explorer?model=m&b=32')
    expect(window.entries).toHaveLength(3)
    // Forward restores the drawer as it was left: the run switched to and the batch stepped to.
    window.forward()
    expect(window.location.hash).toBe('#explorer?model=m&b=64&drawer=r2')
    expect(store.getRoute().settings).toEqual({ model: 'm', b: '64', drawer: 'r2' })
    window.back()
    // The next Back from the closed state lands on the sentinel.
    window.back()
    expect(window.location.hash).toBe('#summary?sentinel=1')
    expect(store.getRoute().page).toBe('summary')
  })

  it('an unmarked entry (a pasted drawer link), from a sentinel page: switch run, step the batch, close', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32&drawer=r1')
    store.set({ drawer: 'r2' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null })
    window.flush()
    // After close: the same entry without the drawer, keeping the batch stepped to; no entry added or removed.
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    expect(window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&b=64'])
    // Forward restores nothing: there is no entry after it.
    window.forward()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    // The next Back lands on the sentinel.
    window.back()
    expect(window.location.hash).toBe('#summary?sentinel=1')
  })

  it('after a reload, a marked entry still goes back and an unmarked one still replaces', () => {
    const marked = setup('#summary?sentinel=1')
    marked.window.navigate('#explorer?model=m&b=32')
    marked.store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    marked.store.set({ b: 64 })
    marked.unsubscribe()
    // The reload: a new store over the same session history, which keeps each entry's state.
    const reloaded = createSettingsStore({ window: marked.window })
    reloaded.subscribe(() => {})
    expect(reloaded.getRoute().settings).toEqual({ model: 'm', b: '64', drawer: 'r1' })
    reloaded.leave('drawer', { drawer: null })
    marked.window.flush()
    expect(marked.window.location.hash).toBe('#explorer?model=m&b=32')
    marked.window.forward()
    expect(marked.window.location.hash).toBe('#explorer?model=m&b=64&drawer=r1')
    marked.window.back()
    marked.window.back()
    expect(marked.window.location.hash).toBe('#summary?sentinel=1')

    const pasted = setup('#summary?sentinel=1')
    pasted.window.navigate('#explorer?model=m&drawer=r1&b=32')
    pasted.unsubscribe()
    const again = createSettingsStore({ window: pasted.window })
    again.subscribe(() => {})
    again.set({ b: 64 })
    again.leave('drawer', { drawer: null })
    pasted.window.flush()
    expect(pasted.window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&b=64'])
    pasted.window.back()
    expect(pasted.window.location.hash).toBe('#summary?sentinel=1')
  })

  // Codex #17: the kit can report one close more than once (the close button, then the dialog's own close event).
  it('is idempotent per entry: a repeat before the Back lands goes back once only', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.leave('drawer', { drawer: null })
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(1)
  })

  it('is idempotent per entry: a replace written while the Back is on its way does not let a repeat go back again', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.leave('drawer', { drawer: null })
    // Something on the page replaces the address (a note's rewrite, a batch) before the Back lands.
    store.set({ b: 8 })
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(1)
  })

  it('is idempotent per entry: a repeat after the Back lands does nothing to the entry Back reached', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&drawer=r0')
    // The entry before is itself a drawer entry (made by a pasted link), so `otherwise` would change it.
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&drawer=r0')
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&drawer=r0')
    expect(window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&drawer=r0', '#explorer?model=m&drawer=r1'])
    expect(window.index).toBe(1)
  })

  it('acts again once the entry Back reached has changed, or a new drawer entry is pushed', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.leave('drawer', { drawer: null })
    window.flush()
    store.set({ drawer: 'r2' }, { history: 'push', mark: 'drawer' })
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(0)

    const other = setup('#explorer?model=m&drawer=r0')
    other.store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    other.store.leave('drawer', { drawer: null })
    other.window.flush()
    other.store.set({ b: 8 })
    other.store.leave('drawer', { drawer: null })
    expect(other.window.location.hash).toBe('#explorer?model=m&b=8')
  })

  // Slice 3 task 9 (portal-orch's call on Codex #4): both routes of closing end on the batch the reader last stepped to.
  // `keep` is written with a replace once the Back lands, or with `otherwise` on an unmarked entry.
  it('keep: a marked entry, from a sentinel page: after close the batch stepped to, Back to the sentinel, Forward restores the drawer', () => {
    const { store, window, changed } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ drawer: 'r2' })
    store.set({ b: 64 })
    changed.mockClear()
    store.leave('drawer', { drawer: null }, { b: 64 })
    // Queued: nothing has moved yet, and the keep waits for the Back.
    expect(window.location.hash).toBe('#explorer?model=m&b=64&drawer=r2')
    window.flush()
    // After close: the entry before the drawer, now with the batch stepped to; told once, with that batch.
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    expect(store.getRoute().settings).toEqual({ model: 'm', b: '64' })
    expect(changed).toHaveBeenCalledTimes(1)
    expect(window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&b=64', '#explorer?model=m&b=64&drawer=r2'])
    expect(window.index).toBe(1)
    // Forward restores the drawer as it was left: the run switched to and the batch stepped to; the mark kept.
    window.forward()
    expect(window.location.hash).toBe('#explorer?model=m&b=64&drawer=r2')
    expect(window.history.state).toEqual({ mark: 'drawer' })
    window.back()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    // The next Back from the closed state lands on the sentinel.
    window.back()
    expect(window.location.hash).toBe('#summary?sentinel=1')
  })

  it('keep: an unmarked entry (a pasted drawer link) applies keep with `otherwise`, in one replace', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32&drawer=r1')
    store.set({ drawer: 'r2' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    expect(window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&b=64'])
    window.back()
    expect(window.location.hash).toBe('#summary?sentinel=1')
  })

  it('keep: null removes the key on the entry Back reached (no batch was selected in the drawer)', () => {
    const { store, window } = setup('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ b: null })
    store.leave('drawer', { drawer: null }, { b: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(0)
  })

  it('keep: the entry Back reached keeps its own state, and a repeat close after the Back lands changes nothing', () => {
    const { store, window } = setup('#explorer?model=m&b=32')
    window.history.replaceState({ mark: 'other' }, '', '#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    window.flush()
    expect(window.states[0]).toEqual({ mark: 'other' })
    // The kit's second notice, after the Back has landed, with another keep: nothing moves, nothing is written.
    store.leave('drawer', { drawer: null }, { b: 8 })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    expect(window.entries).toEqual(['#explorer?model=m&b=64', '#explorer?model=m&b=64&drawer=r1'])
  })

  it('keep: a repeat before the Back lands goes back once and keeps once', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
    expect(window.index).toBe(1)
  })

  it('keep: a replace written while the Back is on its way does not lose the keep', () => {
    const { store, window } = setup('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    store.set({ slo: 30 })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m&b=64')
  })

  it('keep: after a reload, a marked entry still goes back and keeps the batch', () => {
    const marked = setup('#summary?sentinel=1')
    marked.window.navigate('#explorer?model=m&b=32')
    marked.store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    marked.store.set({ b: 64 })
    marked.unsubscribe()
    const reloaded = createSettingsStore({ window: marked.window })
    reloaded.subscribe(() => {})
    reloaded.leave('drawer', { drawer: null }, { b: 64 })
    marked.window.flush()
    expect(marked.window.location.hash).toBe('#explorer?model=m&b=64')
    marked.window.forward()
    expect(marked.window.location.hash).toBe('#explorer?model=m&b=64&drawer=r1')
  })

  it('keep: a Back the reader takes after the close lands goes to the sentinel and rewrites nothing more', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m&b=32')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    store.set({ b: 64 })
    store.leave('drawer', { drawer: null }, { b: 64 })
    window.flush()
    window.back()
    expect(window.location.hash).toBe('#summary?sentinel=1')
    expect(window.entries).toEqual(['#summary?sentinel=1', '#explorer?model=m&b=64', '#explorer?model=m&b=64&drawer=r1'])
  })

  it('a close reported after the reader pressed Back does not move again', () => {
    const { store, window } = setup('#summary?sentinel=1')
    window.navigate('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    window.back()
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(1)
    expect(window.entries).toHaveLength(3)
  })
})

describe('hrefWith', () => {
  it('is the current address with the patch applied, every other key kept, and writes nothing', () => {
    const { store, window, changed } = setup('#explorer?model=m&kw_rngd=15&zzz=1&on=a%7Eb&b=32')
    expect(store.hrefWith({ drawer: 'r1' })).toBe('#explorer?model=m&kw_rngd=15&zzz=1&on=a%7Eb&b=32&drawer=r1')
    expect(store.hrefWith({ b: null, drawer: 'a+b' })).toBe('#explorer?model=m&kw_rngd=15&zzz=1&on=a%7Eb&drawer=a%2Bb')
    expect(store.hrefWith({})).toBe(window.location.hash)
    expect(window.entries).toHaveLength(1)
    expect(changed).not.toHaveBeenCalled()
  })

  it('names the page set would write: #embed leaves the alias when the patch names the task', () => {
    const { store } = setup('#embed?model=m')
    expect(store.hrefWith({ drawer: 'r' })).toBe('#embed?model=m&drawer=r')
    expect(store.hrefWith({ task: 'text' })).toBe('#explorer?model=m&task=text')
  })
})

// Slice 6 plan, Codex #13: a server power typed on another page reaches the page Back returns to (the old rule,
// common.js:297-308: kw_ keys the arriving address lacks are added from the one left), and only kw_ keys do. Releases
// joins the pages that carry them; these hold the rule it relies on, through Forward, clearing and retyping.
describe('carried kw_ keys across Back and Forward (Codex #13 on the slice 6 plan)', () => {
  // Explorer, then the Releases tab (a new entry, its kw_ keys carried), then a server power typed there (a replace).
  function fromExplorer(start: string) {
    const s = setup(start)
    s.store.open('releases')
    return s
  }
  it('Explorer with no override: a figure set on Releases is on Explorer after Back', () => {
    const { store, window } = fromExplorer('#explorer?model=m&slo=20')
    store.set({ kw_rngd: 5 })
    expect(window.entries).toEqual(['#explorer?model=m&slo=20', '#releases?kw_rngd=5'])
    window.back()
    expect(store.getRoute().settings).toEqual({ model: 'm', slo: '20', kw_rngd: '5' })
    expect(window.location.hash).toBe('#explorer?model=m&slo=20&kw_rngd=5')
    // Added with a replace: Back did not add an entry.
    expect(window.entries).toEqual(['#explorer?model=m&slo=20&kw_rngd=5', '#releases?kw_rngd=5'])
  })
  it('only kw_ keys come back: a Releases SLO, rack or view is not carried to Explorer', () => {
    const { store, window } = fromExplorer('#explorer?model=m&slo=20')
    store.set({ slo: 30, rack: 12, view: 'arrows', kw_rngd: 5 })
    window.back()
    expect(store.getRoute().settings).toEqual({ model: 'm', slo: '20', kw_rngd: '5' })
  })
  it('an override Explorer already names wins over the one set on Releases', () => {
    const { store, window } = fromExplorer('#explorer?kw_rngd=4')
    expect(window.location.hash).toBe('#releases?kw_rngd=4')
    store.set({ kw_rngd: 5 })
    window.back()
    expect(store.getRoute().settings).toEqual({ kw_rngd: '4' })
    expect(window.location.hash).toBe('#explorer?kw_rngd=4')
  })
  it('unrelated kw_ keys: each is carried on its own, Explorer\'s own kept', () => {
    const { store, window } = fromExplorer('#explorer?kw_rtx=8')
    store.set({ kw_h100: 11, kw_other: 7 })
    window.back()
    expect(store.getRoute().settings).toEqual({ kw_rtx: '8', kw_h100: '11', kw_other: '7' })
  })
  it('Forward returns to Releases as it was left; Explorer\'s kw_ keys it lacks are added to it', () => {
    const { store, window } = fromExplorer('#explorer?model=m')
    store.set({ kw_rngd: 5 })
    window.back()
    store.set({ kw_rtx: 9 })
    window.forward()
    expect(store.getRoute()).toEqual({ page: 'releases', settings: { kw_rngd: '5', kw_rtx: '9' }, addressPage: 'releases' })
  })
  it('a figure cleared on Releases takes nothing from Explorer: Explorer keeps its own, or has none', () => {
    const own = fromExplorer('#explorer?kw_rngd=4')
    own.store.set({ kw_rngd: null })
    expect(own.window.location.hash).toBe('#releases')
    own.window.back()
    expect(own.store.getRoute().settings).toEqual({ kw_rngd: '4' })
    const none = fromExplorer('#explorer?model=m')
    none.store.set({ kw_rngd: 5 })
    none.store.set({ kw_rngd: null })
    none.window.back()
    expect(none.store.getRoute().settings).toEqual({ model: 'm' })
  })
  it('a figure retyped on Releases: the last one comes back', () => {
    const { store, window } = fromExplorer('#explorer')
    store.set({ kw_rngd: 5 })
    store.set({ kw_rngd: 6 })
    window.back()
    expect(store.getRoute().settings).toEqual({ kw_rngd: '6' })
  })
})

// Feedback round 1, F8 and Codex #9: the shell remembers each region's scroll per history entry, through an identity the
// store keeps in the entry's history state. It is given lazily (the first time it is asked for on an entry), kept
// beside the store's mark, and is never the address: two entries with the same address are two entries.
describe('entry identity in the history state', () => {
  it('gives the current entry an id once, in its state, without changing the address or adding an entry', () => {
    const { store, window } = setup('#explorer?model=m')
    const id = store.entry()
    expect(typeof id).toBe('string')
    expect(id.length).toBeGreaterThan(0)
    expect(store.entry()).toBe(id)
    expect(window.entries).toEqual(['#explorer?model=m'])
    expect(window.history.state).toEqual({ entry: id })
  })

  it('keeps the mark beside the id, and the id through a replace', () => {
    const { store, window } = setup('#explorer?model=m')
    store.set({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    const id = store.entry()
    expect(window.history.state).toEqual({ mark: 'drawer', entry: id })
    store.set({ b: 64 })
    expect(store.entry()).toBe(id)
    expect(window.history.state).toEqual({ mark: 'drawer', entry: id })
    // leave still finds the mark and goes back.
    store.leave('drawer', { drawer: null })
    window.flush()
    expect(window.index).toBe(0)
  })

  it('gives each entry its own id, the same address twice included, and finds each again on Back and Forward', () => {
    const { store, window } = setup('#explorer')
    const first = store.entry()
    store.open('data')
    const second = store.entry()
    store.open('explorer')
    const third = store.entry()
    expect(new Set([first, second, third]).size).toBe(3)
    expect(window.entries[0]).toBe(window.entries[2])
    window.back()
    expect(store.entry()).toBe(second)
    window.back()
    expect(store.entry()).toBe(first)
    window.forward()
    window.forward()
    expect(store.entry()).toBe(third)
  })

  it('an entry a link made (no state) gets its own id; the one before keeps its own', () => {
    const { store, window } = setup('#data')
    const data = store.entry()
    window.navigate('#run?id=r')
    const run = store.entry()
    expect(run).not.toBe(data)
    window.back()
    expect(store.entry()).toBe(data)
  })

  it('a reload (a new store over the same window) finds the same id', () => {
    const window = createFakeWindow('#explorer')
    const id = createSettingsStore({ window }).entry()
    expect(createSettingsStore({ window }).entry()).toBe(id)
  })

  it('asking for the id tells nobody: nothing about the route changed', () => {
    const { store, changed } = setup('#explorer')
    store.entry()
    expect(changed).not.toHaveBeenCalled()
  })
})

describe('entry identity leaves the address as written', () => {
  it('an address the codec would write differently is not rewritten when its id is given', () => {
    const { store, window } = setup('#data?q=a%20b&q=c%20d')
    store.entry()
    expect(window.entries).toEqual(['#data?q=a%20b&q=c%20d'])
  })
})

describe('two neighbouring entries with the same address (feedback round 1 task 13; Codex code review #2)', () => {
  it('Back and Forward between them tell the subscribers once each, and the entry is the one reached', () => {
    const { store, window, changed } = setup('#data?by=model')
    const first = store.entry()
    // The Data tab in the bar (a link), then the Model tab (a replace): the new entry has the first one's address.
    window.navigate('#data')
    store.set({ by: 'model' })
    const second = store.entry()
    expect(window.entries).toEqual(['#data?by=model', '#data?by=model'])
    expect(second).not.toBe(first)
    changed.mockClear()
    window.back()
    expect(changed).toHaveBeenCalledTimes(1)
    expect(store.entry()).toBe(first)
    window.forward()
    expect(changed).toHaveBeenCalledTimes(2)
    expect(store.entry()).toBe(second)
  })

  it('one step of Back still tells once (popstate and hashchange), and asking for the id tells nobody', () => {
    const { store, window, changed } = setup('#explorer')
    store.entry()
    window.navigate('#data')
    store.entry()
    changed.mockClear()
    window.back()
    expect(changed).toHaveBeenCalledTimes(1)
    store.entry()
    expect(changed).toHaveBeenCalledTimes(1)
  })
})
