// For tests and parity only (slice 5, plan task 5): what RNGD vs GPU ranks, draws and writes, as facts in one shape for
// the old page and the new modules, and their comparison: the ranked list with its ratios, the rows Show keeps, the bar
// scale and lengths, each row's notes, values, multiple, bound and colour, the tiles, the picked model and its per-batch
// chart, the title, caption, method and key, and the empty lines (plan section 3). The old facts come from task 1's
// reader (scripts/summary-old.page.js), live in `npm run parity -- --only summary` or through the committed sample in the
// unit tests; the new ones from rank.ts, batches.ts and words.ts. scripts/summary-parity.mjs loads this module through
// Vite.
//
// A fact the new page states otherwise on purpose is compared with the old one after that change, and the difference is
// reported as accepted with its reason from the plan's D100 list; any other difference is unexpected. The hardware's
// shared names (D87, D100 (1)) are applied to the old text before comparing, silently, as task 4 does.
import type { Featured, LoadedRun, RunSummary, SiteIndex } from '../../data/types'
import type { RawSettings } from '../../settings/types'
import { family, hardwareLabel, backendLabel, isRtxPro6000 } from '../platforms'
import { SERVER_KW } from '../server-power'
import { batchBars, modelTiles } from './batches'
import { renamedOld, type ComparedFact } from './pick-facts.testing'
import { rank } from './rank'
import { readSummary, resolveSummary } from './state'
import { panelWords } from './words'

export interface SideFact {
  run: string
  n: number
  v: number | null
  ge: boolean
}
export interface RowFact {
  model: string
  notes: readonly { text: string; hint: string | null }[]
  values: readonly [string, string]
  multiple: string | null
  bound: string | null
  /** The multiple at 1× and above: the old page's accent colour, the new page's text colour (below 1×, dimmed). */
  fromOne: boolean | null
  bars: readonly [number, number]
  tile: string
}
export interface GroupFact {
  conc: number
  rngd: number | null
  gpu: number | null
  ratio: number | null
  multiple: string | null
  /** The batch's label under its group: the old page wrote "b<conc>" there and the multiple above the bars. */
  label: string
}
export interface RankFacts {
  /** The old page's Show for the address: "10", "20" and "50" are gone from the new page (links.test.ts pairs them).
   *  Only the old page's facts carry it. */
  show?: string
  /** What the expectations of the listed differences read: the old page's settings for the address. */
  context: {
    task: string | null
    higher: boolean
    point: boolean
    serverPower: boolean
    dev: string | number | null
    devShown: string | null
    gpuHardware: string | null
    gpuPower: number | null
    servers: string
  }
  empty: string | null
  noResults: boolean
  ranked: readonly { model: string; rngd: SideFact; gpu: SideFact; perBatch: number | null; single: number | null; ratio: number | null }[]
  total: number | null
  scale: readonly [number, number] | null
  rows: readonly RowFact[]
  words: { title: string; caption: string; method: readonly string[]; key: readonly string[] } | null
  perBatch: {
    pick: string
    heading: readonly [string, string]
    series: readonly { name: string; run: string }[]
    groups: readonly GroupFact[]
    legend: readonly string[]
    axis: readonly string[]
    empty: string | null
  } | null
}

const NO_RESULTS = 'No RNGD results for this task.'

// D90, D100 (5), Codex #9: an address asking Best per side on Embedding or Rerank, where the new page applies Same as
// RNGD. Its facts are compared with the old page's at dev=match (the address's pair); the old page at the address itself
// may differ only where it applied Best per side while its control read "Same as RNGD".
export const asksPoolingBest = (settings: RawSettings, now: RankFacts) => settings.dev === 'best' && (now.context.task === 'embedding' || now.context.task === 'rerank')
export const poolingBestApplied = (old: RankFacts) => old.context.dev === 'best' && old.context.devShown === 'match'

