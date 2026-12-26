// The Releases grid (slice 6, plan task 4; D132-D138, D143): rows and values, steps each against the release it is
// taken against, Total, order, Show, the band classes and their glyphs, the counts row and the heads. Expected values:
// on every reference link of both sets, the order and Show the old page worked out (task 1's reader, through
// releases.sample.json; every other fact of those links is held to the source data in source.test.ts, 21 Dec); for
// made-up indexes, the old page's own code run on them (old-viewer.testing.ts), and the rules where the portal differs
// on purpose, each said where it is.
import { describe, expect, it } from 'vitest'
import { decodeRunFile } from '../../data/point'
import type { LoadedRun, RunFile, RunSummary } from '../../data/types'
import { num } from '../numbers'
import type { RunMetric } from '../run-metrics'
import { madeFile, madeIndex, madeRun, type MadeSite } from '../summary/summary.testing'
import { releaseGrid, shortRelease, type ReleaseGrid } from './grid'
import type { OldReleases } from '../old-viewer.testing'
import { LINKS, loadedFor, mixedRows, oldOnFiles, oldOnReference, oldState, SETS, settingsOf, withoutTopN, type OldGrid, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases, type ReleasesScenario } from './state'

const near = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

// Every fact of the old grid against the new one: a list of what differs, and how many facts were compared.
// The facts of the old grid the source data cannot settle against the new one: the order before and after Show, and
// how many rows were ranked and shown. Each row's model, count, releases, values, bounds, texts, steps, Total,
// the heads, the counts row and the rows measured once are held to the source data instead (source.test.ts, 21 Dec).
// A list of what differs, and how many facts were compared.
// The rows of a layout other than the default, which the old page had none of, and the old rows that mixed layouts are
// left out on both sides (`mixed`): the old pages mix layouts.
function compareGrid(old: OldGrid, now: ReleaseGrid, mixed: ReadonlySet<string>): { counted: number; found: string[] } {
  const found: string[] = []
  let counted = 0
  const same = (fact: string, a: unknown, b: unknown) => {
    counted++
    if (JSON.stringify(a) !== JSON.stringify(b)) found.push(`${fact}: old ${JSON.stringify(a)}, new ${JSON.stringify(b)}`)
  }
  const theirs = (keys: readonly string[]) => keys.filter((k) => !mixed.has(k))
  const ours = (rows: ReleaseGrid['rows']) => rows.filter((r) => !r.layout && !mixed.has(r.key)).map((r) => r.key)
  same('order before Show', theirs(old.order.before), ours(now.ranked))
  same('order after Show', theirs(old.order.after), ours(now.rows))
  const out = (keys: readonly string[]) => keys.length - theirs(keys).length
  same('total and shown', [old.total - out(old.order.before), old.shown - out(old.order.after)], [ours(now.ranked).length, ours(now.rows).length])
  return { counted, found }
}

const resolveLink = (l: ReleasesLink) => resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(l.settings), l.settings)
const gridOf = (l: ReleasesLink) => {
  const s = resolveLink(l)
  return { s, grid: releaseGrid(s, loadedFor(l.set, s.toLoad)) }
}
const FEATURED_HIDES_ALL = 'D143, D149 (8): rows are ranked and the featured list hides them all; the old page said no model was measured'
const NOT_MEASURED = 'Codex on layout task 3, #6: with a metric read at the SLO, the SLO can leave a measured model out; the old page blamed the measuring'
// The line for a selection that leaves nothing to list, in the check's own words.
const lackingAt = (l: ReleasesLink, who = 'RNGD model') => {
  const s = resolveLink(l)
  const at = [s.dev.applied === 'all' ? '' : `×${s.dev.applied}`, ['tpkw', 'rack', 'users'].includes(s.metric.id) ? `${s.slo} tok/s per user` : ''].filter((x) => x !== '')
  return `With these settings, no ${who} has a result on two or more releases${s.dev.applied === 'all' ? ' with the same device count' : ''}${at.length ? ` at ${at.join(' and ')}` : ''}.`
}
const GRID_LINKS = LINKS.filter((l) => l.facts.grid !== null)

describe('every reference link of both sets: the grid\'s order and Show equal the old page\'s', () => {
  it('reads every link but the one where the old page failed', () => {
    expect(GRID_LINKS.length).toBe(LINKS.length - 1)
    expect(LINKS.filter((l) => l.facts.grid === null).map((l) => l.name)).toEqual(['metric constructor {old-fails}'])
  })
  for (const link of GRID_LINKS) {
    it(`${link.set}: ${link.name}`, () => {
      const { grid } = gridOf(link)
      const old = withoutTopN(link).facts.grid as OldGrid
      const { counted, found } = compareGrid(old, grid, mixedRows(withoutTopN(link)))
      expect(counted).toBeGreaterThan(0)
      expect(found).toEqual([])
      // The empty line: the old one, but where Show's featured list hides every ranked row (D143).
      if (old.total > 0 && old.shown === 0) {
        expect(old.empty, FEATURED_HIDES_ALL).toBe('No RNGD model was measured on two or more releases for this selection.')
        expect(grid.empty).toBe(lackingAt(link, 'featured model'))
      } else if (old.empty === 'No RNGD model was measured on two or more releases for this selection.') expect(grid.empty, NOT_MEASURED).toBe(lackingAt(link))
      else expect(grid.empty ?? null).toBe(old.empty)
    })
  }
})

describe('the comparison covers the gate\'s cases', () => {
  const all = GRID_LINKS.map((l) => ({ link: l, ...gridOf(l), ...compareGrid(withoutTopN(l).facts.grid as OldGrid, gridOf(l).grid, mixedRows(withoutTopN(l))) }))
  it('compares a fixed number of facts (a skipped link or fact changes it)', () => {
    expect(all.reduce((n, x) => n + x.counted, 0)).toBe(COUNTED)
  })
  it('what the comparison leaves out is one model, whose old row went from tp2-dp2 on 2.0 to the default on 4.0, and its tp2-dp2 row', () => {
    const mixed = new Set(all.flatMap((x) => [...mixedRows(withoutTopN(x.link))]))
    const layouts = new Set(all.flatMap((x) => x.grid.ranked.filter((r) => r.layout).map((r) => r.key)))
    expect([[...mixed], [...layouts]]).toEqual([['s3-releases-layout|4'], ['s3-releases-layout|4|tp2-dp2']])
  })
  it('the featured list hiding every ranked row is seen, and only the empty line differs there', () => {
    expect(all.filter((x) => x.grid.ranked.length > 0 && x.grid.rows.length === 0).map((x) => x.link.name).length).toBeGreaterThan(0)
  })
  it('Codex #7: a per-batch step read at the last of two records of a batch, and a Total not the product of the steps', () => {
    const l = LINKS.find((x) => x.name === 'six: tps, batches') as ReleasesLink
    const row = gridOf(l).grid.ranked.find((r) => r.key === 's6-batches|8')
    expect(row).toBeDefined()
    const product = [...(row?.cells.values() ?? [])].reduce((p, c) => p * (c.step?.k ?? 1), 1)
    expect(near(product, row?.total.k ?? NaN)).toBe(false)
  })
})
// The number of facts compared over every grid link (see the test above); set from a run, changed only with a reason.
// 29119 until the source-data checks (21 Dec) took over every fact but the four compareGrid kept: 115 links × 4, 460.
// Three a link since layout plan task 3 took "more" away.
const COUNTED = 345

