import { describe, expect, it } from 'vitest'
import type { Point, RunSummary } from '../data/types'
import { createFakeWindow } from '../settings/fake-window'
import { createSettingsStore } from '../settings/store'
import { customEmpty, customMetric, formulaPatch, formulaValidity, PARAMETER_NOTE, paramFieldLabel, paramKey, paramNumber, paramPatch, paramTyped, parameterRows, readCustomY } from './custom-y'
import { FORMULA_LINKS, formulaDrawn, formulaLink, formulaPoints, formulaRun, type FormulaLink } from './explorer-formula.testing'
import { batchesChips, buildBatches, copyRowText } from './explorer/batches'
import { buildRunDrawer } from './explorer/run-drawer'
import { readExplorer, resolveScenario } from './explorer/state'
import { formatNumber } from './format'
import { AXES, explorerMetrics, findMetric, METRICS, type AxisId, type MetricContext, type MetricDef } from './metrics'
import { serverPower } from './server-power'
import { multipleAtSlo } from './slo'
import { DEFAULT_FORMULA, DEFAULT_NAME } from './formula'
import { oldViewer } from './old-viewer.testing'
import scenarioSample from '../data/samples/explorer-scenario.sample.json'
import type { Featured, SiteIndex } from '../data/types'

const old = oldViewer()
const ctxOf = (l: FormulaLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: 'measured' })
const CUSTOM_LINKS = FORMULA_LINKS.filter((l) => l.y === 'custom')

describe('readCustomY: the name, the formula and its parameters from the address (explorer.js:308-322)', () => {
  it('the defaults: "out / n * 8 / a" named "Custom", with one parameter a', () => {
    const c = readCustomY({})
    expect([c.name, c.formula, c.error, c.params]).toEqual([DEFAULT_NAME, DEFAULT_FORMULA, undefined, ['a']])
  })
  // Task 13, the slice's code review (findings 6 and 7): the name is written into the chart, the files and the copied
  // text. A control character (a tab, a line break, U+0001) would split a pasted row or make the SVG file invalid XML,
  // so each is read as a space.
  it('a control character in fname is read as a space', () => {
    expect(readCustomY({ fname: 'Cost\u0001per\ttoken\nnow\r\u007f' }).name).toBe('Cost per token now  ')
    expect(readCustomY({ fname: 'Tokens per dollar' }).name).toBe('Tokens per dollar')
  })
  it('an empty fy or fname is the default, as the old `||` read it', () => {
    const c = readCustomY({ fy: '', fname: '' })
    expect([c.name, c.formula]).toEqual(['Custom', 'out / n * 8 / a'])
  })
  it('fy and fname as written; a broken formula keeps its text, gives the old message and no parameter', () => {
    expect(readCustomY({ fy: 'out * b', fname: 'Tokens per dollar' })).toMatchObject({ name: 'Tokens per dollar', formula: 'out * b', error: undefined, params: ['b'] })
    expect(readCustomY({ fy: 'out / (n * 8' })).toMatchObject({ formula: 'out / (n * 8', error: 'expected ) at the end', params: [] })
    expect(readCustomY({ fy: '   ' }).error).toBe('formula ends too early')
  })
  it('the key of a parameter: p.<name>.<hardware>.<count> (explorer.js:84)', () => {
    const r = { hw: 'RTX-PRO-6000', n: 2 }
    expect(paramKey('a', r)).toBe('p.a.RTX-PRO-6000.2')
    expect(paramKey('a', r)).toBe(old.paramKey('a', r))
  })
})