// The old page's facts, from what task 1's reader returns for a link (summary-old.page.js `facts()`), or the sample's
// case expanded to that shape.
export function oldRankFacts(f: any): RankFacts {
  const s = f.settings
  const side = (x: any): SideFact => ({ run: x.run, n: x.n, v: x.v, ge: x.ge })
  const gpuHardware: string | null = s.gpuHw ?? (s.gpu && !String(s.gpu).startsWith('hw:') ? String(s.gpu).split('|')[0] : null)
  return {
    ...(s.show === undefined ? {} : { show: String(s.show) }),
    context: {
      task: s.task ?? null,
      higher: !!s.higher,
      point: !!s.point,
      serverPower: !!s.uses?.kw,
      dev: s.dev ?? null,
      devShown: s.devShown ?? null,
      gpuHardware,
      gpuPower: s.serverKw?.gpu ?? null,
      servers: f.words?.parts?.servers ?? '',
    },
    empty: f.empty ?? null,
    noResults: f.empty === NO_RESULTS,
    ranked: (f.ranked ?? []).map((x: any) => ({ model: x.model, rngd: side(x.rngd), gpu: side(x.gpu), perBatch: x.perBatch, single: x.single, ratio: x.ratio })),
    total: f.total ?? null,
    scale: f.scale ? [f.scale.maxRatio, f.scale.gpuLen] : null,
    rows: (f.rows ?? []).map((r: any) => ({
      model: r.model,
      notes: r.notes.map((n: any) => ({ text: n.text, hint: n.hint })),
      values: [r.rngd.text, r.gpu.text],
      multiple: r.multiple,
      bound: r.bound,
      fromOne: r.accent,
      bars: [r.bars.rngd, r.bars.gpu],
      tile: r.tile,
    })),
    words: f.words ? { title: f.words.title, caption: f.words.caption, method: [f.words.how], key: f.words.key } : null,
    perBatch: f.perBatch
      ? {
          pick: f.perBatch.pick,
          heading: [f.perBatch.heading.name, f.perBatch.heading.sub],
          series: f.perBatch.series.map((x: any) => ({ name: x.name, run: x.run })),
          groups: f.perBatch.groups.map((g: any) => ({ conc: g.conc, rngd: g.rngd, gpu: g.gpu, ratio: g.ratio, multiple: g.multiple, label: `b${g.conc}` })),
          legend: f.perBatch.legend,
          axis: f.perBatch.axis,
          empty: f.perBatch.empty,
        }
      : null,
  }
}

// The new modules' facts for an address's settings, every run file the scenario asks for given (the page draws only
// then). The chart's axis titles are as the kit writes them, in capitals.
export function newRankFacts(index: SiteIndex, featured: Featured, settings: RawSettings, file: (id: string) => LoadedRun): RankFacts {
  const s = resolveSummary(index, featured, readSummary(settings), settings)
  const loaded = new Map(s.toLoad.map((id) => [id, file(id)]))
  const ranking = rank(s, loaded)
  if (!ranking) throw new Error('rank gave nothing with every run loaded')
  const words = panelWords(s, ranking)
  const side = (x: { run: RunSummary; n: number; v: number | null; ge: boolean }): SideFact => ({ run: x.run.id, n: x.n, v: x.v, ge: x.ge })
  let perBatch: RankFacts['perBatch'] = null
  if (s.metric.perBatch && ranking.rows.length) {
    const tiles = modelTiles(ranking.rows, s.pick)
    const row = ranking.rows.find((r) => r.model === tiles.pick)
    if (!row) throw new Error(`no row for the picked model ${tiles.pick}`)
    const b = batchBars(s, row, loaded)
    perBatch = {
      pick: tiles.pick as string,
      heading: [b.heading.model, b.heading.comparison],
      series: b.series.map((x) => ({ name: x.name, run: x.id === 'rngd' ? row.rngd.run.id : row.gpu.run.id })),
      groups: b.groups.map((g) => ({ conc: g.conc, rngd: g.rngd, gpu: g.gpu, ratio: g.ratio, multiple: g.multiple ?? null, label: g.label })),
      legend: b.series.map((x) => x.name),
      axis: [b.valueTitle.toUpperCase(), b.categoryTitle.toUpperCase()],
      empty: b.empty ?? null,
    }
  }
  return {
    context: {
      task: s.task ?? null,
      higher: s.metric.higher,
      point: !!s.metric.perBatch,
      serverPower: s.metric.uses.serverPower,
      dev: s.dev.applied,
      devShown: s.dev.shown,
      gpuHardware: s.gpuHardware ?? null,
      gpuPower: s.gpuHardware === undefined ? null : (s.power(s.gpuHardware) ?? null),
      servers: '',
    },
    empty: words.empty ?? null,
    noResults: s.noResults,
    ranked: ranking.ranked.map((x) => ({ model: x.model, rngd: side(x.rngd), gpu: side(x.gpu), perBatch: x.perBatch, single: x.single, ratio: x.ratio })),
    total: ranking.total,
    scale: [ranking.scale.maxRatio, ranking.scale.gpuLen],
    rows: ranking.rows.map((r) => ({
      model: r.model,
      notes: r.notes.map((n) => ({ text: n.text, hint: null })),
      values: [r.values.rngd, r.values.gpu],
      multiple: r.multiple,
      bound: r.bound === 'at-least' ? '≥' : r.bound === 'at-most' ? '≤' : r.ratio === null ? null : '',
      fromOne: r.ratio === null ? null : !r.dimmed,
      bars: [r.bars.rngd, r.bars.gpu],
      tile: r.tile,
    })),
    words: { title: words.title, caption: words.caption, method: words.method, key: words.key },
    perBatch,
  }
}

