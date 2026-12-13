import { describe, expect, it } from 'vitest'
import type { Featured, RunSummary, SiteIndex } from '../../data/types'
import scenarioSample from '../../data/samples/explorer-scenario.sample.json'
import { hashCodec } from '../../settings/codec'
import { readOldLink } from '../../settings/old-links'
import { link, OLD, points, run, type OldLink } from '../explorer-samples.testing'
import { customMetric, readCustomY } from '../custom-y'
import { findMetric, METRICS, scaleOf, type MetricContext, type MetricDef } from '../metrics'
import { serverPower } from '../server-power'
import { curveOf, sloPlace } from '../slo'
import { batchesChips, batchesFailureText, batchesFollowText, batchesSloText, buildBatches, copyName, copyRowText } from './batches'
import { basisText, buildBasis } from './basis'
import { formatNumber } from '../format'
import { multipleAtSlo } from '../slo'
import { buildSeries } from './series'
import { readExplorer, resolveScenario } from './state'

// Batches (plan task 9, D26; decision 5): one table of raw values, a row per batch any shown run measured, a column
// per run; "failed" where a batch failed, with its reason listed under the table; and the SLO mark, a rule in each
// run's column under its last batch meeting the SLO, with one line naming the pair each run was read between.
// Expected cells are the old Explorer's own (task 1's facts, explorer.js:408-420).

const ctxOf = (l: OldLink): MetricContext => ({ serverPower: serverPower(l.settings), scale: scaleOf(l.y, l.settings.scale) })
const metric = (id: string) => findMetric(id) as MetricDef
// A link's metric as the page reads it: the custom one from the link's formula (slice 4, task 7).
const metricOn = (l: OldLink, id: string) => (id === 'custom' ? customMetric(readCustomY(l.settings)) : metric(id))
const METRICS_BUILT = METRICS.filter((m) => m.built)
const shownOf = (l: OldLink) => l.shown.map((id) => ({ run: run(id), points: points(id, l.shape) }))
const model = (l: OldLink, m = metric(l.y), slo = l.slo) => buildBatches(shownOf(l), m, true, slo, ctxOf(l))
const col = (b: ReturnType<typeof model>, runId: string) => b.columns.findIndex((c) => c.runId === runId)
const cell = (b: ReturnType<typeof model>, runId: string, conc: number) => b.rows.find((r) => r.conc === conc)?.cells[col(b, runId)]

