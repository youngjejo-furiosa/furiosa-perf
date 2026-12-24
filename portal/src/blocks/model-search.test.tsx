import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CLEAR_SEARCH, ModelSearch, SEARCH_MODELS, type ModelSearchProps } from './model-search'

// The search row's markup (layout plan, task 3). What typing, the keys and the switch do is read in a browser
// (summary-checks and releases-checks, part `search`).
const NOTHING = () => {}
const SHOW = { label: 'Models', value: 'featured', options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] }
const draw = (props: Partial<ModelSearchProps> = {}) =>
  renderToStaticMarkup(<ModelSearch q="" show={SHOW} view={{ count: '5 of 54 models', inAll: undefined }} onSearch={NOTHING} onShow={NOTHING} onEnterList={NOTHING} {...props} />)
const line = (html: string) => (/<p [^>]*data-model-count=""[^>]*>([\s\S]*?)<\/p>/.exec(html)?.[1] ?? 'none').replace(/<[^>]+>/g, '')
const items = (html: string) => [...html.matchAll(/<button\b([^>]*)data-value="([^"]+)"/g)].map((m) => m[2])

describe('ModelSearch', () => {
  it('the field is named and holds the text as typed; no clear button while it is empty', () => {
    expect(draw()).toContain(`aria-label="${SEARCH_MODELS}"`)
    expect(draw()).not.toContain(CLEAR_SEARCH)
    const typed = draw({ q: ' qwen ' })
    expect(typed).toContain('value=" qwen "')
    expect(typed).toContain(`aria-label="${CLEAR_SEARCH}"`)
  })
  it('the switch, named Models, only where a featured list applies', () => {
    expect(items(draw())).toEqual(['featured', 'all'])
    expect(draw()).toContain('aria-label="Models"')
    expect(items(draw({ show: undefined }))).toEqual([])
  })
  it('the line under them is read out as it changes, says the way to All after a comma, and stays, blank, with nothing to say', () => {
    expect(draw()).toMatch(/<p class="model-search-count" data-model-count="" role="status">/)
    expect(line(draw())).toBe('5 of 54 models')
    const inAll = { count: 14, text: '14 more in All' }
    expect(line(draw({ view: { count: '2 of 5 featured match', inAll } }))).toBe('2 of 5 featured match, 14 more in All')
    expect(draw({ view: { count: 'No featured model matches', inAll } })).toMatch(/<button [^>]*>14 more in All<\/button>/)
    expect(line(draw({ view: undefined }))).toBe('')
  })
})
