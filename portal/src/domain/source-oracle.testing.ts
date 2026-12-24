// For tests only: what the source data says, worked out again from the index and the run files by rules written once,
// here, for the source-data checks (21 Dec, parity retired as a gate; briefs/source-data-checks.md). Each page's
// `source.test.ts` compares the portal's output with these. The point: the expected value comes from the runs the page
// reads, by an independent and minimal computation, never from the portal's own domain code that produces the drawn
// value. So this file imports nothing from src/domain/ (only the data types; the run files are read by the data
// layer's decoder, which is the input the page is given, not the code under test), and it is written in its own terms:
// a fault in how the portal selects, reads, rounds, counts or words a value cannot also be here.
//
// The rules are the old viewer's, as the decisions keep them (common.js:166-247, 258-267, 332-335; D132-D138).
import type { Point, RunSummary } from '../data/types'

// ---- formatting rules, each stated once --------------------------------------------------------------------------------

/**
 * A figure as the pages write it (the old `fmt`):
 * - nothing that is not a finite number: "—";
 * - 0: "0";
 * - 1000 or more either way, or a whole number: rounded, with thousands commas ("1,912");
 * - from 100: no decimal; from 10: one; from 1: two; below 1: three.
 */
export function figure(v: unknown): string {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '—'
  if (v === 0) return '0'
  const size = Math.abs(v)
  if (size >= 1000 || v % 1 === 0) return Math.round(v).toLocaleString('en-US')
  const decimals = size >= 100 ? 0 : size >= 10 ? 1 : size >= 1 ? 2 : 3
  return v.toFixed(decimals)
}

/**
 * A multiple k, oriented so above 1 is better, as text: two decimals and "×" ("1.13×"). Where lower is better: "1.13×
 * faster" above 1, and below 1 its inverse "1.25× slower"; no word within 0.005 of 1. A bound's mark ("≥", "≤") goes
 * before the figure.
 */
export function multipleWords(k: number, higher: boolean, mark = ''): string {
  if (higher || Math.abs(k - 1) < 0.005) return `${mark}${k.toFixed(2)}×`
  return k > 1 || k === 1 ? `${mark}${k.toFixed(2)}× faster` : `${mark}${(1 / k).toFixed(2)}× slower`
}

/**
 * The ±2% limit, on the figure as written (the user, 24 Dec): a figure of 0.98 to 1.02 is about the same; past that, better
 * above and worse below, and "slower" is worse.
 */
export type Mark = 'up' | 'down' | 'inside'
export function bandOf(step: number, higher: boolean): Mark {
  const [figure, word] = multipleWords(step, higher).split('× ')
  const cents = Math.round(Number.parseFloat(figure as string) * 100)
  if (cents >= 98 && cents <= 102) return 'inside'
  return word === 'slower' || cents < 98 ? 'down' : 'up'
}
export const GLYPH_OF: Readonly<Record<Mark, string>> = { up: '▲', down: '▼', inside: '' }
export const SAID_OF: Readonly<Record<Mark, string>> = { up: 'better than', down: 'worse than', inside: 'about the same as' }

/** Two numbers agree to 12 significant digits: a relative difference below 5e-12 (zero only with zero). */
export function agree(a: number | null | undefined, b: number | null | undefined): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return a === b
  if (!Number.isFinite(a) || !Number.isFinite(b)) return Object.is(a, b)
  return Math.abs(a - b) <= 5e-12 * Math.max(Math.abs(a), Math.abs(b))
}

// ---- the index ---------------------------------------------------------------------------------------------------------

/** furiosa-llm releases and other versions: "2026.5.0b3" is older than "2026.5.0rc1", older than "2026.5.0". */
export function olderFirst(a: string, b: string): number {
  const parts = (v: string) => {
    const m = /^(\d+)\.(\d+)\.(\d+)(a|b|rc)?(\d+)?/.exec(v)
    if (!m) return [0, 0, 0, 3, 0]
    const pre = m[4] === 'a' ? 0 : m[4] === 'b' ? 1 : m[4] === 'rc' ? 2 : 3
    return [Number(m[1]), Number(m[2]), Number(m[3]), pre, m[4] ? Number(m[5] ?? 0) : 0]
  }
  const x = parts(a)
  const y = parts(b)
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number)
  return 0
}

/**
 * The runs the generation pages compare: as configured (kind baseline, no changed server option), Text or Image + text,
 * and of runs that measured the same thing (all but the date alike) only the newest by its date as text, the first on
 * a tie. The newest takes the place of the measurement's first run in the index; the order is otherwise the index's.
 */
export function generationRunsOf(runs: readonly RunSummary[]): RunSummary[] {
  const slots: string[] = []
  const newest = new Map<string, RunSummary>()
  for (const r of runs) {
    if (r.kind !== 'baseline' || r.variant || (r.task !== 'text' && r.task !== 'image-text')) continue
    const same = JSON.stringify([r.hw, r.n, r.layout, r.backend, r.ver, r.kind, r.task, r.model, r.variant])
    const held = newest.get(same)
    if (!held) slots.push(same)
    if (!held || (r.date ?? '') > (held.date ?? '')) newest.set(same, r)
  }
  return slots.map((k) => newest.get(k) as RunSummary)
}

export const isRngd = (hw: string) => hw.indexOf('RNGD') >= 0

// ---- a run's points ------------------------------------------------------------------------------------------------------

/** A run's points at a shape ("1024/1024", "768/1024@512x512", "512/0#16"), by concurrency, smallest first. */
export function pointsOfShape(points: readonly Point[], shape: string): Point[] {
  const [pair = '', per] = shape.split('#')
  const [sizes = '', image = ''] = pair.split('@')
  const [isl, osl] = sizes.split('/').map(Number)
  return points
    .filter((p) => p.isl === isl && p.osl === osl && String(p.image || '') === image && (!Number(per) || p.batch === Number(per)))
    .sort((a, b) => Number(a.conc) - Number(b.conc))
}

// A recorded value read as a figure: only a number is one (text, null, true are none).
const asRecorded = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
// Arithmetic on a recorded value, as the old JavaScript does it (Number(): null is 0, text its number).
const n = (v: unknown): number => Number(v)
const orNone = (v: number): number | null => (Number.isFinite(v) ? v : null)