// ---- the comparison --------------------------------------------------------------------------------------------------

// The listed differences (plan D100), by the reason printed with each.
export const REASONS = {
  space: 'D100 (10): one space, not two, between a value and its count',
  dash: 'D100 (9): a dash where a row has no multiple (question 13)',
  hints: 'D100 (7): the hover hints are sentences in "How this is calculated" (D97)',
  kwOther: "D100 (8): the GPU's server power named in the caption when kw_other gives one (D98)",
  lower: 'D100 (3), D96: "lower is better" moves from the chart\'s legend to the caption (Codex #21)',
  series: "D100 (3), D96: the chart's series are named with their platform and version, the chart's legend being the body's key",
  legend: 'D100 (3), (4), D96: the legend is the two series; the "× = A vs B" item goes and "lower is better" moves to the caption',
  label: 'D100 (4): the per-batch multiple is written in the batch\'s label ("b64 (2.30×)")',
  scale: 'A18 (layout plan, task 3): the bars are scaled over every model ranked, not over the rows shown, so none changes length as a reader searches or goes from Featured to All',
  servers: 'Codex on layout task 4, L2 and L7: the caption names the GPU compared, not its power family, and a ":" parts each name from its figure',
  noPower: 'Codex on layout task 4, L5: "Best per side" says which count a GPU with no server power figure is at, and why',
  borrowed: 'Codex on layout task 4, L2: "How this is calculated" says whose server power figure a card with none of its own takes',
  scenario: 'layout plan, task 4: the scenario is a sentence that says what the numbers are',
  best: 'layout plan, task 4 (Codex on the plan, #3): "Best per side" names the SLO that chose the counts',
  empty: 'Codex on layout task 3, #6: the line over an empty list says which two sides no model, or no featured model, has a result for, and at what count and SLO; the old lines blamed RNGD, or the whole task',
  method:
    '"How this is calculated" says how a per-batch metric is ranked: the old "Ranked at batch 1" was wrong, the ranking uses the geometric mean over the batches where both sides have a value above zero (wording of task 10, Codex code review 4; slice 5 task 5\'s open item; portal-orch, 14 Dec)',
} as const

// The old how-line of a per-batch metric with its "Ranked at …" sentence said as the ranking does it (pairRatio: the
// geometric mean of the per-batch multiples over the batches where both sides have a value above zero, the single value only where there is none).
export function correctedHow(how: string): string {
  return how.replace(
    / Ranked at (batch 1|the peak); pick a model to see every batch\./,
    (_, read: string) => ` Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at ${read} where there is no such batch; pick a model to see every batch.`,
  )
}

