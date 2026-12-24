// Releases against its source data (source-data checks, 21 Dec; briefs/source-data-checks.md). On every reference
// address of both sets (tests/links, the main set's run files and the six set's), the grid, the arrows, the per-batch
// body and the words the domain gives the page are compared with what the index and the run files say, worked out again
// by source-oracle.testing.ts and the few rules below, each written once. Nothing here reads what the old page drew
// (the links' captured facts are never opened): only the addresses and the runs.
//
// What the domain gives is what the page draws: releases-checks' `table the drawn table equals the blob's grid …` and
// its arrows and per-batch verdicts hold the drawing to the same objects, so source → domain here and domain → drawing
// there make the chain.
//
// The rows listed and the line that counts them are worked out here too (layout plan, task 3). Not held here, and kept in
// the tests that compare with the old page: the order of the rows, and the empty line (grid.test.ts, batches.test.ts, state.test.ts). The shape and the picked tile are worked out here
// from the address (tooling 4; slice 6 review #14): the shape by the oracle, the pick by `pickOf` below, whose only
// input from the domain is the rows shown, in their order.
import { describe, expect, it } from 'vitest'
import type { Point, RunSummary } from '../../data/types'
import type { RawSettings } from '../../settings/types'
import { agree, bandOf, figure, GLYPH_OF, METRIC_WORDS, multipleWords, PER_BATCH_AXIS, POWER_METRICS, SAID_OF, shapeSaid, SLO_METRICS } from '../source-oracle.testing'
import { arrowRows } from './arrows'
import { releasePerBatch } from './batches'
import { releaseGrid, type ReleaseGrid } from './grid'
import { LINKS, loadedFor, SETS, type SetName } from './releases.testing'
import { sourceOf, type Expected, type Row } from './source.testing'
import { readReleases, resolveReleases, type ReleasesScenario } from './state'
import { releaseWords } from './words'

// ---- the page's rules, each written once ---------------------------------------------------------------------------

const TASK_NAME: Readonly<Record<string, string>> = { text: 'Text', 'image-text': 'Image + text' }
const BATCH_AXIS = 'Batch (concurrency)'
// The notes' fixed sentences (D144; Releases tasks 7-9).
const TABLE_HOW = (higher: boolean) =>
  ` In each cell, the figure with × is the change over the previous release with a result for the model (${higher ? 'higher' : 'lower'} is better), and the smaller one is the value on that release. ` +
  "A model's first release with a result has its value alone. Total = first result → latest. “Flags turned on” names the server flags a release turned on (e.g. overlap = --enable-overlap-scheduling)."
const TABLE_KEY =
  'A change is read as written, to two decimals: within ±2% of 1× (0.98× to 1.02×) it is muted; past that it is marked ▲ (better) or ▼ (worse) and coloured. ' +
  'The 2% is a convention, not a measured noise level. ' +
  'The first row counts the ▲ and ▼ of each release over the rows shown.'
const ARROWS_KEY =
  'Each arrow runs from a dot at 1×, the model\'s first release with a result, to its head at Total, its last over its first; ' +
  'a tick marks each release between that has a result, at its value over the first, and may sit off the arrow where a release dipped or rose and came back. ' +
  'The scale is logarithmic, so 0.8× is as far from 1× as 1.25×, and it is one scale for every row, those that Featured or a search leaves out too. ' +
  'The light strip is ±2% around 1×, a convention, not a measured noise level. ' +
  'A row is muted by its Total as written, to two decimals, from 0.98× to 1.02×, so a muted arrow may end just past the strip. ' +
  'Rows are ordered by Total, highest first.'
// A multiple above 1× is better, so for a metric where lower is better it is turned over.
const OVER = (higher: boolean) => (higher ? 'newest release over its oldest' : 'oldest release over its newest')
// Where a row has a layout other than the default, or a model has no row since its layout changed (the user, 24 Dec).
const LAYOUT_HOW = ' A row compares one layout with itself; one other than the default is named after the count.'
const PER_BATCH_HOW = " Pick a model to see every batch, one bar per release."
const PER_BATCH_ROWS = (higher: boolean, at: string) =>
  `The multiple in each batch's label is the model's ${OVER(higher)}. The figure on each row of the list is the same over all batches: the geometric mean of the per-batch multiples over the batches where both releases have a value above zero, or at ${at} where there is no such batch.`