describe('buildBatches: the cells (explorer.js:408-420)', () => {
  it('equals the old table for every metric on every sample link: rows, values, missing batches and failed batches', () => {
    let cells = 0
    for (const l of OLD.links) {
      for (const [id, old] of Object.entries(l.batches)) {
        const b = model(l, metricOn(l, id))
        expect(b.rows.map((r) => r.conc), `${l.name}: ${id} rows`).toEqual(old.rows.map((r) => r.batch))
        l.shown.forEach((runId, i) => {
          for (const row of old.rows) {
            const want = row.cells[i]
            const got = cell(b, runId, row.batch)
            const where = `${l.name}: ${id} ${runId} b${row.batch}`
            if (want?.failed !== undefined) {
              // The old page greyed the value and put the reason in a title, 'failed' when none was recorded
              // (explorer.js:417); the new one says "failed" and keeps the reason, none when none was recorded.
              expect(got, where).toEqual({ kind: 'failed', reason: want.failed === 'failed' ? undefined : want.failed })
            } else if (!points(runId, l.shape).some((p) => p.conc === row.batch)) {
              expect(want?.text, where).toBe('—')
              expect(got, where).toEqual({ kind: 'none' })
            } else {
              expect(got?.kind, where).toBe('value')
              expect(got?.kind === 'value' && got.text, where).toBe(want?.text)
            }
            cells++
          }
        })
      }
    }
    expect(cells).toBeGreaterThan(1000)
  })

  it('a batch one run lacks is "none" in its column, and the row is still there for the other run', () => {
    const l = link('Same count where ×4 has a plain and a layout run')
    const [rngd, rtx] = l.shown as [string, string]
    const b = model(l)
    expect(cell(b, rngd, 128)).toEqual({ kind: 'none' })
    expect(cell(b, rtx, 128)?.kind).toBe('value')
    expect(cell(b, rtx, 1)).toEqual({ kind: 'none' })
    expect(cell(b, rngd, 1)?.kind).toBe('value')
  })

  it('a failed batch with a reason: "failed" in the cell, and the reason in the list under the table', () => {
    const l = link('RTX ×4 has a failed batch with a reason')
    const rtx = l.shown[1] as string
    const b = model(l)
    expect(cell(b, rtx, 64)).toEqual({ kind: 'failed', reason: 'more than 5% of requests failed' })
    expect(b.failures).toEqual([{ conc: 64, runId: rtx, reason: 'more than 5% of requests failed' }])
    expect(batchesFailureText(b)).toBe('RTX PRO 6000 ×4 failed at b64: more than 5% of requests failed.')
  })

  it('a failed batch with no reason: "failed", and the list says no reason was recorded', () => {
    const l = link('RTX ×2 has a failed batch with no reason')
    const rtx = l.shown[1] as string
    const b = model(l, metric('total'))
    expect(cell(b, rtx, 64)).toEqual({ kind: 'failed', reason: undefined })
    expect(batchesFailureText(b)).toBe('RTX PRO 6000 ×2 failed at b64: no reason recorded.')
    // An OK batch whose Total TPS cell is null is a dash, not a failure (Codex 10).
    expect(cell(b, rtx, 8)).toEqual({ kind: 'value', text: '—', value: null })
  })

  it('one sentence per run and reason, the batches in order; nothing when no batch failed', () => {
    const l = link('RTX ×2 has one OK batch, exactly at the SLO')
    expect(batchesFailureText(model(l))).toBe('RTX PRO 6000 ×2 failed at b1, b2, b4, b16, b32 and b64: more than 5% of requests failed.')
    expect(batchesFailureText(model(link('the default pair')))).toBeUndefined()
  })

  it('keeps the raw value beside its text', () => {
    const l = link('the default pair')
    const c = cell(model(l), l.shown[0] as string, 32)
    expect(c?.kind === 'value' && c.value).toBe(metric('tps_kw').value(points(l.shown[0] as string, l.shape).find((p) => p.conc === 32)!, run(l.shown[0] as string), ctxOf(l)))
  })
})

describe('buildBatches: the columns', () => {
  it('a column per run in the chart’s order, named as the chart and the basis lines name it, with the chart’s identity', () => {
    const l = link('the default pair')
    const b = model(l)
    expect(b.columns.map((c) => [c.title, c.sub])).toEqual([
      ['RNGD ×4', 'furiosa-llm 2026.4.0'],
      ['RTX PRO 6000 ×2', 'vLLM 0.12.0'],
    ])
    // The swatch draws the identity the chart's line was given (D24).
    const series = buildSeries(shownOf(l), 'tps_user', metric(l.y), ctxOf(l))
    expect(b.columns.map((c) => [c.runId, c.identity])).toEqual(series.map((s) => [s.id, s.identity]))
  })
  it('in the order given, which is the chart’s (D33), and a layout run named with its layout (answer 6)', () => {
    const l = link('Best per side scores layout runs too')
    expect(model(l).columns.map((c) => c.title)).toEqual(['RNGD ×4 tp2-dp2', 'RTX PRO 6000 ×1'])
    const b = buildBatches(shownOf(l).reverse(), metric('tps_kw'), true, 20, ctxOf(l))
    expect(b.columns.map((c) => c.title)).toEqual(['RTX PRO 6000 ×1', 'RNGD ×4 tp2-dp2'])
    expect(b.columns.map((c) => c.identity.brand)).toEqual([false, true])
  })
  it('each column’s name, for the sentences under the table: the title where it is unique (D47)', () => {
    expect(model(link('the default pair')).columns.map((c) => c.name)).toEqual(['RNGD ×4', 'RTX PRO 6000 ×2'])
  })
})

