// Show and "more" (D94): written before the module, against the old showOf, showSelect, applyShow and moreButton
// (common.js:399-417), with the featured lists the old featuredFor gives (common.js:20; Codex 17).
import { describe, expect, it } from 'vitest'
import { featuredFor } from './featured'
import { oldViewer } from './old-viewer.testing'
import { applyShow, featuredLine, listChoices, listOf, moreStep, rowChoices, SHOW_ALL_MODELS, showChoices, showOf, stepOf, type Show } from './show'

const OLD = oldViewer()

// What the old moreButton drew, as the step it writes and its text; undefined where it drew nothing.
function oldMore(shown: number, total: number, show: Show): { value: string; text: string } | undefined {
  const html = OLD.moreButton(shown, total, show)
  if (!html) return undefined
  const m = /data-v="([^"]*)">([^<]*)</.exec(html)
  if (!m) throw new Error(`no button in ${html}`)
  return { value: m[1] as string, text: m[2] as string }
}
// The old Show select's options.
function oldChoices(featured: readonly string[]): { value: string; label: string }[] {
  return [...OLD.showSelect('all', featured).matchAll(/<option value="([^"]*)"[^>]*>([^<]*)</g)].map((m) => ({
    value: m[1] as string,
    label: m[2] as string,
  }))
}
const ranked = (n: number) => Array.from({ length: n }, (_, i) => ({ model: `m${String(i).padStart(3, '0')}` }))

const FEATURED = ['m003', 'm001', 'm040', 'not-ranked']

describe('showOf: what Show asks for (common.js:400-403)', () => {
  it('10, 20 and 50 give that number; "all" gives all; anything else the featured list, or all without one', () => {
    expect(showOf('10', FEATURED)).toBe(10)
    expect(showOf('50', [])).toBe(50)
    expect(showOf('all', FEATURED)).toBe('all')
    expect(showOf('featured', FEATURED)).toBe('featured')
    expect(showOf(undefined, FEATURED)).toBe('featured')
    expect(showOf('featured', [])).toBe('all')
    expect(showOf('30', FEATURED)).toBe('featured')
    expect(showOf(undefined, [])).toBe('all')
  })
  it('a number is read as a number before it is checked, as the old `+st.show` (Codex 17, 18)', () => {
    for (const asked of ['010', '10.0', ' 10', '1e1', '0x0a', '+10'] as const) expect(showOf(asked, FEATURED), asked).toBe(10)
    expect(showOf('20.5', FEATURED)).toBe('featured')
    expect(showOf('', FEATURED)).toBe('featured')
  })
  it('an explicit empty featured list for the RNGD version overrides the default: no Featured, all shown (Codex 17)', () => {
    const lists = { default: ['a', 'b'], '2026.4.0': [] as string[] }
    expect(showOf(undefined, featuredFor(lists, '2026.4.0'))).toBe('all')
    expect(showOf(undefined, featuredFor(lists, '2026.3.0'))).toBe('featured')
    expect(showChoices(featuredFor(lists, '2026.4.0')).map((c) => c.value)).toEqual(['10', '20', '50', 'all'])
  })
  it('equals the old showOf on every value the address can hold, with and without a featured list', () => {
    const ASKED = [undefined, '', 'featured', 'all', 'All', '10', '20', '50', '5', '100', '010', '10.0', ' 10', '1e1', '0x14', '+50', '-10', 'NaN', 'top10']
    const LISTS: Record<string, string[]>[] = [{}, { default: ['a'] }, { default: ['a'], '2026.4.0': [] }, { '2026.4.0': ['b'] }]
    for (const lists of LISTS)
      for (const asked of ASKED) {
        OLD.setFeatured(lists)
        const featured = featuredFor(lists, '2026.4.0')
        expect(featured).toEqual(OLD.featuredFor('2026.4.0'))
        expect(showOf(asked, featured), `${JSON.stringify(lists)} ${asked}`).toBe(OLD.showOf({ show: asked }, OLD.featuredFor('2026.4.0')))
      }
  })
})

