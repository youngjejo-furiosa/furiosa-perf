// `npm run plant` end to end in a fake portal (scripts/fake-portal.mjs): the real plant.mjs, with stand-ins for the
// build and the site, and checks that are one line of node (tooling task 1b, findings #4 and #11).
import { existsSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { fakePortal, readIn, runIn } from './fake-portal.mjs'

/** @type {string[]} */
const made = []
afterEach(() => {
  for (const r of made.splice(0)) rmSync(r, { recursive: true, force: true })
})
const portal = () => {
  const root = fakePortal()
  made.push(root)
  return root
}
/** A page plant of src/app.tsx, with the check given as one line of node. @param {string} root @param {string} js */
const plant = (root, js) => runIn(root, 'plant.mjs', ['--name', 't', '--file', 'src/app.tsx', '--find', 'the page', '--put', 'the plant', '--bundle', 'the plant', '--', 'node', '-e', js])
const ORIGINAL = 'export const app = "the page"\n'
const T = 60_000

describe('plant in a fake portal', () => {
  it('control: a check that fails a verdict is red as planted (exit 0), and the file and site are put back', () => {
    const root = portal()
    const r = plant(root, "console.log('FAIL  the check: it saw the plant'); console.log('@@verdict ' + JSON.stringify({ status: 'FAIL', name: 'the check' })); process.exit(1)")
    expect(r.out).toMatch(/RED as planted/)
    expect(r.code).toBe(0)
    expect(readIn(root, 'src/app.tsx')).toBe(ORIGINAL)
    expect(readIn(root, '.local/site-new/index-A.js')).toBe(ORIGINAL)
  }, T)

  it('control: a check that passes with the plant in place stayed green (exit 1)', () => {
    const r = plant(portal(), "console.log('PASS  the check: fine')")
    expect(r.out).toMatch(/STAYED GREEN/)
    expect(r.code).toBe(1)
  }, T)

  it('#4 a check that cannot start is not red as planted', () => {
    const root = portal()
    const r = runIn(root, 'plant.mjs', ['--name', 't', '--file', 'src/app.tsx', '--find', 'the page', '--put', 'the plant', '--bundle', 'the plant', '--', 'no-such-command-1b'])
    expect(r.out).not.toMatch(/RED as planted/)
    expect(r.code).not.toBe(0)
    expect(r.code).not.toBe(1)
  }, T)

  it('#4 a check killed by a signal is not red as planted', () => {
    const r = plant(portal(), "process.kill(process.pid, 'SIGKILL')")
    expect(r.out).not.toMatch(/RED as planted/)
    expect(r.code).not.toBe(0)
  }, T)

  it('#4 a check that ends red without one failed verdict (a port taken, a crash) is not red as planted', () => {
    const r = plant(portal(), "console.error('Error: port 5187 is taken; is a server from an earlier run still up?'); process.exit(1)")
    expect(r.out).not.toMatch(/RED as planted/)
    expect(r.code).not.toBe(0)
  }, T)

  it('#4 parity\'s red counts: a DIFFERENT line with its identity (tooling task 2: every assertion prints one under CHECKS_VERDICT_IDS=1)', () => {
    const r = plant(portal(), "console.log('DIFFERENT  a fact\\n     old: 1\\n     new: 2'); if (process.env.CHECKS_VERDICT_IDS === '1') console.log('@@verdict ' + JSON.stringify({ status: 'FAIL', name: 'a fact' })); console.log('FAIL: 1 unexpected differences or page errors'); process.exit(1)")
    expect(r.out).toMatch(/RED as planted/)
    expect(r.code).toBe(0)
  }, T)

  it('#11 an edit made to the file during the run is kept, not overwritten, and the run says so (exit 4)', () => {
    const root = portal()
    const r = plant(root, "require('node:fs').appendFileSync('src/app.tsx', '// an edit made meanwhile\\n'); console.log('FAIL  the check: it saw the plant'); process.exit(1)")
    expect(readIn(root, 'src/app.tsx')).toMatch(/an edit made meanwhile/)
    expect(r.code).toBe(4)
    expect(existsSync(join(root, '.local/plants/t/original'))).toBe(true)
  }, T)

  it('#11 a refused plant whose clean rebuild fails exits 4, not 3', () => {
    const root = portal()
    // The build fails whatever the source holds: the plant is refused, and the site cannot be rebuilt clean either.
    writeFileSync(join(root, '.local/break-build'), '')
    const r = plant(root, "console.log('FAIL  never run')")
    expect(r.out).toMatch(/REFUSED/)
    expect(readIn(root, 'src/app.tsx')).toBe(ORIGINAL)
    expect(r.code).toBe(4)
  }, T)
})
