// RNGD vs GPU where the two runs were sent differently (the user's rule, 23 Dec), on hand-made runs: which side
// throughput draws, where there is a multiple, what the ranking uses, and the caption's sentence and its room. The
// recorded runs of the six set are held to the page by explorer-pooling.mjs's `pair` part.
import { describe, expect, it } from 'vitest'
import { toPoint } from '../../data/point'
import type { LoadedRun, RunSummary } from '../../data/types'
import { batchBars, modelTiles } from './batches'
import { rank } from './rank'
import { pairRoom, pairSentence } from './sending'
import { readSummary, resolveSummary } from './state'
import { madeRun } from './summary.testing'
import { chartNotes, panelWords } from './words'

type Sent = 'rate' | 'none' | null
interface P { conc: number; isl?: number; sent: Sent; tps?: number; e2el?: number; ok?: boolean }
const file = (task: string, ps: readonly P[]): LoadedRun => ({
  details: { commands: Object.fromEntries(ps.flatMap((p) => (p.sent === null ? [] : [[`${p.isl ?? 512}/0#1/${p.conc}`, `vllm bench serve${p.sent === 'none' ? '' : ` --request-rate ${p.conc}`}`]]))) },
  points: ps.map((p) => toPoint({
    'Input Tokens': p.isl ?? 512, 'Output Tokens': 0, Concurrent: p.conc, 'Inputs per Request': 1, 'Total Throughput(tok/s)': task === 'rerank' ? 0 : (p.tps ?? 100), 'Sequence Throughput(seq/s)': (p.tps ?? 100) / 512,
    'Request Throughput(req/s)': (p.tps ?? 100) / 512, 'Median E2EL(s)': p.e2el ?? 0.1, 'P99 E2EL(s)': 0.2, active_s: 30, completed: 100, ok: p.ok ?? true,
  })),
})
const all = (sent: Sent, tps = 100, e2el = 0.1): P[] => [1, 4].map((conc) => ({ conc, sent, tps: tps * conc, e2el }))

function body(models: Record<string, { rngd: P[]; gpu: P[] }>, metric = 'etps', task = 'embedding', pick?: string, q?: string) {
  const runs: RunSummary[] = Object.keys(models).flatMap((m) => [['RNGD', 4], ['H100-80GB-HBM3', 1]].map(([hw, n]) => madeRun(`${hw}-${m}`, hw as string, n as number, { model: m, task, shapes: ['512/0#1', '2048/0#1'] })))
  const loaded = new Map(Object.entries(models).flatMap(([m, x]) => [[`RNGD-${m}`, file(task, x.rngd)] as const, [`H100-80GB-HBM3-${m}`, file(task, x.gpu)] as const]))
  const settings = { task, scen: '512/0#1', metric, show: 'all', gpu: 'hw:H100-80GB-HBM3', ...(pick ? { pick } : {}), ...(q ? { q } : {}) }
  const s = resolveSummary({ generated: '', runs }, {}, readSummary(settings), settings)
  const ranking = rank(s, loaded)
  if (!ranking) throw new Error('nothing ranked')
  expect(s.metric.id).toBe(metric)
  const tiles = modelTiles(ranking.rows, s.pick)
  const row = ranking.rows.find((x) => x.model === tiles.pick)
  if (!row) throw new Error('nothing picked')
  const said = row.mix && pairSentence(row, row.mix, s.metric.higher)
  return { s, ranking, tiles, row, loaded, bars: batchBars(s, row, loaded), said, room: pairRoom(s, loaded, ranking.ranked) }
}
const figures = (x: ReturnType<typeof body>) => x.bars.groups.map((g) => [g.conc, g.rngd !== null, g.gpu !== null, g.ratio !== null])

