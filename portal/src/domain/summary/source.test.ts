// RNGD vs GPU against its source data (source-data checks, 21 Dec; briefs/source-data-checks.md). On every reference
// address (tests/links/summary.txt), what the domain gives the page (the ranking, the ranked bars' rows, the per-batch
// body and the panel's words) is compared with what the index and the run files say, worked out again by
// source-oracle.testing.ts and the rules below. Nothing here reads what the old page drew (the links' captured facts are
// never opened): only the addresses, the featured files and the runs.
//
// Taken from the page, as control and selection facts held elsewhere (pick.test.ts, state.test.ts, links.test.ts): the
// scenario (task, shape, metric, the platforms compared, the Devices rule applied, the pool of runs) and the order of
// the rows. The count each side is read at is worked out here from the pool (tooling 4; slice 6 review #14: `sideCounts`,
// not pick.ts), and so is everything drawn from those runs. So are the models listed and the line that counts them: from
// the address's `show`, the featured file and each model's name (layout plan, task 3), not from show.ts or model-list.ts.
import { describe, expect, it } from 'vitest'
import type { LoadedRun, Point, RunSummary } from '../../data/types'
import {
  aboveZeroOr,
  agree,
  backendName,
  familyOf,
  figure,
  geometricMean,
  hardwareName,
  METRIC_WORDS,
  multipleWords,
  PER_BATCH_AXIS,
  POOLING_METRICS,
  pointsOfShape,
  POWER_METRICS,
  serverKwOf,
  SLO_METRICS,
  SOURCE_METRICS,
  type SourceMetric,
  type Valued,
} from '../source-oracle.testing'
import { perBatchBody, rankedBarRows } from './page'
import { rank, type Ranking } from './rank'
import { LINKS, INDEX, sampleFile } from './summary.testing'
import { readSummary, resolveSummary, type SummaryScenario } from './state'
import { panelWords } from './words'

// ---- the page's rules, each written once ---------------------------------------------------------------------------

