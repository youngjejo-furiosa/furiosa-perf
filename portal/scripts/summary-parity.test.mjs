// RNGD vs GPU's record (feedback round 1 task 3; the round plan's Codex review, #1): the page as read is digested once
// whole and once less the server power fold's open state and closed line, so the second line holds every other value
// on the page while the fold goes.
import { describe, expect, it } from 'vitest'
import { lessFold, lessNotes, lessShow, lessStep, pageTally } from './summary-parity.mjs'

/** @param {string} family @param {string} name @param {number} kw @param {Record<string, unknown>} [extra] */
const field = (family, name, kw, extra = {}) => ({ family, name, kw, placeholder: false, ...extra })

/** A page as read with the fold (before task 3). */
const folded = () => ({
  blob: {
    state: 'ready',
    controls: {
      task: { value: 'text' },
      power: { title: 'Server power', line: 'RNGD 3 kW', fields: [field('rngd', 'RNGD', 3, { changed: false })], changed: false },
      show: { value: 'featured' },
    },
    rows: [],
  },
  cards: ['Compare', 'Scenario'],
  controls: [],
  power: { title: 'Server power', open: false, line: 'RNGD 3 kW', fields: [{ label: 'RNGD', value: '3' }] },
  bar: [],
})

/** The same page as read once nothing folds (task 3 on). */
const open = () => ({
  blob: {
    state: 'ready',
    controls: { task: { value: 'text' }, power: { title: 'Server power', fields: [field('rngd', 'RNGD', 3)] }, show: { value: 'featured' } },
    rows: [],
  },
  cards: ['Compare', 'Scenario'],
  controls: [],
  power: { title: 'Server power', fields: [{ label: 'RNGD', value: '3' }] },
  bar: [],
})

describe('lessFold', () => {
  it('takes away the fold’s open state and closed line, as read and in the blob, and nothing else', () => {
    expect(JSON.stringify(lessFold(folded()))).toBe(JSON.stringify(open()))
  })
  it('gives a page with no fold back as it is, key for key', () => {
    expect(JSON.stringify(lessFold(open()))).toBe(JSON.stringify(open()))
  })
  it('keeps a page with no server power as it is', () => {
    const none = { ...open(), power: null, blob: { state: 'ready', controls: { task: { value: 'text' } }, rows: [] } }
    expect(JSON.stringify(lessFold(none))).toBe(JSON.stringify(none))
  })
  it('keeps a changed figure, so a figure that differs still changes the digest', () => {
    const a = folded()
    a.power.fields[0].value = '4.5'
    a.blob.controls.power.fields[0].kw = 4.5
    expect(JSON.stringify(lessFold(a))).not.toBe(JSON.stringify(open()))
  })
})

// Feedback round 1 task 8 (F17, F18): the page once more less Models and Show, the step button and the Featured line,
// so this line holds every other value on the page while those change. Written before the projection.
describe('lessShow', () => {
  /** The page as read before task 8: one Show select on the bar, the "more" button under the list. */
  const before = () => ({
    blob: {
      state: 'ready',
      controls: { metric: { value: 'tpkw' }, show: { key: 'show', label: 'Show', value: 'featured', options: [{ value: 'featured', label: 'Featured models' }] } },
      total: 32,
      more: { value: 'all', text: 'Show all 32 · 27 more' },
      rows: [{ model: 'a' }],
    },
    cards: ['Compare', 'Scenario'],
    controls: [],
    power: null,
    bar: [
      { label: 'Metric', key: null, shown: 'TPS per kW', kind: 'select' },
      { label: 'Show', key: null, shown: 'Featured models', kind: 'select' },
    ],
    panel: { title: 'TPS per kW', method: ['m'], caption: 'c', body: 'b', empty: null },
    mainEmpty: null,
    ranked: null,
    more: 'Show all 32 · 27 more',
    perBatch: null,
  })
  /** The same page after task 8: the Models chips, no Show under Featured, no step, the Featured line. */
  const after = () => ({
    blob: {
      state: 'ready',
      controls: {
        metric: { value: 'tpkw' },
        models: { key: 'show', label: 'Models', value: 'featured', options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] },
      },
      total: 32,
      featured: '5 featured models of 32 ranked.',
      more: null,
      rows: [{ model: 'a' }],
    },
    cards: ['Compare', 'Scenario'],
    controls: [],
    power: null,
    bar: [
      { label: 'Metric', key: null, shown: 'TPS per kW', kind: 'select' },
      { label: 'Models', key: null, shown: 'Featured', kind: 'chips', options: ['Featured', 'All'] },
    ],
    panel: { title: 'TPS per kW', description: '5 featured models of 32 ranked.', method: ['m'], caption: 'c', body: 'b', empty: null },
    mainEmpty: null,
    ranked: null,
    more: null,
    perBatch: null,
  })
  it('gives the page before and after task 8 the same JSON', () => {
    expect(JSON.stringify(lessShow(after()))).toBe(JSON.stringify(lessShow(before())))
  })
  it('keeps every other key, in its place', () => {
    const p = lessShow(before())
    expect(Object.keys(p)).toEqual(['blob', 'cards', 'controls', 'power', 'bar', 'panel', 'mainEmpty', 'ranked', 'perBatch'])
    expect(Object.keys(p.blob)).toEqual(['state', 'controls', 'total', 'rows'])
    expect(Object.keys(p.blob.controls)).toEqual(['metric'])
    expect(p.bar.map((/** @type {any} */ c) => c.label)).toEqual(['Metric'])
    expect(Object.keys(p.panel)).toEqual(['title', 'method', 'caption', 'body', 'empty'])
  })
  it('keeps a change anywhere else, so it still changes the digest', () => {
    for (const change of [
      (/** @type {any} */ p) => (p.blob.total = 31),
      (/** @type {any} */ p) => (p.bar[0].shown = 'Output TPS'),
      (/** @type {any} */ p) => (p.panel.caption = 'other'),
      (/** @type {any} */ p) => (p.blob.rows = []),
    ]) {
      const a = after()
      change(a)
      expect(JSON.stringify(lessShow(a))).not.toBe(JSON.stringify(lessShow(before())))
    }
  })
  it('takes nothing from a page with no panel and no blob controls', () => {
    const bare = { blob: { state: 'loading' }, cards: [], controls: [], power: null, bar: [], panel: null, mainEmpty: null, ranked: null, perBatch: null }
    expect(JSON.stringify(lessShow({ ...bare, more: null }))).toBe(JSON.stringify(bare))
  })
})

