// Parity in lanes (tooling task 2; process speed plan, change 4): the lane plan's rules, and the lanes wrapper end to
// end in a fake portal (scripts/fake-portal.mjs), where each lane runs the parity stand-in.
import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { calls, fakePortal, runIn } from './fake-portal.mjs'
import { fullPassLine, laneOffset, LANE_STEP, PARITY_LANES, PARITY_SUITES, parityLanesProblems, suitesRun, suiteLine } from './parity-suites.mjs'

describe('the lane plan', () => {
  const offsets = (/** @type {number} */ base, /** @type {number} */ n = 3) => Array.from({ length: n }, (_, i) => laneOffset(base, i))

  it("the plan holds every suite once, in three lanes, Data and Explorer each alone, on sets 200 apart above the run's", () => {
    expect(PARITY_LANES).toEqual([['data'], ['explorer'], ['run-details', 'summary', 'releases']])
    expect(parityLanesProblems(PARITY_LANES, offsets(0), 0)).toEqual([])
    expect(offsets(0)).toEqual([200, 400, 600])
    expect(offsets(800)).toEqual([1000, 1200, 1400])
    expect(LANE_STEP).toBe(200)
  })

  it('a suite left out of every lane, or in two, or a lane that is no suite, or empty, is named', () => {
    expect(parityLanesProblems([['data'], ['explorer'], ['run-details', 'releases']], offsets(0), 0)).toEqual(['summary is in no lane'])
    expect(parityLanesProblems([['data'], ['explorer', 'data'], ['run-details', 'summary', 'releases']], offsets(0), 0)).toEqual(['data is in 2 lanes'])
    expect(parityLanesProblems([['data'], ['explorer', 'scroll'], ['run-details', 'summary', 'releases']], offsets(0), 0)).toEqual(['scroll is in a lane but is no suite'])
    expect(parityLanesProblems([['data'], [], ['explorer', 'run-details', 'summary', 'releases']], offsets(0), 0)).toEqual(['lane 2 is empty'])
  })

  it('a lane on the fixed set (where the records were saved, so a port in a value would not show) or on a shared set is named', () => {
    expect(parityLanesProblems(PARITY_LANES, [0, 400, 600], 0)).toEqual(['lane 1 runs on offset 0, the fixed set the records were saved on'])
    expect(parityLanesProblems(PARITY_LANES, [800, 1200, 1400], 800)).toEqual(["lane 1 runs on offset 800, the run's own set"])
    expect(parityLanesProblems(PARITY_LANES, [200, 200, 600], 0)).toEqual(['lane 2 shares offset 200 with lane 1'])
  })

  it("a full run's last line is the serial run's, in the serial order, from the lanes' suite lines; a suite missing or twice gives none", () => {
    const said = suitesRun([suiteLine('data', '37 of 37 Data links (58770 facts)'), 'same  x', suiteLine('explorer', 'Explorer'), `  ${suiteLine('run-details', '39 Run details links')}`, suiteLine('summary', 'RNGD vs GPU'), suiteLine('releases', '116 Releases links (6004 facts)')])
    expect(said.map((x) => x.suite)).toEqual(['data', 'explorer', 'run-details', 'summary', 'releases'])
    expect(fullPassLine(said)).toBe('PASS: no unexpected difference on 39 Run details links, Explorer, RNGD vs GPU, 37 of 37 Data links (58770 facts), 116 Releases links (6004 facts)')
    expect(fullPassLine(said.filter((x) => x.suite !== 'summary'))).toBeNull()
    expect(fullPassLine([...said, { suite: 'data', text: 'again' }])).toBeNull()
    expect(PARITY_SUITES).toEqual(['run-details', 'explorer', 'summary', 'data', 'releases'])
  })
})

describe('parity-lanes.mjs in a fake portal', () => {
  /** @type {string[]} */
  const made = []
  afterEach(() => {
    for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true })
  })
  const portal = (/** @type {Record<string, unknown>} */ scenario = {}) => {
    const root = fakePortal(scenario)
    made.push(root)
    return root
  }
  const lastLine = (/** @type {string} */ out) => out.trim().split('\n').at(-1) ?? ''
  const T = 60_000

  it('control: every lane passes and the last line is the full run\'s, in the serial order', () => {
    const root = portal()
    const r = runIn(root, 'parity-lanes.mjs')
    expect(r.code).toBe(0)
    expect(lastLine(r.out)).toBe('PASS: no unexpected difference on run-details (stand-in), explorer (stand-in), summary (stand-in), data (stand-in), releases (stand-in)')
    expect(calls(root, 'parity').map((c) => [c.argv.join(' '), c.env.PORTAL_PORT_OFFSET]).sort()).toEqual([
      ['--only data', '200'],
      ['--only explorer', '400'],
      ['--only run-details,summary,releases', '600'],
    ])
  }, T)

  it('a lane that leaves out a suite it was asked for fails, on a single lane and in a full run, by name', () => {
    const root = portal({ parity: { drop: ['summary'] } })
    const one = runIn(root, 'parity-lanes.mjs', ['--lane', '3'])
    expect(one.code).toBe(1)
    expect(one.out).toMatch(/FAIL {2}parity lanes: lane 3 ran the suites planned for it: planned run-details, summary, releases; ran run-details, releases/)
    const all = runIn(root, 'parity-lanes.mjs')
    expect(all.code).toBe(1)
    expect(all.out).toMatch(/FAIL {2}parity lanes: a full run runs every suite: summary ran 0 times/)
    expect(lastLine(all.out)).toMatch(/^FAIL:/)
  }, T)

  it('a failed guard prints its identity under CHECKS_VERDICT_IDS=1, so a planted run reads it as red', () => {
    const root = portal({ parity: { drop: ['summary'] } })
    const r = runIn(root, 'parity-lanes.mjs', ['--lane', '3'], { CHECKS_VERDICT_IDS: '1' })
    expect(r.out).toMatch(/^@@verdict \{"status":"FAIL","name":"parity lanes: lane 3 ran the suites planned for it"\}$/m)
  }, T)

  it('a lane red on its own comparison fails the lanes, and its record is the one gates compare', () => {
    const r = runIn(portal({ parity: { records: { 'data-facts': 'a link compared twice, another never\n' } } }), 'parity-lanes.mjs')
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/FAIL {2}parity lanes: lane 1 passed/)
  }, T)

  it('a lane longer than a pipe holds (64 KiB) is printed whole, and the verdicts after it reach a reader through a pipe', () => {
    const r = runIn(portal({ parity: { drop: ['summary'], noise: 300_000 } }), 'parity-lanes.mjs', ['--lane', '3'], { CHECKS_VERDICT_IDS: '1' })
    expect(r.out.length).toBeGreaterThan(300_000)
    expect(r.out).toMatch(/^@@verdict \{"status":"FAIL","name":"parity lanes: lane 3 ran the suites planned for it"\}$/m)
    expect(lastLine(r.out)).toBe('FAIL: lane 3 or its guards failed')
  }, T)

  it('PARITY_RECORD_SAVE is refused: records are saved from a serial run only', () => {
    const root = portal()
    const r = runIn(root, 'parity-lanes.mjs', [], { PARITY_RECORD_SAVE: '1' })
    expect(r.code).toBe(1)
    expect(calls(root, 'parity')).toEqual([])
  }, T)
})
