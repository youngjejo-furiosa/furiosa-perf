// The Data page's filters (slice 7, plan task 3; D108-D111, D116): what the address asks, what is applied, the option
// lists, the filtered runs in index order and the table's order. Held to the old page on every reference link (task 1's
// reader, through data-page.sample.json, and the old data.js run in Node), after D125's renaming, and on made-up runs
// for the cases no link reaches (D124).
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { RunSummary } from '../../data/types'
import { createFakeWindow } from '../../settings/fake-window'
import { createSettingsStore } from '../../settings/store'
import { oldData } from '../old-viewer.testing'
import { hardwareLabel } from '../platforms'
import { taskName, tasksInOrder } from '../scenario'
import { asRun, idsOf, isSameAddressPair, LINKS, OLD_OPTIONS, OLD_WORDS, pairOf, RUNS, settingsOf } from './data.testing'
import { compareRuns, DATA_TABS, filterPatch, filterRuns, readData, readTab, resolveData, searchPatch, sortRuns, tabPatch, type DataFilters } from './filters'

const ALL: DataFilters = { kind: '', dtask: '', hw: '', q: '' }
const run = (id: string, r: Partial<RunSummary> = {}) => asRun({ id, ...r })
/** The old page's table order for a list of runs: its page drawn on that index, rows read back. */
async function oldTable(runs: readonly RunSummary[], st: Record<string, string> = {}) {
  const old = oldData()
  old.setIndex(runs)
  return (await old.page(st)).rows.map((r) => r.id)
}

describe('readData: the address as asked (D108)', () => {
  it('reads kind, dtask, hw and q as written, and nothing else', () => {
    expect(readData({ kind: 'baseline', dtask: 'image-text', hw: 'RNGD', q: ' QWEN3 ', foo: 'bar', kw_rngd: '5' })).toEqual({
      kind: 'baseline', dtask: 'image-text', hw: 'RNGD', q: ' QWEN3 ',
    })
  })
  it('an absent key and an empty value both read as All', () => {
    expect(readData({})).toEqual(ALL)
    expect(readData(settingsOf('#data?kind=&dtask=&hw=&q='))).toEqual(ALL)
  })
  it('`task` is not the task key: #data?task=text asks for every task', () => {
    expect(readData(settingsOf('#data?task=text'))).toEqual(ALL)
  })
  it('the search keeps its spaces, and "+" and "%20" read as a space', () => {
    expect(readData(settingsOf('#data?q=%20QWEN3')).q).toBe(' QWEN3')
    expect(readData(settingsOf('#data?q=bge-m3+2026.4')).q).toBe('bge-m3 2026.4')
    expect(readData(settingsOf('#data?q=bge-m3%202026.4')).q).toBe('bge-m3 2026.4')
    expect(readData(settingsOf('#data?q=meta-llama%2F')).q).toBe('meta-llama/')
  })
})

describe('filterPatch: what a control writes (D109)', () => {
  it('a value is written raw; "All" and an emptied search remove the key', () => {
    expect(filterPatch('hw', 'RTX-PRO-6000')).toEqual({ hw: 'RTX-PRO-6000' })
    expect(filterPatch('kind', '')).toEqual({ kind: null })
    expect(filterPatch('q', '')).toEqual({ q: null })
  })
  it('the search is not trimmed', () => {
    expect(filterPatch('q', ' qwen ')).toEqual({ q: ' qwen ' })
  })
  // A space, +, /, %, &, #, ? and Korean text survive a write and a reload through the store and the address.
  for (const q of ['bge-m3 2026.4', 'a+b', 'meta-llama/', '100%', 'a&b=c', 'x#y', 'who?', '모델 검색', ' lead', 'trail ']) {
    it(`a round trip of q = ${JSON.stringify(q)} through the address`, () => {
      const win = createFakeWindow('#data?hw=RNGD&kw_rngd=5')
      createSettingsStore({ window: win }).set(filterPatch('q', q))
      const reloaded = createSettingsStore({ window: win }).getRoute()
      expect(reloaded.page).toBe('data')
      expect(readData(reloaded.settings)).toEqual({ ...ALL, hw: 'RNGD', q })
      expect(reloaded.settings['kw_rngd']).toBe('5')
    })
  }
  it('All written after a value leaves no key behind, and the other keys stay', () => {
    const win = createFakeWindow('#data?kind=baseline&foo=bar')
    createSettingsStore({ window: win }).set(filterPatch('kind', ''))
    expect(win.entries[win.index]).toBe('#data?foo=bar')
  })
})

