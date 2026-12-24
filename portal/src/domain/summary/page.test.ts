// RNGD vs GPU's controls and what each writes (slice 5 task 6; D82, D83, D87, D99), against the old page on every
// reference link (summary-pick.sample.json, from task 1's reader), and the facts blob the page writes for parity (D105).
import { describe, expect, it } from 'vitest'
import { renamedOld } from './pick-facts.testing'
import { readSummary, resolveSummary } from './state'
import { HARDWARE, INDEX, LINKS, SITE_FEATURED, sampleFile, settingsOf } from './summary.testing'
import { rank } from './rank'
import { panelWords } from './words'
import { barPower, pageFacts, perBatchBody, pickerRows, pickPatch, POWER_ROOM, rankedBarRows, selectPatch, summaryControls } from './page'
import { batchLine, labelsInFull } from '../batch-chart'
import { numberPatch } from '../controls'
import { powerCard } from '../server-power'
import { batchBars, modelTiles } from './batches'
import { NARROW_NBSP, panelTitle } from '../format'

const resolve = (settings: Record<string, string>, featured = SITE_FEATURED) => resolveSummary(INDEX, featured, readSummary(settings), settings)

describe('the controls, on every reference link, as the old page drew them (D87: shared names)', () => {
  for (const link of LINKS) {
    it(link.name, () => {
      const s = resolve(link.settings, link.featured)
      const c = summaryControls(s, link.settings)
      const o = link.old.settings
      const rn = (t: string) => renamedOld(t, HARDWARE)
      const [rngd, gpu, dev] = c.compare
      expect([rngd?.key, gpu?.key, dev?.key]).toEqual(['rngd', 'gpu', 'dev'])
      expect(rngd?.options.map((x) => x.value)).toEqual(o.rngdOptions)
      expect(rngd?.options.map((x) => x.label)).toEqual(link.old.labels.rngd.map(rn))
      expect(rngd?.value).toBe(o.rngd ?? '')
      expect(gpu?.options.map((x) => x.value)).toEqual(o.gpuOptions)
      expect(gpu?.options.map((x) => x.label)).toEqual(link.old.labels.gpu.map(rn))
      expect(gpu?.value).toBe(o.gpu ?? '')
      expect(dev?.options.map((x) => x.label)).toEqual(link.old.labels.dev.map(rn))
      // A value with no option (dev=best on Embedding and Rerank) shows the first option, as the old select did (D90).
      expect(dev?.value).toBe(o.devShown)
      expect(c.task.options.map((x) => x.value)).toEqual(o.tasks)
      expect(c.task.value).toBe(o.task ?? '')
      expect(c.shape.options.map((x) => x.value)).toEqual(o.shapes)
      expect(c.shape.value).toBe(o.shape ?? '')
      expect(c.metric.options.map((x) => x.value)).toEqual(o.metrics)
      expect(c.metric.value).toBe(o.metric)
      // SLO and Rack power only for their metrics, holding the figure in use (summary.js:48).
      expect(c.slo?.value ?? null).toBe(s.metric.uses.slo || (o.dev === 'best' && !['embedding', 'rerank'].includes(o.task ?? '')) ? o.slo : null)
      expect(c.rack?.value ?? null).toBe(s.metric.uses.rack ? o.rackKw : null)
      // Server power: the two families in use, only for a metric that divides by it (summary.js:49, D99).
      expect(c.power?.fields.map((f) => f.family) ?? []).toEqual(o.powerFamilies)
      // The switch (layout plan, task 3): only with a featured list; on All where the old page settled on every model,
      // else on Featured, a link to the old Top 10, 20 or 50 included.
      expect(c.show).toEqual(
        o.featured.length
          ? { key: 'show', label: 'Models', value: o.show === 'all' ? 'all' : 'featured', options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] }
          : undefined,
      )
    })
  }
})

