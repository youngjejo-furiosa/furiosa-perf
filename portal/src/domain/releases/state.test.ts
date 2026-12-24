// What the Releases page settles on from the address and the index (slice 6, plan task 3; D129-D132, D134, D140, D143):
// the task, Devices asked and applied, the shape, metric, Sort by, Show and featured, SLO, rack and server power, the
// view, the pick, the runs selected and the runs to load. Expected values: for every reference link of both sets, what
// the old page settled on (task 1's reader, through releases.sample.json), with the three kinds of old link kept apart
// (plan review Codex #12); for made-up indexes, the old page's rules (releases.js:16-41), each cited where it is used.
import { describe, expect, it } from 'vitest'
import type { RunSummary } from '../../data/types'
import { createFakeWindow } from '../../settings/fake-window'
import { hashCodec } from '../../settings/codec'
import { createSettingsStore } from '../../settings/store'
import { oldViewer } from '../old-viewer.testing'
import { madeIndex, madeRun, type MadeSite } from '../summary/summary.testing'
import { LINKS, oldOnFiles, oldState, SETS, settingsOf, type OldSettings, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases, type ReleasesScenario } from './state'

const resolveLink = (l: ReleasesLink) => resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(l.settings), l.settings)

// What the new page settled on, in the old facts' terms, for comparison: each field the old page also settled on but
// the count applied, which source.test.ts holds to the source data (device counts, 21 Dec).
function settled(s: ReleasesScenario) {
  return {
    tasks: s.tasks,
    task: s.task,
    devs: s.devs,
    shapes: s.shapes,
    shape: s.shape ?? null,
    metrics: s.metrics.map((m) => m.id),
    higher: s.metric.higher,
    point: s.metric.perBatch !== undefined,
    uses: { slo: s.metric.uses.slo, rack: s.metric.uses.rack, kw: s.metric.uses.serverPower },
    show: s.show,
    featured: s.featured,
    newestVer: s.newest ?? null,
    slo: s.slo,
    rackKw: s.rackKw,
    serverKw: s.power('RNGD'),
  }
}
function oldSettled(o: OldSettings) {
  const { tasks, task, devs, shapes, shape, metrics, higher, point, uses, show, featured, newestVer, slo, rackKw, serverKw } = o
  // Top 10, 20 and 50 are gone (layout plan, task 3): such a link opens on Featured, or on All with no list.
  return { tasks, task, devs, shapes, shape, metrics, higher, point, uses, show: typeof show === 'number' ? (featured.length ? 'featured' : 'all') : show, featured, newestVer, slo, rackKw, serverKw }
}

describe('every reference link of both sets: what the old page settled on and the runs it loaded', () => {
  it('reads 116 links: 85 on the main set and 31 on the six set, as releases-old.mjs fixes them', () => {
    expect(LINKS.filter((l) => l.set === 'main')).toHaveLength(85)
    expect(LINKS.filter((l) => l.set === 'six')).toHaveLength(31)
  })
  for (const link of LINKS) {
    it(`${link.set}: ${link.name}`, () => {
      const s = resolveLink(link)
      const o = link.facts.settings
      if (link.tags.oldFails) {
        // Codex #12: the old page failed here ("M.f is not a function", metric=constructor); what it settled on before
        // failing is compared, and the metric falls back to the default (D129, D149 (14)), as the {fallback} link shows.
        expect(link.facts.failure).toMatch(/^Could not load the data: /)
        expect(o.metricOwn).toBe(false)
        expect(s.metric.id).toBe('tpkw')
        const { higher: _h, point: _p, uses: _u, ...rest } = oldSettled(o)
        const { higher: _h2, point: _p2, uses: _u2, ...now } = settled(s)
        expect(now).toEqual(rest)
        return
      }
      expect(link.facts.failure).toBeNull()
      expect(settled(s)).toEqual(oldSettled(o))
      // The metric: an inherited name falls back to the default (D149 (14)); the {fallback} link at the default holds it.
      expect(s.metric.id).toBe(o.metricOwn ? o.metric : 'tpkw')
      // Sort by, as the control shows it, and the order applied: by Total in the arrows view (portal-orch's call on
      // Codex #8), where the old address is the new one without `view` and `sort`.
      // The old page had no arrows, so the control there is compared on the table's links only.
      if (!link.tags.arrows) expect(s.sort.shown).toBe(o.sortShown)
      expect(s.sort.applied).toBe(o.sortOwn ? o.sort : 'total')
      // Devices as the control shows it: the count applied. The old select showed "All device counts" for a count
      // written another way (dev=04), while filtering to it (D131, D149 (7)).
      const spelled = o.dev !== 'all' && o.dev !== String(o.devApplied)
      expect(s.dev.shown).toBe(spelled ? String(o.devApplied) : o.devShown)
      if (spelled) expect(o.devShown).toBe('all')
      // The runs: the old page loaded every run of the selection, on every shape (releases.js:41); the new page
      // selects the same runs, in the same order, and loads those whose index entry lists the shape (D132).
      expect(o.shape === null).toBe(s.noResults)
      if (o.shape === null) {
        expect(s.toLoad).toEqual([])
        return
      }
      expect(s.runs.map((r) => r.id)).toEqual(link.facts.loaded)
      const lists = new Set(s.toLoad)
      expect(s.toLoad).toEqual(s.runs.filter((r) => (r.shapes || []).includes(o.shape as string)).map((r) => r.id))
      // No run left unloaded had a point at the shape, so the old page drew nothing from it.
      const left = link.facts.evaluated.filter((e) => !lists.has(e.run))
      expect(left.filter((e) => e.points > 0)).toEqual([])
      expect(link.facts.evaluated.map((e) => e.run)).toEqual(link.facts.loaded)
    })
  }
})