describe('builder question 4: the old releases.js runs in Node and reproduces the page the reader read', () => {
  // Before made-up indexes rely on it: on every link, the old code in Node (old-viewer.testing.ts) at the old address
  // gives what task 1's reader captured from the page in the browser. Numbers within 1e-9 (Chrome and Node may differ in
  // a geometric mean's last digit).
  for (const link of LINKS) {
    it(`${link.set}: ${link.name}`, async () => {
      const settings = settingsOf(link.old)
      if (link.tags.oldFails) {
        await expect(oldOnReference(link.set, settings)).rejects.toThrow('M.f is not a function')
        return
      }
      const old = await oldOnReference(link.set, settings)
      const g = link.facts.grid as OldGrid
      expect(old.loaded).toEqual(link.facts.loaded)
      expect(old.ranked?.map((r) => r.key) ?? []).toEqual(g.order.before)
      expect(old.shown?.map((r) => r.key) ?? []).toEqual(g.order.after)
      for (const r of g.ranked) {
        const x = old.ranked?.find((o) => o.key === r.key)
        expect(near(x?.total ?? NaN, r.total.value), r.key).toBe(true)
        for (const s of r.steps) expect(near(x?.steps[s.version] ?? NaN, s.value), `${r.key} ${s.version}`).toBe(true)
      }
      if (old.html.includes('class="heat"')) expect(old.heads.map((h) => h.text.replace(/ ▼$/, ''))).toEqual(g.heads.map((h) => h.short))
      expect(old.more).toBe(g.more?.text ?? null)
      expect(old.empty).toBe(g.empty)
    })
  }
})

// ---- made-up indexes -------------------------------------------------------------------------------------------------
// A made-up metric with one value per run, read as the largest output of the run's points at the shape, so a cell's
// value is set by hand: higher is better (or not, for the lower-is-better grid, Codex #3). Bounds where `ge` is asked.
type Made = RunMetric & { old: { label: string; higher: boolean; f: (pts: { out: number }[]) => { v: number; ge: boolean } | null } }
function made(higher: boolean, ge = false): Made {
  return {
    id: 'tpkw',
    label: 'Made-up',
    higher,
    uses: { slo: false, rack: false, serverPower: false },
    value: (points) => (points.length ? { v: Math.max(...points.map((p) => num(p.out))), ge } : null),
    words: () => ({ title: 'Made-up', how: '' }),
    // The same metric in the old page's terms (common.js:189-247), added to its list as `made`.
    old: { label: 'Made-up', higher, f: (pts) => (pts.length ? { v: Math.max(...pts.map((p) => p.out)), ge } : null) },
  }
}
// A run of model `model` at ×n on version `ver`, with the value `v` (its one point's output).
interface Cell {
  id: string
  model: string
  n?: number
  ver: string
  v: number
  extra?: Partial<RunSummary>
}
function siteOf(cells: readonly Cell[], featured: MadeSite['featured'] = {}): MadeSite {
  const runs = cells.map((c) => madeRun(c.id, 'RNGD', c.n ?? 4, { model: c.model, ver: c.ver, ...c.extra }))
  return { runs, files: Object.fromEntries(cells.map((c) => [c.id, madeFile([{ conc: 1, out: c.v }])])), featured }
}
// Every made-up site a test below draws a grid on is kept, and the last test compares each with the old page's own code
// on the same site: so every made-up case is held to the old rules, but for what it names as differing on purpose.
type Except = { heads?: boolean; rows?: boolean; empty?: boolean }
const DRAWN: { test: string; site: MadeSite; settings: Record<string, string>; metric: Made | null; except: Except }[] = []
function gridOn(site: MadeSite, settings: Record<string, string> = {}, metric: Made | null = made(true), except: Except = {}): { s: ReleasesScenario; grid: ReleaseGrid } {
  DRAWN.push({ test: expect.getState().currentTestName ?? '', site, settings, metric, except })
  return draw(site, settings, metric)
}
function draw(site: MadeSite, settings: Record<string, string>, metric: Made | null): { s: ReleasesScenario; grid: ReleaseGrid } {
  const r = resolveReleases(madeIndex(site), site.featured ?? {}, readReleases(settings), settings)
  const s = metric === null ? r : { ...r, metric }
  const loaded = new Map<string, LoadedRun>(s.toLoad.map((id) => [id, decodeRunFile(site.files[id] as RunFile)]))
  return { s, grid: releaseGrid(s, loaded) }
}
// The old page's own code on the same made-up site (releases.js in Node, old-viewer.testing.ts), with the made-up
// metric added to its list where one is used: its value the largest output at the shape, as made() reads it.
function oldOn(site: MadeSite, settings: Record<string, string> = {}, metric: Made | null = made(true)): Promise<OldReleases> {
  const old = oldOnFiles(site.runs, site.featured ?? {}, site.files)
  if (metric === null) return old.releases(oldState(settings))
  old.setMetrics({ made: metric.old })
  return old.releases({ ...oldState(settings), metric: 'made' })
}
// The new grid against what the old page worked out and drew on a made-up site: the rows before and after Show with
// each release's value, every step and Total; the heads; the empty line. `except` names what differs on purpose.
function againstOld(old: OldReleases, grid: ReleaseGrid, except: Except = {}): string[] {
  const found: string[] = []
  const same = (fact: string, a: unknown, b: unknown) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) found.push(`${fact}: old ${JSON.stringify(a)}, new ${JSON.stringify(b)}`)
  }
  if (!except.rows) {
    same('rows before Show', old.ranked?.map((r) => [r.key, r.model, r.n]) ?? [], grid.ranked.map((r) => [r.key, r.model, r.n]))
    same('rows after Show', old.shown?.map((r) => r.key) ?? [], grid.rows.map((r) => r.key))
  }
  for (const o of old.ranked ?? []) {
    const n = grid.ranked.find((r) => r.key === o.key)
    if (!n) continue
    same(`${o.key}: values`, Object.entries(o.vals).map(([v, x]) => [v, x.v, x.ge]), [...n.cells.values()].map((c) => [c.version, c.v, c.ge]))
    for (const [v, k] of Object.entries(o.steps)) if (!near(k, n.cells.get(v)?.step?.k ?? NaN)) found.push(`${o.key} ${v}: step old ${k}, new ${n.cells.get(v)?.step?.k}`)
    if (!near(o.total, n.total.k)) found.push(`${o.key}: Total old ${o.total}, new ${n.total.k}`)
    same(`${o.key}: first and last`, [o.first, o.last], [n.total.first, n.total.last])
  }
  // The heads where the old page drew its table (not under an empty line, nor for a per-batch metric's tiles).
  if (!except.heads && old.html.includes('class="heat"')) same('heads', old.heads.map((h) => [h.text.replace(/ ▼$/, ''), h.sub]), grid.heads.map((h) => [h.short, [h.month, ...(h.added.length ? [h.added.join(' ')] : [])].join('  ')]))
  // The old page said a model wasn't measured where the SLO left it out; the new line says what it has no result for.
  const reworded = (old.empty ?? old.status)?.replace(/^No (RNGD|featured) model was measured on two or more releases for this selection\.$/, 'With these settings, no $1 model has a result on two or more releases')
  if (!except.empty) same('empty line', reworded ?? null, reworded?.startsWith('With ') ? grid.empty?.replace(/( with the same device count)?( at [^.]+)?\.$/, '') : (grid.empty ?? null))
  return found
}
const steps = (g: ReleaseGrid, key: string) => [...(g.ranked.find((r) => r.key === key)?.cells.values() ?? [])].filter((c) => c.step).map((c) => [c.version, c.step?.previous, Number(c.step?.k.toFixed(6))])