/** What a value is read against: the SLO (tok/s per user), the rack's kW, and a hardware's 8-card server kW. */
export interface Against {
  slo: number
  rackKw: number
  serverKw(hw: string): number | undefined
}

/** One value per run at a shape, and whether it is a lower bound (the largest batch still met the SLO). */
export interface Valued {
  v: number | null
  ge: boolean
}

/**
 * The ten generation metrics, each read from a run's points at a shape (in concurrency order):
 * - `value`: the one value per run (none where nothing can be read);
 * - `perBatch`: the reading at each batch, for the metrics that have one;
 * - `higher`: higher is better.
 */
export interface SourceMetric {
  higher: boolean
  value(points: readonly Point[], run: RunSummary, at: Against): Valued | null
  perBatch?: (p: Point, run: RunSummary) => number | null
  /** Where the single value is read, for the per-batch metrics ("the peak", "batch 1"). */
  readAt?: string
}

const okOnly = (points: readonly Point[]) => points.filter((p) => p.ok)
// The OK point with the most output; the first of a tie.
function peak(points: readonly Point[]): Point | undefined {
  let best: Point | undefined
  for (const p of okOnly(points)) if (best === undefined || n(p.out) > n(best.out)) best = p
  return best
}
// The OK point recorded at concurrency 1 (the number 1).
const batchOne = (points: readonly Point[]) => okOnly(points).find((p) => p.conc === 1)
const read = (p: Point | undefined, f: (p: Point) => number | null): Valued | null => (p ? { v: f(p), ge: false } : null)

// Tokens per second per kW of an 8-card server, read on TPS per user (output ÷ concurrency) at the SLO, on the line
// between the two neighbouring points (in TPS-per-user order) that hold it. Faster than the SLO at every point: the
// fastest point's value as a lower bound; slower at every point: 0.
function perKwAtSlo(points: readonly Point[], run: RunSummary, at: Against): Valued | null {
  const kw = at.serverKw(run.hw)
  if (!kw || !(at.slo > 0)) return null
  const line = okOnly(points)
    .map((p) => ({ speed: n(p.out) / n(p.conc), y: (8 * (n(p.out) / run.n)) / kw }))
    .sort((a, b) => a.speed - b.speed)
  if (!line.length) return null
  const slowest = line[0] as { speed: number; y: number }
  const fastest = line[line.length - 1] as { speed: number; y: number }
  if (at.slo > fastest.speed) return { v: 0, ge: false }
  if (at.slo < slowest.speed) return { v: slowest.y, ge: true }
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as { speed: number; y: number }
    const b = line[i] as { speed: number; y: number }
    if (a.speed <= at.slo && at.slo <= b.speed) return { v: a.y + ((b.y - a.y) * (at.slo - a.speed)) / (b.speed - a.speed || 1), ge: false }
  }
  return { v: fastest.y, ge: false }
}

// Users on 8 cards at the SLO: the most concurrent users still at or above it. None meets it: 0. The last OK batch
// meets it: that batch's concurrency, a lower bound. Else the largest concurrency where TPS per user crosses the SLO
// between two neighbouring OK batches, on the line between them. Then × 8 ÷ the devices measured.
function usersOn8(points: readonly Point[], run: RunSummary, slo: number): Valued | null {
  const ok = okOnly(points)
  if (!ok.length || !(slo > 0)) return null
  const speed = ok.map((p) => n(p.out) / n(p.conc))
  const conc = ok.map((p) => n(p.conc))
  let users: Valued
  if (speed.every((s) => !(s >= slo))) users = { v: 0, ge: false }
  else if ((speed[speed.length - 1] as number) >= slo) users = { v: conc[conc.length - 1] as number, ge: true }
  else {
    let most: number | null = null
    for (let i = 1; i < ok.length; i++) {
      const s0 = speed[i - 1] as number
      const s1 = speed[i] as number
      if (s0 === s1 || (s0 - slo) * (s1 - slo) > 0) continue
      const c0 = conc[i - 1] as number
      const crossing = c0 + ((slo - s0) / (s1 - s0)) * ((conc[i] as number) - c0)
      most = most === null || crossing > most ? crossing : most
    }
    users = { v: most ?? 0, ge: false }
  }
  return { v: ((users.v as number) * 8) / run.n, ge: users.ge }
}

const perServer8 = (v: unknown, run: RunSummary) => (v === null || v === undefined ? null : orNone((n(v) * 8) / run.n))
const perWatt = (p: Point) => (n(p.power) > 0 ? orNone(n(p.out) / n(p.power)) : null)

export const SOURCE_METRICS: Readonly<Record<string, SourceMetric>> = {
  tpkw: { higher: true, value: (pts, run, at) => perKwAtSlo(pts, run, at) },
  rack: {
    higher: true,
    value(pts, run, at) {
      const kw = at.serverKw(run.hw)
      const u = usersOn8(pts, run, at.slo)
      if (!kw || !u) return null
      return { v: Math.floor(at.rackKw / kw + 1e-9) * (u.v as number), ge: u.ge }
    },
  },
  users: { higher: true, value: (pts, run, at) => usersOn8(pts, run, at.slo) },
  tps: { higher: true, readAt: 'the peak', value: (pts) => read(peak(pts), (p) => asRecorded(p.out)), perBatch: (p) => asRecorded(p.out) },
  total: {
    higher: true,
    readAt: 'the peak',
    value: (pts) => {
      const p = peak(pts)
      return p && p.total ? { v: asRecorded(p.total), ge: false } : null
    },
    perBatch: (p) => asRecorded(p.total),
  },
  out: { higher: true, readAt: 'the peak', value: (pts, run) => read(peak(pts), (p) => orNone((n(p.out) * 8) / run.n)), perBatch: (p, run) => perServer8(p.out, run) },
  tpw: {
    higher: true,
    readAt: 'the peak',
    value: (pts) => {
      const p = peak(pts)
      return p && n(p.power) > 0 ? { v: perWatt(p), ge: false } : null
    },
    perBatch: perWatt,
  },
  tpu: { higher: true, readAt: 'batch 1', value: (pts) => read(batchOne(pts), (p) => asRecorded(p.out)), perBatch: (p) => orNone(n(p.out) / n(p.conc)) },
  tpot: { higher: false, readAt: 'batch 1', value: (pts) => read(batchOne(pts), (p) => asRecorded(p.tpot50)), perBatch: (p) => asRecorded(p.tpot50) },
  ttft: { higher: false, readAt: 'batch 1', value: (pts) => read(batchOne(pts), (p) => asRecorded(p.ttft50)), perBatch: (p) => asRecorded(p.ttft50) },
}

