// Data against its source data (source-data checks, 21 Dec; briefs/source-data-checks.md). On every reference address
// of the Data sample (data-page.sample.json's links), the totals, the tiles' lines and every row's cells the domain gives
// the page are compared with what the run index says, counted again here. The links' captured totals, tiles and rows
// (the old page's) are never opened: only the addresses and the index. The rows' and tiles' order is a selection fact,
// held by filters.test.ts and sort.test.ts; here each is found by its run or key.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { backendName, hardwareName } from '../source-oracle.testing'
import { LINKS, RUNS, settingsOf } from './data.testing'
import { filterRuns, readData, resolveData, sortRuns } from './filters'
import { modelTiles, platformTiles, runRows, totals } from './page'

const TASK_NAME: Readonly<Record<string, string>> = { text: 'Text', 'image-text': 'Image + text', embedding: 'Embedding', rerank: 'Rerank' }
// A count as the page writes it: thousands commas; a noun singular for one.
const count = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
const counted = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`

// The runs an address keeps: kind, task and hardware matched exactly when some run has the value (else ignored), and
// the search a substring of "model_id version", case ignored.
function kept(settings: Readonly<Record<string, string>>): RunSummary[] {
  const known = (key: 'kind' | 'task' | 'hw', v: string | undefined) => (v && RUNS.some((r) => r[key] === v) ? v : '')
  const kind = known('kind', settings.kind)
  const task = known('task', settings.dtask)
  const hw = known('hw', settings.hw)
  const q = (settings.q ?? '').toLowerCase()
  return RUNS.filter((r) => (!kind || r.kind === kind) && (!task || r.task === task) && (!hw || r.hw === hw) && `${r.model_id} ${r.ver}`.toLowerCase().includes(q))
}

interface Case {
  label: string
  runs: RunSummary[]
  shown: RunSummary[]
}
const CASES: Case[] = LINKS.map((l) => {
  const settings = settingsOf(l.new)
  const applied = resolveData(RUNS, readData(settings)).applied
  return { label: l.name, runs: kept(settings), shown: sortRuns(filterRuns(RUNS, applied)) }
})

const COMPARED: Record<string, number> = {}
function family(check: (c: Case, same: (fact: string, got: unknown, want: unknown) => void) => void) {
  const found: string[] = []
  let compared = 0
  for (const c of CASES) {
    check(c, (fact, got, want) => {
      compared++
      if (JSON.stringify(got) !== JSON.stringify(want)) found.push(`${c.label}: ${fact}: got ${JSON.stringify(got)}, the index gives ${JSON.stringify(want)}`)
    })
  }
  const name = (expect.getState().currentTestName ?? '').split(' > ').pop() ?? ''
  COMPARED[name.split(':')[0] as string] = compared
  return found
}
const sum = (rs: readonly RunSummary[], f: (r: RunSummary) => number) => rs.reduce((s, r) => s + f(r), 0)

describe('Data against the source data: every reference address', () => {
  it('counts: the four totals and every tile\'s runs and points, over the runs the address keeps', () => {
    const found = family((c, same) => {
      same('the rows shown', c.shown.map((r) => r.id).sort(), c.runs.map((r) => r.id).sort())
      same('the totals', totals(c.shown), {
        runs: count(c.runs.length),
        points: count(sum(c.runs, (r) => r.num_points)),
        models: count(new Set(c.runs.map((r) => r.model)).size),
        failed: count(sum(c.runs, (r) => r.failed)),
      })
      const tile = (rs: RunSummary[]) => `${counted(rs.length, 'run', 'runs')} · ${counted(sum(rs, (r) => r.num_points), 'point', 'points')} · CSV`
      const platforms = new Map<string, RunSummary[]>()
      const models = new Map<string, RunSummary[]>()
      for (const r of c.runs) {
        const k = `${r.hw}|${r.backend}|${r.ver}`
        platforms.set(k, [...(platforms.get(k) ?? []), r])
        models.set(r.model, [...(models.get(r.model) ?? []), r])
      }
      const byKey = (ts: { key: string; name: string; line: string }[]) => ts.map((t) => [t.key, t.name, t.line]).sort()
      same(
        'the platform tiles',
        byKey(platformTiles(c.shown)),
        [...platforms].map(([k, rs]) => [k, `${hardwareName(rs[0]!.hw)} · ${backendName(rs[0]!.backend)} ${rs[0]!.ver}`, tile(rs)]).sort(),
      )
      same('the model tiles', byKey(modelTiles(c.shown)), [...models].map(([m, rs]) => [m, m, tile(rs)]).sort())
    })
    expect(found).toEqual([])
  })

  it('values: every row\'s cells as the index has the run (task named, hardware with its count and layout, date to the day, points, failed, flags)', () => {
    const found = family((c, same) => {
      for (const row of runRows(c.shown)) {
        const r = RUNS.find((x) => x.id === row.id) as RunSummary
        same(`${r.id}`, [row.kind, row.task, row.model, row.backend, row.measured, row.points, row.failed, row.failedAbove0, row.variant], [
          r.kind,
          TASK_NAME[r.task] ?? r.task,
          r.model_id,
          `${backendName(r.backend)} ${r.ver}`,
          (r.date ?? '').slice(0, 10),
          String(r.num_points),
          String(r.failed),
          r.failed > 0,
          r.variant ?? '',
        ])
      }
    })
    expect(found).toEqual([])
  })

  it('device counts: every row\'s hardware cell names the device count and layout', () => {
    const found = family((c, same) => {
      for (const row of runRows(c.shown)) {
        const r = RUNS.find((x) => x.id === row.id) as RunSummary
        same(`${r.id}`, row.hardware, `${hardwareName(r.hw)} ×${r.n}${r.layout ? ` ${r.layout}` : ''}`)
      }
    })
    expect(found).toEqual([])
  })

  it('flags: every row\'s server flags, as the index lists them, space-separated', () => {
    const found = family((c, same) => {
      for (const row of runRows(c.shown)) {
        const r = RUNS.find((x) => x.id === row.id) as RunSummary
        same(`${r.id}`, row.flags, (r.flags ?? []).join(' '))
      }
    })
    expect(found).toEqual([])
  })
})

describe('the Data source-data checks cover the cases', () => {
  it('each family compares a fixed number of facts (a skipped address or fact changes it)', () => {
    expect(COMPARED).toEqual(FACTS)
  })
  it('a filter of each kind, a search, an empty result, a run with flags, a layout and failed points, and totals above 1,000', () => {
    expect(CASES.some((c) => c.runs.length === 0)).toBe(true)
    expect(CASES.some((c) => c.runs.length > 0 && c.runs.length < RUNS.length)).toBe(true)
    expect(RUNS.some((r) => (r.flags ?? []).length > 0)).toBe(true)
    expect(RUNS.some((r) => r.layout)).toBe(true)
    expect(RUNS.some((r) => r.failed > 0)).toBe(true)
    expect(CASES.some((c) => sum(c.runs, (r) => r.num_points) >= 1000)).toBe(true)
  })
})
// The facts each family compared over every address; set from a run, changed only with a reason.
const FACTS: Record<string, number> = { counts: 148, values: 3268, 'device counts': 3268, flags: 3268 }