describe('rows and values (releases.js:44-55, D132)', () => {
  it('a value of zero or none leaves the release out of the row before "previous" is chosen; a release with no value has no column', () => {
    const { grid } = gridOn(siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 },
      { id: 'a2', model: 'a', ver: '2026.3.0', v: 0 },
      { id: 'a3', model: 'a', ver: '2026.4.0', v: 150 },
      { id: 'b2', model: 'b', ver: '2026.3.0', v: 0 },
    ]))
    expect(grid.heads.map((h) => h.version)).toEqual(['2026.2.0', '2026.4.0'])
    expect(steps(grid, 'a|4')).toEqual([['2026.4.0', '2026.2.0', 1.5]])
  })
  it('the step is taken against the previous release that measured the row, not the column before (Codex #2)', () => {
    const { grid } = gridOn(siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 },
      { id: 'a3', model: 'a', ver: '2026.4.0', v: 110 },
      { id: 'b1', model: 'b', ver: '2026.2.0', v: 100 },
      { id: 'b2', model: 'b', ver: '2026.3.0', v: 50 },
      { id: 'b3', model: 'b', ver: '2026.4.0', v: 100 },
    ]))
    expect(steps(grid, 'a|4')).toEqual([['2026.4.0', '2026.2.0', 1.1]])
    const a = grid.ranked.find((r) => r.key === 'a|4')
    expect(a?.cells.get('2026.4.0')?.step?.said).toBe('1.10×, better than 2.0')
    expect(steps(grid, 'b|4')).toEqual([['2026.3.0', '2026.2.0', 0.5], ['2026.4.0', '2026.3.0', 2]])
  })
  it('Total is the first measured release to the last measured one, not the newest column', () => {
    const { grid } = gridOn(siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 },
      { id: 'a2', model: 'a', ver: '2026.3.0', v: 120 },
      { id: 'b2', model: 'b', ver: '2026.3.0', v: 100 },
      { id: 'b3', model: 'b', ver: '2026.4.0', v: 90 },
    ]))
    const a = grid.ranked.find((r) => r.key === 'a|4')
    expect([a?.total.first, a?.total.last, a?.total.k, a?.total.span]).toEqual(['2026.2.0', '2026.3.0', 1.2, '2.0 to 3.0'])
    expect(a?.cells.has('2026.4.0')).toBe(false)
  })
  it('a row measured on one release only is dropped', () => {
    const { grid } = gridOn(siteOf([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'b1', model: 'b', ver: '2026.2.0', v: 100 }, { id: 'b2', model: 'b', ver: '2026.3.0', v: 100 }]))
    expect(grid.ranked.map((r) => r.key)).toEqual(['b|4'])
    expect(grid.dropped).toEqual(['a|4'])
  })
  it('two runs of one row on one release: the last in index order fills the cell (D132)', () => {
    // One setup, sent through two backends: the index keeps both.
    const run = (id: string, v: number, backend: string): Cell => ({ id, model: 'a', ver: '2026.3.0', v, extra: { backend } })
    for (const [first, second] of [['furiosa-llm', 'other'], ['other', 'furiosa-llm']] as const) {
      const { grid } = gridOn(siteOf([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, run('one', 110, first), run('two', 130, second)]))
      expect(grid.ranked[0]?.cells.get('2026.3.0')?.run).toBe('two')
    }
  })
  it('a release\'s flags are the union over its valued runs, and its date the earliest of them, the losing run included', () => {
    const { grid } = gridOn(siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100, extra: { flags: ['enable-overlap-scheduling'], date: '2026-07-14T03:00:00+00:00' } },
      { id: 'a2-plain', model: 'a', ver: '2026.3.0', v: 110, extra: { date: '2026-09-20T03:00:00+00:00' } },
      { id: 'a2-other', model: 'a', ver: '2026.3.0', v: 120, extra: { backend: 'other', flags: ['experimental-enable-npu-sampling'], date: '2026-08-30T03:00:00+00:00' } },
      { id: 'a2-zero', model: 'a', n: 8, ver: '2026.3.0', v: 0, extra: { flags: ['--x'], date: '2026-07-01T03:00:00+00:00' } },
    ]))
    expect(grid.heads.map((h) => [h.version, h.month, h.added])).toEqual([
      ['2026.2.0', '2026-07', ['+overlap']],
      ['2026.3.0', '2026-08', ['+npu-sampling']],
    ])
  })
  it('flags are compared with the column before, not the first: a flag dropped and turned on again is added again', () => {
    const { grid } = gridOn(siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100, extra: { flags: ['experimental-enable-npu-sampling'] } },
      { id: 'a2', model: 'a', ver: '2026.3.0', v: 100, extra: { flags: [] } },
      { id: 'a3', model: 'a', ver: '2026.4.0', v: 100, extra: { flags: ['experimental-enable-npu-sampling', 'enable-chunked-prefill'] } },
    ]))
    expect(grid.heads.map((h) => h.added)).toEqual([['+npu-sampling'], [], ['+enable-chunked-prefill', '+npu-sampling']])
  })
  it('Codex #19: a model name holding "|" keeps its name and count; the old page split the key and lost both', async () => {
    const site = siteOf([{ id: 'x1', model: 'foo|bar', ver: '2026.2.0', v: 100 }, { id: 'x2', model: 'foo|bar', ver: '2026.3.0', v: 120 }], { default: ['foo|bar'] })
    // The old page split the key: model "foo", count NaN, so the featured list hid the row (D149, a listed difference).
    const { grid } = gridOn(site, {}, made(true), { rows: true, empty: true })
    expect(grid.ranked.map((r) => [r.key, r.model, r.n, r.said])).toEqual([['foo|bar|4', 'foo|bar', 4, 'foo|bar, RNGD ×4']])
    // The featured list names the whole model, so the row is shown.
    expect(grid.rows.map((r) => r.key)).toEqual(['foo|bar|4'])
    const old = await oldOn(site)
    expect(old.ranked?.map((r) => [r.key, r.model, r.n])).toEqual([['foo|bar|4', 'foo', NaN]])
    expect([old.shown, old.empty]).toEqual([[], 'No RNGD model was measured on two or more releases for this selection.'])
  })
})