// Embedding and Rerank: input tokens per second, the total where recorded above zero, else pairs/s × the ISL (rerank
// records no usage); the reading at the OK point where it is largest above zero, the first of a tie.
const inputTps = (p: Point) => (n(p.total) > 0 ? n(p.total) : n(p.seq) > 0 ? orNone(n(p.seq) * n(p.isl)) : null)
function largest(points: readonly Point[], f: (p: Point) => number | null): Valued | null {
  let best: Point | undefined
  for (const p of okOnly(points)) if (Number(f(p)) > 0 && (best === undefined || Number(f(p)) > Number(f(best)))) best = p
  return best ? { v: f(best), ge: false } : null
}
export const POOLING_METRICS: Readonly<Record<string, SourceMetric>> = {
  etps: { higher: true, readAt: 'the peak', value: (pts) => largest(pts, inputTps), perBatch: inputTps },
  epairs: { higher: true, readAt: 'the peak', value: (pts) => largest(pts, (p) => asRecorded(p.seq)), perBatch: (p) => asRecorded(p.seq) },
  erps: { higher: true, readAt: 'the peak', value: (pts) => largest(pts, (p) => asRecorded(p.reqps)), perBatch: (p) => asRecorded(p.reqps) },
  e2el: { higher: false, readAt: 'batch 1', value: (pts) => read(batchOne(pts), (p) => asRecorded(p.e2el50)), perBatch: (p) => asRecorded(p.e2el50) },
  e2el99: { higher: false, readAt: 'batch 1', value: (pts) => read(batchOne(pts), (p) => asRecorded(p.e2el99)), perBatch: (p) => asRecorded(p.e2el99) },
}

/** Each metric's title and its "How this is calculated" sentence (common.js:419-438), for the pages that name them. */
const atSlo = (slo: number) => `every user at ≥ ${slo} tok/s`
export const METRIC_WORDS: Readonly<Record<string, (slo: number, rackKw: number) => { title: string; how: string }>> = {
  tpkw: (slo) => ({ title: `Throughput per kW, ${atSlo(slo)}`, how: `Output tokens/s per kW of an 8-card server, read at the batch where each user still gets ${slo} tok/s.` }),
  rack: (slo, rack) => ({ title: `Users per ${rack} kW rack, ${atSlo(slo)}`, how: 'Whole 8-card servers that fit in the rack × users per server at the SLO (servers rounded down).' }),
  users: (slo) => ({ title: `Users per 8-card server, ${atSlo(slo)}`, how: `Most concurrent users still at ≥ ${slo} tok/s, scaled to 8 cards (× 8 ÷ devices measured).` }),
  tps: () => ({ title: 'Output throughput', how: "Output tokens/s as measured on the run's devices." }),
  total: () => ({ title: 'Total throughput (input + output)', how: 'Input + output tokens/s as measured.' }),
  out: () => ({ title: 'Output throughput per 8-card server', how: 'Output tokens/s × 8 ÷ devices measured.' }),
  tpw: () => ({ title: 'Output tokens per watt', how: 'Output tokens/s ÷ card power measured during the run.' }),
  tpu: () => ({ title: 'Speed each user sees', how: 'Output tokens/s per request (output ÷ batch).' }),
  tpot: () => ({ title: 'Time per output token', how: 'Median TPOT in ms, lower is better.' }),
  ttft: () => ({ title: 'Time to first token', how: 'Median TTFT in s, lower is better.' }),
  etps: () => ({ title: 'Input throughput', how: 'Input tokens/s at the best concurrency; there are no output tokens.' }),
  epairs: () => ({ title: 'Documents scored per second', how: 'Query-document pairs/s at the best concurrency.' }),
  erps: () => ({ title: 'Requests per second', how: 'Requests completed per second at the best concurrency.' }),
  e2el: () => ({ title: 'Request latency', how: 'Median time from request to full response at concurrency 1, lower is better.' }),
  e2el99: () => ({ title: 'Request latency, p99', how: '99th-percentile time from request to full response at concurrency 1, lower is better.' }),
}
/** The per-batch chart's value axis, by metric. */
export const PER_BATCH_AXIS: Readonly<Record<string, string>> = {
  tps: 'Output TPS',
  total: 'Total TPS (input + output)',
  out: 'Output TPS per 8-card server',
  tpw: 'Output TPS / W',
  tpu: 'TPS / User',
  tpot: 'TPOT p50 (ms)',
  ttft: 'TTFT p50 (s)',
  etps: 'Total TPS',
  epairs: 'Pairs / s',
  erps: 'RPS',
  e2el: 'E2EL p50 (s)',
  e2el99: 'E2EL p99 (s)',
}
export const SLO_METRICS: ReadonlySet<string> = new Set(['tpkw', 'rack', 'users'])
export const POWER_METRICS: ReadonlySet<string> = new Set(['tpkw', 'rack'])

/** A shape in words: "1024/1024", "768/1024 with a 512² image", "ISL 512, 16 texts / request", "ISL 256, 10 documents / query". */
export function shapeWords(shape: string, task: string): string {
  const [pair = '', per] = shape.split('#')
  const [sizes = '', image] = pair.split('@')
  if (Number(per)) {
    const isl = sizes.split('/')[0]
    const k = Number(per)
    return `ISL ${isl}, ${task === 'rerank' ? `${k} documents / query` : k === 1 ? '1 text / request' : `${k} texts / request`}`
  }
  if (!image) return sizes
  const [w, h] = image.split('x')
  return `${sizes} with a ${w === h ? `${w}²` : `${w}×${h}`} image`
}

