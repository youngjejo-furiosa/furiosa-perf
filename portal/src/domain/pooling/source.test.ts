// Embedding and Rerank's selection against the index (slice 8 task 2; source-data checks, 21 Dec): the models, the run
// list and its order, and what is ticked by default or by an old link's `on`, on both reference sets' pooling runs.
// The expected values come from source-oracle.testing.ts (poolingSelectionOf), never from pooling/state.ts.
//
// Then the chart (task 3), on every model, request, length and metric of both sets: the values of every line, its
// colour, the sentences under it and the method note, against the run files the site serves. Then the grid (task 4), on
// the same states with every drawn run as its run: each cell, and each cell's tooltip. Then the drawer (task 5): every
// run at every length, request and concurrency. Then the CSV (task 6), on the grid's states: its cells, and what it says
// under them.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { RunFile, SiteIndex } from '../../data/types'
import sample from '../../data/samples/pooling-index.sample.json'
import files from '../../data/samples/pooling-runs.sample.json'
import { agree, gridAlikeOf, gridComparedOf, gridLacksOf, gridMultipleOf, gridOtherOf, poolCellOf, poolColoursOf, poolConcurrenciesOf, poolCurveOf, poolEmptyOf, poolMixOf, POOL_METRIC_FACTS, poolingSelectionOf, poolNoteFactsOf, poolRatesOf, poolWholeRowOf, sameLines, type ServedRun } from '../source-oracle.testing'
import { swatchColor } from '../explorer/series'
import { poolChart, poolChartFacts, poolLines } from './chart'
import { poolDrawer } from './drawer'
import { poolFiles } from './export'
import { cellTip, poolGrid, poolGridFacts } from './grid'
import { drawnRates, poolMix } from './mix'
import { poolRates } from './rate'
import { poolingView, readPooling, resolvePooling } from './state'
import { poolCaption, poolMethod } from './words'