// The user, 24 Dec: each row is one setup, a model at a count and a layout, so no step or Total compares two layouts. The
// old page kept one row a model and count and mixed them ("the old pages mix layouts"), so none of these are held to it.
describe('one row per model, count and layout', () => {
  const TP = { layout: 'tp2-dp2' }
  const run = (model: string, release: number, v: number, extra: Partial<RunSummary> = {}, n = 4): Cell => ({ id: `${model}-${n}-${release}-${extra.layout ?? ''}`, model, n, ver: `2026.${release}.0`, v, extra })
  const on = (cells: readonly Cell[], settings: Record<string, string> = { show: 'all' }, featured?: MadeSite['featured']) => draw(siteOf(cells, featured), settings, made(true)).grid
  const read = (grid: ReleaseGrid) => grid.ranked.map((r) => [r.key, r.count, Number(r.total.k.toFixed(6)), r.total.span])
  const everyMultiple = (grid: ReleaseGrid) => grid.ranked.flatMap((r) => [r.total.text, ...[...r.cells.values()].flatMap((c) => (c.step ? [c.step.text] : []))])

  it('case A: both layouts on one release and the default alone on the next: the default\'s own two releases are compared, whichever run is first in the index', () => {
    const cells = [run('a', 2, 150, TP), run('a', 2, 100), run('a', 3, 110)]
    for (const x of [cells, [...cells].reverse()]) expect(read(on(x))).toEqual([['a|4', '×4', 1.1, '2.0 to 3.0']])
  })
  it('case B: the default on one release and tp2-dp2 on the next: no 1.50× anywhere, no row, and the page says why', async () => {
    const cells = [run('a', 2, 100), run('a', 3, 150, TP), run('b', 2, 100), run('b', 3, 110)]
    const grid = on(cells)
    expect(everyMultiple(grid)).toEqual(['1.10×', '1.10×'])
    expect(read(grid).map((r) => r[0])).toEqual(['b|4'])
    expect(grid.leftOut).toEqual([{ model: 'a', n: 4 }])
    expect(grid.leftOutSaid).toBe("1 model isn't listed because its results on different releases use different layouts.")
    // The old page compared them.
    expect((await oldOn(siteOf(cells), { show: 'all' })).ranked?.find((r) => r.key === 'a|4')?.total).toBe(1.5)
  })
  it('case C: two layouts on two releases each: a row each, told apart by key, count and spoken name', () => {
    const grid = on([run('a', 2, 150, TP), run('a', 2, 100), run('a', 3, 300, TP), run('a', 3, 110)])
    expect(read(grid)).toEqual([['a|4|tp2-dp2', '×4 tp2-dp2', 2, '2.0 to 3.0'], ['a|4', '×4', 1.1, '2.0 to 3.0']])
    expect(grid.ranked.map((r) => [r.model, r.n, r.layout, r.said])).toEqual([['a', 4, 'tp2-dp2', 'a, RNGD ×4 tp2-dp2'], ['a', 4, '', 'a, RNGD ×4']])
    expect(grid.leftOutSaid).toBe('')
    expect(grid.list.count).toBe('2 rows')
    expect(grid.counts[1]).toMatchObject({ up: 2, down: 0, compared: 2, tip: 'All 2 rows: 2 better, 0 worse.' })
  })
  it('case D: a layout measured in the middle of a row plays no part in its steps', () => {
    const grid = on([run('a', 2, 100), run('a', 3, 200, TP), run('a', 4, 120)])
    expect(steps(grid, 'a|4')).toEqual([['2026.4.0', '2026.2.0', 1.2]])
    expect(grid.leftOutSaid).toBe('')
    // Its release keeps its column, as the release of any row measured once does.
    expect(grid.heads.map((h) => h.version)).toEqual(['2026.2.0', '2026.3.0', '2026.4.0'])
  })
  it('the reference site\'s own case, s3-releases-layout: the default from 640 to 1,413, and tp2-dp2 beside it, never 1,208 to 1,413', () => {
    const settings = { show: 'all', metric: 'total' }
    const s = resolveReleases(SETS.main.index, SETS.main.featured, readReleases(settings), settings)
    const rows = releaseGrid(s, loadedFor('main', s.toLoad)).ranked.filter((r) => r.model === 's3-releases-layout')
    expect(rows.map((r) => [r.key, [...r.cells.values()].map((c) => [c.version, c.text]), r.total.text])).toEqual([
      ['s3-releases-layout|4', [['2026.3.0', '640'], ['2026.4.0', '1,413']], '2.26×'],
      ['s3-releases-layout|4|tp2-dp2', [['2026.2.0', '1,208'], ['2026.3.0', '1,358']], '1.09×'],
    ])
  })

  describe('the sentence for a model that left', () => {
    const changed = (model: string, n = 4) => [run(model, 2, 100, {}, n), run(model, 3, 150, TP, n)]
    const kept = (model: string, n = 4) => [run(model, 2, 100, {}, n), run(model, 3, 110, {}, n)]
    const said = (cells: readonly Cell[], settings?: Record<string, string>, featured?: MadeSite['featured']) => on(cells, settings, featured).leftOutSaid
    it('one model, two, and one that still has a row at another count', () => {
      expect(said([...changed('a'), ...kept('b')])).toBe("1 model isn't listed because its results on different releases use different layouts.")
      expect(said([...changed('a'), ...changed('b'), ...kept('c')])).toBe("2 models aren't listed because their results on different releases use different layouts.")
      expect(said([...changed('a'), ...kept('a', 8)])).toBe("1 model isn't listed at ×4 because its ×4 results on different releases use different layouts.")
      expect(said([...changed('a', 2), ...changed('a'), ...kept('a', 8)])).toBe("1 model isn't listed at ×2 and ×4 because at each count its results on different releases use different layouts.")
      expect(said([...changed('a'), ...kept('a', 8), ...changed('b')])).toBe('2 models have a device count left out because its results on different releases use different layouts.')
      // One count chosen: the page is of that count, whatever the model has at another.
      expect(said([...changed('a'), ...kept('a', 8), ...kept('b')], { show: 'all', dev: '4' })).toBe("1 model isn't listed because its results on different releases use different layouts.")
    })
    it('true where both layouts were measured on both releases and each reaches the SLO on one: no layout changed (Codex, 25 Dec)', () => {
      const cells = [run('a', 2, 100), run('a', 2, 0, TP), run('a', 3, 0), run('a', 3, 150, TP), ...kept('b')]
      expect(said(cells)).toBe("1 model isn't listed because its results on different releases use different layouts.")
    })
    it('where the model has a result at another count too, it names the count, since across counts two releases may share a layout', () => {
      // ×8 has the default on 2.0, and ×4 has it on 3.0.
      expect(said([run('a', 2, 150, TP), run('a', 3, 100), run('a', 2, 200, {}, 8), ...kept('b')])).toBe("1 model isn't listed at ×4 because its ×4 results on different releases use different layouts.")
      // Two counts, each with the other's layouts turned round.
      expect(said([...changed('a'), run('a', 2, 150, TP, 8), run('a', 3, 200, {}, 8), ...kept('b')])).toBe("1 model isn't listed at ×4 and ×8 because at each count its results on different releases use different layouts.")
    })
    it('not said for a model with a result on one release only, nor for one whose layout has a row of its own', () => {
      expect(said([run('a', 2, 100), run('a', 2, 150, TP), ...kept('b')])).toBe('')
      expect(said([run('a', 2, 100), run('a', 3, 0, TP), ...kept('b')])).toBe('')
      expect(said([run('a', 2, 100), run('a', 3, 150, TP), run('a', 4, 160, TP), ...kept('b')])).toBe('')
    })
    it('counts the models Show and the search would list, and no other', () => {
      const cells = [...changed('a1'), ...changed('a2'), ...kept('b')]
      const featured = { default: ['a1', 'b'] }
      expect(said(cells, {}, featured)).toBe("1 model isn't listed because its results on different releases use different layouts.")
      expect(said(cells, { show: 'all' }, featured)).toBe("2 models aren't listed because their results on different releases use different layouts.")
      expect(said(cells, { show: 'all', q: 'A2' }, featured)).toBe("1 model isn't listed because its results on different releases use different layouts.")
      expect(said(cells, { q: 'b' }, featured)).toBe('')
    })
    it('the empty line stays true where the layout alone leaves nothing to list', () => {
      const none = on(changed('a'))
      expect([none.rows.length, none.empty, none.leftOutSaid]).toEqual([0, 'With these settings, no RNGD model has a result on two or more releases with the same device count and layout.', "1 model isn't listed because its results on different releases use different layouts."])
      expect(on(changed('a'), { dev: '4' }).empty).toBe('With these settings, no RNGD model has a result on two or more releases with the same layout at ×4.')
      expect(on([run('a', 2, 100)]).empty).toBe('With these settings, no RNGD model has a result on two or more releases with the same device count.')
      // A featured list that names only models that left, and one that names another.
      const cells = [...changed('a'), ...kept('b')]
      expect(on(cells, {}, { default: ['a'] }).empty).toBe('With these settings, no featured model has a result on two or more releases with the same device count and layout.')
      expect(on(cells, {}, { default: ['x'] }).empty).toBe('With these settings, no featured model has a result on two or more releases with the same device count.')
    })
    it('a result on two releases, at another device count on each: the empty line speaks of one count (Codex, 25 Dec)', () => {
      const apart = [run('a', 2, 100), run('a', 3, 110, {}, 8)]
      const EMPTY = 'With these settings, no RNGD model has a result on two or more releases with the same device count.'
      expect([on(apart).empty, on(apart).leftOutSaid]).toEqual([EMPTY, ''])
      expect(on([...apart, ...kept('b')], {}, { default: ['a'] }).empty).toBe(EMPTY.replace('RNGD', 'featured'))
      // Another layout on each as well: the count alone already rules it out.
      expect(on([run('a', 2, 100), run('a', 3, 110, TP, 8)]).empty).toBe(EMPTY)
      // A layout apart at one count, and a count apart in one layout: both words are needed.
      expect(on([...changed('a'), run('a', 3, 110, {}, 8)]).empty).toBe(EMPTY.replace('count.', 'count and layout.'))
      // With a count selected it stays as it was.
      expect(on(apart, { dev: '4' }).empty).toBe('With these settings, no RNGD model has a result on two or more releases at ×4.')
      expect(on([...apart, ...kept('b')], { dev: '4' }, { default: ['a'] }).empty).toBe('With these settings, no featured model has a result on two or more releases at ×4.')
      expect(on([...changed('a'), ...kept('b')], { dev: '4' }, { default: ['a'] }).empty).toBe('With these settings, no featured model has a result on two or more releases with the same layout at ×4.')
    })
    it('a search for a model that left: no row matches, and the caption says why (Codex, 25 Dec)', () => {
      for (const [featured, line] of [[undefined, 'No row matches'], [{ default: ['a'] }, 'No row matches']] as const) {
        const grid = on([...changed('a'), ...kept('b')], { q: 'a' }, featured)
        expect([grid.list.count, grid.leftOutSaid]).toEqual([line, "1 model isn't listed because its results on different releases use different layouts."])
      }
    })
  })
})

