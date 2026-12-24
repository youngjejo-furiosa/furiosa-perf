// How many users one rack holds at the SLO (D58), ported rule by rule from the old viewer (D14): the most concurrent
// users still at or above the SLO, read between measured batches (common.js:171-185); users per 8-card server, × 8 ÷
// devices (:204); users per rack, whole servers only (:205-210). A third reader of a curve at the SLO, beside slo.ts's
// two: it reads concurrency where TPS per user meets the SLO, where they read a metric there, so the three can disagree
// at the ends of the measured range (a run whose slowest batch is faster than the SLO has no Explorer value there but a
// rack figure, as a bound). Kept apart, as on the old page.
import type { Point, RunSummary } from '../data/types'
import { num } from './numbers'
import type { ServerPower } from './server-power'

// A figure and whether it is a lower bound: the largest batch that did not fail still met the SLO, so more users than
// measured may still meet it.
export interface AtSlo {
  v: number
  ge: boolean
}

// The users at the SLO. Only OK batches are read, in the order given (pointsAt's batch order), TPS per user as the old
// arithmetic reads it (out ÷ concurrency):
// - none meets the SLO: zero, not a bound;
// - the last OK batch meets it: that batch's concurrency, as a bound (also when a larger batch failed, Codex 9);
// - else the largest concurrency where TPS per user crosses the SLO between two neighbouring OK batches, on the
//   straight line between them; zero if no pair crosses.
// None with no OK batch or an SLO not above zero.
export function usersAtSlo(points: readonly Point[], slo: number): AtSlo | null {
  const ok = points.filter((p) => p.ok)
  const c = ok.map((p) => num(p.conc))
  const t = ok.map((p) => num(p.out) / num(p.conc))
  if (!c.length || !(slo > 0)) return null
  if (!t.some((v) => v >= slo)) return { v: 0, ge: false }
  if ((t[t.length - 1] as number) >= slo) return { v: c[c.length - 1] as number, ge: true }
  let best: number | null = null
  for (let i = 0; i < c.length - 1; i++) {
    const y0 = t[i] as number
    const y1 = t[i + 1] as number
    if (y0 !== y1 && (y0 - slo) * (y1 - slo) <= 0) {
      const c0 = c[i] as number
      const x = c0 + ((slo - y0) / (y1 - y0)) * ((c[i + 1] as number) - c0)
      best = best === null ? x : Math.max(best, x)
    }
  }
  return { v: best === null ? 0 : best, ge: false }
}

// Users at the SLO on an 8-card server: × 8 ÷ the devices measured, the bound kept.
export function usersPerServer(points: readonly Point[], run: Pick<RunSummary, 'n'>, slo: number): AtSlo | null {
  const u = usersAtSlo(points, slo)
  return u ? { v: (u.v * 8) / run.n, ge: u.ge } : null
}

// Whole servers in a rack: rack power ÷ server power, rounded down; a quotient a hair under a whole number in floating
// point (0.3 ÷ 0.1) counts as that number, as the old `+ 1e-9` has it.
export function serversPerRack(rackKw: number, kw: number): number {
  return Math.floor(rackKw / kw + 1e-9)
}

// Whether one whole server fits: with none, every users-per-rack figure is zero, whatever the models did.
export const holdsServer = (rackKw: number, kw: number): boolean => serversPerRack(rackKw, kw) >= 1

export interface PerRack extends AtSlo {
  servers: number
  perServer: number
  // The server power used, in kW.
  kw: number
}

// Users on a rack of `rackKw` filled with whole servers, the power left over unused: servers × users per server. None
// for hardware with no server power or a run with no OK batch.
export function usersPerRack(
  points: readonly Point[],
  run: Pick<RunSummary, 'hw' | 'n'>,
  slo: number,
  rackKw: number,
  power: ServerPower,
): PerRack | null {
  const kw = power(run.hw)
  const u = usersPerServer(points, run, slo)
  if (!kw || !u) return null
  const servers = serversPerRack(rackKw, kw)
  return { v: servers * u.v, ge: u.ge, servers, perServer: u.v, kw }
}