/** A shape in a sentence: "1024/1024 ISL/OSL", "768/1024 ISL/OSL with a 512² image"; Embedding and Rerank's words say ISL. */
export function shapeSaid(shape: string, task: string): string {
  const words = shapeWords(shape, task)
  return words.startsWith('ISL ') ? words : words.replace(/^(\S+)/, '$1 ISL/OSL')
}

/** A hardware's name (D87): RNGD, RTX PRO 6000, else as the data has it with spaces for dashes. A backend's: vLLM. */
export function hardwareName(hw: string): string {
  if (isRngd(hw)) return 'RNGD'
  if (/RTX/.test(hw) && hw.toUpperCase().replace(/[^A-Z0-9]/g, '').includes('RTXPRO6000')) return 'RTX PRO 6000'
  return hw.split('-').join(' ')
}
export const backendName = (b: string) => (b === 'vllm' ? 'vLLM' : b)

/**
 * How much better `b` is than `a` on a per-batch metric, oriented so above 1 is `b` better: the geometric mean, over the
 * batches both measured with a reading above zero, of b's reading over a's (a's over b's where lower is better). A batch
 * recorded twice is read at its last OK record. None where no batch gives such a pair.
 */
export function geometricMean(m: SourceMetric, a: readonly Point[], aRun: RunSummary, b: readonly Point[], bRun: RunSummary): number | null {
  const each = m.perBatch
  if (!each) return null
  const byBatch = (points: readonly Point[], run: RunSummary) => {
    const out = new Map<string, number | null>()
    for (const p of points) if (p.ok) out.set(String(p.conc), each(p, run))
    return out
  }
  const x = byBatch(a, aRun)
  const y = byBatch(b, bRun)
  let sum = 0
  let count = 0
  for (const [batch, va] of x) {
    const vb = y.get(batch) ?? null
    if (va === null || vb === null || !(va > 0) || !(vb > 0)) continue
    sum += Math.log(m.higher ? vb / va : va / vb)
    count++
  }
  return count ? Math.exp(sum / count) : null
}

// ---- address values ------------------------------------------------------------------------------------------------------

/** A number the address gives, used when above zero, else the default (SLO 20, rack 15 kW, RNGD's server 3 kW). */
export function aboveZeroOr(raw: unknown, fallback: number): number {
  const v = Number(raw)
  return v > 0 ? v : fallback
}

// ---- server power ------------------------------------------------------------------------------------------------------

/** A hardware's family for its 8-card server power, and the address key that changes it (`kw_<family>`). */
export const familyOf = (hw: string) => (isRngd(hw) ? 'rngd' : hw.includes('H200') ? 'h200' : hw.includes('H100') ? 'h100' : hw.includes('RTX') ? 'rtx' : 'other')
/** Each family's 8-card server in kW when the address names none above zero; no figure for any other hardware. */
export const SERVER_KW: Readonly<Record<string, number>> = { rngd: 3, rtx: 6.5, h100: 10.2, h200: 10.2 }
/** A hardware's 8-card server kW as an address sets it: its family's `kw_` when above zero, else the default. */
export function serverKwOf(settings: Readonly<Record<string, string>>): (hw: string) => number | undefined {
  return (hw) => {
    const f = familyOf(hw)
    const v = aboveZeroOr(settings[`kw_${f}`], SERVER_KW[f] ?? Number.NaN)
    return Number.isNaN(v) ? undefined : v
  }
}

// ---- Embedding and Rerank's run list (slice 8, D152, D154) ---------------------------------------------------------------

/** The runs Embedding or Rerank lists: as configured, of the task, and of runs that measured the same thing only the newest. */
export function poolingRunsOf(runs: readonly RunSummary[], task: string): RunSummary[] {
  const newest = new Map<string, RunSummary>()
  for (const r of runs) {
    if (r.kind !== 'baseline' || r.variant || r.task !== task) continue
    const same = JSON.stringify([r.hw, r.n, r.layout, r.backend, r.ver, r.model])
    const held = newest.get(same)
    if (!held || (r.date ?? '') > (held.date ?? '')) newest.set(same, r)
  }
  return [...newest.values()]
}

const FAMILY_RANK: Readonly<Record<string, number>> = { rngd: 0, h100: 1, h200: 2, rtx: 3, other: 4 }

/**
 * What Embedding or Rerank selects with no exact link (embed.js:53-82): the models by name and the one asked or the
 * first; that model's runs in the old order (hardware family RNGD, H100, H200, RTX, other; then count; then newest
 * version first); ticked, the runs an old `on` names when it names any of them, else every run at the newest version
 * measured on its own hardware.
 */
export function poolingSelectionOf(
  runs: readonly RunSummary[],
  task: string,
  asked: { model?: string; on?: string } = {},
): { models: string[]; model: string | undefined; listed: string[]; ticked: string[] } {
  const pool = poolingRunsOf(runs, task)
  const models = [...new Set(pool.map((r) => r.model))].sort((a, b) => a.localeCompare(b))
  const model = asked.model !== undefined && models.includes(asked.model) ? asked.model : models[0]
  const listed = pool
    .filter((r) => r.model === model)
    .sort((a, b) => (FAMILY_RANK[familyOf(a.hw)] as number) - (FAMILY_RANK[familyOf(b.hw)] as number) || a.n - b.n || olderFirst(b.ver, a.ver))
  const top = new Map<string, string>()
  for (const r of listed) if (!top.has(r.hw) || olderFirst(r.ver, top.get(r.hw) as string) > 0) top.set(r.hw, r.ver)
  const named = (asked.on ?? '').split('~')
  const any = listed.some((r) => named.includes(r.id))
  return {
    models,
    model,
    listed: listed.map((r) => r.id),
    ticked: listed.filter((r) => (any ? named.includes(r.id) : r.ver === top.get(r.hw))).map((r) => r.id),
  }
}

// ---- Embedding and Rerank's chart (slice 8 task 3, D155-D158) -------------------------------------------------------------