describe('order and Show (releases.js:76-83)', () => {
  const tie = siteOf([
    { id: 'z1', model: 'Zeta', ver: '2026.2.0', v: 100 }, { id: 'z2', model: 'Zeta', ver: '2026.3.0', v: 150 },
    { id: 'a1', model: 'alpha', ver: '2026.2.0', v: 100 }, { id: 'a2', model: 'alpha', ver: '2026.3.0', v: 150 },
    { id: 'm8a', model: 'mid', n: 8, ver: '2026.2.0', v: 100 }, { id: 'm8b', model: 'mid', n: 8, ver: '2026.3.0', v: 150 },
    { id: 'm4a', model: 'mid', n: 4, ver: '2026.2.0', v: 100 }, { id: 'm4b', model: 'mid', n: 4, ver: '2026.3.0', v: 150 },
  ])
  it('ties go by model name in English order, then index order, never by count', () => {
    expect(gridOn(tie).grid.ranked.map((r) => r.key)).toEqual(['alpha|4', 'mid|8', 'mid|4', 'Zeta|4'])
  })
  it('Total, highest first; Biggest change by |ln Total|; Latest release by the newest step, rows without one last', () => {
    const s = siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 130 },
      { id: 'b1', model: 'b', ver: '2026.2.0', v: 100 }, { id: 'b3', model: 'b', ver: '2026.4.0', v: 40 },
      { id: 'c1', model: 'c', ver: '2026.2.0', v: 100 }, { id: 'c3', model: 'c', ver: '2026.4.0', v: 110 },
      { id: 'd1', model: 'd', ver: '2026.2.0', v: 100 }, { id: 'd2', model: 'd', ver: '2026.3.0', v: 200 },
    ])
    expect(gridOn(s).grid.ranked.map((r) => r.model)).toEqual(['d', 'a', 'c', 'b'])
    expect(gridOn(s, { sort: 'abs' }).grid.ranked.map((r) => r.model)).toEqual(['b', 'd', 'a', 'c'])
    // a and d have no 4.0 step: last, by name.
    expect(gridOn(s, { sort: 'latest' }).grid.ranked.map((r) => r.model)).toEqual(['c', 'b', 'a', 'd'])
  })
  it('Show and the search: the rows listed, in ranked order; every row before them is ranked', () => {
    const many = siteOf(
      Array.from({ length: 12 }, (_, i) => [
        { id: `m${i}a`, model: `m${String(i).padStart(2, '0')}`, ver: '2026.2.0', v: 100 },
        { id: `m${i}b`, model: `m${String(i).padStart(2, '0')}`, ver: '2026.3.0', v: 100 + i },
      ]).flat(),
      { default: ['m03', 'm07'] },
    )
    const f = gridOn(many).grid
    expect(f.rows.map((r) => r.model)).toEqual(['m07', 'm03'])
    expect(f.list).toEqual({ count: '2 of 12 rows', inAll: undefined, empty: undefined })
    const all = gridOn(many, { show: 'all' }).grid
    expect([all.rows.length, all.list.count]).toEqual([12, '12 rows'])
    // An old Top N link is Featured.
    for (const show of ['10', '20', '50', '010', '1e1']) expect(draw(many, { show }, made(true)).grid.rows.map((r) => r.model), show).toEqual(['m07', 'm03'])
    // The search (the old page had none).
    const find = (settings: Record<string, string>) => draw(many, settings, made(true)).grid
    expect(find({ q: 'M0' }).list).toEqual({ count: '2 of 2 featured match', inAll: { count: 8, text: '8 more in All' }, empty: undefined })
    expect(find({ q: 'm1', show: 'all' }).rows.map((r) => r.model)).toEqual(['m11', 'm10'])
    const none = find({ q: 'zzz' })
    expect([none.rows.length, none.ranked.length, none.list.count, none.empty]).toEqual([0, 12, 'No row matches', undefined])
  })
})