// Slice 7 task 5 (D109; the plan's Codex review, #9): the search is written when the reader commits it (Enter, leaving the
// field, its clear button), and only onto the address it was typed on, read at the moment of the commit: a late commit
// after Back, Forward or any other change of address writes nothing.
describe('searchPatch: what committing the search writes (D109, Codex #9)', () => {
  const HERE = '#data?hw=RNGD'
  it('a draft typed here and committed here is written, untrimmed', () => {
    expect(searchPatch(' QWEN3', '', HERE, HERE)).toEqual({ q: ' QWEN3' })
  })
  it('an emptied field removes the key', () => {
    expect(searchPatch('', 'QWEN3', '#data?q=QWEN3', '#data?q=QWEN3')).toEqual({ q: null })
  })
  it('the value the address already asks writes nothing', () => {
    expect(searchPatch('QWEN3', 'QWEN3', '#data?q=QWEN3', '#data?q=QWEN3')).toBeUndefined()
  })
  it('nothing typed (no address it was typed on) writes nothing', () => {
    expect(searchPatch('QWEN3', '', undefined, HERE)).toBeUndefined()
  })
  it('a draft typed on another address writes nothing: Back, then the field is left', () => {
    expect(searchPatch('QWEN3', 'x', '#data?q=x&hw=H200', '#data?q=x&hw=RNGD')).toBeUndefined()
  })
  it('two addresses with the same search but other hardware are not the same address', () => {
    expect(searchPatch('y', 'x', '#data?q=x&hw=H200', '#data?q=x&hw=RNGD')).toBeUndefined()
    expect(searchPatch('y', 'x', '#data?q=x&hw=RNGD', '#data?q=x&hw=RNGD')).toEqual({ q: 'y' })
  })
})