// The old hover hints (summary.js:123-124) said once in the method note, as words.ts writes them: the notes' texts
// each in quotes, then the hint.
export function hintSentence(texts: readonly string[], hint: string): string {
  return `${texts.map((t) => `“${t}”`).join(', ')} after a name: ${hint}.`
}
// The method's sentences for the old rows' notes: one per hint, in the order the hints first appear on the rows shown,
// the nearest-count note first.
function oldHintLines(rows: readonly RowFact[]): string[] {
  const byHint = new Map<string, string[]>()
  for (const r of rows) for (const n of r.notes) {
    if (!n.hint) continue
    const texts = byHint.get(n.hint) ?? []
    const t = n.text.replace(/^· /, '')
    if (!texts.includes(t)) texts.push(t)
    byHint.set(n.hint, texts)
  }
  const order = (h: string) => (/device count/.test(h) ? 0 : 1)
  return [...byHint].sort(([a], [b]) => order(a) - order(b)).map(([hint, texts]) => hintSentence(texts, hint))
}

// The series name D96 gives a run: "RNGD ×8, furiosa-llm 2026.4.0", "RTX PRO 6000 ×2, vLLM 0.12.0".
export const seriesName = (run: Pick<RunSummary, 'hw' | 'n' | 'backend' | 'ver' | 'layout'>) => `${hardwareLabel(run.hw)} ×${run.n}${run.layout ? ` ${run.layout}` : ''}, ${backendLabel(run.backend)} ${run.ver}`

// The old pages mix layouts (the user, 24 Dec: the default setup is shown, and any other named). Two changes follow, made
// here to the old page's facts before they are compared, so that everything else in them is still held.
// 1. A run of another layout is named after its count: the old text with the layout the index gives the run it drew.
export function layoutsNamed(old: RankFacts, hardware: readonly string[], runOf: (id: string) => RunSummary): RankFacts {
  const layouts = (model: string) => { const x = old.ranked.find((r) => r.model === model); return x ? [runOf(x.rngd.run).layout, runOf(x.gpu.run).layout] : ['', ''] }
  // The line's first two counts are the two sides'; one the GPU lacks comes after them.
  const line = (model: string, text: string) => { let i = 0; return renamedOld(text, hardware).replace(/×\d+/g, (n) => { const l = layouts(model)[i++]; return l ? `${n} ${l}` : n }) }
  return {
    ...old,
    rows: old.rows.map((r) => ({ ...r, tile: line(r.model, r.tile), values: r.values.map((v, i) => { const l = layouts(r.model)[i]; return l ? `${v} ${l}` : v }) as [string, string] })),
    perBatch: old.perBatch && { ...old.perBatch, heading: [old.perBatch.heading[0], line(old.perBatch.pick, old.perBatch.heading[1])] },
  }
}
// 2. Best per side scores the default run alone at a count where it has a value, so `model`, whose count a faster layout
// chose, is at another count. Its facts are taken from the new page (source.test.ts holds them to the run files) and put
// in the old page's order; every other model keeps the old page's own.
export function withoutMixedCount(old: RankFacts, now: RankFacts, model: string): RankFacts {
  const fresh = now.ranked.find((x) => x.model === model)
  const row = now.rows.find((x) => x.model === model)
  if (!fresh) throw new Error(`${model} is not ranked`)
  const rest = old.ranked.filter((x) => x.model !== model)
  const at = fresh.ratio ?? 0
  const below = rest.findIndex((x) => x.ratio === null || (near(x.ratio, at) ? x.model.localeCompare(model) > 0 : x.ratio < at))
  const ranked = below < 0 ? [...rest, fresh] : [...rest.slice(0, below), fresh, ...rest.slice(below)]
  const place = (m: string) => ranked.findIndex((x) => x.model === m)
  const rows = old.rows.map((r) => (r.model === model && row ? row : r)).sort((a, b) => place(a.model) - place(b.model))
  return { ...old, ranked, rows }
}

// Two numbers alike: equal, or within 1e-9 relative (Chrome and Node differ in the last digit of geometric means, and
// the sample keeps 12 significant digits).
const near = (a: unknown, b: unknown) =>
  a === b || (typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)))
const alike = (a: unknown, b: unknown): boolean => {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => alike(x, b[i]))
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a)
    return ka.length === Object.keys(b).length && ka.every((k) => alike((a as any)[k], (b as any)[k]))
  }
  return near(a, b)
}

export interface RankDifference {
  fact: string
  old: unknown
  new: unknown
  accepted?: string
}