describe('the counts row (D137)', () => {
  const s = siteOf(
    [
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 120 }, { id: 'a3', model: 'a', ver: '2026.4.0', v: 110 },
      { id: 'b1', model: 'b', ver: '2026.2.0', v: 100 }, { id: 'b3', model: 'b', ver: '2026.4.0', v: 101 },
      { id: 'c1', model: 'c', ver: '2026.2.0', v: 100 }, { id: 'c2', model: 'c', ver: '2026.3.0', v: 90 },
    ],
    { default: ['a'] },
  )
  it('counts the steps of each column over the rows listed, each against its own previous release, and keeps the figures over every row', () => {
    const { grid } = gridOn(s)
    expect(grid.rows.map((r) => r.key)).toEqual(['a|4'])
    const all = [
      { up: 0, down: 0, compared: 0 },
      { up: 1, down: 1, compared: 2 },
      { up: 0, down: 1, compared: 2 },
    ]
    const every = `All ${grid.ranked.length} rows`
    const tips = ['', `Featured: 1 better, 0 worse. ${every}: 1 better, 1 worse.`, `Featured: 0 better, 1 worse. ${every}: 0 better, 1 worse.`]
    expect(grid.counts).toEqual([
      { version: '2026.2.0', up: 0, down: 0, compared: 0, tip: '', said: '', all: all[0] },
      { version: '2026.3.0', up: 1, down: 0, compared: 1, tip: tips[1], said: `3.0. ${tips[1]}`, all: all[1] },
      { version: '2026.4.0', up: 0, down: 1, compared: 1, tip: tips[2], said: `4.0. ${tips[2]}`, all: all[2] },
    ])
    // "All n rows" is every row ranked, not the rows compared on that release (Codex on the plan, #19).
    expect(grid.ranked.length).toBeGreaterThan(all[1]?.compared as number)
    // Under All, the one sentence; a search says what it shows, and "none compared" where it shows no step.
    expect(gridOn(s, { show: 'all' }).grid.counts.map((c) => c.tip)).toEqual(['', `${every}: 1 better, 1 worse.`, `${every}: 0 better, 1 worse.`])
    expect(draw(s, { show: 'all', q: 'C' }, made(true)).grid.counts.map((c) => c.tip)).toEqual(['', `Rows shown: 0 better, 1 worse. ${every}: 1 better, 1 worse.`, `Rows shown: none compared. ${every}: 0 better, 1 worse.`])
    // Under All the two are the same; a search counts what it finds.
    expect(gridOn(s, { show: 'all' }).grid.counts.map(({ up, down, compared }) => ({ up, down, compared }))).toEqual(all)
    const c = draw(s, { show: 'all', q: 'C' }, made(true)).grid
    expect(c.counts.map((x) => [x.up, x.down, x.compared])).toEqual([[0, 0, 0], [0, 1, 1], [0, 0, 0]])
    expect(c.counts.map((x) => x.all)).toEqual(all)
  })
  it('the counts equal the glyphs drawn in each column, under Featured, All and a search', () => {
    for (const settings of [{}, { show: 'all' }, { show: 'all', q: 'b' }] as Record<string, string>[]) for (const { grid } of [draw(s, settings, made(true))]) for (const c of grid.counts) {
      const marks = grid.rows.map((r) => r.cells.get(c.version)?.step?.glyph).filter((g) => g !== undefined)
      expect([marks.filter((g) => g === '▲').length, marks.filter((g) => g === '▼').length, marks.length]).toEqual([c.up, c.down, c.compared])
    }
  })
})

describe('lower is better (D135; plan review Codex #3): ▲ is better and ▼ worse, whichever way the number moved', () => {
  // A latency falling from 12 to 10 ms is better; rising from 10 to 12 is worse.
  const s = siteOf([
    { id: 'f1', model: 'falls', ver: '2026.2.0', v: 12 }, { id: 'f2', model: 'falls', ver: '2026.3.0', v: 10 },
    { id: 'r1', model: 'rises', ver: '2026.2.0', v: 10 }, { id: 'r2', model: 'rises', ver: '2026.3.0', v: 12 },
  ])
  const { grid } = gridOn(s, { show: 'all' }, made(false))
  const step = (key: string) => grid.ranked.find((r) => r.key === key)?.cells.get('2026.3.0')?.step
  const total = (key: string) => grid.ranked.find((r) => r.key === key)?.total
  it('the step: turned over, worded, classed and marked', () => {
    expect(step('falls|4')).toMatchObject({ k: 1.2, change: 'up', glyph: '▲', text: '1.20× faster', said: '1.20× faster, better than 2.0', previous: '2026.2.0' })
    expect(step('rises|4')).toMatchObject({ change: 'down', glyph: '▼', text: '1.20× slower', said: '1.20× slower, worse than 2.0' })
    expect(step('rises|4')?.k).toBeCloseTo(10 / 12, 12)
  })
  it('Total likewise, and the order puts the better first', () => {
    expect(total('falls|4')).toMatchObject({ change: 'up', glyph: '▲', text: '1.20× faster', span: '2.0 to 3.0' })
    expect(total('rises|4')).toMatchObject({ change: 'down', glyph: '▼', text: '1.20× slower' })
    expect(grid.ranked.map((r) => r.model)).toEqual(['falls', 'rises'])
  })
  it('the counts row counts the better as ▲', () => {
    expect(grid.counts[1]).toMatchObject({ up: 1, down: 1, compared: 2 })
  })
})

describe('text, bounds and the said words (D135, D136)', () => {
  it('a value keeps its "≥" and is said "at least"; a step between bounds has no mark of its own (D133)', () => {
    const s = siteOf([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 1912 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 1912 }])
    const { grid } = gridOn(s, {}, made(true, true))
    const c = grid.ranked[0]?.cells.get('2026.3.0')
    expect([c?.text, c?.said, c?.step?.text, c?.step?.change, c?.step?.glyph]).toEqual(['≥1,912', 'at least 1,912', '1.00×', 'inside', ''])
    expect(c?.step?.said).toBe('1.00×, about the same as 2.0')
  })
  it('the row is said with its count, so two counts of one model are told apart (Codex #17)', () => {
    const s = siteOf([
      { id: 'q4a', model: 'Qwen', n: 4, ver: '2026.2.0', v: 100 }, { id: 'q4b', model: 'Qwen', n: 4, ver: '2026.3.0', v: 110 },
      { id: 'q8a', model: 'Qwen', n: 8, ver: '2026.2.0', v: 100 }, { id: 'q8b', model: 'Qwen', n: 8, ver: '2026.3.0', v: 120 },
    ])
    expect(gridOn(s).grid.ranked.map((r) => r.said)).toEqual(['Qwen, RNGD ×8', 'Qwen, RNGD ×4'])
  })
})