describe('a setting that does nothing is not drawn (layout plan, A3; Codex on the plan, #3)', () => {
  it('each metric with and without Best per side: the SLO where the metric or the counts use it, server power and the rack where the metric does', () => {
    for (const task of ['text', 'embedding'])
      for (const m of resolve({ task }).metrics)
        for (const dev of ['match', 'best', '4']) {
          const s = resolve({ task, metric: m.id, dev })
          const c = summaryControls(s, {})
          const at = `${task} ${m.id} ${dev}`
          const best = dev === 'best' && task === 'text'
          expect(c.slo !== undefined, at).toBe(['tpkw', 'rack', 'users'].includes(m.id) || best)
          expect(barPower(s, {}) !== undefined, at).toBe(m.uses.serverPower)
          expect(barPower(s, {})?.rack, at).toBe(m.id === 'rack' ? 15 : undefined)
        }
  })
  it('server power on the bar says "GPU"; its spoken name and its field say which, by the hardware\'s own name (#17); one width for every GPU and metric', () => {
    const at = (settings: Record<string, string>) => barPower(resolve(settings), settings)
    const [rtx, h100, rack] = [at({ gpu: 'hw:RTX-PRO-6000' }), at({ gpu: 'hw:H100-80GB-HBM3' }), at({ metric: 'rack' })]
    const plain = (t: string | undefined) => t?.replaceAll(NARROW_NBSP, ' ')
    expect([plain(rtx?.face), plain(rtx?.said), rtx?.fields.map((f) => f.name)]).toEqual(['RNGD 3 kW, GPU 6.5 kW', 'Server power, RNGD: 3 kW, RTX PRO 6000: 6.5 kW', ['RNGD', 'RTX PRO 6000']])
    expect([plain(h100?.face), h100?.fields.map((f) => f.name)]).toEqual(['RNGD 3 kW, GPU 10.2 kW', ['RNGD', 'H100 80GB HBM3']])
    expect(plain(rack?.face)).toBe('RNGD 3 kW, GPU 6.5 kW, rack 15 kW')
    const typed = at({ metric: 'rack', kw_rngd: '3.25', kw_rtx: '10.25', rack: '13.5' })
    expect(plain(typed?.face)).toBe('RNGD 3.25 kW, GPU 10.25 kW, rack 13.5 kW')
    expect(new Set([rtx, h100, rack, typed].map((c) => c?.widest))).toEqual(new Set([POWER_ROOM]))
  })
})

describe('labels (D87: the shared ones)', () => {
  it('names each control as Explorer does', () => {
    const c = summaryControls(resolve({ metric: 'tpkw' }), {})
    expect(c.compare.map((x) => x.label)).toEqual(['RNGD', 'Compare with', 'Devices'])
    expect(c.shape.label).toBe('Shape (ISL / OSL)')
    expect(c.slo?.label).toBe('SLO (tok/s per user)')
    expect(c.metric.label).toBe('Metric')
    // portal-orch's call for task 8: the fold's title is "Server power"; its closed line says kW on each figure.
    expect(c.power?.title).toBe('Server power')
    expect(summaryControls(resolve({ metric: 'rack' }), {}).rack?.label).toBe('Rack power')
  })
  it('a pooling shape is named by its request, as the old select did ("ISL, texts per request")', () => {
    expect(summaryControls(resolve({ task: 'embedding' }), {}).shape.label).toBe('Shape (ISL, texts per request)')
  })
  it('the GPU options say "newest per model" with the shared hardware name, and exact platforms by backend and version', () => {
    const gpu = summaryControls(resolve({}), {}).compare[1]
    expect(gpu?.options[0]?.label).toMatch(/, newest per model$/)
    expect(gpu?.options.some((o) => o.label === 'RTX PRO 6000, newest per model')).toBe(true)
    expect(gpu?.options.some((o) => o.label === 'H100 80GB HBM3, vLLM 0.12.0')).toBe(true)
  })
})

