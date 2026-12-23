// Runs sent at a set rate beside runs sent without one (the user's rule, 23 Dec), on hand-made runs: which kind throughput
// draws, what is left out, the sentence under the chart, and the room each caption line and list row keeps. The
// reference runs are held to the served files in source.test.ts.
import { describe, expect, it } from 'vitest'
import { toPoint } from '../../data/point'
import type { LoadedRun, RunSummary, SiteIndex } from '../../data/types'
import { poolChart, poolChartFacts, poolLines } from './chart'
import { poolFiles } from './export'
import { drawnRates, everUndrawn, mixRoom, mixSentence, poolMix, undrawnRuns } from './mix'
import { poolRates } from './rate'
import { poolingView, readPooling, resolvePooling } from './state'
import { poolCaption, poolMethod } from './words'

const run = (id: string, hw: string, n: number, task: string, shapes: string[], date: string): RunSummary => ({
  id, kind: 'baseline', task, model: 'emb', model_id: 'org/emb', hw, n, layout: '', backend: hw === 'RNGD' ? 'furiosa-llm' : 'vllm', ver: hw === 'RNGD' ? '2026.5.0' : '0.12.0',
  date: `${date}T03:00:00+00:00`, flags: [], variant: '', source: '', num_points: 1, failed: 0, shapes,
})
type Sent = number | 'none' | null
interface P { conc: number; sent: Sent; isl?: number; batch?: number; ok?: boolean }
const file = (...ps: P[]): LoadedRun => ({
  details: { commands: Object.fromEntries(ps.flatMap((p) => (p.sent === null ? [] : [[`${p.isl ?? 512}/0#${p.batch ?? 1}/${p.conc}`, `vllm bench serve${p.sent === 'none' ? '' : ` --request-rate ${p.sent}`}`]]))) },
  points: ps.map((p, i) => toPoint({
    'Input Tokens': p.isl ?? 512, 'Output Tokens': 0, Concurrent: p.conc, 'Inputs per Request': p.batch ?? 1, 'Total Throughput(tok/s)': 1000 + i, 'Sequence Throughput(seq/s)': 10 + i,
    'Request Throughput(req/s)': 10 + i, 'Median E2EL(s)': 0.1, 'P99 E2EL(s)': 0.2, active_s: 30, completed: 100, ok: p.ok ?? true,
  })),
})
// Every concurrency sent one way.
const all = (sent: 'rate' | 'none' | null, more: Partial<P> = {}) => file(...[1, 4].map((conc) => ({ conc, sent: sent === 'rate' ? conc : sent, ...more })))
const view = (files: Record<string, LoadedRun>, settings: Record<string, string> = {}, task = 'embedding') => {
  const shapes = [...new Set(Object.values(files).flatMap((f) => f.points.map((p) => `${p.isl}/0#${p.batch}`)))]
  const runs = [
    run('r4', 'RNGD', 4, task, shapes, '2026-11-03'),
    run('r8', 'RNGD', 8, task, shapes, '2026-11-03'),
    run('h100', 'H100-80GB-HBM3', 1, task, shapes, '2026-11-03'),
    run('rtx', 'RTX-PRO-6000', 1, task, shapes, '2026-11-03'),
  ].filter((r) => files[r.id])
  const loaded = new Map(Object.entries(files))
  const s = resolvePooling({ generated: '', runs } as SiteIndex, readPooling({ task, view: 'runs', on: runs.map((r) => r.id).join('~'), y: 'tok', ...settings }))
  if (!s) throw new Error('no view')
  const v = poolingView(s, loaded)
  const mix = poolMix(v, loaded)
  return { v, loaded, mix, lines: poolLines(v, loaded), caption: poolCaption(v, poolLines(v, loaded), loaded, '') }
}
const ids = (x: ReturnType<typeof view>) => x.lines.map((l) => l.id)

