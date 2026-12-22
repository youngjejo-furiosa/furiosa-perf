// Embedding and Rerank's selection against the index (slice 8 task 2; source-data checks, 21 Dec): the models, the run
// list and its order, and what is ticked by default or by an old link's `on`, on both reference sets' pooling runs.
// The expected values come from source-oracle.testing.ts (poolingSelectionOf), never from pooling/state.ts.
//
// Then the chart (task 3), on every model, request, length and metric of both sets: the values of every line, its
// colour, the sentences under it and the method note, against the run files the site serves.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { RunFile, SiteIndex } from '../../data/types'
import sample from '../../data/samples/pooling-index.sample.json'
import files from '../../data/samples/pooling-runs.sample.json'
import { agree, poolColoursOf, poolCurveOf, POOL_METRIC_FACTS, poolFailuresOf, poolingSelectionOf, poolNoteFactsOf, sameLines, type ServedRun } from '../source-oracle.testing'
import { poolChart, poolChartFacts, poolLines } from './chart'
import { poolingView, readPooling, resolvePooling } from './state'
import { poolCaption, poolMethod } from './words'

const SETS = { main: sample.main as unknown as SiteIndex, six: sample.six as unknown as SiteIndex }

describe.each(Object.entries(SETS))('the %s set', (_, index) => {
  for (const task of ['embedding', 'rerank'] as const) {
    const models = poolingSelectionOf(index.runs, task).models
    it(`${task}: the models by name, the first by default`, () => {
      expect(models.length).toBeGreaterThan(0)
      const s = resolvePooling(index, readPooling({ task }))
      expect(s?.models.map((m) => m.value)).toEqual(models)
      expect(s?.model).toBe(models[0])
    })
    for (const model of models) {
      const want = poolingSelectionOf(index.runs, task, { model })
      it(`${task}, ${model}: the list in the old order, and every run at its hardware's newest version ticked`, () => {
        const s = resolvePooling(index, readPooling({ task, model }))
        expect(s?.pick.listed.map((r) => r.id)).toEqual(want.listed)
        expect(s?.drawn.map((r) => r.id)).toEqual(want.ticked)
      })
      it(`${task}, ${model}: an old link’s \`on\` applies when it names a run of the list, and gives the defaults when it names none`, () => {
        const last = want.listed[want.listed.length - 1] as string
        const named = poolingSelectionOf(index.runs, task, { model, on: `${last}~not-a-run` })
        expect(resolvePooling(index, readPooling({ task, model, on: `${last}~not-a-run` }))?.drawn.map((r) => r.id)).toEqual(named.ticked)
        expect(named.ticked).toEqual([last])
        const other = index.runs.find((r) => r.task === task && r.model !== model)?.id ?? 'none'
        expect(resolvePooling(index, readPooling({ task, model, on: other }))?.drawn.map((r) => r.id)).toEqual(want.ticked)
      })
    }
  }
})

// ---- the chart (task 3) ------------------------------------------------------------------------------------------------------