describe('RNGD at a set rate, the GPU as fast as it answered', () => {
  const m = { rngd: all('rate', 300), gpu: all('none', 100) }
  it('throughput draws RNGD alone, named in the legend’s place, with no multiple on the tile or a batch', () => {
    for (const metric of ['etps', 'erps']) {
      const x = body({ m }, metric)
      expect(x.bars.series.map((k) => k.id), metric).toEqual(['rngd'])
      expect([x.bars.keepLegend, figures(x)]).toEqual([true, [[1, true, false, false], [4, true, false, false]]])
      expect([x.row.ratio, x.row.single, x.tiles.items[0]?.figure]).toEqual([null, null, undefined])
      expect(x.said).toBe("H100 80GB HBM3 ×1 isn't drawn for m: RNGD ×4 was sent requests at a set rate, H100 80GB HBM3 ×1 as fast as it answered.")
    }
  })
  it('the line on the count the GPU lacks says that count is shown only where its bars are', () => {
    const missing = (metric: string) => { const x = body({ m }, metric); return chartNotes(x.s, x.row, x.said).missing }
    expect(missing('etps')).toBe('H100 80GB HBM3 has no ×4 run for this model with these settings.')
    expect(missing('e2el')).toBe('H100 80GB HBM3 has no ×4 run for this model with these settings; ×1 is shown.')
  })
  it('latency draws both, with no multiple, and says why', () => {
    const x = body({ m }, 'e2el')
    expect(x.bars.series.map((k) => k.id)).toEqual(['rngd', 'gpu'])
    expect(figures(x)).toEqual([[1, true, true, false], [4, true, true, false]])
    expect([x.row.ratio, x.tiles.items[0]?.figure]).toEqual([null, undefined])
    expect(x.said).toBe('For m, RNGD ×4 was sent requests at a set rate, H100 80GB HBM3 ×1 as fast as it answered, so there is no multiple.')
  })
  it('the model comes after every one with a multiple, whatever its values', () => {
    const slow = { rngd: all('rate', 10), gpu: all('rate', 100) }
    const x = body({ a: { rngd: all('rate', 9000), gpu: all('none', 1) }, slow })
    expect(x.ranking.rows.map((r) => [r.model, r.ratio === null])).toEqual([['slow', false], ['a', true]])
  })
  it('a saved pick of such a pair is shown while it is listed, else the first match; it is found and said to be unranked; the caption keeps its room (layout plan, task 3)', () => {
    const models = { mixed: { rngd: all('rate', 9000), gpu: all('none', 1) }, slow: { rngd: all('rate', 10), gpu: all('rate', 100) } }
    const saved = (q?: string) => body(models, 'etps', 'embedding', 'mixed', q)
    expect([saved().tiles.pick, saved().ranking.list.count]).toEqual(['mixed', '2 models, 1 unranked'])
    expect([saved('mix').tiles.pick, saved('mix').ranking.list.count]).toEqual(['mixed', '1 model matches, unranked'])
    expect(saved('mix').said).toBe(saved().said)
    expect([saved('slow').tiles.pick, saved('slow').said, saved('slow').ranking.list.count]).toEqual(['slow', undefined, '1 of 2 models matches'])
    for (const q of ['mix', 'slow']) expect(saved(q).room, q).toBe(saved().room)
  })
  it('Pairs / s on Rerank follows throughput', () => {
    expect(body({ m }, 'epairs', 'rerank').bars.series.map((k) => k.id)).toEqual(['rngd'])
  })
})

describe('a pair with points sent both ways', () => {
  const m = { rngd: [{ conc: 1, sent: 'rate' }, { conc: 4, sent: 'none', tps: 300 }] as P[], gpu: all('none', 100) }
  it('throughput draws the kind both have, and compares there', () => {
    const x = body({ m })
    expect(figures(x)).toEqual([[1, false, true, false], [4, true, true, true]])
    expect(x.row.ratio).toBeCloseTo(300 / 400, 12)
    expect(x.said).toBe('For m, only the points sent as fast as they were answered are drawn. RNGD ×4 was sent requests both ways.')
  })
  it('latency draws every point, with a multiple only where both were sent the same way', () => {
    const x = body({ m }, 'e2el')
    expect(figures(x)).toEqual([[1, true, true, false], [4, true, true, true]])
    expect(x.said).toBe('For m, RNGD ×4 was sent requests at a set rate at some points and as fast as it answered at others, H100 80GB HBM3 ×1 as fast as it answered. A batch has a multiple only where both were sent the same way.')
  })
})