describe('which kind throughput draws', () => {
  it('the first ticked RNGD run’s, wherever a GPU is in the list; with that kind unticked, the other', () => {
    const files = { r4: all('rate'), h100: all('none'), rtx: all('rate') }
    for (const y of ['tok', 'reqps']) expect(ids(view(files, { y })), y).toEqual(['r4', 'rtx'])
    expect(view(files).mix).toMatchObject({ kind: 'rated', rated: ['r4', 'rtx'], without: ['h100'], both: [], unknown: [] })
    expect(ids(view({ ...files, r4: all('none') }))).toEqual(['r4', 'h100'])
    expect(ids(view(files, { on: 'h100' }))).toEqual(['h100'])
  })
  it('with no RNGD run ticked, the first ticked run’s', () => {
    expect(ids(view({ h100: all('none'), rtx: all('rate') }))).toEqual(['h100'])
  })
  it('an RNGD run with no point there, or only failed ones, doesn’t choose', () => {
    expect(ids(view({ r4: all('rate', { isl: 8192 }), r8: all('none'), rtx: all('rate') }))).toEqual(['r4', 'r8'])
    expect(view({ r4: all('rate', { ok: false }), h100: all('none') }).mix).toBeUndefined()
  })
  it('latency and Run duration draw both', () => {
    for (const y of ['e2el50', 'e2el99', 'duration']) expect(ids(view({ r4: all('rate'), h100: all('none') }, { y })), y).toEqual(['r4', 'h100'])
  })
  it('Pairs / s on Rerank follows throughput', () => {
    const files = { r4: all('none', { batch: 10 }), h100: all('rate', { batch: 10 }) }
    expect(ids(view(files, { y: 'seq' }, 'rerank'))).toEqual(['r4'])
    expect(ids(view(files, { y: 'e2el50' }, 'rerank'))).toEqual(['r4', 'h100'])
  })
  it('a run whose rate isn’t recorded makes no mix by itself, and is drawn on one', () => {
    expect(view({ r4: all('rate'), rtx: all(null) }).mix).toBeUndefined()
    expect(ids(view({ r4: all('rate'), h100: all('none'), rtx: all(null) }))).toEqual(['r4', 'rtx'])
    // It doesn't choose the kind either.
    expect(view({ r4: all(null), h100: all('none'), rtx: all('rate') }).mix?.kind).toBe('none')
  })
  it('of a run sent both ways, only its points of the kind drawn; all of them on latency', () => {
    const files = { r4: all('rate'), r8: file({ conc: 1, sent: 1 }, { conc: 4, sent: 4 }, { conc: 16, sent: 'none' }) }
    expect(view(files).lines.map((l) => l.points.map((p) => p[0]))).toEqual([[1, 4], [1, 4]])
    expect(view(files, { y: 'e2el50' }).lines.map((l) => l.points.map((p) => p[0]))).toEqual([[1, 4], [1, 4, 16]])
  })
})

