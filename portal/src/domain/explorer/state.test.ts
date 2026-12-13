import { describe, expect, it } from 'vitest'
import type { Featured, RunSummary, SiteIndex } from '../../data/types'
import sample from '../../data/samples/explorer-scenario.sample.json'
import { createFakeWindow } from '../../settings/fake-window'
import { hashCodec } from '../../settings/codec'
import { readOldLink } from '../../settings/old-links'
import { createSettingsStore } from '../../settings/store'
import { modelOrder, readExplorer, resolveScenario, type ExplorerAsked } from './state'

// The whole reference index, featured.json, and what the old Explorer resolved for every link of
// tests/links/explorer.txt (scripts/explorer-samples.mjs, from scripts/explorer-old.mjs's facts).
interface OldResolved {
  name: string
  old: string
  new: string
  page: string
  tasks: string[]
  task: string
  models?: string[]
  model?: string
  shapes?: string[]
  shape?: string
  x?: string
  y?: string
  slo?: number
  candidates?: string[]
  shown?: string[]
}
const INDEX = sample.index as unknown as SiteIndex
const FEATURED = sample.featured as Featured
const LINKS = sample.links as OldResolved[]
const parseAddress = (hash: string) => hashCodec.read({ hash, search: '' })

// What the page reads from an address: the old-link reader first, as the store does (#embed opens Explorer).
function asked(hash: string): ExplorerAsked {
  const { page, settings } = parseAddress(hash)
  return readExplorer(readOldLink(page, settings).settings)
}
const resolve = (hash: string, index: SiteIndex = INDEX, featured: Featured = FEATURED) =>
  resolveScenario(index, featured, asked(hash))

describe('readExplorer', () => {
  it('reads every key Explorer uses', () => {
    expect(
      readExplorer({
        task: 'text', model: 'm', scen: '1024/1024', view: 'releases', counts: 'hand', rn: '4', gn: '2', x: 'conc',
        y: 'out', slo: '12.5', table: 'tpot99', on: 'a~b', scale: '8card', zzz: '1', yscale: 'log', rackview: 'show', overlay: 'off',
      }),
    ).toEqual({
      task: 'text', model: 'm', scen: '1024/1024', view: 'releases', counts: 'hand', rn: 4, gn: 2, x: 'conc', y: 'out',
      slo: 12.5, table: 'tpot99', on: 'a~b', scale: '8card', yscale: 'log', rackview: 'show', overlay: 'off',
    })
  })

  it('reads an unknown or unreadable value as absent', () => {
    expect(
      readExplorer({ view: 'compare', counts: 'all', rn: '2.5', gn: '-1', x: 'bad', y: 'bad', slo: '-3', table: 'nope' }),
    ).toEqual({})
    expect(readExplorer({ slo: 'abc' })).toEqual({})
    expect(readExplorer({ slo: '0' })).toEqual({})
  })

  it('reads the SLO as the old router does: any number above zero (common.js:303, explorer.js:260)', () => {
    expect(readExplorer({ slo: '1e1' }).slo).toBe(10)
    expect(readExplorer({ slo: ' 5 ' }).slo).toBe(5)
    expect(readExplorer({ slo: 'Infinity' }).slo).toBe(Infinity)
  })
})

// Slice 3 (D34): `vs` and `on` keep the old meaning; `newest`, `drawer` and `b` are new.
describe('readExplorer: the slice 3 keys', () => {
  it('reads vs, newest, drawer and b', () => {
    expect(readExplorer({ vs: 'run-a', newest: 'off', drawer: 'run-b', b: '64', on: '' })).toEqual({
      vs: 'run-a', newest: 'off', drawer: 'run-b', b: 64, on: '',
    })
  })

  it('reads newest only as "off": absent means on', () => {
    expect(readExplorer({ newest: 'on' })).toEqual({})
    expect(readExplorer({ newest: '' })).toEqual({})
    expect(readExplorer({ newest: 'OFF' })).toEqual({})
  })

  it('reads b as Run details compares it: the batch written as its number, nothing else (run.js:61)', () => {
    for (const b of ['08', '0', '-4', '2.5', '1e1', ' 8', 'abc', '']) expect(readExplorer({ b })).toEqual({})
    expect(readExplorer({ b: '1' }).b).toBe(1)
    expect(readExplorer({ b: '512' }).b).toBe(512)
  })
})

