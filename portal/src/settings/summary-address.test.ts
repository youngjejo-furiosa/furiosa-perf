// RNGD vs GPU's address keys, through URLSearchParams both ways, against the old page's own router (common.js:297-316;
// slice 5 task 3, Codex 18). The portal's codec reads and writes "#summary?…" as the old router does; these tests hold
// every key of the page to that, with the values that are easy to lose: a pooling shape's literal "#", a platform's
// pipes, "hw:" prefixes, numeric spellings of `dev`, `show` and the numbers, model names with characters
// URLSearchParams changes, and the links of tests/links/summary.txt as written.
import { describe, expect, it } from 'vitest'
import links from '../../tests/links/summary.txt?raw'
import { oldViewer, type OldViewer } from '../domain/old-viewer.testing'
import { sloOf } from '../domain/slo'
import { serverPower, rackPower } from '../domain/server-power'
import { showOf } from '../domain/show'
import { hashCodec } from './codec'

// What location.hash gives for an address the page is opened at: the browser's own URL parser, which leaves "|", "#"
// and "/" in a fragment as written.
const seen = (address: string) => new URL(`https://portal.invalid/${address}`).hash

// The old router reading an address on arrival (readHash), in a fresh viewer.
function oldRead(address: string): Record<string, unknown> {
  const old = oldViewer()
  old.setHash(seen(address))
  old.readHash()
  return old.getState()
}
// The portal reading the same address.
const newRead = (address: string) => hashCodec.read({ hash: seen(address), search: '' }).settings

// The keys and the values to carry. Each value is as a control or a link would give it.
const VALUES: Record<string, readonly string[]> = {
  task: ['text', 'image-text', 'embedding', 'rerank'],
  scen: ['1024/1024', '512/0#1', '512/0#10', '1024/0#50', '768/1024@512x512', '2048/128@1024x768'],
  rngd: ['RNGD|furiosa-llm|2026.4.0', 'RNGD|furiosa-llm|2026.3.0b3'],
  gpu: ['hw:RTX-PRO-6000', 'hw:H100-80GB-HBM3', 'H100-80GB-HBM3|vllm|0.12.0', 'RTX-4090|vllm|0.11.0'],
  dev: ['match', 'best', '4', '04', '4.0', '16'],
  metric: ['tpkw', 'e2el99', 'epairs'],
  show: ['featured', '10', '010', '1e1', '50', 'all'],
  // The model search (layout plan, task 3), as typed; the old page keeps the key and does nothing with it.
  q: ['qwen', ' 27B ', 'a+b&c=d#e?f%g', '한글'],
  pick: ['Qwen3.6-27B-FP8', 'gemma-4-31B-it-FP8-block', 'org/model a+b&c=d#e?f%g'],
  slo: ['20', '2.5', '015', '1e2'],
  rack: ['15', '13.5', '020'],
  kw_rngd: ['4', '3.5'],
  kw_rtx: ['8'],
  kw_h100: ['9.5'],
  kw_h200: ['11'],
  kw_other: ['7'],
  sentinel: ['1'],
}
// The old router turns the SLO into a number on arrival (common.js:303); every other key stays text.
const asOld = (key: string, value: string): unknown => (key === 'slo' ? +value : value)

describe('each key, one value at a time', () => {
  for (const [key, values] of Object.entries(VALUES))
    for (const value of values)
      it(`${key}=${value}: written by the portal, read alike by the old router and the portal`, () => {
        const address = hashCodec.write({ page: 'summary', settings: { [key]: value } })
        expect(oldRead(address)).toEqual({ [key]: asOld(key, value) })
        expect(newRead(address)).toEqual({ [key]: value })
      })
  for (const [key, values] of Object.entries(VALUES))
    for (const value of values)
      it(`${key}=${value}: written by the old page's control, read alike by the portal`, () => {
        const old = oldViewer()
        old.setHash('#summary')
        old.readHash()
        old.writeState({ [key]: value })
        const [written] = old.written()
        expect(written).toBeDefined()
        expect(newRead(written as string)).toEqual({ [key]: value })
        // And the portal writes it back to the same address.
        expect(hashCodec.write({ page: 'summary', settings: newRead(written as string) })).toBe(written)
      })
})

