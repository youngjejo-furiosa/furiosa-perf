// What the old page's one Show select and its "more" button become on the new pages (feedback round 1 task 8, F17,
// F18), worked out from the old page's own facts: the parity's expectation for RNGD vs GPU and Releases. Written before
// show-facts.mjs.
import { describe, expect, it } from 'vitest'
import { drawnShow, expectedFeaturedLine, expectedShowDrawn, expectedStep, showValues } from './show-facts.mjs'

const OLD_OPTIONS = [
  { value: 'featured', label: 'Featured models' },
  { value: '10', label: 'Top 10' },
  { value: '20', label: 'Top 20' },
  { value: '50', label: 'Top 50' },
  { value: 'all', label: 'All models' },
]
const ROWS = [['10', 'Top 10'], ['20', 'Top 20'], ['50', 'Top 50'], ['all', 'All models']]

describe('expectedShowDrawn: the old select as Models and Show (F17)', () => {
  it('Featured: the chips on Featured, no Show', () => {
    expect(expectedShowDrawn({ label: 'Show', value: 'featured', shown: 'Featured models', options: OLD_OPTIONS })).toEqual({
      models: { label: 'Models', shown: 'Featured', options: ['Featured', 'All'] },
      show: null,
    })
  })
  it('Top N or All models: the chips on All, Show on the same choice, its options the old less Featured', () => {
    expect(expectedShowDrawn({ label: 'Show', value: '20', shown: 'Top 20', options: OLD_OPTIONS })).toEqual({
      models: { label: 'Models', shown: 'All', options: ['Featured', 'All'] },
      show: { label: 'Show', shown: 'Top 20', options: ROWS },
    })
    expect(expectedShowDrawn({ label: 'Show', value: 'all', shown: 'All models', options: OLD_OPTIONS }).show?.shown).toBe('All models')
  })
  it('no featured list: no chips, Show alone, as before', () => {
    expect(expectedShowDrawn({ label: 'Show', value: 'all', shown: 'All models', options: OLD_OPTIONS.slice(1) })).toEqual({
      models: null,
      show: { label: 'Show', shown: 'All models', options: ROWS },
    })
  })
})

describe('drawnShow: what the new page draws for the two', () => {
  const blob = { show: { options: ROWS.map(([value, label]) => ({ value, label })) }, models: { options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] } }
  it('reads the chips from the bar and the select with its options from the blob', () => {
    const bar = [
      { label: 'Metric', shown: 'TPS per kW', kind: 'select' },
      { label: 'Models', shown: 'All', kind: 'chips', options: ['Featured', 'All'] },
      { label: 'Show', shown: 'Top 10', kind: 'select' },
    ]
    expect(drawnShow(bar, blob)).toEqual({
      models: { label: 'Models', shown: 'All', options: ['Featured', 'All'] },
      show: { label: 'Show', shown: 'Top 10', options: ROWS },
    })
  })
  it('nothing drawn is null, never the blob’s', () => {
    expect(drawnShow([{ label: 'Metric', shown: 'x', kind: 'select' }], blob)).toEqual({ models: null, show: null })
  })
  it('equals the expectation on Featured and on Top 10', () => {
    expect(drawnShow([{ label: 'Models', shown: 'Featured', kind: 'chips', options: ['Featured', 'All'] }], blob)).toEqual(
      expectedShowDrawn({ label: 'Show', value: 'featured', shown: 'Featured models', options: OLD_OPTIONS }),
    )
  })
})

describe('showValues: the values the controls write, together, in the old select’s order', () => {
  it('Models’ Featured, then Show’s; the old select’s values with a featured list', () => {
    expect(showValues(blob2(true))).toEqual(['featured', '10', '20', '50', 'all'])
    expect(showValues(blob2(false))).toEqual(['10', '20', '50', 'all'])
  })
  it('a value written by Models only (its All) is in Show’s list too, so nothing is lost or added', () => {
    expect(showValues({ ...blob2(true), show: { options: [{ value: '10', label: 'Top 10' }] } })).toEqual(['featured', '10', 'all'])
  })
})
/** @param {boolean} featured */
function blob2(featured) {
  return {
    show: { options: ROWS.map(([value, label]) => ({ value, label })) },
    ...(featured ? { models: { options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] } } : {}),
  }
}

describe('expectedStep: the step button (F17; Codex #14)', () => {
  const more = { value: 'all', text: 'Show all 32 · 27 more' }
  it('under Top N and All: the old step', () => {
    expect(expectedStep(more, false, 10)).toEqual(more)
    expect(expectedStep(null, false, 32)).toBeNull()
  })
  it('under Featured with featured rows shown: none', () => {
    expect(expectedStep(more, true, 5)).toBeNull()
    expect(expectedStep(null, true, 5)).toBeNull()
  })
  it('under Featured hiding every ranked row: "Show all models", writing all', () => {
    expect(expectedStep({ value: 'all', text: 'Show all 1 · 1 more' }, true, 0)).toEqual({ value: 'all', text: 'Show all models' })
  })
  it('nothing ranked at all: none', () => {
    expect(expectedStep(null, true, 0)).toBeNull()
  })
})

describe('expectedFeaturedLine: the count while Models is Featured (F18)', () => {
  it('counts what is shown of what is ranked, in the page’s unit', () => {
    expect(expectedFeaturedLine(true, 5, 32, 'model')).toBe('5 featured models of 32 ranked.')
    expect(expectedFeaturedLine(true, 1, 13, 'row')).toBe('1 featured row of 13 ranked.')
    expect(expectedFeaturedLine(true, 0, 1, 'model')).toBe('0 featured models of 1 ranked.')
  })
  it('none under Top N and All, and none with nothing ranked', () => {
    expect(expectedFeaturedLine(false, 10, 32, 'model')).toBeNull()
    expect(expectedFeaturedLine(true, 0, 0, 'model')).toBeNull()
    expect(expectedFeaturedLine(true, 0, null, 'row')).toBeNull()
  })
})
