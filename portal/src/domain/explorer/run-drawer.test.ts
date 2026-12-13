import { describe, expect, it } from 'vitest'
import { pointsAt, toPoint, type LoadedRun, type RawPoint, type RunSummary } from '../../data'
import { D_LINKS, dloaded, drawerLink, drun } from '../explorer-drawer.testing'
import { P_LOADED, R_INDEX } from '../explorer-picks.testing'
import { formatNumber } from '../format'
import { AXES, METRICS, type MetricContext } from '../metrics'
import { num } from '../numbers'
import { serverPower } from '../server-power'
import { buildBatches } from './batches'
import { buildRunDrawer, drawerRunNames } from './run-drawer'

// The run drawer's rules (D46; Codex 7): which batch it shows, its numbers, its head lines, the command of the batch
// shown, and the Run details link. Expected commands come from the old Run details page (task 1's facts).

const CTX: MetricContext = { serverPower: serverPower({}), scale: 'measured' }
const CTX_8: MetricContext = { serverPower: serverPower({}), scale: '8card' }
const byName = (part: string) => {
  const l = drawerLink(part)
  return { link: l, run: drun(l.id), loaded: dloaded(l.id) }
}
const gemmaRngd = byName('RNGD run at b32')
const gemmaRtx = byName('no batch selected')
const commands = byName('b64 has numbers but no recorded command')
const noCommands = byName('a run with no recorded command at any batch')
const failedReason = byName('a failed batch with a reason')
const failedNoReason = byName('a failed batch with no reason')
const changedOption = byName('the changed-option run')
const older = byName('the older of two measurements')
const legacy = byName('a run from before the results tree')

const build = (x: { run: RunSummary; loaded: LoadedRun; link: { scen: string } }, selected?: number, ctx = CTX) =>
  buildRunDrawer(x.run, x.loaded, x.link.scen, selected, ctx)

// A made-up run of one shape, 1024/1024, with the given batches and commands.
const point = (conc: number, extra: RawPoint = {}) =>
  toPoint({ 'Input Tokens': 1024, 'Output Tokens': 1024, Concurrent: conc, 'Output Throughput(tok/s)': 100 * conc, ...extra })
const madeRun: RunSummary = { ...gemmaRngd.run, shapes: ['1024/1024'] }
const cmd = (conc: number) => `vllm bench serve --model m --max-concurrency ${conc} --num-prompts 16`

describe('buildRunDrawer: the batch shown (D46; Codex 7)', () => {
  it('a selected batch the run measured: that batch, no note', () => {
    const d = build(gemmaRngd, 32)
    expect(d.batch).toBe(32)
    expect(d.note).toBeUndefined()
    expect(d.numbers?.conc).toBe(32)
  })

  it('a selected batch the run lacks: the batch Run details would show (the first with a command), and a note', () => {
    const d = build(byName('a batch the run lacks'), 512)
    expect(d.batch).toBe(1)
    expect(d.note).toBe('This run has no b512; b1 is shown.')
    expect(d.numbers?.conc).toBe(1)
  })

  it('no batch selected: the first with a recorded command, no note', () => {
    const d = build(gemmaRtx, undefined)
    expect(d.batch).toBe(1)
    expect(d.note).toBeUndefined()
  })

  it('no batch selected and the first batches recorded no command: the first that has one, not the first batch', () => {
    const loaded: LoadedRun = {
      points: [point(1), point(2), point(4)],
      details: { commands: { '1024/1024/2': cmd(2), '1024/1024/4': cmd(4) } },
    }
    const d = buildRunDrawer(madeRun, loaded, '1024/1024', undefined, CTX)
    expect(d.batch).toBe(2)
    expect(d.previous).toBe(1)
    expect(d.command?.conc).toBe('2')
  })

  it('a selected batch with numbers but no command: that batch, its numbers, and no command (not b1’s)', () => {
    const d = build(commands, 64)
    expect(d.batch).toBe(64)
    expect(d.note).toBeUndefined()
    expect(d.numbers?.conc).toBe(64)
    expect(d.command).toBeNull()
    // Run details' own fallback is untouched: its full page shows b1's command for b=64 (run.js:61).
    expect(d.method.picked?.conc).toBe('1')
  })

  it('a run with no recorded command at any batch, none selected: the first batch measured, the stepper at its start', () => {
    const d = build(noCommands, undefined)
    expect(d.batches).toEqual([1, 2, 4, 8, 16, 32, 64])
    expect(d.batch).toBe(1)
    expect(d.previous).toBeUndefined()
    expect(d.next).toBe(2)
    expect(d.command).toBeNull()
    expect(d.note).toBeUndefined()
    expect(d.numbers?.conc).toBe(1)
  })

  it('the same run, a selected batch it has: that batch; one it lacks: the first batch, and the note', () => {
    expect(build(noCommands, 16).batch).toBe(16)
    const d = build(noCommands, 512)
    expect(d.batch).toBe(1)
    expect(d.note).toBe('This run has no b512; b1 is shown.')
  })

  it('a run with no batch at the shape: nothing shown, no numbers, no command', () => {
    const d = buildRunDrawer(madeRun, { points: [], details: {} }, '1024/1024', 32, CTX)
    expect(d.batches).toEqual([])
    expect(d.batch).toBeUndefined()
    expect(d.numbers).toBeUndefined()
    expect(d.command).toBeNull()
    expect(d.previous).toBeUndefined()
    expect(d.next).toBeUndefined()
    expect(d.details).toEqual({ id: madeRun.id, scen: '1024/1024' })
  })
})