describe('the three kinds of old link (plan review Codex #12)', () => {
  const kinds = (t: keyof ReleasesLink['tags']) => LINKS.filter((l) => l.tags[t])
  it('{fallback}: the new page at the asked address settles as the old page did at the fallback', () => {
    expect(kinds('fallback').map((l) => l.name)).toEqual(['dev 04 {fallback}', 'metric constructor {fallback}', 'sort toString {fallback}'])
    for (const l of kinds('fallback')) expect(settled(resolveLink(l))).toEqual(oldSettled(l.facts.settings))
  })
  it('{old-fails}: only metric=constructor, where the old page failed and the new one shows TPS per kW', () => {
    expect(kinds('oldFails').map((l) => l.name)).toEqual(['metric constructor {old-fails}'])
    expect(resolveLink(kinds('oldFails')[0] as ReleasesLink).metric.id).toBe('tpkw')
  })
  it('sort=toString: the old page ordered by Total and its select showed Total; so does the new one', () => {
    const l = LINKS.find((x) => x.name === 'sort toString') as ReleasesLink
    expect(l.facts.settings).toMatchObject({ sort: 'toString', sortOwn: false, sortShown: 'total' })
    expect(resolveLink(l).sort).toEqual({ asked: 'toString', shown: 'total', applied: 'total', fixed: false })
  })
  it('{arrows}: 11 links, each beside the old page by Total; Sort by keeps what it was asked and the order is by Total', () => {
    expect(kinds('arrows')).toHaveLength(11)
    for (const l of kinds('arrows')) {
      const s = resolveLink(l)
      expect(s.sort.applied).toBe('total')
      if (s.metric.perBatch) expect(s.view).toEqual({ asked: 'arrows', applied: undefined, offered: false })
      else expect(s.view).toEqual({ asked: 'arrows', applied: 'arrows', offered: true })
    }
    const abs = resolveLink(LINKS.find((x) => x.name === 'arrows, sort abs, show 10 {arrows}') as ReleasesLink)
    expect(abs.sort).toEqual({ asked: 'abs', shown: 'abs', applied: 'total', fixed: true })
  })
})

// ---- made-up indexes -------------------------------------------------------------------------------------------------
const site = (runs: RunSummary[], featured: MadeSite['featured'] = {}): MadeSite => ({ runs, files: {}, featured })
const resolve = (s: MadeSite, settings: Record<string, string> = {}) => resolveReleases(madeIndex(s), s.featured ?? {}, readReleases(settings), settings)
const rngd = (id: string, n: number, extra: Partial<RunSummary> = {}) => madeRun(id, 'RNGD', n, { model: id.split('-')[0] as string, ...extra })

describe('readReleases', () => {
  it('reads each key of the page as written, and only those; SLO, rack and server power have their shared readers', () => {
    const settings = { task: 'text', dev: '04', scen: '512/0#10', metric: 'tps', sort: 'abs', show: '010', pick: 'a|4', view: 'nope', slo: '15', rack: '13', kw_rngd: '4', zz: '1' }
    expect(readReleases(settings)).toEqual({ task: 'text', dev: '04', scen: '512/0#10', metric: 'tps', sort: 'abs', show: '010', pick: 'a|4', view: 'nope' })
  })
  it('reads nothing from a key an object inherits', () => {
    expect(readReleases({})).toEqual({})
    expect(readReleases(Object.create({ task: 'image-text', view: 'arrows' }))).toEqual({})
  })
})