describe('server power (D99): the two families in use, always open (feedback round 1, F11)', () => {
  it('RNGD and the compared GPU\'s family, each with its figure', () => {
    expect(powerCard(resolve({}).powerFamilies, {})).toEqual({
      title: 'Server power',
      fields: [
        { family: 'rngd', name: 'RNGD', kw: 3, placeholder: false },
        { family: 'rtx', name: 'RTX PRO 6000', kw: 6.5, placeholder: false },
      ],
    })
  })
  it('a figure that differs from its default is the field\'s figure; nothing opens, nothing closes', () => {
    const settings = { kw_rtx: '8' }
    const f = powerCard(resolve(settings).powerFamilies, settings)
    expect(f?.fields.find((x) => x.family === 'rtx')?.kw).toBe(8)
    expect(f && 'line' in f).toBe(false)
    expect(f && 'changed' in f).toBe(false)
  })
  it('RNGD alone where the GPU has no default power (MI300X), even with kw_other', () => {
    const settings = { gpu: 'hw:MI300X', kw_other: '7' }
    expect(powerCard(resolve(settings).powerFamilies, settings)?.fields.map((x) => x.family)).toEqual(['rngd'])
  })
  it('H100 is a placeholder figure', () => {
    const settings = { gpu: 'hw:H100-80GB-HBM3' }
    expect(powerCard(resolve(settings).powerFamilies, settings)?.fields.map((x) => [x.name, x.placeholder])).toEqual([
      ['RNGD', false],
      ['H100', true],
    ])
  })
  it('none for a metric that does not divide by server power', () => {
    expect(powerCard(resolve({ metric: 'tps' }).powerFamilies, {})).toBeUndefined()
  })
})

describe('what a control writes (D83: every change replaces; D84)', () => {
  const s = resolve({})
  it('a select or a chip writes its key and value every time, the default included', () => {
    expect(selectPatch(s, 'metric', 'tpkw')).toEqual({ metric: 'tpkw' })
    expect(selectPatch(s, 'dev', 'match')).toEqual({ dev: 'match' })
    expect(selectPatch(s, 'task', 'embedding')).toEqual({ task: 'embedding' })
    expect(selectPatch(s, 'gpu', 'hw:H100-80GB-HBM3')).toEqual({ gpu: 'hw:H100-80GB-HBM3' })
    expect(selectPatch(s, 'scen', s.shapes[1] as string)).toEqual({ scen: s.shapes[1] })
    // The shape already shown counts as a pick: Embedding's is written, and wins over the one it opens on.
    const emb = resolve({ task: 'embedding' })
    expect(selectPatch(emb, 'scen', emb.shape as string)).toEqual({ scen: '512/0#16' })
    expect(selectPatch(s, 'rngd', s.rngdChoices[0]?.value as string)).toEqual({ rngd: s.rngdChoices[0]?.value })
    // The switch, the option shown included.
    expect(s.show).toBe('featured')
    expect(selectPatch(s, 'show', 'featured')).toEqual({ show: 'featured' })
    expect(selectPatch(s, 'show', 'all')).toEqual({ show: 'all' })
  })
  it('a value that is not among the options writes nothing', () => {
    expect(selectPatch(s, 'metric', 'nope')).toBeUndefined()
    expect(selectPatch(s, 'gpu', 'hw:nothing')).toBeUndefined()
    expect(selectPatch(s, 'dev', '3')).toBeUndefined()
    for (const v of ['10', '30', '']) expect(selectPatch(s, 'show', v), v).toBeUndefined()
    // No featured list on Embedding: no switch, so nothing to write.
    for (const v of ['featured', 'all']) expect(selectPatch(resolve({ task: 'embedding' }), 'show', v), v).toBeUndefined()
  })
  it('a number above zero is written, zero, below zero or emptied removes the key (common.js:466)', () => {
    expect(numberPatch('slo', 15)).toEqual({ slo: 15 })
    expect(numberPatch('slo', 0)).toEqual({ slo: null })
    expect(numberPatch('slo', -3)).toEqual({ slo: null })
    expect(numberPatch('slo', null)).toEqual({ slo: null })
    expect(numberPatch('rack', 13.5)).toEqual({ rack: 13.5 })
  })
})

