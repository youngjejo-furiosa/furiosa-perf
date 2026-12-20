// What the Data page shows from its filtered runs (slice 7, plan task 3; D113, D115, D116): the four totals, both tile
// lists and the table's rows, and the page's fixed words. Held to the old page on every reference link (task 1's
// reader, through data-page.sample.json) after D125's renaming, and to the old data.js run in Node on made-up runs
// for the cases no link reaches (D124).
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { oldData, type OldDataPage } from '../old-viewer.testing'
import { asRun, idsOf, isSameAddressPair, LINKS, OLD_WORDS, oldRow, pairOf, RENAMED, renameHardwareCell, renamePanelLine, renamePlatformName, renameTaskCell, renameTileLine, RUN_INDEX, RUNS, settingsOf } from './data.testing'
import { filterRuns, readData, resolveData, sortRuns } from './filters'
import { buildFailed, countText, DATA_WORDS, modelTiles, platformTiles, preparingStatus, runRows, savedStatus, tileLine, totals, type Tile } from './page'

const run = (id: string, r: Partial<RunSummary> = {}) => asRun({ id, ...r })
async function oldPage(runs: readonly RunSummary[], st: Record<string, string> = {}): Promise<OldDataPage> {
  const old = oldData()
  old.setIndex(runs)
  return old.page(st)
}
const tileFacts = (tiles: readonly Tile[]) => tiles.map((t) => [t.key, t.name, t.line])
const oldTiles = (p: OldDataPage, kind: 'platform' | 'model') => p.panels.find((x) => x.tiles[0]?.kind === kind)?.tiles.map((t) => [t.key, t.name, t.line]) ?? []

describe('the page\'s words are the old page\'s, word for word', () => {
  it('title, search, button, totals, panels, heads and caption', () => {
    expect(DATA_WORDS.title).toBe(OLD_WORDS.title)
    expect(DATA_WORDS.search).toEqual(OLD_WORDS.search)
    expect(DATA_WORDS.button).toBe(OLD_WORDS.button)
    expect(DATA_WORDS.totals).toEqual(OLD_WORDS.totals)
    expect(DATA_WORDS.panels.platform.title).toBe(OLD_WORDS.panels.platform.title)
    expect(DATA_WORDS.panels.model.title).toBe(OLD_WORDS.panels.model.title)
    expect(DATA_WORDS.heads).toEqual(OLD_WORDS.heads)
    expect(DATA_WORDS.caption).toBe(OLD_WORDS.caption)
  })
  it('the tile tabs\' lines: the old ones, the runs "on the Run tab" for "shown below" (round 1 task 11, listed)', () => {
    expect(DATA_WORDS.panels.platform.line).toBe(renamePanelLine(OLD_WORDS.panels.platform.line))
    expect(DATA_WORDS.panels.model.line).toBe(renamePanelLine(OLD_WORDS.panels.model.line))
    expect(DATA_WORDS.panels.platform.line).toBe('One CSV per device and serving framework version: every point of its runs on the Run tab (all models and device counts), the run it came from first')
    expect(DATA_WORDS.panels.model.line).toBe('One CSV per model: every point of its runs on the Run tab, the run it came from first')
  })
  it('the sort words (round 1 task 11, F22): Sort by, and four orders per tile tab, the default first', () => {
    expect(DATA_WORDS.sortBy).toBe('Sort by')
    expect(Object.values(DATA_WORDS.tileSorts.platform)).toEqual(['Hardware', 'Most runs', 'Most points', 'Newest run'])
    expect(Object.values(DATA_WORDS.tileSorts.model)).toEqual(['Name', 'Most runs', 'Most points', 'Newest run'])
  })
  it('the new words: the table panel\'s title and the no-rows line (D116)', () => {
    expect(DATA_WORDS.runs).toBe('Runs')
    expect(DATA_WORDS.noRows).toBe('No run matches these filters.')
  })
  it('the words of a tile\'s build (D120; the plan\'s Codex review, #17): its line while busy, what is heard, the failure', () => {
    expect(DATA_WORDS.preparing).toBe('Preparing…')
    expect(preparingStatus('RNGD · furiosa-llm 2026.4.0')).toBe('Preparing the CSV of RNGD · furiosa-llm 2026.4.0…')
    expect(savedStatus('furiosa-perf_bge-m3.csv')).toBe('Saved furiosa-perf_bge-m3.csv.')
    expect(buildFailed('run-b: HTTP 503')).toBe('Could not build the CSV: run-b: HTTP 503')
  })
})

