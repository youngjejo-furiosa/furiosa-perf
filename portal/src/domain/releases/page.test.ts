// The Releases page model (slice 6, plan task 5; D128-D130, D140, D148): the controls as the page draws them, against
// the old page's controls on every reference link after D149 (11)'s renaming; what each control writes; which body is
// drawn; and the facts blob, which holds what the domain worked out and nothing worked out again.
import { describe, expect, it } from 'vitest'
import { arrowRows } from './arrows'
import { releasePerBatch } from './batches'
import { releaseGrid } from './grid'
import { barPower, pageFacts, pickPatch, releaseBody, releasesControls, selectPatch, type ReleasesControls } from './page'
import { LINKS, loadedFor, SETS, type OldControl, type ReleasesLink } from './releases.testing'
import { readReleases, resolveReleases, type ReleasesScenario } from './state'
import { releaseWords } from './words'

const resolve = (l: ReleasesLink, settings = l.settings) => resolveReleases(SETS[l.set].index, SETS[l.set].featured, readReleases(settings), settings)
const byName = (name: string) => LINKS.find((l) => l.name === name) as ReleasesLink

function ready(l: ReleasesLink, settings = l.settings) {
  const s = resolve(l, settings)
  const loaded = loadedFor(l.set, s.toLoad)
  const grid = releaseGrid(s, loaded)
  const body = releaseBody(s)
  const perBatch = releasePerBatch(s, grid, loaded)
  const arrows = body === 'arrows' ? arrowRows(grid, s.metric.higher) : undefined
  const words = releaseWords(s, grid, perBatch)
  return { s, grid, perBatch, arrows, words, facts: pageFacts(s, settings, { state: 'ready', grid, arrows, perBatch, words }) }
}

// D149 (11): the shared names and labels the portal gives the old controls.
const LABEL: Readonly<Record<string, string>> = { 'ISL / OSL': 'Shape', 'Sort by': 'Ranked by', 'SLO · tok/s/user': 'SLO (tok/s per user)', 'Rack power · kW': 'Rack power' }
// An old option after the writing rule (separator.ts).
const inWords = (label: string) =>
  label.replace('Users at SLO · per 8-card server', 'Users per 8-card server at SLO').replace(' · per ', ' per ').replace(/ · (\S+ image)/, ' with a $1')
function oldControl(l: ReleasesLink, key: string): OldControl | undefined {
  return l.facts.controls?.flatMap((g) => g.controls).find((c) => c.key === key || (key === 'power' && c.kind === 'server power'))
}
function shownControl(c: ReleasesControls, key: string) {
  return key === 'dev' || key === 'task' || key === 'scen' ? c.setup.flatMap((g) => g.controls).find((x) => x.key === key) : key === 'metric' ? c.metric : key === 'sort' ? c.sort : key === 'show' ? c.show : undefined
}

