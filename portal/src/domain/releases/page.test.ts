// The Releases page model (slice 6, plan task 5; D128-D130, D140, D148): the controls as the page draws them, against
// the old page's controls on every reference link after D149 (11)'s renaming; what each control writes; which body is
// drawn; and the facts blob, which holds what the domain worked out and nothing worked out again.
import { describe, expect, it } from 'vitest'
import { arrowRows } from './arrows'
import { releasePerBatch } from './batches'
import { releaseGrid } from './grid'
import { featuredCount, pageFacts, pickPatch, releaseBody, releasesControls, rowsLine, selectPatch, type ReleasesControls } from './page'
import { showDrawn } from '../show'
import { featuredLine } from '../show'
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
const LABEL: Readonly<Record<string, string>> = { 'ISL / OSL': 'Shape · ISL / OSL', 'SLO · tok/s/user': 'SLO · tok/s per user' }
function oldControl(l: ReleasesLink, key: string): OldControl | undefined {
  return l.facts.controls?.flatMap((g) => g.controls).find((c) => c.key === key || (key === 'power' && c.kind === 'server power'))
}
function shownControl(c: ReleasesControls, key: string) {
  return key === 'dev' ? c.dev : key === 'task' ? c.task : key === 'scen' ? c.shape : key === 'metric' ? c.metric : key === 'sort' ? c.sort : key === 'show' ? c.show : undefined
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
      // Models and Show (F17): together the old Show select. The chips only with a featured list, on Featured where the
      // old page settled on it; Show with the old options less "Featured models", holding the old value.
      const oldShow = oldControl(link, 'show')
      const listed = (oldShow?.options ?? []).some((o) => o.value === 'featured')
      expect(c.models === undefined).toBe(!listed)
      if (c.models) expect([c.models.key, c.models.label, c.models.value, c.models.options]).toEqual(['show', 'Models', oldShow?.value === 'featured' ? 'featured' : 'all', [{ value: 'featured', label: 'Featured' }, { value: 'all', label: 'All' }]])
      expect([c.show.key, c.show.label, c.show.value]).toEqual(['show', oldShow?.label, oldShow?.value])
      expect(c.show.options.map((o) => [o.value, o.label])).toEqual(oldShow?.options?.filter((o) => o.value !== 'featured').map((o) => [o.value, o.label]))
      expect(showDrawn(c.models)).toBe(!listed || oldShow?.value !== 'featured')
      for (const key of ['dev', 'task', 'scen', 'metric', 'sort']) {
        const old = oldControl(link, key)
        const now = shownControl(c, key)
        expect(old, key).toBeDefined()
        expect(now?.label).toBe(LABEL[old?.label as string] ?? old?.label)
        expect(now?.options.map((o) => [o.value, o.label])).toEqual(old?.options?.map((o) => [o.value, o.label]))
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
      // The server power card: RNGD's field alone, with the old field's figure, where the old page drew its fold;
      // always open, so no closed line and no open state (feedback round 1, F11; D128 before).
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

describe('the view switch and Sort by in the arrows view (D140; plan review Codex #8)', () => {
  it('"Table" and "Arrows" under "View", the view applied shown', () => {
    expect(releasesControls(resolve(byName('default')), {}).view).toEqual({ key: 'view', label: 'View', value: 'table', options: [{ value: 'table', label: 'Table' }, { value: 'arrows', label: 'Arrows' }] })
    expect(releasesControls(resolve(byName('arrows {arrows}')), byName('arrows {arrows}').settings).view?.value).toBe('arrows')
  })
  it('Sort by is fixed to Total in the arrows view, with its reason; the asked sort is kept for the table', () => {
    const l = byName('arrows, sort abs, show 10 {arrows}')
    const c = releasesControls(resolve(l), l.settings)
    expect([c.sort.value, c.sort.fixed]).toEqual(['total', 'The arrows are always ordered by Total.'])
    expect(selectPatch(resolve(l), 'sort', 'latest')).toBeUndefined()
    const table = releasesControls(resolve(l, { ...l.settings, view: 'table' }), {})
    expect([table.sort.value, table.sort.fixed]).toEqual(['abs', undefined])
  })
})

describe('what a control writes (D130): its key and raw value every time, the default included; nothing outside its options', () => {
  const s = resolve(byName('default'))
  it('selects, the Task chips and the view switch', () => {
    expect(selectPatch(s, 'dev', 'all')).toEqual({ dev: 'all' })
    expect(selectPatch(s, 'dev', '4')).toEqual({ dev: '4' })
    expect(selectPatch(s, 'task', 'image-text')).toEqual({ task: 'image-text' })
    expect(selectPatch(s, 'scen', '128/128')).toEqual({ scen: '128/128' })
    expect(selectPatch(s, 'metric', 'tps')).toEqual({ metric: 'tps' })
    expect(selectPatch(s, 'sort', 'total')).toEqual({ sort: 'total' })
    expect(selectPatch(s, 'show', 'all')).toEqual({ show: 'all' })
    expect(selectPatch(s, 'view', 'arrows')).toEqual({ view: 'arrows' })
    expect(selectPatch(s, 'view', 'table')).toEqual({ view: 'table' })
    for (const [k, v] of [['dev', '16'], ['metric', 'constructor'], ['sort', 'toString'], ['show', 'nope'], ['view', 'nope']] as const) expect(selectPatch(s, k, v), `${k}=${v}`).toBeUndefined()
  })
  it('Models and Show (F17): each of the five values is reached by the chips or the select, and written as it is', () => {
    const c = releasesControls(s, {})
    const reached = [...(c.models?.options ?? []), ...c.show.options].map((o) => o.value)
    expect([...new Set(reached)].sort()).toEqual(['10', '20', '50', 'all', 'featured'])
    for (const v of reached) expect(selectPatch(s, 'show', v)).toEqual({ show: v })
  })
  it('no view switch on a per-batch metric, so it writes nothing there', () => {
    expect(selectPatch(resolve(byName('metric tps')), 'view', 'arrows')).toBeUndefined()
  })
  it('a tile writes `pick` and its id, `model|n`; an id not among the tiles writes nothing', () => {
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

describe('the body line until tasks 7 to 9 draw the table, the arrows and the tiles (plan task 6)', () => {
  it('how many rows are ranked, before Show: one row and many', () => {
    const { grid } = ready(byName('default'))
    expect(grid.ranked.length).toBeGreaterThan(grid.rows.length)
    expect(rowsLine(grid)).toBe(`${grid.ranked.length} rows ranked.`)
    expect(rowsLine({ ...grid, ranked: grid.ranked.slice(0, 1) })).toBe('1 row ranked.')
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
      expect([facts.total, facts.more]).toEqual([grid.ranked.length, grid.more ?? null])
      expect(facts.featured).toBe(s.show === 'featured' && grid.ranked.length ? featuredLine(grid.rows.length, grid.ranked.length, 'row') : null)
      expect(facts.counts).toEqual(grid.counts.map(({ version, up, down, compared }) => ({ version, up, down, compared })))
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
      // Per tile its id and Total; per batch every series' value and the multiple.
      if (perBatch) {
        const p = facts.perBatch
        expect(p?.tiles).toEqual(perBatch.tiles)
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
      expect([f.state, f.rows, f.arrows, f.perBatch, f.total, f.more, f.featured, f.counts, f.heads]).toEqual([state, [], null, null, null, null, null, [], []])
      expect(f.controls).toEqual(releasesControls(s, l.settings))
    }
  })
  it('the Featured line counts rows as the page groups them, a model at each device count (F18; Codex #16)', () => {
    // six: default is every count; the featured s6-two-counts is ranked at ×4 and at ×8, two rows of one model.
    const { s, grid, facts } = ready(byName('six: default'))
    expect([s.show, s.dev.applied]).toEqual(['featured', 'all'])
    expect(grid.rows.filter((r) => r.model === 's6-two-counts').map((r) => r.n).sort()).toEqual([4, 8])
    expect(new Set(grid.rows.map((r) => r.model)).size).toBeLessThan(grid.rows.length)
    expect(facts.featured).toBe(`${grid.rows.length} featured rows of ${grid.ranked.length} ranked.`)
    expect(featuredCount(s, grid)).toBe(facts.featured)
    // At one count each model is one row, and the line still counts rows.
    expect(ready(byName('six: dev 8')).facts.featured).toMatch(/^\d+ featured rows? of \d+ ranked\.$/)
    // Under Top N and All, and before the grid is worked out: none.
    expect(ready(byName('six: show 10')).facts.featured).toBeNull()
    expect(featuredCount(s, undefined)).toBeUndefined()
  })
  it('no shape: "no-results", whatever the files', () => {
    const s: ReleasesScenario = resolveReleases({ generated: '', runs: [] }, {}, {}, {})
    expect(pageFacts(s, {}, { state: 'ready' }).state).toBe('no-results')
  })
})