/** The metrics Embedding and Rerank draw, by the address's `y`: name, unit, which way is better. */
export const POOL_METRIC_FACTS: Readonly<Record<string, { name: string; higher: boolean }>> = {
  tok: { name: 'Total TPS', higher: true },
  seq: { name: 'Pairs / s', higher: true },
  reqps: { name: 'RPS', higher: true },
  e2el50: { name: 'E2EL p50 (s)', higher: false },
  e2el99: { name: 'E2EL p99 (s)', higher: false },
  duration: { name: 'Run duration (s)', higher: false },
}

/** A run file as the site serves it. */
export interface ServedRun {
  cols: readonly string[]
  rows: readonly (readonly unknown[])[]
  details?: { commands?: Readonly<Record<string, string>>; params?: Readonly<Record<string, Readonly<Record<string, unknown>>>> }
}

const POOL_COLUMN: Readonly<Record<string, string>> = {
  seq: 'Sequence Throughput(seq/s)',
  reqps: 'Request Throughput(req/s)',
  e2el50: 'Median E2EL(s)',
  e2el99: 'P99 E2EL(s)',
  duration: 'active_s',
}

/** The rows a run recorded at one input length and request size, by column name, in the file's order. */
function poolRows(run: ServedRun, at: { len: number; batch: number }): Record<string, unknown>[] {
  return run.rows
    .map((row) => Object.fromEntries(run.cols.map((c, i) => [c, row[i]])))
    .filter((r) => r['Input Tokens'] === at.len && (r['Inputs per Request'] ?? 1) === at.batch)
}

/** Whether a recorded row counts as measured: not said to have failed, a request completed, and some throughput. */
const poolMeasured = (r: Record<string, unknown>) =>
  (!('ok' in r) || r.ok === true) && r.completed !== 0 && (Number(r['Total Throughput(tok/s)']) > 0 || Number(r['Sequence Throughput(seq/s)']) > 0)

/**
 * The line a run draws: [concurrency, value] in order of concurrency, read from the served file. A concurrency
 * recorded twice is read at its first record. A failed point, or one with no value, is left out, never zero. Total TPS
 * is the server's total, or, where it reports none (Rerank), pairs per second times the pair's length. `kind`: leave out
 * the points known to be sent the other way (poolMixOf).
 */
export function poolCurveOf(run: ServedRun, at: { len: number; batch: number; y: string; kind?: PoolWay | undefined }): [number, number][] {
  const seen = new Set<unknown>()
  const out: [number, number][] = []
  for (const r of poolRows(run, at)) {
    const conc = r.Concurrent
    if (seen.has(conc)) continue
    seen.add(conc)
    if (!poolMeasured(r)) continue
    if (at.kind !== undefined && (poolWayOf(run, { ...at, conc: Number(conc) }) ?? at.kind) !== at.kind) continue
    const total = Number(r['Total Throughput(tok/s)'])
    const pairs = Number(r['Sequence Throughput(seq/s)'])
    const v = at.y === 'tok' ? (total > 0 ? total : pairs * at.len) : r[POOL_COLUMN[at.y] as string]
    if (typeof v === 'number' && Number.isFinite(v)) out.push([Number(conc), v])
  }
  return out.sort((a, b) => a[0] - b[0])
}

/** What a run recorded there that isn't drawn: how many concurrencies it has, and the reasons its failed ones give. */
export function poolFailuresOf(run: ServedRun, at: { len: number; batch: number }): { points: number; reasons: (string | undefined)[] } {
  const seen = new Set<unknown>()
  const rows = poolRows(run, at).filter((r) => !seen.has(r.Concurrent) && seen.add(r.Concurrent))
  return { points: rows.length, reasons: rows.filter((r) => !poolMeasured(r)).map((r) => (r.fail_reason ? String(r.fail_reason) : undefined)) }
}

/**
 * The colour of each run drawn (D39), in the order given: the kit's token. One colour for each hardware: RNGD red, H100
 * the first hue, RTX the second, H200 the third, any other the fourth. In each, the first run at its hardware's newest
 * version drawn has the full colour; every other run the second shade.
 */
export function poolColoursOf(runs: readonly RunSummary[]): string[] {
  const HUE: Readonly<Record<string, string>> = { rngd: 'brand', h100: '1', rtx: '2', h200: '3', other: '4' }
  const taken = new Set<string>()
  return runs.map((r) => {
    const hue = HUE[familyOf(r.hw)] as string
    const older = runs.some((o) => o.hw === r.hw && olderFirst(o.ver, r.ver) > 0)
    const full = !older && !taken.has(hue)
    if (full) taken.add(hue)
    return `var(--ui-color-chart-${hue}${full ? '' : '-second'})`
  })
}

/** The runs drawn over one another: groups of two or more whose lines have the same points, in the order given. */
export function sameLines(curves: readonly (readonly (readonly [number, number])[])[]): number[][] {
  const groups: number[][] = []
  curves.forEach((c, i) => {
    if (!c.length) return
    const twin = groups.find((g) => {
      const o = curves[g[0] as number] as readonly (readonly [number, number])[]
      return o.length === c.length && o.every((p, k) => p[0] === c[k]?.[0] && p[1] === c[k]?.[1])
    })
    if (twin) twin.push(i)
    else groups.push([i])
  })
  return groups.filter((g) => g.length > 1)
}

/**
 * What a point was sent at, by its own record in the served file: the number its client command gives --request-rate;
 * 'none' where the command says "inf" or has no such option; 'unknown' where no command was kept. An older result's
 * recorded request_rate stands in where the command gives none.
 */
export function poolSentOf(run: ServedRun, at: { len: number; batch: number; conc: number }): number | 'none' | 'unknown' {
  const key = `${at.len}/0#${at.batch}/${at.conc}`
  const command = run.details?.commands?.[key]
  const own = /\s--request-rate[\s=]+(\S+)/.exec(command ?? '')?.[1]
  const said = own ?? run.details?.params?.[key]?.request_rate
  if (said !== undefined) return String(said) === 'inf' ? 'none' : Number(said)
  return command ? 'none' : 'unknown'
}

/**
 * A point's own client command as the page should show it: the served one, less what only the measuring host has (run.js:9-13),
 * the path before the tool's name (or a Python that runs vllm's module) and the first --result-dir with its value. Word by
 * word, in the served order; null where none was kept.
 */