describe('every key at once', () => {
  it('one address with a value for every key: the same settings on both sides, and the portal writes it back unchanged', () => {
    const settings = Object.fromEntries(Object.entries(VALUES).map(([k, v]) => [k, v[v.length - 1] as string]))
    const address = hashCodec.write({ page: 'summary', settings })
    const old = oldRead(address)
    expect(old).toEqual(Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, asOld(k, v)])))
    expect(newRead(address)).toEqual(settings)
    expect(hashCodec.write({ page: 'summary', settings: newRead(address) })).toBe(address)
  })
})

describe('written by hand: raw "|", "#", "/" and ":"', () => {
  const RAW: [address: string, settings: Record<string, string>][] = [
    ['#summary?task=rerank&scen=1024/0#50', { task: 'rerank', scen: '1024/0#50' }],
    ['#summary?scen=512/0#10&show=all', { scen: '512/0#10', show: 'all' }],
    ['#summary?gpu=H100-80GB-HBM3|vllm|0.12.0&show=all', { gpu: 'H100-80GB-HBM3|vllm|0.12.0', show: 'all' }],
    ['#summary?rngd=RNGD|furiosa-llm|2026.3.0&gpu=hw:H200', { rngd: 'RNGD|furiosa-llm|2026.3.0', gpu: 'hw:H200' }],
    ['#summary?dev=04&show=010', { dev: '04', show: '010' }],
    ['#summary?pick=a+b%2Bc', { pick: 'a b+c' }],
  ]
  for (const [address, settings] of RAW)
    it(address, () => {
      expect(newRead(address)).toEqual(settings)
      expect(oldRead(address)).toEqual(Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, asOld(k, v)])))
    })
})

// The page's own readings of the numbers and of Show, on what each router read: the old page's (summary.js:13, 37;
// common.js:148) against the portal's (sloOf, rackPower, serverPower, showOf). Where the old page showed Top 10, 20 or
// 50, the portal shows Featured (layout plan, task 3).
function readings(old: OldViewer, st: Record<string, unknown>, settings: Record<string, string>) {
  old.setState(st)
  const featured = ['a']
  return {
    old: {
      slo: (st.slo as number) > 0 ? st.slo : 20,
      rack: +(st.rack as string) > 0 ? +(st.rack as string) : 15,
      kw: ['RNGD', 'RTX-PRO-6000', 'H100-80GB-HBM3', 'H200', 'MI300X'].map((hw) => old.serverKw(hw)),
      show: typeof old.showOf(st, featured) === 'number' ? 'featured' : old.showOf(st, featured),
    },
    new: {
      slo: sloOf(settings.slo),
      rack: rackPower(settings),
      kw: ['RNGD', 'RTX-PRO-6000', 'H100-80GB-HBM3', 'H200', 'MI300X'].map((hw) => serverPower(settings)(hw)),
      show: showOf(settings.show, featured),
    },
  }
}

describe('the links of tests/links/summary.txt, both columns, as written', () => {
  const LINKS = links
    .split('\n')
    .filter((l) => l.trim() && !l.startsWith('//'))
    .map((l) => {
      const [name, oldAddress, newAddress] = l.split(' | ')
      return { name: name as string, old: oldAddress as string, new: newAddress as string }
    })
  // 126 from slice 5 task 9: the two one-batch links.
  it('there are 126 links', () => {
    expect(LINKS).toHaveLength(126)
  })
  it('each address reads to the same settings on both sides, and to the same SLO, rack power, server powers and Show', () => {
    let n = 0
    for (const l of LINKS)
      for (const address of [l.old, l.new]) {
        const st = oldRead(address)
        const settings = newRead(address)
        expect(Object.fromEntries(Object.entries(st).map(([k, v]) => [k, String(v)])), `${l.name}: ${address}`).toEqual(
          Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, k === 'slo' ? String(+v) : v])),
        )
        const r = readings(oldViewer(), st, settings)
        expect(r.new, `${l.name}: ${address}`).toEqual(r.old)
        n++
      }
    expect(n).toBe(252)
  })
})