describe('tasks, Devices and the shape (releases.js:16-24)', () => {
  const s = site([
    rngd('a-4', 4),
    rngd('a-8', 8, { shapes: ['128/128'] }),
    rngd('b-2', 2, { task: 'image-text', shapes: ['768/1024@512x512'] }),
    madeRun('g-1', 'RTX-PRO-6000', 1),
    madeRun('g-e', 'RTX-PRO-6000', 1, { task: 'embedding', shapes: ['512/0#1'] }),
    rngd('e-1', 1, { task: 'embedding', shapes: ['512/0#1'] }),
  ])
  it('the generation tasks with an RNGD run, Text first; an unknown task, or Embedding, gives the first', () => {
    expect(resolve(s).tasks).toEqual(['text', 'image-text'])
    for (const task of [undefined, 'nope', 'embedding', 'rerank', 'TEXT']) expect(resolve(s, task === undefined ? {} : { task }).task).toBe('text')
    expect(resolve(s, { task: 'image-text' }).task).toBe('image-text')
    const gpuOnly = site([rngd('a-4', 4), madeRun('g', 'RTX-PRO-6000', 1, { task: 'image-text', shapes: ['768/1024@512x512'] })])
    expect(resolve(gpuOnly).tasks).toEqual(['text'])
  })
  it('the counts of the task\'s RNGD runs on any shape, ascending; no GPU count', () => {
    expect(resolve(s).devs).toEqual([4, 8])
    expect(resolve(s, { task: 'image-text' }).devs).toEqual([2])
  })
  it('a count is read as a number (D131): 04, 4.0 and 0x4 are ×4, as the old filter read them; anything else is every count', () => {
    const cases: [string | undefined, 'all' | number][] = [[undefined, 'all'], ['all', 'all'], ['4', 4], ['04', 4], ['4.0', 4], ['0x4', 4], [' 8', 8], ['2', 'all'], ['16', 'all'], ['nope', 'all'], ['', 'all']]
    for (const [dev, applied] of cases) {
      const x = resolve(s, dev === undefined ? {} : { dev })
      expect(x.dev, `dev=${dev}`).toEqual({ asked: dev, applied, shown: String(applied) })
    }
  })
  it('dev=04 selects the ×4 runs, not none (a count kept as text matches no run)', () => {
    expect(resolve(s, { dev: '04' }).runs.map((r) => r.id)).toEqual(['a-4'])
    expect(resolve(s, { dev: '04' }).shape).toBe('1024/1024')
  })
  it('the shapes are those of the runs at the count, not of every count (releases.js:23)', () => {
    expect(resolve(s).shapes).toEqual(['128/128', '1024/1024'])
    expect(resolve(s, { dev: '8' }).shapes).toEqual(['128/128'])
    expect(resolve(s, { dev: '8' }).shape).toBe('128/128')
    expect(resolve(s, { dev: '4' }).shapes).toEqual(['1024/1024'])
    expect(resolve(s, { dev: '4', scen: '128/128' }).shape).toBe('1024/1024')
  })
  it('the asked shape when offered, else 1024/1024, else the first (common.js:106-108)', () => {
    expect(resolve(s).shape).toBe('1024/1024')
    expect(resolve(s, { scen: '128/128' }).shape).toBe('128/128')
    expect(resolve(s, { scen: '999/1' }).shape).toBe('1024/1024')
    expect(resolve(s, { task: 'image-text' }).shape).toBe('768/1024@512x512')
  })
  it('no RNGD generation run at all: no task, no shape, "No RNGD results.", nothing to load', () => {
    const x = resolve(site([madeRun('g', 'RTX-PRO-6000', 1), rngd('e-1', 1, { task: 'embedding', shapes: ['512/0#1'] })]))
    expect(x).toMatchObject({ tasks: [], task: undefined, devs: [], shapes: [], shape: undefined, noResults: true, runs: [], toLoad: [] })
    expect(x.metric.id).toBe('tpkw')
  })
})