export function poolCommandOf(run: ServedRun, at: { len: number; batch: number; conc: number }): string | null {
  const words = (run.details?.commands?.[`${at.len}/0#${at.batch}/${at.conc}`] ?? '').split(/\s+/).filter((w) => w !== '')
  if (!words.length) return null
  const base = (words[0] as string).split('/').pop() as string
  const rest = /^python/.test(base) && words[1] === '-m' && words[2] === 'vllm.entrypoints.cli.main' ? ['vllm', ...words.slice(3)] : [base, ...words.slice(1)]
  const dir = rest.findIndex((w) => w === '--result-dir' || w.startsWith('--result-dir='))
  if (dir >= 0) rest.splice(dir, rest[dir] === '--result-dir' ? 2 : 1)
  return rest.join(' ')
}

/** The two ways a point can be sent: at a rate, or without one. */
export type PoolWay = 'rated' | 'none'
const poolWayOf = (run: ServedRun, at: { len: number; batch: number; conc: number }): PoolWay | undefined => {
  const sent = poolSentOf(run, at)
  return typeof sent === 'number' ? 'rated' : sent === 'none' ? 'none' : undefined
}

/**
 * A chart that puts the two ways beside each other (the user's rule, 23 Dec), read from its runs' measured points: the
 * way throughput draws, which is the first RNGD run's of those known, else the first run's, a rate where it has both;
 * whose it is; and the runs throughput leaves out, every measured point of which was sent the other way.
 */
export function poolMixOf(
  runs: readonly { id: string; hw: string; file: ServedRun }[],
  at: { len: number; batch: number },
): { kind: PoolWay; by: string; left: string[] } | undefined {
  const ways = runs.map((r) => ({ ...r, ways: poolCurveOf(r.file, { ...at, y: 'reqps' }).map(([conc]) => poolWayOf(r.file, { ...at, conc })) }))
  const any = ways.flatMap((r) => r.ways)
  if (!any.includes('rated') || !any.includes('none')) return undefined
  const known = ways.filter((r) => r.ways.some((w) => w !== undefined))
  const by = (known.find((r) => familyOf(r.hw) === 'rngd') ?? known[0]) as (typeof ways)[number]
  const kind: PoolWay = by.ways.includes('rated') ? 'rated' : 'none'
  return { kind, by: by.id, left: ways.filter((r) => r.ways.length > 0 && r.ways.every((w) => w !== undefined && w !== kind)).map((r) => r.id) }
}

/** How the runs drawn were sent at a length and request: which had a rate, none, or none recorded, and if the first two meet.
 *  `kind`: of the points not known to be sent the other way. */
export function poolRatesOf(
  runs: readonly { id: string; file: ServedRun }[],
  at: { len: number; batch: number },
  kind?: PoolWay,
): { rated: string[]; without: string[]; unknown: string[]; mixed: boolean; perUser: boolean } {
  const all = runs.flatMap(({ id, file }) => [...new Set(poolRows(file, at).map((r) => Number(r.Concurrent)))].map((conc) => ({ id, conc, sent: poolSentOf(file, { ...at, conc }) }))).filter((p) => kind === undefined || p.sent === 'unknown' || (p.sent === 'none') === (kind === 'none'))
  const ids = (is: (sent: number | 'none' | 'unknown') => boolean) => runs.map((r) => r.id).filter((id) => all.some((p) => p.id === id && is(p.sent)))
  const [rated, without, unknown] = [ids((x) => typeof x === 'number'), ids((x) => x === 'none'), ids((x) => x === 'unknown')]
  return { rated, without, unknown, mixed: rated.length > 0 && without.length > 0, perUser: all.length > 0 && all.every((p) => p.sent === p.conc) }
}

/**
 * What "How this is calculated" must and must not say for a task, request size and metric (embed.js:33-47, 148-152), with
 * the runs drawn sent as `rates` says: of queries, the RPS sent only where every point had a rate, and the next request
 * sent as one returns only where every point was sent without one: a chart that mixes the two says neither. Of batches and
 * Rerank, the next request sent as one returns unless a point is recorded with a rate.
 */
export function poolNoteFactsOf(
  task: string,
  batch: number,
  y: string,
  rates: ReturnType<typeof poolRatesOf>,
): { rpsSent: boolean; wait: boolean; behind: boolean; below: boolean; next: boolean; pairLength: boolean } {
  const queries = task === 'embedding' && batch === 1
  const rated = queries && rates.rated.length > 0 && rates.without.length + rates.unknown.length === 0
  return {
    rpsSent: rated && rates.perUser,
    wait: queries && y.startsWith('e2el'),
    behind: rated && y === 'duration',
    below: rated,
    next: queries ? rates.without.length > 0 && rates.rated.length + rates.unknown.length === 0 : rates.rated.length === 0,
    pairLength: task === 'rerank' && y === 'tok',
  }
}

// ---- Embedding and Rerank's grid (slice 8 task 4, D159, D160; embed.js:107-139) --------------------------------------------

/** What one served point says in the grid: its value of a metric, or that it failed and why, and its two marks. */
export interface PoolCellFacts {
  kind: 'none' | 'failed' | 'value'
  /** The metric's value; null where the point failed, or did not record it. */
  value: number | null
  reason: string | undefined
  /** Tokens the server counted per text, rounded, where that is under 90 % of the input length. */
  cutTo: number | undefined
  /** The rate a query (Embedding, one text per request) was sent at, where its own record gives one. */
  sentAt: number | undefined
  /** RPS answered, where that is under 90 % of the rate sent. */
  fellTo: number | undefined
}