describe('resolveScenario on an empty address', () => {
  it('gives the old defaults: Text, the first featured model, 1024/1024, TPS / User, TPS per kW, SLO 20', () => {
    const s = resolve('#explorer')
    expect(s.tasks).toEqual(['text', 'image-text', 'embedding', 'rerank'])
    expect(s.task).toBe('text')
    expect(s.model).toBe('gemma-4-31B-it-FP8-block')
    expect(s.shapes).toEqual(['128/128', '1024/1024', '2048/128'])
    expect(s.shape).toBe('1024/1024')
    expect(s.view).toBe('vs')
    expect(s.x).toBe('tps_user')
    expect(s.y.id).toBe('tps_kw')
    expect(s.tableMetric.id).toBe('tps_kw')
    expect(s.tableFollows).toBe(true)
    expect(s.slo).toBe(20)
    expect(s.scale).toBe('measured')
  })
})

describe('resolveScenario against the old Explorer, for every link of the list', () => {
  for (const link of LINKS) {
    for (const [which, hash] of [['old', link.old], ['new', link.new]] as const) {
      it(`${which}: ${link.name}`, () => {
        const s = resolve(hash)
        expect(s.tasks).toEqual(link.tasks)
        expect(s.task).toBe(link.task)
        if (link.models === undefined) return // Embedding and Rerank: embed.js's page, slice 8
        expect(new Set(s.models.map((m) => m.value))).toEqual(new Set(link.models))
        expect(s.models).toHaveLength(link.models.length)
        expect(s.model).toBe(link.model)
        expect(s.shapes).toEqual(link.shapes)
        expect(s.shape).toBe(link.shape)
        expect(s.x).toBe(link.x)
        // y=custom draws the custom metric (slice 4 task 7).
        expect(s.y.id).toBe(link.y)
        expect(s.slo).toBe(link.slo)
      })
    }
  }
})

describe('the model list', () => {
  const NAMES = [...new Set(INDEX.runs.filter((r) => r.task === 'text' && r.kind === 'baseline' && !r.variant).map((r) => r.model))]

  it('puts the featured models first in the featured order, then the rest family by family in name order (D28)', () => {
    expect(modelOrder(NAMES, FEATURED.default ?? [])).toEqual([
      ...['gemma-4-31B-it-FP8-block', 'Qwen3.6-35B-A3B-FP8', 'Qwen3.6-27B-FP8', 'solar-mini4-35B-FP8', 'gpt-oss-120b'].map(
        (value) => ({ value, label: value, featured: true }),
      ),
      ...[
        'explorer-best-layout', 'explorer-closest', 'explorer-older-count', 'explorer-same-count', 'explorer-short-shapes',
        'explorer-slo-edges', 'legacy', 'Llama-3.1-8B-Instruct', 'Llama-3.3-70B-Instruct', 'no-client-command',
        'no-environment', 'no-server-command', 'some-commands-missing',
      ].map((value) => ({ value, label: value, featured: false })),
    ])
  })

  it('groups by the leading letters, families in name order, ignoring case', () => {
    const order = modelOrder(['qwen-b', 'Llama-2', 'Qwen3', 'gemma-z', 'llama-1', 'Qwen-a', '7b-model', 'QwenX-1'], [])
    expect(order.map((m) => m.value)).toEqual(['7b-model', 'gemma-z', 'llama-1', 'Llama-2', 'Qwen-a', 'qwen-b', 'Qwen3', 'QwenX-1'])
  })

  it('skips featured names that are not in the list, and repeats', () => {
    const order = modelOrder(['a', 'b', 'c'], ['zz', 'c', 'a', 'c'])
    expect(order).toEqual([
      { value: 'c', label: 'c', featured: true },
      { value: 'a', label: 'a', featured: true },
      { value: 'b', label: 'b', featured: false },
    ])
  })

  it('with featured.json missing: no model featured, and the default is the first by name (explorer.js:248)', () => {
    const s = resolve('#explorer', INDEX, {})
    expect(s.models.every((m) => !m.featured)).toBe(true)
    expect(s.model).toBe('explorer-best-layout')
  })

  it('reads the "default" list of featured.json (common.js:20)', () => {
    expect(resolve('#explorer', INDEX, { default: ['legacy'] }).model).toBe('legacy')
    expect(resolve('#explorer', INDEX, { '2026.4.0': ['legacy'] }).model).toBe('explorer-best-layout')
  })

  it('keeps an asked model of the list, and falls back from one not in it', () => {
    expect(resolve('#explorer?model=legacy').model).toBe('legacy')
    expect(resolve('#explorer?model=nope').model).toBe('gemma-4-31B-it-FP8-block')
  })
})