// "at or above" (Releases task 11, code review #5): a users metric is a bound when its largest batch meets the SLO exactly
// (rack.ts usersAtSlo), where the old words said "still above".
const boundWords = (slo: number) => ` ≥: still at or above ${slo} tok/s per user at the largest batch measured. A figure between two ≥ values compares the two lower bounds.`
// A count's tooltip: over the rows listed, then over every row; the second alone where every row is listed (Table A).
const countWords = (c: Case, listed: { version: string; up: number; down: number; compared: number }, every: { up: number; down: number; compared: number }): [string, string] => {
  const { rows, versions, name, listed: keys } = c.x
  if (!every.compared) return ['', versions.indexOf(listed.version) === 0 ? '' : `${name(listed.version)}: nothing compared`]
  const line = (who: string, n: { up: number; down: number; compared: number }) => `${who}: ${n.compared ? `${n.up} better, ${n.down} worse` : 'none compared'}.`
  const all = line(rows.size === 1 ? 'The one row' : `All ${rows.size} rows`, every)
  const tip = keys.size === rows.size ? all : `${line(Object.hasOwn(c.settings, 'q') && c.settings.q ? 'Rows shown' : 'Featured', listed)} ${all}`
  return [tip, `${name(listed.version)}. ${tip}`]
}
// The arrows' axis: 1× and the largest round multiple within reach each way (1.1, 1.25, 1.5, 2, 3, 5, 10, 20, 50, 100…),
// written with two decimals above 1× and two figures below; the reach is at least 1/0.9.
const ROUND = [1.1, 1.25, 1.5, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000]
const axisLabel = (k: number) => `${Number(k >= 1 ? k.toFixed(2) : k.toPrecision(2))}×`


// ---- the addresses, and what the domain gives for each ---------------------------------------------------------------

interface Case {
  label: string
  set: SetName
  settings: RawSettings
  s: ReleasesScenario
  grid: ReleaseGrid
  x: Expected
}
function caseOf(label: string, set: SetName, settings: RawSettings): Case {
  const s = resolveReleases(SETS[set].index, SETS[set].featured, readReleases(settings), settings)
  const grid = releaseGrid(s, loadedFor(set, s.toLoad))
  return { label, set, settings, s, grid, x: sourceOf(set, settings) }
}
// Each address once (a {fallback} link repeats its asked address); a link's captured facts are never read.
const CASES: Case[] = []
{
  const seen = new Set<string>()
  for (const l of LINKS) {
    const key = `${l.set} ${l.new}`
    if (seen.has(key)) continue
    seen.add(key)
    CASES.push(caseOf(`${l.set}: ${l.new}`, l.set, l.settings))
  }
}
// The arrows view on every address with one value per run (the view the address names, or asked for here).
const ARROW_CASES = CASES.filter((c) => !c.x.m.perBatch && c.x.shape !== undefined).map((c) => (c.x.view === 'arrows' ? c : caseOf(`${c.label} (view=arrows)`, c.set, { ...c.settings, view: 'arrows' })))

