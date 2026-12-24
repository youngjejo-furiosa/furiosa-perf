// The list of a ranked result (layout plan, task 3): the rows Featured or All keeps of a ranking and the search narrows,
// and the line under the search. The plan's five states, both units, no featured list, and rows that are listed with no
// multiple (a pair whose two runs were sent differently, or a side with no value), which are never counted as ranked.
import { describe, expect, it } from 'vitest'
import { modelList, type ModelListInput } from './model-list'

interface Row {
  model: string
  ratio: number | null
}
const row = (model: string, ratio: number | null = 1): Row => ({ model, ratio })
// 54 ranked, five of them featured: Qwen-0 and Qwen-1 are featured and match "qwen", with fourteen Qwens more.
const RANKED = [...Array.from({ length: 16 }, (_, i) => row(`Qwen-${i}`)), ...Array.from({ length: 38 }, (_, i) => row(`Llama-${i}`))]
const FEATURED = ['Qwen-1', 'Qwen-0', 'Llama-0', 'Llama-1', 'Llama-2', 'not-ranked']
const list = (over: Partial<ModelListInput<Row>> = {}, unit: 'model' | 'row' = 'model') =>
  modelList({ ranked: RANKED, featured: FEATURED, show: 'featured', q: '', counts: (r) => r.ratio !== null, ...over }, unit)
const names = (over: Partial<ModelListInput<Row>> = {}) => list(over).rows.map((r) => r.model)

describe('the rows', () => {
  it('Featured keeps the listed models in ranked order; All keeps every row; the list given is left as it is', () => {
    expect(names()).toEqual(['Qwen-0', 'Qwen-1', 'Llama-0', 'Llama-1', 'Llama-2'])
    expect(names({ show: 'all' })).toEqual(RANKED.map((r) => r.model))
    expect(RANKED).toHaveLength(54)
  })
  it('the search keeps the rows whose name holds the text, in any case and without the spaces around it', () => {
    for (const q of ['qwen', 'QWEN', ' Qwen ', 'wen-']) expect(names({ show: 'all', q }), q).toHaveLength(16)
    expect(names({ q: 'qwen' })).toEqual(['Qwen-0', 'Qwen-1'])
    expect(names({ show: 'all', q: 'wen-15' })).toEqual(['Qwen-15'])
    // The text is text, not a pattern.
    expect(names({ show: 'all', q: '.*' })).toEqual([])
    // Spaces alone are no search.
    expect(list({ q: '  ' })).toEqual(list())
  })
})

describe('the line under the search', () => {
  it('Featured, no search: the featured of every one ranked', () => {
    expect(list()).toMatchObject({ count: '5 of 54 models', inAll: undefined, empty: undefined })
    expect(list({ ranked: [row('Qwen-0'), row('Qwen-1')] }).count).toBe('2 of 2 models')
  })
  it('Featured, some match: how many of the featured, and how many more there are in All', () => {
    expect(list({ q: 'qwen' })).toMatchObject({ count: '2 of 5 featured match', inAll: { count: 14, text: '14 more in All' }, empty: undefined })
    // Nothing more in All: no button.
    expect(list({ q: 'llama-2', ranked: RANKED.slice(0, 19) })).toMatchObject({ count: '1 of 5 featured matches', inAll: undefined })
  })
  it('Featured, none match but All has some', () => {
    expect(list({ q: 'qwen-7' })).toMatchObject({ rows: [], count: 'No featured model matches', inAll: { count: 1, text: '1 more in All' }, empty: 'no-featured-match' })
  })
  it('All, searching', () => {
    expect(list({ show: 'all', q: 'qwen' })).toMatchObject({ count: '16 of 54 models match', inAll: undefined, empty: undefined })
    expect(list({ show: 'all', q: 'qwen-7' }).count).toBe('1 of 54 models matches')
  })
  it('nothing matches, under Featured and under All: one line, no button', () => {
    for (const show of ['featured', 'all'] as const) expect(list({ show, q: 'zzz' })).toMatchObject({ rows: [], count: 'No model matches', inAll: undefined, empty: 'no-match' })
  })
  it('All, no search: every one ranked', () => {
    expect(list({ show: 'all' })).toMatchObject({ count: '54 models', inAll: undefined, empty: undefined })
    expect(list({ show: 'all', ranked: [row('a')] }).count).toBe('1 model')
  })
  it('counts rows where the page ranks rows (Releases: a model at each device count)', () => {
    expect(list({}, 'row').count).toBe('5 of 54 rows')
    expect(list({ show: 'all' }, 'row').count).toBe('54 rows')
    expect(list({ show: 'all', q: 'qwen' }, 'row').count).toBe('16 of 54 rows match')
    expect(list({ q: 'qwen' }, 'row').count).toBe('2 of 5 featured match')
    expect(list({ show: 'all', q: 'zzz' }, 'row').count).toBe('No model matches')
  })
  it('no featured list: every row, whatever Show says; the search counts them all', () => {
    expect(list({ featured: [], show: 'all' })).toMatchObject({ count: '54 models', inAll: undefined })
    expect(list({ featured: [], show: 'all', q: 'qwen' })).toMatchObject({ count: '16 of 54 models match', inAll: undefined })
  })
  it('Featured holding none of the ranked: none of them, and the way to All', () => {
    expect(list({ featured: ['not-ranked'] })).toMatchObject({ rows: [], count: '0 of 54 models', inAll: { count: 54, text: '54 more in All' }, empty: 'no-featured' })
    expect(list({ featured: ['not-ranked'], q: 'qwen' })).toMatchObject({ count: 'No featured model matches', inAll: { count: 16, text: '16 more in All' }, empty: 'no-featured-match' })
  })
  it('nothing ranked: no line and no button, searching or not', () => {
    for (const q of ['', 'qwen']) for (const show of ['featured', 'all'] as const) expect(list({ ranked: [], show, q })).toEqual({ rows: [], count: '', inAll: undefined, empty: 'none-ranked' })
  })
})