// The line over an empty list, where the old page or the new one has one. The count and the SLO in it are not in the old
// facts, so any are taken as written here; words.test.ts and source.test.ts hold them.
export function emptyLine(old: RankFacts, got: string | null): string | undefined {
  if (old.noResults) return 'No RNGD results for this task and shape.'
  if (old.empty === null && !(old.ranked.length && !old.rows.length)) return undefined
  const gpu = old.context.gpuHardware
  if (gpu === null) return 'No GPU has results for this task and shape.'
  const start = `With these settings, no ${old.ranked.length ? 'featured model' : 'model'} has a result for both RNGD and ${hardwareLabel(gpu)}`
  const at = got?.startsWith(start) ? got.slice(start.length) : ''
  return `${start}${/^( at (×\d+|[\d.]+ tok\/s per user|×\d+ and [\d.]+ tok\/s per user))?\.$/.test(at) ? at : '.'}`
}

// Every fact of the two compared: the number of facts and the differences, each accepted with its reason where the new
// value is the old one after a listed change. The old bars are worked out again over every ratio the old page ranked
// (A18). `runOf` gives a run of the index by ID (the series' names); `hardware`
// every hardware of the index (D87's renaming).
export function compareRankFacts(
  old: RankFacts,
  now: RankFacts,
  hardware: readonly string[],
  runOf: (id: string) => RunSummary,
): { counted: number; found: RankDifference[]; facts: ComparedFact<RankDifference>[] } {
  const { fact, add, done } = rankTally()
  const rn = (t: string) => renamedOld(t, hardware)
  const line = emptyLine(old, now.empty)
  fact('the empty line ("No RNGD results for this task." or "No RNGD points for this task and ISL/OSL.")', old.empty, now.empty, line === undefined ? undefined : { to: line, reason: REASONS.empty })
  if (old.noResults || now.noResults) {
    fact('"No RNGD results for this task."', old.noResults, now.noResults)
    return done()
  }

  // The ranking (summary.js:89-99): the order, each model's two sides and its ratios, and Show.
  fact('the ranked list before Show: the models in order (ratio, highest first; none last; then by name)', old.ranked.map((x) => x.model), now.ranked.map((x) => x.model))
  for (const o of old.ranked) {
    const n = now.ranked.find((x) => x.model === o.model)
    fact(`ranked ${o.model}: each side's run, count, value and bound`, [o.rngd, o.gpu], n && [n.rngd, n.gpu])
    fact(`ranked ${o.model}: the per-batch, single-value and ranking ratios (within 1e-9)`, [o.perBatch, o.single, o.ratio], n && [n.perBatch, n.single, n.ratio])
  }
  fact('the ranked total', old.total, now.total)
  fact('the models shown after Show', old.rows.map((r) => r.model), now.rows.map((r) => r.model))
  // The old rule (summary.js:102-103, :115) over every ratio ranked: 85 % over the largest multiple, at least 1, kept
  // between 25 % and 60 %; RNGD's bar that times the multiple, kept between 0.2 % and 88 %.
  const most = Math.max(1, ...old.ranked.map((x) => x.ratio ?? 0))
  const gpuLen = Math.min(60, Math.max(25, 85 / most))
  const lengths = (ratio: number | null) => (ratio === null ? [0, 0] : [Math.max(0.2, Math.min(88, gpuLen * ratio)), gpuLen])
  const moved = old.scale !== null && !alike(old.scale, [most, gpuLen])
  fact('the bar scale over every model ranked: the largest multiple and the GPU bar (within 1e-9)', old.scale, now.scale, moved ? { to: [most, gpuLen], reason: REASONS.scale } : undefined)

  // Each row shown (summary.js:105-127), in order.
  for (const [i, o] of old.rows.entries()) {
    const n = now.rows[i]
    const at = `row ${i + 1} (${o.model})`
    fact(`${at}: the notes after the name`, o.notes.map((x) => rn(x.text)), n?.notes.map((x) => x.text))
    fact(`${at}: both values with their "≥" and count`, o.values, n?.values, { to: o.values.map((v) => v.replace('  ×', ' ×')), reason: REASONS.space })
    fact(`${at}: the multiple with its mark`, o.multiple, n?.multiple, o.multiple === null ? { to: '—', reason: REASONS.dash } : undefined)
    fact(`${at}: the bound ("≥", "≤" or none; none on both sides' bounds, question 1)`, o.bound, n?.bound)
    fact(`${at}: the multiple at 1× and above (old accent, new text colour; below 1× dimmed, D100 (2))`, o.fromOne, n?.fromOne)
    fact(`${at}: both bars' lengths (within 1e-9)`, o.bars, n?.bars, moved ? { to: lengths(old.ranked.find((x) => x.model === o.model)?.ratio ?? null), reason: REASONS.scale } : undefined)
    fact(`${at}: the tile line`, rn(o.tile), n?.tile)
  }

  // The panel's words (summary.js:131-138, common.js:419-438).
  add(comparePanelWords(old, now.words, hardware, true))

  // The tiles, the picked model and its per-batch chart (summary.js:106-112, common.js:336-368).
  if (old.perBatch || now.perBatch) {
    const o = old.perBatch
    const n = now.perBatch
    fact('the picked model', o?.pick, n?.pick)
    fact('the picked heading: the model and its comparison line (Codex #21)', o && [o.heading[0], rn(o.heading[1])], n?.heading)
    fact("the chart's two runs", o?.series.map((x) => x.run), n?.series.map((x) => x.run))
    const names = o?.series.map((x) => seriesName(runOf(x.run)))
    fact("the chart's series names", o?.series.map((x) => x.name), n?.series.map((x) => x.name), { to: names, reason: REASONS.series })
    fact('the batches drawn', o?.groups.map((g) => g.conc), n?.groups.map((g) => g.conc))
    for (const g of o?.groups ?? []) {
      const ng = n?.groups.find((x) => x.conc === g.conc)
      fact(`b${g.conc}: both values and the multiple's ratio (within 1e-9; a gap is null)`, [g.rngd, g.gpu, g.ratio], ng && [ng.rngd, ng.gpu, ng.ratio])
      fact(`b${g.conc}: the label and its multiple`, g.label, ng?.label, g.multiple === null ? undefined : { to: `${g.label} (${g.multiple})`, reason: REASONS.label })
    }
    fact('the legend', o?.legend, n?.legend, { to: names, reason: REASONS.legend })
    fact('the axis titles, in capitals', o?.axis.map((t) => t && rn(t)), n?.axis)
    fact('"No measured batches."', o?.empty, n?.empty)
  }
  return done()
}