describe('buildRunDrawer: the command of the batch shown is the one stored for its exact shape and batch (Codex 7)', () => {
  for (const l of D_LINKS) {
    it(l.name, () => {
      const d = buildRunDrawer(drun(l.id), dloaded(l.id), l.scen, l.asked ?? undefined, CTX)
      if (l.asked !== null && d.batch === l.asked) {
        // The batch asked is the batch shown: its command is the old page's exact-key command, null where none.
        expect(d.command?.command ?? null).toBe(l.exact?.command ?? null)
      } else {
        // The batch shown is the fallback, which is the one the old page shows too.
        expect(d.batch).toBe(l.picked ?? l.batches[0]?.conc)
        expect(d.command?.command ?? null).toBe(l.pickedCommand)
      }
      if (d.command) expect(d.command.conc).toBe(String(d.batch))
    })
  }
})

describe('buildRunDrawer: Run details’ full-page fallback, separately (Codex 7)', () => {
  for (const l of D_LINKS) {
    it(l.name, () => {
      const d = buildRunDrawer(drun(l.id), dloaded(l.id), l.scen, l.asked ?? undefined, CTX)
      // The method is slice 1's, at the batch shown; its own pick follows Run details' rule, as the old page.
      const m = d.method
      expect(m.shape).toBe(l.scen)
      expect(m.server?.command ?? null).toBe(l.serverCopy)
      expect(m.server?.flags ?? []).toEqual(l.flags)
      expect(m.environment.map(([key, v]) => ({ key, value: v !== null && typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v) }))).toEqual(
        l.environment,
      )
      // Its pick is the full page's: the batch asked if it has a command, else the first that has one (run.js:61).
      expect(m.picked?.conc ?? null).toBe(l.picked === null ? null : String(l.picked))
      expect(m.picked?.command ?? null).toBe(l.pickedCommand)
    })
  }

  it('b=64 on the full page: b1’s command, while the drawer shows b64 with none', () => {
    const l = commands.link
    expect(l.picked).toBe(1)
    const d = build(commands, 64)
    expect(d.details).toEqual({ id: l.id, scen: '1024/1024', b: '64' })
    expect(d.method.picked).toEqual({ conc: '1', command: l.pickedCommand })
    expect(d.command).toBeNull()
  })
})