describe('rows listed with no multiple: listed and found, never counted as ranked (Codex #7)', () => {
  const some = [...RANKED, row('Mixed-0', null), row('Mixed-1', null)]
  it('beside ranked ones, said apart', () => {
    expect(list({ ranked: some, show: 'all' })).toMatchObject({ count: '54 models, 2 unranked' })
    expect(list({ ranked: some, show: 'all' }).rows).toHaveLength(56)
    expect(list({ ranked: some, show: 'all', q: '-1' }).count).toBe('18 of 54 models, 1 unranked')
    // Not under Featured, which doesn't list them.
    expect(list({ ranked: some }).count).toBe('5 of 54 models')
    expect(list({ ranked: some, featured: [...FEATURED, 'Mixed-0'] }).count).toBe('5 of 54 models, 1 unranked')
    expect(list({ ranked: some, featured: [...FEATURED, 'Mixed-0'], q: '-0' }).count).toBe('2 of 5 featured, 1 unranked')
  })
  it('a search that finds only them', () => {
    expect(list({ ranked: some, show: 'all', q: 'mixed' })).toMatchObject({ count: '2 models match, none ranked', empty: undefined })
    expect(list({ ranked: some, show: 'all', q: 'mixed-1' })).toMatchObject({ count: '1 model matches, unranked', empty: undefined })
    expect(list({ ranked: some, featured: [...FEATURED, 'Mixed-0'], q: 'mixed' })).toMatchObject({ count: '1 featured matches, unranked', inAll: { count: 1, text: '1 more in All' } })
  })
  it('"more in All" counts them: All lists them', () => {
    expect(list({ ranked: some, q: 'mixed' })).toMatchObject({ rows: [], count: 'No featured model matches', inAll: { count: 2, text: '2 more in All' } })
  })
  it('a result of nothing else', () => {
    const none = [row('a', null), row('b', null), row('c', null)]
    expect(list({ ranked: none, featured: [], show: 'all' })).toMatchObject({ count: '3 models, none ranked', empty: undefined })
    expect(list({ ranked: none.slice(0, 1), featured: [], show: 'all' }).count).toBe('1 model, unranked')
    expect(list({ ranked: none, featured: ['a'], show: 'featured' })).toMatchObject({ count: '1 model, unranked', inAll: undefined })
  })
  it('Featured holding none of them, and none ranked: how many are listed in All, and that none is ranked (Codex on task 3, #2)', () => {
    const none = Array.from({ length: 12 }, (_, i) => row(`m-${i}`, null))
    expect(list({ ranked: none })).toMatchObject({ rows: [], count: '0 of 12 models, none ranked', inAll: { count: 12, text: '12 more in All' }, empty: 'no-featured' })
    expect(list({ ranked: none.slice(0, 1) }).count).toBe('0 of 1 model, none ranked')
  })
  it('no line is longer than one line of a phone holds, the button\'s words included (Codex on task 3, #4)', () => {
    // 277 px at 375: 47 characters of the caption's type (summary-checks measures the line itself).
    const lines: string[] = []
    const featured = Array.from({ length: 15 }, (_, i) => `f-${i}`)
    for (const [f, fx, o, ox] of [[15, 0, 39, 0], [12, 3, 29, 10], [0, 15, 0, 39], [0, 15, 29, 10], [5, 10, 0, 39], [0, 0, 0, 39], [0, 0, 39, 0]] as const) {
      const many = (n: number, name: string, ratio: number | null, from = 0) => Array.from({ length: n }, (_, i) => row(`${name}-${i + from}`, ratio))
      const ranked = [...many(f, 'f', 1), ...many(o, 'o', 1), ...many(fx, 'f', null, f), ...many(ox, 'o', null, o)]
      for (const show of ['featured', 'all'] as const)
        for (const q of ['', '-', 'f-1', 'o-1', 'zz'])
          for (const unit of ['model', 'row'] as const) {
            const l = modelList({ ranked, featured, show, q, counts: (r) => r.ratio !== null }, unit)
            lines.push([l.count, l.inAll?.text].filter(Boolean).join(', '))
          }
    }
    expect(lines.filter((l) => l.length > 47)).toEqual([])
    expect(new Set(lines).size).toBeGreaterThan(30)
  })
  it('without a rule, every row counts', () => {
    expect(modelList({ ranked: some, featured: [], show: 'all', q: '' }, 'row').count).toBe('56 rows')
  })
})