// A comparison's tally of facts (feedback round 1 task 3): `fact` compares one, equal to the old value or, where a
// listed change applies, to the old value after it (accepted); `add` takes in another comparison's tally; `done` gives
// the count, the differences and every fact compared in order (the differences are the same objects as `found`'s).
function rankTally() {
  const found: RankDifference[] = []
  const facts: ComparedFact<RankDifference>[] = []
  let counted = 0
  // `required` (feedback round 1 task 8): where the listed difference applies, the old page's way fails too. From task
  // 12 it is the default, so every listed difference is required, D100's too.
  const fact = (name: string, was: unknown, is: unknown, changed?: { to: unknown; reason: string }, required = true) => {
    counted++
    const d: RankDifference | undefined = required && changed && !alike(changed.to, is)
      ? { fact: name, old: changed.to, new: is }
      : alike(was, is)
      ? undefined
      : changed && alike(changed.to, is)
        ? { fact: name, old: was, new: is, accepted: changed.reason }
        : { fact: name, old: changed ? changed.to : was, new: is }
    if (d) found.push(d)
    facts.push(d ? { fact: name, old: d.old, new: d.new, found: d, counted: true } : { fact: name, old: was, new: is, counted: true })
  }
  const add = (r: { counted: number; found: RankDifference[]; facts: ComparedFact<RankDifference>[] }) => {
    counted += r.counted
    found.push(...r.found)
    facts.push(...r.facts)
  }
  return { found, facts, fact, add, done: () => ({ counted, found, facts }) }
}