describe('totals (D113)', () => {
  it('runs, points and failed points summed from the index; Models counts distinct short model names', () => {
    const rows = [
      run('a', { model: 'm', model_id: 'org-a/m', num_points: 1200, failed: 3 }),
      run('b', { model: 'm', model_id: 'org-b/m', num_points: 34, failed: 0 }),
      run('c', { model: 'k', model_id: 'org-a/k', num_points: 0, failed: 1000 }),
    ]
    expect(totals(rows)).toEqual({ runs: '3', points: '1,234', models: '2', failed: '1,003' })
  })
  it('no rows: all four read 0', () => {
    expect(totals([])).toEqual({ runs: '0', points: '0', models: '0', failed: '0' })
  })
  it('one count formatter, toLocaleString("en-US"), Models included from 1,000 (D125)', async () => {
    for (const n of [0, 7, 999, 1000, 12345, 1234567]) expect(countText(n)).toBe(n.toLocaleString('en-US'))
    const many = Array.from({ length: 1000 }, (_, i) => run(`r${i}`, { model: `model-${i}`, model_id: `org/model-${i}` }))
    expect(totals(many).models).toBe('1,000')
    // The old page wrote Models unformatted: the one difference, named.
    const old = await oldPage(many)
    expect(old.totals[2]?.value).toBe('1000')
    expect(RENAMED.models).toMatch(/1,000/)
  })
})

describe('platform tiles (D115; data.js:43-47)', () => {
  it('key hw|backend|ver, shared hardware name, "N runs · P points · CSV"; family, hardware, newest version', async () => {
    const rows = [
      run('a', { hw: 'RTX-PRO-6000', backend: 'vllm', ver: '0.12.0', num_points: 10 }),
      run('b', { hw: 'RNGD', ver: '2026.3.0', num_points: 1500 }),
      run('c', { hw: 'RNGD', ver: '2026.4.0', num_points: 2 }),
      run('d', { hw: 'RNGD', ver: '2026.4.0', n: 8, num_points: 3 }),
      run('e', { hw: 'MI300X', backend: 'vllm', ver: '0.12.0' }),
      run('f', { hw: 'H200', backend: 'vllm', ver: '0.11.0' }),
    ]
    const tiles = platformTiles(rows)
    expect(tileFacts(tiles)).toEqual([
      ['RNGD|furiosa-llm|2026.4.0', 'RNGD · furiosa-llm 2026.4.0', '2 runs · 5 points · CSV'],
      ['RNGD|furiosa-llm|2026.3.0', 'RNGD · furiosa-llm 2026.3.0', '1 run · 1,500 points · CSV'],
      ['H200|vllm|0.11.0', 'H200 · vLLM 0.11.0', '1 run · 1 point · CSV'],
      ['RTX-PRO-6000|vllm|0.12.0', 'RTX PRO 6000 · vLLM 0.12.0', '1 run · 10 points · CSV'],
      ['MI300X|vllm|0.12.0', 'MI300X · vLLM 0.12.0', '1 run · 1 point · CSV'],
    ])
    expect(tiles.map((t) => t.kind)).toEqual(Array(5).fill('platform'))
    expect(tiles[0]!.runIds).toEqual(['c', 'd'])
    const old = await oldPage(rows)
    expect(tileFacts(tiles)).toEqual(oldTiles(old, 'platform').map(([k, n, l]) => [k, renamePlatformName(n!, k!), renameTileLine(l!)]))
  })
  // Codex #4: two backends at one hardware and version tie on the tiles' three keys, so they keep the table's order,
  // whose first run of each differs here from the index's: the index meets vllm first, the table furiosa-llm.
  it('two backends at one hardware and version keep the table\'s order, not the index\'s (D124)', async () => {
    const rows = [
      run('v4', { backend: 'vllm', n: 4 }),
      run('f2', { backend: 'furiosa-llm', n: 2 }),
      run('v1', { backend: 'vllm', n: 8 }),
    ]
    expect(idsOf(sortRuns(rows))).toEqual(['f2', 'v4', 'v1'])
    const tiles = platformTiles(rows)
    expect(tiles.map((t) => t.key)).toEqual(['RNGD|furiosa-llm|2026.4.0', 'RNGD|vllm|2026.4.0'])
    expect(tiles[1]!.runIds).toEqual(['v4', 'v1'])
    expect(tiles.map((t) => t.key)).toEqual(oldTiles(await oldPage(rows), 'platform').map(([k]) => k))
  })
  it('two hardware values with one shared name: two tiles, both named RNGD (D111; the risk in the plan\'s section 7)', () => {
    const tiles = platformTiles([run('a', { hw: 'RNGD' }), run('b', { hw: 'RNGD-S' })])
    expect(tiles.map((t) => [t.key, t.name])).toEqual([
      ['RNGD|furiosa-llm|2026.4.0', 'RNGD · furiosa-llm 2026.4.0'],
      ['RNGD-S|furiosa-llm|2026.4.0', 'RNGD · furiosa-llm 2026.4.0'],
    ])
  })
  it('no rows: no tile', () => {
    expect(platformTiles([])).toEqual([])
    expect(modelTiles([])).toEqual([])
  })
})