describe('showChoices: the Show select (common.js:404-407)', () => {
  it('Featured models only with a featured list, then Top 10, 20, 50 and All models', () => {
    expect(showChoices(FEATURED)).toEqual([
      { value: 'featured', label: 'Featured models' },
      { value: '10', label: 'Top 10' },
      { value: '20', label: 'Top 20' },
      { value: '50', label: 'Top 50' },
      { value: 'all', label: 'All models' },
    ])
    expect(showChoices([]).map((c) => c.value)).toEqual(['10', '20', '50', 'all'])
  })
  it('equals the old select, with and without a featured list', () => {
    for (const f of [FEATURED, []]) expect(showChoices(f)).toEqual(oldChoices(f))
  })
})

// The old button's words after the writing rule (separator.ts): "Show all 20 · 10 more" reads "Show all 20, 10 more".
const inComma = <T extends { text: string } | undefined>(step: T): T => (step ? { ...step, text: step.text.replace(' · ', ', ') } : step)

describe('applyShow and moreStep: the rows shown and the next step (common.js:409-417)', () => {
  it('featured keeps the listed models in ranked order; a number keeps the first N; all keeps all', () => {
    expect(applyShow(ranked(60), 'featured', FEATURED).map((x) => x.model)).toEqual(['m001', 'm003', 'm040'])
    expect(applyShow(ranked(60), 10, FEATURED)).toHaveLength(10)
    expect(applyShow(ranked(5), 50, FEATURED)).toHaveLength(5)
    expect(applyShow(ranked(60), 'all', FEATURED)).toHaveLength(60)
  })
  it('does not change the list it is given', () => {
    const list = ranked(30)
    applyShow(list, 10, FEATURED)
    expect(list).toHaveLength(30)
  })
  it('"more" steps to the first of 10, 20, 50 above what is shown and below the total, else to all', () => {
    expect(moreStep(10, 24, 10)).toEqual({ value: '20', text: 'Show top 20, 14 more' })
    expect(moreStep(20, 24, 20)).toEqual({ value: 'all', text: 'Show all 24, 4 more' })
    expect(moreStep(10, 120, 10)).toEqual({ value: '20', text: 'Show top 20, 110 more' })
    expect(moreStep(20, 120, 20)).toEqual({ value: '50', text: 'Show top 50, 100 more' })
    expect(moreStep(50, 120, 50)).toEqual({ value: 'all', text: 'Show all 120, 70 more' })
    expect(moreStep(24, 24, 'all')).toBeUndefined()
    expect(moreStep(5, 5, 10)).toBeUndefined()
  })
  it('a step equal to the total is not offered: with 50 ranked and 20 shown, "Show all 50", not "Show top 50" (Codex 17)', () => {
    expect(moreStep(20, 50, 20)).toEqual({ value: 'all', text: 'Show all 50, 30 more' })
    expect(moreStep(10, 20, 10)).toEqual({ value: 'all', text: 'Show all 20, 10 more' })
  })
  it('with 50 shown, Top 50 is not offered again (the step must be above what is shown)', () => {
    expect(moreStep(50, 51, 50)).toEqual({ value: 'all', text: 'Show all 51, 1 more' })
  })
  it('no step under Featured (F17): a hand-picked list does not lead to another list, whatever it hides', () => {
    expect(moreStep(5, 24, 'featured')).toBeUndefined()
    expect(moreStep(0, 1, 'featured')).toBeUndefined()
    expect(moreStep(3, 3, 'featured')).toBeUndefined()
  })
  it('equals the old applyShow for every Show, and the old moreButton under Top N and All, for 0, 5, 10, 20, 24, 50, 51 and 120 models, with and without a featured list', () => {
    let n = 0
    for (const total of [0, 5, 10, 20, 24, 50, 51, 120])
      for (const featured of [FEATURED, ['m000', 'm005', 'm010', 'm020', 'm050', 'm119'], []])
        for (const asked of [undefined, 'featured', '10', '20', '50', 'all']) {
          const show = showOf(asked, featured)
          const oldList = ranked(total)
          OLD.applyShow(oldList, show, featured)
          const rows = applyShow(ranked(total), show, featured)
          const at = `${total} ${JSON.stringify(featured)} ${asked}`
          expect(rows, at).toEqual(oldList)
          if (show !== 'featured') expect(moreStep(rows.length, total, show), at).toEqual(inComma(oldMore(oldList.length, total, show)))
          n++
        }
    expect(n).toBe(8 * 3 * 6)
  })
})