// D18 with Codex 12: an old link's ticks open "Pick runs…" when they name a run the old page would have listed for
// this model at this shape (explorer.js:301-302): its runs as configured and with server options changed, measured
// at the shape. A tick of another shape, another model, or an id no longer in the site leaves the default view.
describe('the view', () => {
  it('opens "Pick runs…" for every old link whose ticks the old page applied, and only those', () => {
    for (const link of LINKS) {
      if (link.candidates === undefined) continue
      const on = (parseAddress(link.old).settings.on ?? '').split('~').filter(Boolean)
      const applied = on.some((id) => link.candidates?.includes(id))
      expect([link.name, resolve(link.old).view]).toEqual([link.name, applied ? 'runs' : 'vs'])
    }
  })

  const QWEN_VARIANT = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--Qwen3.6-27B-FP8--max-num-seqs-64--202611030300'
  const OLDER_RTX4 = 'RTX-PRO-6000_4_vllm_0.12.0--baseline--text--explorer-older-count--202611250300'
  const GEMMA_RNGD4 = 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--gemma-4-31B-it-FP8-block--202611030300'

  it('a ticked run of this model with server options changed: "Pick runs…"', () => {
    expect(resolve(`#explorer?model=Qwen3.6-27B-FP8&on=${QWEN_VARIANT}`).view).toBe('runs')
  })

  it('a ticked run of this model measured only at another shape: the default view; at that shape: "Pick runs…"', () => {
    expect(resolve(`#explorer?model=explorer-older-count&scen=1024%2F1024&on=${OLDER_RTX4}`).view).toBe('vs')
    expect(resolve(`#explorer?model=explorer-older-count&scen=2048%2F128&on=${OLDER_RTX4}`).view).toBe('runs')
  })

  it('a stale id, or a run of another model: the default view', () => {
    expect(resolve('#explorer?model=gemma-4-31B-it-FP8-block&on=RNGD_4_furiosa-llm_2026.1.0--baseline--text--gone').view).toBe('vs')
    expect(resolve(`#explorer?model=explorer-closest&on=${GEMMA_RNGD4}`).view).toBe('vs')
  })

  it('one tick of this model among stale ones is enough, as in the old page', () => {
    expect(resolve(`#explorer?on=gone~${GEMMA_RNGD4}`).view).toBe('runs')
  })

  it('an explicit view wins over the ticks; an unknown one falls back to the rule', () => {
    expect(resolve(`#explorer?view=vs&on=${GEMMA_RNGD4}`).view).toBe('vs')
    expect(resolve('#explorer?view=releases').view).toBe('releases')
    expect(resolve('#explorer?view=runs').view).toBe('runs')
    expect(resolve(`#explorer?view=compare&on=${GEMMA_RNGD4}`).view).toBe('runs')
    expect(resolve('#explorer?view=compare').view).toBe('vs')
  })
})

