// The five parity suites and the three lanes they run in (tooling task 2; process speed plan, change 4). Pure: nothing
// here opens a browser or a port. scripts/parity.mjs runs the suites (`--only` takes a list of them); scripts/
// parity-lanes.mjs runs the lanes side by side, each on its own port set, and holds the rule "a full run runs every
// suite" across them.

/** The suites, in the order a serial `npm run parity` runs them and its last line names them. */
export const PARITY_SUITES = Object.freeze(['run-details', 'explorer', 'summary', 'data', 'releases'])

/**
 * The lanes: Data alone (the long pole, about 5 minutes), Explorer alone, then Run details, RNGD vs GPU and Releases
 * (main and six) one after another. Each lane is one `parity.mjs --only <its suites>` process.
 */
export const PARITY_LANES = Object.freeze([Object.freeze(['data']), Object.freeze(['explorer']), Object.freeze(['run-details', 'summary', 'releases'])])

/**
 * The step between lanes' port sets. Lane i (from 0) runs on the offset base + LANE_STEP × (i + 1): never on the base
 * set itself, which the checks use in `npm run gates`, and never on the fixed set when the base is 0, where the saved
 * records were made. A port that leaks into a compared value then differs from the saved record (the guard the speed
 * plan names: "the port in a compared value").
 */
export const LANE_STEP = 200

/** @param {number} base the run's own offset (PORTAL_PORT_OFFSET) @param {number} lane from 0 */
export const laneOffset = (base, lane) => base + LANE_STEP * (lane + 1)

/** The line parity.mjs prints for each suite it ran, with what its last line says of it. @param {string} suite @param {string} text */
export const suiteLine = (suite, text) => `@@parity-suite ${JSON.stringify({ suite, text })}`

const SUITE_LINE = /^@@parity-suite (\{.*\})$/

/**
 * The suites a parity run said it ran, in its order, with their texts.
 * @param {readonly string[]} lines
 * @returns {{ suite: string, text: string }[]}
 */
export function suitesRun(lines) {
  return lines.map((l) => SUITE_LINE.exec(l.trim())).filter((m) => m !== null).map((m) => JSON.parse(/** @type {string} */ (m[1])))
}

/**
 * What is wrong with a lane plan: a suite in no lane or in two, a name that is no suite, an empty lane, a lane on the
 * base offset (where a port in a compared value would equal the saved record's).
 * @param {readonly (readonly string[])[]} lanes @param {readonly number[]} offsets each lane's offset @param {number} base
 * @returns {string[]}
 */
export function parityLanesProblems(lanes, offsets, base) {
  /** @type {string[]} */
  const out = []
  /** @type {Map<string, number>} */
  const seen = new Map()
  for (const lane of lanes) for (const s of lane) seen.set(s, (seen.get(s) ?? 0) + 1)
  for (const s of PARITY_SUITES) {
    const n = seen.get(s) ?? 0
    if (n === 0) out.push(`${s} is in no lane`)
    else if (n > 1) out.push(`${s} is in ${n} lanes`)
  }
  for (const s of seen.keys()) if (!PARITY_SUITES.includes(s)) out.push(`${s} is in a lane but is no suite`)
  lanes.forEach((lane, i) => {
    if (!lane.length) out.push(`lane ${i + 1} is empty`)
  })
  offsets.forEach((o, i) => {
    if (o === base || o === 0) out.push(`lane ${i + 1} runs on offset ${o}, the ${o === 0 ? 'fixed set the records were saved on' : "run's own set"}`)
    if (offsets.indexOf(o) !== i) out.push(`lane ${i + 1} shares offset ${o} with lane ${offsets.indexOf(o) + 1}`)
  })
  return out
}

/**
 * A full run's last line, from the lanes' suite lines, in the serial run's order: the line a serial `npm run parity`
 * prints when it passes. Null when a suite is missing or said twice.
 * @param {readonly { suite: string, text: string }[]} said
 */
export function fullPassLine(said) {
  const texts = PARITY_SUITES.map((s) => said.filter((x) => x.suite === s))
  if (texts.some((t) => t.length !== 1)) return null
  return `PASS: no unexpected difference on ${texts.map((t) => t[0]?.text).join(', ')}`
}