describe('resolveData: options and the values applied (D110, D111)', () => {
  const runs = [
    run('a', { kind: 'scenario', task: 'chat', hw: 'RTX-PRO-6000' }),
    run('b', { kind: 'baseline', task: 'text', hw: 'MI300X' }),
    run('c', { kind: 'baseline', task: 'rerank', hw: 'RNGD' }),
    run('d', { kind: 'Baseline', task: 'image-text', hw: 'H200' }),
    run('e', { kind: 'baseline', task: 'rag-chat', hw: 'H100-80GB-HBM3' }),
    run('f', { kind: 'baseline', task: 'embedding', hw: 'RTX-4090' }),
  ]
  const { controls } = resolveData(runs, ALL)
  const [kind, task, hw] = controls

  it('three selects, Kind, Task and Hardware, keyed kind, dtask and hw', () => {
    expect(controls.map((c) => [c.key, c.label])).toEqual([['kind', 'Kind'], ['dtask', 'Task'], ['hw', 'Hardware']])
  })
  it('each list is headed by "All" with the empty value', () => {
    for (const c of controls) expect(c.options[0]).toEqual({ value: '', label: 'All' })
  })
  it('Kind: raw values in code-unit order', () => {
    expect(kind!.options.slice(1)).toEqual(['Baseline', 'baseline', 'scenario'].map((v) => ({ value: v, label: v })))
  })
  it('Task: the portal\'s four by name in their order, then any other by raw id (D111, D112)', () => {
    expect(task!.options.slice(1)).toEqual([
      { value: 'text', label: 'Text' }, { value: 'image-text', label: 'Image + text' }, { value: 'embedding', label: 'Embedding' },
      { value: 'rerank', label: 'Rerank' }, { value: 'chat', label: 'chat' }, { value: 'rag-chat', label: 'rag-chat' },
    ])
  })
  it('Hardware: shared names, in family order (RNGD, H100, H200, RTX, other), values raw', () => {
    expect(hw!.options.slice(1)).toEqual([
      { value: 'RNGD', label: 'RNGD' }, { value: 'H100-80GB-HBM3', label: 'H100 80GB HBM3' }, { value: 'H200', label: 'H200' },
      { value: 'RTX-4090', label: 'RTX 4090' }, { value: 'RTX-PRO-6000', label: 'RTX PRO 6000' }, { value: 'MI300X', label: 'MI300X' },
    ])
  })
  it('options come from every run, never narrowed by the other filters', () => {
    const narrowed = resolveData(runs, { ...ALL, kind: 'scenario', dtask: 'chat' })
    expect(narrowed.controls.map((c) => c.options)).toEqual(controls.map((c) => c.options))
  })
  it('a known value is applied and shown', () => {
    const r = resolveData(runs, { kind: 'baseline', dtask: 'rag-chat', hw: 'H100-80GB-HBM3', q: 'x' })
    expect(r.applied).toEqual({ kind: 'baseline', dtask: 'rag-chat', hw: 'H100-80GB-HBM3', q: 'x' })
    expect(r.controls.map((c) => c.value)).toEqual(['baseline', 'rag-chat', 'H100-80GB-HBM3'])
  })
  it('an unknown value reads as All for its key alone; matched exactly, case included (D110)', () => {
    const r = resolveData(runs, { kind: 'nope', dtask: 'Text', hw: 'rngd', q: '' })
    expect(r.applied).toEqual(ALL)
    expect(r.controls.map((c) => c.value)).toEqual(['', '', ''])
    const mixed = resolveData(runs, { ...ALL, kind: 'nope', hw: 'RNGD' })
    expect(mixed.applied).toEqual({ ...ALL, hw: 'RNGD' })
    expect(filterRuns(runs, mixed.applied).map((r) => r.id)).toEqual(['c'])
  })
  it('two known values that share no run are both applied: no row (judged against every run)', () => {
    const r = resolveData(runs, { ...ALL, kind: 'scenario', dtask: 'embedding' })
    expect(r.applied).toEqual({ ...ALL, kind: 'scenario', dtask: 'embedding' })
    expect(filterRuns(runs, r.applied)).toEqual([])
  })
  it('the search is applied as asked: not trimmed, and never judged unknown', () => {
    expect(resolveData(runs, { ...ALL, q: ' zzz ' }).applied.q).toBe(' zzz ')
  })
  // "All" is carried as '' (task 2). A run whose kind, task or hardware is empty cannot be told apart from "All": no
  // option is offered for the empty value (the old list held a second '' beside "All", which chose every run), the run
  // is shown under "All" like any other, and an empty value asked reads as All.
  it('an empty kind, task or hardware in the data: no option for it; its run is shown under All', () => {
    const withEmpty = [...runs, run('g', { kind: '', task: '', hw: '' })]
    const r = resolveData(withEmpty, ALL)
    for (const c of r.controls) expect(c.options.filter((o) => o.value === '')).toEqual([{ value: '', label: 'All' }])
    expect(r.controls.map((c) => c.options.length)).toEqual(controls.map((c) => c.options.length))
    expect(filterRuns(withEmpty, r.applied).map((x) => x.id)).toContain('g')
    expect(filterRuns(withEmpty, { ...ALL, kind: 'baseline' }).map((x) => x.id)).not.toContain('g')
  })
  it('two raw values that would read the same are both shown raw (D111)', () => {
    const twins = [run('a', { hw: 'RNGD' }), run('b', { hw: 'RNGD-S' }), run('c', { hw: 'RTX-PRO-6000' }), run('d', { hw: 'NVIDIA-RTX-PRO-6000' }), run('e', { task: 'Text' })]
    expect(hardwareLabel('RNGD-S')).toBe('RNGD')
    const [, t, h] = resolveData(twins, ALL).controls
    expect(h!.options.slice(1)).toEqual([
      { value: 'RNGD', label: 'RNGD' }, { value: 'RNGD-S', label: 'RNGD-S' },
      { value: 'NVIDIA-RTX-PRO-6000', label: 'NVIDIA-RTX-PRO-6000' }, { value: 'RTX-PRO-6000', label: 'RTX-PRO-6000' },
    ])
    expect(t!.options.slice(1)).toEqual([{ value: 'text', label: 'text' }, { value: 'Text', label: 'Text' }])
  })
})