describe('axes, metrics and the Batches metric', () => {
  // Slice 4, task 7 (D63-D65): y=custom draws the formula the address holds, under its name.
  const resolveWith = (hash: string) => {
    const { page, settings } = parseAddress(hash)
    const raw = readOldLink(page, settings).settings
    return resolveScenario(INDEX, FEATURED, readExplorer(raw), raw)
  }
  it('y=custom: Y is the custom metric of the address\'s formula, named by fname, and the scenario carries it', () => {
    const s = resolveWith('#explorer?y=custom&fname=Tokens+per+dollar&fy=out+*+a&p.a.RNGD.4=2')
    expect([s.y.id, s.y.label, s.y.axisTitle, s.y.built]).toEqual(['custom', 'Tokens per dollar', 'Tokens per dollar', true])
    expect([s.custom?.name, s.custom?.formula, s.custom?.params]).toEqual(['Tokens per dollar', 'out * a', ['a']])
    // The Batches metric follows it, and the page's metric list ends with it (Codex 6).
    expect([s.tableMetric.id, s.tableFollows]).toEqual(['custom', true])
    expect(s.metrics.at(-1)?.label).toBe('Tokens per dollar')
  })
  it('y=custom with no formula in the address: the old defaults, "out / n * 8 / a" named "Custom"', () => {
    const s = resolveWith('#explorer?y=custom')
    expect([s.y.id, s.custom?.formula, s.custom?.name]).toEqual(['custom', 'out / n * 8 / a', 'Custom'])
  })
  it('table=custom while Y is custom picks it; with Y on another metric there is no custom metric and the table follows Y', () => {
    const picked = resolveWith('#explorer?y=custom&table=custom&fname=Cost')
    expect([picked.tableMetric.id, picked.tableMetric.label, picked.tableFollows]).toEqual(['custom', 'Cost', false])
    const other = resolveWith('#explorer?y=out&table=custom&fname=Cost')
    expect([other.y.id, other.custom, other.tableMetric.id, other.tableFollows]).toEqual(['out', undefined, 'out', true])
    expect(other.metrics.some((m) => m.id === 'custom')).toBe(false)
  })

  it('the Batches metric follows Y until one is picked (explorer.js:411-414)', () => {
    const follows = resolve('#explorer?y=ttft50')
    expect([follows.tableMetric.id, follows.tableFollows]).toEqual(['ttft50', true])
    const picked = resolve('#explorer?y=ttft50&table=tpot99')
    expect([picked.y.id, picked.tableMetric.id, picked.tableFollows]).toEqual(['ttft50', 'tpot99', false])
    const same = resolve('#explorer?y=out&table=out')
    expect([same.tableMetric.id, same.tableFollows]).toEqual(['out', false])
  })

  it('an unknown or unbuilt Batches metric follows Y', () => {
    for (const table of ['custom', 'bad']) {
      const s = resolve(`#explorer?y=power&table=${table}`)
      expect([s.tableMetric.id, s.tableFollows]).toEqual(['power', true])
    }
  })

  it('scale=8card applies when Y is Output TPS, Total TPS or Power (D56; explorer.js:257-258)', () => {
    for (const y of ['out', 'total', 'power']) expect(resolve(`#explorer?y=${y}&scale=8card`).scale, y).toBe('8card')
    expect(resolve('#explorer?y=out').scale).toBe('measured')
  })

  it('scale=8card with any other Y is not applied, but the asked value is kept for the row that shows it (Codex 7)', () => {
    for (const y of ['tps_kw', 'tpw', 'ttft50', 'tpot99', 'custom']) {
      const s = resolve(`#explorer?y=${y}&scale=8card`)
      expect(s.scale, y).toBe('measured')
      expect(s.asked.scale, y).toBe('8card')
    }
    // Back to a total: applied again.
    expect(resolve('#explorer?y=power&scale=8card').asked.scale).toBe('8card')
  })
})

// Slice 4, task 2 (D52): the chart options' keys, read with the old values; anything else is the default.
describe('the chart options in the address (D52)', () => {
  it('readExplorer reads yscale, scale, rackview and overlay with their old values', () => {
    expect(readExplorer({ yscale: 'log', scale: '8card', rackview: 'show', overlay: 'text' })).toEqual({
      yscale: 'log', scale: '8card', rackview: 'show', overlay: 'text',
    })
    expect(readExplorer({ yscale: 'linear', scale: 'measured', rackview: 'hide', overlay: 'off' })).toEqual({
      yscale: 'linear', scale: 'measured', rackview: 'hide', overlay: 'off',
    })
  })
  it('an unknown value of each key is absent, so the default shows without a message', () => {
    for (const [k, v] of [['yscale', 'LOG'], ['yscale', 'ln'], ['scale', '8CARD'], ['scale', '8'], ['rackview', 'on'], ['rackview', ''], ['overlay', 'all'], ['overlay', '1']])
      expect(readExplorer({ [k]: v }), `${k}=${v}`).toEqual({})
  })
  it('the defaults: a linear axis, totals as measured, no rack chart, the text-only run at the same total length', () => {
    const s = resolve('#explorer')
    expect([s.yScale, s.scale, s.rack, s.overlay]).toEqual(['linear', 'measured', false, 'off'])
    expect(s.asked).toEqual({ yscale: 'linear', scale: 'measured', rackview: 'hide', overlay: 'total' })
    for (const [hash, want] of [
      ['#explorer?yscale=bad&scale=bad&rackview=bad&overlay=bad', ['linear', 'measured', false, 'off']],
      ['#explorer?yscale=log', ['log', 'measured', false, 'off']],
      ['#explorer?rackview=show', ['linear', 'measured', true, 'off']],
    ] as const) {
      const s = resolve(hash)
      expect([s.yScale, s.scale, s.rack, s.overlay], hash).toEqual(want)
    }
  })
  it('the text-only run applies to Image + text only: off for any other task, the asked mode kept (Codex 7)', () => {
    const text = resolve('#explorer?overlay=text')
    expect([text.overlay, text.asked.overlay]).toEqual(['off', 'text'])
    for (const mode of ['total', 'text', 'off'] as const) {
      const s = resolve(`#explorer?task=image-text&overlay=${mode}`)
      expect([s.overlay, s.asked.overlay], mode).toEqual([mode, mode])
    }
    expect(resolve('#explorer?task=image-text').overlay).toBe('total')
  })
})