describe('a parameter value (explorer.js:317-319; Codex 5)', () => {
  it('a number as the old `+x` reads it, scientific notation included', () => {
    expect(['1e-3', '1e3', '1E3', '-4', '0', '0.123456', '.5', '6.5', '1e21', '0x10'].map(paramNumber)).toEqual([0.001, 1000, 1000, -4, 0, 0.123456, 0.5, 6.5, 1e21, 16])
  })
  it('missing, empty, not a number or not finite: no value', () => {
    expect([undefined, '', 'abc', '1e', 'Infinity', '-Infinity', 'NaN', '1,5'].map(paramNumber)).toEqual(Array(8).fill(undefined))
  })
  it('text of spaces is 0, as the old `+x` read it (kept: the old rule, D14)', () => {
    expect(paramNumber(' ')).toBe(0)
    expect(Number(' ')).toBe(0)
  })
  it('each run reads its own hardware and count: a parameter of another count is not used', () => {
    const c = readCustomY({ 'p.a.RNGD.4': '3', 'p.a.RNGD.8': '5' })
    expect([c.param('a', { hw: 'RNGD', n: 4 }), c.param('a', { hw: 'RNGD', n: 8 }), c.param('a', { hw: 'RNGD', n: 2 })]).toEqual([3, 5, undefined])
  })
  it('a name such as constructor or __proto__ reads only its own key (Codex 3)', () => {
    const c = readCustomY({ fy: 'constructor + __proto__ + toString', 'p.constructor.RNGD.4': '1', 'p.__proto__.RNGD.4': '2', 'p.toString.RNGD.4': '3' })
    expect(c.params).toEqual(['constructor', '__proto__', 'toString'])
    expect(['constructor', '__proto__', 'toString'].map((k) => c.param(k, { hw: 'RNGD', n: 4 }))).toEqual([1, 2, 3])
    expect(c.param('constructor', { hw: 'RNGD', n: 8 })).toBeUndefined()
  })
})

describe('paramPatch and formulaPatch: what the fields write (D53, D65; Codex 5)', () => {
  const KEY = 'p.a.RNGD.4'
  it('a number is written as JavaScript writes it, and reads back as the same number', () => {
    for (const v of [0.001, 1000, -4, 0, 0.123456, 1e-7, 1e21, 123456.654321, -0.5]) {
      const patch = paramPatch({}, KEY, v)
      expect(patch).toEqual({ [KEY]: v })
      // The store writes a number as String(v) (settings/types.ts Patch).
      expect(readCustomY({ [KEY]: String(v) }).param('a', { hw: 'RNGD', n: 4 })).toBe(v)
    }
  })
  it('1e3 is 1000, never 13; 1e-3 is 0.001', () => {
    expect(paramPatch({}, KEY, paramNumber('1e3') ?? null)).toEqual({ [KEY]: 1000 })
    expect(paramPatch({}, KEY, paramNumber('1e-3') ?? null)).toEqual({ [KEY]: 0.001 })
  })
  it('the value already in the address writes nothing, so "1e3" stays as written', () => {
    expect(paramPatch({ [KEY]: '1e3' }, KEY, 1000)).toBeUndefined()
    expect(paramPatch({ [KEY]: '3' }, KEY, 3)).toBeUndefined()
  })
  it('an emptied field removes the key; with no key, nothing is written', () => {
    expect(paramPatch({ [KEY]: '3' }, KEY, null)).toEqual({ [KEY]: null })
    expect(paramPatch({ [KEY]: '' }, KEY, null)).toEqual({ [KEY]: null })
    expect(paramPatch({}, KEY, null)).toBeUndefined()
    expect(paramPatch({}, KEY, Number.NaN)).toBeUndefined()
    expect(paramPatch({ [KEY]: '3' }, KEY, Number.POSITIVE_INFINITY)).toEqual({ [KEY]: null })
  })
  it('through the settings store: a written value survives a reload as the same number', () => {
    const win = createFakeWindow('#explorer?y=custom')
    const store = createSettingsStore({ window: win })
    const stop = store.subscribe(() => {})
    for (const v of [1000, 0.001, -4, 0, 0.123456]) {
      store.set(paramPatch(store.getRoute().settings, KEY, v) ?? {}, { history: 'replace' })
      const reloaded = createSettingsStore({ window: createFakeWindow(win.location.hash) })
      expect(readCustomY(reloaded.getRoute().settings).param('a', { hw: 'RNGD', n: 4 })).toBe(v)
    }
    stop()
  })
  it('the formula and the name: the default or empty removes the key; the text as it is shown writes nothing', () => {
    expect(formulaPatch({}, 'fy', 'out * a')).toEqual({ fy: 'out * a' })
    expect(formulaPatch({ fy: 'out * a' }, 'fy', DEFAULT_FORMULA)).toEqual({ fy: null })
    expect(formulaPatch({ fy: 'out * a' }, 'fy', '')).toEqual({ fy: null })
    expect(formulaPatch({}, 'fy', DEFAULT_FORMULA)).toBeUndefined()
    expect(formulaPatch({ fy: 'out * a' }, 'fy', 'out * a')).toBeUndefined()
    expect(formulaPatch({}, 'fname', 'Tokens per dollar')).toEqual({ fname: 'Tokens per dollar' })
    expect(formulaPatch({ fname: 'x' }, 'fname', 'Custom')).toEqual({ fname: null })
    expect(formulaPatch({ fname: 'x' }, 'fname', '')).toEqual({ fname: null })
    // A broken formula is kept as typed, so the panel can show it with its message.
    expect(formulaPatch({}, 'fy', 'out / (n * 8')).toEqual({ fy: 'out / (n * 8' })
  })
})

