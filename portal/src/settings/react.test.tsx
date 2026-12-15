import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createFakeWindow } from './fake-window'
import { positiveNumberParam, textParam } from './params'
import { SettingsProvider, useHrefFor, useHrefWith, useLeave, useRoute, useRouteNow, useSetSettings, useSetting } from './react'
import { createSettingsStore } from './store'

function Probe() {
  const route = useRoute()
  const [b] = useSetting('b', textParam)
  const [kw] = useSetting('kw_rngd', positiveNumberParam)
  const [missing] = useSetting('nothing', textParam)
  const hrefFor = useHrefFor()
  return (
    <p>
      {route.page}|{b}|{String(kw)}|{String(missing)}|{hrefFor('data')}
    </p>
  )
}

describe('the hooks', () => {
  it('read the route, settings through their reader, and links with carried keys', () => {
    const store = createSettingsStore({ window: createFakeWindow('#run?id=r&b=08&kw_rngd=15') })
    const html = renderToString(
      <SettingsProvider store={store}>
        <Probe />
      </SettingsProvider>,
    )
    expect(html).toBe('<p>run|08|15|undefined|#data?kw_rngd=15</p>'.replace(/\|/g, '<!-- -->|<!-- -->'))
  })

  it('fail clearly outside a provider', () => {
    expect(() => renderToString(<Probe />)).toThrow(/SettingsProvider/)
  })
})

describe('useSetSettings', () => {
  it('changes several keys in one step, with the history mode given', () => {
    const window = createFakeWindow('#explorer?model=m&on=a%7Eb')
    const store = createSettingsStore({ window })
    let setSettings: ReturnType<typeof useSetSettings> | undefined
    function Grab() {
      setSettings = useSetSettings()
      return null
    }
    renderToString(
      <SettingsProvider store={store}>
        <Grab />
      </SettingsProvider>,
    )
    setSettings?.({ counts: 'hand', rn: 4, gn: 2 }, { history: 'push' })
    expect(window.entries).toEqual(['#explorer?model=m&on=a%7Eb', '#explorer?model=m&on=a%7Eb&counts=hand&rn=4&gn=2'])
    setSettings?.({ counts: 'same', rn: null, gn: undefined })
    expect(window.entries).toEqual(['#explorer?model=m&on=a%7Eb', '#explorer?model=m&on=a%7Eb&counts=same'])
  })
})

describe('useHrefWith and useLeave (slice 3, task 2)', () => {
  it('useHrefWith: the current address with a patch applied, every key kept', () => {
    const store = createSettingsStore({ window: createFakeWindow('#explorer?model=m&b=32&kw_rngd=15') })
    function Link() {
      const hrefWith = useHrefWith()
      return <a href={hrefWith({ drawer: 'r 1' })}>r</a>
    }
    const html = renderToString(
      <SettingsProvider store={store}>
        <Link />
      </SettingsProvider>,
    )
    expect(html).toBe('<a href="#explorer?model=m&amp;b=32&amp;kw_rngd=15&amp;drawer=r+1">r</a>')
  })

  it('a push with a mark through useSetSettings, then useLeave: back to the entry before', () => {
    const window = createFakeWindow('#explorer?model=m')
    const store = createSettingsStore({ window })
    store.subscribe(() => {})
    let setSettings: ReturnType<typeof useSetSettings> | undefined
    let leave: ReturnType<typeof useLeave> | undefined
    function Grab() {
      setSettings = useSetSettings()
      leave = useLeave()
      return null
    }
    renderToString(
      <SettingsProvider store={store}>
        <Grab />
      </SettingsProvider>,
    )
    setSettings?.({ drawer: 'r1' }, { history: 'push', mark: 'drawer' })
    expect(window.states).toEqual([null, { mark: 'drawer' }])
    leave?.('drawer', { drawer: null })
    window.flush()
    expect(window.location.hash).toBe('#explorer?model=m')
    expect(window.index).toBe(0)
  })
})

// Slice 7 task 5 (Data's "Download CSV", the plan's Codex review, #10): a click reads the route at the moment it is
// handled, not the one the page was drawn with, so a search committed by leaving the field just before the click is in it.
describe('useRouteNow', () => {
  it('reads the store\'s route when called, after changes made since the draw', () => {
    const store = createSettingsStore({ window: createFakeWindow('#data?hw=RNGD') })
    let now: (() => ReturnType<typeof store.getRoute>) | undefined
    function Grab() {
      now = useRouteNow()
      return null
    }
    renderToString(
      <SettingsProvider store={store}>
        <Grab />
      </SettingsProvider>,
    )
    expect(now?.().settings).toEqual({ hw: 'RNGD' })
    store.set({ q: 'QWEN3' })
    expect(now?.().settings).toEqual({ hw: 'RNGD', q: 'QWEN3' })
  })
})