// A name that holds a comma is closed by one before the sentence goes on (separator.ts).
const closes = (name: string) => (name.includes(',') ? `${name},` : name)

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
  const viewOf = (settings: Record<string, string>) => {
    const s = resolvePooling(index, readPooling(settings))
    if (!s) throw new Error(JSON.stringify(settings))
    return poolingView(s, loaded)
  }
  // Where a chart mixes runs sent at a set rate with runs sent without one, by the served files: undefined where it doesn't.
  const filesOf = (v: ReturnType<typeof viewOf>) => v.drawn.map((r) => ({ id: r.id, hw: r.hw, file: served[r.id] as ServedRun }))
  const mixAt = (settings: Record<string, string>) => poolMixOf(filesOf(viewOf(settings)), { len: Number(settings.len), batch: Number(settings.batch) })
  const drawn = (settings: Record<string, string>) => {
    const v = viewOf(settings)
    const lines = poolLines(v, loaded)
    const chart = poolChart(v, lines, loaded)
    return { v, lines, chart, facts: poolChartFacts(v, lines, chart, poolRates(v, loaded)), caption: poolCaption(v, lines, loaded, index.generated) }
  }
  const metricsOf = (task: string) => Object.keys(POOL_METRIC_FACTS).filter((y) => task === 'rerank' || y !== 'seq')

  it('there are states with a failed point, a doubled one, a whole row failed, and lines that are the same', () => {
    expect(states.length).toBeGreaterThan(20)
  })

  it('chart values: every point equals the source to 12 digits, and a failed or unmeasured one is absent', () => {
    let points = 0
    const mixes = { throughput: 0, latency: 0, left: 0 }
    for (const at of states)
      for (const y of metricsOf(at.task)) {
        const { v, facts, chart, caption } = drawn({ ...at, y })
        const said = JSON.stringify({ ...at, y })
        const mix = mixAt(at)
        const one = mix && POOL_METRIC_FACTS[y]?.higher ? mix : undefined
        // Throughput draws one way of sending; every other ticked run is drawn, and named in the caption.
        const lines = v.drawn.map((r) => r.id).filter((id) => !one?.left.includes(id))
        expect([facts.series.map((l) => l.run), caption.runs.map((r) => r.id)], said).toEqual([lines, lines])
        expect(caption.sent !== undefined, said).toBe(mix !== undefined)
        if (one) mixes.throughput++
        else if (mix) mixes.latency++
        mixes.left += one?.left.length ?? 0
        for (const line of facts.series) {
          const want = poolCurveOf(served[line.run] as ServedRun, { len: Number(at.len), batch: Number(at.batch), y, kind: one?.kind })
          expect(line.points.map((p) => p[0]), said).toEqual(want.map((p) => p[0]))
          line.points.forEach((p, i) => expect(p[1] === p[0] && agree(p[2], want[i]?.[1]), `${said} ${line.run} b${p[0]}: ${p[2]}, source ${want[i]?.[1]}`).toBe(true))
          points += want.length
        }
        // What the kit is handed is what the blob says.
        expect(chart.series.map((k) => k.points.map((p) => [p[2], p[0], p[1]])), said).toEqual(facts.series.map((k) => k.points))
        expect(facts.better, said).toBe(POOL_METRIC_FACTS[y]?.higher ? 'higher' : 'lower')
      }
    expect(points).toBeGreaterThan(200)
    if (name === 'main') expect(mixes).toEqual({ throughput: 0, latency: 0, left: 0 })
    else expect(Math.min(...Object.values(mixes)), JSON.stringify(mixes)).toBeGreaterThan(0)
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
        const one = POOL_METRIC_FACTS[y]?.higher ? mixAt(at) : undefined
        const groups = sameLines(v.drawn.filter((r) => !one?.left.includes(r.id)).map((r) => poolCurveOf(served[r.id] as ServedRun, { len: Number(at.len), batch: Number(at.batch), y, kind: one?.kind })))
        const said = JSON.stringify({ ...at, y })
        expect(caption.overlap !== undefined, said).toBe(groups.length > 0)
        if (groups.length) seen++
        // Names that hold commas are told apart by ";".
        const lists = groups
          .map((g) => g.map((i) => lines[i]?.shortName as string))
          .map((g) => (g.length > 2 && g.join().split(',').length > g.length ? `${g.slice(0, -1).join('; ')}; and ${g[g.length - 1]}` : `${g.slice(0, -1).join(', ')} and ${g[g.length - 1]}`))
        const first = groups[0]?.map((i) => lines[i]?.shortName as string) ?? []
        const who = first.length === 2 ? first.map(closes).join(' and ') : closes(lists[0]?.split('; and ').at(-1) ?? '') === lists[0]?.split('; and ').at(-1) || !lists[0]?.includes('; and ') ? lists[0] : `${lists[0]},`
        if (lists.length) expect(caption.overlap, said).toBe(`${who} have the same values here, so their lines overlap.${lists.slice(1).map((l) => ` So do ${l}.`).join('')}`)
        expect((caption.room ?? '').length, said).toBeGreaterThanOrEqual((caption.overlap ?? '').length)
      }
    expect(seen).toBeGreaterThan(0)
  })

  it('nothing drawn: every run failed only where each was measured there; else which were, and that they failed; the reason only when every failed point gives the same one', () => {
    const met = { every: 0, only: 0 }
    for (const at of states) {
      const { v, facts, lines } = drawn(at)
      const none = facts.series.every((l) => !l.points.length)
      expect(facts.empty !== null, JSON.stringify(at)).toBe(none)
      if (!none) continue
      const want = poolEmptyOf(v.drawn.map((r, i) => ({ name: lines[i]?.shortName as string, file: served[r.id] as ServedRun })), { len: Number(at.len), batch: Number(at.batch) })
      expect(facts.empty, JSON.stringify(at)).toBe(want)
      if (want.startsWith('Every run failed')) met.every++
      if (want.startsWith('Only ')) met.only++
    }
    expect(met[name === 'main' ? 'every' : 'only']).toBeGreaterThan(0)
  })

  // How the runs drawn were sent, by the served files (task 6b).
  const ratesOf = (v: ReturnType<typeof viewOf>, kind?: 'rated' | 'none') => poolRatesOf(filesOf(v), { len: v.len as number, batch: v.batch as number }, kind)
  it('the rates: which drawn runs were sent at one, without one, or not known, and whether the chart mixes the first two', () => {
    const met = { perUser: 0, otherRate: 0, without: 0, unknown: 0, mixed: 0, inOneRun: 0 }
    for (const at of states) {
      const { v, facts } = drawn(at)
      const want = ratesOf(v)
      expect(facts.rates, JSON.stringify(at)).toEqual(want)
      if (want.perUser) met.perUser++
      if (want.rated.length && !want.perUser && !want.without.length && !want.unknown.length) met.otherRate++
      if (want.without.length && !want.rated.length) met.without++
      if (want.unknown.length) met.unknown++
      if (want.mixed) met.mixed++
      if (want.rated.some((id) => want.without.includes(id))) met.inOneRun++
    }
    // The main set's queries on bge-m3 were sent at one request a second for each user (four lengths, the newest runs and
    // every run ticked); its other commands have no rate. The six set has each case.
    if (name === 'main') expect(met).toEqual({ perUser: 8, otherRate: 0, without: states.length - 8, unknown: 0, mixed: 0, inOneRun: 0 })
    else expect(Math.min(...Object.values(met)), JSON.stringify(met)).toBeGreaterThan(0)
  })

  it('the method note says the RPS sent and the falling behind only for queries every run of which had a rate, the next request at once only where none had one, neither on a chart that draws both, the wait only for queries, the pair length only for Rerank’s total', () => {
    const met = { rpsSent: 0, behind: 0, below: 0, next: 0, neither: 0, mixed: 0 }
    for (const at of states)
      for (const y of metricsOf(at.task)) {
        const { v } = drawn({ ...at, y })
        const text = poolMethod(v, drawnRates(v, loaded, poolMix(v, loaded)))
        const mix = mixAt(at)
        // Of the kind drawn alone, on throughput.
        const rates = ratesOf(v, POOL_METRIC_FACTS[y]?.higher ? mix?.kind : undefined)
        const want = poolNoteFactsOf(at.task, Number(at.batch), y, rates)
        if (want.rpsSent) met.rpsSent++
        if (want.behind) met.behind++
        if (want.below) met.below++
        if (at.batch === '1' && want.next) met.next++
        if (!want.below && !want.next) met.neither++
        if (at.batch === '1' && at.task === 'embedding' && rates.mixed) met.mixed++
        const said = JSON.stringify({ ...at, y })
        expect(text[0]?.includes('RPS sent'), said).toBe(want.rpsSent)
        expect(text[1]?.includes('wait in the server'), said).toBe(want.wait)
        expect(text[1]?.includes('falls behind'), said).toBe(want.behind)
        expect(text[1]?.includes('× input length'), said).toBe(want.pairLength)
        expect(text[1]?.startsWith(`${POOL_METRIC_FACTS[y]?.name}: `), said).toBe(true)
        expect(text[2]?.includes(`${at.len} tokens`), said).toBe(true)
        expect(text[2]?.includes('falls below the RPS sent'), said).toBe(want.below)
        expect(text[2]?.includes('sent as soon as one returns'), said).toBe(want.next)
        expect(text.join(' '), said).not.toMatch(/\d s\b/)
        expect(text.join(' '), said).not.toMatch(/·|query rows/)
      }
    // The main set: bge-m3's eight states with a rate, on each of the five metrics; the falling behind is the duration's.
    if (name === 'main') {
      expect(met).toMatchObject({ rpsSent: 40, behind: 8, below: 40, neither: 0, mixed: 0 })
      expect(met.next).toBeGreaterThan(0)
    } else expect(Math.min(...Object.values(met)), JSON.stringify(met)).toBeGreaterThan(0)
  })

  // ---- the grid (task 4) ---------------------------------------------------------------------------------------------------
  const seen = { states: 0, cells: 0, multiples: 0, truncated: 0, missed: 0, failed: 0, failedMarked: 0, none: 0, wholeRows: 0, wholeMeasured: 0, unmeasured: 0, unlike: 0, tips: 0, figures: 0, sentences: 0 }
  // A figure as the page writes it: grouped from 1,000, fewer decimals the larger it is.
  const written = (v: number | null) => {
    if (v === null) return '—'
    if (v === 0) return '0'
    if (v >= 1000 || Number.isInteger(v)) return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v)
    return v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : v >= 1 ? 2 : 3)
  }
  it('the grid: every cell’s value, marks, reason and multiple are the served points’, for every run as the grid’s, on every metric', () => {
    for (const at of states)
      for (const y of metricsOf(at.task))
        for (const run of viewOf(at).drawn) {
          const v = viewOf({ ...at, y, table: run.id })
          const grid = poolGrid(v, loaded)
          if (!grid) throw new Error('no grid')
          const f = poolGridFacts(v, grid)
          const said = JSON.stringify({ ...at, y, table: run.id })
          const batch = Number(at.batch)
          const file = served[run.id] as ServedRun
          const other = gridComparedOf(filesOf(v), run.id, { len: Number(at.len), lens: v.lens, batch })
          const otherFile = other && (served[other] as ServedRun)
          // The first run of another hardware, as the old page took it, wherever nothing is mixed.
          if (name === 'main') expect(other, said).toBe(gridOtherOf(run, v.drawn)?.id)
          expect([f.run, f.against], said).toEqual([run.id, other ?? null])
          let unlike = 0
          // A run with nothing at this request has a sentence and no table.
          if (!poolConcurrenciesOf([file], batch).length) {
            const words = at.task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
            expect([grid.unmeasured, f.concs, f.rows, grid.heads], said).toEqual([`This run wasn't measured at ${words}.`, [], [], []])
            seen.unmeasured++
            continue
          }
          expect(grid.unmeasured, said).toBeUndefined()
          expect(f.concs, said).toEqual(poolConcurrenciesOf(v.drawn.map((r) => served[r.id] as ServedRun), batch))
          expect(grid.heads, said).toEqual(f.concs.map((c) => `b${c}`))
          expect(grid.rows.map((r) => r.label), said).toEqual(v.lens.map((l) => `${l}`))
          expect(f.rows.filter((r) => r.selected).map((r) => r.len), said).toEqual([Number(at.len)])
          const lacks = gridLacksOf(filesOf(v), run.id, other, { lens: v.lens, batch })
          if (other) expect(grid.note, said).toMatch(/^Each multiple is /)
          else expect(grid.note, said).toBe(gridOtherOf(run, v.drawn) ? lacks : 'No run of another hardware is drawn, so there is no multiple.')
          seen.states++
          f.rows.forEach((row, ri) => {
            const wants = row.cells.map((c) => poolCellOf(file, { task: at.task, len: row.len, batch, conc: c.conc, y }))
            row.cells.forEach((c, i) => {
              const want = wants[i] as (typeof wants)[number]
              const where = `${said} ISL ${row.len} b${c.conc}`
              expect(c.kind, where).toBe(want.kind)
              expect(c.v === want.value || agree(c.v as number, want.value as number), `${where}: ${c.v}, source ${want.value}`).toBe(true)
              expect([c.reason ?? undefined, c.truncated ?? undefined, c.missed?.[0]], where).toEqual([want.reason, want.cutTo, want.fellTo])
              if (c.missed) expect(c.missed[1], where).toBe(want.sentAt)
              const alike = other === undefined ? null : gridAlikeOf(filesOf(v), [run.id, other], { len: row.len, batch, conc: c.conc })
              if (alike === false) unlike++
              const over = otherFile && alike !== false ? poolCellOf(otherFile, { task: at.task, len: row.len, batch, conc: c.conc, y }).value : null
              const k = gridMultipleOf(want.value, over, y)
              expect(c.k === k || agree(c.k as number, k as number), `${where}: ${c.k}×, source ${k}`).toBe(true)
              const cell = grid.rows[ri]?.cells[i]
              if (cell?.kind === 'value') {
                expect(cell.text, where).toBe(written(want.value))
                expect(cell.multiple?.text, where).toBe(k === null ? undefined : `${k.toFixed(2)}×`)
                expect(cell.multiple?.below ?? false, where).toBe(k !== null && Number(k.toFixed(2)) < 1)
              }
              if (cell && cell.kind !== 'none') {
                expect(cell.truncated?.text, where).toBe(want.cutTo === undefined ? undefined : `↓${want.cutTo} tok`)
                expect(cell.missed?.text, where).toBe(want.fellTo === undefined ? undefined : `${written(want.fellTo)} RPS`)
              }
              seen.cells++
              if (k !== null) seen.multiples++
              if (want.cutTo !== undefined) seen.truncated++
              if (want.fellTo !== undefined) seen.missed++
              if (want.kind === 'failed') seen.failed++
              if (want.kind === 'failed' && (want.cutTo ?? want.fellTo) !== undefined) seen.failedMarked++
              if (want.kind === 'none') seen.none++
            })
            const whole = poolWholeRowOf(file, { task: at.task, len: row.len, batch }, f.concs)
            expect(row.failedWhole, `${said} ISL ${row.len}`).toBe(whole)
            if (whole) seen.wholeRows++
            if (whole?.includes(' measured')) seen.wholeMeasured++
          })
          if (other) expect(grid.note.replace(/^.*? There is none/, ' There is none') === lacks || (!lacks && !grid.note.includes('There is none')), `${said}: ${grid.note}`).toBe(true)
          expect(lacks.startsWith(' There is none'), said).toBe(unlike > 0)
          seen.unlike += unlike
        }
    expect(seen.multiples).toBeGreaterThan(100)
    expect(seen.truncated).toBeGreaterThan(0)
    expect(seen.wholeRows).toBeGreaterThan(0)
    if (name === 'six') expect(Math.min(seen.missed, seen.failedMarked, seen.none, seen.wholeMeasured, seen.unmeasured, seen.unlike)).toBeGreaterThan(0)
    else expect(seen.unlike).toBe(0)
  }, 30_000)

  it('the tooltip: every figure of both runs for every cell, and each mark’s sentence', () => {
    for (const at of states)
      for (const run of viewOf(at).drawn) {
        const v = viewOf({ ...at, table: run.id })
        const batch = Number(at.batch)
        const compared = gridComparedOf(filesOf(v), run.id, { len: Number(at.len), lens: v.lens, batch })
        const other = v.drawn.find((r) => r.id === compared)
        const left = POOL_METRIC_FACTS[v.metric.id]?.higher ? (mixAt(at)?.left ?? []) : []
        for (const len of v.lens)
          for (const conc of poolConcurrenciesOf(v.drawn.map((r) => served[r.id] as ServedRun), batch)) {
            const tip = cellTip(v, loaded, { len, conc })
            const where = `${JSON.stringify({ ...at, table: run.id })} ISL ${len} b${conc}`
            // The compared run's column goes where the two were sent differently.
            const pair = other && gridAlikeOf(filesOf(v), [run.id, other.id], { len, batch, conc }) !== false ? [run, other] : [run]
            const facts = pair.map((r) => (y: string) => poolCellOf(served[r.id] as ServedRun, { task: at.task, len, batch, conc, y }))
            if (facts[0]?.('tok').kind === 'none') {
              expect(tip, where).toBeUndefined()
              continue
            }
            const words = at.task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
            expect(tip?.head, where).toBe(`ISL ${len}, b${conc}, ${words}`)
            expect(tip?.rows, where).toEqual(
              metricsOf(at.task).map((y) => ({ id: y, label: POOL_METRIC_FACTS[y]?.name, values: facts.map((f) => written(f(y).value)), strong: y === v.metric.id })),
            )
            const colours = poolColoursOf(v.drawn)
            const names = tip?.runs.map((r) => r.name) ?? []
            expect(tip?.runs.map((r) => r.identity && swatchColor(r.identity)), where).toEqual(pair.map((r) => (left.includes(r.id) ? undefined : colours[v.drawn.indexOf(r)])))
            const notes = facts.flatMap((f, i) => {
              const c = f('tok')
              const who = i ? names[i] : undefined
              const server = who ? `On ${who}, the server` : 'The server'
              return [
                ...(c.kind === 'none' ? [`${closes(who as string)} was not measured here.`] : []),
                ...(c.kind === 'failed' ? [`${who ? `${closes(who)} failed` : 'Failed'}${c.reason ? `: ${c.reason.replace(/\.$/, '')}` : ''}.`] : []),
                ...(c.fellTo === undefined ? [] : [`${server} answered ${written(c.fellTo)} of the ${c.sentAt} requests sent each second.`]),
                ...(c.cutTo === undefined ? [] : [`${server} cut each text to ${c.cutTo} tokens.`]),
              ]
            })
            expect(tip?.notes, where).toEqual(notes)
            seen.tips++
            seen.figures += (tip?.rows.length ?? 0) * pair.length
            seen.sentences += notes.length
          }
      }
    expect(seen.tips).toBeGreaterThan(50)
  }, 30_000)

  // ---- the drawer (task 5) -------------------------------------------------------------------------------------------------
  // A file's rows, read back by a reader of its own (RFC 4180).
  const readCsv = (text: string): string[][] =>
    text.replace(/^\uFEFF/, '').split('\r\n').slice(0, -1).map((line) => line === '' ? [''] : [...line.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].slice(0, line.endsWith(',') ? undefined : -1).map((m) => (m[1]?.startsWith('"') ? m[1].slice(1, -1).replace(/""/g, '"') : (m[1] ?? ''))))
  it('the CSV: every cell the served point’s value, unrounded, "failed" for a failed one and empty for none; each reason, cut and missed load said for its own concurrencies', () => {
    const count = { files: 0, values: 0, failed: 0, empty: 0, said: 0 }
    for (const at of states)
      for (const y of metricsOf(at.task))
        for (const run of viewOf(at).drawn) {
          const v = viewOf({ ...at, y, table: run.id })
          const where = JSON.stringify({ ...at, y, table: run.id })
          const { csv, ready } = poolFiles(v, loaded, index.generated, { files: 'ready', refreshing: false })
          const rows = readCsv(csv.text())
          const batch = Number(at.batch)
          const file = served[run.id] as ServedRun
          expect(ready.csv, where).toBe(poolConcurrenciesOf([file], batch).length > 0)
          if (!ready.csv) continue
          const concs = poolConcurrenciesOf(v.drawn.map((r) => served[r.id] as ServedRun), batch)
          const words = at.task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
          expect([rows[0], rows[3], rows[4], rows[5]], where).toEqual([[`${at.model}, ${at.task === 'rerank' ? 'Rerank' : 'Embedding'}, ${words}`], [`Every length × concurrency: ${POOL_METRIC_FACTS[y]?.name}`], [''], ['Input length', ...concs.map((c) => `b${c}`)]])
          const under = rows.slice(6 + v.lens.length).map((r) => r[0] ?? '')
          let sentences = 0
          v.lens.forEach((len, i) => {
            const row = rows[6 + i] ?? []
            expect([row[0], row.length], where).toEqual([`${len}`, concs.length + 1])
            concs.forEach((conc, k) => {
              const want = poolCellOf(file, { task: at.task, len, batch, conc, y })
              const cell = row[k + 1] ?? ''
              const point = `${where} ISL ${len} b${conc}: ${JSON.stringify(cell)}, source ${JSON.stringify(want)}`
              if (want.kind === 'failed') expect(cell, point).toBe('failed')
              else if (want.value === null) expect(cell, point).toBe('')
              // To the source's own digits: a value the page would round is not.
              else expect(cell !== '' && agree(Number(cell), want.value), point).toBe(true)
              count[want.kind === 'failed' ? 'failed' : want.value === null ? 'empty' : 'values']++
              const says = [
                want.kind === 'failed' && `Failed${want.reason ? `: ${want.reason.replace(/\.$/, '')}` : ''}.`,
                want.fellTo !== undefined && `The server answered ${written(want.fellTo)} of the ${want.sentAt} requests sent each second.`,
                want.cutTo !== undefined && `The server cut each text to ${want.cutTo} tokens.`,
              ].filter((x) => x !== false)
              const own = under.filter((l) => l.startsWith(`ISL ${len} at `) && (l.includes(' at every concurrency. ') || new RegExp(` b${conc}\\b`).test(l.slice(0, l.indexOf('. ')))))
              expect(own.map((l) => l.slice(l.indexOf('. ') + 2)).sort(), point).toEqual(says.sort())
              sentences += says.length
            })
          })
          expect(under.filter((l) => l !== '').length > 0, where).toBe(sentences > 0)
          count.said += sentences
          count.files++
        }
    expect(Math.min(count.values, count.failed, count.said)).toBeGreaterThan(0)
    if (name === 'six') expect(count.empty).toBeGreaterThan(0)
  }, 30_000)

  it('the drawer: every figure of every run at every length, request and concurrency, once each; the rate sent on queries that had one alone, the cut only where there is one, a failed point its reason', () => {
    const count = { drawers: 0, figures: 0, sent: 0, notSaid: 0, otherRate: 0, cut: 0, failed: 0, failedMarked: 0, nothing: 0 }
    const covered = new Set<string>()
    for (const at of states)
      for (const run of viewOf(at).drawn) {
        const v = viewOf(at)
        const [len, batch] = [Number(at.len), Number(at.batch)]
        const file = served[run.id] as ServedRun
        const cell = (conc: number, y: string) => poolCellOf(file, { task: at.task, len, batch, conc, y })
        const concs = poolConcurrenciesOf([file], batch).filter((c) => cell(c, 'tok').kind !== 'none')
        const failed = concs.filter((c) => cell(c, 'tok').kind === 'failed').length
        const words = at.task === 'rerank' ? `${batch} documents / query` : batch === 1 ? '1 text / request' : `${batch} texts / request`
        const first = poolDrawer(v, loaded, { drawer: run.id })
        const said = `${JSON.stringify(at)} ${run.id}`
        expect(first?.batches, said).toEqual(concs)
        expect(first?.lines[0], said).toBe(`${at.model}, ${at.task === 'rerank' ? 'Rerank' : 'Embedding'}, ISL ${len}, ${words}`)
        if (concs.length) expect(first?.lines[1].endsWith(`, ${concs.length} ${concs.length === 1 ? 'concurrency' : 'concurrencies'} with ${failed || 'none'} failed`), `${said}: ${first?.lines[1]}`).toBe(true)
        else {
          expect([first?.batch, first?.numbers, first?.details], said).toEqual([undefined, undefined, { id: run.id }])
          count.nothing++
        }
        for (const conc of concs) {
          const d = poolDrawer(v, loaded, { drawer: run.id, b: conc })
          const where = `${said} b${conc}`
          covered.add(`${run.id} ${len} ${batch} ${conc}`)
          expect([d?.run.id, d?.batch, d?.note], where).toEqual([run.id, conc, undefined])
          expect(d?.details, where).toEqual({ id: run.id, scen: `${len}/0#${batch}`, b: `${conc}` })
          const c = cell(conc, 'tok')
          const fell = c.fellTo === undefined ? [] : [`The server answered ${written(c.fellTo)} of the ${c.sentAt} requests sent each second.`]
          const cut = c.cutTo === undefined ? [] : [`The server cut each text to ${c.cutTo} tokens.`]
          if (c.kind === 'failed') {
            expect(d?.numbers, where).toEqual({ conc, failed: { reason: c.reason }, rows: [], notes: [...fell, ...cut] })
            count.failed++
            if (fell.length + cut.length) count.failedMarked++
          } else {
            if (at.task === 'embedding' && batch === 1 && c.sentAt === undefined) count.notSaid++
            if (c.sentAt !== undefined && c.sentAt !== conc) count.otherRate++
            const want = metricsOf(at.task).map((y) => {
              const value = cell(conc, y).value
              const sent = y === 'reqps' && c.sentAt !== undefined && value !== null
              if (sent) count.sent++
              return { label: POOL_METRIC_FACTS[y]?.name, text: `${written(value)}${sent ? ` of ${c.sentAt} sent` : ''}` }
            })
            if (c.cutTo !== undefined) count.cut++
            expect(d?.numbers?.rows, where).toEqual([...want, ...(c.cutTo === undefined ? [] : [{ label: 'Texts cut to', text: `${c.cutTo} tokens` }])])
            count.figures += want.length
          }
          count.drawers++
        }
      }
    // Every point of every listed run of the served files, once each at least.
    const every = Object.entries(served).flatMap(([id, f]) => {
      const col = (k: string) => f.cols.indexOf(k)
      return f.rows.map((r) => `${id} ${r[col('Input Tokens')]} ${r[col('Inputs per Request')] ?? 1} ${r[col('Concurrent')]}`)
    })
    const listed = new Set(states.flatMap((at) => viewOf(at).pick.listed.map((r) => r.id)))
    expect(new Set(every.filter((k) => listed.has(k.split(' ')[0] as string)))).toEqual(covered)
    expect(Math.min(count.drawers, count.notSaid, count.cut, count.failed)).toBeGreaterThan(0)
    if (name === 'six') expect(Math.min(count.sent, count.otherRate, count.failedMarked, count.nothing)).toBeGreaterThan(0)
    // The main set: bge-m3's 84 points sent at a rate, in both of a run's tick sets, each at its concurrency.
    else expect([count.sent, count.otherRate]).toEqual([168, 0])
  }, 30_000)
})