describe('tile lines: correct plurals (D115, D125 (5); portal-orch\'s call after tasks 3-4)', () => {
  it('"1 run" and "1 point" for one, "runs" and "points" otherwise, 0 included', () => {
    expect(tileLine([run('a', { num_points: 1 })])).toBe('1 run · 1 point · CSV')
    expect(tileLine([run('a', { num_points: 0 })])).toBe('1 run · 0 points · CSV')
    expect(tileLine([run('a', { num_points: 1 }), run('b', { num_points: 0 })])).toBe('2 runs · 1 point · CSV')
    expect(tileLine([run('a', { num_points: 1000 }), run('b', { num_points: 1 })])).toBe('2 runs · 1,001 points · CSV')
  })
  // Slice 7 task 9, Codex code review #4: from 1,000 runs a tile writes its run count with a separator, as its points and
  // the four totals; the old page wrote the run count bare. A listed difference ("tile runs separator").
  it('a tile\'s run count with a thousands separator from 1,000, as its points (the old page wrote it bare)', async () => {
    const many = Array.from({ length: 1000 }, (_, i) => run(`r${String(i).padStart(4, '0')}`, { model: 'big', model_id: 'org/big', num_points: 56 }))
    expect(modelTiles(many)[0]!.line).toBe('1,000 runs · 56,000 points · CSV')
    const old = oldTiles(await oldPage(many), 'model')
    expect(old[0]![2]).toBe('1000 runs · 56,000 points · CSV')
  })
  it('the old page wrote "1 runs" and "1 points"; the renaming of the old words gives the new ones', async () => {
    const rows = [run('a', { num_points: 1 })]
    const old = oldTiles(await oldPage(rows), 'model')
    expect(old.map(([, , l]) => l)).toEqual(['1 runs · 1 points · CSV'])
    expect(old.map(([, , l]) => renameTileLine(l!))).toEqual([tileLine(rows)])
  })
})

describe('model tiles (D115; data.js:48-50)', () => {
  it('key and name the short model, in English order; the runs in index order', async () => {
    const rows = [
      run('1', { model: 'Zulu', model_id: 'z/Zulu', hw: 'H200', num_points: 5 }),
      run('2', { model: 'alpha', model_id: 'a/alpha' }),
      run('3', { model: 'Zulu', model_id: 'z/Zulu', num_points: 2 }),
      run('4', { model: '_x', model_id: 'x/_x' }),
    ]
    const tiles = modelTiles(rows)
    expect(tileFacts(tiles)).toEqual([
      ['_x', '_x', '1 run · 1 point · CSV'],
      ['alpha', 'alpha', '1 run · 1 point · CSV'],
      ['Zulu', 'Zulu', '2 runs · 7 points · CSV'],
    ])
    expect(tiles[2]!.runIds).toEqual(['1', '3'])
    expect(tileFacts(tiles)).toEqual(oldTiles(await oldPage(rows), 'model').map(([k, n, l]) => [k, n, renameTileLine(l!)]))
  })
  it('two organisations sharing a short model name: one tile holding both runs; Models counts one (D124)', async () => {
    const rows = [run('a', { model: 'm', model_id: 'org-a/m' }), run('b', { model: 'm', model_id: 'org-b/m', hw: 'H200' })]
    const tiles = modelTiles(rows)
    expect(tiles.map((t) => [t.key, t.runIds])).toEqual([['m', ['a', 'b']]])
    expect(totals(rows).models).toBe('1')
    expect((await oldPage(rows)).totals[2]?.value).toBe('1')
  })
})