/** The point at a length, request and concurrency, from the served file: of two records of one, the first. */
export function poolCellOf(run: ServedRun, at: { task: string; len: number; batch: number; conc: number; y: string }): PoolCellFacts {
  const r = poolRows(run, at).find((x) => x.Concurrent === at.conc)
  if (!r) return { kind: 'none', value: null, reason: undefined, cutTo: undefined, sentAt: undefined, fellTo: undefined }
  const total = Number(r['Total Throughput(tok/s)'])
  const pairs = Number(r['Sequence Throughput(seq/s)'])
  const perText = total > 0 && pairs > 0 ? total / pairs : 0
  const rps = Number(r['Request Throughput(req/s)'])
  const sent = at.task === 'embedding' && at.batch === 1 ? poolSentOf(run, at) : 'none'
  const sentAt = typeof sent === 'number' ? sent : undefined
  const ok = poolMeasured(r)
  const recorded = at.y === 'tok' ? (total > 0 ? total : pairs * at.len) : r[POOL_COLUMN[at.y] as string]
  return {
    kind: ok ? 'value' : 'failed',
    value: ok && typeof recorded === 'number' && Number.isFinite(recorded) ? recorded : null,
    reason: !ok && r.fail_reason ? String(r.fail_reason) : undefined,
    cutTo: perText > 0 && perText / at.len < 0.9 ? Math.round(perText) : undefined,
    sentAt,
    // Of ten equal parts of the rate, fewer than nine. A share of exactly nine may land a hair under in binary (11.7 of 13).
    fellTo: sentAt !== undefined && rps > 0 && 9 - (rps * 10) / sentAt > 1e-9 ? rps : undefined,
  }
}

/**
 * What a run's row of the grid says once, across it: that every point it recorded there failed, where no point carries a
 * mark and all give one reason (or none does). `concs`: the grid's columns; one the run never recorded is another's.
 */
export function poolWholeRowOf(run: ServedRun, at: { task: string; len: number; batch: number }, concs: readonly number[]): string | null {
  const points = concs.map((conc) => poolCellOf(run, { ...at, conc, y: 'reqps' })).filter((c) => c.kind !== 'none')
  if (!points.length || points.some((c) => c.kind === 'value' || c.cutTo !== undefined || c.fellTo !== undefined)) return null
  const [reason, ...others] = [...new Set(points.map((c) => c.reason ?? ''))]
  if (others.length) return null
  return `Failed at every concurrency${points.length < concs.length ? ' measured' : ''}${reason ? `: ${reason.replace(/\.$/, '')}` : ''}.`
}

/**
 * A saved table against the served file of the run it is of: its head, every value (12 digits), "failed" for each failed
 * point and nothing for one not measured, and under them every line whole, the concurrencies it names with it. `lens` and
 * `concs`: the grid's lengths and columns on the page.
 */
export function poolCsvFaults(text: string, run: ServedRun, at: { task: string; batch: number; y: string; lens: readonly number[]; concs: readonly number[] }): { faults: string[]; cells: number; failed: number; missed: number; said: number } {
  const lines = text.replace(/^\uFEFF/, '').split('\r\n').map((l) => (/^".*"$/.test(l) ? l.slice(1, -1).replace(/""/g, '"') : l))
  const top = lines.findIndex((l) => l.startsWith('Input length,'))
  const out = { faults: [] as string[], cells: 0, failed: 0, missed: 0, said: 0 }
  const head = `Input length,${at.concs.map((c) => `b${c}`).join(',')}`
  if (lines[top] !== head) out.faults.push(`head ${lines[top]}, not ${head}`)
  const want: string[] = []
  at.lens.forEach((len, i) => {
    const got = (lines[top + 1 + i] ?? '').split(',')
    if (got.length !== at.concs.length + 1 || Number(got[0]) !== len) out.faults.push(`row ${got.join(',')}, not ISL ${len} with ${at.concs.length} columns`)
    const held: Record<string, number[]> = {}
    at.concs.forEach((conc, k) => {
      const c = poolCellOf(run, { ...at, len, conc })
      const cell = got[k + 1] ?? 'no cell'
      const same = c.kind === 'failed' ? cell === 'failed' : c.value === null ? cell === '' : cell !== '' && agree(Number(cell), c.value)
      if (!same) out.faults.push(`ISL ${len} b${conc}: ${JSON.stringify(cell)}, source ${JSON.stringify(c)}`)
      out.cells++
      if (c.kind === 'failed') out.failed++
      if (c.fellTo !== undefined) out.missed++
      for (const s of [
        c.kind === 'failed' && `Failed${c.reason ? `: ${c.reason.replace(/\.$/, '')}` : ''}.`,
        c.fellTo !== undefined && `The server answered ${figure(c.fellTo)} of the ${c.sentAt} requests sent each second.`,
        c.cutTo !== undefined && `The server cut each text to ${c.cutTo} tokens.`,
      ])
        if (s) held[s] = [...(held[s] ?? []), conc]
    })
    for (const [s, concs] of Object.entries(held)) {
      const b = concs.map((c) => `b${c}`)
      const where = b.length > 1 && b.length === at.concs.length ? 'every concurrency' : b.length > 1 ? `${b.slice(0, -1).join(', ')} and ${b[b.length - 1]}` : b[0]
      want.push(`ISL ${len} at ${where}. ${s}`)
    }
  })
  const under = lines.slice(top + 1 + at.lens.length).filter((l) => l !== '')
  for (const l of want) if (!under.includes(l)) out.faults.push(`does not say ${JSON.stringify(l)}`)
  for (const l of under) if (!want.includes(l)) out.faults.push(`says ${JSON.stringify(l)}, which is not in the source`)
  if (under.length !== want.length) out.faults.push(`${under.length} lines under the table, not ${want.length}`)
  out.said = want.length
  return out
}

/** What the chart says where nothing is drawn: who failed there, and that the rest were never measured there. */
export function poolEmptyOf(runs: readonly { name: string; file: ServedRun }[], at: { len: number; batch: number }): string {
  // Measured at this length but on another request: then the length alone would not be true of it.
  const elsewhere = runs.some((r) => poolFailuresOf(r.file, at).points === 0 && r.file.rows.some((row) => row[r.file.cols.indexOf('Input Tokens')] === at.len))
  const there = `at this input length${elsewhere ? ' and request' : ''}`
  const rows = runs.map((r) => ({ name: r.name, ...poolFailuresOf(r.file, at) })).filter((r) => r.points > 0)
  if (!rows.length) return `No ticked run was measured ${there}.`
  const reasons = new Set(rows.flatMap((r) => r.reasons.map((x) => x ?? '')))
  const [one] = reasons
  const why = `${reasons.size === 1 && one ? `: ${one.replace(/\.$/, '')}` : ''}.`
  if (rows.length === runs.length) return `Every run failed at this input length${why}`
  if (rows.length > 2) return `Only ${rows.length} of the ${runs.length} ticked runs were measured ${there}, and all ${rows.length} failed${why}`
  return rows.length === 2 ? `Only ${rows[0]?.name} and ${rows[1]?.name} were measured ${there}, and both failed${why}` : `Only ${rows[0]?.name} was measured ${there}, and it failed${why}`
}

