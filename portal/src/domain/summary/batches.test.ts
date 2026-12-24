// RNGD vs GPU's per-batch body (slice 5, plan task 5; D96, question 10; Codex #4, #21): the tiles and the picked model,
// the picked heading, and the chart's groups with their gaps, labels and multiples. Expected values: the old rules by
// hand (summary.js:106-112, common.js:336-368, :453). Every reference link is in links.test.ts.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { batchBars, modelTiles } from './batches'
import { perBatchBody, rankedBarRows } from './page'
import { rank } from './rank'
import { readSummary, resolveSummary } from './state'
import { loadedOf, madeFile, madeIndex, madeRun, type MadeSite, type MadePoint } from './summary.testing'

const model = (name: string, hw: string, n: number, extra: Partial<RunSummary> = {}) => madeRun(`${hw}-${n}-${name}`, hw, n, { model: name, ...extra })

function body(site: MadeSite, settings: Record<string, string>) {
  const s = resolveSummary(madeIndex(site), site.featured ?? {}, readSummary(settings), settings)
  const loaded = loadedOf(site)
  const r = rank(s, loaded)
  if (!r) throw new Error('nothing ranked')
  const tiles = modelTiles(r.rows, s.pick)
  const row = r.rows.find((x) => x.model === tiles.pick)
  return { tiles, row, bars: row && batchBars(s, row, loaded) }
}
const pair = (rngd: readonly MadePoint[], gpu: readonly MadePoint[], n = 2, gn = n): MadeSite => ({
  runs: [model('m', 'RNGD', n), model('m', 'RTX-PRO-6000', gn)],
  files: { [`RNGD-${n}-m`]: madeFile(rngd), [`RTX-PRO-6000-${gn}-m`]: madeFile(gpu) },
})

describe('the tiles and the picked model (summary.js:109, common.js:453)', () => {
  const site: MadeSite = {
    runs: ['a', 'b', 'c'].flatMap((m) => [model(m, 'RNGD', 8), model(m, 'RTX-PRO-6000', 2)]),
    files: Object.fromEntries(['a', 'b', 'c'].flatMap((m, i) => [[`RNGD-8-${m}`, madeFile([{ conc: 1, out: 300 - i * 50 }])], [`RTX-PRO-6000-2-${m}`, madeFile([{ conc: 1, out: 100 }])]])),
  }
  it('one tile per row shown, its line the comparison and the multiple; the first picked by default', () => {
    const x = body(site, { metric: 'tps', show: 'all' })
    // F29: each tile also carries its comparison and its figure (the multiple without its mark) apart, and the row's
    // dimmed flag, from its ratio (Codex #1), for the drawing; the whole line stays as the old page wrote it.
    const c = 'RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0'
    expect(x.tiles.items).toEqual([
      { model: 'a', line: `${c}, 3.00×`, comparison: c, figure: '3.00×', dimmed: false },
      { model: 'b', line: `${c}, 2.50×`, comparison: c, figure: '2.50×', dimmed: false },
      { model: 'c', line: `${c}, 2.00×`, comparison: c, figure: '2.00×', dimmed: false },
    ])
    expect(x.tiles.pick).toBe('a')
  })
  it('F29 (Codex #10 on the addendum): a tile whose row has no multiple has no figure, and its line is the comparison alone', () => {
    // TPOT not recorded on RNGD's one batch: the model stays ranked, its value "—" and no multiple (rank.ts' Side).
    const none: MadeSite = {
      runs: [model('z', 'RNGD', 8), model('z', 'RTX-PRO-6000', 2)],
      files: { 'RNGD-8-z': madeFile([{ conc: 1, out: 100, tpot: NaN }]), 'RTX-PRO-6000-2-z': madeFile([{ conc: 1, out: 100 }]) },
    }
    const x = body(none, { metric: 'tpot', show: 'all' })
    expect(x.row?.ratio).toBeNull()
    const c = 'RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0'
    expect(x.tiles.items).toEqual([{ model: 'z', line: c, comparison: c, figure: undefined, dimmed: false }])
  })
  it('`pick` chooses among the tiles shown; one Show hides gives the first', () => {
    expect(body(site, { metric: 'tps', show: 'all', pick: 'c' }).tiles.pick).toBe('c')
    expect(modelTiles([], 'c')).toEqual({ items: [], pick: undefined })
    expect(body(site, { metric: 'tps', show: 'all', pick: 'nope' }).tiles.pick).toBe('a')
  })
  it('the picked heading: the model and its whole comparison line (Codex #21)', () => {
    expect(body(site, { metric: 'tps', show: 'all', pick: 'b' }).bars?.heading).toEqual({ model: 'b', comparison: 'RNGD ×8 vs RTX PRO 6000 ×2 (×8 not measured), vLLM 0.12.0' })
  })
})