describe('the facts blob (D105): what the page shows, for parity and the checks', () => {
  it('ready: the controls, the words and the ranking with run IDs and unrounded values', () => {
    const settings = settingsOf(LINKS[0]?.address ?? '#summary')
    const s = resolve(settings)
    const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
    const ranking = rank(s, loaded)
    const facts = pageFacts(s, settings, { state: 'ready', ranking, words: panelWords(s, ranking) })
    expect(facts.state).toBe('ready')
    expect(facts.controls.compare.map((c) => c.key)).toEqual(['rngd', 'gpu', 'dev'])
    expect(facts.words?.title).toBe(panelWords(s, ranking).title)
    expect(facts.total).toBe(ranking?.total)
    const row = facts.rows[0]
    expect(row && Object.keys(row)).toEqual(['model', 'rngd', 'gpu', 'ratio', 'bound', 'multiple', 'dimmed', 'bars'])
    // The default link is on Featured, with no search.
    expect(s.show).toBe('featured')
    expect(facts.list).toEqual({ q: '', count: `${ranking?.rows.length} of ${ranking?.ranked.length} models`, inAll: null, empty: null })
    expect(row?.rngd).toEqual({ run: ranking?.rows[0]?.rngd.run.id, n: ranking?.rows[0]?.rngd.n, v: ranking?.rows[0]?.rngd.v, ge: ranking?.rows[0]?.rngd.ge })
    expect(row?.ratio).toBe(ranking?.rows[0]?.ratio)
  })
  it('loading: no rows, no total, the words worked out from the controls alone', () => {
    const s = resolve({})
    const facts = pageFacts(s, {}, { state: 'loading', ranking: undefined, words: panelWords(s, undefined) })
    expect([facts.state, facts.total, facts.rows]).toEqual(['loading', null, []])
    expect(facts.list).toBeNull()
  })
  it('a search: the text asked, the count, and the way to All', () => {
    const at = (settings: Record<string, string>) => {
      const s = resolve(settings)
      const ranking = rank(s, new Map(s.toLoad.map((id) => [id, sampleFile(id)])))
      return pageFacts(s, settings, { state: 'ready', ranking, words: panelWords(s, ranking) })
    }
    const all = at({ show: 'all', q: 'S5-' })
    expect(all.rows.length).toBeGreaterThan(1)
    expect(all.rows.every((r) => r.model.includes('s5-'))).toBe(true)
    expect(all.list).toMatchObject({ q: 'S5-', inAll: null, empty: null })
    expect(at({ q: 's5-' }).list).toMatchObject({ count: 'No featured model matches', inAll: { count: all.rows.length }, empty: 'no-featured-match' })
    expect(at({ q: 'zzz' })).toMatchObject({ state: 'ready', rows: [], perBatch: null, list: { count: 'No model matches', inAll: null, empty: 'no-match' } })
  })
  it('no RNGD result: the state says so', () => {
    const settings = { task: 'embedding', scen: '256/0#4' }
    const s = resolve(settings)
    expect(s.noResults).toBe(true)
    expect(pageFacts(s, settings, { state: 'ready', ranking: undefined, words: panelWords(s, undefined) }).state).toBe('no-results')
  })
})

describe('the title (portal-orch, task 7): "≥ 20 tok/s" never breaks across lines', () => {
  it('the bound, its figure and the unit are held together by no-break spaces; the rest wraps as before', () => {
    const t = panelTitle('Throughput per kW, every user at ≥ 20 tok/s')
    expect(t).toBe(`Throughput per kW, every user at ≥ 20${NARROW_NBSP}tok/s`)
    expect(t.replace(/[  ]/g, ' ')).toBe('Throughput per kW, every user at ≥ 20 tok/s')
    expect(panelTitle('Users per 13.5 kW rack, every user at ≥ 7.5 tok/s')).toBe(`Users per 13.5${NARROW_NBSP}kW rack, every user at ≥ 7.5${NARROW_NBSP}tok/s`)
  })
  it('a title with no bound is only joined to its units', () => {
    expect(panelTitle('Output throughput')).toBe('Output throughput')
  })
})