/** Every concurrency these runs recorded for a request size, at any length, in order: the grid's columns. */
export function poolConcurrenciesOf(runs: readonly ServedRun[], batch: number): number[] {
  const all = runs.flatMap((run) =>
    run.rows.map((row) => Object.fromEntries(run.cols.map((c, i) => [c, row[i]]))).filter((r) => (r['Inputs per Request'] ?? 1) === batch).map((r) => Number(r.Concurrent)),
  )
  return [...new Set(all)].sort((a, b) => a - b)
}

/** The run a grid's multiples are over: the first of the runs drawn whose hardware is of another family. */
export function gridOtherOf<R extends { hw: string }>(run: R, drawn: readonly R[]): R | undefined {
  return drawn.find((r) => familyOf(r.hw) !== familyOf(run.hw))
}

/**
 * Whether two runs' points at one length and concurrency may be compared: both sent at a rate, or both without; where
 * one's way isn't known, only at a length whose chart doesn't mix the two. null where either measured nothing there.
 */
export function gridAlikeOf(runs: readonly { id: string; hw: string; file: ServedRun }[], pair: readonly [string, string], at: { len: number; batch: number; conc: number }): boolean | null {
  const ways = pair.map((id) => {
    const { file } = runs.find((r) => r.id === id) as { file: ServedRun }
    return poolCurveOf(file, { ...at, y: 'reqps' }).some(([conc]) => conc === at.conc) ? { way: poolWayOf(file, at) } : null
  })
  const [a, b] = ways
  if (!a || !b) return null
  return a.way && b.way ? a.way === b.way : poolMixOf(runs, at) === undefined
}

/**
 * The run the grid's multiples are over: gridOtherOf's; but where ways of sending meet at the chart's length, and there
 * some of its points can't be compared or none is shared, the run of another hardware with the most there that can, else
 * the first with one at another length, else none, or gridOtherOf's again where it shares none.
 */
export function gridComparedOf(runs: readonly { id: string; hw: string; file: ServedRun }[], run: string, at: { len: number; lens: readonly number[]; batch: number }): string | undefined {
  const own = runs.find((r) => r.id === run) as (typeof runs)[number]
  const first = gridOtherOf(own, runs)
  if (!first) return undefined
  const concs = poolConcurrenciesOf(runs.map((r) => r.file), at.batch)
  const alike = (other: string, len: number) => concs.map((conc) => gridAlikeOf(runs, [run, other], { len, batch: at.batch, conc }))
  const shared = alike(first.id, at.len).filter((x) => x !== null)
  if (!poolMixOf(runs, at) || (shared.length && !shared.includes(false))) return first.id
  const others = runs.filter((r) => familyOf(r.hw) !== familyOf(own.hw))
  const ranked = others.map((r) => ({ id: r.id, n: alike(r.id, at.len).filter((x) => x).length })).sort((a, b) => b.n - a.n)
  if (ranked[0]?.n) return ranked[0].id
  return others.find((r) => at.lens.some((len) => alike(r.id, len).includes(true)))?.id ?? (shared.length ? undefined : first.id)
}

/**
 * What the grid's sentence says of the multiples it lacks, read from each point's own command. With no run compared: that
 * none was tested the same way only where no point of the grid's run, or of a run of another hardware, is without a
 * recorded way and none of the ways are shared. With one: a clause for the points sent differently, and one for those
 * whose way isn't recorded.
 */
export function gridLacksOf(runs: readonly { id: string; hw: string; file: ServedRun }[], run: string, compared: string | undefined, at: { lens: readonly number[]; batch: number }): string {
  const own = runs.find((r) => r.id === run) as (typeof runs)[number]
  const concs = poolConcurrenciesOf(runs.map((r) => r.file), at.batch)
  const wayAt = (file: ServedRun, len: number, conc: number) => poolWayOf(file, { len, batch: at.batch, conc }) ?? 'unknown'
  if (compared === undefined) {
    const waysOf = (file: ServedRun) => at.lens.flatMap((len) => poolRows(file, { len, batch: at.batch }).map((r) => wayAt(file, len, Number(r.Concurrent))))
    const mine = waysOf(own.file)
    const theirs = runs.filter((r) => familyOf(r.hw) !== familyOf(own.hw)).flatMap((r) => waysOf(r.file))
    const different = ![...mine, ...theirs].includes('unknown') && !theirs.some((w) => mine.includes(w))
    return `No ticked run of another hardware ${different ? 'was tested the same way' : 'has a point to compare'}, so there is no multiple.`
  }
  const other = (runs.find((r) => r.id === compared) as (typeof runs)[number]).file
  const apart = at.lens.flatMap((len) => concs.filter((conc) => gridAlikeOf(runs, [run, compared], { len, batch: at.batch, conc }) === false).map((conc) => [wayAt(own.file, len, conc), wayAt(other, len, conc)]))
  const unrecorded = apart.filter((ways) => ways.includes('unknown'))
  const clauses = [...(apart.length > unrecorded.length ? ['the two were tested differently'] : []), ...(unrecorded.length ? ["how one was tested isn't recorded"] : [])]
  return clauses.length ? ` There is none where ${clauses.join(' or where ')}.` : ''
}

/** A cell's multiple, above 1 where this run is better; null unless both points have a value above zero. */
export function gridMultipleOf(own: number | null, other: number | null, y: string): number | null {
  if (own === null || other === null || own <= 0 || other <= 0) return null
  return POOL_METRIC_FACTS[y]?.higher ? own / other : other / own
}