describe('the runs: selected, and loaded by shape (D132)', () => {
  const s = site([
    rngd('a-4-old', 4, { date: '2026-11-18T03:00:00+00:00' }),
    rngd('a-4-variant', 4, { variant: 'max-num-seqs=64' }),
    rngd('a-4-scenario', 4, { kind: 'scenario' }),
    rngd('a-4', 4, { date: '2026-11-22T03:00:00+00:00' }),
    rngd('b-4-other', 4, { shapes: ['128/128'] }),
    rngd('c-8', 8, { ver: '2026.3.0', shapes: ['1024/1024', '128/128'] }),
    madeRun('g-4', 'RTX-PRO-6000', 4),
  ])
  it('the selection: the task\'s RNGD generation runs at the count, every shape, newest of each measurement, index order', () => {
    expect(resolve(s).runs.map((r) => r.id)).toEqual(['a-4', 'b-4-other', 'c-8'])
    expect(resolve(s, { dev: '4' }).runs.map((r) => r.id)).toEqual(['a-4', 'b-4-other'])
  })
  it('the runs to load: those of the selection whose index entry lists the shape, in its order', () => {
    expect(resolve(s).toLoad).toEqual(['a-4', 'c-8'])
    expect(resolve(s, { scen: '128/128' }).toLoad).toEqual(['b-4-other', 'c-8'])
    expect(resolve(s, { dev: '8' }).toLoad).toEqual(['c-8'])
  })
})

describe('metric, Sort by, featured and Show (releases.js:25-33)', () => {
  const s = site(
    [rngd('a-4', 4, { ver: '2026.4.0' }), rngd('a-8', 8, { ver: '2026.5.0b1', shapes: ['128/128'] }), rngd('b-4', 4, { ver: '2026.5.0b0' })],
    { default: ['d'], '2026.5.0b1': ['newest'], '2026.5.0b0': ['at-four'] },
  )
  it('the ten generation metrics; the asked one by its own name, else TPS per kW (D129: metric=constructor too)', () => {
    expect(resolve(s).metrics.map((m) => m.id)).toEqual(['tpkw', 'rack', 'users', 'tps', 'total', 'out', 'tpw', 'tpu', 'tpot', 'ttft'])
    for (const [metric, id] of [['tps', 'tps'], ['ttft', 'ttft'], ['etps', 'tpkw'], ['nope', 'tpkw'], ['constructor', 'tpkw'], ['__proto__', 'tpkw']])
      expect(resolve(s, { metric: metric as string }).metric.id).toBe(id)
  })
  it('Sort by: total, latest or abs by its own name, else Total (sort=toString too); shown as asked, applied in the table', () => {
    for (const [sort, shown] of [[undefined, 'total'], ['latest', 'latest'], ['abs', 'abs'], ['total', 'total'], ['toString', 'total'], ['ABS', 'total']] as const) {
      const x = resolve(s, sort === undefined ? {} : { sort })
      expect(x.sort).toEqual({ asked: sort, shown, applied: shown, fixed: false })
    }
  })
  it('featured: the list of the task\'s newest RNGD version on any count and shape, else the default; not the count\'s newest', () => {
    expect(resolve(s).newest).toBe('2026.5.0b1')
    expect(resolve(s).featured).toEqual(['newest'])
    expect(resolve(s, { dev: '4' }).featured).toEqual(['newest'])
    expect(resolve(s, { dev: '4' }).newest).toBe('2026.5.0b1')
    const d = site([rngd('a-4', 4, { ver: '2026.4.0' })], { default: ['d'] })
    expect(resolve(d).featured).toEqual(['d'])
    expect(resolve(site([rngd('a-4', 4)])).featured).toEqual([])
  })
  it('Show: featured by default with a list, and for an old Top N link however its number is written; all; no list gives all', () => {
    for (const [show, want] of [[undefined, 'featured'], ['10', 'featured'], ['010', 'featured'], ['1e1', 'featured'], ['20', 'featured'], ['50', 'featured'], ['all', 'all'], ['5', 'featured'], ['nope', 'featured']] as const)
      expect(resolve(s, show === undefined ? {} : { show }).show, String(show)).toBe(want)
    for (const show of ['featured', '10', '1e1']) expect(resolve(site([rngd('a-4', 4)]), { show }).show, show).toBe('all')
    expect(resolve(site([rngd('a-4', 4)])).show).toBe('all')
  })
  it('the model search: as typed, spaces included; none is \'\'', () => {
    expect(resolve(s).q).toBe('')
    expect(resolve(s, { q: ' Qwen' }).q).toBe(' Qwen')
  })
})