describe('every reference link: the controls equal the old page\'s, after the renaming (D149 (11))', () => {
  const drawn = LINKS.filter((l) => (l.facts.controls?.length ?? 0) > 0)
  it('covers every link but the failed one', () => {
    expect(drawn.length).toBe(LINKS.length - 1)
  })
  for (const link of drawn) {
    it(`${link.set}: ${link.name}`, () => {
      const s = resolve(link)
      const c = releasesControls(s, link.settings)
      // The switch (layout plan, task 3): only where the old Show select offered a featured list; on All where it was on
      // "All models", else on Featured, a link to the old Top 10, 20 or 50 included.
      const oldShow = oldControl(link, 'show')
      const listed = (oldShow?.options ?? []).some((o) => o.value === 'featured')
      expect(c.show).toEqual(listed ? { key: 'show', label: 'Models', value: oldShow?.value === 'all' ? 'all' : 'featured', options: [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }] } : undefined)
      for (const key of ['dev', 'task', 'scen', 'metric', 'sort']) {
        const old = oldControl(link, key)
        const now = shownControl(c, key)
        expect(old, key).toBeDefined()
        // The arrows are always ranked by Total, so there is no choice to draw there (layout plan, task 5).
        if (key === 'sort' && releaseBody(s) === 'arrows') {
          expect([now, old?.value]).toEqual([undefined, 'total'])
          continue
        }
        expect(now?.label).toBe(LABEL[old?.label as string] ?? old?.label)
        expect(now?.options.map((o) => [o.value, o.label])).toEqual(old?.options?.map((o) => [o.value, inWords(o.label)]))
        // The value shown: the old one, but `dev=04` shows ×4 (D131, D149 (7)).
        const want = key === 'dev' && link.settings.dev === '04' && !link.tags.fallback ? '4' : old?.value
        expect(now?.value, key).toBe(want)
      }
      // SLO and Rack power come and go with the metric, with the figure in use.
      for (const key of ['slo', 'rack'] as const) {
        const old = oldControl(link, key)
        const now = c[key]
        expect(now === undefined, key).toBe(old === undefined)
        if (old && now) expect([now.label, now.value]).toEqual([LABEL[old.label as string] ?? old.label, Number(old.value)])
      }
      // Server power: RNGD's field alone, with the old field's figure, where the old page drew its fold.
      const old = oldControl(link, 'power')
      expect(c.power === undefined).toBe(old === undefined)
      if (old && c.power) {
        expect(c.power.title).toBe('Server power')
        expect(c.power.fields.map((f) => [f.family, String(f.kw)])).toEqual(old.fields?.map((f) => ['rngd', f.value]))
        expect(Object.keys(c.power)).toEqual(['title', 'fields'])
      }
      // The view switch: offered for the at-SLO metrics only (D140); the asked value stays in the address.
      expect(c.view === undefined).toBe(link.facts.settings.point)
    })
  }
})

describe('the view switch, and the ranking in the arrows view (D140; plan review Codex #8)', () => {
  it('"Table" and "Arrows" under "View", the view applied shown', () => {
    expect(releasesControls(resolve(byName('default')), {}).view).toEqual({ key: 'view', label: 'View', value: 'table', options: [{ value: 'table', label: 'Table' }, { value: 'arrows', label: 'Arrows' }] })
    expect(releasesControls(resolve(byName('arrows {arrows}')), byName('arrows {arrows}').settings).view?.value).toBe('arrows')
  })
  it('the arrows view offers no ranking, always Total; the asked one is kept for the table', () => {
    const l = byName('arrows, sort abs, show 10 {arrows}')
    const c = releasesControls(resolve(l), l.settings)
    expect([c.sort, ready(l).grid.order.sort]).toEqual([undefined, 'total'])
    expect(selectPatch(resolve(l), 'sort', 'latest')).toBeUndefined()
    const table = releasesControls(resolve(l, { ...l.settings, view: 'table' }), {})
    expect(table.sort).toEqual({ key: 'sort', label: 'Ranked by', value: 'abs', options: [{ value: 'total', label: 'Total' }, { value: 'latest', label: 'Latest release' }, { value: 'abs', label: 'Biggest change (±)' }] })
  })
  it('the view switch and the SLO come and go together, over every metric of both generation tasks: one place on the bar each, never one without the other', () => {
    const seen: string[] = []
    for (const task of ['text', 'image-text']) {
      const metrics = releasesControls(resolve(byName('default'), { task }), {}).metric.options
      expect(metrics.length).toBeGreaterThan(8)
      for (const { value } of metrics) {
        const settings = { task, metric: value }
        const c = releasesControls(resolve(byName('default'), settings), settings)
        expect(c.metric.value).toBe(value)
        expect(c.view !== undefined, `${task} ${value}`).toBe(c.slo !== undefined)
        if (c.view) seen.push(`${task} ${value}`)
      }
    }
    expect(seen).toEqual(['text', 'image-text'].flatMap((t) => ['tpkw', 'rack', 'users'].map((m) => `${t} ${m}`)))
  })
})