describe('buildBatches: names that tell columns apart (D47, Codex 15)', () => {
  // The default pair's two files under other run summaries: runs that would read alike.
  const l = link('the default pair')
  const [r, g] = l.shown as [string, string]
  const as = (id: string, o: Partial<RunSummary>) => ({ run: { ...run(id), ...o }, points: points(id, l.shape) })
  const NOV24 = '2026-11-24T03:00:00+00:00'
  const NOV10 = '2026-11-10T03:00:00+00:00'
  it('two versions of one hardware, count and layout: both columns named with their version; the sentences use it', () => {
    const shown = [as(r, { id: 'a', ver: '2026.4.0' }), as(r, { id: 'b', ver: '2026.3.0' }), as(g, {})]
    const b = buildBatches(shown, metric('tps_kw'), true, 20, ctxOf(l))
    expect(b.columns.map((c) => c.name)).toEqual(['RNGD ×4 · 2026.4.0', 'RNGD ×4 · 2026.3.0', 'RTX PRO 6000 ×2'])
    expect(batchesSloText(b)).toBe(
      'SLO 20 tok/s per user: RNGD ×4 · 2026.4.0 between b128 and b256 · RNGD ×4 · 2026.3.0 between b128 and b256 · RTX PRO 6000 ×2 between b64 and b128',
    )
  })
  it('two measurements of one run: the measured day, in the name and under the head', () => {
    const shown = [as(r, { id: 'new', date: NOV24 }), as(r, { id: 'old', date: NOV10 })]
    const b = buildBatches(shown, metric('tps_kw'), true, 20, ctxOf(l))
    expect(b.columns.map((c) => [c.title, c.sub, c.name])).toEqual([
      ['RNGD ×4', 'furiosa-llm 2026.4.0 · measured 24 Nov 2026', 'RNGD ×4 · measured 24 Nov 2026'],
      ['RNGD ×4', 'furiosa-llm 2026.4.0 · measured 10 Nov 2026', 'RNGD ×4 · measured 10 Nov 2026'],
    ])
  })
  it('a plain and a changed-option run: the option, under the head as the old head wrote it (explorer.js:409-410)', () => {
    const shown = [as(r, { id: 'plain' }), as(r, { id: 'opt', variant: 'max-num-seqs=64' })]
    const b = buildBatches(shown, metric('tps_kw'), true, 20, ctxOf(l))
    expect(b.columns.map((c) => [c.sub, c.name])).toEqual([
      ['furiosa-llm 2026.4.0', 'RNGD ×4'],
      ['furiosa-llm 2026.4.0 · max-num-seqs=64', 'RNGD ×4 · max-num-seqs=64'],
    ])
  })
  it('the failure line names the run by its column’s name', () => {
    const f = link('RTX ×4 has a failed batch with a reason')
    const [fr, fg] = f.shown as [string, string]
    const twin = (id: string, o: Partial<RunSummary>) => ({ run: { ...run(id), ...o }, points: points(id, f.shape) })
    const b = buildBatches([twin(fr, {}), twin(fg, { id: 'x', ver: '0.12.0' }), twin(fg, { id: 'y', ver: '0.11.0' })], metric('tps_kw'), true, 20, ctxOf(f))
    expect(batchesFailureText(b)).toMatch(/^RTX PRO 6000 ×4 · 0\.12\.0 failed at b64: .*\. RTX PRO 6000 ×4 · 0\.11\.0 failed at b64: /)
  })
  it('"copy all metrics" heads each column with its full name: version and backend always, then what tells it apart', () => {
    const shown = [as(r, { id: 'new', date: NOV24 }), as(r, { id: 'old', date: NOV10 })]
    const basis = { lines: [[], [], []] } as unknown as Parameters<typeof copyRowText>[0]
    const head = copyRowText(basis, shown, 32, ctxOf(l)).split('\n')[3]
    expect(head?.split('\t')).toEqual(['Metric at b32', 'RNGD ×4 · furiosa-llm 2026.4.0 · measured 24 Nov 2026', 'RNGD ×4 · furiosa-llm 2026.4.0 · measured 10 Nov 2026'])
  })
})

describe('buildBatches: the metric and the follow rule (D26; explorer.js:411-414)', () => {
  const SAMPLE = scenarioSample as unknown as { index: SiteIndex; featured: Featured }
  const resolve = (hash: string) => {
    const { page, settings } = hashCodec.read({ hash, search: '' })
    return resolveScenario(SAMPLE.index, SAMPLE.featured, readExplorer(readOldLink(page, settings).settings))
  }
  const l = link('the default pair')
  it('follows the chart’s Y until a metric is picked; the picked one stays when Y changes', () => {
    for (const [hash, table, follows] of [
      ['#explorer', 'tps_kw', true],
      ['#explorer?y=out', 'out', true],
      ['#explorer?y=out&table=tpot99', 'tpot99', false],
      ['#explorer?y=ttft50&table=tpot99', 'tpot99', false],
    ] as const) {
      const s = resolve(hash)
      const b = buildBatches(shownOf(l), s.tableMetric, s.tableFollows, s.slo, ctxOf(l))
      expect([b.metric.id, b.follows], hash).toEqual([table, follows])
    }
  })
  it('the cells are the table’s metric, not the chart’s', () => {
    const b = buildBatches(shownOf(l), metric('tpot99'), false, 20, ctxOf(l))
    const p = points(l.shown[0] as string, l.shape).find((q) => q.conc === 32)!
    expect(cell(b, l.shown[0] as string, 32)).toEqual({ kind: 'value', text: l.batches.tpot99?.rows.find((r) => r.batch === 32)?.cells[0]?.text, value: p.tpot99 })
  })
})