describe('filterRuns: the old rule (data.js:7-10), index order kept', () => {
  const runs = [
    run('1', { model_id: 'Qwen/Qwen3-8B', ver: '2026.4.0', hw: 'RNGD', task: 'text' }),
    run('2', { model_id: 'meta-llama/Llama-3.3-70B', ver: '0.12.0', hw: 'RTX-PRO-6000', flags: ['qwen3'] }),
    run('3', { model_id: 'BAAI/bge-m3', ver: '2026.4.0', task: 'embedding' }),
    run('4', { model_id: 'Qwen/Qwen3-32B', ver: '0.11.0', hw: 'H200' }),
  ]
  const q = (text: string) => idsOf(filterRuns(runs, { ...ALL, q: text }))
  it('the search: a substring of model id, a space and the version, case ignored', () => {
    expect(q('QWEN3')).toEqual(['1', '4'])
    expect(q('2026.4')).toEqual(['1', '3'])
    expect(q('bge-m3 2026.4')).toEqual(['3'])
    expect(q('meta-llama/')).toEqual(['2'])
  })
  it('the search is not trimmed: a leading space matches only across the space before the version', () => {
    expect(q(' 2026.4')).toEqual(['1', '3'])
    expect(q(' QWEN3')).toEqual([])
    expect(q('QWEN3 ')).toEqual([])
  })
  it('the search never matches hardware, task or flags', () => {
    expect(q('rngd')).toEqual([])
    expect(q('embedding')).toEqual([])
    expect(q('RTX')).toEqual([])
  })
  it('kind, task and hardware match exactly, case included, and keep index order', () => {
    expect(idsOf(filterRuns(runs, { ...ALL, hw: 'RNGD' }))).toEqual(['1', '3'])
    expect(idsOf(filterRuns(runs, { ...ALL, hw: 'rngd' }))).toEqual([])
    expect(idsOf(filterRuns(runs, { ...ALL, dtask: 'text' }))).toEqual(['1', '2', '4'])
  })
  it('equals the old filteredRuns on these states', () => {
    const old = oldData()
    for (const st of [{ q: 'QWEN3' }, { q: ' 2026.4' }, { hw: 'RNGD', dtask: 'text' }, { q: 'rngd' }, { q: ' QWEN3' }]) {
      expect(idsOf(filterRuns(runs, { ...ALL, ...st }))).toEqual(idsOf(old.filteredRuns(runs, st)))
    }
  })
})

