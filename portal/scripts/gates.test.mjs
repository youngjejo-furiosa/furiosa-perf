// `npm run gates` end to end in a fake portal (scripts/fake-portal.mjs): the real gates.mjs, with stand-ins for the
// slow jobs, so each way the Codex review of tooling task 1 found for the gates to pass where the serial gates would
// fail is a test of a few seconds (tooling task 1b, findings #1, #2, #5, #6, #7, #10, #12).
import { rmSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { calls, EXPORT_FILES, fakePortal, readIn, RECORDS, runIn, SAVED_VERDICTS } from './fake-portal.mjs'

/** @type {string[]} */
const made = []
const portal = (/** @type {Record<string, unknown>} */ scenario = {}) => {
  const root = fakePortal(scenario)
  made.push(root)
  return root
}
afterEach(() => {
  for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true })
})
const gates = (/** @type {string} */ root, /** @type {string[]} */ args = [], /** @type {Record<string, string>} */ env = {}) => runIn(root, 'gates.mjs', args, env)
const lastLine = (/** @type {string} */ out) => out.trim().split('\n').at(-1) ?? ''
const T = 60_000

describe('gates in a fake portal', () => {
  it('passes a clean run (the control every test below departs from)', () => {
    const root = portal()
    const r = gates(root)
    expect(lastLine(r.out)).toMatch(/^GATES PASS/)
    expect(r.code).toBe(0)
  }, T)

  it('#1 under PARITY_RECORD_SAVE=1 it never passes, runs nothing, and the saved records stay as they were', () => {
    // A change that drops a comparison: Run details' record comes out shorter, and parity under save mode accepts it.
    const root = portal({ parity: { records: { 'run-details-facts': 'one comparison fewer\n' } } })
    const before = RECORDS.map((x) => readIn(root, `.local/parity/${x}.txt`))
    const r = gates(root, [], { PARITY_RECORD_SAVE: '1' })
    expect(RECORDS.map((x) => readIn(root, `.local/parity/${x}.txt`))).toEqual(before)
    expect(r.code).not.toBe(0)
    expect(r.out).toMatch(/PARITY_RECORD_SAVE/)
    expect(calls(root, 'parity')).toEqual([])
  }, T)

  it('#2 under CHECKS_VERDICTS_SAVE=1 with --checks serial it never passes, runs nothing, and the saved verdict list stays', () => {
    // A check removed: the run's list is one line shorter, and the serial run under save mode would make it the saved one.
    const root = portal({ checks: { list: SAVED_VERDICTS.slice(0, -1) } })
    const r = gates(root, ['--checks', 'serial'], { CHECKS_VERDICTS_SAVE: '1' })
    expect(readIn(root, '.local/checks/verdicts.txt')).toBe(SAVED_VERDICTS.join('\n') + '\n')
    expect(r.code).not.toBe(0)
    expect(r.out).toMatch(/CHECKS_VERDICTS_SAVE/)
    expect(calls(root, 'checks')).toEqual([])
  }, T)

  it('#5 a source file changed while the jobs run fails the gates: the site served is not the tree on disk', () => {
    const root = portal({ parity: { during: [{ file: 'src/shell/focus.ts', append: 'export const regression = 1\n' }] } })
    const r = gates(root)
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/GATES FAIL/)
    expect(r.out).toMatch(/src\/shell\/focus\.ts/)
  }, T)

  it('#5 a source file deleted while the jobs run fails the gates', () => {
    const root = portal({ checks: { during: [{ file: 'src/shell/focus.ts', remove: true }] } })
    const r = gates(root)
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/src\/shell\/focus\.ts/)
  }, T)

  it('#5 a site file replaced while the jobs run (a concurrent rebuild) fails the gates', () => {
    const root = portal({ exports: { during: [{ file: '.local/site-new/index-A.js', write: 'another build\n' }] } })
    const r = gates(root)
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/GATES FAIL/)
    expect(r.out).toMatch(/site-new/)
  }, T)

  it("#6 a record this run did not write, left equal by another run during it, fails the gates", () => {
    // Parity stops writing Run details' latest record; another run on other ports writes an equal one meanwhile.
    const root = portal({ parity: { skip: ['run-details-facts'], during: [{ file: '.local/parity/run-details-facts.latest.txt', copyFrom: '.local/parity/run-details-facts.txt' }] } })
    const r = gates(root)
    expect(r.code).not.toBe(0)
    expect(r.out).toMatch(/FAIL {2}record Run details/)
  }, T)

  it('#6 a future-dated latest record left from before the run fails the gates', () => {
    const root = portal({ parity: { skip: ['run-details-facts'] } })
    const latest = join(root, '.local/parity/run-details-facts.latest.txt')
    writeFileSync(latest, readIn(root, '.local/parity/run-details-facts.txt'))
    const tomorrow = new Date(Date.now() + 86_400_000)
    utimesSync(latest, tomorrow, tomorrow)
    const r = gates(root)
    expect(r.code).not.toBe(0)
    expect(r.out).toMatch(/FAIL {2}record Run details/)
  }, T)

  it('#6 a verdict list this run did not write, left equal by another run during it, fails the gates', () => {
    // The checks stop writing their list; another run writes an equal one to the shared path meanwhile.
    const root = portal({ checks: { skipWrite: true }, parity: { during: [{ file: '.local/checks/verdicts.latest.txt', copyFrom: '.local/checks/verdicts.txt' }] } })
    const r = gates(root)
    expect(r.code).not.toBe(0)
    expect(r.out).toMatch(/FAIL {2}verdict list/)
  }, T)

  it('#6 a saved record replaced during the run (a save from elsewhere) fails it: the run compares with its copy, and says the saved file changed', () => {
    // Another run saves a reduced record while this one runs, and parity here matches the reduced one.
    const root = portal({ parity: { records: { 'run-details-facts': 'one comparison fewer\n' }, during: [{ file: '.local/parity/run-details-facts.txt', write: 'one comparison fewer\n' }] } })
    const r = gates(root)
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/FAIL {2}record Run details: 1 lines differ/)
    expect(r.out).toMatch(/FAIL {2}saved files changed during the run.*Run details/)
  }, T)

  it('#7 a rerun alone that skips the failed check is no false alarm: the gates fail', () => {
    const failing = {
      list: [...SAVED_VERDICTS.slice(0, 1), 'browser-checks\tFAIL\texplorer-views (scripts/explorer-views.mjs)', 'explorer-views\tPASS\tviews a', 'explorer-views\tFAIL\tviews b'],
      lines: ['  | FAIL  views b: classic gutter 0', 'FAIL  explorer-views (scripts/explorer-views.mjs): 1 PASS, 1 FAIL, 0 SKIP, exit 1'],
      last: '1 FAILED',
      exit: 1,
    }
    // Alone, classic Chrome does not start: the failed check prints SKIP, the rest pass, and the run exits 0.
    const skipping = {
      list: ['browser-checks\tPASS\texplorer-views (scripts/explorer-views.mjs)', 'explorer-views\tPASS\tviews a', 'explorer-views\tSKIP\tviews b'],
      lines: ['  | PASS  views a: ok', '  | SKIP  views b: classic scroll bars could not be forced', 'PASS  explorer-views (scripts/explorer-views.mjs): 1 PASS, 0 FAIL, 1 SKIP, exit 0'],
      last: 'NO FAILURES, BUT 1 SKIPPED (not checked, not passed):',
      exit: 0,
    }
    const root = portal({ checks: { runs: [failing, skipping] } })
    const r = gates(root)
    expect(calls(root, 'checks').map((c) => c.argv)).toEqual([['--lanes'], ['explorer-views']])
    expect(r.out).not.toMatch(/FALSE ALARM/)
    expect(r.code).toBe(1)
  }, T)

  it('#7 control: a rerun alone that passes every check it failed is a false alarm (exit 2)', () => {
    const failing = {
      list: [...SAVED_VERDICTS.slice(0, 1), 'browser-checks\tFAIL\texplorer-views (scripts/explorer-views.mjs)', 'explorer-views\tPASS\tviews a', 'explorer-views\tFAIL\tviews b'],
      lines: ['FAIL  explorer-views (scripts/explorer-views.mjs): 1 PASS, 1 FAIL, 0 SKIP, exit 1'],
      last: '1 FAILED',
      exit: 1,
    }
    const passing = {
      list: ['browser-checks\tPASS\texplorer-views (scripts/explorer-views.mjs)', 'explorer-views\tPASS\tviews a', 'explorer-views\tPASS\tviews b'],
      lines: ['PASS  explorer-views (scripts/explorer-views.mjs): 2 PASS, 0 FAIL, 0 SKIP, exit 0'],
    }
    const root = portal({ checks: { runs: [failing, passing] } })
    const r = gates(root)
    expect(lastLine(r.out)).toMatch(/^FALSE ALARM/)
    expect(r.code).toBe(2)
  }, T)

  it('#10 under PORTAL_PORT_OFFSET the exports and the parity lanes never share a port set with each other or the checks', () => {
    for (const offset of ['0', '800']) {
      const root = portal()
      const r = gates(root, [], { PORTAL_PORT_OFFSET: offset })
      expect(lastLine(r.out), offset).toMatch(/^GATES PASS/)
      const sets = [...calls(root, 'parity'), ...calls(root, 'checks'), ...calls(root, 'exports')].map((c) => Number(c.env.PORTAL_PORT_OFFSET ?? 0))
      // Three lanes, the checks and the exports: five sets. Each spans 5181 to 5187: two offsets less than 7 apart share a port.
      expect(sets.length, offset).toBe(5)
      sets.forEach((a, i) => sets.slice(i + 1).forEach((b) => expect(Math.abs(a - b), `offset ${offset}: ${sets.join(', ')}`).toBeGreaterThanOrEqual(7)))
    }
  }, T)

  it('tooling 2: a parity lane that leaves out a suite fails the gates, by the lanes\' rule and by the missing record', () => {
    const r = gates(portal({ parity: { drop: ['summary'] } }))
    expect(r.code).toBe(1)
    expect(r.out).toMatch(/a full run runs every suite: summary ran 0 times/)
    expect(r.out).toMatch(/FAIL {2}record RNGD vs GPU/)
  }, T)

  it('#12 an export comparison that reaches only part of the baseline fails, whatever the exporter says', () => {
    const root = portal({ exports: { only: EXPORT_FILES.slice(0, 1) } })
    const r = gates(root)
    expect(r.out).toMatch(/FAIL {2}exports/)
    expect(r.code).toBe(1)
  }, T)
})