describe('the view (D129, D140) and Sort by in the arrows view (portal-orch on Codex #8)', () => {
  const s = site([rngd('a-4', 4, { ver: '2026.3.0' }), rngd('a-4b', 4, { model: 'a' })])
  it('offered for the three "at SLO" metrics; table unless arrows is asked; an unknown value reads as table and stays asked', () => {
    for (const metric of ['tpkw', 'rack', 'users']) {
      expect(resolve(s, { metric }).view).toEqual({ asked: undefined, applied: 'table', offered: true })
      expect(resolve(s, { metric, view: 'arrows' }).view).toEqual({ asked: 'arrows', applied: 'arrows', offered: true })
      expect(resolve(s, { metric, view: 'table' }).view).toEqual({ asked: 'table', applied: 'table', offered: true })
      expect(resolve(s, { metric, view: 'nope' }).view).toEqual({ asked: 'nope', applied: 'table', offered: true })
      expect(resolve(s, { metric, view: 'Arrows' }).view).toEqual({ asked: 'Arrows', applied: 'table', offered: true })
    }
  })
  it('not offered on a per-batch metric: none applied, and `view` stays asked', () => {
    for (const metric of ['tps', 'total', 'out', 'tpw', 'tpu', 'tpot', 'ttft'])
      expect(resolve(s, { metric, view: 'arrows' }).view).toEqual({ asked: 'arrows', applied: undefined, offered: false })
  })
  it('the arrows are ranked by Total whatever Sort by says; Sort by keeps its value, fixed there; the table keeps Sort by', () => {
    expect(resolve(s, { view: 'arrows', sort: 'latest' }).sort).toEqual({ asked: 'latest', shown: 'latest', applied: 'total', fixed: true })
    expect(resolve(s, { view: 'arrows' }).sort).toEqual({ asked: undefined, shown: 'total', applied: 'total', fixed: true })
    expect(resolve(s, { view: 'nope', sort: 'latest' }).sort).toEqual({ asked: 'latest', shown: 'latest', applied: 'latest', fixed: false })
    // No arrows on a per-batch metric: the ranking orders the list.
    expect(resolve(s, { metric: 'tps', view: 'arrows', sort: 'abs' }).sort).toEqual({ asked: 'abs', shown: 'abs', applied: 'abs', fixed: false })
  })
})

describe('SLO, rack and server power', () => {
  const s = site([rngd('a-4', 4)])
  it('SLO and rack above zero, else 20 and 15; server power RNGD\'s kw_rngd, else 3 kW', () => {
    expect(resolve(s, { slo: '15', rack: '13.5', kw_rngd: '5' })).toMatchObject({ slo: 15, rackKw: 13.5 })
    expect(resolve(s, { kw_rngd: '5' }).power('RNGD')).toBe(5)
    expect(resolve(s).power('RNGD')).toBe(3)
    expect(resolve(s, { slo: '-5', rack: '0' })).toMatchObject({ slo: 20, rackKw: 15 })
    expect(resolve(s, { slo: 'abc' }).slo).toBe(20)
    expect(resolve(s, { slo: '020' }).slo).toBe(20)
  })
  it('the server power fold has RNGD\'s field alone, for a metric that divides by server power (releases.js:36)', () => {
    expect(resolve(s).powerFamilies).toEqual(['rngd'])
    expect(resolve(s, { metric: 'tpw' }).powerFamilies).toEqual([])
    expect(resolve(s, { metric: 'tps' }).powerFamilies).toEqual([])
    expect(resolve(s, { metric: 'rack' }).powerFamilies).toEqual(['rngd'])
  })
})