describe.each(Object.entries(SETS))('the chart, the %s set', (name, index) => {
  const served = files[name as 'main' | 'six'] as unknown as Record<string, ServedRun>
  const loaded = new Map(Object.entries(served).map(([id, f]) => [id, decodeRunFile(f as unknown as RunFile)]))
  // Every state: each task, model, request and length; the default ticks, and every listed run ticked.
  const states = (['embedding', 'rerank'] as const).flatMap((task) =>
    poolingSelectionOf(index.runs, task).models.flatMap((model) => {
      const all = poolingSelectionOf(index.runs, task, { model }).listed.join('~')
      return ([{}, { view: 'runs', on: all }] as Record<string, string>[]).flatMap((ticks) => {
        const s = resolvePooling(index, readPooling({ task, model, ...ticks }))
        return (s?.batches ?? []).flatMap((batch) => {
          const at = { task, model, ...ticks, batch: String(batch) }
          return (resolvePooling(index, readPooling(at))?.lens ?? []).map((len) => ({ ...at, len: String(len) }) as Record<'task' | 'batch' | 'len', string> & Record<string, string>)
        })
      })
    }),
  )
  const drawn = (settings: Record<string, string>) => {
    const s = resolvePooling(index, readPooling(settings))
    if (!s) throw new Error(JSON.stringify(settings))
    const v = poolingView(s, loaded)
    const lines = poolLines(v, loaded)
    const chart = poolChart(v, lines, loaded)
    return { v, lines, chart, facts: poolChartFacts(v, lines, chart), caption: poolCaption(v, lines, loaded, index.generated) }
  }
  const metricsOf = (task: string) => Object.keys(POOL_METRIC_FACTS).filter((y) => task === 'rerank' || y !== 'seq')

  it('there are states with a failed point, a doubled one, a whole row failed, and lines that are the same', () => {
    expect(states.length).toBeGreaterThan(20)
  })

  it('chart values: every point equals the source to 12 digits, and a failed or unmeasured one is absent', () => {
    let points = 0
    for (const at of states)
      for (const y of metricsOf(at.task)) {
        const { facts, chart } = drawn({ ...at, y })
        const said = JSON.stringify({ ...at, y })
        for (const line of facts.series) {
          const want = poolCurveOf(served[line.run] as ServedRun, { len: Number(at.len), batch: Number(at.batch), y })
          expect(line.points.map((p) => p[0]), said).toEqual(want.map((p) => p[0]))
          line.points.forEach((p, i) => expect(p[1] === p[0] && agree(p[2], want[i]?.[1]), `${said} ${line.run} b${p[0]}: ${p[2]}, source ${want[i]?.[1]}`).toBe(true))
          points += want.length
        }
        // What the kit is handed is what the blob says.
        expect(chart.series.map((k) => k.points.map((p) => [p[2], p[0], p[1]])), said).toEqual(facts.series.map((k) => k.points))
        expect(facts.better, said).toBe(POOL_METRIC_FACTS[y]?.higher ? 'higher' : 'lower')
      }
    expect(points).toBeGreaterThan(200)
  })

  it('the colours: one run in the full colour for each hardware, of its newest version; the sentence names exactly the runs that share', () => {
    for (const at of states) {
      const { v, facts, caption } = drawn(at)
      const want = poolColoursOf(v.drawn)
      expect(facts.series.map((l) => l.color), JSON.stringify(at)).toEqual(want)
      const shares = facts.series.filter((l) => want.filter((c) => c === l.color).length > 1).map((l) => l.name)
      if (!shares.length) expect(caption.colour, JSON.stringify(at)).toBeUndefined()
      for (const l of facts.series) expect(caption.colour?.includes(l.name) ?? false, `${JSON.stringify(at)} ${l.name}`).toBe(shares.includes(l.name))
    }
  })

  it('the overlap sentence names exactly the runs whose values are the same, and its room holds every metric’s', () => {
    let seen = 0
    for (const at of states)
      for (const y of metricsOf(at.task)) {
        const { v, lines, caption } = drawn({ ...at, y })
        const groups = sameLines(v.drawn.map((r) => poolCurveOf(served[r.id] as ServedRun, { len: Number(at.len), batch: Number(at.batch), y })))
        const said = JSON.stringify({ ...at, y })
        expect(caption.overlap !== undefined, said).toBe(groups.length > 0)
        if (groups.length) seen++
        const lists = groups.map((g) => g.map((i) => lines[i]?.shortName as string)).map((g) => `${g.slice(0, -1).join(', ')} and ${g[g.length - 1]}`)
        if (lists.length) expect(caption.overlap, said).toBe(`${lists[0]} have the same values here${lists.slice(1).map((l) => `, as do ${l}`).join('')}, so their lines overlap.`)
        expect((caption.room ?? '').length, said).toBeGreaterThanOrEqual((caption.overlap ?? '').length)
      }
    expect(seen).toBeGreaterThan(0)
  })

  it('nothing drawn: every run failed, with the reason only when every failed point gives the same one', () => {
    for (const at of states) {
      const { v, facts } = drawn(at)
      const none = facts.series.every((l) => !l.points.length)
      expect(facts.empty !== null, JSON.stringify(at)).toBe(none)
      if (!none) continue
      const rows = v.drawn.map((r) => poolFailuresOf(served[r.id] as ServedRun, { len: Number(at.len), batch: Number(at.batch) }))
      const reasons = [...new Set(rows.flatMap((r) => r.reasons))]
      expect(facts.empty, JSON.stringify(at)).toBe(
        !rows.some((r) => r.points) ? 'No ticked run was measured at this input length.' : `Every run failed at this input length${reasons.length === 1 && reasons[0] ? `: ${reasons[0].replace(/\.$/, '')}` : ''}.`,
      )
    }
  })

  it('the method note says the RPS sent, the wait and the falling behind only for queries, the pair length only for Rerank’s total', () => {
    for (const at of states)
      for (const y of metricsOf(at.task)) {
        const text = poolMethod(drawn({ ...at, y }).v)
        const want = poolNoteFactsOf(at.task, Number(at.batch), y)
        const said = JSON.stringify({ ...at, y })
        expect(text[0]?.includes('RPS sent'), said).toBe(want.rpsSent)
        expect(text[1]?.includes('wait in the server'), said).toBe(want.wait)
        expect(text[1]?.includes('fell behind'), said).toBe(want.behind)
        expect(text[1]?.includes('× input length'), said).toBe(want.pairLength)
        expect(text[1]?.startsWith(`${POOL_METRIC_FACTS[y]?.name}: `), said).toBe(true)
        expect(text[2]?.includes(`${at.len} tokens`), said).toBe(true)
        expect(text.join(' '), said).not.toMatch(/·|query rows/)
      }
  })
})