describe('the sentence under the chart', () => {
  const said = (files: Record<string, LoadedRun>, y = 'tok') => view(files, { y }).caption.sent
  it('throughput: the kind drawn and whose it is, then who was sent the other way', () => {
    expect(said({ r4: all('rate'), h100: all('none') })).toBe('Drawn: the runs sent at a set rate, as RNGD ×4 was. H100 80GB HBM3 ×1 was sent requests as fast as it answered.')
    expect(said({ r4: all('rate'), h100: all('none'), rtx: all('none') })).toBe('Drawn: the runs sent at a set rate, as RNGD ×4 was. H100 80GB HBM3 ×1 and RTX PRO 6000 ×1 were sent requests as fast as they answered.')
    expect(said({ r4: all('none'), h100: all('rate') })).toBe('Drawn: the runs sent requests as fast as they answered, as RNGD ×4 was. H100 80GB HBM3 ×1 was sent requests at a set rate.')
  })
  it('latency: who was sent which way', () => {
    expect(said({ r4: all('rate'), h100: all('none') }, 'e2el50')).toBe('RNGD ×4 was sent requests at a set rate, H100 80GB HBM3 ×1 as fast as it answered.')
  })
  it('a run sent both ways', () => {
    const both = file({ conc: 1, sent: 1 }, { conc: 4, sent: 'none' })
    expect(said({ r4: all('rate'), r8: both })).toBe('Drawn: the runs sent at a set rate, as RNGD ×4 was. The other points of RNGD ×8 were sent as fast as it answered.')
    expect(said({ r8: both })).toBe('Drawn: the points sent at a set rate. The other points of RNGD ×8 were sent as fast as it answered.')
    expect(said({ r8: both }, 'e2el50')).toBe('RNGD ×8 was sent requests at a set rate at some points and as fast as it answered at others.')
  })
  it('a run whose rate isn’t recorded is said to be so, on either', () => {
    const files = { r4: all('rate'), h100: all('none'), rtx: all(null) }
    for (const y of ['tok', 'e2el50']) expect(said(files, y), y).toMatch(/ How RTX PRO 6000 ×1 was sent isn't recorded\.$/)
  })
  it('a name that holds a comma is closed by one', () => {
    const { v, mix } = view({ r4: all('rate'), h100: all('none') })
    const twin = { ...v.drawn[0]!, id: 'r4b', date: '2026-11-08T03:00:00+00:00' }
    expect(mixSentence({ drawn: [v.drawn[0]!, twin, v.drawn[1]!] }, mix!, true)).toContain('as RNGD ×4, measured 3 Nov 2026, was.')
  })
  it('a dated name is closed by a comma wherever it is a subject', () => {
    const { v, mix } = view({ r4: all('rate'), h100: all('none') })
    const dated = (id: string, day: string) => ({ ...v.drawn[0]!, id, date: `2026-11-${day}T03:00:00+00:00` })
    const drawn = [dated('r4', '03'), dated('r4b', '08'), v.drawn[1]!]
    const m = { ...mix!, rated: ['r4b'], without: ['h100'], both: [] as string[], unknown: ['r4'], undrawn: new Set<string>() }
    const of = (more: Partial<typeof m>, higher: boolean) => mixSentence({ drawn }, { ...m, ...more }, higher)
    expect(of({}, false)).toBe("RNGD ×4, measured 8 Nov 2026, was sent requests at a set rate, H100 80GB HBM3 ×1 as fast as it answered. How RNGD ×4, measured 3 Nov 2026, was sent isn't recorded.")
    expect(of({ rated: ['h100'], without: ['r4', 'r4b'], unknown: [] }, false)).toBe('H100 80GB HBM3 ×1 was sent requests at a set rate, RNGD ×4, measured 3 Nov 2026, and RNGD ×4, measured 8 Nov 2026, as fast as they answered.')
    expect(of({ both: ['r4'], unknown: [] }, false)).toContain('RNGD ×4, measured 3 Nov 2026, was sent requests at a set rate at some points')
    expect(of({ both: ['r4b'], unknown: [], undrawn: new Set(['r4']) }, true)).toMatch(/RNGD ×4, measured 3 Nov 2026, was sent requests as fast as it answered\. The other points of RNGD ×4, measured 8 Nov 2026, were sent/)
  })
  // Each side's points sent every way there is: at a set rate (R), without one (N), not recorded (U).
  const WAYS = ['R', 'N', 'U', 'RN', 'RU', 'NU', 'RNU']
  const sentAs = (ways: string) => file(...[...ways].map((w) => ({ conc: { R: 1, N: 4, U: 16 }[w] as number, sent: w === 'R' ? 1 : w === 'N' ? ('none' as const) : null })))
  const [A, B] = ['RNGD ×4', 'H100 80GB HBM3 ×1']
  const GRID = WAYS.flatMap((a) => WAYS.map((b) => [a, b] as const)).filter(([a, b]) => /R/.test(a + b) && /N/.test(a + b))
  it.each([
    ['R', 'N', `Drawn: the runs sent at a set rate, as ${A} was. ${B} was sent requests as fast as it answered.`],
    ['RU', 'N', `Drawn: the points sent at a set rate and those whose rate isn't recorded. ${B} was sent requests as fast as it answered. How some points of ${A} were sent isn't recorded.`],
    ['R', 'NU', `Drawn: the runs sent at a set rate, as ${A} was, and points whose rate isn't recorded. Some points of ${B} were sent as fast as it answered and aren't drawn. How some points of ${B} were sent isn't recorded.`],
    ['N', 'RU', `Drawn: the runs sent requests as fast as they answered, as ${A} was, and points whose rate isn't recorded. Some points of ${B} were sent at a set rate and aren't drawn. How some points of ${B} were sent isn't recorded.`],
    ['NU', 'R', `Drawn: the points sent as fast as they were answered and those whose rate isn't recorded. ${B} was sent requests at a set rate. How some points of ${A} were sent isn't recorded.`],
    ['RU', 'NU', `Drawn: the points sent at a set rate and those whose rate isn't recorded. Some points of ${B} were sent as fast as it answered and aren't drawn. How some points of ${A} and ${B} were sent isn't recorded.`],
    ['RN', 'U', `Drawn: the points sent at a set rate and those whose rate isn't recorded. The other points of ${A} were sent as fast as it answered. How ${B} was sent isn't recorded.`],
    ['RNU', 'N', `Drawn: the points sent at a set rate and those whose rate isn't recorded. ${B} was sent requests as fast as it answered. Some points of ${A} were sent as fast as it answered and aren't drawn. How some points of ${A} were sent isn't recorded.`],
    ['U', 'RN', `Drawn: the points sent at a set rate and those whose rate isn't recorded. The other points of ${B} were sent as fast as it answered. How ${A} was sent isn't recorded.`],
  ])('throughput, RNGD %s and the GPU %s', (a, b, want) => expect(said({ r4: sentAs(a), h100: sentAs(b) })).toBe(want))
  it.each([
    ['R', 'N', `${A} was sent requests at a set rate, ${B} as fast as it answered.`],
    ['RU', 'N', `${B} was sent requests as fast as it answered. ${A} was sent requests at a set rate at some points. How some points of ${A} were sent isn't recorded.`],
    ['R', 'NU', `${A} was sent requests at a set rate. ${B} was sent requests as fast as it answered at some points. How some points of ${B} were sent isn't recorded.`],
    ['RU', 'NU', `${A} was sent requests at a set rate at some points. ${B} was sent requests as fast as it answered at some points. How some points of ${A} and ${B} were sent isn't recorded.`],
    ['RN', 'U', `${A} was sent requests at a set rate at some points and as fast as it answered at others. How ${B} was sent isn't recorded.`],
    ['RNU', 'N', `${B} was sent requests as fast as it answered. ${A} was sent requests at a set rate at some points and as fast as it answered at others. How some points of ${A} were sent isn't recorded.`],
  ])('latency, RNGD %s and the GPU %s', (a, b, want) => expect(said({ r4: sentAs(a), h100: sentAs(b) }, 'e2el50')).toBe(want))
  it.each(GRID)('RNGD %s and the GPU %s, on throughput and latency: true of every point, and whole', (a, b) => {
    for (const y of ['tok', 'e2el50']) {
      const x = view({ r4: sentAs(a), h100: sentAs(b) }, { y })
      const text = x.caption.sent ?? ''
      const drawn = new Map(x.lines.map((l) => [l.id, l.points.length]))
      expect(text, y).toMatch(/^[A-Z].*\.$/)
      expect(text, y).not.toMatch(/ {2}|\. (was|were|are) | (and|of|How) (was|were|\.)|undefined|\bonly\b/)
      for (const [id, name, ways] of [['r4', A, a], ['h100', B, b]] as const) {
        const whole = text.includes(`How ${name} was sent isn't recorded.`)
        const some = new RegExp(`How some points of (.* and )?${name}( and .*)? were sent isn't recorded\\.`).test(text)
        expect([whole, some], `${y} ${name}: what isn't recorded`).toEqual([ways === 'U', ways.length > 1 && ways.includes('U')])
        const left = ways.length - (drawn.get(id) ?? 0)
        if (left && drawn.get(id)) expect(text, `${y} ${name}: points left out`).toMatch(new RegExp(`(The other|Some) points of ([^.]* and )?${name}( and [^.]*)? were sent`))
        else expect(text, `${y} ${name}: none left out`).not.toMatch(new RegExp(`(The other|Some) points of ([^.]* and )?${name}( and [^.]*)? were sent`))
        // Said of the whole run only where it is so of every point.
        if (ways.length > 1) expect(text, `${y} ${name}`).not.toMatch(new RegExp(`${name} (was sent requests )?(at a set rate|as fast as it answered)(,|\\.)`))
      }
      if (y === 'tok') expect(/^Drawn: .*(whose rate isn't recorded)\. /.test(text), 'the points with no recorded rate, drawn too').toBe(/U/.test(a + b))
    }
  })
  it('two runs with every point of one kind recorded, a third with none: the third is said to be drawn', () => {
    expect(said({ r4: all('rate'), h100: all('none'), rtx: all(null) })).toBe(`Drawn: the runs sent at a set rate, as ${A} was, and points whose rate isn't recorded. ${B} was sent requests as fast as it answered. How RTX PRO 6000 ×1 was sent isn't recorded.`)
  })
  it('none where nothing is mixed; never a "·"', () => {
    expect(said({ r4: all('rate'), h100: all('rate') })).toBeUndefined()
    expect(said({ r4: all('rate'), h100: all('none') })).not.toContain('·')
  })
})

describe('the caption, the list, the note and the files', () => {
  // Mixed at 512, one text; not at 512, sixteen texts.
  const files = { r4: file({ conc: 1, sent: 1 }, { conc: 1, sent: 'none', batch: 16 }), h100: file({ conc: 1, sent: 'none' }, { conc: 1, sent: 'none', batch: 16 }) }
  it('the caption names the runs drawn, and keeps room for every one, and for the longest sentence, at a place with no mix too', () => {
    const [mixed, plain] = [view(files), view(files, { batch: '16' })]
    expect(mixed.caption.runs.map((r) => r.id)).toEqual(['r4'])
    expect(plain.caption.runs.map((r) => r.id)).toEqual(['r4', 'h100'])
    expect([plain.mix, plain.caption.sent]).toEqual([undefined, undefined])
    expect(mixed.caption.runsRoom).toBe('RNGD ×4, furiosa-llm 2026.5.0; H100 80GB HBM3 ×1, vLLM 0.12.0. Failed points are left off the lines.')
    for (const x of [mixed, plain]) expect([x.caption.runsRoom, x.caption.sentRoom]).toEqual([mixed.caption.runsRoom, mixed.caption.sent])
    expect([mixed.caption.sentRoomHere, plain.caption.sentRoomHere]).toEqual([mixed.caption.sent, undefined])
  })
  it('no room where no place mixes: the caption is as it was', () => {
    const { caption, v, loaded } = view({ r4: all('rate'), h100: all('rate') })
    expect([caption.runsRoom, caption.sentRoom, caption.colourRoom, mixRoom(v, loaded)]).toEqual([undefined, undefined, undefined, undefined])
  })
  it('the list: the runs left out now, on throughput alone; those left out somewhere, on any metric, request or length', () => {
    for (const [settings, now] of [[{}, ['h100']], [{ y: 'e2el50' }, []], [{ batch: '16' }, []]] as const) {
      const { v, loaded, mix } = view(files, settings as Record<string, string>)
      expect([[...undrawnRuns(v, mix)], [...everUndrawn(v, loaded)]]).toEqual([now, ['h100']])
    }
  })
  it('"How this is calculated" describes the kind throughput draws; neither where latency draws both', () => {
    const note = (y: string, kind: 'rate' | 'none') => {
      const { v, loaded, mix } = view({ r4: all(kind), h100: all(kind === 'rate' ? 'none' : 'rate') }, { y })
      return poolMethod(v, drawnRates(v, loaded, mix)).join(' ')
    }
    expect(note('tok', 'rate')).toMatch(/also the RPS sent.*falls below the RPS sent/)
    expect(note('tok', 'none')).toContain('The next request is sent as soon as one returns.')
    expect(note('e2el50', 'rate')).not.toMatch(/RPS sent|as soon as one returns/)
  })
  it('a picture names the runs drawn and carries the sentence; the facts say which kind and who is left out', () => {
    const { v, loaded, lines, mix, caption } = view(files)
    const { picture } = poolFiles(v, loaded, '', { files: 'ready', refreshing: false })
    expect(picture.text.notes[0]).toBe(caption.sent)
    expect(picture.text.lines[2]).not.toContain('H100')
    const facts = poolChartFacts(v, lines, poolChart(v, lines, loaded), poolRates(v, loaded), mix)
    expect([facts.mix, facts.series.map((x) => x.run)]).toEqual([{ kind: 'rated', by: 'r4', undrawn: ['h100'] }, ['r4']])
  })
})