/** Each family's differences over every case, one line each, and how many facts were compared. */
function family(check: (c: Case, same: (fact: string, got: unknown, want: unknown) => void, near: (fact: string, got: number | undefined, want: number) => void) => void, cases: readonly Case[] = CASES) {
  const found: string[] = []
  let compared = 0
  for (const c of cases) {
    const same = (fact: string, got: unknown, want: unknown) => {
      compared++
      if (JSON.stringify(got) !== JSON.stringify(want)) found.push(`${c.label}: ${fact}: got ${JSON.stringify(got)}, the source gives ${JSON.stringify(want)}`)
    }
    const near = (fact: string, got: number | undefined, want: number) => {
      compared++
      if (!agree(got, want)) found.push(`${c.label}: ${fact}: got ${got}, the source gives ${want}`)
    }
    check(c, same, near)
  }
  const name = (expect.getState().currentTestName ?? '').split(' > ').pop() ?? ''
  COMPARED[name.split(':')[0] as string] = compared
  return { found, compared }
}
// How many facts each family compared, for the coverage test at the end.
const COMPARED: Record<string, number> = {}
const rowOf = (c: Case, key: string) => c.grid.ranked.find((r) => r.key === key)
// The row a per-batch body charts (D142; releases-7-11 plan, task 9: "A `pick` not among the tiles shows the first"):
// the address's `pick` when it names a tile, else the first tile. The tiles are the rows shown, in their order (held to
// the old page by grid.test.ts and parity); the body's own pick is never read here.
const pickOf = (c: Case): string | undefined => {
  const asked = Object.hasOwn(c.settings, 'pick') ? c.settings.pick : undefined
  const tiles = c.grid.rows.map((r) => r.key)
  return asked !== undefined && tiles.includes(asked) ? asked : tiles[0]
}