describe('sortRuns: the table order (D116; data.js:39-40)', () => {
  it('family, hardware, device count, newest version, task, short model', async () => {
    const runs = [
      run('mi', { hw: 'MI300X' }), run('rtx', { hw: 'RTX-PRO-6000' }), run('h200', { hw: 'H200' }), run('h100', { hw: 'H100-80GB-HBM3' }),
      run('r8', { n: 8 }), run('r4-old', { n: 4, ver: '2026.3.0' }), run('r4-new-b', { n: 4, task: 'text', model: 'b' }),
      run('r4-new-a', { n: 4, task: 'text', model: 'a' }), run('r4-emb', { n: 4, task: 'embedding', model: 'z' }), run('r4-rc', { n: 4, ver: '2026.4.0rc1' }),
    ]
    const want = ['r4-emb', 'r4-new-a', 'r4-new-b', 'r4-rc', 'r4-old', 'r8', 'h100', 'h200', 'rtx', 'mi']
    expect(idsOf(sortRuns(runs))).toEqual(want)
    expect(await oldTable(runs)).toEqual(want)
  })
  // Codex #4: no reference tie is out of id order, so a tie broken by run id would pass there. Here the pair equal on
  // all six keys is "z" then "a" in the index: the table keeps index order, and so does the CSVs' order.
  it('rows equal on all six keys keep index order, not run-id order (Codex #4)', async () => {
    const runs = [run('z-run', { variant: 'v1' }), run('other', { hw: 'H200' }), run('a-run', { variant: 'v2' })]
    expect(idsOf(sortRuns(runs))).toEqual(['z-run', 'a-run', 'other'])
    expect(await oldTable(runs)).toEqual(['z-run', 'a-run', 'other'])
    expect(idsOf(filterRuns(runs, ALL))).toEqual(['z-run', 'other', 'a-run'])
  })
  it('does not change the list it is given', () => {
    const runs = [run('b', { hw: 'H200' }), run('a')]
    sortRuns(runs)
    expect(idsOf(runs)).toEqual(['b', 'a'])
  })
  it('localeCompare order, not code-unit order: "_x a b B Z" (data.js:39-40)', async () => {
    const runs = ['Z', 'B', 'b', 'a', '_x'].map((m) => run(m, { model: m }))
    expect(idsOf(sortRuns(runs))).toEqual(['_x', 'a', 'b', 'B', 'Z'])
    expect(await oldTable(runs)).toEqual(['_x', 'a', 'b', 'B', 'Z'])
  })
})

// Codex #18, portal-orch's call: the order is English's on every browser. The old page used the reader's own language,
// so a Swedish browser sorted "Äther" after "Zulu"; that is an accepted difference (D125). Here every localeCompare
// called without a language is made Swedish's, as on such a browser: the table must not change.
describe('the order does not depend on the reader\'s language (en pinned; Codex #18)', () => {
  afterEach(() => vi.restoreAllMocks())
  it('Äther before Zulu, on a browser whose language sorts it after', () => {
    expect('Äther'.localeCompare('Zulu', 'sv')).toBeGreaterThan(0)
    expect('Äther'.localeCompare('Zulu', 'en')).toBeLessThan(0)
    const plain = String.prototype.localeCompare
    vi.spyOn(String.prototype, 'localeCompare').mockImplementation(function (this: string, that: string, locales?: Intl.LocalesArgument, options?: Intl.CollatorOptions) {
      return plain.call(this, that, locales ?? 'sv', options)
    })
    expect('Äther'.localeCompare('Zulu')).toBeGreaterThan(0)
    const runs = [run('zulu', { model: 'Zulu' }), run('ather', { model: 'Äther' })]
    expect(idsOf(sortRuns(runs))).toEqual(['ather', 'zulu'])
    expect(compareRuns(runs[1]!, runs[0]!)).toBeLessThan(0)
  })
})