describe('customMetric: the custom Y as a metric (D63, D64)', () => {
  it('named by fname everywhere, higher is better, with a multiple; built only as itself', () => {
    const m = customMetric(readCustomY({ fname: 'Tokens per dollar' }))
    expect(m).toMatchObject({ id: 'custom', label: 'Tokens per dollar', axisTitle: 'Tokens per dollar', group: 'Custom', higherIsBetter: true, hasMultiple: true, chip: false, built: true })
    expect(m.dependsOn).toEqual({ serverPower: false, deviceCount: false })
    expect(m.phrase).toBe('on “Tokens per dollar”')
    // The shared list's placeholder is untouched (Codex 6): Custom is not built on any other Y.
    expect(findMetric('custom')?.built).toBe(false)
    expect(findMetric('custom')?.label).toBe('Cost (TCO) or custom…')
  })

  it('every value equals the old page’s plotted y, on every custom link of task 1; no value where it plotted none', () => {
    let compared = 0
    let none = 0
    for (const l of CUSTOM_LINKS) {
      const m = customMetric(readCustomY(l.settings))
      for (const { run, points } of formulaDrawn(l)) {
        const plotted = new Map((l.plotted[run.id] ?? []).map(([b, x, y]) => [b, [x, y]] as const))
        for (const p of points.filter((q) => q.ok)) {
          const x = AXES[l.x as AxisId].value(p)
          const y = m.value(p, run, ctxOf(l))
          const want = plotted.get(Number(p.conc))
          if (want) {
            expect([x, y], `${l.name}: ${run.id} b${String(p.conc)}`).toEqual(want)
            compared++
          } else {
            expect(x === null || y === null, `${l.name}: ${run.id} b${String(p.conc)} plotted ${String(y)}`).toBe(true)
            none++
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(100)
    expect(none).toBeGreaterThan(40)
  })

  it('the old Batches cells on the custom metric, cell for cell, where the batch was measured', () => {
    let cells = 0
    for (const l of CUSTOM_LINKS) {
      const m = customMetric(readCustomY(l.settings))
      const b = buildBatches(formulaDrawn(l), m, true, 20, ctxOf(l))
      expect(b.label, l.name).toBe(readCustomY(l.settings).name)
      for (const row of l.batchesCustom ?? []) {
        const r = b.rows.find((x) => `b${x.conc}` === row.batch)
        row.cells.forEach((text, i) => {
          const c = r?.cells[i]
          if (c?.kind !== 'value') return
          expect(c.text, `${l.name}: ${row.batch} ${l.shown[i]}`).toBe(text)
          cells++
        })
      }
    }
    expect(cells).toBeGreaterThan(150)
  })

  it('the three missing-power fixtures (Codex 4): power null, power 0 at b1, no power column', () => {
    const value = (fy: string, id: string) => {
      const l = formulaLink(fy === 'power' ? 'fy=power:' : 'fy=power + 1')
      const m = customMetric(readCustomY({ fy }))
      return formulaPoints(id, l.shape).filter((p) => p.ok).map((p) => m.value(p, formulaRun(id), ctxOf(l)))
    }
    const l = formulaLink('fy=power:')
    const [rngd, h100, rtx] = l.shown as [string, string, string]
    // RNGD ×4 recorded null: `power` is no value, `power + 1` is 1.
    expect(value('power', rngd).every((v) => v === null)).toBe(true)
    expect(value('power + 1', rngd).every((v) => v === 1)).toBe(true)
    // H100 ×1 has no power column: neither is a value.
    expect(value('power', h100).every((v) => v === null)).toBe(true)
    expect(value('power + 1', h100).every((v) => v === null)).toBe(true)
    // RTX PRO 6000 ×2 recorded 0 at b1: a value of 0, and 1.
    expect(value('power', rtx)[0]).toBe(0)
    expect(value('power + 1', rtx)[0]).toBe(1)
    // As the old page plotted them.
    expect(l.plotted[rngd]).toBeUndefined()
    expect(formulaLink('fy=power + 1').plotted[rngd]?.every(([, , y]) => y === 1)).toBe(true)
    expect(formulaLink('fy=power + 1').plotted[h100]).toBeUndefined()
  })

  it('a run with a parameter missing, empty or not a number has no value; the other run keeps its own', () => {
    const l = formulaLink('every parameter')
    const [r, g] = formulaDrawn(l) as [{ run: RunSummary; points: Point[] }, { run: RunSummary; points: Point[] }]
    const p = r.points[0] as Point
    const q = g.points[0] as Point
    for (const missing of [{} as Record<string, string>, { 'p.a.RTX-PRO-6000.2': '' }, { 'p.a.RTX-PRO-6000.2': 'abc' }, { 'p.a.RTX-PRO-6000.2': 'Infinity' }]) {
      const m = customMetric(readCustomY({ 'p.a.RNGD.4': '3', ...missing }))
      expect(m.value(q, g.run, ctxOf(l)), JSON.stringify(missing)).toBeNull()
      expect(m.value(p, r.run, ctxOf(l))).toBe((Number(p.out) / 4) * 8 / 3)
    }
    // Never read as zero: with a = 0 the value is Infinity, no value; with the parameter missing it is none either way.
    expect(customMetric(readCustomY({ fy: 'out * a + 1' })).value(p, r.run, ctxOf(l))).toBeNull()
    expect(customMetric(readCustomY({ fy: 'out * a + 1', 'p.a.RNGD.4': '0' })).value(p, r.run, ctxOf(l))).toBe(1)
  })

  it('a broken formula has no value anywhere', () => {
    const l = formulaLink('a broken formula')
    const m = customMetric(readCustomY(l.settings))
    for (const { run, points } of formulaDrawn(l)) for (const p of points) expect(m.value(p, run, ctxOf(l))).toBeNull()
  })

  it('the multiple at the SLO is the old page’s on every custom link with two runs', () => {
    const want: Record<string, string | null> = {}
    let n = 0
    for (const l of CUSTOM_LINKS) {
      const [r, g] = formulaDrawn(l)
      if (!r || !g || l.shown.length !== 2) continue
      const m = customMetric(readCustomY(l.settings))
      const multiple = multipleAtSlo(r.points, g.points, [r.run, g.run], m, 20, ctxOf(l))
      want[l.name] = multiple.state === 'value' ? `${multiple.value.toFixed(1)}×` : null
      n++
    }
    // The old header's figures (task 1's facts).
    expect(want).toEqual(Object.fromEntries(CUSTOM_LINKS.filter((l) => l.shown.length === 2).map((l) => [l.name, OLD_MULTIPLE[l.name] ?? null])))
    expect(n).toBeGreaterThan(8)
  })
})

// The old header's multiple on each two-run custom link, from task 1's facts (s4-task-1-explorer-old.json,
// `multipleText`).
const OLD_MULTIPLE: Record<string, string> = {
  'y=custom with every parameter': '2.0×',
  'a formula with functions, ^ (to the right) and unary minus': '0.9×',
  'fname names the metric': '3.6×',
  'table=custom: Batches on the custom metric, under its name (Codex 6)': '0.3×',
  'parameters in scientific notation, 1e-3 and 1e3 (Codex 5)': '0.0×',
}

describe('parameterRows: one row per hardware and count drawn (explorer.js:488, :496-499)', () => {
  it('the old rows’ keys and values on every custom link with parameters', () => {
    for (const l of CUSTOM_LINKS) {
      const custom = readCustomY(l.settings)
      const rows = parameterRows(formulaDrawn(l).map((d) => d.run), custom)
      const oldRows = l.formula?.params.length ? l.formula.rows : []
      expect(rows.map((r) => r.cells.map((c) => ({ key: c.key, value: c.text }))), l.name).toEqual(oldRows.map((r) => r.fields))
      expect(custom.params, l.name).toEqual(l.formula?.params)
      expect(custom.error ?? '✓ valid', l.name).toBe(l.formula?.validity)
    }
  })
  it('two runs of one hardware and count share one row', () => {
    const r1 = { id: 'a', hw: 'RNGD', n: 4, ver: '2026.4.0' } as RunSummary
    const r2 = { id: 'b', hw: 'RNGD', n: 4, ver: '2026.3.0' } as RunSummary
    const r3 = { id: 'c', hw: 'RTX-PRO-6000', n: 2, ver: '0.12.0' } as RunSummary
    const custom = readCustomY({ fy: 'out * a / b', 'p.a.RNGD.4': '3', 'p.b.RTX-PRO-6000.2': '1e3' })
    expect(parameterRows([r1, r2, r3], custom)).toEqual([
      { hw: 'RNGD', n: 4, label: 'RNGD ×4', cells: [{ param: 'a', key: 'p.a.RNGD.4', text: '3', value: 3 }, { param: 'b', key: 'p.b.RNGD.4', text: '', value: undefined }] },
      { hw: 'RTX-PRO-6000', n: 2, label: 'RTX PRO 6000 ×2', cells: [{ param: 'a', key: 'p.a.RTX-PRO-6000.2', text: '', value: undefined }, { param: 'b', key: 'p.b.RTX-PRO-6000.2', text: '1e3', value: 1000 }] },
    ])
  })
  it('no parameter, or a broken formula: no rows', () => {
    const r1 = { id: 'a', hw: 'RNGD', n: 4 } as RunSummary
    expect(parameterRows([r1], readCustomY({ fy: 'out * 2' }))).toEqual([])
    expect(parameterRows([r1], readCustomY({ fy: 'out * (a' }))).toEqual([])
  })
})

// Codex 6: Batches' More menu, "copy all metrics" and the drawer's numbers read the list of metrics they are given. The
// list holds the custom metric, by its name and in its place, only while Y is custom; the shared list's placeholder is
// never built.
describe('the custom metric reaches every list of metrics while Y is custom, and only then (Codex 6)', () => {
  const l = formulaLink('table=custom: Batches')
  const custom = customMetric(readCustomY(l.settings))
  const WITH = explorerMetrics(custom)
  const WITHOUT = explorerMetrics()
  const ctx = ctxOf(l)
  const drawn = formulaDrawn(l)

  it('the list: every built metric, and the custom one in its place, by its name', () => {
    expect(WITHOUT.map((m) => m.id)).toEqual(METRICS.filter((m) => m.built).map((m) => m.id))
    expect(WITH.map((m) => m.id)).toEqual(METRICS.map((m) => m.id))
    expect(WITH.find((m) => m.id === 'custom')?.label).toBe('Cost per token')
    expect(WITHOUT.some((m) => m.id === 'custom')).toBe(false)
  })
  it('Batches’ More menu offers it under its name, as the old tiles did (explorer.js:413)', () => {
    const chips = batchesChips(custom, { scale: 'measured' }, WITH)
    expect(chips.more.map((m) => chips.label(m))).toContain('Cost per token')
    expect(chips.moreActive?.label).toBe('Cost per token')
    expect(l.batchesMetric).toEqual({ key: 'custom', tile: 'Cost per token', heading: 'Cost per token' })
    // Not offered on any other Y.
    expect(batchesChips(findMetric('out') as MetricDef, { scale: 'measured' }).more.some((m) => m.id === 'custom')).toBe(false)
  })
  it('"copy all metrics" has its row, named and valued as the chart reads it', () => {
    const basis = { lines: [[], [], []] } as unknown as Parameters<typeof copyRowText>[0]
    const rows = copyRowText(basis, drawn, 32, ctx, WITH).split('\n').map((x) => x.split('\t'))
    const row = rows.find((x) => x[0] === 'Cost per token')
    const [r, g] = drawn as [{ run: RunSummary; points: Point[] }, { run: RunSummary; points: Point[] }]
    const at = (d: typeof r) => d.points.find((p) => p.conc === 32) as Point
    expect(row).toEqual(['Cost per token', String(custom.value(at(r), r.run, ctx)), String(custom.value(at(g), g.run, ctx))])
    expect(copyRowText(basis, drawn, 32, ctx, WITHOUT).includes('Cost per token')).toBe(false)
  })
  // Task 13, the slice's code review (finding 6): the name comes from a shared link, and a spreadsheet reads a pasted
  // cell that starts with = + - or @ as a formula. Text cells get an apostrophe first, as the CSV's do; numbers, a
  // negative one too, stay numbers.
  it('"copy all metrics": a name a spreadsheet would read as a formula is pasted as text; a negative value stays a number', () => {
    const basis = { lines: [[], [], []] } as unknown as Parameters<typeof copyRowText>[0]
    const sly = customMetric(readCustomY({ y: 'custom', fy: '0 - out', fname: '=1+1' }))
    const rows = copyRowText(basis, drawn, 32, ctx, explorerMetrics(sly)).split('\n').map((x) => x.split('\t'))
    const row = rows.find((x) => x[0]?.includes('1+1'))
    expect(row?.[0]).toBe("'=1+1")
    expect(row?.slice(1).every((v) => /^-\d/.test(v))).toBe(true)
    for (const name of ['+cmd', '-2+3', '@SUM(A1)']) {
      const m = customMetric(readCustomY({ y: 'custom', fname: name }))
      expect(copyRowText(basis, drawn, 32, ctx, explorerMetrics(m)).split('\n').map((x) => x.split('\t')[0])).toContain(`'${name}`)
    }
  })
  it('the drawer’s numbers have its row', () => {
    const [r] = drawn as [{ run: RunSummary; points: Point[] }]
    const d = buildRunDrawer(r.run, { points: r.points, details: {} }, l.shape, 32, ctx, WITH)
    const row = d.numbers?.rows.find((x) => x.label === 'Cost per token')
    expect(row?.text).toBe(formatNumber(custom.value(r.points.find((p) => p.conc === 32) as Point, r.run, ctx)))
    expect(buildRunDrawer(r.run, { points: r.points, details: {} }, l.shape, 32, ctx).numbers?.rows.some((x) => x.label === 'Cost per token')).toBe(false)
  })
  it('with Y back on Output TPS and table=custom still in the address, the table follows Output TPS, as the old page', () => {
    const left = formulaLink('table=custom left in the address')
    expect(left.batchesMetric.key).toBe('out')
    const s = resolveScenario(scenarioSample.index as unknown as SiteIndex, scenarioSample.featured as Featured, readExplorer(left.settings))
    expect([s.y.id, s.tableMetric.id, s.tableFollows]).toEqual(['out', 'out', true])
  })
})

// Slice 4, task 7: the words and rules of the formula panel (D65; Codex 5, 17).
describe('the formula panel’s words (D65)', () => {
  it('the validity line follows the text typed: valid, or the old message word for word; an empty field is the default formula', () => {
    expect(formulaValidity('out * a')).toEqual({ valid: true, text: 'The formula is valid.' })
    expect(formulaValidity('out / (n * 8')).toEqual({ valid: false, text: 'The formula is not valid: expected ) at the end' })
    expect(formulaValidity('out % 2').text).toBe('The formula is not valid: unexpected %')
    expect(formulaValidity('out +').text).toBe('The formula is not valid: formula ends too early')
    expect(formulaValidity('').valid).toBe(true)
  })
  it('the chart’s words when nothing is drawn: a broken formula, a parameter missing, else none of the panel’s own', () => {
    const run = { hw: 'RNGD', n: 4 }
    const rowsOf = (settings: Record<string, string>) => parameterRows([run], readCustomY(settings))
    expect(customEmpty(readCustomY({ fy: 'out / (n * 8' }), [])).toBe('Correct the formula to draw this metric')
    expect(customEmpty(readCustomY({}), rowsOf({}))).toBe('Enter every parameter to draw this metric')
    expect(customEmpty(readCustomY({ 'p.a.RNGD.4': 'abc' }), rowsOf({ 'p.a.RNGD.4': 'abc' }))).toBe('Enter every parameter to draw this metric')
    expect(customEmpty(readCustomY({ 'p.a.RNGD.4': '3' }), rowsOf({ 'p.a.RNGD.4': '3' }))).toBeUndefined()
    expect(customEmpty(readCustomY({ fy: 'out * 2' }), [])).toBeUndefined()
  })
  it('each parameter field is named by its parameter, hardware and count (Codex 17)', () => {
    const [row] = parameterRows([{ hw: 'RTX-PRO-6000', n: 2 }], readCustomY({ fy: 'out * b' }))
    expect(paramFieldLabel(row!.cells[0]!, row!)).toBe('b for RTX PRO 6000 ×2')
  })
  it('the note under the table (portal-orch, task 1: "A run…")', () => {
    expect(PARAMETER_NOTE).toBe('A run with an empty parameter is left out. The formula and its parameters are kept in the link.')
  })
})

describe('what a typed parameter commits (Codex 5: the old type="number" step="any" grammar)', () => {
  it('scientific notation is kept as its number: 1e3 is 1000 (never 13), 1e-3 is 0.001', () => {
    expect(paramTyped('1e3')).toBe(1000)
    expect(paramTyped('1E3')).toBe(1000)
    expect(paramTyped('1e-3')).toBe(0.001)
    expect(paramTyped('2.5e+2')).toBe(250)
  })
  it('zero, a negative, six decimals, spaces around', () => {
    expect([paramTyped('0'), paramTyped('-4'), paramTyped('0.123456'), paramTyped(' 6.5 '), paramTyped('.5')]).toEqual([0, -4, 0.123456, 6.5, 0.5])
  })
  it('an empty field (or spaces only) is null: the key goes; text that is no number is undefined: nothing is written', () => {
    expect([paramTyped(''), paramTyped('   ')]).toEqual([null, null])
    for (const t of ['abc', '1e', 'Infinity', 'NaN', '1,5', '--1']) expect(paramTyped(t), t).toBeUndefined()
  })
})