// Codex 13: the tasks offered come from both filtered pools, as the old page's (explorer.js:238-242).
describe('tasks', () => {
  const only = (pred: (r: RunSummary) => boolean): SiteIndex => ({ generated: INDEX.generated, runs: INDEX.runs.filter(pred) })

  it('offers only the tasks that have runs, in the fixed order', () => {
    const textOnly = only((r) => r.task === 'text')
    expect(resolveScenario(textOnly, FEATURED, {}).tasks).toEqual(['text'])
    expect(resolveScenario(textOnly, FEATURED, { task: 'rerank' }).task).toBe('text')
  })

  it('offers Embedding and Rerank from their own pool, and picks the first when no generation task has runs', () => {
    const pooling = only((r) => r.task === 'embedding' || r.task === 'rerank')
    const s = resolveScenario(pooling, FEATURED, {})
    expect(s.tasks).toEqual(['embedding', 'rerank'])
    expect(s.task).toBe('embedding')
    // embed.js:53-54: the models by name, the first by default; no featured list.
    expect(s.models.map((m) => m.value)).toEqual(['bge-m3'])
    expect(s.model).toBe('bge-m3')
    expect(s.shapes).toEqual([])
    expect(s.shape).toBeUndefined()
  })

  it('leaves out runs with server options changed and runs that are not baseline when offering a task', () => {
    const variantsOnly = only((r) => r.variant !== '' || r.kind !== 'baseline')
    expect(variantsOnly.runs.length).toBeGreaterThan(0)
    expect(resolveScenario(variantsOnly, FEATURED, {}).tasks).toEqual([])
  })

  it('an empty index: no task, no model, no shape (the old page says "No fixed-length generation results.")', () => {
    const s = resolveScenario({ generated: '', runs: [] }, {}, { task: 'text', model: 'm', scen: '1024/1024' })
    expect(s.tasks).toEqual([])
    expect(s.task).toBeUndefined()
    expect(s.models).toEqual([])
    expect(s.model).toBeUndefined()
    expect(s.shapes).toEqual([])
    expect(s.shape).toBeUndefined()
    expect(s.runs).toEqual([])
    expect([s.view, s.x, s.y.id, s.slo]).toEqual(['vs', 'tps_user', 'tps_kw', 20])
  })
})