describe('every reference link: the applied filters, options, rows and order equal the old page\'s (D125 renaming)', () => {
  const names = Object.fromEntries(OLD_OPTIONS.dtask.map(([v]) => [v, taskName(v)]))
  for (const link of LINKS) {
    it(link.name, () => {
      const { applied, controls } = resolveData(RUNS, readData(settingsOf(link.new)))
      const filtered = filterRuns(RUNS, applied)
      const sorted = sortRuns(filtered)
      // D110: on the same address, the old page filtered an unknown value to nothing under "All"; the new page shows
      // what the old one showed at the fallback, its pair.
      const want = isSameAddressPair(link.name) ? pairOf(link.name) : link
      if (isSameAddressPair(link.name)) {
        expect(link.sorted).toEqual([])
        const asked = readData(settingsOf(link.new))
        const unknown = controls.map((c) => asked[c.key] !== '' && !c.options.some((o) => o.value === asked[c.key]))
        expect(unknown.some(Boolean)).toBe(true)
        unknown.forEach((u, i) => u && expect(link.values[i]![1]).toBe('All'))
        expect(sorted.length).toBeGreaterThan(0)
      }
      expect(idsOf(filtered)).toEqual(want.filtered)
      expect(idsOf(sorted)).toEqual(want.sorted)
      expect(applied.q).toBe(want.search)
      // Each select's value as shown: the old value, or All for an unknown one.
      expect(controls.map((c) => c.value)).toEqual(want.values.map(([v]) => v))
      // Options: Kind as the old list; Task and Hardware the old values, named and in D111's order.
      const [kind, task, hw] = controls
      expect(kind!.options.map((o) => [o.value, o.label])).toEqual(OLD_OPTIONS.kind)
      expect(task!.options.map((o) => o.value)).toEqual(['', ...tasksInOrder(OLD_OPTIONS.dtask.slice(1).map(([v]) => v))])
      expect(task!.options.slice(1).map((o) => o.label)).toEqual(task!.options.slice(1).map((o) => names[o.value]))
      expect(new Set(hw!.options.map((o) => o.value))).toEqual(new Set(OLD_OPTIONS.hw.map(([v]) => v)))
      expect(hw!.options.slice(1).map((o) => o.label)).toEqual(hw!.options.slice(1).map((o) => hardwareLabel(o.value)))
      expect(controls.map((c) => c.label)).toEqual(OLD_WORDS.labels)
    })
  }
  it('Hardware on the reference: RNGD, H100 80GB HBM3, H200, RTX 4090, RTX PRO 6000, MI300X', () => {
    expect(resolveData(RUNS, ALL).controls[2]!.options.map((o) => o.label)).toEqual(['All', 'RNGD', 'H100 80GB HBM3', 'H200', 'RTX 4090', 'RTX PRO 6000', 'MI300X'])
  })
})

describe('scale (D124): 557 and 2,000 runs', () => {
  const made = (count: number) =>
    Array.from({ length: count }, (_, i) =>
      run(`run-${String(i).padStart(4, '0')}`, {
        hw: ['RNGD', 'H100-80GB-HBM3', 'H200', 'RTX-PRO-6000', 'MI300X'][i % 5] as string,
        n: [1, 2, 4, 8][i % 4] as number,
        ver: ['2026.4.0', '2026.3.0', '0.12.0'][i % 3] as string,
        task: ['text', 'chat', 'rag-chat', 'embedding'][i % 4] as string,
        model: `model-${i % 105}`,
        model_id: `org-${i % 2}/model-${i % 105}`,
      }),
    )
  for (const count of [557, 2000]) {
    it(`${count} runs: the order and the search equal the old page's`, async () => {
      const runs = made(count)
      const t0 = performance.now()
      const sorted = sortRuns(filterRuns(runs, ALL))
      const ms = performance.now() - t0
      expect(idsOf(sorted)).toEqual(await oldTable(runs))
      expect(idsOf(filterRuns(runs, { ...ALL, q: 'ORG-1/MODEL-1' }))).toEqual(idsOf(oldData().filteredRuns(runs, { q: 'ORG-1/MODEL-1' })))
      expect(ms).toBeLessThan(500)
    })
  }
})