describe('buildRunDrawer: the numbers equal the Batches cells', () => {
  // Every built metric's cell for this run at this batch, as Batches would write it, and TPS / User as the chart reads it.
  const cells = (run: RunSummary, loaded: LoadedRun, shape: string, conc: number, ctx: MetricContext) => {
    const shown = [{ run, points: pointsAt(loaded.points, shape) }]
    return METRICS.filter((m) => m.built).map((m) => {
      const row = buildBatches(shown, m, false, 20, ctx).rows.find((r) => r.conc === conc)
      const cell = row?.cells[0]
      return cell?.kind === 'value' ? cell.text : cell?.kind ?? 'none'
    })
  }
  const tpsUser = (loaded: LoadedRun, shape: string, conc: number) =>
    formatNumber(AXES.tps_user.value(pointsAt(loaded.points, shape).find((p) => num(p.conc) === conc)!))

  it('on every drawer link, at the batch shown, for every metric', () => {
    for (const l of D_LINKS) {
      const run = drun(l.id)
      const loaded = dloaded(l.id)
      const d = buildRunDrawer(run, loaded, l.scen, l.asked ?? undefined, CTX)
      const n = d.numbers!
      const want = cells(run, loaded, l.scen, n.conc, CTX)
      if (n.failed) expect(want.every((c) => c === 'failed'), l.name).toBe(true)
      else expect(n.rows.map((r) => r.text), l.name).toEqual([tpsUser(loaded, l.scen, n.conc), ...want])
    }
  })

  it('on every run of the Pick runs… and Across releases samples, at every batch, measured and per 8-card server', () => {
    let compared = 0
    for (const [id, loaded] of P_LOADED) {
      const run = R_INDEX.runs.find((r) => r.id === id)!
      for (const shape of run.shapes) {
        for (const p of pointsAt(loaded.points, shape)) {
          for (const ctx of [CTX, CTX_8]) {
            const d = buildRunDrawer(run, loaded, shape, num(p.conc), ctx)
            const want = cells(run, loaded, shape, num(p.conc), ctx)
            if (!p.ok) expect(d.numbers?.failed).toBeDefined()
            else expect(d.numbers?.rows.map((r) => r.text)).toEqual([tpsUser(loaded, shape, num(p.conc)), ...want])
            compared++
          }
        }
      }
    }
    expect(compared).toBeGreaterThan(400)
  })

  it('the labels: TPS / User, then every built metric in the list’s order, a latency or power with its unit', () => {
    expect(build(gemmaRngd, 32).numbers?.rows.map((r) => r.label)).toEqual([
      'TPS / User',
      'TPS per kW',
      'Output TPS / W',
      'Output TPS',
      'Total TPS',
      'TTFT p50 (s)',
      'TTFT p99 (s)',
      'TPOT p50 (ms)',
      'TPOT p99 (ms)',
      'Power (W)',
    ])
  })

  it('per 8-card server, a total is scaled as Batches scales it, and named so (D56)', () => {
    const at = (ctx: MetricContext, label: string) => build(gemmaRngd, 32, ctx).numbers!.rows.find((r) => r.label === label)?.text
    expect(at(CTX, 'Output TPS')).toBeDefined()
    expect(at(CTX_8, 'Output TPS · per 8-card server')).toBeDefined()
    expect(at(CTX_8, 'Output TPS · per 8-card server')).not.toBe(at(CTX, 'Output TPS'))
    expect(build(gemmaRngd, 32, CTX_8).numbers!.rows.map((r) => r.label)).toEqual([
      'TPS / User', 'TPS per kW', 'Output TPS / W', 'Output TPS · per 8-card server', 'Total TPS · per 8-card server',
      'TTFT p50 (s)', 'TTFT p99 (s)', 'TPOT p50 (ms)', 'TPOT p99 (ms)', 'Power (W) · per 8-card server',
    ])
  })
})

describe('buildRunDrawer: a failed batch', () => {
  it('with a reason: failed, the reason, no values', () => {
    const n = build(failedReason, 64).numbers!
    expect(n.conc).toBe(64)
    expect(n.failed).toEqual({ reason: 'more than 5% of requests failed' })
    expect(n.rows).toEqual([])
  })

  it('with no reason: failed, the reason undefined', () => {
    const n = build(failedNoReason, 64).numbers!
    expect(n.failed).toEqual({ reason: undefined })
    expect(n.rows).toEqual([])
  })

  it('a batch that did not fail has no failure', () => {
    expect(build(failedReason, 32).numbers?.failed).toBeUndefined()
  })
})

describe('buildRunDrawer: the stepper', () => {
  it('this run’s batches at the shape, in order, failed ones included', () => {
    expect(build(failedReason, 64).batches).toEqual([1, 2, 4, 8, 16, 32, 64])
    expect(build(legacy, 1).batches).toEqual([1, 4])
  })

  it('previous and next at the first batch, in the middle, and at the last', () => {
    expect(build(gemmaRngd, 1)).toMatchObject({ previous: undefined, next: 2 })
    expect(build(gemmaRngd, 32)).toMatchObject({ previous: 16, next: 64 })
    expect(build(gemmaRngd, 256)).toMatchObject({ previous: 128, next: undefined })
  })

  it('one batch only: neither', () => {
    const d = buildRunDrawer(madeRun, { points: [point(8)], details: {} }, '1024/1024', undefined, CTX)
    expect(d).toMatchObject({ batches: [8], batch: 8, previous: undefined, next: undefined })
  })
})