describe('the ranked bars\' rows (D95; Codex #22): what is shown, and what a screen reader says for each value', () => {
  const settings = { gpu: 'hw:H100-80GB-HBM3', show: 'all' }
  const s = resolve(settings)
  const ranking = rank(s, new Map(s.toLoad.map((id) => [id, sampleFile(id)])))
  const rows = rankedBarRows(ranking?.rows ?? [], 'H100 80GB HBM3')
  it('one row per row shown, in order, with the name, notes, multiple and both values as rank.ts writes them', () => {
    expect(rows.map((r) => r.model)).toEqual(ranking?.rows.map((r) => r.model))
    for (const [i, r] of rows.entries()) {
      const x = ranking?.rows[i]
      expect(r.notes).toEqual(x?.notes.map((n) => n.text))
      expect(r.multiple.shown).toBe(x?.multiple)
      expect(r.values.map((v) => v.shown)).toEqual([x?.values.rngd, x?.values.gpu])
      expect(r.bars).toEqual(x?.bars)
      expect(r.dimmed).toBe(x?.dimmed)
    }
  })
  it('F28: no note starts with a "·"; a row can carry two notes', () => {
    const all = rows.flatMap((r) => r.notes)
    expect(all.length).toBeGreaterThan(0)
    expect(all.some((n) => /^\s*·/.test(n))).toBe(false)
    expect(rows.find((r) => r.model === 'Llama-3.3-70B-Instruct')?.notes).toEqual(['vLLM 0.11.0', 'GPU ×8 not measured'])
  })
  it('the bound marks are said in words: "≥" at least, "≤" at most; a row with no multiple says so', () => {
    const said = (shown: string) => rows.find((r) => r.multiple.shown === shown)?.multiple.said
    const atLeast = rows.find((r) => r.multiple.shown.startsWith('≥'))
    const atMost = rows.find((r) => r.multiple.shown.startsWith('≤'))
    expect(atLeast && atMost).toBeTruthy()
    expect(said(atLeast!.multiple.shown)).toBe(`at least ${atLeast!.multiple.shown.slice(1)}`)
    expect(said(atMost!.multiple.shown)).toBe(`at most ${atMost!.multiple.shown.slice(1)}`)
    const plain = rows.find((r) => /^\d/.test(r.multiple.shown))
    expect(plain?.multiple.said).toBe(plain?.multiple.shown)
  })
  it('each value says its side, its count and its bound: "RNGD ×4: at least 1,912"', () => {
    for (const [i, r] of rows.entries()) {
      const x = ranking!.rows[i]!
      const [rn, gp] = r.values
      const words = (name: string, side: { n: number; v: number | null; ge: boolean }, shown: string) =>
        `${name} ×${side.n}: ${side.v === null ? 'no value' : `${side.ge ? 'at least ' : ''}${shown.replace(/^≥/, '').replace(/ ×\d+$/, '')}`}`
      expect(rn?.said).toBe(words('RNGD', x.rngd, x.values.rngd))
      expect(gp?.said).toBe(words('H100 80GB HBM3', x.gpu, x.values.gpu))
    }
    expect(rows.some((r) => r.values.some((v) => v.said.includes(': at least ')))).toBe(true)
  })
  it('a row with no multiple: a dash, said as "no multiple", both bars at zero, its values still shown', () => {
    const settings200 = { slo: '200', show: 'all' }
    const s200 = resolve(settings200)
    const r200 = rank(s200, new Map(s200.toLoad.map((id) => [id, sampleFile(id)])))
    const none = rankedBarRows(r200?.rows ?? [], 'RTX PRO 6000').find((r) => r.multiple.shown === '—')
    expect(none?.multiple.said).toBe('no multiple')
    expect(none?.bars).toEqual({ rngd: 0, gpu: 0 })
    expect(none?.values.every((v) => v.shown.length > 0)).toBe(true)
  })
})

