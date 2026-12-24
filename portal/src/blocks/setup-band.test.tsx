// The band of settings under a page's title (layout plan, task 4). Below 60rem (its lines and sheets) it is read in a
// browser by scripts/summary-checks.mjs.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SetupBand } from './setup-band'

const pick = (key: string, label: string, n = 2) => ({ key, label, value: 'a', options: ['a', 'b'].slice(0, n).map((v) => ({ value: v, label: v })), widest: ['a', 'bbb'] })
const html = renderToStaticMarkup(
  <SetupBand
    groups={[
      { id: 'scenario', title: 'Scenario', line: 'Text', controls: [pick('task', 'Task')] },
      { id: 'compare', title: 'Compare', line: 'RNGD', controls: [pick('rngd', 'furiosa-llm', 0), pick('dev', 'Devices')] },
    ]}
    onSelect={() => {}}
  />,
)

describe('SetupBand', () => {
  it('each group is named by its caption and holds its selects in order', () => {
    const ids = [...html.matchAll(/role="group" aria-labelledby="([^"]+)"/g)].map((m) => m[1])
    expect(ids.map((id) => html.split(`id="${id}">`)[1]?.split('<')[0])).toEqual(['Scenario', 'Compare'])
    expect([...html.matchAll(/data-control="([^"]*)"/g)].map((m) => m[1])).toEqual(['task', 'dev'])
  })
  it('a select with nothing to choose keeps its place', () => {
    expect([...html.matchAll(/data-not-drawn="([^"]*)"/g)].map((m) => m[1])).toEqual(['rngd'])
  })
  it('the lines of a narrow page are not drawn on a wide one', () => {
    expect(html).not.toContain('Change')
  })
})