const TASK_NAME: Readonly<Record<string, string>> = { text: 'Text', 'image-text': 'Image + text', embedding: 'Embedding', rerank: 'Rerank' }
// Each family's 8-card server, its address key and default in kW (common.js:122-128, 148); no default for others.
const FAMILY = familyOf
const DEVICES: Readonly<Record<string, string>> = {
  match: " Both sides at RNGD's device count (the GPU at its nearest measured count where it lacks it, marked).",
  best: ' Each side at its best device count by TPS per kW at SLO tok/s per user, the same for every metric.',
}
const devicesSaid = (dev: string | number, slo: number) => (typeof dev === 'number' ? ` ×${dev} on both sides.` : (DEVICES[dev] as string).replace('SLO', String(slo)))
// The scenario in a sentence (layout plan, task 4), from the shape's own text.
function scenarioSaid(shape: string, task: string): string {
  const [, isl, osl, img, batch] = /^(\d+)\/(\d+)(?:@(\w+))?(?:#(\d+))?$/.exec(shape) as RegExpExecArray
  if (task === 'rerank') return `${isl} input tokens, ${batch} documents per query.`
  if (task === 'embedding') return `${isl} input tokens, ${batch === '1' ? '1 text' : `${batch} texts`} per request.`
  return `${isl} input and ${osl} output tokens${img ? `, with a ${img.replace('x', '×')} image` : ''}.`
}
const HINT_NEAREST = "the GPU was not measured at RNGD's device count"
const HINT_OLDER = 'not measured on the newest version'

// ---- the addresses, and what the domain gives for each ---------------------------------------------------------------

interface Case {
  label: string
  settings: Readonly<Record<string, string>>
  featured: Readonly<Record<string, readonly string[]>>
  s: SummaryScenario
  loaded: ReadonlyMap<string, LoadedRun>
  ranking: Ranking
  m: SourceMetric
  slo: number
  rackKw: number
  serverKw(hw: string): number | undefined
  points(run: RunSummary): Point[]
  value(run: RunSummary): Valued | null
}
const CASES: Case[] = []
{
  const seen = new Set<string>()
  for (const l of LINKS) {
    const key = `${l.address} ${JSON.stringify(l.featured)}`
    if (seen.has(key)) continue
    seen.add(key)
    const s = resolveSummary(INDEX, l.featured, readSummary(l.settings), l.settings)
    const loaded = new Map(s.toLoad.map((id) => [id, sampleFile(id)]))
    const ranking = rank(s, loaded)
    if (!ranking) throw new Error(`${l.name}: no ranking with every run loaded`)
    const m = (SOURCE_METRICS[s.metric.id] ?? POOLING_METRICS[s.metric.id]) as SourceMetric
    const slo = aboveZeroOr(l.settings.slo, 20)
    const rackKw = aboveZeroOr(l.settings.rack, 15)
    const serverKw = serverKwOf(l.settings)
    const points = (run: RunSummary) => (s.shape === undefined ? [] : pointsOfShape(sampleFile(run.id).points, s.shape))
    const value = (run: RunSummary) => {
      const pts = points(run)
      return m.value(pts, run, { slo, rackKw, serverKw })
    }
    CASES.push({ label: l.name, settings: l.settings, featured: l.featured as Case['featured'], s, loaded, ranking, m, slo, rackKw, serverKw, points, value })
  }
}
const ratioOf = (c: Case, rngd: RunSummary, gpu: RunSummary): number | null => {
  const r = c.value(rngd)?.v ?? null
  const g = c.value(gpu)?.v ?? null
  const perBatch = c.m.perBatch ? geometricMean(c.m, c.points(gpu), gpu, c.points(rngd), rngd) : null
  const single = r !== null && g !== null && r > 0 && g > 0 ? (c.m.higher ? r / g : g / r) : null
  return perBatch ?? single
}
// Each model's device count per side, by the Devices rule applied, from the pool alone (the runs of every shape: D91).
// - A count: that count on both sides.
// - Same as RNGD (D90; summary.js:68-72): RNGD's largest count the GPU also measured, else RNGD's largest; the GPU's
//   count nearest it by ratio, ties to the larger. A model RNGD did not measure has no RNGD count and is never ranked,
//   so its GPU count is left out.
// - Best per side (D90, D21; summary.js:73-77; the user, 24 Dec): each side's count whose run scores highest by TPS per kW
//   at the SLO, the run being the one `stands` gives at that count; a run with no value last, ties to the smaller count.
// The run that stands for a side at a count: the default layout if any of its runs has a value, else the first other layout
// by name with one, else the same over the runs with a result that holds none. The last in pool order of one layout.
function stands(runs: readonly RunSummary[], value: (r: RunSummary) => { v: number | null } | null): RunSummary | undefined {
  const results = runs.filter((r) => value(r) !== null)
  const some = results.filter((r) => value(r)?.v !== null)
  const among = some.length ? some : results
  const first = [...new Set(among.map((r) => r.layout || ''))].sort()[0] // '' sorts before every name
  return among.filter((r) => (r.layout || '') === first).at(-1)
}
// A run's count as the page writes it: "×4", or "×4 tp2-dp2" where its layout isn't the default (the user, 24 Dec).
const counted = (r: RunSummary) => `×${r.n}${r.layout ? ` ${r.layout}` : ''}`
function sideCounts(c: Case): Map<string, { rngd?: number; gpu?: number }> {
  const met = new Map<string, { rngd: number[]; gpu: number[] }>()
  for (const { run, side } of c.s.pool) {
    const m = met.get(run.model) ?? { rngd: [], gpu: [] }
    if (!m[side].includes(run.n)) m[side].push(run.n)
    met.set(run.model, m)
  }
  const dev = c.s.dev.applied
  const tpkw = SOURCE_METRICS.tpkw as SourceMetric
  const score = (run: RunSummary) => tpkw.value(c.points(run), run, { slo: c.slo, rackKw: c.rackKw, serverKw: c.serverKw })
  const best = (model: string, side: 'rngd' | 'gpu') =>
    (met.get(model)?.[side] ?? [])
      .map((n) => {
        const run = stands(c.s.pool.filter((p) => p.run.model === model && p.side === side && p.run.n === n).map((p) => p.run), score)
        return { n, v: run ? (score(run)?.v ?? null) : null }
      })
      .sort((a, b) => Number(a.v === null) - Number(b.v === null) || (b.v ?? 0) - (a.v ?? 0) || a.n - b.n)[0]?.n
  // How far apart two counts are by ratio: the larger over the smaller.
  const apart = (a: number, b: number) => Math.max(a, b) / Math.min(a, b)
  const out = new Map<string, { rngd?: number; gpu?: number }>()
  for (const [model, m] of met) {
    if (typeof dev === 'number') out.set(model, { rngd: dev, gpu: dev })
    else if (dev === 'best') out.set(model, { rngd: best(model, 'rngd'), gpu: best(model, 'gpu') })
    else {
      const largest = [...m.rngd].sort((a, b) => b - a)
      const rn = largest.find((n) => m.gpu.includes(n)) ?? largest[0]
      out.set(model, { rngd: rn, gpu: rn === undefined ? undefined : [...m.gpu].sort((a, b) => apart(a, rn) - apart(b, rn) || b - a)[0] })
    }
  }
  return out
}
// The models the page should list for a search, and the line under it. A list applies to a generation task alone: the RNGD
// version's own, else the default. Only `all` lists every model; every other `show`, an old Top N included, the featured
// ones, or every one with no list. The line counts the rows shown, of every row All shows, then those of them with no multiple.
const SEARCHES = ['', 's5-', 'QWEN', 'no such model'] as const
function listedFor(c: Case, ranked: readonly { model: string; ranks: boolean }[], q: string): { models: string[]; line: string; more: number | null } {
  const pooling = c.s.task === 'embedding' || c.s.task === 'rerank'
  const version = c.s.rngd?.split('|')[2] ?? ''
  const file = pooling ? [] : ((Object.hasOwn(c.featured, version) ? c.featured[version] : c.featured.default) ?? [])
  const watched = file.length > 0 && c.settings.show !== 'all'
  const hit = ranked.filter((x) => x.model.toLowerCase().indexOf(q.toLowerCase()) >= 0)
  const shown = watched ? hit.filter((x) => file.includes(x.model)) : hit
  const plural = (n: number, one: string) => (n === 1 ? one : `${one}s`)
  const n = shown.length
  const without = shown.filter((x) => !x.ranks).length
  const all = ranked.length
  const pool = watched ? ranked.filter((x) => file.includes(x.model)).length : all
  const beyond = hit.length - shown.length
  const more = watched && beyond > 0 && (q !== '' || shown.length === 0) ? beyond : null
  let line: string
  if (ranked.length === 0) return { models: [], line: '', more: null }
  if (shown.length === 0) line = q === '' ? `0 of ${all} ${plural(all, 'model')}${ranked.some((x) => x.ranks) ? '' : ', none ranked'}` : more ? 'No featured model matches' : 'No model matches'
  else {
    const verb = (k: number) => (q === '' ? '' : k === 1 ? ' matches' : ' match')
    if (without === n && q !== '') line = `${without} ${watched ? 'featured' : plural(without, 'model')}${verb(without)}, ${without === 1 ? 'unranked' : 'none ranked'}`
    else {
      if (q === '') line = watched ? `${n} of ${all} ${plural(all, 'model')}` : `${all} ${plural(all, 'model')}`
      else line = watched ? `${n} of ${pool} featured` : `${n} of ${all} ${plural(all, 'model')}`
      line += without === n ? `, ${n === 1 ? 'unranked' : 'none ranked'}` : without ? `, ${without} unranked` : verb(n)
    }
  }
  return { models: shown.map((x) => x.model), line, more }
}
const markOf = (rngd: Valued, gpu: Valued) => (rngd.ge && !gpu.ge ? '≥' : gpu.ge && !rngd.ge ? '≤' : '')

const COMPARED: Record<string, number> = {}
function family(check: (c: Case, same: (fact: string, got: unknown, want: unknown) => void, near: (fact: string, got: number | null | undefined, want: number | null) => void) => void) {
  const found: string[] = []
  let compared = 0
  for (const c of CASES) {
    const same = (fact: string, got: unknown, want: unknown) => {
      compared++
      if (JSON.stringify(got) !== JSON.stringify(want)) found.push(`${c.label}: ${fact}: got ${JSON.stringify(got)}, the source gives ${JSON.stringify(want)}`)
    }
    const near = (fact: string, got: number | null | undefined, want: number | null) => {
      compared++
      if (!agree(got, want)) found.push(`${c.label}: ${fact}: got ${got}, the source gives ${want}`)
    }
    check(c, same, near)
  }
  const name = (expect.getState().currentTestName ?? '').split(' > ').pop() ?? ''
  COMPARED[name.split(':')[0] as string] = compared
  return found
}

describe('RNGD vs GPU against the source data: every reference address', () => {
  it('values: each model\'s two values at the shape with their bounds, and the multiple it is ranked by (12 significant digits)', () => {
    const found = family((c, same, near) => {
      for (const x of c.ranking.ranked) {
        const r = c.value(x.rngd.run)
        const g = c.value(x.gpu.run)
        near(`${x.model}: RNGD's value`, x.rngd.v, r?.v ?? null)
        near(`${x.model}: the GPU's value`, x.gpu.v, g?.v ?? null)
        same(`${x.model}: the bounds and counts`, [x.rngd.ge, x.gpu.ge, x.rngd.n, x.gpu.n], [r?.ge, g?.ge, x.rngd.run.n, x.gpu.run.n])
        near(`${x.model}: the multiple`, x.ratio, ratioOf(c, x.rngd.run, x.gpu.run))
      }
    })
    expect(found).toEqual([])
  })

  it('precision: each value written by the number rule with "≥" before a bound and its count; the multiple with two decimals and its bound\'s mark', () => {
    const found = family((c, same) => {
      for (const r of c.ranking.rows) {
        const rv = c.value(r.rngd.run) as Valued
        const gv = c.value(r.gpu.run) as Valued
        same(`${r.model}: the values written`, [r.values.rngd, r.values.gpu], [`${rv.ge ? '≥' : ''}${figure(rv.v)} ${counted(r.rngd.run)}`, `${gv.ge ? '≥' : ''}${figure(gv.v)} ${counted(r.gpu.run)}`])
        const k = ratioOf(c, r.rngd.run, r.gpu.run)
        same(`${r.model}: the multiple written, and dimmed below 1×`, [r.multiple, r.figure, r.dimmed], [k === null ? '—' : multipleWords(k, c.m.higher, markOf(rv, gv)), k === null ? undefined : multipleWords(k, c.m.higher), k !== null && k < 1])
      }
    })
    expect(found).toEqual([])
  })

  it('spoken labels: the multiple said with "at least" or "at most" for its mark; each value said with its side, count and "at least"', () => {
    const found = family((c, same) => {
      const gpuName = c.s.gpuHardware === undefined ? 'GPU' : hardwareName(c.s.gpuHardware)
      const said = (name: string, run: RunSummary) => {
        const v = c.value(run) as Valued
        return `${name} ${counted(run)}: ${v.v === null ? 'no value' : `${v.ge ? 'at least ' : ''}${figure(v.v)}`}`
      }
      for (const [i, b] of rankedBarRows(c.ranking.rows, gpuName).entries()) {
        const r = c.ranking.rows[i] as Ranking['rows'][number]
        const k = ratioOf(c, r.rngd.run, r.gpu.run)
        const mark = markOf(c.value(r.rngd.run) as Valued, c.value(r.gpu.run) as Valued)
        same(`${r.model}: the multiple said`, b.multiple.said, k === null ? 'no multiple' : `${mark === '≥' ? 'at least ' : mark === '≤' ? 'at most ' : ''}${multipleWords(k, c.m.higher)}`)
        same(`${r.model}: the values said`, b.values.map((v) => v.said), [said('RNGD', r.rngd.run), said(gpuName, r.gpu.run)])
      }
    })
    expect(found).toEqual([])
  })

  it('counts: every model with a value on both sides is ranked; the models listed, the line that counts them and "more in All", with no search and with three', () => {
    const found = family((c, same) => {
      // Each side's run: the one that stands at the side's count for the metric shown.
      const counts = sideCounts(c)
      const run = (model: string, side: 'rngd' | 'gpu') => stands(c.s.pool.filter((p) => p.run.model === model && p.side === side && p.run.n === counts.get(model)?.[side]).map((p) => p.run), c.value)?.id
      const sides = new Map([...counts.keys()].map((m) => [m, { rngd: run(m, 'rngd'), gpu: run(m, 'gpu') }]))
      const both = [...sides].filter(([, x]) => x.rngd && x.gpu).map(([model]) => model)
      same('the models ranked', c.ranking.ranked.map((x) => x.model).sort(), [...both].sort())
      same('the ranked total', c.ranking.total, both.length)
      for (const x of c.ranking.ranked) same(`${x.model}: the run compared on each side, at its count`, [x.rngd.run.id, x.gpu.run.id], [sides.get(x.model)?.rngd, sides.get(x.model)?.gpu])
      const ranked = c.ranking.ranked.map((x) => ({ model: x.model, ranks: ratioOf(c, x.rngd.run, x.gpu.run) !== null }))
      for (const q of SEARCHES) {
        const want = listedFor(c, ranked, q)
        const got = q === '' ? c.ranking : (rank({ ...c.s, q }, c.loaded) as Ranking)
        same(`"${q}": the models listed`, got.rows.map((r) => r.model), want.models)
        same(`"${q}": the line under the search`, got.list.count, want.line)
        same(`"${q}": more in All`, got.list.inAll?.count ?? null, want.more)
      }
    })
    expect(found).toEqual([])
  })

  it('the empty line: only where nothing is listed for a reason other than the search, and true of the selection', () => {
    const found = family((c, same) => {
      const { ranked, list } = c.ranking
      const gpu = c.s.gpuHardware
      const at = [...(typeof c.s.dev.applied === 'number' ? [`×${c.s.dev.applied}`] : []), ...(SLO_METRICS.has(c.s.metric.id) ? [`${c.slo} tok/s per user`] : [])].join(' and ')
      const lacks = (who: string) => (gpu === undefined ? 'No GPU has results for this task and shape.' : `With these settings, no ${who} has a result for both RNGD and ${hardwareName(gpu)}${at ? ` at ${at}` : ''}.`)
      const noFeatured = ranked.length > 0 && list.empty === 'no-featured'
      const want = c.s.noResults ? 'No RNGD results for this task and shape.' : ranked.length === 0 ? lacks('model') : noFeatured ? lacks('featured model') : undefined
      same('the empty line', panelWords(c.s, c.ranking).empty, want)
    })
    expect(found).toEqual([])
  })

  it('device counts: a row\'s note and comparison line name the RNGD count the GPU lacks under "Same as RNGD", and the caption the rule applied', () => {
    const found = family((c, same) => {
      const dev = c.s.dev.applied
      for (const r of c.ranking.rows) {
        const rn = r.rngd.run.n
        const gn = r.gpu.run.n
        const lacks = dev === 'match' && gn !== rn
        same(`${r.model}: the count note`, r.notes.filter((x) => x.kind === 'nearest').map((x) => x.text), lacks ? [`GPU ×${rn} not measured`] : [])
        same(`${r.model}: the counts in the comparison line`, r.comparison.split(', ')[0], `RNGD ${counted(r.rngd.run)} vs ${hardwareName(r.gpu.run.hw)} ${counted(r.gpu.run)}${lacks ? ` (×${rn} not measured)` : ''}`)
      }
      if (c.s.shape === undefined) return
      const caption = panelWords(c.s, c.ranking).caption
      const want = devicesSaid(dev, c.slo)
      same('the caption names the counts', caption.includes(want), true)
    })
    expect(found).toEqual([])
  })

  it('titles: the metric\'s title, with its SLO and rack power', () => {
    const found = family((c, same) => {
      same('the title', panelWords(c.s, c.ranking).title, (METRIC_WORDS[c.s.metric.id] as (typeof METRIC_WORDS)[string])(c.slo, c.rackKw).title)
    })
    expect(found).toEqual([])
  })

  it('captions: the task, the shape, each side\'s 8-card server power for a metric that divides by it, the counts, the bound and "Lower is better."', () => {
    const found = family((c, same) => {
      const s = c.s
      if (s.shape === undefined || s.task === undefined) return same('no caption with no shape', panelWords(s, c.ranking).caption, '')
      const id = s.metric.id
      const gpu = s.gpuHardware
      const gpuKw = gpu === undefined ? undefined : c.serverKw(gpu)
      const servers = POWER_METRICS.has(id) ? ` 8-card server power, RNGD: ${c.serverKw('RNGD')} kW${gpuKw === undefined ? '' : `, ${hardwareName(gpu as string)}: ${gpuKw} kW`}.` : ''
      const dev = s.dev.applied
      const want =
        `${TASK_NAME[s.task]}, ${scenarioSaid(s.shape, s.task)}${servers}${devicesSaid(dev, c.slo)}` +
        (SLO_METRICS.has(id) ? ' ≥ = lower bound.' : '') +
        (c.m.higher ? '' : ' Lower is better.')
      same('the caption', panelWords(s, c.ranking).caption, want)
    })
    expect(found).toEqual([])
  })

  it('notes: "How this is calculated", the metric\'s sentence, how a per-batch metric is ranked, the bound\'s, then one sentence per kind of note the rows carry', () => {
    const found = family((c, same) => {
      const s = c.s
      const id = s.metric.id
      const { how } = (METRIC_WORDS[id] as (typeof METRIC_WORDS)[string])(c.slo, c.rackKw)
      const rankedAt = c.m.perBatch
        ? ` Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at ${c.m.readAt} where there is no such batch; pick a model to see every batch.`
        : ''
      const bound = SLO_METRICS.has(id) ? ` ≥: still at or above ${c.slo} tok/s per user at the largest batch measured.` : ''
      const hints: string[] = []
      // An RTX card other than the RTX PRO 6000 takes that card's default figure.
      const gpu = s.gpuHardware
      const borrowed = POWER_METRICS.has(id) && gpu !== undefined && FAMILY(gpu) === 'rtx' && !/PRO-6000/.test(gpu) && !c.settings.kw_rtx ? [`${hardwareName(gpu)} has no server power figure of its own, so it takes the one of RTX PRO 6000.`] : []
      if (!c.m.perBatch) {
        const nearest = [...new Set(c.ranking.rows.filter((r) => s.dev.applied === 'match' && r.gpu.run.n !== r.rngd.run.n).map((r) => `GPU ×${r.rngd.run.n} not measured`))]
        const older = [...new Set(c.ranking.rows.filter((r) => s.gpuHw !== undefined && r.gpu.run.ver !== s.gpuNewestOverall).map((r) => `${backendName(r.gpu.run.backend)} ${r.gpu.run.ver}`))]
        if (nearest.length) hints.push(`${nearest.map((t) => `“${t}”`).join(', ')} after a name: ${HINT_NEAREST}.`)
        if (older.length) hints.push(`${older.map((t) => `“${t}”`).join(', ')} after a name: ${HINT_OLDER}.`)
      }
      same('the method', panelWords(s, c.ranking).method, [how + rankedAt + bound, ...borrowed, ...hints])
    })
    expect(found).toEqual([])
  })

  it('axis ticks: the per-batch chart\'s batches, every concurrency either run recorded with a reading, each side\'s reading at its first OK record and the multiple in the batch\'s label; the axis titles', () => {
    const found = family((c, same, near) => {
      const body = perBatchBody(c.s, c.ranking, c.loaded)
      if (!c.m.perBatch || !body) return
      const row = c.ranking.rows.find((r) => r.model === body.pick) as Ranking['rows'][number]
      const each = c.m.perBatch
      const at = (pts: readonly Point[], run: RunSummary, conc: number) => {
        const p = pts.find((q) => q.ok && Number(q.conc) === conc)
        const v = p ? each(p, run) : null
        return v === null || !Number.isFinite(v) ? null : v
      }
      const rp = c.points(row.rngd.run)
      const gp = c.points(row.gpu.run)
      const groups = [...new Set([...rp, ...gp].map((p) => Number(p.conc)))]
        .sort((a, b) => a - b)
        .map((conc) => ({ conc, rngd: at(rp, row.rngd.run, conc), gpu: at(gp, row.gpu.run, conc) }))
        .filter((g) => g.rngd !== null || g.gpu !== null)
      const b = body.bars
      same(`${row.model}: the batches`, b.groups.map((g) => g.conc), groups.map((g) => g.conc))
      for (const [i, g] of groups.entries()) {
        const got = b.groups[i]
        near(`${row.model} b${g.conc}: RNGD`, got?.rngd, g.rngd)
        near(`${row.model} b${g.conc}: the GPU`, got?.gpu, g.gpu)
        const ratio = g.rngd !== null && g.gpu !== null && g.rngd > 0 && g.gpu > 0 ? (c.m.higher ? g.rngd / g.gpu : g.gpu / g.rngd) : null
        near(`${row.model} b${g.conc}: the multiple`, got?.ratio, ratio)
        same(`${row.model} b${g.conc}: the label`, got?.label, `b${g.conc}${ratio === null ? '' : ` (${multipleWords(ratio, c.m.higher)})`}`)
      }
      const name = (run: RunSummary) => `${hardwareName(run.hw)} ${counted(run)}, ${backendName(run.backend)} ${run.ver}`
      same(`${row.model}: the series`, b.series.map((x) => x.name), [name(row.rngd.run), name(row.gpu.run)])
      same(`${row.model}: the axis titles and the empty line`, [b.valueTitle, b.categoryTitle, b.empty], [PER_BATCH_AXIS[c.s.metric.id], 'Batch (concurrency)', groups.length ? undefined : 'No measured batches.'])
    })
    expect(found).toEqual([])
  })
})

describe('the source-data checks cover the cases', () => {
  it('each family compares a fixed number of facts (a skipped address or fact changes it)', () => {
    expect(COMPARED).toEqual(FACTS)
  })
  it('every task, generation and pooling metrics, bounds both ways, no multiple, both device rules and a fixed count', () => {
    expect(new Set(CASES.map((c) => c.s.task))).toEqual(new Set(['text', 'image-text', 'embedding', 'rerank']))
    expect(new Set(CASES.map((c) => c.s.metric.id)).size).toBeGreaterThan(12)
    const rows = CASES.flatMap((c) => c.ranking.rows)
    for (const mark of ['≥', '≤']) expect(rows.some((r) => r.multiple.startsWith(mark)), mark).toBe(true)
    expect(rows.some((r) => r.multiple === '—')).toBe(true)
    expect(new Set(CASES.map((c) => typeof c.s.dev.applied))).toEqual(new Set(['string', 'number']))
    expect(CASES.some((c) => c.ranking.rows.some((r) => r.notes.some((n) => n.kind === 'nearest')))).toBe(true)
  })
  it('a layout that isn\'t the default is drawn somewhere, and beside a default run that has a value nowhere (the user, 24 Dec)', () => {
    const drawn = CASES.flatMap((c) => c.ranking.ranked.flatMap((x) => [x.rngd.run, x.gpu.run].filter((r) => r.layout).map((r) => ({ c, r }))))
    expect(new Set(drawn.map((x) => `${x.r.model} ${counted(x.r)}`))).toEqual(new Set(['s5-null-last ×4 tp2-dp2', 's3-releases-layout ×4 tp2-dp2']))
    for (const { c, r } of drawn) expect(c.s.pool.some((p) => p.run.model === r.model && p.run.hw === r.hw && p.run.n === r.n && !p.run.layout && (c.value(p.run)?.v ?? null) !== null)).toBe(false)
  })
  it('the counts worked out here reach each rule: a count, Same as RNGD with the GPU at RNGD\'s count and at its nearest, Best per side with the two sides at different counts (tooling 4)', () => {
    const ranked = CASES.flatMap((c) => {
      const counts = sideCounts(c)
      return c.ranking.ranked.map((x) => ({ dev: c.s.dev.applied, ...(counts.get(x.model) ?? {}) }))
    })
    expect(ranked.some((x) => typeof x.dev === 'number')).toBe(true)
    expect(ranked.some((x) => x.dev === 'match' && x.rngd === x.gpu)).toBe(true)
    expect(ranked.some((x) => x.dev === 'match' && x.rngd !== x.gpu)).toBe(true)
    expect(ranked.some((x) => x.dev === 'best' && x.rngd !== x.gpu)).toBe(true)
  })
})
// The facts each family compared over every address; set from a run, changed only with a reason.
// Layout plan, task 3: the five Top N addresses now list Featured's five models, 57 rows fewer in all (two facts a row in
// precision, spoken labels and device counts), and the one on TPS draws Featured's first model, with two more batches of
// four facts each. The Featured line's 121 facts gave way to three for each of four searches on each address.
const FACTS: Record<string, number> = {
  values: 8692,
  precision: 2836,
  'spoken labels': 2836,
  // 363 before tooling 4, which added one fact per ranked model (2173 over every address): the run compared on each side.
  counts: 3867,
  'device counts': 2957,
  titles: 121,
  captions: 121,
  notes: 121,
  'axis ticks': 1341,
  'the empty line': 121,
}