describe('the per-batch body (D96; slice 5 task 8): the tiles, the picked model and its chart, one object for the page and the blob', () => {
  const settings = { metric: 'tps', show: 'all', pick: 's5-batch-pairs' }
  const s = resolve(settings)
  const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
  const ranking = rank(s, loaded)
  const body = perBatchBody(s, ranking, loaded)
  it('a tile per row shown, the picked one pressed; the chart of the picked model, as batches.ts works it out', () => {
    const tiles = modelTiles(ranking?.rows ?? [], 's5-batch-pairs')
    expect(body?.tiles).toEqual(tiles.items.map((t) => ({ ...t, pressed: t.model === 's5-batch-pairs' })))
    expect(body?.tiles.filter((t) => t.pressed).map((t) => t.model)).toEqual(['s5-batch-pairs'])
    expect(body?.pick).toBe('s5-batch-pairs')
    const row = ranking?.rows.find((r) => r.model === 's5-batch-pairs')
    expect(body?.bars).toEqual(row && batchBars(s, row, loaded))
  })
  it('a pick Show hides gives the first tile', () => {
    const at = { metric: 'tps', pick: 's5-tie-a' }
    const s2 = resolve(at)
    const l2 = new Map(s2.toLoad.map((id) => [id, sampleFile(id)]))
    const r2 = rank(s2, l2)
    const b2 = perBatchBody(s2, r2, l2)
    expect(r2?.rows.some((r) => r.model === 's5-tie-a')).toBe(false)
    expect(b2?.pick).toBe(r2?.rows[0]?.model)
    expect(b2?.tiles[0]?.pressed).toBe(true)
  })
  it('a search shows the pick while it is listed, else the first match; without the search the pick is back (A11)', () => {
    const picked = (q: string) => {
      const at = { ...settings, ...(q ? { q } : {}) }
      const s2 = resolve(at)
      return perBatchBody(s2, rank(s2, loaded), loaded)
    }
    expect(picked('batch')?.pick).toBe('s5-batch-pairs')
    const other = picked('tie')
    expect(other?.pick).toBe(other?.tiles[0]?.model)
    expect(other?.tiles.some((t) => t.model === 's5-batch-pairs')).toBe(false)
    expect(picked('zzz')).toBeUndefined()
    expect(picked('')?.pick).toBe('s5-batch-pairs')
    // The tile already shown is written too: a pick is kept, wherever the search goes next.
    expect(pickPatch(other, other?.pick as string)).toEqual({ pick: other?.pick })
  })
  it('none for an at-SLO metric, nothing ranked, or files still on their way', () => {
    const tpkw = resolve({})
    const l = new Map(tpkw.toLoad.map((id) => [id, sampleFile(id)]))
    expect(perBatchBody(tpkw, rank(tpkw, l), l)).toBeUndefined()
    expect(perBatchBody(s, undefined, loaded)).toBeUndefined()
    const mi = resolve({ gpu: 'hw:MI300X', metric: 'tps' })
    const lm = new Map(mi.toLoad.map((id) => [id, sampleFile(id)]))
    expect(rank(mi, lm)?.rows).toEqual([])
    expect(perBatchBody(mi, rank(mi, lm), lm)).toBeUndefined()
  })
  it('the rows of the list beside the chart: the model, its multiple apart and dimmed below 1×, and a spoken name that parts the two (layout plan, task 4)', () => {
    const rows = ranking?.rows ?? []
    expect(pickerRows(body!.tiles)).toEqual(rows.map((r) => ({ id: r.model, model: r.model, figure: r.figure === undefined ? undefined : { shown: r.figure, dimmed: r.dimmed }, said: `${r.model}: ${r.figure ?? 'no multiple'}` })))
    // The id a row reports is what pickPatch takes.
    for (const t of pickerRows(body!.tiles)) expect(pickPatch(body, t.id)).toEqual({ pick: t.model })
  })
  it('a row\'s figure keeps the colour rule from the ratio, not from its text: lower is better, a ratio below 1 reads "1.01× slower" and is dimmed (F29, Codex #1)', () => {
    const st = resolve({ metric: 'tpot', show: 'all' })
    const lt = new Map(st.toLoad.map((id) => [id, sampleFile(id)]))
    const rt = rank(st, lt)
    const listed = pickerRows(perBatchBody(st, rt, lt)!.tiles)
    const byId = new Map(listed.map((t) => [t.id, t]))
    expect(byId.get('s5-null-last')?.figure).toEqual({ shown: '1.01× slower', dimmed: true })
    for (const r of rt!.rows) expect(byId.get(r.model)?.figure?.dimmed).toBe(r.ratio === null ? undefined : r.ratio < 1)
    expect(listed.some((t) => /faster$/.test(t.figure?.shown ?? '') && !t.figure?.dimmed)).toBe(true)
  })
  it('F29, Codex #1: the facts blob\'s tiles keep their shape, the model, the whole line and pressed', () => {
    const facts = pageFacts(s, settings, { state: 'ready', ranking, words: panelWords(s, ranking), perBatch: body })
    expect(facts.perBatch?.tiles.every((t) => Object.keys(t).join() === 'model,line,pressed')).toBe(true)
    expect(facts.perBatch?.tiles).toEqual(body!.tiles.map((t) => ({ model: t.model, line: t.line, pressed: t.pressed })))
  })
  it('a tile writes `pick` every time, its value one of the tiles shown (D83); any other value writes nothing', () => {
    expect(pickPatch(body, 's5-batch-pairs')).toEqual({ pick: 's5-batch-pairs' })
    expect(pickPatch(body, ranking?.rows[0]?.model ?? '')).toEqual({ pick: ranking?.rows[0]?.model })
    expect(pickPatch(body, 'nope')).toBeUndefined()
    expect(pickPatch(undefined, 's5-batch-pairs')).toBeUndefined()
  })
  it('the blob carries the body as the chart is given it: tiles, pick, heading, series with their runs, every group', () => {
    const facts = pageFacts(s, settings, { state: 'ready', ranking, words: panelWords(s, ranking), perBatch: body })
    const b = body!.bars
    expect(facts.perBatch).toEqual({
      tiles: body!.tiles.map((t) => ({ model: t.model, line: t.line, pressed: t.pressed })),
      notes: body!.notes,
      pick: 's5-batch-pairs',
      heading: b.heading,
      series: b.series.map((x) => ({ id: x.id, name: x.name, run: x.id === 'rngd' ? b.runs.rngd : b.runs.gpu })),
      groups: b.groups,
      valueTitle: b.valueTitle,
      categoryTitle: b.categoryTitle,
      empty: b.empty ?? null,
      line: batchLine(b.groups),
    })
    // Each group's label and values are the points the chart is handed, series by series.
    for (const [i, g] of b.groups.entries()) {
      expect(b.series[0]?.points[i]).toEqual([g.label, g.rngd])
      expect(b.series[1]?.points[i]).toEqual([g.label, g.gpu])
    }
    expect(pageFacts(resolve({}), {}, { state: 'ready', ranking: undefined, words: undefined }).perBatch).toBeNull()
  })
})