describe('the sentence, for each way the two sides’ points can be sent', () => {
  const WAYS = ['R', 'N', 'U', 'RN', 'RU', 'NU', 'RNU']
  // Point by point from b1 up, which E2EL needs of both sides.
  const CONCS = [1, 4, 16]
  const sentAs = (ways: string): P[] => [...ways].map((w, i) => ({ conc: CONCS[i] as number, sent: w === 'R' ? 'rate' : w === 'N' ? 'none' : null }))
  const [A, B] = ['RNGD ×4', 'H100 80GB HBM3 ×1']
  const THOSE = { R: "For m, the points drawn are those sent at a set rate and those whose rate isn't recorded.", N: "For m, the points drawn are those sent as fast as they were answered and those whose rate isn't recorded." }
  const BOTH = 'at a set rate at some points and as fast as it answered at others'
  it.each([
    ['R', 'N', `${B} isn't drawn for m: ${A} was sent requests at a set rate, ${B} as fast as it answered.`],
    ['RU', 'N', `${B} isn't drawn for m: ${A} was sent requests at a set rate at some points, ${B} as fast as it answered. How some points of ${A} were sent isn't recorded.`],
    ['R', 'NU', `${THOSE.R} Some points of ${B} were sent as fast as it answered and aren't drawn. How some points of ${B} were sent isn't recorded.`],
    ['N', 'RU', `${THOSE.N} Some points of ${B} were sent at a set rate and aren't drawn. How some points of ${B} were sent isn't recorded.`],
    ['RU', 'NU', `${THOSE.R} Some points of ${B} were sent as fast as it answered and aren't drawn. How some points of ${A} and ${B} were sent isn't recorded.`],
    ['RN', 'N', `For m, only the points sent as fast as they were answered are drawn. ${A} was sent requests both ways.`],
    ['RN', 'RN', `For m, only the points sent at a set rate are drawn. ${A} and ${B} were sent requests both ways.`],
    ['RN', 'U', `${THOSE.R} ${A} was sent requests both ways. How ${B} was sent isn't recorded.`],
    ['U', 'RN', `${THOSE.R} ${B} was sent requests both ways. How ${A} was sent isn't recorded.`],
    ['RN', 'NU', `${THOSE.N} ${A} was sent requests both ways. How some points of ${B} were sent isn't recorded.`],
    ['RNU', 'N', `${THOSE.N} ${A} was sent requests both ways. How some points of ${A} were sent isn't recorded.`],
  ])('throughput, RNGD %s and the GPU %s', (a, b, want) => expect(body({ m: { rngd: sentAs(a), gpu: sentAs(b) } }).said).toBe(want))
  it.each([
    ['R', 'N', `For m, ${A} was sent requests at a set rate, ${B} as fast as it answered, so there is no multiple.`],
    ['RU', 'N', `For m, ${A} was sent requests at a set rate at some points, ${B} as fast as it answered, so there is no multiple. How some points of ${A} were sent isn't recorded.`],
    ['R', 'NU', `For m, ${A} was sent requests at a set rate, ${B} as fast as it answered at some points, so there is no multiple. How some points of ${B} were sent isn't recorded.`],
    ['RN', 'N', `For m, ${A} was sent requests ${BOTH}, ${B} as fast as it answered. A batch has a multiple only where both were sent the same way.`],
    ['RN', 'U', `For m, ${A} was sent requests ${BOTH}, so there is no multiple. How ${B} was sent isn't recorded.`],
    ['U', 'RN', `For m, ${B} was sent requests ${BOTH}, so there is no multiple. How ${A} was sent isn't recorded.`],
    ['RNU', 'N', `For m, ${A} was sent requests ${BOTH}, ${B} as fast as it answered. A batch has a multiple only where both are recorded as sent the same way. How some points of ${A} were sent isn't recorded.`],
  ])('latency, RNGD %s and the GPU %s', (a, b, want) => expect(body({ m: { rngd: sentAs(a), gpu: sentAs(b) } }, 'e2el').said).toBe(want))
  it.each(WAYS.flatMap((a) => WAYS.map((b) => [a, b] as const)))('RNGD %s and the GPU %s, on throughput and latency: true of every point drawn, and whole', (a, b) => {
    for (const metric of ['etps', 'e2el']) {
      const x = body({ m: { rngd: sentAs(a), gpu: sentAs(b) } }, metric)
      if (!(/R/.test(a + b) && /N/.test(a + b))) {
        expect(x.said, metric).toBeUndefined()
        continue
      }
      const text = x.said ?? ''
      expect(text, metric).toMatch(/^[A-Z].*\.$/)
      expect(text, metric).not.toMatch(/ {2}|\. (was|were|are) | (and|of|How) (was|were|\.)|, ,|undefined/)
      const drawn = { rngd: x.bars.groups.flatMap((g) => (g.rngd === null ? [] : [g.conc])), gpu: x.bars.groups.flatMap((g) => (g.gpu === null ? [] : [g.conc])) }
      for (const [side, name, ways] of [['rngd', A, a], ['gpu', B, b]] as const) {
        const some = new RegExp(`How some points of (.* and )?${name}( and .*)? were sent isn't recorded\\.`).test(text)
        expect([text.includes(`How ${name} was sent isn't recorded.`), some], `${metric} ${name}: what isn't recorded`).toEqual([ways === 'U', ways.length > 1 && ways.includes('U')])
        // "Only" is said where no point whose rate isn't recorded is drawn, and points left out are owned up to.
        if (metric === 'etps' && drawn[side].some((c) => ways[CONCS.indexOf(c)] === 'U')) expect(text, name).not.toContain('only')
        if (drawn[side].length && drawn[side].length < ways.length) expect(text, `${metric} ${name}: points left out`).toMatch(new RegExp(`Some points of ${name} were sent .* aren't drawn|${name}( and .*)? (was|were) sent requests both ways`))
      }
      if (text.includes('so there is no multiple')) expect(figures(x).some(([, , , k]) => k), metric).toBe(false)
    }
  })
})

