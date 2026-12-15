// RNGD vs GPU's record (feedback round 1 task 3; the round plan's Codex review, #1): the page as read is digested once
// whole and once less the server power fold's open state and closed line, so the second line holds every other value
// on the page while the fold goes.
import { describe, expect, it } from 'vitest'
import { lessFold } from './summary-parity.mjs'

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
