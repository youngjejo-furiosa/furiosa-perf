import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { listChoices, rowChoices, showDrawn } from '../domain/show'
import { ModelsAndShow } from './models-show'

// Models and Show (feedback round 1, F17) as drawn: Show is drawn exactly where the shared rule says (show.ts showDrawn;
// code review #14: the rule was once tested on its own while the block decided by a condition of its own).
const show = { key: 'show' as const, label: 'Show', value: '10', options: rowChoices() }
const models = (value: 'featured' | 'all') => ({ key: 'show' as const, label: 'Models', value, options: listChoices() })
const drawn = (m: ReturnType<typeof models> | undefined) => renderToStaticMarkup(<ModelsAndShow models={m} show={show} onChange={() => {}} />)
const hasShow = (html: string) => /<label\b[^>]*>Show<\/label>/.test(html)

describe('ModelsAndShow: Show drawn by the shared rule', () => {
  it('under Featured: the chips, no Show', () => {
    expect(showDrawn(models('featured'))).toBe(false)
    expect(hasShow(drawn(models('featured')))).toBe(false)
    expect(drawn(models('featured'))).toContain('data-models-switch')
  })
  it('under All: the chips, then Show', () => {
    expect(showDrawn(models('all'))).toBe(true)
    expect(hasShow(drawn(models('all')))).toBe(true)
  })
  it('with no featured list: Show alone', () => {
    expect(showDrawn(undefined)).toBe(true)
    expect(hasShow(drawn(undefined))).toBe(true)
    expect(drawn(undefined)).not.toContain('data-models-switch')
  })
})