describe('"How this is calculated": how the models are ranked', () => {
  const method = (x: ReturnType<typeof body>) => panelWords(x.s, x.ranking).method.join(' ')
  const RANKED = ' Ranked by the geometric mean of the per-batch multiples over the batches where both sides have a value above zero, or at '
  const EXCEPT = ' For a model whose two runs were sent requests differently, only the batches drawn on both sides and recorded as sent the same way count, and with none it has no multiple.'
  const [mixed, plain] = [{ rngd: all('rate'), gpu: all('none') }, { rngd: all('rate'), gpu: all('rate') }]
  it('with a mixed pair on the page, what its ranking uses, and that nothing stands in for it', () => {
    for (const metric of ['etps', 'erps', 'e2el', 'e2el99']) {
      expect(method(body({ mixed, plain }, metric)), metric).toContain(RANKED)
      expect(method(body({ mixed, plain }, metric)), metric).toMatch(new RegExp(`${EXCEPT.replace(/[.]/g, '\\.')}$`))
    }
  })
  it('without one, the words it had', () => {
    for (const metric of ['etps', 'e2el']) expect(method(body({ plain }, metric)), metric).toMatch(/ where there is no such batch; pick a model to see every batch\.$/)
  })
})

describe('what is no such pair', () => {
  it.each([
    ['both at a rate', all('rate'), all('rate')],
    ['both without one', all('none'), all('none')],
    ['the GPU’s rate not recorded', all('rate'), all(null)],
    ['the points sent the other way all failed', all('rate'), [...all('rate'), { conc: 16, sent: 'none', ok: false } as P]],
  ])('%s: both drawn, a multiple, no sentence', (_, rngd, gpu) => {
    const x = body({ m: { rngd, gpu } })
    expect([x.bars.series.length, x.row.mix, x.said, x.row.ratio]).toEqual([2, undefined, undefined, 1])
  })
})

describe('the sentence’s room', () => {
  const [mixed, plain] = [{ rngd: all('rate'), gpu: all('none') }, { rngd: all('rate'), gpu: all('rate') }]
  it('is the same whichever model is picked and whichever metric is shown, and holds the sentence', () => {
    const states = ['mixed', 'plain'].flatMap((pick) => ['etps', 'e2el'].map((metric) => body({ mixed, plain }, metric, 'embedding', pick)))
    expect(new Set(states.map((x) => x.room)).size).toBe(1)
    for (const x of states) expect((x.room ?? '').length).toBeGreaterThanOrEqual((x.said ?? '').length)
  })
  it('is kept at a shape that brings no such pair where another does, whose runs sent both ways bring the longest', () => {
    // At 2048 RNGD was sent both ways.
    const both = { rngd: [...all('rate'), { conc: 1, sent: 'rate', isl: 2048 }, { conc: 4, sent: 'none', isl: 2048 }] as P[], gpu: [...all('none'), { conc: 1, sent: 'none', isl: 2048 }, { conc: 4, sent: 'none', isl: 2048 }] as P[] }
    const x = body({ both })
    expect(x.room).toContain('at a set rate at some points and as fast as it answered at others')
    expect((x.room ?? '').length).toBeGreaterThan((x.said ?? '').length)
    const later = body({ later: { rngd: [...all('rate'), { conc: 1, sent: 'rate', isl: 2048 }], gpu: [...all('rate'), { conc: 1, sent: 'none', isl: 2048 }] } })
    expect([later.said, later.room !== undefined]).toEqual([undefined, true])
  })
  it('none where no shape brings such a pair, so the caption is as it was, nor on Text; no "·"', () => {
    expect(body({ plain }).room).toBeUndefined()
    const x = body({ mixed })
    expect(x.room).not.toContain('·')
    expect(pairRoom({ task: 'text', metric: x.s.metric }, x.loaded, x.ranking.rows)).toBeUndefined()
  })
  it('the caption’s own room is its longest at any shape, "Lower is better." included', () => {
    const { s, ranking } = body({ mixed })
    expect(panelWords(s, ranking).captionRoom).toBe(`${panelWords(s, ranking).caption.replace('512 input', '2048 input')} Lower is better.`)
  })
})
