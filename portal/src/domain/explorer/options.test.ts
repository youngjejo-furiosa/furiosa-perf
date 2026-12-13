import { describe, expect, it } from 'vitest'
import type { Featured, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { hashCodec } from '../../settings/codec'
import { readOldLink } from '../../settings/old-links'
import { chartOptions, optionPatch, optionsSummary } from './options'
import { readExplorer, resolveScenario } from './state'

// Chart options (D54, D55; slice 4 task 2): the four rows, always in this order, each with its choices, the value the
// address asks (Codex 7: also where it does not apply) and, where it does not apply, why.
const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const resolve = (hash: string) => {
  const { page, settings } = hashCodec.read({ hash, search: '' })
  return resolveScenario(INDEX, FEATURED, readExplorer(readOldLink(page, settings).settings))
}
const SCALE_REASON = 'Does not apply: used with Output TPS, Total TPS and Power'
const TEXT_ONLY_REASON = 'Does not apply: used with Image + text'

describe('chartOptions', () => {
  it('four rows, in order, with the wireframe’s choices', () => {
    const rows = chartOptions(resolve('#explorer'))
    expect(rows.map((r) => [r.key, r.label])).toEqual([
      ['yscale', 'Y scale'],
      ['rackview', 'Rack capacity chart'],
      ['scale', 'Scale'],
      ['overlay', 'Text-only run'],
    ])
    expect(rows.map((r) => r.choices.map((c) => `${c.value}=${c.label}`))).toEqual([
      ['linear=Linear', 'log=Log'],
      ['hide=Off', 'show=On'],
      ['measured=As measured', '8card=Per 8-card server'],
      ['total=Same total length', 'text=Same text length', 'off=Hide'],
    ])
    expect(rows.map((r) => r.value)).toEqual(['linear', 'hide', 'measured', 'total'])
  })

  it('Y scale and the rack chart always apply, on every task and Y', () => {
    for (const hash of ['#explorer', '#explorer?y=ttft50', '#explorer?y=out&scale=8card', '#explorer?task=image-text', '#explorer?task=rerank']) {
      const [y, rack] = chartOptions(resolve(hash))
      expect([y.applies, y.reason, rack.applies, rack.reason], hash).toEqual([true, undefined, true, undefined])
    }
  })

  it('Scale applies with Output TPS, Total TPS and Power, on Text and on Image + text; else it is greyed with its reason', () => {
    for (const task of ['text', 'image-text'])
      for (const y of ['tps_kw', 'tpw', 'out', 'total', 'ttft50', 'ttft99', 'tpot50', 'tpot99', 'power', 'custom']) {
        const row = chartOptions(resolve(`#explorer?task=${task}&y=${y}`))[2]
        const applies = ['out', 'total', 'power'].includes(y)
        expect([row.applies, row.reason], `${task} ${y}`).toEqual([applies, applies ? undefined : SCALE_REASON])
      }
  })

  it('the text-only run applies on Image + text only; else it is greyed with its reason', () => {
    for (const task of ['text', 'image-text', 'embedding', 'rerank']) {
      const row = chartOptions(resolve(`#explorer?task=${task}`))[3]
      const applies = task === 'image-text'
      expect([row.applies, row.reason], task).toEqual([applies, applies ? undefined : TEXT_ONLY_REASON])
    }
  })

  it('a greyed row still shows the value the address asks: "Per 8-card server" on TPS per kW (Codex 7)', () => {
    const [, , scale, overlay] = chartOptions(resolve('#explorer?scale=8card&overlay=text'))
    expect([scale.applies, scale.value]).toEqual([false, '8card'])
    expect([overlay.applies, overlay.value]).toEqual([false, 'text'])
    // Applied again once Y is a total, or the task Image + text.
    expect(chartOptions(resolve('#explorer?y=out&scale=8card'))[2]).toMatchObject({ applies: true, value: '8card' })
    expect(chartOptions(resolve('#explorer?task=image-text&overlay=text'))[3]).toMatchObject({ applies: true, value: 'text' })
  })

  it('each row shows the value the address asks; an unknown value shows the default', () => {
    const rows = chartOptions(resolve('#explorer?y=power&yscale=log&rackview=show&scale=8card&task=image-text&overlay=off'))
    expect(rows.map((r) => r.value)).toEqual(['log', 'show', '8card', 'off'])
    const odd = chartOptions(resolve('#explorer?yscale=x&rackview=x&scale=x&overlay=x'))
    expect(odd.map((r) => r.value)).toEqual(['linear', 'hide', 'measured', 'total'])
  })
})

describe('optionPatch (D52, D53)', () => {
  it('another value writes its key; the default removes it', () => {
    const s = resolve('#explorer?y=out&task=image-text')
    expect(optionPatch(s, 'yscale', 'log')).toEqual({ yscale: 'log' })
    expect(optionPatch(s, 'rackview', 'show')).toEqual({ rackview: 'show' })
    expect(optionPatch(s, 'scale', '8card')).toEqual({ scale: '8card' })
    expect(optionPatch(s, 'overlay', 'text')).toEqual({ overlay: 'text' })
    expect(optionPatch(s, 'overlay', 'off')).toEqual({ overlay: 'off' })
    const on = resolve('#explorer?y=out&task=image-text&yscale=log&rackview=show&scale=8card&overlay=text')
    expect(optionPatch(on, 'yscale', 'linear')).toEqual({ yscale: null })
    expect(optionPatch(on, 'rackview', 'hide')).toEqual({ rackview: null })
    expect(optionPatch(on, 'scale', 'measured')).toEqual({ scale: null })
    expect(optionPatch(on, 'overlay', 'total')).toEqual({ overlay: null })
  })

  it('the value shown, a value that is not a choice, and an option that does not apply write nothing', () => {
    const s = resolve('#explorer?y=out&scale=8card')
    expect(optionPatch(s, 'scale', '8card')).toBeUndefined()
    expect(optionPatch(s, 'yscale', 'linear')).toBeUndefined()
    expect(optionPatch(s, 'yscale', 'ln')).toBeUndefined()
    expect(optionPatch(s, 'rackview', 'on')).toBeUndefined()
    // TPS per kW: Scale greyed; Text: the text-only run greyed.
    const kw = resolve('#explorer?scale=8card')
    expect(optionPatch(kw, 'scale', 'measured')).toBeUndefined()
    expect(optionPatch(resolve('#explorer'), 'overlay', 'text')).toBeUndefined()
  })
})

// The closed fold's row (D54, question 7): it names what is inside, as the wireframe draws it, from the rows given, so
// it never names a row that is not there (the rack row comes in task 5).
describe('optionsSummary (D54, question 7)', () => {
  it('names the rows inside in order, in the wireframe’s words', () => {
    const rows = chartOptions(resolve('#explorer'))
    expect(optionsSummary(rows)).toBe('Y scale, rack capacity chart, Scale, text-only run')
    expect(optionsSummary(rows.filter((r) => r.key !== 'rackview'))).toBe('Y scale, Scale, text-only run')
    expect(optionsSummary([])).toBe('')
  })
  it('names the rows, not their values: the same words whatever the address asks', () => {
    expect(optionsSummary(chartOptions(resolve('#explorer?y=out&yscale=log&scale=8card&rackview=show')))).toBe(
      'Y scale, rack capacity chart, Scale, text-only run',
    )
  })
})