describe('buildBatches: the SLO mark (decision 5; Codex 7)', () => {
  // Each run's place: the pair valueAt reads at the SLO, on TPS / User, on the table metric's curve.
  const placeOf = (l: OldLink, runId: string, m = metric(l.y), slo = l.slo) =>
    sloPlace(curveOf(points(runId, l.shape), run(runId), 'tps_user', m, ctxOf(l)), slo)

  it('every run’s place is sloPlace on its curve, on every sample link and metric', () => {
    for (const l of OLD.links)
      for (const id of Object.keys(l.batches)) {
        const b = model(l, metricOn(l, id))
        expect(b.marks.map((m) => [m.runId, m.place]), `${l.name} ${id}`).toEqual(b.columns.map((c) => [c.runId, placeOf(l, c.runId, metricOn(l, id))]))
      }
  })

  it('the default pair at SLO 20: the line names each run’s pair; the model holds no rule (designer, 12 Dec: text only)', () => {
    const l = link('the default pair')
    const b = model(l)
    for (const m of b.marks) {
      expect(Object.keys(m).sort()).toEqual(['place', 'runId'])
      expect(m.place.state).toBe('between')
    }
    expect(batchesSloText(b)).toBe('SLO 20 tok/s per user: RNGD ×4 between b128 and b256 · RTX PRO 6000 ×2 between b64 and b128')
  })

  it('x order differs from batch order (Gemma RNGD ×8 at 81.4): the line names b4 and b8, the x-order pair', () => {
    const l = link('SLO 81.4')
    const b = model(l)
    const [rngd, rtx] = b.marks
    // b1 86.4, b2 82.8, b4 81.25, b8 81.6, b16 77.7: in batch order the SLO falls between b8 and b16; the value is
    // read between b4 and b8, its neighbours in x order, and that is the pair the line names (Codex 7).
    expect(rngd).toEqual({ runId: l.shown[0], place: { state: 'between', lower: 4, upper: 8 } })
    expect(rtx).toEqual({ runId: l.shown[1], place: { state: 'between', lower: 1, upper: 2 } })
    expect(batchesSloText(b)).toBe('SLO 81.4 tok/s per user: RNGD ×8 between b4 and b8 · RTX PRO 6000 ×2 between b1 and b2')
  })

  it('exactly at the SLO: the line names that batch alone; one batch only is not read (Codex 6, 7)', () => {
    const l = link('RTX ×2 has one OK batch, exactly at the SLO')
    const b = model(l)
    const [rngd, rtx] = b.marks
    expect(rngd?.place).toMatchObject({ state: 'between', exact: 8 })
    // RTX's one OK batch sits exactly at 20; valueAt reads nothing on a curve of one point.
    expect(rtx).toEqual({ runId: l.shown[1], place: { state: 'none' } })
    expect(batchesSloText(b)).toBe('SLO 20 tok/s per user: RNGD ×4 at b8 · RTX PRO 6000 ×2 has one batch only')
  })

  it('an SLO every batch meets, and one no batch meets: said in words', () => {
    const above = model(link('SLO below every'), metric('tps_kw'), 1)
    expect(batchesSloText(above)).toBe('SLO 1 tok/s per user: RNGD ×4 above it at every batch · RTX PRO 6000 ×2 above it at every batch')
    const below = model(link('SLO above every'), metric('tps_kw'), 500)
    expect(batchesSloText(below)).toBe('SLO 500 tok/s per user: RNGD ×4 below it at every batch · RTX PRO 6000 ×2 below it at every batch')
  })

  it('a run with no value for the table’s metric: the line says so', () => {
    const l = link('Output TPS / W with no power column')
    const b = model(l, metric('tpw'))
    expect(b.marks[0]).toEqual({ runId: l.shown[0], place: { state: 'none' } })
    expect(batchesSloText(b)).toMatch(/^SLO 20 tok\/s per user: RNGD ×4 has no value · RTX PRO 6000 ×2 between b\d+ and b\d+$/)
  })

  it('the places follow the batches, not the chart’s X: the same on Concurrency', () => {
    const l = link('X as concurrency')
    expect(model(l).marks).toEqual(model(link('the default pair')).marks)
  })
})