describe('Table A: the class is read on the figure as written; the range and the flags are said once', () => {
  it('245 to 250 and 214 to 218 both read 1.02×, muted, up and down; 1.03× is better and 0.97× worse; the order still follows the unrounded multiple', () => {
    const pair = (model: string, a: number, b: number): Cell[] => [{ id: `${model}1`, model, ver: '2026.2.0', v: a }, { id: `${model}2`, model, ver: '2026.3.0', v: b }]
    const s = siteOf([...pair('d', 214, 218), ...pair('c', 245, 250), ...pair('b', 218, 214), ...pair('a', 250, 245), ...pair('e', 100, 103), ...pair('f', 100, 97)])
    const { grid } = draw(s, { show: 'all' }, made(true))
    const read = (m: string) => {
      const r = grid.ranked.find((x) => x.model === m)
      const step = r?.cells.get('2026.3.0')?.step
      return [step?.text, step?.change, r?.total.change]
    }
    expect(['c', 'd', 'a', 'b', 'e', 'f'].map(read)).toEqual([['1.02×', 'inside', 'inside'], ['1.02×', 'inside', 'inside'], ['0.98×', 'inside', 'inside'], ['0.98×', 'inside', 'inside'], ['1.03×', 'up', 'up'], ['0.97×', 'down', 'down']])
    expect([grid.counts[1]?.up, grid.counts[1]?.down, grid.counts[1]?.compared]).toEqual([1, 1, 6])
    expect(grid.ranked.map((r) => r.model)).toEqual(['e', 'c', 'd', 'b', 'a', 'f'])
  })
  it('the common range is the first release to the last; a row\'s own differs where it starts later or ends sooner', () => {
    const s = siteOf([
      { id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a3', model: 'a', ver: '2026.4.0', v: 110 },
      { id: 'b2', model: 'b', ver: '2026.3.0', v: 100 }, { id: 'b3', model: 'b', ver: '2026.4.0', v: 105 },
    ])
    const { grid } = draw(s, { show: 'all' }, made(true))
    expect(grid.span).toBe('2.0 to 4.0')
    expect(grid.ranked.map((r) => [r.model, r.total.span])).toEqual([['a', '2.0 to 4.0'], ['b', '3.0 to 4.0']])
  })
  it('the flags: each once, in the order first turned on, with every release that turned it on; the months in words', () => {
    const cell = (ver: string, v: number, flags: string[], date: string): Cell => ({ id: ver, model: 'a', ver, v, extra: { flags, date } })
    const on = ['enable-overlap-scheduling']
    const both = [...on, 'experimental-enable-npu-sampling']
    const s = siteOf([cell('2026.2.0', 1, on, '2026-09-03'), cell('2026.3.0', 2, both, '2026-10-03'), cell('2026.4.0', 3, on, '2026-11-03'), cell('2026.5.0', 4, both, '2026-12-03')])
    const { grid } = draw(s, { show: 'all' }, made(true))
    expect(grid.flags).toEqual([{ flag: 'overlap', releases: '2.0' }, { flag: 'npu-sampling', releases: '3.0 and 5.0' }])
    expect(grid.heads.map((h) => h.when)).toEqual(['Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'])
    expect(draw(siteOf([cell('2026.2.0', 1, [], '2026-09-03'), cell('2026.3.0', 2, [], '2026-10-03')]), { show: 'all' }, made(true)).grid.flags).toEqual([])
  })
})

describe('heads (D138) and the order\'s description (Codex #17)', () => {
  const s = siteOf([
    { id: 'a1', model: 'a', ver: '2026.4.0', v: 100, extra: { date: '2026-11-03T03:00:00+00:00' } },
    { id: 'a2', model: 'a', ver: '2026.5.0b0', v: 120, extra: { date: '2026-11-20T03:00:00+00:00' } },
  ])
  it('the short name, the month of the earliest run, the flags added', () => {
    expect(gridOn(s).grid.heads.map((h) => [h.version, h.short, h.month, h.added])).toEqual([
      ['2026.4.0', '4.0', '2026-11', []],
      ['2026.5.0b0', '5.0b0', '2026-11', []],
    ])
    expect(shortRelease('2026.5.0b3')).toBe('5.0b3')
  })
  it('columns spanning two calendar years keep the full names, since "1.0" would be two releases', () => {
    const y = siteOf([{ id: 'a1', model: 'a', ver: '2026.4.0', v: 100 }, { id: 'a2', model: 'a', ver: '2027.1.0', v: 120 }])
    // D149 (6): the old heads read "4.0" and "1.0".
    const { grid } = gridOn(y, {}, made(true), { heads: true })
    expect(grid.heads.map((h) => h.short)).toEqual(['2026.4.0', '2027.1.0'])
    expect(grid.ranked[0]?.total.span).toBe('2026.4.0 to 2027.1.0')
    expect(grid.ranked[0]?.cells.get('2027.1.0')?.step?.said).toBe('1.20×, better than 2026.4.0')
  })
  it('the column the order follows: Total under Total; none under Latest release (its values are not in order) or Biggest change; the words say the key', () => {
    expect(gridOn(s).grid.order).toEqual({ sort: 'total', column: 'total', words: 'Rows are ordered by Total, highest first.' })
    expect(gridOn(s, { sort: 'latest' }).grid.order).toEqual({
      sort: 'latest',
      column: undefined,
      words: 'Rows are ordered by the step on 5.0b0, highest first; rows with no step there come last.',
    })
    expect(gridOn(s, { sort: 'abs' }).grid.order).toEqual({ sort: 'abs', column: undefined, words: 'Rows are ordered by the size of Total either way, largest first.' })
  })
})

describe('the empty lines (D143)', () => {
  it('"No RNGD results." with no shape; with nothing ranked, and with a featured list that hides every ranked row, what has no result, with the count and the SLO that apply', () => {
    const none = gridOn({ runs: [], files: {} })
    expect([none.grid.empty, none.grid.ranked]).toEqual(['No RNGD results.', []])
    const one = gridOn(siteOf([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }]))
    expect(one.grid.empty).toBe('With these settings, no RNGD model has a result on two or more releases with the same device count.')
    // D143, D149 (8): the old page said "No RNGD model…" here.
    const hidden = gridOn(siteOf([{ id: 'a1', model: 'a', ver: '2026.2.0', v: 100 }, { id: 'a2', model: 'a', ver: '2026.3.0', v: 100 }], { default: ['b'] }), {}, made(true), { empty: true })
    // Codex #14: a way to All is kept, in the line under the search (the old page's "Show all 1, 1 more").
    expect([hidden.grid.empty, hidden.grid.rows, hidden.grid.list]).toEqual(['With these settings, no featured model has a result on two or more releases with the same device count.', [], { count: '0 of 1 row', inAll: { count: 1, text: '1 more in All' }, empty: 'no-featured' }])
  })
})

// Codex on layout task 3, #6: at an SLO above every curve the models were measured, on several releases, and only the SLO
// leaves them out; the line may not say they weren't measured.
describe('the empty line is true of the source data (Codex on layout task 3, #6)', () => {
  const at = (address: string) => {
    const settings = settingsOf(address)
    const s = resolveReleases(SETS.main.index, SETS.main.featured, readReleases(settings), settings)
    return { s, grid: releaseGrid(s, loadedFor('main', s.toLoad)) }
  }
  it('slo=200: models measured on two or more releases, none with a result there; the line names the SLO', () => {
    const { s, grid } = at('#releases?slo=200')
    const releases = new Map<string, Set<string>>()
    for (const r of s.runs) if (s.featured.includes(r.model) && r.shapes.includes(s.shape as string)) releases.set(`${r.model}|${r.n}`, (releases.get(`${r.model}|${r.n}`) ?? new Set()).add(r.ver))
    expect([...releases.values()].filter((v) => v.size > 1).length).toBeGreaterThan(3)
    expect(grid.empty).toBe('With these settings, no featured model has a result on two or more releases with the same device count at 200 tok/s per user.')
    expect(at('#releases?slo=1000').grid.empty).toBe('With these settings, no RNGD model has a result on two or more releases with the same device count at 1000 tok/s per user.')
  })
  it('dev=8: the count and the SLO; a metric that reads no SLO names the count alone', () => {
    expect(at('#releases?dev=8').grid.empty).toBe('With these settings, no RNGD model has a result on two or more releases at ×8 and 20 tok/s per user.')
    expect(at('#releases?dev=8&metric=tps').grid.empty).toBe('With these settings, no RNGD model has a result on two or more releases at ×8.')
  })
})