// ---- the address (D129, D130; plan review Codex #14, #19) -------------------------------------------------------------
describe('the address: raw values kept', () => {
  it('Codex #14: the old router wrote a coerced SLO back on the next change (slo=020 became 20, abc became NaN); the portal keeps the raw value, and both read the same SLO', () => {
    for (const [raw, oldWrote] of [['020', '20'], ['abc', 'NaN']] as const) {
      const old = oldViewer()
      old.setHash(`#releases?slo=${raw}&x=1`)
      old.readHash()
      old.writeState({ show: 'all' })
      expect(old.written()).toEqual([`#releases?slo=${oldWrote}&x=1&show=all`])
      const win = createFakeWindow(`#releases?slo=${raw}&x=1`)
      const store = createSettingsStore({ window: win })
      store.set({ show: 'all' })
      expect(win.location.hash).toBe(`#releases?slo=${raw}&x=1&show=all`)
      // The SLO the page reads is 20 on both: the decoded setting differs, the effective number does not.
      const settings = settingsOf(win.location.hash)
      expect(settings.slo).toBe(raw)
      expect(resolve(site([rngd('a-4', 4)]), settings).slo).toBe(20)
      expect(Number(oldWrote) > 0 ? Number(oldWrote) : 20).toBe(20)
    }
  })
  it('Codex #19: a pick naming a model with "|" goes through the address and back whole, encoded', () => {
    for (const pick of ['foo|bar|4', 's6-two-counts|8', 'a+b&c=d#e?f%g|2']) {
      const address = hashCodec.write({ page: 'releases', settings: { pick } })
      expect(address).toContain('%7C')
      const settings = settingsOf(address)
      expect(readReleases(settings).pick).toBe(pick)
      // A reload reads the same address.
      const store = createSettingsStore({ window: createFakeWindow(address) })
      expect(readReleases(store.getRoute().settings).pick).toBe(pick)
      // The old router reads it alike.
      const old = oldViewer()
      old.setHash(new URL(`https://portal.invalid/${address}`).hash)
      old.readHash()
      expect(old.getState().pick).toBe(pick)
    }
  })
  it('keys the page does not know stay, and resolving writes nothing (D129)', () => {
    const win = createFakeWindow('#releases?zz=1&view=nope&dev=04&kw_rngd=15')
    const store = createSettingsStore({ window: win })
    const settings = store.getRoute().settings
    resolve(site([rngd('a-4', 4)]), settings)
    expect(win.location.hash).toBe('#releases?zz=1&view=nope&dev=04&kw_rngd=15')
    expect(win.entries).toHaveLength(1)
  })
})

// ---- made-up indexes against the old page's own code (releases.js in Node, task 4) -----------------------------------
describe('made-up indexes against the old page in Node: the selects as drawn and the runs loaded', () => {
  const sites: [string, MadeSite][] = [
    ['counts on other shapes', site([rngd('a-4', 4), rngd('a-8', 8, { shapes: ['128/128'] }), rngd('b-2', 2, { task: 'image-text', shapes: ['768/1024@512x512'] }), madeRun('g-1', 'RTX-PRO-6000', 1)])],
    ['a newest version at another count', site([rngd('a-4', 4, { ver: '2026.4.0' }), rngd('a-8', 8, { ver: '2026.5.0b1', shapes: ['128/128'] })], { default: ['d'], '2026.5.0b1': ['newest'] })],
    ['variants, kinds and older runs', site([rngd('a-4-old', 4, { date: '2026-11-18T03:00:00+00:00' }), rngd('a-4-variant', 4, { variant: 'x' }), rngd('a-4', 4, { date: '2026-11-22T03:00:00+00:00' }), rngd('b-4', 4, { shapes: ['128/128'] })])],
  ]
  const asks: Record<string, string>[] = [{}, { dev: '4' }, { dev: '8' }, { dev: '04' }, { task: 'image-text' }, { scen: '128/128' }, { metric: 'tps', sort: 'abs', show: '10' }, { show: 'all', sort: 'toString' }]
  for (const [name, s] of sites)
    it(name, async () => {
      for (const settings of asks) {
        const x = resolve(s, settings)
        const old = await oldOnFiles(s.runs, s.featured ?? {}, {}).releases(oldState(settings))
        const label = `${name} ${JSON.stringify(settings)}`
        expect(old.selects.task?.options, label).toEqual(x.tasks)
        expect(old.selects.task?.value, label).toBe(x.task)
        expect(old.selects.dev?.options, label).toEqual(['all', ...x.devs.map(String)])
        // D131: the old select showed "All device counts" for dev=04 while filtering to ×4.
        expect(old.selects.dev?.value, label).toBe(settings.dev === '04' ? 'all' : x.dev.shown)
        expect(old.selects.scen?.options, label).toEqual(x.shapes)
        expect(old.selects.scen?.value, label).toBe(x.shape)
        expect([old.selects.metric?.value, old.selects.sort?.value], label).toEqual([x.metric.id, x.sort.shown])
        // An old Top N link opens on Featured, or on All with no list (layout plan, task 3).
        const oldShow = old.selects.show?.value
        expect(x.show, label).toBe(oldShow === '10' ? (x.featured.length ? 'featured' : 'all') : oldShow)
        expect(old.loaded, label).toEqual(x.runs.map((r) => r.id))
      }
    })
})