describe('lessStep', () => {
  it('takes the step button from what rank.ts worked out, and nothing else', () => {
    const r = { context: { task: 'text' }, empty: null, total: 32, more: { value: 'all', text: 'Show all 32 · 27 more' }, scale: [2, 50], rows: [] }
    expect(JSON.stringify(lessStep(r))).toBe(JSON.stringify({ context: { task: 'text' }, empty: null, total: 32, scale: [2, 50], rows: [] }))
    expect(JSON.stringify(lessStep({ ...r, more: null }))).toBe(JSON.stringify(lessStep(r)))
    expect(JSON.stringify(lessStep({ ...r, total: 31 }))).not.toBe(JSON.stringify(lessStep(r)))
  })
})

// Feedback round 1 task 8: a listed difference the page must show (F17, F18) is required: the old page's way fails, as
// Releases' comparator does it (the round plan, section 3). Written before `required`.
describe('pageTally: a required listed difference', () => {
  const run = (/** @type {(fact: any) => void} */ f) => {
    const t = pageTally()
    f(t.fact)
    return t.done()
  }
  const change = { to: null, reason: 'F17' }
  it('the listed form is accepted', () => {
    const r = run((fact) => fact('step', { text: 'Show all 32 · 27 more' }, null, change, true))
    expect(r.found).toEqual([{ fact: 'step', old: { text: 'Show all 32 · 27 more' }, new: null, accepted: 'F17' }])
  })
  it('the old way fails where the difference is required, and passes silently where it is not', () => {
    const old = { text: 'Show all 32 · 27 more' }
    expect(run((fact) => fact('step', old, old, change, true)).found).toEqual([{ fact: 'step', old: null, new: old }])
    expect(run((fact) => fact('step', old, old, change, false)).found).toEqual([])
  })
  // Feedback round 1 task 12: every listed difference is required unless its call says otherwise, the older ones too.
  it('required is the default: with no flag, the old way fails where a listed difference applies', () => {
    const old = { text: 'Show all 32 · 27 more' }
    expect(run((fact) => fact('step', old, old, change)).found).toEqual([{ fact: 'step', old: null, new: old }])
    expect(run((fact) => fact('step', old, null, change)).found).toEqual([{ fact: 'step', old, new: null, accepted: 'F17' }])
  })
  it('a third form fails either way', () => {
    expect(run((fact) => fact('line', null, 'x', { to: 'y', reason: 'F18' }, true)).found).toEqual([{ fact: 'line', old: 'y', new: 'x' }])
  })
  it('with no listed difference, required changes nothing', () => {
    expect(run((fact) => fact('v', 1, 1, undefined, true)).found).toEqual([])
    expect(run((fact) => fact('v', 1, 2, undefined, true)).found).toEqual([{ fact: 'v', old: 1, new: 2 }])
  })
})

// Feedback round 1 task 11c (F28): the page less the ranked rows' notes, which lose their leading dot. Everything else,
// the model names included (Codex #2), keeps its digest.
describe('lessNotes', () => {
  /** @param {string[][]} notes */
  const page = (notes, names = ['a', 'b']) => ({
    blob: { state: 'ready', rows: [] },
    ranked: { label: 'T', rows: names.map((model, i) => ({ model, notes: notes[i] ?? [], multiple: '2.00×', tone: 'text' })) },
    more: null,
  })
  it('the notes going (or changing) gives the same JSON', () => {
    expect(JSON.stringify(lessNotes(page([['· GPU ×8 not measured'], []])))).toBe(JSON.stringify(lessNotes(page([['GPU ×8 not measured'], []]))))
  })
  it('the model names, and everything else, still count', () => {
    expect(JSON.stringify(lessNotes(page([[], []], ['a ·', 'b'])))).not.toBe(JSON.stringify(lessNotes(page([[], []]))))
    const p = page([[], []])
    expect(JSON.stringify(lessNotes({ ...p, more: 'x' }))).not.toBe(JSON.stringify(lessNotes(p)))
    expect(Object.keys(lessNotes(p).ranked.rows[0])).toEqual(['model', 'multiple', 'tone'])
  })
  it('a page with no ranked rows is as read', () => {
    const none = { blob: {}, ranked: null }
    expect(JSON.stringify(lessNotes(none))).toBe(JSON.stringify(none))
  })
})