describe('Releases against the source data: every reference address of both sets', () => {
  it('values: every run loaded gives its value at the shape, and each cell its run, value and bound (12 significant digits)', () => {
    const { found, compared } = family((c, same, near) => {
      same('the shape', c.s.shape, c.x.shape)
      same('the runs loaded', [...c.grid.values.keys()].sort(), [...c.x.values.keys()].sort())
      for (const [id, want] of c.x.values) {
        const got = c.grid.values.get(id)
        if (want === null || want.v === null) same(`${id}: no value`, got?.v ?? null, null)
        else {
          near(`${id}: value`, got?.v ?? undefined, want.v)
          same(`${id}: bound`, got?.ge, want.ge)
        }
      }
      same('the rows', c.grid.ranked.map((r) => r.key).sort(), [...c.x.rows.keys()].sort())
      same('the rows measured on one release only', [...c.grid.dropped].sort(), [...c.x.dropped].sort())
      same('the models with a result on two releases and no row', c.grid.leftOut.map((x) => `${x.model}|${x.n}`).sort(), [...c.x.leftOut].sort())
      for (const want of c.x.rows.values()) {
        const got = rowOf(c, want.key)
        same(`${want.key}: model, count, layout and the releases that measured it`, [got?.model, got?.n, got?.count, got?.measured], [want.model, want.n, want.count, want.measured])
        same(`${want.key}: every cell one setup`, new Set([...want.cells.values()].map((x) => x.run.layout ?? '')).size, 1)
        for (const [v, cell] of want.cells) {
          if (!want.measured.includes(v)) continue
          const g = got?.cells.get(v)
          same(`${want.key} ${v}: the run`, g?.run, cell.run.id)
          near(`${want.key} ${v}: value`, g?.v, cell.v)
          same(`${want.key} ${v}: bound`, g?.ge, cell.ge)
        }
      }
    })
    expect(found).toEqual([])
    expect(compared).toBeGreaterThan(0)
  })

  it('precision: each value written by the number rule with "≥" before a bound, and said with "at least"', () => {
    const { found } = family((c, same) => {
      for (const want of c.x.rows.values())
        for (const v of want.measured) {
          const cell = want.cells.get(v) as { v: number; ge: boolean }
          const g = rowOf(c, want.key)?.cells.get(v)
          same(`${want.key} ${v}: written`, g?.text, `${cell.ge ? '≥' : ''}${figure(cell.v)}`)
          same(`${want.key} ${v}: said`, g?.said, `${cell.ge ? 'at least ' : ''}${figure(cell.v)}`)
        }
    })
    expect(found).toEqual([])
  })

  it('steps: each release over the previous one that measured the row, and Total over the first (12 significant digits); each multiple written, classed by the ±2% band and marked', () => {
    const { found } = family((c, same, near) => {
      const higher = c.x.m.higher
      for (const want of c.x.rows.values()) {
        const got = rowOf(c, want.key)
        same(`${want.key}: the releases with a step`, [...(got?.cells.values() ?? [])].filter((x) => x.step).map((x) => x.version), [...want.steps.keys()])
        for (const [v, step] of want.steps) {
          const g = got?.cells.get(v)?.step
          near(`${want.key} ${v}: step`, g?.k, step.k)
          same(`${want.key} ${v}: taken against`, g?.previous, step.previous)
          const mark = bandOf(step.k, higher)
          same(`${want.key} ${v}: written, class and glyph`, [g?.text, g?.change, g?.glyph], [multipleWords(step.k, higher), mark, GLYPH_OF[mark]])
        }
        near(`${want.key}: Total`, got?.total.k, want.total.k)
        const mark = bandOf(want.total.k, higher)
        same(`${want.key}: Total's first and last release, written, class and glyph`, [got?.total.first, got?.total.last, got?.total.text, got?.total.change, got?.total.glyph], [
          want.total.first,
          want.total.last,
          multipleWords(want.total.k, higher),
          mark,
          GLYPH_OF[mark],
        ])
      }
    })
    expect(found).toEqual([])
  })

  it('spoken labels: each step said with its multiple, its class and the previous release that measured the row; the row with its count; Total\'s span; each count\'s line', () => {
    const { found } = family((c, same) => {
      const { name, m } = c.x
      for (const want of c.x.rows.values()) {
        const got = rowOf(c, want.key)
        same(`${want.key}: said`, got?.said, `${want.model}, RNGD ${want.count}`)
        for (const [v, step] of want.steps) same(`${want.key} ${v}: the step said`, got?.cells.get(v)?.step?.said, `${multipleWords(step.k, m.higher)}, ${SAID_OF[bandOf(step.k, m.higher)]} ${name(step.previous)}`)
        same(`${want.key}: Total said and its span`, [got?.total.said, got?.total.span], [
          `${multipleWords(want.total.k, m.higher)}, ${SAID_OF[bandOf(want.total.k, m.higher)]} ${name(want.total.first)}`,
          `${name(want.total.first)} to ${name(want.total.last)}`,
        ])
      }
      for (const want of c.x.counts) {
        const got = c.grid.counts.find((x) => x.version === want.version)
        const every = c.x.countsAll.find((x) => x.version === want.version) as typeof want
        same(`${want.version}: the count's tooltip, and it said with its release`, [got?.tip, got?.said], countWords(c, want, every))
      }
    })
    expect(found).toEqual([])
  })

  it('counts: the rows listed, the line that counts them and "more in All"; each release\'s ▲ and ▼ over them, and over every row, of the steps compared; with no search and with three', () => {
    const { found } = family((c, same) => {
      for (const q of ['', 's6-', 'QWEN', 'no such model']) {
        const { s, grid, x } = q === '' ? c : caseOf(c.label, c.set, { ...c.settings, q })
        same(`"${q}": the rows listed`, grid.rows.map((r) => r.key).sort(), [...x.listed].sort())
        same(`"${q}": the line under the search`, s.shape === undefined ? '' : grid.list.count, x.line)
        same(`"${q}": more in All`, grid.list.inAll?.count ?? null, x.more)
        same(`"${q}": the counts over them`, grid.counts.map(({ version, up, down, compared }) => ({ version, up, down, compared })), x.counts)
        same(`"${q}": the counts over every row`, grid.counts.map((n) => ({ version: n.version, ...n.all })), x.countsAll)
      }
    })
    expect(found).toEqual([])
  })

  it('flags: each head\'s release, short name, month of its earliest valued run, and the server flags it turned on against the column before', () => {
    const { found } = family((c, same) => {
      same('the heads', c.grid.heads.map((h) => ({ version: h.version, short: h.short, month: h.month, added: h.added })), c.x.heads)
    })
    expect(found).toEqual([])
  })

  it('device counts: the rows are those of the runs at the count the address asks (dev=04 is ×4), and line one names the count', () => {
    const { found } = family((c, same) => {
      same('the count applied', c.s.dev.applied, c.x.dev)
      same('the rows and the rows measured once', [...c.grid.ranked.map((r) => r.key), ...c.grid.dropped].sort(), [...c.x.rows.keys(), ...c.x.dropped].sort())
      if (c.x.shape === undefined) return
      const words = releaseWords(c.s, c.grid, undefined)
      same('line one names the count', /(Every RNGD device count\.|RNGD ×\d+\.)/.exec(words.caption[0] ?? '')?.[1], c.x.dev === 'all' ? 'Every RNGD device count.' : `RNGD ×${c.x.dev}.`)
    })
    expect(found).toEqual([])
  })

  it('titles: the metric\'s title, with its SLO and rack power, "by furiosa-llm release"', () => {
    const { found } = family((c, same) => {
      const words = releaseWords(c.s, c.grid, undefined)
      same('the title', words.title, `${(METRIC_WORDS[c.x.metric] as (typeof METRIC_WORDS)[string])(c.x.slo, c.x.rackKw).title} by furiosa-llm release`)
    })
    expect(found).toEqual([])
  })

  it('captions: line one the task, shape, count, server power and bound; line two the body\'s key and every release in full, or what each batch\'s multiple compares', () => {
    const { found } = family((c, same) => {
      const x = c.x
      if (x.shape === undefined || x.task === undefined) return
      const loaded = loadedFor(c.set, c.s.toLoad)
      const body = releasePerBatch(c.s, c.grid, loaded)
      const words = releaseWords(c.s, c.grid, body)
      const one =
        `${TASK_NAME[x.task]}, ${shapeSaid(x.shape, x.task)}. ${x.dev === 'all' ? 'Every RNGD device count.' : `RNGD ×${x.dev}.`}` +
        (POWER_METRICS.has(x.metric) ? ` 8-card server power: RNGD ${x.kw} kW.` : '') +
        (SLO_METRICS.has(x.metric) ? ' ≥ = lower bound.' : '')
      const shown = c.grid.rows.length > 0
      const releases = ` furiosa-llm releases ${x.versions.join(', ')}.`
      let two: string[] = []
      if (x.view === 'per-batch') {
        const pick = pickOf(c)
        const row = pick === undefined ? undefined : x.rows.get(pick)
        if (row) two = [`Each batch's multiple is the model's ${OVER(x.m.higher)}.${x.m.higher ? '' : ' Lower is better.'}`]
      } else if (shown) two = [x.view === 'arrows' ? `Each arrow runs from the model's first release with a result to its last.${releases}` : `▲ better, ▼ worse than the previous release with a result for the model.${releases}`]
      same('the caption', words.caption, [one, ...two])
    })
    expect(found).toEqual([])
  })

  it('notes: "How this is calculated", the metric\'s sentence, then each body\'s, with the SLO in the bound\'s sentence', () => {
    const { found } = family((c, same) => {
      const x = c.x
      if (x.shape === undefined) return
      const words = releaseWords(c.s, c.grid, releasePerBatch(c.s, c.grid, loadedFor(c.set, c.s.toLoad)))
      const { how } = (METRIC_WORDS[x.metric] as (typeof METRIC_WORDS)[string])(x.slo, x.rackKw)
      const bound = SLO_METRICS.has(x.metric) ? boundWords(x.slo) : ''
      const layout = x.leftOut.length || [...x.rows.values()].some((r) => r.count.includes(' ')) ? LAYOUT_HOW : ''
      const want =
        x.view === 'per-batch'
          ? [`${how}${PER_BATCH_HOW}${layout}${bound}`, PER_BATCH_ROWS(x.m.higher, x.m.readAt as string)]
          : x.view === 'arrows'
            ? [`${how} Total = first result → latest.${layout}${bound}`, ARROWS_KEY]
            : [`${how}${TABLE_HOW(x.m.higher)}${layout}${bound}`, TABLE_KEY]
      same('the method', words.method, want)
    })
    expect(found).toEqual([])
  })

  it('axis ticks: on the arrows, each release between the first and the newest as a tick at its value over the first, said in its row; the axis 1× and the largest round multiple within reach each way', () => {
    const { found } = family((c, same, near) => {
      const x = c.x
      const arrows = arrowRows(c.grid, x.m.higher)
      const overFirst = (row: Row) => {
        const base = (row.cells.get(row.total.first) as { v: number }).v
        return row.measured.map((v) => {
          const val = (row.cells.get(v) as { v: number }).v
          return { version: v, k: x.m.higher ? val / base : base / val }
        })
      }
      // Every row the source ranks sets the reach, listed or not.
      let reach = 1 / 0.9
      for (const row of x.rows.values()) for (const o of overFirst(row)) reach = Math.max(reach, o.k, 1 / o.k)
      for (const a of arrows.rows) {
        const row = x.rows.get(a.key)
        if (!row) {
          same(`${a.key}: a row the source has`, a.key, null)
          continue
        }
        const over = overFirst(row)
        const between = over.slice(1, -1)
        same(`${a.key}: the ticks, each release with its name and multiple written`, a.ticks.map((t) => [t.version, t.short, t.text]), between.map((b) => [b.version, x.name(b.version), multipleWords(b.k, x.m.higher)]))
        for (const [i, b] of between.entries()) near(`${a.key} ${b.version}: the tick's multiple`, a.ticks[i]?.k, b.k)
        same(`${a.key}: said`, a.said, `Each release over ${x.name(row.total.first)}: ${over.slice(1).map((o) => `${x.name(o.version)} is ${multipleWords(o.k, x.m.higher)}`).join(', ')}.`)
      }
      near('the reach', arrows.axis.reach, reach)
      const step = ROUND.filter((k) => k <= reach).pop() as number
      same('the axis ticks', arrows.axis.ticks.map((t) => t.label), [1 / step, 1, step].map(axisLabel))
    }, ARROW_CASES)
    expect(found).toEqual([])
  })

  it('per-batch: each row of the list with its count, figure and Total; the picked row\'s chart, one series per release newest first, each batch\'s reading at its first OK record, written, and the newest over the oldest', () => {
    const { found, compared } = family((c, same, near) => {
      const x = c.x
      if (x.view !== 'per-batch' || !x.shape) return
      const body = releasePerBatch(c.s, c.grid, loadedFor(c.set, c.s.toLoad))
      if (!c.grid.rows.length) return same('no body with no row shown', body, undefined)
      const each = x.m.perBatch as (p: Point, run: RunSummary) => number | null
      for (const t of body?.rows ?? []) {
        const row = x.rows.get(t.id) as Row
        const figure = multipleWords(row.total.k, x.m.higher)
        same(`${t.id}: model, count, figure and spoken name`, [t.model, t.count, t.figure.shown, t.figure.dimmed, t.said], [row.model, row.count, figure, bandOf(row.total.k, x.m.higher) === 'inside', `${row.model}, RNGD ${row.count}: ${figure}`])
        near(`${t.id}: Total`, t.total, row.total.k)
      }
      const pick = pickOf(c) as string
      same('the pick: the address\'s when it names a tile, else the first tile', body?.pick, pick)
      const row = x.rows.get(pick) as Row
      const b = body?.bars
      const versions = [...row.measured].reverse()
      const drawn = versions.map((v) => {
        const run = (row.cells.get(v) as { run: RunSummary }).run
        return { run, points: x.points(run) }
      })
      same(`${row.key}: the series and their runs`, [b?.versions, b?.runs, b?.series.map((s) => [s.id, s.name, s.shortName, s.brand === true])], [versions, drawn.map((d) => d.run.id), versions.map((v, i) => [v, i ? v : `RNGD ${row.count}, ${v}`, x.name(v), i === 0])])
      same(`${row.key}: the heading`, [b?.heading.model, b?.heading.comparison], [row.model, `RNGD ${row.count}, ${row.measured.length === 1 ? 'release' : 'releases'} ${row.measured.map(x.name).join(', ')}`])
      same(`${row.key}: the axis titles`, [b?.valueTitle, b?.categoryTitle], [PER_BATCH_AXIS[x.metric], BATCH_AXIS])
      const concs = [...new Set(drawn.flatMap((d) => d.points.map((p) => Number(p.conc))))].sort((p, q) => p - q)
      const groups = concs
        .map((conc) =>
          ({
            conc,
            values: drawn.map((d) => {
              const p = d.points.find((q) => q.ok && Number(q.conc) === conc)
              const v = p ? each(p, d.run) : null
              return v === null || !Number.isFinite(v) ? null : v
            }),
          }),
        )
        .filter((g) => g.values.some((v) => v !== null))
      same(`${row.key}: the batches`, b?.groups.map((g) => g.conc), groups.map((g) => g.conc))
      for (const [i, g] of groups.entries()) {
        const got = b?.groups[i]
        for (const [j, v] of g.values.entries()) {
          if (v === null) same(`${row.key} b${g.conc} ${versions[j]}: no reading`, got?.values[j], null)
          else near(`${row.key} b${g.conc} ${versions[j]}: reading`, got?.values[j] ?? undefined, v)
        }
        const newest = g.values[0] ?? null
        const oldest = g.values[g.values.length - 1] ?? null
        const ratio = newest !== null && oldest !== null && newest > 0 && oldest > 0 ? (x.m.higher ? newest / oldest : oldest / newest) : null
        if (ratio === null) same(`${row.key} b${g.conc}: no multiple`, [got?.ratio, got?.multiple], [null, undefined])
        else near(`${row.key} b${g.conc}: the newest over the oldest`, got?.ratio ?? undefined, ratio)
        const multiple = ratio === null ? undefined : multipleWords(ratio, x.m.higher)
        const texts = g.values.map((v) => (v === null ? null : figure(v)))
        same(`${row.key} b${g.conc}: written`, [got?.texts, got?.multiple, got?.label], [texts, multiple, `b${g.conc}${multiple ? ` (${multiple})` : ''}`])
        same(
          `${row.key} b${g.conc}: said`,
          got?.said,
          `b${g.conc}: ${texts.map((t, j) => `${x.name(versions[j] as string)}: ${t ?? 'no value'}`).join('; ')}.${multiple ? ` ${x.name(versions[0] as string)} over ${x.name(versions[versions.length - 1] as string)}: ${multiple}.` : ''}`,
        )
      }
      same(`${row.key}: the empty line`, b?.empty, groups.length ? undefined : 'No measured batches.')
    })
    expect(found).toEqual([])
    expect(compared).toBeGreaterThan(0)
  })
})