describe('the per-batch line (Codex #5, #6; portal-orch: desktop first): the batches and their multiples in a sentence, for when the chart does not show every label in full', () => {
  const g = (conc: number, label: string) => ({ conc, label, rngd: 1, gpu: 1, ratio: null, multiple: undefined })
  it('every batch drawn, as its label reads, in order', () => {
    expect(batchLine([g(1, 'b1 (2.47× faster)'), g(4, 'b4'), g(64, 'b64 (1.10× slower)')])).toBe('Per batch: b1 (2.47× faster); b4; b64 (1.10× slower).')
    expect(batchLine([g(1, 'b1 (2.00×)')])).toBe('Per batch: b1 (2.00×).')
    expect(batchLine([])).toBe('')
  })
  it('the labels are drawn in full when each band\'s lines, joined, are the labels in order', () => {
    const labels = ['b1 (2.00×)', 'b128 (2.47× faster)']
    // A label on two lines (wrapped at a space) is in full.
    expect(labelsInFull([{ x: '10', text: 'b1 (2.00×)' }, { x: '90', text: 'b128 (2.47×' }, { x: '90', text: 'faster)' }], labels)).toBe(true)
    // Cut short, thinned (every second label), or a chart of one batch showing the series' names: not in full.
    expect(labelsInFull([{ x: '10', text: 'b1 (2.00×)' }, { x: '90', text: 'b128 (2.47×' }, { x: '90', text: 'fas…' }], labels)).toBe(false)
    expect(labelsInFull([{ x: '10', text: 'b1 (2.00×)' }], labels)).toBe(false)
    expect(labelsInFull([{ x: '10', text: 'RNGD ×8, furiosa-llm 2026.4.0' }, { x: '90', text: 'RTX PRO 6000 ×2, vLLM 0.12.0' }], ['b1 (2.00×)'])).toBe(false)
    expect(labelsInFull([], labels)).toBe(false)
    expect(labelsInFull([], [])).toBe(true)
  })
})