// The old caption's first words ("Text, 1024/1024 ISL/OSL.") as the sentence the new one starts with.
export function sentenceOf(caption: string): string {
  return caption
    .replace(/, (\d+)\/(\d+) ISL\/OSL(?: with a (\S+) image)?\./, (_, isl, osl, img) => `, ${isl} input and ${osl} output tokens${img ? `, with a ${img.replace(/^(\d+)²$/, '$1×$1')} image` : ''}.`)
    .replace(/, ISL (\d+), (\d+) (texts?|documents) \/ (request|query)\./, ', $1 input tokens, $2 $3 per $4.')
}

// The panel's words, old against new (summary.js:131-138, common.js:419-438): the title, the caption, the method's
// how-line (corrected, REASONS.method) and its hint sentences, and, with `key`, the two-colour key. Shared by the
// domain's comparison (task 5) and the page's (task 6), which reads the words as drawn.
export function comparePanelWords(
  old: RankFacts,
  now: { title: string; caption: string; method: readonly string[]; key?: readonly string[] } | null | undefined,
  hardware: readonly string[],
  key: boolean,
): { counted: number; found: RankDifference[]; facts: ComparedFact<RankDifference>[] } {
  const { fact, done } = rankTally()
  const rn = (t: string) => renamedOld(t, hardware)
  if (!old.words && !now) return done()
  const o = old.words
  const n = now ?? undefined
  fact('the title', o?.title, n?.title)
  let caption = o?.caption
  const reasons: string[] = []
  const c = old.context
  if (caption !== undefined && c.serverPower && c.servers) {
    const rngd = /RNGD ([\d.]+) kW/.exec(c.servers)?.[1]
    const gpu = c.gpuHardware && c.gpuPower !== null ? `, ${hardwareLabel(c.gpuHardware)}: ${c.gpuPower} kW` : ''
    caption = caption.replace(c.servers, ` 8-card server power, RNGD: ${rngd} kW${gpu}.`)
    reasons.push(REASONS.servers)
    if (gpu && c.gpuHardware && !Object.hasOwn(SERVER_KW, family(c.gpuHardware))) reasons.push(REASONS.kwOther)
  }
  if (caption !== undefined && !c.higher) {
    caption += ' Lower is better.'
    reasons.push(REASONS.lower)
  }
  if (caption !== undefined) {
    caption = sentenceOf(caption)
    reasons.push(REASONS.scenario)
    // The SLO's figure is not in the old facts: the one written, whatever it is (source.test.ts holds it).
    const slo = / by TPS per kW at ([\d.]+ tok\/s per user),/.exec(n?.caption ?? '')?.[1]
    if (slo && caption.includes('at the SLO, the same')) {
      caption = caption.replace('at the SLO, the same', `at ${slo}, the same`)
      reasons.push(REASONS.best)
    }
    const best = / Each side at its (best device count by TPS per kW at [\d.]+ tok\/s per user), the same for every metric\./
    if (c.gpuHardware && c.gpuPower === null && best.test(caption)) {
      caption = caption.replace(best, ` RNGD at its $1; ${hardwareLabel(c.gpuHardware)} at its smallest measured count, since it has no server power figure. The same for every metric.`)
      reasons.push(REASONS.noPower)
    }
  }
  fact('the caption', o && rn(o.caption), n?.caption, reasons.length ? { to: caption && rn(caption), reason: reasons.join('; ') } : undefined)
  const how = o?.method[0]
  fact('"How this is calculated": the old how-line', how, n?.method[0], how !== undefined && correctedHow(how) !== how ? { to: correctedHow(how), reason: REASONS.method } : undefined)
  const hints = oldHintLines(c.point ? [] : old.rows)
  const borrows = c.serverPower && c.gpuHardware && family(c.gpuHardware) === 'rtx' && !isRtxPro6000(c.gpuHardware) && c.gpuPower === SERVER_KW.rtx
  const said = [...(borrows ? [`${hardwareLabel(c.gpuHardware as string)} has no server power figure of its own, so it takes the one of RTX PRO 6000.`] : []), ...hints.map(rn)]
  const why = [...(borrows ? [REASONS.borrowed] : []), ...(hints.length ? [REASONS.hints] : [])]
  fact('"How this is calculated": the hover hints said once', [], n?.method.slice(1), said.length ? { to: said, reason: why.join('; ') } : undefined)
  if (key) fact('the key: RNGD and the GPU compared', o?.key.map(rn), n?.key)
  return done()
}