describe('buildRunDrawer: the head', () => {
  it('title: hardware × count, backend and version; then model · task · shape; then kind, measured, batches', () => {
    const d = build(gemmaRngd, 32)
    expect(d.run).toBe(gemmaRngd.run)
    expect(d.title).toBe('RNGD ×4 · furiosa-llm 2026.4.0')
    expect(d.lines).toEqual(['gemma-4-31B-it-FP8-block · Text · 1024/1024', 'baseline · measured 3 Nov 2026 03:00 UTC · 9 batches, none failed'])
  })

  it('a layout and a changed server option are in the title', () => {
    expect(build(changedOption, 32).title).toBe('RNGD ×4 tp2-dp2 · furiosa-llm 2026.4.0 · max-num-seqs=64')
  })

  it('an older measurement: the same title, told apart by its measured date and time', () => {
    expect(build(older, 32).title).toBe('RNGD ×4 · furiosa-llm 2026.4.0')
    expect(build(older, 32).lines[1]).toBe('baseline · measured 10 Nov 2026 03:00 UTC · 7 batches, none failed')
  })

  it('a GPU and its backend; failed batches counted', () => {
    const d = build(failedReason, 64)
    expect(d.title).toBe('RTX PRO 6000 ×4 · vLLM 0.12.0')
    expect(d.lines[1]).toBe('baseline · measured 25 Nov 2026 03:00 UTC · 7 batches, 1 failed')
  })

  it('a shape that is not the run’s first; one batch; no date', () => {
    expect(build(legacy, 1).lines).toEqual(['legacy · Text · 128/128', 'baseline · measured 8 Jul 2026 04:53 UTC · 2 batches, 1 failed'])
    const one = buildRunDrawer({ ...madeRun, date: null }, { points: [point(8)], details: {} }, '1024/1024', undefined, CTX)
    expect(one.lines[1]).toBe('baseline · no date recorded · 1 batch, none failed')
  })
})

describe('buildRunDrawer: the Run details link', () => {
  it('the run, Explorer’s shape and the batch shown', () => {
    expect(build(gemmaRngd, 32).details).toEqual({ id: gemmaRngd.run.id, scen: '1024/1024', b: '32' })
    expect(build(legacy, 1).details).toEqual({ id: legacy.run.id, scen: '128/128', b: '1' })
  })

  it('the batch shown, not the batch asked, when the run lacks it', () => {
    expect(build(byName('a batch the run lacks'), 512).details.b).toBe('1')
  })
})

// Slice 3 task 9: the run switcher's names (D46 item 2): each run of the chart by its drawer title (backend, version and
// any changed option), plus whatever else tells it from the other runs on the chart (the measured day, as Batches does).
describe('drawerRunNames', () => {
  it('names each run as the drawer title does when nothing else is needed', () => {
    expect(drawerRunNames([gemmaRngd.run, gemmaRtx.run])).toEqual([
      'RNGD ×4 · furiosa-llm 2026.4.0',
      'RTX PRO 6000 ×2 · vLLM 0.12.0',
    ])
    expect(drawerRunNames([gemmaRngd.run])[0]).toBe(build(gemmaRngd, 32).title)
    expect(drawerRunNames([changedOption.run])[0]).toBe(build(changedOption, 32).title)
  })

  it('tells apart two measurements of one run by their measured day', () => {
    const newer = R_INDEX.runs.find((r) => r.id === 'RNGD_4_furiosa-llm_2026.4.0--baseline--text--s3-picks--202611240300')
    if (!newer) throw new Error('no newer s3-picks run')
    const names = drawerRunNames([older.run, newer])
    expect(new Set(names).size).toBe(2)
    expect(names[0]).toMatch(/^RNGD ×4 · furiosa-llm 2026\.4\.0 · measured 10 Nov 2026/)
    expect(names[1]).toMatch(/^RNGD ×4 · furiosa-llm 2026\.4\.0 · measured 24 Nov 2026/)
  })
})