describe('the band under the title and server power on the bar (layout plan, task 5)', () => {
  const setup = (settings: Record<string, string>) => releasesControls(resolve(byName('default'), settings), settings).setup
  it('Scenario and Compare, each with its selects, and what is chosen in one line for a narrow page', () => {
    expect(setup({}).map((g) => [g.id, g.title, g.controls.map((c) => c.label), g.line])).toEqual([
      ['scenario', 'Scenario', ['Task', 'Shape'], 'Text, 1024/1024'],
      ['compare', 'Compare', ['Devices'], 'All device counts'],
    ])
    expect(setup({ dev: '4' })[1]?.line).toBe('RNGD ×4')
    expect(setup({})[0]?.controls[1]?.said).toBe('Shape (ISL / OSL)')
  })
  it('one width each: Task, Devices and Metric over the whole index, Shape over the task that is open; every option of every address is in its room', () => {
    const widths = (settings: Record<string, string>) => Object.fromEntries(setup(settings).flatMap((g) => g.controls).map((c) => [c.key, c.widest]))
    expect(widths({ metric: 'tps', dev: '4', scen: '128/128' })).toEqual(widths({}))
    const other = widths({ task: 'image-text' })
    expect([other.task, other.dev]).toEqual([widths({}).task, widths({}).dev])
    expect(other.scen).not.toEqual(widths({}).scen)
    for (const l of LINKS) {
      const s = resolve(l)
      const c = releasesControls(s, l.settings)
      for (const x of c.setup.flatMap((g) => g.controls)) for (const o of x.options) expect(x.widest, `${l.name} ${x.key}`).toContain(o.label)
      for (const o of c.metric.options) expect(s.room.metric, l.name).toContain(o.label)
    }
  })
  it('the table\'s room holds every count the index has with its layout, the default first: "×4" and "×4 tp2-dp2" are two widths', () => {
    expect(resolve(byName('default')).room.counts).toEqual(['×2', '×4', '×4 tp2-dp2', '×8'])
  })
  it('server power: what applies in one line, the rack only on the rack metric; no control where the metric doesn\'t divide by it', () => {
    const power = (settings: Record<string, string>) => barPower(resolve(byName('default'), settings), settings)
    const plain = (text: string | undefined) => text?.replace(/\u202f/g, ' ')
    expect(plain(power({})?.face)).toBe('RNGD 3 kW')
    expect(plain(power({ metric: 'rack', kw_rngd: '3.25', rack: '20' })?.face)).toBe('RNGD 3.25 kW, rack 20 kW')
    expect([plain(power({})?.widest), plain(power({ metric: 'rack' })?.widest)]).toEqual(['RNGD 3.25 kW, rack 13.5 kW', 'RNGD 3.25 kW, rack 13.5 kW'])
    for (const metric of ['users', 'tps', 'tpw']) expect(power({ metric }), metric).toBeUndefined()
  })
})

describe('what a control writes (D130): its key and raw value every time, the default included; nothing outside its options', () => {
  const s = resolve(byName('default'))
  it('selects, the ranking and the view switch', () => {
    expect(selectPatch(s, 'dev', 'all')).toEqual({ dev: 'all' })
    expect(selectPatch(s, 'dev', '4')).toEqual({ dev: '4' })
    expect(selectPatch(s, 'task', 'image-text')).toEqual({ task: 'image-text' })
    expect(selectPatch(s, 'scen', '128/128')).toEqual({ scen: '128/128' })
    expect(selectPatch(s, 'metric', 'tps')).toEqual({ metric: 'tps' })
    expect(selectPatch(s, 'sort', 'total')).toEqual({ sort: 'total' })
    expect(selectPatch(s, 'show', 'all')).toEqual({ show: 'all' })
    expect(selectPatch(s, 'view', 'arrows')).toEqual({ view: 'arrows' })
    expect(selectPatch(s, 'view', 'table')).toEqual({ view: 'table' })
    for (const [k, v] of [['dev', '16'], ['metric', 'constructor'], ['sort', 'toString'], ['show', 'nope'], ['show', '10'], ['view', 'nope']] as const) expect(selectPatch(s, k, v), `${k}=${v}`).toBeUndefined()
  })
  it('the switch: each option is written, the one shown included; nothing where there is no featured list', () => {
    expect(s.show).toBe('featured')
    for (const v of ['featured', 'all']) expect(selectPatch(s, 'show', v)).toEqual({ show: v })
    const none = resolveReleases(SETS.main.index, {}, {}, {})
    expect(releasesControls(none, {}).show).toBeUndefined()
    for (const v of ['featured', 'all']) expect(selectPatch(none, 'show', v), v).toBeUndefined()
  })
  it('no view switch on a per-batch metric, so it writes nothing there', () => {
    expect(selectPatch(resolve(byName('metric tps')), 'view', 'arrows')).toBeUndefined()
  })
  it('a row of the list writes `pick` and its id, `model|n`; an id not among them writes nothing', () => {
    const { perBatch } = ready(byName('six: tps, two counts x8'))
    expect(pickPatch(perBatch, 's6-two-counts|4')).toEqual({ pick: 's6-two-counts|4' })
    expect(pickPatch(perBatch, 's6-two-counts')).toBeUndefined()
    expect(pickPatch(undefined, 's6-two-counts|4')).toBeUndefined()
  })
})