// Slice 4, task 2 (D56): per 8-card server, Batches reads and names every total scaled, whichever the table shows.
describe('Batches per 8-card server (D56; explorer.js:5-7)', () => {
  const scaled = link('Output TPS per 8-card server')
  it('Power scaled while Y is Output TPS: every cell is the old page’s, named " · per 8-card server"', () => {
    expect(scaled.settings).toMatchObject({ y: 'out', scale: '8card' })
    const b = model(scaled, metric('power'))
    const old = scaled.batches.power!
    let n = 0
    scaled.shown.forEach((runId, i) => {
      for (const row of old.rows) {
        const got = cell(b, runId, row.batch)
        if (got?.kind !== 'value') continue
        expect(got.text, `${runId} b${row.batch}`).toBe(row.cells[i]?.text)
        n++
      }
    })
    expect(n).toBeGreaterThan(10)
    expect(b.label).toBe('Power · per 8-card server')
    // As measured on the pair without scale: the plain name, and RNGD ×4's figures half the scaled ones.
    const measured = model(link('Output TPS as measured, counts differ'), metric('power'))
    expect(measured.label).toBe('Power')
    const [r] = scaled.shown as [string]
    const at = (bb: typeof b) => { const c = cell(bb, r, 32); return c?.kind === "value" && c.value !== null ? c.value : NaN }
    expect(at(b)).toBeCloseTo(at(measured) * 2, 9)
  })
  it('the chips and the menu name each total scaled; every other metric as it is', () => {
    const ctx = ctxOf(scaled)
    const labels = METRICS_BUILT.map((m) => buildBatches(shownOf(scaled), m, true, 20, ctx).label)
    const c = batchesChips(metric('out'), ctx)
    expect([...c.chips, ...c.more].map(c.label)).toEqual(['TPS per kW', 'Output TPS · per 8-card server', 'TTFT p50', 'TPOT p50', 'Power · per 8-card server', 'Output TPS / W', 'Total TPS · per 8-card server', 'TTFT p99', 'TPOT p99'])
    expect(batchesChips(metric('out')).label(metric('out'))).toBe('Output TPS')
    expect(labels).toEqual(['TPS per kW', 'Output TPS / W', 'Output TPS · per 8-card server', 'Total TPS · per 8-card server', 'TTFT p50', 'TTFT p99', 'TPOT p50', 'TPOT p99', 'Power · per 8-card server'])
  })
  it('"copy all metrics": the totals named and valued per 8-card server', () => {
    const ctx = ctxOf(scaled)
    expect(['out', 'total', 'power', 'tpot50'].map((id) => copyName(metric(id), ctx))).toEqual([
      'Output TPS · per 8-card server', 'Total TPS · per 8-card server', 'Power (W) · per 8-card server', 'TPOT p50 (ms)',
    ])
    expect(copyName(metric('power'))).toBe('Power (W)')
    const [r, g] = scaled.shown as [string, string]
    const basis = buildBasis({ model: scaled.model, task: 'text', shape: scaled.shape, y: metric('out'), slo: 20, runs: [run(r), run(g)], compare: { view: 'vs', absent: [], multiple: undefined }, generated: '', ctx })
    const rows = copyRowText(basis, shownOf(scaled), 32, ctx).split('\n').map((line) => line.split('\t'))
    const power = rows.find((x) => x[0] === 'Power (W) · per 8-card server')
    const b = model(scaled, metric('power'))
    expect(power?.slice(1)).toEqual([r, g].map((id) => { const c = cell(b, id, 32); return c?.kind === 'value' ? String(c.value) : '' }))
  })
})