describe('Models and Show (F17): two questions, two controls', () => {
  it('Models is Featured only for the featured list; every number and "all" is All', () => {
    expect(listOf('featured')).toBe('featured')
    for (const s of [10, 20, 50, 'all'] as const) expect(listOf(s)).toBe('all')
  })
  it('the Models chips: Featured, then All; their values are the address\'s own', () => {
    expect(listChoices()).toEqual([
      { value: 'featured', label: 'Featured' },
      { value: 'all', label: 'All' },
    ])
  })
  it('the Show select under All: Top 10, 20, 50 and All models, the old select less its Featured option', () => {
    expect(rowChoices()).toEqual([
      { value: '10', label: 'Top 10' },
      { value: '20', label: 'Top 20' },
      { value: '50', label: 'Top 50' },
      { value: 'all', label: 'All models' },
    ])
    expect(rowChoices()).toEqual(oldChoices(FEATURED).filter((c) => c.value !== 'featured'))
    expect(rowChoices()).toEqual(showChoices([]))
  })
  it('the two controls together offer every value the old select did, and no other', () => {
    const together = [...new Set([...listChoices().map((c) => c.value), ...rowChoices().map((c) => c.value)])].sort()
    expect(together).toEqual(oldChoices(FEATURED).map((c) => c.value).sort())
  })
})

describe('stepOf: the one button the list or its empty line draws (F17; Codex #14)', () => {
  it('under Top N and All, the "more" step as before', () => {
    expect(stepOf(10, 24, 10)).toEqual(moreStep(10, 24, 10))
    expect(stepOf(50, 120, 50)).toEqual({ value: 'all', text: 'Show all 120, 70 more' })
    expect(stepOf(24, 24, 'all')).toBeUndefined()
  })
  it('under Featured with featured rows shown: no button, however many are hidden', () => {
    expect(stepOf(5, 24, 'featured')).toBeUndefined()
    expect(stepOf(1, 120, 'featured')).toBeUndefined()
  })
  it('under Featured hiding every ranked model: "Show all models", writing show=all', () => {
    expect(stepOf(0, 1, 'featured')).toEqual({ value: 'all', text: SHOW_ALL_MODELS })
    expect(stepOf(0, 24, 'featured')).toEqual({ value: 'all', text: 'Show all models' })
  })
  it('a ranking that is genuinely empty has no button under any Show', () => {
    for (const s of ['featured', 10, 20, 50, 'all'] as const) expect(stepOf(0, 0, s), String(s)).toBeUndefined()
  })
})

describe('featuredLine: what Featured holds, as a count (F18)', () => {
  it('counts the featured models shown against every model ranked', () => {
    expect(featuredLine(5, 32)).toBe('5 featured models of 32 ranked.')
    expect(featuredLine(0, 24)).toBe('0 featured models of 24 ranked.')
    expect(featuredLine(3, 3)).toBe('3 featured models of 3 ranked.')
  })
  it('one is said in the singular, on either side', () => {
    expect(featuredLine(1, 32)).toBe('1 featured model of 32 ranked.')
    expect(featuredLine(1, 1)).toBe('1 featured model of 1 ranked.')
  })
  it('counts rows where the page ranks rows (Releases: a model at each device count; Codex #16)', () => {
    expect(featuredLine(5, 13, 'row')).toBe('5 featured rows of 13 ranked.')
    expect(featuredLine(1, 13, 'row')).toBe('1 featured row of 13 ranked.')
  })
})