// Codex on layout task 5: with a rack that holds no whole server every value is zero, whatever the models did.
describe('a rack too small for one server', () => {
  const emptyAt = (address: string) => {
    const settings = settingsOf(address)
    const s = resolveReleases(SETS.main.index, SETS.main.featured, readReleases(settings), settings)
    return releaseGrid(s, loadedFor('main', s.toLoad)).empty
  }
  it('says that no server fits, with both figures, the typed ones too; a rack that holds one says nothing', () => {
    expect(emptyAt('#releases?metric=rack&rack=2')).toBe('No RNGD server fits in the rack: an 8-card server draws 3 kW and the rack has 2 kW.')
    expect(emptyAt('#releases?metric=rack&rack=6.5&kw_rngd=7.25&view=arrows')).toBe('No RNGD server fits in the rack: an 8-card server draws 7.25 kW and the rack has 6.5 kW.')
    expect(emptyAt('#releases?metric=rack&rack=3')).toBeUndefined()
    expect(emptyAt('#releases?rack=2')).toBeUndefined()
    // It holds one, and the SLO is what leaves nothing.
    expect(emptyAt('#releases?metric=rack&rack=3&slo=1000')).toBe('With these settings, no RNGD model has a result on two or more releases with the same device count at 1000 tok/s per user.')
  })
})

describe('D147\'s other made-up cases', () => {
  const two = (model: string, a: number, b: number, extra: Partial<RunSummary> = {}): Cell[] => [
    { id: `${model}-1`, model, ver: '2026.2.0', v: a, extra },
    { id: `${model}-2`, model, ver: '2026.3.0', v: b, extra },
  ]
  it('55 rows with no featured list: all of them, whatever Show asks', () => {
    const many = siteOf(Array.from({ length: 55 }, (_, i) => two(`m${String(i).padStart(2, '0')}`, 100, 100 + i)).flat())
    expect(gridOn(many).grid.rows).toHaveLength(55)
    for (const show of ['50', 'featured', '1e1']) expect(draw(many, { show }, made(true)).grid.rows, show).toHaveLength(55)
  })
  it('a featured list for the newest version alone; another version\'s list is not read', () => {
    const s = siteOf([...two('a', 100, 110), ...two('b', 100, 120), { id: 'b-3', model: 'b', ver: '2026.4.0', v: 130 }], { default: ['a'], '2026.4.0': ['b'], '2026.3.0': ['a'] })
    expect(gridOn(s).grid.rows.map((r) => r.model)).toEqual(['b'])
  })
  it('"No RNGD results." where the runs name no shape', () => {
    const s = siteOf(two('a', 100, 110, { shapes: [] }))
    expect(gridOn(s).grid.empty).toBe('No RNGD results.')
  })
  it('Codex #7: a per-batch step reads each batch at its last record; a release missing a batch; Total taken directly, not the product of the steps', () => {
    const file = (pts: [number, number][]) => madeFile(pts.map(([conc, out]) => ({ conc, out })))
    const run = (id: string, ver: string) => madeRun(id, 'RNGD', 4, { model: 'p', ver })
    const site: MadeSite = {
      runs: [run('p-a', '2026.2.0'), run('p-b', '2026.3.0'), run('p-c', '2026.4.0')],
      files: {
        // Batch 8 recorded twice on the oldest release: 400, then 100. The step reads 100.
        'p-a': file([[1, 100], [8, 400], [8, 100]]),
        'p-b': file([[1, 110], [8, 0]]),
        'p-c': file([[1, 121], [8, 200]]),
      },
    }
    const { grid } = gridOn(site, { metric: 'tps' }, null)
    const row = grid.ranked[0]
    // 2.0 → 3.0: batch 8 gives no pair (0 is not above zero), so batch 1 alone: 1.10. 3.0 → 4.0: batch 1 alone: 1.10.
    expect(steps(grid, 'p|4')).toEqual([['2026.3.0', '2026.2.0', 1.1], ['2026.4.0', '2026.3.0', 1.1]])
    // Total over both batches, 2.0 to 4.0: √(1.21 × 2) = 1.5556, not 1.10 × 1.10 = 1.21.
    expect(row?.total.k).toBeCloseTo(Math.sqrt(1.21 * 2), 12)
  })
  it('two batches that share nothing fall back to the single values', () => {
    const site: MadeSite = {
      runs: [madeRun('d-a', 'RNGD', 4, { model: 'd', ver: '2026.2.0' }), madeRun('d-b', 'RNGD', 4, { model: 'd', ver: '2026.3.0' })],
      files: { 'd-a': madeFile([{ conc: 1, out: 100 }]), 'd-b': madeFile([{ conc: 2, out: 150 }]) },
    }
    expect(steps(gridOn(site, { metric: 'tps' }, null).grid, 'd|4')).toEqual([['2026.3.0', '2026.2.0', 1.5]])
  })
})

describe('every made-up site above against the old page\'s own code (releases.js in Node; builder question 4)', () => {
  it('the old page ran on each, and gave the same rows, values, steps, Totals, heads and empty line, but for what each names', async () => {
    expect(DRAWN.length).toBeGreaterThanOrEqual(30)
    let tables = 0
    for (const d of DRAWN) {
      const { grid } = draw(d.site, d.settings, d.metric)
      const old = await oldOn(d.site, d.settings, d.metric)
      expect(againstOld(old, grid, d.except), d.test).toEqual([])
      if (old.html.includes('class="heat"')) tables++
    }
    expect(tables).toBeGreaterThanOrEqual(20)
  })
})

// Releases task 11, Codex code review #1: Latest release on a selection where no run has a value above zero (an SLO
// above every curve; Rack power below one server) named the newest release of an empty list and threw. It draws the
// empty line, as Total does there.
describe('code review #1: Latest release with no value at all', () => {
  for (const [address, empty] of [
    ['#releases?sort=latest&slo=9999', 'With these settings, no RNGD model has a result on two or more releases with the same device count at 9999 tok/s per user.'],
    ['#releases?metric=rack&rack=1&sort=latest', 'No RNGD server fits in the rack: an 8-card server draws 3 kW and the rack has 1 kW.'],
  ] as const) {
    it(`six: ${address} draws the empty line, not a crash`, () => {
      const settings = settingsOf(address)
      const s = resolveReleases(SETS.six.index, SETS.six.featured, readReleases(settings), settings)
      const grid = releaseGrid(s, loadedFor('six', s.toLoad))
      expect(grid.ranked).toEqual([])
      expect(grid.empty).toBe(empty)
    })
  }
})