describe('the metric chips and "more" (D15, D26)', () => {
  it('the five chips up front in the list’s order, the rest in "more"; custom (not built) in neither', () => {
    const c = batchesChips(metric('tps_kw'))
    expect(c.chips.map((m) => m.id)).toEqual(['tps_kw', 'out', 'ttft50', 'tpot50', 'power'])
    expect(c.more.map((m) => m.id)).toEqual(['tpw', 'total', 'ttft99', 'tpot99'])
  })
  it('a chip metric presses its chip; a "more" metric presses no chip and names itself on the menu', () => {
    expect(batchesChips(metric('out'))).toMatchObject({ pressed: 'out', moreActive: undefined })
    const more = batchesChips(metric('ttft99'))
    expect(more.pressed).toBe('')
    expect(more.moreActive?.id).toBe('ttft99')
  })
})

describe('the follow line (D26; explorer.js:411-414)', () => {
  const l = link('the default pair')
  it('says the table follows the chart while it does, and nothing once a metric is picked', () => {
    expect(batchesFollowText(buildBatches(shownOf(l), metric('tps_kw'), true, 20, ctxOf(l)))).toBe('Follows the chart’s Y axis until you pick a metric.')
    expect(batchesFollowText(buildBatches(shownOf(l), metric('tpot99'), false, 20, ctxOf(l)))).toBeUndefined()
  })
})

describe('copyRowText: every metric of one batch, tab-separated, with its basis (decision 7)', () => {
  const l = link('the default pair')
  const shown = shownOf(l)
  const ctx = ctxOf(l)
  const [r, g] = l.shown as [string, string]
  const basis = buildBasis({
    model: l.model, task: 'text', shape: l.shape, y: metric('tps_kw'), slo: 20, runs: [run(r), run(g)],
    compare: { view: 'vs', absent: [], multiple: multipleAtSlo(points(r, l.shape), points(g, l.shape), [run(r), run(g)], metric('tps_kw'), 20, ctx) },
    generated: '2026-12-11T08:54:07+00:00', ctx,
  })
  const table = (text: string) => text.split('\n').map((line) => line.split('\t'))

  it('the three basis lines, a header row, then one row per built metric with its raw values', () => {
    const rows = table(copyRowText(basis, shown, 32, ctx))
    expect(rows.slice(0, 3).map((x) => x.join('\t'))).toEqual(basisText(basis))
    expect(rows[3]).toEqual(['Metric at b32', 'RNGD ×4 · furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2 · vLLM 0.12.0'])
    expect(rows.slice(4).map((x) => x[0])).toEqual([
      'TPS per kW', 'Output TPS / W', 'Output TPS', 'Total TPS', 'TTFT p50 (s)', 'TTFT p99 (s)', 'TPOT p50 (ms)', 'TPOT p99 (ms)', 'Power (W)',
    ])
    expect(rows).toHaveLength(13)
  })

  it('each value is the metric’s raw number, unrounded, and rounds to the old table’s cell', () => {
    const rows = table(copyRowText(basis, shown, 32, ctx)).slice(4)
    const ids = ['tps_kw', 'tpw', 'out', 'total', 'ttft50', 'ttft99', 'tpot50', 'tpot99', 'power']
    ids.forEach((id, i) => {
      ;[r, g].forEach((runId, col) => {
        const p = points(runId, l.shape).find((q) => q.conc === 32)!
        const raw = metric(id).value(p, run(runId), ctx)
        expect(rows[i]?.[col + 1], `${id} ${runId}`).toBe(raw === null ? '' : String(raw))
        const old = l.batches[id]?.rows.find((x) => x.batch === 32)?.cells[col]?.text
        expect(formatNumber(raw), `${id} ${runId} old`).toBe(old)
      })
    })
  })

  it('a failed batch is "failed", a batch the run lacks and a value the metric lacks are empty', () => {
    const f = link('RTX ×4 has a failed batch with a reason')
    const fr = table(copyRowText(basis, shownOf(f), 64, ctxOf(f)))
    expect(fr.slice(4).every((x) => x[2] === 'failed')).toBe(true)
    const m = link('Same count where ×4 has a plain and a layout run')
    const mr = table(copyRowText(basis, shownOf(m), 128, ctxOf(m)))
    expect(mr.slice(4).every((x) => x[1] === '')).toBe(true)
    const n = link('RTX ×2 has a failed batch with no reason')
    const nr = table(copyRowText(basis, shownOf(n), 8, ctxOf(n)))
    expect(nr.find((x) => x[0] === 'Total TPS')?.[2]).toBe('')
  })
})