describe('rows (D116; data.js:51-56)', () => {
  it('each cell as built, with the task and hardware named', async () => {
    const r = run('RNGD_4-tp2-dp2_x', {
      kind: 'scenario', task: 'image-text', model_id: 'Qwen/Qwen3-VL', hw: 'RNGD', n: 4, layout: 'tp2-dp2', backend: 'furiosa-llm',
      ver: '2026.4.0', date: '2026-11-24T03:00:00+00:00', num_points: 1234, failed: 2, flags: ['a', 'b'], variant: 'v="1", w',
    })
    expect(runRows([r])).toEqual([{
      id: 'RNGD_4-tp2-dp2_x', kind: 'scenario', task: 'Image + text', model: 'Qwen/Qwen3-VL', hardware: 'RNGD ×4 tp2-dp2',
      backend: 'furiosa-llm 2026.4.0', measured: '2026-11-24', points: '1234', failed: '2', failedAbove0: true, flags: 'a b',
      variant: 'v="1", w', json: 'data/runs/RNGD_4-tp2-dp2_x.json',
    }])
  })
  it('a null date is an empty Measured; no flags, no variant, no failure (D124)', () => {
    const [row] = runRows([run('x', { date: null, flags: [], variant: '', failed: 0, hw: 'RTX-PRO-6000', backend: 'vllm', ver: '0.12.0', task: 'rag-chat' })])
    expect(row).toMatchObject({ measured: '', flags: '', variant: '', failed: '0', failedAbove0: false, hardware: 'RTX PRO 6000 ×1', backend: 'vLLM 0.12.0', task: 'rag-chat' })
  })
  it('the four tasks the portal has not named read as their raw id (D112)', () => {
    const rows = runRows(['chat', 'chat-mooncake', 'rag-chat', 'toolagent-mooncake'].map((t) => run(t, { task: t })))
    expect(rows.map((r) => r.task)).toEqual(['chat', 'chat-mooncake', 'rag-chat', 'toolagent-mooncake'])
  })
  it('text outside ASCII and an id that needs encoding (D124)', async () => {
    const r = run('모델 #1/ä', { model_id: 'org/모델-ä', variant: 'ß', model: '모델-ä' })
    const [row] = runRows([r])
    expect([row!.model, row!.variant, row!.json]).toEqual(['org/모델-ä', 'ß', `data/runs/${encodeURIComponent('모델 #1/ä')}.json`])
    const old = await oldPage([r])
    expect(old.rows[0]!.json).toBe(row!.json)
    expect(old.rows[0]!.cells[2]).toBe(row!.model)
  })
  it('keeps the order it is given', () => {
    expect(runRows([run('b'), run('a')]).map((r) => r.id)).toEqual(['b', 'a'])
  })
})

describe('every reference link: totals, tiles and rows equal the old page\'s (D125 renaming)', () => {
  for (const link of LINKS) {
    it(link.name, () => {
      const { applied } = resolveData(RUNS, readData(settingsOf(link.new)))
      const filtered = filterRuns(RUNS, applied)
      // D110: an unknown value's same-address link is held to its pair, the old page at the fallback.
      const want = isSameAddressPair(link.name) ? pairOf(link.name) : link
      const t = totals(filtered)
      expect([t.runs, t.points, t.models, t.failed]).toEqual(want.totals)
      const tiles = [platformTiles(filtered), modelTiles(filtered)]
      const panels = tiles.filter((x) => x.length).map((x) => ({ kind: x[0]!.kind, tiles: tileFacts(x) }))
      expect(panels).toEqual(
        want.panels.map((p) => ({
          kind: p.kind,
          tiles: p.tiles.map(([k, n, l]) => [k, p.kind === 'platform' ? renamePlatformName(n, k) : n, renameTileLine(l)]),
        })),
      )
      // Each tile's runs: the filtered runs of that platform or model, in index order (the points CSV's order).
      for (const tile of tiles.flat()) {
        const of = filtered.filter((r) => (tile.kind === 'model' ? r.model === tile.key : `${r.hw}|${r.backend}|${r.ver}` === tile.key))
        expect(tile.runIds).toEqual(idsOf(of))
      }
      const rows = runRows(sortRuns(filtered))
      expect(rows.map((r) => r.id)).toEqual(want.sorted)
      for (const row of rows) {
        const i = RUN_INDEX.get(row.id)!
        const old = oldRow(i)
        const [kind, task, model, hardware, backend, measured, points, failed, flags, variant] = old.cells as [string, string, string, string, string, string, string, string, string, string]
        expect([row.kind, row.task, row.model, row.hardware, row.backend, row.measured, row.points, row.failed, row.flags, row.variant]).toEqual([
          kind, renameTaskCell(task), model, renameHardwareCell(hardware, RUNS[i]!.hw), backend, measured, points, failed, flags, variant,
        ])
        expect(row.failedAbove0).toBe(old.failedColor === 'fail')
        expect(row.json).toBe(old.json)
        expect(`#run?id=${encodeURIComponent(row.id)}`).toBe(old.details)
      }
    })
  }
  it('the reference reaches "1 run", a tie, a quoted variant and failures', () => {
    const lines = LINKS.flatMap((l) => l.panels.flatMap((p) => p.tiles.map(([, , line]) => line)))
    expect(lines.some((l) => l.startsWith('1 runs · '))).toBe(true)
    expect(RUNS.some((r) => r.variant.includes('"'))).toBe(true)
    expect(RUNS.some((r) => r.failed > 0)).toBe(true)
  })
})
