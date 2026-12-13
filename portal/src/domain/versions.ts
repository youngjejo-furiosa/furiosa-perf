// Which runs the pages compare, and version order, as the old viewer has them.
import type { RunSummary, SiteIndex } from '../data/types'

// '2026.4.0rc1' -> [2026, 4, 0, 2, 1]: a pre-release (a < b < rc) before its release; anything unreadable is 0.0.0.
function verKey(v: string): number[] {
  const m = /^(\d+)\.(\d+)\.(\d+)(?:(a|b|rc)(\d+))?/.exec(v) || []
  const pre = m[4] === undefined ? undefined : ({ a: 0, b: 1, rc: 2 } as Record<string, number>)[m[4]]
  return [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0, pre === undefined ? 3 : pre, Number(m[5]) || 0]
}

// Version order (common.js:112-121): below 0 when a is older.
export function cmpVer(a: string, b: string): number {
  const x = verKey(a)
  const y = verKey(b)
  for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return (x[i] as number) - (y[i] as number)
  return 0
}

// The newest version measured on each hardware (common.js:136-140).
export function newestVersions(runs: readonly RunSummary[]): Readonly<Record<string, string>> {
  const newest = new Map<string, string>()
  for (const r of runs) {
    const cur = newest.get(r.hw)
    if (!cur || cmpVer(r.ver, cur) > 0) newest.set(r.hw, r.ver)
  }
  return Object.fromEntries(newest)
}

// What makes two runs the same measurement made at two times: everything but the date (latestRuns' key, below).
export function measurementKey(r: RunSummary): string {
  return [r.hw, r.n, r.layout, r.backend, r.ver, r.kind, r.task, r.model, r.variant].join('|')
}

// The newest run of each identical measurement: same platform, layout, kind, task, model and server options
// (common.js:73-80). Dated runs by their date as text; a tie, or two undated runs, keeps the first.
export function latestRuns(runs: readonly RunSummary[]): RunSummary[] {
  const best = new Map<string, RunSummary>()
  for (const r of runs) {
    const k = measurementKey(r)
    const cur = best.get(k)
    if (!cur || (r.date || '') > (cur.date || '')) best.set(k, r)
  }
  return [...best.values()]
}

// The tasks of each pool: generation (common.js:86) and pooling (common.js:88).
const GEN_TASKS: ReadonlySet<string> = new Set(['text', 'image-text'])
const POOL_TASKS: ReadonlySet<string> = new Set(['embedding', 'rerank'])

// Fixed-length generation runs as configured, no server options changed: what Explorer compares (common.js:83-85).
export function generationRuns(index: SiteIndex): RunSummary[] {
  return latestRuns(index.runs.filter((r) => r.kind === 'baseline' && !r.variant && GEN_TASKS.has(r.task)))
}

// Embedding and rerank runs as configured (common.js:89-91; embed.js:27-28 is the same filter).
export function poolingRuns(index: SiteIndex): RunSummary[] {
  return latestRuns(index.runs.filter((r) => r.kind === 'baseline' && !r.variant && POOL_TASKS.has(r.task)))
}