describe('the per-batch groups (common.js:336-368)', () => {
  it('every batch either side recorded, in order; the first OK record of a batch; a gap where a side has none', () => {
    const x = body(
      pair(
        [{ conc: 1, out: 200 }, { conc: 8, out: 100 }, { conc: 8, out: 800 }, { conc: 16, out: 900 }],
        [{ conc: 1, out: 100 }, { conc: 4, out: 300 }, { conc: 8, out: 100 }],
      ),
      { metric: 'tps' },
    ).bars
    expect(x?.groups).toEqual([
      { conc: 1, label: 'b1 (2.00×)', rngd: 200, gpu: 100, ratio: 2, multiple: '2.00×' },
      { conc: 4, label: 'b4', rngd: null, gpu: 300, ratio: null, multiple: undefined },
      // The chart reads b8's first record (100), the ranking its last (800): the old page's two readings (Codex #4).
      { conc: 8, label: 'b8 (1.00×)', rngd: 100, gpu: 100, ratio: 1, multiple: '1.00×' },
      { conc: 16, label: 'b16', rngd: 900, gpu: null, ratio: null, multiple: undefined },
    ])
  })
  it('a batch with no value on either side is dropped; a failed record is not read', () => {
    const x = body(
      pair(
        [{ conc: 1, out: 200 }, { conc: 2, out: 50, ok: false }, { conc: 4, out: 300, ok: false }, { conc: 4, out: 400 }],
        [{ conc: 1, out: 100 }, { conc: 2, out: 60, ok: false }, { conc: 4, out: 200 }],
      ),
      { metric: 'tps' },
    ).bars
    expect(x?.groups.map((g) => [g.label, g.rngd, g.gpu])).toEqual([
      ['b1 (2.00×)', 200, 100],
      ['b4 (2.00×)', 400, 200],
    ])
  })
  it('where lower is better the multiple is the GPU\'s over RNGD\'s, written "faster" or "slower" (question 10)', () => {
    const x = body(
      pair([{ conc: 1, out: 100, tpot: 10 }, { conc: 2, out: 100, tpot: 40 }, { conc: 4, out: 100, tpot: 20.04 }], [{ conc: 1, out: 100, tpot: 25 }, { conc: 2, out: 100, tpot: 20 }, { conc: 4, out: 100, tpot: 20 }]),
      { metric: 'tpot' },
    ).bars
    expect(x?.groups.map((g) => g.label)).toEqual(['b1 (2.50× faster)', 'b2 (2.00× slower)', 'b4 (1.00×)'])
  })
  it('a reading of zero draws a bar of zero and has no multiple (an output of zero is a failed point, read as a gap)', () => {
    const x = body(pair([{ conc: 1, out: 100, tpot: 10 }, { conc: 2, out: 100, tpot: 0 }, { conc: 4, out: 0, tpot: 5 }], [{ conc: 1, out: 100, tpot: 20 }, { conc: 2, out: 100, tpot: 20 }, { conc: 4, out: 100, tpot: 20 }]), { metric: 'tpot' }).bars
    expect(x?.groups.slice(1)).toEqual([
      { conc: 2, label: 'b2', rngd: 0, gpu: 20, ratio: null, multiple: undefined },
      { conc: 4, label: 'b4', rngd: null, gpu: 20, ratio: null, multiple: undefined },
    ])
  })
  it('the series: RNGD as the brand, the GPU second, each named with its count, platform and version (D96)', () => {
    const x = body(pair([{ conc: 1, out: 200 }], [{ conc: 1, out: 100 }], 8, 2), { metric: 'tps' }).bars
    expect(x?.series).toEqual([
      { id: 'rngd', name: 'RNGD ×8, furiosa-llm 2026.4.0', brand: true, points: [['b1 (2.00×)', 200]] },
      { id: 'gpu', name: 'RTX PRO 6000 ×2, vLLM 0.12.0', points: [['b1 (2.00×)', 100]] },
    ])
    expect([x?.valueTitle, x?.categoryTitle]).toEqual(['Output TPS', 'Batch (concurrency)'])
    // The two runs drawn, for the blob (D105; slice 5 task 8).
    expect(x?.runs).toEqual({ rngd: 'RNGD-8-m', gpu: 'RTX-PRO-6000-2-m' })
    expect(x?.empty).toBeUndefined()
  })
  it('nothing to draw: "No measured batches."', () => {
    // A ranked row whose runs give the chart nothing at the shape (the runs' files held empty here).
    const site = pair([{ conc: 1, out: 100 }], [{ conc: 1, out: 100 }])
    const s = resolveSummary(madeIndex(site), {}, readSummary({ metric: 'tps' }), { metric: 'tps' })
    const r = rank(s, loadedOf(site))
    const row = r?.rows[0]
    if (!row) throw new Error('no row')
    const empty = batchBars(s, row, new Map([...loadedOf(site)].map(([id]) => [id, { points: [], details: {} }])))
    expect(empty.groups).toEqual([])
    expect(empty.empty).toBe('No measured batches.')
  })
})