describe('the body (D140, D142)', () => {
  it('the table, the arrows, or per-batch; `view` is ignored on a per-batch metric', () => {
    expect(releaseBody(resolve(byName('default')))).toBe('table')
    expect(releaseBody(resolve(byName('arrows {arrows}')))).toBe('arrows')
    expect(releaseBody(resolve(byName('view unknown')))).toBe('table')
    expect(releaseBody(resolve(byName('arrows on a per-batch metric {arrows}')))).toBe('per-batch')
  })
})

// ---- the facts blob (D148) ------------------------------------------------------------------------------------------
describe('the facts blob holds what the domain worked out, as plain data', () => {
  for (const name of ['default', 'show all', 'slo 1, show all', 'six: show all', 'six: arrows, show all {arrows}', 'arrows, sort abs, show 10 {arrows}', 'six: tps, six series', 'pick a multiple on one batch', 'task image-text']) {
    it(name, () => {
      const { s, grid, perBatch, arrows, words, facts } = ready(byName(name))
      expect(JSON.parse(JSON.stringify(facts))).toEqual(facts)
      expect([facts.state, facts.body]).toEqual(['ready', releaseBody(s)])
      expect(facts.view).toEqual(s.view)
      expect(facts.words).toEqual(words)
      expect(facts.order).toEqual({ sort: grid.order.sort, column: grid.order.column ?? null, before: grid.ranked.map((r) => r.key), after: grid.rows.map((r) => r.key) })
      expect(facts.total).toBe(grid.ranked.length)
      expect(facts.list).toEqual({ q: '', count: grid.list.count, inAll: grid.list.inAll ?? null, empty: grid.list.empty ?? null })
      expect(facts.counts).toEqual(grid.counts.map(({ version, up, down, compared, tip, all }) => ({ version, up, down, compared, tip, all })))
      expect([facts.span, facts.flags]).toEqual([grid.span, grid.flags])
      expect(facts.heads).toEqual(grid.heads)
      // Per row shown: key, model, count; per release the run, the unrounded value, its bound, the step with the release
      // it is against and its class; Total with first and last.
      expect(facts.rows.map((r) => r.key)).toEqual(grid.rows.map((r) => r.key))
      for (const r of grid.rows) {
        const f = facts.rows.find((x) => x.key === r.key)
        expect([f?.model, f?.n, f?.said]).toEqual([r.model, r.n, r.said])
        expect(f?.cells).toEqual(
          [...r.cells.values()].map((c) => ({
            version: c.version,
            run: c.run,
            v: c.v,
            ge: c.ge,
            text: c.text,
            step: c.step ? { k: c.step.k, previous: c.step.previous, change: c.step.change, glyph: c.step.glyph, text: c.step.text, said: c.step.said } : null,
          })),
        )
        expect(f?.total).toEqual({ k: r.total.k, change: r.total.change, glyph: r.total.glyph, text: r.total.text, said: r.total.said, first: r.total.first, last: r.total.last, span: r.total.span })
      }
      // Per arrow its places; none outside the arrows view.
      expect(facts.arrows).toEqual(arrows ? { axis: arrows.axis, rows: arrows.rows } : null)
      // Per row of the list its id and Total; per batch every series' value and the multiple.
      if (perBatch) {
        const p = facts.perBatch
        expect(p?.rows).toEqual(perBatch.rows)
        expect(p?.pick).toBe(perBatch.pick)
        expect(p?.series).toEqual(perBatch.bars.series.map((x, i) => ({ id: x.id, name: x.name, shortName: x.shortName, brand: x.brand === true, run: perBatch.bars.runs[i] })))
        expect(p?.groups).toEqual(perBatch.bars.groups.map((g) => ({ conc: g.conc, label: g.label, values: g.values, texts: g.texts, ratio: g.ratio, multiple: g.multiple ?? null, said: g.said })))
        expect(p?.line).toMatch(/^Per batch: /)
      } else expect(facts.perBatch).toBeNull()
    })
  }
  it('while run files load, or when one failed, no result: never drawn under controls it was not worked out for (D145)', () => {
    // The page may still hold the last result it worked out (for other controls): it must not reach the blob.
    const l = byName('six: arrows, show all {arrows}')
    const { s, grid, arrows, words } = ready(l)
    const { perBatch } = ready(byName('six: tps'))
    for (const state of ['loading', 'failed'] as const) {
      const f = pageFacts(s, l.settings, { state, grid, arrows, perBatch, words })
      expect([f.state, f.rows, f.arrows, f.perBatch, f.total, f.list, f.counts, f.heads]).toEqual([state, [], null, null, null, null, [], []])
      expect(f.controls).toEqual(releasesControls(s, l.settings))
    }
  })
  it('the line under the search counts rows as the page groups them, a model at each device count (Codex #16)', () => {
    // six: default is every count; the featured s6-two-counts is ranked at ×4 and at ×8, two rows of one model.
    const { s, grid, facts } = ready(byName('six: default'))
    expect([s.show, s.dev.applied]).toEqual(['featured', 'all'])
    expect(grid.rows.filter((r) => r.model === 's6-two-counts').map((r) => r.n).sort()).toEqual([4, 8])
    expect(new Set(grid.rows.map((r) => r.model)).size).toBeLessThan(grid.rows.length)
    expect(facts.list?.count).toBe(`${grid.rows.length} of ${grid.ranked.length} rows`)
    // At one count each model is one row, and the line still counts rows.
    expect(ready(byName('six: dev 8')).facts.list?.count).toMatch(/^\d+ of \d+ rows?$/)
    // An old Top 10 link is Featured, so the line is Featured's.
    expect(ready(byName('six: show 10')).facts.list).toEqual(facts.list)
    // A search finds both rows of the model.
    const found = ready(byName('six: default'), { show: 'all', q: 'Two-Counts' })
    expect(found.grid.rows.map((r) => r.n).sort()).toEqual([4, 8])
    expect(found.facts.list?.count).toBe(`2 of ${grid.ranked.length} rows match`)
  })
  it('a search on a per-batch metric: the pick while it is listed, else the first match; without the search the pick is back (A11)', () => {
    const l = byName('six: tps, two counts x8')
    const picked = (q?: string) => ready(l, { ...l.settings, show: 'all', ...(q === undefined ? {} : { q }) })
    expect(picked().perBatch?.pick).toBe('s6-two-counts|8')
    expect(picked('two').perBatch?.pick).toBe('s6-two-counts|8')
    const other = picked('batches').perBatch
    expect(other?.pick).toBe(other?.rows[0]?.id)
    expect(other?.rows.some((t) => t.model === 's6-two-counts')).toBe(false)
    expect(picked('zzz').perBatch).toBeUndefined()
    // The row already picked is written too.
    expect(pickPatch(other, other?.pick as string)).toEqual({ pick: other?.pick })
  })
  it('no shape: "no-results", whatever the files', () => {
    const s: ReleasesScenario = resolveReleases({ generated: '', runs: [] }, {}, {}, {})
    expect(pageFacts(s, {}, { state: 'ready' }).state).toBe('no-results')
  })
})