// Feedback round 1, task 10 (F20, F21; the round plan's Codex review, #22): the tab of "Download by" is in the address
// under `by`: `model` or `run`; no key means Platform. Any other value (empty, another case, `platform`, anything) reads
// as Platform and is not rewritten. No page of the old viewer or of the portal ever wrote `by`, so no address a site
// made holds it: every reference link opens on Platform, as it showed the tiles first. A change writes only `by` and
// replaces the address; choosing the tab already shown writes nothing.
describe('readTab and tabPatch: the tab in the address (F21; Codex #22)', () => {
  it('no key is Platform; by=model and by=run are those tabs', () => {
    expect(readTab({})).toBe('platform')
    expect(readTab({ by: 'model' })).toBe('model')
    expect(readTab({ by: 'run' })).toBe('run')
  })
  it('an unknown, empty or differently cased value reads as Platform (F21)', () => {
    for (const by of ['', 'platform', 'Model', 'RUN', 'runs', 'tiles', ' run', 'model ', 'foo']) expect(readTab({ by })).toBe('platform')
  })
  it('the tab reads only `by`: filters, kw_ keys and unknown keys change nothing', () => {
    expect(readTab(settingsOf('#data?kind=baseline&hw=RNGD&q=run&kw_rngd=5&foo=model&task=run'))).toBe('platform')
    expect(readTab(settingsOf('#data?kind=baseline&by=run&foo=model'))).toBe('run')
  })
  it('the filters read nothing of `by` (readData as before)', () => {
    expect(readData(settingsOf('#data?by=run&kind=baseline'))).toEqual({ ...ALL, kind: 'baseline' })
  })
  it('every reference link opens on Platform: none holds `by` (old links keep their meaning)', () => {
    for (const link of LINKS) {
      expect(Object.hasOwn(settingsOf(link.new), 'by')).toBe(false)
      expect(readTab(settingsOf(link.new))).toBe('platform')
    }
  })
  it('the three tabs in order: Platform first (Q9)', () => {
    expect(DATA_TABS).toEqual(['platform', 'model', 'run'])
  })
  it('Platform removes the key; Model and Run write their value', () => {
    expect(tabPatch('model', 'platform')).toEqual({ by: 'model' })
    expect(tabPatch('run', 'model')).toEqual({ by: 'run' })
    expect(tabPatch('platform', 'run')).toEqual({ by: null })
  })
  it('the tab already shown writes nothing, so an unknown value stays until another tab is chosen', () => {
    expect(tabPatch('platform', 'platform')).toBeUndefined()
    expect(tabPatch('model', 'model')).toBeUndefined()
    expect(tabPatch('run', 'run')).toBeUndefined()
  })
  it('through the store: a change replaces the address, keeps every other key (decoded), and survives a reload', () => {
    const win = createFakeWindow('#data?by=foo&kw_rngd=5&q=meta-llama%2F&foo=bar')
    const store = createSettingsStore({ window: win })
    const entries = win.entries.length
    const shown = readTab(store.getRoute().settings)
    expect(shown).toBe('platform')
    expect(tabPatch('platform', shown)).toBeUndefined()
    store.set(tabPatch('model', shown) ?? {})
    expect(win.entries.length).toBe(entries)
    const reloaded = createSettingsStore({ window: win }).getRoute()
    expect(readTab(reloaded.settings)).toBe('model')
    expect(reloaded.settings).toEqual({ by: 'model', kw_rngd: '5', q: 'meta-llama/', foo: 'bar' })
    store.set(tabPatch('platform', 'model') ?? {})
    expect(createSettingsStore({ window: win }).getRoute().settings).toEqual({ kw_rngd: '5', q: 'meta-llama/', foo: 'bar' })
    expect(win.entries.length).toBe(entries)
  })
  it('a filter change keeps the tab and an unknown `by` as written', () => {
    const win = createFakeWindow('#data?by=run')
    createSettingsStore({ window: win }).set(filterPatch('kind', 'baseline'))
    expect(readTab(createSettingsStore({ window: win }).getRoute().settings)).toBe('run')
    const odd = createFakeWindow('#data?by=RUN')
    createSettingsStore({ window: odd }).set(filterPatch('hw', 'RNGD'))
    expect(createSettingsStore({ window: odd }).getRoute().settings).toEqual({ by: 'RUN', hw: 'RNGD' })
  })
})
