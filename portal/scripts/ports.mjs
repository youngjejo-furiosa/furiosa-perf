// The portal's fixed ports, and an offset that gives a second set (tooling task 1; process speed plan, change 4).
//
// Every script gets its servers through `serve()` in harness.mjs, and the dev server's port comes from vite.config.ts;
// both add PORTAL_PORT_OFFSET here, so `PORTAL_PORT_OFFSET=100 node scripts/…` runs on 5281, 5283, 5284, 5285, 5287
// beside a run on the fixed set. Unset, empty or 0: the fixed set, as before. An offset whose set would overlap the
// fixed one, or land on a port that is not ours, is refused rather than tried.

/** The fixed set (strictPort everywhere: a port taken is an error, never another port). */
export const PORTS = Object.freeze({ dev: 5181, preview: 5182, old: 5183, new: 5184, noData: 5185, checks: 5187 })

/** Ports other people's processes hold on this machine (the brief's "leave these alone"): never ours, offset or not. */
export const NOT_OURS = Object.freeze([5186, 5188, 5190])

const MAX_OFFSET = 2000

/**
 * The offset PORTAL_PORT_OFFSET asks for. Throws on anything but a whole number from 0 to 2000 whose shifted set stays
 * clear of the fixed set and of NOT_OURS.
 * @param {Record<string, string | undefined>} [env]
 */
export function portOffset(env = process.env) {
  const raw = env['PORTAL_PORT_OFFSET']
  if (raw === undefined || raw === '') return 0
  if (!/^\d+$/.test(raw) || Number(raw) > MAX_OFFSET) throw new Error(`PORTAL_PORT_OFFSET must be a whole number from 0 to ${MAX_OFFSET}; got ${JSON.stringify(raw)}`)
  const offset = Number(raw)
  if (offset === 0) return 0
  const fixed = /** @type {number[]} */ (Object.values(PORTS))
  const moved = fixed.map((p) => p + offset)
  const overlap = moved.filter((p) => fixed.includes(p))
  if (overlap.length) throw new Error(`PORTAL_PORT_OFFSET=${offset} gives ports that overlap the fixed set (${overlap.join(', ')}); use 20 or more`)
  const theirs = moved.filter((p) => NOT_OURS.includes(p))
  if (theirs.length) throw new Error(`PORTAL_PORT_OFFSET=${offset} lands on ${theirs.join(', ')}, which is not ours; pick another offset`)
  return offset
}

/**
 * A fixed port moved by the offset.
 * @param {number} port @param {Record<string, string | undefined>} [env]
 */
export function shifted(port, env = process.env) {
  return port + portOffset(env)
}

/** The port sets one `npm run gates` takes: a block of GATES_BLOCK from its offset (tooling task 1b, Codex #10). */
export const GATES_BLOCK = 200

/**
 * The two offsets `npm run gates` runs on: parity and the checks on PORTAL_PORT_OFFSET's set, the export comparison on
 * the set 100 above it, both allocated together and checked together (Codex #10: the exports' offset was an absolute
 * 100, so `PORTAL_PORT_OFFSET=100 npm run gates` put parity's new site and the exports both on 5284). The offset must be
 * a multiple of GATES_BLOCK, so two gates runs on different offsets (two worktrees) never share a port: each holds its
 * own block, offset to offset + 199. Throws on an offset that portOffset refuses, or on sets that meet.
 * @param {Record<string, string | undefined>} [env]
 * @returns {{ main: number, exports: number }}
 */
export function gatesPorts(env = process.env) {
  const main = portOffset(env)
  if (main % GATES_BLOCK !== 0) throw new Error(`npm run gates takes ports in blocks of ${GATES_BLOCK} (its jobs on PORTAL_PORT_OFFSET's set and the set 100 above it); PORTAL_PORT_OFFSET=${main} is not a multiple of ${GATES_BLOCK}: use 0, ${GATES_BLOCK}, ${2 * GATES_BLOCK}…`)
  const exports = portOffset({ PORTAL_PORT_OFFSET: String(main + 100) })
  const a = Object.values(PORTS).map((p) => p + main)
  const b = Object.values(PORTS).map((p) => p + exports)
  const met = a.filter((p) => b.includes(p))
  if (met.length) throw new Error(`the gates' two port sets meet on ${met.join(', ')}`)
  return { main, exports }
}