// Codex 12: the default comparison pool and the shape and tick pools are separate.
describe('the pools', () => {
  const base = INDEX.runs.find((r) => r.id === 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--explorer-closest--202611240300') as RunSummary
  const plain: RunSummary = { ...base, id: 'plain', model: 'm', shapes: ['1024/1024'] }
  const variant: RunSummary = { ...base, id: 'variant', model: 'm', variant: 'max-num-seqs=64', shapes: ['1024/1024', '4096/64'] }
  const older: RunSummary = { ...plain, id: 'older', date: '2026-01-01T00:00:00+00:00' }
  const index: SiteIndex = { generated: '', runs: [plain, variant, older] }

  it('runs: this model\'s runs as configured, newest of each measurement; variants apart', () => {
    const s = resolveScenario(index, {}, {})
    expect(s.runs.map((r) => r.id)).toEqual(['plain'])
    expect(s.variants.map((r) => r.id)).toEqual(['variant'])
  })

  it('shapes include those only a run with server options changed measured (explorer.js:249-253)', () => {
    expect(resolveScenario(index, {}, {}).shapes).toEqual(['1024/1024', '4096/64'])
    expect(resolveScenario(index, {}, { scen: '4096/64' }).shape).toBe('4096/64')
  })

  it('a tick of an older copy of a measurement is not listed, so it opens the default view (common.js:73-80)', () => {
    expect(resolveScenario(index, {}, { on: 'older' }).view).toBe('vs')
    expect(resolveScenario(index, {}, { on: 'plain' }).view).toBe('runs')
  })
})

describe('old keys', () => {
  it('pass through a change of the page\'s own keys untouched (D16)', () => {
    const start =
      '#explorer?on=a%7Eb&vs=b&scale=8card&yscale=log&rackview=show&overlay=1&fy=out+*+a&fname=F&p.a.RNGD.4=1&rack=20&kw_rngd=4'
    const window = createFakeWindow(start)
    const store = createSettingsStore({ window })
    store.set({ model: 'legacy', view: 'vs' }, { history: 'push' })
    store.set({ counts: 'hand', rn: 4, gn: 2 })
    const after = parseAddress(window.location.hash).settings
    expect(after).toEqual({
      ...parseAddress(start).settings,
      model: 'legacy', view: 'vs', counts: 'hand', rn: '4', gn: '2',
    })
  })
})

// Codex 2 (slice 3, task 6): a link to exact runs (view=runs with its ticks) resolves its task, model and shape against
// the runs it pins, found anywhere in the index, before the live view's defaults: a pinned run measured again since,
// at fewer shapes, or a model whose runs left the pool, must not move the link to another shape or model.
describe('links to exact runs keep their model and shape (Codex 2)', () => {
  const plain = (id: string, model: string, shapes: string[], extra: Partial<RunSummary> = {}): RunSummary => ({
    id, kind: 'baseline', task: 'text', model, model_id: model, hw: 'RNGD', n: 4, layout: '', backend: 'furiosa-llm', ver: '2026.4.0',
    date: '2026-11-10T03:00:00+00:00', flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes, ...extra,
  })
  // A run at 512/512 and 1024/1024, measured again on a later date at 1024/1024 only; a second model for the default.
  const older = plain('older', 'm', ['512/512', '1024/1024'])
  const newer = plain('newer', 'm', ['1024/1024'], { date: '2026-11-24T03:00:00+00:00' })
  const other = plain('other', 'z-other', ['1024/1024'])
  const index: SiteIndex = { generated: '', runs: [older, newer, other] }
  const exact = { task: 'text', model: 'm', scen: '512/512', view: 'runs', on: 'older' }

  it('a shape only a pinned run measured, since measured again without it, stays the shape', () => {
    expect(resolveScenario(index, {}, { model: 'm' }).shapes).toEqual(['1024/1024'])
    const s = resolveScenario(index, {}, readExplorer(exact))
    expect([s.model, s.shape, s.view]).toEqual(['m', '512/512', 'runs'])
    expect(s.shapes).toEqual(['512/512', '1024/1024'])
  })
  it('only an explicit Pick runs… link does so: the live views and an old link keep the live shapes', () => {
    expect(resolveScenario(index, {}, readExplorer({ ...exact, view: 'vs' })).shape).toBe('1024/1024')
    expect(resolveScenario(index, {}, readExplorer({ model: 'm', scen: '512/512', on: 'older' })).shape).toBe('1024/1024')
  })
  it('an ID that names no run, another model or another task adds no shape', () => {
    for (const on of ['nothing', 'other', 'x~nothing']) {
      expect(resolveScenario(index, {}, readExplorer({ ...exact, on })).shape).toBe('1024/1024')
    }
    const chat = plain('chat', 'm', ['512/512'], { task: 'chat', kind: 'scenario' })
    expect(resolveScenario({ ...index, runs: [...index.runs, chat] }, {}, readExplorer({ ...exact, on: 'chat' })).shape).toBe('1024/1024')
  })
  it('a model whose runs have all left the pool, one of them pinned, stays the model and is offered', () => {
    // Only a run with a server option changed is left of model m: the old page would not offer m.
    const variant = plain('variant', 'm', ['512/512'], { variant: 'max-num-seqs=64' })
    const left: SiteIndex = { generated: '', runs: [variant, other] }
    expect(resolveScenario(left, {}, { model: 'm' }).model).toBe('z-other')
    const s = resolveScenario(left, {}, readExplorer({ ...exact, on: 'variant' }))
    expect([s.model, s.shape]).toEqual(['m', '512/512'])
    expect(s.models.map((m) => m.value)).toContain('m')
    expect(s.variants.map((r) => r.id)).toEqual(['variant'])
  })
  it('a model whose runs are gone from the site falls back as any unknown model does; its IDs are then not on the site', () => {
    const gone: SiteIndex = { generated: '', runs: [other] }
    const s = resolveScenario(gone, {}, readExplorer(exact))
    expect([s.model, s.shape, s.view]).toEqual(['z-other', '1024/1024', 'runs'])
  })
})