describe('the source-data checks cover the cases', () => {
  it('each family compares a fixed number of facts (a skipped address or fact changes it)', () => {
    expect(COMPARED).toEqual(FACTS)
  })
  const steps = CASES.flatMap((c) => [...c.x.rows.values()].flatMap((r) => [...r.steps.entries()].map(([v, s]) => ({ c, r, v, s }))))
  it('both sets, every address once, every metric and the three bodies', () => {
    expect([CASES.filter((c) => c.set === 'main').length, CASES.filter((c) => c.set === 'six').length]).toEqual([MAIN_ADDRESSES, SIX_ADDRESSES])
    expect(new Set(CASES.map((c) => c.x.metric)).size).toBe(10)
    expect(new Set(CASES.map((c) => c.x.view))).toEqual(new Set(['table', 'arrows', 'per-batch']))
    expect(ARROW_CASES.length).toBeGreaterThan(40)
  })
  it('steps of all three classes; a step against a release that is not the column before; a Total whose first release is not the oldest column', () => {
    for (const mark of ['up', 'down', 'inside']) expect(steps.some((x) => bandOf(x.s.k, x.c.x.m.higher) === mark), mark).toBe(true)
    expect(steps.some(({ c, v, s }) => c.x.versions[c.x.versions.indexOf(v) - 1] !== s.previous)).toBe(true)
    expect(CASES.some((c) => [...c.x.rows.values()].some((r) => r.total.first !== c.x.versions[0]))).toBe(true)
  })
  it('"≥" cells; a flag turned on; per-batch steps read per batch (no reference set spans two calendar years: grid.test.ts holds D138 on a made-up index)', () => {
    expect(CASES.some((c) => [...c.x.rows.values()].some((r) => [...r.cells.values()].some((x) => x.ge)))).toBe(true)
    expect(CASES.some((c) => c.x.heads.some((h) => h.added.length > 0))).toBe(true)
    expect(CASES.some((c) => c.x.m.perBatch && c.x.rows.size > 0)).toBe(true)
  })
  it('the shape and the pick worked out here reach each branch: a shape as asked, 1024/1024, the first offered; a pick naming a tile past the first, and the first tile for none or one not shown (tooling 4)', () => {
    const asked = (c: Case, key: string) => (Object.hasOwn(c.settings, key) ? c.settings[key] : undefined)
    expect(CASES.some((c) => c.x.shape !== undefined && c.x.shape === asked(c, 'scen') && c.x.shape !== '1024/1024')).toBe(true)
    expect(CASES.some((c) => c.x.shape === '1024/1024' && asked(c, 'scen') !== '1024/1024')).toBe(true)
    expect(CASES.some((c) => c.x.shape !== undefined && c.x.shape !== asked(c, 'scen') && c.x.shape !== '1024/1024')).toBe(true)
    const tiles = CASES.filter((c) => c.x.view === 'per-batch' && c.grid.rows.length > 1)
    expect(tiles.some((c) => pickOf(c) === asked(c, 'pick') && pickOf(c) !== c.grid.rows[0]?.key)).toBe(true)
    expect(tiles.some((c) => asked(c, 'pick') === undefined)).toBe(true)
    expect(tiles.some((c) => asked(c, 'pick') !== undefined && pickOf(c) !== asked(c, 'pick'))).toBe(true)
  })
  it('a row of another layout, beside the default row of its model and without one', () => {
    const keys = (c: Case) => [...c.x.rows.keys()].filter((k) => k.startsWith('s3-releases-layout|4'))
    expect(new Set(CASES.map((c) => keys(c).sort().join(' ')))).toEqual(new Set(['', 's3-releases-layout|4|tp2-dp2', 's3-releases-layout|4 s3-releases-layout|4|tp2-dp2']))
  })
  it('device counts: every count of the main set, all, one not measured, and dev=04', () => {
    const asked = new Set(CASES.map((c) => c.settings.dev))
    for (const d of ['2', '4', '8', 'all', '16', '04']) expect(asked.has(d), d).toBe(true)
    expect(CASES.find((c) => c.settings.dev === '04')?.x.dev).toBe(4)
  })
})
// The number of addresses of each set (tests/links/releases*.txt, each once); changed only with the link lists.
// The facts each family compared over every address; set from a run, changed only with a reason.
// Tooling 4 added two: 'values' one per address for the shape (113), 'per-batch' one per per-batch address with a row
// shown for the pick (33).
// Layout plan, task 3: 'counts' 113 before the rows listed and their line (five facts for each of four searches on each
// address), 'axis ticks' 2500 before the Top N addresses listed Featured's rows alone.
// One row per layout (the user, 24 Dec): 'values' 33415 before the setup of every row's cells and the models left out; the
// others follow s3-releases-layout, whose one row of three releases is now two rows of two, or one at an SLO of 20.
const FACTS: Record<string, number> = {
  values: 35478,
  precision: 9934,
  steps: 14901,
  'spoken labels': 7454,
  counts: 2260,
  flags: 113,
  'device counts': 339,
  titles: 113,
  captions: 113,
  notes: 113,
  'axis ticks': 2310,
  'per-batch': 2677,
}
const MAIN_ADDRESSES = 82
const SIX_ADDRESSES = 31