// The user, 24 Dec: a layout that isn't the default is named after its count, in the chart, its legend and the spoken words.
describe('a pair whose runs are of another layout', () => {
  const runs = [model('m', 'RNGD', 4, { layout: 'tp2-dp2' }), model('m', 'RTX-PRO-6000', 2, { layout: 'tp2' })]
  const site: MadeSite = { runs, files: { 'RNGD-4-m': madeFile([{ conc: 1, out: 300 }]), 'RTX-PRO-6000-2-m': madeFile([{ conc: 1, out: 100 }]) } }
  const settings = { metric: 'tps', show: 'all' }
  it('the tile, the heading and both series', () => {
    const { tiles, bars } = body(site, settings)
    const line = 'RNGD ×4 tp2-dp2 vs RTX PRO 6000 ×2 tp2 (×4 not measured), vLLM 0.12.0'
    expect([tiles.items[0]?.comparison, bars?.heading.comparison]).toEqual([line, line])
    expect(bars?.series.map((x) => x.name)).toEqual(['RNGD ×4 tp2-dp2, furiosa-llm 2026.4.0', 'RTX PRO 6000 ×2 tp2, vLLM 0.12.0'])
  })
  it('the caption\'s line on the count the GPU lacks, and each value as written and as said', () => {
    const s = resolveSummary(madeIndex(site), {}, readSummary(settings), settings)
    const ranking = rank(s, loadedOf(site))
    expect(perBatchBody(s, ranking, loadedOf(site))?.notes.missing).toBe('RTX PRO 6000 has no ×4 run for this model with these settings; ×2 tp2 is shown.')
    expect(rankedBarRows(ranking?.rows ?? [], 'RTX PRO 6000')[0]?.values).toEqual([
      { shown: '300 ×4 tp2-dp2', said: 'RNGD ×4 tp2-dp2: 300' },
      { shown: '100 ×2 tp2', said: 'RTX PRO 6000 ×2 tp2: 100' },
    ])
  })
  it('the values\' column has room for the longest layout the index has, whatever is drawn', () => {
    const room = (list: MadeSite) => resolveSummary(madeIndex(list), {}, readSummary(settings), settings).room.layout
    expect([room(site), room({ ...site, runs: [model('m', 'RNGD', 4), model('m', 'RTX-PRO-6000', 2)] })]).toEqual([7, 0])
  })
})
